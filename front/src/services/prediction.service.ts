import type {
  BatchPredictionResponse,
  PredictionInput,
  PredictionResponse,
} from "@/types/prediction";
import api from "./api";

export async function predictSingle(
  input: PredictionInput,
): Promise<PredictionResponse> {
  const { data } = await api.post<PredictionResponse>("/predictions", input);
  return data;
}

export async function predictBatch(
  file: File,
): Promise<BatchPredictionResponse> {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post<BatchPredictionResponse>(
    "/predictions/batch",
    formData,
    { headers: { "Content-Type": "multipart/form-data" }, timeout: 120000 },
  );
  return data;
}
