import React from 'react';
import {
  Building2,
  Navigation,
  Pause,
  PhoneCall,
  Play,
  Radio,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  CompanionPersona,
  RouteCandidate,
  SafeHaven,
  SpokenLogEntry,
  VoiceLang,
} from '../types';

interface WalkCompanionTabProps {
  walking: boolean;
  selectedRoute: RouteCandidate | null;
  progress: number;
  remainingMinutes: number;
  remainingDistanceM: number;
  mode: 'simulate' | 'gps';
  onChangeMode: (m: 'simulate' | 'gps') => void;
  paused: boolean;
  onTogglePause: () => void;
  speedMultiplier: 1 | 2;
  onToggleSpeed: () => void;
  onStartWalk: () => void;
  onEndWalk: () => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  language: VoiceLang;
  onChangeLanguage: (l: VoiceLang) => void;
  onTestVoiceAlert: () => void;
  spokenLog: SpokenLogEntry[];
  nearestHaven: SafeHaven | null;
  onDetourToHaven: (haven: SafeHaven) => void;
  onStartCompanionCall: (persona: CompanionPersona) => void;
}

export const WalkCompanionTab: React.FC<WalkCompanionTabProps> = ({
  walking,
  selectedRoute,
  progress,
  remainingMinutes,
  remainingDistanceM,
  mode,
  onChangeMode,
  paused,
  onTogglePause,
  speedMultiplier,
  onToggleSpeed,
  onStartWalk,
  onEndWalk,
  voiceEnabled,
  onToggleVoice,
  language,
  onChangeLanguage,
  onTestVoiceAlert,
  spokenLog,
  nearestHaven,
  onDetourToHaven,
  onStartCompanionCall,
}) => {
  return (
    <div className="space-y-4">
      {/* AI Safety Companion Live Call Card */}
      <div className="rounded-2xl bg-gradient-to-br from-indigo-950/75 via-slate-900 to-teal-950/45 border border-indigo-400/40 p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="font-display text-sm font-bold text-white flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-teal-300" />
              AI Safety Companion Call
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
              Stay on a live voice call while walking home — minimizes over the map so you never walk alone.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: 'saathi', name: 'Saathi AI', sub: 'Calm Safety Companion' },
              { id: 'didi', name: 'Didi ❤️', sub: 'Elder Sister Roleplay' },
              { id: 'mom', name: 'Mom', sub: 'Family Check-in Call' },
              { id: 'papa', name: 'Papa', sub: 'Waiting Outside Call' },
            ] as { id: CompanionPersona; name: string; sub: string }[]
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onStartCompanionCall(p.id)}
              className="flex items-center gap-2 rounded-xl bg-slate-900/90 hover:bg-indigo-500/25 border border-slate-700 hover:border-indigo-400/50 p-2.5 text-left transition cursor-pointer"
            >
              <div className="h-8 w-8 rounded-xl bg-indigo-500/25 text-indigo-200 flex items-center justify-center shrink-0">
                <PhoneCall className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{p.name}</div>
                <div className="text-[10px] text-slate-400 truncate">{p.sub}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Real-Time Walk Navigation & Voice Proximity Alerts */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-display font-bold text-white">
            <Radio className={`h-4 w-4 ${walking ? 'text-emerald-400 animate-pulse' : 'text-teal-400'}`} />
            Real-Time Walk & Voice Alerts
          </div>
          <button
            type="button"
            onClick={onToggleVoice}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold border cursor-pointer ${
              voiceEnabled
                ? 'bg-teal-500/15 border-teal-400/40 text-teal-200'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            {voiceEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
            {voiceEnabled ? 'Voice On' : 'Muted'}
          </button>
        </div>

        {/* 5-Language Global Voice Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {(['en', 'es', 'fr', 'hinglish', 'hi'] as VoiceLang[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => onChangeLanguage(l)}
                className={`rounded-lg px-2 py-1 text-[10px] font-bold transition cursor-pointer ${
                  language === l
                    ? 'bg-teal-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {l === 'en' ? 'EN' : l === 'es' ? 'ES' : l === 'fr' ? 'FR' : l === 'hinglish' ? 'Hinglish' : 'हिन्दी'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onTestVoiceAlert}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1 text-[10px] font-semibold text-teal-300 cursor-pointer"
          >
            Test Voice
          </button>
        </div>

        {walking && selectedRoute ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-200">
              <span className="font-bold text-teal-300">
                {Math.max(1, Math.ceil(remainingMinutes))} min · {(remainingDistanceM / 1000).toFixed(2)} km left
              </span>
              <span>{Math.round(progress * 100)}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeMode(mode === 'simulate' ? 'gps' : 'simulate')}
                className="rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-200 cursor-pointer"
              >
                {mode === 'simulate' ? 'Mode: Walk Demo' : 'Mode: Live GPS'}
              </button>
              {mode === 'simulate' && (
                <>
                  <button
                    type="button"
                    onClick={onTogglePause}
                    className="rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-teal-300 flex items-center gap-1 cursor-pointer"
                  >
                    {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                    {paused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleSpeed}
                    className="rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-200 cursor-pointer"
                  >
                    {speedMultiplier}×
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onEndWalk}
                className="ml-auto rounded-lg bg-rose-500/20 border border-rose-400/40 px-2.5 py-1 text-[11px] font-bold text-rose-200 cursor-pointer"
              >
                End Walk
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={!selectedRoute}
            onClick={onStartWalk}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-400 hover:bg-teal-300 disabled:opacity-40 text-slate-950 font-extrabold text-xs py-2.5 cursor-pointer"
          >
            <Navigation className="h-4 w-4" />
            {selectedRoute ? 'Start Live Walk Mode' : 'Select a Route First'}
          </button>
        )}
      </div>

      {/* Nearest Verified Safe Haven Quick Detour */}
      {nearestHaven && (
        <div className="rounded-2xl bg-teal-950/30 border border-teal-500/30 p-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-teal-300 flex items-center gap-1">
              <Building2 className="h-3 w-3" /> Nearest Verified Safe Haven
            </div>
            <div className="text-xs font-bold text-white truncate mt-0.5">{nearestHaven.name}</div>
            <div className="text-[11px] text-slate-400">
              {nearestHaven.distance_m != null ? `${Math.round(nearestHaven.distance_m)}m away · ` : ''}
              Open 24×7
            </div>
          </div>
          <button
            type="button"
            onClick={() => onDetourToHaven(nearestHaven)}
            className="rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold text-[11px] px-3 py-2 shrink-0 cursor-pointer"
          >
            Detour
          </button>
        </div>
      )}

      {/* Spoken Alert Activity Log */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Live Voice Alert Log ({spokenLog.length})
        </div>
        {spokenLog.length === 0 ? (
          <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3 text-[11px] text-slate-400">
            Start Walk Mode or tap <span className="text-teal-300 font-semibold">Test Voice</span> to hear real-time proximity safety alerts in English, Hinglish, or हिन्दी.
          </div>
        ) : (
          <div className="space-y-1.5 max-h-48 overflow-y-auto saathi-scroll">
            {spokenLog.map((entry) => (
              <div
                key={entry.id}
                className={`rounded-xl border px-3 py-2 text-[11px] ${
                  entry.kind === 'alert'
                    ? 'bg-rose-950/35 border-rose-500/30 text-rose-100'
                    : entry.kind === 'milestone'
                      ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-100'
                      : 'bg-slate-900/80 border-slate-800 text-slate-200'
                }`}
              >
                <div className="text-[9px] text-slate-400 font-mono">{entry.time}</div>
                <div className="leading-snug mt-0.5">{entry.text}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
