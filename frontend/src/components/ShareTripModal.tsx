import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Radio, Share2, X } from 'lucide-react';
import { getPublicTrackerUrl } from '../api/client';
import { formatWhatsAppNumber } from '../data/emergencyDirectory';
import type { LiveTripRecord } from '../types';

interface ShareTripModalProps {
  open: boolean;
  onClose: () => void;
  trip: LiveTripRecord | null;
  trustedPhone?: string;
  countryCode?: string;
  onOpenTrackerPreview: (tripId: string) => void;
}

export const ShareTripModal: React.FC<ShareTripModalProps> = ({
  open,
  onClose,
  trip,
  trustedPhone,
  countryCode,
  onOpenTrackerPreview,
}) => {
  const [copied, setCopied] = useState(false);

  if (!open || !trip) return null;

  const trackUrl = getPublicTrackerUrl(trip.id);
  const shareText = `Track my live night walk on Saathi AI! Heading to ${trip.destination_name} (${trip.city_name}). Route Safety Score: ${trip.safety_score}/100. Live map: ${trackUrl}`;
  const cleanPhone = formatWhatsAppNumber(trustedPhone, countryCode);
  const waHref = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(shareText)}`
    : `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(trackUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-[940] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3">
      <div className="w-full max-w-md rounded-3xl bg-[#0B1221] border border-teal-400/45 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-gradient-to-r from-teal-950/60 to-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center text-teal-300">
              <Radio className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <h2 className="font-display text-sm font-extrabold text-white">Live Family Trip Link Ready</h2>
              <p className="text-[11px] text-teal-300">Auto-updates your live location & ETA every 3 seconds</p>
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

        <div className="p-5 space-y-4">
          <div className="rounded-2xl bg-slate-900 border border-slate-700 p-3 text-xs space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
              Shareable Tracking Link
            </div>
            <div className="font-mono text-teal-300 break-all">{trackUrl}</div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5"
            >
              <Share2 className="h-3.5 w-3.5" /> WhatsApp Family
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-bold text-xs py-2.5 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Link Copied' : 'Copy Link'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTrackerPreview(trip.id);
            }}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 font-bold text-xs py-2.5 cursor-pointer"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Preview Family Live Tracker View
          </button>
        </div>
      </div>
    </div>
  );
};
