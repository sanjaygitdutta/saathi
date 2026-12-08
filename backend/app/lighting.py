from __future__ import annotations

import time
from typing import Any

import httpx

from .config import OVERPASS_BASE_URL
from .security import BoundedTTLCache

# Memory-bounded cache for OSM street-lighting points (lit=yes / lit=no)
_LIT_CACHE: BoundedTTLCache[list[dict[str, Any]]] = BoundedTTLCache(maxsize=300, ttl_sec=1800)


async def fetch_osm_lighting_signals(
    min_lat: float,
    max_lat: float,
    min_lng: float,
    max_lng: float,
) -> list[dict[str, Any]]:
    """Fetch real OpenStreetMap street-lighting tags (lit=yes / lit=no) in a corridor with fast 3.5s timeout."""
    key = f"{round(min_lat, 2)}:{round(max_lat, 2)}:{round(min_lng, 2)}:{round(max_lng, 2)}"
    cached = _LIT_CACHE.get(key)
    if cached is not None:
        return cached

    # Cap huge bboxes so Overpass remains super snappy
    if (max_lat - min_lat) > 0.14 or (max_lng - min_lng) > 0.14:
        return []

    query = f"""
    [out:json][timeout:4];
    (
      way["highway"]["lit"~"^(yes|no|24/7)$"]({min_lat:.4f},{min_lng:.4f},{max_lat:.4f},{max_lng:.4f});
    );
    out center 60;
    """
    try:
        async with httpx.AsyncClient(timeout=3.5) as client:
            resp = await client.post(
                OVERPASS_BASE_URL,
                data={"data": query},
                headers={"User-Agent": "SaathiIndiaSafetyApp/1.2"},
            )
            if resp.status_code != 200:
                return []
            data = resp.json()
    except Exception:
        return []

    signals: list[dict[str, Any]] = []
    for el in data.get("elements", []):
        center = el.get("center")
        tags = el.get("tags", {})
        if not center:
            continue
        lit_val = str(tags.get("lit", "")).lower()
        is_lit = lit_val in ("yes", "24/7")
        signals.append(
            {
                "lat": float(center["lat"]),
                "lng": float(center["lon"]),
                "lit": is_lit,
                "name": tags.get("name", ""),
            }
        )

    _LIT_CACHE.set(key, signals)
    return signals
