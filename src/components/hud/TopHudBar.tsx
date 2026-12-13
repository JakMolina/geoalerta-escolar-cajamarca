'use client';

import { Box, Info, Megaphone } from 'lucide-react';
import { BASELINE_KPIS } from '@/config/constants';
import type { BasemapId } from '@/types/gis';

interface TopHudBarProps {
  basemap: BasemapId;
  is3D: boolean;
  reportsCount: number;
  onChangeBasemap: (basemap: BasemapId) => void;
  onToggle3D: () => void;
  onOpenReportModal: () => void;
  onOpenLimitationsModal: () => void;
}

const BASEMAP_OPTIONS: readonly { id: BasemapId; label: string }[] = [
  { id: 'dark', label: 'Oscuro' },
  { id: 'satellite', label: 'Satélite' },
  { id: 'topo', label: 'Topo' },
];

export function TopHudBar({
  basemap,
  is3D,
  reportsCount,
  onChangeBasemap,
  onToggle3D,
  onOpenReportModal,
  onOpenLimitationsModal,
}: TopHudBarProps) {
  return (
    <header
      aria-label="Barra superior de mando y KPIs regionales"
      className="no-print glass-island pointer-events-auto relative mx-2.5 mt-2.5 rounded-2xl px-3.5 py-2 md:mx-3.5 md:mt-3 lg:py-0"
    >
      <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-2.5 lg:h-14 lg:flex-nowrap">
        {/* Zone 1 (Left): Sober GeoTech Identity */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-sky-400"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="h-4 w-4"
            >
              <path d="M3 17c3.5-4 6-6 9.5-6s5.5 2 8.5-4" strokeLinecap="round" />
              <path
                d="M3 21c4.5-3 7.5-4 11-4 2.5 0 4.8.6 7-2"
                strokeLinecap="round"
                strokeOpacity="0.55"
              />
              <circle cx="12.5" cy="7" r="2.2" fill="currentColor" stroke="none" />
            </svg>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-[13px] font-semibold tracking-tight text-zinc-100 sm:text-sm">
                GeoAlerta Escolar
              </h1>
              <span className="hidden rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-zinc-300 sm:inline-block">
                Cajamarca · {BASELINE_KPIS.totalDistricts} distritos
              </span>
            </div>
            <p className="hidden truncate text-[11px] text-zinc-400 md:block">
              Exposición fluvial MINEDU y rutas de evacuación segura
            </p>
          </div>
        </div>

        {/* Zone 2 (Center): Quiet Monochromatic KPI Ribbon (AC5 reconciled figures, zero box clutter) */}
        <div
          aria-label="Indicadores base validados de Cajamarca"
          className="hidden items-center gap-3 rounded-xl border border-white/[0.06] bg-black/25 px-3.5 py-1.5 text-xs xl:flex"
        >
          <span className="inline-flex items-baseline gap-1.5">
            <strong className="font-mono-num font-semibold text-zinc-100">
              {BASELINE_KPIS.totalSchools.toLocaleString('es-PE')}
            </strong>
            <span className="text-[11px] text-zinc-400">Colegios</span>
          </span>

          <span className="h-3 w-px bg-white/10" aria-hidden="true" />

          <span className="inline-flex items-baseline gap-1.5">
            <strong className="font-mono-num font-semibold text-zinc-100">
              {BASELINE_KPIS.totalRivers.toLocaleString('es-PE')}
            </strong>
            <span className="text-[11px] text-zinc-400">Ríos</span>
          </span>

          <span className="h-3 w-px bg-white/10" aria-hidden="true" />

          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
            <strong className="font-mono-num font-semibold text-zinc-100">
              {BASELINE_KPIS.criticalSchools250m.toLocaleString('es-PE')}
            </strong>
            <span className="text-[11px] text-zinc-400">Críticos</span>
          </span>

          <span className="h-3 w-px bg-white/10" aria-hidden="true" />

          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />
            <strong className="font-mono-num font-semibold text-zinc-100">
              {BASELINE_KPIS.veryHighRiskSchools100m}
            </strong>
            <span className="text-[11px] text-zinc-400">
              Muy Alto (≤100 m · {BASELINE_KPIS.veryHighRiskInicial100m} Inicial)
            </span>
          </span>

          <span className="h-3 w-px bg-white/10" aria-hidden="true" />

          <span
            className="inline-flex items-baseline gap-1.5"
            title="Menores de 15 años expuestos en periodo de retorno RP100 (HeiGIT)"
          >
            <strong className="font-mono-num font-semibold text-zinc-200">
              {BASELINE_KPIS.rp100ChildrenExposed.toLocaleString('es-PE')}
            </strong>
            <span className="text-[11px] text-zinc-400">RP100</span>
          </span>
        </div>

        {/* Zone 3 (Right): Segmented Basemap + 3D + Report + Discreet Scope Modal */}
        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Selector de mapa base"
            className="flex items-center rounded-xl border border-white/[0.07] bg-black/35 p-0.5"
          >
            {BASEMAP_OPTIONS.map((opt) => {
              const active = basemap === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeBasemap(opt.id)}
                  aria-pressed={active}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'bg-white/[0.13] text-white shadow-xs'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggle3D}
            aria-pressed={is3D}
            title="Alternar relieve 3D (AWS Terrarium DEM)"
            className={`inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-medium transition ${
              is3D
                ? 'border-sky-400/40 bg-sky-400/15 text-sky-200'
                : 'border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.07] hover:text-white'
            }`}
          >
            <Box className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{is3D ? '3D Activo' : '3D'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenReportModal}
            aria-label="Reportar incidencia en campo"
            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-2.5 text-[11px] font-medium text-zinc-200 transition hover:bg-white/[0.08] hover:text-white"
          >
            <Megaphone className="h-3.5 w-3.5 text-amber-400/90" aria-hidden="true" />
            <span className="hidden sm:inline">Reportar</span>
            {reportsCount > 0 && (
              <span className="font-mono-num rounded-full bg-amber-400/20 px-1.5 py-0.2 text-[10px] font-semibold text-amber-200">
                {reportsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenLimitationsModal}
            aria-label="Alcance y limitaciones técnicas"
            title="Alcance operativo, supuestos y limitaciones técnicas"
            className="inline-flex h-8 items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.03] px-2 text-[11px] font-medium text-zinc-300 transition hover:bg-white/[0.08] hover:text-white"
          >
            <Info className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            <span className="hidden 2xl:inline">Alcance</span>
          </button>
        </div>
      </div>

      {/* Compact single-line metric summary on mobile/tablet (<1280px) so AC5 + AC6 pass with zero clutter */}
      <div
        aria-label="Resumen de indicadores base validados"
        className="font-mono-num mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 border-t border-white/[0.06] pt-1.5 text-[10px] text-zinc-400 xl:hidden"
      >
        <span>
          <strong className="text-zinc-200">7,134</strong> II.EE.
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="text-zinc-200">4,689</strong> Ríos
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="text-amber-300">1,426</strong> Críticos
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="text-rose-300">470</strong> Muy Alto (
          <strong className="text-zinc-200">158</strong> Ini.)
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="text-zinc-200">127</strong> Dist.
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="text-zinc-200">4,522</strong> RP100
        </span>
      </div>
    </header>
  );
}
