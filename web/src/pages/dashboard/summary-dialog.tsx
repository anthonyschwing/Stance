import { DownloadIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { StanceMark } from "@/components/brand/logo"
import { useT } from "@/lib/i18n"
import type { Summary } from "@/lib/dashboard/demo-data"
import { rep } from "./content"

/*
  Fenêtre de synthèse : port de SummaryModal (assets/dashboard-app.jsx).
  Mêmes lignes de repli quand la synthèse n'en a pas, même export :
  une nouvelle fenêtre avec un document imprimable, puis window.print().
  Document aligné sur la nouvelle identité (décision validée).
*/

const FALLBACK_LINES = [
  ["01", "Risk concentrated in two units", "EMEA Sales & Platform Engineering."],
  ["02", "Drivers are explainable", "Compensation 42% · workload 18%."],
  ["03", "Recommended action protects ~€1.4M", "Over the next two quarters."],
]

/*
  Le document imprimé vit dans une fenêtre séparée, hors de la feuille de style
  de l'app : il ne peut pas lire les tokens. On recopie donc ici les valeurs du
  thème clair de globals.css (:root), à tenir synchronisées.
*/
const PRINT_TOKENS = {
  background: "oklch(1 0 0)",
  foreground: "oklch(0.21 0.01 270)",
  mutedForeground: "oklch(0.5 0.01 270)",
  border: "oklch(0.91 0.004 90)",
  primary: "oklch(0.42 0.12 285)",
}

/* Symbole Stance à plat (mêmes formes que StanceMark). */
const MARK_SVG = `<svg viewBox="0 0 106 134" width="20" height="25" aria-hidden="true" fill="${PRINT_TOKENS.primary}">
<rect x="0" y="0" width="24" height="108" rx="11"/>
<path d="M40.5 33 a10 10 0 0 1 20 0 V46 a8 8 0 0 1 -8 8 H48.5 a8 8 0 0 1 -8 -8 Z"/>
<rect x="40" y="61" width="21" height="65" rx="10.5"/>
<circle cx="90.4" cy="15" r="14.6"/>
<rect x="79" y="39" width="25" height="95" rx="12.5"/></svg>`

function esc(s: string) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string)
}

function exportPDF(s: Summary, lines: string[][], labels: { ai: string; preparedFor: string; employees: string }) {
  const w = window.open("", "_blank")
  if (!w) return
  const k = PRINT_TOKENS
  const linesHTML = lines
    .map(
      (l) =>
        `<div class="line"><span class="num">${esc(l[0])}</span><div><div class="title">${esc(l[1])}</div><div class="sub">${esc(l[2])}</div></div></div>`
    )
    .join("")
  const date = s.date || new Date().toLocaleDateString("en-GB", { month: "short", year: "numeric" })
  w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8">
<title>${esc(s.title || "Stance Executive Briefing")}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=Sora:wght@800&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0;}
  body{font-family:'IBM Plex Sans',sans-serif;background:${k.background};color:${k.foreground};padding:56px 64px;max-width:820px;margin:0 auto;font-variant-numeric:tabular-nums;}
  .logo{display:flex;align-items:center;gap:8px;margin-bottom:48px;}
  .logo-name{font-family:'Sora',sans-serif;font-weight:800;font-size:18px;}
  .eyebrow{font-size:12px;color:${k.mutedForeground};margin-bottom:16px;}
  h1{font-weight:600;font-size:24px;line-height:1.25;margin-bottom:8px;}
  .meta{font-size:12px;color:${k.mutedForeground};margin-bottom:32px;}
  .line{display:flex;gap:16px;align-items:flex-start;padding:16px 0;border-bottom:1px solid ${k.border};}
  .line:last-child{border-bottom:none;}
  .num{font-size:12px;font-weight:500;color:${k.primary};min-width:24px;padding-top:2px;}
  .title{font-size:16px;font-weight:600;margin-bottom:4px;}
  .sub{font-size:14px;color:${k.mutedForeground};line-height:1.5;}
  .footer{margin-top:48px;padding-top:16px;border-top:1px solid ${k.border};display:flex;justify-content:space-between;font-size:12px;color:${k.mutedForeground};}
  @media print{body{padding:40px 48px;}@page{margin:0;size:A4;}}
</style></head><body>
<div class="logo">${MARK_SVG}<span class="logo-name">Stance</span></div>
<div class="eyebrow">${esc(labels.ai)} · ${esc(date)}</div>
<h1>${esc(s.head || s.title || "Executive Workforce Briefing")}</h1>
<div class="meta">${esc(labels.preparedFor)} ${esc((s.for || "Executive Leadership").toUpperCase())} · ${esc(labels.employees)}</div>
<div class="lines">${linesHTML}</div>
<div class="footer"><span>Stance · Executive workforce intelligence</span><span>stance.app</span></div>
<script>window.onload=function(){(document.fonts?document.fonts.ready:Promise.resolve()).then(function(){window.print();});}</` + `script>
</body></html>`)
  w.document.close()
}

export function SummaryDialog({ s, onClose }: { s: Summary | null; onClose: () => void }) {
  const t = useT()
  if (!s) return null
  const lines = s.lines && s.lines.length ? s.lines : FALLBACK_LINES

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <StanceMark className="h-5" />
            {s.title}
          </DialogTitle>
          <DialogDescription>
            {t(rep.ai)} · {s.date}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-1">
          <h3 className="text-xl font-semibold">{s.head}</h3>
          <p className="text-xs text-muted-foreground">
            {t(rep.preparedFor)} {s.for.toUpperCase()} · {t(rep.employees)}
          </p>
        </div>

        <ol className="flex flex-col divide-y">
          {lines.map((l, i) => (
            <li key={i} className="flex gap-4 py-3">
              <span className="pt-0.5 text-xs font-medium text-primary tabular-nums">{l[0]}</span>
              <span className="flex flex-col gap-1">
                <span className="text-sm font-medium">{l[1]}</span>
                <span className="text-sm text-muted-foreground">{l[2]}</span>
              </span>
            </li>
          ))}
        </ol>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t(rep.close)}
          </Button>
          <Button
            onClick={() =>
              exportPDF(s, lines, { ai: t(rep.ai), preparedFor: t(rep.preparedFor), employees: t(rep.employees) })
            }
          >
            <DownloadIcon />
            {t(rep.export)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
