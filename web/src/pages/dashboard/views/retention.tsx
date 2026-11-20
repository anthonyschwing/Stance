import { Area, AreaChart, YAxis } from "recharts"
import { Card } from "@/components/ui/card"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { useT } from "@/lib/i18n"
import { retention } from "@/lib/dashboard/demo-data"
import { ret } from "../content"
import { Kpi, Panel } from "./overview"

/*
  Risk Intelligence : port de RetentionView (assets/dashboard-views.jsx).
  Mêmes valeurs (données de démo). Décisions validées : boutons 6M / 12M / 24M
  inopérants retirés, entrée « Baseline (no action) » retirée de la légende
  (aucune courbe correspondante).
*/

const AXIS = ["JAN", "MAR", "MAY", "JUL", "SEP", "NOV"]

export function RetentionView() {
  const t = useT()
  const config = { v: { label: t(ret.projected), color: "var(--chart-1)" } } satisfies ChartConfig
  const points = retention.map((v, i) => ({ i, v }))

  return (
    <div className="flex flex-col gap-4">
      <Card className="py-0">
        <div className="flex flex-wrap divide-x">
          <Kpi label={t(ret.proj)} value="91.4%" delta={t(ret.projD)} />
          <Kpi label={t(ret.interv)} value="93.1%" delta={t(ret.intervD)} />
          <Kpi label={t(ret.ci)} value="±1.6%" delta={t(ret.ciD)} />
          <Kpi label={t(ret.stab)} value={t(ret.stabV)} delta={t(ret.stabD)} />
        </div>
      </Card>

      <Panel title={t(ret.p1Title)} sub={t(ret.p1Sub)}>
        <ChartContainer config={config} className="aspect-auto h-60 w-full">
          <AreaChart data={points} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
            <YAxis hide domain={[86, 100]} />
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
          {AXIS.map((a) => (
            <span key={a}>{a}</span>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <span aria-hidden="true" className="h-0.5 w-4 bg-primary" />
          {t(ret.projected)}
        </div>
      </Panel>
    </div>
  )
}
