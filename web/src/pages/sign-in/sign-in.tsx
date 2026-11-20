import * as React from "react"
import { ArrowLeftIcon, LogInIcon, MoonIcon, SunIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { StanceLogo } from "@/components/brand/logo"
import { useT } from "@/lib/i18n"
import { useTheme } from "@/lib/theme"
import { nav } from "@/pages/landing/content"
import { signIn } from "./content"

// Recharts est lourd : l'aperçu n'est chargé que lorsque le panneau s'affiche (≥ lg).
const ProductPreview = React.lazy(() =>
  import("@/pages/landing/product-preview").then((m) => ({ default: m.ProductPreview }))
)

/*
  Port à l'identique du script de signin.html :
  - rôle par défaut "RH" ; "Direction" mène à /cockpit, "RH" à /dashboard ;
  - au clic sur « Sign in » ou « Continue as guest » : localStorage "stance-role"
    + cookie "stance_role" (path=/, 30 jours), relu par server.js pour /cockpit ;
  - aucun contrôle des identifiants, le formulaire ne se soumet pas.
  Les destinations restent les routes actuelles tant que dashboard et cockpit
  ne sont pas migrés.
*/
type Role = "RH" | "Direction"

function destinationFor(role: Role) {
  return role === "Direction" ? "/cockpit" : "/dashboard"
}

function persistRole(role: Role) {
  try {
    localStorage.setItem("stance-role", role)
  } catch {
    /* stockage indisponible */
  }
  document.cookie = "stance_role=" + role + "; path=/; max-age=" + 60 * 60 * 24 * 30
}

function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const t = useT()
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={t(theme === "dark" ? nav.toLight : nav.toDark)}
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </Button>
  )
}

function SignInForm() {
  const t = useT()
  const [role, setRole] = React.useState<Role>("RH")
  const dest = destinationFor(role)

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <a href="/" aria-label="Stance" className="self-start rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <StanceLogo />
      </a>

      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{t(signIn.title)}</h1>
        <p className="text-sm text-muted-foreground">{t(signIn.sub)}</p>
      </div>

      <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span id="role-label" className="text-sm font-medium">
            {t(signIn.roleLabel)}
          </span>
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            value={role}
            onValueChange={(v) => {
              // Comme l'original : un rôle est toujours sélectionné.
              if (v === "RH" || v === "Direction") setRole(v)
            }}
            aria-labelledby="role-label"
            className="grid w-full grid-cols-2"
          >
            <ToggleGroupItem value="RH" className="h-9 text-muted-foreground data-[state=on]:text-foreground">
              {t(signIn.roleRH)}
            </ToggleGroupItem>
            <ToggleGroupItem value="Direction" className="h-9 text-muted-foreground data-[state=on]:text-foreground">
              {t(signIn.roleDirection)}
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="email">{t(signIn.email)}</Label>
          <Input id="email" type="email" placeholder={t(signIn.emailPh)} autoComplete="email" />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="password">{t(signIn.password)}</Label>
            <a
              href="#"
              className="rounded-sm text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t(signIn.forgot)}
            </a>
          </div>
          <Input id="password" type="password" placeholder="••••••••" autoComplete="current-password" />
        </div>

        <Button asChild size="lg" className="w-full">
          <a href={dest} onClick={() => persistRole(role)}>
            <LogInIcon />
            {t(signIn.submit)}
          </a>
        </Button>
      </form>

      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">{t(signIn.or)}</span>
        <Separator className="flex-1" />
      </div>

      <div className="flex flex-col gap-4">
        <Button asChild variant="outline" size="lg" className="w-full">
          <a href={dest} onClick={() => persistRole(role)}>
            {t(signIn.guest)}
          </a>
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          {t(signIn.newTo)}{" "}
          <a
            href="#"
            className="rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t(signIn.request)}
          </a>
        </p>
      </div>
    </div>
  )
}

function useIsLarge() {
  const query = "(min-width: 64rem)"
  return React.useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(query)
      mql.addEventListener("change", cb)
      return () => mql.removeEventListener("change", cb)
    },
    () => window.matchMedia(query).matches
  )
}

function BrandPanel() {
  const t = useT()
  const isLarge = useIsLarge()
  if (!isLarge) return null
  return (
    <aside className="hidden flex-col justify-center gap-8 border-l bg-muted px-12 py-16 lg:flex">
      <div className="flex max-w-lg flex-col gap-3">
        <h2 className="text-display font-semibold tracking-tight">{t(signIn.brandTitle)}</h2>
        <p className="text-base text-muted-foreground">{t(signIn.brandLead)}</p>
      </div>
      <div className="max-w-lg">
        <React.Suspense fallback={<div className="h-96 rounded-xl border bg-card" />}>
          <ProductPreview />
        </React.Suspense>
      </div>
    </aside>
  )
}

export function SignIn() {
  const t = useT()
  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-2">
      <div className="flex flex-col">
        <header className="flex h-14 items-center justify-between px-4 sm:px-6">
          <a
            href="/"
            className="inline-flex items-center gap-2 rounded-md px-2 py-2 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeftIcon className="size-4" />
            {t(signIn.back)}
          </a>
          <ThemeToggle />
        </header>
        <main className="flex flex-1 items-center justify-center px-4 pt-8 pb-16 sm:px-6">
          <SignInForm />
        </main>
      </div>
      <BrandPanel />
    </div>
  )
}
