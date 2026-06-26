import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sun, Moon, Globe, Database, Cpu, Loader2, Settings2 } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { useModelInfo } from "@/hooks/useModel";
import { useOverview } from "@/hooks/useAnalytics";
import { motion } from "framer-motion";
import { useI18n } from "@/i18n";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Paramètres — Intelligence Marine" },
      { name: "description", content: "Configurez le modèle, le jeu de données, le thème et les préférences de l'application." },
    ],
  }),
  component: SettingsPage,
});

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};
const itemAnim = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] as [number, number, number, number] } },
};

function SettingsPage() {
  const { t } = useI18n();
  const { theme, toggle } = useTheme();
  const { data: modelInfo, isLoading: modelLoading } = useModelInfo();
  const { data: overview, isLoading: overviewLoading } = useOverview();

  return (
    <AppShell
      title={t("settings.title")}
      subtitle={t("settings.subtitle")}
    >
      <motion.div variants={container} initial="hidden" animate="show" className="grid lg:grid-cols-2 gap-4">
        <motion.div variants={itemAnim}>
          <Card className="marine-card rounded-2xl overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" />
                {t("settings.modelInfo")}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-0">
              {modelLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                </div>
              ) : modelInfo ? (
                <>
                  <Row k={t("settings.architecture")} v="Random Forest Classifier" />
                  <Row k={t("settings.features")} v={<Badge variant="secondary">{modelInfo.features?.length ?? 0} {t("settings.features")}</Badge>} />
                  <Row k={t("settings.classes")} v={modelInfo.classes?.join(" · ") ?? "—"} />
                  <Row k={t("settings.trainAccuracy")} v={`${((modelInfo.acc_train ?? 0) * 100).toFixed(2)} %`} />
                  <Row k={t("settings.testAccuracy")} v={`${((modelInfo.acc_test ?? 0) * 100).toFixed(2)} %`} />
                  <Row k={t("settings.cvMean")} v={`${((modelInfo.cv_mean ?? 0) * 100).toFixed(2)} %`} />
                  <Row k={t("settings.cvStd")} v={`±${((modelInfo.cv_std ?? 0) * 100).toFixed(2)} %`} />
                  <Row k={t("settings.balancedAccuracy")} v={`${((modelInfo.balanced_acc ?? 0) * 100).toFixed(2)} %`} />
                  <Row k="AUC Moyen" v={`${((modelInfo.auc_moyen ?? 0) * 100).toFixed(2)} %`} />
                </>
              ) : (
                <p className="text-muted-foreground text-center py-4">{t("settings.noModelInfo")}</p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemAnim}>
          <Card className="marine-card rounded-2xl overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display flex items-center gap-2">
                <Database className="h-4 w-4 text-secondary" />
                {t("settings.datasetInfo")}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-0">
              {overviewLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-secondary" />
                </div>
              ) : overview ? (
                <>
                  <Row k={t("settings.totalSamples")} v={overview.total_samples?.toLocaleString("fr-FR") ?? "—"} />
                  <Row k={t("settings.features")} v={t("settings.featureCount")} />
                  <Row k={t("dataset.speciesCount")} v={overview.species_count?.toLocaleString("fr-FR") ?? "—"} />
                  <Row k={t("predict.oxygen")} v={`${overview.avg_oxygen?.toFixed(2) ?? "—"} mg/L`} />
                  <Row k={t("predict.phLevel")} v={overview.avg_ph?.toFixed(2) ?? "—"} />
                  <Row k={t("predict.nitrate")} v={`${overview.avg_nitrate?.toFixed(4) ?? "—"} mg/L`} />
                  <Row k={t("dashboard.speciesCount")} v={overview.avg_richesse?.toFixed(1) ?? "—"} />
                </>
              ) : (
                <p className="text-muted-foreground text-center py-4">{t("settings.noDatasetInfo")}</p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemAnim}>
          <Card className="marine-card rounded-2xl overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display">{t("settings.appearance")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{t("settings.theme")}</p>
                  <p className="text-xs text-muted-foreground/70">{t("settings.themeDesc")}</p>
                </div>
                <Button variant="outline" onClick={toggle} className="border-border/60">
                  {theme === "dark" ? <><Sun className="h-4 w-4 mr-2" /> {t("settings.lightMode")}</> : <><Moon className="h-4 w-4 mr-2" /> {t("settings.darkMode")}</>}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemAnim}>
          <Card className="marine-card rounded-2xl overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display flex items-center gap-2">
                <Settings2 className="h-4 w-4 text-muted-foreground" />
                {t("settings.application")}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-0">
              <Row k={t("settings.language")} v={t("settings.languageValue")} />
              <Row k={t("settings.units")} v={t("settings.unitsValue")} />
              <Row k={t("settings.timezone")} v={t("settings.timezoneValue")} />
              <Row k={t("settings.telemetry")} v={<Badge variant="secondary">{t("settings.telemetryValue")}</Badge>} />
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </AppShell>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border/30 last:border-0">
      <span className="text-muted-foreground/80 text-xs">{k}</span>
      <span className="font-medium text-sm">{v}</span>
    </div>
  );
}
