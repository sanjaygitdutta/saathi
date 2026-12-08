from __future__ import annotations

import hashlib
import hmac
import re
import secrets
import time
from collections import OrderedDict, deque
from typing import Any, Generic, Optional, TypeVar

from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

T = TypeVar("T")


class BoundedTTLCache(Generic[T]):
    """Memory-safe bounded LRU+TTL cache to prevent RAM exhaustion DoS."""

    def __init__(self, maxsize: int = 400, ttl_sec: int = 1800) -> None:
        self.maxsize = maxsize
        self.ttl_sec = ttl_sec
        self._store: OrderedDict[str, tuple[float, T]] = OrderedDict()

    def get(self, key: str) -> Optional[T]:
        item = self._store.get(key)
        if not item:
            return None
        ts, val = item
        if (time.time() - ts) > self.ttl_sec:
            self._store.pop(key, None)
            return None
        self._store.move_to_end(key)
        return val

    def set(self, key: str, value: T) -> None:
        self._store[key] = (time.time(), value)
        self._store.move_to_end(key)
        while len(self._store) > self.maxsize:
            self._store.popitem(last=False)


def generate_secure_token(nbytes: int = 24) -> str:
    """Generate a URL-safe cryptographically strong token (192 bits by default)."""
    return secrets.token_urlsafe(nbytes)


def hash_secret(secret: str) -> str:
    return hashlib.sha256(secret.encode("utf-8")).hexdigest()


def verify_secret(provided: Optional[str], expected_hash: Optional[str]) -> bool:
    if not provided or not expected_hash:
        return False
    return hmac.compare_digest(hash_secret(provided.strip()), expected_hash)


def sanitize_prompt_text(value: Optional[str], max_len: int = 160) -> str:
    """Strip newlines/control chars to mitigate prompt-injection into LLM system context."""
    if not value:
        return ""
    cleaned = re.sub(r"[\r\n\t\x00-\x1f\x7f]+", " ", value).strip()
    return cleaned[:max_len]


def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    if forwarded:
        return forwarded
    return request.client.host if request.client else "unknown"


def require_device_token(request: Request) -> str:
    """Validate per-device opaque session token and return its SHA-256 hash."""
    token = request.headers.get("x-saathi-device-token", "").strip()
    if len(token) < 16 or len(token) > 128:
        raise HTTPException(
            status_code=401,
            detail="Missing or invalid device session token (X-Saathi-Device-Token).",
        )
    return hash_secret(token)


def get_voter_hash(request: Request) -> str:
    """Stable pseudonymous hash for community vote deduplication."""
    token = request.headers.get("x-saathi-device-token", "").strip()
    if len(token) >= 16:
        return hash_secret(f"dev:{token}")
    ip = get_client_ip(request)
    ua = request.headers.get("user-agent", "")[:80]
    return hash_secret(f"ip:{ip}:{ua}")


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Per-IP sliding-window rate limiter tailored to Saathi endpoints."""

    # (path_prefix, method, max_requests, window_seconds)
    RULES: list[tuple[str, str, int, int]] = [
        ("/api/companion/chat", "POST", 25, 60),
        ("/api/incidents", "POST", 12, 60),
        ("/api/trips", "POST", 12, 60),
        ("/api/checkins", "POST", 12, 60),
        ("/api/routes/safe", "POST", 40, 60),
        ("/api/geocode", "GET", 60, 60),
        ("/api/", "*", 180, 60),
    ]

    def __init__(self, app: Any) -> None:
        super().__init__(app)
        self._buckets: OrderedDict[str, deque[float]] = OrderedDict()
        self._max_keys = 5000

    async def dispatch(self, request: Request, call_next: Any) -> Any:
        path = request.url.path
        if not path.startswith("/api/") or path == "/api/health":
            return await call_next(request)

        ip = get_client_ip(request)
        method = request.method.upper()
        now = time.time()

        for prefix, rule_method, limit, window in self.RULES:
            if path.startswith(prefix) and (rule_method == "*" or rule_method == method):
                bucket_key = f"{ip}:{prefix}:{rule_method}"
                dq = self._buckets.get(bucket_key)
                if dq is None:
                    dq = deque()
                    self._buckets[bucket_key] = dq
                    if len(self._buckets) > self._max_keys:
                        self._buckets.popitem(last=False)
                else:
                    self._buckets.move_to_end(bucket_key)

                cutoff = now - window
                while dq and dq[0] < cutoff:
                    dq.popleft()

                if len(dq) >= limit:
                    retry_after = max(1, int(window - (now - dq[0])))
                    return JSONResponse(
                        status_code=429,
                        content={"detail": "Too many requests. Please slow down and try again shortly."},
                        headers={"Retry-After": str(retry_after)},
                    )
                dq.append(now)
                break

        return await call_next(request)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Attach defensive HTTP security headers & no-store caching on private endpoints."""

    async def dispatch(self, request: Request, call_next: Any) -> Any:
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Permissions-Policy"] = "camera=(), payment=(), usb=()"
        response.headers["Cross-Origin-Opener-Policy"] = "same-origin"

        path = request.url.path
        if path.startswith("/api/checkins") or path.startswith("/api/trips") or path.startswith("/api/companion"):
            response.headers["Cache-Control"] = "no-store, private"
            response.headers["Pragma"] = "no-cache"
        return response
