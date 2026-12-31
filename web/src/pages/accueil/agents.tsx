import { useEffect, useRef, type ReactNode, type RefObject } from "react"
import "./agents.css"

export type NomAgent = "sentinelle" | "ask" | "compass"

// Une barre du logo, posée sur sa base.
function Barre({ x, y, h, l = 13, c, angle = 0 }: { x: number; y: number; h: number; l?: number; c: string; angle?: number }) {
  return (
    <rect className={c} x={x} y={y} width={l} height={h} rx={l / 2} transform={angle ? `rotate(${angle} ${x + l / 2} ${y + h})` : undefined} />
  )
}

// cx, cy : le centre du visage. Au repos, les yeux peuvent en être écartés ; pour suivre la souris, ils en repartent.
function Yeux({ x, y, c, cx, cy }: { x: number; y: number; c: string; cx: number; cy: number }) {
  return (
    <g className="ag-yeux" data-dx={cx - (x + 22.5)} data-dy={cy - (y + 16)}>
      <Barre x={x} y={y} h={32} c={c} />
      <Barre x={x + 32} y={y} h={32} c={c} />
    </g>
  )
}

// Les trois personnages, chacun dans un carré de 160. Une forme ronde, deux barres pour le regard.
const CORPS: Record<NomAgent, ReactNode> = {
  sentinelle: (
    <>
      <circle className="ag-encre" cx="74" cy="96" r="60" />
      <Barre x={118} y={8} h={40} l={14} c="ag-violet" angle={24} />
      <Yeux x={68} y={78} c="ag-blanc" cx={74} cy={96} />
    </>
  ),
  ask: (
    <>
      <path className="ag-violet" d="M84 24a62 62 0 1 1-30 116L16 152l12-38A62 62 0 0 1 84 24z" />
      <Yeux x={62} y={70} c="ag-blanc" cx={84} cy={86} />
    </>
  ),
  compass: (
    <>
      <path className="ag-mauve" d="M78 28H132a8 8 0 0 1 8 8V92A62 62 0 1 1 78 28Z" />
      <Yeux x={74} y={58} c="ag-encre" cx={78} cy={90} />
    </>
  ),
}

export function Agent({ nom, className = "" }: { nom: NomAgent; className?: string }) {
  return (
    <svg className={`ag-agent ${className}`} viewBox="0 0 160 160" aria-hidden="true">
      {CORPS[nom]}
    </svg>
  )
}

// L'agent qui intervient dans une page : il monte à sa place quand sa partie arrive à l'écran.
// Sans animation (réglage du visiteur, impression), il est déjà là.
export function Arrivee({ nom }: { nom: NomAgent }) {
  const place = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = place.current
    if (!el || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return
    el.dataset.etat = "attend"
    const guetteur = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        el.dataset.etat = "arrive"
        guetteur.disconnect()
      },
      { threshold: 1, rootMargin: "0px 0px -12% 0px" },
    )
    guetteur.observe(el)
    return () => guetteur.disconnect()
  }, [])
  return (
    <span ref={place} className="ag-arrivee">
      <Agent nom={nom} />
    </span>
  )
}

// Chaque agent au travail. Le bas du dessin (y = 320) est le sol commun.
const DECOR: Record<NomAgent, ReactNode> = {
  sentinelle: (
    <>
      <path className="ag-clair" d="M150 218 400 112V320H372Z" />
      <Barre x={236} y={214} h={106} l={18} c="ag-encre" />
      <Barre x={272} y={176} h={144} l={18} c="ag-encre" />
      <Barre x={306} y={150} h={170} l={18} c="ag-violet" angle={14} />
      <Barre x={372} y={196} h={124} l={18} c="ag-encre" />
      <g transform="translate(0 117) scale(1.3)">{CORPS.sentinelle}</g>
    </>
  ),
  ask: (
    <>
      <path className="ag-blanc" d="M258 26h98a22 22 0 0 1 22 22v72a22 22 0 0 1-22 22H270l-34 30V48a22 22 0 0 1 22-22z" />
      <Barre x={268} y={82} h={34} l={16} c="ag-encre" />
      <Barre x={300} y={52} h={64} l={16} c="ag-violet" />
      <Barre x={332} y={70} h={46} l={16} c="ag-encre" />
      <g transform="translate(14 108) scale(1.39)">{CORPS.ask}</g>
    </>
  ),
  compass: (
    <>
      <rect className="ag-encre" x="20" y="262" width="112" height="90" rx="16" />
      <rect className="ag-encre" x="142" y="184" width="112" height="160" rx="16" />
      <rect className="ag-violet" x="264" y="96" width="112" height="250" rx="16" />
      <path className="ag-pointille" d="M152 84Q206 24 300 52" />
      <g transform="translate(8 114) scale(.96)">{CORPS.compass}</g>
      <circle className="ag-violet" cx="320" cy="62" r="17" />
    </>
  ),
}

export function Scene({ nom }: { nom: NomAgent }) {
  return (
    <svg className="ag-scene" viewBox="0 0 400 320" aria-hidden="true">
      {DECOR[nom]}
    </svg>
  )
}

// Une rangée de salariés : un point et une barre, comme dans le logo. Un seul commence à partir.
const TAILLES = [104, 128, 92, 140, 112, 98, 134, 108, 124, 118, 96, 138, 110, 126, 100, 132]
const PARTANT = 8

export function Foule() {
  return (
    <svg className="ag-foule" viewBox="0 0 1120 230" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {TAILLES.map((h, i) => {
        // La place devant elle reste libre.
        if (i === PARTANT + 1) return null
        const x = 22 + i * 70
        const c = i === PARTANT ? "ag-violet" : "ag-encre"
        return (
          <g key={i} transform={i === PARTANT ? `rotate(14 ${x + 13} 230)` : undefined}>
            <circle className={c} cx={x + 13} cy={230 - h - 22} r="16" />
            <Barre x={x} y={230 - h} h={h} l={26} c={c} />
          </g>
        )
      })}
    </svg>
  )
}

// Les personnages suivent le pointeur du regard. Sans souris, ou si les animations sont réduites, ils regardent devant eux.
export function useRegards(zone: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = zone.current
    if (!el || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return
    let image = 0
    const suivre = (e: PointerEvent) => {
      cancelAnimationFrame(image)
      image = requestAnimationFrame(() => {
        for (const yeux of el.querySelectorAll<SVGGElement>(".ag-yeux")) {
          // Le premier dessin du personnage est son corps : lui ne bouge pas.
          const r = yeux.parentElement!.firstElementChild!.getBoundingClientRect()
          if (!r.width) continue
          const dx = e.clientX - (r.left + r.width / 2)
          const dy = e.clientY - (r.top + r.height / 2)
          const d = Math.hypot(dx, dy) || 1
          const force = 20 * Math.min(1, d / 160)
          const [x, y] = [Number(yeux.dataset.dx) + (dx / d) * force, Number(yeux.dataset.dy) + (dy / d) * force]
          yeux.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
        }
      })
    }
    window.addEventListener("pointermove", suivre, { passive: true })
    return () => {
      cancelAnimationFrame(image)
      window.removeEventListener("pointermove", suivre)
    }
  }, [zone])
}
