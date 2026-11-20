import * as React from "react"
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { RiskBadge } from "@/components/risk-badge"
import { useT } from "@/lib/i18n"
import { copilotAnswers, features, forecast, preview } from "./content"

/*
  Aperçu produit du hero. Données d'exemple reprises de la landing actuelle.
  C'est le « moment » de la page : la seule zone où la couleur des données apparaît.
*/

function Stat({
  label,
  value,
  children,
}: {
  label: string
  value: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1 p-4">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="flex items-baseline gap-1">
        <span className="text-display font-semibold text-foreground tabular-nums">{value}</span>
        <span className="text-sm text-muted-foreground tabular-nums">/100</span>
      </span>
      <span className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
        {children}
      </span>
    </div>
  )
}

function ForecastChart() {
  const t = useT()
  const config = {
    actual: { label: t(preview.actual), color: "var(--chart-1)" },
    projected: { label: t(preview.projected), color: "var(--chart-1)" },
  } satisfies ChartConfig

  return (
    <ChartContainer config={config} className="aspect-auto h-36 w-full">
      <LineChart data={forecast} margin={{ top: 8, right: 20, bottom: 0, left: 20 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="m"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          interval={1}
          className="tabular-nums"
        />
        <YAxis hide domain={[12, 22]} />
        <ReferenceLine x="0" stroke="var(--border)" />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              hideLabel
              formatter={(value, name) => (
                <span className="flex w-full justify-between gap-4">
                  <span className="text-muted-foreground">
                    {config[name as keyof typeof config]?.label}
                  </span>
                  <span className="font-medium text-foreground tabular-nums">{value}%</span>
                </span>
              )}
            />
          }
        />
        <Line
          dataKey="actual"
          type="monotone"
          stroke="var(--color-actual)"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
        <Line
          dataKey="projected"
          type="monotone"
          stroke="var(--color-projected)"
          strokeWidth={2}
          strokeDasharray="4 4"
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  )
}

/* Port à l'identique du formulaire copilot de assets/landing.js (choix de la réponse par mots-clés). */
function pickAnswerKey(input: string): "emea" | "burnout" | "default" {
  const q = input.toLowerCase()
  let key: "emea" | "burnout" | "default" = "default"
  if (q.indexOf("emea") > -1 || q.indexOf("sales") > -1 || q.indexOf("vente") > -1 || q.indexOf("attrition") > -1) key = "emea"
  if (q.indexOf("burnout") > -1 || q.indexOf("engineer") > -1 || q.indexOf("épuis") > -1 || q.indexOf("ingéni") > -1 || q.indexOf("overtime") > -1) key = "burnout"
  return key
}

function Copilot() {
  const t = useT()
  const [question, setQuestion] = React.useState("")
  const [answer, setAnswer] = React.useState<string | null>(null)

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    // Comportement actuel conservé : landing.js compare getLang() à 'fr' alors que
    // i18n.js renvoie 'FR', donc la réponse est toujours en anglais (signalé dans le rapport).
    setAnswer(copilotAnswers.en[pickAnswerKey(question)])
  }

  return (
    <div className="flex flex-col gap-2 border-t p-4">
      <form onSubmit={onSubmit} autoComplete="off" className="flex items-center gap-2">
        <label htmlFor="heroInput" className="sr-only">
          {t(preview.askLabel)}
        </label>
        <Input
          id="heroInput"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t(preview.ph)}
        />
        <Button type="submit">{t(preview.ask)}</Button>
      </form>
      {answer !== null && (
        <div role="status" className="flex flex-col gap-1 rounded-md bg-muted p-3">
          <span className="text-xs font-medium text-muted-foreground">{t(preview.answer)}</span>
          <p className="text-sm text-foreground">{answer}</p>
        </div>
      )}
    </div>
  )
}

export function ProductPreview() {
  const t = useT()

  return (
    <div className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm">
      <div className="flex h-10 items-center justify-between border-b px-4">
        <span className="text-sm font-medium">{t(preview.title)}</span>
        <span className="text-xs text-muted-foreground">{t(preview.sample)}</span>
      </div>

      <div className="grid grid-cols-2 divide-x border-b">
        <Stat label={t(preview.health)} value="78">
          {t(preview.healthDelta)}
        </Stat>
        <Stat label={t(preview.risk)} value="62">
          <RiskBadge level="medium" label={t(preview.moderate)} />
          <span className="hidden sm:inline">{t(preview.riskDelta)}</span>
        </Stat>
      </div>

      <div className="flex flex-col gap-3 border-b p-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">{t(preview.fcLabel)}</span>
          <span className="text-sm font-medium">{t(preview.fcTitle)}</span>
        </div>
        <ForecastChart />
      </div>

      <div className="grid sm:grid-cols-2 sm:divide-x">
        <div className="hidden flex-col gap-2 p-4 sm:flex">
          <span className="text-xs text-muted-foreground">{t(preview.exec)}</span>
          <p className="text-sm text-muted-foreground">{t(preview.execNarr)}</p>
        </div>
        <div className="flex flex-col gap-3 p-4">
          <span className="text-xs text-muted-foreground">{t(preview.rec)}</span>
          <ul className="flex flex-col gap-3">
            {preview.recs.map((r) => (
              <li key={r.t.EN} className="flex flex-col gap-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{t(r.t)}</span>
                  <RiskBadge level={r.level} label={t(features.levels[r.level])} />
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">{t(r.s)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <Copilot />
    </div>
  )
}
