import { Link, useRouterState } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Sparkles, Map as MapIcon, Database, 
  Settings as SettingsIcon, Sun, Moon, Menu, Shell, 
  ChevronsLeft, ChevronsRight, Clock, Gauge,
} from "lucide-react";
import { useEffect, useState, memo, useCallback, type ReactNode } from "react";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { usePredictionHistory } from "@/hooks/usePredictionHistory";
import logo from "@/assets/logo.png";
import { User } from "lucide-react";
const NAV = [
  { to: "/", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { to: "/predict", labelKey: "nav.predict", icon: Sparkles },
  { to: "/map", labelKey: "nav.map", icon: MapIcon },
  { to: "/dataset", labelKey: "nav.dataset", icon: Database },
  { to: "/settings", labelKey: "nav.settings", icon: SettingsIcon },
] as const;

// ── Particules flottantes ────────────────────────────────────
function FloatingParticles() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {Array.from({ length: 8 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-primary/5"
          style={{
            width: Math.random() * 120 + 40,
            height: Math.random() * 120 + 40,
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
          }}
          animate={{
            y: [0, -30, 0],
            x: [0, 15, 0],
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{
            duration: 6 + i * 2,
            repeat: Infinity,
            delay: i * 0.8,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

function NavItem({ to, labelKey, icon: Icon, collapsed, pathname, t }: {
  to: string; labelKey: string; 
  icon: React.ComponentType<{ className?: string }>;
  collapsed: boolean; pathname: string; t: (path: string) => string;
}) {
  const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
  return (
    <Link
      to={to}
    className={cn(
  "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
  active
    ? "text-primary bg-gradient-to-r from-cyan-50 to-blue-50 border border-cyan-100 shadow-sm"
    : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/30",
)}
    >
      {active && (
  <motion.span
    layoutId="sidebar-active"
className="absolute left-0 top-1 bottom-1 w-1 rounded-r-full bg-gradient-to-b from-cyan-400 to-blue-600"
  />
)}
      <div className={cn(
        "relative flex h-8 w-8 items-center justify-center rounded-lg transition-all duration-200",
        active
  ? "bg-primary text-white shadow-md"
          : "text-sidebar-foreground/60 group-hover:bg-sidebar-accent/60 group-hover:text-sidebar-foreground",
      )}>
<Icon className="h-5 w-5" />
      </div>
      {!collapsed && (
        <motion.span
          initial={false}
          animate={{ opacity: 1, x: 0 }}
          className="truncate"
        >
          {t(labelKey)}
        </motion.span>
      )}
      {active && !collapsed && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="ml-auto h-1.5 w-1.5 rounded-full bg-primary"
        />
      )}
    </Link>
  );
}

const MemoNavItem = memo(NavItem);

export function AppShell({ children, title, subtitle }: { 
  children: ReactNode; title: string; subtitle?: string 
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const { t } = useI18n();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isDashboard = pathname === "/";

  const closeMobile = useCallback(() => setMobileOpen(false), []);
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  return (
    <div className="min-h-screen bg-background text-foreground relative">

      {/* ── Particules uniquement sur dashboard ── */}
      {isDashboard && <FloatingParticles />}

      {/* ── VIDEO BACKGROUND uniquement sur dashboard ── */}
      {isDashboard && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
            style={{ opacity: theme === "dark" ? 0.08 : 0.05 }}
          >
            {/* 
              Télécharge une vidéo d'océan gratuite depuis :
              https://www.pexels.com/search/videos/ocean/
              et place-la dans : front/public/videos/ocean.mp4
            */}
            <source src="/videos/ocean.mp4" type="video/mp4" />
          </video>
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-background via-background/95 to-primary/5" />
        </div>
      )}

   <aside
  className={cn(
    "fixed inset-y-0 left-0 z-40 hidden md:flex flex-col bg-gradient-to-b from-[#EDF7FC] via-[#F4FBFE] to-[#EDF7FC] backdrop-blur-xl border-r border-border/30 transition-all duration-300 ease-out",
    collapsed ? "w-[72px]" : "w-[260px]",
  )}
>

        <SidebarInner collapsed={collapsed} pathname={pathname} />
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="mx-3 mb-3 inline-flex items-center justify-center gap-2 rounded-xl border border-sidebar-border bg-sidebar-accent/30 px-3 py-2 text-xs font-medium text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/60 transition-all"
        >
          {collapsed 
            ? <ChevronsRight className="h-4 w-4" /> 
            : <><ChevronsLeft className="h-4 w-4" /> {t("common.close")}</>
          }
        </button>
      </aside>

      {/* ── MOBILE SIDEBAR ── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-background/70 backdrop-blur-sm md:hidden"
              onClick={closeMobile}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-[280px] border-r border-sidebar-border bg-sidebar md:hidden flex flex-col"
              initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
              <SidebarInner collapsed={false} pathname={pathname} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ── CONTENU ── */}
      <div className={cn(
        "transition-all duration-300 ease-out relative z-10",
        collapsed ? "md:pl-[72px]" : "md:pl-[260px]"
      )}>
        {/* ── HEADER avec glassmorphism ── */}
<header className="sticky top-0 z-30 backdrop-blur-xl bg-gradient-to-r from-[#EDF7FC] via-[#F4FBFE] to-[#EDF7FC] border-b border-border/30 shadow-sm">
   <div className="flex h-16 items-center gap-2 px-4 md:px-6">
            <button
              className="md:hidden -ml-1 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card/50"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Titre de la page dans le header */}
            {(
            <motion.div
  initial={{ opacity: 0, x: -10 }}
  animate={{ opacity: 1, x: 0 }}
  className="hidden md:flex items-center gap-2 md:ml-4"
>
  <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
  <span className="text-xs font-semibold uppercase tracking-[0.20em] text-muted-foreground">
SURVEILLANCE DES CÔTES MAROCAINES  </span>
</motion.div>
            )}

            <div className="flex-1" />

            <div className="ml-auto flex items-center gap-1">
              <Button 
                variant="ghost" size="icon" onClick={toggle} 
                aria-label="Toggle theme" 
                className="text-muted-foreground hover:text-foreground"
              >
                {theme === "dark" 
                  ? <Sun className="h-5 w-5" /> 
                  : <Moon className="h-5 w-5" />
                }
              </Button>
              <PredictionHistory />
              <EcoRiskBadge />
            </div>
          </div>
        </header>

 <main className="py-6 md:py-8 pl-6 pr-4 md:pl-10 md:pr-8">
    {children}
</main>
      </div>
    </div>
  );
}

function SidebarInner({ collapsed, pathname }: { 
  collapsed: boolean; pathname: string 
}) {
  const { t } = useI18n();
  return (
    <>
      <div className={cn(
        "flex h-16 items-center border-b border-sidebar-border/60",
        collapsed ? "justify-center px-2" : "gap-3 px-4",
      )}>
<div className="flex h-11 w-11 items-center justify-center shrink-0 overflow-hidden rounded-xl">
      <img
    src={logo}
    alt="Intelligence Marine"
    className="h-full w-full object-cover"
  />
</div>
        {!collapsed && (
          <motion.div
            initial={false}
            animate={{ opacity: 1, x: 0 }}
  className="flex flex-col justify-center min-w-0"
          >
           <div className="font-display text-[16px] font-bold tracking-tight text-foreground truncate">
              {t("app.name")}
            </div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground/60">
              {t("app.subtitle")}
            </div>
          </motion.div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5 scrollbar-thin">
        {NAV.map((item) => (
          <MemoNavItem 
            key={item.to} {...item} 
            collapsed={collapsed} pathname={pathname} t={t} 
          />
        ))}
      </nav>
    </>
  );
}

// ── Prediction History (inchangé) ───────────────────────────
const PredictionHistory = memo(function PredictionHistory() {
  const { t } = useI18n();
  const { items, clearHistory } = usePredictionHistory();

  const formatDate = (ts: string) => {
    try { return new Date(ts).toLocaleString("fr"); } 
    catch { return ts; }
  };

  const riskColors: Record<string, string> = {
    Faible: "#10B981", Modéré: "#F59E0B", Élevé: "#EF4444",
    Low: "#10B981", Moderate: "#F59E0B", High: "#EF4444",
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" size="icon" 
          className="relative text-muted-foreground hover:text-foreground"
        >
          <Clock className="h-[18px] w-[18px]" />
          {items.length > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground ring-2 ring-background px-1">
              {items.length > 9 ? "9+" : items.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent 
        align="end" 
        className="w-[380px] p-0 overflow-hidden rounded-2xl border-border/60"
      >
        <div className="p-4 border-b border-border/50 flex items-center justify-between">
          <p className="text-sm font-semibold">{t("history.title")}</p>
          {items.length > 0 && (
            <button 
              onClick={clearHistory} 
              className="text-[11px] text-muted-foreground/60 hover:text-muted-foreground transition-colors"
            >
              {t("history.clear")}
            </button>
          )}
        </div>
        {items.length === 0 ? (
          <div className="p-6 text-center">
            <Clock className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" />
            <p className="text-sm text-muted-foreground">{t("history.empty")}</p>
            <p className="text-xs text-muted-foreground/60 mt-1">{t("history.emptyDesc")}</p>
          </div>
        ) : (
          <div className="divide-y divide-border/40 max-h-80 overflow-auto">
            {items.map((item) => {
              const color = riskColors[item.risk] ?? "var(--muted-foreground)";
              return (
                <div 
                  key={item.id} 
                  className="p-4 hover:bg-accent/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="mt-1 h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{item.scientificName}</p>
                        <span className="ml-auto shrink-0 text-[10px] text-muted-foreground/60">
                          {formatDate(item.timestamp)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs font-semibold" style={{ color }}>
                          {item.risk}
                        </span>
                        <span className="text-[10px] text-muted-foreground/60">
                          {Math.round(item.confidence * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
});

const EcoRiskBadge = memo(function EcoRiskBadge() {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/30 px-3 py-2">
      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
        <span className="text-sm font-bold text-primary">A</span>
      </div>

      <div className="hidden sm:block text-left leading-tight">
       <div className="text-sm font-semibold text-foreground">
  Zineb Abrabri
</div>
<div className="text-xs text-muted-foreground">
  Administrateur
</div>
      </div>
    </div>
  );
});
