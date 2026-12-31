import { useEffect, useRef, useState } from "react"
import { DIMENSIONS } from "./dimensions"
import "./etoile.css"

const DUREE = 820
const CENTRE = { x: 250, y: 165 }
const RAYON = 106
const BRANCHES = 5

const point = (note: number, k: number) => {
  const angle = (2 * Math.PI * k) / BRANCHES
  return [CENTRE.x + ((RAYON * note) / 4) * Math.sin(angle), CENTRE.y - ((RAYON * note) / 4) * Math.cos(angle)]
}
const contour = (notes: number[]) => notes.map((n, k) => point(n, k).map((v) => v.toFixed(1)).join(",")).join(" ")

// Passe d'une forme à l'autre en partant de ce qui est visible, même en plein mouvement.
function useTransformation(cible: number[]) {
  const [visibles, setVisibles] = useState(cible)
  const actuelles = useRef(cible)

  useEffect(() => {
    const poser = (notes: number[]) => {
      actuelles.current = notes
      setVisibles(notes)
    }
    const depart = actuelles.current
    if (depart === cible) return
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)")
    let image = 0
    let garde = 0
    const finir = () => {
      cancelAnimationFrame(image)
      clearTimeout(garde)
      poser(cible)
    }
    const siCalme = () => calme.matches && finir()
    calme.addEventListener("change", siCalme)

    const debut = performance.now()
    const avancer = (maintenant: number) => {
      const p = calme.matches ? 1 : Math.min(1, Math.max(0, (maintenant - debut) / DUREE))
      if (p === 1) return finir()
      const e = 1 - (1 - p) ** 3
      poser(cible.map((v, k) => depart[k] + (v - depart[k]) * e))
      image = requestAnimationFrame(avancer)
    }
    if (calme.matches) finir()
    else {
      image = requestAnimationFrame(avancer)
      // Onglet en arrière-plan : les images s'arrêtent, la forme finale est posée quand même.
      garde = window.setTimeout(finir, DUREE + 160)
    }
    return () => {
      cancelAnimationFrame(image)
      clearTimeout(garde)
      calme.removeEventListener("change", siCalme)
    }
  }, [cible])

  return visibles
}

// L'étoile que le salarié remplit lui-même. `choisie` : la dernière branche changée.
export function Etoile({ valeurs, choisie, tour }: { valeurs: number[]; choisie: number; tour: number }) {
  const visibles = useTransformation(valeurs)
  const sommet = choisie >= 0 ? point(visibles[choisie], choisie) : null
  return (
    <svg className="et-etoile" role="img" aria-label="Étoile à cinq branches, dessinée à partir des réponses." viewBox="-10 20 520 290">
      {[1, 2, 3, 4].map((g) => (
        <polygon key={g} className="et-grille" points={contour(Array(BRANCHES).fill(g))} />
      ))}
      {DIMENSIONS.map((d, k) => {
        const [x, y] = point(4, k)
        return <line key={d.cle} className={k === choisie ? "et-axe et-axe-choisi" : "et-axe"} x1={CENTRE.x} y1={CENTRE.y} x2={x} y2={y} />
      })}
      <polygon className="et-aire" points={contour(visibles)} />
      {sommet && <circle key={tour} className="et-onde" cx={sommet[0]} cy={sommet[1]} r="9" />}
      {DIMENSIONS.map((d, k) => {
        const [x, y] = point(visibles[k], k)
        return <circle key={d.cle} className="et-sommet" cx={x} cy={y} r={k === choisie ? 9 : 5} />
      })}
      {DIMENSIONS.map((d, k) => {
        const [x, y] = point(4.45, k)
        const [l1, l2] = d.lignes
        return (
          <text key={d.cle} className={k === choisie ? "et-branche et-branche-choisie" : "et-branche"} textAnchor={k === 0 ? "middle" : k < 3 ? "start" : "end"}>
            <tspan x={x} y={k === 0 ? y - 4 : y}>
              {l1}
            </tspan>
            {l2 && (
              <tspan x={x} y={y + 21}>
                {l2}
              </tspan>
            )}
          </text>
        )
      })}
    </svg>
  )
}
