import { pourcent } from "./format"

// Carte service × ancienneté, partagée par l'accueil et le Cockpit.
// Une case à null est un groupe trop petit pour être affiché.
export type DonneesCarte = {
  tranches: string[]
  services: { libelle: string; cases: (number | null)[] }[]
}

function teinte(taux: number | null) {
  if (taux === null) return "ac-case ac-case-vide"
  if (taux >= 30) return "ac-case ac-case-4"
  if (taux >= 20) return "ac-case ac-case-3"
  if (taux >= 10) return "ac-case ac-case-2"
  return "ac-case ac-case-1"
}

export function Carte({ carte, titreId }: { carte: DonneesCarte; titreId: string }) {
  return (
    <div className="ac-carte" role="group" aria-labelledby={titreId}>
      {carte.services.map((s) => (
        <div key={s.libelle} className="ac-carte-ligne">
          <div className="ac-carte-service" aria-hidden="true">
            {s.libelle}
          </div>
          <dl aria-label={s.libelle}>
            {s.cases.map((taux, i) => (
              <div key={i} className={teinte(taux)}>
                <dt>{carte.tranches[i]}</dt>
                <dd>{taux === null ? "Trop peu" : pourcent(taux)}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  )
}
