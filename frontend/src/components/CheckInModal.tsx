import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Plus, ShieldCheck, Timer, X } from 'lucide-react';
import { saathiApi } from '../api/client';
import type { CheckInRecord, LatLng } from '../types';

interface CheckInModalProps {
  open: boolean;
  onClose: () => void;
  destinationName: string;
  defaultMinutes: number;
  defaultContactName?: string;
  defaultContactPhone?: string;
  currentPos: LatLng;
  activeCheckIn: CheckInRecord | null;
  onStarted: (rec: CheckInRecord) => void;
  onExtend?: (minutes: number) => void;
  onMarkedSafe: () => void;
}

export const CheckInModal: React.FC<CheckInModalProps> = ({
  open,
  onClose,
  destinationName,
  defaultMinutes,
  defaultContactName,
  defaultContactPhone,
  currentPos,
  activeCheckIn,
  onStarted,
  onExtend,
  onMarkedSafe,
}) => {
  const [contactName, setContactName] = useState(defaultContactName || 'Mom / Didi');
  const [contactPhone, setContactPhone] = useState(defaultContactPhone || '');
  const [minutes, setMinutes] = useState(Math.max(5, Math.ceil(defaultMinutes + 5)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Keep synced with user's Safety Circle profile whenever modal opens
  useEffect(() => {
    if (open) {
      setError(null);
      if (defaultContactName) setContactName(defaultContactName);
      if (defaultContactPhone) setContactPhone(defaultContactPhone);
      setMinutes(Math.max(5, Math.min(60, Math.ceil(defaultMinutes + 5))));
    }
  }, [open, defaultContactName, defaultContactPhone, defaultMinutes]);

  if (!open) return null;

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPhone = contactPhone.trim();
    if (!/^[+0-9\-\s()]{6,24}$/.test(cleanedPhone)) {
      setError('Please enter a valid phone number (at least 6 digits, e.g. +91 98XXXXXXXX).');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const rec = await saathiApi.createCheckIn({
        contact_name: contactName.trim() || 'Trusted Contact',
        contact_phone: cleanedPhone,
        destination_name: destinationName || 'Home',
        expected_minutes: minutes,
        origin_lat: currentPos.lat,
        origin_lng: currentPos.lng,
      });
      onStarted(rec);
      onClose();
    } catch (err: any) {
      setError(err?.message ?? 'Could not activate check-in timer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[920] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3">
      <div className="w-full max-w-md rounded-3xl bg-[#120D22] border border-teal-400/35 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Timer className="h-5 w-5 text-teal-400" />
            <div>
              <h2 className="font-display text-sm font-bold text-white">Smart Safety Check-In</h2>
              <p className="text-[11px] text-purple-200/65">Auto-alerts your contact if you don&apos;t confirm arrival</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-purple-200/60 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          {activeCheckIn && activeCheckIn.status === 'active' ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/35 p-4 text-xs space-y-1">
                <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" /> Check-In Active
                </div>
                <p className="text-slate-200">
                  Watching your walk to <span className="font-semibold text-white">{activeCheckIn.destination_name}</span>.
                  Emergency contact: <span className="text-teal-300">{activeCheckIn.contact_name}</span> ({activeCheckIn.contact_phone}).
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {onExtend && (
                  <button
                    type="button"
                    onClick={() => onExtend(5)}
                    className="flex items-center justify-center gap-1.5 rounded-2xl bg-white/8 hover:bg-white/14 border border-white/15 text-white font-bold text-xs py-3 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" /> Extend +5 min
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onMarkedSafe();
                    onClose();
                  }}
                  className={`${onExtend ? '' : 'col-span-2'} flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs py-3 cursor-pointer`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  I&apos;m Safe
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleStart} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-purple-200/70">
                  Trusted Contact Name
                </label>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full rounded-xl bg-[#090713] border border-purple-300/20 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-teal-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-purple-200/70">
                  Contact Phone (WhatsApp / SMS)
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+1 / +44 / +91 Phone"
                  className="w-full rounded-xl bg-[#090713] border border-purple-300/20 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-teal-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-purple-200/70">
                  Expected Arrival Window: <span className="text-teal-300">{minutes} minutes</span>
                </label>
                <input
                  type="range"
                  min={5}
                  max={60}
                  value={minutes}
                  onChange={(e) => setMinutes(Number(e.target.value))}
                  className="w-full accent-teal-400"
                />
              </div>
              {error && <div className="text-xs text-rose-300">{error}</div>}
              <button
                type="submit"
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-extrabold text-xs py-2.5 cursor-pointer"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Timer className="h-4 w-4" />}
                Activate Safety Check-In Timer
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
