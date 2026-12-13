'use client';

import { useEffect } from 'react';
import { AlertTriangle, BookOpenCheck, Compass, CloudRain, Mountain, X } from 'lucide-react';

interface LimitationsModalProps {
  open: boolean;
  onClose: () => void;
}

export function LimitationsModal({ open, onClose }: LimitationsModalProps) {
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="limitations-modal-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 id="limitations-modal-title" className="text-sm font-bold">
              Alcance Operativo, Supuestos y Limitaciones Técnicas
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar alcance y limitaciones"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs leading-relaxed text-slate-300">
          <p className="rounded-xl border border-cyan-500/30 bg-cyan-950/30 p-3 text-cyan-100">
            <strong>Transparencia de ingeniería para seguridad de vida:</strong> GeoAlerta Escolar
            Cajamarca convierte el diagnóstico espacial SIG en apoyo preventivo de evacuación, pero
            declara explícitamente sus alcances físicos y cartográficos para evitar falsas
            sensaciones de seguridad.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <h3 className="flex items-center gap-1.5 font-bold text-slate-100">
                <CloudRain className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                1. Índice meteorológico heurístico
              </h3>
              <p className="mt-1.5 text-[11px] text-slate-300">
                El semáforo combina lluvia pronosticada (24 h), saturación antecedente (72 h) de
                Open-Meteo (~9–11 km de grilla) y exposición fluvial del colegio.{' '}
                <strong>No es un modelo hidráulico 1D/2D</strong> ni reemplaza avisos oficiales de{' '}
                <strong>SENAMHI</strong> o <strong>COER Cajamarca</strong>. Ante falla de red nunca
                muestra &ldquo;Normal&rdquo;, sino &ldquo;Sin datos meteorológicos&rdquo;.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <h3 className="flex items-center gap-1.5 font-bold text-slate-100">
                <Mountain className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                2. Resolución del DEM (~30–90 m)
              </h3>
              <p className="mt-1.5 text-[11px] text-slate-300">
                Las altitudes (<code>cota_m</code>) fueron muestreadas offline sobre teselas AWS
                Terrarium (SRTM/GMTED). La regla <code>Δcota ≥ +5 m</code> asegura ascenso hacia
                laderas o terrazas altas a escala de valle, pero requiere validación física en
                microtopografía local.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <h3 className="flex items-center gap-1.5 font-bold text-slate-100">
                <Compass className="h-4 w-4 text-amber-400" aria-hidden="true" />
                3. Vacíos viales rurales en OSM
              </h3>
              <p className="mt-1.5 text-[11px] text-slate-300">
                El ruteo peatonal opera sobre OpenStreetMap (FOSSGIS <code>routed-foot</code> /
                HeiGIT ORS). En centros poblados rurales sin caminos digitalizados, la aplicación no
                simula calles falsas: rotula el trazo de forma visible como{' '}
                <strong>&ldquo;Ruta referencial&rdquo;</strong>.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <h3 className="flex items-center gap-1.5 font-bold text-slate-100">
                <AlertTriangle className="h-4 w-4 text-orange-400" aria-hidden="true" />
                4. Matrícula y velocidades peatonales
              </h3>
              <p className="mt-1.5 text-[11px] text-slate-300">
                El atributo de matrícula individual tiene 100% de vacíos en la fuente original; por
                ello no se inventan alumnos por local y se reporta el indicador oficial provincial{' '}
                <strong>4,522 menores expuestos en RP100</strong> (HeiGIT). Las velocidades de
                marcha grupal (Inicial 2.5, Primaria 3.5, Secundaria 4.5 km/h) son supuestos
                operativos documentados (<code>SUP-01</code>).
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-800 px-4 py-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-cyan-500 px-4 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-400"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
