import bbox from '@turf/bbox';
import distance from '@turf/distance';
import { lineString, point } from '@turf/helpers';
import lineIntersect from '@turf/line-intersect';
import type { Feature, LineString, Position } from 'geojson';
import { EVACUATION_RULES, WALKING_SPEED_KMH } from '@/config/evacuation';
import type {
  EvaluatedCandidate,
  EvacuationCandidate,
  EvacuationPlanResult,
  IndexedRiver,
  RiverCollection,
  SafeZoneProperties,
  SchoolLevel,
  SchoolProperties,
  WalkRoute,
} from '@/types/gis';

export type RouteProvider = (from: Position, to: Position) => Promise<WalkRoute>;

/**
 * Precomputes river bounding boxes once on dataset load for O(1) bbox culling.
 */
export function indexRivers(rivers: RiverCollection): IndexedRiver[] {
  return rivers.features.map((feature) => ({
    feature,
    bbox: bbox(feature) as [number, number, number, number],
  }));
}

export function rankCandidates(
  school: SchoolProperties,
  zones: readonly SafeZoneProperties[],
): EvacuationCandidate[] {
  const origin = point([school.lon, school.lat]);
  const selfSafeId = `safe_${school.id}`;

  return zones
    .filter(
      (z) =>
        z.id !== selfSafeId &&
        z.dist_rio_m >= EVACUATION_RULES.minDistRioM &&
        z.cota_m - school.cota_m >= EVACUATION_RULES.minDeltaCotaM,
    )
    .map((zone) => ({
      zone,
      straightM: distance(origin, point([zone.lon, zone.lat]), { units: 'meters' }),
    }))
    .filter((c) => c.straightM <= EVACUATION_RULES.maxRadiusM)
    .sort((a, b) => a.straightM - b.straightM)
    .slice(0, EVACUATION_RULES.topN);
}

export function crossesRiver(
  route: Feature<LineString>,
  indexedRivers: readonly IndexedRiver[],
): boolean {
  const [x0, y0, x1, y1] = bbox(route);
  for (const item of indexedRivers) {
    const [a, b, c, d] = item.bbox;
    if (a <= x1 && c >= x0 && b <= y1 && d >= y0) {
      if (lineIntersect(route, item.feature).features.length > 0) {
        return true;
      }
    }
  }
  return false;
}

export function walkMinutes(meters: number, nivel: SchoolLevel): number {
  if (!Number.isFinite(meters) || meters <= 0) return 0;
  const speedKmh = WALKING_SPEED_KMH[nivel] ?? WALKING_SPEED_KMH.Otro;
  return Math.max(1, Math.round((meters / 1000 / speedKmh) * 60));
}

export async function planEvacuation(
  school: SchoolProperties,
  zones: readonly SafeZoneProperties[],
  indexedRivers: readonly IndexedRiver[],
  getRoute: RouteProvider,
): Promise<EvacuationPlanResult> {
  const candidates = rankCandidates(school, zones);
  if (candidates.length === 0) {
    return { status: 'no_candidates' };
  }

  const evaluated: EvaluatedCandidate[] = [];
  for (const candidate of candidates) {
    const route = await getRoute(
      [school.lon, school.lat],
      [candidate.zone.lon, candidate.zone.lat],
    );
    const hasCrossing = crossesRiver(lineString(route.geometry.coordinates), indexedRivers);
    const entry: EvaluatedCandidate = {
      ...candidate,
      route,
      crossesRiver: hasCrossing,
    };
    evaluated.push(entry);
    if (!hasCrossing) {
      break;
    }
  }

  const withoutCrossing = evaluated.find((e) => !e.crossesRiver);
  const shortest = [...evaluated].sort((a, b) => a.route.distanceM - b.route.distanceM)[0];
  const best = withoutCrossing ?? shortest;

  if (!best) {
    return { status: 'no_candidates' };
  }

  return {
    status: best.crossesRiver ? 'only_with_river_crossing' : 'ok',
    best,
    evaluated,
    walkMinutes: walkMinutes(best.route.distanceM, school.nivel),
    elevationGainM: Math.round(best.zone.cota_m - school.cota_m),
  };
}
