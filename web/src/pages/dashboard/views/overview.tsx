import * as React from "react"
import { UserRoundIcon } from "lucide-react"
import { Area, AreaChart, PolarAngleAxis, RadialBar, RadialBarChart, YAxis } from "recharts"
import { cn } from "cn"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { Progress } from "@/components/ui/progress"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { RiskBadge, RiskGauge, type RiskLevel } from "@/components/risk-badge"
import { useLang, useT } from "@/lib/i18n"
import { insightsL, locEmp, recommendations, recommendationsL, type Insight } from "@/lib/dashboard/demo-data"
import { bucketAxisLabels, bucketStability } from "@/lib/dashboard/stability"
import { useDashboardData } from "@/lib/dashboard/store"
import { bf, heatLevel, kpi, riskCat, riskLevelLabel, type ViewId } from "../content"
import { useDensity } from "../density"
import { levelFromName } from "../risk"

/*
  Executive Briefing : port de assets/dashboard-briefing.jsx.
  Mêmes données, mêmes règles d'affichage (cartes Attrition/Rétention masquées
  sans signal d'attrition, données de démo de stabilité tant que l'historique
  réel ne couvre pas la période). Sans verre, faisceau, halo ni animation.
*/

const levelFromSeverity: Record<Insight["sev"], RiskLevel> = {
  red: "critical",
  amber: "high",
  cyan: "medium",
  green: "low",
}

export function Panel({
  title,
  sub,
  action,
  className,
  children,
}: {
  title: string
  sub?: string
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <Card className={cn("gap-4 py-4", className)}>
      <CardHeader className="px-4">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        {sub && <CardDescription>{sub}</CardDescription>}
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col px-4">{children}</CardContent>
    </Card>
  )
}

/* ── Jauge semi-circulaire : zones 0–40 / 40–70 / 70–100 comme l'original ── */
function zoneLevel(frac: number): RiskLevel {
  if (frac < 0.4) return "critical"
  if (frac < 0.7) return "high"
  return "low"
}

const ZONE_COLOR: Record<RiskLevel, string> = {
  critical: "var(--risk-critical)",
  high: "var(--risk-high)",
  medium: "var(--risk-medium)",
  low: "var(--risk-low)",
}

function Gauge({ value, max = 100, unit, className }: { value: number; max?: number; unit?: string; className?: string }) {
  const level = zoneLevel(value / max)
  const config = { value: { label: "", color: ZONE_COLOR[level] } } satisfies ChartConfig
  return (
    <div className={cn("relative", className)}>
      <ChartContainer config={config} className="aspect-2/1 w-full">
        <RadialBarChart
          data={[{ value }]}
          startAngle={180}
          endAngle={0}
          cy="100%"
          innerRadius="140%"
          outerRadius="190%"
          margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        >
          <PolarAngleAxis type="number" domain={[0, max]} tick={false} axisLine={false} />
          <RadialBar
            dataKey="value"
            fill="var(--color-value)"
            background={{ fill: "var(--muted)" }}
            cornerRadius={4}
            isAnimationActive={false}
          />
        </RadialBarChart>
      </ChartContainer>
      <div className="absolute inset-x-0 bottom-0 flex items-baseline justify-center gap-1">
        <span className="text-display leading-none font-semibold tabular-nums">{Math.round(value)}</span>
        {unit && <span className="text-xs text-muted-foreground tabular-nums">{unit}</span>}
      </div>
    </div>
  )
}

/* ── Stabilité de la workforce ── */
type Range = "3M" | "6M" | "1A" | "3A"
const STAB_RANGE_ORDER: Range[] = ["3M", "6M", "1A", "3A"]
const STAB_RANGE_DAYS: Record<Range, number> = { "3M": 90, "6M": 180, "1A": 365, "3A": 1095 }
/* DONNÉES DE DÉMONSTRATION : utilisées tant que l'historique réel ne couvre pas la période. */
const STAB_DEMO: Record<Range, { axis: string[]; values: number[] }> = {
  "3M": { axis: ["W1", "W2", "W4", "W6", "W8", "W10", "Now"], values: [58, 62, 66, 68, 65, 70, 74, 72, 76, 78, 79, 81] },
  "6M": { axis: ["S1", "S3", "S5", "S7", "S9", "S11", "Now"], values: [52, 55, 59, 57, 62, 65, 63, 68, 71, 70, 75, 79] },
  "1A": { axis: ["Jan", "Mar", "Mai", "Jul", "Sep", "Nov", "Now"], values: [48, 52, 55, 53, 58, 61, 64, 67, 70, 73, 77, 81] },
  "3A": { axis: ["T1 24", "T3 24", "T1 25", "T3 25", "T1 26", "Now"], values: [40, 45, 49, 52, 56, 59, 62, 65, 69, 73, 77, 81] },
}

function StabilityChart({ className }: { className?: string }) {
  const t = useT()
  const data = useDashboardData()
  const [range, setRange] = React.useState<Range>("3M")

  const history = data._stabilityHistory || []
  const real = bucketStability(history, STAB_RANGE_DAYS[range])
  const isDemo = !real
  const values = real ?? STAB_DEMO[range].values
  const axis = real ? bucketAxisLabels(STAB_RANGE_DAYS[range]) : STAB_DEMO[range].axis
  const points = values.map((v, i) => ({ i, v }))

  const config = { v: { label: t(bf.stabValue), color: "var(--chart-1)" } } satisfies ChartConfig

  return (
    <Panel
      className={className}
      title={t(bf.stabTitle)}
      sub={t(bf.stabSub[range]) + (isDemo ? " · " + t(bf.stabDemo) : "")}
      action={
        <ToggleGroup
          type="single"
          size="sm"
          variant="outline"
          spacing={0}
          value={range}
          onValueChange={(v) => v && setRange(v as Range)}
          aria-label={t(bf.stabRange)}
        >
          {STAB_RANGE_ORDER.map((r) => (
            <ToggleGroupItem key={r} value={r} className="px-2 text-xs tabular-nums text-muted-foreground data-[state=on]:text-foreground">
              {r}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      }
    >
      <ChartContainer config={config} className="aspect-auto h-40 w-full">
        <AreaChart data={points} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
          <YAxis hide domain={[35, 90]} />
          <Area
            dataKey="v"
            type="monotone"
            stroke="var(--color-v)"
            strokeWidth={2}
            fill="var(--color-v)"
            fillOpacity={0.08}
            isAnimationActive={false}
          />
        </AreaChart>
      </ChartContainer>
      <div className="mt-2 flex justify-between text-xs text-muted-foreground tabular-nums">
        {axis.map((a, i) => (
          <span key={i}>{a}</span>
        ))}
      </div>
      <p className="mt-4 border-t pt-4 text-sm text-muted-foreground">{t(bf.stabNote)}</p>
    </Panel>
  )
}

/* ── Heatmap région × département : grille ≥ md, classement < md (comme l'original) ── */
const HM_LIST_PREVIEW = 6
export const HM_ROWS = ["EMEA", "AMER", "APAC"]
export const HM_COLS = ["Sales", "Eng", "Ops", "Prod", "CS", "G&A"]
const HM_VALUES = [
  [0.82, 0.6, 0.35, 0.28, 0.46, 0.2],
  [0.55, 0.71, 0.42, 0.34, 0.33, 0.22],
  [0.38, 0.48, 0.6, 0.5, 0.26, 0.24],
]

type HeatLevel = "high" | "mid" | "low"
const heatLevelOf = (v: number): HeatLevel => (v >= 0.65 ? "high" : v >= 0.45 ? "mid" : "low")
const HEAT_TOKEN: Record<HeatLevel, string> = { high: "var(--risk-high)", mid: "var(--risk-medium)", low: "var(--risk-low)" }
const HEAT_RISK: Record<HeatLevel, RiskLevel> = { high: "high", mid: "medium", low: "low" }

/** Couleur de la donnée : token de risque, intensité proportionnelle à la valeur. */
function heatFill(v: number) {
  return `color-mix(in oklch, ${HEAT_TOKEN[heatLevelOf(v)]} ${Math.round(25 + v * 60)}%, transparent)`
}

export function Heatmap({
  rows = HM_ROWS,
  cols = HM_COLS,
  values = HM_VALUES,
}: {
  rows?: string[]
  cols?: string[]
  values?: number[][]
}) {
  const t = useT()
  const [showAll, setShowAll] = React.useState(false)
  const ranked = rows.flatMap((r, ri) => values[ri].map((v, ci) => ({ r, c: cols[ci], v }))).sort((a, b) => b.v - a.v)
  const shown = showAll ? ranked : ranked.slice(0, HM_LIST_PREVIEW)

  return (
    <>
      <div className="hidden grid-cols-7 gap-1 md:grid">
        <div />
        {cols.map((c) => (
          <div key={c} className="pb-1 text-center text-xs text-muted-foreground">
            {c}
          </div>
        ))}
        {rows.map((r, ri) => (
          <React.Fragment key={r}>
            <div className="flex items-center text-xs text-muted-foreground">{r}</div>
            {values[ri].map((v, ci) => (
              <div
                key={ci}
                title={`${r} · ${cols[ci]}: ${Math.round(v * 100)}`}
                aria-label={`${r} · ${cols[ci]}: ${Math.round(v * 100)} (${t(heatLevel[heatLevelOf(v)])})`}
                style={{ background: heatFill(v) }}
                className="flex h-10 items-center justify-center rounded-sm text-xs font-medium text-foreground tabular-nums"
              >
                {Math.round(v * 100)}
              </div>
            ))}
          </React.Fragment>
        ))}
      </div>

      <ol className="flex flex-col divide-y md:hidden">
        {shown.map((it) => (
          <li key={it.r + "|" + it.c} className="flex items-center justify-between gap-4 py-2 text-sm">
            <span>
              {it.r} · {it.c}
            </span>
            <span className="flex items-center gap-4">
              <span className="font-medium tabular-nums">{Math.round(it.v * 100)}</span>
              <RiskBadge level={HEAT_RISK[heatLevelOf(it.v)]} label={t(heatLevel[heatLevelOf(it.v)])} className="w-20" />
            </span>
          </li>
        ))}
      </ol>
      {ranked.length > HM_LIST_PREVIEW && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 self-start md:hidden"
          aria-expanded={showAll}
          onClick={() => setShowAll((s) => !s)}
        >
          {showAll ? t(bf.showLess) : `${t(bf.showAll)} (${ranked.length})`}
        </Button>
      )}
    </>
  )
}

/* ── Signal (ex-Feed) ── */
export function Signal({ it, onOpen }: { it: Insight; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full gap-3 rounded-md px-2 py-3 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
    >
      <RiskGauge level={levelFromSeverity[it.sev]} className="mt-1 shrink-0 self-start" />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{it.title}</span>
          <Badge variant="outline" className="font-normal text-muted-foreground">
            {it.tag}
          </Badge>
        </span>
        <span className="text-sm text-muted-foreground">{it.body}</span>
        <span className="text-xs text-muted-foreground tabular-nums">{it.meta.join(" · ")}</span>
      </span>
    </button>
  )
}

/*
  Bandeau de KPI : grille dont les séparateurs sont les bordures droite/basse
  des cellules ; la grille déborde de 1 px pour que les bordures extérieures
  soient rognées par la carte. Plus de trait parasite quand les cellules
  passent à la ligne (ancien flex-wrap + divide-x), cellules vides neutres.
*/
const KPI_COLS: Record<number, string> = {
  4: "grid-cols-2 lg:grid-cols-4",
  5: "grid-cols-2 md:grid-cols-3 xl:grid-cols-5",
  6: "grid-cols-2 md:grid-cols-3 xl:grid-cols-6",
  7: "grid-cols-2 md:grid-cols-4 xl:grid-cols-7",
}

export function KpiStrip({ count, children }: { count: number; children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card text-card-foreground">
      <div className={cn("-mr-px -mb-px grid *:border-r *:border-b", KPI_COLS[count] ?? KPI_COLS[4])}>{children}</div>
    </div>
  )
}

export function Kpi({ label, value, unit, delta }: { label: string; value: string | number; unit?: string; delta?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 p-4">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="flex items-baseline gap-1">
        <span className="text-2xl font-semibold tabular-nums">{value}</span>
        {unit && <span className="text-sm text-muted-foreground tabular-nums">{unit}</span>}
      </span>
      {delta && <span className="text-xs text-muted-foreground tabular-nums">{delta}</span>}
    </div>
  )
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">{value}%</span>
      </div>
      <Progress value={value} aria-label={label} />
    </div>
  )
}

export function OverviewView({
  openInsight,
  onNav,
}: {
  openInsight: (it: Insight) => void
  onNav: (view: ViewId) => void
}) {
  const t = useT()
  const { lang } = useLang()
  const data = useDashboardData()
  const [density] = useDensity()
  const compact = density === "cockpit"

  const insights = insightsL(data.insights, lang).slice(0, 3)
  const recs = recommendationsL(recommendations, lang).slice(0, 3)
  const kd = data._kpis

  /* Attrition / Rétention 12M affichées seulement si le jeu de données porte un signal d'attrition. */
  const kpis = [
    { label: t(kpi.headcount), value: kd?.total ? kd.total.toLocaleString() : "—", delta: kd?.total ? `${kd.total} employees` : "" },
    kd?.attritionRate && { label: t(kpi.attrition), value: kd.attritionRate, unit: "%", delta: "Actual" },
    { label: t(kpi.risk), value: kd?.avgRisk || "—", unit: "/100", delta: "Avg risk score" },
    kd?.retentionRate && { label: t(kpi.retention), value: kd.retentionRate, unit: "%", delta: "Actual" },
    { label: t(kpi.engagement), value: "74", unit: "/100", delta: "▲ 3 pts" },
    { label: t(kpi.enps), value: "+34", delta: "▲ 6 vs Q3" },
    { label: t(bf.wcOvertime), value: "22", unit: "%", delta: "▲ 4" },
  ].filter(Boolean) as { label: string; value: string | number; unit?: string; delta?: string }[]

  const wcItems = [
    { label: bf.wcAttrition, v: "18.6%", delta: "▼ 1.4" },
    { label: bf.wcEngagement, v: "74/100", delta: "▲ 3" },
    { label: bf.wcPromo, v: "2.4%", delta: "→" },
    { label: bf.wcOvertime, v: "22%", delta: "▲ 4" },
  ]

  const topRisk = [
    { label: riskCat.comp, v: 42 },
    { label: riskCat.career, v: 24 },
    { label: riskCat.workload, v: 18 },
    { label: riskCat.manager, v: 10 },
    { label: riskCat.other, v: 6 },
  ]

  // Le code actuel plante si la liste est vide (import client pas encore traité) : on n'affiche rien.
  const e0 = data.employees[0]
  const spot = e0 ? locEmp(e0, lang) : null

  const gap = compact ? "gap-3" : "gap-4"

  return (
    <div className={cn("flex flex-col", gap)}>
      <KpiStrip count={kpis.length}>
        {kpis.map((k) => (
          <Kpi key={k.label} {...k} />
        ))}
      </KpiStrip>

      <div className={cn("grid lg:grid-cols-3", gap)}>
        <Panel
          title={t(bf.gauge)}
          sub={`${t(bf.metaline)} · ${kd?.total ? `${kd.total.toLocaleString()} ${t(bf.employees)}` : t(bf.loading)}`}
        >
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <Gauge value={78} unit="/ 100" className="w-full max-w-56" />
            <RiskBadge level="low" label={t(bf.healthStatus)} />
          </div>
        </Panel>
        <StabilityChart className="lg:col-span-2" />
      </div>

      <div className={cn("grid lg:grid-cols-3", gap)}>
        <Panel
          className="lg:col-span-2"
          title={t(bf.needsTitle)}
          sub={t(bf.critSub)}
          action={<Badge variant="outline">{t(bf.live)}</Badge>}
        >
          <div className="-mx-2 flex flex-col divide-y">
            {insights.map((it, i) => (
              <Signal key={i} it={it} onOpen={() => openInsight(it)} />
            ))}
          </div>
        </Panel>

        <Panel title={t(bf.execTitle)} sub={t(bf.metaline)}>
          <p className="text-sm">{t(bf.narr)}</p>
          <div className="mt-4 flex flex-col gap-4 border-t pt-4">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium">{t(bf.confTitle)}</span>
              <span className="text-xs text-muted-foreground">{t(bf.confSub)}</span>
            </div>
            <Meter label={t(bf.conf1)} value={97} />
            <Meter label={t(bf.conf2)} value={91} />
          </div>
        </Panel>
      </div>

      <div className={cn("grid lg:grid-cols-3", gap)}>
        <Panel className="lg:col-span-2" title={t(bf.heatTitle)} sub={t(bf.heatSub)}>
          <Heatmap />
        </Panel>

        <Panel title={t(bf.topRiskTitle)} sub={t(bf.topRiskSub)}>
          <ul className="flex flex-col gap-4">
            {topRisk.map((r) => (
              <li key={r.label.EN} className="flex flex-col gap-2">
                <div className="flex justify-between text-sm">
                  <span>{t(r.label)}</span>
                  <span className="font-medium tabular-nums">{r.v}%</span>
                </div>
                <Progress value={(r.v / 50) * 100} aria-label={t(r.label)} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className={cn("grid md:grid-cols-2 xl:grid-cols-3", gap)}>
        <Panel title={t(bf.retTitle)} sub={t(bf.retSub)}>
          <div className="flex items-center gap-4">
            <Gauge value={91} className="w-32 shrink-0" />
            <div className="flex flex-col gap-1">
              <span className="text-2xl font-semibold tabular-nums">91.4%</span>
              <span className="text-xs text-muted-foreground">{t(bf.retForecast)}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{t(bf.retTrailing)}</span>
            </div>
          </div>
          <Badge variant="secondary" className="mt-4 self-start tabular-nums">
            {t(bf.retWith)}
          </Badge>
        </Panel>

        <Panel title={t(bf.spotTitle)} sub={t(bf.spotSub)}>
          {spot && (
            <div className="flex flex-1 flex-col gap-4">
              <div className="flex items-center gap-3">
                <Avatar className="size-10">
                  <AvatarFallback className="text-sm">{spot.initials}</AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">{spot.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{spot.archetype}</span>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="flex items-baseline gap-1">
                    <span className="text-xl font-semibold tabular-nums">{spot.riskScore}</span>
                    <span className="text-xs text-muted-foreground">/100</span>
                  </span>
                  <RiskBadge level={levelFromName[spot.riskLevel]} label={t(riskLevelLabel[spot.riskLevel])} />
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{t(bf.spotLine)}</p>
              <Button variant="outline" className="mt-auto w-full" onClick={() => onNav("employee")}>
                <UserRoundIcon />
                {t(bf.spotCta)}
              </Button>
            </div>
          )}
        </Panel>

        <Panel title={t(bf.recTitle)} sub={t(bf.recSub)} className="md:col-span-2 xl:col-span-1">
          <ol className="flex flex-col divide-y">
            {recs.map((r, i) => (
              <li key={r.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-medium tabular-nums">
                  {i + 1}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-sm font-medium">{r.title}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{r.impact}</span>
                </span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <Panel title={t(bf.wcTitle)} sub={t(bf.wcSub)}>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-4">
          {wcItems.map((w) => (
            <div key={w.label.EN} className="flex flex-col gap-1 bg-card p-4">
              <span className="text-xs text-muted-foreground">{t(w.label)}</span>
              <span className="text-xl font-semibold tabular-nums">{w.v}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{w.delta}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}
