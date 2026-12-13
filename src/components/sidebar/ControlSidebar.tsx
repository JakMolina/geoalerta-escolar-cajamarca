'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  ListFilter,
  RotateCcw,
  Search,
  Waves,
  X,
} from 'lucide-react';
import { extractGeoHierarchy, filterSchools, simulateFloodImpact } from '@/services/floodSimulator';
import type {
  DistrictProperties,
  FloodBufferThresholdM,
  SchoolLevel,
  SchoolProperties,
} from '@/types/gis';

interface ControlSidebarProps {
  schools: readonly SchoolProperties[];
  districts: readonly DistrictProperties[];
  featuredCriticalSchools?: readonly SchoolProperties[];
  floodThresholdM: FloodBufferThresholdM;
  selectedSchoolId: string | null;
  onChangeThreshold: (thresholdM: FloodBufferThresholdM) => void;
  onSelectSchool: (school: SchoolProperties) => void;
}

type SidebarTabId = 'simulacion' | 'colegios' | 'distritos';

const THRESHOLD_STEPS: readonly FloodBufferThresholdM[] = [100, 250, 500];

const QUICK_ZONES: readonly { label: string; query: string }[] = [
  { label: 'Jaén', query: 'Jaen' },
  { label: 'Chilete', query: 'Chilete' },
  { label: 'Llacanora', query: 'Llacanora' },
  { label: 'Pomahuaca', query: 'Pomahuaca' },
];

const EXPOSURE_DOT: Record<SchoolProperties['exposicion'], string> = {
  muy_alto: 'bg-rose-500',
  alto: 'bg-orange-400',
  medio: 'bg-amber-400',
  bajo: 'bg-slate-400',
};

function exportSchoolsToCsv(rows: readonly SchoolProperties[], thresholdM: number): void {
  if (typeof window === 'undefined' || rows.length === 0) return;
  const header = [
    'id',
    'nombre',
    'nivel',
    'provincia',
    'distrito',
    'distancia_rio_m',
    'exposicion',
    'cota_msnm',
    'lat',
    'lon',
  ].join(',');

  const escapeCsv = (val: string | number) => {
    const text = String(val ?? '').replace(/"/g, '""');
    return `"${text}"`;
  };

  const lines = rows.map((s) =>
    [
      escapeCsv(s.id),
      escapeCsv(s.name || `Local Educativo ${s.id}`),
      escapeCsv(s.nivel),
      escapeCsv(s.adm2_name),
      escapeCsv(s.adm3_name),
      s.dist_rio_m,
      escapeCsv(s.exposicion),
      s.cota_m,
      s.lat,
      s.lon,
    ].join(','),
  );

  const csvContent = `\uFEFF${[header, ...lines].join('\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `geoalerta_colegios_${thresholdM}m.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ControlSidebar({
  schools,
  districts,
  featuredCriticalSchools = [],
  floodThresholdM,
  selectedSchoolId,
  onChangeThreshold,
  onSelectSchool,
}: ControlSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<SidebarTabId>('simulacion');
  const [demoAccordionOpen, setDemoAccordionOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [provinceCode, setProvinceCode] = useState('');
  const [districtCode, setDistrictCode] = useState('');
  const [level, setLevel] = useState<SchoolLevel | 'ALL'>('ALL');
  const [onlyExposed, setOnlyExposed] = useState(true);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Keyboard shortcut `/` to focus Omnibox search cleanly
  useEffect(() => {
    const onKeyDown = (evt: KeyboardEvent) => {
      if (evt.key !== '/' || evt.metaKey || evt.ctrlKey || evt.altKey) return;
      const tag = (evt.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      evt.preventDefault();
      setDesktopCollapsed(false);
      setMobileOpen(true);
      requestAnimationFrame(() => searchInputRef.current?.focus());
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const { provinces, districtOptions } = useMemo(() => extractGeoHierarchy(districts), [districts]);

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

  const filteredAll = useMemo(() => {
    const matches = filterSchools(schools, {
      searchQuery,
      provinceCode,
      districtCode,
      level,
      onlyExposedAtThreshold: onlyExposed,
      floodThresholdM,
    });
    return [...matches].sort((a, b) => a.dist_rio_m - b.dist_rio_m);
  }, [schools, searchQuery, provinceCode, districtCode, level, onlyExposed, floodThresholdM]);

  const matchingSchools = useMemo(() => filteredAll.slice(0, 10), [filteredAll]);

  const sliderIndex = THRESHOLD_STEPS.indexOf(floodThresholdM);
  const hasActiveFilters =
    Boolean(searchQuery) ||
    Boolean(provinceCode) ||
    Boolean(districtCode) ||
    level !== 'ALL' ||
    !onlyExposed;

  const resetFilters = () => {
    setSearchQuery('');
    setProvinceCode('');
    setDistrictCode('');
    setLevel('ALL');
    setOnlyExposed(true);
  };

  if (desktopCollapsed) {
    return (
      <aside
        aria-label="Simulador de crecida fluvial y buscador de colegios"
        className="no-print pointer-events-auto mx-2.5 w-fit md:mx-0 md:ml-3.5"
      >
        <button
          type="button"
          onClick={() => setDesktopCollapsed(false)}
          aria-label="Expandir panel de simulación y búsqueda"
          className="glass-island inline-flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition hover:text-white"
        >
          <Waves className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>Simulador &amp; Búsqueda</span>
          <span className="font-mono-num rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[11px] text-sky-300">
            ≤{floodThresholdM}m · {simulation.affectedSchools.toLocaleString('es-PE')}
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
        </button>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Simulador de crecida fluvial y buscador de colegios"
      className="no-print glass-island pointer-events-auto mx-2.5 flex h-fit max-h-[calc(100vh-156px)] flex-col rounded-2xl md:mx-0 md:ml-3.5 md:w-[340px] md:max-h-[calc(100vh-104px)]"
    >
      {/* Panel Header with Collapse (`«`) and Mobile Toggle */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold tracking-tight text-zinc-100">
            Simulador &amp; Búsqueda SIG
          </span>
          {hasActiveFilters && (
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" title="Filtros activos" />
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setDesktopCollapsed(true)}
            title="Ocultar panel lateral para despejar el mapa"
            aria-label="Colapsar panel lateral"
            className="hidden rounded-lg p-1 text-zinc-400 transition hover:bg-white/[0.06] hover:text-white md:inline-flex"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-200 md:hidden"
          >
            <span>{mobileOpen ? 'Ocultar' : 'Abrir'}</span>
            {mobileOpen ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Body */}
      <div
        className={`${
          mobileOpen ? 'flex' : 'hidden'
        } dark-scrollbar flex-1 flex-col gap-3 overflow-y-auto p-4 md:flex`}
      >
        {/* Persistent Omnibox Search (instant jump to Colegios list on typing) */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-zinc-400"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => {
              const nextVal = e.target.value;
              setSearchQuery(nextVal);
              if (nextVal.trim().length > 0 && activeTab !== 'colegios') {
                setActiveTab('colegios');
              }
            }}
            placeholder="Buscar colegio, distrito o código..."
            aria-label="Buscar colegio por nombre, distrito o código"
            className="w-full rounded-xl border border-white/[0.08] bg-black/30 py-2 pr-8 pl-8.5 text-xs text-zinc-100 placeholder:text-zinc-500 transition focus:border-sky-400/50 focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute top-2 right-2 rounded-md p-0.5 text-zinc-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="font-mono-num pointer-events-none absolute top-2 right-2.5 hidden rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.2 text-[10px] text-zinc-500 sm:inline-block"
            >
              /
            </kbd>
          )}
        </div>

        {/* 3-Tab Segmented Navigation */}
        <div
          role="tablist"
          aria-label="Secciones del panel SIG"
          className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.06] bg-black/35 p-1"
        >
          {(
            [
              { id: 'simulacion', label: 'Simulación', Icon: Waves },
              { id: 'colegios', label: 'Colegios', Icon: ListFilter },
              { id: 'distritos', label: 'Priorización', Icon: BarChart3 },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-medium transition ${
                  active
                    ? 'bg-white/[0.12] text-white shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: SIMULACIÓN (Default, h-fit, clean & uncluttered) */}
        {activeTab === 'simulacion' && (
          <section aria-label="Simulador de umbral de inundación fluvial" className="space-y-3">
            <div className="glass-subcard rounded-xl p-3.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="flood-threshold-slider"
                  className="text-xs font-medium text-zinc-200"
                >
                  Faja de crecida simulada
                </label>
                <span className="font-mono-num rounded-md border border-sky-400/30 bg-sky-400/12 px-2 py-0.5 text-xs font-semibold text-sky-300">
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
                className="mt-3 h-1.5 w-full cursor-pointer accent-sky-400"
              />

              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {THRESHOLD_STEPS.map((step) => {
                  const active = floodThresholdM === step;
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() => onChangeThreshold(step)}
                      aria-pressed={active}
                      className={`font-mono-num rounded-lg border py-1 text-[11px] font-medium transition ${
                        active
                          ? 'border-sky-400/50 bg-sky-400/15 text-sky-200'
                          : 'border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {step} m
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2 Clean Matte KPI Cards */}
            <div aria-live="polite" className="grid grid-cols-2 gap-2.5">
              <div className="glass-subcard rounded-xl p-3">
                <p className="text-[11px] text-zinc-400">Colegios expuestos</p>
                <p
                  data-testid="sim-affected-schools"
                  className="font-mono-num mt-1 text-xl font-semibold tracking-tight text-white"
                >
                  {simulation.affectedSchools.toLocaleString('es-PE')}
                </p>
                <p className="font-mono-num mt-0.5 text-[10px] text-zinc-400">
                  de {simulation.totalInScope.toLocaleString('es-PE')} evaluados
                </p>
              </div>

              <div className="glass-subcard rounded-xl p-3">
                <p className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />
                  Nivel Inicial
                </p>
                <p
                  data-testid="sim-affected-inicial"
                  className="font-mono-num mt-1 text-xl font-semibold tracking-tight text-zinc-100"
                >
                  {simulation.affectedInicial.toLocaleString('es-PE')}
                </p>
                <p className="mt-0.5 text-[10px] text-zinc-400">Marcha 2.5 km/h</p>
              </div>
            </div>

            {/* Sober RP100 Regional Alert Note */}
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2.5 text-[11px] leading-relaxed text-zinc-300">
              <strong className="font-mono-num font-semibold text-amber-200">
                {simulation.rp100ChildrenRegional.toLocaleString('es-PE')} menores (&lt;15 años)
              </strong>{' '}
              expuestos en RP100 regional (HeiGIT).
            </div>

            {/* Discreet Quick Footer Links */}
            <div className="flex items-center justify-between pt-0.5 text-[11px] text-zinc-400">
              <button
                type="button"
                onClick={() => setActiveTab('colegios')}
                className="font-medium text-sky-300 transition hover:text-sky-200"
              >
                Ver Colegios ({filteredAll.length.toLocaleString('es-PE')}) →
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('distritos')}
                className="transition hover:text-zinc-200"
              >
                Ver Priorizados →
              </button>
            </div>
          </section>
        )}

        {/* TAB 2: COLEGIOS (Territorial Filters + Top 10 List + CSV Export) */}
        {activeTab === 'colegios' && (
          <div className="space-y-3">
            <section aria-label="Búsqueda y filtros territoriales" className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_ZONES.map((z) => {
                  const active = searchQuery.toLowerCase() === z.query.toLowerCase();
                  return (
                    <button
                      key={z.label}
                      type="button"
                      onClick={() => {
                        setProvinceCode('');
                        setDistrictCode('');
                        setSearchQuery(active ? '' : z.query);
                      }}
                      className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium transition ${
                        active
                          ? 'border-sky-400/40 bg-sky-400/15 text-sky-200'
                          : 'border-white/[0.07] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.07] hover:text-white'
                      }`}
                    >
                      {z.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <select
                  aria-label="Filtrar por provincia"
                  value={provinceCode}
                  onChange={(e) => {
                    setProvinceCode(e.target.value);
                    setDistrictCode('');
                  }}
                  className="h-8 rounded-lg border border-white/[0.08] bg-zinc-900/90 px-2 text-[11px] text-zinc-200 focus:border-sky-400/50 focus:outline-none"
                >
                  <option value="">Provincia (13)</option>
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
                  className="h-8 rounded-lg border border-white/[0.08] bg-zinc-900/90 px-2 text-[11px] text-zinc-200 focus:border-sky-400/50 focus:outline-none"
                >
                  <option value="">Distrito ({visibleDistrictOptions.length})</option>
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
                  className="h-8 flex-1 rounded-lg border border-white/[0.08] bg-zinc-900/90 px-2 text-[11px] text-zinc-200 focus:border-sky-400/50 focus:outline-none"
                >
                  <option value="ALL">Todos los niveles</option>
                  <option value="Inicial">Inicial</option>
                  <option value="Primaria">Primaria</option>
                  <option value="Secundaria">Secundaria</option>
                </select>

                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-300 select-none">
                  <input
                    type="checkbox"
                    checked={onlyExposed}
                    onChange={(e) => setOnlyExposed(e.target.checked)}
                    className="rounded accent-sky-400"
                  />
                  <span className="font-mono-num">Solo ≤{floodThresholdM}m</span>
                </label>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-[11px] text-zinc-400 transition hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Restablecer filtros
                </button>
              )}
            </section>

            {/* Prioritized Schools Top 10 + CSV Export */}
            <section aria-label="Colegios prioritarios encontrados" className="space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-zinc-300">
                  Locales priorizados{' '}
                  <span className="font-mono-num text-zinc-400">
                    ({matchingSchools.length} de {filteredAll.length.toLocaleString('es-PE')})
                  </span>
                </span>

                {filteredAll.length > 0 && (
                  <button
                    type="button"
                    onClick={() => exportSchoolsToCsv(filteredAll, floodThresholdM)}
                    title="Descargar padrón filtrado en formato CSV (Excel)"
                    className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[10px] font-medium text-zinc-300 transition hover:bg-white/[0.08] hover:text-white"
                  >
                    <Download className="h-3 w-3" aria-hidden="true" />
                    CSV
                  </button>
                )}
              </div>

              {matchingSchools.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-zinc-400">
                  Sin colegios para el filtro seleccionado.
                </p>
              ) : (
                <ul className="dark-scrollbar max-h-56 space-y-1.5 overflow-y-auto pr-1">
                  {matchingSchools.map((s) => {
                    const isSelected = selectedSchoolId === s.id;
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSchool(s);
                            setMobileOpen(false);
                          }}
                          className={`w-full rounded-xl border p-2.5 text-left transition ${
                            isSelected
                              ? 'border-sky-400/50 bg-sky-400/12'
                              : 'border-white/[0.06] bg-white/[0.025] hover:border-white/15 hover:bg-white/[0.05]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${EXPOSURE_DOT[s.exposicion]}`}
                                aria-hidden="true"
                              />
                              <span className="truncate text-xs font-medium text-zinc-100">
                                {s.name || `Local Educativo #${s.id}`}
                              </span>
                            </span>
                            <span className="font-mono-num shrink-0 rounded-md border border-white/[0.08] bg-black/30 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200">
                              {s.dist_rio_m} m
                            </span>
                          </div>
                          <p className="mt-1 pl-4 text-[11px] text-zinc-400">
                            {s.nivel} · {s.adm3_name} ·{' '}
                            <span className="font-mono-num">{s.cota_m} m</span>
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: PRIORIZACIÓN TERRITORIAL (District Ranking + Collapsible Emblematic Cases) */}
        {activeTab === 'distritos' && (
          <div className="space-y-3">
            <section aria-label="Ranking dinámico de distritos afectados" className="space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <h2 className="font-medium text-zinc-200">
                  Ranking distrital (≤ {floodThresholdM} m)
                </h2>
                <span className="text-zinc-400">Clic para filtrar</span>
              </div>

              <ul className="dark-scrollbar max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {simulation.topDistricts.slice(0, 6).map((d, idx) => (
                  <li key={d.adm3_pcode}>
                    <button
                      type="button"
                      onClick={() => {
                        setProvinceCode('');
                        setDistrictCode(d.adm3_pcode);
                        setActiveTab('colegios');
                      }}
                      className="glass-subcard w-full rounded-xl px-3 py-2 text-left transition hover:border-white/15 hover:bg-white/[0.05]"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-zinc-200">
                          <span className="font-mono-num mr-1.5 text-[11px] text-zinc-500">
                            {idx + 1}.
                          </span>
                          {d.adm3_name}{' '}
                          <span className="text-[11px] font-normal text-zinc-400">
                            ({d.adm2_name})
                          </span>
                        </span>
                        <span className="font-mono-num shrink-0 text-[11px] font-semibold text-zinc-200">
                          {d.exposedSchools}{' '}
                          <span className="font-normal text-zinc-400">({d.exposureRatioPct}%)</span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full bg-amber-400/85"
                          style={{ width: `${Math.min(100, d.exposureRatioPct)}%` }}
                        />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {/* Collapsible Emblematic Cases Accordion */}
            {featuredCriticalSchools.length > 0 && (
              <div className="border-t border-white/[0.06] pt-2.5">
                <button
                  type="button"
                  onClick={() => setDemoAccordionOpen((prev) => !prev)}
                  aria-expanded={demoAccordionOpen}
                  className="flex w-full items-center justify-between text-left text-[11px] font-medium text-zinc-300 hover:text-white"
                >
                  <span>Casos críticos de acceso rápido ({featuredCriticalSchools.length})</span>
                  {demoAccordionOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                  )}
                </button>

                {demoAccordionOpen && (
                  <div className="mt-2 space-y-1.5">
                    {featuredCriticalSchools.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectSchool(item);
                          setMobileOpen(false);
                        }}
                        className="glass-subcard flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:border-white/15 hover:bg-white/[0.05]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-zinc-100">
                            {item.name || `Local Educativo #${item.id}`}
                          </p>
                          <p className="truncate text-[10px] text-zinc-400">
                            {item.nivel} · {item.adm3_name}
                          </p>
                        </div>
                        <span className="font-mono-num shrink-0 text-[11px] font-medium text-rose-300">
                          {item.dist_rio_m} m
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
