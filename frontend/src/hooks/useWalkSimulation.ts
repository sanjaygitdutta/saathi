import { useEffect, useMemo, useRef, useState } from 'react';
import type { LatLng, RouteCandidate, RouteRiskAlert } from '../types';

function haversineM(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const p1 = (a.lat * Math.PI) / 180;
  const p2 = (b.lat * Math.PI) / 180;
  const dp = ((b.lat - a.lat) * Math.PI) / 180;
  const dl = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function useWalkSimulation(
  active: boolean,
  route: RouteCandidate | null,
  onTriggerAlert: (alert: RouteRiskAlert) => void
) {
  const [mode, setMode] = useState<'simulate' | 'gps'>('simulate');
  const [paused, setPaused] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(1);
  const [progress, setProgress] = useState(0); // 0 to 1
  const [gpsPos, setGpsPos] = useState<LatLng | null>(null);
  const [activeAlert, setActiveAlert] = useState<RouteRiskAlert | null>(null);
  const triggeredIdsRef = useRef<Set<number>>(new Set());

  // Reset when walk starts or route changes
  useEffect(() => {
    setProgress(0);
    setPaused(false);
    setActiveAlert(null);
    triggeredIdsRef.current = new Set();
  }, [active, route?.id]);

  // Simulate movement smoothly along route coordinates
  useEffect(() => {
    if (!active || !route || mode !== 'simulate' || paused) return;
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 1) return 1;
        // Complete a walk demo in ~35s at 1x speed so alerts trigger smoothly
        const step = 0.008 * speedMultiplier;
        return Math.min(1, prev + step);
      });
    }, 300);
    return () => window.clearInterval(interval);
  }, [active, route, mode, paused, speedMultiplier]);

  // Live GPS tracking mode
  useEffect(() => {
    if (!active || mode !== 'gps' || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 3000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [active, mode]);

  const walkerPosition = useMemo<LatLng | null>(() => {
    if (!active || !route || route.coordinates.length === 0) return null;
    if (mode === 'gps' && gpsPos) return gpsPos;
    const coords = route.coordinates;
    const exactIdx = progress * (coords.length - 1);
    const i0 = Math.floor(exactIdx);
    const i1 = Math.min(coords.length - 1, i0 + 1);
    const t = exactIdx - i0;
    return {
      lat: coords[i0][0] + (coords[i1][0] - coords[i0][0]) * t,
      lng: coords[i0][1] + (coords[i1][1] - coords[i0][1]) * t,
    };
  }, [active, route, mode, gpsPos, progress]);

  // Check proximity to route risk alerts (< 165m)
  useEffect(() => {
    if (!active || !route || !walkerPosition) return;
    for (const alert of route.alerts) {
      if (triggeredIdsRef.current.has(alert.incident_id)) continue;
      const dist = haversineM(walkerPosition, { lat: alert.lat, lng: alert.lng });
      if (dist <= 165) {
        triggeredIdsRef.current.add(alert.incident_id);
        setActiveAlert(alert);
        onTriggerAlert(alert);
        break;
      }
    }
  }, [active, route, walkerPosition, onTriggerAlert]);

  const remainingDistanceM = route ? Math.max(0, route.distance_m * (1 - progress)) : 0;
  const remainingMinutes = route ? Math.max(0, route.duration_min * (1 - progress)) : 0;

  return {
    mode,
    setMode,
    paused,
    setPaused,
    speedMultiplier,
    setSpeedMultiplier,
    progress,
    walkerPosition,
    activeAlert,
    dismissAlert: () => setActiveAlert(null),
    remainingDistanceM,
    remainingMinutes,
  };
}
