import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RiskBadge } from "@/components/risk-badge";
import { useMemo, useState } from "react";
import { ArrowUpDown, Download, FileSpreadsheet, Loader2, Search, Database } from "lucide-react";
import Papa from "papaparse";
import { motion } from "framer-motion";
import { useDataset } from "@/hooks/useDataset";
import type { RiskLevel } from "@/lib/mock-data";
import type { DatasetRow } from "@/types/dataset";
import { useOverview } from "@/hooks/useAnalytics";
import { useI18n } from "@/i18n";

const RISK_MAP: Record<string, RiskLevel> = {
  Faible: "Low",
  Modéré: "Moderate",
  Élevé: "High",
};

const RISK_REVERSE: Record<string, string> = {
  All: "",
  Low: "Faible",
  Moderate: "Modéré",
  High: "Élevé",
};

export const Route = createFileRoute("/dataset")({
  head: () => ({
    meta: [
      { title: "Exploration des données — Intelligence Marine" },
      { name: "description", content: "Parcourez, filtrez et exportez le jeu de données de surveillance écologique." },
    ],
  }),
  component: DatasetPage,
});

type SortKey = keyof DatasetRow;
const PAGE = 12;

function DatasetPage() {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [risk, setRisk] = useState<string>("All");
  const [sort, setSort] = useState<{ k: SortKey; dir: "asc" | "desc" }>({ k: "ph", dir: "asc" });
  const [page, setPage] = useState(1);

  const queryRisk = risk !== "All" ? RISK_REVERSE[risk] ?? "" : undefined;
  const { data, isLoading } = useDataset({
    page,
    limit: PAGE,
    sort_by: sort.k,
    sort_desc: sort.dir === "desc",
    risk: queryRisk || undefined,
    search: q || undefined,
  });
  const { data: overview } = useOverview();

  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.total_pages ?? 1;

  const exportCSV = () => {
    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    download(blob, "donnees-minerales-marines.csv");
  };
  const exportXLS = () => {
    const headers = Object.keys(rows[0] || {});
    const tsv = [headers.join("\t"), ...rows.map((r) => headers.map((h) => (r as any)[h]).join("\t"))].join("\n");
    download(new Blob([tsv], { type: "application/vnd.ms-excel" }), "donnees-minerales-marines.xls");
  };

 const Th = ({ k, children }: { k: SortKey; children: React.ReactNode }) => (
<th className="px-6 py-4 text-left font-semibold text-slate-600 whitespace-nowrap min-w-[120px] border-r border-slate-200/40 last:border-r-0 bg-slate-50">
    <button
      onClick={() =>
        setSort((s) => ({
          k,
          dir: s.k === k && s.dir === "asc" ? "desc" : "asc",
        }))
      }
      className="inline-flex items-center gap-2 hover:text-foreground transition-colors"
    >
      {children}
      <ArrowUpDown className="h-3.5 w-3.5 opacity-60" />
    </button>
  </th>
);

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.04 } },
  };
  const itemAnim = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] as [number, number, number, number] } },
  };

  return (
    <AppShell
      title={t("dataset.title")}
      subtitle={t("dataset.subtitle")}
    >
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-4">
        <motion.div variants={itemAnim} className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { l: t("dataset.records"), v: total.toLocaleString("fr-FR"), icon: Database },
            { l: t("dataset.completeness"), v: "99,4 %", icon: Database },
            { l: t("dataset.duplicates"), v: "0", icon: Database },
            { l: t("dataset.speciesCount"), v: overview?.species_count?.toLocaleString("fr-FR") ?? "—", icon: Database },
          ].map((s) => (
            <Card key={s.l} className="kpi-card rounded-2xl">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[11px] uppercase tracking-widest text-muted-foreground/70 font-medium">{s.l}</p>
                  <s.icon className="h-3.5 w-3.5 text-muted-foreground/40" />
                </div>
                <p className="mt-1 text-xl font-display font-bold tracking-tight">{s.v}</p>
              </CardContent>
            </Card>
          ))}
        </motion.div>

        <motion.div variants={itemAnim}>
          <Card className="marine-card rounded-2xl overflow-hidden">
            <CardContent className="p-4">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
                  <Input
                    placeholder={t("dataset.searchPlaceholder")}
                    value={q}
                    onChange={(e) => { setQ(e.target.value); setPage(1); }}
                    className="pl-9 border-border/60"
                  />
                </div>
                <div className="flex items-center gap-1">
                  {(["All", "Low", "Moderate", "High"] as const).map((r) => (
                    <Button
                      key={r}
                      size="sm"
                      variant={risk === r ? "default" : "outline"}
                      onClick={() => { setRisk(r); setPage(1); }}
                      className={risk === r ? "bg-primary text-primary-foreground" : "border-border/60"}
                    >
                      {r === "All" ? t("common.all") : r === "Low" ? t("risk.low") : r === "Moderate" ? t("risk.moderate") : t("risk.high")}
                    </Button>
                  ))}
                </div>
                <Button size="sm" variant="outline" onClick={exportCSV} className="border-border/60">
                  <Download className="h-4 w-4 mr-1.5" /> CSV
                </Button>
                <Button size="sm" variant="outline" onClick={exportXLS} className="border-border/60">
                  <FileSpreadsheet className="h-4 w-4 mr-1.5" /> Excel
                </Button>
              </div>

              <div className="overflow-auto rounded-xl border border-border/60">
<table className="w-full table-auto border-separate border-spacing-x-5 border-spacing-y-1">
                    <thead>
                    <tr>
                       <Th k="temp_anomaly">{t("dataset.columns.anomaly")}</Th>
                      <Th k="ph">{t("dataset.columns.ph")}</Th>
                      <Th k="o2">{t("dataset.columns.o2")}</Th>
                      <Th k="nitrate">{t("dataset.columns.nitrate")}</Th>
                      <Th k="richesse_specifique">{t("dataset.columns.species")}</Th>
                      <Th k="thermal_oxygen_stress">{t("dataset.columns.stress")}</Th>
                      <Th k="target_risk_category">{t("dataset.columns.risk")}</Th>
                      <Th k="scientificName">{t("dataset.columns.speciesName")}</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading && (
                      <tr><td colSpan={9} className="text-center py-12 text-muted-foreground">
                        <Loader2 className="h-5 w-5 animate-spin mx-auto" />
                      </td></tr>
                    )}
                    {!isLoading && rows.length === 0 && (
                      <tr><td colSpan={9} className="text-center py-12 text-muted-foreground">
                        <div className="flex flex-col items-center gap-2">
                          <Search className="h-5 w-5 opacity-40" />
                          <span className="text-sm">{t("dataset.noMatches")}</span>
                        </div>
                      </td></tr>
                    )}
                    {rows.map((s, i) => (
<tr
  key={i}
  className="
    border-b border-slate-100
    odd:bg-white
    even:bg-slate-50/40
    hover:bg-sky-50/50
    transition-colors
  "
>                        <td className="px-6 py-3 font-mono text-sm whitespace-nowrap border-r border-slate-200/30 last:border-r-0">{s.temp_anomaly?.toFixed(2) ?? "—"}</td>
                        <td className="px-6 py-3 font-mono text-sm whitespace-nowrap border-r border-slate-200/30 last:border-r-0">{s.ph?.toFixed(2) ?? "—"}</td>
                        <td className="px-6 py-3 font-mono text-sm whitespace-nowrap border-r border-slate-200/30 last:border-r-0">{s.o2?.toFixed(1) ?? "—"}</td>
                        <td className="px-6 py-3 font-mono text-sm whitespace-nowrap border-r border-slate-200/30 last:border-r-0">{s.nitrate?.toFixed(4) ?? "—"}</td>
                        <td className="px-6 py-3 font-mono text-sm whitespace-nowrap border-r border-slate-200/30 last:border-r-0">{s.richesse_specifique}</td>
                        <td className="px-6 py-3 font-mono text-sm whitespace-nowrap border-r border-slate-200/30 last:border-r-0">{s.thermal_oxygen_stress?.toFixed(3) ?? "—"}</td>
                        <td><RiskBadge
                   level={RISK_MAP[s.target_risk_category] ?? "Low"}/></td>
                        <td className="px-6 py-3 font-mono text-sm whitespace-nowrap border-r border-slate-200/30 last:border-r-0" title={s.scientificName}>{s.scientificName ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between mt-4 text-sm">
                <span className="text-muted-foreground/70">
                  {t("common.page")} <span className="font-medium text-foreground/80">{page}</span> {t("common.of")} {totalPages} · {total.toLocaleString("fr-FR")} {t("common.rows")}
                </span>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page === 1 || isLoading}
                    onClick={() => setPage((p) => p - 1)}
                    className="border-border/60"
                  >
                    {t("common.previous")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page === totalPages || isLoading}
                    onClick={() => setPage((p) => p + 1)}
                    className="border-border/60"
                  >
                    {t("common.next")}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </AppShell>
  );
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
