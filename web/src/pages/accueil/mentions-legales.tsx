import { LINKEDIN, Logo, PiedDePage } from "./elements"

// Coordonnées relevées le 23 décembre 2026 sur vercel.com/legal/privacy-notice
// et vercel.com/legal/dmca-policy (seule page qui donne un téléphone).
export function MentionsLegales() {
  return (
    <>
      <header className="ac-aplat-lavande">
        <div className="ac-cadre ac-entete">
          <a href="/" aria-label="Stance, accueil">
            <Logo />
          </a>
          <a className="ac-retour" href="/">
            Retour à l’accueil
          </a>
        </div>
      </header>
      <main className="ac-mentions">
        <div className="ac-cadre">
          <h1>Mentions légales</h1>
          <h2>Éditeur du site</h2>
          <p>
            Anthony Schwing
            <br />
            <a href={LINKEDIN}>Me contacter sur LinkedIn</a>
          </p>
          <h2>Hébergeur</h2>
          <address>
            Vercel Inc.
            <br />
            440 N Barranca Ave #4133
            <br />
            Covina, CA 91723, États-Unis
            <br />
            Téléphone&nbsp;: <a href="tel:+15592887060">+1 559 288 7060</a>
            <br />
            Site&nbsp;: <a href="https://vercel.com">vercel.com</a>
          </address>
          <h2>Données</h2>
          <p>
            Stance utilise le jeu de données fictif IBM HR Analytics. Aucune donnée de vrais salariés n’est utilisée.
          </p>
          <p>
            Le fichier que vous choisissez sur la page Mes données est lu par votre navigateur. Il n’est pas
            envoyé à Stance. Les colonnes utiles restent dans l’onglet et disparaissent quand vous le fermez.
          </p>
          <p>
            Les questions posées dans la discussion Demander à Stance sont envoyées à Anthropic, qui fournit le modèle Claude,
            pour rédiger la réponse. N’y écrivez aucune donnée personnelle. Votre adresse IP est gardée une heure en
            mémoire, seulement pour limiter le nombre de questions.
          </p>
        </div>
      </main>
      <PiedDePage />
    </>
  )
}
