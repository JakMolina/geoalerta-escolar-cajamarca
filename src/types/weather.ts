export type WeatherAlertLevel = 'normal' | 'vigilancia' | 'alerta' | 'evacuar' | 'sin_datos';

export interface HourlyRainPoint {
  unixS: number;
  mm: number;
}

export interface RainSummary {
  acum72hMm: number;
  prox24hMm: number;
  prox48hMm: number;
  forecast48h: HourlyRainPoint[];
}

export interface DistrictWeatherPayload {
  updatedAtIso: string;
  status: 'ok' | 'partial' | 'sin_datos';
  byDistrict: Record<string, RainSummary>;
}
