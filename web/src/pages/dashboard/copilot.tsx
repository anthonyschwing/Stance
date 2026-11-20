import * as React from "react"
import { MessageSquareTextIcon, RotateCcwIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { RiskBadge, type RiskLevel } from "@/components/risk-badge"
import { useLang, useT } from "@/lib/i18n"
import { answer } from "@/lib/dashboard/demo-data"
import { copilotText, riskLevelLabel, shell } from "./content"

/*
  Ask Stance (étape 7) : panneau latéral ancré à droite, sans voile.
  Logique portée à l'identique de CopilotBar (dashboard-app.jsx) :
  POST /api/ask { question } → server.js → /api/rag-ask (RAG Python, Airtable + Claude).
  Réponse { summary, risk_level, recommendations, confidence_score } ; en cas d'erreur,
  de non-2xx ou de délai (60 s), repli sur answer().
  Seul l'affichage change (décision validée) : la réponse du RAG est rendue en
  structure (synthèse, RiskBadge, confiance, recommandations numérotées) au lieu
  d'être aplatie en texte ; le repli answer() reste du texte **gras**.
*/

type StanceResponse = {
  summary?: string
  risk_level?: string
  recommendations?: string[]
  confidence_score?: number | null
  error?: unknown
}

type Msg =
  | { role: "u"; text: string }
  | { role: "a"; text: string }
  | { role: "a"; data: StanceResponse }

/* Rendu **gras** + retours à la ligne (port de md()). */
function md(text: string) {
  return text.split("\n").flatMap((line, li, arr) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g)
    const spans = parts.map((p, i) =>
      p.startsWith("**") && p.endsWith("**") ? (
        <strong key={`${li}.${i}`} className="font-semibold">
          {p.slice(2, -2)}
        </strong>
      ) : (
        <span key={`${li}.${i}`}>{p}</span>
      )
    )
    return li < arr.length - 1 ? [...spans, <br key={`br${li}`} />] : spans
  })
}

/* Niveau renvoyé par le RAG → niveau du RiskBadge (mêmes équivalences que real-data). */
function riskFrom(v: string | undefined): { level: RiskLevel; key: keyof typeof riskLevelLabel } | null {
  const u = (v || "").toLowerCase()
  if (u === "critical") return { level: "critical", key: "Critical" }
  if (u === "high") return { level: "high", key: "High" }
  if (u === "medium" || u === "moderate") return { level: "medium", key: "Moderate" }
  if (u === "low") return { level: "low", key: "Low" }
  return null
}

function StructuredAnswer({ data }: { data: StanceResponse }) {
  const t = useT()
  const { summary, risk_level, recommendations, confidence_score } = data
  const risk = riskFrom(risk_level)
  const hasMeta = !!risk_level || confidence_score != null

  return (
    <div className="flex flex-col gap-3">
      {summary && <p className="text-sm leading-relaxed whitespace-pre-line">{summary}</p>}
      {hasMeta && (
        <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {risk_level && (
            <div className="flex items-center gap-2">
              <dt>{t(copilotText.risk)}</dt>
              <dd>{risk ? <RiskBadge level={risk.level} label={t(riskLevelLabel[risk.key])} /> : <span className="text-foreground">{risk_level}</span>}</dd>
            </div>
          )}
          {confidence_score != null && (
            <div className="flex items-center gap-2">
              <dt>{t(copilotText.confidence)}</dt>
              <dd className="font-medium text-foreground tabular-nums">{confidence_score}%</dd>
            </div>
          )}
        </dl>
      )}
      {recommendations && recommendations.length > 0 && (
        <div className="flex flex-col gap-2 border-t pt-3">
          <span className="text-xs font-medium text-muted-foreground">{t(copilotText.recommendations)}</span>
          <ol className="flex flex-col gap-2">
            {recommendations.map((r, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <span className="w-4 shrink-0 text-muted-foreground tabular-nums">{i + 1}.</span>
                <span>{r}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}

function Message({ m }: { m: Msg }) {
  const t = useT()
  if (m.role === "u") {
    return (
      <div className="flex justify-end">
        <p className="max-w-11/12 rounded-lg bg-primary px-3 py-2 text-sm whitespace-pre-line text-primary-foreground">
          <span className="sr-only">{t(copilotText.you)}: </span>
          {m.text}
        </p>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted-foreground">{t(copilotText.author)}</span>
      {"data" in m ? <StructuredAnswer data={m.data} /> : <p className="text-sm leading-relaxed">{md(m.text)}</p>}
    </div>
  )
}

export type CopilotHandle = (question: string) => void

export function Copilot({ askRef }: { askRef: React.RefObject<CopilotHandle | null> }) {
  const t = useT()
  const { lang } = useLang()
  const [open, setOpen] = React.useState(false)
  const [val, setVal] = React.useState("")
  // Comme l'original : le message d'accueil est fixé dans la langue active à l'ouverture de la page.
  const [msgs, setMsgs] = React.useState<Msg[]>(() => [{ role: "a", text: t(copilotText.greeting) }])
  const [typing, setTyping] = React.useState(false)
  const msgsRef = React.useRef<HTMLDivElement>(null)
  const inputRef = React.useRef<HTMLTextAreaElement>(null)

  React.useEffect(() => {
    if (msgsRef.current) msgsRef.current.scrollTop = msgsRef.current.scrollHeight
  }, [msgs, typing, open])

  /* Hauteur automatique du champ, remise à une ligne après envoi. */
  React.useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = el.scrollHeight + "px"
  }, [val, open])

  /* Panneau ouvert : le contenu du dashboard se resserre à sa gauche (≥ lg). */
  React.useEffect(() => {
    const root = document.documentElement
    if (open) root.dataset.copilot = "open"
    else delete root.dataset.copilot
    return () => {
      delete root.dataset.copilot
    }
  }, [open])

  /* Clavier mobile (iOS) : expose la zone visible en variables CSS, comme trackVisualViewport(). */
  React.useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const root = document.documentElement
    const sync = () => {
      root.style.setProperty("--vv-h", vv.height + "px")
      root.style.setProperty("--vv-top", vv.offsetTop + "px")
    }
    vv.addEventListener("resize", sync)
    vv.addEventListener("scroll", sync)
    sync()
    return () => {
      vv.removeEventListener("resize", sync)
      vv.removeEventListener("scroll", sync)
    }
  }, [])

  const send = React.useCallback(
    async (q?: string) => {
      const text = (q || val).trim()
      if (!text) return
      setMsgs((m) => [...m, { role: "u", text }])
      setVal("")
      setTyping(true)
      try {
        const ctrl = new AbortController()
        const timer = setTimeout(() => ctrl.abort(), 60000)
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: text }),
          signal: ctrl.signal,
        })
        clearTimeout(timer)
        const data: StanceResponse = await res.json()
        setTyping(false)
        // Mêmes règles que l'original : erreur ou pas de summary → repli answer().
        const reply: Msg =
          !res.ok || data.error || !data.summary ? { role: "a", text: answer(text, lang) } : { role: "a", data }
        setMsgs((m) => [...m, reply])
      } catch {
        setTyping(false)
        setMsgs((m) => [...m, { role: "a", text: answer(text, lang) }])
      }
    },
    [val, lang]
  )

  // Permet à « Needs Attention » et « Saved Reports » d'ouvrir le copilot avec une question.
  const sendRef = React.useRef(send)
  React.useEffect(() => {
    sendRef.current = send
  }, [send])
  React.useEffect(() => {
    askRef.current = (q: string) => {
      setOpen(true)
      sendRef.current(q)
    }
  }, [askRef])

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} className="fixed right-4 bottom-20 z-40 shadow-sm md:right-6 md:bottom-6">
        <MessageSquareTextIcon />
        {t(copilotText.fab)}
      </Button>
    )
  }

  return (
    <aside
      role="dialog"
      aria-label={t(copilotText.title)}
      style={{ top: "var(--vv-top, 0px)", height: "var(--vv-h, 100dvh)" }}
      className="fixed right-0 z-50 flex w-full flex-col border-l bg-background md:w-96"
    >
      <header className="flex h-14 shrink-0 items-center gap-2 border-b pr-2 pl-4">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-semibold">{t(copilotText.title)}</span>
          <span className="truncate text-xs text-muted-foreground">{t(copilotText.sub)}</span>
        </div>
        {msgs.length > 1 && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t(copilotText.clear)}
            title={t(copilotText.clear)}
            onClick={() => setMsgs([{ role: "a", text: t(copilotText.greeting) }])}
          >
            <RotateCcwIcon />
          </Button>
        )}
        <Button variant="ghost" size="icon" aria-label={t(shell.close)} onClick={() => setOpen(false)}>
          <XIcon />
        </Button>
      </header>

      <div ref={msgsRef} aria-live="polite" className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 py-4">
        {msgs.map((m, i) => (
          <Message key={i} m={m} />
        ))}
        {typing && (
          <div role="status" className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">{t(copilotText.author)}</span>
            <span className="text-sm text-muted-foreground">{t(copilotText.typing)}</span>
          </div>
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-3 border-t p-4">
        <div className="flex flex-wrap gap-2">
          {copilotText.suggestions.map((s) => (
            <Button
              key={s.EN}
              type="button"
              variant="outline"
              size="sm"
              className="h-auto py-1 text-xs font-normal whitespace-normal"
              onClick={() => send(t(s))}
            >
              {t(s)}
            </Button>
          ))}
        </div>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            send()
          }}
        >
          <Textarea
            ref={inputRef}
            rows={1}
            aria-label={t(copilotText.ph)}
            value={val}
            onChange={(e) => setVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
            placeholder={t(copilotText.ph)}
            className="max-h-32 min-h-9 resize-none"
          />
          <Button type="submit" disabled={!val.trim() || typing}>
            {t(copilotText.ask)}
          </Button>
        </form>
      </div>
    </aside>
  )
}
