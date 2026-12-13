'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { setWorkerUrl } from 'maplibre-gl';
import Map, {
  Layer,
  NavigationControl,
  ScaleControl,
  Source,
  type MapLayerMouseEvent,
  type MapRef,
} from 'react-map-gl/maplibre';

if (typeof window !== 'undefined') {
  setWorkerUrl('/maplibre-gl-worker.js');
}
import type { FeatureCollection, Point } from 'geojson';
import { Compass, WifiOff } from 'lucide-react';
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
import type { LayerVisibilityState } from './MapLegend';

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
      duration: prefersReduced ? 0 : 750,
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
          padding: { top: 110, bottom: 90, left: 340, right: 380 },
          maxZoom: 15.5,
          duration: prefersReduced ? 0 : 900,
        },
      );
    } else {
      map.flyTo({
        center: [selectedSchool.lon, selectedSchool.lat],
        zoom: Math.max(map.getZoom(), 13.8),
        duration: prefersReduced ? 0 : 850,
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

  return (
    <div className="no-print relative h-screen w-screen overflow-hidden bg-slate-950">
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
        attributionControl={false}
        interactiveLayerIds={['schools-clusters', 'schools-points']}
        cursor={pickingReportLocation ? 'crosshair' : 'grab'}
        terrain={is3D ? { source: 'aws-terrarium', exaggeration: 1.35 } : undefined}
        onMouseMove={(e) => {
          setCursorCoords({ lat: e.lngLat.lat, lon: e.lngLat.lng });
        }}
        onClick={handleClick}
        onError={() => setTileError(true)}
      >
        <Source
          id="aws-terrarium"
          type="raster-dem"
          tiles={[...TERRARIUM_DEM_TILES]}
          tileSize={256}
          maxzoom={13}
          encoding="terrarium"
        />

        {(is3D || basemap === 'topo') && (
          <Layer
            id="terrain-hillshade"
            type="hillshade"
            source="aws-terrarium"
            paint={{
              'hillshade-exaggeration': basemap === 'topo' ? 0.45 : 0.25,
              'hillshade-shadow-color': '#020617',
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
                'fill-opacity': basemap === 'satellite' ? 0.28 : 0.44,
              }}
            />
            <Layer
              id="districts-line"
              type="line"
              paint={{
                'line-color': basemap === 'topo' ? '#475569' : '#64748b',
                'line-width': 0.8,
                'line-opacity': 0.7,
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
                  '#ef4444',
                  250,
                  '#f97316',
                  '#38bdf8',
                ],
                'fill-opacity': 0.24,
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
                'line-width': ['interpolate', ['linear'], ['zoom'], 9.5, 0.6, 14, 1.8],
                'line-opacity': 0.65,
              }}
            />
            <Layer
              id="rivers-main"
              type="line"
              filter={['==', ['get', 'waterway'], 'river']}
              paint={{
                'line-color': '#06b6d4',
                'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.2, 13, 3.2],
                'line-opacity': 0.92,
              }}
            />
          </Source>
        )}

        {safeZones && visibility.safeZones && (
          <Source id="safe-zones-src" type="geojson" data={safeZones}>
            <Layer
              id="safe-zones-points"
              type="circle"
              minzoom={10.5}
              paint={{
                'circle-radius': ['interpolate', ['linear'], ['zoom'], 10.5, 3, 15, 6.5],
                'circle-color': '#10b981',
                'circle-stroke-width': 1.2,
                'circle-stroke-color': '#022c22',
                'circle-opacity': 0.85,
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
            <Layer
              id="schools-clusters"
              type="circle"
              filter={['has', 'point_count']}
              paint={{
                'circle-color': [
                  'step',
                  ['get', 'point_count'],
                  '#0284c7',
                  40,
                  '#d97706',
                  150,
                  '#dc2626',
                ],
                'circle-radius': ['step', ['get', 'point_count'], 15, 40, 20, 150, 26],
                'circle-stroke-width': 2,
                'circle-stroke-color': 'rgba(248, 250, 252, 0.75)',
                'circle-opacity': 0.9,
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
                'text-color': '#ffffff',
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
                  9,
                  ['<=', ['get', 'dist_rio_m'], floodThresholdM],
                  5.8,
                  3.8,
                ],
                'circle-stroke-width': [
                  'case',
                  ['==', ['get', 'id'], selectedSchool?.id ?? ''],
                  2.8,
                  1.1,
                ],
                'circle-stroke-color': '#f8fafc',
                'circle-opacity': [
                  'case',
                  ['<=', ['get', 'dist_rio_m'], floodThresholdM],
                  0.98,
                  0.45,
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
                'line-opacity': 0.28,
              }}
            />
            <Layer
              id="evacuation-route-line"
              type="line"
              paint={{
                'line-color': ['case', ['get', 'unsafe'], '#fbbf24', '#34d399'],
                'line-width': 3.6,
                'line-dasharray': [2, 1.4],
              }}
            />
          </Source>
        )}

        <Source id="target-zone-src" type="geojson" data={targetZoneGeoJson}>
          <Layer
            id="target-zone-halo"
            type="circle"
            paint={{
              'circle-radius': 13,
              'circle-color': '#10b981',
              'circle-opacity': 0.3,
              'circle-stroke-width': 2.2,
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
                'circle-radius': 7,
                'circle-color': [
                  'match',
                  ['get', 'severity'],
                  'critica',
                  '#e11d48',
                  'alta',
                  '#f97316',
                  '#eab308',
                ],
                'circle-stroke-width': 2,
                'circle-stroke-color': '#ffffff',
              }}
            />
          </Source>
        )}

        <ScaleControl position="bottom-left" maxWidth={120} unit="metric" />
        <NavigationControl position="bottom-right" showCompass showZoom visualizePitch />
      </Map>

      {tileError && (
        <div
          role="status"
          className="pointer-events-none absolute top-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-500/50 bg-slate-950/90 px-3.5 py-1.5 text-xs text-amber-200 shadow-lg"
        >
          <WifiOff className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          Teselas base externas con conexión limitada — capas vectoriales SIG locales activas
        </div>
      )}

      {/* Mandatory Cartographic Footer: North Indicator + Cursor Coordinates + Provider Attributions */}
      <div className="pointer-events-none absolute right-14 bottom-2 left-36 z-10 hidden items-center justify-between gap-3 text-[11px] text-slate-300 md:flex">
        <div className="pointer-events-auto flex items-center gap-2 rounded-md border border-slate-700/60 bg-slate-950/85 px-2.5 py-1 backdrop-blur-sm tabular-nums">
          <Compass className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
          <span>N ↑</span>
          <span className="text-slate-400" aria-hidden="true">
            |
          </span>
          <span>
            Lat {cursorCoords.lat.toFixed(5)}° · Lon {cursorCoords.lon.toFixed(5)}°
          </span>
          <span className="text-slate-400" aria-hidden="true">
            |
          </span>
          <span>WGS 84</span>
        </div>

        <div className="pointer-events-auto truncate rounded-md border border-slate-700/50 bg-slate-950/80 px-2.5 py-1 text-[10px] text-slate-400 backdrop-blur-sm">
          {BASEMAP_ATTRIBUTIONS[basemap]}
        </div>
      </div>
    </div>
  );
}
