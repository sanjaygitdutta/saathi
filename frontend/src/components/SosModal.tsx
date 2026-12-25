import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Phone,
  PhoneIncoming,
  Share2,
  ShieldAlert,
  Siren,
  UserPlus,
  X,
} from 'lucide-react';
import { sanitizeTel } from '../api/client';
import {
  EMERGENCY_COUNTRY_LIST,
  formatWhatsAppNumber,
  getEmergencyProfile,
} from '../data/emergencyDirectory';
import type { CityInfo, LatLng, SafeHaven, TrustedContact } from '../types';

interface SosModalProps {
  open: boolean;
  onClose: () => void;
  city: CityInfo | null;
  currentPos: LatLng | null;
  nearestHaven: SafeHaven | null;
  onTriggerFakeCall: () => void;
}

const CONTACTS_KEY = 'saathi_trusted_contacts_v1';

export const SosModal: React.FC<SosModalProps> = ({
  open,
  onClose,
  city,
  currentPos,
  nearestHaven,
  onTriggerFakeCall,
}) => {
  const [sirenOn, setSirenOn] = useState(false);
  const [copied, setCopied] = useState(false);
  const [countryOverride, setCountryOverride] = useState<string>(city?.country_code || 'GLOBAL');
  const [contacts, setContacts] = useState<TrustedContact[]>(() => {
    try {
      const saved = localStorage.getItem(CONTACTS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [{ name: 'Trusted Contact', phone: '', relation: 'Family / Friend' }];
  });
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const sirenTimerRef = useRef<number | null>(null);

  const stopSiren = () => {
    if (sirenTimerRef.current) window.clearInterval(sirenTimerRef.current);
    try {
      oscRef.current?.stop();
      audioCtxRef.current?.close();
    } catch {}
    oscRef.current = null;
    audioCtxRef.current = null;
    setSirenOn(false);
  };

  useEffect(() => {
    if (open) {
      setCountryOverride(city?.country_code || 'GLOBAL');
      try {
        const saved = localStorage.getItem(CONTACTS_KEY);
        if (saved) setContacts(JSON.parse(saved));
      } catch {}
    } else {
      stopSiren();
    }
    return () => stopSiren();
  }, [open, city?.country_code]);

  if (!open) return null;

  const toggleSiren = () => {
    if (sirenOn) {
      stopSiren();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 880;
      gain.gain.value = 0.28;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      audioCtxRef.current = ctx;
      oscRef.current = osc;
      try {
        navigator.vibrate?.([300, 120, 300, 120, 450]);
      } catch {}
      let high = true;
      sirenTimerRef.current = window.setInterval(() => {
        high = !high;
        osc.frequency.setTargetAtTime(high ? 1180 : 720, ctx.currentTime, 0.05);
      }, 360);
      setSirenOn(true);
    } catch {
      setSirenOn(false);
    }
  };

  const emergencyProfile = getEmergencyProfile(countryOverride);
  const lat = currentPos?.lat ?? city?.center.lat ?? 40.742;
  const lng = currentPos?.lng ?? city?.center.lng ?? -73.991;
  const mapsUrl = `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
  const havenBit = nearestHaven ? ` Nearest safe haven: ${nearestHaven.name}.` : '';
  const sosText = `SOS! I feel unsafe walking right now in ${city?.name ?? emergencyProfile.countryName}. My live location: ${mapsUrl}${havenBit} Sent via Saathi AI Safety App.`;

  const copySos = async () => {
    try {
      await navigator.clipboard.writeText(sosText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {}
  };

  const primaryPhone = formatWhatsAppNumber(
    contacts.find((c) => c.phone.trim())?.phone,
    emergencyProfile.countryCode
  );
  const whatsappHref = primaryPhone
    ? `https://wa.me/${primaryPhone}?text=${encodeURIComponent(sosText)}`
    : `https://wa.me/?text=${encodeURIComponent(sosText)}`;

  const addContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    const next = [
      { name: newName.trim(), phone: newPhone.trim(), relation: 'Trusted Contact' },
      ...contacts.filter((c) => c.phone.trim()),
    ].slice(0, 3);
    setContacts(next);
    localStorage.setItem(CONTACTS_KEY, JSON.stringify(next));
    // Also sync back to Safety Circle profile if primary number wasn't set yet
    try {
      const rawProf = localStorage.getItem('saathi_user_profile_v1');
      if (rawProf) {
        const parsed = JSON.parse(rawProf);
        if (!parsed.trustedPhone) {
          parsed.trustedName = newName.trim();
          parsed.trustedPhone = newPhone.trim();
          localStorage.setItem('saathi_user_profile_v1', JSON.stringify(parsed));
        }
      }
    } catch {}
    setNewName('');
    setNewPhone('');
  };

  return (
    <div className="fixed inset-0 z-[950] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3">
      <div className="w-full max-w-lg rounded-3xl bg-[#0C111E] border border-rose-500/45 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-rose-950/90 to-slate-900 border-b border-rose-500/25">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-rose-600 flex items-center justify-center text-white shadow-lg shadow-rose-600/40">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-white">
                Emergency SOS · {emergencyProfile.flag} {emergencyProfile.countryName}
              </h2>
              <p className="text-[11px] text-rose-200">
                {city && city.country_code === emergencyProfile.countryCode
                  ? city.police_unit
                  : `24×7 Local Emergency Dispatch (${emergencyProfile.primaryNumber})`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Emergency Country"
              value={countryOverride}
              onChange={(e) => setCountryOverride(e.target.value)}
              className="rounded-xl bg-slate-900 border border-rose-400/35 px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
            >
              {EMERGENCY_COUNTRY_LIST.map((c) => (
                <option key={c.countryCode} value={c.countryCode}>
                  {c.flag} {c.countryCode} ({c.primaryNumber})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto saathi-scroll p-5 space-y-4">
          {/* Country-Aware National & Women's Emergency Helplines */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {emergencyProfile.helplines.map((h) => (
              <a
                key={h.number}
                href={`tel:${sanitizeTel(h.number)}`}
                className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-white shadow-lg transition ${h.accent}`}
              >
                <div>
                  <div className="font-display text-sm font-extrabold">
                    {h.label}
                  </div>
                  <div className="text-[10px] text-white/85">{h.sub}</div>
                </div>
                <Phone className="h-4 w-4 shrink-0" />
              </a>
            ))}
          </div>

          {/* Instant Deterrence Tools: Loud Siren + Fake Incoming Call */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={toggleSiren}
              className={`flex items-center justify-center gap-2 rounded-2xl py-3 px-3 text-xs font-extrabold border transition cursor-pointer ${
                sirenOn
                  ? 'bg-amber-400 text-slate-950 border-amber-300 animate-pulse'
                  : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border-amber-400/40'
              }`}
            >
              <Siren className="h-4 w-4" />
              {sirenOn ? 'STOP Loud Siren' : 'Sound Safety Siren'}
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onTriggerFakeCall();
              }}
              className="flex items-center justify-center gap-2 rounded-2xl py-3 px-3 text-xs font-extrabold bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-100 border border-indigo-400/40 transition cursor-pointer"
            >
              <PhoneIncoming className="h-4 w-4" />
              Fake Call (5 sec)
            </button>
          </div>

          {/* Live Location WhatsApp / Copy SOS */}
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-slate-200">Share Live GPS Emergency Alert</div>
            <p className="text-[11px] text-slate-400 bg-slate-950/80 rounded-xl p-2.5 border border-slate-800 font-mono leading-relaxed">
              {sosText}
            </p>
            <div className="flex items-center gap-2">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 transition"
              >
                <Share2 className="h-3.5 w-3.5" />
                Send via WhatsApp
              </a>
              <button
                type="button"
                onClick={copySos}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs py-2 px-3 transition cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Save Trusted Emergency Contact */}
          <form onSubmit={addContact} className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
              <UserPlus className="h-3.5 w-3.5 text-teal-400" />
              Trusted Emergency Contact (saved locally)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Name (e.g. Mom / Didi)"
                className="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-teal-400"
              />
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder={emergencyProfile.phonePlaceholder}
                className="rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-teal-400"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-200 text-xs font-bold px-3 py-1.5 cursor-pointer"
            >
              Save Trusted Contact
            </button>
            {contacts.filter((c) => c.phone).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {contacts
                  .filter((c) => c.phone)
                  .map((c, idx) => (
                    <a
                      key={idx}
                      href={`tel:${sanitizeTel(c.phone)}`}
                      className="rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1 text-[11px] text-slate-200 hover:border-teal-400"
                    >
                      Call {c.name}: <span className="text-teal-300 font-semibold">{c.phone}</span>
                    </a>
                  ))}
              </div>
            )}
          </form>

          <p className="text-[10px] text-slate-400 text-center leading-relaxed px-2">
            Direct-dial shortcuts to public emergency services only. Saathi AI (QuantumRho) does not operate emergency dispatch and relies on your phone&apos;s cellular/network signal.
          </p>
        </div>
      </div>
    </div>
  );
};
