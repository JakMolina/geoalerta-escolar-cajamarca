import { describe, expect, it } from 'vitest';
import { BASELINE_KPIS, EMERGENCY_CONTACTS, EVACUATION_PROTOCOL_STEPS } from '@/config/constants';
import { EVACUATION_RULES, WALKING_SPEED_KMH } from '@/config/evacuation';
import { WEATHER_THRESHOLDS } from '@/config/thresholds';
import type { SchoolLevel } from '@/types/gis';

describe('baseline configuration and safety invariants', () => {
  it('matches all 7 reconciled context KPIs exactly', () => {
    expect(BASELINE_KPIS.totalSchools).toBe(7134);
    expect(BASELINE_KPIS.totalRivers).toBe(4689);
    expect(BASELINE_KPIS.criticalSchools250m).toBe(1426);
    expect(BASELINE_KPIS.veryHighRiskSchools100m).toBe(470);
    expect(BASELINE_KPIS.veryHighRiskInicial100m).toBe(158);
    expect(BASELINE_KPIS.totalDistricts).toBe(127);
    expect(BASELINE_KPIS.rp100ChildrenExposed).toBe(4522);
  });

  it('defines finite positive walking speeds for every normalized school level', () => {
    const levels: SchoolLevel[] = ['Inicial', 'Primaria', 'Secundaria', 'Otro'];
    for (const lvl of levels) {
      const speed = WALKING_SPEED_KMH[lvl];
      expect(Number.isFinite(speed)).toBe(true);
      expect(speed).toBeGreaterThan(0);
    }
    expect(WALKING_SPEED_KMH.Inicial).toBeLessThan(WALKING_SPEED_KMH.Primaria);
    expect(WALKING_SPEED_KMH.Primaria).toBeLessThan(WALKING_SPEED_KMH.Secundaria);
  });

  it('enforces safe zone distance >= 250m and monotonic heuristic rain thresholds', () => {
    expect(EVACUATION_RULES.minDistRioM).toBeGreaterThanOrEqual(250);
    expect(EVACUATION_RULES.minDeltaCotaM).toBeGreaterThanOrEqual(5);
    expect(WEATHER_THRESHOLDS.prox24hMm.vigilancia).toBeLessThan(
      WEATHER_THRESHOLDS.prox24hMm.alerta,
    );
    expect(WEATHER_THRESHOLDS.prox24hMm.alerta).toBeLessThan(WEATHER_THRESHOLDS.prox24hMm.evacuar);
    expect(EMERGENCY_CONTACTS.length).toBeGreaterThanOrEqual(4);
    expect(EVACUATION_PROTOCOL_STEPS.length).toBe(5);
  });
});
