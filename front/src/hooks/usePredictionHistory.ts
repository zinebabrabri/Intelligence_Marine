import { usePredictionStore } from "@/stores/predictionStore";
import type { PredictionItem } from "@/stores/predictionStore";

export type { PredictionItem };

export function usePredictionHistory() {
  const items = usePredictionStore((s) => s.items);
  const addItem = usePredictionStore((s) => s.addItem);
  const clearHistory = usePredictionStore((s) => s.clearHistory);
  return { items, addItem, clearHistory };
}
