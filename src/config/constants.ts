export const BASELINE_KPIS = {
  totalSchools: 7134,
  totalRivers: 4689,
  criticalSchools250m: 1426,
  veryHighRiskSchools100m: 470,
  veryHighRiskInicial100m: 158,
  totalDistricts: 127,
  totalProvinces: 13,
  rp100ChildrenExposed: 4522,
} as const;

export const CAJAMARCA_VIEWPORT = {
  longitude: -78.65,
  latitude: -6.45,
  zoom: 7.3,
  minBounds: [-80.4, -8.3, -76.9, -4.3] as [number, number, number, number],
} as const;

export interface EmergencyContact {
  institution: string;
  phone: string;
  scope: string;
}

/**
 * Verified official emergency contacts for Cajamarca region (audited Phase 4).
 */
export const EMERGENCY_CONTACTS: readonly EmergencyContact[] = [
  {
    institution: 'Defensa Civil / INDECI (Emergencias Nacional)',
    phone: '115',
    scope: 'Línea gratuita nacional 24 h ante inundaciones y desastres',
  },
  {
    institution: 'COER / GORE Cajamarca (Defensa Nacional)',
    phone: '(076) 600040 / (076) 600041',
    scope: 'Centro de Operaciones de Emergencia Regional Cajamarca',
  },
  {
    institution: 'Cía. de Bomberos Cajamarca N.° 59',
    phone: '116 / (076) 363333',
    scope: 'Rescate y atención de emergencias (Av. Atahualpa N.° 107)',
  },
  {
    institution: 'UGEL Cajamarca (Central Institucional)',
    phone: '(076) 283294',
    scope: 'Reporte de afectación de locales escolares y suspensión preventiva',
  },
  {
    institution: 'SAMU / Policía Nacional del Perú',
    phone: '106 / 105',
    scope: 'Atención médica de urgencia y apoyo policial en evacuación',
  },
] as const;

export const EVACUATION_PROTOCOL_STEPS: readonly string[] = [
  'Activar la alarma escolar y reunir a los estudiantes por aula con el padrón de asistencia y mochila de emergencia.',
  'Cortar el suministro eléctrico general del local educativo antes de abandonar las instalaciones.',
  'Iniciar la marcha ordenada hacia el punto seguro asignado en cota superior; nunca intentar cruzar ríos, quebradas ni badenes con flujo de agua.',
  'Priorizar el acompañamiento asistido de niños de nivel Inicial (velocidad estimada 2.5 km/h) y estudiantes con movilidad reducida.',
  'Al llegar a la zona segura, verificar la lista nominal completa y reportar estado al COER Cajamarca / UGEL.',
] as const;
