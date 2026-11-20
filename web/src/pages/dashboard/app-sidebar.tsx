import {
  ActivityIcon,
  BookmarkIcon,
  ChartLineIcon,
  ChevronsUpDownIcon,
  GaugeIcon,
  LayoutDashboardIcon,
  MenuIcon,
  SettingsIcon,
  ShieldAlertIcon,
  UsersRoundIcon,
  WorkflowIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { StanceLogo } from "@/components/brand/logo"
import { useT } from "@/lib/i18n"
import { readIsDirection } from "@/lib/dashboard/store"
import { BNAV, NAV, bnavLabel, groupLabel, navLabel, shell, type ViewId } from "./content"

/* Une icône neutre par entrée de navigation (pas d'icône décorative dans les titres). */
export const NAV_ICON: Record<ViewId, LucideIcon> = {
  overview: LayoutDashboardIcon,
  attrition: ChartLineIcon,
  engagement: ActivityIcon,
  retention: ShieldAlertIcon,
  employee: UsersRoundIcon,
  heatmaps: WorkflowIcon,
  insights: BookmarkIcon,
  reports: SettingsIcon,
}

const GROUPS = ["Analytics", "People", "Workspace"] as const

export function AppSidebar({ view, onNav }: { view: ViewId; onNav: (v: ViewId) => void }) {
  const t = useT()
  const { setOpenMobile } = useSidebar()
  const isDirection = readIsDirection()

  return (
    <Sidebar>
      <SidebarHeader className="h-14 justify-center px-4">
        <a href="/" aria-label="Stance" className="self-start rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <StanceLogo />
        </a>
      </SidebarHeader>

      <SidebarContent>
        {GROUPS.map((g) => (
          <SidebarGroup key={g}>
            <SidebarGroupLabel>{t(groupLabel[g])}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {NAV.filter((n) => n.group === g).map((n) => {
                  const Icon = NAV_ICON[n.id]
                  return (
                    <SidebarMenuItem key={n.id}>
                      <SidebarMenuButton
                        isActive={view === n.id}
                        aria-current={view === n.id ? "page" : undefined}
                        onClick={() => {
                          onNav(n.id)
                          setOpenMobile(false)
                        }}
                      >
                        <Icon />
                        <span>{t(navLabel[n.id])}</span>
                      </SidebarMenuButton>
                      {n.badge && <SidebarMenuBadge className="tabular-nums">{n.badge}</SidebarMenuBadge>}
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          {isDirection && (
            <SidebarMenuItem>
              <SidebarMenuButton asChild>
                <a href="/cockpit">
                  <GaugeIcon />
                  <span>{t(shell.cockpitLink)}</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg">
              <a href="/sign-in">
                <Avatar className="size-8 rounded-md">
                  <AvatarFallback className="rounded-md text-xs">CL</AvatarFallback>
                </Avatar>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">{t(shell.user)}</span>
                  <span className="truncate text-xs text-muted-foreground">{t(shell.userRole)}</span>
                </span>
                <ChevronsUpDownIcon className="text-muted-foreground" />
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

/* Barre d'onglets en bas, mobile uniquement : 4 vues + Menu (ouvre la navigation complète). */
export function BottomNav({ view, onNav }: { view: ViewId; onNav: (v: ViewId) => void }) {
  const t = useT()
  const { openMobile, setOpenMobile } = useSidebar()

  const item = "flex flex-1 flex-col items-center gap-1 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"

  return (
    <nav aria-label={t(shell.menu)} className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-background md:hidden">
      {BNAV.map((id) => {
        const Icon = NAV_ICON[id]
        const on = view === id
        return (
          <button
            key={id}
            type="button"
            aria-current={on ? "page" : undefined}
            onClick={() => {
              onNav(id)
              setOpenMobile(false)
            }}
            className={cn(item, on ? "text-foreground" : "text-muted-foreground")}
          >
            <Icon className={cn("size-5", on && "text-primary")} />
            <span>{t(bnavLabel[id]!)}</span>
          </button>
        )
      })}
      <button
        type="button"
        aria-expanded={openMobile}
        onClick={() => setOpenMobile(!openMobile)}
        className={cn(item, openMobile ? "text-foreground" : "text-muted-foreground")}
      >
        <MenuIcon className="size-5" />
        <span>{t(shell.menu)}</span>
      </button>
    </nav>
  )
}
