import { useRef, useState, type KeyboardEvent } from "react"
import { Agent } from "./agents"
import donnees from "./donnees.json"
import { entier, pourcent } from "./format"

// Part de départs d'une barre de pleine hauteur, et borne haute du curseur.
const PLEINE = 50
const BARRES = donnees.barres.map((b, id) => ({ ...b, id, hauteur: Math.max(0.05, b.part / PLEINE) }))
// Barre ouverte au départ : la plus haute.
const DEPART = BARRES.reduce((a, b) => (b.part > a.part ? b : a))
const nommer = (b: (typeof BARRES)[number]) => `${b.poste}, ${b.tranche}`

export function Interaction() {
  const [seuil, setSeuil] = useState(20)
  const [choisie, setChoisie] = useState(DEPART.id)
  const groupe = useRef<HTMLDivElement>(null)
  const active = BARRES[choisie]
  const signales = BARRES.filter((b) => b.part >= seuil)
  const departs = signales.reduce((s, b) => s + b.departs, 0)
  const effectif = signales.reduce((s, b) => s + b.effectif, 0)

  function auClavier(e: KeyboardEvent) {
    const fin = BARRES.length - 1
    const cible = {
      ArrowRight: choisie === fin ? 0 : choisie + 1,
      ArrowDown: choisie === fin ? 0 : choisie + 1,
      ArrowLeft: choisie === 0 ? fin : choisie - 1,
      ArrowUp: choisie === 0 ? fin : choisie - 1,
      Home: 0,
      End: fin,
    }[e.key]
    if (cible === undefined) return
    e.preventDefault()
    setChoisie(cible)
    groupe.current?.querySelectorAll<HTMLButtonElement>("button")[cible].focus()
  }

  return (
    <>
      <section id="sentinelle" className="ac-aplat-lavande ac-scene" aria-labelledby="sentinelle-titre">
        <div className="ac-cadre">
          <div className="ag-message">
            <Agent nom="sentinelle" />
            <div>
              <h2 id="sentinelle-titre">Sentinelle repère les groupes où l’on part le plus.</h2>
              <p>Elle compte les départs et compare les groupes. Elle ne regarde jamais une personne.</p>
            </div>
          </div>
          <div className="ac-reglage">
            <div className="ac-curseur">
              <label htmlFor="seuil">À partir de quelle part de départs faut-il réagir&nbsp;?</label>
              <div className="ac-curseur-ligne">
                <input
                  id="seuil"
                  type="range"
                  min={5}
                  max={45}
                  step={5}
                  value={seuil}
                  aria-valuetext={`${seuil} % de départs`}
                  onChange={(e) => setSeuil(Number(e.target.value))}
                />
                <output htmlFor="seuil">{seuil}&nbsp;%</output>
              </div>
            </div>
            <p className="ac-legende">
              Chaque barre est un groupe d’au moins {donnees.groupeMinimum} salariés fictifs&nbsp;: même poste, même
              ancienneté. Plus elle est haute, plus on y est parti. Déplacez le curseur, ou cliquez sur une barre.
            </p>
          </div>
          <div
            ref={groupe}
            className="ac-barres ac-barres-groupes"
            role="radiogroup"
            aria-label="Groupes de salariés, choisissez une barre pour lire le détail"
            onKeyDown={auClavier}
          >
            <span className="ac-ligne" aria-hidden="true" style={{ "--s": seuil / PLEINE } as React.CSSProperties} />
            {BARRES.map((b) => (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={b === active}
                aria-label={`${nommer(b)}, ${pourcent(b.part)} de départs${b.part >= seuil ? ", à regarder" : ""}`}
                tabIndex={b === active ? 0 : -1}
                className={b.part >= seuil ? "ac-barre ac-barre-penchee" : "ac-barre"}
                style={{ "--h": b.hauteur } as React.CSSProperties}
                onClick={() => setChoisie(b.id)}
              >
                <span className="ac-trait">{b === active && <span className="ac-repere">{Math.round(b.part)}&nbsp;%</span>}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="ac-lecture" aria-label="Résultats du curseur">
        <div className="ac-cadre ac-lecture-grille">
          <dl className="ac-resultats" aria-live="polite">
            <div>
              <dt>groupes à regarder, sur {BARRES.length}</dt>
              <dd>{signales.length}</dd>
            </div>
            <div>
              <dt>des départs de l’entreprise s’y trouvent</dt>
              <dd>{Math.round((100 * departs) / donnees.partis)}&nbsp;%</dd>
            </div>
            <div>
              <dt>salariés encore présents dans ces groupes</dt>
              <dd>{entier(effectif - departs)}</dd>
            </div>
          </dl>
          <div className="ac-detail" aria-live="polite">
            <h2>{active.poste}</h2>
            <p>{active.tranche} d’ancienneté</p>
            <ul>
              <li>
                <span>Salariés dans ce groupe</span>
                <b>{entier(active.effectif)}</b>
              </li>
              <li>
                <span>Départs</span>
                <b>{entier(active.departs)}</b>
              </li>
              <li>
                <span>Part de départs</span>
                <b>{pourcent(active.part)}</b>
              </li>
              <li>
                <span>Dans toute l’entreprise</span>
                <b>{pourcent(donnees.cockpit.taux)}</b>
              </li>
            </ul>
          </div>
          <p className="ac-conclusion">
            Un groupe qui se vide dit quelque chose du travail, pas des personnes. C’est là qu’il faut aller parler.
          </p>
          <p className="ac-note">
            Calculé sur IBM HR Analytics, {entier(donnees.total)} fiches fictives. Les groupes de moins de{" "}
            {donnees.groupeMinimum} personnes ne sont pas affichés.
          </p>
        </div>
      </section>
    </>
  )
}
