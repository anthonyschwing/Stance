import { cn } from "cn"

/*
  RiskBadge : composant unique pour afficher un niveau de risque.
  Signature visuelle : une jauge à 4 crans qui reprend les barres du logo.
  Les couleurs de risque ne servent qu'ici (et aux données des graphiques).
*/
export type RiskLevel = "critical" | "high" | "medium" | "low"

const STEPS: Record<RiskLevel, number> = { low: 1, medium: 2, high: 3, critical: 4 }

const FILL: Record<RiskLevel, string> = {
  critical: "bg-risk-critical",
  high: "bg-risk-high",
  medium: "bg-risk-medium",
  low: "bg-risk-low",
}

const BAR_HEIGHTS = ["h-1.5", "h-2", "h-2.5", "h-3"]

export function RiskGauge({ level, className }: { level: RiskLevel; className?: string }) {
  const filled = STEPS[level]
  return (
    <span aria-hidden="true" className={cn("inline-flex items-end gap-0.5", className)}>
      {BAR_HEIGHTS.map((h, i) => (
        <span
          key={h}
          className={cn("w-1 rounded-xs", h, i < filled ? FILL[level] : "bg-border")}
        />
      ))}
    </span>
  )
}

export function RiskBadge({
  level,
  label,
  className,
}: {
  level: RiskLevel
  /** Libellé affiché (déjà traduit). */
  label: string
  className?: string
}) {
  return (
    <span
      data-slot="risk-badge"
      data-level={level}
      className={cn(
        "inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap text-foreground",
        className
      )}
    >
      <RiskGauge level={level} />
      {label}
    </span>
  )
}
