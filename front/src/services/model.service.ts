import type { ModelInfo } from "@/types/model";
import api from "./api";

export async function getModelInfo(): Promise<ModelInfo> {
  const { data } = await api.get<ModelInfo>("/predictions/model/info");
  return data;
}
