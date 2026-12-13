import type { StyleSpecification } from 'maplibre-gl';
import type { BasemapId } from '@/types/gis';

export const TERRARIUM_DEM_TILES = [
  'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
] as const;

export const BASEMAP_LABELS: Record<BasemapId, string> = {
  dark: 'Oscuro Cartográfico',
  satellite: 'Satelital Esri',
  topo: 'Topográfico Claro',
} as const;

export const BASEMAP_ATTRIBUTIONS: Record<BasemapId, string> = {
  dark: '© OpenStreetMap · © CARTO · DEM: AWS Terrarium · MINEDU / INEI-IGN / HeiGIT',
  satellite: '© Esri, Maxar · © OpenStreetMap · DEM: AWS Terrarium · MINEDU / INEI-IGN',
  topo: '© OpenStreetMap · © CARTO Positron · DEM: AWS Terrarium · MINEDU / INEI-IGN',
} as const;

export const EXPOSURE_COLORS = {
  muy_alto: '#f43f5e',
  alto: '#fb923c',
  medio: '#eab308',
  bajo: '#64748b',
} as const;

export const EXPOSURE_LABELS = {
  muy_alto: 'Muy Alto (≤ 100 m)',
  alto: 'Alto (100 – 250 m)',
  medio: 'Medio (250 – 500 m)',
  bajo: 'Bajo (> 500 m)',
} as const;

export const DISTRICT_CHOROPLETH_STOPS: readonly [number, string][] = [
  [0, '#111620'],
  [12, '#1c2536'],
  [22, '#3d2822'],
  [35, '#6e2f26'],
  [50, '#9e2a2b'],
] as const;

/**
 * Builds a valid MapLibre StyleSpecification or style URL for each basemap.
 * Satellite uses an inline raster StyleSpecification so it requires zero API keys.
 */
export function getBasemapStyle(basemap: BasemapId): string | StyleSpecification {
  if (basemap === 'dark') {
    return 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
  }
  if (basemap === 'topo') {
    return 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';
  }
  return {
    version: 8,
    name: 'Esri World Imagery',
    sources: {
      'esri-satellite': {
        type: 'raster',
        tiles: [
          'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 18,
        attribution: 'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics',
      },
    },
    layers: [
      {
        id: 'background-dark',
        type: 'background',
        paint: { 'background-color': '#0a0d12' },
      },
      {
        id: 'esri-satellite-layer',
        type: 'raster',
        source: 'esri-satellite',
        paint: { 'raster-opacity': 0.92 },
      },
    ],
  };
}
