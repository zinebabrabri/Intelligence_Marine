import { useQuery } from "@tanstack/react-query";
import { getOverview, getMapData, getGeoJSON } from "@/services/analytics.service";
import type { GeoJSONResponse, GeoPoint, OverviewResponse } from "@/types/analytics";

export function useOverview() {
  return useQuery<OverviewResponse>({
    queryKey: ["analytics", "overview"],
    queryFn: getOverview,
  });
}

export function useMapData() {
  return useQuery<GeoPoint[]>({
    queryKey: ["analytics", "map"],
    queryFn: getMapData,
    staleTime: 1000 * 60 * 5,
  });
}

export function useGeoJSON() {
  return useQuery<GeoJSONResponse>({
    queryKey: ["analytics", "geojson"],
    queryFn: getGeoJSON,
    staleTime: 1000 * 60 * 5,
  });
}
