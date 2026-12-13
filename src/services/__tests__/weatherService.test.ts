import { describe, expect, it, vi } from 'vitest';
import {
  chunkArray,
  classifyWeatherAlert,
  fetchAllDistrictsWeather,
  summarizeRain,
} from '@/services/weatherService';

describe('weatherService semaphore and batching', () => {
  it('returns sin_datos when rain summary is null or API fails (Rule #5 / AC3)', async () => {
    expect(classifyWeatherAlert(null, 'muy_alto')).toBe('sin_datos');
    expect(classifyWeatherAlert(undefined, 'bajo')).toBe('sin_datos');

    const failFetch = vi.fn().mockRejectedValue(new Error('Network down'));
    const payload = await fetchAllDistrictsWeather(
      [{ adm3_pcode: 'PE060101', lat: -7.16, lon: -78.51 }],
      { fetchFn: failFetch },
    );
    expect(payload.status).toBe('sin_datos');
    expect(classifyWeatherAlert(payload.byDistrict['PE060101'], 'muy_alto')).toBe('sin_datos');
  });

  it('keeps very_high exposure school in normal state during dry conditions and escalates under rain + saturation', () => {
    const dry = { acum72hMm: 2, prox24hMm: 0, prox48hMm: 1, forecast48h: [] };
    expect(classifyWeatherAlert(dry, 'muy_alto')).toBe('normal');

    const moderateOnVeryHigh = { acum72hMm: 10, prox24hMm: 12, prox48hMm: 15, forecast48h: [] };
    expect(classifyWeatherAlert(moderateOnVeryHigh, 'muy_alto')).toBe('alerta');

    const saturatedHeavy = { acum72hMm: 45, prox24hMm: 26, prox48hMm: 35, forecast48h: [] };
    expect(classifyWeatherAlert(saturatedHeavy, 'alto')).toBe('evacuar');
  });

  it('summarizes 72h antecedent and 24h/48h forecast precipitation accurately and batches districts', () => {
    const now = 1_700_000_000;
    const H = 3600;
    const times = [now - 10 * H, now - 1 * H, now + 2 * H, now + 30 * H];
    const mm = [15.5, 4.5, 12.0, 8.0];
    const summary = summarizeRain(times, mm, now);

    expect(summary.acum72hMm).toBe(20);
    expect(summary.prox24hMm).toBe(12);
    expect(summary.prox48hMm).toBe(20);
    expect(summary.forecast48h).toHaveLength(2);

    const items = Array.from({ length: 127 }, (_, i) => i);
    const chunks = chunkArray(items, 32);
    expect(chunks).toHaveLength(4);
    expect(chunks.map((c) => c.length)).toEqual([32, 32, 32, 31]);
  });
});
