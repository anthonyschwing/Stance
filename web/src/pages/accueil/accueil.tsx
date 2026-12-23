import donnees from "./donnees.json"
import { Interaction } from "./barres"
import { LINKEDIN, Logo, PiedDePage } from "./elements"

// Adresse de la vidéo de démo. Tant qu'elle vaut null, l'emplacement reste masqué.
const VIDEO_DEMO: string | null = null

// Démo en cours de correction : les deux boutons vers /dashboard restent masqués.
const DEMO_OUVERTE: boolean = false

const pourcent = (n: number) =>
  `${n.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}\u00a0%`

function teinte(taux: number) {
  if (taux >= 30) return "ac-case ac-case-4"
  if (taux >= 20) return "ac-case ac-case-3"
  if (taux >= 10) return "ac-case ac-case-2"
  return "ac-case ac-case-1"
}

function Rangee({ hauteurs }: { hauteurs: number[] }) {
  return (
    <div className="ac-rangee" aria-hidden="true">
      {hauteurs.map((h, i) => (
        <span key={i} style={{ height: `${h}%` }} />
      ))}
    </div>
  )
}

// Vrais scores de l'échantillon, ramenés à la hauteur de la rangée.
const NOTES_BAREME = donnees.barres.slice(0, 24).map((b) => Math.max(6, (b.score / 60) * 100))

export function Accueil() {
  const { cockpit, commercial } = donnees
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
          <nav aria-label="Navigation principale">
            <a href="#pourquoi">Pourquoi</a>
            <a href="#agents">Agents</a>
            <a href="#cockpit">Cockpit</a>
            <a href="#limites">Limites</a>
          </nav>
          <a className="ac-bouton" href={LINKEDIN}>
            Me contacter
          </a>
        </div>
      </header>

      <main id="contenu">
        <section className="ac-aplat-lavande ac-ouverture">
          <div className="ac-cadre">
            <h1>Repérez les départs avant qu’ils n’arrivent.</h1>
            <div>
              <p>
                Stance lit des données RH, signale les risques de départ et donne ses raisons. C’est un projet
                personnel d’Anthony Schwing, à la croisée des RH, de la data et de l’IA.
              </p>
              <div className="ac-actions">
                {DEMO_OUVERTE && (
                  <a className="ac-bouton" href="/dashboard">
                    Voir la démo
                  </a>
                )}
                <a className={DEMO_OUVERTE ? "ac-bouton ac-bouton-contour" : "ac-bouton"} href={LINKEDIN}>
                  Me contacter
                </a>
              </div>
            </div>
          </div>
        </section>

        <Interaction />

        <section id="pourquoi" className="ac-section ac-aplat-clair">
          <div className="ac-cadre ac-pourquoi">
            <h2>Pourquoi Stance</h2>
            <div>
              <p>
                Pendant quatre ans, j’ai fait de la communication RH chez Orange. J’alimentais l’intranet des équipes
                RH, et je me suis rendu compte qu’elles n’avaient pas toujours le temps de lire ce que je publiais.
              </p>
              <p>
                Ce n’était pas un manque d’intérêt. Elles avaient très souvent la tête dans le guidon. Difficile, dans
                ces conditions, de regarder autour de soi et d’accorder du temps à l’humain.
              </p>
              <p>
                Avec Stance, je veux alléger leur charge de travail, pour leur rendre une partie de ce temps.
              </p>
            </div>
          </div>
        </section>

        <section className="ac-section">
          <div className="ac-cadre ac-echec">
            <h2>L’IA donnait la même note à presque tout le monde</h2>
            <div className="ac-echec-texte">
              <p>
                Dans un premier essai de Sentinelle, en mai 2026, 45 salariés sur 46 ont reçu la même note&nbsp;: 82.
                L’IA signalait parfois qu’il lui manquait des données, mais elle notait quand même. J’ai corrigé la
                lecture des données, et les notes sont enfin devenues différentes. Il restait un problème&nbsp;: la
                note d’une IA est difficile à vérifier. La nouvelle version s’appuie donc sur un barème de dix
                critères, que l’on peut lire et modifier. L’IA rédige l’analyse, elle ne note plus.
              </p>
            </div>
            <div className="ac-rangees">
              <figure>
                <Rangee hauteurs={NOTES_BAREME.map(() => 82)} />
                <figcaption>Premier essai, la même note</figcaption>
              </figure>
              <figure>
                <Rangee hauteurs={NOTES_BAREME} />
                <figcaption>Avec le barème, des notes différentes</figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section id="agents" className="ac-section ac-aplat-clair">
          <div className="ac-cadre">
            <h2>Des agents, chacun son rôle</h2>

            <div className="ac-sentinelle">
              <div className="ac-dessin" aria-hidden="true">
                {[62, 76, 70, 88, 66, 80, 58].map((h, i) => (
                  <span key={i} className={i === 3 ? "ac-dessin-penche" : undefined} style={{ height: `${h}%` }} />
                ))}
              </div>
              <p className="ac-role">
                <strong>Sentinelle</strong> calcule un niveau de risque et rédige une recommandation pour les cas
                élevés.
              </p>
            </div>

            <div className="ac-ask">
              <p className="ac-role">
                <strong>Ask Stance</strong> répond à une question en français, avec les chiffres utilisés.
              </p>
              <div className="ac-echange">
                <p className="ac-question">Quelle équipe perd le plus de monde, et pourquoi&nbsp;?</p>
                <div>
                  <p className="ac-reponse">
                    L’équipe commerciale&nbsp;: {pourcent(commercial.taux)} de départs, contre{" "}
                    {pourcent(cockpit.taux)} dans toute l’entreprise.
                  </p>
                  <dl>
                    <div>
                      <dt>Les heures supplémentaires</dt>
                      <dd>
                        {pourcent(commercial.avecHeures)} de départs parmi les commerciaux qui en font,{" "}
                        {pourcent(commercial.sansHeures)} parmi les autres.
                      </dd>
                    </div>
                    <div>
                      <dt>Les premières années</dt>
                      <dd>
                        {pourcent(commercial.jusquaDeuxAns)} de départs jusqu’à deux ans d’ancienneté,{" "}
                        {pourcent(commercial.aPartirDeSixAns)} à partir de six ans.
                      </dd>
                    </div>
                  </dl>
                  <p className="ac-note">Exemple calculé sur le jeu de données fictif IBM HR Analytics.</p>
                </div>
              </div>
            </div>

            <div className="ac-compass">
              <p className="ac-role">
                <strong>Compass</strong> compare un parcours à celui des collègues du niveau supérieur.
              </p>
              <div className="ac-marches" aria-hidden="true">
                {[28, 42, 56, 70, 88].map((h) => (
                  <span key={h} style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>

            <p className="ac-local">
              J’ai conçu Stance avec N8N pour les agents, Airtable pour les données, l’API Claude pour la rédaction et
              Claude Code pour le développement. Les agents sont en cours de passage sur N8N.
            </p>
            {VIDEO_DEMO && <video className="ac-video" src={VIDEO_DEMO} controls preload="metadata" />}
          </div>
        </section>

        <section id="cockpit" className="ac-section ac-aplat-lavande">
          <div className="ac-cadre">
            <div className="ac-duo">
              <h2>Le Cockpit, la vue d’ensemble pour la direction</h2>
              <p>
                Une phrase à retenir, quatre chiffres et une carte. La direction voit où agir, sans entrer dans les
                dossiers individuels.
              </p>
            </div>
            <div className="ac-panneau">
              <h3>Le service Commercial perd un salarié sur cinq.</h3>
              <dl className="ac-chiffres">
                <div>
                  <dt>de départs</dt>
                  <dd>{pourcent(cockpit.taux)}</dd>
                </div>
                <div>
                  <dt>salariés présents</dt>
                  <dd>{donnees.presents.toLocaleString("fr-FR")}</dd>
                </div>
                <div>
                  <dt>en risque critique</dt>
                  <dd>{cockpit.critique}</dd>
                </div>
                <div>
                  <dt>en risque élevé</dt>
                  <dd>{cockpit.eleve}</dd>
                </div>
              </dl>
              <p className="ac-carte-titre" id="carte-titre">
                Part de départs, selon le service et l’ancienneté
              </p>
              <div className="ac-carte" role="group" aria-labelledby="carte-titre">
                {cockpit.services.map((s) => (
                  <dl key={s.libelle} className="ac-carte-ligne" aria-label={s.libelle}>
                    <div className="ac-carte-service" aria-hidden="true">
                      {s.libelle}
                    </div>
                    {s.cases.map((taux, i) => (
                      <div key={i} className={taux === null ? "ac-case ac-case-vide" : teinte(taux)}>
                        <dt>{cockpit.tranches[i]}</dt>
                        <dd>{taux === null ? "Trop peu" : pourcent(taux)}</dd>
                      </div>
                    ))}
                  </dl>
                ))}
              </div>
            </div>
            <p className="ac-note">
              Calculé sur le jeu de données fictif IBM HR Analytics, {donnees.total.toLocaleString("fr-FR")} salariés
              dont {donnees.partis} partis. Les groupes de moins de 20 personnes ne sont pas affichés.
            </p>
            {DEMO_OUVERTE && (
              <a className="ac-bouton" href="/dashboard">
                Ouvrir le dashboard
              </a>
            )}
          </div>
        </section>

        <section id="limites" className="ac-section">
          <div className="ac-cadre ac-duo">
            <h2>Limites</h2>
            <ul className="ac-limites">
              <li>Les données sont fictives.</li>
              <li>Un score ne décide jamais à la place d’une personne.</li>
              <li>L’âge, le genre et la situation familiale sont exclus du score.</li>
            </ul>
          </div>
        </section>

        <section className="ac-section ac-nuit">
          <div className="ac-cadre ac-contact">
            <h2>Vous recrutez sur des sujets RH, data ou IA&nbsp;? Parlons-en.</h2>
            <a className="ac-bouton" href={LINKEDIN}>
              Me contacter sur LinkedIn
            </a>
          </div>
        </section>
      </main>
      <PiedDePage />
    </>
  )
}
