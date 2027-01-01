import { useRef, useState, type KeyboardEvent } from "react"
import { Agent } from "./agents"
import donnees from "./donnees.json"
import { entier, pourcent } from "./format"

// Part de départs d'une barre de pleine hauteur.
const PLEINE = 50
const MOYENNE = donnees.cockpit.taux
// De la plus haute à la plus basse : le violet s'arrête là où la moyenne commence.
const BARRES = [...donnees.barres].sort((a, b) => b.part - a.part).map((b, id) => ({ ...b, id, hauteur: Math.max(0.05, b.part / PLEINE) }))
const AU_DESSUS = BARRES.filter((b) => b.part > MOYENNE)
const DEPARTS = AU_DESSUS.reduce((s, b) => s + b.departs, 0)
const EFFECTIF = AU_DESSUS.reduce((s, b) => s + b.effectif, 0)
const nommer = (b: (typeof BARRES)[number]) => `${b.poste}, ${b.tranche}`

export function Interaction() {
  const [choisie, setChoisie] = useState(0)
  const groupe = useRef<HTMLDivElement>(null)
  const active = BARRES[choisie]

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
              <h2 id="sentinelle-titre">Sentinelle repère les groupes où les départs sont les plus fréquents.</h2>
              <p>Elle compte les départs et compare les groupes. Elle ne regarde jamais une personne.</p>
            </div>
          </div>
          <p className="ac-legende">
            Chaque barre est un groupe de salariés qui ont le même poste et la même ancienneté. Sa hauteur montre le
            pourcentage d’entre eux qui a quitté l’entreprise. En violet, les groupes qui dépassent le taux de
            toute l’entreprise. Cliquez sur une barre pour voir le détail.
          </p>
          <div
            ref={groupe}
            className="ac-barres ac-barres-groupes"
            role="radiogroup"
            aria-label="Groupes de salariés, choisissez une barre pour lire le détail"
            onKeyDown={auClavier}
          >
            <span className="ac-ligne" aria-hidden="true" style={{ "--s": MOYENNE / PLEINE } as React.CSSProperties}>
              <span>Toute l’entreprise, {pourcent(MOYENNE)}</span>
            </span>
            {BARRES.map((b) => (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={b === active}
                aria-label={`${nommer(b)}, ${pourcent(b.part)} de départs${b.part > MOYENNE ? ", au-dessus du taux de toute l’entreprise" : ""}`}
                tabIndex={b === active ? 0 : -1}
                className={b.part > MOYENNE ? "ac-barre ac-barre-penchee" : "ac-barre"}
                style={{ "--h": b.hauteur } as React.CSSProperties}
                onClick={() => setChoisie(b.id)}
              >
                <span className="ac-trait">{b === active && <span className="ac-repere">{Math.round(b.part)}&nbsp;%</span>}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="ac-lecture" aria-label="Détail des groupes">
        <div className="ac-cadre ac-lecture-grille">
          <dl className="ac-resultats">
            <div>
              <dt>groupes au-dessus de ce taux, sur {BARRES.length}</dt>
              <dd>{AU_DESSUS.length}</dd>
            </div>
            <div>
              <dt>des départs de l’entreprise s’y trouvent</dt>
              <dd>{Math.round((100 * DEPARTS) / donnees.partis)}&nbsp;%</dd>
            </div>
            <div>
              <dt>salariés encore présents dans ces groupes</dt>
              <dd>{entier(EFFECTIF - DEPARTS)}</dd>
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
                <span>Ont quitté l’entreprise</span>
                <b>{entier(active.departs)}</b>
              </li>
              <li>
                <span>Soit</span>
                <b>{pourcent(active.part)}</b>
              </li>
              <li>
                <span>Toute l’entreprise</span>
                <b>{pourcent(MOYENNE)}</b>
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
