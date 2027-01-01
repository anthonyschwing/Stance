import { Agent } from "./agents"
import donnees from "./donnees.json"
import { pourcent } from "./format"

// Part de départs d'une barre de pleine longueur.
const PLEINE = 40
const TAUX = donnees.cockpit.taux
const BARRES = donnees.barres
const AU_DESSUS = BARRES.filter((b) => b.part > TAUX)
const DEPARTS = AU_DESSUS.reduce((s, b) => s + b.departs, 0)

export function Interaction() {
  return (
    <>
      <section id="sentinelle" className="ac-aplat-lavande ac-scene" aria-labelledby="sentinelle-titre">
        <div className="ac-cadre">
          <div className="ag-message">
            <Agent nom="sentinelle" />
            <div>
              <h2 id="sentinelle-titre">Sentinelle repère les groupes où les départs sont les plus fréquents.</h2>
              <p>C’est un agent IA. Elle choisit ses comparaisons, et ne regarde jamais une personne.</p>
            </div>
          </div>
          <p className="ac-legende">
            Chaque barre est un groupe&nbsp;: un service et une ancienneté. Sa taille montre le pourcentage de ces
            salariés qui a quitté l’entreprise. En violet, les groupes qui dépassent les {pourcent(TAUX)} de toute
            l’entreprise. Cliquez sur un groupe pour comprendre pourquoi.
          </p>
          <div className="ac-barres">
            <span className="ac-ligne" aria-hidden="true" style={{ "--s": TAUX / PLEINE } as React.CSSProperties}>
              <span>Toute l’entreprise, {pourcent(TAUX)}</span>
            </span>
            <ul>
              {BARRES.map((b) => (
                <li key={b.cle}>
                  <a
                    href={`/groupes/${b.cle}`}
                    className={b.part > TAUX ? "ac-barre ac-barre-penchee" : "ac-barre"}
                    style={{ "--h": b.part / PLEINE } as React.CSSProperties}
                  >
                    <span className="ac-nom">
                      <b>{b.service}</b>
                      <span>{b.tranche}</span>
                    </span>
                    <span className="ac-piste">
                      <span className="ac-trait" />
                      <span className="ac-repere">{pourcent(b.part)}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="ac-lecture" aria-label="Ce que montrent les groupes">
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
          </dl>
          <div>
            <p className="ac-conclusion">
              Un groupe qui se vide dit quelque chose du travail, pas des personnes. C’est là qu’il faut aller parler.
            </p>
            <p>
              <a className="ac-bouton" href="/groupes#enquete">
                Voir Sentinelle enquêter
              </a>
            </p>
            <p className="ac-note">Données fictives. Les groupes de moins de {donnees.groupeMinimum} personnes ne sont pas affichés.</p>
          </div>
        </div>
      </section>
    </>
  )
}
