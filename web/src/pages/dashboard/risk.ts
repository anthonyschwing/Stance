import type { RiskLevel } from "@/components/risk-badge"
import type { RiskLevelName } from "@/lib/dashboard/demo-data"

/* Niveaux de risque des données (Critical, High, Moderate, Low) → niveaux du RiskBadge. */
export const levelFromName: Record<RiskLevelName, RiskLevel> = {
  Critical: "critical",
  High: "high",
  Moderate: "medium",
  Low: "low",
}
