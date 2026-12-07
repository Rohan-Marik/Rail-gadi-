'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import {
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Plus,
  RefreshCw,
} from 'lucide-react';
import type { RouteStation, TrainRoute, TrainStatus } from '@railgaadi/shared';
import { useAppStore } from '@/stores/useAppStore';
import { splitRouteAtPosition } from '@/utils/geospatial';

interface JourneyMapProps {
  route?: TrainRoute;
  status?: TrainStatus;
  isLoading?: boolean;
}

const FALLBACK_DARK_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  name: 'RailGaadi Dark Fallback',
  sources: {},
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': '#111827' },
    },
  ],
};

function getMapStyleUrl(): string {
  const maptilerKey = process.env.NEXT_PUBLIC_MAPTILER_API_KEY?.trim();
  if (maptilerKey) {
    return `https://api.maptiler.com/maps/dataviz-dark/style.json?key=${encodeURIComponent(maptilerKey)}`;
  }
  return 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
}

function createTrainMarkerElement(bearing = 0): HTMLDivElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'railgaadi-train-marker';
  wrapper.setAttribute('role', 'img');
  wrapper.setAttribute('aria-label', 'Train current location');
  wrapper.style.width = '40px';
  wrapper.style.height = '40px';
  wrapper.style.display = 'flex';
  wrapper.style.alignItems = 'center';
  wrapper.style.justifyContent = 'center';
  wrapper.style.pointerEvents = 'auto';
  wrapper.style.cursor = 'pointer';

  wrapper.innerHTML = `
    <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
      <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(34,197,94,0.28);animation:ping 2s cubic-bezier(0,0,0.2,1) infinite;"></span>
      <div class="train-rotator" style="position:relative;width:28px;height:28px;border-radius:9999px;background:#F8FAFC;border:2.5px solid #22C55E;box-shadow:0 4px 14px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;transform:rotate(${bearing}deg);transition:transform 300ms ease;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2L19 21L12 17L5 21L12 2Z" fill="#2563EB" stroke="#111827"/>
        </svg>
      </div>
    </div>
  `;
  return wrapper;
}

export function JourneyMap({ route, status, isLoading }: JourneyMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapWrapperRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const trainMarkerRef = useRef<maplibregl.Marker | null>(null);
  const lastMarkerPosRef = useRef<{ lat: number; lng: number } | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [styleAttempt, setStyleAttempt] = useState(0);

  const {
    followMode,
    setFollowMode,
    showRouteLayer,
    toggleRouteLayer,
    showStationsLayer,
    toggleStationsLayer,
  } = useAppStore();

  const splitSegments = useMemo(() => {
    if (!route?.geometry) return null;
    return splitRouteAtPosition(route.geometry, status?.position);
  }, [route?.geometry, status?.position]);

  const stationsGeoJson = useMemo(() => {
    const stations = route?.stations ?? [];
    return {
      type: 'FeatureCollection' as const,
      features: stations.map((st: RouteStation) => ({
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [st.longitude, st.latitude],
        },
        properties: {
          stationCode: st.stationCode,
          stationName: st.stationName,
          status: st.status,
          sequence: st.sequence,
          distanceKm: st.distanceFromSourceKm,
          eta: st.actualArrival || st.estimatedArrival || st.scheduledArrival || '--',
        },
      })),
    };
  }, [route?.stations]);

  // Initialize MapLibre instance
  useEffect(() => {
    if (!containerRef.current) return;
    setMapError(null);
    setMapReady(false);

    let disposed = false;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: getMapStyleUrl(),
      center: [79.0, 22.8],
      zoom: 4.5,
      pitch: 0,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
      }),
      'bottom-right',
    );

    const onLoad = () => {
      if (disposed) return;
      // Add GeoJSON sources and layers for routes and stations
      if (!map.getSource('route-remaining')) {
        map.addSource('route-remaining', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
        map.addLayer({
          id: 'route-remaining-line',
          type: 'line',
          source: 'route-remaining',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#64748B',
            'line-width': 3.5,
            'line-dasharray': [2, 1.5],
            'line-opacity': 0.85,
          },
        });
      }

      if (!map.getSource('route-completed')) {
        map.addSource('route-completed', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
        map.addLayer({
          id: 'route-completed-glow',
          type: 'line',
          source: 'route-completed',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#22C55E',
            'line-width': 10,
            'line-opacity': 0.2,
          },
        });
        map.addLayer({
          id: 'route-completed-line',
          type: 'line',
          source: 'route-completed',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#22C55E',
            'line-width': 4.5,
            'line-opacity': 0.95,
          },
        });
      }

      if (!map.getSource('route-stations')) {
        map.addSource('route-stations', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
        map.addLayer({
          id: 'stations-circle',
          type: 'circle',
          source: 'route-stations',
          paint: {
            'circle-radius': [
              'match',
              ['get', 'status'],
              'CURRENT',
              7,
              5,
            ],
            'circle-color': [
              'match',
              ['get', 'status'],
              'CURRENT',
              '#3B82F6',
              'COMPLETED',
              '#22C55E',
              '#94A3B8',
            ],
            'circle-stroke-width': [
              'match',
              ['get', 'status'],
              'CURRENT',
              3,
              1.5,
            ],
            'circle-stroke-color': '#111827',
          },
        });
        map.addLayer({
          id: 'stations-label',
          type: 'symbol',
          source: 'route-stations',
          minzoom: 5,
          layout: {
            'text-field': ['get', 'stationCode'],
            'text-size': 11,
            'text-offset': [0, 1.3],
            'text-anchor': 'top',
          },
          paint: {
            'text-color': '#E2E8F0',
            'text-halo-color': '#111827',
            'text-halo-width': 1.5,
          },
        });
      }

      const popup = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        offset: 12,
      });

      map.on('mouseenter', 'stations-circle', (e) => {
        map.getCanvas().style.cursor = 'pointer';
        const feat = e.features?.[0];
        if (!feat || feat.geometry.type !== 'Point') return;
        const props = feat.properties as Record<string, string | number>;
        popup
          .setLngLat(feat.geometry.coordinates as [number, number])
          .setHTML(
            `<div style="font-family:Inter,sans-serif;padding:2px 4px;color:#111827;">
              <div style="font-weight:600;font-size:12px;">${props.stationName} (${props.stationCode})</div>
              <div style="font-size:11px;color:#64748B;">Dist: ${props.distanceKm} km · Time: ${props.eta}</div>
            </div>`,
          )
          .addTo(map);
      });

      map.on('mouseleave', 'stations-circle', () => {
        map.getCanvas().style.cursor = '';
        popup.remove();
      });

      setMapReady(true);
    };

    map.on('load', onLoad);

    map.on('dragstart', () => {
      useAppStore.getState().setFollowMode(false);
    });

    map.on('error', (e) => {
      if (disposed) return;
      // Fallback gracefully if remote style fails to load
      if (!mapReady && e?.error) {
        try {
          map.setStyle(FALLBACK_DARK_STYLE);
        } catch {
          setMapError('Unable to load the map. Please try again.');
        }
      }
    });

    mapRef.current = map;

    return () => {
      disposed = true;
      trainMarkerRef.current?.remove();
      trainMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleAttempt]);

  // Update route geometry & station layers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !splitSegments) return;

    const completedSrc = map.getSource('route-completed') as maplibregl.GeoJSONSource | undefined;
    const remainingSrc = map.getSource('route-remaining') as maplibregl.GeoJSONSource | undefined;
    const stationsSrc = map.getSource('route-stations') as maplibregl.GeoJSONSource | undefined;

    if (completedSrc) {
      completedSrc.setData({
        type: 'Feature',
        properties: {},
        geometry: splitSegments.completed,
      });
    }
    if (remainingSrc) {
      remainingSrc.setData({
        type: 'Feature',
        properties: {},
        geometry: splitSegments.remaining,
      });
    }
    if (stationsSrc) {
      stationsSrc.setData(stationsGeoJson);
    }

    // Fit bounds initially when route loads if not locked close on train
    if (route?.geometry.coordinates.length) {
      const bounds = new maplibregl.LngLatBounds();
      for (const coord of route.geometry.coordinates) {
        bounds.extend(coord);
      }
      if (!followMode) {
        map.fitBounds(bounds, { padding: 56, duration: 600 });
      }
    }
  }, [mapReady, splitSegments, stationsGeoJson, route, followMode]);

  // Toggle layer visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const routeVis = showRouteLayer ? 'visible' : 'none';
    const stationVis = showStationsLayer ? 'visible' : 'none';

    for (const id of ['route-completed-glow', 'route-completed-line', 'route-remaining-line']) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', routeVis);
    }
    for (const id of ['stations-circle', 'stations-label']) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', stationVis);
    }
  }, [mapReady, showRouteLayer, showStationsLayer]);

  // Smooth Train Marker interpolation & Follow Mode camera tracking
  useEffect(() => {
    const map = mapRef.current;
    const pos = status?.position;
    if (!map || !mapReady || !pos) return;

    const targetLat = pos.latitude;
    const targetLng = pos.longitude;
    const bearing = pos.bearing ?? 0;

    if (!trainMarkerRef.current) {
      const el = createTrainMarkerElement(bearing);
      trainMarkerRef.current = new maplibregl.Marker({ element: el })
        .setLngLat([targetLng, targetLat])
        .addTo(map);
      lastMarkerPosRef.current = { lat: targetLat, lng: targetLng };
    } else {
      const el = trainMarkerRef.current.getElement();
      const rotator = el.querySelector('.train-rotator') as HTMLElement | null;
      if (rotator) {
        rotator.style.transform = `rotate(${bearing}deg)`;
      }

      const prev = lastMarkerPosRef.current ?? { lat: targetLat, lng: targetLng };
      // Only animate if position actually changed (FR-010: no artificial movement)
      if (prev.lat !== targetLat || prev.lng !== targetLng) {
        const startTime = performance.now();
        const duration = 650;
        const animate = (now: number) => {
          const t = Math.min(1, (now - startTime) / duration);
          const eased = 1 - (1 - t) ** 2;
          const lng = prev.lng + (targetLng - prev.lng) * eased;
          const lat = prev.lat + (targetLat - prev.lat) * eased;
          trainMarkerRef.current?.setLngLat([lng, lat]);
          if (t < 1) {
            requestAnimationFrame(animate);
          } else {
            lastMarkerPosRef.current = { lat: targetLat, lng: targetLng };
          }
        };
        requestAnimationFrame(animate);
      }
    }

    if (followMode) {
      map.easeTo({
        center: [targetLng, targetLat],
        zoom: Math.max(map.getZoom(), 6.8),
        duration: 750,
      });
    }
  }, [mapReady, status?.position, followMode]);

  const handleRecenter = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    if (status?.position) {
      setFollowMode(true);
      map.easeTo({
        center: [status.position.longitude, status.position.latitude],
        zoom: 7.2,
        duration: 600,
      });
    } else if (route?.geometry.coordinates.length) {
      const bounds = new maplibregl.LngLatBounds();
      for (const c of route.geometry.coordinates) bounds.extend(c);
      map.fitBounds(bounds, { padding: 56, duration: 600 });
    }
  }, [status?.position, route, setFollowMode]);

  const toggleFullscreen = useCallback(async () => {
    if (!mapWrapperRef.current) return;
    if (!document.fullscreenElement) {
      await mapWrapperRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  return (
    <div
      ref={mapWrapperRef}
      className={`relative w-full overflow-hidden rounded-[18px] border border-[#E5E7EB] bg-[#111827] shadow-[0_8px_24px_rgba(15,23,42,0.08)] ${
        isFullscreen ? 'h-screen rounded-none' : 'h-[420px] sm:h-[500px] lg:h-[580px]'
      }`}
    >
      {/* Map Canvas */}
      <div ref={containerRef} className="h-full w-full" aria-label="Interactive railway route map" />

      {/* Loading Skeleton Overlay (FR-014) */}
      {(isLoading || !mapReady) && !mapError && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#111827]/75 backdrop-blur-xs">
          <div className="flex flex-col items-center gap-2 text-slate-200">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-500 border-t-[#3B82F6]" />
            <span className="text-xs font-medium text-slate-300">Loading railway map…</span>
          </div>
        </div>
      )}

      {/* Error State Overlay (FR-014) */}
      {mapError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#111827] p-6 text-center">
          <p className="text-sm font-medium text-slate-200">{mapError}</p>
          <button
            type="button"
            onClick={() => setStyleAttempt((c) => c + 1)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry map
          </button>
        </div>
      )}

      {/* Top-Left Follow Mode & Position Source Pill */}
      <div className="absolute left-3 top-3 z-10 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (!followMode) handleRecenter();
            else setFollowMode(false);
          }}
          className={`inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-xs font-medium backdrop-blur transition-colors cursor-pointer ${
            followMode
              ? 'border-[#3B82F6]/60 bg-[#2563EB]/90 text-white shadow-sm'
              : 'border-slate-700 bg-[#111827]/85 text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{followMode ? 'Following Train' : 'Follow Train'}</span>
        </button>

        {status?.position && (
          <span className="inline-flex h-9 items-center rounded-[10px] border border-slate-700/80 bg-[#111827]/85 px-3 text-[11px] font-medium text-slate-300 backdrop-blur">
            {status.position.isEstimated ? 'Estimated corridor position' : 'Live GPS / Provider position'}
          </span>
        )}
      </div>

      {/* Top-Right Map Controls (FR-012) */}
      <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
        <div className="flex flex-col overflow-hidden rounded-[10px] border border-slate-700/80 bg-[#111827]/90 backdrop-blur">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn({ duration: 200 })}
            aria-label="Zoom in"
            className="flex h-9 w-9 items-center justify-center text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
          <div className="h-px bg-slate-700/80" />
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut({ duration: 200 })}
            aria-label="Zoom out"
            className="flex h-9 w-9 items-center justify-center text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div className="h-px bg-slate-700/80" />
          <button
            type="button"
            onClick={() => mapRef.current?.resetNorthPitch({ duration: 300 })}
            aria-label="Reset bearing"
            title="Reset bearing"
            className="flex h-9 w-9 items-center justify-center text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Compass className="h-4 w-4" />
          </button>
          <div className="h-px bg-slate-700/80" />
          <button
            type="button"
            onClick={handleRecenter}
            aria-label="Recenter on train"
            title="Recenter on train"
            className="flex h-9 w-9 items-center justify-center text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Crosshair className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col overflow-hidden rounded-[10px] border border-slate-700/80 bg-[#111827]/90 backdrop-blur">
          <button
            type="button"
            onClick={toggleRouteLayer}
            aria-label="Toggle route visibility"
            title={showRouteLayer ? 'Hide route' : 'Show route'}
            className={`flex h-9 w-9 items-center justify-center transition-colors cursor-pointer ${
              showRouteLayer ? 'text-[#22C55E]' : 'text-slate-400'
            } hover:bg-slate-800`}
          >
            <Layers className="h-4 w-4" />
          </button>
          <div className="h-px bg-slate-700/80" />
          <button
            type="button"
            onClick={toggleStationsLayer}
            aria-label="Toggle stations visibility"
            title={showStationsLayer ? 'Hide stations' : 'Show stations'}
            className={`flex h-9 w-9 items-center justify-center transition-colors cursor-pointer ${
              showStationsLayer ? 'text-[#3B82F6]' : 'text-slate-400'
            } hover:bg-slate-800`}
          >
            {showStationsLayer ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </button>
          <div className="h-px bg-slate-700/80" />
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
            title={isFullscreen ? 'Exit full screen' : 'Full screen'}
            className="flex h-9 w-9 items-center justify-center text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Bottom-Left Compact Map Legend */}
      <div className="absolute bottom-3 left-3 z-10 hidden sm:flex items-center gap-3 rounded-[10px] border border-slate-700/80 bg-[#111827]/88 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full bg-[#22C55E]" />
          Completed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full bg-[#64748B]" />
          Remaining
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#3B82F6]" />
          Current Station
        </span>
      </div>
    </div>
  );
}
