import { Area, AreaChart, Cell, Line, LineChart, Pie, PieChart, YAxis } from "recharts"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { useT } from "@/lib/i18n"
import { engagementTrend } from "@/lib/dashboard/demo-data"
import { useDashboardData } from "@/lib/dashboard/store"
import { eng } from "../content"
import { BarList } from "./analytics"
import { Kpi, Panel } from "./overview"

/*
  Workforce Pulse : port de EngagementView (assets/dashboard-views.jsx).
  Engagement par département alimenté par /api/employees ; le reste en données
  de démo. Donut des facteurs en tokens de graphique (pas des couleurs de risque).
*/

const AXIS = ["JAN", "APR", "JUL", "OCT", "DEC"]

function Sparkline({ values }: { values: number[] }) {
  const config = { v: { label: "", color: "var(--chart-1)" } } satisfies ChartConfig
  return (
    <ChartContainer config={config} className="aspect-auto h-6 w-16">
      <LineChart data={values.map((v, i) => ({ i, v }))} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
        <YAxis hide domain={["dataMin", "dataMax"]} />
        <Line dataKey="v" type="monotone" stroke="var(--color-v)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
      </LineChart>
    </ChartContainer>
  )
}

export function EngagementView() {
  const t = useT()
  const data = useDashboardData()
  const trendConfig = { v: { label: t(eng.score), color: "var(--chart-1)" } } satisfies ChartConfig

  const drivers = [
    { key: "recognition", label: eng.recognition, v: 34, color: "var(--chart-1)" },
    { key: "manager", label: eng.manager, v: 26, color: "var(--chart-2)" },
    { key: "growth", label: eng.growth, v: 22, color: "var(--chart-3)" },
    { key: "workload", label: eng.workload, v: 18, color: "var(--chart-4)" },
  ]
  const driverConfig: ChartConfig = Object.fromEntries(drivers.map((d) => [d.key, { label: t(d.label), color: d.color }]))

  return (
    <div className="flex flex-col gap-4">
      <Card className="py-0">
        <div className="flex flex-wrap divide-x">
          <Kpi label={t(eng.enps)} value="+34" delta={t(eng.enpsD)} />
          <div className="relative flex min-w-36 flex-1">
            <Kpi label={t(eng.pulse)} value="74" unit="/100" delta={t(eng.pulseD)} />
            <div className="absolute top-4 right-4">
              <Sparkline values={engagementTrend} />
            </div>
          </div>
          <Kpi label={t(eng.part)} value="89%" delta={t(eng.partD)} />
          <Kpi label={t(eng.atrisk)} value="3" delta={t(eng.atriskD)} />
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          <Panel title={t(eng.p1Title)} sub={t(eng.p1Sub)}>
            <ChartContainer config={trendConfig} className="aspect-auto h-44 w-full">
              <AreaChart data={engagementTrend.map((v, i) => ({ i, v }))} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
                <YAxis hide domain={[60, 85]} />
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
            <div className="mt-2 flex justify-between text-xs text-muted-foreground">
              {AXIS.map((a) => (
                <span key={a}>{a}</span>
              ))}
            </div>
          </Panel>

          <Panel title={t(eng.p2Title)} sub={t(eng.p2Sub)}>
            <BarList items={data.departments.map((d) => ({ label: d.name, v: d.eng }))} />
          </Panel>
        </div>

        <div className="flex flex-col gap-4">
          <Panel title={t(eng.p3Title)} sub={t(eng.p3Sub)}>
            <div className="flex items-center gap-4">
              <ChartContainer config={driverConfig} className="aspect-square w-28 shrink-0">
                <PieChart>
                  <Pie
                    data={drivers}
                    dataKey="v"
                    nameKey="key"
                    innerRadius="62%"
                    outerRadius="100%"
                    strokeWidth={2}
                    stroke="var(--card)"
                    isAnimationActive={false}
                  >
                    {drivers.map((d) => (
                      <Cell key={d.key} fill={d.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <ul className="flex flex-1 flex-col gap-2 text-sm">
                {drivers.map((d) => (
                  <li key={d.key} className="flex items-center gap-2">
                    <span aria-hidden="true" className="size-2.5 shrink-0 rounded-xs" style={{ background: d.color }} />
                    <span className="flex-1">{t(d.label)}</span>
                    <span className="font-medium tabular-nums">{d.v}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>

          <Panel title={t(eng.p4Title)} sub={t(eng.p4Sub)}>
            <p className="text-sm text-muted-foreground">{t(eng.p4Body)}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge variant="outline" className="tabular-nums">
                {t(eng.chipPulse)}
              </Badge>
              <Badge variant="outline" className="tabular-nums">
                {t(eng.chipCadence)}
              </Badge>
              <Badge variant="outline">{t(eng.chipPto)}</Badge>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}
