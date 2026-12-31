import { Logo } from "@/pages/accueil/elements"
import { entier } from "@/pages/accueil/format"
import { lireImporte, oublierImporte } from "./importe"

const PAGES = [
  { cle: "cockpit", libelle: "Cockpit", adresse: "/dashboard" },
  { cle: "groupes", libelle: "Groupes", adresse: "/groupes" },
  { cle: "echange", libelle: "Échange", adresse: "/echange" },
  { cle: "charger", libelle: "Mes données", adresse: "/charger" },
]

// Rappelle en permanence que ce ne sont plus les chiffres de la démo.
function Bandeau() {
  const importe = lireImporte()
  if (!importe) return null
  return (
    <div className="ck-bandeau">
      <div className="ac-cadre">
        <p>
          Vos données&nbsp;: <b>{importe.nom}</b>, {entier(importe.fiches.length)} salariés.
          {importe.criteresAbsents > 0 &&
            ` ${importe.criteresAbsents} comparaison${importe.criteresAbsents > 1 ? "s" : ""} impossible${importe.criteresAbsents > 1 ? "s" : ""}, faute de colonne.`}
        </p>
        <button
          type="button"
          onClick={() => {
            oublierImporte()
            location.assign("/dashboard")
          }}
        >
          Revenir à la démo
        </button>
      </div>
    </div>
  )
}

export function Entete({ page }: { page: "cockpit" | "groupes" | "echange" | "charger" }) {
  return (
    <>
      <a className="ac-evitement" href="#contenu">
        Aller au contenu
      </a>
      <header className="ac-aplat-lavande">
        <div className="ac-cadre ck-entete">
          <a className="ck-logo" href="/" aria-label="Stance, accueil">
            <Logo />
          </a>
          <nav aria-label="Navigation principale">
            {PAGES.map((p) => (
              <a key={p.cle} href={p.adresse} aria-current={p.cle === page ? "page" : undefined}>
                {p.libelle}
              </a>
            ))}
          </nav>
          {page !== "charger" && !lireImporte() && <p>Données fictives, IBM HR Analytics</p>}
        </div>
      </header>
      <Bandeau />
    </>
  )
}
