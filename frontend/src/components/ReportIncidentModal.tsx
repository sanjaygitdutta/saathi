import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, MapPin, X } from 'lucide-react';
import { saathiApi } from '../api/client';
import type { IncidentCategory, IncidentRecord, LatLng } from '../types';

interface ReportIncidentModalProps {
  open: boolean;
  onClose: () => void;
  location: LatLng | null;
  cityId: string;
  onPickLocationOnMap: () => void;
  onSubmitted: (record: IncidentRecord) => void;
}

const CATEGORIES: { value: IncidentCategory; label: string; hint: string }[] = [
  { value: 'poor_lighting', label: 'Poor / Broken Streetlights', hint: 'Dark footpath or non-working lamps' },
  { value: 'isolated_stretch', label: 'Isolated / Deserted Stretch', hint: 'Very low footfall or closed shops' },
  { value: 'harassment', label: 'Harassment / Catcalling', hint: 'Verbal harassment or uncomfortable loitering' },
  { value: 'stalking', label: 'Stalking / Suspicious Activity', hint: 'Being followed or suspicious vehicles' },
  { value: 'theft_snatching', label: 'Snatching / Theft Risk', hint: 'Phone or bag snatching hotspot' },
  { value: 'unsafe_transit', label: 'Unsafe Auto / Bus Stop', hint: 'Unlit transit wait area' },
  { value: 'positive_patrol', label: 'Positive: Well-Lit / Police Patrol', hint: 'Helps boost safe score for other walkers!' },
];

export const ReportIncidentModal: React.FC<ReportIncidentModalProps> = ({
  open,
  onClose,
  location,
  cityId,
  onPickLocationOnMap,
  onSubmitted,
}) => {
  const [category, setCategory] = useState<IncidentCategory>('poor_lighting');
  const [severity, setSeverity] = useState(3);
  const [timeOfDay, setTimeOfDay] = useState<'night' | 'late_night' | 'evening' | 'day'>('night');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!location) {
      setError('Please pick a street location on the map first.');
      return;
    }
    if (description.trim().length < 5) {
      setError('Please add a brief note (at least 5 characters) to help other walkers.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const rec = await saathiApi.reportIncident({
        city_id: cityId,
        lat: location.lat,
        lng: location.lng,
        category,
        severity: category === 'positive_patrol' ? 1 : severity,
        time_of_day: timeOfDay,
        description: description.trim(),
      });
      setDescription('');
      onSubmitted(rec);
      onClose();
    } catch (err: any) {
      setError(err?.message ?? 'Could not submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[920] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3">
      <div className="w-full max-w-md rounded-3xl bg-[#0B1221] border border-amber-400/35 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-display text-sm font-bold text-white">Anonymous Safety Report</h2>
              <p className="text-[11px] text-slate-400">Immediately updates the live risk heatmap & route scores</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex items-center justify-between rounded-2xl bg-slate-900 border border-slate-700/80 px-3 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-200 min-w-0">
              <MapPin className="h-4 w-4 text-teal-400 shrink-0" />
              <span className="truncate">
                {location
                  ? `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`
                  : 'No location chosen yet'}
              </span>
            </div>
            <button
              type="button"
              onClick={onPickLocationOnMap}
              className="rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 px-2.5 py-1 text-[11px] font-bold text-teal-200 cursor-pointer shrink-0"
            >
              Pick on Map
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as IncidentCategory)}
              className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-teal-400"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {category !== 'positive_patrol' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Risk Severity ({severity}/5)
                </label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={severity}
                  onChange={(e) => setSeverity(Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Time Observed
                </label>
                <select
                  value={timeOfDay}
                  onChange={(e) => setTimeOfDay(e.target.value as any)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
                >
                  <option value="night">Night (8–11 PM)</option>
                  <option value="late_night">Late Night (11 PM+)</option>
                  <option value="evening">Evening (6–8 PM)</option>
                  <option value="day">Daytime</option>
                </select>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              What should other walkers know? (Anonymous)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe street lighting or road conditions only (e.g. Streetlights out along park corner after 9 PM)."
              className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />
            <p className="text-[10px] text-slate-400 leading-snug">
              Keep reports factual about street conditions only. Do not include personal names, phone numbers, emails, web links, or accusations against individuals/businesses.
            </p>
          </div>

          {error && <div className="text-xs text-rose-300">{error}</div>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs py-2.5 transition cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Submit Anonymous Report
          </button>
        </form>
      </div>
    </div>
  );
};
