'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import distance from '@turf/distance';
import { point } from '@turf/helpers';
import type { Position } from 'geojson';
import { Crosshair, Loader2, TriangleAlert } from 'lucide-react';
import { TopHudBar } from '@/components/hud/TopHudBar';
import { SchoolInspector } from '@/components/inspector/SchoolInspector';
import { MapCanvas } from '@/components/map/MapCanvas';
import { MapLegend, type LayerVisibilityState } from '@/components/map/MapLegend';
import { LimitationsModal } from '@/components/modals/LimitationsModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { EvacuationSheet } from '@/components/print/EvacuationSheet';
import { ControlSidebar } from '@/components/sidebar/ControlSidebar';
import { LocalStorageReportRepository } from '@/repositories/reportRepository';
import {
  indexRivers,
  planEvacuation,
  walkMinutes as computeWalkMinutes,
} from '@/services/evacuationEngine';
import { classifyWeatherAlert } from '@/services/weatherService';
import type {
  BasemapId,
  BufferRingCollection,
  DistrictCollection,
  EvacuationPlanResult,
  FloodBufferThresholdM,
  RiverCollection,
  SafeZoneCollection,
  SchoolCollection,
  SchoolProperties,
  WalkRoute,
} from '@/types/gis';
import type { CitizenReport, NewCitizenReportInput } from '@/types/reports';
import type { DistrictWeatherPayload } from '@/types/weather';

interface GisDatasets {
  districts: DistrictCollection;
  buffers: BufferRingCollection;
  rivers: RiverCollection;
  schools: SchoolCollection;
  safeZones: SafeZoneCollection;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} al cargar ${url}`);
  }
  return (await res.json()) as T;
}

async function requestWalkingRouteClient(from: Position, to: Position): Promise<WalkRoute> {
  const straightM = distance(point(from), point(to), { units: 'meters' });
  try {
    const params = new URLSearchParams({
      fromLon: String(from[0]),
      fromLat: String(from[1]),
      toLon: String(to[0]),
      toLat: String(to[1]),
    });
    const res = await fetch(`/api/route?${params.toString()}`, {
      signal: AbortSignal.timeout(7500),
    });
    if (!res.ok) {
      throw new Error(`Route API ${res.status}`);
    }
    const data = (await res.json()) as WalkRoute;
    if (!data?.geometry?.coordinates || typeof data.distanceM !== 'number') {
      throw new Error('Respuesta de ruta incompleta');
    }
    return data;
  } catch {
    return {
      geometry: { type: 'LineString', coordinates: [from, to] },
      distanceM: straightM,
      durationS: 0,
      provider: 'straight',
    };
  }
}

export function CommandCenterApp() {
  const [basemap, setBasemap] = useState<BasemapId>('dark');
  const [is3D, setIs3D] = useState(false);
  const [floodThresholdM, setFloodThresholdM] = useState<FloodBufferThresholdM>(250);
  const [visibility, setVisibility] = useState<LayerVisibilityState>({
    districts: true,
    buffers: true,
    rivers: true,
    safeZones: true,
    reports: true,
  });

  const [datasets, setDatasets] = useState<GisDatasets | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [weatherPayload, setWeatherPayload] = useState<DistrictWeatherPayload | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);

  const [selectedSchool, setSelectedSchool] = useState<SchoolProperties | null>(null);
  const [evacuationPlan, setEvacuationPlan] = useState<EvacuationPlanResult | null>(null);
  const [selectedCandidateIndex, setSelectedCandidateIndex] = useState(0);
  const [routingLoading, setRoutingLoading] = useState(false);

  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [pickingReportLocation, setPickingReportLocation] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lon: number } | null>(null);

  const [limitationsOpen, setLimitationsOpen] = useState(false);

  const reportRepo = useMemo(() => new LocalStorageReportRepository(), []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchJson<DistrictCollection>('/data/distritos.geojson'),
      fetchJson<BufferRingCollection>('/data/fajas.geojson'),
      fetchJson<RiverCollection>('/data/rios.geojson'),
      fetchJson<SchoolCollection>('/data/colegios.geojson'),
      fetchJson<SafeZoneCollection>('/data/zonas_seguras.geojson'),
    ])
      .then(([districts, buffers, rivers, schools, safeZones]) => {
        if (!active) return;
        setDatasets({ districts, buffers, rivers, schools, safeZones });
        setDataLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setDataError(
          'No se pudieron cargar las capas cartográficas locales (/data/*.geojson). Verifique la integridad del despliegue.',
        );
        setDataLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/weather', { signal: AbortSignal.timeout(12000) })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as DistrictWeatherPayload;
      })
      .then((payload) => {
        if (!active) return;
        setWeatherPayload(payload);
        setWeatherLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setWeatherPayload({
          updatedAtIso: new Date().toISOString(),
          status: 'sin_datos',
          byDistrict: {},
        });
        setWeatherLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    reportRepo.list().then((saved) => {
      if (active) {
        setReports(saved);
      }
    });
    return () => {
      active = false;
    };
  }, [reportRepo]);

  const schoolList = useMemo(
    () => (datasets ? datasets.schools.features.map((f) => f.properties) : []),
    [datasets],
  );

  const districtList = useMemo(
    () => (datasets ? datasets.districts.features.map((f) => f.properties) : []),
    [datasets],
  );

  const safeZoneList = useMemo(
    () => (datasets ? datasets.safeZones.features.map((f) => f.properties) : []),
    [datasets],
  );

  const indexedRivers = useMemo(() => (datasets ? indexRivers(datasets.rivers) : []), [datasets]);

  const featuredCriticalSchools = useMemo(() => {
    if (schoolList.length === 0) return [];
    const emblematicIds = [
      'node/5577370448',
      'node/5577335745',
      'node/5576708131',
      'node/5582786903',
    ];
    const byId = new Map(schoolList.map((s) => [s.id, s]));
    const picked: SchoolProperties[] = [];
    for (const id of emblematicIds) {
      const found = byId.get(id);
      if (found) picked.push(found);
    }
    if (picked.length >= 4) return picked;

    const seenDistricts = new Set(picked.map((p) => p.adm3_pcode));
    const candidates = schoolList
      .filter((s) => s.name.trim().length > 3 && s.dist_rio_m >= 15 && s.dist_rio_m <= 95)
      .sort((a, b) => a.dist_rio_m - b.dist_rio_m);

    for (const s of candidates) {
      if (!seenDistricts.has(s.adm3_pcode)) {
        seenDistricts.add(s.adm3_pcode);
        picked.push(s);
      }
      if (picked.length >= 4) break;
    }
    return picked;
  }, [schoolList]);

  const handleToggleLayer = useCallback((layer: keyof LayerVisibilityState) => {
    setVisibility((prev) => ({ ...prev, [layer]: !prev[layer] }));
  }, []);

  const handleSelectSchool = useCallback((school: SchoolProperties) => {
    setSelectedSchool(school);
    setEvacuationPlan(null);
    setSelectedCandidateIndex(0);
  }, []);

  const handleCloseSchool = useCallback(() => {
    setSelectedSchool(null);
    setEvacuationPlan(null);
    setSelectedCandidateIndex(0);
  }, []);

  const handleCalculateRoute = useCallback(
    async (school: SchoolProperties) => {
      setRoutingLoading(true);
      try {
        const result = await planEvacuation(
          school,
          safeZoneList,
          indexedRivers,
          requestWalkingRouteClient,
        );
        setEvacuationPlan(result);
        if (result.status !== 'no_candidates') {
          const bestIdx = result.evaluated.findIndex((e) => e.zone.id === result.best.zone.id);
          setSelectedCandidateIndex(bestIdx >= 0 ? bestIdx : 0);
        } else {
          setSelectedCandidateIndex(0);
        }
      } finally {
        setRoutingLoading(false);
      }
    },
    [indexedRivers, safeZoneList],
  );

  const handleStartMapPick = useCallback(() => {
    setReportModalOpen(false);
    setPickingReportLocation(true);
  }, []);

  const handlePickMapCoordinates = useCallback((lat: number, lon: number) => {
    setPickedCoords({ lat, lon });
    setPickingReportLocation(false);
    setReportModalOpen(true);
  }, []);

  const handleSubmitReport = useCallback(
    async (input: NewCitizenReportInput) => {
      await reportRepo.create(input);
      const updated = await reportRepo.list();
      setReports(updated);
    },
    [reportRepo],
  );

  const handleDeleteReport = useCallback(
    async (id: string) => {
      await reportRepo.remove(id);
      const updated = await reportRepo.list();
      setReports(updated);
    },
    [reportRepo],
  );

  const selectedSchoolRain = useMemo(() => {
    if (!selectedSchool || !weatherPayload) return null;
    return weatherPayload.byDistrict[selectedSchool.adm3_pcode] ?? null;
  }, [selectedSchool, weatherPayload]);

  const selectedSchoolAlert = useMemo(() => {
    if (!selectedSchool) return 'sin_datos';
    return classifyWeatherAlert(selectedSchoolRain, selectedSchool.exposicion);
  }, [selectedSchool, selectedSchoolRain]);

  const activeEvacuation = useMemo(() => {
    if (!evacuationPlan || evacuationPlan.status === 'no_candidates') return null;
    return evacuationPlan.evaluated[selectedCandidateIndex] ?? evacuationPlan.best;
  }, [evacuationPlan, selectedCandidateIndex]);

  // Synchronize printable A4 sheet with whichever alternative safe zone the user selected
  const effectivePlanForPrint = useMemo<EvacuationPlanResult | null>(() => {
    if (
      !evacuationPlan ||
      evacuationPlan.status === 'no_candidates' ||
      !selectedSchool ||
      !activeEvacuation
    ) {
      return evacuationPlan;
    }
    return {
      ...evacuationPlan,
      status: activeEvacuation.crossesRiver ? 'only_with_river_crossing' : 'ok',
      best: activeEvacuation,
      walkMinutes: computeWalkMinutes(activeEvacuation.route.distanceM, selectedSchool.nivel),
      elevationGainM: Math.round(activeEvacuation.zone.cota_m - selectedSchool.cota_m),
    };
  }, [activeEvacuation, evacuationPlan, selectedSchool]);

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-[#0a0d12] text-zinc-100">
      {/* Full-Viewport Interactive WebGIS Canvas (fixed inset-0) */}
      <MapCanvas
        basemap={basemap}
        is3D={is3D}
        floodThresholdM={floodThresholdM}
        visibility={visibility}
        districts={datasets?.districts ?? null}
        buffers={datasets?.buffers ?? null}
        rivers={datasets?.rivers ?? null}
        schools={datasets?.schools ?? null}
        safeZones={datasets?.safeZones ?? null}
        selectedSchool={selectedSchool}
        activeEvacuation={activeEvacuation}
        reports={reports}
        pickingReportLocation={pickingReportLocation}
        onSelectSchool={handleSelectSchool}
        onPickMapCoordinates={handlePickMapCoordinates}
      />

      {/* Floating Top Bar + Floating Left 3-Tab Dock (fluid flex stack -> zero overlap on any viewport) */}
      <div className="no-print pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col gap-2.5">
        <TopHudBar
          basemap={basemap}
          is3D={is3D}
          reportsCount={reports.length}
          onChangeBasemap={setBasemap}
          onToggle3D={() => setIs3D((prev) => !prev)}
          onOpenReportModal={() => {
            if (selectedSchool && !pickedCoords) {
              setPickedCoords({ lat: selectedSchool.lat, lon: selectedSchool.lon });
            }
            setReportModalOpen(true);
          }}
          onOpenLimitationsModal={() => setLimitationsOpen(true)}
        />

        <ControlSidebar
          schools={schoolList}
          districts={districtList}
          featuredCriticalSchools={featuredCriticalSchools}
          floodThresholdM={floodThresholdM}
          selectedSchoolId={selectedSchool?.id ?? null}
          onChangeThreshold={setFloodThresholdM}
          onSelectSchool={handleSelectSchool}
        />
      </div>

      {/* Floating Right Establishment Detail Card (rendered exclusively when a school is selected) */}
      <SchoolInspector
        school={selectedSchool}
        featuredCriticalSchools={featuredCriticalSchools}
        rain={selectedSchoolRain}
        weatherLoading={weatherLoading}
        evacuationPlan={evacuationPlan}
        selectedCandidateIndex={selectedCandidateIndex}
        routingLoading={routingLoading}
        onSelectSchool={handleSelectSchool}
        onSelectCandidateIndex={setSelectedCandidateIndex}
        onCloseSchool={handleCloseSchool}
        onCalculateRoute={(school) => {
          void handleCalculateRoute(school);
        }}
        onPrintSheet={() => window.print()}
      />

      {/* Bottom-Right Collapsible Legend Pill (aligned beside custom vertical + / - / Reset controls) */}
      <div
        className={`no-print pointer-events-none fixed right-13 bottom-3 z-20 ${
          selectedSchool ? 'hidden md:block' : 'block'
        }`}
      >
        <MapLegend visibility={visibility} onToggleLayer={handleToggleLayer} />
      </div>

      {/* Transient Status Pills */}
      {dataLoading && (
        <div
          role="status"
          className="no-print glass-island pointer-events-none fixed bottom-14 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-zinc-200"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" aria-hidden="true" />
          Cargando cartografía SIG de Cajamarca (7,134 locales)...
        </div>
      )}

      {dataError && (
        <div
          role="alert"
          className="no-print glass-island fixed top-24 left-1/2 z-40 flex max-w-md -translate-x-1/2 items-center gap-2 rounded-2xl border-rose-500/40 px-4 py-3 text-xs text-rose-100"
        >
          <TriangleAlert className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{dataError}</span>
        </div>
      )}

      {pickingReportLocation && (
        <div
          role="status"
          className="no-print glass-island fixed top-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full px-4 py-2 text-xs font-medium text-amber-200"
        >
          <Crosshair className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <span>Haga clic en el mapa para fijar la ubicación del reporte</span>
          <button
            type="button"
            onClick={() => {
              setPickingReportLocation(false);
              setReportModalOpen(true);
            }}
            className="rounded-lg bg-white/10 px-2.5 py-0.5 text-[11px] text-zinc-200 hover:bg-white/15"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Modals */}
      <ReportModal
        open={reportModalOpen}
        pickedCoords={pickedCoords}
        reports={reports}
        onClose={() => setReportModalOpen(false)}
        onStartMapPick={handleStartMapPick}
        onSubmitReport={handleSubmitReport}
        onDeleteReport={handleDeleteReport}
      />

      <LimitationsModal open={limitationsOpen} onClose={() => setLimitationsOpen(false)} />

      {/* A4 Printable Evacuation Sheet (visible exclusively on @media print) */}
      <EvacuationSheet
        school={selectedSchool}
        plan={effectivePlanForPrint}
        alertLevel={selectedSchoolAlert}
      />
    </main>
  );
}
