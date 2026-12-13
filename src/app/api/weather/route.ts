import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { WEATHER_THRESHOLDS } from '@/config/thresholds';
import { fetchAllDistrictsWeather, type DistrictCentroidInput } from '@/services/weatherService';
import type { DistrictCollection } from '@/types/gis';
import type { DistrictWeatherPayload } from '@/types/weather';

let cachedPayload: DistrictWeatherPayload | null = null;
let cachedAtMs = 0;
let cachedCentroids: DistrictCentroidInput[] | null = null;

async function loadDistrictCentroids(): Promise<DistrictCentroidInput[]> {
  if (cachedCentroids) return cachedCentroids;
  const filePath = path.join(process.cwd(), 'public', 'data', 'distritos.geojson');
  const content = await fs.readFile(filePath, 'utf-8');
  const geo = JSON.parse(content) as DistrictCollection;
  cachedCentroids = geo.features.map((f) => ({
    adm3_pcode: f.properties.adm3_pcode,
    lat: f.properties.center_lat,
    lon: f.properties.center_lon,
  }));
  return cachedCentroids;
}

export async function GET() {
  const nowMs = Date.now();
  const ttlMs = WEATHER_THRESHOLDS.cacheTtlSeconds * 1000;

  if (cachedPayload && cachedPayload.status !== 'sin_datos' && nowMs - cachedAtMs < ttlMs) {
    return NextResponse.json(cachedPayload, {
      headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
    });
  }

  try {
    const centroids = await loadDistrictCentroids();
    const payload = await fetchAllDistrictsWeather(centroids);
    if (payload.status !== 'sin_datos') {
      cachedPayload = payload;
      cachedAtMs = nowMs;
    }
    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
    });
  } catch {
    const fallback: DistrictWeatherPayload = {
      updatedAtIso: new Date().toISOString(),
      status: 'sin_datos',
      byDistrict: {},
    };
    return NextResponse.json(fallback, { status: 200 });
  }
}
