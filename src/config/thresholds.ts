/**
 * HEURISTIC METEOROLOGICAL THRESHOLDS (mm of precipitation).
 *
 * IMPORTANT TECHNICAL NOTE:
 * These values represent a local heuristic hydrometeorological index combining
 * 24h forecast precipitation + 72h antecedent soil saturation + static fluvial
 * distance exposure. They are NOT a calibrated hydraulic flood-routing model
 * and MUST be contrasted with official SENAMHI station percentiles (Avisos de
 * Activación de Quebradas) before operational field deployment.
 */
export const WEATHER_THRESHOLDS = {
  prox24hMm: {
    vigilancia: 10,
    alerta: 25,
    evacuar: 50,
  },
  acum72hSaturationMm: 40,
  cacheTtlSeconds: 1800,
  districtBatchSize: 32,
} as const;
