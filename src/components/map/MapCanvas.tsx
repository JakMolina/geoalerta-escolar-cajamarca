'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { setWorkerUrl } from 'maplibre-gl';
import Map, {
  Layer,
  ScaleControl,
  Source,
  type MapLayerMouseEvent,
  type MapRef,
} from 'react-map-gl/maplibre';
import type { FeatureCollection, Point } from 'geojson';
import { Compass, LocateFixed, Minus, Plus, WifiOff } from 'lucide-react';
import { CAJAMARCA_VIEWPORT } from '@/config/constants';
import {
  BASEMAP_ATTRIBUTIONS,
  DISTRICT_CHOROPLETH_STOPS,
  EXPOSURE_COLORS,
  TERRARIUM_DEM_TILES,
  getBasemapStyle,
} from '@/config/mapStyles';
import type {
  BasemapId,
  BufferRingCollection,
  DistrictCollection,
  EvaluatedCandidate,
  FloodBufferThresholdM,
  RiverCollection,
  SafeZoneCollection,
  SchoolCollection,
  SchoolProperties,
} from '@/types/gis';
import type { CitizenReport } from '@/types/reports';
import { registerEsriSatelliteProtocol } from '@/utils/esriTileProtocol';
import type { LayerVisibilityState } from './MapLegend';

if (typeof window !== 'undefined') {
  setWorkerUrl('/maplibre-gl-worker.js');
  registerEsriSatelliteProtocol();
}

interface HoveredSchoolPreview {
  x: number;
  y: number;
  name: string;
  nivel: string;
  distRioM: number;
  exposicion: SchoolProperties['exposicion'];
}

interface MapCanvasProps {
  basemap: BasemapId;
  is3D: boolean;
  floodThresholdM: FloodBufferThresholdM;
  visibility: LayerVisibilityState;
  districts: DistrictCollection | null;
  buffers: BufferRingCollection | null;
  rivers: RiverCollection | null;
  schools: SchoolCollection | null;
  safeZones: SafeZoneCollection | null;
  selectedSchool: SchoolProperties | null;
  activeEvacuation: EvaluatedCandidate | null;
  reports: CitizenReport[];
  pickingReportLocation: boolean;
  onSelectSchool: (school: SchoolProperties) => void;
  onPickMapCoordinates: (lat: number, lon: number) => void;
}

export function MapCanvas({
  basemap,
  is3D,
  floodThresholdM,
  visibility,
  districts,
  buffers,
  rivers,
  schools,
  safeZones,
  selectedSchool,
  activeEvacuation,
  reports,
  pickingReportLocation,
  onSelectSchool,
  onPickMapCoordinates,
}: MapCanvasProps) {
  const mapRef = useRef<MapRef | null>(null);
  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lon: number }>({
    lat: CAJAMARCA_VIEWPORT.latitude,
    lon: CAJAMARCA_VIEWPORT.longitude,
  });
  const [hoveredSchool, setHoveredSchool] = useState<HoveredSchoolPreview | null>(null);
  const [interactiveHover, setInteractiveHover] = useState(false);
  const [tileError, setTileError] = useState(false);

  const mapStyle = useMemo(() => getBasemapStyle(basemap), [basemap]);

  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.easeTo({
      pitch: is3D ? 56 : 0,
      bearing: is3D ? -14 : 0,
      duration: prefersReduced ? 0 : 700,
    });
  }, [is3D]);

  useEffect(() => {
    if (!selectedSchool) return;
    const map = mapRef.current?.getMap();
    if (!map) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (activeEvacuation) {
      const minLon = Math.min(selectedSchool.lon, activeEvacuation.zone.lon);
      const maxLon = Math.max(selectedSchool.lon, activeEvacuation.zone.lon);
      const minLat = Math.min(selectedSchool.lat, activeEvacuation.zone.lat);
      const maxLat = Math.max(selectedSchool.lat, activeEvacuation.zone.lat);
      map.fitBounds(
        [
          [minLon, minLat],
          [maxLon, maxLat],
        ],
        {
          padding: { top: 100, bottom: 90, left: 360, right: 390 },
          maxZoom: 15.5,
          duration: prefersReduced ? 0 : 850,
        },
      );
    } else {
      map.flyTo({
        center: [selectedSchool.lon, selectedSchool.lat],
        zoom: Math.max(map.getZoom(), 13.8),
        duration: prefersReduced ? 0 : 800,
      });
    }
  }, [selectedSchool, activeEvacuation]);

  const routeGeoJson = useMemo(() => {
    if (!activeEvacuation) return null;
    return {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          properties: {
            unsafe: activeEvacuation.crossesRiver || activeEvacuation.route.provider === 'straight',
          },
          geometry: activeEvacuation.route.geometry,
        },
      ],
    };
  }, [activeEvacuation]);

  const targetZoneGeoJson = useMemo<FeatureCollection<Point>>(() => {
    if (!activeEvacuation) {
      return { type: 'FeatureCollection', features: [] };
    }
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: activeEvacuation.zone.name },
          geometry: {
            type: 'Point',
            coordinates: [activeEvacuation.zone.lon, activeEvacuation.zone.lat],
          },
        },
      ],
    };
  }, [activeEvacuation]);

  const reportsGeoJson = useMemo<FeatureCollection<Point>>(() => {
    return {
      type: 'FeatureCollection',
      features: reports.map((r) => ({
        type: 'Feature',
        properties: {
          id: r.id,
          type: r.type,
          severity: r.severity,
          comment: r.comment,
        },
        geometry: { type: 'Point', coordinates: [r.lon, r.lat] },
      })),
    };
  }, [reports]);

  const handleMouseMove = useCallback((e: MapLayerMouseEvent) => {
    setCursorCoords({ lat: e.lngLat.lat, lon: e.lngLat.lng });
    const f = e.features?.[0];
    if (!f) {
      setInteractiveHover(false);
      setHoveredSchool(null);
      return;
    }
    setInteractiveHover(true);
    if (f.layer.id === 'schools-points' && f.properties) {
      const p = f.properties as Record<string, unknown>;
      setHoveredSchool({
        x: e.point.x,
        y: e.point.y,
        name: String(p.name || `Local Educativo #${String(p.id ?? '')}`),
        nivel: String(p.nivel ?? 'Primaria'),
        distRioM: Number(p.dist_rio_m ?? 0),
        exposicion: (p.exposicion as SchoolProperties['exposicion']) ?? 'bajo',
      });
    } else {
      setHoveredSchool(null);
    }
  }, []);

  const handleClick = useCallback(
    (evt: MapLayerMouseEvent) => {
      if (pickingReportLocation) {
        onPickMapCoordinates(Number(evt.lngLat.lat.toFixed(5)), Number(evt.lngLat.lng.toFixed(5)));
        return;
      }

      const feature = evt.features?.[0];
      if (!feature) return;

      if (feature.layer.id === 'schools-clusters') {
        const map = mapRef.current?.getMap();
        if (!map) return;
        const coords = (feature.geometry as Point).coordinates;
        map.easeTo({
          center: [
            coords[0] ?? CAJAMARCA_VIEWPORT.longitude,
            coords[1] ?? CAJAMARCA_VIEWPORT.latitude,
          ],
          zoom: Math.min(map.getZoom() + 2.2, 14.5),
          duration: 500,
        });
        return;
      }

      if (feature.layer.id === 'schools-points' && feature.properties) {
        const p = feature.properties as Record<string, unknown>;
        setHoveredSchool(null);
        onSelectSchool({
          id: String(p.id ?? ''),
          name: String(p.name ?? ''),
          amenity: String(p.amenity ?? ''),
          nivel: (p.nivel as SchoolProperties['nivel']) ?? 'Primaria',
          addr: String(p.addr ?? ''),
          source: String(p.source ?? ''),
          adm2_pcode: String(p.adm2_pcode ?? ''),
          adm2_name: String(p.adm2_name ?? ''),
          adm3_pcode: String(p.adm3_pcode ?? ''),
          adm3_name: String(p.adm3_name ?? ''),
          dist_rio_m: Number(p.dist_rio_m ?? 0),
          exposicion: (p.exposicion as SchoolProperties['exposicion']) ?? 'bajo',
          cota_m: Number(p.cota_m ?? 0),
          lon: Number(p.lon ?? evt.lngLat.lng),
          lat: Number(p.lat ?? evt.lngLat.lat),
        });
      }
    },
    [onPickMapCoordinates, onSelectSchool, pickingReportLocation],
  );

  const handleZoomIn = () => mapRef.current?.getMap().zoomIn({ duration: 250 });
  const handleZoomOut = () => mapRef.current?.getMap().zoomOut({ duration: 250 });
  const handleResetView = () => {
    mapRef.current?.getMap().flyTo({
      center: [CAJAMARCA_VIEWPORT.longitude, CAJAMARCA_VIEWPORT.latitude],
      zoom: CAJAMARCA_VIEWPORT.zoom,
      pitch: is3D ? 56 : 0,
      bearing: is3D ? -14 : 0,
      duration: 750,
    });
  };

  const mapCursor = pickingReportLocation ? 'crosshair' : interactiveHover ? 'pointer' : 'grab';

  return (
    <div className="no-print fixed inset-0 h-screen w-screen overflow-hidden bg-[#0a0d12]">
      <Map
        ref={mapRef}
        initialViewState={{
          longitude: CAJAMARCA_VIEWPORT.longitude,
          latitude: CAJAMARCA_VIEWPORT.latitude,
          zoom: CAJAMARCA_VIEWPORT.zoom,
          pitch: 0,
          bearing: 0,
        }}
        mapStyle={mapStyle}
        maxZoom={19}
        attributionControl={false}
        interactiveLayerIds={['schools-clusters', 'schools-points']}
        cursor={mapCursor}
        terrain={is3D ? { source: 'aws-terrarium', exaggeration: 1.35 } : undefined}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => {
          setHoveredSchool(null);
          setInteractiveHover(false);
        }}
        onClick={handleClick}
        onError={() => setTileError(true)}
      >
        <Source
          id="aws-terrarium"
          type="raster-dem"
          tiles={[...TERRARIUM_DEM_TILES]}
          tileSize={256}
          maxzoom={14}
          encoding="terrarium"
        />

        {(is3D || basemap === 'topo') && (
          <Layer
            id="terrain-hillshade"
            type="hillshade"
            source="aws-terrarium"
            paint={{
              'hillshade-exaggeration': basemap === 'topo' ? 0.42 : 0.24,
              'hillshade-shadow-color': '#090c10',
            }}
          />
        )}

        {districts && visibility.districts && (
          <Source id="districts-src" type="geojson" data={districts}>
            <Layer
              id="districts-fill"
              type="fill"
              paint={{
                'fill-color': [
                  'interpolate',
                  ['linear'],
                  ['get', 'pct_exp'],
                  ...DISTRICT_CHOROPLETH_STOPS.flat(),
                ],
                'fill-opacity': basemap === 'satellite' ? 0.22 : 0.3,
              }}
            />
            <Layer
              id="districts-line"
              type="line"
              paint={{
                'line-color': basemap === 'topo' ? '#64748b' : 'rgba(255, 255, 255, 0.14)',
                'line-width': 0.75,
              }}
            />
          </Source>
        )}

        {buffers && visibility.buffers && (
          <Source id="buffers-src" type="geojson" data={buffers}>
            <Layer
              id="buffers-fill"
              type="fill"
              filter={['<=', ['get', 'dist_m'], floodThresholdM]}
              paint={{
                'fill-color': [
                  'match',
                  ['get', 'dist_m'],
                  100,
                  '#f43f5e',
                  250,
                  '#fb923c',
                  '#38bdf8',
                ],
                'fill-opacity': 0.2,
              }}
            />
          </Source>
        )}

        {rivers && visibility.rivers && (
          <Source id="rivers-src" type="geojson" data={rivers}>
            <Layer
              id="rivers-streams"
              type="line"
              minzoom={9.5}
              filter={['!=', ['get', 'waterway'], 'river']}
              paint={{
                'line-color': '#38bdf8',
                'line-width': ['interpolate', ['linear'], ['zoom'], 9.5, 0.6, 14, 1.6],
                'line-opacity': 0.55,
              }}
            />
            <Layer
              id="rivers-main"
              type="line"
              filter={['==', ['get', 'waterway'], 'river']}
              paint={{
                'line-color': '#22d3ee',
                'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.1, 13, 2.8],
                'line-opacity': 0.85,
              }}
            />
          </Source>
        )}

        {safeZones && visibility.safeZones && (
          <Source id="safe-zones-src" type="geojson" data={safeZones}>
            <Layer
              id="safe-zones-points"
              type="circle"
              minzoom={10.8}
              paint={{
                'circle-radius': ['interpolate', ['linear'], ['zoom'], 10.8, 2.8, 15, 6],
                'circle-color': '#10b981',
                'circle-stroke-width': 1,
                'circle-stroke-color': '#052e16',
                'circle-opacity': 0.82,
              }}
            />
          </Source>
        )}

        {schools && (
          <Source
            id="schools-src"
            type="geojson"
            data={schools}
            cluster
            clusterMaxZoom={11}
            clusterRadius={44}
          >
            {/* Unified sober graphite clusters so red is reserved strictly for real <=100m risk */}
            <Layer
              id="schools-clusters"
              type="circle"
              filter={['has', 'point_count']}
              paint={{
                'circle-color': [
                  'step',
                  ['get', 'point_count'],
                  'rgba(20, 27, 38, 0.9)',
                  50,
                  'rgba(24, 34, 48, 0.92)',
                  150,
                  'rgba(28, 41, 58, 0.95)',
                ],
                'circle-radius': ['step', ['get', 'point_count'], 14, 50, 18, 150, 23],
                'circle-stroke-width': 1.5,
                'circle-stroke-color': 'rgba(125, 211, 252, 0.55)',
              }}
            />
            <Layer
              id="schools-cluster-count"
              type="symbol"
              filter={['has', 'point_count']}
              layout={{
                'text-field': '{point_count_abbreviated}',
                'text-size': 11,
              }}
              paint={{
                'text-color': '#f4f4f5',
              }}
            />
            <Layer
              id="schools-points"
              type="circle"
              filter={['!', ['has', 'point_count']]}
              paint={{
                'circle-color': [
                  'match',
                  ['get', 'exposicion'],
                  'muy_alto',
                  EXPOSURE_COLORS.muy_alto,
                  'alto',
                  EXPOSURE_COLORS.alto,
                  'medio',
                  EXPOSURE_COLORS.medio,
                  EXPOSURE_COLORS.bajo,
                ],
                'circle-radius': [
                  'case',
                  ['==', ['get', 'id'], selectedSchool?.id ?? ''],
                  8.5,
                  ['<=', ['get', 'dist_rio_m'], floodThresholdM],
                  5.4,
                  3.5,
                ],
                'circle-stroke-width': [
                  'case',
                  ['==', ['get', 'id'], selectedSchool?.id ?? ''],
                  2.5,
                  1,
                ],
                'circle-stroke-color': [
                  'case',
                  ['==', ['get', 'id'], selectedSchool?.id ?? ''],
                  '#ffffff',
                  'rgba(10, 13, 18, 0.75)',
                ],
                'circle-opacity': [
                  'case',
                  ['<=', ['get', 'dist_rio_m'], floodThresholdM],
                  0.96,
                  0.42,
                ],
              }}
            />
          </Source>
        )}

        {routeGeoJson && (
          <Source id="evacuation-route-src" type="geojson" data={routeGeoJson}>
            <Layer
              id="evacuation-route-glow"
              type="line"
              paint={{
                'line-color': ['case', ['get', 'unsafe'], '#f59e0b', '#10b981'],
                'line-width': 8,
                'line-opacity': 0.24,
              }}
            />
            <Layer
              id="evacuation-route-line"
              type="line"
              paint={{
                'line-color': ['case', ['get', 'unsafe'], '#fbbf24', '#34d399'],
                'line-width': 3.4,
                'line-dasharray': [2, 1.3],
              }}
            />
          </Source>
        )}

        <Source id="target-zone-src" type="geojson" data={targetZoneGeoJson}>
          <Layer
            id="target-zone-halo"
            type="circle"
            paint={{
              'circle-radius': 12,
              'circle-color': '#10b981',
              'circle-opacity': 0.28,
              'circle-stroke-width': 2,
              'circle-stroke-color': '#ecfdf5',
            }}
          />
        </Source>

        {visibility.reports && (
          <Source id="reports-src" type="geojson" data={reportsGeoJson}>
            <Layer
              id="reports-points"
              type="circle"
              paint={{
                'circle-radius': 6.5,
                'circle-color': [
                  'match',
                  ['get', 'severity'],
                  'critica',
                  '#f43f5e',
                  'alta',
                  '#fb923c',
                  '#eab308',
                ],
                'circle-stroke-width': 1.8,
                'circle-stroke-color': '#ffffff',
              }}
            />
          </Source>
        )}

        <ScaleControl position="bottom-left" maxWidth={100} unit="metric" />
      </Map>

      {/* Live Map Hover Tooltip */}
      {hoveredSchool && !pickingReportLocation && (
        <div
          style={{
            transform: `translate(${Math.min(hoveredSchool.x + 14, 1100)}px, ${Math.max(hoveredSchool.y - 38, 72)}px)`,
          }}
          className="glass-island pointer-events-none fixed top-0 left-0 z-20 hidden max-w-[260px] rounded-xl px-2.5 py-1.5 text-[11px] text-zinc-100 md:block"
        >
          <p className="truncate font-medium">{hoveredSchool.name}</p>
          <p className="font-mono-num text-[10px] text-zinc-400">
            {hoveredSchool.nivel} · {hoveredSchool.distRioM} m al cauce
          </p>
        </div>
      )}

      {tileError && (
        <div
          role="status"
          className="glass-island pointer-events-none fixed bottom-14 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] text-amber-200"
        >
          <WifiOff className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          Mapa base sin red — capas vectoriales SIG locales activas
        </div>
      )}

      {/* Bottom-Left Floating Coordinate + Attribution Pill (aligned cleanly beside ScaleControl) */}
      <div className="pointer-events-none fixed bottom-2.5 left-28 z-10 hidden items-center gap-2 md:flex">
        <div className="glass-island font-mono-num pointer-events-auto flex items-center gap-2 rounded-xl px-2.5 py-1 text-[11px] text-zinc-300">
          <Compass className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>N ↑</span>
          <span className="text-white/20" aria-hidden="true">
            ·
          </span>
          <span>
            {cursorCoords.lat.toFixed(4)}°, {cursorCoords.lon.toFixed(4)}°
          </span>
          <span className="text-white/20" aria-hidden="true">
            ·
          </span>
          <span className="text-zinc-400">WGS 84</span>
        </div>

        <div className="glass-island pointer-events-auto hidden truncate rounded-xl px-2.5 py-1 text-[10px] text-zinc-400 xl:block">
          {BASEMAP_ATTRIBUTIONS[basemap]}
        </div>
      </div>

      {/* Bottom-Right Minimalist Vertical Zoom Controls (+, -, Reset Cajamarca) */}
      <div
        role="group"
        aria-label="Controles de navegación del mapa"
        className={`glass-island fixed right-3 bottom-3 z-20 flex flex-col overflow-hidden rounded-xl ${
          selectedSchool ? 'hidden md:flex' : 'flex'
        }`}
      >
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Acercar mapa"
          title="Acercar (+)"
          className="flex h-8 w-8 items-center justify-center text-zinc-300 transition hover:bg-white/[0.08] hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <div className="h-px w-full bg-white/[0.08]" aria-hidden="true" />
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="Alejar mapa"
          title="Alejar (-)"
          className="flex h-8 w-8 items-center justify-center text-zinc-300 transition hover:bg-white/[0.08] hover:text-white"
        >
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <div className="h-px w-full bg-white/[0.08]" aria-hidden="true" />
        <button
          type="button"
          onClick={handleResetView}
          aria-label="Centrar región Cajamarca"
          title="Centrar vista regional"
          className="flex h-8 w-8 items-center justify-center text-zinc-300 transition hover:bg-white/[0.08] hover:text-white"
        >
          <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
