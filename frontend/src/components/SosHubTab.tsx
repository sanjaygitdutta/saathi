import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Phone,
  PhoneIncoming,
  Plus,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import type {
  CheckInRecord,
  CityInfo,
  CompanionPersona,
  LatLng,
  SafeHaven,
} from '../types';

interface SosHubTabProps {
  city: CityInfo | null;
  currentPos: LatLng;
  destinationName: string;
  defaultEtaMin: number;
  nearestHaven: SafeHaven | null;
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
}

const QUICK_HELPLINES = [
  { num: '112', label: 'All-India SOS', cls: 'bg-rose-600 hover:bg-rose-500' },
  { num: '1091', label: 'Women Helpline', cls: 'bg-pink-600 hover:bg-pink-500' },
  { num: '181', label: 'Women Distress', cls: 'bg-purple-600 hover:bg-purple-500' },
  { num: '100', label: 'Police PCR', cls: 'bg-blue-600 hover:bg-blue-500' },
];

export const SosHubTab: React.FC<SosHubTabProps> = ({
  city,
  currentPos,
  destinationName,
  defaultEtaMin,
  nearestHaven,
  activeCheckIn,
  checkInHistory,
  checkInCountdownLabel,
  onStartCheckIn,
  onExtendCheckIn,
  onMarkCheckInSafe,
  onScheduleFakeCall,
  onOpenFullSosModal,
}) => {
  const [contactName, setContactName] = useState('Didi / Mom');
  const [contactPhone, setContactPhone] = useState('+91 9811000000');
  const [minutes, setMinutes] = useState(Math.max(5, Math.ceil(defaultEtaMin + 5)));
  const [creating, setCreating] = useState(false);

  const [fakePersona, setFakePersona] = useState<CompanionPersona>('didi');
  const [fakeDelay, setFakeDelay] = useState<number>(5);

  const mapsUrl = `https://maps.google.com/?q=${currentPos.lat.toFixed(6)},${currentPos.lng.toFixed(6)}`;
  const havenBit = nearestHaven ? ` Nearest safe haven: ${nearestHaven.name}.` : '';
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Live Safety Check-In via Saathi (${city?.name ?? 'India'}): Heading to ${destinationName || 'destination'}. Live GPS: ${mapsUrl}${havenBit}`
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await onStartCheckIn({
        contact_name: contactName.trim() || 'Trusted Contact',
        contact_phone: contactPhone.trim() || '112',
        destination_name: destinationName || 'Home',
        expected_minutes: minutes,
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* One-Tap Indian Emergency Helplines */}
      <div className="rounded-2xl bg-rose-950/35 border border-rose-500/35 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-display font-bold text-rose-200">
            <ShieldAlert className="h-4 w-4 text-rose-400" />
            Indian Emergency SOS
          </div>
          <button
            type="button"
            onClick={onOpenFullSosModal}
            className="text-[10px] font-bold text-rose-300 hover:text-white underline cursor-pointer"
          >
            Siren & Full SOS Panel
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {QUICK_HELPLINES.map((h) => (
            <a
              key={h.num}
              href={`tel:${h.num}`}
              className={`flex items-center justify-between rounded-xl px-3 py-2 text-white text-xs font-bold transition shadow ${h.cls}`}
            >
              <div>
                <div className="font-display text-sm leading-none">{h.num}</div>
                <div className="text-[10px] opacity-90 mt-0.5">{h.label}</div>
              </div>
              <Phone className="h-3.5 w-3.5" />
            </a>
          ))}
        </div>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noreferrer"
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 transition"
        >
          <Share2 className="h-3.5 w-3.5" />
          Share Live GPS Location on WhatsApp
        </a>
      </div>

      {/* Fake Incoming Call Scheduler */}
      <div className="rounded-2xl bg-indigo-950/35 border border-indigo-400/35 p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-display font-bold text-indigo-200">
          <PhoneIncoming className="h-4 w-4 text-indigo-400" />
          Fake Incoming Call (With Ringtone + Voice)
        </div>
        <p className="text-[11px] text-slate-300 leading-snug">
          Makes your phone ring with a realistic caller screen; answering starts a live spoken family roleplay call.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <select
            value={fakePersona}
            onChange={(e) => setFakePersona(e.target.value as CompanionPersona)}
            className="rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
          >
            <option value="didi">Caller: Didi ❤️</option>
            <option value="mom">Caller: Mom</option>
            <option value="papa">Caller: Papa</option>
          </select>
          <select
            value={fakeDelay}
            onChange={(e) => setFakeDelay(Number(e.target.value))}
            className="rounded-xl bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
          >
            <option value={0}>Ring Immediately</option>
            <option value={5}>Ring in 5 sec</option>
            <option value={15}>Ring in 15 sec</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => onScheduleFakeCall(fakePersona, fakeDelay)}
          className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs py-2 transition cursor-pointer"
        >
          <PhoneIncoming className="h-3.5 w-3.5" />
          {fakeDelay === 0 ? 'Trigger Fake Call Now' : `Schedule Fake Call (${fakeDelay}s)`}
        </button>
      </div>

      {/* Smart Safety Check-In Timer */}
      <div className="rounded-2xl bg-slate-900/90 border border-teal-400/30 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-display font-bold text-teal-200">
            <Timer className="h-4 w-4 text-teal-400" />
            Smart Safety Check-In Timer
          </div>
          {checkInCountdownLabel && (
            <span className="rounded-full bg-teal-500/20 border border-teal-400/40 px-2 py-0.5 text-[11px] font-extrabold text-teal-200 flex items-center gap-1">
              <Clock className="h-3 w-3" /> {checkInCountdownLabel}
            </span>
          )}
        </div>

        {activeCheckIn && activeCheckIn.status === 'active' ? (
          <div className="space-y-2.5">
            <div className="rounded-xl bg-emerald-500/12 border border-emerald-400/30 p-2.5 text-[11px] text-slate-200">
              <div className="font-bold text-emerald-300 flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" /> Monitoring Arrival
              </div>
              <p className="mt-0.5">
                Destination: <span className="font-semibold text-white">{activeCheckIn.destination_name}</span>
                <br />
                Escalation contact: <span className="text-teal-300">{activeCheckIn.contact_name}</span> ({activeCheckIn.contact_phone})
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onExtendCheckIn(5)}
                className="flex items-center justify-center gap-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-xs py-2 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> +5 min
              </button>
              <button
                type="button"
                onClick={onMarkCheckInSafe}
                className="flex items-center justify-center gap-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs py-2 cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> I&apos;m Safe
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2">
            <p className="text-[11px] text-slate-400">
              If you don&apos;t confirm safe arrival before the timer hits zero, Saathi triggers an automatic overdue escalation alert.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Contact Name"
                className="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
              />
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 phone"
                className="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100"
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span>Expected Arrival Window</span>
                <span className="font-bold text-teal-300">{minutes} min</span>
              </div>
              <input
                type="range"
                min={1}
                max={60}
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value))}
                className="w-full accent-teal-400"
              />
            </div>
            <button
              type="submit"
              disabled={creating}
              className="w-full rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-extrabold text-xs py-2 transition cursor-pointer"
            >
              {creating ? 'Starting Timer...' : 'Start Smart Check-In Timer'}
            </button>
          </form>
        )}

        {/* Recent Check-In History */}
        {checkInHistory.length > 0 && (
          <div className="pt-2 border-t border-slate-800 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Recent Check-Ins
            </div>
            {checkInHistory.slice(0, 3).map((ci) => (
              <div
                key={ci.id}
                className="flex items-center justify-between text-[11px] rounded-lg bg-slate-950/70 px-2.5 py-1.5 border border-slate-800/70"
              >
                <span className="text-slate-200 truncate">{ci.destination_name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                    ci.status === 'safe'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : ci.status === 'overdue'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-teal-500/20 text-teal-300'
                  }`}
                >
                  {ci.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
