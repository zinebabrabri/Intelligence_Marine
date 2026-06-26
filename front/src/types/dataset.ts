export interface PaginatedResponse<T = Record<string, unknown>> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface DatasetQueryParams {
  page?: number;
  limit?: number;
  sort_by?: string;
  sort_desc?: boolean;
  risk?: string;
  species?: string;
  temperature_min?: number;
  temperature_max?: number;
  search?: string;
}

export interface DatasetRow {
  ph: number;
  o2: number;
  nitrate: number;

  temp_anomaly: number;
  thermal_oxygen_stress: number;
  std_temp: number;
  temporal_span: number;

  decimalLatitude: number;
  decimalLongitude: number;

  target_risk_category: string;
  predicted_risk: string;

  proba_Faible: number;
  proba_Modere: number;
  proba_Eleve: number;

  richesse_specifique: number;

  scientificName: string;
  class: string;
  year: number;
}