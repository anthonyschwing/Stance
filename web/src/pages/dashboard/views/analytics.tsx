import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { RiskBadge } from "@/components/risk-badge"
import { useLang, useT } from "@/lib/i18n"
import { recommendations, recommendationsL } from "@/lib/dashboard/demo-data"
import { useDashboardData } from "@/lib/dashboard/store"
import { attr, driverLabel, effortLabel, riskLevelLabel } from "../content"
import { levelFromName } from "../risk"
import { Kpi, KpiStrip, Panel } from "./overview"

/*
  Analytics Hub : port de AttritionView (assets/dashboard-views.jsx).
  Tableau haut risque et départements alimentés par /api/employees (highRisk,
  departments), le reste en données de démo comme aujourd'hui. Niveau de risque :
  champ Airtable « Risk Level » (règle unique validée, comme la fiche et la recherche),
  seuil d'origine > 85 en repli pour les données de démo. Barres neutres, sans dégradé.
*/

export function BarList({ items }: { items: { label: string; v: number; display?: string | number }[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((it) => (
        <li key={it.label} className="flex flex-col gap-1">
          <div className="flex justify-between gap-4 text-sm">
            <span className="truncate">{it.label}</span>
            <span className="font-medium tabular-nums">{it.display ?? it.v}</span>
          </div>
          <Progress value={it.v} aria-label={it.label} className="h-1.5" />
        </li>
      ))}
    </ul>
  )
}

const initials = (name: string) => name.split(" ").map((p) => p[0]).join("")
const BANDS = [74, 88, 52, 31, 19]

export function AnalyticsView() {
  const t = useT()
  const { lang } = useLang()
  const data = useDashboardData()

  return (
    <div className="flex flex-col gap-4">
      <KpiStrip count={4}>
        <Kpi label={t(attr.exits)} value="1,043" delta={t(attr.exitsD)} />
        <Kpi label={t(attr.highrisk)} value="847" delta={t(attr.highriskD)} />
        <Kpi label={t(attr.regret)} value="6.4%" delta={t(attr.regretD)} />
        <Kpi label={t(attr.cost)} value="€1.4M" delta={t(attr.costD)} />
      </KpiStrip>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          <Panel
            title={t(attr.p1Title)}
            sub={t(attr.p1Sub)}
            action={
              <Badge variant="outline" className="tabular-nums">
                {t(attr.p1Chip)}
              </Badge>
            }
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t(attr.thEmp)}</TableHead>
                  <TableHead className="hidden md:table-cell">{t(attr.thDept)}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t(attr.thTenure)}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t(attr.thDriver)}</TableHead>
                  <TableHead className="text-right">{t(attr.thRisk)}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.highRisk.map((e, i) => {
                  // Règle unique : niveau Airtable (comme la fiche et la recherche) ;
                  // seuil d'origine « > 85 → critique, sinon élevé » pour les données de démo.
                  const name = e.riskLevel ?? (e.risk > 85 ? "Critical" : "High")
                  return (
                    <TableRow key={i}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="size-6">
                            <AvatarFallback className="text-xs">{initials(e.name)}</AvatarFallback>
                          </Avatar>
                          <div className="flex min-w-0 flex-col">
                            <span className="truncate font-medium">{e.name}</span>
                            <span className="truncate text-xs text-muted-foreground md:hidden">{e.dept}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground md:table-cell">{e.dept}</TableCell>
                      <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">{e.tenure}</TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <Badge variant="outline" className="font-normal">
                          {driverLabel[e.driver] ? t(driverLabel[e.driver]) : e.driver}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-3">
                          <span className="font-medium tabular-nums">{e.risk}</span>
                          <RiskBadge level={levelFromName[name]} label={t(riskLevelLabel[name])} className="w-20" />
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </Panel>

          <Panel title={t(attr.p2Title)} sub={t(attr.p2Sub)}>
            <BarList items={data.departments.map((d) => ({ label: d.name, v: Math.round(d.risk * 100) }))} />
          </Panel>
        </div>

        <div className="flex flex-col gap-4">
          <Panel title={t(attr.p3Title)} sub={t(attr.p3Sub)}>
            <BarList items={attr.bands.map((b, i) => ({ label: t(b), v: BANDS[i] }))} />
          </Panel>

          <Panel title={t(attr.p4Title)} sub={t(attr.p4Sub)}>
            <ol className="flex flex-col divide-y">
              {recommendationsL(recommendations, lang).map((r) => (
                <li key={r.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="flex h-6 shrink-0 items-center rounded-md bg-muted px-1.5 font-mono text-xs">{r.id}</span>
                  <span className="flex flex-col gap-1">
                    <span className="text-sm font-medium">{r.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {r.impact} · {t(attr.effort)}: {effortLabel[r.effort] ? t(effortLabel[r.effort]) : r.effort}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </div>
  )
}
