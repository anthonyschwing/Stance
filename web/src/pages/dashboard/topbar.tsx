import * as React from "react"
import { MoonIcon, SearchIcon, SunIcon } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { RiskBadge } from "@/components/risk-badge"
import { useLang, useT, type Lang } from "@/lib/i18n"
import { useTheme } from "@/lib/theme"
import { useDashboardData } from "@/lib/dashboard/store"
import { riskLevelLabel, search, shell, viewTitle, type ViewId } from "./content"
import { useDensity } from "./density"
import { levelFromName } from "./risk"

/* ── Recherche (port de SearchBar) : mêmes résultats, mêmes règles, présentée en palette ⌘K ── */
function Search({ onNav }: { onNav: (view: ViewId, empId: string | null) => void }) {
  const t = useT()
  const data = useDashboardData()
  const [open, setOpen] = React.useState(false)
  const [q, setQ] = React.useState("")

  React.useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setOpen(true)
      }
    }
    document.addEventListener("keydown", h)
    return () => document.removeEventListener("keydown", h)
  }, [])

  const query = q.toLowerCase().trim()
  const allEmps = data._searchEmps || data.employees || []
  const depts = data.departments || []

  const empResults =
    query.length >= 2
      ? allEmps
          .filter(
            (e) =>
              e.name.toLowerCase().includes(query) ||
              (e.role || "").toLowerCase().includes(query) ||
              (e.dept || "").toLowerCase().includes(query)
          )
          .slice(0, 6)
      : []
  const deptResults = query.length >= 2 ? depts.filter((d) => d.name.toLowerCase().includes(query)).slice(0, 3) : []

  function close() {
    setQ("")
    setOpen(false)
  }

  function pickEmployee(emp: { id: string; name: string }) {
    const top10 = data.employees || []
    const idx = top10.findIndex((e) => e.id === emp.id || e.name === emp.name)
    onNav("employee", idx >= 0 ? emp.id : top10[0]?.id || null)
    close()
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="w-full justify-start gap-2 font-normal text-muted-foreground @4xl/inset:w-64"
      >
        <SearchIcon />
        <span className="flex-1 truncate text-left">{t(search.placeholder)}</span>
        <kbd className="hidden rounded-sm border px-1 text-xs sm:inline">⌘K</kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={(o) => (o ? setOpen(true) : close())}
        title={t(search.placeholder)}
        description={t(search.placeholder)}
      >
        {/* shouldFilter désactivé : le filtrage reste celui du code actuel. */}
        <Command shouldFilter={false}>
        <CommandInput placeholder={t(search.placeholder)} value={q} onValueChange={setQ} />
        <CommandList>
          {query.length >= 2 && <CommandEmpty>{`${t(search.noResults)} "${q}"`}</CommandEmpty>}
          {empResults.length > 0 && (
            <CommandGroup heading={t(search.employees)}>
              {empResults.map((emp) => (
                <CommandItem key={emp.id || emp.name} value={"emp:" + (emp.id || emp.name)} onSelect={() => pickEmployee(emp)}>
                  <Avatar className="size-6">
                    <AvatarFallback className="text-xs">
                      {(emp.name || "").split(" ").map((w) => w[0] || "").join("").slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{emp.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {emp.role} · {emp.dept}
                    </span>
                  </span>
                  <span className="text-xs font-medium tabular-nums">{emp.riskScore}</span>
                  <RiskBadge level={levelFromName[emp.riskLevel] ?? "medium"} label={t(riskLevelLabel[emp.riskLevel] ?? riskLevelLabel.Moderate)} />
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {deptResults.length > 0 && (
            <CommandGroup heading={t(search.departments)}>
              {deptResults.map((d) => (
                <CommandItem
                  key={d.name}
                  value={"dept:" + d.name}
                  onSelect={() => {
                    onNav("attrition", null)
                    close()
                  }}
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{d.name}</span>
                    <span className="truncate text-xs text-muted-foreground tabular-nums">
                      {d.head} {t(search.employeesCount)} · {t(search.risk)} {Math.round(d.risk * 100)}%
                    </span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}

function LangSwitch() {
  const { lang, setLang } = useLang()
  const t = useT()
  return (
    <ToggleGroup
      type="single"
      size="sm"
      variant="outline"
      spacing={0}
      value={lang}
      onValueChange={(v) => v && setLang(v as Lang)}
      aria-label={t(shell.lang)}
    >
      {(["EN", "FR"] as Lang[]).map((l) => (
        <ToggleGroupItem key={l} value={l} className="px-2 text-xs text-muted-foreground data-[state=on]:text-foreground">
          {l}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const t = useT()
  return (
    <Button variant="ghost" size="icon" onClick={toggle} aria-label={t(theme === "dark" ? shell.toLight : shell.toDark)}>
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </Button>
  )
}

function DensitySwitch() {
  const t = useT()
  const [density, setDensity] = useDensity()
  return (
    <ToggleGroup
      type="single"
      size="sm"
      variant="outline"
      spacing={0}
      value={density}
      onValueChange={(v) => v && setDensity(v as "calm" | "cockpit")}
      aria-label={t(shell.densityLabel)}
    >
      <ToggleGroupItem value="calm" className="px-2 text-xs text-muted-foreground data-[state=on]:text-foreground">
        {t(shell.densityCalm)}
      </ToggleGroupItem>
      <ToggleGroupItem value="cockpit" className="px-2 text-xs text-muted-foreground data-[state=on]:text-foreground">
        {t(shell.densityCompact)}
      </ToggleGroupItem>
    </ToggleGroup>
  )
}

export function Topbar({ view, onNav }: { view: ViewId; onNav: (view: ViewId, empId: string | null) => void }) {
  const t = useT()
  const [density] = useDensity()
  return (
    <header className="flex flex-col gap-4 border-b px-4 py-4 md:px-6 @4xl/inset:flex-row @4xl/inset:items-center">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>
            Stance / {density === "cockpit" ? t(shell.crumbCockpit) : t(shell.crumbWorkspace)}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t(shell.live)} · {t(shell.synced)}
          </span>
        </span>
        <h1 className="truncate text-xl font-semibold tracking-tight">{t(viewTitle[view])}</h1>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full @4xl/inset:w-auto">
          <Search onNav={onNav} />
        </div>
        <LangSwitch />
        <ThemeToggle />
        <DensitySwitch />
      </div>
    </header>
  )
}
