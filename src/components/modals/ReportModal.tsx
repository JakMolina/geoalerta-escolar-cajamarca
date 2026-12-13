'use client';

import { useEffect, useState } from 'react';
import { Crosshair, LocateFixed, Megaphone, Trash2, X } from 'lucide-react';
import {
  INCIDENT_SEVERITY_LABELS,
  INCIDENT_TYPE_LABELS,
  NewCitizenReportSchema,
} from '@/repositories/reportRepository';
import type {
  CitizenReport,
  IncidentSeverity,
  IncidentType,
  NewCitizenReportInput,
} from '@/types/reports';

interface ReportModalProps {
  open: boolean;
  pickedCoords: { lat: number; lon: number } | null;
  reports: readonly CitizenReport[];
  onClose: () => void;
  onStartMapPick: () => void;
  onSubmitReport: (input: NewCitizenReportInput) => Promise<void>;
  onDeleteReport: (id: string) => Promise<void>;
}

const INCIDENT_TYPES: readonly IncidentType[] = [
  'rio_crecido',
  'puente_colapsado',
  'via_bloqueada',
  'local_inundado',
];

const SEVERITIES: readonly IncidentSeverity[] = ['moderada', 'alta', 'critica'];

export function ReportModal({
  open,
  pickedCoords,
  reports,
  onClose,
  onStartMapPick,
  onSubmitReport,
  onDeleteReport,
}: ReportModalProps) {
  const [type, setType] = useState<IncidentType>('rio_crecido');
  const [severity, setSeverity] = useState<IncidentSeverity>('alta');
  const [customCoords, setCustomCoords] = useState<{ lat: string; lon: string } | null>(null);
  const [comment, setComment] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const latText = customCoords ? customCoords.lat : pickedCoords ? pickedCoords.lat.toFixed(5) : '';
  const lonText = customCoords ? customCoords.lon : pickedCoords ? pickedCoords.lon.toFixed(5) : '';

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (evt: KeyboardEvent) => {
      if (evt.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorMsg('Este navegador no dispone de geolocalización GPS. Elija un punto en el mapa.');
      return;
    }
    setGpsLoading(true);
    setErrorMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        setCustomCoords({
          lat: pos.coords.latitude.toFixed(5),
          lon: pos.coords.longitude.toFixed(5),
        });
      },
      () => {
        setGpsLoading(false);
        setErrorMsg(
          'Permiso GPS denegado o sin señal. Use el botón "Elegir en el mapa" para marcar la ubicación.',
        );
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  };

  const handleSubmit = async (evt: React.FormEvent) => {
    evt.preventDefault();
    setErrorMsg(null);

    const lat = Number(latText);
    const lon = Number(lonText);
    if (!latText.trim() || !lonText.trim() || Number.isNaN(lat) || Number.isNaN(lon)) {
      setErrorMsg('Indique coordenadas válidas usando el clic en el mapa o GPS.');
      return;
    }

    const parsed = NewCitizenReportSchema.safeParse({
      type,
      severity,
      lat,
      lon,
      comment,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Datos del reporte inválidos.');
      return;
    }

    try {
      await onSubmitReport(parsed.data);
      setComment('');
      setErrorMsg(null);
    } catch {
      setErrorMsg('No se pudo guardar el reporte en el almacenamiento local.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <h2 id="report-modal-title" className="text-sm font-bold">
              Reporte Ciudadano / Brigada Escolar
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de reportes"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="report-type" className="block text-xs font-semibold text-slate-300">
                Tipo de incidencia observada
              </label>
              <select
                id="report-type"
                value={type}
                onChange={(e) => setType(e.target.value as IncidentType)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {INCIDENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {INCIDENT_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-300">Gravedad</span>
              <div className="mt-1 grid grid-cols-3 gap-2">
                {SEVERITIES.map((sev) => {
                  const active = severity === sev;
                  return (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverity(sev)}
                      aria-pressed={active}
                      className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                        active
                          ? sev === 'critica'
                            ? 'border-rose-400 bg-rose-950 text-rose-200'
                            : sev === 'alta'
                              ? 'border-orange-400 bg-orange-950 text-orange-200'
                              : 'border-amber-400 bg-amber-950 text-amber-200'
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {INCIDENT_SEVERITY_LABELS[sev]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Coordinates Picker */}
            <div>
              <span className="block text-xs font-semibold text-slate-300">
                Ubicación geográfica (Región Cajamarca)
              </span>
              <div className="mt-1 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCustomCoords(null);
                    setErrorMsg(null);
                    onStartMapPick();
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-cyan-500/50 bg-cyan-950/60 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-900/60"
                >
                  <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                  Elegir en el mapa
                </button>
                <button
                  type="button"
                  onClick={handleUseGps}
                  disabled={gpsLoading}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600 disabled:opacity-50"
                >
                  <LocateFixed className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  {gpsLoading ? 'Obteniendo GPS...' : 'Usar mi GPS'}
                </button>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="report-lat" className="text-[10px] text-slate-400">
                    Latitud (°)
                  </label>
                  <input
                    id="report-lat"
                    type="text"
                    inputMode="decimal"
                    value={latText}
                    onChange={(e) => setCustomCoords({ lat: e.target.value, lon: lonText })}
                    placeholder="-7.16380"
                    className="mt-0.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="report-lon" className="text-[10px] text-slate-400">
                    Longitud (°)
                  </label>
                  <input
                    id="report-lon"
                    type="text"
                    inputMode="decimal"
                    value={lonText}
                    onChange={(e) => setCustomCoords({ lat: latText, lon: e.target.value })}
                    placeholder="-78.50020"
                    className="mt-0.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="report-comment"
                  className="block text-xs font-semibold text-slate-300"
                >
                  Observación de campo
                </label>
                <span className="text-[10px] text-slate-400 tabular-nums">
                  {comment.length}/280
                </span>
              </div>
              <textarea
                id="report-comment"
                rows={2}
                maxLength={280}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Ej.: Quebrada San Lucas desbordando cerca del acceso peatonal a la I.E..."
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-rose-500/50 bg-rose-950/70 px-3 py-2 text-xs text-rose-200"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-amber-500 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
            >
              Registrar reporte en capa local
            </button>
          </form>

          {/* Saved Reports List */}
          <div className="border-t border-slate-800 pt-3">
            <h3 className="text-xs font-semibold text-slate-300">
              Reportes activos en este dispositivo ({reports.length})
            </h3>
            {reports.length === 0 ? (
              <p className="mt-1.5 text-[11px] text-slate-400">
                Aún no hay reportes registrados. Los reportes se visualizan como puntos sobre el
                mapa.
              </p>
            ) : (
              <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto pr-1">
                {reports.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/80 p-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-amber-200">
                        {INCIDENT_TYPE_LABELS[r.type]} · {INCIDENT_SEVERITY_LABELS[r.severity]}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-300">{r.comment}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
                        {r.lat.toFixed(4)}°, {r.lon.toFixed(4)}°
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void onDeleteReport(r.id);
                      }}
                      aria-label="Eliminar reporte"
                      className="rounded p-1 text-slate-400 hover:bg-rose-950 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-[10px] text-slate-400">
              Persistencia local (<code>localStorage</code>) mediante contrato{' '}
              <code>ReportRepository</code> desacoplado para migración a Supabase/PostGIS.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
