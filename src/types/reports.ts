export type IncidentType =
  | 'rio_crecido'
  | 'puente_colapsado'
  | 'via_bloqueada'
  | 'local_inundado';

export type IncidentSeverity = 'moderada' | 'alta' | 'critica';

export interface CitizenReport {
  id: string;
  type: IncidentType;
  severity: IncidentSeverity;
  lat: number;
  lon: number;
  comment: string;
  createdAtIso: string;
}

export interface NewCitizenReportInput {
  type: IncidentType;
  severity: IncidentSeverity;
  lat: number;
  lon: number;
  comment: string;
}
