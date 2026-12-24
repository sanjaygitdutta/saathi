from __future__ import annotations

import math
import time
from typing import Any

import httpx

from .config import OVERPASS_BASE_URL
from .database import query_havens_in_bbox
from .security import BoundedTTLCache
from .seed_data import infer_city_id

# Memory-bounded cache for Overpass pan-India queries
_OVERPASS_CACHE: BoundedTTLCache[list[dict[str, Any]]] = BoundedTTLCache(maxsize=300, ttl_sec=1800)


def haversine_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371000.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


async def fetch_live_osm_havens(lat: float, lng: float, radius_m: int = 1800) -> list[dict[str, Any]]:
    """Query Overpass OSM for real 24x7 police stations, hospitals, pharmacies, and transit hubs anywhere worldwide."""
    cache_key = f"{round(lat, 2)}:{round(lng, 2)}:{radius_m}"
    cached = _OVERPASS_CACHE.get(cache_key)
    if cached is not None:
        return cached

    query = f"""
    [out:json][timeout:6];
    (
      node["amenity"="police"](around:{radius_m},{lat},{lng});
      node["amenity"="hospital"](around:{radius_m},{lat},{lng});
      node["station"="subway"](around:{radius_m},{lat},{lng});
      node["railway"="subway_entrance"](around:{radius_m},{lat},{lng});
      node["amenity"="pharmacy"]["opening_hours"~"24/7"](around:{radius_m},{lat},{lng});
    );
    out body 25;
    """
    try:
        async with httpx.AsyncClient(timeout=5.5) as client:
            resp = await client.post(
                OVERPASS_BASE_URL,
                data={"data": query},
                headers={"User-Agent": "SaathiGlobalSafetyApp/2.0"},
            )
            if resp.status_code != 200:
                return []
            payload = resp.json()
    except Exception:
        return []

    city_id = infer_city_id(lat, lng)
    results: list[dict[str, Any]] = []
    for el in payload.get("elements", []):
        tags = el.get("tags", {})
        name = tags.get("name") or tags.get("name:en")
        if not name:
            continue
        el_lat = el.get("lat")
        el_lng = el.get("lon")
        if el_lat is None or el_lng is None:
            continue

        amenity = tags.get("amenity", "")
        default_emg = "911" if (-170.0 <= lng <= -50.0 and lat >= 14.0) else ("000" if (-45.0 <= lat <= -10.0 and 112.0 <= lng <= 155.0) else "112")
        if amenity == "police":
            kind = "police"
            phone = tags.get("phone") or default_emg
        elif amenity == "hospital":
            kind = "hospital"
            phone = tags.get("phone") or default_emg
        elif amenity == "pharmacy":
            kind = "pharmacy_24x7"
            phone = tags.get("phone") or default_emg
        else:
            kind = "metro"
            phone = default_emg

        address = tags.get("addr:street") or tags.get("addr:full") or tags.get("addr:suburb") or "OpenStreetMap Verified Location"
        results.append(
            {
                "id": f"osm-{el.get('id')}",
                "city_id": city_id,
                "name": name,
                "kind": kind,
                "lat": float(el_lat),
                "lng": float(el_lng),
                "address": address,
                "phone": phone,
                "open_24x7": True,
            }
        )

    _OVERPASS_CACHE.set(cache_key, results)
    return results


async def get_havens_near_bbox(
    min_lat: float,
    max_lat: float,
    min_lng: float,
    max_lng: float,
    include_live_osm: bool = True,
) -> list[dict[str, Any]]:
    local = query_havens_in_bbox(min_lat, max_lat, min_lng, max_lng, limit=120)
    if not include_live_osm or len(local) >= 6:
        return local

    # For areas across India with sparse local seed data, enrich live from OSM Overpass
    mid_lat = (min_lat + max_lat) / 2.0
    mid_lng = (min_lng + max_lng) / 2.0
    osm_havens = await fetch_live_osm_havens(mid_lat, mid_lng, radius_m=2200)

    merged = list(local)
    for item in osm_havens:
        if not any(haversine_m(item["lat"], item["lng"], ex["lat"], ex["lng"]) < 80 for ex in merged):
            merged.append(item)
    return merged
