import type { DatasetQueryParams, PaginatedResponse } from "@/types/dataset";
import type { DatasetRow } from "@/types/dataset";
import api from "./api";

export async function queryDataset(
  params: DatasetQueryParams,
): Promise<PaginatedResponse<DatasetRow>> {
  const { data } = await api.get<PaginatedResponse<DatasetRow>>("/dataset", {
    params,
  });
  return data;
}
