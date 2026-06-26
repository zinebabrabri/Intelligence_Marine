import { useQuery } from "@tanstack/react-query";
import { getModelInfo } from "@/services/model.service";
import type { ModelInfo } from "@/types/model";

export function useModelInfo() {
  return useQuery<ModelInfo>({
    queryKey: ["model", "info"],
    queryFn: getModelInfo,
    staleTime: 1000 * 60 * 60,
  });
}
