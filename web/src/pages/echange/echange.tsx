import { useRef, useState } from "react"
import { Arrivee, useRegards } from "@/pages/accueil/agents"
import { PiedDePage } from "@/pages/accueil/elements"
import { Entete } from "@/pages/commun/entete"
import { useLecture } from "@/pages/commun/lecture"
import { enumerer, type Marche, PARCOURS } from "@/pages/commun/textes"
import { aAborder, DIMENSIONS, EXEMPLE } from "./dimensions"
import { Etoile } from "./etoile"
import { Invitation } from "./invitation"

const REPONSES = ["Ça ne va pas", "Moyen", "Plutôt bien", "Ça va bien"]

function Ressenti({ valeurs, changer, derniere }: { valeurs: number[]; changer: (k: number, v: number) => void; derniere: { k: number; tour: number } }) {
  const appuis = DIMENSIONS.filter((_, k) => valeurs[k] >= 3).map((d) => d.phrase)
  return (
    <section className="ck-section ac-aplat-clair">
      <div className="ac-cadre ec-duo">
        <div>
          <Etoile valeurs={valeurs} choisie={derniere.k} tour={derniere.tour} />
          <div role="status" className="ec-lecture">
            <p>
              <b>À aborder&nbsp;:</b> {enumerer(aAborder(valeurs).map((d) => d.phrase), "rien d’urgent")}.
            </p>
            <p>
              <b>Points d’appui&nbsp;:</b> {enumerer(appuis, "à trouver ensemble")}.
            </p>
          </div>
        </div>
        <div>
          <h2>2. Le salarié dit comment il se sent</h2>
          <p>Il remplit lui-même son étoile, avant l’échange. S’il préfère ne pas répondre, on parle sans elle. Les réponses affichées sont un exemple inventé&nbsp;: changez-les.</p>
          <div className="ec-reponses">
            {DIMENSIONS.map((d, k) => (
              <fieldset key={d.cle}>
                <legend>{d.lignes.join(" ").trim()}</legend>
                <div>
                  {REPONSES.map((r, i) => (
                    <label key={r}>
                      <input type="radio" name={d.cle} checked={valeurs[k] === i + 1} onChange={() => changer(k, i + 1)} />
                      <span>{r}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
          <p className="ck-note">Rien n’est enregistré ni envoyé. Aucun total n’est calculé.</p>
        </div>
      </div>
    </section>
  )
}

function Plan({ valeurs }: { valeurs: number[] }) {
  const points = aAborder(valeurs)
  return (
    <section className="ck-section" aria-live="polite">
      <div className="ac-cadre ec-duo">
        <div>
          <h2>3. Ouvrez la discussion</h2>
          <ul className="ec-liste">
            {(points.length ? points : [DIMENSIONS[0], DIMENSIONS[3]]).slice(0, 3).map((d) => (
              <li key={d.cle}>{d.question}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2>4. Construisez son plan</h2>
          <table className="ec-table">
            <thead>
              <tr>
                <th scope="col">Action</th>
                <th scope="col">Qui</th>
                <th scope="col">Quand</th>
              </tr>
            </thead>
            <tbody>
              {points.slice(0, 3).map((d, i) => (
                <tr key={d.cle}>
                  <td>{d.action}</td>
                  <td>{d.qui}</td>
                  <td>{i === 0 ? "Ce mois-ci" : "Sous deux mois"}</td>
                </tr>
              ))}
              <tr>
                <td>Faire le point à trois, et refaire l’étoile</td>
                <td>Tous</td>
                <td>Dans trois mois</td>
              </tr>
            </tbody>
          </table>
          <p className="ck-note">
            Des pistes écrites à l’avance, sans IA. Le vrai plan se décide avec la personne, son manager et le RH.
          </p>
          <button type="button" className="ac-bouton ac-bouton-contour ec-imprimer" onClick={() => window.print()}>
            Imprimer
          </button>
        </div>
      </div>
    </section>
  )
}

type Parcours = { groupeMinimum: number; services: { libelle: string; marches: Marche[] }[] }

function Evolution() {
  const { donnees } = useLecture<Parcours>("/api/v2/parcours")
  const [choix, setChoix] = useState({ service: "", niveau: 0 })
  if (!donnees?.services.length) return null
  const service = donnees.services.find((s) => s.libelle === choix.service) ?? donnees.services[0]
  const marche = service.marches.find((m) => m.niveau === choix.niveau) ?? service.marches[0]
  return (
    <section className="ck-section ac-aplat-clair">
      <div className="ac-cadre ec-duo">
        <div>
          <div className="ck-intervient">
            <Arrivee nom="compass" />
            <h2>5. Parlez d’évolution</h2>
          </div>
          <p>
            Compass montre le parcours habituel des collègues, d’un niveau de poste au suivant. C’est un repère pour
            discuter, pas une condition.
          </p>
          <div className="ec-choix">
            <label>
              Service
              <select value={service.libelle} onChange={(e) => setChoix({ service: e.target.value, niveau: 0 })}>
                {donnees.services.map((s) => (
                  <option key={s.libelle}>{s.libelle}</option>
                ))}
              </select>
            </label>
            <label>
              Niveau de poste actuel
              <select value={marche.niveau} onChange={(e) => setChoix({ service: service.libelle, niveau: Number(e.target.value) })}>
                {service.marches.map((m) => (
                  <option key={m.niveau}>{m.niveau}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <div>
          <table className="ec-table" aria-live="polite">
            <thead>
              <tr>
                <th scope="col">Critère</th>
                <th scope="col">Niveau {marche.niveau}</th>
                <th scope="col">Niveau {marche.niveau + 1}</th>
              </tr>
            </thead>
            <tbody>
              {marche.criteres.map((c) => (
                <tr key={c.cle}>
                  <th scope="row">{PARCOURS[c.cle].libelle}</th>
                  <td>{PARCOURS[c.cle].unite(c.niveau)}</td>
                  <td>
                    <b>{PARCOURS[c.cle].unite(c.suivant)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="ck-note">
            Valeurs du milieu, sur {marche.effectif} et {marche.effectifSuivant} salariés présents. Les groupes de moins
            de {donnees.groupeMinimum} personnes ne sont pas affichés.
          </p>
        </div>
      </div>
    </section>
  )
}

const VUES = [
  { qui: "Le RH", quoi: "Les groupes, l’échange et le plan." },
  { qui: "Le manager", quoi: "Les chiffres de son service et le plan de son équipe. Pas l’étoile, sauf accord du salarié, ni ce qui est confié au RH." },
  { qui: "Le salarié", quoi: "Tout ce qui le concerne. Il peut corriger, ou refuser l’échange." },
]

export function Echange() {
  const contenu = useRef<HTMLElement>(null)
  useRegards(contenu)
  const [valeurs, setValeurs] = useState(EXEMPLE)
  const [derniere, setDerniere] = useState({ k: -1, tour: 0 })
  const changer = (k: number, v: number) => {
    setValeurs((l) => l.map((x, i) => (i === k ? v : x)))
    setDerniere((d) => ({ k, tour: d.tour + 1 }))
  }
  return (
    <>
      <Entete page="echange" />
      <main ref={contenu} id="contenu" tabIndex={-1}>
        <section className="ac-aplat-lavande ck-ouverture">
          <div className="ac-cadre">
            <h1>Construisez un plan avec chaque salarié.</h1>
            <p className="ck-chapeau">
              Du message d’invitation jusqu’aux actions. Chacun peut refuser, et le plan part de ce que la personne dit,
              pas d’un calcul.
            </p>
          </div>
        </section>
        <Invitation />
        <Ressenti valeurs={valeurs} changer={changer} derniere={derniere} />
        <Plan valeurs={valeurs} />
        <Evolution />
        <section className="ck-section ac-aplat-lavande">
          <div className="ac-cadre">
            <h2>Qui voit quoi</h2>
            <dl className="ec-vues">
              {VUES.map((v) => (
                <div key={v.qui}>
                  <dt>{v.qui}</dt>
                  <dd>{v.quoi}</dd>
                </div>
              ))}
            </dl>
            <p className="ec-regle">C’est la règle prévue. Cette démo n’a pas encore de comptes&nbsp;: elle ne garde rien.</p>
          </div>
        </section>
      </main>
      <PiedDePage />
    </>
  )
}
