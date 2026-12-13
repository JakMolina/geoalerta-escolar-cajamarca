import { z } from 'zod';
import type {
  CitizenReport,
  IncidentSeverity,
  IncidentType,
  NewCitizenReportInput,
} from '@/types/reports';

export const INCIDENT_TYPE_LABELS: Record<IncidentType, string> = {
  rio_crecido: 'Río o quebrada con incremento brusco de caudal',
  puente_colapsado: 'Puente o pasarela peatonal dañada / colapsada',
  via_bloqueada: 'Ruta de evacuación bloqueada (huayco / derrumbe)',
  local_inundado: 'Local educativo con ingreso de agua o aniego',
};

export const INCIDENT_SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  moderada: 'Moderada',
  alta: 'Alta',
  critica: 'Crítica',
};

export const NewCitizenReportSchema = z.object({
  type: z.enum(['rio_crecido', 'puente_colapsado', 'via_bloqueada', 'local_inundado']),
  severity: z.enum(['moderada', 'alta', 'critica']),
  lat: z
    .number()
    .finite()
    .min(-8.5, 'La latitud debe ubicarse dentro del ámbito regional de Cajamarca (-8.5° a -4.0°).')
    .max(-4.0, 'La latitud debe ubicarse dentro del ámbito regional de Cajamarca (-8.5° a -4.0°).'),
  lon: z
    .number()
    .finite()
    .min(
      -80.6,
      'La longitud debe ubicarse dentro del ámbito regional de Cajamarca (-80.6° a -76.5°).',
    )
    .max(
      -76.5,
      'La longitud debe ubicarse dentro del ámbito regional de Cajamarca (-80.6° a -76.5°).',
    ),
  comment: z
    .string()
    .trim()
    .min(5, 'Describa brevemente la observación en campo (mínimo 5 caracteres).')
    .max(280, 'El comentario no debe exceder 280 caracteres.'),
});

const StoredCitizenReportSchema = NewCitizenReportSchema.extend({
  id: z.string().min(1),
  createdAtIso: z.string().min(1),
});

/**
 * Repository contract ready to swap LocalStorage adapter for Supabase/PostGIS in phase 2.
 */
export interface ReportRepository {
  list(): Promise<CitizenReport[]>;
  create(input: NewCitizenReportInput): Promise<CitizenReport>;
  remove(id: string): Promise<void>;
  clearAll(): Promise<void>;
}

export type MinimalStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const DEFAULT_STORAGE_KEY = 'geoalerta.citizen_reports.v1';

export class LocalStorageReportRepository implements ReportRepository {
  private readonly storageKey: string;
  private readonly storageProvider: () => MinimalStorage | null;

  constructor(options?: { storageKey?: string; storage?: MinimalStorage }) {
    this.storageKey = options?.storageKey ?? DEFAULT_STORAGE_KEY;
    this.storageProvider = () => {
      if (options?.storage) return options.storage;
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
      return null;
    };
  }

  async list(): Promise<CitizenReport[]> {
    const storage = this.storageProvider();
    if (!storage) return [];

    try {
      const raw = storage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      const valid: CitizenReport[] = [];
      for (const item of parsed) {
        const res = StoredCitizenReportSchema.safeParse(item);
        if (res.success) {
          valid.push(res.data);
        }
      }
      return valid.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    } catch {
      return [];
    }
  }

  async create(input: NewCitizenReportInput): Promise<CitizenReport> {
    const validated = NewCitizenReportSchema.parse(input);
    const existing = await this.list();

    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `rep_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const report: CitizenReport = {
      ...validated,
      lat: Number(validated.lat.toFixed(5)),
      lon: Number(validated.lon.toFixed(5)),
      id,
      createdAtIso: new Date().toISOString(),
    };

    const next = [report, ...existing];
    this.persist(next);
    return report;
  }

  async remove(id: string): Promise<void> {
    const existing = await this.list();
    const filtered = existing.filter((r) => r.id !== id);
    this.persist(filtered);
  }

  async clearAll(): Promise<void> {
    const storage = this.storageProvider();
    storage?.removeItem(this.storageKey);
  }

  private persist(reports: readonly CitizenReport[]): void {
    const storage = this.storageProvider();
    if (!storage) return;
    storage.setItem(this.storageKey, JSON.stringify(reports));
  }
}
