import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react"
import { Agent } from "./agents"
import donnees from "./donnees.json"
import { BARRES, SCORE_MAX } from "./echantillon"

const nombre = new Intl.NumberFormat("fr-FR")
const decimal = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })

const BARRES_MOBILE = BARRES.filter((b) => b.mobile)
// Barre ouverte au départ : le score le plus élevé visible sur tous les écrans.
const DEPART = BARRES_MOBILE.reduce((a, b) => (b.score > a.score ? b : a))

const petitEcran = window.matchMedia("(max-width: 760px)")
function ecouter(fn: () => void) {
  petitEcran.addEventListener("change", fn)
  return () => petitEcran.removeEventListener("change", fn)
}

function anciennete(annees: number) {
  if (annees === 0) return "moins d’un an d’ancienneté"
  return `${annees} an${annees > 1 ? "s" : ""} d’ancienneté`
}

export function Interaction() {
  const mobile = useSyncExternalStore(ecouter, () => petitEcran.matches)
  const barres = mobile ? BARRES_MOBILE : BARRES
  const [seuil, setSeuil] = useState(40)
  const [choisie, setChoisie] = useState(DEPART.id)
  const groupe = useRef<HTMLDivElement>(null)

  const active = barres.find((b) => b.id === choisie) ?? DEPART
  const resultat = donnees.seuils.find((s) => s.seuil === seuil)!

  function auClavier(e: KeyboardEvent) {
    const i = barres.indexOf(active)
    const fin = barres.length - 1
    const cible = {
      ArrowRight: i === fin ? 0 : i + 1,
      ArrowDown: i === fin ? 0 : i + 1,
      ArrowLeft: i === 0 ? fin : i - 1,
      ArrowUp: i === 0 ? fin : i - 1,
      Home: 0,
      End: fin,
    }[e.key]
    if (cible === undefined) return
    e.preventDefault()
    setChoisie(barres[cible].id)
    groupe.current?.querySelectorAll<HTMLButtonElement>("button")[cible].focus()
  }

  return (
    <>
      <section id="sentinelle" className="ac-aplat-lavande ac-scene" aria-labelledby="sentinelle-titre">
        <div className="ac-cadre">
          <div className="ag-message">
            <Agent nom="sentinelle" />
            <div>
              <h2 id="sentinelle-titre">Sentinelle repère qui risque de partir.</h2>
              <p>Elle calcule le score de chacun et rédige une analyse pour les cas élevés et critiques.</p>
            </div>
          </div>
          <div className="ac-reglage">
            <div className="ac-curseur">
              <label htmlFor="seuil">À partir de quel score faut-il s’inquiéter&nbsp;?</label>
              <div className="ac-curseur-ligne">
                <input
                  id="seuil"
                  type="range"
                  min={25}
                  max={60}
                  step={5}
                  value={seuil}
                  aria-valuetext={`${seuil} sur 100`}
                  onChange={(e) => setSeuil(Number(e.target.value))}
                />
                <output htmlFor="seuil">{seuil}</output>
              </div>
            </div>
            <p className="ac-legende">
              Chaque barre est un salarié fictif&nbsp;: plus elle est haute, plus le risque est élevé. Déplacez le curseur,
              les barres qui penchent sont les salariés signalés. Cliquez sur l’une d’elles pour voir d’où vient son
              score.
            </p>
          </div>
          <div
            ref={groupe}
            className="ac-barres"
            role="radiogroup"
            aria-label="Échantillon de salariés, choisissez une barre pour lire le détail de son score"
            onKeyDown={auClavier}
          >
            <span className="ac-ligne" aria-hidden="true" style={{ "--s": seuil / SCORE_MAX } as React.CSSProperties} />
            {barres.map((b) => (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={b === active}
                aria-label={`Score ${b.score} sur 100, ${anciennete(b.annees)}${b.score >= seuil ? ", signalé" : ""}`}
                tabIndex={b === active ? 0 : -1}
                className={b.score >= seuil ? "ac-barre ac-barre-penchee" : "ac-barre"}
                style={{ "--h": b.hauteur } as React.CSSProperties}
                onClick={() => setChoisie(b.id)}
              >
                <span className="ac-trait">{b === active && <span className="ac-repere">{b.score}</span>}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="ac-lecture" aria-label="Résultats du seuil choisi">
        <div className="ac-cadre ac-lecture-grille">
          <div>
            <dl className="ac-resultats" aria-live="polite">
              <div>
                <dt>salariés présents signalés</dt>
                <dd>{nombre.format(resultat.signales)}</dd>
              </div>
              <div>
                <dt>des personnes au-dessus de ce seuil sont parties</dt>
                <dd>{decimal.format(resultat.partDeparts)}&nbsp;%</dd>
              </div>
              <div>
                <dt>départs, sur {donnees.partis}, que ce seuil n’aurait pas repérés</dt>
                <dd>{nombre.format(resultat.manques)}</dd>
              </div>
            </dl>
          </div>
          <div className="ac-detail" aria-live="polite">
            <h2>Score de {active.score} sur 100</h2>
            <p>Salarié présent, {anciennete(active.annees)}.</p>
            {active.criteres.length === 0 ? (
              <p>Aucun critère du barème ne s’applique.</p>
            ) : (
              <ul>
                {donnees.bareme
                  .filter((c) => active.criteres.includes(c.cle))
                  .map((c) => (
                    <li key={c.cle}>
                      <span>{c.libelle}</span>
                      <b>{c.points}&nbsp;points</b>
                    </li>
                  ))}
              </ul>
            )}
          </div>
          <p className="ac-conclusion">
            Un seuil bas alerte trop souvent. Un seuil haut laisse passer des départs. Ce choix revient aux RH,
            pas à l’IA.
          </p>
          <p className="ac-note">
            Calculé sur IBM HR Analytics, {nombre.format(donnees.total)} fiches fictives. Le barème a été construit
            sur ces mêmes données&nbsp;: dans une vraie entreprise, les résultats seraient différents.
          </p>
        </div>
      </section>
    </>
  )
}
