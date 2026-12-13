'use client';

import { AlertTriangle, Box, Info, Layers, Megaphone, Radio, ShieldAlert } from 'lucide-react';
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
      className="no-print pointer-events-auto relative w-full border-b border-slate-800/80 bg-slate-950/88 px-2.5 py-2 backdrop-blur-md md:px-4"
    >
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-2">
        {/* Brand Identity */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-950/70 text-cyan-300 shadow-inner">
            <Radio className="h-4 w-4 animate-pulse" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-xs font-bold tracking-wide text-slate-100 sm:text-sm">
                GeoAlerta Escolar · Cajamarca
              </h1>
              <span className="hidden rounded-full border border-cyan-500/30 bg-cyan-950/60 px-2 py-0.5 text-[10px] font-medium text-cyan-300 sm:inline-block">
                WebGIS Operativo
              </span>
            </div>
            <p className="hidden truncate text-[11px] text-slate-400 lg:block">
              Alerta temprana hidrometeorológica y evacuación fluvial segura (Región Cajamarca)
            </p>
          </div>
        </div>

        {/* Reconciled Baseline KPI Strip (AC5) */}
        <div
          aria-label="Indicadores base validados de Cajamarca"
          className="hidden items-center gap-1.5 xl:flex"
        >
          <KpiPill
            label="Colegios MINEDU"
            value={BASELINE_KPIS.totalSchools.toLocaleString('es-PE')}
            tone="neutral"
          />
          <KpiPill
            label="Ríos / quebradas"
            value={BASELINE_KPIS.totalRivers.toLocaleString('es-PE')}
            tone="cyan"
          />
          <KpiPill
            label="Críticos ≤250 m"
            value={BASELINE_KPIS.criticalSchools250m.toLocaleString('es-PE')}
            tone="orange"
          />
          <KpiPill
            label="Muy Alto ≤100 m"
            value={`${BASELINE_KPIS.veryHighRiskSchools100m} (${BASELINE_KPIS.veryHighRiskInicial100m} Inicial)`}
            tone="red"
          />
          <KpiPill label="Distritos" value={String(BASELINE_KPIS.totalDistricts)} tone="neutral" />
          <KpiPill
            label="Menores RP100"
            value={BASELINE_KPIS.rp100ChildrenExposed.toLocaleString('es-PE')}
            tone="amber"
          />
        </div>

        {/* Tactical Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Basemap Switcher */}
          <div
            role="group"
            aria-label="Selector de mapa base"
            className="flex items-center rounded-lg border border-slate-800 bg-slate-900/90 p-0.5"
          >
            <Layers
              className="mx-1.5 hidden h-3.5 w-3.5 text-slate-400 sm:block"
              aria-hidden="true"
            />
            {BASEMAP_OPTIONS.map((opt) => {
              const active = basemap === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeBasemap(opt.id)}
                  aria-pressed={active}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/50'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* 3D Terrain Toggle */}
          <button
            type="button"
            onClick={onToggle3D}
            aria-pressed={is3D}
            title="Alternar relieve 3D (AWS Terrarium DEM)"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-cyan-400 ${
              is3D
                ? 'border-cyan-400/60 bg-cyan-950/80 text-cyan-200'
                : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            <Box className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{is3D ? '3D Activo' : '3D'}</span>
          </button>

          {/* Citizen Report Button */}
          <button
            type="button"
            onClick={onOpenReportModal}
            aria-label="Reportar incidencia en campo"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/60 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-900/70 focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <Megaphone className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span className="hidden sm:inline">Reportar</span>
            {reportsCount > 0 && (
              <span className="rounded-full bg-amber-500/30 px-1.5 py-0.2 text-[10px] font-bold text-amber-100 tabular-nums">
                {reportsCount}
              </span>
            )}
          </button>

          {/* Technical Honesty / Limitations Button (Rule #6) */}
          <button
            type="button"
            onClick={onOpenLimitationsModal}
            aria-label="Alcance y limitaciones técnicas"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <Info className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            <span className="hidden md:inline">Alcance y limitaciones</span>
          </button>
        </div>
      </div>

      {/* Compact Mobile/Tablet Reconciled KPI Ticker (AC5 + AC6: zero horizontal overflow at 360px) */}
      <div
        aria-label="Resumen de indicadores base validados"
        className="mt-1.5 grid grid-cols-3 gap-1 border-t border-slate-800/80 pt-1.5 text-[10px] tabular-nums sm:grid-cols-6 xl:hidden"
      >
        <CompactKpi label="MINEDU" value="7,134" />
        <CompactKpi label="Cauces" value="4,689" />
        <CompactKpi label="Críticos ≤250m" value="1,426" accent="text-orange-300" />
        <CompactKpi label="Muy Alto ≤100m" value="470" accent="text-red-300" />
        <CompactKpi label="Inicial ≤100m" value="158" accent="text-rose-300" />
        <CompactKpi label="RP100 (<15a)" value="4,522" accent="text-amber-300" />
      </div>
    </header>
  );
}

function KpiPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'neutral' | 'cyan' | 'orange' | 'red' | 'amber';
}) {
  const styles: Record<typeof tone, string> = {
    neutral: 'border-slate-800 bg-slate-900/80 text-slate-100',
    cyan: 'border-cyan-500/30 bg-cyan-950/50 text-cyan-200',
    orange: 'border-orange-500/35 bg-orange-950/50 text-orange-200',
    red: 'border-red-500/45 bg-red-950/60 text-red-200',
    amber: 'border-amber-500/35 bg-amber-950/50 text-amber-200',
  };

  return (
    <div className={`rounded-lg border px-2.5 py-1 tabular-nums ${styles[tone]}`}>
      <p className="text-[10px] leading-none text-slate-400">{label}</p>
      <p className="mt-0.5 flex items-center gap-1 text-xs font-bold">
        {tone === 'red' && <ShieldAlert className="h-3 w-3 text-red-400" aria-hidden="true" />}
        {tone === 'orange' && (
          <AlertTriangle className="h-3 w-3 text-orange-400" aria-hidden="true" />
        )}
        <span>{value}</span>
      </p>
    </div>
  );
}

function CompactKpi({
  label,
  value,
  accent = 'text-slate-100',
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className=" truncate rounded bg-slate-900/80 px-1.5 py-0.5 text-center">
      <span className="block truncate text-[9px] text-slate-400">{label}</span>
      <span className={`font-bold ${accent}`}>{value}</span>
    </div>
  );
}
