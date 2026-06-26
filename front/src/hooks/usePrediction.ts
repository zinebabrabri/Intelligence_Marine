import { useMutation } from "@tanstack/react-query";
import { predictSingle, predictBatch } from "@/services/prediction.service";
import type {
  BatchPredictionResponse,
  PredictionInput,
  PredictionResponse,
} from "@/types/prediction";

export function useSinglePrediction() {
  return useMutation<PredictionResponse, Error, PredictionInput>({
    mutationFn: predictSingle,
  });
}

export function useBatchPrediction() {
  return useMutation<BatchPredictionResponse, Error, File>({
    mutationFn: predictBatch,
  });
}
