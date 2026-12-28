import { Logo, PiedDePage } from "@/pages/accueil/elements"

// Hauteurs des barres, en pourcentage. Celle qui manque laisse un vide au milieu.
const BARRES = [46, 72, 58, 88, 64, 100, 76, null, 82, 60, 94, 70, 52, 84, 48]

export function Introuvable() {
  return (
    <>
      <a className="ac-evitement" href="#contenu">
        Aller au contenu
      </a>
      <header className="ac-aplat-lavande">
        <div className="ac-cadre ac-entete">
          <a href="/" aria-label="Stance, accueil">
            <Logo />
          </a>
        </div>
      </header>
      <main id="contenu" className="ac-aplat-lavande in-page">
        <div className="ac-cadre">
          <h1>Cette page n’existe pas.</h1>
          <p>L’adresse est peut-être incomplète, ou la page a changé de place.</p>
          <div className="ac-actions">
            <a className="ac-bouton" href="/dashboard">
              Ouvrir le Cockpit
            </a>
            <a className="ac-bouton ac-bouton-contour" href="/">
              Retour à l’accueil
            </a>
          </div>
          <div className="in-barres" aria-hidden="true">
            {BARRES.map((h, i) => (h === null ? <i key={i} className="in-vide" /> : <i key={i} style={{ height: `${h}%` }} />))}
          </div>
        </div>
      </main>
      <PiedDePage />
    </>
  )
}
