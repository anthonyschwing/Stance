import { Logo } from "@/pages/accueil/elements"

const PAGES = [
  { cle: "cockpit", libelle: "Cockpit", adresse: "/dashboard" },
  { cle: "salaries", libelle: "Salariés", adresse: "/salaries" },
  { cle: "demander", libelle: "Demander à Stance", adresse: "/demander" },
]

export function Entete({ page }: { page: "cockpit" | "salaries" | "demander" }) {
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
          <p>Données fictives, IBM HR Analytics</p>
        </div>
      </header>
    </>
  )
}
