import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronLeft,
  HeartHandshake,
  Lock,
  MapPin,
  PhoneCall,
  PhoneIncoming,
  Radio,
  Shield,
  ShieldAlert,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react';
import { getPrivacyPolicyUrl, getTermsOfServiceUrl } from '../api/client';
import type { CityInfo, UserProfile, VoiceLang } from '../types';

interface WelcomeScreenProps {
  cities: CityInfo[];
  initialProfile: UserProfile;
  initialStep?: 0 | 1 | 2 | 3;
  onComplete: (profile: UserProfile) => void;
}

const AVATAR_TONES: { id: NonNullable<UserProfile['avatarTone']>; label: string; swatch: string }[] = [
  { id: 'rose', label: 'Rose Lotus', swatch: 'from-pink-400 to-rose-500' },
  { id: 'teal', label: 'Aurora Teal', swatch: 'from-teal-400 to-emerald-500' },
  { id: 'violet', label: 'Twilight', swatch: 'from-violet-400 to-indigo-500' },
  { id: 'amber', label: 'Warm Gold', swatch: 'from-amber-400 to-orange-500' },
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  cities,
  initialProfile,
  initialStep = 0,
  onComplete,
}) => {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(initialStep);
  const [name, setName] = useState(initialProfile.name === 'Walker' ? '' : initialProfile.name || '');
  const [avatarTone, setAvatarTone] = useState<NonNullable<UserProfile['avatarTone']>>(
    initialProfile.avatarTone || 'rose'
  );
  const [cityId, setCityId] = useState(initialProfile.cityId || 'delhi');
  const [language, setLanguage] = useState<VoiceLang>(initialProfile.language || 'en');
  const [trustedName, setTrustedName] = useState(initialProfile.trustedName || 'Mom / Didi');
  const [trustedPhone, setTrustedPhone] = useState(initialProfile.trustedPhone || '');
  const [secondaryName, setSecondaryName] = useState(initialProfile.secondaryName || '');
  const [secondaryPhone, setSecondaryPhone] = useState(initialProfile.secondaryPhone || '');
  const [acceptedTerms, setAcceptedTerms] = useState<boolean>(Boolean(initialProfile.termsAcceptedAt));
  const [termsError, setTermsError] = useState<boolean>(false);

  const finish = () => {
    if (!acceptedTerms) {
      setTermsError(true);
      return;
    }
    setTermsError(false);
    onComplete({
      ...initialProfile,
      name: name.trim() || 'Friend',
      avatarTone,
      cityId,
      language,
      trustedName: trustedName.trim() || 'Mom / Didi',
      trustedPhone: trustedPhone.trim(),
      secondaryName: secondaryName.trim(),
      secondaryPhone: secondaryPhone.trim(),
      termsAcceptedAt: initialProfile.termsAcceptedAt || new Date().toISOString(),
      termsVersion: '2026-12',
      onboarded: true,
    });
  };

  return (
    <div className="fixed inset-0 z-[1200] overflow-y-auto saathi-scroll bg-[#090713] text-[#FAF7FF] flex flex-col">
      {/* Warm Twilight-Plum, Rose-Lotus & Safety-Teal Ambient Aurora */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-28 -left-24 h-96 w-96 rounded-full bg-pink-500/18 blur-[120px]" />
        <div className="absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-teal-500/15 blur-[130px]" />
        <div className="absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-violet-500/16 blur-[120px]" />
      </div>

      {/* Top Brand Bar */}
      <div className="relative z-10 flex items-center justify-between px-5 sm:px-8 pt-5 max-w-2xl w-full mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-2xl bg-gradient-to-br from-pink-400 via-rose-400 to-teal-400 p-[1.5px] shadow-lg shadow-pink-500/20">
            <div className="h-full w-full rounded-[14px] bg-[#120D22] flex items-center justify-center">
              <Shield className="h-4.5 w-4.5 text-teal-300 stroke-[2.4]" />
            </div>
          </div>
          <div>
            <div className="font-display text-base font-extrabold tracking-tight text-white flex items-center gap-1.5">
              Saathi
              <span className="rounded-md bg-gradient-to-r from-pink-400/25 to-teal-400/25 border border-teal-300/35 px-1.5 py-0.2 text-[10px] font-extrabold tracking-wider text-teal-200">
                AI
              </span>
              <span className="text-xs font-semibold text-pink-300">साथी</span>
            </div>
            <div className="text-[10px] text-purple-200/65">Har kadam aapke saath</div>
          </div>
        </div>

        <button
          type="button"
          onClick={finish}
          className="rounded-full bg-white/8 hover:bg-white/14 border border-white/12 px-3.5 py-1.5 text-xs font-semibold text-purple-100/85 hover:text-white transition cursor-pointer"
        >
          Skip
        </button>
      </div>

      {/* Main Centered Play Store Onboarding Card */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4 py-5">
        <div className="w-full max-w-xl rounded-[32px] bg-[#120D22]/92 border border-purple-300/15 backdrop-blur-2xl shadow-2xl overflow-hidden">
          {/* Step 0: Full-bleed Bespoke Artwork Splash */}
          {step === 0 && (
            <div>
              <div className="relative h-56 sm:h-64 w-full overflow-hidden">
                <img
                  src="/welcome-hero.jpg"
                  alt="Young Indian woman walking confidently along a warmly lit safe street"
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#120D22] via-[#120D22]/30 to-transparent" />

                {/* Floating Reassurance Pills over Artwork */}
                <div className="saathi-float absolute top-4 left-4 rounded-full bg-[#120D22]/85 border border-teal-400/45 backdrop-blur-md px-3 py-1 text-[11px] font-bold text-teal-200 flex items-center gap-1.5 shadow-lg">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  Safest Lit Path · 88/100
                </div>
                <div className="absolute top-4 right-4 rounded-full bg-[#120D22]/85 border border-pink-400/45 backdrop-blur-md px-3 py-1 text-[11px] font-bold text-pink-200 shadow-lg">
                  Safe Haven · 140m
                </div>
              </div>

              <div className="px-6 sm:px-8 pb-7 pt-2 space-y-5">
                <div className="space-y-2.5 text-center sm:text-left">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-pink-500/15 border border-pink-400/35 px-3 py-1 text-[11px] font-bold text-pink-200">
                    <Sparkles className="h-3.5 w-3.5 text-pink-300" />
                    Designed for Women &amp; Girls Worldwide
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.15]">
                    Walk{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-300 via-rose-300 to-teal-300">
                      fearless
                    </span>
                    , every step home.
                  </h1>
                  <p className="text-sm text-purple-100/80 leading-relaxed">
                    Whether you&apos;re returning from university, a late shift, or a transit station anywhere in the world — Saathi AI guides you along well-lit roads, stays on live voice call with you, and keeps help one tap away.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-2.5">
                    <HeartHandshake className="h-4 w-4 text-pink-300 mx-auto mb-1" />
                    <div className="text-[11px] font-bold text-white">100% Free</div>
                    <div className="text-[10px] text-purple-200/60">No ads or paywalls</div>
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-2.5">
                    <Lock className="h-4 w-4 text-teal-300 mx-auto mb-1" />
                    <div className="text-[11px] font-bold text-white">Private First</div>
                    <div className="text-[10px] text-purple-200/60">Data stays on device</div>
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-2.5">
                    <ShieldAlert className="h-4 w-4 text-rose-300 mx-auto mb-1" />
                    <div className="text-[11px] font-bold text-white">SOS 112 / 911</div>
                    <div className="text-[10px] text-purple-200/60">Works offline too</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 1: Safety-First Routes Preview */}
          {step === 1 && (
            <div className="p-6 sm:p-8 space-y-5">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/15 border border-teal-400/35 px-3 py-1 text-[11px] font-bold text-teal-200">
                  <MapPin className="h-3.5 w-3.5" /> Safety-First Night Navigation
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                  Choose the safest lit road, not the darkest shortcut.
                </h2>
                <p className="text-xs sm:text-sm text-purple-100/75 leading-relaxed">
                  Saathi AI checks real street lighting, community hazard reports, and nearby 24×7 Police Stations, Women&apos;s Safe Booths, Hospitals, and Transit Hubs worldwide.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-2xl bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-transparent border border-teal-400/45 p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-teal-400 text-slate-950 px-2.5 py-0.5 text-[10px] font-extrabold uppercase">
                      Recommended · Safest Route
                    </span>
                    <span className="font-display text-xl font-extrabold text-emerald-300">88/100</span>
                  </div>
                  <div className="text-xs text-white font-semibold">
                    Lit main boulevard · Passes Pink Police Booth &amp; open shops
                  </div>
                  <div className="text-[11px] text-emerald-300 flex items-center gap-1 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Just +2 min longer · Avoids 4 dark spots
                  </div>
                </div>

                <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-1 opacity-80">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-white/10 text-purple-200 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                      Usual Fastest Shortcut
                    </span>
                    <span className="font-display text-xl font-extrabold text-rose-400">51/100</span>
                  </div>
                  <div className="text-xs text-purple-200/70">
                    Unlit residential back-lanes with sparse night footfall
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-2xl bg-pink-500/10 border border-pink-400/25 px-3.5 py-2.5 text-xs text-pink-100">
                <Building2 className="h-4 w-4 text-pink-300 shrink-0" />
                <span>
                  Tap any <strong>Police Station, Pink Booth, Hospital, or Metro</strong> on the map for instant emergency safe detouring.
                </span>
              </div>
            </div>
          )}

          {/* Step 2: Companion, Fake Call & Live Family Share */}
          {step === 2 && (
            <div className="p-6 sm:p-8 space-y-5">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 border border-violet-400/35 px-3 py-1 text-[11px] font-bold text-violet-200">
                  <Radio className="h-3.5 w-3.5" /> Never Walk Alone Again
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                  Like having your Didi or best friend right on the call.
                </h2>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    icon: PhoneCall,
                    tone: 'bg-indigo-500/20 border-indigo-400/35 text-indigo-200',
                    title: 'Saathi AI Live Voice Companion',
                    desc: 'Talk hands-free in English, Español, Français, Hinglish, or हिन्दी. Keeps talking over the map if someone makes you uncomfortable.',
                  },
                  {
                    icon: PhoneIncoming,
                    tone: 'bg-pink-500/20 border-pink-400/35 text-pink-200',
                    title: 'Realistic Fake Incoming Call (With Ringtone)',
                    desc: 'Trigger a ringing call from "Sister / Didi ❤️", "Mom", or "Dad" in 5 seconds — accepting launches a spoken family roleplay call.',
                  },
                  {
                    icon: Volume2,
                    tone: 'bg-teal-500/20 border-teal-400/35 text-teal-200',
                    title: 'Live Family Trip Link & Smart Check-In',
                    desc: 'Share a live tracking link on WhatsApp so family watches your safe arrival, backed by an auto-escalating Check-In timer.',
                  },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={idx}
                      className="flex items-start gap-3.5 rounded-2xl bg-white/[0.04] border border-white/10 p-3.5"
                    >
                      <div className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${item.tone}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-xs sm:text-sm font-bold text-white">{item.title}</div>
                        <p className="text-[11px] sm:text-xs text-purple-200/70 mt-0.5 leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 3: Personal Profile & Safety Circle Setup */}
          {step === 3 && (
            <div className="p-6 sm:p-8 space-y-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-pink-500/15 border border-pink-400/35 px-3 py-1 text-[11px] font-bold text-pink-200">
                  <Users className="h-3.5 w-3.5" /> Set Up Your Personal Safety Circle
                </div>
                <h2 className="font-display text-2xl font-extrabold text-white">
                  Make Saathi AI truly yours
                </h2>
                <p className="text-xs text-purple-200/65">
                  Stored privately on your phone only — enables 1-tap WhatsApp Live Share, Check-Ins &amp; SOS.
                </p>
              </div>

              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-purple-200/70">
                      What should Saathi call you?
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Maya / Priya / Sofia"
                      className="w-full rounded-xl bg-[#090713] border border-purple-300/20 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-pink-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-purple-200/70">
                      Your City
                    </label>
                    <select
                      value={cityId}
                      onChange={(e) => setCityId(e.target.value)}
                      className="w-full rounded-xl bg-[#090713] border border-purple-300/20 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-teal-400"
                    >
                      {(cities.length > 0
                        ? cities
                        : [
                            { id: 'nyc', name: 'New York City (USA)' },
                            { id: 'london', name: 'London (UK)' },
                            { id: 'toronto', name: 'Toronto (Canada)' },
                            { id: 'sydney', name: 'Sydney (Australia)' },
                            { id: 'dubai', name: 'Dubai (UAE)' },
                            { id: 'singapore', name: 'Singapore' },
                            { id: 'tokyo', name: 'Tokyo (Japan)' },
                            { id: 'berlin', name: 'Berlin (Germany)' },
                            { id: 'delhi', name: 'Delhi NCR (India)' },
                            { id: 'mumbai', name: 'Mumbai (India)' },
                            { id: 'bengaluru', name: 'Bengaluru (India)' },
                          ]
                      ).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Avatar Theme + Voice Language */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-purple-200/70">
                      Profile Aura
                    </label>
                    <div className="flex items-center gap-2">
                      {AVATAR_TONES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setAvatarTone(t.id)}
                          title={t.label}
                          className={`h-8 w-8 rounded-full bg-gradient-to-br ${t.swatch} transition cursor-pointer ${
                            avatarTone === t.id ? 'ring-2 ring-white scale-110' : 'opacity-65 hover:opacity-100'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-purple-200/70">
                      Voice Language
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'en', label: 'English' },
                          { id: 'es', label: 'Español' },
                          { id: 'fr', label: 'Français' },
                          { id: 'hinglish', label: 'Hinglish' },
                          { id: 'hi', label: 'हिन्दी' },
                        ] as { id: VoiceLang; label: string }[]
                      ).map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => setLanguage(l.id)}
                          className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                            language === l.id
                              ? 'bg-teal-400/20 border-teal-400 text-teal-200'
                              : 'bg-[#090713] border-white/10 text-purple-200/70'
                          }`}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Safety Circle (2 Trusted People) */}
                <div className="rounded-2xl bg-white/[0.04] border border-pink-400/20 p-3.5 space-y-2.5">
                  <div className="text-[11px] font-bold text-pink-200 flex items-center gap-1.5">
                    <HeartHandshake className="h-3.5 w-3.5" />
                    Safety Circle (Mom, Didi, or Best Friend)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={trustedName}
                      onChange={(e) => setTrustedName(e.target.value)}
                      placeholder="Primary (e.g. Mom)"
                      className="rounded-xl bg-[#090713] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-400"
                    />
                    <input
                      type="tel"
                      value={trustedPhone}
                      onChange={(e) => setTrustedPhone(e.target.value)}
                      placeholder="+1 / +44 / +91 Phone"
                      className="rounded-xl bg-[#090713] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-400"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={secondaryName}
                      onChange={(e) => setSecondaryName(e.target.value)}
                      placeholder="Backup (e.g. Didi / Bestie)"
                      className="rounded-xl bg-[#090713] border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-400"
                    />
                    <input
                      type="tel"
                      value={secondaryPhone}
                      onChange={(e) => setSecondaryPhone(e.target.value)}
                      placeholder="+CountryCode (optional)"
                      className="rounded-xl bg-[#090713] border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-400"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Legal Consent & Safety Disclaimer Bar (Required before entering app) */}
          {(step === 0 || step === 3 || termsError) && (
            <div
              className={`px-6 sm:px-8 py-3 border-t transition ${
                termsError
                  ? 'bg-rose-950/55 border-rose-400/50'
                  : 'bg-[#0F0A1E]/95 border-white/10'
              }`}
            >
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked);
                    if (e.target.checked) setTermsError(false);
                  }}
                  className="mt-0.5 h-4 w-4 rounded accent-teal-400 shrink-0 cursor-pointer"
                />
                <span className="text-[11px] leading-snug text-purple-100/80">
                  I understand Saathi AI (by{' '}
                  <a
                    href="https://www.quantumrho.com"
                    target="_blank"
                    rel="noreferrer"
                    className="text-teal-300 underline"
                  >
                    QuantumRho
                  </a>
                  ) provides automated estimates only—not a safety guarantee or emergency dispatch—confirm I am 13+ (or have parental consent), and agree to the{' '}
                  <a
                    href={getTermsOfServiceUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="text-pink-300 underline font-semibold"
                  >
                    Terms &amp; Disclaimer
                  </a>{' '}
                  and{' '}
                  <a
                    href={getPrivacyPolicyUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="text-pink-300 underline font-semibold"
                  >
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>
              {termsError && (
                <div className="mt-1.5 text-[11px] font-bold text-rose-300">
                  Please check the box above to acknowledge the Safety Disclaimer &amp; Terms before continuing.
                </div>
              )}
            </div>
          )}

          {/* Step Dots + Navigation Footer */}
          <div className="px-6 sm:px-8 py-4 border-t border-white/10 bg-[#0D091A]/90 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s - 1) as 0 | 1 | 2 | 3)}
                  className="flex items-center gap-1 rounded-2xl bg-white/8 hover:bg-white/14 border border-white/12 px-3.5 py-2.5 text-xs font-bold text-purple-100 transition cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" /> Back
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2, 3].map((dot) => (
                    <span
                      key={dot}
                      className={`h-1.5 rounded-full transition-all ${
                        dot === step ? 'w-7 bg-gradient-to-r from-pink-400 to-teal-400' : 'w-2 bg-white/20'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {step > 0 && (
              <div className="hidden sm:flex items-center gap-1.5">
                {[0, 1, 2, 3].map((dot) => (
                  <span
                    key={dot}
                    className={`h-1.5 rounded-full transition-all ${
                      dot === step
                        ? 'w-7 bg-gradient-to-r from-pink-400 to-teal-400'
                        : dot < step
                          ? 'w-3 bg-teal-400/60'
                          : 'w-2 bg-white/20'
                    }`}
                  />
                ))}
              </div>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as 0 | 1 | 2 | 3)}
                className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-pink-400 via-rose-400 to-teal-400 hover:brightness-110 text-slate-950 font-extrabold text-xs px-6 py-3 shadow-lg shadow-pink-500/20 transition cursor-pointer"
              >
                {step === 0 ? 'Get Started' : 'Continue'} <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-extrabold text-xs px-6 py-3 shadow-lg shadow-teal-500/30 transition cursor-pointer"
              >
                Activate My Safety Shield <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
