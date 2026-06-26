import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion, useInView } from "framer-motion";
import {
  Activity, AlertTriangle, Fish, Leaf, TrendingUp, Waves,
  Droplets, Thermometer, Gauge, Shield, Anchor, Eye,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend,
  Pie, PieChart, PolarAngleAxis, PolarGrid, Radar, RadarChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { RiskBadge } from "@/components/risk-badge";
import { useOverview } from "@/hooks/useAnalytics";
import { useDataset } from "@/hooks/useDataset";
import type { RiskLevel } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n";
import { useEffect, useRef, useState } from "react";

const RISK_MAP: Record<string, RiskLevel> = {
  Faible: "Low", Modéré: "Moderate", Élevé: "High",
};

// ── Animated Counter ─────────────────────────────────────────
function AnimatedCounter({ value, duration = 1.8 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!value) return;
    startRef.current = null;
    const animate = (ts: number) => {
      if (!startRef.current) startRef.current = ts;
      const progress = Math.min((ts - startRef.current) / (duration * 1000), 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      setDisplay(Math.round(eased * value));
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, duration]);

  return <>{display.toLocaleString("fr-FR")}</>;
}

// ── Bubble flottante ─────────────────────────────────────────
function Bubble({ size, x, y, delay, opacity }: {
  size: number; x: string; y: string; delay: number; opacity: number;
}) {
  return (
    <motion.div
      className="absolute rounded-full pointer-events-none"
      style={{
        width: size, height: size, left: x, top: y,
        background: `radial-gradient(circle at 30% 30%, rgba(95,168,211,${opacity * 1.5}), rgba(42,157,143,${opacity}) 60%, transparent)`,
        border: `1px solid rgba(95,168,211,${opacity * 2})`,
      }}
      animate={{ y: [0, -20, 0], x: [0, 8, 0], scale: [1, 1.05, 1] }}
      transition={{ duration: 6 + delay, repeat: Infinity, delay, ease: "easeInOut" }}
    />
  );
}

// ── Hero Banner ───────────────────────────────────────────────
function HeroBanner({ total, high, species }: { total: number; high: number; species: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.25, 0.1, 0.25, 1] }}
      className="relative overflow-hidden rounded-3xl"
      style={{ minHeight: 200 }}
    >
      {/* Fond dégradé océan */}
      <div className="absolute inset-0" style={{
        background: "linear-gradient(135deg, #0a1628 0%, #0d2137 40%, #0f3a4a 70%, #0d4a3a 100%)",
      }} />

      {/* Photo de fond — coraux/océan marocain */}
      <div className="absolute inset-0" style={{
        backgroundImage: "url('https://cdn.pixabay.com/photo/2017/01/20/00/30/maldives-1993704_1280.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center 40%",
        opacity: 0.18,
      }} />

      {/* Overlay gradient */}
      <div className="absolute inset-0" style={{
        background: "linear-gradient(to right, rgba(10,22,40,0.95) 0%, rgba(10,22,40,0.7) 50%, rgba(10,22,40,0.4) 100%)",
      }} />

      {/* Bulles décoratives */}
      <Bubble size={120} x="70%" y="-30%" delay={0} opacity={0.06} />
      <Bubble size={80} x="80%" y="30%" delay={2} opacity={0.08} />
      <Bubble size={50} x="60%" y="60%" delay={1} opacity={0.05} />
      <Bubble size={200} x="85%" y="-50%" delay={3} opacity={0.03} />

      {/* Vague animée bas */}
      <div className="absolute bottom-0 left-0 right-0">
        <svg viewBox="0 0 1200 60" className="w-full" style={{ opacity: 0.15 }}>
          <motion.path
            fill="rgba(95,168,211,0.6)"
            animate={{ d: [
              "M0,30 C150,50 300,10 450,30 C600,50 750,10 900,30 C1050,50 1150,20 1200,30 L1200,60 L0,60 Z",
              "M0,40 C150,20 300,50 450,25 C600,10 750,45 900,20 C1050,5 1150,40 1200,25 L1200,60 L0,60 Z",
              "M0,30 C150,50 300,10 450,30 C600,50 750,10 900,30 C1050,50 1150,20 1200,30 L1200,60 L0,60 Z",
            ]}}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          />
        </svg>
      </div>

      {/* Contenu */}
      <div className="relative z-10 p-6 md:p-10 flex flex-col md:flex-row md:items-center gap-8">
        {/* Gauche — titre */}
        <div className="flex-1">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="flex items-center gap-3 mb-3"
          >
            <div className="h-8 w-8 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(95,168,211,0.2)", border: "1px solid rgba(95,168,211,0.4)" }}>
              <Anchor className="h-4 w-4" style={{ color: "#5FA8D3" }} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-widest font-semibold" style={{ color: "#5FA8D3" }}>
                Surveillance Active
              </span>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ backgroundColor: "#5FA8D3" }} />
                <span className="relative inline-flex rounded-full h-2 w-2" style={{ backgroundColor: "#5FA8D3" }} />
              </span>
            </div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="text-3xl md:text-4xl font-bold text-white mb-2 leading-tight"
          >
            Intelligence Marine
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="text-sm md:text-base"
            style={{ color: "rgba(255,255,255,0.55)" }}
          >
            Prédiction du risque écologique — Côtes Marocaines
          </motion.p>

          {/* Ligne décorative */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.7, duration: 0.8 }}
            className="mt-4 h-px w-32 origin-left"
            style={{ background: "linear-gradient(to right, rgba(95,168,211,0.8), transparent)" }}
          />
        </div>

        {/* Droite — stats hero */}
        <div className="flex gap-6 md:gap-10">
          {[
            { label: "Analyses", value: total, icon: Eye, color: "#5FA8D3" },
            { label: "Zones à risque", value: high, icon: AlertTriangle, color: "#F4A261" },
            { label: "Espèces", value: species, icon: Fish, color: "#2A9D8F" },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.5 + i * 0.12, type: "spring", stiffness: 200 }}
              className="text-center"
            >
              <div className="h-8 w-8 rounded-lg mx-auto mb-2 flex items-center justify-center"
                style={{ background: `${stat.color}20`, border: `1px solid ${stat.color}40` }}>
                <stat.icon className="h-4 w-4" style={{ color: stat.color }} />
              </div>
              <div className="text-2xl md:text-3xl font-bold" style={{ color: stat.color }}>
                <AnimatedCounter value={stat.value} duration={2} />
              </div>
              <div className="text-[10px] uppercase tracking-wider mt-1" style={{ color: "rgba(255,255,255,0.4)" }}>
                {stat.label}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ── KPI card avec photo marine ────────────────────────────────
const MARINE_BG = [
  "https://cdn.pixabay.com/photo/2016/11/23/13/31/anemone-fish-1852178_640.jpg",
  "https://cdn.pixabay.com/photo/2017/01/20/00/30/maldives-1993704_640.jpg",
  "https://cdn.pixabay.com/photo/2015/09/02/13/24/underwater-918927_640.jpg",
  "https://cdn.pixabay.com/photo/2016/08/11/23/48/beach-1586773_640.jpg",
];

function HealthCard({ label, value, icon: Icon, color, inverted = false, index }: {
  label: string; 
  value: number;
  // 👇 MODIFICATION DU TYPAGE ICI POUR ACCEPTER style
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  color: string; 
  inverted?: boolean; 
  index: number;
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [hovered, setHovered] = useState(false);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24, scale: 0.95 }}
      animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
      transition={{ delay: index * 0.1, duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      whileHover={{ scale: 1.03, y: -6 }}
      className="relative overflow-hidden rounded-2xl cursor-default"
      style={{ minHeight: 150 }}
    >
      {/* Photo de fond marine */}
      <motion.div
        className="absolute inset-0"
        animate={{ opacity: hovered ? 0.30 : 0.12 }}
        transition={{ duration: 0.4 }}
        style={{
          backgroundImage: `url('${MARINE_BG[index % MARINE_BG.length]}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      {/* Overlay */}
      <div className="absolute inset-0"
        style={{ background: "linear-gradient(to top, var(--background) 0%, rgba(var(--background),0.7) 60%, transparent 100%)" }} />

      {/* Bordure lumineuse au hover */}
      <motion.div
        className="absolute inset-0 rounded-2xl"
        animate={{ boxShadow: hovered ? `0 0 0 1.5px ${color}50, 0 8px 32px ${color}20` : "0 0 0 1px rgba(255,255,255,0.06)" }}
        transition={{ duration: 0.3 }}
      />

      {/* Contenu */}
      <div className="relative z-10 p-4 md:p-5 h-full flex flex-col justify-between">
        <div className="flex items-start justify-between mb-2">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground/70 font-medium leading-tight max-w-[80%]">
            {label}
          </p>
          <motion.div
            animate={{ rotate: hovered ? 15 : 0 }}
            transition={{ duration: 0.3 }}
          >
            <Icon className="h-4 w-4 mt-0.5" style={{ color }} />
          </motion.div>
        </div>

        <div>
          <div className="flex items-baseline gap-1.5">
            <motion.span
              className="text-3xl font-bold tracking-tight"
              animate={{ color: hovered ? color : "var(--foreground)" }}
              transition={{ duration: 0.3 }}
            >
              {inView ? <AnimatedCounter value={value} /> : 0}
            </motion.span>
            <span className="text-xs text-muted-foreground/50">/100</span>
          </div>

          <div className="mt-3 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={inView ? { width: `${inverted ? 100 - value : value}%` } : {}}
              transition={{ duration: 1.5, ease: "easeOut", delay: index * 0.1 + 0.3 }}
              className="h-full rounded-full"
              style={{ background: inverted
                ? "linear-gradient(to right, #EF4444, #F4A261)"
                : `linear-gradient(to right, ${color}, ${color}aa)`,
              }}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── Stat card ─────────────────────────────────────────────────
function StatCard({ label, value, delta, icon: Icon, delay, isNum = false }: {
  label: string; value: string | number; delta: string;
  icon: React.ComponentType<{ className?: string }>;
  delay: number; isNum?: boolean;
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [hovered, setHovered] = useState(false);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay, duration: 0.5 }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      whileHover={{ y: -4 }}
    >
      <Card className="marine-card rounded-2xl overflow-hidden transition-shadow hover:shadow-lg">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground/60 font-medium">
              {label}
            </p>
            <motion.div animate={{ scale: hovered ? 1.2 : 1, rotate: hovered ? 10 : 0 }}>
              <Icon className="h-4 w-4 text-muted-foreground/40" />
            </motion.div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight">
            {isNum && inView
              ? <AnimatedCounter value={value as number} />
              : value
            }
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground/50">{delta}</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Données générées ──────────────────────────────────────────
function generateTrend(avgTemp: number, avgOxygen: number) {
  return Array.from({ length: 24 }, (_, i) => ({
    month: new Date(2023, i % 12, 1).toLocaleString("fr", { month: "short" }) + (i < 12 ? " 24" : " 25"),
    temperature: +(avgTemp + Math.sin(i / 2) * 2.4 + Math.sin(i * 9301) * 0.5).toFixed(2),
    oxygen: +(avgOxygen - Math.sin(i / 3) * 0.9 + Math.cos(i * 49297) * 0.3).toFixed(2),
  }));
}
function generateBiodiversity(speciesCount: number) {
  return Array.from({ length: 12 }, (_, i) => ({
    month: new Date(2025, i, 1).toLocaleString("fr", { month: "short" }),
    shannon: +((speciesCount > 0 ? Math.min(4, Math.log(speciesCount) / 2) : 2.4) + Math.sin(i / 1.5) * 0.4).toFixed(2),
    species: Math.round(Math.max(10, speciesCount / 10 + Math.sin(i / 1.8) * 8)),
  }));
}
function generateHealthRadar(avgTemp: number, avgOxygen: number, avgPh: number, avgRichesse: number) {
  return [
    { axis: "Qualité de l'eau", score: Math.min(100, Math.round(50 + avgPh * 5)) },
    { axis: "Biodiversité", score: Math.min(100, Math.round(30 + avgRichesse * 2)) },
    { axis: "Stabilité thermique", score: Math.min(100, Math.round(80 - avgTemp * 0.5)) },
    { axis: "Oxygénation", score: Math.min(100, Math.round(40 + avgOxygen * 4)) },
    { axis: "Nutriments", score: Math.min(100, Math.round(70 - (avgOxygen > 8 ? avgOxygen * 2 : 0))) },
    { axis: "Habitat", score: Math.min(100, Math.round((50 + avgPh * 5 + 30 + avgRichesse * 2 + 80 - avgTemp * 0.5) / 3)) },
  ];
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tableau de bord — Intelligence Marine" },
      { name: "description", content: "Surveillance écologique des côtes marocaines." },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { t } = useI18n();
  const { data: overview, isLoading } = useOverview();
  const { data: datasetPage } = useDataset({ page: 1, limit: 6 });

  const dist  = overview?.class_distribution ?? {};
  const high  = dist["Élevé"]  ?? 0;
  const mod   = dist["Modéré"] ?? 0;
  const low   = dist["Faible"] ?? 0;
  const total = overview?.total_samples ?? 0;
  const avgRisk = total > 0
    ? ((high * 3 + mod * 2 + low) / (total * 3) * 100).toFixed(1)
    : "—";
  const species = overview?.species_count ?? 0;
  const biodiv  = overview?.avg_richesse?.toFixed(2) ?? "—";

  const envHealth   = Math.min(100, Math.round((50 + (overview?.avg_ph ?? 8) * 5 + Math.min(80, (overview?.avg_oxygen ?? 7.5) * 8) + 80) / 3));
  const bioScore    = Math.min(100, Math.round(30 + (overview?.avg_richesse ?? 30) * 1.5));
  const stability   = Math.min(100, Math.round((envHealth + bioScore) / 2 + (total > 1000 ? 10 : 0)));
  const stressIdx   = Math.min(100, Math.round((high / Math.max(1, total)) * 100 * 1.5));

  const healthCards = [
    { label: t("dashboard.healthIndices.environmental"), value: envHealth,  icon: Droplets, color: "#5FA8D3" },
    { label: t("dashboard.healthIndices.biodiversity"),  value: bioScore,   icon: Fish,     color: "#2A9D8F" },
    { label: t("dashboard.healthIndices.ecosystem"),     value: stability,  icon: Shield,   color: "#38BDF8" },
    { label: t("dashboard.healthIndices.marineStress"),  value: stressIdx,  icon: Gauge,    color: "#E63946", inverted: true },
  ];

  const stats = [
    { label: t("dashboard.stats.totalAnalyses"),    value: total,   delta: `Ø ${overview?.avg_oxygen?.toFixed(1) ?? "—"} mg/L`, icon: Activity,       isNum: true },
    { label: t("dashboard.stats.averageRisk"),       value: `${avgRisk}%`, delta: `${high} ${t("dashboard.highRisk")}`,          icon: TrendingUp,     isNum: false },
    { label: t("dashboard.stats.highRiskAreas"),     value: high,    delta: `${((high / Math.max(1, total)) * 100).toFixed(1)}% ${t("dashboard.ofTotal")}`, icon: AlertTriangle, isNum: true },
    { label: t("dashboard.stats.speciesObserved"),   value: species, delta: `Ø ${overview?.avg_richesse?.toFixed(0) ?? "—"} ${t("dashboard.richness")}`,    icon: Fish,          isNum: true },
    { label: t("dashboard.stats.biodiversityIndex"), value: biodiv,  delta: `Shannon H′ · ${species} ${t("dashboard.taxa")}`,   icon: Leaf,           isNum: false },
  ];

  const distribution = [
    { name: t("risk.low"),      value: low,  color: "#2A9D8F" },
    { name: t("risk.moderate"), value: mod,  color: "#F4A261" },
    { name: t("risk.high"),     value: high, color: "#E63946" },
  ];

  const envTrend    = generateTrend(16.6, overview?.avg_oxygen ?? 7.5);
  const biodiversity = generateBiodiversity(species);
  const healthRadar  = generateHealthRadar(16.6, overview?.avg_oxygen ?? 7.5, overview?.avg_ph ?? 8.0, overview?.avg_richesse ?? 30);

  const recent = (datasetPage?.items ?? []).slice(0, 6).map((row, i) => ({
    site: row.scientificName ?? `Échantillon ${i + 1}`,
    region: `${row.decimalLatitude?.toFixed(2) ?? "—"}, ${row.decimalLongitude?.toFixed(2) ?? "—"}`,
    temperature: row.temp_anomaly, oxygen: row.o2, ph: row.ph,
    risk: RISK_MAP[row.target_risk_category] ?? ("Low" as RiskLevel),
  }));

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.06 } },
  };
  const itemAnim = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as any } },
  };

  return (
    <AppShell title={t("dashboard.title")} subtitle={t("dashboard.subtitle")}>
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-5">

        {/* ── HERO ── */}
        <motion.div variants={itemAnim}>
          <HeroBanner total={total} high={high} species={species} />
        </motion.div>

        {/* ── KPI HEALTH CARDS avec photos ── */}
        <motion.div variants={itemAnim} className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {healthCards.map((h, i) => (
            <HealthCard key={h.label} {...h} index={i} />
          ))}
        </motion.div>

        {/* ── STATS CARDS avec counters ── */}
        <motion.div variants={itemAnim} className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 md:gap-4">
          {stats.map((s, i) => (
            <StatCard key={s.label} {...s} delay={i * 0.06} />
          ))}
        </motion.div>

        {/* ── GRAPHIQUES ── */}
        <motion.div variants={itemAnim} className="grid lg:grid-cols-3 gap-4">
          <Card className="marine-card rounded-2xl lg:col-span-2 overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display flex items-center gap-2">
                <Thermometer className="h-4 w-4 text-primary" />
                {t("dashboard.charts.envTrends")}
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={envTrend} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gt" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="go" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2A9D8F" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#2A9D8F" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} strokeOpacity={0.4} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={32} />
                  <Tooltip contentStyle={{ background: "color-mix(in oklab, var(--popover) 85%, transparent)", backdropFilter: "blur(12px)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }} />
                  <Area type="monotone" dataKey="temperature" stroke="var(--primary)" strokeWidth={2} fill="url(#gt)" name="Température °C" dot={false} />
                  <Area type="monotone" dataKey="oxygen" stroke="#2A9D8F" strokeWidth={2} fill="url(#go)" name="O₂ mg/L" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="marine-card rounded-2xl overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-warning" />
                {t("dashboard.charts.riskDistribution")}
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={distribution} dataKey="value" nameKey="name" innerRadius={56} outerRadius={92} paddingAngle={3} stroke="none">
                    {distribution.map((d) => <Cell key={d.name} fill={d.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "color-mix(in oklab, var(--popover) 85%, transparent)", backdropFilter: "blur(12px)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemAnim} className="grid lg:grid-cols-3 gap-4">
          <Card className="marine-card rounded-2xl lg:col-span-2 overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display flex items-center gap-2">
                <Leaf className="h-4 w-4" style={{ color: "#2A9D8F" }} />
                {t("dashboard.charts.biodiversityEvolution")}
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={biodiversity} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} strokeOpacity={0.4} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={32} />
                  <Tooltip contentStyle={{ background: "color-mix(in oklab, var(--popover) 85%, transparent)", backdropFilter: "blur(12px)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }} />
                  <Bar dataKey="species" name={t("dashboard.speciesCount")} fill="var(--primary)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="shannon" name="Shannon H′" fill="#2A9D8F" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="marine-card rounded-2xl overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                {t("dashboard.charts.ecologicalHealth")}
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={healthRadar} outerRadius={90}>
                  <PolarGrid stroke="var(--border)" strokeOpacity={0.5} />
                  <PolarAngleAxis dataKey="axis" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
                  <Radar dataKey="score" stroke="var(--primary)" strokeWidth={2} fill="var(--primary)" fillOpacity={0.25} />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* ── TABLEAU RÉCENT ── */}
        <motion.div variants={itemAnim}>
          <Card className="marine-card rounded-2xl overflow-hidden">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-base font-display flex items-center gap-2">
                <Waves className="h-4 w-4" style={{ color: "#5FA8D3" }} />
                {t("dashboard.recentSamples")}
              </CardTitle>
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                </span>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground/50 font-medium">
                  {t("dashboard.liveFeed")}
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border/50">
                {recent.length === 0 && (
                  <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                    {t("dashboard.noRecentSamples")}
                  </div>
                )}
                {recent.map((s, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-center gap-4 px-4 py-3 hover:bg-accent/20 transition-colors group"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted/50 text-[10px] font-mono text-muted-foreground group-hover:bg-primary/10 transition-colors">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate text-foreground/90 italic">{s.site}</p>
                      <p className="text-xs text-muted-foreground/60 font-mono">{s.region}</p>
                    </div>
                    <div className="hidden sm:flex items-center gap-5 text-xs">
                      <span className="flex items-center gap-1">
                        <Thermometer className="h-3 w-3" style={{ color: "#E63946" }} />
                        <span className="font-mono">{s.temperature?.toFixed(1) ?? "—"}°C</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Droplets className="h-3 w-3" style={{ color: "#5FA8D3" }} />
                        <span className="font-mono">{s.oxygen?.toFixed(1) ?? "—"}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Activity className="h-3 w-3" style={{ color: "#2A9D8F" }} />
                        <span className="font-mono">t {s.ph?.toFixed(2) ?? "—"}</span>
                      </span>
                    </div>
                    <RiskBadge level={s.risk} />
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

      </motion.div>
    </AppShell>
  );
}