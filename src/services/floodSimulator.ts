import { BASELINE_KPIS } from '@/config/constants';
import type {
  DistrictProperties,
  FloodBufferThresholdM,
  SchoolLevel,
  SchoolProperties,
} from '@/types/gis';

export interface SchoolFilterCriteria {
  searchQuery: string;
  provinceCode: string;
  districtCode: string;
  level: SchoolLevel | 'ALL';
  onlyExposedAtThreshold: boolean;
  floodThresholdM: FloodBufferThresholdM;
}

export interface DistrictRankingEntry {
  adm3_pcode: string;
  adm3_name: string;
  adm2_name: string;
  totalSchools: number;
  exposedSchools: number;
  exposedInicial: number;
  exposureRatioPct: number;
}

export interface FloodSimulationSummary {
  thresholdM: FloodBufferThresholdM;
  totalInScope: number;
  affectedSchools: number;
  affectedInicial: number;
  veryHighRisk100m: number;
  rp100ChildrenRegional: number;
  topDistricts: DistrictRankingEntry[];
}

export interface ProvinceOption {
  code: string;
  name: string;
}

export interface DistrictOption {
  code: string;
  name: string;
  provinceCode: string;
  provinceName: string;
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filterSchools(
  schools: readonly SchoolProperties[],
  criteria: SchoolFilterCriteria,
): SchoolProperties[] {
  const q = normalizeSearchText(criteria.searchQuery);

  return schools.filter((school) => {
    if (criteria.provinceCode && school.adm2_pcode !== criteria.provinceCode) {
      return false;
    }
    if (criteria.districtCode && school.adm3_pcode !== criteria.districtCode) {
      return false;
    }
    if (criteria.level !== 'ALL' && school.nivel !== criteria.level) {
      return false;
    }
    if (criteria.onlyExposedAtThreshold && school.dist_rio_m > criteria.floodThresholdM) {
      return false;
    }
    if (!q) {
      return true;
    }
    const haystack = normalizeSearchText(
      `${school.name} ${school.id} ${school.adm3_name} ${school.adm2_name} ${school.addr}`,
    );
    return haystack.includes(q);
  });
}

export function simulateFloodImpact(
  schools: readonly SchoolProperties[],
  thresholdM: FloodBufferThresholdM,
  scope?: {
    provinceCode?: string;
    districtCode?: string;
    level?: SchoolLevel | 'ALL';
  },
): FloodSimulationSummary {
  const provinceCode = scope?.provinceCode ?? '';
  const districtCode = scope?.districtCode ?? '';
  const level = scope?.level ?? 'ALL';

  let totalInScope = 0;
  let affectedSchools = 0;
  let affectedInicial = 0;
  let veryHighRisk100m = 0;

  const districtBuckets = new Map<
    string,
    {
      adm3_pcode: string;
      adm3_name: string;
      adm2_name: string;
      totalSchools: number;
      exposedSchools: number;
      exposedInicial: number;
    }
  >();

  for (const school of schools) {
    if (provinceCode && school.adm2_pcode !== provinceCode) continue;
    if (districtCode && school.adm3_pcode !== districtCode) continue;
    if (level !== 'ALL' && school.nivel !== level) continue;

    totalInScope += 1;
    const isExposed = school.dist_rio_m <= thresholdM;
    if (school.dist_rio_m <= 100) {
      veryHighRisk100m += 1;
    }
    if (isExposed) {
      affectedSchools += 1;
      if (school.nivel === 'Inicial') {
        affectedInicial += 1;
      }
    }

    const key = school.adm3_pcode || 'SIN_DISTRITO';
    let bucket = districtBuckets.get(key);
    if (!bucket) {
      bucket = {
        adm3_pcode: key,
        adm3_name: school.adm3_name || 'Sin distrito',
        adm2_name: school.adm2_name || '',
        totalSchools: 0,
        exposedSchools: 0,
        exposedInicial: 0,
      };
      districtBuckets.set(key, bucket);
    }
    bucket.totalSchools += 1;
    if (isExposed) {
      bucket.exposedSchools += 1;
      if (school.nivel === 'Inicial') {
        bucket.exposedInicial += 1;
      }
    }
  }

  const topDistricts: DistrictRankingEntry[] = Array.from(districtBuckets.values())
    .filter((b) => b.exposedSchools > 0)
    .map((b) => ({
      ...b,
      exposureRatioPct:
        b.totalSchools > 0 ? Math.round((b.exposedSchools / b.totalSchools) * 1000) / 10 : 0,
    }))
    .sort(
      (a, b) =>
        b.exposedSchools - a.exposedSchools ||
        b.exposureRatioPct - a.exposureRatioPct ||
        a.adm3_name.localeCompare(b.adm3_name),
    )
    .slice(0, 8);

  return {
    thresholdM,
    totalInScope,
    affectedSchools,
    affectedInicial,
    veryHighRisk100m,
    rp100ChildrenRegional: BASELINE_KPIS.rp100ChildrenExposed,
    topDistricts,
  };
}

export function extractGeoHierarchy(districts: readonly DistrictProperties[]): {
  provinces: ProvinceOption[];
  districtOptions: DistrictOption[];
} {
  const provinceMap = new Map<string, string>();
  const districtOptions: DistrictOption[] = [];

  for (const d of districts) {
    if (d.adm2_pcode && !provinceMap.has(d.adm2_pcode)) {
      provinceMap.set(d.adm2_pcode, d.adm2_name);
    }
    districtOptions.push({
      code: d.adm3_pcode,
      name: d.adm3_name,
      provinceCode: d.adm2_pcode,
      provinceName: d.adm2_name,
    });
  }

  const provinces = Array.from(provinceMap.entries())
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => a.name.localeCompare(b.name));

  districtOptions.sort((a, b) => a.name.localeCompare(b.name));

  return { provinces, districtOptions };
}
