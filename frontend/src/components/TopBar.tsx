import React from 'react';
import {
  AlertTriangle,
  Building2,
  Flame,
  LayoutGrid,
  MapPin,
  Moon,
  PhoneCall,
  Shield,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import type { CityInfo } from '../types';

interface TopBarProps {
  cities: CityInfo[];
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  travelHour: number;
  onChangeHour: (hour: number) => void;
  showHeatmap: boolean;
  onToggleHeatmap: () => void;
  showHavens: boolean;
  onToggleHavens: () => void;
  mapTheme: 'dark' | 'light';
  onToggleMapTheme: () => void;
  onOpenDashboard: () => void;
  onOpenReport: () => void;
  onOpenCompanion: () => void;
  onOpenSos: () => void;
}

const HOUR_OPTIONS = [
  { hour: 23, label: '11:00 PM · Late Night' },
  { hour: 21, label: '9:00 PM · Night' },
  { hour: 19, label: '7:00 PM · Evening' },
  { hour: 14, label: '2:00 PM · Daytime' },
];

export const TopBar: React.FC<TopBarProps> = ({
  cities,
  selectedCityId,
  onSelectCity,
  travelHour,
  onChangeHour,
  showHeatmap,
  onToggleHeatmap,
  showHavens,
  onToggleHavens,
  mapTheme,
  onToggleMapTheme,
  onOpenDashboard,
  onOpenReport,
  onOpenCompanion,
  onOpenSos,
}) => {
  const isNight = travelHour >= 20 || travelHour < 6;

  return (
    <header className="pointer-events-none absolute top-3 inset-x-3 z-[600] flex flex-wrap items-center justify-between gap-2">
      {/* Brand + Home Dashboard Toggle + City & Time Selectors */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl bg-[#0A101E]/90 border border-slate-700/60 backdrop-blur-xl px-3 py-2 shadow-2xl">
        <button
          type="button"
          onClick={onOpenDashboard}
          title="Back to Safety Home Dashboard"
          className="flex items-center gap-1.5 rounded-xl bg-slate-800/90 hover:bg-teal-500/20 border border-slate-700 hover:border-teal-400/40 px-2.5 py-1.5 text-xs font-bold text-teal-200 transition cursor-pointer"
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Home</span>
        </button>

        <div className="flex items-center gap-2 pr-2 border-r border-slate-700/70">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 text-slate-950 shadow-lg shadow-teal-500/20">
            <Shield className="h-4.5 w-4.5 stroke-[2.5]" />
          </div>
          <div className="leading-tight">
            <div className="font-display text-sm font-extrabold tracking-tight text-white flex items-center gap-1.5">
              Saathi
              <span className="rounded-md bg-gradient-to-r from-pink-400/25 to-teal-400/25 border border-teal-300/40 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-teal-200">
                AI
              </span>
              <span className="hidden sm:inline text-[11px] font-semibold text-pink-300">साथी</span>
            </div>
            <div className="text-[10px] text-slate-400 hidden sm:block">AI Night Safety Navigation · India</div>
          </div>
        </div>

        {/* City Picker */}
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-teal-400 shrink-0" />
          <select
            aria-label="Select Indian City"
            value={cities.some((c) => c.id === selectedCityId) ? selectedCityId : 'india'}
            onChange={(e) => {
              if (e.target.value !== 'india') onSelectCity(e.target.value);
            }}
            className="bg-slate-900/90 text-slate-100 text-xs font-semibold rounded-lg border border-slate-700/80 px-2 py-1 focus:outline-none focus:border-teal-400 cursor-pointer"
          >
            {selectedCityId === 'india' && <option value="india">Pan-India (Live)</option>}
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Time-of-day Risk Weight Selector */}
        <div className="flex items-center gap-1.5">
          {isNight ? (
            <Moon className="h-3.5 w-3.5 text-indigo-300 shrink-0" />
          ) : (
            <Sun className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          )}
          <select
            aria-label="Time of Walk"
            value={travelHour}
            onChange={(e) => onChangeHour(Number(e.target.value))}
            className="bg-slate-900/90 text-slate-100 text-xs font-medium rounded-lg border border-slate-700/80 px-2 py-1 focus:outline-none focus:border-teal-400 cursor-pointer"
          >
            {HOUR_OPTIONS.map((opt) => (
              <option key={opt.hour} value={opt.hour}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Layer Controls & Quick Safety Actions */}
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl bg-[#0A101E]/90 border border-slate-700/60 backdrop-blur-xl px-2.5 py-1.5 shadow-2xl">
        <button
          type="button"
          onClick={onToggleHeatmap}
          title="Toggle Incident Risk Heatmap"
          className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
            showHeatmap
              ? 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 border border-transparent'
          }`}
        >
          <Flame className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Risk Map</span>
        </button>

        <button
          type="button"
          onClick={onToggleHavens}
          title="Toggle Verified Safe Havens (Police, Hospitals, Metro)"
          className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
            showHavens
              ? 'bg-teal-500/20 text-teal-200 border border-teal-400/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 border border-transparent'
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Safe Havens</span>
        </button>

        <button
          type="button"
          onClick={onToggleMapTheme}
          title="Switch Dark / Light Map Tiles"
          className="flex items-center justify-center rounded-xl p-1.5 text-slate-300 hover:bg-slate-800/80 transition cursor-pointer"
        >
          {mapTheme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        <div className="h-5 w-px bg-slate-700/70 mx-0.5" />

        <button
          type="button"
          onClick={onOpenReport}
          className="flex items-center gap-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer"
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Report</span>
        </button>

        <button
          type="button"
          onClick={onOpenCompanion}
          className="flex items-center gap-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer"
        >
          <PhoneCall className="h-3.5 w-3.5" />
          <span className="hidden md:inline">AI Call</span>
        </button>

        <button
          type="button"
          onClick={onOpenSos}
          className="flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white px-3 py-1.5 text-xs font-bold shadow-lg shadow-rose-600/30 transition cursor-pointer"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>SOS 112</span>
        </button>
      </div>
    </header>
  );
};
