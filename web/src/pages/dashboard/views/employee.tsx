import * as React from "react"
import { ArrowLeftIcon, MinusIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react"
import { PolarAngleAxis, PolarGrid, Radar, RadarChart } from "recharts"
import { cn } from "cn"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { Progress } from "@/components/ui/progress"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { RiskBadge, RiskGauge } from "@/components/risk-badge"
import { useLang, useT } from "@/lib/i18n"
import { axesL, locEmp, type Employee } from "@/lib/dashboard/demo-data"
import { useDashboardData } from "@/lib/dashboard/store"
import { effortLabel, emp, priorityLabel, riskLevelLabel, type ViewId } from "../content"
import { levelFromName } from "../risk"
import { Panel } from "./overview"

/*
  Employee Intelligence (fiche collaborateur, Sentinelle) : port de
  assets/dashboard-employee.jsx. Même roster (top 10 par risque), même
  présélection depuis la recherche, même mise en évidence d'une dimension
  au clic (radar ou barre, second clic pour relâcher).
  Version sobre validée : bloc d'identité au lieu de la carte « joueur »,
  dimensions et facteurs en couleur de marque, couleur réservée au risque.
*/

/* Rendu **gras** (port du md() local de la fiche, sans gestion des retours à la ligne). */
function md(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <strong key={i} className="font-semibold">
        {p.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{p}</span>
    )
  )
}

function deltaText(d: number | null | undefined) {
  if (d == null) return ""
  return d > 0 ? "▲ +" + d : d < 0 ? "▼ " + d : "— 0"
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="truncate text-sm font-medium" title={typeof value === "string" ? value : undefined}>
        {value}
      </dd>
    </div>
  )
}

function Shortlist({ roster, sel, onSelect }: { roster: Employee[]; sel: number; onSelect: (i: number) => void }) {
  const t = useT()
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs text-muted-foreground">{t(emp.shortlist)}</span>
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-2 pb-3">
          {roster.map((r, i) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={i === sel}
              onClick={() => onSelect(i)}
              className={cn(
                "flex w-56 shrink-0 items-center gap-3 rounded-lg border bg-card px-3 py-2 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                i === sel && "border-primary"
              )}
            >
              <Avatar className="size-8">
                <AvatarFallback className="text-xs">{r.initials}</AvatarFallback>
              </Avatar>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{r.name}</span>
                <span className="truncate text-xs text-muted-foreground">{r.archetype}</span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <span className="text-sm font-semibold tabular-nums">{r.riskScore}</span>
                <RiskGauge level={levelFromName[r.riskLevel]} />
              </span>
            </button>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  )
}

function ProfileRadar({
  axes,
  values,
  locked,
  onLock,
}: {
  axes: string[]
  values: number[]
  locked: number
  onLock: (i: number) => void
}) {
  const t = useT()
  const data = axes.map((axis, i) => ({ axis, value: values[i] }))
  const config = { value: { label: t(emp.profile), color: "var(--chart-1)" } } satisfies ChartConfig

  return (
    <ChartContainer config={config} className="mx-auto aspect-4/3 w-full max-w-md">
      <RadarChart data={data} outerRadius="72%" margin={{ top: 8, right: 64, bottom: 8, left: 64 }}>
        <PolarGrid />
        <PolarAngleAxis
          dataKey="axis"
          tick={({ x, y, textAnchor, index, payload }) => (
            <text
              x={x}
              y={y}
              textAnchor={textAnchor}
              dominantBaseline="central"
              onClick={() => onLock(locked === index ? -1 : index)}
              className={cn(
                "cursor-pointer text-xs",
                locked === index ? "fill-foreground font-medium" : "fill-muted-foreground"
              )}
            >
              {payload.value}
            </text>
          )}
        />
        <Radar
          dataKey="value"
          stroke="var(--color-value)"
          strokeWidth={2}
          fill="var(--color-value)"
          fillOpacity={0.12}
          isAnimationActive={false}
          dot={({ cx, cy, index }) => (
            <circle
              key={index}
              cx={cx}
              cy={cy}
              r={locked === index ? 6 : 3}
              className="cursor-pointer fill-card stroke-primary"
              strokeWidth={2}
              onClick={() => onLock(locked === index ? -1 : index)}
            />
          )}
        />
      </RadarChart>
    </ChartContainer>
  )
}

function TrendIcon({ trend }: { trend: string }) {
  const t = useT()
  if (trend === "up") return <TrendingUpIcon className="size-4" aria-label={t(emp.trendUp)} />
  if (trend === "down") return <TrendingDownIcon className="size-4" aria-label={t(emp.trendDown)} />
  return <MinusIcon className="size-4" aria-label={t(emp.trendFlat)} />
}

export function EmployeeView({ onNav, selectedEmpId }: { onNav: (v: ViewId) => void; selectedEmpId: string | null }) {
  const t = useT()
  const { lang } = useLang()
  const data = useDashboardData()
  const roster = data.employees.map((r) => locEmp(r, lang))
  const [sel, setSel] = React.useState(() =>
    selectedEmpId ? Math.max(0, roster.findIndex((r) => r.id === selectedEmpId)) : 0
  )
  const [locked, setLocked] = React.useState(-1)

  /* Saut vers selectedEmpId quand il change depuis l'extérieur (recherche),
     comme l'effet [selectedEmpId] de l'original, ajusté pendant le rendu. */
  const [prevSelectedId, setPrevSelectedId] = React.useState(selectedEmpId)
  if (selectedEmpId !== prevSelectedId) {
    setPrevSelectedId(selectedEmpId)
    const idx = selectedEmpId ? roster.findIndex((r) => r.id === selectedEmpId) : -1
    if (idx >= 0) {
      setSel(idx)
      setLocked(-1)
    }
  }

  const back = (
    <Button variant="ghost" size="sm" className="self-start" onClick={() => onNav("overview")}>
      <ArrowLeftIcon />
      {t(emp.back)}
    </Button>
  )

  // Le code actuel plante sur une liste vide (import client pas encore traité).
  if (!roster.length) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <p className="text-sm text-muted-foreground">{t(emp.empty)}</p>
      </div>
    )
  }

  const e = roster[Math.min(sel, roster.length - 1)]
  const axes = axesL(lang)
  const level = levelFromName[e.riskLevel]
  const overall = Math.round(e.stats.reduce((a, b) => a + b, 0) / e.stats.length)

  return (
    <div className="flex flex-col gap-4">
      {back}

      <Shortlist
        roster={roster}
        sel={sel}
        onSelect={(i) => {
          setSel(i)
          setLocked(-1)
        }}
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={e.archetype} sub={t(emp.dna)}>
          <p className="text-sm text-muted-foreground">{e.archetypeLine}</p>
          <div className="mt-4 flex items-center gap-4 border-t pt-4">
            <Avatar className="size-12">
              <AvatarFallback>{e.initials}</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="flex items-center gap-2">
                <span className="truncate text-base font-semibold">{e.name}</span>
                <Badge variant="outline" className="font-mono">
                  {e.pos}
                </Badge>
              </span>
              <span className="truncate text-sm text-muted-foreground">{e.role}</span>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="flex items-baseline gap-1">
                <span className="text-2xl font-semibold tabular-nums">{e.riskScore}</span>
                <span className="text-xs text-muted-foreground">/100</span>
              </span>
              <RiskBadge level={level} label={t(riskLevelLabel[e.riskLevel])} />
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Field label={t(emp.dept)} value={e.dept} />
            <Field label={t(emp.base)} value={e.region} />
            <Field label={t(emp.tenure)} value={<span className="tabular-nums">{e.tenure}</span>} />
            <Field label={t(emp.riskScore)} value={<span className="tabular-nums">{e.riskScore}/100</span>} />
            <Field label={t(emp.riskLevel)} value={t(riskLevelLabel[e.riskLevel])} />
            <Field label={t(emp.profile)} value={<span className="tabular-nums">{overall}/100</span>} />
          </dl>
        </Panel>

        <Panel
          title={t(emp.radarTitle)}
          sub={t(emp.radarSub)}
          action={<Badge variant="outline">{t(emp.radarChip)}</Badge>}
        >
          <div className="flex flex-col gap-4">
            <ProfileRadar axes={axes} values={e.stats} locked={locked} onLock={setLocked} />
            <ul className="grid gap-1 sm:grid-cols-2 sm:gap-x-4">
              {axes.map((a, i) => {
                const on = locked === i
                return (
                  <li key={a}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setLocked(on ? -1 : i)}
                      className={cn(
                        "flex w-full flex-col gap-1 rounded-md px-2 py-1 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                        on && "bg-muted",
                        locked >= 0 && !on && "opacity-50"
                      )}
                    >
                      <span className="flex items-baseline justify-between gap-2 text-sm">
                        <span>{a}</span>
                        <span className="flex items-baseline gap-2">
                          <span className="text-xs text-muted-foreground tabular-nums" title={t(emp.vsLast)}>
                            {deltaText(e.deltas[i])}
                          </span>
                          <span className="font-medium tabular-nums">{e.stats[i]}</span>
                        </span>
                      </span>
                      <Progress value={e.stats[i]} aria-label={a} className="h-1" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel
          title={t(emp.summaryTitle)}
          sub={t(emp.summarySub)}
          action={<Badge variant="outline">{t(emp.summaryConf)}</Badge>}
        >
          <p className="text-sm leading-relaxed">{md(e.summary)}</p>
          <div className="mt-auto flex flex-wrap justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
            <span>{t(emp.summaryModel)}</span>
            <span>{t(emp.summaryUpdated)}</span>
          </div>
        </Panel>

        <Panel
          title={t(emp.actionsTitle)}
          sub={t(emp.actionsSub)}
          action={
            <Badge variant="outline" className="tabular-nums">
              {e.actions.length} {t(emp.actionsMoves)}
            </Badge>
          }
        >
          <ol className="flex flex-col divide-y">
            {e.actions.map((a, i) => (
              <li key={i} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-medium">
                  {a.p}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-sm font-medium">{a.title}</span>
                  {a.impact && <span className="text-xs text-muted-foreground">{a.impact}</span>}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
                  <Badge variant={a.pr === "hi" ? "default" : "secondary"}>
                    {t(emp.priority)} · {t(priorityLabel[a.pr] ?? priorityLabel.md)}
                  </Badge>
                  <span className="text-muted-foreground">
                    {t(emp.effort)} · {effortLabel[a.effort] ? t(effortLabel[a.effort]) : a.effort}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <Panel
        title={t(emp.factorsTitle)}
        sub={t(emp.factorsSub)}
        action={<RiskBadge level={level} label={t(riskLevelLabel[e.riskLevel])} />}
      >
        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {e.factors.map((f, i) => (
            <li key={i} className="flex flex-col gap-2 rounded-md border p-4">
              <span className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <TrendIcon trend={f.trend} />
              </span>
              <span className="flex items-baseline gap-1">
                <span className="text-2xl font-semibold tabular-nums">{f.w}</span>
                <span className="text-sm text-muted-foreground">%</span>
              </span>
              <span className="text-sm">{f.label}</span>
              <Progress value={f.w} aria-label={f.label} className="mt-auto h-1" />
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  )
}
