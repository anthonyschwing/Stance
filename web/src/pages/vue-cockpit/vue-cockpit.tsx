import { useEffect, useRef, useState } from "react"
import { Carte } from "@/pages/accueil/carte"
import { PiedDePage } from "@/pages/accueil/elements"
import { entier, pourcent } from "@/pages/accueil/format"
import { Entete } from "@/pages/commun/entete"
import { lireImporte } from "@/pages/commun/importe"
import { type Cockpit, lireCockpit, plusGrandsEcarts, titre } from "./donnees"
import { Facteurs } from "./facteurs"

type Etat = { etape: "chargement" } | { etape: "erreur" } | { etape: "pret"; donnees: Cockpit }

function Chiffres({ donnees }: { donnees: Cockpit }) {
  const chiffres = [
    ["de départs", pourcent(donnees.partDeparts)],
    ["salariés présents", entier(donnees.presents)],
    ["salariés partis", entier(donnees.departs)],
    [`groupes sur ${donnees.groupes.nombre} au-dessus de la moyenne`, entier(donnees.groupes.auDessus)],
  ]
  return (
    <dl className="ck-chiffres">
      {chiffres.map(([libelle, valeur]) => (
        <div key={libelle}>
          <dt>{libelle}</dt>
          <dd>{valeur}</dd>
        </div>
      ))}
    </dl>
  )
}

// La synthèse s'ouvre dans Ask Stance : le RH peut la changer avant de l'exporter en PDF.
// Ask Stance ne lit que la démo. Avec le fichier d'un visiteur, le Cockpit s'imprime tel quel.
function telechargerSynthese() {
  if (lireImporte()) window.print()
  else location.hash = "#synthese"
}

function Sections({ donnees }: { donnees: Cockpit }) {
  const ecarts = plusGrandsEcarts(donnees.facteurs, 4)
  return (
    <>
      <section className="ck-section">
        <div className="ac-cadre">
          <h2 id="carte-titre">Où les départs se concentrent</h2>
          <Carte carte={donnees.carte} titreId="carte-titre" />
          <p className="ck-note">
            Pourcentage de départs, selon le service et l’ancienneté. Les groupes de moins de {donnees.carte.groupeMinimum}{" "}
            personnes ne sont pas affichés.
          </p>
        </div>
      </section>

      <section className="ck-section ac-aplat-clair">
        <div className="ac-cadre">
          <h2>Ce qui distingue ceux qui partent</h2>
          {ecarts.length > 0 ? (
            <>
              <Facteurs facteurs={ecarts} />
              <p className="ck-note">Un écart observé n’est pas une cause prouvée.</p>
            </>
          ) : (
            <p>Il y a trop peu de salariés pour comparer ces groupes.</p>
          )}
        </div>
      </section>

      <section className="ck-section">
        <div className="ac-cadre ck-suivi">
          <div>
            <h2 id="suivi-titre">Service par service</h2>
            <p>Stance compte des départs, il ne note et ne désigne personne.</p>
            <div className="ck-actions">
              <a className="ac-bouton" href="/groupes">
                Voir les groupes
              </a>
              <button type="button" className="ac-bouton ac-bouton-contour" onClick={telechargerSynthese}>
                Télécharger la synthèse
              </button>
            </div>
          </div>
          <table aria-labelledby="suivi-titre">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Salariés</th>
                <th scope="col">Départs</th>
                <th scope="col">En&nbsp;%</th>
              </tr>
            </thead>
            <tbody>
              {donnees.services.map((s) => (
                <tr key={s.libelle}>
                  <th scope="row">{s.libelle}</th>
                  {s.effectif === null || s.departs === null || s.partDeparts === null ? (
                    <td colSpan={3}>Trop peu de salariés</td>
                  ) : (
                    <>
                      <td>{entier(s.effectif)}</td>
                      <td>{entier(s.departs)}</td>
                      <td>{pourcent(s.partDeparts)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

export function VueCockpit() {
  const [etat, setEtat] = useState<Etat>({ etape: "chargement" })
  const [essai, setEssai] = useState(0)
  const titreRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const arret = new AbortController()
    lireCockpit(arret.signal)
      .then((donnees) => !arret.signal.aborted && setEtat({ etape: "pret", donnees }))
      .catch((err) => {
        if (arret.signal.aborted) return
        console.error("[cockpit]", err)
        setEtat({ etape: "erreur" })
      })
    return () => arret.abort()
  }, [essai])

  const reessayer = () => {
    setEtat({ etape: "chargement" })
    setEssai((n) => n + 1)
    // Le bouton disparaît : le clavier repart du titre.
    titreRef.current?.focus()
  }

  return (
    <>
      <Entete page="cockpit" />
      <main id="contenu" tabIndex={-1}>
        <section className="ac-aplat-lavande ck-ouverture" aria-busy={etat.etape === "chargement"}>
          <div className="ac-cadre">
            <div role="status">
              <h1 ref={titreRef} tabIndex={-1}>
                {etat.etape === "chargement" && "Chargement des chiffres…"}
                {etat.etape === "erreur" && "Les chiffres ne sont pas disponibles."}
                {etat.etape === "pret" && titre(etat.donnees.services)}
              </h1>
              {etat.etape === "erreur" && (
                <p className="ck-erreur">Le serveur n’a pas répondu. Vérifiez votre connexion, puis réessayez.</p>
              )}
            </div>
            {etat.etape === "erreur" && (
              <button type="button" className="ac-bouton" onClick={reessayer}>
                Réessayer
              </button>
            )}
            {etat.etape === "pret" && <Chiffres donnees={etat.donnees} />}
          </div>
        </section>
        {etat.etape === "pret" && <Sections donnees={etat.donnees} />}
      </main>
      <PiedDePage />
      {/* Ask Stance ne connaît que la démo. */}
    </>
  )
}
