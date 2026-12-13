'use client';

import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Footprints,
  Loader2,
  MapPin,
  Mountain,
  Navigation,
  Printer,
  Waves,
  X,
} from 'lucide-react';
import { SAFE_ZONE_LABELS, WALKING_SPEED_KMH } from '@/config/evacuation';
import { RainSemaphoreCard } from './RainSemaphoreCard';
import type { EvacuationPlanResult, SchoolProperties } from '@/types/gis';
import type { RainSummary } from '@/types/weather';
import { buildGoogleMapsWalkingUrl } from '@/utils/googleMapsUrl';

interface SchoolInspectorProps {
  school: SchoolProperties | null;
  featuredCriticalSchools: readonly SchoolProperties[];
  rain: RainSummary | null;
  weatherLoading: boolean;
  evacuationPlan: EvacuationPlanResult | null;
  routingLoading: boolean;
  onSelectSchool: (school: SchoolProperties) => void;
  onCloseSchool: () => void;
  onCalculateRoute: (school: SchoolProperties) => void;
  onPrintSheet: () => void;
}

const EXPOSURE_HEADER_STYLE: Record<
  SchoolProperties['exposicion'],
  { label: string; cls: string }
> = {
  muy_alto: {
    label: 'Riesgo Muy Alto (≤ 100 m)',
    cls: 'border-red-500/50 bg-red-950/85 text-red-200',
  },
  alto: {
    label: 'Riesgo Alto (101–250 m)',
    cls: 'border-orange-500/50 bg-orange-950/85 text-orange-200',
  },
  medio: {
    label: 'Exposición Media (251–500 m)',
    cls: 'border-amber-500/50 bg-amber-950/85 text-amber-200',
  },
  bajo: {
    label: 'Exposición Baja (> 500 m)',
    cls: 'border-emerald-500/45 bg-emerald-950/80 text-emerald-200',
  },
};

export function SchoolInspector({
  school,
  featuredCriticalSchools,
  rain,
  weatherLoading,
  evacuationPlan,
  routingLoading,
  onSelectSchool,
  onCloseSchool,
  onCalculateRoute,
  onPrintSheet,
}: SchoolInspectorProps) {
  const prefersReducedMotion = useReducedMotion();

  if (!school) {
    return (
      <aside
        aria-label="Panel de inspección y casos críticos sugeridos"
        className="no-print pointer-events-auto fixed top-24 right-3 z-20 hidden w-88 flex-col gap-2.5 rounded-2xl border border-slate-700/70 bg-slate-950/90 p-3.5 text-slate-100 shadow-2xl backdrop-blur-md lg:flex 2xl:top-16"
      >
        <div className="flex items-center gap-2">
          <Navigation className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <h2 className="text-xs font-bold tracking-wide uppercase">Motor de Evacuación Segura</h2>
        </div>
        <p className="text-xs leading-relaxed text-slate-300">
          Seleccione un local educativo en el mapa o en el buscador para consultar su semáforo
          hidrometeorológico y calcular la ruta peatonal hacia una zona segura (retiro{' '}
          <strong>≥250 m</strong> del cauce y ganancia de cota <strong>≥+5 m</strong>).
        </p>

        {featuredCriticalSchools.length > 0 && (
          <div className="mt-1 space-y-1.5">
            <p className="text-[11px] font-semibold text-cyan-300">
              Casos críticos de prueba rápida (≤ 100 m del cauce):
            </p>
            <div className="space-y-1.5">
              {featuredCriticalSchools.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSchool(item)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-left transition hover:border-cyan-500/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-100">
                      {item.name || `Local Educativo #${item.id}`}
                    </p>
                    <p className="truncate text-[10px] text-slate-400">
                      {item.nivel} · {item.adm3_name} ({item.adm2_name})
                    </p>
                  </div>
                  <span className="shrink-0 rounded border border-red-500/40 bg-red-950/80 px-1.5 py-0.5 text-[10px] font-bold text-red-200 tabular-nums">
                    {item.dist_rio_m} m
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>
    );
  }

  const expBadge = EXPOSURE_HEADER_STYLE[school.exposicion];
  const speedKmh = WALKING_SPEED_KMH[school.nivel] ?? WALKING_SPEED_KMH.Otro;
  const hasCandidate = evacuationPlan && evacuationPlan.status !== 'no_candidates';
  const googleMapsUrl = hasCandidate
    ? buildGoogleMapsWalkingUrl(
        { lat: school.lat, lon: school.lon },
        { lat: evacuationPlan.best.zone.lat, lon: evacuationPlan.best.zone.lon },
      )
    : null;

  return (
    <motion.aside
      aria-label="Ficha operativa del colegio seleccionado"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="no-print pointer-events-auto fixed right-2 bottom-2 left-2 z-30 flex max-h-[64vh] flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-950/94 text-slate-100 shadow-2xl backdrop-blur-md md:top-24 md:right-3 md:bottom-auto md:left-auto md:max-h-[calc(100vh-108px)] md:w-92 2xl:top-16"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-slate-800 px-3.5 py-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200">
              {school.nivel}
            </span>
            <span
              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${expBadge.cls}`}
            >
              {expBadge.label}
            </span>
          </div>
          <h2 className="mt-1 line-clamp-2 text-sm font-bold text-white">
            {school.name || `Local Educativo #${school.id}`}
          </h2>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
            <MapPin className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="truncate">
              {school.adm3_name} · {school.adm2_name} (ID: {school.id})
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onCloseSchool}
          aria-label="Cerrar inspector de colegio"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
        {/* Topographic & Fluvial Metrics */}
        <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2">
            <p className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
              <Waves className="h-3 w-3 text-cyan-400" aria-hidden="true" />
              Al cauce
            </p>
            <p className="mt-0.5 text-xs font-extrabold text-white">{school.dist_rio_m} m</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2">
            <p className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
              <Mountain className="h-3 w-3 text-emerald-400" aria-hidden="true" />
              Cota DEM
            </p>
            <p className="mt-0.5 text-xs font-extrabold text-white">{school.cota_m} m</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-2">
            <p className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
              <Footprints className="h-3 w-3 text-amber-400" aria-hidden="true" />
              Paso grupo
            </p>
            <p className="mt-0.5 text-xs font-extrabold text-white">{speedKmh} km/h</p>
          </div>
        </div>

        {/* F3: Weather & Rain Semaphore */}
        <RainSemaphoreCard
          districtName={school.adm3_name}
          exposicion={school.exposicion}
          rain={rain}
          loading={weatherLoading}
        />

        {/* F2: Calculate Safe Evacuation Route Button */}
        <button
          type="button"
          disabled={routingLoading}
          onClick={() => onCalculateRoute(school)}
          data-testid="calculate-route-btn"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/15 transition hover:bg-cyan-400 disabled:cursor-wait disabled:opacity-70"
        >
          {routingLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Calculando zona segura y cruce fluvial...</span>
            </>
          ) : (
            <>
              <Navigation className="h-4 w-4" aria-hidden="true" />
              <span>Calcular ruta de evacuación</span>
            </>
          )}
        </button>

        {/* Evacuation Result */}
        <div aria-live="polite">
          {evacuationPlan?.status === 'no_candidates' && (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/50 bg-amber-950/75 p-3 text-xs text-amber-100"
            >
              <p className="flex items-center gap-1.5 font-bold text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                Sin zona segura registrada en ≤ 3 km
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-amber-100/90">
                Ningún punto mapeado dentro de 3 km cumple simultáneamente retiro ≥250 m del cauce y
                ganancia de altura ≥+5 m. Dirija la evacuación preventiva hacia la ladera alta
                estable más cercana en la misma margen del río y coordine con COER/UGEL.
              </p>
            </div>
          )}

          {hasCandidate && (
            <section
              aria-label="Resultado de zona segura y ruta recomendada"
              className="space-y-2.5 rounded-xl border border-emerald-500/35 bg-slate-900/90 p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wide text-emerald-300 uppercase">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Zona Segura Asignada (3 Reglas)
                  </span>
                  <h3 className="mt-0.5 text-xs font-bold text-white">
                    {evacuationPlan.best.zone.name}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    {SAFE_ZONE_LABELS[evacuationPlan.best.zone.category]}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg border border-emerald-500/40 bg-emerald-950/80 px-2 py-1 text-xs font-extrabold text-emerald-200 tabular-nums">
                  {evacuationPlan.walkMinutes} min
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
                <div className="rounded-lg bg-slate-950/80 px-2 py-1.5">
                  <p className="text-[10px] text-slate-400">Distancia</p>
                  <p className="text-xs font-bold text-white">
                    {Math.round(evacuationPlan.best.route.distanceM)} m
                  </p>
                </div>
                <div className="rounded-lg bg-slate-950/80 px-2 py-1.5">
                  <p className="text-[10px] text-slate-400">Ganancia cota</p>
                  <p className="flex items-center justify-center gap-0.5 text-xs font-bold text-emerald-300">
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />+
                    {evacuationPlan.elevationGainM} m
                  </p>
                </div>
                <div className="rounded-lg bg-slate-950/80 px-2 py-1.5">
                  <p className="text-[10px] text-slate-400">Retiro cauce</p>
                  <p className="text-xs font-bold text-cyan-200">
                    {evacuationPlan.best.zone.dist_rio_m} m
                  </p>
                </div>
              </div>

              {/* Rule #5: Honest Route Provider & River Crossing Alerts */}
              {evacuationPlan.best.route.provider === 'straight' ? (
                <div
                  role="alert"
                  className="rounded-lg border border-amber-500/50 bg-amber-950/80 px-2.5 py-2 text-[11px] text-amber-100"
                >
                  <strong className="font-bold text-amber-300">
                    Ruta referencial (zona sin red vial mapeada):
                  </strong>{' '}
                  trazo geodésico directo por ausencia de caminos peatonales en OpenStreetMap.
                  Valide el sendero físico en campo.
                </div>
              ) : (
                <p className="text-[10px] text-slate-400">
                  Trazado peatonal sobre red vial OpenStreetMap (
                  {evacuationPlan.best.route.provider === 'ors'
                    ? 'HeiGIT OpenRouteService'
                    : 'FOSSGIS routed-foot'}
                  ).
                </p>
              )}

              {(evacuationPlan.status === 'only_with_river_crossing' ||
                evacuationPlan.best.crossesRiver) && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-rose-500/60 bg-rose-950/85 px-2.5 py-2 text-[11px] text-rose-100"
                >
                  <AlertOctagon
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-400"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-bold text-rose-200">
                      Aviso crítico de cruce de cauce:
                    </strong>{' '}
                    todos los candidatos cercanos intersectan un río o quebrada. Use esta ruta solo
                    si existe puente peatonal seguro sin desborde; jamás cruce agua en movimiento.
                  </span>
                </div>
              )}

              {/* Action Buttons: Print A4 Sheet + Google Maps */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={onPrintSheet}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-[11px] font-semibold text-slate-100 transition hover:border-cyan-400 hover:text-cyan-200"
                >
                  <Printer className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                  Imprimir ficha A4
                </button>
                {googleMapsUrl && (
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-[11px] font-semibold text-slate-100 transition hover:border-emerald-400 hover:text-emerald-200"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    Google Maps
                  </a>
                )}
              </div>
            </section>
          )}
        </div>

        {/* Allow printing diagnostic sheet even before route calculation */}
        {!hasCandidate && (
          <button
            type="button"
            onClick={onPrintSheet}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-[11px] font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
          >
            <Printer className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            Imprimir ficha diagnóstica A4
          </button>
        )}
      </div>
    </motion.aside>
  );
}
