import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface PredictionItem {
  id: string;
  risk: string;
  confidence: number;
  latitude: number;
  longitude: number;
  scientificName: string;
  timestamp: string;
}

interface PredictionState {
  items: PredictionItem[];
  addItem: (item: Omit<PredictionItem, "id" | "timestamp">) => void;
  clearHistory: () => void;
}

export const usePredictionStore = create<PredictionState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item) =>
        set((state) => ({
          items: [
            {
              ...item,
              id: crypto.randomUUID(),
              timestamp: new Date().toISOString(),
            },
            ...state.items,
          ].slice(0, 10),
        })),
      clearHistory: () => set({ items: [] }),
    }),
    { name: "znb_prediction_history" },
  ),
);
