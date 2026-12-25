import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  Compass,
  Download,
  GraduationCap,
  HeartHandshake,
  Home,
  Lightbulb,
  Lock,
  Map as MapIcon,
  MapPin,
  MessageSquareWarning,
  Moon,
  Navigation,
  Phone,
  PhoneCall,
  PhoneIncoming,
  Plus,
  Radio,
  Search,
  Share2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Timer,
  TrainFront,
  X,
} from 'lucide-react';
import {
  getPrivacyPolicyUrl,
  getShareInviteUrl,
  getTermsOfServiceUrl,
  saathiApi,
  sanitizeTel,
} from '../api/client';
import type {
  CheckInRecord,
  CityInfo,
  CityPreset,
  GeocodeResult,
  LatLng,
  LiveTripRecord,
  RouteCandidate,
  SafeHaven,
  SavedPlace,
  UserProfile,
} from '../types';

interface DashboardViewProps {
  profile: UserProfile;
  cities: CityInfo[];
  currentCity: CityInfo | null;
  onSelectCity: (cityId: string) => void;
  travelHour: number;
  selectedRoute: RouteCandidate | null;
  nearestHaven: SafeHaven | null;
  activeCheckIn: CheckInRecord | null;
  checkInCountdownLabel: string | null;
  activeLiveTrip: LiveTripRecord | null;
  walking: boolean;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onOpenMap: (initialTab?: 'routes' | 'walk' | 'sos' | 'community') => void;
  onQuickDestinationSelect: (dest: LatLng, name: string) => void;
  onSaveQuickPlace: (place: SavedPlace) => void;
  onSelectPresetAndGoMap: (preset: CityPreset) => void;
  onRouteToHavenAndGoMap: (haven: SafeHaven) => void;
  onOpenCompanion: () => void;
  onTriggerFakeCall: () => void;
  onShareLiveTrip: () => void;
  onOpenSos: () => void;
  onTriggerInstantPanic: () => void;
  onOpenReport: () => void;
  onOpenCheckIn: () => void;
  onReplayWelcome: () => void;
}

const AVATAR_GRADIENTS: Record<NonNullable<UserProfile['avatarTone']>, string> = {
  rose: 'from-pink-400 to-rose-500',
  teal: 'from-teal-400 to-emerald-500',
  violet: 'from-violet-400 to-indigo-500',
  amber: 'from-amber-400 to-orange-500',
};

const QUICK_PLACE_SLOTS: {
  slot: SavedPlace['slot'];
  defaultLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
}[] = [
  { slot: 'home', defaultLabel: 'Home', icon: Home, tone: 'text-pink-300 bg-pink-500/15 border-pink-400/30' },
  { slot: 'hostel', defaultLabel: 'Dorm / Hostel', icon: GraduationCap, tone: 'text-violet-300 bg-violet-500/15 border-violet-400/30' },
  { slot: 'work', defaultLabel: 'Campus / Work', icon: Briefcase, tone: 'text-teal-300 bg-teal-500/15 border-teal-400/30' },
  { slot: 'metro', defaultLabel: 'Transit Stop', icon: TrainFront, tone: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/30' },
];

const GLOBAL_NIGHT_TIPS = [
  {
    title: 'Walk Facing Oncoming Traffic on Lit Sidewalks',
    body: 'Staying on well-lit main avenues where open shops and passing traffic can see you dramatically reduces risk after dark.',
  },
  {
    title: 'Use Fake Call or Saathi AI Before Things Escalate',
    body: 'Speaking aloud on a live call ("I\'m 2 minutes away, waiting right outside") is one of the fastest non-confrontational deterrents.',
  },
  {
    title: 'Share Your Live Walk Link Before Leaving Transit Stops',
    body: 'Tap "Share Live Walk" so family or roommates can watch your live beacon, ETA, and nearest 24×7 Safe Haven in real time.',
  },
  {
    title: 'Local Emergency SOS Works Anywhere Worldwide — Even Offline',
    body: 'Saathi AI adapts automatically to your country (911 US/CA, 999 UK/UAE/SG, 000 AU, 110 JP, 112 EU/India/Global) and works offline.',
  },
];

function getWarmGreeting(): string {
  const hr = new Date().getHours();
  if (hr >= 20 || hr < 5) return 'Stay safe tonight';
  if (hr >= 17) return 'Good evening';
  if (hr >= 12) return 'Good afternoon';
  return 'Good morning';
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  cities,
  currentCity,
  onSelectCity,
  travelHour,
  selectedRoute,
  nearestHaven,
  activeCheckIn,
  checkInCountdownLabel,
  activeLiveTrip,
  walking,
  canInstallPwa,
  onInstallPwa,
  onOpenMap,
  onQuickDestinationSelect,
  onSaveQuickPlace,
  onSelectPresetAndGoMap,
  onRouteToHavenAndGoMap,
  onOpenCompanion,
  onTriggerFakeCall,
  onShareLiveTrip,
  onOpenSos,
  onTriggerInstantPanic,
  onOpenReport,
  onOpenCheckIn,
  onReplayWelcome,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);

  // Saved Quick Place editor modal state
  const [editingSlot, setEditingSlot] = useState<SavedPlace['slot'] | null>(null);
  const [slotQuery, setSlotQuery] = useState('');
  const [slotResults, setSlotResults] = useState<GeocodeResult[]>([]);

  // Tactile Hold-for-SOS (1.4s hold triggers instant Panic SOS + Siren!)
  const [holdPct, setHoldPct] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  const holdTriggeredRef = useRef(false);

  const [tipIdx, setTipIdx] = useState(0);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [legalTab, setLegalTab] = useState<'privacy' | 'terms' | 'licenses'>('privacy');
  const [inviteCopied, setInviteCopied] = useState(false);

  const handleInviteFriend = async () => {
    const shareUrl = getShareInviteUrl();
    const shareText = `Hey! I'm using Saathi AI — a free women's night safety app worldwide with well-lit safe routes, 24×7 Safe Havens, live AI voice companion, fake call & 1-tap SOS. Download it on Google Play: ${shareUrl}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Saathi AI · Women Night Safety & SOS',
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share failed — fall through to WhatsApp/copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setInviteCopied(true);
      window.setTimeout(() => setInviteCopied(false), 2600);
    } catch {
      // Ignore clipboard failures on non-HTTPS contexts
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
  };

  // Main search autocomplete
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    const id = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await saathiApi.geocode(query, currentCity?.id);
        setResults(res);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => window.clearTimeout(id);
  }, [query, currentCity?.id]);

  // Saved-place picker autocomplete
  useEffect(() => {
    if (!editingSlot) {
      setSlotResults([]);
      return;
    }
    const id = window.setTimeout(async () => {
      try {
        const res = await saathiApi.geocode(slotQuery, currentCity?.id);
        setSlotResults(res);
      } catch {
        setSlotResults([]);
      }
    }, 200);
    return () => window.clearTimeout(id);
  }, [editingSlot, slotQuery, currentCity?.id]);

  const holdActiveRef = useRef(false);

  const cancelSosHold = () => {
    holdActiveRef.current = false;
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldPct(0);
  };

  const startSosHold = () => {
    cancelSosHold();
    holdActiveRef.current = true;
    holdTriggeredRef.current = false;
    const start = Date.now();
    holdTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / 1400) * 100));
      setHoldPct(pct);
      if (pct >= 100) {
        holdActiveRef.current = false;
        if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
        holdTriggeredRef.current = true;
        setHoldPct(0);
        onTriggerInstantPanic();
      }
    }, 35);
  };

  const releaseSosHold = () => {
    const wasActive = holdActiveRef.current;
    cancelSosHold();
    if (wasActive && !holdTriggeredRef.current) {
      onOpenSos();
    }
  };

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    };
  }, []);

  const safetyScore = selectedRoute?.safety_score ?? 84;
  const isNight = travelHour >= 20 || travelHour < 6;
  const ringCircumference = 2 * Math.PI * 36;
  const ringOffset = ringCircumference * (1 - safetyScore / 100);

  const avatarGrad = AVATAR_GRADIENTS[profile.avatarTone ?? 'rose'];
  const displayName = profile.name && profile.name !== 'Walker' && profile.name !== 'Friend' ? profile.name : '';
  const initial = (displayName || 'S').charAt(0).toUpperCase();

  const savedPlaces = profile.savedPlaces ?? [];
  const circleMembers = [
    profile.trustedName
      ? { name: profile.trustedName, phone: profile.trustedPhone, badge: 'Primary' }
      : null,
    profile.secondaryName
      ? { name: profile.secondaryName, phone: profile.secondaryPhone || '', badge: 'Backup' }
      : null,
  ].filter(Boolean) as { name: string; phone: string; badge: string }[];

  const currentTip = GLOBAL_NIGHT_TIPS[tipIdx];
  const localEmergencyNum = currentCity?.emergency_number || '112';

  return (
    <div className="h-screen w-screen overflow-y-auto saathi-scroll bg-[#090713] text-[#FAF7FF] pb-28 md:pb-24">
      {/* Ambient Twilight-Rose & Teal Glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-gradient-to-b from-pink-500/12 via-violet-500/6 to-transparent" />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-4 space-y-5">
        {/* 1. Hero Welcome & Safety Shield Banner Card */}
        <section className="relative rounded-[30px] overflow-hidden border border-purple-300/15 shadow-2xl">
          <img
            src="/welcome-hero.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-28 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#120D22]/96 via-[#140E27]/88 to-[#0B1722]/85" />

          <div className="relative z-10 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={onReplayWelcome}
                title="Edit Profile & Safety Circle"
                className={`relative h-12 w-12 rounded-2xl bg-gradient-to-br ${avatarGrad} flex items-center justify-center font-display text-lg font-extrabold text-slate-950 shadow-lg cursor-pointer shrink-0`}
              >
                {initial}
                <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full bg-emerald-400 ring-2 ring-[#120D22]" />
              </button>
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-pink-200">
                  <Moon className="h-3 w-3 text-pink-300" />
                  <span>
                    {getWarmGreeting()}
                    {displayName ? `, ${displayName}` : ''} ✨
                  </span>
                  <span className="hidden sm:inline text-purple-200/50">·</span>
                  <span className="hidden sm:inline text-teal-300">Har kadam aapke saath</span>
                </div>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white flex flex-wrap items-center gap-2 mt-0.5">
                  <span className="inline-flex items-center gap-1.5">
                    Saathi
                    <span className="rounded-md bg-gradient-to-r from-pink-400/25 to-teal-400/25 border border-teal-300/40 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-teal-200">
                      AI
                    </span>
                    <span className="text-sm font-bold text-pink-300">साथी</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {isNight ? 'Night Shield On' : 'Shield Ready'}
                  </span>
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 rounded-2xl bg-[#0A0714]/85 border border-white/15 px-3 py-2">
                <MapPin className="h-3.5 w-3.5 text-teal-400" />
                <select
                  aria-label="Select City"
                  value={cities.some((c) => c.id === currentCity?.id) ? currentCity?.id : 'delhi'}
                  onChange={(e) => onSelectCity(e.target.value)}
                  className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#120D22]">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {canInstallPwa && (
                <button
                  type="button"
                  onClick={onInstallPwa}
                  className="flex items-center gap-1.5 rounded-2xl bg-teal-400/20 hover:bg-teal-400/30 border border-teal-400/40 text-teal-200 px-3 py-2 text-xs font-bold transition cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Install App
                </button>
              )}

              <button
                type="button"
                onClick={onReplayWelcome}
                className="rounded-2xl bg-white/8 hover:bg-white/14 border border-white/12 px-3 py-2 text-xs font-semibold text-purple-100 transition cursor-pointer"
              >
                Profile
              </button>
            </div>
          </div>
        </section>

        {/* Active Walk / Live Trip / Check-In Status Strip */}
        {(walking || activeCheckIn?.status === 'active' || activeLiveTrip) && (
          <div className="rounded-3xl bg-gradient-to-r from-emerald-950/90 via-teal-950/85 to-indigo-950/85 border border-teal-400/45 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xl">
            <div className="flex items-center gap-3">
              <span className="h-3 w-3 rounded-full bg-emerald-400 animate-pulse" />
              <div className="text-xs">
                <div className="font-display font-bold text-white flex items-center gap-2">
                  {walking ? 'Live Safe Walk Active' : 'Safety Protection Active'}
                  {checkInCountdownLabel && (
                    <span className="rounded-full bg-pink-500/25 border border-pink-400/40 px-2 py-0.5 text-[10px] text-pink-200">
                      Check-In {checkInCountdownLabel}
                    </span>
                  )}
                </div>
                <div className="text-purple-100/80 mt-0.5">
                  {activeLiveTrip
                    ? `Family tracking link live (${activeLiveTrip.id}) · Route Safety ${activeLiveTrip.safety_score}/100`
                    : 'Tap Resume to return to your live navigation & proximity voice alerts.'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {activeLiveTrip && (
                <button
                  type="button"
                  onClick={onShareLiveTrip}
                  className="rounded-xl bg-white/10 hover:bg-white/20 border border-teal-400/40 text-teal-100 font-bold text-xs px-3 py-2 flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" /> Share Link
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenMap('walk')}
                className="rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-extrabold text-xs px-4 py-2 flex items-center gap-1.5 cursor-pointer"
              >
                Resume Walk <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* 2. Top-Priority One-Thumb Safety Trio: Hold-for-SOS + AI Call + Fake Call */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Tactile Hold-for-SOS Shield */}
          <button
            type="button"
            onPointerDown={startSosHold}
            onPointerUp={releaseSosHold}
            onPointerLeave={cancelSosHold}
            onPointerCancel={cancelSosHold}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenSos();
              }
            }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-600 via-rose-700 to-pink-700 border border-rose-300/35 p-4 text-left shadow-xl sos-heartbeat select-none touch-none cursor-pointer"
          >
            {holdPct > 0 && (
              <div
                className="absolute inset-y-0 left-0 bg-white/25 transition-all"
                style={{ width: `${holdPct}%` }}
              />
            )}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-100">
                  Tap for SOS {localEmergencyNum} · Hold 2s Panic
                </div>
                <div className="font-display text-lg font-extrabold text-white mt-1.5">
                  Emergency SOS Shield
                </div>
                <div className="text-[11px] text-rose-100/90 mt-0.5">
                  Instant {localEmergencyNum} / Women&apos;s Helpline, Siren &amp; Live GPS
                </div>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-white/18 flex items-center justify-center text-white shrink-0">
                <ShieldAlert className="h-6 w-6" />
              </div>
            </div>
          </button>

          {/* Talk to Saathi AI Companion */}
          <button
            type="button"
            onClick={onOpenCompanion}
            className="rounded-3xl bg-gradient-to-br from-indigo-950/95 via-[#1B1436] to-violet-950/85 hover:border-indigo-300/50 border border-indigo-400/30 p-4 text-left transition cursor-pointer flex items-center justify-between gap-3"
          >
            <div>
              <div className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-bold text-indigo-200">
                <Sparkles className="h-3 w-3" /> EN · ES · FR · Hinglish · हिन्दी
              </div>
              <div className="font-display text-base font-extrabold text-white mt-1.5">
                Call Saathi AI
              </div>
              <div className="text-[11px] text-purple-200/75 mt-0.5">
                Stay on a live voice call all the way home
              </div>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-indigo-500/25 border border-indigo-400/40 flex items-center justify-center text-indigo-200 shrink-0">
              <PhoneCall className="h-5 w-5" />
            </div>
          </button>

          {/* Instant Fake Incoming Call */}
          <button
            type="button"
            onClick={onTriggerFakeCall}
            className="rounded-3xl bg-gradient-to-br from-[#23122C] via-[#1B1028] to-[#13142B] hover:border-pink-300/50 border border-pink-400/30 p-4 text-left transition cursor-pointer flex items-center justify-between gap-3"
          >
            <div>
              <div className="inline-flex items-center gap-1 rounded-full bg-pink-500/20 px-2.5 py-0.5 text-[10px] font-bold text-pink-200">
                Ringtone + Spoken Roleplay
              </div>
              <div className="font-display text-base font-extrabold text-white mt-1.5">
                Fake Call in 5 Sec
              </div>
              <div className="text-[11px] text-purple-200/75 mt-0.5">
                &ldquo;Didi ❤️&rdquo; rings your phone immediately
              </div>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-pink-500/20 border border-pink-400/35 flex items-center justify-center text-pink-200 shrink-0">
              <PhoneIncoming className="h-5 w-5" />
            </div>
          </button>
        </section>

        {/* 3. "Where Are You Heading?" + One-Tap Saved Quick Places (Home / Hostel / College / Metro) */}
        <section className="rounded-[28px] bg-[#120D22]/92 border border-purple-300/15 p-5 sm:p-6 shadow-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white">
                Where are you heading tonight?
              </h2>
              <p className="text-xs text-purple-200/65 mt-0.5">
                Tap a saved place or search any street worldwide to compare safest well-lit walking routes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenMap('routes')}
              className="flex items-center gap-1.5 rounded-xl bg-teal-400/15 hover:bg-teal-400/25 border border-teal-400/35 text-teal-200 px-3.5 py-2 text-xs font-bold transition cursor-pointer"
            >
              <MapIcon className="h-3.5 w-3.5" /> Explore Safety Map
            </button>
          </div>

          {/* Live Worldwide Destination Search */}
          <div className="relative">
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#090713] border border-purple-300/20 focus-within:border-teal-400 px-4 py-3 transition">
              <Search className="h-4 w-4 text-teal-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search any address in ${currentCity?.name ?? 'your city'} or worldwide...`}
                className="flex-1 bg-transparent text-sm text-white placeholder:text-purple-200/40 focus:outline-none"
              />
              {searching && <span className="text-[11px] text-teal-300">Searching...</span>}
            </div>

            {results.length > 0 && (
              <div className="absolute left-0 right-0 top-[54px] z-40 rounded-2xl bg-[#16102A] border border-purple-300/25 shadow-2xl overflow-hidden divide-y divide-white/10 max-h-60 overflow-y-auto">
                {results.map((r, i) => (
                  <button
                    key={`${r.name}-${i}`}
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setResults([]);
                      onQuickDestinationSelect({ lat: r.lat, lng: r.lng }, r.name);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-white/8 flex items-center justify-between gap-3 transition cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <MapPin className="h-4 w-4 text-teal-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{r.name}</div>
                        <div className="text-[11px] text-purple-200/60 truncate">{r.display_name}</div>
                      </div>
                    </div>
                    <span className="rounded-lg bg-teal-500/20 text-teal-200 px-2 py-0.5 text-[10px] font-bold shrink-0">
                      Safe Route →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Saved Quick Places Strip (1-Tap Route Home / Hostel / College / Metro) */}
          <div className="space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-purple-200/60">
              One-Tap Saved Places (Tap to Navigate · Hold/Edit to Set)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {QUICK_PLACE_SLOTS.map((slotDef) => {
                const Icon = slotDef.icon;
                const saved = savedPlaces.find((p) => p.slot === slotDef.slot);
                return (
                  <div
                    key={slotDef.slot}
                    className="rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 p-2.5 flex items-center justify-between gap-2 transition"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (saved) {
                          onQuickDestinationSelect({ lat: saved.lat, lng: saved.lng }, saved.address);
                        } else {
                          setEditingSlot(slotDef.slot);
                          setSlotQuery('');
                        }
                      }}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className={`h-8 w-8 rounded-xl border flex items-center justify-center shrink-0 ${slotDef.tone}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {slotDef.defaultLabel}
                        </div>
                        <div className="text-[10px] text-purple-200/60 truncate">
                          {saved ? saved.address : 'Tap to save'}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSlot(slotDef.slot);
                        setSlotQuery('');
                      }}
                      title={`Set ${slotDef.defaultLabel}`}
                      className="rounded-lg p-1 text-purple-200/50 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 1-Tap Curated City Night Walks */}
          {currentCity && currentCity.presets.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-200/60">
                <Sparkles className="h-3 w-3 text-pink-300" />
                Popular {currentCity.name} Night Walks
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {currentCity.presets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPresetAndGoMap(p)}
                    className="group rounded-2xl bg-[#0B0818] hover:bg-[#191230] border border-white/10 hover:border-teal-400/45 p-3 text-left transition cursor-pointer"
                  >
                    <div className="text-xs font-bold text-white group-hover:text-teal-300 transition flex items-center justify-between gap-1">
                      <span className="truncate">{p.title}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60 group-hover:opacity-100" />
                    </div>
                    <div className="text-[11px] text-purple-200/60 mt-1 line-clamp-2 leading-snug">
                      {p.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 4. Your Safety Circle (Family & Friends) + Live Walk Share */}
        <section className="rounded-3xl bg-[#120D22]/90 border border-pink-400/20 p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-pink-300">
                <HeartHandshake className="h-4 w-4" />
                Your Safety Circle
              </div>
              <p className="text-xs text-purple-200/65 mt-0.5">
                Keep Mom, Didi, or your best friend connected with 1-tap Live Walk Tracking &amp; Smart Check-Ins.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onShareLiveTrip}
                className="flex items-center gap-1.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-extrabold text-xs px-3.5 py-2 transition cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" /> Share Live Walk
              </button>
              <button
                type="button"
                onClick={onOpenCheckIn}
                className="flex items-center gap-1.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/15 text-white font-bold text-xs px-3 py-2 transition cursor-pointer"
              >
                <Timer className="h-3.5 w-3.5 text-amber-300" />
                {checkInCountdownLabel ? `Timer ${checkInCountdownLabel}` : 'Check-In'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {circleMembers.length > 0 ? (
              circleMembers.map((m, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#0A0714] border border-white/10 p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-9 w-9 rounded-full bg-gradient-to-br from-pink-400/30 to-violet-500/30 border border-pink-400/40 flex items-center justify-center font-display text-xs font-extrabold text-pink-200 shrink-0">
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                        {m.name}
                        <span className="rounded-full bg-pink-500/15 px-1.5 py-0.2 text-[9px] text-pink-200">
                          {m.badge}
                        </span>
                      </div>
                      <div className="text-[11px] text-purple-200/60 truncate">
                        {m.phone || 'Add phone in Profile for 1-tap dial'}
                      </div>
                    </div>
                  </div>
                  {m.phone ? (
                    <a
                      href={`tel:${sanitizeTel(m.phone)}`}
                      className="rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/35 px-3 py-1.5 text-xs font-bold text-teal-200 shrink-0"
                    >
                      Call
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={onReplayWelcome}
                      className="rounded-xl bg-white/8 hover:bg-white/14 px-2.5 py-1.5 text-[11px] font-semibold text-purple-200 cursor-pointer shrink-0"
                    >
                      Add #
                    </button>
                  )}
                </div>
              ))
            ) : (
              <button
                type="button"
                onClick={onReplayWelcome}
                className="rounded-2xl border border-dashed border-pink-400/35 p-3 text-xs text-pink-200 hover:bg-pink-500/10 transition cursor-pointer text-left"
              >
                + Add Mom, Didi, or a trusted friend to your Safety Circle
              </button>
            )}
          </div>
        </section>

        {/* 5. Bento Row: City Safety Pulse + Nearest 24×7 Verified Safe Haven */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* City Safety Pulse */}
          <div className="rounded-3xl bg-[#120D22]/90 border border-purple-300/15 p-5 flex items-center justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-300">
                <ShieldCheck className="h-4 w-4" />
                {currentCity?.name ?? 'India'} Safety Pulse
              </div>
              <div className="text-xs font-bold text-white">
                {currentCity?.police_unit ?? 'National Emergency 112'}
              </div>
              <p className="text-[11px] text-purple-200/65 leading-relaxed">
                {currentCity?.emergency_note ?? 'Live street lighting & verified Safe Havens active pan-India.'}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                <span className="rounded-lg bg-white/[0.05] border border-white/10 px-2.5 py-1 text-teal-200 font-semibold">
                  {currentCity?.haven_count ?? 0} Verified Havens
                </span>
                <span className="rounded-lg bg-white/[0.05] border border-white/10 px-2.5 py-1 text-purple-200">
                  {currentCity?.incident_count ?? 0} Reports
                </span>
              </div>
            </div>

            {/* Radial Safety Index Gauge */}
            <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 88 88">
                <circle cx="44" cy="44" r="36" stroke="rgba(255,255,255,0.09)" strokeWidth="7" fill="none" />
                <circle
                  cx="44"
                  cy="44"
                  r="36"
                  stroke={safetyScore >= 72 ? '#2DD4BF' : safetyScore >= 52 ? '#F59E0B' : '#FB7185'}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  fill="none"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-2xl font-extrabold text-white leading-none">
                  {safetyScore}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-teal-300 mt-0.5">
                  Safe Index
                </span>
              </div>
            </div>
          </div>

          {/* Nearest Verified 24x7 Safe Haven */}
          <div className="rounded-3xl bg-[#120D22]/90 border border-purple-300/15 p-5 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-pink-300">
                  <Building2 className="h-4 w-4" />
                  Nearest Verified Safe Haven
                </div>
                <div className="font-display text-base font-extrabold text-white mt-1 truncate">
                  {nearestHaven?.name ?? 'Scanning nearby police & hospitals...'}
                </div>
                <div className="text-xs text-purple-200/65 mt-0.5 truncate">
                  {nearestHaven?.address ?? '24×7 Police Stations, Pink Booths, Hospitals & Metro'}
                </div>
              </div>
              {nearestHaven?.distance_m != null && (
                <span className="rounded-xl bg-teal-400/15 border border-teal-400/35 px-2.5 py-1 text-xs font-extrabold text-teal-200 shrink-0">
                  {nearestHaven.distance_m < 1000
                    ? `${Math.round(nearestHaven.distance_m)}m`
                    : `${(nearestHaven.distance_m / 1000).toFixed(1)}km`}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {nearestHaven && (
                <button
                  type="button"
                  onClick={() => onRouteToHavenAndGoMap(nearestHaven)}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-extrabold text-xs py-2.5 transition cursor-pointer"
                >
                  <Navigation className="h-3.5 w-3.5" /> Navigate Safely Here
                </button>
              )}
              <a
                href={`tel:${sanitizeTel(nearestHaven?.phone)}`}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/15 text-white font-bold text-xs px-4 py-2.5 transition"
              >
                <Phone className="h-3.5 w-3.5 text-teal-300" /> Call {nearestHaven?.phone || '112'}
              </a>
            </div>
          </div>
        </section>

        {/* 6. Night Safety Tip + Community Report Banner */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 rounded-3xl bg-gradient-to-br from-[#16102A] to-[#111528] border border-purple-300/15 p-4 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
                <Lightbulb className="h-5 w-5" />
              </div>
              <div className="text-xs">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Night Safety Tip ({tipIdx + 1}/{GLOBAL_NIGHT_TIPS.length})
                </div>
                <div className="font-display text-sm font-bold text-white mt-0.5">
                  {currentTip.title}
                </div>
                <p className="text-purple-200/70 mt-0.5 leading-relaxed">{currentTip.body}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTipIdx((i) => (i + 1) % GLOBAL_NIGHT_TIPS.length)}
              className="rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 px-3 py-1.5 text-[11px] font-bold text-purple-100 shrink-0 cursor-pointer"
            >
              Next Tip
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenReport}
            className="rounded-3xl bg-gradient-to-br from-amber-500/18 to-rose-500/12 hover:from-amber-500/25 hover:to-rose-500/18 border border-amber-400/35 p-4 text-left flex flex-col justify-between transition cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <AlertTriangle className="h-5 w-5 text-amber-300" />
              <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                Anonymous
              </span>
            </div>
            <div className="mt-2">
              <div className="font-display text-sm font-extrabold text-white">
                Report a Dark or Unsafe Street
              </div>
              <div className="text-[11px] text-amber-100/80 mt-0.5">
                Help keep other women &amp; girls safe tonight →
              </div>
            </div>
          </button>
        </section>

        {/* 7. Share With a Sister/Friend (Organic Viral Loop) + Privacy Promise */}
        <section className="rounded-3xl bg-gradient-to-r from-pink-500/12 via-[#150F2B] to-teal-500/12 border border-pink-400/25 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-pink-400/25 to-teal-400/25 border border-pink-300/35 flex items-center justify-center text-pink-200 shrink-0">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-extrabold text-white">
                Share Saathi AI with your sister, roommate, or hostel group
              </div>
              <p className="text-[11px] text-purple-200/75 mt-0.5 leading-relaxed">
                100% free, zero ads, private on your device. Every woman who joins makes night streets safer worldwide.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleInviteFriend}
              className="flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-pink-400 via-rose-400 to-teal-400 hover:brightness-110 text-slate-950 font-extrabold text-xs px-4 py-2.5 shadow-lg shadow-pink-500/15 transition cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              {inviteCopied ? 'Invite Copied · Opening WhatsApp' : 'Invite on WhatsApp'}
            </button>
            <button
              type="button"
              onClick={() => {
                setLegalTab('privacy');
                setShowPrivacy(true);
              }}
              className="flex items-center gap-1.5 rounded-2xl bg-white/8 hover:bg-white/14 border border-white/12 text-purple-100 font-semibold text-xs px-3.5 py-2.5 transition cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5 text-teal-300" /> Legal &amp; Privacy
            </button>
          </div>
        </section>
      </div>

      {/* 3-Tab Legal, Terms, Safety Disclaimer & Open-Source Attribution Modal (QuantumRho) */}
      {showPrivacy && (
        <div className="fixed inset-0 z-[960] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#120D22] border border-teal-400/30 p-5 shadow-2xl space-y-4 max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-teal-500/15 border border-teal-400/35 flex items-center justify-center text-teal-300">
                  <Lock className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-extrabold text-white">
                    Saathi AI Legal &amp; Privacy Center
                  </h3>
                  <div className="text-[11px] text-teal-300">
                    Published by QuantumRho · quantumrho.com
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPrivacy(false)}
                className="rounded-lg p-1 text-purple-200/60 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#090713] p-1 border border-white/10">
              {(
                [
                  { id: 'privacy', label: 'Privacy' },
                  { id: 'terms', label: 'Terms & Notice' },
                  { id: 'licenses', label: 'Open Source' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLegalTab(tab.id)}
                  className={`rounded-xl py-1.5 text-[11px] font-bold transition cursor-pointer ${
                    legalTab === tab.id
                      ? 'bg-teal-400/20 text-teal-200 border border-teal-400/40'
                      : 'text-purple-200/65 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto saathi-scroll space-y-2.5 text-xs text-purple-100/80 leading-relaxed pr-0.5">
              {legalTab === 'privacy' && (
                <>
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3">
                    <strong className="text-white block mb-0.5">1. On-Device Profile &amp; Contacts</strong>
                    Your name, saved places, and Safety Circle numbers stay locally on your phone—zero ads, zero ad-tracking SDKs, no data selling.
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3">
                    <strong className="text-white block mb-0.5">2. Foreground Location Only</strong>
                    GPS is used solely when you plan a route or start an encrypted 192-bit live walk link (auto-expires automatically). Never tracked in background.
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3">
                    <strong className="text-white block mb-0.5">3. Global Privacy &amp; Grievance Contact</strong>
                    Aligned with GDPR (EU/UK), CCPA (USA), and India DPDP Act 2023. Intended for ages 13+ (with parental consent where required). Privacy or takedown requests:{' '}
                    <a href="mailto:contact@quantumrho.com" className="text-pink-300 underline">
                      contact@quantumrho.com
                    </a>
                    .
                  </div>
                </>
              )}

              {legalTab === 'terms' && (
                <>
                  <div className="rounded-2xl bg-rose-950/45 border border-rose-400/35 p-3">
                    <strong className="text-rose-200 block mb-0.5">Automated Estimates Only — Not a Safety Guarantee</strong>
                    Route safety scores, street-lighting indicators, Safe Haven pins, and AI responses are automated informational estimates from public map and community data. You remain responsible for judging real-world street conditions.
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3">
                    <strong className="text-white block mb-0.5">Not an Emergency Dispatch Service</strong>
                    Saathi AI (QuantumRho) is not affiliated with any police or government agency. In emergencies, dial your local emergency service directly (<strong>911</strong> US/CA, <strong>999</strong> UK/UAE/SG, <strong>000</strong> AU, <strong>110</strong> JP, or <strong>112</strong> EU/India/Global).
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3">
                    <strong className="text-white block mb-0.5">As-Is &amp; Limitation of Liability</strong>
                    Provided &ldquo;AS IS&rdquo; without warranty. To the fullest extent permitted by law, QuantumRho (a unit of Gita Enterprise) disclaims liability for third-party acts, network outages, or third-party map inaccuracies.
                  </div>
                </>
              )}

              {legalTab === 'licenses' && (
                <>
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3">
                    <strong className="text-white block mb-0.5">Map &amp; Routing Data (ODbL)</strong>
                    Map tiles, street-lighting tags, and pedestrian road graphs: <strong>&copy; OpenStreetMap contributors</strong> (Open Database License).
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3">
                    <strong className="text-white block mb-0.5">Permissive Open-Source Software</strong>
                    Built with React (MIT), Leaflet (BSD-2-Clause), Capacitor (MIT), Tailwind CSS (MIT), Lucide Icons (ISC), and FastAPI (MIT).
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3">
                    <strong className="text-white block mb-0.5">Publisher Information</strong>
                    QuantumRho (a unit of Gita Enterprise) ·{' '}
                    <a href="https://www.quantumrho.com" target="_blank" rel="noreferrer" className="text-teal-300 underline">
                      www.quantumrho.com
                    </a>{' '}
                    · contact@quantumrho.com
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <div className="flex items-center gap-3 text-xs font-bold">
                <a
                  href={getPrivacyPolicyUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="text-teal-300 hover:text-teal-200 underline"
                >
                  Full Privacy ↗
                </a>
                <a
                  href={getTermsOfServiceUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="text-pink-300 hover:text-pink-200 underline"
                >
                  Full Terms ↗
                </a>
              </div>
              <button
                type="button"
                onClick={() => setShowPrivacy(false)}
                className="rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-extrabold text-xs px-4 py-2 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Saved Place Search Picker Modal */}
      {editingSlot && (
        <div className="fixed inset-0 z-[950] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#120D22] border border-purple-300/25 p-5 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-extrabold text-white">
                  Set Your {QUICK_PLACE_SLOTS.find((s) => s.slot === editingSlot)?.defaultLabel}
                </h3>
                <p className="text-[11px] text-purple-200/65">
                  Save once for instant 1-tap safest routing anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="rounded-lg p-1 text-purple-200/60 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              type="text"
              autoFocus
              value={slotQuery}
              onChange={(e) => setSlotQuery(e.target.value)}
              placeholder={`Search address or landmark in ${currentCity?.name ?? 'India'}...`}
              className="w-full rounded-xl bg-[#090713] border border-purple-300/20 px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-teal-400"
            />

            <div className="max-h-56 overflow-y-auto saathi-scroll divide-y divide-white/10 rounded-xl border border-white/10 bg-[#0A0714]">
              {slotResults.map((r, i) => (
                <button
                  key={`${r.name}-${i}`}
                  type="button"
                  onClick={() => {
                    const label =
                      QUICK_PLACE_SLOTS.find((s) => s.slot === editingSlot)?.defaultLabel ?? 'Saved';
                    onSaveQuickPlace({
                      slot: editingSlot,
                      label,
                      address: r.name,
                      lat: r.lat,
                      lng: r.lng,
                    });
                    setEditingSlot(null);
                  }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-white/10 flex items-start gap-2 cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5 text-teal-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{r.name}</div>
                    <div className="text-[10px] text-purple-200/60 truncate">{r.display_name}</div>
                  </div>
                </button>
              ))}
              {slotResults.length === 0 && (
                <div className="p-3 text-xs text-purple-200/50 text-center">
                  Type a locality, metro station, or college name...
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Play Store–Style Floating / Docked Bottom Navigation Bar (With Center Elevated SOS FAB) */}
      <nav className="fixed bottom-0 md:bottom-4 inset-x-0 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-[460px] z-[700] bg-[#120D22]/96 border-t md:border border-purple-300/20 md:rounded-full backdrop-blur-2xl px-3 py-2 shadow-2xl grid grid-cols-5 items-center">
        <button
          type="button"
          className="flex flex-col items-center gap-0.5 py-1 text-pink-300 text-[10px] font-bold cursor-pointer"
        >
          <Shield className="h-4.5 w-4.5" /> Home
        </button>

        <button
          type="button"
          onClick={() => onOpenMap('routes')}
          className="flex flex-col items-center gap-0.5 py-1 text-purple-200/70 hover:text-teal-300 text-[10px] font-semibold transition cursor-pointer"
        >
          <Compass className="h-4.5 w-4.5" /> Safe Map
        </button>

        {/* Elevated Center SOS Floating Button */}
        <div className="flex justify-center -mt-6">
          <button
            type="button"
            onClick={onOpenSos}
            aria-label="Open Emergency SOS 112"
            className="h-14 w-14 rounded-full bg-gradient-to-br from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 text-white font-display font-extrabold text-xs flex flex-col items-center justify-center shadow-2xl sos-heartbeat border-4 border-[#090713] cursor-pointer"
          >
            <ShieldAlert className="h-5 w-5" />
            <span className="text-[9px] leading-none mt-0.5">SOS</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenCompanion}
          className="flex flex-col items-center gap-0.5 py-1 text-purple-200/70 hover:text-indigo-300 text-[10px] font-semibold transition cursor-pointer"
        >
          <Radio className="h-4.5 w-4.5" /> AI Call
        </button>

        <button
          type="button"
          onClick={() => onOpenMap('community')}
          className="flex flex-col items-center gap-0.5 py-1 text-purple-200/70 hover:text-amber-300 text-[10px] font-semibold transition cursor-pointer"
        >
          <MessageSquareWarning className="h-4.5 w-4.5" /> Reports
        </button>
      </nav>
    </div>
  );
};
