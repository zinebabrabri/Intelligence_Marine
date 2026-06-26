import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  Sparkles, RotateCcw, Loader2, ShieldCheck, MapPin, Globe,
  Locate, Crosshair, Droplets, Gauge, Activity, Thermometer,
  Satellite, Maximize2, Minimize2, Target, BarChart3,
  Clock, FlaskConical, Waves, Ruler, Calendar, AlertTriangle,
  CheckCircle2, Info, XCircle, Compass, Zap, Fish,
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Cell,
} from "recharts";
import { useSinglePrediction } from "@/hooks/usePrediction";
import { usePredictionHistory } from "@/hooks/usePredictionHistory";
import { useI18n } from "@/i18n";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { PredictionResponse } from "@/types/prediction";

export const Route = createFileRoute("/predict")({
  head: () => ({
    meta: [
      { title: "Prédiction des risques — Intelligence Marine" },
      { name: "description", content: "Évaluez le risque écologique à partir de paramètres environnementaux." },
    ],
  }),
  component: PredictPage,
});

const RISK_COLORS: Record<string, string> = {
  Faible: "#2A9D8F",
  Modéré: "#F4A261",
  Élevé:  "#E63946",
};

const DATASET_BOUNDS = {
  minLat: 20.84,   maxLat: 36.8133,
  minLng: -18.05,  maxLng: -1.14244,
};

const isInsideBounds = (lat: number, lng: number) =>
  lat >= DATASET_BOUNDS.minLat && lat <= DATASET_BOUNDS.maxLat &&
  lng >= DATASET_BOUNDS.minLng && lng <= DATASET_BOUNDS.maxLng;

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const itemAnim = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1, y: 0,
    transition: { duration: 0.4, ease: [0.25, 0.1, 0.25, 1] as any },
  },
};
const cardAnim = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1, y: 0,
    transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as any },
  },
};

interface FormState {
  ph: string; o2: string; nitrate: string; temp_anomaly: string;
  thermal_oxygen_stress: string; std_temp: string; temporal_span: string;
  decimalLatitude: string; decimalLongitude: string;
}
interface FieldError { field: keyof FormState; message: string; }

const initialForm: FormState = {
  ph: "", o2: "", nitrate: "", temp_anomaly: "",
  thermal_oxygen_stress: "", std_temp: "", temporal_span: "",
  decimalLatitude: "", decimalLongitude: "",
};

type ToastStyle = "info" | "success" | "warning" | "error";

// ════════════════════════════════════════════════════════════════
// TOAST
// ════════════════════════════════════════════════════════════════
function PremiumToast({ icon: Icon, title, description, style }: {
  icon: React.ElementType; title: string; description?: string; style: ToastStyle;
}) {
  const colors: Record<ToastStyle, string> = {
    info: "var(--accent)", success: "var(--success)",
    warning: "var(--warning)", error: "var(--danger)",
  };
  return (
    <motion.div
      initial={{ opacity: 0, x: 20, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 20, scale: 0.95 }}
      className="flex items-start gap-3 p-3 rounded-2xl border backdrop-blur-xl shadow-2xl min-w-[320px] max-w-[420px]"
      style={{
        borderColor: `${colors[style]}30`,
        backgroundColor: `${colors[style]}10`,
      }}
    >
      <div
        className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${colors[style]}20` }}
      >
        <Icon className="h-5 w-5" style={{ color: colors[style] }} />
      </div>
      <div className="flex-1 min-w-0 pt-0.5">
        <p className="text-sm font-semibold text-foreground/90">{title}</p>
        {description && (
          <p className="text-xs text-foreground/60 mt-0.5 leading-relaxed">
            {description}
          </p>
        )}
      </div>
    </motion.div>
  );
}

function showNotification(style: ToastStyle, title: string, description?: string) {
  const icons: Record<ToastStyle, React.ElementType> = {
    info: Info, success: CheckCircle2, warning: AlertTriangle, error: XCircle,
  };
  const duration: Record<ToastStyle, number> = {
    info: 4000, success: 5000, warning: 5000, error: 6000,
  };
  toast.custom(() => (
    <PremiumToast
      icon={icons[style]} title={title}
      description={description} style={style}
    />
  ), { duration: duration[style], position: "top-right" });
}

// ════════════════════════════════════════════════════════════════
// HERO PREDICT
// ════════════════════════════════════════════════════════════════
function HeroPredict() {
  const { t } = useI18n();
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.25, 0.1, 0.25, 1] }}
      className="relative overflow-hidden rounded-3xl"
      style={{ minHeight: 180 }}
    >
      {/* Fond dégradé océan */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(135deg, #0a1628 0%, #0d2137 40%, #0f3a4a 70%, #0d4a3a 100%)",
        }}
      />

      {/* Photo fond marin */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "url('https://cdn.pixabay.com/photo/2016/11/23/13/31/anemone-fish-1852178_1280.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center 60%",
          opacity: 0.15,
        }}
      />

      {/* Overlay */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to right, rgba(10,22,40,0.95) 0%, rgba(10,22,40,0.6) 60%, rgba(10,22,40,0.3) 100%)",
        }}
      />

      {/* Cercles décoratifs animés */}
      {[
        { size: 220, right: "4%",  top: "-50%", delay: 0 },
        { size: 130, right: "22%", top: "15%",  delay: 2 },
        { size: 70,  right: "38%", top: "-30%", delay: 1 },
      ].map((c, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full pointer-events-none"
          style={{
            width: c.size, height: c.size,
            right: c.right, top: c.top,
            border: "1px solid rgba(95,168,211,0.15)",
            background:
              "radial-gradient(circle, rgba(95,168,211,0.06), transparent)",
          }}
          animate={{
            scale: [1, 1.15, 1],
            opacity: [0.4, 0.8, 0.4],
          }}
          transition={{
            duration: 5 + i,
            repeat: Infinity,
            ease: "easeInOut",
            delay: c.delay,
          }}
        />
      ))}

      {/* Vague bas */}
      <div className="absolute bottom-0 left-0 right-0" style={{ opacity: 0.13 }}>
        <svg viewBox="0 0 1200 50" className="w-full">
          <motion.path
            fill="rgba(95,168,211,0.8)"
            animate={{
              d: [
                "M0,25 C200,45 400,5 600,25 C800,45 1000,5 1200,25 L1200,50 L0,50 Z",
                "M0,35 C200,10 400,40 600,20 C800,5 1000,35 1200,15 L1200,50 L0,50 Z",
                "M0,25 C200,45 400,5 600,25 C800,45 1000,5 1200,25 L1200,50 L0,50 Z",
              ],
            }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />
        </svg>
      </div>

      {/* Contenu */}
      <div className="relative z-10 p-6 md:p-10 flex items-center gap-5">
        <motion.div
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
          className="h-14 w-14 rounded-2xl flex items-center justify-center shrink-0"
          style={{
            background: "rgba(95,168,211,0.15)",
            border: "1px solid rgba(95,168,211,0.35)",
          }}
        >
          <Waves className="h-7 w-7" style={{ color: "#5FA8D3" }} />
        </motion.div>

        <div>
          <motion.div
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="flex items-center gap-2 mb-2"
          >
            <Zap className="h-3 w-3" style={{ color: "#5FA8D3" }} />
            <span
              className="text-[10px] uppercase tracking-widest font-semibold"
              style={{ color: "#5FA8D3" }}
            >
              Moteur IA — Random Forest 96.37%
            </span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="text-2xl md:text-4xl font-bold text-white leading-tight"
          >
            {t("predict.heroSubtitle")}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="text-sm mt-2"
            style={{ color: "rgba(255,255,255,0.5)" }}
          >
            {t("predict.heroDesc")}
          </motion.p>
        </div>
      </div>
    </motion.div>
  );
}

// ════════════════════════════════════════════════════════════════
// FIELD (label flottant — SANS placeholder GPS)
// ════════════════════════════════════════════════════════════════
function Field({
  label, helper, unit, value, onChange, onBlur,
  type = "number", min, max, step,
  icon: Icon, error, inputRef,
}: {
  label: string; helper?: string; unit?: string;
  value: string; onChange: (v: string) => void; onBlur?: () => void;
  type?: string; min?: number; max?: number; step?: string;
  icon?: React.ElementType; error?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const [focused, setFocused] = useState(false);
  const hasValue    = value.trim().length > 0;
  const showFloat   = focused || hasValue;

  return (
    <motion.div
      className="relative pt-4"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className={cn(
        "relative rounded-xl border transition-all duration-300",
        error
          ? "border-red-400/50 shadow-sm shadow-red-400/10"
          : focused
            ? "border-primary/50 ring-2 ring-primary/10 shadow-sm shadow-primary/10"
            : "border-border/50 hover:border-border/80",
      )}>
        {/* Label flottant */}
        <label className={cn(
          "absolute left-3 flex items-center gap-1.5 transition-all duration-200 pointer-events-none z-10",
          showFloat
            ? "-top-2.5 text-[10px] font-medium bg-background px-1.5 rounded"
            : "top-1/2 -translate-y-1/2 text-sm text-muted-foreground/60",
          error ? "text-red-400" : focused ? "text-primary" : "",
        )}>
          {Icon && (
            <motion.div animate={{ rotate: focused ? 15 : 0 }} transition={{ duration: 0.2 }}>
              <Icon className={cn(
                "h-3 w-3",
                error ? "text-red-400" : focused ? "text-primary" : "text-muted-foreground/40",
              )} />
            </motion.div>
          )}
          {label}
        </label>

        <Input
          ref={inputRef}
          type={type}
          step={step || "any"}
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); onBlur?.(); }}
          className={cn(
            "h-10 px-3 pt-1 font-mono text-sm bg-transparent border-0 ring-0",
            "focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0",
            "placeholder:text-transparent",   // ← cache tout placeholder résiduel
            error ? "text-red-400/90" : "text-foreground/90",
          )}
        />

        {unit && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground/40 font-mono">
            {unit}
          </span>
        )}
      </div>

      <AnimatePresence mode="wait">
        {error ? (
          <motion.p
            key="err"
            initial={{ opacity: 0, y: -4, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="text-[10px] text-red-400 pl-1 font-medium mt-1"
          >
            {error}
          </motion.p>
        ) : helper ? (
          <motion.p
            key="help"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-[10px] text-muted-foreground/50 pl-1 mt-1"
          >
            {helper}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}

// ════════════════════════════════════════════════════════════════
// PREDICT PAGE
// ════════════════════════════════════════════════════════════════
function PredictPage() {
  const { t } = useI18n();
  const [form, setForm]           = useState<FormState>(initialForm);
  const [errors, setErrors]       = useState<FieldError[]>([]);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [result, setResult]       = useState<PredictionResponse | null>(null);
  const predictMutation           = useSinglePrediction();
  const { addItem }               = usePredictionHistory();
  const loading                   = predictMutation.isPending;

  const fieldRefs: Record<keyof FormState, React.RefObject<HTMLInputElement | null>> = {
    ph:                    useRef(null),
    o2:                    useRef(null),
    nitrate:               useRef(null),
    temp_anomaly:          useRef(null),
    thermal_oxygen_stress: useRef(null),
    std_temp:              useRef(null),
    temporal_span:         useRef(null),
    decimalLatitude:       useRef(null),
    decimalLongitude:      useRef(null),
  };

  const getFieldError   = useCallback((f: keyof FormState) =>
    errors.find(e => e.field === f)?.message, [errors]);
  const clearFieldError = useCallback((f: keyof FormState) =>
    setErrors(prev => prev.filter(e => e.field !== f)), []);
  const updateField     = useCallback((f: keyof FormState, v: string) => {
    setForm(prev => ({ ...prev, [f]: v }));
    clearFieldError(f);
  }, [clearFieldError]);

  const validateField = useCallback((f: keyof FormState, value: string): string | null => {
    const v = value.trim();
    if (!v) return null;
    switch (f) {
      case "ph": {
        const n = parseFloat(v);
        if (isNaN(n)) return "Valeur pH invalide.";
        if (n < 0 || n > 14) return "pH entre 0 et 14.";
        return null;
      }
      case "o2": {
        const n = parseFloat(v);
        if (isNaN(n)) return "Valeur invalide.";
        if (n < 0 || n > 500) return "O2 entre 0 et 500 mg/L.";
        return null;
      }
      case "nitrate": {
        const n = parseFloat(v);
        if (isNaN(n)) return "Valeur invalide.";
        if (n < 0 || n > 100) return "Nitrate entre 0 et 100 mg/L.";
        return null;
      }
      case "temp_anomaly": {
        const n = parseFloat(v);
        if (isNaN(n)) return "Valeur invalide.";
        if (n < -50 || n > 50) return "Anomalie entre -50 et 50 °C.";
        return null;
      }
      case "thermal_oxygen_stress": {
        const n = parseFloat(v);
        if (isNaN(n)) return "Valeur invalide.";
        if (n < 0 || n > 10) return "Stress entre 0 et 10.";
        return null;
      }
      case "std_temp": {
        const n = parseFloat(v);
        if (isNaN(n)) return "Valeur invalide.";
        if (n < 0 || n > 50) return "Std entre 0 et 50 °C.";
        return null;
      }
      case "temporal_span": {
        const n = parseFloat(v);
        if (isNaN(n) || n <= 0) return "Valeur supérieure à 0.";
        return null;
      }
      case "decimalLatitude": {
        const n = parseFloat(v);
        if (isNaN(n)) return "Latitude invalide.";
        if (n < -90 || n > 90) return "Latitude entre -90 et 90.";
        return null;
      }
      case "decimalLongitude": {
        const n = parseFloat(v);
        if (isNaN(n)) return "Longitude invalide.";
        if (n < -180 || n > 180) return "Longitude entre -180 et 180.";
        return null;
      }
      default: return null;
    }
  }, []);

  const handleBlur = useCallback((f: keyof FormState) => {
    const error = validateField(f, form[f]);
    if (error) setErrors(prev => [...prev.filter(e => e.field !== f), { field: f, message: error }]);
    else clearFieldError(f);
  }, [form, validateField, clearFieldError]);

  const validate = useCallback((): boolean => {
    const newErrors: FieldError[] = [];
    const allFields = [
      "ph", "o2", "nitrate", "temp_anomaly", "thermal_oxygen_stress",
      "std_temp", "temporal_span", "decimalLatitude", "decimalLongitude",
    ] as (keyof FormState)[];

    for (const f of allFields) {
      const val = form[f].trim();
      if (!val) newErrors.push({ field: f, message: "Ce champ est obligatoire." });
      else { const e = validateField(f, val); if (e) newErrors.push({ field: f, message: e }); }
    }
    setErrors(newErrors);
    if (newErrors.length > 0) {
      fieldRefs[newErrors[0].field]?.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      showNotification("warning", "Informations incomplètes", "Veuillez renseigner tous les champs.");
      return false;
    }
    return true;
  }, [form, validateField, fieldRefs]);

  const handleSubmit = useCallback(() => {
    if (!validate()) return;
    setResult(null);
    predictMutation.mutate(
      {
        ph: parseFloat(form.ph), o2: parseFloat(form.o2),
        nitrate: parseFloat(form.nitrate), temp_anomaly: parseFloat(form.temp_anomaly),
        thermal_oxygen_stress: parseFloat(form.thermal_oxygen_stress),
        std_temp: parseFloat(form.std_temp), temporal_span: parseInt(form.temporal_span),
        decimalLatitude: parseFloat(form.decimalLatitude),
        decimalLongitude: parseFloat(form.decimalLongitude),
      },
      {
        onSuccess: (data) => {
          setResult(data);
          addItem({
            risk: data.risk, confidence: data.confidence,
            latitude: data.latitude, longitude: data.longitude,
            scientificName: data.scientificName,
          });
          showNotification("success", "Analyse terminée",
            `Risque : ${data.risk} — Confiance : ${(data.confidence * 100).toFixed(1)}%`);
        },
        onError: () => showNotification("error", "Service indisponible",
          "Impossible de contacter le moteur d'analyse."),
      },
    );
  }, [form, validate, predictMutation, addItem]);

  const handleReset = useCallback(() => {
    setForm(initialForm); setErrors([]); setResult(null); predictMutation.reset();
  }, [predictMutation]);

  const handleMapSelect = useCallback((lat: number, lng: number) => {
    if (!isInsideBounds(lat, lng)) {
      showNotification("warning", t("predict.zoneNotCovered"), t("predict.zoneNotCoveredDesc"));
      return;
    }
    updateField("decimalLatitude",  lat.toFixed(6));
    updateField("decimalLongitude", lng.toFixed(6));
    setMapPickerOpen(false);
    showNotification("info", "Position sélectionnée", `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
  }, [updateField, t]);

  return (
    <AppShell title={t("predict.title")} subtitle={t("predict.subtitle")}>
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">

        <motion.div variants={itemAnim}>
          <HeroPredict />
        </motion.div>

        <motion.div variants={itemAnim}>
          <PredictionForm
            form={form} errors={errors} fieldRefs={fieldRefs}
            getFieldError={getFieldError} updateField={updateField}
            handleBlur={handleBlur} handleSubmit={handleSubmit}
            handleReset={handleReset} loading={loading}
            setMapPickerOpen={setMapPickerOpen}
          />
        </motion.div>

        <AnimatePresence>
          {result && !loading && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
            >
              <ResultDashboard result={result} />
            </motion.div>
          )}
        </AnimatePresence>

        <HistorySection />
      </motion.div>

      <MapPickerDialog
        open={mapPickerOpen} onOpenChange={setMapPickerOpen}
        onSelect={handleMapSelect}
        initialLat={form.decimalLatitude  ? parseFloat(form.decimalLatitude)  : null}
        initialLng={form.decimalLongitude ? parseFloat(form.decimalLongitude) : null}
      />
    </AppShell>
  );
}

// ════════════════════════════════════════════════════════════════
// PREDICTION FORM
// ════════════════════════════════════════════════════════════════
function PredictionForm({
  form, errors, fieldRefs, getFieldError, updateField,
  handleBlur, handleSubmit, handleReset, loading, setMapPickerOpen,
}: {
  form: FormState; errors: FieldError[];
  fieldRefs: Record<keyof FormState, React.RefObject<HTMLInputElement | null>>;
  getFieldError: (f: keyof FormState) => string | undefined;
  updateField: (f: keyof FormState, v: string) => void;
  handleBlur: (f: keyof FormState) => void;
  handleSubmit: () => void; handleReset: () => void;
  loading: boolean; setMapPickerOpen: (v: boolean) => void;
}) {
  const { t } = useI18n();
  const hasErrors = errors.length > 0;

  const envFields = [
    { key: "ph"                    as keyof FormState, label: t("predict.ph"),                  helper: "Exemple : 8.06",   min: 0,   max: 14,  step: "0.01", icon: Gauge       },
    { key: "o2"                    as keyof FormState, label: t("predict.oxygen"),               helper: "Exemple : 234.0",  min: 0,   max: 500, step: "0.1",  icon: Droplets,  unit: "mg/L" },
    { key: "nitrate"               as keyof FormState, label: t("predict.nitrate"),              helper: "Exemple : 0.15",   min: 0,   max: 100, step: "0.01", icon: FlaskConical, unit: "mg/L" },
    { key: "temp_anomaly"          as keyof FormState, label: t("predict.tempAnomaly"),          helper: "Exemple : 1.50",   min: -50, max: 50,  step: "0.1",  icon: Thermometer, unit: "°C" },
    { key: "thermal_oxygen_stress" as keyof FormState, label: t("predict.thermalOxygenStress"),  helper: "Exemple : 0.29",   min: 0,   max: 10,  step: "0.01", icon: Activity    },
    { key: "std_temp"              as keyof FormState, label: t("predict.stdTemp"),              helper: "Exemple : 0.35",   min: 0,   max: 50,  step: "0.1",  icon: Ruler,      unit: "°C" },
    { key: "temporal_span"         as keyof FormState, label: t("predict.temporalSpan"),         helper: "Exemple : 71 ans", min: 1,   step: "1",            icon: Calendar    },
  ];

  return (
    <div className="flex flex-col lg:flex-row gap-6">

      {/* ── Formulaire ── */}
      <div className="flex-1 min-w-0">
        <motion.div
          className={cn("scientific-card p-6", hasErrors && "border-red-400/20")}
          layout
        >
          {/* Bannière d'erreur */}
          <AnimatePresence>
            {hasErrors && (
              <motion.div
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2.5 mb-5 p-3 rounded-xl border border-red-400/20 bg-red-400/5"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
                <p className="text-xs font-medium text-red-400">
                  {errors.some(e => e.message === "Ce champ est obligatoire.")
                    ? "Certains champs obligatoires ne sont pas renseignés."
                    : "Certaines valeurs ne respectent pas les limites autorisées."}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* En-tête */}
          <div className="flex items-center gap-3 mb-6">
            <div
              className="h-8 w-8 rounded-lg flex items-center justify-center"
              style={{
                background: "rgba(95,168,211,0.12)",
                border: "1px solid rgba(95,168,211,0.25)",
              }}
            >
              <FlaskConical className="h-4 w-4" style={{ color: "#5FA8D3" }} />
            </div>
            <div>
              <h3 className="text-xs font-semibold tracking-wider uppercase text-foreground/70">
                Paramètres environnementaux
              </h3>
              <p className="text-[10px] text-muted-foreground/50 mt-0.5">
                9 variables — Modèle Random Forest (96.37%)
              </p>
            </div>
          </div>

          {/* Grille des champs environnementaux */}
          <div className="grid md:grid-cols-2 gap-x-8 gap-y-1">
            {envFields.map((f) => (
              <Field
                key={f.key}
                label={f.label}
                helper={f.helper}
                unit={"unit" in f ? (f as any).unit : undefined}
                value={form[f.key]}
                onChange={(v) => updateField(f.key, v)}
                onBlur={() => handleBlur(f.key)}
                min={f.min}
                max={"max" in f ? (f as any).max : undefined}
                step={f.step}
                icon={f.icon}
                error={getFieldError(f.key)}
                inputRef={fieldRefs[f.key]}
              />
            ))}
          </div>

          {/* ── GPS ── */}
          <div className="mt-6 pt-5 border-t border-border/30">
            <div className="flex items-center gap-2 mb-4">
              <MapPin className="h-3.5 w-3.5" style={{ color: "#5FA8D3" }} />
              <span className="text-xs font-semibold uppercase tracking-wider text-foreground/60">
                Localisation GPS
              </span>
              <span className="text-[10px] text-muted-foreground/40 ml-1">
                (cliquez sur la carte ou saisissez les coordonnées)
              </span>
            </div>

            {/* ← FIX : pas de placeholder sur les champs GPS */}
            <div className="grid grid-cols-2 gap-4">
              <Field
                label={t("predict.latitude")}
                helper="Ex : 32.67"
                value={form.decimalLatitude}
                onChange={(v) => updateField("decimalLatitude", v)}
                onBlur={() => handleBlur("decimalLatitude")}
                icon={MapPin}
                error={getFieldError("decimalLatitude")}
                inputRef={fieldRefs.decimalLatitude}
              />
              <Field
                label={t("predict.longitude")}
                helper="Ex : -7.59"
                value={form.decimalLongitude}
                onChange={(v) => updateField("decimalLongitude", v)}
                onBlur={() => handleBlur("decimalLongitude")}
                icon={Globe}
                error={getFieldError("decimalLongitude")}
                inputRef={fieldRefs.decimalLongitude}
              />
            </div>
          </div>

          <CoverageIndicator
            lat={form.decimalLatitude  ? parseFloat(form.decimalLatitude)  : null}
            lng={form.decimalLongitude ? parseFloat(form.decimalLongitude) : null}
          />

          {/* Boutons */}
          <div className="flex flex-wrap items-center gap-3 mt-6 pt-5 border-t border-border/30">
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1 md:flex-none"
            >
              <Button
                disabled={loading}
                onClick={handleSubmit}
                className="w-full h-10 px-8 rounded-xl min-w-[180px] text-white"
                style={{ background: "linear-gradient(135deg, #5FA8D3, #2A9D8F)" }}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyse en cours...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />
                    Lancer l'analyse
                  </span>
                )}
              </Button>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button
                variant="outline"
                onClick={handleReset}
                className="h-10 px-4 rounded-xl"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                {t("predict.reset")}
              </Button>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="ml-auto"
            >
              <Button
                variant="outline"
                onClick={() => setMapPickerOpen(true)}
                className="h-10 px-5 rounded-xl"
              >
                <Locate className="h-4 w-4 mr-2" />
                {form.decimalLatitude ? "Modifier la position" : t("predict.pickOnMap")}
              </Button>
            </motion.div>
          </div>

          {/* Loading bar */}
          <AnimatePresence>
            {loading && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-4 p-4 rounded-xl border border-border/20"
                style={{ background: "rgba(95,168,211,0.04)" }}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="relative h-8 w-8">
                    <motion.div
                      className="absolute inset-0 rounded-full border-2 border-primary/20"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    />
                    <motion.div
                      className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    />
                    <Zap className="absolute inset-0 m-auto h-3.5 w-3.5 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground/80">
                      Analyse IA en cours
                    </p>
                    <p className="text-[10px] text-muted-foreground/50">
                      Random Forest — 100 arbres de décision
                    </p>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-muted/30 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{
                      width: "30%",
                      background: "linear-gradient(to right, #5FA8D3, #2A9D8F)",
                    }}
                    initial={{ x: "-100%" }}
                    animate={{ x: "400%" }}
                    transition={{ repeat: Infinity, duration: 1.8, ease: "linear" }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* ── Carte ── */}
      <div className="lg:w-[400px] shrink-0">
        <InlineMap
          lat={form.decimalLatitude  ? parseFloat(form.decimalLatitude)  : null}
          lng={form.decimalLongitude ? parseFloat(form.decimalLongitude) : null}
          onSelect={(lat, lng) => {
            updateField("decimalLatitude",  lat.toFixed(6));
            updateField("decimalLongitude", lng.toFixed(6));
          }}
        />
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// INLINE MAP
// ════════════════════════════════════════════════════════════════
function InlineMap({ lat, lng, onSelect }: {
  lat: number | null; lng: number | null;
  onSelect: (lat: number, lng: number) => void;
}) {
  const mapRef         = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerRef      = useRef<any>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const L = (await import("leaflet")).default;
      if (!mounted || !mapRef.current) return;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });
      const bounds = L.latLngBounds(
        L.latLng(DATASET_BOUNDS.minLat, DATASET_BOUNDS.minLng),
        L.latLng(DATASET_BOUNDS.maxLat, DATASET_BOUNDS.maxLng),
      );
      const map = L.map(mapRef.current, {
        zoomControl: true, scrollWheelZoom: true, doubleClickZoom: true,
        touchZoom: true, keyboard: false, dragging: true,
        maxBounds: bounds, maxBoundsViscosity: 1,
      });
      map.fitBounds(bounds, { padding: [20, 20] });
      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        attribution: "© OpenStreetMap, © CARTO", subdomains: "abcd", maxZoom: 19,
      }).addTo(map);
      L.rectangle(bounds, {
        color: "#5FA8D3", weight: 1, fillColor: "#5FA8D3",
        fillOpacity: 0.04, dashArray: "4 4", interactive: false,
      }).addTo(map);

      if (lat !== null && lng !== null) {
        const inB   = isInsideBounds(lat, lng);
        const color = inB ? "#5FA8D3" : "#EF4444";
        markerRef.current = L.marker([lat, lng], {
          icon: L.divIcon({
            className: "custom-marker",
            html: `<div style="width:22px;height:22px;background:${color};border:3px solid white;border-radius:50%;box-shadow:0 0 20px ${color}80,0 2px 8px rgba(0,0,0,0.4);${inB ? "animation:markerPulse 2s ease-in-out infinite;" : ""}"></div>`,
            iconSize: [22, 22], iconAnchor: [11, 11],
          }),
        }).addTo(map);
      }

      map.on("click", (e: any) => {
        const { lat: cLat, lng: cLng } = e.latlng;
        if (markerRef.current) map.removeLayer(markerRef.current);
        const inB   = isInsideBounds(cLat, cLng);
        const color = inB ? "#5FA8D3" : "#EF4444";
        markerRef.current = L.marker([cLat, cLng], {
          icon: L.divIcon({
            className: "custom-marker",
            html: `<div style="width:22px;height:22px;background:${color};border:3px solid white;border-radius:50%;box-shadow:0 0 20px ${color}80,0 2px 8px rgba(0,0,0,0.4);${inB ? "animation:markerPulse 2s ease-in-out infinite;" : ""}"></div>`,
            iconSize: [22, 22], iconAnchor: [11, 11],
          }),
        }).addTo(map);
        onSelect(cLat, cLng);
      });

      mapInstanceRef.current = map;
      setTimeout(() => map.invalidateSize(), 200);
    })();
    return () => { mounted = false; };
  }, [lat, lng]);

  return (
    <div className="scientific-card overflow-hidden h-full">
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <Compass className="h-3.5 w-3.5" style={{ color: "#5FA8D3" }} />
          <span className="text-xs font-semibold text-foreground/70">Position</span>
        </div>
        {lat !== null && lng !== null && (
          <span className="text-[10px] font-mono text-muted-foreground/50">
            {lat.toFixed(4)}, {lng.toFixed(4)}
          </span>
        )}
      </div>
      <div className="px-4 pb-4">
        <div
          ref={mapRef}
          className="w-full rounded-xl overflow-hidden border border-border/30"
          style={{ height: "400px" }}
        />
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// COVERAGE INDICATOR
// ════════════════════════════════════════════════════════════════
function CoverageIndicator({ lat, lng }: { lat: number | null; lng: number | null }) {
  const both    = lat !== null && lng !== null && !isNaN(lat) && !isNaN(lng);
  const covered = both && isInsideBounds(lat!, lng!);
  if (!both) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "mt-4 flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-medium",
        covered
          ? "border-green-400/20 bg-green-400/5 text-green-400"
          : "border-red-400/20 bg-red-400/5 text-red-400",
      )}
    >
      {covered
        ? <><CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> Zone couverte par le modèle</>
        : <><AlertTriangle className="h-3.5 w-3.5 shrink-0" /> Zone hors périmètre — coordonnées invalides</>
      }
    </motion.div>
  );
}

// ════════════════════════════════════════════════════════════════
// RESULT DASHBOARD
// ════════════════════════════════════════════════════════════════
function ResultDashboard({ result }: { result: PredictionResponse }) {
  const { t } = useI18n();
  const riskColor  = RISK_COLORS[result.risk] ?? "#10B981";
  const speciesList = result.species_list?.length ? result.species_list : [];
  const [selectedSpecies, setSelectedSpecies] = useState<{
    scientificName: string; class: string;
  } | null>(speciesList.length ? speciesList[0] : null);

  const displayName = selectedSpecies?.scientificName || result.scientificName || "—";

  const probData = [
    { name: t("predict.probaFaible"), value: +(result.proba_Faible * 100).toFixed(1), color: RISK_COLORS["Faible"]! },
    { name: t("predict.probaModere"), value: +(result.proba_Modere * 100).toFixed(1), color: RISK_COLORS["Modéré"]! },
    { name: t("predict.probaEleve"),  value: +(result.proba_Eleve  * 100).toFixed(1), color: RISK_COLORS["Élevé"]!  },
  ];
  const dominantProb = probData.reduce((m, p) => p.value > m.value ? p : m, probData[0]);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">

      {/* Banner résultat coloré */}
      <motion.div
        variants={cardAnim}
        className="relative overflow-hidden rounded-2xl p-6"
        style={{
          background: `linear-gradient(135deg, ${riskColor}15 0%, ${riskColor}08 100%)`,
          border: `1px solid ${riskColor}30`,
        }}
      >
        <div
          className="absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl pointer-events-none"
          style={{ background: `${riskColor}20`, transform: "translate(30%, -30%)" }}
        />
        <div className="flex items-center gap-4">
          <motion.div
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
            className="h-14 w-14 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: `${riskColor}20`, border: `2px solid ${riskColor}40` }}
          >
            <ShieldCheck className="h-7 w-7" style={{ color: riskColor }} />
          </motion.div>
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground/60 font-medium mb-1">
              Résultat de l'analyse écologique
            </p>
            <div className="flex items-center gap-3 flex-wrap">
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="text-2xl md:text-3xl font-bold"
                style={{ color: riskColor }}
              >
                Risque {result.risk}
              </motion.span>
              <motion.div
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 }}
                className="px-3 py-1 rounded-full text-xs font-semibold"
                style={{
                  background: `${riskColor}20`,
                  color: riskColor,
                  border: `1px solid ${riskColor}40`,
                }}
              >
                Confiance {(result.confidence * 100).toFixed(1)}%
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Sélecteur espèces */}
      <motion.div variants={cardAnim}>
        
        <SpeciesSelector
          species={speciesList}
          totalRichness={result.richesse_specifique}
          selected={selectedSpecies}
          onSelect={setSelectedSpecies}
        />
      </motion.div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Niveau de risque",      value: result.risk,                                      color: riskColor,          icon: ShieldCheck, delay: 0    },
          { label: "Probabilité dominante", value: `${dominantProb.value}%`,                         color: dominantProb.color, icon: Target,      delay: 0.05 },
          { label: "Espèces détectées",     value: `${speciesList.length}`,                          color: "#5FA8D3",          icon: Fish,        delay: 0.10 },
          { label: "Zone analysée",         value: `${result.latitude.toFixed(2)}, ${result.longitude.toFixed(2)}`, color: "#5FA8D3", icon: MapPin, delay: 0.15 },
        ].map((k) => (
          <motion.div
            key={k.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: k.delay, duration: 0.5 }}
            className="kpi-card rounded-2xl p-4 md:p-5"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground/70 font-medium">
                {k.label}
              </p>
              <k.icon className="h-4 w-4" style={{ color: k.color }} />
            </div>
            <p className="text-xl md:text-2xl font-bold tracking-tight truncate" style={{ color: k.color }}>
              {k.value}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Cards détails */}
      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div variants={cardAnim}>
          <SelectedSpeciesCard result={result} selectedSpecies={selectedSpecies} />
        </motion.div>
        <motion.div variants={cardAnim}>
          <EnvironmentalAnalysisCard result={result} selectedSpecies={selectedSpecies} />
        </motion.div>
      </div>

      {/* Graphique + Carte */}
      <div className="grid lg:grid-cols-5 gap-6">
        <motion.div variants={cardAnim} className="lg:col-span-2">
          <RiskProbabilityChart probData={probData} speciesKey={displayName} />
        </motion.div>
        <motion.div variants={cardAnim} className="lg:col-span-3">
          <ResultMap result={result} selectedSpecies={selectedSpecies} />
        </motion.div>
      </div>
    </motion.div>
  );
}

// ════════════════════════════════════════════════════════════════
// RISK PROBABILITY CHART
// ════════════════════════════════════════════════════════════════
function RiskProbabilityChart({ probData, speciesKey }: {
  probData: { name: string; value: number; color: string }[];
  speciesKey: string;
}) {
  const { t } = useI18n();
  return (
    <Card className="scientific-card h-full">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-display font-medium text-foreground/80">
          <BarChart3 className="h-3.5 w-3.5 text-primary" />
          {t("predict.dashboard.riskProbability")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={probData} margin={{ left: 0, right: 8, top: 8, bottom: 0 }} key={speciesKey}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} strokeOpacity={0.4} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
                tickLine={false} axisLine={false} width={28}
                tickFormatter={(v: any) => `${v}%`}
              />
              <Tooltip
                contentStyle={{
                  background: "color-mix(in oklab, var(--popover) 80%, transparent)",
                  backdropFilter: "blur(12px)", border: "1px solid var(--border)",
                  borderRadius: 12, fontSize: 11,
                }}
                formatter={(v: any) => [`${v}%`]}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={48}>
                {probData.map((d, i) => (
                  <Cell
                    key={i}
                    fill={d.color}
                    fillOpacity={d.value === Math.max(...probData.map(p => p.value)) ? 0.85 : 0.3}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

// ════════════════════════════════════════════════════════════════
// SPECIES SELECTOR
// ════════════════════════════════════════════════════════════════
function SpeciesSelector({ species, totalRichness, selected, onSelect }: {
  species: { scientificName: string; class: string }[];
  totalRichness: number;
  selected: { scientificName: string; class: string } | null;
  onSelect: (s: { scientificName: string; class: string }) => void;
}) {
  const { t } = useI18n();
  return (
    <Card className="scientific-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm font-display font-medium text-foreground/80">
            <Waves className="h-3.5 w-3.5" style={{ color: "#5FA8D3" }} />
            {t("predict.speciesSelector")}
          </CardTitle>
          <Badge
            variant="outline"
            className="text-[10px]"
            style={{
              borderColor: "rgba(95,168,211,0.3)",
              color: "#5FA8D3",
              background: "rgba(95,168,211,0.1)",
            }}
          >
            {totalRichness} {t("predict.speciesCount")}
          </Badge>
        </div>
       <CardDescription className="text-[11px] mt-1">
  {t("predict.selectSpecies")} • Le risque est calculé pour la zone analysée,
  pas pour l'espèce sélectionnée.
</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
          {species.map((s) => {
            const isActive = selected?.scientificName === s.scientificName;
            return (
              <motion.button
                key={s.scientificName}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelect(s)}
                className={cn(
                  "flex-shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-sm font-medium transition-all duration-200 whitespace-nowrap",
                  isActive
                    ? "border-primary/40 text-primary bg-primary/10"
                    : "bg-background/50 border-border/40 text-foreground/70 hover:border-primary/30 hover:bg-primary/5",
                )}
              >
                <div className={cn(
                  "h-2 w-2 rounded-full shrink-0 transition-colors",
                  isActive ? "bg-primary" : "bg-muted-foreground/30",
                )} />
                <span className="italic">{s.scientificName}</span>
                <span className={cn(
                  "text-[10px] font-mono px-1.5 py-0.5 rounded-md",
                  isActive
                    ? "bg-primary/20 text-primary/80"
                    : "bg-muted/40 text-muted-foreground/60",
                )}>
                  {s.class}
                </span>
              </motion.button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ════════════════════════════════════════════════════════════════
// SELECTED SPECIES CARD
// ════════════════════════════════════════════════════════════════
function SelectedSpeciesCard({ result, selectedSpecies }: {
  result: PredictionResponse;
  selectedSpecies: { scientificName: string; class: string } | null;
}) {
  const { t } = useI18n();
  const displayName  = selectedSpecies?.scientificName || result.scientificName || "—";
  const displayClass = selectedSpecies?.class || result.class || "—";
  const riskColor    = RISK_COLORS[result.risk] ?? "#10B981";

  const items = [
    { label: t("predict.scientificName"),    value: displayName,  highlight: true },
    { label: t("predict.classBio"),          value: displayClass },
    { label: t("predict.year"),              value: result.year > 0 ? String(result.year) : "—" },
    { label: t("predict.richesseSpecifique"),value: result.richesse_specifique > 0 ? `${result.richesse_specifique} espèces` : "—" },
    { label: "Latitude",                     value: result.latitude.toFixed(4) },
    { label: "Longitude",                    value: result.longitude.toFixed(4) },
    { label: "Risque de la zone",         value: result.risk, color: riskColor },
  ];

  return (
    <Card className="scientific-card h-full">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-display font-medium text-foreground/80">
          <FlaskConical className="h-3.5 w-3.5" style={{ color: "#5FA8D3" }} />
          {t("predict.dashboard.selectedSpecies")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <motion.div
          key={displayName}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="space-y-1.5"
        >
          {items.map((item) => (
            <div
              key={item.label}
              className={cn(
                "flex items-center justify-between rounded-xl px-4 py-2.5",
                item.highlight ? "bg-primary/5 border border-primary/10" : "bg-muted/20",
              )}
            >
              <span className="text-xs text-muted-foreground/70">{item.label}</span>
              <span
                className="text-sm font-semibold font-mono"
                style={item.color ? { color: item.color } : undefined}
              >
                {item.value}
              </span>
            </div>
          ))}
        </motion.div>
      </CardContent>
    </Card>
  );
}

// ════════════════════════════════════════════════════════════════
// ENVIRONMENTAL ANALYSIS CARD
// ════════════════════════════════════════════════════════════════
function EnvironmentalAnalysisCard({ result, selectedSpecies }: {
  result: PredictionResponse;
  selectedSpecies: { scientificName: string; class: string } | null;
}) {
  const { t } = useI18n();
  const displayName = selectedSpecies?.scientificName || result.scientificName || "—";
  const riskColor   = RISK_COLORS[result.risk] ?? "#2A9D8F";

  const items = [
    { label: t("predict.probaFaible"), value: `${(result.proba_Faible * 100).toFixed(1)}%`, color: RISK_COLORS["Faible"]! },
    { label: t("predict.probaModere"), value: `${(result.proba_Modere * 100).toFixed(1)}%`, color: RISK_COLORS["Modéré"]! },
    { label: t("predict.probaEleve"),  value: `${(result.proba_Eleve  * 100).toFixed(1)}%`, color: RISK_COLORS["Élevé"]!  },
    { label: "Confiance",              value: `${(result.confidence * 100).toFixed(1)}%` },
    { label: t("predict.year"),        value: result.year > 0 ? String(result.year) : "—" },
    { label: "Catégorie",              value: result.target_risk_category || result.risk, color: riskColor },
  ];

  return (
    <Card className="scientific-card h-full">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-display font-medium text-foreground/80">
          <Calendar className="h-3.5 w-3.5 text-warning" />
  Indicateurs de la zone        </CardTitle>
      </CardHeader>
      <CardContent>
        <motion.div
          key={displayName}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="space-y-1.5"
        >
          {items.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between rounded-xl bg-muted/20 px-4 py-2.5"
            >
              <span className="text-xs text-muted-foreground/70">{item.label}</span>
              <span
                className="text-sm font-semibold font-mono"
                style={item.color ? { color: item.color } : undefined}
              >
                {item.value}
              </span>
            </div>
          ))}
        </motion.div>
      </CardContent>
    </Card>
  );
}

// ════════════════════════════════════════════════════════════════
// RESULT MAP
// ════════════════════════════════════════════════════════════════
function ResultMap({ result, selectedSpecies }: {
  result: PredictionResponse;
  selectedSpecies?: { scientificName: string; class: string } | null;
}) {
  const mapRef         = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const tileLayerRef   = useRef<any>(null);
  const markerRef      = useRef<any>(null);
  const [satellite, setSatellite] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const riskColor   = RISK_COLORS[result.risk] ?? "#10B981";
  const speciesName = selectedSpecies?.scientificName || result.scientificName || "Observation";
  const tiles = {
    dark:      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    satellite: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      const L = (await import("leaflet")).default;
      if (!mounted || !mapRef.current) return;
      if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; }
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });
      const bounds = L.latLngBounds(
        L.latLng(DATASET_BOUNDS.minLat, DATASET_BOUNDS.minLng),
        L.latLng(DATASET_BOUNDS.maxLat, DATASET_BOUNDS.maxLng),
      );
      const map = L.map(mapRef.current, {
        zoomControl: true, scrollWheelZoom: true, doubleClickZoom: true,
        touchZoom: true, keyboard: false, dragging: true,
        maxBounds: bounds, maxBoundsViscosity: 1,
      });
      map.fitBounds(bounds, { padding: [20, 20] });
      tileLayerRef.current = L.tileLayer(tiles.dark, {
        attribution: "© OpenStreetMap, © CARTO", subdomains: "abcd", maxZoom: 19,
      }).addTo(map);
      L.rectangle(bounds, {
        color: "#5FA8D3", weight: 1, fillColor: "#5FA8D3",
        fillOpacity: 0.04, dashArray: "4 4", interactive: false,
      }).addTo(map);
      mapInstanceRef.current = map;

      const lat = result.latitude; const lng = result.longitude;
      markerRef.current = L.marker([lat, lng], {
        icon: L.divIcon({
          className: "custom-marker",
          html: `<div style="width:28px;height:28px;background:${riskColor};border:3px solid white;border-radius:50%;box-shadow:0 0 30px ${riskColor}99,0 0 60px ${riskColor}40,0 4px 12px rgba(0,0,0,0.5);animation:markerPulse 2s ease-in-out infinite;"></div>`,
          iconSize: [28, 28], iconAnchor: [14, 14],
        }),
      }).addTo(map);
      markerRef.current.bindPopup(`
        <div class="predict-map-tooltip">
          <h3>${speciesName}</h3>
          <div class="row"><span class="label">Risque</span><span class="value" style="color:${riskColor}">${result.risk}</span></div>
          <div class="row"><span class="label">Lat</span><span class="value">${lat.toFixed(4)}</span></div>
          <div class="row"><span class="label">Lng</span><span class="value">${lng.toFixed(4)}</span></div>
        </div>
      `);
      map.flyTo([lat, lng], 8, { duration: 1.5 });
      setTimeout(() => markerRef.current?.openPopup(), 1700);
    })();
    return () => { mounted = false; };
  }, [result, riskColor, speciesName]);

  useEffect(() => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return;
    tileLayerRef.current.setUrl(satellite ? tiles.satellite : tiles.dark);
  }, [satellite]);

  useEffect(() => {
    setTimeout(() => mapInstanceRef.current?.invalidateSize(), 400);
  }, [fullscreen]);

  return (
    <Card className={cn("scientific-card relative", fullscreen && "fixed inset-4 z-50")}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm font-display font-medium text-foreground/80">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            Localisation
          </CardTitle>
          <Badge
            variant="outline"
            className="text-[10px]"
            style={{ borderColor: `${riskColor}40`, color: riskColor, backgroundColor: `${riskColor}15` }}
          >
            {result.risk}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className={cn("p-0 relative", fullscreen && "h-[calc(100%-60px)]")}>
        <div
          ref={mapRef}
          className={cn("w-full rounded-b-xl", fullscreen ? "h-full" : "h-[450px] md:h-[550px] lg:h-[700px]")}
        />
        <div className="absolute top-3 right-3 flex flex-col gap-2 z-[1000]">
          <button onClick={() => setFullscreen(v => !v)} className="map-toggle-btn">
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          <button onClick={() => setSatellite(v => !v)} className="map-toggle-btn">
            <Satellite className={cn("h-3.5 w-3.5", satellite && "text-primary")} />
            {satellite ? "Standard" : "Satellite"}
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

// ════════════════════════════════════════════════════════════════
// HISTORY SECTION
// ════════════════════════════════════════════════════════════════
function HistorySection() {
  const { t } = useI18n();
  const { items, clearHistory } = usePredictionHistory();
  if (items.length === 0) return null;

  const riskColors: Record<string, string> = {
    Faible: "#2A9D8F", Modéré: "#F4A261", Élevé: "#E63946",
  };

  return (
    <motion.div variants={itemAnim}>
      <Card className="scientific-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm font-display font-medium text-foreground/80">
              <Clock className="h-3.5 w-3.5 text-primary" />
              {t("history.title")}
            </CardTitle>
            <button
              onClick={clearHistory}
              className="text-[11px] text-muted-foreground/60 hover:text-muted-foreground transition-colors"
            >
              {t("history.clear")}
            </button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border/40">
            {items.map((item, i) => {
              const color = riskColors[item.risk] ?? "var(--muted-foreground)";
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex items-center gap-3 px-5 py-3.5 hover:bg-accent/20 transition-colors"
                >
                  <div className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate italic">{item.scientificName || "—"}</p>
                      <span className="text-xs font-semibold shrink-0" style={{ color }}>{item.risk}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-[10px] text-muted-foreground/60">
                        {Math.round(item.confidence * 100)}% confiance
                      </span>
                      <span className="text-[10px] text-muted-foreground/40">
                        {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
                      </span>
                      <span className="text-[10px] text-muted-foreground/40 ml-auto">
                        {new Date(item.timestamp).toLocaleString("fr")}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ════════════════════════════════════════════════════════════════
// MAP PICKER DIALOG
// ════════════════════════════════════════════════════════════════
function MapPickerDialog({ open, onOpenChange, onSelect, initialLat, initialLng }: {
  open: boolean; onOpenChange: (open: boolean) => void;
  onSelect: (lat: number, lng: number) => void;
  initialLat: number | null; initialLng: number | null;
}) {
  const { t }          = useI18n();
  const mapRef         = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerRef      = useRef<any>(null);
  const [selectedLat, setSelectedLat] = useState<number | null>(initialLat);
  const [selectedLng, setSelectedLng] = useState<number | null>(initialLng);
  const [outOfBounds, setOutOfBounds] = useState(
    initialLat !== null && initialLng !== null ? !isInsideBounds(initialLat, initialLng) : false
  );

  useEffect(() => {
    if (open) {
      setSelectedLat(initialLat); setSelectedLng(initialLng);
      setOutOfBounds(initialLat !== null && initialLng !== null
        ? !isInsideBounds(initialLat, initialLng) : false);
    }
  }, [open, initialLat, initialLng]);

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    (async () => {
      const L = (await import("leaflet")).default;
      if (!mounted || !mapRef.current) return;
      if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; }
      const bounds = L.latLngBounds(
        L.latLng(DATASET_BOUNDS.minLat, DATASET_BOUNDS.minLng),
        L.latLng(DATASET_BOUNDS.maxLat, DATASET_BOUNDS.maxLng),
      );
      mapInstanceRef.current = L.map(mapRef.current, {
        zoomControl: true, scrollWheelZoom: true, doubleClickZoom: true,
        touchZoom: true, keyboard: false, dragging: true,
        maxBounds: bounds, maxBoundsViscosity: 1,
      });
      mapInstanceRef.current.fitBounds(bounds, { padding: [20, 20] });
      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        attribution: "© OpenStreetMap, © CARTO", subdomains: "abcd", maxZoom: 19,
      }).addTo(mapInstanceRef.current);
      L.rectangle(bounds, {
        color: "#5FA8D3", weight: 2, fillColor: "#5FA8D3",
        fillOpacity: 0.06, dashArray: "6 4",
      }).addTo(mapInstanceRef.current);

      if (initialLat !== null && initialLng !== null) {
        const inB   = isInsideBounds(initialLat, initialLng);
        const color = inB ? "#5FA8D3" : "#EF4444";
        markerRef.current = L.marker([initialLat, initialLng], {
          icon: L.divIcon({
            className: "custom-marker",
            html: `<div style="width:22px;height:22px;background:${color};border:3px solid white;border-radius:50%;box-shadow:0 0 20px ${color}80,0 2px 8px rgba(0,0,0,0.4);${inB ? "animation:markerPulse 2s ease-in-out infinite;" : ""}"></div>`,
            iconSize: [22, 22], iconAnchor: [11, 11],
          }),
        }).addTo(mapInstanceRef.current);
      }

      mapInstanceRef.current.on("click", (e: any) => {
        const { lat, lng } = e.latlng;
        setSelectedLat(lat); setSelectedLng(lng); setOutOfBounds(!isInsideBounds(lat, lng));
        if (markerRef.current) mapInstanceRef.current.removeLayer(markerRef.current);
        const inB   = isInsideBounds(lat, lng);
        const color = inB ? "#5FA8D3" : "#EF4444";
        markerRef.current = L.marker([lat, lng], {
          icon: L.divIcon({
            className: "custom-marker",
            html: `<div style="width:22px;height:22px;background:${color};border:3px solid white;border-radius:50%;box-shadow:0 0 20px ${color}80,0 2px 8px rgba(0,0,0,0.4);${inB ? "animation:markerPulse 2s ease-in-out infinite;" : ""}"></div>`,
            iconSize: [22, 22], iconAnchor: [11, 11],
          }),
        }).addTo(mapInstanceRef.current);
      });

      setTimeout(() => mapInstanceRef.current?.invalidateSize(), 200);
    })();
    return () => { mounted = false; };
  }, [open, initialLat, initialLng]);

  useEffect(() => {
    if (!open) {
      mapInstanceRef.current?.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden gap-0 rounded-2xl">
        <DialogHeader className="p-4 pb-0">
          <DialogTitle className="flex items-center gap-2 text-base font-display">
            <Crosshair className="h-4 w-4 text-primary" />
            {t("predict.pickOnMap")}
          </DialogTitle>
        </DialogHeader>
        <div className="p-4">
          <div
            ref={mapRef}
            className="w-full h-[400px] md:h-[550px] rounded-xl overflow-hidden border border-border/60"
          />
          {outOfBounds && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 flex items-start gap-2.5 p-3 rounded-xl border border-red-400/20 bg-red-400/5"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
              <div>
                <p className="text-xs font-semibold text-red-400">{t("predict.zoneNotCovered")}</p>
                <p className="text-[11px] text-red-400/70 mt-0.5">{t("predict.zoneNotCoveredDesc")}</p>
              </div>
            </motion.div>
          )}
        </div>
        <div className="flex items-center justify-between gap-4 p-4 pt-0">
          <div className="flex items-center gap-1.5">
            <MapPin className={cn("h-3.5 w-3.5", outOfBounds ? "text-red-400" : "text-primary")} />
            <span className="font-mono text-xs">
              {selectedLat !== null ? selectedLat.toFixed(6) : "—"},{" "}
              {selectedLng !== null ? selectedLng.toFixed(6) : "—"}
            </span>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              size="sm"
              disabled={selectedLat === null || selectedLng === null || outOfBounds}
              onClick={() => {
                if (selectedLat !== null && selectedLng !== null)
                  onSelect(selectedLat, selectedLng);
              }}
              className="text-white"
              style={{ background: "linear-gradient(135deg, #5FA8D3, #2A9D8F)" }}
            >
              <Crosshair className="h-3.5 w-3.5 mr-1.5" />
              {t("common.confirm")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}