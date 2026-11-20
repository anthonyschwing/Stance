/*
  Port de assets/cockpit-data.js : endpoints agrégés uniquement (/api/cockpit/*).
  Volontairement isolé de la couche de données du dashboard : le Cockpit
  ne touche jamais aux fiches individuelles.
*/

export type RiskCounts = {
  headcount: number
  critical: number
  high: number
  moderate: number
  low: number
  atRisk: number
  atRiskPct: number
}

export type CockpitSummary = RiskCounts & {
  byDepartment: (RiskCounts & { department: string })[]
  byTenure: (RiskCounts & { bucket: string })[]
}

export type TrendPoint = {
  date: string
  total?: number
  attritionRate?: number
  retentionRate?: number
  avgRisk?: number
  criticalCount: number | null
  highCount: number | null
}

export type Financial = {
  ratio: number
  atRiskCount: number
  criticalCount: number
  highCount: number
  estimatedCost: number
}

export type Briefing = {
  date: string
  synthesis: string
  overallSignal?: string
  turnoverCostEstimate?: number
}

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url)
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new Error((body && body.error) || `HTTP ${res.status}`)
  return body as T
}

export const getSummary = () => getJSON<CockpitSummary>("/api/cockpit/summary")
export const getTrend = () => getJSON<TrendPoint[]>("/api/cockpit/trend")
export const getFinancial = () => getJSON<Financial>("/api/cockpit/financial")
export const getBriefing = () => getJSON<Briefing>("/api/cockpit/briefing")
