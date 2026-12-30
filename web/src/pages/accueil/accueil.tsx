import { useMemo, useRef, useState } from "react"
import { Etoile } from "@/pages/salaries/etoile"
import { anciennete, CRITERES, NIVEAUX } from "@/pages/salaries/textes"
import donnees from "./donnees.json"
import { Agent, Foule, type NomAgent, Scene, useRegards } from "./agents"
import { Interaction } from "./barres"
import { Carte } from "./carte"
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
const NOTES_BAREME = donnees.barres.slice(0, 12).map((b) => Math.max(6, (b.score / 60) * 100))

const EQUIPE: { nom: NomAgent; lien: string; titre: string; role: string }[] = [
  { nom: "sentinelle", lien: "#sentinelle", titre: "Sentinelle", role: "repère les risques de départ." },
  { nom: "ask", lien: "#ask-stance", titre: "Ask Stance", role: "répond à vos questions." },
  { nom: "compass", lien: "#compass", titre: "Compass", role: "montre les évolutions possibles." },
]

function ExempleFiche() {
  const { fiche } = donnees
  const [choix, setChoix] = useState({ k: -1, tour: 0 })
  const valeurs = useMemo(() => fiche.notes.map((n) => n.valeur), [fiche])
  return (
    <div className="ac-panneau ac-fiche">
      <div>
        <p className="ac-fiche-qui">
          <b>{fiche.poste}</b>
          <span>
            {fiche.service}, {anciennete(fiche.anciennete).toLowerCase()} d’ancienneté
          </span>
        </p>
        <p className="ac-fiche-score">
          {fiche.score} <span>sur 100, risque {NIVEAUX[fiche.niveau].toLowerCase()}</span>
        </p>
        <ul>
          {fiche.points.map((p) => (
            <li key={p.cle}>
              <span>{p.libelle.replace(/'/g, "’")}</span>
              <i aria-hidden="true" style={{ width: `${(100 * p.points) / fiche.pointsMaximum}%` }} />
              <b>{p.points}&nbsp;points</b>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <Etoile
          notes={fiche.notes}
          valeurs={valeurs}
          choisie={choix.k}
          tour={choix.tour}
          choisir={(k) => setChoix((c) => ({ k: k === c.k ? -1 : k, tour: c.tour + 1 }))}
        />
        <p className="sl-legende">
          <span>
            <i className="sl-trait-salarie" />
            Ce salarié
          </span>
          <span>
            <i className="sl-trait-service" />
            Moyenne du service
          </span>
        </p>
      </div>
    </div>
  )
}

// Le parcours du même salarié, face à la moitié des collègues du niveau supérieur.
function ExempleParcours() {
  const criteres = donnees.fiche.compass.criteres.filter((c) => c.cle !== "implication")
  return (
    <div className="ac-panneau ac-parcours">
      <dl>
        {criteres.map((c) => {
          const { libelle, unite } = CRITERES[c.cle]
          const plein = Math.max(c.valeur, c.mediane)
          return (
            <div key={c.cle}>
              <dt>{libelle}</dt>
              <dd>
                <i style={{ width: `${(100 * c.valeur) / plein}%` }} aria-hidden="true" />
                <span>
                  Ce salarié&nbsp;: <b>{unite(c.valeur)}</b>
                </span>
              </dd>
              <dd className="ac-superieur">
                <i style={{ width: `${(100 * c.mediane) / plein}%` }} aria-hidden="true" />
                <span>
                  Niveau supérieur&nbsp;: <b>{unite(c.mediane)}</b>
                </span>
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}

export function Accueil() {
  const { cockpit, commercial } = donnees
  const page = useRef<HTMLElement>(null)
  useRegards(page)
  return (
    <>
      <a className="ac-evitement" href="#contenu">
        Aller au contenu
      </a>
      <header className="ac-aplat-lavande ac-fixe">
        <div className="ac-cadre ac-entete">
          <a href="/" aria-label="Stance, accueil">
            <Logo />
          </a>
          <nav aria-label="Navigation principale">
            <a href="#fonctionnement">Comment ça marche</a>
            <a href="#agents">Les agents</a>
            <a href="#cockpit">Cockpit</a>
            <a href="#fiches">Fiches salariés</a>
          </nav>
          <a className="ac-bouton" href={LINKEDIN}>
            Me contacter
          </a>
        </div>
      </header>

      <main id="contenu" ref={page}>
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
                <a className={DEMO_OUVERTE ? "ac-bouton ac-bouton-contour" : "ac-bouton"} href="/charger">
                  Essayer avec vos données
                </a>
              </div>
              <p className="ac-garantie">Excel ou CSV. Votre fichier ne quitte pas votre appareil.</p>
            </div>
          </div>
          <Foule />
        </section>
        <div className="ac-cadre ac-auteur">
          <p>
            Conçu par <b>Anthony Schwing</b>, 6 ans chez Orange, dont 4 ans en communication RH.
          </p>
          <a href={LINKEDIN}>Voir mon profil LinkedIn</a>
        </div>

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

        <section id="agents" className="ac-aplat-lavande ac-agents">
          <div className="ac-cadre">
            <h2>Trois agents, chacun son rôle.</h2>
          </div>
          <div className="ac-cadre ag-equipe" aria-hidden="true">
            {EQUIPE.map((a) => (
              <div key={a.nom}>
                <Scene nom={a.nom} />
                <Agent nom={a.nom} />
              </div>
            ))}
          </div>
        </section>
        <ul className="ac-cadre ag-equipe ag-noms" aria-label="Les trois agents de Stance">
          {EQUIPE.map((a) => (
            <li key={a.nom}>
              <a href={a.lien}>{a.titre}</a> {a.role}
            </li>
          ))}
        </ul>

        <Interaction />

        <section id="cockpit" className="ac-section ac-aplat-clair">
          <div className="ac-cadre">
            <div className="ac-annonce">
              <div>
                <h2>Voyez où l’entreprise perd ses salariés.</h2>
                <p>Le Cockpit résume la situation en une phrase, quatre chiffres et une carte.</p>
              </div>
              {DEMO_OUVERTE && (
                <a className="ac-bouton" href="/dashboard">
                  Ouvrir le Cockpit
                </a>
              )}
            </div>
            <div className="ac-panneau ac-cockpit">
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
              <Carte carte={cockpit} titreId="carte-titre" />
            </div>
            <p className="ac-note">
              Calculé sur le jeu de données fictif IBM HR Analytics, {donnees.total.toLocaleString("fr-FR")} salariés
              dont {donnees.partis} partis. Les groupes de moins de 20 personnes ne sont pas affichés.
            </p>
          </div>
        </section>

        <section id="fiches" className="ac-section">
          <div className="ac-cadre">
            <div className="ac-annonce">
              <div>
                <h2>Comprenez pourquoi, salarié par salarié.</h2>
                <p>Chaque fiche montre le score, ses raisons et les points à aborder.</p>
              </div>
              {DEMO_OUVERTE && (
                <a className="ac-bouton" href="/salaries">
                  Voir les salariés
                </a>
              )}
            </div>
            <ExempleFiche />
          </div>
        </section>

        <section id="ask-stance" className="ac-section ac-aplat-lavande">
          <div className="ac-cadre ac-dialogue">
            <div>
              <h2>Posez une question, Ask Stance répond avec les chiffres.</h2>
              {DEMO_OUVERTE && (
                <a className="ac-bouton" href="/dashboard#demander">
                  Poser une question
                </a>
              )}
            </div>
            <div className="ac-echange">
              <p className="ac-question">Quelle équipe perd le plus de monde, et pourquoi&nbsp;?</p>
              <Agent nom="ask" />
              <div className="ac-panneau">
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
          </div>
        </section>

        <section id="compass" className="ac-section ac-aplat-clair">
          <div className="ac-cadre">
            <div className="ac-ascension">
              <div>
                <h2>Compass montre la marche suivante.</h2>
                <p>
                  Il compare un parcours à celui des collègues du niveau supérieur, pour trouver des pistes d’évolution.
                </p>
              </div>
              <Scene nom="compass" />
            </div>
            <ExempleParcours />
          </div>
        </section>

        <section id="coulisses" className="ac-section">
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
              <p className="ac-local">
                J’ai conçu Stance avec N8N pour les agents, Airtable pour les données, l’API Claude pour la rédaction et
                Claude Code pour le développement. Sentinelle tourne sur N8N, et Ask Stance répond en direct sur le site.
              </p>
              {VIDEO_DEMO && <video className="ac-video" src={VIDEO_DEMO} controls preload="metadata" />}
            </div>
          </div>
        </section>

        <section className="ac-section ac-aplat-clair">
          <div className="ac-cadre ac-reperes">
            <div>
              <h2>Pourquoi l’IA ne donne plus les notes</h2>
              <p>
                Au premier essai, l’IA a donné 82 à 45 salariés sur 46. Aujourd’hui, le score vient d’un barème que
                l’on peut vérifier. L’IA rédige, elle ne note plus.
              </p>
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
            <div id="limites">
              <h2>Les limites</h2>
              <ul className="ac-limites">
                <li>Les données sont fictives.</li>
                <li>Un score ne décide jamais à la place d’une personne.</li>
                <li>L’âge, le genre et la situation familiale sont exclus du score.</li>
              </ul>
              <p className="ac-suite">
                <a href="/confiance">Comment le score et les données sont traités</a>
              </p>
            </div>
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
