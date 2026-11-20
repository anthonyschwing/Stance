import * as React from "react"
import { ArrowRightIcon, LogOutIcon, MoonIcon, SunIcon } from "lucide-react"
import { Area, AreaChart, YAxis } from "recharts"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { RiskBadge, RiskGauge, type RiskLevel } from "@/components/risk-badge"
import { StanceLogo } from "@/components/brand/logo"
import { useTheme } from "@/lib/theme"
import {
  getBriefing,
  getFinancial,
  getSummary,
  getTrend,
  type Briefing,
  type CockpitSummary,
  type Financial,
  type TrendPoint,
} from "@/lib/cockpit/api"

/*
  Cockpit (vue COMEX) : port visuel de assets/cockpit-app.jsx.
  Mêmes 4 appels, mêmes états (chargement, erreur, synthèse indisponible,
  tendance insuffisante), mêmes formats ($, %). Agrégats uniquement.
  Textes en anglais uniquement, comme aujourd'hui.
  Liens et déconnexion vers les routes /v2 (décision validée pour la prévisualisation).
*/

const DASHBOARD_HREF = "/v2/dashboard"
const SIGN_IN_HREF = "/v2/sign-in"

function signOut() {
  try {
    localStorage.removeItem("stance-role")
  } catch {
    /* stockage indisponible */
  }
  document.cookie = "stance_role=; path=/; max-age=0"
  window.location.href = SIGN_IN_HREF
}

function fmtMoney(n: number | null | undefined) {
  if (n == null) return "—"
  return "$" + Math.round(n).toLocaleString("en-US")
}

function fmtPct(n: number | null | undefined) {
  return n == null ? "—" : n + "%"
}

const SIGNAL_LEVEL: Record<string, RiskLevel> = { Critical: "critical", High: "high", Moderate: "medium", Low: "low" }

function ThemeToggle() {
  const { theme, toggle } = useTheme()
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </Button>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="gap-4 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col px-4">{children}</CardContent>
    </Card>
  )
}

function SynthesisBanner({ briefing, loading }: { briefing: Briefing | null; loading: boolean }) {
  if (loading) {
    return (
      <Card className="py-4">
        <CardContent className="px-4">
          <p role="status" className="text-sm text-muted-foreground">
            Generating synthesis…
          </p>
        </CardContent>
      </Card>
    )
  }
  if (!briefing) {
    return (
      <Card className="gap-2 py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-base font-semibold">HR health synthesis</CardTitle>
        </CardHeader>
        <CardContent className="px-4">
          <p className="text-sm text-muted-foreground">
            Synthesis unavailable right now — the KPIs below still reflect live data.
          </p>
        </CardContent>
      </Card>
    )
  }
  const signal = briefing.overallSignal || "Moderate"
  const level = SIGNAL_LEVEL[signal] ?? "medium"
  return (
    <Card className="gap-2 py-4">
      <CardHeader className="flex flex-wrap items-center gap-3 px-4">
        <CardTitle className="text-base font-semibold">HR health synthesis</CardTitle>
        <RiskBadge level={level} label={signal} />
      </CardHeader>
      <CardContent className="px-4">
        <p className="max-w-prose text-base leading-relaxed">{briefing.synthesis}</p>
      </CardContent>
    </Card>
  )
}

function Kpi({
  label,
  value,
  sub,
  level,
}: {
  label: string
  value: React.ReactNode
  sub: string
  level?: RiskLevel
}) {
  return (
    <div className="flex flex-col gap-1 bg-card p-4">
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        {level && <RiskGauge level={level} />}
        {label}
      </span>
      <span className="text-display leading-tight font-semibold tabular-nums">{value}</span>
      <span className="text-xs text-muted-foreground tabular-nums">{sub}</span>
    </div>
  )
}

function KPIRow({ summary, financial }: { summary: CockpitSummary; financial: Financial | null }) {
  return (
    <div className="grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          label="At-risk workforce"
          value={fmtPct(summary.atRiskPct)}
          sub={`${summary.atRisk} of ${summary.headcount} employees`}
        />
        <Kpi label="Critical risk" value={summary.critical} sub="requires immediate attention" level="critical" />
        <Kpi label="High risk" value={summary.high} sub="to monitor closely" level="high" />
        <Kpi
          label="Est. turnover cost exposure"
          value={financial ? fmtMoney(financial.estimatedCost) : "—"}
          sub={
            financial
              ? `${Math.round(financial.ratio * 100)}% of annual salary × ${financial.atRiskCount} at-risk profiles`
              : ""
          }
        />
    </div>
  )
}

function BarRows({ items }: { items: { label: string; v: number; display: string }[] }) {
  const max = Math.max(1, ...items.map((i) => i.v))
  return (
    <ul className="flex flex-col gap-3">
      {items.map((it) => (
        <li key={it.label} className="flex flex-col gap-1">
          <div className="flex justify-between gap-4 text-sm">
            <span className="truncate">{it.label}</span>
            <span className="font-medium tabular-nums">{it.display}</span>
          </div>
          <Progress value={(it.v / max) * 100} aria-label={it.label} className="h-1.5" />
        </li>
      ))}
    </ul>
  )
}

function TrendPanel({ trend }: { trend: TrendPoint[] }) {
  const withRisk = (trend || []).filter((t) => t.criticalCount != null && t.highCount != null)
  if (withRisk.length < 2) {
    return (
      <Section title="At-risk trend">
        <p className="text-sm text-muted-foreground">
          Trend builds up day by day from the daily snapshot — check back once a few weeks of history have accumulated.
        </p>
      </Section>
    )
  }
  const points = withRisk.map((t) => ({ date: t.date, v: (t.criticalCount as number) + (t.highCount as number) }))
  const config = { v: { label: "At-risk headcount", color: "var(--chart-1)" } } satisfies ChartConfig
  return (
    <Section title="At-risk headcount — trend">
      <ChartContainer config={config} className="aspect-auto h-36 w-full">
        <AreaChart data={points} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
          <YAxis hide domain={["dataMin", "dataMax"]} />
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
        <span>{withRisk[0].date}</span>
        <span>{withRisk[withRisk.length - 1].date}</span>
      </div>
    </Section>
  )
}

function Header() {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:gap-3 md:px-6">
        <a href="/" aria-label="Stance" className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <StanceLogo />
        </a>
        <Separator orientation="vertical" className="h-5 data-vertical:self-center" />
        <span className="text-sm text-muted-foreground">
          Cockpit<span className="hidden sm:inline"> · Direction</span>
        </span>
        <div className="ml-auto flex items-center gap-1">
          <Button asChild variant="ghost" size="sm" className="px-2 sm:px-3">
            <a href={DASHBOARD_HREF}>
              <span className="hidden sm:inline">Sentinelle (RH view)</span>
              <span className="sm:hidden">Sentinelle</span>
              <ArrowRightIcon />
            </a>
          </Button>
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOutIcon />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}

export function Cockpit() {
  const [summary, setSummary] = React.useState<CockpitSummary | null>(null)
  const [trend, setTrend] = React.useState<TrendPoint[]>([])
  const [financial, setFinancial] = React.useState<Financial | null>(null)
  const [briefing, setBriefing] = React.useState<Briefing | null>(null)
  const [briefingLoading, setBriefingLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    getSummary().then(setSummary).catch((e: Error) => setError(e.message))
    getTrend().then(setTrend).catch(() => setTrend([]))
    getFinancial().then(setFinancial).catch(() => setFinancial(null))
    getBriefing()
      .then(setBriefing)
      .catch(() => {})
      .finally(() => setBriefingLoading(false))
  }, [])

  let body: React.ReactNode
  if (error) {
    body = (
      <Card className="py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-base font-semibold">Could not load Cockpit data</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
      </Card>
    )
  } else if (!summary) {
    body = (
      <p role="status" className="text-sm text-muted-foreground">
        Loading executive briefing…
      </p>
    )
  } else {
    const deptItems = summary.byDepartment.map((d) => ({ label: d.department, v: d.atRiskPct, display: d.atRiskPct + "%" }))
    const tenureItems = summary.byTenure.map((t) => ({ label: t.bucket, v: t.atRiskPct, display: t.atRiskPct + "%" }))
    body = (
      <>
        <SynthesisBanner briefing={briefing} loading={briefingLoading} />
        <KPIRow summary={summary} financial={financial} />
        <div className="grid gap-4 lg:grid-cols-2">
          <TrendPanel trend={trend} />
          <Section title="At-risk % by department">
            <BarRows items={deptItems} />
          </Section>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Section title="At-risk % by tenure">
            <BarRows items={tenureItems} />
          </Section>
          <Section title="Cost assumption">
            <p className="text-sm text-muted-foreground">
              Estimated at {financial ? Math.round(financial.ratio * 100) : 50}% of annual salary per at-risk departure
              (critical + high risk profiles). Adjustable without a deployment via the{" "}
              <span className="font-mono text-xs">Turnover_Cost_Assumptions</span> table in Airtable.
            </p>
          </Section>
        </div>
      </>
    )
  }

  return (
    <div className="min-h-svh bg-background">
      <Header />
      <main className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 md:px-6">{body}</main>
    </div>
  )
}
