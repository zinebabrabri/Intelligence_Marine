export interface OverviewResponse {
  total_samples: number;
  class_distribution: Record<string, number>;
  species_count: number;
  avg_oxygen: number;
  avg_nitrate: number;
  avg_ph: number;
  avg_richesse: number;
}

export interface GeoPoint {
  latitude: number;
  longitude: number;
  risk: string;
}

export interface GeoFeature {
  type: "Feature";
  geometry: {
    type: "Point";
    coordinates: [number, number];
  };
  properties: {
    risk: string;
  };
}

export interface GeoJSONResponse {
  type: "FeatureCollection";
  features: GeoFeature[];
}
