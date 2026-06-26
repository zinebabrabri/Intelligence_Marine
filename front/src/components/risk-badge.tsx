import { cn } from "@/lib/utils";
import type { RiskLevel } from "@/lib/mock-data";
import { useI18n } from "@/i18n";

export function RiskBadge({ level, className }: { level: RiskLevel; className?: string }) {
  const { t } = useI18n();
  const map = {
    Low: "bg-success/15 text-success border-success/30",
    Moderate: "bg-warning/15 text-warning border-warning/30",
    High: "bg-danger/15 text-danger border-danger/30",
  } as const;
  const label = level === "Low" ? t("risk.low") : level === "Moderate" ? t("risk.moderate") : t("risk.high");
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
      map[level], className,
    )}>
      <span className={cn("h-1.5 w-1.5 rounded-full",
        level === "Low" ? "bg-success" : level === "Moderate" ? "bg-warning" : "bg-danger")} />
      {label}
    </span>
  );
}
