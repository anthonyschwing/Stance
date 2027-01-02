import { useState } from "react"
import { PiedDePage } from "@/pages/accueil/elements"
import { entier, pourcent } from "@/pages/accueil/format"
import { Entete } from "@/pages/commun/entete"
import { lireImporte } from "@/pages/commun/importe"
import { useLecture } from "@/pages/commun/lecture"
import { Message, Panne } from "@/pages/commun/message"
import { Titre } from "@/pages/commun/titre"
import { adresse, connu, type Dimension, type Filtres, type Mesure, points, type Rapport, titre, typographier } from "./donnees"
import { Anneau, ANNEAU_MAXIMUM, Barres, Bloc, CarteCroisee, Colonnes, constat, constatAnneau, constatCarte, constatCourbe, constatEcarts, constatTemps, Courbe, Ecarts, nommerMois, Temps, trierPostes } from "./graphiques"
import { Bulle, Nombre } from "./mouvement"

const FILTRES: { cle: Dimension; libelle: string }[] = [
  { cle: "service", libelle: "Service" },
  { cle: "poste", libelle: "Poste" },
  { cle: "anciennete", libelle: "Ancienneté" },
  { cle: "heures", libelle: "Heures sup." },
]
const ECARTS_AFFICHES = 3
const MESURES: Record<Mesure, string> = { satisfaction: "Satisfaction", equilibre: "Équilibre de vie", environnement: "Environnement" }

// La synthèse s'ouvre dans Ask Stance : le RH peut la changer avant de l'exporter en PDF.
// Ask Stance ne lit que la démo. Avec le fichier d'un visiteur, le Cockpit s'imprime tel quel.
function telechargerSynthese() {
  if (lireImporte()) window.print()
  else location.hash = "#synthese"
}

function ChiffresCles({ d, voir }: { d: Rapport; voir: (service: string, anciennete: string) => void }) {
  const { groupe, entreprise, premier, ecarts } = d
  const filtre = Object.keys(d.filtres).length > 0
  const precis = d.filtres.service && d.filtres.anciennete
  const ecart = ecarts[0]
  const phare = precis
    ? ecart
      ? { nom: typographier(ecart.libelle), dit: `${pourcent(ecart.avec.part)} de départs, contre ${pourcent(ecart.sans.part)} chez les autres` }
      : { nom: "Pas d’écart à signaler", dit: "Groupes trop petits pour comparer" }
    : premier
      ? { nom: `${premier.service.libelle}, ${premier.anciennete.libelle}`, dit: `${pourcent(premier.part)} de départs, ${entier(premier.departs)} sur ${entier(premier.effectif)} salariés` }
      : { nom: "Aucun groupe ne se détache", dit: "Groupes trop petits, ou sans départ" }
  return (
    <dl className="rp-cles">
      <div>
        <dt>Salariés étudiés</dt>
        <dd>
          <Nombre valeur={groupe.effectif} ecrire={(n) => entier(Math.round(n))} />
        </dd>
        <dd>dont {entier(groupe.effectif - groupe.departs)} présents</dd>
      </div>
      <div>
        <dt>Départs</dt>
        <dd>
          <Nombre valeur={groupe.departs} ecrire={(n) => entier(Math.round(n))} />
        </dd>
        <dd>{filtre ? `sur ${entier(entreprise.departs)} dans l’entreprise` : d.temps ? `de ${nommerMois(d.temps[0].mois, "short")} à ${nommerMois(d.temps.at(-1)!.mois, "short")}` : "toute l’entreprise"}</dd>
      </div>
      <div>
        <dt>Taux de départ</dt>
        <dd>
          <Nombre valeur={groupe.part} ecrire={pourcent} />
        </dd>
        <dd>{filtre ? points(groupe.part - entreprise.part) : "la référence du rapport"}</dd>
      </div>
      <div className="rp-phare">
        <div>
          <dt>{precis ? "À vérifier en premier" : "À regarder en premier"}</dt>
          <dd>{phare.nom}</dd>
          <dd>{phare.dit}</dd>
        </div>
        {!precis && premier && (
          <button type="button" onClick={() => voir(premier.service.cle, premier.anciennete.cle)}>
            Voir ce groupe
          </button>
        )}
        {d.lienGroupe && <a href={`/groupes/${d.lienGroupe}`}>Comprendre ce groupe</a>}
      </div>
    </dl>
  )
}

function Ecran({ d, filtres, changer, panne }: { d: Rapport; filtres: Filtres; changer: (f: Filtres) => void; panne: (() => void) | null }) {
  const [detail, setDetail] = useState(false)
  const [mesureVoulue, setMesure] = useState<Mesure>("satisfaction")
  const basculer = (dim: Dimension) => (cle: string) => changer({ ...filtres, [dim]: filtres[dim] === cle ? undefined : cle })
  const croiser = (service: string, anciennete: string) =>
    changer(filtres.service === service && filtres.anciennete === anciennete ? { ...filtres, service: undefined, anciennete: undefined } : { ...filtres, service, anciennete })

  const commun = { moyenne: d.groupe.part, entreprise: d.entreprise.part }
  const { service, poste } = d.decoupages
  const postes = poste && trierPostes(poste, d.filtres.poste?.cle)
  const petits = postes?.petits ? ` ${postes.petits} poste${postes.petits > 1 ? "s" : ""} de moins de ${d.groupeMinimum} personnes, non montré${postes.petits > 1 ? "s" : ""}.` : ""
  const mesures = Object.keys(d.notes) as Mesure[]
  const mesure = mesures.includes(mesureVoulue) ? mesureVoulue : mesures[0]
  const notes = mesure && d.notes[mesure]
  const [n1, n4] = [notes?.[0], notes?.[3]]

  return (
    <div className="ac-cadre rp">
      <div className="rp-tete">
        <div role="status">
          <Titre>{titre(d)}</Titre>
        </div>
        <button type="button" className="ac-bouton" onClick={telechargerSynthese}>
          Télécharger la synthèse
        </button>
      </div>

      <div className="rp-filtres" role="group" aria-label="Filtres du rapport">
        {FILTRES.map(({ cle, libelle }) => {
          const valeurs = d.decoupages[cle]
          return (
            valeurs && (
              <div key={cle}>
                <label htmlFor={`filtre-${cle}`}>{libelle}</label>
                <select id={`filtre-${cle}`} className={filtres[cle] ? "rp-actif" : undefined} value={filtres[cle] ?? ""} onChange={(e) => changer({ ...filtres, [cle]: e.target.value || undefined })}>
                  <option value="">Tous</option>
                  {valeurs.map((v) => (
                    // Une valeur qui donnerait un groupe trop petit ne peut pas être choisie.
                    <option key={v.cle} value={v.cle} disabled={!connu(v)}>
                      {v.libelle}
                    </option>
                  ))}
                </select>
              </div>
            )
          )
        })}
        <button type="button" disabled={Object.keys(filtres).length === 0} onClick={() => changer({})}>
          Tout effacer
        </button>
        {panne && (
          <p role="alert">
            Le serveur n’a pas répondu.{" "}
            <button type="button" onClick={panne}>
              Réessayer
            </button>
          </p>
        )}
      </div>

      <ChiffresCles d={d} voir={croiser} />

      <div className={["rp-grille", d.temps && "rp-avec-temps"].filter(Boolean).join(" ")}>
        {d.temps && (
          <Bloc titre="Les départs mois après mois" place="temps" dit={constatTemps(d.temps)}>
            <Temps mois={d.temps} />
          </Bloc>
        )}
        {service!.length > ANNEAU_MAXIMUM ? (
          <Bloc titre="Départs par service" place="service" dit={constat(service!, d.filtres.service?.cle)}>
            <Barres parties={service!} actif={d.filtres.service?.cle} choisir={basculer("service")} serre {...commun} />
          </Bloc>
        ) : (
          <Bloc titre="D’où viennent les départs" place="service" dit={constatAnneau(service!, d.filtres.service?.cle)}>
            <Anneau parties={service!} actif={d.filtres.service?.cle} choisir={basculer("service")} entreprise={d.entreprise.part} />
          </Bloc>
        )}
        <Bloc titre="À quel moment on part" place="anciennete" dit={constatCourbe(d)}>
          <Courbe d={d} choisir={basculer("anciennete")} />
        </Bloc>
        <Bloc titre="Ce qui distingue ceux qui partent" place="ecarts" dit={constatEcarts(d.ecarts)}>
          <Ecarts ecarts={d.ecarts.slice(0, ECARTS_AFFICHES)} />
        </Bloc>
      </div>

      {/* L'essentiel d'abord. Le détail sert à creuser. */}
      <div className="rp-suite">
        <button type="button" aria-expanded={detail} aria-controls="rp-detail" onClick={() => setDetail(!detail)}>
          {detail ? "Masquer le détail" : "Voir le détail"}
        </button>
        {!detail && <p>{["Service et ancienneté croisés", postes && "postes", notes && "notes des salariés"].filter(Boolean).join(", ")}</p>}
      </div>
      <div id="rp-detail" hidden={!detail} className={["rp-grille", "rp-detail", !postes && "rp-sans-poste", !notes && "rp-sans-note"].filter(Boolean).join(" ")}>
        <Bloc titre="Service et ancienneté croisés" place="croise" dit={constatCarte(d)}>
          <CarteCroisee d={d} choisir={croiser} />
        </Bloc>
        {postes && (
          <Bloc titre="Départs par poste" place="poste" dit={constat(postes.vus, d.filtres.poste?.cle) + petits}>
            <Barres parties={postes.vus} actif={d.filtres.poste?.cle} choisir={basculer("poste")} serre {...commun} />
          </Bloc>
        )}
        {notes && (
          <Bloc
            titre="Selon la note"
            place="note"
            dit={n1 && n4 && connu(n1) && connu(n4) ? (n1.part > n4.part ? "On part plus quand la note est basse." : "On ne part pas plus quand la note est basse.") : "Groupes trop petits pour comparer."}
            outil={
              <select aria-label="Note affichée" value={mesure} onChange={(e) => setMesure(e.target.value as Mesure)}>
                {mesures.map((m) => (
                  <option key={m} value={m}>
                    {MESURES[m]}
                  </option>
                ))}
              </select>
            }
          >
            <Colonnes key={mesure} parties={notes} {...commun} />
          </Bloc>
        )}
      </div>
      <p className="rp-note">
        Pourcentages&nbsp;: la part de salariés partis. Pointillé&nbsp;: la moyenne du groupe affiché. Rien sous{" "}
        {d.groupeMinimum} personnes. Stance compte des départs, il ne note et ne désigne personne.
        {d.temps ? " Le motif des départs n’est pas connu." : " Ces données ne disent ni la date ni le motif des départs."}
      </p>
      <Bulle />
    </div>
  )
}

export function VueCockpit() {
  const [filtres, setFiltres] = useState<Filtres>({})
  const { donnees, erreur, reessayer } = useLecture<Rapport>(adresse(filtres))
  // Un filtre enlevé disparaît de l'adresse.
  const changer = (f: Filtres) => setFiltres(Object.fromEntries(Object.entries(f).filter(([, v]) => v)))

  return (
    <>
      <Entete page="cockpit" />
      <main id="contenu" tabIndex={-1}>
        {donnees ? (
          <Ecran d={donnees} filtres={filtres} changer={changer} panne={erreur ? reessayer : null} />
        ) : erreur ? (
          <Panne titre="Les chiffres ne sont pas disponibles." reessayer={reessayer} />
        ) : (
          <Message titre="Chargement des chiffres…" />
        )}
      </main>
      <PiedDePage />
    </>
  )
}
