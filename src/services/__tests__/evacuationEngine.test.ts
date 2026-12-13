import { describe, expect, it, vi } from 'vitest';
import {
  crossesRiver,
  indexRivers,
  planEvacuation,
  rankCandidates,
  walkMinutes,
} from '@/services/evacuationEngine';
import type {
  RiverCollection,
  SafeZoneProperties,
  SchoolProperties,
  WalkRoute,
} from '@/types/gis';

const mockSchool: SchoolProperties = {
  id: 'node/100',
  name: 'I.E.I. 015 Santa María',
  amenity: 'kindergarten',
  nivel: 'Inicial',
  addr: 'Jr. Río Mashcón',
  source: 'minedu.gob.pe',
  adm2_pcode: 'PE0601',
  adm2_name: 'Cajamarca',
  adm3_pcode: 'PE060101',
  adm3_name: 'Cajamarca',
  dist_rio_m: 45,
  exposicion: 'muy_alto',
  cota_m: 2710,
  lon: -78.515,
  lat: -7.16,
};

const mockRivers: RiverCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { id: 'way/1', name: 'Río San Lucas', waterway: 'river' },
      geometry: {
        type: 'LineString',
        // North-south river at lon = -78.513
        coordinates: [
          [-78.513, -7.17],
          [-78.513, -7.15],
        ],
      },
    },
  ],
};

const zones: SafeZoneProperties[] = [
  // Rejected: too close to river (<250m)
  {
    id: 'osm/n/1',
    name: 'Parque Ribereño',
    category: 'park',
    dist_rio_m: 120,
    cota_m: 2730,
    lon: -78.514,
    lat: -7.16,
  },
  // Rejected: insufficient elevation gain (< +5m)
  {
    id: 'osm/n/2',
    name: 'Losa Baja',
    category: 'pitch',
    dist_rio_m: 400,
    cota_m: 2712,
    lon: -78.518,
    lat: -7.16,
  },
  // Closer candidate, BUT across the river (east of -78.513)
  {
    id: 'osm/n/3',
    name: 'Plaza Este (otra margen)',
    category: 'square',
    dist_rio_m: 320,
    cota_m: 2725,
    lon: -78.51,
    lat: -7.16,
  },
  // Slightly farther candidate on SAME bank (west of -78.513, no crossing!)
  {
    id: 'osm/n/4',
    name: 'Coliseo Santa Apolonia (misma margen)',
    category: 'stadium',
    dist_rio_m: 480,
    cota_m: 2748,
    lon: -78.52,
    lat: -7.161,
  },
];

describe('evacuationEngine', () => {
  it('filters out zones <250m from rivers or <+5m elevation gain', () => {
    const ranked = rankCandidates(mockSchool, zones);
    expect(ranked.map((r) => r.zone.id)).toEqual(['osm/n/3', 'osm/n/4']);
  });

  it('detects river intersection and selects the next safe candidate on the same bank', async () => {
    const indexed = indexRivers(mockRivers);
    const mockProvider = vi.fn(async (from, to): Promise<WalkRoute> => ({
      geometry: { type: 'LineString', coordinates: [from, to] },
      distanceM: Math.abs((to[0] ?? 0) - (from[0] ?? 0)) * 111000,
      durationS: 300,
      provider: 'fossgis',
    }));

    const plan = await planEvacuation(mockSchool, zones, indexed, mockProvider);
    expect(plan.status).toBe('ok');
    if (plan.status !== 'no_candidates') {
      expect(plan.best.zone.id).toBe('osm/n/4');
      expect(plan.best.crossesRiver).toBe(false);
      expect(plan.elevationGainM).toBe(38);
      expect(plan.walkMinutes).toBeGreaterThan(0);
    }
  });

  it('flags only_with_river_crossing when every viable candidate crosses a river', async () => {
    const indexed = indexRivers(mockRivers);
    const onlyAcross = zones.filter((z) => z.id === 'osm/n/3');
    const plan = await planEvacuation(mockSchool, onlyAcross, indexed, async (from, to) => ({
      geometry: { type: 'LineString', coordinates: [from, to] },
      distanceM: 560,
      durationS: 420,
      provider: 'fossgis',
    }));

    expect(plan.status).toBe('only_with_river_crossing');
    if (plan.status !== 'no_candidates') {
      expect(plan.best.crossesRiver).toBe(true);
    }
  });

  it('calculates walking minutes differentiated by school level without NaN', () => {
    expect(walkMinutes(1000, 'Inicial')).toBe(24);
    expect(walkMinutes(1000, 'Primaria')).toBe(17);
    expect(walkMinutes(1000, 'Secundaria')).toBe(13);
    expect(walkMinutes(1000, 'Otro')).toBe(17);
    expect(walkMinutes(0, 'Inicial')).toBe(0);
    expect(
      crossesRiver(
        {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: [
              [-78.52, -7.16],
              [-78.516, -7.16],
            ],
          },
        },
        indexRivers(mockRivers),
      ),
    ).toBe(false);
  });
});
