from __future__ import annotations

from typing import Any, Optional

import httpx

from .config import NOMINATIM_BASE_URL, PHOTON_BASE_URL
from .security import BoundedTTLCache
from .seed_data import CITIES, CURATED_SAFE_HAVENS, LOCAL_LANDMARKS, infer_city_id

_GEO_CACHE: BoundedTTLCache[list[dict[str, Any]]] = BoundedTTLCache(maxsize=500, ttl_sec=600)


def _city_center(city_id: Optional[str]) -> Optional[tuple[float, float]]:
    if not city_id or city_id in ("all", "global", "india"):
        return None
    for c in CITIES:
        if c["id"] == city_id:
            return float(c["center"]["lat"]), float(c["center"]["lng"])
    return None


async def _query_photon(
    query: str,
    city_id: Optional[str],
    bias_lat: Optional[float] = None,
    bias_lng: Optional[float] = None,
    limit: int = 6,
) -> list[dict[str, Any]]:
    """Fast, free worldwide OpenStreetMap autocomplete via Photon (gently biased to active city/GPS)."""
    params: dict[str, Any] = {
        "q": query,
        "limit": limit,
        "lang": "en",
    }
    if bias_lat is not None and bias_lng is not None:
        params["lat"] = bias_lat
        params["lon"] = bias_lng
    else:
        center = _city_center(city_id)
        if center:
            params["lat"] = center[0]
            params["lon"] = center[1]

    try:
        async with httpx.AsyncClient(timeout=4.5) as client:
            resp = await client.get(
                f"{PHOTON_BASE_URL}/api/",
                params=params,
                headers={"User-Agent": "SaathiGlobalSafetyNavigation/2.0"},
            )
            if resp.status_code != 200:
                return []
            data = resp.json()
    except Exception:
        return []

    out: list[dict[str, Any]] = []
    for feat in data.get("features", []):
        coords = feat.get("geometry", {}).get("coordinates", [])
        if len(coords) < 2:
            continue
        lng, lat = float(coords[0]), float(coords[1])
        if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
            continue
        props = feat.get("properties", {})
        name = props.get("name") or props.get("street") or props.get("district") or props.get("city")
        if not name:
            continue
        parts = [
            p
            for p in [
                props.get("name"),
                props.get("street"),
                props.get("district") or props.get("suburb"),
                props.get("city") or props.get("county"),
                props.get("state"),
                props.get("country"),
            ]
            if p
        ]
        dedup_parts: list[str] = []
        for p in parts:
            if not dedup_parts or dedup_parts[-1].lower() != str(p).lower():
                dedup_parts.append(str(p))

        out.append(
            {
                "name": str(name),
                "display_name": ", ".join(dedup_parts) if dedup_parts else str(name),
                "lat": lat,
                "lng": lng,
                "city_id": infer_city_id(lat, lng),
                "source": "photon",
            }
        )
    return out


async def _query_nominatim(query: str, limit: int = 5) -> list[dict[str, Any]]:
    """Worldwide OpenStreetMap Nominatim geocoder fallback."""
    try:
        async with httpx.AsyncClient(timeout=4.5) as client:
            resp = await client.get(
                f"{NOMINATIM_BASE_URL}/search",
                params={
                    "q": query.strip(),
                    "format": "jsonv2",
                    "limit": limit,
                    "addressdetails": 1,
                },
                headers={"User-Agent": "SaathiGlobalSafetyNavigation/2.0"},
            )
            if resp.status_code != 200:
                return []
            payload = resp.json()
    except Exception:
        return []

    out: list[dict[str, Any]] = []
    for item in payload:
        lat = float(item["lat"])
        lng = float(item["lon"])
        if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
            continue
        display = item.get("display_name", "")
        short = item.get("name") or display.split(",")[0].strip()
        out.append(
            {
                "name": short,
                "display_name": display,
                "lat": lat,
                "lng": lng,
                "city_id": infer_city_id(lat, lng),
                "source": "nominatim",
            }
        )
    return out


async def search_places_worldwide(
    query: str,
    city_id: Optional[str] = None,
    bias_lat: Optional[float] = None,
    bias_lng: Optional[float] = None,
    limit: int = 7,
) -> list[dict[str, Any]]:
    q = query.strip().lower()
    if len(q) < 2:
        filtered = [
            lm
            for lm in LOCAL_LANDMARKS
            if not city_id or city_id in ("all", "global") or lm["city_id"] == city_id
        ]
        return [{**lm, "source": "local"} for lm in filtered[:limit]]

    # 1. Instant local curated landmarks & safe havens (worldwide + India)
    local_matches: list[dict[str, Any]] = []
    seen_keys: set[str] = set()

    def _add_local(name: str, display: str, lat: float, lng: float, cid: str) -> None:
        key = name.lower()
        if key in seen_keys:
            return
        seen_keys.add(key)
        local_matches.append(
            {
                "name": name,
                "display_name": display,
                "lat": lat,
                "lng": lng,
                "city_id": cid,
                "source": "local",
            }
        )

    for lm in LOCAL_LANDMARKS:
        haystack = f"{lm['name']} {lm['display_name']} {lm['city_id']}".lower()
        if q in haystack:
            if not city_id or city_id in ("all", "global") or lm["city_id"] == city_id:
                _add_local(lm["name"], lm["display_name"], lm["lat"], lm["lng"], lm["city_id"])

    if len(local_matches) < 3:
        for lm in LOCAL_LANDMARKS:
            haystack = f"{lm['name']} {lm['display_name']} {lm['city_id']}".lower()
            if q in haystack:
                _add_local(lm["name"], lm["display_name"], lm["lat"], lm["lng"], lm["city_id"])

    for hv in CURATED_SAFE_HAVENS:
        haystack = f"{hv['name']} {hv['address']} {hv['city_id']}".lower()
        if q in haystack:
            _add_local(hv["name"], f"{hv['name']}, {hv['address']}", hv["lat"], hv["lng"], hv["city_id"])

    # 2. Live worldwide OpenStreetMap autocomplete: Photon first, Nominatim fallback
    bias_key = f"{round(bias_lat, 1)},{round(bias_lng, 1)}" if (bias_lat is not None and bias_lng is not None) else (city_id or "global")
    cache_key = f"{q}:{bias_key}"
    remote_matches: list[dict[str, Any]] = []
    cached = _GEO_CACHE.get(cache_key)
    if cached is not None:
        remote_matches = cached
    elif len(local_matches) < limit:
        remote_matches = await _query_photon(
            query.strip(),
            city_id=city_id,
            bias_lat=bias_lat,
            bias_lng=bias_lng,
            limit=6,
        )
        if len(remote_matches) < 2:
            nom = await _query_nominatim(query.strip(), limit=5)
            remote_matches.extend(nom)
        _GEO_CACHE.set(cache_key, remote_matches)

    combined = list(local_matches)
    for item in remote_matches:
        key = f"{item['name'].lower()}:{round(item['lat'], 3)}:{round(item['lng'], 3)}"
        if item["name"].lower() not in seen_keys and key not in seen_keys:
            seen_keys.add(item["name"].lower())
            seen_keys.add(key)
            combined.append(item)

    return combined[:limit]


# Backward-compatible alias
search_places_india = search_places_worldwide
