import { describe, expect, it } from 'vitest';
import {
  BASEMAP_ATTRIBUTIONS,
  BASEMAP_LABELS,
  EXPOSURE_COLORS,
  getBasemapStyle,
} from '@/config/mapStyles';

describe('mapStyles cartographic configuration', () => {
  it('returns vector style URLs for dark and topo basemaps and raster specification for satellite', () => {
    const dark = getBasemapStyle('dark');
    const topo = getBasemapStyle('topo');
    const sat = getBasemapStyle('satellite');

    expect(typeof dark).toBe('string');
    expect(String(dark)).toContain('dark-matter');
    expect(typeof topo).toBe('string');
    expect(String(topo)).toContain('positron');

    expect(typeof sat).toBe('object');
    if (typeof sat === 'object') {
      expect(sat.version).toBe(8);
      expect(sat.sources['esri-satellite']).toBeDefined();
    }
  });

  it('provides explicit Spanish labels, distinct exposure colors, and provider attributions', () => {
    expect(Object.keys(BASEMAP_LABELS)).toEqual(['dark', 'satellite', 'topo']);
    expect(new Set(Object.values(EXPOSURE_COLORS)).size).toBe(4);
    expect(BASEMAP_ATTRIBUTIONS.dark).toContain('OpenStreetMap');
    expect(BASEMAP_ATTRIBUTIONS.satellite).toContain('Esri');
  });
});
