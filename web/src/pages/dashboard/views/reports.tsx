import { FileTextIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { StanceMark } from "@/components/brand/logo"
import { useLang, useT } from "@/lib/i18n"
import { summaries, summariesL, type Summary } from "@/lib/dashboard/demo-data"
import { rep, statusLabel } from "../content"

/* Config (vue « reports ») : port de ReportsView. « Generate summary » ouvre la première synthèse, comme aujourd'hui. */

export function ReportsView({ openSummary, onGenerate }: { openSummary: (s: Summary) => void; onGenerate: () => void }) {
  const t = useT()
  const { lang } = useLang()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-prose text-sm text-muted-foreground">{t(rep.intro)}</p>
        <Button onClick={onGenerate}>
          <FileTextIcon />
          {t(rep.generate)}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {summariesL(summaries, lang).map((s, i) => (
          <button
            key={i}
            type="button"
            onClick={() => openSummary(s)}
            className="rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Card className="h-full gap-4 py-4 transition-colors hover:bg-muted">
              <CardHeader className="px-4">
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <StanceMark className="h-4" />
                  <span className="truncate">{s.title}</span>
                </CardTitle>
                <CardAction>
                  <Badge variant={s.status === "Ready" ? "secondary" : "outline"}>
                    {statusLabel[s.status] ? t(statusLabel[s.status]) : s.status}
                  </Badge>
                </CardAction>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 px-4">
                <span className="text-base font-semibold">{s.head}</span>
                <CardDescription className="text-xs">
                  {s.for.toUpperCase()} · {s.date.toUpperCase()}
                </CardDescription>
                {s.lines.length > 0 && (
                  <ol className="mt-2 flex flex-col divide-y border-t">
                    {s.lines.slice(0, 2).map((l) => (
                      <li key={l[0]} className="flex gap-3 py-2 text-sm">
                        <span className="text-xs text-muted-foreground tabular-nums">{l[0]}</span>
                        <span>{l[1]}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </button>
        ))}
      </div>
    </div>
  )
}
