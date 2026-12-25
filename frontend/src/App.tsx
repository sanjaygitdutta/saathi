import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { CheckCircle2, PhoneCall, PhoneOff, Plus, Share2, ShieldAlert } from 'lucide-react';
import { saathiApi } from './api/client';
import { formatWhatsAppNumber } from './data/emergencyDirectory';
import { ActiveWalkBar } from './components/ActiveWalkBar';
import { CheckInModal } from './components/CheckInModal';
import { CompanionModal } from './components/CompanionModal';
import { DashboardView } from './components/DashboardView';
import { LiveTrackerView } from './components/LiveTrackerView';
import { MapView } from './components/MapView';
import { ReportIncidentModal } from './components/ReportIncidentModal';
import { RoutePlannerSheet } from './components/RoutePlannerSheet';
import { ShareTripModal } from './components/ShareTripModal';
import { SosModal } from './components/SosModal';
import { TopBar } from './components/TopBar';
import { WelcomeScreen } from './components/WelcomeScreen';
import { useVoiceAlerts } from './hooks/useVoiceAlerts';
import { useWalkSimulation } from './hooks/useWalkSimulation';
import type {
  AppScreen,
  CheckInRecord,
  CityInfo,
  CityPreset,
  CompanionPersona,
  IncidentRecord,
  LatLng,
  LiveTripRecord,
  RouteCandidate,
  RouteRiskAlert,
  SafeHaven,
  SafeHavenKind,
  SavedPlace,
  SidebarTab,
  UserProfile,
} from './types';

function distMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const p1 = (a.lat * Math.PI) / 180;
  const p2 = (b.lat * Math.PI) / 180;
  const dp = ((b.lat - a.lat) * Math.PI) / 180;
  const dl = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

const PROFILE_KEY = 'saathi_user_profile_v1';

const DEFAULT_PROFILE: UserProfile = {
  name: '',
  cityId: 'delhi',
  language: 'en',
  trustedName: 'Mom / Didi',
  trustedPhone: '',
  onboarded: false,
};

const CALLER_DISPLAY: Record<CompanionPersona, { name: string; initial: string; sub: string }> = {
  saathi: { name: 'Saathi AI', initial: 'S', sub: 'Saathi Global Safety Companion' },
  didi: { name: 'Didi ❤️', initial: 'D', sub: 'Mobile · Family' },
  mom: { name: 'Mom', initial: 'M', sub: 'Mobile · Family' },
  papa: { name: 'Dad / Papa', initial: 'P', sub: 'Mobile · Family' },
};

function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {}
  return DEFAULT_PROFILE;
}

export function App() {
  const initialParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const [trackingTripId, setTrackingTripId] = useState<string | null>(() => initialParams.get('track'));

  const [profile, setProfile] = useState<UserProfile>(loadProfile);
  const [showWelcome, setShowWelcome] = useState<boolean>(
    () =>
      !loadProfile().onboarded &&
      !initialParams.get('track') &&
      !initialParams.get('action') &&
      initialParams.get('view') !== 'dashboard' &&
      initialParams.get('view') !== 'map'
  );
  const [welcomeStartStep, setWelcomeStartStep] = useState<0 | 1 | 2 | 3>(0);
  const [screen, setScreen] = useState<AppScreen>(() =>
    initialParams.get('view') === 'map' ? 'map' : 'dashboard'
  );
  const [activeTab, setActiveTab] = useState<SidebarTab>(() => {
    const t = initialParams.get('tab');
    return t === 'walk' || t === 'sos' || t === 'community' ? t : 'routes';
  });

  const [cities, setCities] = useState<CityInfo[]>([]);
  const [selectedCityId, setSelectedCityId] = useState<string>(() => loadProfile().cityId || 'delhi');
  const [travelHour, setTravelHour] = useState<number>(22);
  const [mapTheme, setMapTheme] = useState<'dark' | 'light'>('dark');
  const [showHeatmap, setShowHeatmap] = useState<boolean>(true);
  const [showHavens, setShowHavens] = useState<boolean>(true);
  const [havenFilter, setHavenFilter] = useState<'all' | SafeHavenKind>('all');

  const [origin, setOrigin] = useState<LatLng | null>(null);
  const [destination, setDestination] = useState<LatLng | null>(null);
  const [originName, setOriginName] = useState<string>('');
  const [destinationName, setDestinationName] = useState<string>('');

  const [routes, setRoutes] = useState<RouteCandidate[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [havens, setHavens] = useState<SafeHaven[]>([]);
  const [loadingRoutes, setLoadingRoutes] = useState<boolean>(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [focusPoint, setFocusPoint] = useState<LatLng | null>(null);

  const [walking, setWalking] = useState<boolean>(false);
  const [mapClickMode, setMapClickMode] = useState<'none' | 'origin' | 'destination' | 'report'>('none');

  const [companionOpen, setCompanionOpen] = useState(
    () => initialParams.get('action') === 'call'
  );
  const [companionMinimized, setCompanionMinimized] = useState(false);
  const [companionPersona, setCompanionPersona] = useState<CompanionPersona>('saathi');

  const [sosOpen, setSosOpen] = useState(() => initialParams.get('action') === 'sos');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportLocation, setReportLocation] = useState<LatLng | null>(null);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [activeCheckIn, setActiveCheckIn] = useState<CheckInRecord | null>(null);
  const [checkInHistory, setCheckInHistory] = useState<CheckInRecord[]>([]);
  const [checkInRemainingSec, setCheckInRemainingSec] = useState<number | null>(null);
  const [overdueModalOpen, setOverdueModalOpen] = useState(false);

  const [activeLiveTrip, setActiveLiveTrip] = useState<LiveTripRecord | null>(null);
  const [shareTripOpen, setShareTripOpen] = useState(false);

  const [fakeCallRinging, setFakeCallRinging] = useState<CompanionPersona | null>(() =>
    initialParams.get('action') === 'fakecall' ? 'didi' : null
  );
  const [isOffline, setIsOffline] = useState<boolean>(
    () => typeof navigator !== 'undefined' && !navigator.onLine
  );
  const [toast, setToast] = useState<string | null>(null);
  const [installPromptEvt, setInstallPromptEvt] = useState<any>(null);

  const ringtoneTimerRef = useRef<number | null>(null);
  const ringtoneCtxRef = useRef<AudioContext | null>(null);
  const milestoneRef = useRef<{ half: boolean; arrived: boolean }>({ half: false, arrived: false });

  const voice = useVoiceAlerts();

  useEffect(() => {
    voice.setLanguage(profile.language);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track online/offline state so users know SOS 112, Siren & Fake Call stay active offline
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Native Android Status Bar + Hardware Back Button Handling (Capacitor Play Store App)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    StatusBar.setBackgroundColor({ color: '#090713' }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listener = CapApp.addListener('backButton', () => {
      if (fakeCallRinging) {
        setFakeCallRinging(null);
      } else if (sosOpen) {
        setSosOpen(false);
      } else if (overdueModalOpen) {
        setOverdueModalOpen(false);
      } else if (companionOpen && !companionMinimized) {
        setCompanionMinimized(true);
      } else if (shareTripOpen) {
        setShareTripOpen(false);
      } else if (checkInOpen) {
        setCheckInOpen(false);
      } else if (reportOpen) {
        setReportOpen(false);
      } else if (trackingTripId) {
        setTrackingTripId(null);
      } else if (screen === 'map') {
        setScreen('dashboard');
      } else {
        CapApp.exitApp();
      }
    });
    return () => {
      listener.then((h) => h.remove()).catch(() => {});
    };
  }, [
    fakeCallRinging,
    sosOpen,
    overdueModalOpen,
    companionOpen,
    companionMinimized,
    shareTripOpen,
    checkInOpen,
    reportOpen,
    trackingTripId,
    screen,
  ]);

  // Capture Android/Desktop PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 4200);
  }, []);

  const currentCity = useMemo<CityInfo | null>(() => {
    const found = cities.find((c) => c.id === selectedCityId);
    if (found) return found;
    if (selectedCityId === 'global' || selectedCityId === 'india') {
      return {
        id: 'global',
        name: 'Worldwide GPS (Live)',
        state: 'Global',
        country_code: 'GLOBAL',
        country_name: 'Global / International',
        emergency_number: '112',
        women_helpline: null,
        center: origin ?? { lat: 40.742, lng: -73.991 },
        zoom: 13,
        police_unit: 'Global Emergency Response (112 / 911 / 999)',
        emergency_note: 'Live OpenStreetMap lighting, pedestrian routing & 24x7 Safe Havens active anywhere worldwide.',
        incident_count: incidents.length,
        haven_count: havens.length,
        presets: [],
      };
    }
    return cities[0] ?? null;
  }, [cities, selectedCityId, origin, incidents.length, havens.length]);

  const selectedRoute = useMemo(
    () => routes.find((r) => r.id === selectedRouteId) ?? routes[0] ?? null,
    [routes, selectedRouteId]
  );

  const visibleHavens = useMemo(
    () => (havenFilter === 'all' ? havens : havens.filter((h) => h.kind === havenFilter)),
    [havens, havenFilter]
  );

  // Plan safe routes + AUTO-SYNC active city whenever user routes into another Indian metro!
  const fetchSafeRoutes = useCallback(
    async (orig: LatLng, dest: LatLng, hour: number, cityId?: string) => {
      setLoadingRoutes(true);
      setRouteError(null);
      try {
        const res = await saathiApi.planSafeRoutes(orig, dest, hour, cityId);
        setRoutes(res.routes);
        setSelectedRouteId(res.routes[0]?.id ?? null);
        if (res.nearby_incidents.length > 0) setIncidents(res.nearby_incidents);
        if (res.nearby_havens.length > 0) setHavens(res.nearby_havens);

        // Cross-city auto-sync! (e.g. searching Salt Lake Kolkata while Delhi was selected)
        if (res.city_id && res.city_id !== selectedCityId) {
          setSelectedCityId(res.city_id);
        }
      } catch (err: any) {
        setRouteError(err?.message ?? 'Unable to calculate safe routes. Ensure backend is running.');
      } finally {
        setLoadingRoutes(false);
      }
    },
    [selectedCityId]
  );

  // Initial load
  useEffect(() => {
    if (trackingTripId) return;
    let mounted = true;
    (async () => {
      try {
        const [list, checkins] = await Promise.all([
          saathiApi.getCities(),
          saathiApi.getCheckIns().catch(() => [] as CheckInRecord[]),
        ]);
        if (!mounted || list.length === 0) return;
        setCities(list);
        setCheckInHistory(checkins);
        const existingActive = checkins.find((c) => c.status === 'active') ?? null;
        if (existingActive) setActiveCheckIn(existingActive);

        const preferred = list.find((c) => c.id === profile.cityId) ?? list[0];
        setSelectedCityId(preferred.id);

        const [inc, hv] = await Promise.all([
          saathiApi.getIncidents(preferred.id),
          saathiApi.getSafeHavens(preferred.id),
        ]);
        if (!mounted) return;
        setIncidents(inc);
        setHavens(hv);

        if (preferred.presets[0]) {
          const p = preferred.presets[0];
          setOrigin(p.origin);
          setOriginName(p.origin_name);
          setDestination(p.destination);
          setDestinationName(p.destination_name);
          await fetchSafeRoutes(p.origin, p.destination, 22, preferred.id);
        }
      } catch {
        if (mounted) setRouteError('Connecting to Saathi safety backend...');
      }
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackingTripId]);

  const handleSelectCity = async (cityId: string) => {
    setSelectedCityId(cityId);
    setWalking(false);
    setRoutes([]);
    setSelectedRouteId(null);
    setFocusPoint(null);
    const cityObj = cities.find((c) => c.id === cityId);

    try {
      const [inc, hv] = await Promise.all([
        saathiApi.getIncidents(cityId),
        saathiApi.getSafeHavens(cityId),
      ]);
      setIncidents(inc);
      setHavens(hv);
    } catch {}

    if (cityObj?.presets[0]) {
      const p = cityObj.presets[0];
      setOrigin(p.origin);
      setOriginName(p.origin_name);
      setDestination(p.destination);
      setDestinationName(p.destination_name);
      await fetchSafeRoutes(p.origin, p.destination, travelHour, cityId);
    }
  };

  const handleChangeHour = (hour: number) => {
    setTravelHour(hour);
    if (origin && destination) {
      fetchSafeRoutes(origin, destination, hour, selectedCityId);
    }
  };

  const handleSelectPreset = (preset: CityPreset) => {
    setWalking(false);
    setOrigin(preset.origin);
    setOriginName(preset.origin_name);
    setDestination(preset.destination);
    setDestinationName(preset.destination_name);
    fetchSafeRoutes(preset.origin, preset.destination, travelHour, selectedCityId);
  };

  const handleSwap = () => {
    const prevO = origin;
    const prevOName = originName;
    setOrigin(destination);
    setOriginName(destinationName);
    setDestination(prevO);
    setDestinationName(prevOName);
  };

  const getLocalizedAlertText = useCallback(
    (alert: RouteRiskAlert) => {
      if (voice.language === 'hi') return alert.voice_prompt_hi_dev || alert.voice_prompt_hi;
      if (voice.language === 'hinglish') return alert.voice_prompt_hi;
      return alert.voice_prompt_en;
    },
    [voice.language]
  );

  const handleProximityAlert = useCallback(
    (alert: RouteRiskAlert) => {
      voice.speak(getLocalizedAlertText(alert), false, 'alert');
    },
    [voice, getLocalizedAlertText]
  );

  const walk = useWalkSimulation(walking, selectedRoute, handleProximityAlert);

  const currentUserPos = walk.walkerPosition ?? origin ?? currentCity?.center ?? { lat: 28.6139, lng: 77.209 };

  const nearestHaven = useMemo<SafeHaven | null>(() => {
    if (havens.length === 0) return null;
    let best: SafeHaven | null = null;
    let bestD = Infinity;
    for (const hv of havens) {
      const d = distMeters(currentUserPos, { lat: hv.lat, lng: hv.lng });
      if (d < bestD) {
        bestD = d;
        best = { ...hv, distance_m: Math.round(d) };
      }
    }
    return best;
  }, [currentUserPos, havens]);

  // Spoken walk milestones
  useEffect(() => {
    if (!walking) {
      milestoneRef.current = { half: false, arrived: false };
      return;
    }
    if (walk.progress >= 0.5 && !milestoneRef.current.half) {
      milestoneRef.current.half = true;
      const msg =
        voice.language === 'hi'
          ? 'आधा रास्ता पूरा हो गया है। आप सुरक्षित मार्ग पर हैं, साथी आपके साथ है।'
          : voice.language === 'hinglish'
            ? 'Aadha rasta poora ho gaya hai. Aap safe route par hain, Saathi aapke saath hai.'
            : 'Halfway to your destination. You are on the safest path and Saathi is watching your route.';
      voice.speak(msg, true, 'milestone');
    }
    if (walk.progress >= 0.995 && !milestoneRef.current.arrived) {
      milestoneRef.current.arrived = true;
      const msg =
        voice.language === 'hi'
          ? 'आप सुरक्षित पहुँच गई हैं! यदि चेक-इन टाइमर चालू है, तो कृपया I am Safe दबाएं।'
          : voice.language === 'hinglish'
            ? 'Aap surakshit pahunch gayi hain! Agar check-in timer on hai toh I am Safe daba dein.'
            : 'You have arrived safely! Remember to confirm your safety check-in if active.';
      voice.speak(msg, true, 'milestone');
    }
  }, [walking, walk.progress, voice]);

  // Continuously push live GPS / simulated walk updates to Shareable Family Trip Tracker!
  useEffect(() => {
    if (!activeLiveTrip || !walking || !walk.walkerPosition) return;
    const sync = () => {
      if (!walk.walkerPosition) return;
      saathiApi
        .updateLiveTrip(activeLiveTrip.id, {
          current_lat: walk.walkerPosition.lat,
          current_lng: walk.walkerPosition.lng,
          eta_minutes: walk.remainingMinutes,
          progress_pct: Math.round(walk.progress * 100),
          status: walk.progress >= 0.995 ? 'arrived' : 'active',
          nearest_haven_name: nearestHaven?.name,
        })
        .then(setActiveLiveTrip)
        .catch(() => {});
    };
    const timer = window.setInterval(sync, 2500);
    return () => window.clearInterval(timer);
  }, [activeLiveTrip, walking, walk.walkerPosition, walk.remainingMinutes, walk.progress, nearestHaven?.name]);

  const handleShareLiveTrip = async () => {
    if (activeLiveTrip) {
      setShareTripOpen(true);
      return;
    }
    try {
      const trip = await saathiApi.createLiveTrip({
        walker_name: profile.name || 'Saathi Walker',
        city_name: currentCity?.name ?? 'India',
        origin_name: originName || 'Starting Point',
        destination_name: destinationName || 'Safe Destination',
        safety_score: selectedRoute?.safety_score ?? 80,
        eta_minutes: walking ? walk.remainingMinutes : selectedRoute?.duration_min ?? 15,
        current_lat: currentUserPos.lat,
        current_lng: currentUserPos.lng,
        route_coordinates: selectedRoute?.coordinates ?? [],
        nearest_haven_name: nearestHaven?.name,
      });
      setActiveLiveTrip(trip);
      setShareTripOpen(true);
    } catch {
      showToast('Could not create live trip link. Check backend connection.');
    }
  };

  const handleRerouteToHaven = (haven: SafeHaven) => {
    const startPos = walk.walkerPosition ?? origin ?? currentCity?.center;
    if (!startPos) return;
    setOrigin(startPos);
    setOriginName(walk.walkerPosition ? 'Current Walk Position' : originName || 'Current Location');
    setDestination({ lat: haven.lat, lng: haven.lng });
    setDestinationName(haven.name);
    fetchSafeRoutes(startPos, { lat: haven.lat, lng: haven.lng }, travelHour, selectedCityId);
    showToast(`Routing safely to ${haven.name}`);
  };

  const handleMapClick = (pos: LatLng) => {
    if (mapClickMode === 'origin') {
      setOrigin(pos);
      setOriginName(`Pinned Start (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)})`);
      setMapClickMode('none');
      if (destination) fetchSafeRoutes(pos, destination, travelHour, selectedCityId);
    } else if (mapClickMode === 'destination') {
      setDestination(pos);
      setDestinationName(`Pinned Destination (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)})`);
      setMapClickMode('none');
      if (origin) fetchSafeRoutes(origin, pos, travelHour, selectedCityId);
    } else if (mapClickMode === 'report') {
      setReportLocation(pos);
      setMapClickMode('none');
      setReportOpen(true);
    }
  };

  // Smart Check-In countdown ticker + Automatic Overdue Escalation
  useEffect(() => {
    if (!activeCheckIn || activeCheckIn.status !== 'active') {
      setCheckInRemainingSec(null);
      return;
    }
    const expiresMs = new Date(activeCheckIn.expires_at).getTime();
    let triggeredOverdue = false;

    const tick = () => {
      const rem = Math.max(0, Math.floor((expiresMs - Date.now()) / 1000));
      setCheckInRemainingSec(rem);
      if (rem === 0 && !triggeredOverdue) {
        triggeredOverdue = true;
        setOverdueModalOpen(true);
        saathiApi
          .updateCheckIn(activeCheckIn.id, 'overdue')
          .then((updated) => {
            setActiveCheckIn(updated);
            setCheckInHistory((prev) => [updated, ...prev.filter((x) => x.id !== updated.id)]);
          })
          .catch(() => {});
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeCheckIn]);

  const checkInCountdownLabel =
    checkInRemainingSec != null
      ? `${Math.floor(checkInRemainingSec / 60)}:${String(checkInRemainingSec % 60).padStart(2, '0')}`
      : null;

  // Synthesized phone ringtone for Fake Incoming Call
  const stopRingtone = useCallback(() => {
    if (ringtoneTimerRef.current) window.clearInterval(ringtoneTimerRef.current);
    ringtoneTimerRef.current = null;
    try {
      ringtoneCtxRef.current?.close();
    } catch {}
    ringtoneCtxRef.current = null;
  }, []);

  useEffect(() => {
    if (!fakeCallRinging) {
      stopRingtone();
      return;
    }
    const playRingBurst = () => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        ringtoneCtxRef.current = ctx;
        const now = ctx.currentTime;
        [0, 0.25].forEach((offset) => {
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();
          osc1.frequency.value = 440;
          osc2.frequency.value = 480;
          gain.gain.setValueAtTime(0.16, now + offset);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);
          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(ctx.destination);
          osc1.start(now + offset);
          osc2.start(now + offset);
          osc1.stop(now + offset + 0.23);
          osc2.stop(now + offset + 0.23);
        });
      } catch {}
    };
    playRingBurst();
    ringtoneTimerRef.current = window.setInterval(playRingBurst, 2000);
    return () => stopRingtone();
  }, [fakeCallRinging, stopRingtone]);

  const scheduleFakeCall = (persona: CompanionPersona, delaySec: number) => {
    const label = CALLER_DISPLAY[persona].name;
    if (delaySec <= 0) {
      setFakeCallRinging(persona);
      return;
    }
    showToast(`Fake incoming call from "${label}" scheduled in ${delaySec} seconds...`);
    window.setTimeout(() => {
      setFakeCallRinging(persona);
    }, delaySec * 1000);
  };

  const handleStartCheckInInline = async (payload: {
    contact_name: string;
    contact_phone: string;
    destination_name: string;
    expected_minutes: number;
  }) => {
    const rec = await saathiApi.createCheckIn({
      ...payload,
      origin_lat: currentUserPos.lat,
      origin_lng: currentUserPos.lng,
    });
    setActiveCheckIn(rec);
    setCheckInHistory((prev) => [rec, ...prev.filter((x) => x.id !== rec.id)]);
    setOverdueModalOpen(false);
    showToast(`Smart Check-In active for ${rec.expected_minutes} min`);
  };

  const handleExtendCheckIn = async (addMinutes: number) => {
    if (!activeCheckIn) return;
    const updated = await saathiApi.extendCheckIn(activeCheckIn.id, addMinutes);
    setActiveCheckIn(updated);
    setCheckInHistory((prev) => [updated, ...prev.filter((x) => x.id !== updated.id)]);
    setOverdueModalOpen(false);
    showToast(`Extended Check-In timer by +${addMinutes} minutes`);
  };

  const handleMarkCheckInSafe = async () => {
    if (!activeCheckIn) return;
    try {
      const updated = await saathiApi.updateCheckIn(activeCheckIn.id, 'safe');
      setCheckInHistory((prev) => [updated, ...prev.filter((x) => x.id !== updated.id)]);
    } catch {}
    setActiveCheckIn(null);
    setOverdueModalOpen(false);
    showToast('Marked safe! Smart Check-In completed.');
  };

  const handleIncidentSubmitted = (rec: IncidentRecord) => {
    setIncidents((prev) => [rec, ...prev]);
    setFocusPoint({ lat: rec.lat, lng: rec.lng });
    showToast('Anonymous report saved! Re-scoring routes with fresh data...');
    if (origin && destination) {
      fetchSafeRoutes(origin, destination, travelHour, selectedCityId);
    }
  };

  const handleConfirmIncident = async (incidentId: number) => {
    const updated = await saathiApi.confirmIncident(incidentId);
    setIncidents((prev) => prev.map((inc) => (inc.id === updated.id ? updated : inc)));
    showToast('Community report confirmation saved.');
  };

  const handleResolveIncident = async (incidentId: number, resolved: boolean) => {
    const updated = await saathiApi.resolveIncident(incidentId, resolved);
    setIncidents((prev) => prev.map((inc) => (inc.id === updated.id ? updated : inc)));
    if (resolved && !updated.resolved) {
      const votes = updated.resolve_votes ?? 1;
      showToast(`Resolve vote recorded (${votes}/3 independent votes needed to clear a verified hazard).`);
      return;
    }
    showToast(resolved ? 'Marked resolved! Re-scoring routes...' : 'Re-opened safety report.');
    if (origin && destination) {
      fetchSafeRoutes(origin, destination, travelHour, selectedCityId);
    }
  };

  const handleFlagIncident = async (incidentId: number) => {
    try {
      const res = await saathiApi.flagIncident(incidentId);
      if (res.hidden) {
        setIncidents((prev) => prev.filter((inc) => inc.id !== incidentId));
      }
      showToast(res.message);
    } catch {
      showToast('Could not submit moderation flag right now.');
    }
  };

  const handleStartWalk = () => {
    setScreen('map');
    setWalking(true);
    const startMsg =
      voice.language === 'hi'
        ? 'सुरक्षित वॉक शुरू हो गई है। आगे किसी भी जोखिम क्षेत्र के पास पहुँचने पर मैं आपको आवाज़ में सतर्क करूँगी।'
        : voice.language === 'hinglish'
          ? 'Safe walk shuru ho gayi hai. Main poore raste aapko aage ke risk zones ke baare mein alert karti rahungi.'
          : 'Safe walk started. I will speak real-time alerts if you approach any reported risk zones.';
    voice.speak(startMsg, true, 'system');
  };

  const handleCompleteOnboarding = (nextProfile: UserProfile) => {
    setProfile(nextProfile);
    localStorage.setItem(PROFILE_KEY, JSON.stringify(nextProfile));
    const circleList = [
      nextProfile.trustedPhone
        ? { name: nextProfile.trustedName, phone: nextProfile.trustedPhone, relation: 'Safety Circle (Primary)' }
        : null,
      nextProfile.secondaryPhone
        ? {
            name: nextProfile.secondaryName || 'Backup Contact',
            phone: nextProfile.secondaryPhone,
            relation: 'Safety Circle (Backup)',
          }
        : null,
    ].filter(Boolean);
    if (circleList.length > 0) {
      localStorage.setItem('saathi_trusted_contacts_v1', JSON.stringify(circleList));
    }
    voice.setLanguage(nextProfile.language);
    setShowWelcome(false);
    if (nextProfile.cityId !== selectedCityId) {
      handleSelectCity(nextProfile.cityId);
    }
  };

  const handleSaveQuickPlace = (place: SavedPlace) => {
    setProfile((prev) => {
      const existing = prev.savedPlaces ?? [];
      const updated: UserProfile = {
        ...prev,
        savedPlaces: [place, ...existing.filter((p) => p.slot !== place.slot)],
      };
      localStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
      return updated;
    });
    showToast(`Saved ${place.label}: ${place.address}`);
  };

  const handleTriggerInstantPanic = async () => {
    const mapsUrl = `https://maps.google.com/?q=${currentUserPos.lat.toFixed(6)},${currentUserPos.lng.toFixed(6)}`;
    const panicText = `EMERGENCY SOS! I need help right now in ${currentCity?.name ?? 'India'}. Live GPS: ${mapsUrl}${
      nearestHaven ? ` · Nearest Safe Haven: ${nearestHaven.name}` : ''
    }`;
    try {
      await navigator.clipboard.writeText(panicText);
    } catch {}
    setSosOpen(true);
    showToast('PANIC SOS ACTIVATED! Live GPS copied — tap 112 / 1091 or Sound Siren now.');
    if (activeLiveTrip) {
      saathiApi
        .updateLiveTrip(activeLiveTrip.id, {
          current_lat: currentUserPos.lat,
          current_lng: currentUserPos.lng,
          eta_minutes: 0,
          progress_pct: Math.round(walk.progress * 100),
          status: 'sos',
          nearest_haven_name: nearestHaven?.name,
        })
        .then(setActiveLiveTrip)
        .catch(() => {});
    }
  };

  // Dedicated Family Live Tracker Page when opened via /?track=<trip_id>
  if (trackingTripId) {
    return (
      <LiveTrackerView
        tripId={trackingTripId}
        onExitTracker={() => {
          setTrackingTripId(null);
          window.history.replaceState({}, '', '/');
        }}
      />
    );
  }

  const mapCenter = currentCity?.center ?? { lat: 28.58, lng: 77.215 };
  const activeCaller = fakeCallRinging ? CALLER_DISPLAY[fakeCallRinging] : null;
  const overdueMapsUrl = `https://maps.google.com/?q=${currentUserPos.lat.toFixed(6)},${currentUserPos.lng.toFixed(6)}`;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#070B14] text-slate-100">
      {/* First-Launch Play Store Welcome Onboarding Screen */}
      {showWelcome && (
        <WelcomeScreen
          cities={cities}
          initialProfile={profile}
          initialStep={welcomeStartStep}
          onComplete={handleCompleteOnboarding}
        />
      )}

      {/* Play Store Safety Home Dashboard OR Full-Screen Live Navigation Map */}
      {screen === 'dashboard' ? (
        <DashboardView
          profile={profile}
          cities={cities}
          currentCity={currentCity}
          onSelectCity={handleSelectCity}
          travelHour={travelHour}
          selectedRoute={selectedRoute}
          nearestHaven={nearestHaven}
          activeCheckIn={activeCheckIn}
          checkInCountdownLabel={checkInCountdownLabel}
          activeLiveTrip={activeLiveTrip}
          walking={walking}
          canInstallPwa={Boolean(installPromptEvt)}
          onInstallPwa={async () => {
            if (!installPromptEvt) return;
            installPromptEvt.prompt();
            setInstallPromptEvt(null);
          }}
          onOpenMap={(tab) => {
            if (tab) setActiveTab(tab);
            setScreen('map');
          }}
          onQuickDestinationSelect={(destPos, destLabel) => {
            let startPos = origin ?? currentCity?.center ?? { lat: destPos.lat - 0.008, lng: destPos.lng - 0.008 };
            let startLabel = originName || `${currentCity?.name ?? 'Current'} Start`;
            // If user searched a destination in another city (>25km away), pick a realistic nearby starting point
            if (distMeters(startPos, destPos) > 25000) {
              startPos = { lat: Number((destPos.lat - 0.0085).toFixed(6)), lng: Number((destPos.lng - 0.0065).toFixed(6)) };
              startLabel = `Nearby Start (${destLabel})`;
              showToast(`Moved start point near ${destLabel} for walking route comparison.`);
            }
            setOrigin(startPos);
            setOriginName(startLabel);
            setDestination(destPos);
            setDestinationName(destLabel);
            setActiveTab('routes');
            setScreen('map');
            fetchSafeRoutes(startPos, destPos, travelHour, selectedCityId);
          }}
          onSaveQuickPlace={handleSaveQuickPlace}
          onSelectPresetAndGoMap={(preset) => {
            handleSelectPreset(preset);
            setActiveTab('routes');
            setScreen('map');
          }}
          onRouteToHavenAndGoMap={(haven) => {
            handleRerouteToHaven(haven);
            setActiveTab('routes');
            setScreen('map');
          }}
          onOpenCompanion={() => {
            setCompanionPersona('saathi');
            setCompanionMinimized(false);
            setCompanionOpen(true);
          }}
          onTriggerFakeCall={() => scheduleFakeCall('didi', 5)}
          onShareLiveTrip={handleShareLiveTrip}
          onOpenSos={() => setSosOpen(true)}
          onTriggerInstantPanic={handleTriggerInstantPanic}
          onOpenReport={() => {
            setReportLocation(currentUserPos);
            setReportOpen(true);
          }}
          onOpenCheckIn={() => setCheckInOpen(true)}
          onReplayWelcome={() => {
            setWelcomeStartStep(3);
            setShowWelcome(true);
          }}
        />
      ) : (
        <>
          {/* Full-Viewport Interactive Map */}
          <MapView
            center={mapCenter}
            zoom={currentCity?.zoom ?? 13}
            mapTheme={mapTheme}
            showHeatmap={showHeatmap}
            showHavens={showHavens}
            origin={origin}
            destination={destination}
            originName={originName}
            destinationName={destinationName}
            routes={routes}
            selectedRouteId={selectedRouteId}
            onSelectRoute={setSelectedRouteId}
            incidents={incidents.filter((i) => !i.resolved)}
            havens={visibleHavens}
            walkerPosition={walk.walkerPosition}
            focusPoint={focusPoint}
            mapClickMode={mapClickMode}
            onMapClick={handleMapClick}
            onRerouteToHaven={handleRerouteToHaven}
          />

          {/* Floating Top Bar */}
          <TopBar
            cities={cities}
            selectedCityId={selectedCityId}
            onSelectCity={handleSelectCity}
            travelHour={travelHour}
            onChangeHour={handleChangeHour}
            showHeatmap={showHeatmap}
            onToggleHeatmap={() => setShowHeatmap((v) => !v)}
            showHavens={showHavens}
            onToggleHavens={() => setShowHavens((v) => !v)}
            mapTheme={mapTheme}
            onToggleMapTheme={() => setMapTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onOpenDashboard={() => setScreen('dashboard')}
            onOpenReport={() => {
              setReportLocation(currentUserPos);
              setReportOpen(true);
            }}
            onOpenCompanion={() => {
              setCompanionPersona('saathi');
              setCompanionMinimized(false);
              setCompanionOpen(true);
            }}
            onOpenSos={() => setSosOpen(true)}
          />

          {/* Unified 4-Tab Safety Sidebar */}
          <RoutePlannerSheet
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            city={currentCity}
            originName={originName}
            destinationName={destinationName}
            origin={origin}
            destination={destination}
            onSetOrigin={(pos, label) => {
              setOrigin(pos);
              setOriginName(label);
            }}
            onSetDestination={(pos, label) => {
              setDestination(pos);
              setDestinationName(label);
            }}
            onSwap={handleSwap}
            onPickOnMap={(which) => setMapClickMode(which)}
            onSelectPreset={handleSelectPreset}
            onSearchRoutes={() => {
              if (origin && destination) {
                setWalking(false);
                fetchSafeRoutes(origin, destination, travelHour, selectedCityId);
              }
            }}
            loadingRoutes={loadingRoutes}
            routeError={routeError}
            routes={routes}
            selectedRouteId={selectedRouteId}
            onSelectRoute={setSelectedRouteId}
            onStartWalk={handleStartWalk}
            onEndWalk={() => {
              setWalking(false);
              voice.stopSpeaking();
            }}
            onShareLiveTrip={handleShareLiveTrip}
            onRerouteToHaven={handleRerouteToHaven}
            isNightMode={travelHour >= 20 || travelHour < 6}
            havenFilter={havenFilter}
            onChangeHavenFilter={setHavenFilter}
            onPreviewAlert={(al) => {
              setFocusPoint({ lat: al.lat, lng: al.lng });
              voice.speak(getLocalizedAlertText(al), true, 'alert');
            }}
            walking={walking}
            walkProgress={walk.progress}
            walkRemainingMinutes={walk.remainingMinutes}
            walkRemainingDistanceM={walk.remainingDistanceM}
            walkMode={walk.mode}
            onChangeWalkMode={walk.setMode}
            walkPaused={walk.paused}
            onToggleWalkPause={() => walk.setPaused((p) => !p)}
            walkSpeed={walk.speedMultiplier}
            onToggleWalkSpeed={() => walk.setSpeedMultiplier((s) => (s === 1 ? 2 : 1))}
            voiceEnabled={voice.voiceEnabled}
            onToggleVoice={() => voice.setVoiceEnabled((v) => !v)}
            voiceLang={voice.language}
            onChangeVoiceLang={voice.setLanguage}
            onTestVoiceAlert={() => {
              const sample =
                voice.language === 'hi'
                  ? 'सावधान: आगे कम रोशनी वाला रास्ता है। कृपया मुख्य सड़क पर चलें, साथी आपके साथ है।'
                  : voice.language === 'hinglish'
                    ? 'Savdhaan: aage kam roshni wala rasta hai. Main footpath par chalein, Saathi aapke saath hai.'
                    : 'Caution ahead: poorly lit stretch reported 60 meters ahead. Stay on the lit main footpath.';
              voice.speak(sample, true, 'alert');
            }}
            spokenLog={voice.log}
            nearestHaven={nearestHaven}
            onStartCompanionCall={(persona) => {
              setCompanionPersona(persona);
              setCompanionMinimized(false);
              setCompanionOpen(true);
            }}
            currentPos={currentUserPos}
            activeCheckIn={activeCheckIn}
            checkInHistory={checkInHistory}
            checkInCountdownLabel={checkInCountdownLabel}
            onStartCheckIn={handleStartCheckInInline}
            onExtendCheckIn={handleExtendCheckIn}
            onMarkCheckInSafe={handleMarkCheckInSafe}
            onScheduleFakeCall={scheduleFakeCall}
            onOpenFullSosModal={() => setSosOpen(true)}
            incidents={incidents}
            onOpenReport={() => {
              setReportLocation(currentUserPos);
              setReportOpen(true);
            }}
            onConfirmIncident={handleConfirmIncident}
            onResolveIncident={handleResolveIncident}
            onFlagIncident={handleFlagIncident}
            onFocusPoint={(pt) => setFocusPoint({ ...pt })}
          />

          {/* Real-Time Active Walk HUD */}
          {walking && selectedRoute && (
            <ActiveWalkBar
              route={selectedRoute}
              destinationName={destinationName}
              progress={walk.progress}
              remainingMinutes={walk.remainingMinutes}
              remainingDistanceM={walk.remainingDistanceM}
              mode={walk.mode}
              onChangeMode={walk.setMode}
              paused={walk.paused}
              onTogglePause={() => walk.setPaused((p) => !p)}
              speedMultiplier={walk.speedMultiplier}
              onToggleSpeed={() => walk.setSpeedMultiplier((s) => (s === 1 ? 2 : 1))}
              voiceEnabled={voice.voiceEnabled}
              onToggleVoice={() => voice.setVoiceEnabled((v) => !v)}
              language={voice.language}
              onToggleLanguage={voice.cycleLanguage}
              activeAlert={walk.activeAlert}
              onDismissAlert={walk.dismissAlert}
              nearestHaven={nearestHaven}
              onDetourToHaven={handleRerouteToHaven}
              onOpenCompanion={() => {
                setCompanionMinimized(false);
                setCompanionOpen(true);
              }}
              onOpenCheckIn={() => setCheckInOpen(true)}
              onShareLiveTrip={handleShareLiveTrip}
              onOpenSos={() => setSosOpen(true)}
              onEndWalk={() => {
                setWalking(false);
                voice.stopSpeaking();
              }}
              checkInCountdownLabel={checkInCountdownLabel}
            />
          )}
        </>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-20 right-4 z-[850] max-w-sm rounded-2xl bg-slate-900/95 border border-teal-400/40 px-4 py-2.5 text-xs font-semibold text-teal-100 shadow-2xl backdrop-blur-xl">
          {toast}
        </div>
      )}

      {/* Share Live Trip Link Modal */}
      <ShareTripModal
        open={shareTripOpen}
        onClose={() => setShareTripOpen(false)}
        trip={activeLiveTrip}
        trustedPhone={profile.trustedPhone}
        countryCode={currentCity?.country_code}
        onOpenTrackerPreview={(tid) => setTrackingTripId(tid)}
      />

      {/* AI Safety Companion Live Call Modal (Minimizable over Map/Dashboard!) */}
      <CompanionModal
        open={companionOpen}
        minimized={companionMinimized}
        onMinimize={() => setCompanionMinimized(true)}
        onRestore={() => setCompanionMinimized(false)}
        onClose={() => {
          setCompanionOpen(false);
          setCompanionMinimized(false);
        }}
        language={voice.language}
        onChangeLanguage={voice.setLanguage}
        persona={companionPersona}
        onChangePersona={setCompanionPersona}
        speak={voice.speak}
        stopSpeaking={voice.stopSpeaking}
        isSpeaking={voice.isSpeaking}
        userPos={currentUserPos}
        routeSafetyScore={selectedRoute?.safety_score}
        etaMinutes={walking ? walk.remainingMinutes : selectedRoute?.duration_min}
        nearestHaven={nearestHaven}
        upcomingAlert={walk.activeAlert?.message ?? selectedRoute?.alerts[0]?.message}
        emergencyNumber={currentCity?.emergency_number || '112'}
        onRerouteToHaven={(hv) => {
          handleRerouteToHaven(hv);
          setScreen('map');
        }}
        onOpenSos={() => setSosOpen(true)}
      />

      {/* Global Country-Aware Emergency SOS Modal */}
      <SosModal
        open={sosOpen}
        onClose={() => setSosOpen(false)}
        city={currentCity}
        currentPos={currentUserPos}
        nearestHaven={nearestHaven}
        onTriggerFakeCall={() => scheduleFakeCall('didi', 5)}
      />

      {/* Anonymous Community Incident Reporting Modal */}
      <ReportIncidentModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        location={reportLocation}
        cityId={selectedCityId}
        onPickLocationOnMap={() => {
          setReportOpen(false);
          setScreen('map');
          setMapClickMode('report');
        }}
        onSubmitted={handleIncidentSubmitted}
      />

      {/* Smart Safety Check-In Timer Modal */}
      <CheckInModal
        open={checkInOpen}
        onClose={() => setCheckInOpen(false)}
        destinationName={destinationName || 'Home'}
        defaultMinutes={selectedRoute?.duration_min ?? 15}
        defaultContactName={profile.trustedName}
        defaultContactPhone={profile.trustedPhone}
        currentPos={currentUserPos}
        activeCheckIn={activeCheckIn}
        onStarted={(rec) => {
          setActiveCheckIn(rec);
          setCheckInHistory((prev) => [rec, ...prev.filter((x) => x.id !== rec.id)]);
          showToast(`Check-in timer active for ${rec.expected_minutes} min`);
        }}
        onExtend={handleExtendCheckIn}
        onMarkedSafe={handleMarkCheckInSafe}
      />

      {/* Offline Reassurance Banner — Local SOS, Siren & Fake Call stay 100% functional without internet */}
      {isOffline && (
        <div className="fixed top-2 inset-x-3 z-[1150] max-w-md mx-auto rounded-2xl bg-amber-950/95 border border-amber-400/50 px-3.5 py-2 text-center text-[11px] font-bold text-amber-100 shadow-xl backdrop-blur-md">
          Offline Mode · Local SOS ({currentCity?.emergency_number || '112'}), Loud Siren &amp; Fake Call are still active
        </div>
      )}

      {/* Automatic Overdue Check-In Escalation Modal */}
      {overdueModalOpen && activeCheckIn && (
        <div className="fixed inset-0 z-[980] flex items-center justify-center bg-rose-950/85 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#0D111C] border border-rose-500/60 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-rose-600 flex items-center justify-center text-white animate-pulse">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-lg font-extrabold text-white">Safety Check-In Overdue</h2>
                <p className="text-xs text-rose-200">
                  Are you safe? You passed your expected arrival time for {activeCheckIn.destination_name}.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleMarkCheckInSafe}
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs py-3 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" /> I&apos;m Safe
              </button>
              <button
                type="button"
                onClick={() => handleExtendCheckIn(5)}
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-xs py-3 cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Extend +5 min
              </button>
            </div>

            <a
              href={`https://wa.me/${formatWhatsAppNumber(
                activeCheckIn.contact_phone,
                currentCity?.country_code
              )}?text=${encodeURIComponent(
                `SAFETY ALERT from Saathi AI: I have not checked in on time while walking to ${activeCheckIn.destination_name}. Last live location: ${overdueMapsUrl}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs py-3"
            >
              <Share2 className="h-4 w-4" />
              Escalate Live GPS to {activeCheckIn.contact_name}
            </a>
          </div>
        </div>
      )}

      {/* Realistic Fake Incoming Call Overlay (With Audible Synthesized Ringtone) */}
      {fakeCallRinging && activeCaller && (
        <div className="fixed inset-0 z-[1000] flex flex-col items-center justify-between bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-950 p-10 text-center">
          <div className="mt-10 space-y-3">
            <div className="text-xs uppercase tracking-[0.25em] text-teal-300 font-semibold animate-pulse">
              Incoming Call
            </div>
            <div className="mx-auto h-24 w-24 rounded-full bg-gradient-to-br from-teal-400 to-indigo-500 flex items-center justify-center font-display text-3xl font-extrabold text-slate-950 shadow-2xl">
              {activeCaller.initial}
            </div>
            <h2 className="font-display text-3xl font-extrabold text-white">{activeCaller.name}</h2>
            <p className="text-sm text-slate-300">{activeCaller.sub}</p>
          </div>

          <div className="flex items-center gap-12 mb-10">
            <button
              type="button"
              onClick={() => setFakeCallRinging(null)}
              className="flex flex-col items-center gap-2 cursor-pointer"
            >
              <span className="h-16 w-16 rounded-full bg-rose-600 hover:bg-rose-500 flex items-center justify-center text-white shadow-xl">
                <PhoneOff className="h-7 w-7" />
              </span>
              <span className="text-xs text-slate-300 font-semibold">Decline</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const acceptedPersona = fakeCallRinging;
                setFakeCallRinging(null);
                setCompanionPersona(acceptedPersona);
                setCompanionMinimized(false);
                setCompanionOpen(true);
              }}
              className="flex flex-col items-center gap-2 cursor-pointer"
            >
              <span className="h-16 w-16 rounded-full bg-emerald-500 hover:bg-emerald-400 flex items-center justify-center text-slate-950 shadow-xl animate-bounce">
                <PhoneCall className="h-7 w-7" />
              </span>
              <span className="text-xs text-emerald-300 font-semibold">Accept</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
