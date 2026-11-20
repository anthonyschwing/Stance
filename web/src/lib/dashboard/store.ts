import * as React from "react"
import * as demo from "./demo-data"
import type { Department, Employee, HighRiskRow, Insight, RiskLevelName } from "./demo-data"
import type { StabilitySnapshot } from "./stability"

/*
  Remplace l'objet global window.HUMIND et les événements "stance:data" /
  "stance:import-done" de la version actuelle par un petit store React.
  Les données partent des valeurs de démo, puis sont remplacées par
  real-data.ts et stability.ts exactement comme l'original patchait window.HUMIND.
*/

export type SearchEmployee = {
  id: string
  name: string
  role: string
  dept: string
  riskScore: number
  riskLevel: RiskLevelName
}

export type Kpis = {
  total: number
  attritionRate: string | null
  avgRisk: number
  retentionRate: string | null
}

export type DashboardData = {
  departments: Department[]
  highRisk: HighRiskRow[]
  employees: Employee[]
  insights: Insight[]
  _searchEmps?: SearchEmployee[]
  _kpis?: Kpis
  _source?: string
  _stabilityHistory?: StabilitySnapshot[]
}

type State = {
  data: DashboardData
  /** Équivalent de `setDataEmpty(!!detail.empty)` sur chaque événement "stance:data". */
  dataEmpty: boolean
}

let state: State = {
  data: {
    departments: demo.departments,
    highRisk: demo.highRisk,
    employees: demo.employees,
    insights: demo.insights,
  },
  dataEmpty: false,
}

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getData() {
  return state.data
}

/** Object.assign(window.HUMIND, patch) + dispatch de "stance:data". */
export function patchData(patch: Partial<DashboardData>, detail: { empty?: boolean } = {}) {
  state = { data: { ...state.data, ...patch }, dataEmpty: !!detail.empty }
  listeners.forEach((l) => l())
}

export function useDashboardData() {
  return React.useSyncExternalStore(subscribe, () => state.data)
}

export function useDataEmpty() {
  return React.useSyncExternalStore(subscribe, () => state.dataEmpty)
}

/* ── Préférences et drapeaux persistés : mêmes clés que la version actuelle ── */

export type DataSource = "IBM Demo" | "Client Import"

export function readDataLoaded() {
  try {
    return sessionStorage.getItem("dataLoaded") === "true"
  } catch {
    return false
  }
}

export function writeDataLoaded() {
  try {
    sessionStorage.setItem("dataLoaded", "true")
  } catch {
    /* stockage indisponible */
  }
}

export function readDataSource(): string {
  try {
    return localStorage.getItem("stance-data-source") || "IBM Demo"
  } catch {
    return "IBM Demo"
  }
}

export function writeDataSource(source: string) {
  try {
    localStorage.setItem("stance-data-source", source)
  } catch {
    /* stockage indisponible */
  }
}

export function readHasClientData() {
  try {
    return localStorage.getItem("stance-has-client-data") === "1"
  } catch {
    return false
  }
}

export function writeHasClientData() {
  try {
    localStorage.setItem("stance-has-client-data", "1")
  } catch {
    /* stockage indisponible */
  }
}

export function readIsDirection() {
  try {
    return localStorage.getItem("stance-role") === "Direction"
  } catch {
    return false
  }
}

/* "stance:import-done" : ImportFlow prévient le shell qu'un import a abouti. */
const importListeners = new Set<() => void>()

export function onImportDone(listener: () => void) {
  importListeners.add(listener)
  return () => {
    importListeners.delete(listener)
  }
}

export function emitImportDone() {
  importListeners.forEach((l) => l())
}

/*
  _humindTweaks : même clé et même fusion avec les valeurs par défaut que useTweaks().
  Seule la densité est encore lue ; "accent" est conservé dans le JSON stocké
  (pour ne rien casser côté /dashboard) mais n'est plus appliqué ici (décision validée).
*/
export type Density = "calm" | "cockpit"
export type Tweaks = { density: Density; accent: string } & Record<string, unknown>

const DASH_DEFAULTS: Tweaks = { density: "calm", accent: "purple" }

export function readTweaks(): Tweaks {
  try {
    const stored = JSON.parse(localStorage.getItem("_humindTweaks") || "null")
    return stored ? { ...DASH_DEFAULTS, ...stored } : { ...DASH_DEFAULTS }
  } catch {
    return { ...DASH_DEFAULTS }
  }
}

export function writeTweaks(next: Tweaks) {
  try {
    localStorage.setItem("_humindTweaks", JSON.stringify(next))
  } catch {
    /* stockage indisponible */
  }
}
