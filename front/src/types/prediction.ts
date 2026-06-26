export interface PredictionInput {
  ph: number;
  o2: number;
  nitrate: number;
  temp_anomaly: number;
  thermal_oxygen_stress: number;
  std_temp: number;
  temporal_span: number;
  decimalLatitude: number;
  decimalLongitude: number;
}

export interface SpeciesInfo {
  scientificName: string;
  class: string;
}

export interface PredictionResponse {
  prediction_id: string;
  risk: string;
  confidence: number;
  probabilities: Record<string, number>;
  proba_Faible: number;
  proba_Modere: number;
  proba_Eleve: number;
  target_risk_category: string;
  richesse_specifique: number;
  scientificName: string;
  class: string;
  year: number;
  latitude: number;
  longitude: number;
  timestamp: string;
  species_list: SpeciesInfo[];
}

export interface BatchPredictionItem {
  row: number;
  risk: string;
  confidence: number;
  probabilities: Record<string, number>;
}

export interface BatchPredictionResponse {
  processed_rows: number;
  failed_rows: number;
  risk_distribution: Record<string, number>;
  avg_confidence: number;
  predictions: BatchPredictionItem[];
}

export const PREDICTION_FEATURES = [
  "ph",
  "o2",
  "nitrate",
  "temp_anomaly",
  "thermal_oxygen_stress",
  "std_temp",
  "temporal_span",
  "decimalLatitude",
  "decimalLongitude",
] as const;
