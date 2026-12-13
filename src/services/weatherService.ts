import { z } from 'zod';
import { WEATHER_THRESHOLDS } from '@/config/thresholds';
import type { ExposureLevel } from '@/types/gis';
import type { DistrictWeatherPayload, RainSummary, WeatherAlertLevel } from '@/types/weather';
import type { FetchLike } from './routingService';

const OpenMeteoItemSchema = z.object({
  hourly: z.object({
    time: z.array(z.number()),
    precipitation: z.array(z.number().nullable()),
  }),
});

export interface DistrictCentroidInput {
  adm3_pcode: string;
  lat: number;
  lon: number;
}

export function summarizeRain(
  timeUnixS: readonly number[],
  precipMm: readonly (number | null)[],
  nowUnixS: number = Math.floor(Date.now() / 1000),
): RainSummary {
  const H = 3600;
  const from72 = nowUnixS - 72 * H;
  const to24 = nowUnixS + 24 * H;
  const to48 = nowUnixS + 48 * H;

  let acum72 = 0;
  let prox24 = 0;
  let prox48 = 0;
  const forecast48h: RainSummary['forecast48h'] = [];

  for (let i = 0; i < timeUnixS.length; i += 1) {
    const t = timeUnixS[i];
    if (t === undefined) continue;
    const val = Math.max(0, precipMm[i] ?? 0);

    if (t > from72 && t <= nowUnixS) {
      acum72 += val;
    }
    if (t > nowUnixS && t <= to24) {
      prox24 += val;
    }
    if (t > nowUnixS && t <= to48) {
      prox48 += val;
      forecast48h.push({ unixS: t, mm: Math.round(val * 10) / 10 });
    }
  }

  return {
    acum72hMm: Math.round(acum72 * 10) / 10,
    prox24hMm: Math.round(prox24 * 10) / 10,
    prox48hMm: Math.round(prox48 * 10) / 10,
    forecast48h,
  };
}

const ALERT_ORDER = ['normal', 'vigilancia', 'alerta', 'evacuar'] as const;

/**
 * Safety-first heuristic alert classifier (Rule #5: missing data -> 'sin_datos', never 'normal').
 */
export function classifyWeatherAlert(
  rain: RainSummary | null | undefined,
  exposicion: ExposureLevel,
): WeatherAlertLevel {
  if (!rain) {
    return 'sin_datos';
  }

  const t = WEATHER_THRESHOLDS.prox24hMm;
  let level =
    rain.prox24hMm >= t.evacuar
      ? 3
      : rain.prox24hMm >= t.alerta
        ? 2
        : rain.prox24hMm >= t.vigilancia
          ? 1
          : 0;

  if (rain.acum72hMm >= WEATHER_THRESHOLDS.acum72hSaturationMm) {
    level += 1;
  }
  if (exposicion === 'muy_alto' && level > 0) {
    level += 1;
  }
  if (exposicion === 'bajo') {
    level -= 1;
  }

  const clamped = Math.max(0, Math.min(3, level)) as 0 | 1 | 2 | 3;
  return ALERT_ORDER[clamped];
}

export function chunkArray<T>(items: readonly T[], size: number): T[][] {
  const safeSize = Math.max(1, size);
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += safeSize) {
    chunks.push(items.slice(i, i + safeSize));
  }
  return chunks;
}

export async function fetchRainBatch(
  batch: readonly DistrictCentroidInput[],
  options?: { fetchFn?: FetchLike; nowUnixS?: number },
): Promise<Record<string, RainSummary>> {
  if (batch.length === 0) return {};
  const fetchFn = options?.fetchFn ?? fetch;
  const nowUnixS = options?.nowUnixS ?? Math.floor(Date.now() / 1000);

  const params = new URLSearchParams({
    latitude: batch.map((p) => p.lat.toFixed(4)).join(','),
    longitude: batch.map((p) => p.lon.toFixed(4)).join(','),
    hourly: 'precipitation',
    past_days: '3',
    forecast_days: '3',
    timeformat: 'unixtime',
  });

  const res = await fetchFn(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) {
    throw new Error(`Open-Meteo HTTP ${res.status}`);
  }

  const raw: unknown = await res.json();
  const list = Array.isArray(raw) ? raw : [raw];
  const out: Record<string, RainSummary> = {};

  for (let idx = 0; idx < batch.length; idx += 1) {
    const dist = batch[idx];
    const item = list[idx];
    if (!dist || !item) continue;
    const parsed = OpenMeteoItemSchema.parse(item);
    out[dist.adm3_pcode] = summarizeRain(
      parsed.hourly.time,
      parsed.hourly.precipitation,
      nowUnixS,
    );
  }
  return out;
}

export async function fetchAllDistrictsWeather(
  districts: readonly DistrictCentroidInput[],
  options?: { fetchFn?: FetchLike; nowUnixS?: number; batchSize?: number },
): Promise<DistrictWeatherPayload> {
  const batchSize = options?.batchSize ?? WEATHER_THRESHOLDS.districtBatchSize;
  const batches = chunkArray(districts, batchSize);
  const byDistrict: Record<string, RainSummary> = {};
  let okBatches = 0;

  for (const batch of batches) {
    try {
      const result = await fetchRainBatch(batch, options);
      Object.assign(byDistrict, result);
      okBatches += 1;
    } catch {
      // Degrade safely: missing districts remain absent -> UI renders 'sin_datos'
    }
  }

  const status: DistrictWeatherPayload['status'] =
    okBatches === 0 ? 'sin_datos' : okBatches === batches.length ? 'ok' : 'partial';

  return {
    updatedAtIso: new Date().toISOString(),
    status,
    byDistrict,
  };
}
