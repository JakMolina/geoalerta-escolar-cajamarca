import distance from '@turf/distance';
import { point } from '@turf/helpers';
import type { LineString, Position } from 'geojson';
import { z } from 'zod';
import { EVACUATION_RULES } from '@/config/evacuation';
import type { WalkRoute } from '@/types/gis';

const PROVIDER_TIMEOUT_MS = 6000;
export const ROUTING_USER_AGENT =
  'GeoAlertaEscolarCajamarca/0.1 (UNC-IngenieriaSistemas; emergency-evacuation-prototype)';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const LineStringSchema = z.object({
  type: z.literal('LineString'),
  coordinates: z.array(z.tuple([z.number(), z.number()])).min(2),
});

const OrsResponseSchema = z.object({
  features: z
    .array(
      z.object({
        geometry: LineStringSchema,
        properties: z.object({
          summary: z.object({
            distance: z.number().nonnegative(),
            duration: z.number().nonnegative(),
          }),
        }),
      }),
    )
    .min(1),
});

const FossgisResponseSchema = z.object({
  routes: z
    .array(
      z.object({
        geometry: LineStringSchema,
        distance: z.number().nonnegative(),
        duration: z.number().nonnegative(),
      }),
    )
    .min(1),
});

export function buildStraightFallbackRoute(from: Position, to: Position): WalkRoute {
  const straightM = distance(point(from), point(to), { units: 'meters' });
  const geometry: LineString = {
    type: 'LineString',
    coordinates: [
      [from[0] ?? 0, from[1] ?? 0],
      [to[0] ?? 0, to[1] ?? 0],
    ],
  };
  return {
    geometry,
    distanceM: Math.round(straightM),
    durationS: 0,
    provider: 'straight',
  };
}

async function queryHeiGitOrs(
  from: Position,
  to: Position,
  apiKey: string,
  fetchFn: FetchLike,
): Promise<WalkRoute> {
  const params = new URLSearchParams({
    api_key: apiKey,
    start: `${from[0]},${from[1]}`,
    end: `${to[0]},${to[1]}`,
  });
  const url = `https://api.heigit.org/openrouteservice/v2/directions/foot-walking?${params.toString()}`;
  const res = await fetchFn(url, {
    headers: { 'User-Agent': ROUTING_USER_AGENT, Accept: 'application/geo+json,application/json' },
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`HeiGIT ORS HTTP ${res.status}`);
  }
  const parsed = OrsResponseSchema.parse(await res.json());
  const first = parsed.features[0];
  if (!first) {
    throw new Error('HeiGIT ORS empty features');
  }
  return {
    geometry: first.geometry,
    distanceM: Math.round(first.properties.summary.distance),
    durationS: Math.round(first.properties.summary.duration),
    provider: 'ors',
  };
}

async function queryFossgisFoot(
  from: Position,
  to: Position,
  fetchFn: FetchLike,
): Promise<WalkRoute> {
  const coords = `${from[0]},${from[1]};${to[0]},${to[1]}`;
  const url = `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${coords}?overview=full&geometries=geojson`;
  const res = await fetchFn(url, {
    headers: { 'User-Agent': ROUTING_USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`FOSSGIS HTTP ${res.status}`);
  }
  const parsed = FossgisResponseSchema.parse(await res.json());
  const first = parsed.routes[0];
  if (!first) {
    throw new Error('FOSSGIS empty routes');
  }
  return {
    geometry: first.geometry,
    distanceM: Math.round(first.distance),
    durationS: Math.round(first.duration),
    provider: 'fossgis',
  };
}

export async function getWalkingRoute(
  from: Position,
  to: Position,
  options?: { orsKey?: string; fetchFn?: FetchLike },
): Promise<WalkRoute> {
  const fetchFn = options?.fetchFn ?? fetch;
  const orsKey = options?.orsKey?.trim();
  const straightM = distance(point(from), point(to), { units: 'meters' });

  const providers: Array<() => Promise<WalkRoute>> = [
    ...(orsKey ? [() => queryHeiGitOrs(from, to, orsKey, fetchFn)] : []),
    () => queryFossgisFoot(from, to, fetchFn),
  ];

  for (const runProvider of providers) {
    try {
      const route = await runProvider();
      const minPhysical = straightM * 0.85;
      const maxAllowed = Math.max(straightM * EVACUATION_RULES.maxDetourRatio, 120);
      if (route.distanceM >= minPhysical && route.distanceM <= maxAllowed) {
        return route;
      }
    } catch {
      // Advance cleanly to next provider in chain
    }
  }

  return buildStraightFallbackRoute(from, to);
}

/**
 * Browser-side helper calling Next.js /api/route handler; degrades to straight-line if offline.
 */
export async function fetchWalkingRouteFromApi(
  from: Position,
  to: Position,
  fetchFn: FetchLike = fetch,
): Promise<WalkRoute> {
  try {
    const params = new URLSearchParams({
      fromLon: String(from[0]),
      fromLat: String(from[1]),
      toLon: String(to[0]),
      toLat: String(to[1]),
    });
    const res = await fetchFn(`/api/route?${params.toString()}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return buildStraightFallbackRoute(from, to);
    }
    const json = (await res.json()) as WalkRoute;
    if (!json?.geometry?.coordinates || json.geometry.coordinates.length < 2) {
      return buildStraightFallbackRoute(from, to);
    }
    return json;
  } catch {
    return buildStraightFallbackRoute(from, to);
  }
}
