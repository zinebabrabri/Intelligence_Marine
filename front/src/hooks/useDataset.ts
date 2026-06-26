import { useQuery } from "@tanstack/react-query";
import { queryDataset } from "@/services/dataset.service";
import type { DatasetQueryParams, PaginatedResponse, DatasetRow } from "@/types/dataset";

export function useDataset(params: DatasetQueryParams) {
  return useQuery<PaginatedResponse<DatasetRow>>({
    queryKey: ["dataset", params],
    queryFn: () => queryDataset(params),
    placeholderData: (prev) => prev,
  });
}
