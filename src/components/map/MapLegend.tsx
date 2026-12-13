'use client';

import { useState } from 'react';
import { Layers, X } from 'lucide-react';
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
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <aside
        aria-label="Leyenda cartográfica y control de capas"
        className="no-print pointer-events-auto"
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          className="glass-island inline-flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-medium text-zinc-200 transition hover:text-white"
        >
          <span className="flex items-center gap-1" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span>Leyenda</span>
          <Layers className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
        </button>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Leyenda cartográfica y control de capas"
      className="no-print glass-island pointer-events-auto w-60 max-w-[calc(100vw-5rem)] rounded-2xl p-3.5 text-xs text-zinc-100"
    >
      <div className="flex items-center justify-between pb-2.5">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
          <Layers className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          Leyenda y Capas
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Cerrar leyenda"
          className="rounded-md p-0.5 text-zinc-400 transition hover:bg-white/[0.08] hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-3 border-t border-white/[0.07] pt-2.5">
        <div>
          <p className="mb-1.5 text-[11px] font-medium text-zinc-400">Exposición al cauce</p>
          <ul className="space-y-1">
            {EXPOSURE_ORDER.map((lvl) => (
              <li key={lvl} className="flex items-center gap-2 text-[11px] text-zinc-200">
                <span
                  className="inline-block h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: EXPOSURE_COLORS[lvl] }}
                  aria-hidden="true"
                />
                <span>{EXPOSURE_LABELS[lvl]}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-white/[0.07] pt-2.5">
          <p className="mb-1.5 text-[11px] font-medium text-zinc-400">Capas activas</p>
          <div className="space-y-1.5">
            {(
              [
                ['districts', 'Exposición distrital (%)', '#9e2a2b'],
                ['buffers', 'Fajas fluviales (100–500 m)', '#38bdf8'],
                ['rivers', 'Red hidrográfica (4,689)', '#22d3ee'],
                ['safeZones', 'Zonas seguras (≥250 m)', '#10b981'],
                ['reports', 'Reportes en campo', '#f59e0b'],
              ] as const
            ).map(([key, label, swatch]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between gap-2 text-[11px] text-zinc-300 hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="inline-block h-2 w-3 shrink-0 rounded-xs"
                    style={{ backgroundColor: swatch }}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </span>
                <input
                  type="checkbox"
                  checked={visibility[key]}
                  onChange={() => onToggleLayer(key)}
                  className="h-3.5 w-3.5 rounded accent-sky-400"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
