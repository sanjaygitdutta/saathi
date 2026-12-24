from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field


class LatLng(BaseModel):
    lat: float = Field(..., ge=-90.0, le=90.0, description="Latitude (WGS84 global)")
    lng: float = Field(..., ge=-180.0, le=180.0, description="Longitude (WGS84 global)")


class CityPreset(BaseModel):
    id: str
    title: str
    subtitle: str
    origin_name: str
    origin: LatLng
    destination_name: str
    destination: LatLng


class CityInfo(BaseModel):
    id: str
    name: str
    state: str
    country_code: str = "IN"
    country_name: str = "India"
    emergency_number: str = "112"
    women_helpline: Optional[str] = "1091"
    center: LatLng
    zoom: int = 13
    emergency_note: str
    police_unit: str
    incident_count: int = 0
    haven_count: int = 0
    presets: list[CityPreset] = []


class IncidentRecord(BaseModel):
    id: int
    city_id: str
    lat: float
    lng: float
    category: str
    severity: int = Field(..., ge=1, le=5)
    time_of_day: str
    description: str
    source: str
    reported_at: str
    verified: bool = False
    is_positive: bool = False
    confirmations: int = 0
    resolve_votes: int = 0
    resolved: bool = False


class IncidentCreateRequest(BaseModel):
    city_id: Optional[str] = Field(None, max_length=32)
    lat: float = Field(..., ge=-90.0, le=90.0)
    lng: float = Field(..., ge=-180.0, le=180.0)
    category: Literal[
        "poor_lighting",
        "harassment",
        "isolated_stretch",
        "stalking",
        "theft_snatching",
        "unsafe_transit",
        "positive_patrol",
    ]
    severity: int = Field(3, ge=1, le=5)
    time_of_day: Literal["night", "late_night", "evening", "day"] = "night"
    description: str = Field(..., min_length=4, max_length=320)


class SafeHaven(BaseModel):
    id: str
    city_id: str
    name: str
    kind: Literal["police", "pink_booth", "hospital", "metro", "pharmacy_24x7"]
    lat: float
    lng: float
    address: str
    phone: Optional[str] = None
    open_24x7: bool = True
    distance_m: Optional[float] = None


class RouteSegment(BaseModel):
    coordinates: list[list[float]]  # [[lat, lng], ...]
    safety_score: float
    risk_level: Literal["safe", "moderate", "caution"]


class RouteStep(BaseModel):
    instruction: str
    street_name: str = ""
    distance_m: float
    duration_sec: float
    maneuver_type: str = "continue"
    modifier: Optional[str] = None
    lat: float
    lng: float


class RouteRiskAlert(BaseModel):
    incident_id: int
    lat: float
    lng: float
    category: str
    severity: int
    distance_from_route_m: float
    message: str
    voice_prompt_en: str
    voice_prompt_hi: str
    voice_prompt_hi_dev: str = ""


class RouteCandidate(BaseModel):
    id: str
    label: Literal["Safest Route", "Balanced Route", "Fastest Route"]
    recommended: bool = False
    safety_score: int = Field(..., ge=0, le=100)
    risk_grade: Literal["Safe", "Moderate", "Caution"]
    lighting_score: int = Field(..., ge=0, le=100)
    haven_coverage_score: int = Field(..., ge=0, le=100)
    osm_lit_ways_count: int = 0
    osm_unlit_ways_count: int = 0
    distance_m: float
    duration_min: float
    time_delta_min: float = 0.0
    coordinates: list[list[float]]  # [[lat, lng], ...]
    segments: list[RouteSegment]
    steps: list[RouteStep] = []
    highlights: list[str]
    warnings: list[str]
    alerts: list[RouteRiskAlert]
    nearby_havens: list[SafeHaven]
    incident_exposure_count: int
    category_breakdown: dict[str, int] = {}
    routing_source: Literal["osrm", "osrm_detour", "fallback_grid"]


class RouteRequest(BaseModel):
    origin: LatLng
    destination: LatLng
    travel_hour: int = Field(22, ge=0, le=23, description="Hour of day (0-23) for night-risk weighting")
    city_id: Optional[str] = Field(None, max_length=32)


class RouteResponse(BaseModel):
    origin: LatLng
    destination: LatLng
    travel_hour: int
    is_night_mode: bool
    city_id: str
    routes: list[RouteCandidate]
    nearby_incidents: list[IncidentRecord]
    nearby_havens: list[SafeHaven]


class GeocodeResult(BaseModel):
    name: str
    display_name: str
    lat: float
    lng: float
    city_id: Optional[str] = None
    source: Literal["local", "photon", "nominatim"]


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=500)


class CompanionChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=600)
    language: Literal["en", "hinglish", "hi", "es", "fr"] = "en"
    persona: Literal["saathi", "didi", "mom", "papa"] = "saathi"
    emergency_number: str = Field("112", max_length=20)
    user_lat: Optional[float] = Field(None, ge=-90.0, le=90.0)
    user_lng: Optional[float] = Field(None, ge=-180.0, le=180.0)
    route_safety_score: Optional[int] = Field(None, ge=0, le=100)
    eta_minutes: Optional[float] = Field(None, ge=0.0, le=600.0)
    nearest_haven_name: Optional[str] = Field(None, max_length=120)
    nearest_haven_distance_m: Optional[float] = Field(None, ge=0.0, le=50000.0)
    upcoming_alert: Optional[str] = Field(None, max_length=220)
    history: list[ChatTurn] = Field(default_factory=list, max_length=8)


class CompanionChatResponse(BaseModel):
    reply: str
    suggested_action: Optional[Literal["none", "reroute_haven", "open_sos", "trigger_fake_call"]] = "none"
    provider: Literal["gemini", "saathi_local"]


class CheckInCreateRequest(BaseModel):
    contact_name: str = Field(..., min_length=1, max_length=80)
    contact_phone: str = Field(..., min_length=6, max_length=24, pattern=r"^[+0-9\-\s()]{6,24}$")
    destination_name: str = Field(..., min_length=1, max_length=140)
    expected_minutes: int = Field(..., ge=1, le=240)
    origin_lat: float = Field(..., ge=-90.0, le=90.0)
    origin_lng: float = Field(..., ge=-180.0, le=180.0)


class CheckInRecord(BaseModel):
    id: str
    contact_name: str
    contact_phone: str
    destination_name: str
    expected_minutes: int
    status: Literal["active", "safe", "overdue"]
    created_at: str
    expires_at: str


class LiveTripCreateRequest(BaseModel):
    walker_name: str = Field("Saathi User", min_length=1, max_length=60)
    city_name: str = Field("Worldwide", min_length=1, max_length=60)
    origin_name: str = Field(..., min_length=1, max_length=140)
    destination_name: str = Field(..., min_length=1, max_length=140)
    safety_score: int = Field(75, ge=0, le=100)
    eta_minutes: float = Field(15.0, ge=0.0, le=600.0)
    current_lat: float = Field(..., ge=-90.0, le=90.0)
    current_lng: float = Field(..., ge=-180.0, le=180.0)
    route_coordinates: list[list[float]] = Field(default_factory=list, max_length=500)
    nearest_haven_name: Optional[str] = Field(None, max_length=120)


class LiveTripUpdateRequest(BaseModel):
    current_lat: float = Field(..., ge=-90.0, le=90.0)
    current_lng: float = Field(..., ge=-180.0, le=180.0)
    eta_minutes: float = Field(..., ge=0.0, le=600.0)
    progress_pct: int = Field(0, ge=0, le=100)
    status: Literal["active", "arrived", "sos"] = "active"
    nearest_haven_name: Optional[str] = Field(None, max_length=120)


class LiveTripRecord(BaseModel):
    id: str
    walker_name: str
    city_name: str
    origin_name: str
    destination_name: str
    safety_score: int
    eta_minutes: float
    progress_pct: int
    current_lat: float
    current_lng: float
    route_coordinates: list[list[float]]
    nearest_haven_name: Optional[str] = None
    status: Literal["active", "arrived", "sos"]
    created_at: str
    updated_at: str
    expires_at: Optional[str] = None


class LiveTripCreateResponse(LiveTripRecord):
    owner_token: str
