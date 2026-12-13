import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASELINE_KPIS } from '@/config/constants';
import { filterSchools, simulateFloodImpact } from '../floodSimulator';
import type { SchoolCollection } from '@/types/gis';

const colegiosPath = path.join(process.cwd(), 'public', 'data', 'colegios.geojson');
const colegiosGeo = JSON.parse(fs.readFileSync(colegiosPath, 'utf-8')) as SchoolCollection;
const realSchools = colegiosGeo.features.map((f) => f.properties);

describe('floodSimulator against real Cajamarca schools (AC2 & AC5)', () => {
  it('reconciles exact baseline KPIs at 100m and 250m thresholds', () => {
    const sim100 = simulateFloodImpact(realSchools, 100);
    expect(sim100.totalInScope).toBe(BASELINE_KPIS.totalSchools); // 7,134
    expect(sim100.affectedSchools).toBe(BASELINE_KPIS.veryHighRiskSchools100m); // 470
    expect(sim100.affectedInicial).toBe(BASELINE_KPIS.veryHighRiskInicial100m); // 158
    expect(sim100.rp100ChildrenRegional).toBe(BASELINE_KPIS.rp100ChildrenExposed); // 4,522

    const sim250 = simulateFloodImpact(realSchools, 250);
    expect(sim250.affectedSchools).toBe(BASELINE_KPIS.criticalSchools250m); // 1,426
    expect(sim250.topDistricts.length).toBeGreaterThan(0);
  });

  it('recomputes KPIs across all 7,134 schools in well under 300 ms (AC2)', () => {
    const t0 = performance.now();
    const sim500 = simulateFloodImpact(realSchools, 500);
    const elapsedMs = performance.now() - t0;

    expect(sim500.affectedSchools).toBe(2807);
    expect(elapsedMs).toBeLessThan(300);
  });

  it('filters accent-insensitively by query, level, and threshold', () => {
    const jaenMatches = filterSchools(realSchools, {
      searchQuery: 'jaen',
      provinceCode: '',
      districtCode: '',
      level: 'Inicial',
      onlyExposedAtThreshold: true,
      floodThresholdM: 250,
    });

    expect(jaenMatches.length).toBeGreaterThan(0);
    expect(jaenMatches.every((s) => s.nivel === 'Inicial' && s.dist_rio_m <= 250)).toBe(true);
  });
});
