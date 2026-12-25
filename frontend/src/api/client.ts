import type {
  CheckInRecord,
  CityInfo,
  CompanionChatResponse,
  CompanionPersona,
  GeocodeResult,
  IncidentCategory,
  IncidentRecord,
  LatLng,
  LiveTripCreateResponse,
  LiveTripRecord,
  RouteResponse,
  SafeHaven,
  VoiceLang,
} from '../types';

export const PLAYSTORE_URL = 'https://play.google.com/store/apps/details?id=in.saathi.safetynav';

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
const API_BASE = RAW_API_BASE ? RAW_API_BASE.replace(/\/+$/, '') : '/api';
const DEVICE_TOKEN_KEY = 'saathi_device_token_v1';

/** Detect whether Saathi AI is running inside the standalone Android Play Store app (Capacitor). */
export function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as any).Capacitor;
  if (cap && typeof cap.isNativePlatform === 'function') {
    return Boolean(cap.isNativePlatform());
  }
  return window.location.protocol === 'capacitor:';
}

function getApiPublicOrigin(): string | null {
  if (API_BASE.startsWith('http://') || API_BASE.startsWith('https://')) {
    try {
      return new URL(API_BASE).origin;
    } catch {
      return null;
    }
  }
  return null;
}

/** Resolve the best public URL for family members to open a shared live walk link. */
export function getPublicTrackerUrl(tripId: string): string {
  const explicit = (import.meta.env.VITE_PUBLIC_TRACKER_URL as string | undefined)?.trim();
  if (explicit) return `${explicit.replace(/\/+$/, '')}/track/${tripId}`;

  const apiOrigin = getApiPublicOrigin();
  if (apiOrigin && (isNativeApp() || window.location.hostname === 'localhost')) {
    return `${apiOrigin}/track/${tripId}`;
  }
  return `${window.location.origin}/?track=${tripId}`;
}

/** Resolve the Privacy Policy URL (works both in standalone Android app and local preview). */
export function getPrivacyPolicyUrl(): string {
  const apiOrigin = getApiPublicOrigin();
  if (apiOrigin && isNativeApp()) {
    return `${apiOrigin}/privacy`;
  }
  return '/privacy.html';
}

/** Resolve the Terms of Service & Safety Disclaimer URL. */
export function getTermsOfServiceUrl(): string {
  const apiOrigin = getApiPublicOrigin();
  if (apiOrigin && isNativeApp()) {
    return `${apiOrigin}/terms`;
  }
  return '/terms.html';
}

/** Resolve the app install invite link (always shares Google Play Store URL inside native Android app). */
export function getShareInviteUrl(): string {
  if (isNativeApp() || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return PLAYSTORE_URL;
  }
  return window.location.origin;
}

/** Generate or retrieve a cryptographically random opaque per-device session token. */
export function getDeviceToken(): string {
  try {
    const existing = localStorage.getItem(DEVICE_TOKEN_KEY);
    if (existing && existing.length >= 24) return existing;
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(DEVICE_TOKEN_KEY, token);
    return token;
  } catch {
    return 'fallback-session-token-0000000000000000';
  }
}

/** Sanitize any user-entered phone string before placing it into a `tel:` URI. */
export function sanitizeTel(phone?: string | null): string {
  if (!phone) return '112';
  const cleaned = phone.replace(/[^0-9+*#]/g, '').slice(0, 20);
  return cleaned || '112';
}

function saveTripOwnerToken(tripId: string, ownerToken: string): void {
  try {
    sessionStorage.setItem(`saathi_trip_owner_${tripId}`, ownerToken);
  } catch {}
}

function getTripOwnerToken(tripId: string): string {
  try {
    return sessionStorage.getItem(`saathi_trip_owner_${tripId}`) ?? '';
  } catch {
    return '';
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-Saathi-Device-Token': getDeviceToken(),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`API ${res.status}: ${errText}`);
  }
  return res.json() as Promise<T>;
}

export const saathiApi = {
  health: () =>
    apiFetch<{
      status: string;
      app: string;
      version: string;
      cities_supported: number;
      total_incidents: number;
      total_safe_havens: number;
      ai_provider: string;
    }>('/health'),

  getCities: () => apiFetch<CityInfo[]>('/cities'),

  geocode: (q: string, cityId?: string, near?: LatLng | null) => {
    const params = new URLSearchParams({ q });
    if (cityId) params.set('city_id', cityId);
    if (near) {
      params.set('lat', String(near.lat));
      params.set('lng', String(near.lng));
    }
    return apiFetch<GeocodeResult[]>(`/geocode?${params.toString()}`);
  },

  planSafeRoutes: (origin: LatLng, destination: LatLng, travelHour: number, cityId?: string) =>
    apiFetch<RouteResponse>('/routes/safe', {
      method: 'POST',
      body: JSON.stringify({
        origin,
        destination,
        travel_hour: travelHour,
        city_id: cityId,
      }),
    }),

  getIncidents: (cityId?: string) => {
    const params = new URLSearchParams();
    if (cityId) params.set('city_id', cityId);
    return apiFetch<IncidentRecord[]>(`/incidents?${params.toString()}`);
  },

  reportIncident: (payload: {
    city_id?: string;
    lat: number;
    lng: number;
    category: IncidentCategory;
    severity: number;
    time_of_day: 'night' | 'late_night' | 'evening' | 'day';
    description: string;
  }) =>
    apiFetch<IncidentRecord>('/incidents', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  confirmIncident: (incidentId: number) =>
    apiFetch<IncidentRecord>(`/incidents/${incidentId}/confirm`, {
      method: 'POST',
    }),

  resolveIncident: (incidentId: number, resolved = true) =>
    apiFetch<IncidentRecord>(`/incidents/${incidentId}/resolve?resolved=${resolved}`, {
      method: 'POST',
    }),

  flagIncident: (incidentId: number) =>
    apiFetch<{ id: number; flag_count: number; hidden: boolean; message: string }>(
      `/incidents/${incidentId}/flag`,
      { method: 'POST' }
    ),

  getSafeHavens: (cityId?: string, near?: LatLng) => {
    const params = new URLSearchParams();
    if (near) {
      params.set('lat', String(near.lat));
      params.set('lng', String(near.lng));
      params.set('radius_km', '4');
    } else if (cityId) {
      params.set('city_id', cityId);
    }
    return apiFetch<SafeHaven[]>(`/safe-havens?${params.toString()}`);
  },

  companionChat: (payload: {
    message: string;
    language: VoiceLang;
    persona?: CompanionPersona;
    emergency_number?: string;
    user_lat?: number;
    user_lng?: number;
    route_safety_score?: number;
    eta_minutes?: number;
    nearest_haven_name?: string;
    nearest_haven_distance_m?: number;
    upcoming_alert?: string;
    history: { role: string; content: string }[];
  }) =>
    apiFetch<CompanionChatResponse>('/companion/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getCheckIns: () => apiFetch<CheckInRecord[]>('/checkins'),

  createCheckIn: (payload: {
    contact_name: string;
    contact_phone: string;
    destination_name: string;
    expected_minutes: number;
    origin_lat: number;
    origin_lng: number;
  }) =>
    apiFetch<CheckInRecord>('/checkins', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  extendCheckIn: (checkinId: string, addMinutes = 5) =>
    apiFetch<CheckInRecord>(`/checkins/${checkinId}/extend?add_minutes=${addMinutes}`, {
      method: 'POST',
    }),

  updateCheckIn: (checkinId: string, status: 'safe' | 'overdue' | 'active') =>
    apiFetch<CheckInRecord>(`/checkins/${checkinId}?status=${status}`, {
      method: 'PATCH',
    }),

  createLiveTrip: async (payload: {
    walker_name: string;
    city_name: string;
    origin_name: string;
    destination_name: string;
    safety_score: number;
    eta_minutes: number;
    current_lat: number;
    current_lng: number;
    route_coordinates: [number, number][];
    nearest_haven_name?: string;
  }): Promise<LiveTripRecord> => {
    const res = await apiFetch<LiveTripCreateResponse>('/trips', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.owner_token) {
      saveTripOwnerToken(res.id, res.owner_token);
    }
    const { owner_token: _secret, ...publicTrip } = res;
    return publicTrip;
  },

  updateLiveTrip: (
    tripId: string,
    payload: {
      current_lat: number;
      current_lng: number;
      eta_minutes: number;
      progress_pct: number;
      status: 'active' | 'arrived' | 'sos';
      nearest_haven_name?: string;
    }
  ) =>
    apiFetch<LiveTripRecord>(`/trips/${tripId}`, {
      method: 'PATCH',
      headers: {
        'X-Owner-Token': getTripOwnerToken(tripId),
      },
      body: JSON.stringify(payload),
    }),

  getLiveTrip: (tripId: string) => apiFetch<LiveTripRecord>(`/trips/${tripId}`),
};
