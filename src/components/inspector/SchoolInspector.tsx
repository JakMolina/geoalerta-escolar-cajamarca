'use client';

import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Printer,
  X,
} from 'lucide-react';
import { SAFE_ZONE_LABELS, WALKING_SPEED_KMH } from '@/config/evacuation';
import { walkMinutes as computeWalkMinutes } from '@/services/evacuationEngine';
import { RainSemaphoreCard } from './RainSemaphoreCard';
import type { EvaluatedCandidate, EvacuationPlanResult, SchoolProperties } from '@/types/gis';
import type { RainSummary } from '@/types/weather';
import { buildGoogleMapsWalkingUrl } from '@/utils/googleMapsUrl';

interface SchoolInspectorProps {
  school: SchoolProperties | null;
  featuredCriticalSchools?: readonly SchoolProperties[];
  rain: RainSummary | null;
  weatherLoading: boolean;
  evacuationPlan: EvacuationPlanResult | null;
  selectedCandidateIndex?: number;
  routingLoading: boolean;
  onSelectSchool: (school: SchoolProperties) => void;
  onSelectCandidateIndex?: (index: number) => void;
  onCloseSchool: () => void;
  onCalculateRoute: (school: SchoolProperties) => void;
  onPrintSheet: () => void;
}

const EXPOSURE_PILL: Record<
  SchoolProperties['exposicion'],
  { label: string; dot: string; cls: string }
> = {
  muy_alto: {
    label: 'Muy Alto · ≤100 m',
    dot: 'bg-rose-500',
    cls: 'border-rose-500/30 bg-rose-500/10 text-rose-200',
  },
  alto: {
    label: 'Alto · 101–250 m',
    dot: 'bg-orange-400',
    cls: 'border-orange-400/30 bg-orange-400/10 text-orange-200',
  },
  medio: {
    label: 'Medio · 251–500 m',
    dot: 'bg-amber-400',
    cls: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  },
  bajo: {
    label: 'Bajo · >500 m',
    dot: 'bg-slate-400',
    cls: 'border-white/15 bg-white/[0.05] text-zinc-300',
  },
};

export function SchoolInspector({
  school,
  rain,
  weatherLoading,
  evacuationPlan,
  selectedCandidateIndex = 0,
  routingLoading,
  onSelectCandidateIndex,
  onCloseSchool,
  onCalculateRoute,
  onPrintSheet,
}: SchoolInspectorProps) {
  const prefersReducedMotion = useReducedMotion();

  // Hidden completely when no school is selected -> maximizes open map viewport
  if (!school) {
    return null;
  }

  const expBadge = EXPOSURE_PILL[school.exposicion];
  const speedKmh = WALKING_SPEED_KMH[school.nivel] ?? WALKING_SPEED_KMH.Otro;
  const hasCandidate = evacuationPlan !== null && evacuationPlan.status !== 'no_candidates';

  const alternatives: readonly EvaluatedCandidate[] = hasCandidate
    ? evacuationPlan.evaluated.length > 0
      ? evacuationPlan.evaluated
      : [evacuationPlan.best]
    : [];

  const activeCandidate: EvaluatedCandidate | null = hasCandidate
    ? (alternatives[selectedCandidateIndex] ?? evacuationPlan.best)
    : null;

  const activeGainM = activeCandidate ? Math.round(activeCandidate.zone.cota_m - school.cota_m) : 0;
  const activeWalkMin = activeCandidate
    ? computeWalkMinutes(activeCandidate.route.distanceM, school.nivel)
    : 0;
  const slopePct =
    activeCandidate && activeCandidate.route.distanceM > 0
      ? ((activeGainM / activeCandidate.route.distanceM) * 100).toFixed(1)
      : '0.0';

  const googleMapsUrl = activeCandidate
    ? buildGoogleMapsWalkingUrl(
        { lat: school.lat, lon: school.lon },
        { lat: activeCandidate.zone.lat, lon: activeCandidate.zone.lon },
      )
    : null;

  return (
    <motion.aside
      aria-label="Ficha operativa del colegio seleccionado"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="no-print glass-island pointer-events-auto fixed right-2.5 bottom-2.5 left-2.5 z-30 flex max-h-[64vh] flex-col overflow-hidden rounded-2xl text-zinc-100 md:top-[76px] md:right-3.5 md:bottom-auto md:left-auto md:max-h-[calc(100vh-92px)] md:w-[360px]"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-white/[0.07] px-4 py-3.5">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
            Detalle de establecimiento
          </p>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-zinc-200">
              {school.nivel}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-medium ${expBadge.cls}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${expBadge.dot}`} aria-hidden="true" />
              {expBadge.label}
            </span>
          </div>

          <h2 className="mt-1.5 line-clamp-2 text-sm font-semibold tracking-tight text-white">
            {school.name || `Local Educativo #${school.id}`}
          </h2>

          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-400">
            <MapPin className="h-3 w-3 shrink-0 text-zinc-500" aria-hidden="true" />
            <span className="truncate">
              {school.adm3_name} · {school.adm2_name} ({school.id})
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onCloseSchool}
          aria-label="Cerrar inspector de colegio"
          className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/[0.07] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body with ultra-thin dark scrollbar */}
      <div className="dark-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
        {/* Compact 3-Column Metrics */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="glass-subcard rounded-xl px-2 py-2">
            <p className="text-[10px] text-zinc-400">Al cauce</p>
            <p className="font-mono-num mt-0.5 text-xs font-semibold text-white">
              {school.dist_rio_m} m
            </p>
          </div>
          <div className="glass-subcard rounded-xl px-2 py-2">
            <p className="text-[10px] text-zinc-400">Cota DEM</p>
            <p className="font-mono-num mt-0.5 text-xs font-semibold text-white">
              {school.cota_m} m
            </p>
          </div>
          <div className="glass-subcard rounded-xl px-2 py-2">
            <p className="text-[10px] text-zinc-400">Paso grupo</p>
            <p className="font-mono-num mt-0.5 text-xs font-semibold text-white">{speedKmh} km/h</p>
          </div>
        </div>

        {/* Weather & Heuristic Semaphore */}
        <RainSemaphoreCard
          districtName={school.adm3_name}
          exposicion={school.exposicion}
          rain={rain}
          loading={weatherLoading}
        />

        {/* Primary Action CTA (Single focal Mineral Sky button) */}
        <button
          type="button"
          disabled={routingLoading}
          onClick={() => onCalculateRoute(school)}
          data-testid="calculate-route-btn"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-400 px-4 py-2.5 text-xs font-semibold text-zinc-950 shadow-sm transition hover:bg-sky-300 disabled:cursor-wait disabled:opacity-70"
        >
          {routingLoading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Calculando zona segura y cruce fluvial...</span>
            </>
          ) : (
            <>
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Calcular ruta de evacuación</span>
            </>
          )}
        </button>

        {/* Evacuation Output */}
        <div aria-live="polite">
          {evacuationPlan?.status === 'no_candidates' && (
            <div
              role="alert"
              className="rounded-xl border border-amber-400/35 bg-amber-400/[0.08] p-3.5 text-xs text-zinc-200"
            >
              <p className="flex items-center gap-1.5 font-semibold text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                Sin zona segura registrada en ≤ 3 km
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-300">
                Ningún punto mapeado dentro de 3 km cumple simultáneamente retiro ≥250 m del cauce y
                ganancia ≥+5 m. Evacúe hacia la ladera alta estable más cercana en la misma margen y
                coordine con COER/UGEL.
              </p>
            </div>
          )}

          {hasCandidate && activeCandidate && (
            <section
              aria-label="Resultado de zona segura y ruta recomendada"
              className="space-y-3 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.05] p-3.5"
            >
              {/* Optional Alternative Switcher when multiple candidates were evaluated */}
              {alternatives.length > 1 && onSelectCandidateIndex && (
                <div className="flex flex-wrap items-center gap-1 border-b border-white/[0.06] pb-2">
                  <span className="mr-1 text-[10px] text-zinc-400">Opciones:</span>
                  {alternatives.map((cand, idx) => {
                    const isCurrent = idx === selectedCandidateIndex;
                    return (
                      <button
                        key={cand.zone.id}
                        type="button"
                        onClick={() => onSelectCandidateIndex(idx)}
                        className={`font-mono-num rounded-md border px-2 py-0.5 text-[10px] font-medium transition ${
                          isCurrent
                            ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200'
                            : 'border-white/10 bg-black/25 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        #{idx + 1} {!cand.crossesRiver ? '★' : '⚠'}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wide text-emerald-300 uppercase">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Zona Segura Asignada
                  </span>
                  <h3 className="mt-0.5 truncate text-xs font-semibold text-white">
                    {activeCandidate.zone.name}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    {SAFE_ZONE_LABELS[activeCandidate.zone.category]}
                  </p>
                </div>
                <span className="font-mono-num shrink-0 rounded-lg border border-emerald-400/35 bg-emerald-400/12 px-2.5 py-1 text-xs font-semibold text-emerald-200">
                  {activeWalkMin} min
                </span>
              </div>

              {/* 3-Column Route Metrics */}
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-lg border border-white/[0.05] bg-black/30 px-2 py-1.5">
                  <p className="text-[10px] text-zinc-400">Distancia</p>
                  <p className="font-mono-num mt-0.5 text-xs font-semibold text-white">
                    {Math.round(activeCandidate.route.distanceM)} m
                  </p>
                </div>
                <div className="rounded-lg border border-white/[0.05] bg-black/30 px-2 py-1.5">
                  <p className="text-[10px] text-zinc-400">Ganancia</p>
                  <p className="font-mono-num mt-0.5 flex items-center justify-center gap-0.5 text-xs font-semibold text-emerald-300">
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />+{activeGainM} m
                  </p>
                </div>
                <div className="rounded-lg border border-white/[0.05] bg-black/30 px-2 py-1.5">
                  <p className="text-[10px] text-zinc-400">Retiro cauce</p>
                  <p className="font-mono-num mt-0.5 text-xs font-semibold text-zinc-100">
                    {activeCandidate.zone.dist_rio_m} m
                  </p>
                </div>
              </div>

              {/* Topographic Ascent Mini-Profile SVG */}
              <div className="rounded-lg border border-white/[0.05] bg-black/25 px-2.5 py-2">
                <div className="font-mono-num flex items-center justify-between text-[10px] text-zinc-400">
                  <span>Origen {school.cota_m} m</span>
                  <span className="text-emerald-300">Pendiente +{slopePct}%</span>
                  <span>Seguro {activeCandidate.zone.cota_m} m</span>
                </div>
                <svg
                  viewBox="0 0 220 26"
                  className="mt-1 h-5 w-full overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="elevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34d399" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#34d399" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <path d="M 6 22 C 70 21, 145 7, 214 5 L 214 24 L 6 24 Z" fill="url(#elevGrad)" />
                  <path
                    d="M 6 22 C 70 21, 145 7, 214 5"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                  <circle cx="6" cy="22" r="2.5" fill="#f43f5e" />
                  <circle cx="214" cy="5" r="2.8" fill="#34d399" />
                </svg>
              </div>

              {/* Safety Honesty Alerts (Rule #5) */}
              {activeCandidate.route.provider === 'straight' ? (
                <div
                  role="alert"
                  className="rounded-lg border border-amber-400/35 bg-amber-400/[0.08] px-2.5 py-2 text-[11px] text-zinc-200"
                >
                  <strong className="font-semibold text-amber-200">
                    Ruta referencial (zona sin red vial mapeada):
                  </strong>{' '}
                  trazo directo por vacío vial en OpenStreetMap. Valide el sendero físico en campo.
                </div>
              ) : (
                <p className="text-[10px] text-zinc-400">
                  Red vial peatonal OpenStreetMap (
                  {activeCandidate.route.provider === 'ors'
                    ? 'HeiGIT OpenRouteService'
                    : 'FOSSGIS routed-foot'}
                  ).
                </p>
              )}

              {(evacuationPlan.status === 'only_with_river_crossing' ||
                activeCandidate.crossesRiver) && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-2 text-[11px] text-rose-100"
                >
                  <AlertOctagon
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-400"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold text-rose-200">
                      Aviso crítico de cruce de cauce:
                    </strong>{' '}
                    el trazado intersecta un río o quebrada. Úselo solo si existe puente peatonal
                    seguro sin desborde; jamás cruce agua en movimiento.
                  </span>
                </div>
              )}

              {/* Secondary Side-by-Side Actions */}
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onPrintSheet}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2 text-[11px] font-medium text-zinc-200 transition hover:bg-white/[0.09] hover:text-white"
                >
                  <Printer className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                  Imprimir ficha A4
                </button>
                {googleMapsUrl && (
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2 text-[11px] font-medium text-zinc-200 transition hover:bg-white/[0.09] hover:text-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    Google Maps
                  </a>
                )}
              </div>
            </section>
          )}
        </div>

        {!hasCandidate && (
          <button
            type="button"
            onClick={onPrintSheet}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[11px] font-medium text-zinc-300 transition hover:bg-white/[0.07] hover:text-white"
          >
            <Printer className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            Imprimir ficha diagnóstica A4
          </button>
        )}
      </div>
    </motion.aside>
  );
}
