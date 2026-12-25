import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  CornerUpRight,
  Crosshair,
  Footprints,
  Lightbulb,
  Loader2,
  MapPin,
  MessageSquareWarning,
  Navigation,
  PhoneCall,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { saathiApi } from '../api/client';
import type {
  CheckInRecord,
  CityInfo,
  CityPreset,
  CompanionPersona,
  GeocodeResult,
  IncidentRecord,
  LatLng,
  RouteCandidate,
  RouteRiskAlert,
  SafeHaven,
  SafeHavenKind,
  SidebarTab,
  SpokenLogEntry,
  VoiceLang,
} from '../types';
import { CommunityTab } from './CommunityTab';
import { SosHubTab } from './SosHubTab';
import { WalkCompanionTab } from './WalkCompanionTab';

interface RoutePlannerSheetProps {
  activeTab: SidebarTab;
  onChangeTab: (tab: SidebarTab) => void;
  city: CityInfo | null;
  originName: string;
  destinationName: string;
  origin: LatLng | null;
  destination: LatLng | null;
  onSetOrigin: (pos: LatLng, label: string) => void;
  onSetDestination: (pos: LatLng, label: string) => void;
  onSwap: () => void;
  onPickOnMap: (which: 'origin' | 'destination') => void;
  onSelectPreset: (preset: CityPreset) => void;
  onSearchRoutes: () => void;
  loadingRoutes: boolean;
  routeError: string | null;
  routes: RouteCandidate[];
  selectedRouteId: string | null;
  onSelectRoute: (routeId: string) => void;
  onStartWalk: () => void;
  onEndWalk: () => void;
  onShareLiveTrip: () => void;
  onRerouteToHaven: (haven: SafeHaven) => void;
  isNightMode: boolean;
  havenFilter: 'all' | SafeHavenKind;
  onChangeHavenFilter: (f: 'all' | SafeHavenKind) => void;
  onPreviewAlert: (alert: RouteRiskAlert) => void;
  // Walk & Companion props
  walking: boolean;
  walkProgress: number;
  walkRemainingMinutes: number;
  walkRemainingDistanceM: number;
  walkMode: 'simulate' | 'gps';
  onChangeWalkMode: (m: 'simulate' | 'gps') => void;
  walkPaused: boolean;
  onToggleWalkPause: () => void;
  walkSpeed: 1 | 2;
  onToggleWalkSpeed: () => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  voiceLang: VoiceLang;
  onChangeVoiceLang: (l: VoiceLang) => void;
  onTestVoiceAlert: () => void;
  spokenLog: SpokenLogEntry[];
  nearestHaven: SafeHaven | null;
  onStartCompanionCall: (persona: CompanionPersona) => void;
  // SOS & Check-in props
  currentPos: LatLng;
  activeCheckIn: CheckInRecord | null;
  checkInHistory: CheckInRecord[];
  checkInCountdownLabel: string | null;
  onStartCheckIn: (payload: {
    contact_name: string;
    contact_phone: string;
    destination_name: string;
    expected_minutes: number;
  }) => Promise<void>;
  onExtendCheckIn: (minutes: number) => Promise<void>;
  onMarkCheckInSafe: () => Promise<void>;
  onScheduleFakeCall: (persona: CompanionPersona, delaySec: number) => void;
  onOpenFullSosModal: () => void;
  // Community props
  incidents: IncidentRecord[];
  onOpenReport: () => void;
  onConfirmIncident: (incidentId: number) => Promise<void>;
  onResolveIncident: (incidentId: number, resolved: boolean) => Promise<void>;
  onFlagIncident: (incidentId: number) => Promise<void>;
  onFocusPoint: (pos: LatLng) => void;
}

function ScoreBadge({ score, grade }: { score: number; grade: 'Safe' | 'Moderate' | 'Caution' }) {
  const styles =
    grade === 'Safe'
      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
      : grade === 'Moderate'
        ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
        : 'bg-rose-500/15 border-rose-400/40 text-rose-300';

  return (
    <div className={`flex flex-col items-center justify-center rounded-xl border px-2.5 py-1.5 min-w-[62px] ${styles}`}>
      <span className="font-display text-lg font-extrabold leading-none">{score}</span>
      <span className="text-[9px] font-bold uppercase tracking-wider opacity-90 mt-0.5">{grade}</span>
    </div>
  );
}

const HAVEN_FILTER_CHIPS: { id: 'all' | SafeHavenKind; label: string }[] = [
  { id: 'all', label: 'All Havens' },
  { id: 'pink_booth', label: 'Pink Booth' },
  { id: 'police', label: 'Police' },
  { id: 'hospital', label: 'Hospital' },
  { id: 'metro', label: 'Metro' },
];

export const RoutePlannerSheet: React.FC<RoutePlannerSheetProps> = ({
  activeTab,
  onChangeTab,
  city,
  originName,
  destinationName,
  origin,
  destination,
  onSetOrigin,
  onSetDestination,
  onSwap,
  onPickOnMap,
  onSelectPreset,
  onSearchRoutes,
  loadingRoutes,
  routeError,
  routes,
  selectedRouteId,
  onSelectRoute,
  onStartWalk,
  onEndWalk,
  onShareLiveTrip,
  onRerouteToHaven,
  isNightMode,
  havenFilter,
  onChangeHavenFilter,
  onPreviewAlert,
  walking,
  walkProgress,
  walkRemainingMinutes,
  walkRemainingDistanceM,
  walkMode,
  onChangeWalkMode,
  walkPaused,
  onToggleWalkPause,
  walkSpeed,
  onToggleWalkSpeed,
  voiceEnabled,
  onToggleVoice,
  voiceLang,
  onChangeVoiceLang,
  onTestVoiceAlert,
  spokenLog,
  nearestHaven,
  onStartCompanionCall,
  currentPos,
  activeCheckIn,
  checkInHistory,
  checkInCountdownLabel,
  onStartCheckIn,
  onExtendCheckIn,
  onMarkCheckInSafe,
  onScheduleFakeCall,
  onOpenFullSosModal,
  incidents,
  onOpenReport,
  onConfirmIncident,
  onResolveIncident,
  onFlagIncident,
  onFocusPoint,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [activeField, setActiveField] = useState<'origin' | 'destination' | null>(null);
  const [originQuery, setOriginQuery] = useState(originName);
  const [destQuery, setDestQuery] = useState(destinationName);
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [searchingGeo, setSearchingGeo] = useState(false);
  const [showStepsForId, setShowStepsForId] = useState<string | null>(null);
  const routesSectionRef = useRef<HTMLDivElement | null>(null);

  // Smoothly scroll route comparison cards into view whenever routes finish loading
  useEffect(() => {
    if (!loadingRoutes && routes.length > 0 && activeTab === 'routes') {
      window.setTimeout(() => {
        routesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    }
  }, [loadingRoutes, routes, activeTab]);

  useEffect(() => {
    setOriginQuery(originName);
  }, [originName]);

  useEffect(() => {
    setDestQuery(destinationName);
  }, [destinationName]);

  useEffect(() => {
    if (!activeField) {
      setSuggestions([]);
      return;
    }
    const q = activeField === 'origin' ? originQuery : destQuery;
    const handle = window.setTimeout(async () => {
      setSearchingGeo(true);
      try {
        const res = await saathiApi.geocode(q, city?.id);
        setSuggestions(res);
      } catch {
        setSuggestions([]);
      } finally {
        setSearchingGeo(false);
      }
    }, 220);
    return () => window.clearTimeout(handle);
  }, [activeField, originQuery, destQuery, city?.id]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
          onSetOrigin({ lat, lng }, 'My Current GPS Location');
        } else if (city) {
          onSetOrigin(city.center, `${city.name} Center`);
        }
      },
      () => {
        if (city) onSetOrigin(city.center, `${city.name} Center`);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0] ?? null;
  const fastestRoute = routes.find((r) => r.label === 'Fastest Route');
  const safestRoute = routes.find((r) => r.label === 'Safest Route');
  const safetyGain =
    safestRoute && fastestRoute ? safestRoute.safety_score - fastestRoute.safety_score : 0;

  return (
    <aside
      className={`absolute z-[550] left-3 right-3 bottom-3 lg:top-20 lg:bottom-4 lg:right-auto lg:w-[420px] flex flex-col overflow-hidden rounded-3xl bg-[#0A101E]/94 border border-slate-700/65 backdrop-blur-2xl shadow-2xl transition-all duration-300 ${
        collapsed ? 'max-h-[68px]' : 'max-h-[58vh] lg:max-h-none'
      }`}
    >
      {/* 4-Pillar Navigation Tabs + Mobile Collapse */}
      <div className="px-2.5 pt-2.5 pb-2 border-b border-slate-800/90 flex items-center gap-1">
        <div className="grid grid-cols-4 gap-1 flex-1">
          {(
            [
              { id: 'routes', label: 'Routes', icon: Compass },
              { id: 'walk', label: 'Walk & AI', icon: PhoneCall },
              { id: 'sos', label: 'SOS/Timer', icon: ShieldAlert },
              { id: 'community', label: 'Reports', icon: MessageSquareWarning },
            ] as { id: SidebarTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            const showDot =
              (t.id === 'walk' && walking) ||
              (t.id === 'sos' && activeCheckIn?.status === 'active');
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onChangeTab(t.id);
                  if (collapsed) setCollapsed(false);
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 px-1 text-[10px] font-bold transition cursor-pointer ${
                  isActive
                    ? t.id === 'sos'
                      ? 'bg-rose-500/20 text-rose-200 border border-rose-400/45'
                      : 'bg-teal-500/18 text-teal-200 border border-teal-400/45'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70 border border-transparent'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="truncate">{t.label}</span>
                {showDot && (
                  <span className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="lg:hidden rounded-xl p-2 text-slate-400 hover:text-white cursor-pointer"
          aria-label={collapsed ? 'Expand panel' : 'Collapse panel'}
        >
          {collapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {!collapsed && (
        <div className="flex-1 overflow-y-auto saathi-scroll p-4 space-y-4">
          {activeTab === 'routes' && (
            <>
              {/* City Police Unit Banner */}
              {city && (
                <div className="rounded-2xl bg-gradient-to-r from-teal-500/12 via-emerald-500/8 to-transparent border border-teal-500/25 px-3 py-2 text-[11px]">
                  <div className="flex items-center justify-between text-teal-300 font-semibold">
                    <span>{city.police_unit}</span>
                    <span className="text-[10px] text-slate-400">
                      {isNightMode ? 'Night Risk On' : 'Daytime'} · {city.haven_count} havens
                    </span>
                  </div>
                  <p className="text-slate-300/90 mt-0.5 leading-snug">{city.emergency_note}</p>
                </div>
              )}

              {/* Origin & Destination Inputs */}
              <div className="relative space-y-2">
                <div className="relative flex items-center gap-2 rounded-2xl bg-slate-900/90 border border-slate-700/80 px-3 py-2 focus-within:border-teal-400 transition">
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-400 shrink-0 ring-4 ring-teal-400/20" />
                  <input
                    type="text"
                    value={originQuery}
                    onFocus={() => setActiveField('origin')}
                    onChange={(e) => setOriginQuery(e.target.value)}
                    placeholder="Starting point (landmark, metro, street)..."
                    className="w-full bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleUseMyLocation}
                    title="Use Current GPS"
                    className="rounded-lg p-1 text-slate-400 hover:text-teal-300 hover:bg-slate-800 transition cursor-pointer"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveField(null);
                      onPickOnMap('origin');
                    }}
                    title="Pick Start on Map"
                    className="rounded-lg p-1 text-slate-400 hover:text-teal-300 hover:bg-slate-800 transition cursor-pointer"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="relative flex items-center gap-2 rounded-2xl bg-slate-900/90 border border-slate-700/80 px-3 py-2 focus-within:border-rose-400 transition">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400 shrink-0 ring-4 ring-rose-400/20" />
                  <input
                    type="text"
                    value={destQuery}
                    onFocus={() => setActiveField('destination')}
                    onChange={(e) => setDestQuery(e.target.value)}
                    placeholder="Where are you heading tonight?"
                    className="w-full bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={onSwap}
                    title="Swap Origin & Destination"
                    className="rounded-lg p-1 text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                  >
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveField(null);
                      onPickOnMap('destination');
                    }}
                    title="Pick Destination on Map"
                    className="rounded-lg p-1 text-slate-400 hover:text-rose-300 hover:bg-slate-800 transition cursor-pointer"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                  </button>
                </div>

                {activeField && (suggestions.length > 0 || searchingGeo) && (
                  <div className="absolute left-0 right-0 top-[88px] z-30 rounded-2xl bg-[#0F172A] border border-slate-700 shadow-2xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900/80 border-b border-slate-800 text-[10px] text-slate-400">
                      <span>{searchingGeo ? 'Searching across India...' : 'Select a location'}</span>
                      <button
                        type="button"
                        onClick={() => setActiveField(null)}
                        className="text-slate-300 hover:text-white font-semibold cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    <div className="max-h-48 overflow-y-auto divide-y divide-slate-800/70">
                      {suggestions.map((s, idx) => (
                        <button
                          key={`${s.name}-${idx}`}
                          type="button"
                          onClick={() => {
                            if (activeField === 'origin') {
                              onSetOrigin({ lat: s.lat, lng: s.lng }, s.name);
                            } else {
                              onSetDestination({ lat: s.lat, lng: s.lng }, s.name);
                            }
                            setActiveField(null);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-slate-800/90 transition flex items-start gap-2 cursor-pointer"
                        >
                          <MapPin className="h-3.5 w-3.5 text-teal-400 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-100 truncate">{s.name}</div>
                            <div className="text-[10px] text-slate-400 truncate">{s.display_name}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!origin || !destination || loadingRoutes}
                  onClick={onSearchRoutes}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs py-2.5 shadow-lg shadow-teal-500/20 transition cursor-pointer"
                >
                  {loadingRoutes ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyzing street safety & havens...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      Find Safest Walking Routes
                    </>
                  )}
                </button>
              </div>

              {/* Safe Haven Map Filter Strip */}
              <div className="flex flex-wrap items-center gap-1">
                {HAVEN_FILTER_CHIPS.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onChangeHavenFilter(ch.id)}
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold border transition cursor-pointer ${
                      havenFilter === ch.id
                        ? 'bg-teal-500/20 border-teal-400/45 text-teal-200'
                        : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>

              {/* Quick Indian City Night-Walk Presets */}
              {city && city.presets.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <Sparkles className="h-3 w-3 text-teal-400" />
                    Popular {city.name} Night Walks
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {city.presets.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectPreset(p)}
                        className="rounded-xl bg-slate-800/80 hover:bg-slate-700/90 border border-slate-700/80 px-2.5 py-1.5 text-left transition cursor-pointer"
                      >
                        <div className="text-[11px] font-semibold text-slate-100">{p.title}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {routeError && (
                <div className="rounded-2xl bg-rose-500/15 border border-rose-500/35 p-3 text-xs text-rose-200 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{routeError}</span>
                </div>
              )}

              {/* Route Comparison Cards */}
              {routes.length > 0 && (
                <div ref={routesSectionRef} className="space-y-2.5 scroll-mt-2">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-300">
                      Route Safety Comparison ({routes.length})
                    </h2>
                    {safetyGain > 0 && (
                      <span className="rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        +{safetyGain} pts safer vs fastest
                      </span>
                    )}
                  </div>

                  {routes.map((route) => {
                    const isSelected = route.id === selectedRoute?.id;
                    return (
                      <div
                        key={route.id}
                        onClick={() => onSelectRoute(route.id)}
                        className={`rounded-2xl border p-3.5 transition cursor-pointer ${
                          isSelected
                            ? 'bg-slate-800/95 border-teal-400/70 shadow-lg shadow-teal-500/10'
                            : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-display text-sm font-bold text-white">{route.label}</span>
                              {route.recommended && (
                                <span className="rounded-full bg-teal-500 text-slate-950 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider">
                                  Recommended
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-slate-300">
                              <span className="flex items-center gap-1 font-semibold">
                                <Clock className="h-3.5 w-3.5 text-teal-400" />
                                {Math.round(route.duration_min)} min
                              </span>
                              <span className="flex items-center gap-1 text-slate-400">
                                <Footprints className="h-3.5 w-3.5" />
                                {(route.distance_m / 1000).toFixed(2)} km
                              </span>
                              {route.time_delta_min > 0.4 && (
                                <span className="text-[11px] text-amber-300 font-medium">
                                  +{Math.round(route.time_delta_min)} min
                                </span>
                              )}
                            </div>
                          </div>
                          <ScoreBadge score={route.safety_score} grade={route.risk_grade} />
                        </div>

                        {/* Lighting & Safe Haven Meters */}
                        <div className="grid grid-cols-2 gap-2.5 mt-3">
                          <div>
                            <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                              <span className="flex items-center gap-1">
                                <Lightbulb className="h-3 w-3 text-amber-300" /> Lighting
                              </span>
                              <span className="text-slate-200 font-semibold">{route.lighting_score}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400"
                                style={{ width: `${route.lighting_score}%` }}
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                              <span className="flex items-center gap-1">
                                <Building2 className="h-3 w-3 text-teal-300" /> Safe Havens
                              </span>
                              <span className="text-slate-200 font-semibold">{route.haven_coverage_score}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-teal-400"
                                style={{ width: `${route.haven_coverage_score}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Highlights & Warnings */}
                        <div className="mt-2.5 space-y-1">
                          {route.highlights.map((h, i) => (
                            <div key={i} className="flex items-start gap-1.5 text-[11px] text-emerald-200/90">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              <span>{h}</span>
                            </div>
                          ))}
                          {route.warnings.map((w, i) => (
                            <div key={i} className="flex items-start gap-1.5 text-[11px] text-rose-200/90">
                              <AlertCircle className="h-3.5 w-3.5 text-rose-400 shrink-0 mt-0.5" />
                              <span>{w}</span>
                            </div>
                          ))}
                        </div>

                        {isSelected && (
                          <div className="mt-3 pt-2.5 border-t border-slate-700/70 space-y-2.5">
                            {/* Nearby Safe Havens Strip */}
                            {route.nearby_havens.length > 0 && (
                              <div className="space-y-1.5">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Safe Havens Along Path ({route.nearby_havens.length})
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {route.nearby_havens.slice(0, 4).map((hv) => (
                                    <button
                                      key={hv.id}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onRerouteToHaven(hv);
                                      }}
                                      className="rounded-lg bg-slate-900/90 hover:bg-teal-500/20 border border-slate-700 hover:border-teal-400/50 px-2 py-1 text-[10px] text-slate-200 transition cursor-pointer"
                                    >
                                      <span className="font-semibold text-teal-300">{hv.name}</span>
                                      {hv.distance_m != null && (
                                        <span className="text-slate-400"> · {Math.round(hv.distance_m)}m</span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Upcoming Voice Alert Zones Preview */}
                            {route.alerts.length > 0 && (
                              <div className="space-y-1">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90">
                                  Voice Alert Zones ({route.alerts.length}) · Tap to preview
                                </div>
                                <div className="space-y-1">
                                  {route.alerts.slice(0, 2).map((al) => (
                                    <button
                                      key={al.incident_id}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onPreviewAlert(al);
                                      }}
                                      className="w-full flex items-center justify-between gap-2 rounded-xl bg-rose-950/35 hover:bg-rose-950/60 border border-rose-500/25 px-2.5 py-1.5 text-left text-[11px] text-slate-200 cursor-pointer"
                                    >
                                      <span className="truncate">{al.message}</span>
                                      <Volume2 className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Expandable Turn-by-Turn Walking Directions */}
                            {route.steps && route.steps.length > 0 && (
                              <div className="space-y-1.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setShowStepsForId((cur) => (cur === route.id ? null : route.id));
                                  }}
                                  className="w-full flex items-center justify-between rounded-xl bg-slate-900/90 hover:bg-slate-900 border border-slate-700/80 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer"
                                >
                                  <span className="flex items-center gap-1.5">
                                    <CornerUpRight className="h-3.5 w-3.5 text-teal-400" />
                                    Turn-by-Turn Walking Directions ({route.steps.length} steps)
                                  </span>
                                  <span>{showStepsForId === route.id ? 'Hide' : 'Show'}</span>
                                </button>
                                {showStepsForId === route.id && (
                                  <div className="max-h-40 overflow-y-auto saathi-scroll rounded-xl bg-slate-950/80 border border-slate-800 divide-y divide-slate-800/70">
                                    {route.steps.map((st, sIdx) => (
                                      <button
                                        key={sIdx}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onFocusPoint({ lat: st.lat, lng: st.lng });
                                        }}
                                        className="w-full text-left px-2.5 py-1.5 hover:bg-slate-800/80 flex items-center justify-between gap-2 text-[11px] cursor-pointer"
                                      >
                                        <span className="text-slate-200 truncate">
                                          {sIdx + 1}. {st.instruction}
                                        </span>
                                        {st.distance_m > 0 && (
                                          <span className="text-[10px] text-teal-300 font-semibold shrink-0">
                                            {Math.round(st.distance_m)}m
                                          </span>
                                        )}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="grid grid-cols-3 gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onStartWalk();
                                }}
                                className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-extrabold text-xs py-2.5 shadow-lg shadow-teal-500/25 transition cursor-pointer"
                              >
                                <Navigation className="h-4 w-4" />
                                Start Safe Walk
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onShareLiveTrip();
                                }}
                                className="flex items-center justify-center gap-1 rounded-xl bg-slate-900 hover:bg-slate-800 border border-teal-400/40 text-teal-200 font-bold text-xs py-2.5 transition cursor-pointer"
                                title="Create shareable live tracking link for family"
                              >
                                <Share2 className="h-3.5 w-3.5" /> Share
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {activeTab === 'walk' && (
            <WalkCompanionTab
              walking={walking}
              selectedRoute={selectedRoute}
              progress={walkProgress}
              remainingMinutes={walkRemainingMinutes}
              remainingDistanceM={walkRemainingDistanceM}
              mode={walkMode}
              onChangeMode={onChangeWalkMode}
              paused={walkPaused}
              onTogglePause={onToggleWalkPause}
              speedMultiplier={walkSpeed}
              onToggleSpeed={onToggleWalkSpeed}
              onStartWalk={onStartWalk}
              onEndWalk={onEndWalk}
              voiceEnabled={voiceEnabled}
              onToggleVoice={onToggleVoice}
              language={voiceLang}
              onChangeLanguage={onChangeVoiceLang}
              onTestVoiceAlert={onTestVoiceAlert}
              spokenLog={spokenLog}
              nearestHaven={nearestHaven}
              onDetourToHaven={onRerouteToHaven}
              onStartCompanionCall={onStartCompanionCall}
            />
          )}

          {activeTab === 'sos' && (
            <SosHubTab
              city={city}
              currentPos={currentPos}
              destinationName={destinationName}
              defaultEtaMin={selectedRoute?.duration_min ?? 15}
              nearestHaven={nearestHaven}
              activeCheckIn={activeCheckIn}
              checkInHistory={checkInHistory}
              checkInCountdownLabel={checkInCountdownLabel}
              onStartCheckIn={onStartCheckIn}
              onExtendCheckIn={onExtendCheckIn}
              onMarkCheckInSafe={onMarkCheckInSafe}
              onScheduleFakeCall={onScheduleFakeCall}
              onOpenFullSosModal={onOpenFullSosModal}
            />
          )}

          {activeTab === 'community' && (
            <CommunityTab
              cityName={city?.name ?? 'Your Area'}
              incidents={incidents}
              onOpenReport={onOpenReport}
              onConfirmIncident={onConfirmIncident}
              onResolveIncident={onResolveIncident}
              onFlagIncident={onFlagIncident}
              onFocusPoint={onFocusPoint}
            />
          )}
        </div>
      )}
    </aside>
  );
};
