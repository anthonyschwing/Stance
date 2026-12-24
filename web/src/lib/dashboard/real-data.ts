import { getData, patchData, type SearchEmployee } from "./store"
import type { Department, Employee, EmployeeAction, EmployeeFactor, HighRiskRow, Insight, RiskLevelName } from "./demo-data"

/*
  Port à l'identique de assets/dashboard-realdata.js :
  GET /api/employees[?source=], mêmes transformations, mêmes champs Airtable,
  même traitement du résultat vide et de l'erreur (on garde alors les données en place).
  `window.StanceData.load(source)` devient `loadEmployees(source)`.
*/

/** Ligne brute renvoyée par /api/employees (champs Airtable). */
type RawEmployee = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

function mapRiskLevel(v: string | undefined | null): RiskLevelName {
  if (!v) return "Low"
  const u = v.toLowerCase()
  if (u === "critical") return "Critical"
  if (u === "high") return "High"
  if (u === "medium" || u === "moderate") return "Moderate"
  return "Low"
}

function clamp(v: number) {
  return Math.min(100, Math.max(0, Math.round(v || 0)))
}

function deriveStats(e: RawEmployee) {
  return [
    clamp((e.JobLevel || 1) * 14 + (e.PerformanceRating || 3) * 8),
    clamp((e.PerformanceRating || 3) * 22),
    clamp((e.JobSatisfaction || 2) * 18 + (e.JobInvolvement || 2) * 8),
    clamp((e.WorkLifeBalance || 2) * 18 + (e.EnvironmentSatisfaction || 2) * 8),
    clamp(100 - (e["Risk Score"] || 50)),
    clamp((e.TrainingTimesLastYear || 2) * 10 + (e.Education || 2) * 8),
    clamp((e.RelationshipSatisfaction || 2) * 22),
    clamp(Math.min(1, (e.YearsAtCompany || 1) / Math.max(1, e.TotalWorkingYears || 1)) * 80),
  ]
}

function parseActions(rec: string | undefined): EmployeeAction[] {
  if (!rec) return [{ p: "A", title: "Manager check-in recommended", impact: "Early intervention", effort: "Low", pr: "hi" }]
  const lines = rec.replace(/\n/g, " ").split(/\d+[.)]\s+/).map((s) => s.trim()).filter((s) => s.length > 10).slice(0, 3)
  if (!lines.length) return [{ p: "A", title: rec.slice(0, 60), impact: "", effort: "Low", pr: "hi" }]
  return lines.map((s, i) => ({
    p: String.fromCharCode(65 + i),
    title: s.split(".")[0].trim().slice(0, 70),
    impact: s.includes(".") ? s.split(".").slice(1).join(".").trim().slice(0, 60) : "",
    effort: i === 0 ? "Low" : "Medium",
    pr: i === 0 ? "hi" : "md",
  }))
}

function parseFactors(insights: string | undefined): EmployeeFactor[] {
  if (!insights) return [{ label: "Risk factors unavailable", w: 100, trend: "flat" }]
  const lines = insights.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 4)
  const weights = [42, 28, 18, 12]
  return lines.map((l, i) => ({ label: l.slice(0, 45), w: weights[i] || 10, trend: i < 2 ? "up" : "flat" }))
}

function posAbbrev(role: string | undefined) {
  const m: Record<string, string> = {
    "Sales Executive": "SALES", "Research Scientist": "SCI", Manager: "MGR",
    "Laboratory Technician": "TECH", "Manufacturing Director": "DIR",
    "Healthcare Representative": "HC", "Human Resources": "HR",
    "Sales Representative": "REP", "Research Director": "R&D",
  }
  return m[role as string] || (role || "EMP").split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 4)
}

function deriveArchetype(riskLevel: RiskLevelName) {
  const m: Record<string, string> = { Critical: "The Flight Risk", High: "At Risk", Moderate: "Watch Closely", Low: "Stable Performer" }
  return m[riskLevel] || "Unknown"
}

export async function loadEmployees(source?: string) {
  try {
    const url = "/api/employees" + (source ? "?source=" + encodeURIComponent(source) : "")
    const res = await fetch(url)
    if (!res.ok) throw new Error("HTTP " + res.status)
    const raw: RawEmployee[] = await res.json()
    if (!Array.isArray(raw)) throw new Error("Unexpected response shape")

    if (!raw.length) {
      // Résultat vide légitime (ex. "Client Import" avant le premier import) :
      // on vide les vues plutôt que de laisser les données précédentes sous un nouveau libellé.
      patchData(
        {
          employees: [], highRisk: [], departments: [], _searchEmps: [],
          _kpis: { total: 0, attritionRate: null, avgRisk: 0, retentionRate: null },
          _source: source,
        },
        { empty: true }
      )
      console.log(`[Stance] No employees for source="${source || "(all)"}"`)
      return
    }

    const sorted = raw
      .filter((e) => e["Risk Score"] != null)
      .sort((a, b) => (b["Risk Score"] || 0) - (a["Risk Score"] || 0))

    // ── Employees (top 10 par risque pour les fiches) ──
    const employees: Employee[] = sorted.slice(0, 10).map((e) => {
      const fn = (e["First Name"] || "").trim()
      const ln = (e["Last Name"] || "").trim()
      const riskLevel = mapRiskLevel(e["Risk Level"])
      return {
        id: String(e.ID || e.id),
        name: `${fn} ${ln}`.trim(),
        initials: (fn[0] || "?") + (ln[0] || "?"),
        role: e.JobRole || "Employee",
        pos: posAbbrev(e.JobRole),
        dept: e.Department || "",
        region: e.Department || "",
        tenure: `${e.YearsAtCompany || 0}y`,
        age: e["﻿Age"] || e.Age || 0,
        reports: (e.JobLevel || 1) >= 4 ? "Manager" : "IC",
        riskScore: e["Risk Score"] || 0,
        riskLevel,
        archetype: deriveArchetype(riskLevel),
        archetypeLine: (e.AI_Insights || "").split(",")[0].trim(),
        stats: deriveStats(e),
        deltas: [0, 0, 0, 0, 0, 0, 0, 0],
        summary: e.HR_Recommendation || e.AI_Insights || "",
        actions: parseActions(e.HR_Recommendation),
        factors: parseFactors(e.AI_Insights),
        fr: {},
      }
    })

    // ── Tableau haut risque (vue Attrition) ──
    const highRisk: HighRiskRow[] = sorted.slice(0, 8).map((e) => ({
      name: `${(e["First Name"] || "").trim()} ${(e["Last Name"] || "").trim()}`.trim(),
      dept: e.Department || "",
      tenure: `${e.YearsAtCompany || 0}y`,
      risk: e["Risk Score"] || 0,
      driver: (e.AI_Insights || "").split(",")[0].slice(0, 40) || "Unknown",
      salary: e.MonthlyIncome ? `$${Number(e.MonthlyIncome).toLocaleString()}` : "—",
      // Ajout (règle unique validée) : même niveau Airtable que la fiche et la recherche.
      riskLevel: mapRiskLevel(e["Risk Level"]),
    }))

    // ── Départements (agrégés) ──
    const deptMap: Record<string, { name: string; head: number; riskSum: number; riskCount: number; engSum: number; otCount: number }> = {}
    raw.forEach((e) => {
      const d = e.Department || "Unknown"
      if (!deptMap[d]) deptMap[d] = { name: d, head: 0, riskSum: 0, riskCount: 0, engSum: 0, otCount: 0 }
      deptMap[d].head++
      if (e["Risk Score"] != null) {
        deptMap[d].riskSum += e["Risk Score"]
        deptMap[d].riskCount++
      }
      deptMap[d].engSum += (e.JobSatisfaction || 2) * 22
      deptMap[d].otCount += e.OverTime === "Yes" || e.Overtime === "Yes" ? 1 : 0
    })
    const departments: Department[] = Object.values(deptMap)
      .map((d) => ({ ...d, avg: d.riskCount ? d.riskSum / d.riskCount : 0 }))
      .sort((a, b) => b.avg - a.avg)
      .map((d) => ({
        name: d.name,
        head: d.head,
        risk: Math.min(1, d.avg / 100),
        eng: clamp(d.engSum / d.head),
        otime: Math.round((d.otCount / d.head) * 100) / 100,
        region: "MIXED",
      }))

    // ── KPIs ──
    const total = raw.length
    const hasAttrition = raw.some((e) => e.Attrition != null)
    const attritionCount = hasAttrition ? raw.filter((e) => e.Attrition === "Yes").length : null
    const attritionRate = hasAttrition ? (((attritionCount as number) / total) * 100).toFixed(1) : null
    const avgRisk = sorted.length ? Math.round(sorted.reduce((s, e) => s + e["Risk Score"], 0) / sorted.length) : 0
    const retentionRate = attritionRate ? (100 - parseFloat(attritionRate)).toFixed(1) : null

    // ── Tous les employés (champs de base) pour la recherche ──
    const _searchEmps: SearchEmployee[] = sorted
      .map((e) => {
        const fn = (e["First Name"] || "").trim()
        const ln = (e["Last Name"] || "").trim()
        const riskLevel = mapRiskLevel(e["Risk Level"])
        return {
          id: String(e.ID || e.id || ""),
          name: `${fn} ${ln}`.trim(),
          role: e.JobRole || "Employee",
          dept: e.Department || "",
          riskScore: e["Risk Score"] || 0,
          riskLevel,
        }
      })
      .sort((a, b) => b.riskScore - a.riskScore)

    // ── Insights calculés sur les données réelles ──
    const sortedDepts = [...departments].sort((a, b) => b.risk - a.risk)
    const topRiskDept: Partial<Department> = sortedDepts[0] || {}
    const highestOtDept: Partial<Department> = [...departments].sort((a, b) => b.otime - a.otime)[0] || {}
    const overtimeCount = raw.filter((e) => e.OverTime === "Yes" || e.Overtime === "Yes").length
    const criticalCount = sorted.filter((e) => mapRiskLevel(e["Risk Level"]) === "Critical").length
    const highCount = sorted.filter((e) => mapRiskLevel(e["Risk Level"]) === "High").length

    const dataInsights: Insight[] = [
      {
        sev: "red", tag: "Attrition · Predictive",
        title: `${criticalCount + highCount} employees at critical or high attrition risk`,
        body: `${criticalCount} critical and ${highCount} high-risk profiles detected across ${departments.length} departments.` +
              (topRiskDept.name ? ` ${topRiskDept.name} carries the highest average risk score.` : "") +
              (attritionRate ? ` Dataset attrition rate: ${attritionRate}% (${attritionCount} of ${total} employees).` : ""),
        meta: attritionRate ? [`Attrition ${attritionRate}%`, `${total} employees`, `${departments.length} depts`] : ["Live IBM data", `${total} employees`],
        tagFr: "Attrition · Prédictif",
        titleFr: `${criticalCount + highCount} employés à risque d'attrition critique ou élevé`,
        bodyFr: `${criticalCount} profils critiques et ${highCount} à haut risque détectés dans ${departments.length} départements.` +
                (topRiskDept.name ? ` ${topRiskDept.name} porte le score de risque moyen le plus élevé.` : "") +
                (attritionRate ? ` Taux d'attrition du dataset : ${attritionRate} % (${attritionCount} / ${total} employés).` : ""),
        metaFr: attritionRate ? [`Attrition ${attritionRate} %`, `${total} employés`, `${departments.length} depts`] : ["Données IBM réelles", `${total} employés`],
      },
      {
        sev: "amber", tag: "Overtime · Load signal",
        title: `${Math.round((overtimeCount / total) * 100)}% of workforce on overtime`,
        body: `${overtimeCount} of ${total} employees are working overtime.` +
              (highestOtDept.name ? ` ${highestOtDept.name} has the highest overtime rate at ${Math.round((highestOtDept.otime as number) * 100)}%.` : "") +
              " Overtime is the strongest single predictor of attrition risk in this dataset.",
        meta: [`${Math.round((overtimeCount / total) * 100)}% overtime`, "Burnout signal", "IBM data"],
        tagFr: "Heures sup. · Signal de charge",
        titleFr: `${Math.round((overtimeCount / total) * 100)} % des effectifs en heures supplémentaires`,
        bodyFr: `${overtimeCount} des ${total} employés font des heures supplémentaires.` +
                (highestOtDept.name ? ` ${highestOtDept.name} affiche le taux d'HS le plus élevé (${Math.round((highestOtDept.otime as number) * 100)} %).` : "") +
                " Les heures supplémentaires sont le plus fort prédicteur individuel du risque d'attrition dans ce dataset.",
        metaFr: [`${Math.round((overtimeCount / total) * 100)} % HS`, "Signal épuisement", "Données IBM"],
      },
      ...(getData().insights || []).slice(2),
    ]

    patchData({
      employees,
      highRisk,
      departments,
      _searchEmps,
      insights: dataInsights,
      _kpis: { total, attritionRate, avgRisk, retentionRate },
      _source: source,
    })

    console.log(`[Stance] Data loaded (source=${source || "(all)"}) — ${total} employees, attrition ${attritionRate}%, avg risk ${avgRisk}`)
  } catch (err) {
    console.warn("[Stance] Could not load real data, using mock:", (err as Error).message)
    patchData({}, {})
  }
}
