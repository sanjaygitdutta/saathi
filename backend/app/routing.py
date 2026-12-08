from __future__ import annotations

import asyncio
import math
from datetime import datetime, timezone
from typing import Any, Literal

import httpx

from .config import OSRM_BASE_URL, OSRM_FOOT_BASE_URL
from .database import query_incidents_in_bbox
from .lighting import fetch_osm_lighting_signals
from .models import (
    IncidentRecord,
    LatLng,
    RouteCandidate,
    RouteResponse,
    RouteRiskAlert,
    RouteSegment,
    RouteStep,
    SafeHaven,
)
from .safe_havens import get_havens_near_bbox, haversine_m
from .seed_data import infer_city_id

CATEGORY_WEIGHTS: dict[str, float] = {
    "stalking": 1.50,
    "harassment": 1.42,
    "theft_snatching": 1.25,
    "isolated_stretch": 1.20,
    "poor_lighting": 1.18,
    "unsafe_transit": 1.12,
    "positive_patrol": 0.0,
}

CATEGORY_LABELS: dict[str, tuple[str, str, str, str]] = {
    "poor_lighting": (
        "Poorly lit stretch",
        "Caution ahead: poorly lit stretch reported nearby. Keep to the main sidewalk and stay alert.",
        "Aage savdhaan: yahan kam roshni report hui hai. Main footpath par chalein aur satark rahein.",
        "आगे सावधान: इस रास्ते पर कम रोशनी रिपोर्ट हुई है। मुख्य फुटपाथ पर चलें और सतर्क रहें।",
    ),
    "harassment": (
        "Harassment risk zone",
        "Safety notice: prior harassment reported near this junction. Consider calling Saathi companion or sticking to active shops.",
        "Suraksha alert: is mod ke paas pehle chhed-chhad report hui hai. Main road aur khuli dukano ke paas rahein.",
        "सुरक्षा अलर्ट: इस मोड़ के पास पहले छेड़छाड़ की शिकायत हुई है। मुख्य सड़क और खुली दुकानों के पास चलें।",
    ),
    "isolated_stretch": (
        "Isolated low-footfall area",
        "Heads up: entering a quieter stretch with low night footfall. Saathi is tracking your walk.",
        "Dhyaan dein: aage sunsaan rasta hai jahan raat ko bheed kam hoti hai. Saathi aapke saath hai.",
        "ध्यान दें: आगे सुनसान रास्ता है जहाँ रात में भीड़ कम रहती है। साथी आपके साथ है।",
    ),
    "stalking": (
        "Suspicious activity alert",
        "High caution: suspicious following reported nearby. Keep your phone ready and move toward the lit main road.",
        "Vishesh savdhaani: yahan peeche aane ki ghatna report hui hai. Phone haath mein rakhein aur roshni wali sadak par chalein.",
        "विशेष सावधानी: यहाँ पीछा करने की घटना रिपोर्ट हुई है। फोन हाथ में रखें और रोशनी वाली मुख्य सड़क की ओर चलें।",
    ),
    "theft_snatching": (
        "Snatching alert area",
        "Caution: phone snatching reported near this corner. Keep valuables secure on the inner side of the footpath.",
        "Savdhaan: is kone par phone snatching report hui hai. Apna phone aur bag surakshit rakhein.",
        "सावधान: इस मोड़ पर फोन छीनने की घटना हुई है। अपना फोन और बैग सुरक्षित रखें।",
    ),
    "unsafe_transit": (
        "Unlit transit stop",
        "Notice: dimly lit transit stand ahead. Prefer verified autos or wait near the nearest metro or police post.",
        "Suchna: aage kam roshni wala auto ya bus stop hai. Verified transport ya metro gate ka upyog karein.",
        "सूचना: आगे कम रोशनी वाला ऑटो या बस स्टॉप है। मेट्रो गेट या पुलिस पोस्ट के पास रुकें।",
    ),
}

HAVEN_BONUS: dict[str, float] = {
    "pink_booth": 16.0,
    "police": 14.0,
    "hospital": 10.0,
    "metro": 9.0,
    "pharmacy_24x7": 6.0,
}


def _densify_polyline(coords: list[list[float]], step_m: float = 65.0) -> list[list[float]]:
    """Interpolate polyline points so spatial safety checks sample every ~65 meters."""
    if len(coords) < 2:
        return coords
    out: list[list[float]] = [coords[0]]
    for i in range(len(coords) - 1):
        lat1, lng1 = coords[i]
        lat2, lng2 = coords[i + 1]
        seg_len = haversine_m(lat1, lng1, lat2, lng2)
        if seg_len <= step_m:
            out.append([lat2, lng2])
            continue
        steps = max(2, int(math.ceil(seg_len / step_m)))
        for s in range(1, steps + 1):
            t = s / steps
            out.append([lat1 + (lat2 - lat1) * t, lng1 + (lng2 - lng1) * t])
    return out


def _polyline_length_m(coords: list[list[float]]) -> float:
    total = 0.0
    for i in range(len(coords) - 1):
        total += haversine_m(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1])
    return total


def _recency_weight(reported_at_iso: str) -> float:
    try:
        dt = datetime.fromisoformat(reported_at_iso.replace("Z", "+00:00"))
        age_days = max(0.0, (datetime.now(timezone.utc) - dt).total_seconds() / 86400.0)
        return 0.55 + 0.45 * math.exp(-age_days / 75.0)
    except Exception:
        return 0.75


def _perpendicular_waypoint(
    origin: LatLng,
    dest: LatLng,
    side: float,
    offset_ratio: float = 0.24,
) -> tuple[float, float]:
    mid_lat = (origin.lat + dest.lat) / 2.0
    mid_lng = (origin.lng + dest.lng) / 2.0
    dlat = dest.lat - origin.lat
    dlng = dest.lng - origin.lng
    cos_lat = max(0.25, math.cos(math.radians(mid_lat)))
    # Convert to roughly metric plane
    dx = dlng * cos_lat
    dy = dlat
    norm = math.hypot(dx, dy)
    if norm < 1e-6:
        return mid_lat, mid_lng
    # Perpendicular vector (-dy, dx)
    px = -dy / norm
    py = dx / norm
    shift = max(0.0022, min(0.011, norm * offset_ratio))
    wp_lat = mid_lat + side * py * shift
    wp_lng = mid_lng + side * (px / cos_lat) * shift
    return round(wp_lat, 6), round(wp_lng, 6)


def _format_osrm_instruction(step: dict[str, Any]) -> str:
    man = step.get("maneuver", {})
    mtype = str(man.get("type", "continue"))
    mod = str(man.get("modifier", "")).replace("_", " ").strip()
    street = str(step.get("name", "")).strip()
    on_street = f" onto {street}" if street else ""

    if mtype == "depart":
        return f"Start walking{(' along ' + street) if street else ''}"
    if mtype == "arrive":
        return "Arrive at your destination"
    if mtype in ("roundabout", "rotary"):
        exit_num = man.get("exit")
        return f"Take exit {exit_num or 1} at the roundabout{on_street}"
    if mtype == "turn":
        return f"Turn {mod or 'ahead'}{on_street}"
    if mtype == "end of road":
        return f"At the end of the road, turn {mod or 'ahead'}{on_street}"
    if mtype == "fork":
        return f"Keep {mod or 'straight'} at the fork{on_street}"
    if mtype == "new name":
        return f"Continue{on_street}"
    if mod and mod != "straight":
        return f"Bear {mod}{on_street}"
    return f"Continue straight{on_street}"


def _extract_osrm_steps(route: dict[str, Any]) -> list[RouteStep]:
    out: list[RouteStep] = []
    for leg in route.get("legs", []):
        for st in leg.get("steps", []):
            man = st.get("maneuver", {})
            loc = man.get("location", [])
            if len(loc) < 2:
                continue
            dist = float(st.get("distance", 0.0))
            mtype = str(man.get("type", "continue"))
            # Skip tiny 0m duplicate maneuver unless arrive/depart
            if dist < 5.0 and mtype not in ("depart", "arrive"):
                continue
            out.append(
                RouteStep(
                    instruction=_format_osrm_instruction(st),
                    street_name=str(st.get("name", "")).strip(),
                    distance_m=round(dist, 0),
                    duration_sec=round(max(10.0, dist / 1.28), 0),
                    maneuver_type=mtype,
                    modifier=man.get("modifier"),
                    lat=float(loc[1]),
                    lng=float(loc[0]),
                )
            )
    return out[:40]


async def _query_osrm_single(
    client: httpx.AsyncClient,
    base_url: str,
    waypoints: list[tuple[float, float]],
    alternatives: bool = False,
) -> list[tuple[list[list[float]], float, float, list[RouteStep]]]:
    """Query an OSRM foot endpoint (returns list of (coords[[lat,lng]], dist_m, duration_s, steps))."""
    coord_str = ";".join(f"{lng:.6f},{lat:.6f}" for lat, lng in waypoints)
    url = f"{base_url}/route/v1/foot/{coord_str}"
    params = {
        "overview": "full",
        "geometries": "geojson",
        "alternatives": "true" if alternatives else "false",
        "steps": "true",
    }
    try:
        resp = await client.get(url, params=params)
        if resp.status_code != 200:
            return []
        data = resp.json()
        if data.get("code") != "Ok":
            return []
        parsed: list[tuple[list[list[float]], float, float, list[RouteStep]]] = []
        for route in data.get("routes", []):
            geom = route.get("geometry", {}).get("coordinates", [])
            if len(geom) < 2:
                continue
            latlngs = [[float(pt[1]), float(pt[0])] for pt in geom]
            dist_m = float(route.get("distance", _polyline_length_m(latlngs)))
            walk_sec = max(60.0, dist_m / 1.28)
            steps = _extract_osrm_steps(route)
            parsed.append((latlngs, dist_m, walk_sec, steps))
        return parsed
    except Exception:
        return []


async def _query_osrm(
    client: httpx.AsyncClient,
    waypoints: list[tuple[float, float]],
    alternatives: bool = False,
) -> list[tuple[list[list[float]], float, float, list[RouteStep]]]:
    """Try true pedestrian OSM routed-foot first, then automatically fall back to public OSRM."""
    primary = await _query_osrm_single(client, OSRM_FOOT_BASE_URL, waypoints, alternatives=alternatives)
    if primary:
        return primary
    return await _query_osrm_single(client, OSRM_BASE_URL, waypoints, alternatives=alternatives)


def _build_fallback_routes(
    origin: LatLng,
    dest: LatLng,
    havens: list[dict[str, Any]],
) -> list[tuple[list[list[float]], float, float, Literal["fallback_grid"], list[RouteStep]]]:
    """Generate realistic Manhattan-like street-grid polylines if OSRM is unreachable."""
    candidates: list[tuple[list[list[float]], float, float, Literal["fallback_grid"], list[RouteStep]]] = []

    def _street_arc(wp_lat: float, wp_lng: float) -> tuple[list[list[float]], float, float, Literal["fallback_grid"], list[RouteStep]]:
        pts = [
            [origin.lat, origin.lng],
            [origin.lat + (wp_lat - origin.lat) * 0.55, origin.lng + (wp_lng - origin.lng) * 0.25],
            [wp_lat, wp_lng],
            [wp_lat + (dest.lat - wp_lat) * 0.45, wp_lng + (dest.lng - wp_lng) * 0.78],
            [dest.lat, dest.lng],
        ]
        dense = _densify_polyline(pts, step_m=80.0)
        dist = _polyline_length_m(dense)
        steps = [
            RouteStep(
                instruction="Start walking along the main corridor",
                street_name="Main Road",
                distance_m=round(dist * 0.5, 0),
                duration_sec=round((dist * 0.5) / 1.28, 0),
                maneuver_type="depart",
                lat=origin.lat,
                lng=origin.lng,
            ),
            RouteStep(
                instruction="Continue toward your destination",
                street_name="Connecting Avenue",
                distance_m=round(dist * 0.5, 0),
                duration_sec=round((dist * 0.5) / 1.28, 0),
                maneuver_type="continue",
                lat=wp_lat,
                lng=wp_lng,
            ),
            RouteStep(
                instruction="Arrive at your destination",
                street_name="",
                distance_m=0,
                duration_sec=0,
                maneuver_type="arrive",
                lat=dest.lat,
                lng=dest.lng,
            ),
        ]
        return dense, dist, max(60.0, dist / 1.28), "fallback_grid", steps

    mid_lat = (origin.lat + dest.lat) / 2.0
    mid_lng = (origin.lng + dest.lng) / 2.0
    candidates.append(_street_arc(mid_lat, mid_lng))

    left_wp = _perpendicular_waypoint(origin, dest, side=1.0, offset_ratio=0.28)
    right_wp = _perpendicular_waypoint(origin, dest, side=-1.0, offset_ratio=0.28)
    candidates.append(_street_arc(*left_wp))
    candidates.append(_street_arc(*right_wp))

    if havens:
        best_h = min(havens, key=lambda h: haversine_m(h["lat"], h["lng"], mid_lat, mid_lng))
        if haversine_m(best_h["lat"], best_h["lng"], mid_lat, mid_lng) < 1800:
            candidates.append(_street_arc(best_h["lat"], best_h["lng"]))

    return candidates


def _route_signature(coords: list[list[float]]) -> tuple[float, float, float, float]:
    n = len(coords)
    q1 = coords[n // 3]
    q2 = coords[(2 * n) // 3]
    return (round(q1[0], 3), round(q1[1], 3), round(q2[0], 3), round(q2[1], 3))


def _is_too_similar(c1: list[list[float]], c2: list[list[float]]) -> bool:
    if len(c1) < 3 or len(c2) < 3:
        return True
    s1 = _route_signature(c1)
    s2 = _route_signature(c2)
    d1 = haversine_m(s1[0], s1[1], s2[0], s2[1])
    d2 = haversine_m(s1[2], s1[3], s2[2], s2[3])
    return (d1 + d2) / 2.0 < 95.0


def _score_candidate(
    idx: int,
    coords: list[list[float]],
    dist_m: float,
    duration_sec: float,
    source: Literal["osrm", "osrm_detour", "fallback_grid"],
    steps: list[RouteStep],
    incidents: list[dict[str, Any]],
    havens: list[dict[str, Any]],
    lit_signals: list[dict[str, Any]],
    travel_hour: int,
) -> dict[str, Any]:
    is_night = travel_hour >= 20 or travel_hour < 6
    is_late_night = travel_hour >= 22 or travel_hour < 5
    night_mult = 1.48 if is_late_night else (1.28 if is_night else 0.72)

    sampled = _densify_polyline(coords, step_m=65.0)
    neg_incidents = [inc for inc in incidents if not inc["is_positive"] and not inc.get("resolved")]
    pos_incidents = [inc for inc in incidents if inc["is_positive"]]

    # Match real OpenStreetMap lit=yes / lit=no street ways along route
    matched_lit = 0
    matched_unlit = 0
    for sig in lit_signals:
        if any(
            abs(sig["lat"] - pt[0]) < 0.0018
            and abs(sig["lng"] - pt[1]) < 0.0018
            and haversine_m(sig["lat"], sig["lng"], pt[0], pt[1]) < 140.0
            for pt in sampled[::2]
        ):
            if sig["lit"]:
                matched_lit += 1
            else:
                matched_unlit += 1

    point_scores: list[float] = []
    point_lighting_penalties: list[float] = []
    point_haven_bonuses: list[float] = []
    touched_incidents: dict[int, tuple[dict[str, Any], float]] = {}
    touched_havens: dict[str, tuple[dict[str, Any], float]] = {}

    for pt in sampled:
        plat, plng = pt
        risk = 0.0
        light_pen = 0.0

        for inc in neg_incidents:
            # Fast bounding-box reject (~350m)
            if abs(inc["lat"] - plat) > 0.0035 or abs(inc["lng"] - plng) > 0.0038:
                continue
            d = haversine_m(plat, plng, inc["lat"], inc["lng"])
            if d > 260.0:
                continue

            cat = inc["category"]
            cat_w = CATEGORY_WEIGHTS.get(cat, 1.1)
            rec_w = _recency_weight(inc["reported_at"])
            tod_boost = 1.25 if (is_night and cat in ("poor_lighting", "isolated_stretch")) else 1.0
            decay = math.exp(-d / 115.0)
            contrib = inc["severity"] * 3.1 * cat_w * rec_w * tod_boost * night_mult * decay
            risk += contrib

            if cat in ("poor_lighting", "isolated_stretch"):
                light_pen += contrib * 0.85

            if d <= 155.0:
                prev = touched_incidents.get(inc["id"])
                if prev is None or d < prev[1]:
                    touched_incidents[inc["id"]] = (inc, d)

        # Positive community patrol observations reduce perceived risk
        pos_bonus = 0.0
        for pinc in pos_incidents:
            if abs(pinc["lat"] - plat) > 0.0025 or abs(pinc["lng"] - plng) > 0.0028:
                continue
            d = haversine_m(plat, plng, pinc["lat"], pinc["lng"])
            if d < 180.0:
                pos_bonus += 6.5 * math.exp(-d / 110.0)

        # Safe haven proximity bonus
        haven_b = 0.0
        for hv in havens:
            if abs(hv["lat"] - plat) > 0.0045 or abs(hv["lng"] - plng) > 0.0048:
                continue
            d = haversine_m(plat, plng, hv["lat"], hv["lng"])
            if d <= 360.0:
                bonus = HAVEN_BONUS.get(hv["kind"], 6.0) * math.exp(-d / 190.0)
                haven_b += bonus
                prev_h = touched_havens.get(hv["id"])
                if prev_h is None or d < prev_h[1]:
                    touched_havens[hv["id"]] = (hv, d)

        haven_b = min(20.0, haven_b + pos_bonus)
        # Base score at night starts slightly lower (82) vs daytime (90)
        base = 82.0 if is_night else 90.0
        # Smooth saturation so dense clusters create strong penalty without clipping every route to 0
        risk_penalty = 62.0 * (1.0 - math.exp(-risk / 42.0))
        local_score = max(14.0, min(98.0, base - risk_penalty + haven_b * 0.82))

        point_scores.append(local_score)
        point_lighting_penalties.append(min(55.0, light_pen))
        point_haven_bonuses.append(haven_b)

    # Aggregate route score: blend average safety (65%) + worst-quartile exposure (35%)
    # because one very dark/dangerous pinch-point matters a lot to a night walker!
    sorted_scores = sorted(point_scores)
    q_idx = max(1, len(sorted_scores) // 4)
    worst_q_avg = sum(sorted_scores[:q_idx]) / q_idx
    mean_score = sum(point_scores) / max(1, len(point_scores))
    overall_score = int(round(max(18.0, min(97.0, mean_score * 0.65 + worst_q_avg * 0.35))))

    avg_light_pen = sum(point_lighting_penalties) / max(1, len(point_lighting_penalties))
    osm_light_adj = min(10.0, matched_lit * 2.5) - min(14.0, matched_unlit * 4.5)
    lighting_score = int(round(max(20.0, min(98.0, (86.0 if is_night else 94.0) - avg_light_pen * 1.15 + osm_light_adj))))
    if is_night and (matched_lit > 0 or matched_unlit > 0):
        overall_score = int(round(max(18.0, min(97.0, overall_score + osm_light_adj * 0.4))))

    avg_haven = sum(point_haven_bonuses) / max(1, len(point_haven_bonuses))
    haven_coverage_score = int(round(max(18.0, min(98.0, 26.0 + avg_haven * 4.1 + min(22.0, len(touched_havens) * 5.5)))))

    risk_grade: Literal["Safe", "Moderate", "Caution"] = (
        "Safe" if overall_score >= 72 else ("Moderate" if overall_score >= 52 else "Caution")
    )

    # Build contiguous color-coded segments for map rendering
    segments: list[RouteSegment] = []
    if len(sampled) >= 2:
        def _level(sc: float) -> Literal["safe", "moderate", "caution"]:
            return "safe" if sc >= 70 else ("moderate" if sc >= 50 else "caution")

        cur_level = _level(point_scores[0])
        cur_pts = [sampled[0]]
        cur_scores = [point_scores[0]]

        for i in range(1, len(sampled)):
            lvl = _level(point_scores[i])
            cur_pts.append(sampled[i])
            cur_scores.append(point_scores[i])
            if lvl != cur_level and len(cur_pts) >= 2:
                segments.append(
                    RouteSegment(
                        coordinates=cur_pts,
                        safety_score=round(sum(cur_scores) / len(cur_scores), 1),
                        risk_level=cur_level,
                    )
                )
                cur_level = lvl
                cur_pts = [sampled[i]]
                cur_scores = [point_scores[i]]
        if len(cur_pts) >= 2:
            segments.append(
                RouteSegment(
                    coordinates=cur_pts,
                    safety_score=round(sum(cur_scores) / len(cur_scores), 1),
                    risk_level=cur_level,
                )
            )

    # Build top deduplicated proximity voice alerts (spaced >= 140m apart so voice doesn't spam)
    sorted_alerts_raw = sorted(
        touched_incidents.values(),
        key=lambda x: (-x[0]["severity"], x[1]),
    )
    alerts: list[RouteRiskAlert] = []
    for inc, dist in sorted_alerts_raw:
        if len(alerts) >= 6:
            break
        if any(haversine_m(inc["lat"], inc["lng"], a.lat, a.lng) < 135.0 for a in alerts):
            continue
        title, voice_en, voice_hi, voice_hi_dev = CATEGORY_LABELS.get(
            inc["category"],
            (
                "Reported caution area",
                "Caution ahead: a safety report was logged nearby. Stay alert.",
                "Aage savdhaan: yahan suraksha report darj hui hai. Satark rahein.",
                "आगे सावधान: यहाँ सुरक्षा रिपोर्ट दर्ज हुई है। सतर्क रहें।",
            ),
        )
        alerts.append(
            RouteRiskAlert(
                incident_id=inc["id"],
                lat=inc["lat"],
                lng=inc["lng"],
                category=inc["category"],
                severity=inc["severity"],
                distance_from_route_m=round(dist, 1),
                message=f"{title}: {inc['description']}",
                voice_prompt_en=voice_en,
                voice_prompt_hi=voice_hi,
                voice_prompt_hi_dev=voice_hi_dev,
            )
        )

    # Nearby safe havens sorted by proximity to route
    nearby_havens_list = [
        SafeHaven(**{**hv, "distance_m": round(dist, 0)})
        for hv, dist in sorted(touched_havens.values(), key=lambda x: x[1])[:8]
    ]

    # Human-readable highlights & warnings
    highlights: list[str] = []
    warnings: list[str] = []

    police_havens = [h for h in nearby_havens_list if h.kind in ("police", "pink_booth")]
    if police_havens:
        highlights.append(f"Passes near {police_havens[0].name} ({int(police_havens[0].distance_m or 0)}m)")
    metro_hosp = [h for h in nearby_havens_list if h.kind in ("metro", "hospital")]
    if metro_hosp:
        highlights.append(f"Close to {metro_hosp[0].name} (24x7 activity)")
    if matched_lit >= 2:
        highlights.append(f"OpenStreetMap confirms {matched_lit} lit street segments along path")
    if lighting_score >= 72:
        highlights.append("Higher streetlight visibility & main-road coverage")
    if len(touched_incidents) <= 3:
        highlights.append("Minimal reported night-time incidents along this path")

    if not highlights:
        highlights.append("Continuous urban footpath connectivity")

    high_sev = [inc for inc, _ in touched_incidents.values() if inc["severity"] >= 4]
    dark_cnt = sum(1 for inc, _ in touched_incidents.values() if inc["category"] in ("poor_lighting", "isolated_stretch"))
    if matched_unlit >= 1:
        warnings.append(f"OSM tags {matched_unlit} unlit road segment(s) on this path")
    if high_sev:
        warnings.append(f"{len(high_sev)} high-severity safety report(s) within 150m")
    if dark_cnt >= 3:
        warnings.append(f"Crosses {dark_cnt} dimly lit or isolated street report(s)")
    if not nearby_havens_list:
        warnings.append("Limited police booths or 24x7 safe havens directly on route")

    cat_breakdown: dict[str, int] = {}
    for inc, _ in touched_incidents.values():
        cat = inc["category"]
        cat_breakdown[cat] = cat_breakdown.get(cat, 0) + 1

    return {
        "raw_id": f"route-{idx}",
        "safety_score": overall_score,
        "risk_grade": risk_grade,
        "lighting_score": lighting_score,
        "haven_coverage_score": haven_coverage_score,
        "osm_lit_ways_count": matched_lit,
        "osm_unlit_ways_count": matched_unlit,
        "distance_m": round(dist_m, 1),
        "duration_min": round(duration_sec / 60.0, 1),
        "coordinates": coords,
        "segments": segments,
        "steps": steps,
        "highlights": highlights[:3],
        "warnings": warnings[:3],
        "alerts": alerts,
        "nearby_havens": nearby_havens_list,
        "incident_exposure_count": len(touched_incidents),
        "category_breakdown": cat_breakdown,
        "routing_source": source,
    }


async def compute_safe_routes(
    origin: LatLng,
    destination: LatLng,
    travel_hour: int = 22,
    city_id: str | None = None,
) -> RouteResponse:
    resolved_city = city_id or infer_city_id(
        (origin.lat + destination.lat) / 2.0,
        (origin.lng + destination.lng) / 2.0,
    )

    # Bounding box padded by ~1.5km around origin-destination corridor
    pad = max(0.014, abs(origin.lat - destination.lat) * 0.55 + abs(origin.lng - destination.lng) * 0.55)
    min_lat = min(origin.lat, destination.lat) - pad
    max_lat = max(origin.lat, destination.lat) + pad
    min_lng = min(origin.lng, destination.lng) - pad
    max_lng = max(origin.lng, destination.lng) + pad

    incidents = query_incidents_in_bbox(min_lat, max_lat, min_lng, max_lng, include_positive=True, include_resolved=False, limit=450)
    havens, lit_signals = await asyncio.gather(
        get_havens_near_bbox(min_lat, max_lat, min_lng, max_lng, include_live_osm=True),
        fetch_osm_lighting_signals(min_lat, max_lat, min_lng, max_lng),
    )

    # Always infer city strictly from actual route coordinates so cross-city searches auto-sync!
    resolved_city = infer_city_id(
        (origin.lat + destination.lat) / 2.0,
        (origin.lng + destination.lng) / 2.0,
    )

    # Generate smart waypoints so we find genuinely distinct street routes (including safe-haven-guided paths!)
    mid_lat = (origin.lat + destination.lat) / 2.0
    mid_lng = (origin.lng + destination.lng) / 2.0
    left_wp = _perpendicular_waypoint(origin, destination, side=1.0, offset_ratio=0.22)
    right_wp = _perpendicular_waypoint(origin, destination, side=-1.0, offset_ratio=0.22)

    # Also try steering via a nearby Police / Pink Booth / Metro safe haven if one is reasonably in the corridor
    haven_wp: tuple[float, float] | None = None
    direct_dist = haversine_m(origin.lat, origin.lng, destination.lat, destination.lng)
    priority_havens = [h for h in havens if h["kind"] in ("pink_booth", "police", "metro", "hospital")]
    if priority_havens:
        best_hv = min(
            priority_havens,
            key=lambda h: haversine_m(h["lat"], h["lng"], mid_lat, mid_lng),
        )
        hv_detour_dist = (
            haversine_m(origin.lat, origin.lng, best_hv["lat"], best_hv["lng"])
            + haversine_m(best_hv["lat"], best_hv["lng"], destination.lat, destination.lng)
        )
        if hv_detour_dist <= max(direct_dist * 2.0, direct_dist + 950.0):
            haven_wp = (best_hv["lat"], best_hv["lng"])

    raw_candidates: list[tuple[list[list[float]], float, float, Literal["osrm", "osrm_detour", "fallback_grid"], list[RouteStep]]] = []

    async with httpx.AsyncClient(timeout=5.5, headers={"User-Agent": "SaathiIndiaSafetyNav/1.0"}) as client:
        tasks = [
            _query_osrm(client, [(origin.lat, origin.lng), (destination.lat, destination.lng)], alternatives=True),
            _query_osrm(client, [(origin.lat, origin.lng), left_wp, (destination.lat, destination.lng)], alternatives=False),
            _query_osrm(client, [(origin.lat, origin.lng), right_wp, (destination.lat, destination.lng)], alternatives=False),
        ]
        if haven_wp:
            tasks.append(
                _query_osrm(client, [(origin.lat, origin.lng), haven_wp, (destination.lat, destination.lng)], alternatives=False)
            )
        results = await asyncio.gather(*tasks, return_exceptions=True)

        max_ratio = 3.2 if direct_dist < 2200 else 2.5
        for t_idx, res in enumerate(results):
            if isinstance(res, Exception) or not res:
                continue
            src: Literal["osrm", "osrm_detour"] = "osrm" if t_idx == 0 else "osrm_detour"
            for coords, dist_m, dur_s, steps in res:
                # Avoid wild detours while preserving real street-level alternatives
                if direct_dist > 350 and dist_m > direct_dist * max_ratio:
                    continue
                if not any(_is_too_similar(coords, existing[0]) for existing in raw_candidates):
                    raw_candidates.append((coords, dist_m, dur_s, src, steps))

    # Only fall back to synthetic grid routes if OSRM is unreachable/returns zero routes
    if not raw_candidates:
        raw_candidates = _build_fallback_routes(origin, destination, havens)

    scored = [
        _score_candidate(i, c, d, dur, src, steps, incidents, havens, lit_signals, travel_hour)
        for i, (c, d, dur, src, steps) in enumerate(raw_candidates)
    ]

    # Select up to 3 distinct hero routes: Safest, Balanced, Fastest
    fastest_min = min(r["duration_min"] for r in scored)
    safest = max(scored, key=lambda r: (r["safety_score"], -r["duration_min"]))
    fastest = min(scored, key=lambda r: (r["duration_min"], -r["safety_score"]))

    selected: list[tuple[Literal["Safest Route", "Balanced Route", "Fastest Route"], bool, dict[str, Any]]] = [
        ("Safest Route", True, safest)
    ]
    used_ids = {safest["raw_id"]}

    remaining = [r for r in scored if r["raw_id"] not in used_ids]
    if remaining:
        if fastest["raw_id"] not in used_ids:
            # Find a balanced candidate if there's a 3rd route
            others = [r for r in remaining if r["raw_id"] != fastest["raw_id"]]
            if others:
                balanced = max(others, key=lambda r: r["safety_score"] - (r["duration_min"] - fastest_min) * 2.2)
                selected.append(("Balanced Route", False, balanced))
                used_ids.add(balanced["raw_id"])
            selected.append(("Fastest Route", False, fastest))
            used_ids.add(fastest["raw_id"])
        else:
            # Safest was also the fastest! Pick best runner-ups cleanly
            remaining_sorted = sorted(remaining, key=lambda r: -r["safety_score"])
            selected.append(("Balanced Route", False, remaining_sorted[0]))
            if len(remaining_sorted) > 1:
                selected.append(("Fastest Route", False, remaining_sorted[1]))

    final_routes: list[RouteCandidate] = []
    for idx, (label, is_rec, item) in enumerate(selected):
        delta = round(max(0.0, item["duration_min"] - fastest_min), 1)
        final_routes.append(
            RouteCandidate(
                id=f"{label.lower().replace(' ', '-')}-{idx}",
                label=label,
                recommended=is_rec,
                safety_score=item["safety_score"],
                risk_grade=item["risk_grade"],
                lighting_score=item["lighting_score"],
                haven_coverage_score=item["haven_coverage_score"],
                osm_lit_ways_count=item["osm_lit_ways_count"],
                osm_unlit_ways_count=item["osm_unlit_ways_count"],
                distance_m=item["distance_m"],
                duration_min=item["duration_min"],
                time_delta_min=delta,
                coordinates=item["coordinates"],
                segments=item["segments"],
                steps=item["steps"],
                highlights=item["highlights"],
                warnings=item["warnings"],
                alerts=item["alerts"],
                nearby_havens=item["nearby_havens"],
                incident_exposure_count=item["incident_exposure_count"],
                category_breakdown=item["category_breakdown"],
                routing_source=item["routing_source"],
            )
        )

    return RouteResponse(
        origin=origin,
        destination=destination,
        travel_hour=travel_hour,
        is_night_mode=(travel_hour >= 20 or travel_hour < 6),
        city_id=resolved_city,
        routes=final_routes,
        nearby_incidents=[IncidentRecord(**inc) for inc in incidents[:260]],
        nearby_havens=[SafeHaven(**hv) for hv in havens[:60]],
    )
