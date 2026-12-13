import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getWalkingRoute } from '@/services/routingService';
import type { WalkRoute } from '@/types/gis';

const QuerySchema = z.object({
  fromLon: z.coerce.number().min(-82).max(-68),
  fromLat: z.coerce.number().min(-19).max(1),
  toLon: z.coerce.number().min(-82).max(-68),
  toLat: z.coerce.number().min(-19).max(1),
});

interface DemoRoutesFile {
  routes?: Record<string, WalkRoute>;
}

let cachedDemoRoutes: Record<string, WalkRoute> | null = null;

async function lookupOfflineDemoRoute(
  fromLon: number,
  fromLat: number,
  toLon: number,
  toLat: number,
): Promise<WalkRoute | null> {
  try {
    if (!cachedDemoRoutes) {
      const filePath = path.join(process.cwd(), 'public', 'data', 'demo_routes.json');
      const raw = await fs.readFile(filePath, 'utf-8');
      const parsed = JSON.parse(raw) as DemoRoutesFile;
      cachedDemoRoutes = parsed.routes ?? {};
    }
    const key = `${fromLon.toFixed(5)},${fromLat.toFixed(5)}->${toLon.toFixed(5)},${toLat.toFixed(5)}`;
    const match = cachedDemoRoutes[key];
    return match && match.provider !== 'straight' ? match : null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = QuerySchema.safeParse({
    fromLon: searchParams.get('fromLon'),
    fromLat: searchParams.get('fromLat'),
    toLon: searchParams.get('toLon'),
    toLat: searchParams.get('toLat'),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Coordenadas inválidas para cálculo de ruta peatonal.' },
      { status: 400 },
    );
  }

  const { fromLon, fromLat, toLon, toLat } = parsed.data;
  let route = await getWalkingRoute([fromLon, fromLat], [toLon, toLat], {
    orsKey: process.env.ORS_API_KEY,
  });

  // Plan B offline resilience: if upstream network failed, use pre-verified FOSSGIS cache if available
  if (route.provider === 'straight') {
    const preverified = await lookupOfflineDemoRoute(fromLon, fromLat, toLon, toLat);
    if (preverified) {
      route = preverified;
    }
  }

  return NextResponse.json(route, {
    headers: {
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
