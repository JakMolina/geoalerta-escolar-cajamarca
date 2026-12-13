import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getWalkingRoute } from '@/services/routingService';

const QuerySchema = z.object({
  fromLon: z.coerce.number().min(-82).max(-68),
  fromLat: z.coerce.number().min(-19).max(1),
  toLon: z.coerce.number().min(-82).max(-68),
  toLat: z.coerce.number().min(-19).max(1),
});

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
  const route = await getWalkingRoute([fromLon, fromLat], [toLon, toLat], {
    orsKey: process.env.ORS_API_KEY,
  });

  return NextResponse.json(route, {
    headers: {
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
