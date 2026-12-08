import React, { useEffect, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Phone,
  Radio,
  Shield,
  ShieldAlert,
} from 'lucide-react';
import { saathiApi } from '../api/client';
import type { LiveTripRecord } from '../types';

interface LiveTrackerViewProps {
  tripId: string;
  onExitTracker: () => void;
}

const liveBeaconIcon = L.divIcon({
  className: 'saathi-tracker-beacon',
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  html: `
    <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
      <div class="walker-pulse" style="position:absolute;inset:2px;border-radius:9999px;background:rgba(45,212,191,0.5);"></div>
      <div style="position:relative;width:16px;height:16px;border-radius:9999px;background:#2DD4BF;border:3px solid #ffffff;box-shadow:0 0 18px rgba(45,212,191,0.95);"></div>
    </div>
  `,
});

function TrackerCenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.panTo([lat, lng], { animate: true, duration: 0.6 });
  }, [lat, lng, map]);
  return null;
}

export const LiveTrackerView: React.FC<LiveTrackerViewProps> = ({ tripId, onExitTracker }) => {
  const [trip, setTrip] = useState<LiveTripRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await saathiApi.getLiveTrip(tripId);
        if (active) {
          setTrip(data);
          setError(null);
        }
      } catch {
        if (active) setError('Live trip link not found or expired.');
      }
    };
    load();
    const timer = window.setInterval(load, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [tripId]);

  if (error) {
    return (
      <div className="h-screen w-screen bg-[#070B14] text-slate-100 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <ShieldAlert className="h-12 w-12 text-rose-400" />
        <h1 className="font-display text-xl font-extrabold text-white">{error}</h1>
        <button
          type="button"
          onClick={onExitTracker}
          className="rounded-2xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-extrabold text-xs px-5 py-2.5 cursor-pointer"
        >
          Open Saathi AI App
        </button>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="h-screen w-screen bg-[#070B14] text-slate-100 flex flex-col items-center justify-center p-6 space-y-3">
        <Shield className="h-10 w-10 text-teal-400 animate-pulse" />
        <div className="text-sm font-semibold text-slate-300">Connecting to live Saathi AI safety beacon...</div>
      </div>
    );
  }

  const updatedLabel = new Date(trip.updated_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#070B14] text-slate-100">
      <MapContainer
        center={[trip.current_lat, trip.current_lng]}
        zoom={15}
        zoomControl={false}
        className="h-full w-full z-0"
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
          className="saathi-osm-dark-tiles"
          maxZoom={19}
        />
        <TrackerCenter lat={trip.current_lat} lng={trip.current_lng} />
        {trip.route_coordinates.length >= 2 && (
          <Polyline
            positions={trip.route_coordinates}
            pathOptions={{ color: '#10B981', weight: 6, opacity: 0.9 }}
          />
        )}
        <Marker position={[trip.current_lat, trip.current_lng]} icon={liveBeaconIcon} />
      </MapContainer>

      {/* Top Family Tracker Header */}
      <div className="absolute top-3 inset-x-3 z-[600] max-w-xl mx-auto rounded-3xl bg-[#0A101E]/95 border border-teal-400/45 backdrop-blur-2xl p-4 shadow-2xl space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center text-slate-950">
              <Shield className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="font-display text-sm font-extrabold text-white flex items-center gap-2">
                {trip.walker_name}&apos;s Live Safe Walk
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    trip.status === 'arrived'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : trip.status === 'sos'
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'bg-teal-500/20 text-teal-300'
                  }`}
                >
                  {trip.status === 'arrived' ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Radio className="h-3 w-3 animate-pulse" />
                  )}
                  {trip.status === 'arrived' ? 'Arrived Safely' : trip.status === 'sos' ? 'SOS Alert' : 'Live GPS'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                {trip.city_name} · Updated {updatedLabel}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitTracker}
            className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> App
          </button>
        </div>

        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3 text-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Destination</span>
            <span className="font-bold text-white truncate">{trip.destination_name}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all"
              style={{ width: `${trip.progress_pct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="flex items-center gap-1 text-teal-300 font-bold">
              <Clock className="h-3.5 w-3.5" />
              {trip.status === 'arrived' ? 'Reached' : `${Math.max(1, Math.ceil(trip.eta_minutes))} min ETA`}
            </span>
            <span className="text-emerald-300 font-bold">Route Safety {trip.safety_score}/100</span>
            {trip.nearest_haven_name && (
              <span className="flex items-center gap-1 text-slate-300 truncate">
                <Building2 className="h-3 w-3 text-teal-400" /> Near {trip.nearest_haven_name}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`https://maps.google.com/?q=${trip.current_lat.toFixed(6)},${trip.current_lng.toFixed(6)}`}
            target="_blank"
            rel="noreferrer"
            className="flex-1 text-center rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 py-2 text-xs font-bold text-slate-100"
          >
            Open Pin in Maps
          </a>
          <a
            href="tel:112"
            className="flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs px-4 py-2"
          >
            <Phone className="h-3.5 w-3.5" /> Call 112
          </a>
        </div>
      </div>

      {/* Organic Referral Footer Banner for Family/Friends Watching Live Walk */}
      <div className="absolute bottom-4 inset-x-3 z-[600] max-w-md mx-auto rounded-2xl bg-[#120D22]/95 border border-pink-400/35 backdrop-blur-xl px-4 py-3 shadow-2xl flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="font-display text-xs font-extrabold text-white flex items-center gap-1.5">
            Protected by Saathi
            <span className="rounded bg-gradient-to-r from-pink-400/25 to-teal-400/25 border border-teal-300/35 px-1.5 py-0.5 text-[9px] font-extrabold text-teal-200">
              AI
            </span>
          </div>
          <div className="text-[11px] text-purple-200/75 truncate">
            Free safe routes, AI call &amp; SOS 112 for women in India
          </div>
        </div>
        <button
          type="button"
          onClick={onExitTracker}
          className="rounded-xl bg-gradient-to-r from-pink-400 to-teal-400 text-slate-950 font-extrabold text-[11px] px-3.5 py-2 shrink-0 cursor-pointer"
        >
          Try Free
        </button>
      </div>
    </div>
  );
};
