import type {
  Feature,
  FeatureCollection,
  LineString,
  MultiLineString,
  MultiPolygon,
  Point,
  Polygon,
} from 'geojson';

export type SchoolLevel = 'Inicial' | 'Primaria' | 'Secundaria' | 'Otro';
export type ExposureLevel = 'muy_alto' | 'alto' | 'medio' | 'bajo';

export type SafeZoneCategory =
  'park' | 'pitch' | 'stadium' | 'sports_centre' | 'community_centre' | 'square' | 'colegio_seguro';

export type BasemapId = 'dark' | 'satellite' | 'topo';
export type FloodBufferThresholdM = 100 | 250 | 500;

export interface SchoolProperties {
  id: string;
  name: string;
  amenity: string;
  nivel: SchoolLevel;
  addr: string;
  source: string;
  adm2_pcode: string;
  adm2_name: string;
  adm3_pcode: string;
  adm3_name: string;
  dist_rio_m: number;
  exposicion: ExposureLevel;
  cota_m: number;
  lon: number;
  lat: number;
}

export interface SafeZoneProperties {
  id: string;
  name: string;
  category: SafeZoneCategory;
  dist_rio_m: number;
  cota_m: number;
  lon: number;
  lat: number;
}

export interface DistrictProperties {
  adm3_pcode: string;
  adm3_name: string;
  adm2_pcode: string;
  adm2_name: string;
  area_sqkm: number;
  center_lat: number;
  center_lon: number;
  tot_iiee: number;
  exp_100m: number;
  exp_250m: number;
  exp_500m: number;
  tot_iiee_poly: number;
  exp_250m_poly: number;
  pct_exp: number;
  rp100_u15_prov: number;
}

export interface RiverProperties {
  id: string;
  name: string;
  waterway: 'river' | 'stream' | string;
}

export interface BufferRingProperties {
  dist_m: FloodBufferThresholdM;
}

export type SchoolFeature = Feature<Point, SchoolProperties>;
export type SafeZoneFeature = Feature<Point, SafeZoneProperties>;
export type DistrictFeature = Feature<Polygon | MultiPolygon, DistrictProperties>;
export type RiverFeature = Feature<LineString | MultiLineString, RiverProperties>;
export type BufferRingFeature = Feature<Polygon | MultiPolygon, BufferRingProperties>;

export type SchoolCollection = FeatureCollection<Point, SchoolProperties>;
export type SafeZoneCollection = FeatureCollection<Point, SafeZoneProperties>;
export type DistrictCollection = FeatureCollection<Polygon | MultiPolygon, DistrictProperties>;
export type RiverCollection = FeatureCollection<LineString | MultiLineString, RiverProperties>;
export type BufferRingCollection = FeatureCollection<Polygon | MultiPolygon, BufferRingProperties>;

export type RouteProviderId = 'ors' | 'fossgis' | 'straight';

export interface WalkRoute {
  geometry: LineString;
  distanceM: number;
  durationS: number;
  provider: RouteProviderId;
}

export interface IndexedRiver {
  feature: RiverFeature;
  bbox: [number, number, number, number];
}

export interface EvacuationCandidate {
  zone: SafeZoneProperties;
  straightM: number;
}

export interface EvaluatedCandidate extends EvacuationCandidate {
  route: WalkRoute;
  crossesRiver: boolean;
}

export type EvacuationPlanResult =
  | { status: 'no_candidates' }
  | {
      status: 'ok' | 'only_with_river_crossing';
      best: EvaluatedCandidate;
      evaluated: EvaluatedCandidate[];
      walkMinutes: number;
      elevationGainM: number;
    };
