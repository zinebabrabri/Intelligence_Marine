export type RiskLevel = "Low" | "Moderate" | "High";

export interface Sample {
  id: string;
  site: string;
  region: string;
  lat: number;
  lng: number;
  temperature: number;
  ph: number;
  oxygen: number;
  nitrate: number;
  speciesRichness: number;
  tempAnomaly: number;
  thermalOxygenStress: number;
  tempStd: number;
  risk: RiskLevel;
  confidence: number;
  observedAt: string;
}

const SITES: Array<Omit<Sample, "id" | "risk" | "confidence" | "observedAt" | "temperature" | "ph" | "oxygen" | "nitrate" | "speciesRichness" | "tempAnomaly" | "thermalOxygenStress" | "tempStd">> = [
  { site: "Great Barrier Reef – Cairns", region: "Coral Sea", lat: -16.92, lng: 145.77 },
  { site: "Monterey Bay", region: "Pacific NE", lat: 36.6, lng: -121.9 },
  { site: "Aegean Shelf – Lesvos", region: "Mediterranean", lat: 39.1, lng: 26.55 },
  { site: "Galápagos – Isabela", region: "Pacific E", lat: -0.79, lng: -91.0 },
  { site: "Lofoten Banks", region: "Norwegian Sea", lat: 68.15, lng: 14.3 },
  { site: "Andaman Reefs", region: "Indian Ocean", lat: 11.7, lng: 92.7 },
  { site: "Cape Town Shelf", region: "South Atlantic", lat: -34.1, lng: 18.3 },
  { site: "Hokkaido Cold Front", region: "Pacific NW", lat: 42.5, lng: 141.5 },
  { site: "Patagonia Shelf", region: "South Atlantic", lat: -45.8, lng: -67.3 },
  { site: "Florida Keys", region: "Caribbean", lat: 24.7, lng: -81.0 },
  { site: "Maldives – Baa Atoll", region: "Indian Ocean", lat: 5.18, lng: 73.05 },
  { site: "Iceland Vestmann", region: "North Atlantic", lat: 63.4, lng: -20.3 },
];

function seeded(i: number) {
  // deterministic pseudo-random
  const x = Math.sin(i * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function riskFrom(stress: number, anomaly: number, richness: number, oxygen: number): { risk: RiskLevel; confidence: number } {
  const score = stress * 0.45 + Math.max(0, anomaly) * 0.25 + Math.max(0, 6 - oxygen) * 0.15 - richness * 0.01;
  const confidence = Math.min(0.98, 0.62 + Math.abs(score) * 0.08);
  if (score > 1.4) return { risk: "High", confidence };
  if (score > 0.6) return { risk: "Moderate", confidence };
  return { risk: "Low", confidence };
}

export const SAMPLES: Sample[] = Array.from({ length: 86 }, (_, i) => {
  const base = SITES[i % SITES.length];
  const r = seeded(i + 1);
  const r2 = seeded(i + 7);
  const temperature = +(14 + r * 18).toFixed(2);
  const ph = +(7.6 + (r2 - 0.5) * 0.7).toFixed(2);
  const oxygen = +(4 + r2 * 5).toFixed(2);
  const nitrate = +(0.1 + r * 4.2).toFixed(2);
  const speciesRichness = Math.round(8 + r2 * 42);
  const tempAnomaly = +((r - 0.4) * 3.4).toFixed(2);
  const thermalOxygenStress = +Math.max(0, tempAnomaly * (1 - oxygen / 10) * 1.2 + r * 0.4).toFixed(2);
  const tempStd = +(0.4 + r2 * 2.2).toFixed(2);
  const { risk, confidence } = riskFrom(thermalOxygenStress, tempAnomaly, speciesRichness, oxygen);
  const d = new Date(Date.now() - i * 86400000 * 2);
  return {
    id: `S-${(1000 + i).toString()}`,
    ...base,
    lat: base.lat + (r - 0.5) * 0.6,
    lng: base.lng + (r2 - 0.5) * 0.6,
    temperature, ph, oxygen, nitrate, speciesRichness, tempAnomaly, thermalOxygenStress, tempStd,
    risk, confidence: +confidence.toFixed(2),
    observedAt: d.toISOString(),
  };
});

export const ENV_TREND = Array.from({ length: 24 }, (_, i) => {
  const r = seeded(i + 20);
  return {
    month: new Date(2023, i % 12, 1).toLocaleString("en", { month: "short" }) + (i < 12 ? " '24" : " '25"),
    temperature: +(16 + Math.sin(i / 2) * 2.4 + r).toFixed(2),
    oxygen: +(7.5 - Math.sin(i / 3) * 0.9 - r * 0.3).toFixed(2),
    ph: +(8.05 - i * 0.012 + (r - 0.5) * 0.05).toFixed(3),
  };
});

export const BIODIVERSITY = Array.from({ length: 12 }, (_, i) => ({
  month: new Date(2025, i, 1).toLocaleString("en", { month: "short" }),
  shannon: +(2.4 + Math.sin(i / 1.5) * 0.4 + seeded(i + 33) * 0.2).toFixed(2),
  simpson: +(0.78 + Math.cos(i / 2) * 0.07).toFixed(2),
  species: Math.round(28 + Math.sin(i / 1.8) * 8 + seeded(i + 44) * 5),
}));

export const HEALTH_RADAR = [
  { axis: "Water Quality", score: 78 },
  { axis: "Biodiversity", score: 71 },
  { axis: "Thermal Stability", score: 64 },
  { axis: "Oxygenation", score: 82 },
  { axis: "Nutrient Balance", score: 58 },
  { axis: "Habitat Integrity", score: 69 },
];

export function predictRisk(input: {
  temperature: number; ph: number; oxygen: number; nitrate: number;
  speciesRichness: number; tempAnomaly: number; thermalOxygenStress: number; tempStd: number;
}) {
  const { risk, confidence } = riskFrom(input.thermalOxygenStress, input.tempAnomaly, input.speciesRichness, input.oxygen);
  // Feature contributions (mock SHAP)
  const contributions = [
    { feature: "Thermal-Oxygen Stress", value: +(input.thermalOxygenStress * 0.45).toFixed(3) },
    { feature: "Temperature Anomaly", value: +(Math.max(0, input.tempAnomaly) * 0.25).toFixed(3) },
    { feature: "Oxygen", value: +(Math.max(0, 6 - input.oxygen) * 0.15).toFixed(3) },
    { feature: "Nitrate", value: +(input.nitrate * 0.05).toFixed(3) },
    { feature: "Temperature Std", value: +(input.tempStd * 0.07).toFixed(3) },
    { feature: "pH Deviation", value: +(Math.abs(8.1 - input.ph) * 0.12).toFixed(3) },
    { feature: "Species Richness", value: +(-input.speciesRichness * 0.01).toFixed(3) },
    { feature: "Temperature", value: +(Math.max(0, input.temperature - 24) * 0.04).toFixed(3) },
  ].sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  return { risk, confidence, contributions };
}

export const FEATURE_IMPORTANCE = [
  { feature: "Thermal-Oxygen Stress", importance: 0.28 },
  { feature: "Temperature Anomaly", importance: 0.21 },
  { feature: "Dissolved Oxygen", importance: 0.14 },
  { feature: "pH Deviation", importance: 0.11 },
  { feature: "Species Richness", importance: 0.10 },
  { feature: "Temperature Std", importance: 0.07 },
  { feature: "Nitrate", importance: 0.05 },
  { feature: "Temperature", importance: 0.04 },
];
