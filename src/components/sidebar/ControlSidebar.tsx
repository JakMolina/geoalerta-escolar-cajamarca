'use client';

import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Filter,
  Search,
  SlidersHorizontal,
  Waves,
  X,
} from 'lucide-react';
import {
  extractGeoHierarchy,
  filterSchools,
  simulateFloodImpact,
} from '@/services/floodSimulator';
import type {
  DistrictProperties,
  FloodBufferThresholdM,
  SchoolLevel,
  SchoolProperties,
} from '@/types/gis';

interface ControlSidebarProps {
  schools: readonly SchoolProperties[];
  districts: readonly DistrictProperties[];
  floodThresholdM: FloodBufferThresholdM;
  selectedSchoolId: string | null;
  onChangeThreshold: (thresholdM: FloodBufferThresholdM) => void;
  onSelectSchool: (school: SchoolProperties) => void;
}

const THRESHOLD_STEPS: readonly FloodBufferThresholdM[] = [100, 250, 500];

const QUICK_ZONES: readonly { label: string; query: string }[] = [
  { label: 'Jaén', query: 'Jaen' },
  { label: 'Chilete', query: 'Chilete' },
  { label: 'Llacanora', query: 'Llacanora' },
  { label: 'Pomahuaca', query: 'Pomahuaca' },
];

const EXPOSURE_BADGE: Record<SchoolProperties['exposicion'], { label: string; cls: string }> = {
  muy_alto: { label: 'Muy Alto ≤100m', cls: 'bg-red-950/90 text-red-200 border-red-500/50' },
  alto: { label: 'Alto ≤250m', cls: 'bg-orange-950/90 text-orange-200 border-orange-500/50' },
  medio: { label: 'Medio ≤500m', cls: 'bg-amber-950/90 text-amber-200 border-amber-500/50' },
  bajo: { label: 'Bajo >500m', cls: 'bg-emerald-950/80 text-emerald-200 border-emerald-500/40' },
};

export function ControlSidebar({
  schools,
  districts,
  floodThresholdM,
  selectedSchoolId,
  onChangeThreshold,
  onSelectSchool,
}: ControlSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [provinceCode, setProvinceCode] = useState('');
  const [districtCode, setDistrictCode] = useState('');
  const [level, setLevel] = useState<SchoolLevel | 'ALL'>('ALL');
  const [onlyExposed, setOnlyExposed] = useState(true);

  const { provinces, districtOptions } = useMemo(
    () => extractGeoHierarchy(districts),
    [districts],
  );

  const visibleDistrictOptions = useMemo(
    () =>
      provinceCode
        ? districtOptions.filter((d) => d.provinceCode === provinceCode)
        : districtOptions,
    [districtOptions, provinceCode],
  );

  const simulation = useMemo(
    () =>
      simulateFloodImpact(schools, floodThresholdM, {
        provinceCode,
        districtCode,
        level,
      }),
    [schools, floodThresholdM, provinceCode, districtCode, level],
  );

  const matchingSchools = useMemo(() => {
    const matches = filterSchools(schools, {
      searchQuery,
      provinceCode,
      districtCode,
      level,
      onlyExposedAtThreshold: onlyExposed,
      floodThresholdM,
    });
    return [...matches].sort((a, b) => a.dist_rio_m - b.dist_rio_m).slice(0, 10);
  }, [schools, searchQuery, provinceCode, districtCode, level, onlyExposed, floodThresholdM]);

  const sliderIndex = THRESHOLD_STEPS.indexOf(floodThresholdM);

  const resetFilters = () => {
    setSearchQuery('');
    setProvinceCode('');
    setDistrictCode('');
    setLevel('ALL');
    setOnlyExposed(true);
  };

  return (
    <aside
      aria-label="Simulador de crecida fluvial y buscador de colegios"
      className="no-print pointer-events-auto fixed top-[84px] right-2 left-2 z-20 flex max-h-[calc(100vh-96px)] flex-col rounded-2xl border border-slate-700/70 bg-slate-950/90 shadow-2xl backdrop-blur-md sm:top-[88px] md:top-16 md:right-auto md:left-3 md:w-84 xl:top-16"
    >
      {/* Mobile Accordion Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <span className="text-xs font-bold tracking-wide text-slate-100 uppercase">
            Simulador & Búsqueda SIG
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-200 md:hidden"
        >
          <span>{mobileOpen ? 'Ocultar' : 'Abrir'}</span>
          {mobileOpen ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      <div
        className={`${
          mobileOpen ? 'flex' : 'hidden'
        } flex-1 flex-col gap-3 overflow-y-auto p-3.5 md:flex`}
      >
        {/* F4: Flood Buffer Simulator */}
        <section
          aria-label="Simulador de umbral de inundación fluvial"
          className="rounded-xl border border-cyan-500/25 bg-slate-900/80 p-3"
        >
          <div className="flex items-center justify-between">
            <label
              htmlFor="flood-threshold-slider"
              className="flex items-center gap-1.5 text-xs font-semibold text-cyan-200"
            >
              <Waves className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              Faja de crecida simulada
            </label>
            <span className="rounded-full border border-cyan-400/50 bg-cyan-950 px-2 py-0.5 text-xs font-bold text-cyan-200 tabular-nums">
              ≤ {floodThresholdM} m
            </span>
          </div>

          <input
            id="flood-threshold-slider"
            type="range"
            min={0}
            max={2}
            step={1}
            value={sliderIndex === -1 ? 1 : sliderIndex}
            onChange={(e) => {
              const next = THRESHOLD_STEPS[Number(e.target.value)] ?? 250;
              onChangeThreshold(next);
            }}
            aria-valuetext={`${floodThresholdM} metros del cauce`}
            className="mt-2.5 h-2 w-full cursor-pointer accent-cyan-400"
          />

          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {THRESHOLD_STEPS.map((step) => {
              const active = floodThresholdM === step;
              return (
                <button
                  key={step}
                  type="button"
                  onClick={() => onChangeThreshold(step)}
                  aria-pressed={active}
                  className={`rounded-lg border py-1 text-[11px] font-semibold transition tabular-nums ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                      : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {step} m
                </button>
              );
            })}
          </div>

          {/* Live Simulated Counters (AC2: <300ms pure memory filter) */}
          <div
            aria-live="polite"
            className="mt-3 grid grid-cols-2 gap-2 text-center tabular-nums"
          >
            <div className="rounded-lg border border-orange-500/30 bg-slate-950/80 p-2">
              <p className="text-[10px] text-slate-400">Colegios expuestos</p>
              <p
                data-testid="sim-affected-schools"
                className="mt-0.5 text-base font-extrabold text-orange-300"
              >
                {simulation.affectedSchools.toLocaleString('es-PE')}
              </p>
              <p className="text-[9px] text-slate-500">
                de {simulation.totalInScope.toLocaleString('es-PE')} en filtro
              </p>
            </div>
            <div className="rounded-lg border border-rose-500/30 bg-slate-950/80 p-2">
              <p className="text-[10px] text-slate-400">Nivel Inicial expuesto</p>
              <p
                data-testid="sim-affected-inicial"
                className="mt-0.5 text-base font-extrabold text-rose-300"
              >
                {simulation.affectedInicial.toLocaleString('es-PE')}
              </p>
              <p className="text-[9px] text-slate-500">Prioridad evacuación (2.5 km/h)</p>
            </div>
          </div>

          <div className="mt-2 rounded-lg border border-amber-500/20 bg-amber-950/30 px-2.5 py-1.5 text-[10px] text-amber-200/90">
            <span className="font-bold tabular-nums">
              {simulation.rp100ChildrenRegional.toLocaleString('es-PE')} menores (&lt;15 años)
            </span>{' '}
            expuestos en RP100 regional (HeiGIT). Padrón MINEDU sin matrícula individual.
          </div>
        </section>

        {/* Search & Filters */}
        <section aria-label="Búsqueda y filtros territoriales" className="space-y-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar colegio, distrito o código..."
              aria-label="Buscar colegio por nombre, distrito o código"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pr-8 pl-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute top-2 right-2 rounded p-0.5 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Quick Critical Zone Chips */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[10px] text-slate-400">Zonas críticas:</span>
            {QUICK_ZONES.map((z) => (
              <button
                key={z.label}
                type="button"
                onClick={() => {
                  setProvinceCode('');
                  setDistrictCode('');
                  setSearchQuery(z.query);
                }}
                className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-300 transition hover:border-cyan-400 hover:text-cyan-200"
              >
                {z.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label="Filtrar por provincia"
              value={provinceCode}
              onChange={(e) => {
                setProvinceCode(e.target.value);
                setDistrictCode('');
              }}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="">Todas las provincias (13)</option>
              {provinces.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por distrito"
              value={districtCode}
              onChange={(e) => setDistrictCode(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="">Todos los distritos ({visibleDistrictOptions.length})</option>
              {visibleDistrictOptions.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-2">
            <select
              aria-label="Filtrar por nivel educativo"
              value={level}
              onChange={(e) => setLevel(e.target.value as SchoolLevel | 'ALL')}
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="ALL">Todos los niveles</option>
              <option value="Inicial">Inicial</option>
              <option value="Primaria">Primaria</option>
              <option value="Secundaria">Secundaria</option>
            </select>

            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-300">
              <input
                type="checkbox"
                checked={onlyExposed}
                onChange={(e) => setOnlyExposed(e.target.checked)}
                className="rounded accent-cyan-400"
              />
              <span>Solo ≤{floodThresholdM}m</span>
            </label>
          </div>

          {(searchQuery || provinceCode || districtCode || level !== 'ALL' || !onlyExposed) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:underline"
            >
              <Filter className="h-3 w-3" aria-hidden="true" />
              Restablecer filtros
            </button>
          )}
        </section>

        {/* Matching Schools List */}
        <section aria-label="Colegios prioritarios encontrados" className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-semibold text-slate-200">
              Locales priorizados (más cercanos al cauce)
            </span>
            <span>Top {matchingSchools.length}</span>
          </div>

          {matchingSchools.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-800 p-3 text-center text-xs text-slate-400">
              Sin colegios que coincidan con el filtro actual.
            </p>
          ) : (
            <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {matchingSchools.map((s) => {
                const badge = EXPOSURE_BADGE[s.exposicion];
                const isSelected = selectedSchoolId === s.id;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSchool(s);
                        setMobileOpen(false);
                      }}
                      className={`w-full rounded-lg border p-2 text-left transition focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                        isSelected
                          ? 'border-cyan-400 bg-cyan-950/60'
                          : 'border-slate-800 bg-slate-900/75 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <span className="line-clamp-1 text-xs font-semibold text-slate-100">
                          {s.name || `Local Educativo #${s.id}`}
                        </span>
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-semibold tabular-nums ${badge.cls}`}
                        >
                          {s.dist_rio_m} m
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {s.nivel} · {s.adm3_name} ({s.adm2_name}) · {s.cota_m} m s.n.m.
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Dynamic District Ranking (F4) */}
        <section aria-label="Ranking dinámico de distritos afectados" className="space-y-1.5">
          <h2 className="text-[11px] font-semibold text-slate-200">
            Ranking distrital (≤ {floodThresholdM} m)
          </h2>
          <ul className="space-y-1.5">
            {simulation.topDistricts.slice(0, 5).map((d) => (
              <li key={d.adm3_pcode}>
                <button
                  type="button"
                  onClick={() => setDistrictCode(d.adm3_pcode)}
                  className="w-full rounded-lg border border-slate-800/90 bg-slate-900/60 px-2.5 py-1.5 text-left transition hover:border-cyan-500/40"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="truncate font-medium text-slate-200">
                      {d.adm3_name}{' '}
                      <span className="text-[10px] text-slate-400">({d.adm2_name})</span>
                    </span>
                    <span className="font-bold text-orange-300 tabular-nums">
                      {d.exposedSchools} II.EE. ({d.exposureRatioPct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-orange-500 to-red-500"
                      style={{ width: `${Math.min(100, d.exposureRatioPct)}%` }}
                    />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </aside>
  );
}
