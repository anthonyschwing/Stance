import { useEffect, useRef } from "react"
import { useRegards } from "@/pages/accueil/agents"
import { PiedDePage } from "@/pages/accueil/elements"
import { entier, pourcent } from "@/pages/accueil/format"
import { Entete } from "@/pages/commun/entete"
import { useLecture } from "@/pages/commun/lecture"
import { Message, Panne } from "@/pages/commun/message"
import { unSur } from "@/pages/commun/textes"
import { Titre } from "@/pages/commun/titre"
import { Enquete } from "./enquete"
import { Facteurs } from "@/pages/vue-cockpit/facteurs"

type Compte = { effectif: number; partDeparts: number }
export type Groupe = {
  cle: string
  service: string
  tranche: string
  trancheCle: string
  effectif: number
  departs: number
  presents: number
  partDeparts: number
  facteurs: { cle: string; libelle: string; avec: Compte; sans: Compte; ecart: number }[]
  simulation: { cle: string; libelle: string; departs: number; departsSimules: number; effectif: number }[]
}
export type Groupes = { partDeparts: number; groupeMinimum: number; masques: number; groupes: Groupe[] }

// Pistes écrites à l'avance, une par constat. Elles portent sur le travail, jamais sur une personne.
const PISTES: Record<string, string> = {
  heures: "Regarder avec le manager pourquoi les heures supplémentaires s’installent.",
  niveau: "Donner des étapes claires après un premier poste.",
  equilibre: "Revoir les horaires et les urgences qui débordent.",
  anciennete: "Revoir l’accueil et le suivi des premiers mois.",
  environnement: "Demander à l’équipe ce qui gêne\u00a0: lieu, outils, organisation.",
  deplacements: "Regrouper ou réduire les déplacements.",
  satisfaction: "Ouvrir une discussion d’équipe sur le contenu du travail.",
  promotion: "Faire le point sur les évolutions restées en attente.",
}
const SI: Record<string, string> = {
  heures: "Si les salariés avec heures supplémentaires étaient partis autant que les autres",
  deplacements: "Si les salariés souvent en déplacement étaient partis autant que les autres",
}

function VueListe({ d }: { d: Groupes }) {
  const auDessus = d.groupes.filter((g) => g.partDeparts > d.partDeparts).length
  const max = Math.max(...d.groupes.map((g) => g.partDeparts), 1)
  return (
    <>
      <section className="ac-aplat-lavande ck-ouverture">
        <div className="ac-cadre">
          <Titre>
            {auDessus === 0
              ? "Aucun groupe ne se détache."
              : `${auDessus} groupe${auDessus > 1 ? "s" : ""} sur ${d.groupes.length} ${auDessus > 1 ? "perdent" : "perd"} plus de monde que la moyenne.`}
          </Titre>
          <p className="ck-chapeau">
            Un groupe réunit un service et une ancienneté. Dans toute l’entreprise, {pourcent(d.partDeparts)} des salariés
            sont partis.
          </p>
        </div>
      </section>
      <section className="ck-section">
        <div className="ac-cadre">
          <ul className="gr-liste">
            {d.groupes.map((g) => (
              <li key={g.cle}>
                <a href={`/groupes/${g.cle}`}>
                  {g.service}, {g.tranche}
                </a>
                <span className="gr-piste" aria-hidden="true">
                  <span className={g.partDeparts > d.partDeparts ? "gr-trait gr-trait-haut" : "gr-trait"} style={{ width: `${(100 * g.partDeparts) / max}%` }} />
                </span>
                <b>{pourcent(g.partDeparts)} de départs</b>
                <span className="gr-effectif">
                  {entier(g.departs)} sur {entier(g.effectif)}
                </span>
              </li>
            ))}
          </ul>
          <p className="ck-note">
            {d.masques > 0 &&
              `${d.masques} groupe${d.masques > 1 ? "s" : ""} de moins de ${d.groupeMinimum} personnes ${d.masques > 1 ? "ne sont pas affichés" : "n’est pas affiché"}. `}
            Stance ne montre jamais un salarié seul.
          </p>
        </div>
      </section>
      <Enquete
        groupes={d.groupes}
        titre="Sentinelle peut enquêter pour vous"
        texte="C’est un agent IA. Elle part de toute l’entreprise, choisit elle-même ce qu’elle compare, puis vous dit où agir en premier."
      />
    </>
  )
}

function VueGroupe({ g, d }: { g: Groupe; d: Groupes }) {
  const sur = g.partDeparts > 0 ? unSur(g.partDeparts) : null
  return (
    <>
      <section className="ac-aplat-lavande ck-ouverture">
        <div className="ac-cadre">
          <a href="/groupes">Tous les groupes</a>
          <Titre className="gr-titre">
            {g.service}, {g.tranche}
            {g.partDeparts === 0 ? "\u00a0: aucun départ." : sur ? `\u00a0: ${sur} est parti.` : "\u00a0: presque tous sont partis."}
          </Titre>
          <p className="ck-chapeau">
            {entier(g.departs)} départs sur {entier(g.effectif)} salariés, soit {pourcent(g.partDeparts)}. Dans toute
            l’entreprise&nbsp;: {pourcent(d.partDeparts)}.
          </p>
        </div>
      </section>

      <section className="ck-section">
        <div className="ac-cadre">
          <h2>Ce qui pèse le plus</h2>
          {g.facteurs.length > 0 ? (
            <>
              <Facteurs facteurs={g.facteurs.map((f) => ({ ...f, avec: f.avec.partDeparts, sans: f.sans.partDeparts }))} />
              <p className="ck-note">Pourcentage de départs, avec et sans. Un écart observé n’est pas une cause prouvée.</p>
            </>
          ) : (
            <p>Rien ne ressort nettement, ou les groupes à comparer comptent moins de {d.groupeMinimum} personnes.</p>
          )}
        </div>
      </section>

      <Enquete
        groupe={g.cle}
        titre="Sentinelle peut creuser ce groupe"
        texte="C’est un agent IA. Elle choisit ses comparaisons, vérifie son idée dans d’autres groupes, puis vous donne une piste."
      />

      {g.simulation.length > 0 && (
        <section className="ck-section">
          <div className="ac-cadre">
            <h2>Et si on agissait&nbsp;?</h2>
            <ul className="gr-simulation">
              {g.simulation.map((s) => (
                <li key={s.cle}>
                  <p>{SI[s.cle]}&nbsp;:</p>
                  <p>
                    <b>{entier(s.departsSimules)} départs</b> au lieu de {entier(s.departs)}
                  </p>
                </li>
              ))}
            </ul>
            <p className="ck-note">Un calcul simple pour se faire une idée, pas une prévision. Chaque ligne se lit seule.</p>
          </div>
        </section>
      )}

      <section className="ck-section">
        <div className="ac-cadre gr-suite">
          <div>
            <h2>Que faire maintenant&nbsp;?</h2>
            <ul className="gr-pistes">
              {g.facteurs.map((f) => (
                <li key={f.cle}>{PISTES[f.cle]}</li>
              ))}
              <li>Parler de ces chiffres avec le manager, avant toute décision.</li>
            </ul>
          </div>
          <div className="gr-inviter">
            <h2>Proposer un échange</h2>
            <p>
              Aux {entier(g.presents)} salariés présents de ce groupe, sans exception. Personne n’est choisi par un calcul,
              et chacun peut refuser.
            </p>
            <a className="ac-bouton" href={`/echange?groupe=${g.cle}`}>
              Préparer l’échange
            </a>
          </div>
        </div>
      </section>
    </>
  )
}

export function PageGroupes() {
  const contenu = useRef<HTMLElement>(null)
  useRegards(contenu)
  const cle = decodeURIComponent(location.pathname.match(/^\/groupes\/([^/]+)/)?.[1] ?? "")
  const { donnees: d, erreur, reessayer } = useLecture<Groupes>("/api/v2/groupes")
  const groupe = d?.groupes.find((g) => g.cle === cle)
  useEffect(() => {
    if (groupe) document.title = `${groupe.service}, ${groupe.tranche}, Stance`
  }, [groupe])

  return (
    <>
      <Entete page="groupes" />
      <main ref={contenu} id="contenu" tabIndex={-1}>
        {erreur ? (
          <Panne titre="Les groupes ne sont pas disponibles." reessayer={reessayer} />
        ) : !d ? (
          <Message titre="Chargement des groupes…" />
        ) : !cle ? (
          d.groupes.length ? <VueListe d={d} /> : <Message titre="Des groupes trop petits pour être comparés." texte={`Il faut au moins ${d.groupeMinimum} personnes par groupe.`} />
        ) : groupe ? (
          <VueGroupe g={groupe} d={d} />
        ) : (
          <Message titre="Groupe introuvable." texte={`Il n’existe pas, ou compte moins de ${d.groupeMinimum} personnes.`} action={<a href="/groupes">Voir tous les groupes</a>} />
        )}
      </main>
      <PiedDePage />
    </>
  )
}
