import type { ReactNode } from "react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RiskBadge, type RiskLevel } from "@/components/risk-badge"
import { StanceLogo } from "@/components/brand/logo"
import { useLang, useT } from "@/lib/i18n"
import { ProductPreview } from "./product-preview"
import {
  ASK,
  askSection,
  cta,
  features,
  footer,
  heat,
  hero,
  how,
  useCases,
} from "./content"

function Section({
  id,
  className,
  children,
}: {
  id?: string
  className?: string
  children: ReactNode
}) {
  return (
    <section id={id} className={cn("border-b", className)}>
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-16 lg:py-24">{children}</div>
    </section>
  )
}

function SectionHeader({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="flex max-w-2xl flex-col gap-3">
      <h2 className="text-2xl font-semibold text-foreground lg:text-display">{title}</h2>
      {lead && <p className="text-lg text-muted-foreground">{lead}</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ Hero */

export function HeroSection() {
  const t = useT()

  // Port à l'identique de « Try the demo » : charge le jeu IBM et ouvre le dashboard, sans connexion.
  function onTryDemo(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault()
    try {
      sessionStorage.setItem("dataLoaded", "true")
    } catch {
      /* stockage indisponible */
    }
    window.location.href = "/dashboard"
  }

  return (
    <section id="hero" className="border-b">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 lg:grid-cols-12 lg:items-center lg:gap-16 lg:py-24">
        <div className="flex flex-col gap-6 lg:col-span-5">
          <h1 className="text-display font-semibold text-balance text-foreground lg:text-hero">{t(hero.h1)}</h1>
          <p className="text-lg text-muted-foreground lg:text-xl">{t(hero.lead)}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <a href="/dashboard" id="tryDemoBtn" onClick={onTryDemo}>
                {t(hero.cta1)}
              </a>
            </Button>
            <Button size="lg" variant="ghost" asChild>
              <a href="/dashboard">{t(hero.cta2)}</a>
            </Button>
          </div>
          <p className="text-sm text-muted-foreground tabular-nums">{t(hero.note)}</p>
        </div>
        <div className="lg:col-span-7">
          <ProductPreview />
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------- Ask Stance */

export function AskSection() {
  const t = useT()
  const { lang } = useLang()

  return (
    <Section id="ask">
      <SectionHeader title={t(askSection.h2)} lead={t(askSection.lead)} />

      <Tabs defaultValue="0" orientation="vertical" className="flex-col gap-6 lg:flex-row">
        <TabsList className="h-auto w-full shrink-0 flex-col items-stretch gap-1 lg:w-80">
          {ASK.map((item, i) => (
            <TabsTrigger
              key={i}
              value={String(i)}
              className="h-auto px-3 py-2 text-left text-base font-normal whitespace-normal"
            >
              {t(item.q)}
            </TabsTrigger>
          ))}
        </TabsList>

        {ASK.map((item, i) => (
          <TabsContent key={i} value={String(i)} className="min-w-0 flex-1">
            <Card className="gap-0 py-0 shadow-none">
              <div className="flex flex-col gap-1 border-b p-6">
                <span className="text-sm text-muted-foreground">{t(askSection.query)}</span>
                <span className="text-lg font-medium text-foreground">{t(item.q)}</span>
              </div>

              <div className="grid lg:grid-cols-5 lg:divide-x">
                <div className="flex flex-col gap-6 p-6 lg:col-span-3">
                  <p className="text-2xl text-muted-foreground">{t(item.verdict)}</p>
                  <div className="flex flex-col gap-3">
                    <span className="text-sm text-muted-foreground">{t(askSection.reasoning)}</span>
                    <dl className="flex flex-col divide-y rounded-md border">
                      {t(item.reason).map(([k, v]) => (
                        <div key={k} className="grid gap-1 px-4 py-3 text-base sm:grid-cols-3 sm:gap-4">
                          <dt className="text-muted-foreground">{k}</dt>
                          <dd className="text-muted-foreground tabular-nums sm:col-span-2">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>

                <div className="flex flex-col gap-6 border-t p-6 lg:col-span-2 lg:border-t-0">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm text-muted-foreground">{t(askSection.conf)}</span>
                      <span className="text-sm font-medium text-foreground tabular-nums">
                        {item.conf}
                        {lang === "FR" ? " %" : "%"}
                      </span>
                    </div>
                    <Progress value={item.conf} aria-label={t(askSection.conf)} />
                    <span className="text-xs text-muted-foreground tabular-nums">{t(item.cnote)}</span>
                  </div>

                  <div className="flex flex-col gap-3">
                    <span className="text-sm text-muted-foreground">{t(askSection.actions)}</span>
                    <ol className="flex flex-col gap-3">
                      {t(item.actions).map(([prio, label], n) => (
                        <li key={label} className="flex gap-3 text-base">
                          <span className="text-muted-foreground tabular-nums">{n + 1}.</span>
                          <span className="flex flex-col gap-0.5">
                            <span className="text-foreground">{label}</span>
                            <span className="text-xs text-muted-foreground">
                              {t(askSection.priority[prio])}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </Section>
  )
}

/* ----------------------------------------------------------- How it works */

export function HowSection() {
  const t = useT()
  return (
    <Section id="how">
      <SectionHeader title={t(how.h2)} lead={t(how.lead)} />
      <ol className="grid gap-8 md:grid-cols-3 md:gap-6">
        {how.steps.map((s, i) => (
          <li key={s.t.EN} className="flex flex-col gap-2 border-t pt-4">
            <span className="text-sm text-muted-foreground tabular-nums">{i + 1}</span>
            <h3 className="text-lg font-medium text-foreground">{t(s.t)}</h3>
            <p className="text-base text-muted-foreground">{t(s.p)}</p>
          </li>
        ))}
      </ol>
    </Section>
  )
}

/* -------------------------------------------------------------- Use cases */

export function UseCasesSection() {
  const t = useT()
  return (
    <Section id="usecases">
      <SectionHeader title={t(useCases.h2)} />
      <dl className="grid border-t md:grid-cols-2 md:gap-x-12">
        {useCases.items.map((u) => (
          <div key={u.t.EN} className="flex flex-col gap-1 border-b py-5">
            <dt className="text-lg font-medium text-foreground">{t(u.t)}</dt>
            <dd className="text-base text-muted-foreground">{t(u.p)}</dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}

/* --------------------------------------------------------------- Features */

/* Mêmes seuils que buildHeat() de assets/landing.js : ≥ 65, ≥ 45, sinon. */
function heatLevel(v: number): RiskLevel {
  if (v >= 65) return "critical"
  if (v >= 45) return "medium"
  return "low"
}

const HEAT_CELL: Record<RiskLevel, string> = {
  critical: "bg-risk-critical/25",
  high: "bg-risk-high/25",
  medium: "bg-risk-medium/30",
  low: "bg-muted",
}

function Heatmap() {
  const t = useT()
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="text-xs text-muted-foreground">{t(features.f1.heat)}</figcaption>
      <table className="w-full table-fixed border-separate border-spacing-1 text-sm">
        <thead>
          <tr>
            <th className="w-16" />
            {heat.cols.map((c) => (
              <th key={c} scope="col" className="pb-1 text-left text-xs font-normal text-muted-foreground">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {heat.rows.map((row) => (
            <tr key={row.r}>
              <th scope="row" className="text-left text-xs font-normal text-muted-foreground">
                {row.r}
              </th>
              {row.v.map((v, i) => (
                <td
                  key={heat.cols[i]}
                  className={cn("h-10 rounded-sm px-2 text-foreground tabular-nums", HEAT_CELL[heatLevel(v)])}
                >
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap gap-4">
        {(["critical", "medium", "low"] as RiskLevel[]).map((l) => (
          <RiskBadge key={l} level={l} label={t(features.levels[l])} />
        ))}
      </div>
    </figure>
  )
}

export function FeaturesSection() {
  const t = useT()
  return (
    <Section id="features">
      <SectionHeader title={t(features.h2)} lead={t(features.lead)} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="shadow-none lg:col-span-2">
          <CardContent className="grid gap-8 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <h3 className="text-lg font-medium text-foreground">{t(features.f1.t)}</h3>
              <p className="text-base text-muted-foreground">{t(features.f1.p)}</p>
            </div>
            <Heatmap />
          </CardContent>
        </Card>
        <div className="flex flex-col gap-6">
          {[features.f2, features.f3].map((f) => (
            <div key={f.t.EN} className="flex flex-col gap-2 border-t pt-4">
              <h3 className="text-lg font-medium text-foreground">{t(f.t)}</h3>
              <p className="text-base text-muted-foreground">{t(f.p)}</p>
            </div>
          ))}
        </div>
      </div>
    </Section>
  )
}

/* -------------------------------------------------------------------- CTA */

export function CtaSection() {
  const t = useT()
  return (
    <Section id="cta">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeader title={t(cta.h2)} lead={t(cta.lead)} />
        <div className="flex flex-wrap gap-3">
          <Button size="lg" asChild>
            <a href="/dashboard">{t(cta.see)}</a>
          </Button>
          {/* Cible conservée telle quelle (#top) : voir le rapport. */}
          <Button size="lg" variant="outline" asChild>
            <a href="#top">{t(cta.demo)}</a>
          </Button>
        </div>
      </div>
    </Section>
  )
}

/* ----------------------------------------------------------------- Footer */

export function SiteFooter() {
  const t = useT()
  return (
    <footer>
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-8 sm:flex-row sm:items-center">
        <a href="/" aria-label="Stance">
          <StanceLogo />
        </a>
        <nav className="flex gap-6 text-sm">
          <a href="#features" className="text-muted-foreground transition-colors hover:text-foreground">
            {t(footer.features)}
          </a>
          <a href="/dashboard" className="text-muted-foreground transition-colors hover:text-foreground">
            {t(footer.dashboard)}
          </a>
        </nav>
        <Separator className="sm:hidden" />
        <span className="text-xs text-muted-foreground sm:ml-auto">{t(footer.meta)}</span>
      </div>
    </footer>
  )
}
