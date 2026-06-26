import type { GeoJSONResponse, GeoPoint, OverviewResponse } from "@/types/analytics";
import api from "./api";

export async function getOverview(): Promise<OverviewResponse> {
  const { data } = await api.get<OverviewResponse>("/analytics/overview");
  return data;
}

export async function getMapData(): Promise<GeoPoint[]> {
  const { data } = await api.get<GeoPoint[]>("/analytics/map");
  return data;
}

export async function getGeoJSON(): Promise<GeoJSONResponse> {
  const { data } = await api.get<GeoJSONResponse>("/analytics/geojson");
  return data;
}
