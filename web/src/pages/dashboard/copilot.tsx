import * as React from "react"
import { MessageSquareTextIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useLang, useT } from "@/lib/i18n"
import { answer } from "@/lib/dashboard/demo-data"
import { copilotText, shell } from "./content"

/*
  Ask Stance : port fonctionnel à l'identique de CopilotBar (dashboard-app.jsx).
  POST /api/ask { question } → server.js → Make → Airtable → Claude.
  Réponse { summary, risk_level, recommendations, confidence_score } mise en forme
  comme avant ; en cas d'erreur, de non-2xx ou de délai (60 s), repli sur answer().
  Le vrai travail de design de cette interface est l'étape 7 de la migration.
*/

type Msg = { role: "a" | "u"; text: string }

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

type StanceResponse = {
  summary?: string
  risk_level?: string
  recommendations?: string[]
  confidence_score?: number | null
  error?: unknown
}

/* Mise en forme de la réponse structurée renvoyée par Make (port de formatStanceResponse). */
function formatStanceResponse(data: StanceResponse) {
  const { summary, risk_level, recommendations, confidence_score } = data
  const parts: string[] = []
  if (summary) parts.push(summary)
  const meta: string[] = []
  if (risk_level) meta.push(`**Risk:** ${risk_level}`)
  if (confidence_score != null) meta.push(`**Confidence:** ${confidence_score}%`)
  if (meta.length) parts.push(meta.join(" · "))
  if (recommendations && recommendations.length) {
    parts.push("**Recommendations**\n" + recommendations.map((r) => `· ${r}`).join("\n"))
  }
  return parts.join("\n\n")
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
        const reply = !res.ok || data.error ? answer(text, lang) : data.summary ? formatStanceResponse(data) : answer(text, lang)
        setMsgs((m) => [...m, { role: "a", text: reply }])
      } catch {
        setTyping(false)
        setMsgs((m) => [...m, { role: "a", text: answer(text, lang) }])
      }
    },
    [val, lang]
  )

  // Permet à « Needs Attention » d'ouvrir le copilot avec une question.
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
      <Button
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-20 z-40 shadow-sm md:right-6 md:bottom-6"
      >
        <MessageSquareTextIcon />
        {t(copilotText.fab)}
      </Button>
    )
  }

  return (
    <div
      role="dialog"
      aria-label={t(copilotText.title)}
      style={{ maxHeight: "calc(var(--vv-h, 100dvh) - 6rem)" }}
      className="fixed inset-x-2 bottom-18 z-40 flex h-160 flex-col overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-sm md:inset-x-auto md:right-6 md:bottom-6 md:w-96"
    >
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-semibold">{t(copilotText.title)}</span>
          <span className="truncate text-xs text-muted-foreground">{t(copilotText.sub)}</span>
        </div>
        <Button variant="ghost" size="icon" aria-label={t(shell.close)} onClick={() => setOpen(false)}>
          <XIcon />
        </Button>
      </div>

      <div ref={msgsRef} aria-live="polite" className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
        {msgs.map((m, i) => (
          <div
            key={i}
            className={cn(
              "flex max-w-11/12 flex-col gap-1 rounded-lg px-3 py-2 text-sm",
              m.role === "a" ? "self-start bg-muted" : "self-end bg-primary text-primary-foreground"
            )}
          >
            {m.role === "a" && <span className="text-xs font-medium text-muted-foreground">{t(copilotText.author)}</span>}
            <p>{m.role === "a" ? md(m.text) : m.text}</p>
          </div>
        ))}
        {typing && (
          <div className="self-start rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground" role="status">
            {t(copilotText.typing)}
          </div>
        )}
        {msgs.length > 1 && (
          <Button
            variant="ghost"
            size="sm"
            className="self-center text-muted-foreground"
            onClick={() => setMsgs([{ role: "a", text: t(copilotText.greeting) }])}
          >
            {t(copilotText.clear)}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t px-4 pt-3">
        {copilotText.suggestions.map((s) => (
          <Button key={s.EN} type="button" variant="outline" size="sm" className="h-auto py-1 text-xs whitespace-normal" onClick={() => send(t(s))}>
            {t(s)}
          </Button>
        ))}
      </div>

      <form
        className="flex items-end gap-2 p-4"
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
  )
}
