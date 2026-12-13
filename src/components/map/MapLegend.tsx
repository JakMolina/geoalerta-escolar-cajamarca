'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Layers } from 'lucide-react';
import { EXPOSURE_COLORS, EXPOSURE_LABELS } from '@/config/mapStyles';
import type { ExposureLevel } from '@/types/gis';

export interface LayerVisibilityState {
  districts: boolean;
  buffers: boolean;
  rivers: boolean;
  safeZones: boolean;
  reports: boolean;
}

interface MapLegendProps {
  visibility: LayerVisibilityState;
  onToggleLayer: (layer: keyof LayerVisibilityState) => void;
}

const EXPOSURE_ORDER: ExposureLevel[] = ['muy_alto', 'alto', 'medio', 'bajo'];

export function MapLegend({ visibility, onToggleLayer }: MapLegendProps) {
  const [open, setOpen] = useState(true);

  return (
    <aside
      aria-label="Leyenda cartográfica y control de capas"
      className="no-print pointer-events-auto w-60 max-w-full rounded-xl border border-slate-700/60 bg-slate-950/90 text-xs text-slate-100 shadow-2xl backdrop-blur-md"
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-3 py-2.5 text-left font-semibold tracking-wide text-slate-100 hover:bg-slate-800/50 rounded-xl"
      >
        <span className="flex items-center gap-2">
          <Layers className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
          Leyenda y Capas SIG
        </span>
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        ) : (
          <ChevronUp className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="space-y-3 border-t border-slate-800 px-3 py-2.5">
          <div>
            <p className="mb-1.5 font-semibold text-slate-300">Exposición de Colegios</p>
            <ul className="space-y-1">
              {EXPOSURE_ORDER.map((lvl) => (
                <li key={lvl} className="flex items-center gap-2 text-slate-200">
                  <span
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/40"
                    style={{ backgroundColor: EXPOSURE_COLORS[lvl] }}
                    aria-hidden="true"
                  />
                  <span>{EXPOSURE_LABELS[lvl]}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-slate-800/80 pt-2">
            <p className="mb-1.5 font-semibold text-slate-300">Capas Temáticas</p>
            <div className="space-y-1.5">
              {(
                [
                  ['districts', 'Exposición Distrital (%)', '#c2410c'],
                  ['buffers', 'Fajas Fluviales (100/250/500 m)', '#38bdf8'],
                  ['rivers', 'Red Hidrográfica (4,689)', '#06b6d4'],
                  ['safeZones', 'Zonas Seguras (≥250 m, +cota)', '#10b981'],
                  ['reports', 'Reportes en Campo', '#f43f5e'],
                ] as const
              ).map(([key, label, swatch]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between gap-2 text-slate-200 hover:text-white"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-3.5 shrink-0 rounded-xs border border-white/25"
                      style={{ backgroundColor: swatch }}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={visibility[key]}
                    onChange={() => onToggleLayer(key)}
                    className="h-3.5 w-3.5 accent-cyan-400"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
