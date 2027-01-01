import type { ReactNode } from "react"
import type { Etape } from "./suivre"
import "./agent.css"

// Ce que le visiteur voit pendant qu'un agent travaille. Chaque calcul peut être ouvert.
export function Travail({ nom, etapes, enCours, erreur, children }: { nom: string; etapes: Etape[]; enCours: boolean; erreur: string; children?: ReactNode }) {
  return (
    <div aria-live="polite">
      {etapes.length > 0 && (
        <ol className="eq-etapes">
          {etapes.map((e, i) => (
            <li key={i}>
              <p className="eq-intention">{e.intention ?? `${e.action}. ${e.groupe}.`}</p>
              <details>
                <summary>Voir le calcul</summary>
                <p>
                  {e.groupe}. {e.action}.
                </p>
                <table className="eq-table">
                  <thead>
                    <tr>
                      {e.colonnes.map((c) => (
                        <th key={c} scope="col">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {e.lignes.map(([tete, ...reste]) => (
                      <tr key={tete}>
                        <th scope="row">{tete}</th>
                        {reste.map((v, k) => (
                          <td key={k}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </li>
          ))}
        </ol>
      )}
      {enCours && <p className="eq-attente">{etapes.length ? `${nom} réfléchit à la suite…` : `${nom} se met au travail…`}</p>}
      {children}
      {erreur && <p className="eq-attente">{erreur}</p>}
    </div>
  )
}
