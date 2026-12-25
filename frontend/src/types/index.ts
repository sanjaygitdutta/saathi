export type VoiceLang = 'en' | 'hinglish' | 'hi' | 'es' | 'fr';
export type CompanionPersona = 'saathi' | 'didi' | 'mom' | 'papa';
export type SidebarTab = 'routes' | 'walk' | 'sos' | 'community';
export type AppScreen = 'dashboard' | 'map';

export interface SafetyCircleMember {
  name: string;
  phone: string;
  relation: string;
}

export interface SavedPlace {
  slot: 'home' | 'hostel' | 'work' | 'metro';
  label: string;
  address: string;
  lat: number;
  lng: number;
}

export interface UserProfile {
  name: string;
  cityId: string;
  language: VoiceLang;
  trustedName: string;
  trustedPhone: string;
  secondaryName?: string;
  secondaryPhone?: string;
  avatarTone?: 'rose' | 'teal' | 'violet' | 'amber';
  savedPlaces?: SavedPlace[];
  termsAcceptedAt?: string;
  termsVersion?: string;
  onboarded: boolean;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface CityPreset {
  id: string;
  title: string;
  subtitle: string;
  origin_name: string;
  origin: LatLng;
  destination_name: string;
  destination: LatLng;
}

export interface CityInfo {
  id: string;
  name: string;
  state: string;
  country_code?: string;
  country_name?: string;
  emergency_number?: string;
  women_helpline?: string | null;
  center: LatLng;
  zoom: number;
  emergency_note: string;
  police_unit: string;
  incident_count: number;
  haven_count: number;
  presets: CityPreset[];
}

export type IncidentCategory =
  | 'poor_lighting'
  | 'harassment'
  | 'isolated_stretch'
  | 'stalking'
  | 'theft_snatching'
  | 'unsafe_transit'
  | 'positive_patrol';

export interface IncidentRecord {
  id: number;
  city_id: string;
  lat: number;
  lng: number;
  category: IncidentCategory | string;
  severity: number;
  time_of_day: string;
  description: string;
  source: string;
  reported_at: string;
  verified: boolean;
  is_positive: boolean;
  confirmations: number;
  resolve_votes?: number;
  resolved?: boolean;
}

export type SafeHavenKind = 'police' | 'pink_booth' | 'hospital' | 'metro' | 'pharmacy_24x7';

export interface SafeHaven {
  id: string;
  city_id: string;
  name: string;
  kind: SafeHavenKind;
  lat: number;
  lng: number;
  address: string;
  phone?: string | null;
  open_24x7: boolean;
  distance_m?: number | null;
}

export interface RouteSegment {
  coordinates: [number, number][];
  safety_score: number;
  risk_level: 'safe' | 'moderate' | 'caution';
}

export interface RouteStep {
  instruction: string;
  street_name: string;
  distance_m: number;
  duration_sec: number;
  maneuver_type: string;
  modifier?: string | null;
  lat: number;
  lng: number;
}

export interface RouteRiskAlert {
  incident_id: number;
  lat: number;
  lng: number;
  category: string;
  severity: number;
  distance_from_route_m: number;
  message: string;
  voice_prompt_en: string;
  voice_prompt_hi: string;
  voice_prompt_hi_dev?: string;
}

export interface RouteCandidate {
  id: string;
  label: 'Safest Route' | 'Balanced Route' | 'Fastest Route';
  recommended: boolean;
  safety_score: number;
  risk_grade: 'Safe' | 'Moderate' | 'Caution';
  lighting_score: number;
  haven_coverage_score: number;
  osm_lit_ways_count?: number;
  osm_unlit_ways_count?: number;
  distance_m: number;
  duration_min: number;
  time_delta_min: number;
  coordinates: [number, number][];
  segments: RouteSegment[];
  steps?: RouteStep[];
  highlights: string[];
  warnings: string[];
  alerts: RouteRiskAlert[];
  nearby_havens: SafeHaven[];
  incident_exposure_count: number;
  category_breakdown?: Record<string, number>;
  routing_source: 'osrm' | 'osrm_detour' | 'fallback_grid';
}

export interface RouteResponse {
  origin: LatLng;
  destination: LatLng;
  travel_hour: number;
  is_night_mode: boolean;
  city_id: string;
  routes: RouteCandidate[];
  nearby_incidents: IncidentRecord[];
  nearby_havens: SafeHaven[];
}

export interface GeocodeResult {
  name: string;
  display_name: string;
  lat: number;
  lng: number;
  city_id?: string | null;
  source: 'local' | 'photon' | 'nominatim';
}

export interface CompanionChatResponse {
  reply: string;
  suggested_action?: 'none' | 'reroute_haven' | 'open_sos' | 'trigger_fake_call';
  provider: 'gemini' | 'saathi_local';
}

export interface CheckInRecord {
  id: string;
  contact_name: string;
  contact_phone: string;
  destination_name: string;
  expected_minutes: number;
  status: 'active' | 'safe' | 'overdue';
  created_at: string;
  expires_at: string;
}

export interface LiveTripRecord {
  id: string;
  walker_name: string;
  city_name: string;
  origin_name: string;
  destination_name: string;
  safety_score: number;
  eta_minutes: number;
  progress_pct: number;
  current_lat: number;
  current_lng: number;
  route_coordinates: [number, number][];
  nearest_haven_name?: string | null;
  status: 'active' | 'arrived' | 'sos';
  created_at: string;
  updated_at: string;
  expires_at?: string | null;
}

export interface LiveTripCreateResponse extends LiveTripRecord {
  owner_token: string;
}

export interface TrustedContact {
  name: string;
  phone: string;
  relation: string;
}

export interface SpokenLogEntry {
  id: string;
  time: string;
  text: string;
  kind: 'alert' | 'milestone' | 'system';
}
