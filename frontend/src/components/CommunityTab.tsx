import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  MapPin,
  PlusCircle,
  ShieldCheck,
  ThumbsUp,
} from 'lucide-react';
import type { IncidentRecord, LatLng } from '../types';

interface CommunityTabProps {
  cityName: string;
  incidents: IncidentRecord[];
  onOpenReport: () => void;
  onConfirmIncident: (incidentId: number) => Promise<void>;
  onResolveIncident: (incidentId: number, resolved: boolean) => Promise<void>;
  onFlagIncident: (incidentId: number) => Promise<void>;
  onFocusPoint: (pos: LatLng) => void;
}

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'poor_lighting', label: 'Lighting' },
  { id: 'harassment', label: 'Harassment' },
  { id: 'isolated_stretch', label: 'Isolated' },
  { id: 'stalking', label: 'Stalking' },
  { id: 'theft_snatching', label: 'Snatching' },
  { id: 'unsafe_transit', label: 'Transit' },
  { id: 'positive_patrol', label: 'Safe Patrol' },
];

const CAT_LABELS: Record<string, string> = {
  poor_lighting: 'Poor Streetlights',
  harassment: 'Harassment',
  isolated_stretch: 'Isolated Stretch',
  stalking: 'Suspicious Following',
  theft_snatching: 'Snatching Risk',
  unsafe_transit: 'Unsafe Transit',
  positive_patrol: 'Well-Lit / Patrol',
};

export const CommunityTab: React.FC<CommunityTabProps> = ({
  cityName,
  incidents,
  onOpenReport,
  onConfirmIncident,
  onResolveIncident,
  onFlagIncident,
  onFocusPoint,
}) => {
  const [filter, setFilter] = useState<string>('all');
  const [confirmedIds, setConfirmedIds] = useState<Set<number>>(new Set());
  const [flaggedIds, setFlaggedIds] = useState<Set<number>>(new Set());
  const [busyId, setBusyId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const list =
      filter === 'all' ? incidents : incidents.filter((inc) => inc.category === filter);
    return list.slice(0, 35);
  }, [incidents, filter]);

  const handleConfirm = async (id: number) => {
    if (confirmedIds.has(id) || busyId === id) return;
    setBusyId(id);
    try {
      await onConfirmIncident(id);
      setConfirmedIds((prev) => new Set(prev).add(id));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Anonymous Report Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-amber-500/15 via-slate-900 to-rose-500/10 border border-amber-400/35 p-3.5 space-y-2.5">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="h-4.5 w-4.5 text-amber-300 shrink-0 mt-0.5" />
          <div className="text-xs">
            <div className="font-display font-bold text-white">
              {cityName} Community Safety Feed
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
              Anonymous street reports immediately update the live heatmap and re-score walking routes for everyone.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenReport}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs py-2.5 shadow-lg shadow-amber-500/15 transition cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          Report Unsafe Stretch / Broken Streetlight
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold border transition cursor-pointer ${
              filter === f.id
                ? 'bg-teal-500/20 border-teal-400/50 text-teal-200'
                : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Incident Feed Cards */}
      <div className="space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Showing {filtered.length} recent reports in {cityName}
        </div>
        {filtered.map((inc) => {
          const isPos = inc.is_positive || inc.category === 'positive_patrol';
          const alreadyConfirmed = confirmedIds.has(inc.id);
          return (
            <div
              key={inc.id}
              onClick={() => onFocusPoint({ lat: inc.lat, lng: inc.lng })}
              className={`rounded-2xl border p-3 space-y-2 transition cursor-pointer ${
                isPos
                  ? 'bg-emerald-950/30 border-emerald-500/30 hover:border-emerald-400/60'
                  : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isPos
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : inc.severity >= 4
                        ? 'bg-rose-500/20 text-rose-200'
                        : 'bg-amber-500/20 text-amber-200'
                  }`}
                >
                  {isPos ? <ShieldCheck className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                  {CAT_LABELS[inc.category] ?? inc.category}
                </span>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  {inc.verified && (
                    <span className="inline-flex items-center gap-0.5 text-teal-300 font-semibold">
                      <CheckCircle2 className="h-3 w-3" /> Verified
                    </span>
                  )}
                  {!isPos && <span>Risk {inc.severity}/5</span>}
                </div>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">{inc.description}</p>

              <div className="flex items-center justify-between pt-1.5 border-t border-slate-800/80 text-[10px] text-slate-400 gap-1">
                <span className="flex items-center gap-1 truncate">
                  <MapPin className="h-3 w-3 text-teal-400 shrink-0" />
                  <span className="truncate">{inc.source}</span>
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {!isPos && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onResolveIncident(inc.id, !inc.resolved);
                      }}
                      className={`flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition cursor-pointer ${
                        inc.resolved
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-200'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {inc.resolved ? 'Fixed ✓' : 'Mark Fixed'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleConfirm(inc.id);
                    }}
                    disabled={alreadyConfirmed || busyId === inc.id}
                    className={`flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition cursor-pointer ${
                      alreadyConfirmed
                        ? 'bg-teal-500/20 text-teal-300'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    }`}
                  >
                    <ThumbsUp className="h-3 w-3" />
                    {alreadyConfirmed ? 'Confirmed' : 'Active'}
                    {inc.confirmations > 0 && <span>({inc.confirmations})</span>}
                  </button>
                  <button
                    type="button"
                    title="Flag abusive, inaccurate, or inappropriate report"
                    disabled={flaggedIds.has(inc.id)}
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (flaggedIds.has(inc.id)) return;
                      setFlaggedIds((prev) => new Set(prev).add(inc.id));
                      await onFlagIncident(inc.id);
                    }}
                    className={`flex items-center gap-1 rounded-lg px-1.5 py-1 font-semibold transition cursor-pointer ${
                      flaggedIds.has(inc.id)
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-200'
                    }`}
                  >
                    <Flag className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        <p className="text-[10px] text-slate-500 text-center pt-1">
          Reports reflect anonymous community observations, not verified official records. Flag abuse above or email contact@quantumrho.com for takedowns.
        </p>
      </div>
    </div>
  );
};
