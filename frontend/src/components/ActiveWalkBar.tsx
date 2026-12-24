import React from 'react';
import {
  AlertTriangle,
  Building2,
  Clock,
  CornerUpRight,
  Pause,
  PhoneCall,
  Play,
  Radio,
  Share2,
  ShieldAlert,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { RouteCandidate, RouteRiskAlert, SafeHaven, VoiceLang } from '../types';

interface ActiveWalkBarProps {
  route: RouteCandidate;
  destinationName: string;
  progress: number;
  remainingMinutes: number;
  remainingDistanceM: number;
  mode: 'simulate' | 'gps';
  onChangeMode: (m: 'simulate' | 'gps') => void;
  paused: boolean;
  onTogglePause: () => void;
  speedMultiplier: 1 | 2;
  onToggleSpeed: () => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  language: VoiceLang;
  onToggleLanguage: () => void;
  activeAlert: RouteRiskAlert | null;
  onDismissAlert: () => void;
  nearestHaven: SafeHaven | null;
  onDetourToHaven: (haven: SafeHaven) => void;
  onOpenCompanion: () => void;
  onOpenCheckIn: () => void;
  onShareLiveTrip: () => void;
  onOpenSos: () => void;
  onEndWalk: () => void;
  checkInCountdownLabel: string | null;
}

export const ActiveWalkBar: React.FC<ActiveWalkBarProps> = ({
  route,
  destinationName,
  progress,
  remainingMinutes,
  remainingDistanceM,
  mode,
  onChangeMode,
  paused,
  onTogglePause,
  speedMultiplier,
  onToggleSpeed,
  voiceEnabled,
  onToggleVoice,
  language,
  onToggleLanguage,
  activeAlert,
  onDismissAlert,
  nearestHaven,
  onDetourToHaven,
  onOpenCompanion,
  onOpenCheckIn,
  onShareLiveTrip,
  onOpenSos,
  onEndWalk,
  checkInCountdownLabel,
}) => {
  const arrived = progress >= 0.995;
  const steps = route.steps ?? [];
  const nextStepIdx = steps.length > 0 ? Math.min(steps.length - 1, Math.floor(progress * steps.length)) : -1;
  const currentStep = nextStepIdx >= 0 ? steps[nextStepIdx] : null;

  return (
    <div className="absolute z-[580] inset-x-3 bottom-3 lg:left-[435px] lg:right-4 lg:bottom-4 max-w-2xl space-y-2.5">
      {/* Live Proximity Voice Alert Banner */}
      {activeAlert && (
        <div className="rounded-2xl bg-rose-950/95 border border-rose-400/60 backdrop-blur-xl px-4 py-3 shadow-2xl flex items-start gap-3 animate-pulse">
          <AlertTriangle className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-200">
              <span>Approaching Caution Zone</span>
              <span className="rounded-full bg-rose-500/30 px-2 py-0.5 text-[10px] text-rose-100">
                Risk {activeAlert.severity}/5
              </span>
            </div>
            <p className="text-xs text-slate-100 mt-0.5 leading-snug">{activeAlert.message}</p>
            <p className="text-[11px] text-teal-200 italic mt-1">
              “{language === 'hi'
                ? activeAlert.voice_prompt_hi_dev || activeAlert.voice_prompt_hi
                : language === 'hinglish'
                  ? activeAlert.voice_prompt_hi
                  : activeAlert.voice_prompt_en}”
            </p>
          </div>
          <button
            type="button"
            onClick={onDismissAlert}
            className="rounded-lg p-1 text-rose-200 hover:bg-rose-800/70 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Walk Companion HUD */}
      <div className="rounded-3xl bg-[#0A101E]/95 border border-teal-400/45 backdrop-blur-2xl p-4 shadow-2xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                <Radio className="h-3 w-3 animate-pulse" />
                {arrived ? 'Arrived Safely' : 'Live Safe Walk'}
              </span>
              <span className="text-xs font-bold text-white truncate">
                to {destinationName || 'Destination'}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300 mt-1">
              <span className="font-bold text-teal-300">
                {arrived ? '0 min' : `${Math.max(1, Math.ceil(remainingMinutes))} min left`}
              </span>
              <span>{(remainingDistanceM / 1000).toFixed(2)} km</span>
              <span className="text-emerald-300 font-semibold">Safety {route.safety_score}/100</span>
              {checkInCountdownLabel && (
                <span className="rounded-full bg-indigo-500/20 border border-indigo-400/35 px-2 py-0.5 text-[10px] font-semibold text-indigo-200 flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Check-in {checkInCountdownLabel}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer"
              title="Cycle Voice Alert Language (EN / ES / FR / Hinglish / Hindi)"
            >
              {language === 'hi' ? 'हिन्दी' : language === 'hinglish' ? 'Hinglish' : language.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={onToggleVoice}
              className={`rounded-xl border p-1.5 transition cursor-pointer ${
                voiceEnabled
                  ? 'bg-teal-500/20 border-teal-400/40 text-teal-200'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
              title={voiceEnabled ? 'Mute Voice Alerts' : 'Enable Voice Alerts'}
            >
              {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onEndWalk}
              className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              End
            </button>
          </div>
        </div>

        {/* Live Turn-by-Turn Next Instruction Strip */}
        {currentStep && !arrived && (
          <div className="rounded-2xl bg-slate-900/90 border border-slate-700/80 px-3 py-2 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <CornerUpRight className="h-4 w-4 text-teal-400 shrink-0" />
              <span className="font-semibold text-slate-100 truncate">{currentStep.instruction}</span>
            </div>
            {currentStep.distance_m > 0 && (
              <span className="text-[11px] font-bold text-teal-300 shrink-0">
                {Math.round(currentStep.distance_m)}m
              </span>
            )}
          </div>
        )}

        {/* Progress Bar + Simulation/GPS controls */}
        <div className="space-y-1.5">
          <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeMode(mode === 'simulate' ? 'gps' : 'simulate')}
                className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-0.5 text-[10px] font-semibold text-slate-200 hover:border-teal-400 cursor-pointer"
              >
                Mode: {mode === 'simulate' ? 'Walk Demo' : 'Live GPS'}
              </button>
              {mode === 'simulate' && !arrived && (
                <>
                  <button
                    type="button"
                    onClick={onTogglePause}
                    className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-0.5 text-[10px] font-semibold text-teal-300 flex items-center gap-1 cursor-pointer"
                  >
                    {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                    {paused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleSpeed}
                    className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-0.5 text-[10px] font-semibold text-slate-200 cursor-pointer"
                  >
                    {speedMultiplier}× speed
                  </button>
                </>
              )}
            </div>
            <span>{Math.round(progress * 100)}% complete</span>
          </div>
        </div>

        {/* One-Tap Companion & Safety Action Row */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <button
            type="button"
            onClick={onOpenCompanion}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-100 py-2 px-2 text-xs font-bold transition cursor-pointer"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            AI Call
          </button>

          <button
            type="button"
            onClick={onShareLiveTrip}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-100 py-2 px-2 text-xs font-bold transition cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share Walk
          </button>

          {nearestHaven ? (
            <button
              type="button"
              onClick={() => onDetourToHaven(nearestHaven)}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/35 text-teal-100 py-2 px-2 text-xs font-bold transition cursor-pointer truncate"
              title={`Emergency detour to ${nearestHaven.name}`}
            >
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Safe Haven</span>
            </button>
          ) : (
            <div className="rounded-xl bg-slate-900/70 border border-slate-800 py-2 px-2 text-[11px] text-slate-500 text-center">
              Havens
            </div>
          )}

          <button
            type="button"
            onClick={onOpenCheckIn}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 py-2 px-2 text-xs font-bold transition cursor-pointer"
          >
            <Timer className="h-3.5 w-3.5 text-amber-300" />
            Check-In
          </button>

          <button
            type="button"
            onClick={onOpenSos}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white py-2 px-2 text-xs font-extrabold shadow-lg shadow-rose-600/30 transition cursor-pointer"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            SOS
          </button>
        </div>
      </div>
    </div>
  );
};
