import type { SchoolLevel, SafeZoneCategory } from '@/types/gis';

export const EVACUATION_RULES = {
  minDistRioM: 250,
  minDeltaCotaM: 5,
  maxRadiusM: 3000,
  topN: 5,
  maxDetourRatio: 3.0,
} as const;

/**
 * Group pedestrian evacuation walking speeds (km/h).
 * Documented assumption SUP-01 based on assisted school evacuation guidance
 * (Fruin / INDECI school drill references: 0.7 - 1.25 m/s).
 */
export const WALKING_SPEED_KMH: Record<SchoolLevel, number> = {
  Inicial: 2.5,
  Primaria: 3.5,
  Secundaria: 4.5,
  Otro: 3.5,
} as const;

export const SAFE_ZONE_LABELS: Record<SafeZoneCategory, string> = {
  park: 'Parque público',
  pitch: 'Losa / cancha deportiva',
  stadium: 'Estadio municipal',
  sports_centre: 'Complejo deportivo',
  community_centre: 'Centro comunitario',
  square: 'Plaza pública',
  colegio_seguro: 'Local escolar en zona alta (>500 m del cauce)',
} as const;
