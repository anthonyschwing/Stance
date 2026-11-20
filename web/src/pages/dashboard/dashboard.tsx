import * as React from "react"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useLang, useT } from "@/lib/i18n"
import { summaries, summariesL, type Insight, type Summary } from "@/lib/dashboard/demo-data"
import { loadEmployees } from "@/lib/dashboard/real-data"
import {
  onImportDone,
  readDataLoaded,
  readDataSource,
  readHasClientData,
  useDataEmpty,
  writeDataLoaded,
  writeDataSource,
  writeHasClientData,
} from "@/lib/dashboard/store"
import { AppSidebar, BottomNav } from "./app-sidebar"
import { banner, copilotText, viewTitle, type ViewId } from "./content"
import { Copilot, type CopilotHandle } from "./copilot"
import { DensityProvider } from "./density"
import { ImportGate } from "./import-gate"
import { SummaryDialog } from "./summary-dialog"
import { Topbar } from "./topbar"
import { AnalyticsView } from "./views/analytics"
import { EmployeeView } from "./views/employee"
import { EngagementView } from "./views/engagement"
import { InsightsView } from "./views/insights"
import { OverviewView } from "./views/overview"
import { PipelinesView } from "./views/pipelines"
import { ReportsView } from "./views/reports"
import { RetentionView } from "./views/retention"

/*
  Shell du dashboard : port de App() (assets/dashboard-app.jsx).
  - vue initiale lue une fois dans le hash (#overview, #employee…), comme aujourd'hui ;
  - écran d'entrée tant que sessionStorage.dataLoaded n'est pas "true" ;
  - bandeau de source de données + bascule démo / données client ;
  - lien Cockpit si stance-role === "Direction".
  Les 8 vues sont migrées (lots 1 à 3).
*/

function initialView(): ViewId {
  const hash = window.location.hash.replace("#", "")
  return hash && hash in viewTitle ? (hash as ViewId) : "overview"
}

function DataSourceToggle({
  source,
  hasClientData,
  onChange,
}: {
  source: string
  hasClientData: boolean
  onChange: (s: string) => void
}) {
  const t = useT()
  if (!hasClientData) return null
  return (
    <ToggleGroup
      type="single"
      size="sm"
      variant="outline"
      spacing={0}
      value={source}
      onValueChange={(v) => v && onChange(v)}
      aria-label={t(banner.sourceLabel)}
    >
      <ToggleGroupItem value="IBM Demo" className="px-2 text-xs text-muted-foreground data-[state=on]:text-foreground">
        {t(banner.sourceDemo)}
      </ToggleGroupItem>
      <ToggleGroupItem value="Client Import" className="px-2 text-xs text-muted-foreground data-[state=on]:text-foreground">
        {t(banner.sourceClient)}
      </ToggleGroupItem>
    </ToggleGroup>
  )
}

export function Dashboard() {
  const t = useT()
  const { lang } = useLang()
  const [summary, setSummary] = React.useState<Summary | null>(null)
  const [view, setView] = React.useState<ViewId>(initialView)
  const [selectedEmpId, setSelectedEmpId] = React.useState<string | null>(null)
  const [dataLoaded, setDataLoaded] = React.useState(readDataLoaded)
  const [dataSource, setDataSource] = React.useState(readDataSource)
  const [hasClientData, setHasClientData] = React.useState(readHasClientData)
  const dataEmpty = useDataEmpty()
  const copilotAsk = React.useRef<CopilotHandle | null>(null)

  React.useEffect(
    () =>
      onImportDone(() => {
        writeHasClientData()
        setHasClientData(true)
      }),
    []
  )

  function loadIBMDataset() {
    writeDataLoaded()
    setDataLoaded(true)
  }

  function changeDataSource(next: string) {
    if (next === dataSource) return
    setDataSource(next)
    writeDataSource(next)
    loadEmployees(next)
  }

  function openInsight(it: Insight) {
    const q = t(copilotText.insightQ) + ": " + it.title
    if (copilotAsk.current) copilotAsk.current(q)
  }

  if (!dataLoaded) return <ImportGate onLoad={loadIBMDataset} />

  const views: Record<ViewId, React.ReactNode> = {
    overview: <OverviewView openInsight={openInsight} onNav={setView} />,
    attrition: <AnalyticsView />,
    engagement: <EngagementView />,
    retention: <RetentionView />,
    employee: <EmployeeView onNav={setView} selectedEmpId={selectedEmpId} />,
    heatmaps: <PipelinesView />,
    insights: <InsightsView openInsight={openInsight} />,
    reports: <ReportsView openSummary={setSummary} onGenerate={() => setSummary(summariesL(summaries, lang)[0])} />,
  }

  const bannerText =
    dataSource === "Client Import" ? (dataEmpty ? t(banner.clientEmpty) : t(banner.client)) : t(banner.demo)

  return (
    <DensityProvider>
      <SidebarProvider>
        <AppSidebar view={view} onNav={setView} />
        {/* lg+ : le contenu se resserre quand Ask Stance est ouvert (data-copilot posé par copilot.tsx). */}
        <SidebarInset className="@container/inset min-w-0 pb-16 md:pb-0 lg:in-data-[copilot=open]:mr-96">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted px-4 py-2 text-xs text-muted-foreground md:px-6">
            <span>{bannerText}</span>
            <DataSourceToggle source={dataSource} hasClientData={hasClientData} onChange={changeDataSource} />
          </div>
          <Topbar
            view={view}
            onNav={(v, id) => {
              setSelectedEmpId(id)
              setView(v)
            }}
          />
          <div className="flex-1 p-4 md:p-6">
            {views[view]}
          </div>
        </SidebarInset>
        <BottomNav view={view} onNav={setView} />
        <Copilot askRef={copilotAsk} />
        <SummaryDialog s={summary} onClose={() => setSummary(null)} />
      </SidebarProvider>
    </DensityProvider>
  )
}
