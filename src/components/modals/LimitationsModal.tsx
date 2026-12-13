'use client';

import { useEffect } from 'react';
import { AlertTriangle, BookOpenCheck, CloudRain, Compass, Mountain, X } from 'lucide-react';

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
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm"
    >
      <div className="glass-island flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl text-zinc-100">
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="h-4 w-4 text-sky-400" aria-hidden="true" />
            <h2 id="limitations-modal-title" className="text-sm font-semibold">
              Alcance Operativo, Supuestos y Limitaciones Técnicas
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar alcance y limitaciones"
            className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="dark-scrollbar flex-1 space-y-3.5 overflow-y-auto p-5 text-xs leading-relaxed text-zinc-300">
          <p className="rounded-xl border border-sky-400/20 bg-sky-400/[0.06] p-3.5 text-zinc-200">
            <strong>Transparencia de ingeniería para seguridad de vida:</strong> GeoAlerta Escolar
            Cajamarca convierte el diagnóstico espacial SIG en apoyo preventivo de evacuación, pero
            declara explícitamente sus alcances físicos y cartográficos para evitar falsas
            sensaciones de seguridad.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="glass-subcard rounded-xl p-3.5">
              <h3 className="flex items-center gap-1.5 font-semibold text-zinc-100">
                <CloudRain className="h-4 w-4 text-sky-400" aria-hidden="true" />
                1. Índice meteorológico heurístico
              </h3>
              <p className="mt-1.5 text-[11px] text-zinc-400">
                El semáforo combina lluvia pronosticada (24 h), saturación antecedente (72 h) de
                Open-Meteo (~9–11 km de grilla) y exposición fluvial del colegio.{' '}
                <strong className="text-zinc-200">No es un modelo hidráulico 1D/2D</strong> ni
                reemplaza avisos oficiales de <strong className="text-zinc-200">SENAMHI</strong> o{' '}
                <strong className="text-zinc-200">COER Cajamarca</strong>. Ante falla de red nunca
                muestra &ldquo;Normal&rdquo;, sino &ldquo;Sin datos meteorológicos&rdquo;.
              </p>
            </div>

            <div className="glass-subcard rounded-xl p-3.5">
              <h3 className="flex items-center gap-1.5 font-semibold text-zinc-100">
                <Mountain className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                2. Resolución del DEM (~30–90 m)
              </h3>
              <p className="mt-1.5 text-[11px] text-zinc-400">
                Las altitudes (<code>cota_m</code>) fueron muestreadas offline sobre teselas AWS
                Terrarium (SRTM/GMTED). La regla <code>Δcota ≥ +5 m</code> asegura ascenso hacia
                laderas o terrazas altas a escala de valle, pero requiere validación física en
                microtopografía local.
              </p>
            </div>

            <div className="glass-subcard rounded-xl p-3.5">
              <h3 className="flex items-center gap-1.5 font-semibold text-zinc-100">
                <Compass className="h-4 w-4 text-amber-400" aria-hidden="true" />
                3. Vacíos viales rurales en OSM
              </h3>
              <p className="mt-1.5 text-[11px] text-zinc-400">
                El ruteo peatonal opera sobre OpenStreetMap (FOSSGIS <code>routed-foot</code> /
                HeiGIT ORS). En centros poblados rurales sin caminos digitalizados, la aplicación no
                simula calles falsas: rotula el trazo de forma visible como{' '}
                <strong className="text-zinc-200">&ldquo;Ruta referencial&rdquo;</strong>.
              </p>
            </div>

            <div className="glass-subcard rounded-xl p-3.5">
              <h3 className="flex items-center gap-1.5 font-semibold text-zinc-100">
                <AlertTriangle className="h-4 w-4 text-orange-400" aria-hidden="true" />
                4. Matrícula y velocidades peatonales
              </h3>
              <p className="mt-1.5 text-[11px] text-zinc-400">
                El atributo de matrícula individual tiene 100% de vacíos en la fuente original; por
                ello no se inventan alumnos por local y se reporta el indicador oficial provincial{' '}
                <strong className="text-zinc-200">4,522 menores expuestos en RP100</strong>{' '}
                (HeiGIT). Las velocidades de marcha grupal (Inicial 2.5, Primaria 3.5, Secundaria
                4.5 km/h) son supuestos operativos documentados (<code>SUP-01</code>).
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-white/[0.07] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-sky-400 px-4 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-sky-300"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
