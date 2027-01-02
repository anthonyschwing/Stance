import { useRef } from "react"
import { PARCOURS } from "@/pages/commun/textes"
import { aAborder, EXEMPLE } from "@/pages/echange/dimensions"
import { Etoile } from "@/pages/echange/etoile"
import "@/pages/echange/etoile.css"
import donnees from "./donnees.json"
import { Agent, Foule, type NomAgent, Scene, useRegards } from "./agents"
import { Interaction } from "./barres"
import { Carte } from "./carte"
import { LINKEDIN, Logo, PiedDePage } from "./elements"
import { entier, pourcent } from "./format"

// Adresse de la vidéo de démo. Tant qu'elle vaut null, l'emplacement reste masqué.
const VIDEO_DEMO: string | null = null

// À false, les deux boutons vers le Cockpit (/dashboard) sont masqués.
const DEMO_OUVERTE: boolean = true

const { groupe } = donnees
const heures = groupe.facteurs.find((f) => f.cle === "heures")!

const EQUIPE: { nom: NomAgent; lien: string; titre: string; role: string }[] = [
  { nom: "sentinelle", lien: "#sentinelle", titre: "Sentinelle", role: "enquête sur les départs, groupe par groupe." },
  { nom: "ask", lien: "#ask-stance", titre: "Ask Stance", role: "répond à vos questions et construit vos tableaux de bord." },
  { nom: "compass", lien: "#compass", titre: "Compass", role: "cherche des évolutions possibles." },
]

// Le même exemple inventé que sur la page Échange.
function ExempleEchange() {
  return (
    <div className="ac-panneau ac-fiche">
      <div>
        <Etoile valeurs={EXEMPLE} choisie={-1} tour={0} />
        <p className="ac-fiche-legende">Remplie par le salarié, s’il le veut bien.</p>
      </div>
      <div>
        <h3>Son plan</h3>
        <ul>
          {aAborder(EXEMPLE).map((d) => (
            <li key={d.cle}>
              <span>{d.action}</span>
              <b>{d.qui}</b>
            </li>
          ))}
          <li>
            <span>Faire le point à trois, et refaire l’étoile</span>
            <b>Tous</b>
          </li>
        </ul>
      </div>
    </div>
  )
}

// D'un niveau de poste au suivant, au Commercial : la valeur du milieu de chaque groupe.
function ExempleParcours() {
  const { parcours } = donnees
  return (
    <div className="ac-panneau ac-parcours">
      <dl>
        {parcours.criteres.map((c) => {
          const { libelle, unite } = PARCOURS[c.cle]
          const plein = Math.max(c.niveau, c.suivant)
          return (
            <div key={c.cle}>
              <dt>{libelle}</dt>
              <dd>
                <i style={{ width: `${(100 * c.niveau) / plein}%` }} aria-hidden="true" />
                <span>
                  Niveau {parcours.niveau}&nbsp;: <b>{unite(c.niveau)}</b>
                </span>
              </dd>
              <dd className="ac-superieur">
                <i style={{ width: `${(100 * c.suivant) / plein}%` }} aria-hidden="true" />
                <span>
                  Niveau {parcours.niveau + 1}&nbsp;: <b>{unite(c.suivant)}</b>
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
            <a href="#echange">L’échange</a>
          </nav>
          <a className="ac-bouton" href={LINKEDIN}>
            Me contacter
          </a>
        </div>
      </header>

      <main id="contenu" ref={page}>
        <section className="ac-aplat-lavande ac-ouverture">
          <div className="ac-cadre">
            <h1>Voyez où vos salariés décrochent, et pourquoi.</h1>
            <div>
              <p>
                Stance montre aux RH et aux managers les groupes où les départs sont les plus fréquents, puis les aide à construire un
                plan avec chacun. Un projet personnel d’Anthony Schwing, présenté ici avec des données fictives.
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
                <h3>Stance compte les départs</h3>
                <p>Il lit un fichier RH et regroupe les salariés par service et par ancienneté.</p>
                <dl className="ac-extrait">
                  <div>
                    <dt>Groupe</dt>
                    <dd>
                      {groupe.service}, {groupe.tranche}
                    </dd>
                  </div>
                  <div>
                    <dt>Salariés</dt>
                    <dd>{entier(groupe.effectif)}</dd>
                  </div>
                  <div>
                    <dt>Partis</dt>
                    <dd>{pourcent(groupe.partDeparts)}</dd>
                  </div>
                </dl>
              </li>
              <li>
                <h3>Il cherche ce qui fait la différence</h3>
                <p>Dans chaque groupe, il compare les départs avec et sans une même condition de travail.</p>
                <dl className="ac-extrait">
                  <div>
                    <dt>Avec heures supplémentaires</dt>
                    <dd>{pourcent(heures.avec.partDeparts)}</dd>
                  </div>
                  <div>
                    <dt>Sans heures supplémentaires</dt>
                    <dd>{pourcent(heures.sans.partDeparts)}</dd>
                  </div>
                </dl>
              </li>
              <li>
                <h3>Le RH et le manager agissent</h3>
                <p>Un échange est proposé à tout le groupe, puis un plan se construit avec chacun.</p>
                <div className="ac-extrait">
                  <p>
                    <b>Pour l’équipe&nbsp;:</b> comprendre d’où viennent les heures supplémentaires.
                  </p>
                  <p>
                    <b>Pour chacun&nbsp;:</b> un échange, s’il le souhaite, et un plan suivi.
                  </p>
                </div>
              </li>
            </ol>
            <p className="ac-note">Un même groupe fictif, suivi d’une étape à l’autre.</p>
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
                <p>Le Cockpit s’ouvre sur un rapport complet. Un clic suffit pour passer de l’entreprise à un groupe.</p>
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
                  <dt>salariés partis</dt>
                  <dd>{donnees.partis}</dd>
                </div>
                <div>
                  <dt>groupes comparés</dt>
                  <dd>{donnees.groupes}</dd>
                </div>
              </dl>
              <p className="ac-carte-titre" id="carte-titre">
                Pourcentage de départs, selon le service et l’ancienneté
              </p>
              <Carte carte={cockpit} titreId="carte-titre" />
            </div>
            <p className="ac-note">
              Calculé sur le jeu de données fictif IBM HR Analytics, {donnees.total.toLocaleString("fr-FR")} salariés
              dont {donnees.partis} partis. Les groupes de moins de 20 personnes ne sont pas affichés.
            </p>
          </div>
        </section>

        <section id="echange" className="ac-section">
          <div className="ac-cadre">
            <div className="ac-annonce">
              <div>
                <h2>Puis construisez un plan avec chacun.</h2>
                <p>Le salarié dit comment il se sent. Le RH et le manager s’engagent sur des actions.</p>
              </div>
              {DEMO_OUVERTE && (
                <a className="ac-bouton" href="/echange">
                  Préparer un échange
                </a>
              )}
            </div>
            <ExempleEchange />
          </div>
        </section>

        <section id="ask-stance" className="ac-section ac-aplat-lavande">
          <div className="ac-cadre ac-dialogue">
            <div>
              <h2>Posez une question, Ask Stance construit la réponse.</h2>
              {DEMO_OUVERTE && (
                <a className="ac-bouton" href="#demander">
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
                <h2>Compass cherche la marche suivante.</h2>
                <p>
                  Il explore les postes, compare les parcours et propose des pistes à discuter. Ici, du niveau 2 au niveau 3
                  au Commercial.
                </p>
                <p>
                  <a className="ac-bouton" href="/echange#compass">
                    Voir Compass chercher
                  </a>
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
                Ce n’était pas un manque d’intérêt. Leurs journées étaient très souvent déjà pleines. Difficile,
                dans ces conditions, de regarder autour de soi et d’accorder du temps à l’humain.
              </p>
              <p>
                Avec Stance, je veux alléger leur charge de travail, pour leur rendre une partie de ce temps.
              </p>
              <p className="ac-local">
                J’ai conçu Stance avec Claude Code pour le développement et l’API Claude pour l’IA. Ask Stance répond aux
                questions. Sentinelle et Compass reçoivent un but, et choisissent eux-mêmes leurs calculs.
              </p>
              {VIDEO_DEMO && <video className="ac-video" src={VIDEO_DEMO} controls preload="metadata" />}
            </div>
          </div>
        </section>

        <section className="ac-section ac-aplat-clair">
          <div className="ac-cadre ac-reperes">
            <div>
              <h2>Stance ne note personne</h2>
              <p>
                Aucun score, aucun classement, aucune liste de salariés à surveiller. Stance regarde les conditions de travail
                d’un groupe. Le cas par cas vient ensuite, avec la personne, à partir de ce qu’elle dit.
              </p>
            </div>
            <div id="limites">
              <h2>Les limites</h2>
              <ul className="ac-limites">
                <li>Les données sont fictives.</li>
                <li>Un écart entre deux groupes n’est pas une preuve.</li>
                <li>L’âge, le genre et la situation familiale ne sont pas utilisés.</li>
              </ul>
              <p className="ac-suite">
                <a href="/confiance">Ce que Stance calcule, et ce qu’il ne fait pas</a>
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
