import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { sanitizeTel } from '../api/client';
import type {
  IncidentRecord,
  LatLng,
  RouteCandidate,
  SafeHaven,
  SafeHavenKind,
} from '../types';

interface MapViewProps {
  center: LatLng;
  zoom: number;
  mapTheme: 'dark' | 'light';
  showHeatmap: boolean;
  showHavens: boolean;
  origin: LatLng | null;
  destination: LatLng | null;
  originName: string;
  destinationName: string;
  routes: RouteCandidate[];
  selectedRouteId: string | null;
  onSelectRoute: (routeId: string) => void;
  incidents: IncidentRecord[];
  havens: SafeHaven[];
  walkerPosition: LatLng | null;
  focusPoint?: LatLng | null;
  mapClickMode: 'none' | 'origin' | 'destination' | 'report';
  onMapClick: (pos: LatLng) => void;
  onRerouteToHaven: (haven: SafeHaven) => void;
}

const HAVEN_STYLES: Record<SafeHavenKind, { bg: string; border: string; label: string; glyph: string }> = {
  pink_booth: { bg: '#DB2777', border: '#FBCFE8', label: 'Pink Police Booth', glyph: '★' },
  police: { bg: '#2563EB', border: '#BFDBFE', label: 'Police Station', glyph: '⛨' },
  hospital: { bg: '#059669', border: '#A7F3D0', label: '24×7 Hospital', glyph: '+' },
  metro: { bg: '#0891B2', border: '#A5F3FC', label: 'Metro / Rail Hub', glyph: 'M' },
  pharmacy_24x7: { bg: '#0D9488', border: '#99F6E4', label: '24×7 Pharmacy', glyph: 'Rx' },
};

const CATEGORY_PRETTY: Record<string, string> = {
  poor_lighting: 'Poor Street Lighting',
  harassment: 'Harassment Report',
  isolated_stretch: 'Isolated Stretch',
  stalking: 'Suspicious Following',
  theft_snatching: 'Snatching Alert',
  unsafe_transit: 'Unsafe Transit Stop',
  positive_patrol: 'Well-Lit / Patrol Verified',
};

function createPinIcon(kind: 'origin' | 'destination'): L.DivIcon {
  const isOrigin = kind === 'origin';
  const color = isOrigin ? '#14B8A6' : '#F43F5E';
  const label = isOrigin ? 'A' : 'B';
  return L.divIcon({
    className: 'saathi-pin-icon',
    iconSize: [30, 38],
    iconAnchor: [15, 36],
    popupAnchor: [0, -34],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;">
        <div style="width:28px;height:28px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 6px 18px rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;color:#fff;">
          ${label}
        </div>
        <div style="width:2px;height:8px;background:${color};box-shadow:0 2px 6px rgba(0,0,0,0.5);"></div>
      </div>
    `,
  });
}

function createHavenIcon(kind: SafeHavenKind): L.DivIcon {
  const st = HAVEN_STYLES[kind] ?? HAVEN_STYLES.police;
  return L.divIcon({
    className: 'saathi-haven-icon',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
    html: `
      <div style="
        width:26px;height:26px;border-radius:8px;
        background:${st.bg};border:1.5px solid ${st.border};
        box-shadow:0 4px 14px rgba(0,0,0,0.55);
        display:flex;align-items:center;justify-content:center;
        color:#ffffff;font-weight:800;font-size:${st.glyph.length > 1 ? '10px' : '13px'};
      ">${st.glyph}</div>
    `,
  });
}

const walkerIcon = L.divIcon({
  className: 'saathi-walker-icon',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  html: `
    <div style="position:relative;width:34px;height:34px;display:flex;align-items:center;justify-content:center;">
      <div class="walker-pulse" style="position:absolute;inset:2px;border-radius:9999px;background:rgba(45,212,191,0.45);"></div>
      <div style="position:relative;width:16px;height:16px;border-radius:9999px;background:#2DD4BF;border:3px solid #ffffff;box-shadow:0 0 16px rgba(45,212,191,0.9);"></div>
    </div>
  `,
});

function MapViewportController({
  center,
  zoom,
  routes,
  origin,
  destination,
  focusPoint,
}: {
  center: LatLng;
  zoom: number;
  routes: RouteCandidate[];
  origin: LatLng | null;
  destination: LatLng | null;
  focusPoint?: LatLng | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (focusPoint) {
      map.flyTo([focusPoint.lat, focusPoint.lng], 16, { duration: 0.6 });
    }
  }, [focusPoint, map]);

  useEffect(() => {
    if (routes.length > 0) {
      const pts: [number, number][] = [];
      routes.forEach((r) => {
        r.coordinates.forEach((c) => pts.push(c));
      });
      if (origin) pts.push([origin.lat, origin.lng]);
      if (destination) pts.push([destination.lat, destination.lng]);
      if (pts.length >= 2) {
        const bounds = L.latLngBounds(pts);
        map.fitBounds(bounds, { paddingTopLeft: [40, 84], paddingBottomRight: [40, 84], maxZoom: 16 });
        return;
      }
    }
    map.flyTo([center.lat, center.lng], zoom, { duration: 0.7 });
  }, [center.lat, center.lng, zoom, routes, origin, destination, map]);

  return null;
}

function MapClickHandler({
  mode,
  onMapClick,
}: {
  mode: 'none' | 'origin' | 'destination' | 'report';
  onMapClick: (pos: LatLng) => void;
}) {
  useMapEvents({
    click(e) {
      if (mode !== 'none') {
        onMapClick({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) });
      }
    },
  });
  return null;
}

type FreeTileProvider = 'osm' | 'esri' | 'satellite';

const TILE_PROVIDERS: Record<
  FreeTileProvider,
  {
    label: string;
    darkUrl: string;
    darkOverlayUrl?: string;
    lightUrl: string;
    lightOverlayUrl?: string;
    attribution: string;
    darkCssFilter?: boolean;
  }
> = {
  osm: {
    label: 'OpenStreetMap',
    darkUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    lightUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    darkCssFilter: true,
  },
  esri: {
    label: 'Esri Streets',
    darkUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    darkOverlayUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
    lightUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
  },
  satellite: {
    label: 'Satellite',
    darkUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    darkOverlayUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
    lightUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    lightOverlayUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Imagery &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
  },
};

const PROVIDER_ORDER: FreeTileProvider[] = ['osm', 'esri', 'satellite'];

export const MapView: React.FC<MapViewProps> = ({
  center,
  zoom,
  mapTheme,
  showHeatmap,
  showHavens,
  origin,
  destination,
  originName,
  destinationName,
  routes,
  selectedRouteId,
  onSelectRoute,
  incidents,
  havens,
  walkerPosition,
  focusPoint,
  mapClickMode,
  onMapClick,
  onRerouteToHaven,
}) => {
  const [tileProvider, setTileProvider] = useState<FreeTileProvider>('osm');
  const tileErrorsRef = useRef<number>(0);

  const originIcon = useMemo(() => createPinIcon('origin'), []);
  const destIcon = useMemo(() => createPinIcon('destination'), []);

  const havenIcons = useMemo(
    () => ({
      pink_booth: createHavenIcon('pink_booth'),
      police: createHavenIcon('police'),
      hospital: createHavenIcon('hospital'),
      metro: createHavenIcon('metro'),
      pharmacy_24x7: createHavenIcon('pharmacy_24x7'),
    }),
    []
  );

  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? routes[0] ?? null;

  const activeTileCfg = TILE_PROVIDERS[tileProvider];
  const tileUrl = mapTheme === 'dark' ? activeTileCfg.darkUrl : activeTileCfg.lightUrl;
  const overlayUrl = mapTheme === 'dark' ? activeTileCfg.darkOverlayUrl : activeTileCfg.lightOverlayUrl;
  const tileClassName =
    mapTheme === 'dark' && activeTileCfg.darkCssFilter ? 'saathi-osm-dark-tiles' : '';

  const handleTileError = () => {
    tileErrorsRef.current += 1;
    // Automatically fail over to the next free tile provider if 4+ tiles fail (e.g. blocked network)
    if (tileErrorsRef.current >= 4) {
      tileErrorsRef.current = 0;
      setTileProvider((cur) => {
        const idx = PROVIDER_ORDER.indexOf(cur);
        return PROVIDER_ORDER[(idx + 1) % PROVIDER_ORDER.length];
      });
    }
  };

  const cycleTileProvider = () => {
    tileErrorsRef.current = 0;
    setTileProvider((cur) => {
      const idx = PROVIDER_ORDER.indexOf(cur);
      return PROVIDER_ORDER[(idx + 1) % PROVIDER_ORDER.length];
    });
  };

  const negIncidents = useMemo(() => incidents.filter((i) => !i.is_positive), [incidents]);
  const posIncidents = useMemo(() => incidents.filter((i) => i.is_positive), [incidents]);

  return (
    <div className={`relative h-full w-full ${mapClickMode !== 'none' ? 'cursor-crosshair' : ''}`}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={zoom}
        zoomControl={false}
        className="h-full w-full z-0"
      >
        <TileLayer
          key={`${tileProvider}-${mapTheme}`}
          url={tileUrl}
          attribution={activeTileCfg.attribution}
          className={tileClassName}
          maxZoom={19}
          eventHandlers={{ tileerror: handleTileError }}
        />
        {overlayUrl && (
          <TileLayer
            key={`${tileProvider}-${mapTheme}-overlay`}
            url={overlayUrl}
            maxZoom={19}
            zIndex={2}
          />
        )}

        <MapViewportController
          center={center}
          zoom={zoom}
          routes={routes}
          origin={origin}
          destination={destination}
          focusPoint={focusPoint}
        />
        <MapClickHandler mode={mapClickMode} onMapClick={onMapClick} />

        {/* Layered Risk Heatmap Halos */}
        {showHeatmap &&
          negIncidents.map((inc) => {
            const isHigh = inc.severity >= 4;
            const isMed = inc.severity === 3;
            const color = isHigh ? '#F43F5E' : isMed ? '#F59E0B' : '#FB923C';
            const radius = isHigh ? 135 : isMed ? 95 : 65;
            return (
              <React.Fragment key={`inc-${inc.id}`}>
                <Circle
                  center={[inc.lat, inc.lng]}
                  radius={radius}
                  pathOptions={{
                    stroke: false,
                    fillColor: color,
                    fillOpacity: isHigh ? 0.16 : 0.11,
                  }}
                />
                <CircleMarker
                  center={[inc.lat, inc.lng]}
                  radius={isHigh ? 4.5 : 3.2}
                  pathOptions={{
                    color: '#0F172A',
                    weight: 1,
                    fillColor: color,
                    fillOpacity: 0.85,
                  }}
                >
                  <Popup>
                    <div className="min-w-[210px] space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-rose-300">
                          {CATEGORY_PRETTY[inc.category] ?? inc.category}
                        </span>
                        <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                          Risk {inc.severity}/5
                        </span>
                      </div>
                      <p className="text-slate-200 leading-relaxed">{inc.description}</p>
                      <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400 border-t border-slate-700/60">
                        <span>{inc.source}</span>
                        <span>{inc.verified ? 'Verified' : 'Community'} · {inc.time_of_day}</span>
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              </React.Fragment>
            );
          })}

        {/* Positive well-lit patrol spots */}
        {showHeatmap &&
          posIncidents.map((inc) => (
            <Circle
              key={`pos-${inc.id}`}
              center={[inc.lat, inc.lng]}
              radius={80}
              pathOptions={{
                stroke: false,
                fillColor: '#10B981',
                fillOpacity: 0.12,
              }}
            />
          ))}

        {/* Unselected alternative routes (clickable for quick comparison) */}
        {routes
          .filter((r) => r.id !== selectedRoute?.id)
          .map((route) => (
            <Polyline
              key={`alt-${route.id}`}
              positions={route.coordinates}
              pathOptions={{
                color: route.label === 'Fastest Route' ? '#94A3B8' : '#38BDF8',
                weight: 5,
                opacity: 0.45,
                dashArray: route.label === 'Fastest Route' ? '8 8' : undefined,
              }}
              eventHandlers={{
                click: () => onSelectRoute(route.id),
              }}
            />
          ))}

        {/* Selected Route: luminous outer glow + segment-level color-coded safety overlay */}
        {selectedRoute && (
          <>
            <Polyline
              positions={selectedRoute.coordinates}
              pathOptions={{
                color:
                  selectedRoute.risk_grade === 'Safe'
                    ? '#10B981'
                    : selectedRoute.risk_grade === 'Moderate'
                      ? '#F59E0B'
                      : '#F43F5E',
                weight: 12,
                opacity: 0.22,
              }}
            />
            {selectedRoute.segments.map((seg, sIdx) => (
              <Polyline
                key={`seg-${selectedRoute.id}-${sIdx}`}
                positions={seg.coordinates}
                pathOptions={{
                  color:
                    seg.risk_level === 'safe'
                      ? '#10B981'
                      : seg.risk_level === 'moderate'
                        ? '#F59E0B'
                        : '#FB7185',
                  weight: 5.5,
                  opacity: 0.96,
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
            ))}

            {/* Proximity alert markers along selected route */}
            {selectedRoute.alerts.map((al) => (
              <CircleMarker
                key={`alert-${al.incident_id}`}
                center={[al.lat, al.lng]}
                radius={7}
                pathOptions={{
                  color: '#FEF08A',
                  weight: 2,
                  fillColor: '#F43F5E',
                  fillOpacity: 0.9,
                }}
              >
                <Popup>
                  <div className="min-w-[220px] space-y-1 text-xs">
                    <div className="font-bold text-amber-300">
                      Voice Alert Zone ({Math.round(al.distance_from_route_m)}m off route)
                    </div>
                    <p className="text-slate-200">{al.message}</p>
                    <p className="text-[11px] italic text-teal-300 pt-1">“{al.voice_prompt_en}”</p>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </>
        )}

        {/* Verified Safe Havens (Police, Pink Booths, 24x7 Hospitals, Metro, Pharmacies) */}
        {showHavens &&
          havens.map((hv) => {
            const meta = HAVEN_STYLES[hv.kind] ?? HAVEN_STYLES.police;
            return (
              <Marker
                key={hv.id}
                position={[hv.lat, hv.lng]}
                icon={havenIcons[hv.kind] ?? havenIcons.police}
              >
                <Popup>
                  <div className="min-w-[220px] space-y-2 text-xs">
                    <div>
                      <span
                        className="inline-block rounded-full px-2 py-0.5 text-[10px] font-bold text-white mb-1"
                        style={{ backgroundColor: meta.bg }}
                      >
                        {meta.label} · 24×7
                      </span>
                      <div className="font-semibold text-sm text-white">{hv.name}</div>
                      <div className="text-slate-400 text-[11px]">{hv.address}</div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onRerouteToHaven(hv)}
                        className="flex-1 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold py-1.5 px-2.5 text-[11px] transition cursor-pointer"
                      >
                        Route Here Safely
                      </button>
                      {hv.phone && (
                        <a
                          href={`tel:${sanitizeTel(hv.phone)}`}
                          className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold py-1.5 px-2.5 text-[11px]"
                        >
                          Call {hv.phone}
                        </a>
                      )}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

        {/* Origin & Destination Pins */}
        {origin && (
          <Marker position={[origin.lat, origin.lng]} icon={originIcon}>
            <Popup>
              <div className="text-xs">
                <div className="text-[10px] uppercase tracking-wider text-teal-400 font-bold">Start Point</div>
                <div className="font-semibold text-white">{originName || 'Selected Origin'}</div>
              </div>
            </Popup>
          </Marker>
        )}

        {destination && (
          <Marker position={[destination.lat, destination.lng]} icon={destIcon}>
            <Popup>
              <div className="text-xs">
                <div className="text-[10px] uppercase tracking-wider text-rose-400 font-bold">Destination</div>
                <div className="font-semibold text-white">{destinationName || 'Selected Destination'}</div>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Active Walker Position Marker */}
        {walkerPosition && <Marker position={[walkerPosition.lat, walkerPosition.lng]} icon={walkerIcon} />}
      </MapContainer>

      {/* Map Click Mode Helper Banner */}
      {mapClickMode !== 'none' && (
        <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-[500] rounded-full bg-teal-500/95 text-slate-950 px-4 py-1.5 text-xs font-bold shadow-xl backdrop-blur-md">
          {mapClickMode === 'origin' && 'Tap anywhere on the map to set your Starting Point'}
          {mapClickMode === 'destination' && 'Tap anywhere on the map to set your Destination'}
          {mapClickMode === 'report' && 'Tap the street location you want to report'}
        </div>
      )}

      {/* Bottom-Right Map Safety Legend & Free Tile Switcher */}
      <div className="hidden md:flex flex-col gap-1.5 absolute bottom-5 right-4 z-[450] rounded-2xl bg-[#0B1221]/90 border border-slate-700/60 backdrop-blur-xl px-3.5 py-2.5 text-[11px] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold text-slate-300 text-[10px] uppercase tracking-wider">Map Legend</span>
          <button
            type="button"
            onClick={cycleTileProvider}
            title="Switch Free Map Style (OpenStreetMap / Esri Dark / Satellite)"
            className="rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 px-2 py-0.5 text-[10px] font-bold text-teal-300 transition cursor-pointer"
          >
            Tiles: {activeTileCfg.label}
          </button>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-slate-200">
            <span className="h-2 w-4 rounded-full bg-emerald-500" /> Safe
          </span>
          <span className="flex items-center gap-1.5 text-slate-200">
            <span className="h-2 w-4 rounded-full bg-amber-400" /> Moderate
          </span>
          <span className="flex items-center gap-1.5 text-slate-200">
            <span className="h-2 w-4 rounded-full bg-rose-400" /> Caution
          </span>
        </div>
        <div className="flex items-center gap-2.5 pt-0.5 text-[10px] text-slate-400 border-t border-slate-800">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded bg-pink-600" /> Pink Booth
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded bg-blue-600" /> Police
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded bg-emerald-600" /> Hospital
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded bg-cyan-600" /> Metro
          </span>
        </div>
      </div>
    </div>
  );
};
