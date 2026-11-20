import { MenuIcon, MoonIcon, SunIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { StanceLogo } from "@/components/brand/logo"
import { useLang, useT, type Lang } from "@/lib/i18n"
import { useTheme } from "@/lib/theme"
import { nav } from "./content"

const LINKS = [
  { href: "#ask", label: nav.ask },
  { href: "#how", label: nav.how },
  { href: "#usecases", label: nav.usecases },
]

function LangSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useLang()
  const t = useT()
  return (
    <div
      role="group"
      aria-label={t(nav.lang)}
      className={cn("inline-flex items-center rounded-md border p-0.5", className)}
    >
      {(["EN", "FR"] as Lang[]).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className={cn(
            "h-6 rounded-sm px-2 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
            lang === l
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {l}
        </button>
      ))}
    </div>
  )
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

export function SiteHeader() {
  const t = useT()
  const { theme, toggle } = useTheme()

  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-6">
        <a href="/" aria-label="Stance" className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <StanceLogo />
        </a>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t(l.label)}
            </a>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          <LangSwitch />
          <ThemeToggle />
          <a
            href="/sign-in"
            className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t(nav.signin)}
          </a>
          <Button asChild>
            <a href="#cta">{t(nav.demo)}</a>
          </Button>
        </div>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="ml-auto md:hidden" aria-label={t(nav.menu)}>
              <MenuIcon />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-full max-w-xs gap-0">
            <SheetHeader className="border-b">
              <SheetTitle>
                <StanceLogo />
              </SheetTitle>
            </SheetHeader>
            <nav className="flex flex-col p-2">
              {LINKS.map((l) => (
                <SheetClose asChild key={l.href}>
                  <a
                    href={l.href}
                    className="rounded-md px-3 py-3 text-base text-foreground transition-colors hover:bg-muted"
                  >
                    {t(l.label)}
                  </a>
                </SheetClose>
              ))}
            </nav>
            <Separator />
            <div className="flex flex-col gap-4 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{t(nav.lang)}</span>
                <LangSwitch />
              </div>
              <Button variant="outline" onClick={toggle} className="justify-start">
                {theme === "dark" ? <SunIcon /> : <MoonIcon />}
                {t(theme === "dark" ? nav.lightmode : nav.darkmode)}
              </Button>
              <SheetClose asChild>
                <Button variant="outline" size="lg" asChild>
                  <a href="/sign-in">{t(nav.signin)}</a>
                </Button>
              </SheetClose>
              <SheetClose asChild>
                <Button size="lg" asChild>
                  <a href="#cta">{t(nav.demo)}</a>
                </Button>
              </SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
