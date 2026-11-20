import { Card } from "@/components/ui/card"
import { useLang, useT } from "@/lib/i18n"
import { insightsL, recommendations, recommendationsL, type Insight } from "@/lib/dashboard/demo-data"
import { useDashboardData } from "@/lib/dashboard/store"
import { effortLabel, ins } from "../content"
import { Kpi, Panel, Signal } from "./overview"

/* Saved Reports (vue « insights ») : port de InsightsView. Un clic sur un signal ouvre Ask Stance. */

export function InsightsView({ openInsight }: { openInsight: (it: Insight) => void }) {
  const t = useT()
  const { lang } = useLang()
  const data = useDashboardData()

  return (
    <div className="flex flex-col gap-4">
      <Card className="py-0">
        <div className="flex flex-wrap divide-x">
          <Kpi label={t(ins.active)} value="7" delta={t(ins.activeD)} />
          <Kpi label={t(ins.week)} value="12" delta={t(ins.weekD)} />
          <Kpi label={t(ins.conf)} value="88%" delta={t(ins.confD)} />
          <Kpi label={t(ins.actions)} value="24" delta={t(ins.actionsD)} />
        </div>
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Card className="px-2 py-2">
          <div className="flex flex-col divide-y">
            {insightsL(data.insights, lang).map((it, i) => (
              <Signal key={i} it={it} onOpen={() => openInsight(it)} />
            ))}
          </div>
        </Card>

        <Panel title={t(ins.recTitle)} sub={t(ins.recSub)}>
          <ul className="flex flex-col divide-y">
            {recommendationsL(recommendations, lang).map((r) => (
              <li key={r.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                <span className="text-sm font-medium">{r.title}</span>
                <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                  <span>
                    {t(ins.impact)}: {r.impact}
                  </span>
                  <span>
                    {t(ins.effort)}: {effortLabel[r.effort] ? t(effortLabel[r.effort]) : r.effort}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
