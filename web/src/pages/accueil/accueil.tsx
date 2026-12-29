import donnees from "./donnees.json"
import { Interaction } from "./barres"
import { LINKEDIN, Logo, PiedDePage } from "./elements"
import { pourcent } from "./format"

// Adresse de la vidéo de démo. Tant qu'elle vaut null, l'emplacement reste masqué.
const VIDEO_DEMO: string | null = null

// À false, les deux boutons vers le Cockpit (/dashboard) sont masqués.
const DEMO_OUVERTE: boolean = true

function Rangee({ hauteurs }: { hauteurs: number[] }) {
  return (
    <div className="ac-rangee" aria-hidden="true">
      {hauteurs.map((h, i) => (
        <span key={i} style={{ height: `${h}%` }} />
      ))}
    </div>
  )
}

const points = (cle: string) => donnees.bareme.find((c) => c.cle === cle)!

// Même salarié fictif d'une étape à l'autre : trois critères du barème s'appliquent.
const EXEMPLE = [
  { ...points("heures"), donnee: "Heures supplémentaires", valeur: "Oui" },
  { ...points("niveau"), donnee: "Niveau de poste", valeur: "1 sur 5" },
  { ...points("actions"), donnee: "Stock-options", valeur: "Aucune" },
]
const SCORE_EXEMPLE = EXEMPLE.reduce((s, c) => s + c.points, 0)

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
            <a href="#fonctionnement">Comment ça marche</a>
            <a href="#essayer">Essayer</a>
            <a href="#agents">Agents</a>
            <a href="#coulisses">Coulisses</a>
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
                Stance aide les équipes RH à voir quels salariés risquent de partir, et à comprendre pourquoi. C’est un
                projet personnel d’Anthony Schwing, présenté ici avec des données fictives.
              </p>
              <div className="ac-actions">
                {DEMO_OUVERTE && (
                  <a className="ac-bouton" href="/dashboard">
                    Ouvrir le Cockpit
                  </a>
                )}
                <a className={DEMO_OUVERTE ? "ac-bouton ac-bouton-contour" : "ac-bouton"} href="#fonctionnement">
                  Voir comment ça marche
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="fonctionnement" className="ac-section">
          <div className="ac-cadre">
            <h2>Comment ça marche</h2>
            <ol className="ac-etapes">
              <li>
                <h3>Stance lit les données RH</h3>
                <p>
                  Ancienneté, heures supplémentaires, déplacements, satisfaction&nbsp;: des informations que
                  l’entreprise a souvent déjà.
                </p>
                <dl className="ac-extrait">
                  {EXEMPLE.map((c) => (
                    <div key={c.cle}>
                      <dt>{c.donnee}</dt>
                      <dd>{c.valeur}</dd>
                    </div>
                  ))}
                </dl>
              </li>
              <li>
                <h3>Il calcule un score de risque sur 100</h3>
                <p>Dix critères, chacun avec ses points. Tout le monde peut les lire.</p>
                <dl className="ac-extrait">
                  {EXEMPLE.map((c) => (
                    <div key={c.cle}>
                      <dt>{c.libelle}</dt>
                      <dd>{c.points}&nbsp;points</dd>
                    </div>
                  ))}
                  <div className="ac-total">
                    <dt>Score</dt>
                    <dd>{SCORE_EXEMPLE} sur 100</dd>
                  </div>
                </dl>
              </li>
              <li>
                <h3>Il explique, le RH décide</h3>
                <p>Stance donne les raisons du score et des pistes pour préparer l’échange.</p>
                <div className="ac-extrait">
                  <p>
                    <b>Risque élevé.</b> Les heures supplémentaires pèsent le plus dans ce score.
                  </p>
                  <p>
                    <b>Piste&nbsp;:</b> parler de la charge de travail et de l’évolution possible.
                  </p>
                </div>
              </li>
            </ol>
            <p className="ac-note">Un même salarié fictif, suivi d’une étape à l’autre.</p>
          </div>
        </section>

        <Interaction />

        <section id="ouvrir" className="ac-section ac-aplat-clair">
          <div className="ac-cadre">
            <h2>Ce que vous pouvez ouvrir</h2>

            <div className="ac-ecran">
              <div>
                <h3>Le Cockpit</h3>
                <p>Où l’entreprise perd ses salariés, en un coup d’œil.</p>
                {DEMO_OUVERTE && (
                  <a className="ac-bouton" href="/dashboard">
                    Ouvrir le Cockpit
                  </a>
                )}
              </div>
              <div className="ac-panneau">
                <p className="ac-reponse">Le service Commercial perd un salarié sur cinq.</p>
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
              </div>
            </div>

            <div className="ac-ecran">
              <div>
                <h3>Les fiches salariés</h3>
                <p>Le score de chacun, ses raisons et les points à aborder.</p>
                {DEMO_OUVERTE && (
                  <a className="ac-bouton" href="/salaries">
                    Voir les salariés
                  </a>
                )}
              </div>
              <ul className="ac-panneau ac-apercu">
                {donnees.extrait.map((s, i) => (
                  <li key={i}>
                    <div>
                      <b>{s.poste}</b>
                      <span>{s.raison && points(s.raison).libelle}</span>
                    </div>
                    <strong>{s.score}</strong>
                  </li>
                ))}
              </ul>
            </div>

            <div className="ac-ecran">
              <div>
                <h3>Ask Stance</h3>
                <p>Posez une question en français, il répond avec les chiffres.</p>
                {DEMO_OUVERTE && (
                  <a className="ac-bouton" href="/dashboard#demander">
                    Poser une question
                  </a>
                )}
              </div>
              <div className="ac-panneau">
                <p className="ac-question">Quelle équipe perd le plus de monde, et pourquoi&nbsp;?</p>
                <p className="ac-reponse">
                  L’équipe commerciale&nbsp;: {pourcent(commercial.taux)} de départs, contre {pourcent(cockpit.taux)}{" "}
                  dans toute l’entreprise.
                </p>
                <p>
                  Les départs montent à {pourcent(commercial.avecHeures)} chez les commerciaux qui font des heures
                  supplémentaires, contre {pourcent(commercial.sansHeures)} chez les autres.
                </p>
              </div>
            </div>

            <p className="ac-note">
              Extraits calculés sur le jeu de données fictif IBM HR Analytics,{" "}
              {donnees.total.toLocaleString("fr-FR")} salariés dont {donnees.partis} partis.
            </p>
          </div>
        </section>

        <section id="agents" className="ac-section">
          <div className="ac-cadre">
            <h2>Trois agents, chacun son rôle</h2>
            <dl className="ac-agents">
              <div>
                <dt>Sentinelle</dt>
                <dd>repère les risques et rédige une analyse pour les cas élevés et critiques.</dd>
              </div>
              <div>
                <dt>Ask Stance</dt>
                <dd>répond aux questions sur les données.</dd>
              </div>
              <div>
                <dt>Compass</dt>
                <dd>
                  compare un parcours à celui des collègues du niveau supérieur, pour trouver des pistes d’évolution.
                </dd>
              </div>
            </dl>
            <p className="ac-local">
              J’ai conçu Stance avec N8N pour les agents, Airtable pour les données, l’API Claude pour la rédaction et
              Claude Code pour le développement. Sentinelle tourne sur N8N, et Ask Stance répond en direct sur le site.
            </p>
            {VIDEO_DEMO && <video className="ac-video" src={VIDEO_DEMO} controls preload="metadata" />}
          </div>
        </section>

        <section id="coulisses" className="ac-section ac-aplat-clair">
          <div className="ac-cadre ac-pourquoi">
            <h2>Pourquoi j’ai créé Stance</h2>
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
            <h2>Pourquoi l’IA ne donne plus les notes</h2>
            <div className="ac-echec-texte">
              <p>
                Au premier essai, l’IA a donné 82 à 45 salariés sur 46. Aujourd’hui, le score vient d’un barème que
                l’on peut vérifier. L’IA rédige, elle ne note plus.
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

        <section id="limites" className="ac-section ac-aplat-clair">
          <div className="ac-cadre ac-duo">
            <h2>Les limites</h2>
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
