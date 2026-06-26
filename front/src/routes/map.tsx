import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minimize2, MapPin, Filter, Loader2, Crosshair, Globe } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { RiskBadge } from "@/components/risk-badge";
import { useMapData } from "@/hooks/useAnalytics";
import { motion } from "framer-motion";
import { useI18n } from "@/i18n";
import type { RiskLevel } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Analyses cartographiques — Intelligence Marine" },
      { name: "description", content: "Visualisation géospatiale des échantillons environnementaux avec marqueurs colorés par risque." },
    ],
  }),
  component: MapPage,
});

const RISK_MAP: Record<string, RiskLevel> = {
  Faible: "Low",
  Modéré: "Moderate",
  Élevé: "High",
};

const RISK_LEVELS: RiskLevel[] = ["Low", "Moderate", "High"];

interface Point {
  latitude: number;
  longitude: number;
  risk: string;
  riskLevel: RiskLevel;
}

function MapPage() {
  const { t } = useI18n();
  const { data: geoData, isLoading } = useMapData();
  const [filters, setFilters] = useState<Record<RiskLevel, boolean>>({ Low: true, Moderate: true, High: true });
  const [query, setQuery] = useState("");
  const [full, setFull] = useState(false);
  const [selected, setSelected] = useState<Point | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);

  const points: Point[] = useMemo(() => (geoData ?? []).map((p) => ({
    ...p,
    riskLevel: RISK_MAP[p.risk] ?? "Low",
  })), [geoData]);

  const filtered = useMemo(() => points.filter((p) =>
    filters[p.riskLevel],
  ), [points, filters]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const L = (await import("leaflet")).default;
      if (!mounted || !containerRef.current) return;
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      if (!mapRef.current) {
        mapRef.current = L.map(containerRef.current, { worldCopyJump: true, zoomControl: true }).setView([20, 0], 2);
        L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
          attribution: '© OpenStreetMap, © CARTO', subdomains: "abcd", maxZoom: 19,
        }).addTo(mapRef.current);
        mapRef.current.__layer = L.layerGroup().addTo(mapRef.current);
      }
      const map = mapRef.current;
      map.__layer.clearLayers();

      if (filtered.length === 0) return;

      for (const p of filtered) {
        const color = p.riskLevel === "Low" ? "#10B981" : p.riskLevel === "Moderate" ? "#F59E0B" : "#EF4444";
        const radius = p.riskLevel === "High" ? 10 : p.riskLevel === "Moderate" ? 8 : 7;
        const marker = L.circleMarker([p.latitude, p.longitude], {
          radius,
          color, fillColor: color, fillOpacity: 0.55, weight: 2,
        });
        marker.bindTooltip(
          `<div style="font-family: system-ui; padding: 2px;">
            <div style="font-weight: 600; font-size: 12px; margin-bottom: 2px;">${p.latitude.toFixed(2)}, ${p.longitude.toFixed(2)}</div>
            <div style="display: flex; align-items: center; gap: 6px; font-size: 11px;">
              <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: ${color};"></span>
              ${p.risk}
            </div>
          </div>`,
          { direction: "top" },
        );
        marker.on("click", () => setSelected(p));
        marker.addTo(map.__layer);
      }
    })();
    return () => { mounted = false; };
  }, [filtered]);

  useEffect(() => { setTimeout(() => mapRef.current?.invalidateSize(), 200); }, [full]);

  return (
    <AppShell
      title={t("map.title")}
      subtitle={t("map.subtitle")}
    >
      <div className="grid lg:grid-cols-4 gap-4">
        <Card className="marine-card rounded-2xl lg:col-span-1 order-2 lg:order-1">
          <CardContent className="p-4 space-y-4">
            <div>
              <p className="text-[11px] uppercase tracking-widest text-muted-foreground/70 mb-2 flex items-center gap-1.5 font-medium">
                <Filter className="h-3.5 w-3.5" /> {t("map.riskFilter")}
              </p>
              <div className="space-y-1.5">
                {RISK_LEVELS.map((r) => (
                  <label key={r} className="flex items-center gap-2 text-sm cursor-pointer p-1.5 rounded-lg hover:bg-accent/30 transition-colors">
                    <input
                      type="checkbox"
                      checked={filters[r]}
                      onChange={(e) => setFilters((f) => ({ ...f, [r]: e.target.checked }))}
                      className="rounded border-border accent-primary"
                    />
                    <RiskBadge level={r} />
                  </label>
                ))}
              </div>
            </div>
            <div className="ocean-divider" />
            <div>
              <p className="text-[11px] uppercase tracking-widest text-muted-foreground/70 mb-2 flex items-center gap-1.5 font-medium">
                <Crosshair className="h-3.5 w-3.5" /> {t("map.coordSearch")}
              </p>
              <Input placeholder={t("map.searchPlaceholder")} value={query} onChange={(e) => setQuery(e.target.value)} className="border-border/60" />
            </div>
            <div className="ocean-divider" />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              {isLoading ? (
                <span className="flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> {t("common.loading")}</span>
              ) : (
                <span className="flex items-center gap-1"><Globe className="h-3 w-3 text-primary/60" /> {filtered.length} {t("map.samples")}</span>
              )}
              <Button size="sm" variant="ghost" onClick={() => setFull((v) => !v)} className="text-xs">
                {full ? <Minimize2 className="h-3.5 w-3.5 mr-1" /> : <Maximize2 className="h-3.5 w-3.5 mr-1" />}
                {full ? t("common.exit") : t("common.fullscreen")}
              </Button>
            </div>

            {selected && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-border/60 bg-card/50 p-3"
              >
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" />
                  <p className="text-sm font-medium truncate">{t("map.selectedLocation")}</p>
                </div>
                <p className="text-[11px] text-muted-foreground font-mono mt-1">
                  {selected.latitude.toFixed(4)}, {selected.longitude.toFixed(4)}
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <RiskBadge level={selected.riskLevel} />
                  <Badge variant="secondary" className="text-[10px]">{selected.risk}</Badge>
                </div>
              </motion.div>
            )}

            <div className="rounded-xl bg-muted/20 p-3">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground/60 mb-2 font-medium">{t("risk.legend")}</p>
              <div className="space-y-1.5">
                {[
                  { color: "#10B981", label: t("risk.low") },
                  { color: "#F59E0B", label: t("risk.moderate") },
                  { color: "#EF4444", label: t("risk.high") },
                ].map((l) => (
                  <div key={l.label} className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: l.color }} />
                    {l.label}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={cn(
          "marine-card rounded-2xl order-1 lg:order-2 overflow-hidden",
          full ? "fixed inset-4 z-50 lg:col-span-1" : "lg:col-span-3",
        )}>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="w-full h-[560px] flex items-center justify-center bg-muted/10">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">{t("map.loading")}</p>
                </div>
              </div>
            ) : (
              <div ref={containerRef} className={cn(
                "w-full rounded-2xl",
                full ? "h-[calc(100vh-2rem)]" : "h-[560px]",
              )} />
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
