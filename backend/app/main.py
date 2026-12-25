from __future__ import annotations

from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, Header, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse

from .companion import generate_companion_reply
from .config import CORS_ORIGINS, GEMINI_API_KEY, IS_PRODUCTION
from .hosted_pages import PRIVACY_HTML, TERMS_HTML, render_live_tracker_html
from .database import (
    confirm_incident,
    create_checkin,
    create_live_trip,
    extend_checkin,
    flag_incident,
    get_city_counts,
    get_live_trip,
    init_db,
    insert_incident,
    list_checkins,
    query_havens_by_city,
    query_incidents_by_city,
    query_incidents_in_bbox,
    resolve_incident,
    update_checkin_status,
    update_live_trip,
)
from .geocoding import search_places_worldwide
from .models import (
    CheckInCreateRequest,
    CheckInRecord,
    CityInfo,
    CompanionChatRequest,
    CompanionChatResponse,
    GeocodeResult,
    IncidentCreateRequest,
    IncidentRecord,
    LiveTripCreateRequest,
    LiveTripCreateResponse,
    LiveTripRecord,
    LiveTripUpdateRequest,
    RouteRequest,
    RouteResponse,
    SafeHaven,
)
from .routing import compute_safe_routes
from .safe_havens import get_havens_near_bbox, haversine_m
from .security import (
    RateLimitMiddleware,
    SecurityHeadersMiddleware,
    get_voter_hash,
    require_device_token,
    validate_community_report_text,
)
from .seed_data import CITIES


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Saathi AI — Worldwide Women's Night Safety Navigation API",
    description="Global safety-aware pedestrian routing, live OpenStreetMap lighting intelligence, risk heatmaps, 24x7 verified safe havens, live family trip tracking, community reporting, smart check-ins, and 5-language AI safety companion.",
    version="2.1.0",
    docs_url=None if IS_PRODUCTION else "/docs",
    redoc_url=None if IS_PRODUCTION else "/redoc",
    openapi_url=None if IS_PRODUCTION else "/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RateLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_origin_regex=None if IS_PRODUCTION else r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "X-Saathi-Device-Token", "X-Owner-Token"],
)


@app.get("/api/health")
def health_check():
    inc_counts, haven_counts = get_city_counts()
    return {
        "status": "ok",
        "app": "Saathi AI",
        "version": "2.1.0",
        "publisher": "QuantumRho",
        "coverage": "worldwide",
        "cities_supported": len(CITIES),
        "total_incidents": sum(inc_counts.values()),
        "total_safe_havens": sum(haven_counts.values()),
        "ai_provider": "gemini" if GEMINI_API_KEY else "saathi_local",
        "routing_engine": "osm_routed_foot",
        "geocoder": "photon+nominatim_global",
    }


@app.get("/api/cities", response_model=list[CityInfo])
def list_cities():
    inc_counts, haven_counts = get_city_counts()
    out: list[CityInfo] = []
    for city in CITIES:
        cid = city["id"]
        out.append(
            CityInfo(
                **city,
                incident_count=inc_counts.get(cid, 0),
                haven_count=haven_counts.get(cid, 0),
            )
        )
    return out


@app.get("/api/geocode", response_model=list[GeocodeResult])
async def geocode_worldwide(
    q: str = Query("", max_length=120),
    city_id: Optional[str] = Query(None, max_length=32),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lng: Optional[float] = Query(None, ge=-180.0, le=180.0),
    limit: int = Query(7, ge=1, le=15),
):
    results = await search_places_worldwide(q, city_id=city_id, bias_lat=lat, bias_lng=lng, limit=limit)
    return [GeocodeResult(**r) for r in results]


@app.post("/api/routes/safe", response_model=RouteResponse)
async def plan_safe_routes(payload: RouteRequest):
    return await compute_safe_routes(
        origin=payload.origin,
        destination=payload.destination,
        travel_hour=payload.travel_hour,
        city_id=payload.city_id,
    )


@app.get("/api/incidents", response_model=list[IncidentRecord])
def list_incidents(
    city_id: Optional[str] = Query(None, max_length=32),
    min_lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    max_lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    min_lng: Optional[float] = Query(None, ge=-180.0, le=180.0),
    max_lng: Optional[float] = Query(None, ge=-180.0, le=180.0),
    limit: int = Query(320, ge=10, le=600),
):
    if None not in (min_lat, max_lat, min_lng, max_lng):
        rows = query_incidents_in_bbox(
            min_lat, max_lat, min_lng, max_lng, include_positive=True, include_resolved=False, limit=limit
        )
    else:
        rows = query_incidents_by_city(city_id=city_id, limit=limit)
    return [IncidentRecord(**r) for r in rows]


@app.post("/api/incidents", response_model=IncidentRecord, status_code=201)
def report_incident(payload: IncidentCreateRequest, request: Request):
    clean_desc = validate_community_report_text(payload.description)
    rec = insert_incident(
        lat=payload.lat,
        lng=payload.lng,
        category=payload.category,
        severity=payload.severity,
        time_of_day=payload.time_of_day,
        description=clean_desc,
        city_id=payload.city_id,
        reporter_hash=get_voter_hash(request),
    )
    return IncidentRecord(**rec)


@app.post("/api/incidents/{incident_id}/confirm", response_model=IncidentRecord)
def upvote_incident(incident_id: int, request: Request):
    rec = confirm_incident(incident_id, voter_hash=get_voter_hash(request))
    if not rec:
        raise HTTPException(status_code=404, detail="Incident not found")
    return IncidentRecord(**rec)


@app.post("/api/incidents/{incident_id}/resolve", response_model=IncidentRecord)
def mark_incident_resolved(incident_id: int, request: Request, resolved: bool = Query(True)):
    rec = resolve_incident(incident_id, voter_hash=get_voter_hash(request), resolved=resolved)
    if not rec:
        raise HTTPException(status_code=404, detail="Incident not found")
    return IncidentRecord(**rec)


@app.post("/api/incidents/{incident_id}/flag")
def flag_abusive_incident(incident_id: int, request: Request):
    res = flag_incident(incident_id, voter_hash=get_voter_hash(request))
    if not res:
        raise HTTPException(status_code=404, detail="Incident not found")
    return res


@app.get("/api/safe-havens", response_model=list[SafeHaven])
async def list_safe_havens(
    city_id: Optional[str] = Query(None, max_length=32),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lng: Optional[float] = Query(None, ge=-180.0, le=180.0),
    radius_km: float = Query(3.5, ge=0.5, le=15.0),
):
    if lat is not None and lng is not None:
        pad = radius_km / 111.0
        rows = await get_havens_near_bbox(lat - pad, lat + pad, lng - pad, lng + pad, include_live_osm=True)
        enriched = []
        for hv in rows:
            dist = haversine_m(lat, lng, hv["lat"], hv["lng"])
            if dist <= radius_km * 1000:
                enriched.append(SafeHaven(**{**hv, "distance_m": round(dist, 0)}))
        enriched.sort(key=lambda h: h.distance_m or 0)
        return enriched[:40]

    rows = query_havens_by_city(city_id=city_id)
    return [SafeHaven(**r) for r in rows]


@app.post("/api/companion/chat", response_model=CompanionChatResponse)
async def companion_chat(payload: CompanionChatRequest):
    return await generate_companion_reply(payload)


@app.get("/api/checkins", response_model=list[CheckInRecord])
def get_checkins(request: Request, limit: int = Query(10, ge=1, le=30)):
    owner_hash = require_device_token(request)
    return [CheckInRecord(**r) for r in list_checkins(owner_hash=owner_hash, limit=limit)]


@app.post("/api/checkins", response_model=CheckInRecord, status_code=201)
def start_checkin(payload: CheckInCreateRequest, request: Request):
    owner_hash = require_device_token(request)
    row = create_checkin(
        owner_hash=owner_hash,
        contact_name=payload.contact_name,
        contact_phone=payload.contact_phone,
        destination_name=payload.destination_name,
        expected_minutes=payload.expected_minutes,
        origin_lat=payload.origin_lat,
        origin_lng=payload.origin_lng,
    )
    return CheckInRecord(**row)


@app.post("/api/checkins/{checkin_id}/extend", response_model=CheckInRecord)
def extend_active_checkin(checkin_id: str, request: Request, add_minutes: int = Query(5, ge=1, le=60)):
    owner_hash = require_device_token(request)
    try:
        row = extend_checkin(checkin_id, owner_hash=owner_hash, add_minutes=add_minutes)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    if not row:
        raise HTTPException(status_code=404, detail="Check-in not found")
    return CheckInRecord(**row)


@app.patch("/api/checkins/{checkin_id}", response_model=CheckInRecord)
def mark_checkin(checkin_id: str, request: Request, status: str = Query(..., pattern="^(safe|overdue|active)$")):
    owner_hash = require_device_token(request)
    try:
        row = update_checkin_status(checkin_id, owner_hash=owner_hash, status=status)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    if not row:
        raise HTTPException(status_code=404, detail="Check-in not found")
    return CheckInRecord(**row)


@app.post("/api/trips", response_model=LiveTripCreateResponse, status_code=201)
def start_live_trip(payload: LiveTripCreateRequest):
    row = create_live_trip(
        walker_name=payload.walker_name,
        city_name=payload.city_name,
        origin_name=payload.origin_name,
        destination_name=payload.destination_name,
        safety_score=payload.safety_score,
        eta_minutes=payload.eta_minutes,
        current_lat=payload.current_lat,
        current_lng=payload.current_lng,
        route_coordinates=payload.route_coordinates,
        nearest_haven_name=payload.nearest_haven_name,
    )
    return LiveTripCreateResponse(**row)


@app.patch("/api/trips/{trip_id}", response_model=LiveTripRecord)
def sync_live_trip(
    trip_id: str,
    payload: LiveTripUpdateRequest,
    x_owner_token: Optional[str] = Header(default=None),
):
    try:
        row = update_live_trip(
            trip_id=trip_id,
            owner_token=x_owner_token,
            current_lat=payload.current_lat,
            current_lng=payload.current_lng,
            eta_minutes=payload.eta_minutes,
            progress_pct=payload.progress_pct,
            status=payload.status,
            nearest_haven_name=payload.nearest_haven_name,
        )
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    if not row:
        raise HTTPException(status_code=404, detail="Live trip not found or expired")
    return LiveTripRecord(**row)


@app.get("/api/trips/{trip_id}", response_model=LiveTripRecord)
def fetch_live_trip(trip_id: str):
    row = get_live_trip(trip_id)
    if not row:
        raise HTTPException(status_code=404, detail="Live trip not found or expired")
    return LiveTripRecord(**row)


@app.get("/privacy", response_class=HTMLResponse, include_in_schema=False)
def hosted_privacy_policy():
    """Standalone HTTPS Privacy Policy URL for Google Play Console (no separate web app required)."""
    return HTMLResponse(content=PRIVACY_HTML)


@app.get("/terms", response_class=HTMLResponse, include_in_schema=False)
def hosted_terms_of_service():
    """Standalone HTTPS Terms of Service, Safety Disclaimer & Open-Source Attribution page."""
    return HTMLResponse(content=TERMS_HTML)


@app.get("/track/{trip_id}", response_class=HTMLResponse, include_in_schema=False)
def hosted_live_tracker(trip_id: str):
    """Lightweight family Live Walk Tracker view served directly by the backend for app-only Play Store launches."""
    try:
        html = render_live_tracker_html(trip_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return HTMLResponse(content=html)
