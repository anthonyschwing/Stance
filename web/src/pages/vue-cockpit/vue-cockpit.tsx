import { useEffect, useRef, useState } from "react"
import { Carte } from "@/pages/accueil/carte"
import { PiedDePage } from "@/pages/accueil/elements"
import { entier, pourcent } from "@/pages/accueil/format"
import { Chat } from "@/pages/commun/chat/chat"
import { Entete } from "@/pages/commun/entete"
import { lireImporte } from "@/pages/commun/importe"
import { type Cockpit, type Facteur, lireCockpit, plusGrandsEcarts, titre, typographier } from "./donnees"

type Etat = { etape: "chargement" } | { etape: "erreur" } | { etape: "pret"; donnees: Cockpit }

function Barre({ libelle, taux, max }: { libelle: "Avec" | "Sans"; taux: number; max: number }) {
  return (
    <div className="ck-barre">
      <dt>{libelle}</dt>
      <dd>
        <span
          className={libelle === "Avec" ? "ck-trait ck-trait-avec" : "ck-trait"}
          style={{ "--part": max > 0 ? taux / max : 0 } as React.CSSProperties}
        />
        <b>{pourcent(taux)}</b>
      </dd>
    </div>
  )
}

function Facteurs({ facteurs }: { facteurs: Facteur[] }) {
  // Même échelle pour toutes les barres.
  const max = Math.max(...facteurs.flatMap((f) => [f.avec, f.sans]))
  return (
    <div className="ck-facteurs">
      {facteurs.map((f) => (
        <div key={f.cle} className="ck-facteur">
          <h3>{typographier(f.libelle)}</h3>
          <dl>
            <Barre libelle="Avec" taux={f.avec} max={max} />
            <Barre libelle="Sans" taux={f.sans} max={max} />
          </dl>
        </div>
      ))}
    </div>
  )
}

function Chiffres({ donnees }: { donnees: Cockpit }) {
  const nombre = (cle: string) => entier(donnees.niveaux.find((n) => n.cle === cle)!.nombre)
  const chiffres = [
    ["de départs", pourcent(donnees.partDeparts)],
    ["salariés présents", entier(donnees.presents)],
    ["en risque critique", nombre("critique")],
    ["en risque élevé", nombre("eleve")],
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

function Sections({ donnees }: { donnees: Cockpit }) {
  const ecarts = plusGrandsEcarts(donnees.facteurs, 4)
  return (
    <>
      <section className="ck-section">
        <div className="ac-cadre">
          <h2 id="carte-titre">Où les départs se concentrent</h2>
          <Carte carte={donnees.carte} titreId="carte-titre" />
          <p className="ck-note">
            Part de départs, selon le service et l’ancienneté. Les groupes de moins de {donnees.carte.groupeMinimum}{" "}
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
            <h2 id="suivi-titre">Salariés présents à suivre</h2>
            <p>Le Cockpit compte, il ne désigne personne.</p>
            <div className="ck-actions">
              <a className="ac-bouton" href="/salaries">
                Voir les salariés
              </a>
              <button type="button" className="ac-bouton ac-bouton-contour" onClick={() => window.print()}>
                Télécharger la synthèse
              </button>
            </div>
          </div>
          <table aria-labelledby="suivi-titre">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Critique</th>
                <th scope="col">Élevé</th>
                <th scope="col">Présents</th>
              </tr>
            </thead>
            <tbody>
              {donnees.services.map((s) => (
                <tr key={s.libelle}>
                  <th scope="row">{s.libelle}</th>
                  <td>{entier(s.critiques)}</td>
                  <td>{entier(s.eleves)}</td>
                  <td>{entier(s.presents)}</td>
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
      {!lireImporte() && <Chat />}
    </>
  )
}
