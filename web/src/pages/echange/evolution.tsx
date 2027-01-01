import { useEffect, useState } from "react"
import { Arrivee } from "@/pages/accueil/agents"
import { useAgent } from "@/pages/commun/agent/suivre"
import { Travail } from "@/pages/commun/agent/travail"
import { lireImporte } from "@/pages/commun/importe"
import { useLecture } from "@/pages/commun/lecture"

type Postes = { postes: { cle: string; service: string; libelle: string }[]; souhaits: { cle: string; libelle: string }[] }
type Conclusion = {
  resume: string
  limite: string
  pistes: { cle: string; titre: string; service: string; pourquoi: string; a_preparer: string; question: string }[]
}

export function Evolution() {
  if (!lireImporte()) return <Recherche />
  return (
    <section id="compass" className="ck-section ac-aplat-clair">
      <div className="ac-cadre">
        <h2>5. Parlez d’évolution</h2>
        <p>Compass ne travaille que sur la démo. Votre fichier reste sur votre appareil&nbsp;: il ne peut pas le lire.</p>
      </div>
    </section>
  )
}

// Compass cherche des évolutions à partir d'un poste et d'un souhait. Il ne sait rien de la personne.
function Recherche() {
  const { donnees } = useLecture<Postes>("/api/v2/postes")
  const [choix, setChoix] = useState({ poste: "", souhait: "" })
  const { etapes, conclusion, erreur, enCours, lancer, effacer } = useAgent<Conclusion>("/api/v2/orienter")
  const pret = !!donnees
  useEffect(() => {
    if (pret && location.hash === "#compass") document.getElementById("compass")?.scrollIntoView()
  }, [pret])
  if (!donnees) return null
  const poste = choix.poste || donnees.postes[0].cle
  const souhait = choix.souhait || donnees.souhaits[0].cle
  const choisir = (c: Partial<typeof choix>) => {
    setChoix({ poste, souhait, ...c })
    effacer()
  }
  const services = [...new Set(donnees.postes.map((p) => p.service))]
  return (
    <section id="compass" className="ck-section ac-aplat-clair" aria-labelledby="compass-titre">
      <div className="ac-cadre">
        <div className="ck-intervient">
          <Arrivee nom="compass" />
          <div>
            <h2 id="compass-titre">5. Parlez d’évolution</h2>
            <p>Compass est un agent IA. Il explore les postes, compare les parcours et propose deux ou trois pistes à discuter.</p>
          </div>
        </div>
        <div className="ec-choix">
          <label>
            Poste actuel
            <select value={poste} onChange={(e) => choisir({ poste: e.target.value })}>
              {services.map((s) => (
                <optgroup key={s} label={s}>
                  {donnees.postes
                    .filter((p) => p.service === s)
                    .map((p) => (
                      <option key={p.cle} value={p.cle}>
                        {p.libelle}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label>
            Son souhait
            <select value={souhait} onChange={(e) => choisir({ souhait: e.target.value })}>
              {donnees.souhaits.map((s) => (
                <option key={s.cle} value={s.cle}>
                  {s.libelle}
                </option>
              ))}
            </select>
          </label>
        </div>
        {!enCours && (
          <button type="button" className={`ec-chercher ac-bouton${conclusion ? " ac-bouton-contour" : ""}`} onClick={() => lancer({ poste, souhait })}>
            {conclusion || erreur ? "Relancer la recherche" : "Chercher des pistes"}
          </button>
        )}
        <Travail nom="Compass" etapes={etapes} enCours={enCours} erreur={erreur}>
          {conclusion && (
            <div className="eq-rendu">
              <h3>{conclusion.resume}</h3>
              {conclusion.pistes.map((p) => (
                <div key={p.cle} className="eq-piste">
                  <h4>
                    {p.titre} ({p.service})
                  </h4>
                  <dl>
                    <div>
                      <dt>Pourquoi</dt>
                      <dd>{p.pourquoi}</dd>
                    </div>
                    <div>
                      <dt>À préparer</dt>
                      <dd>{p.a_preparer}</dd>
                    </div>
                    <div>
                      <dt>À lui demander</dt>
                      <dd>{p.question}</dd>
                    </div>
                  </dl>
                </div>
              ))}
              <p className="ck-note">{conclusion.limite} Écrit par une IA&nbsp;: des pistes à discuter, pas une promesse.</p>
            </div>
          )}
        </Travail>
        <p className="ck-note">
          Compass travaille sur les postes de la démo. Il ne reçoit que le poste et le souhait, jamais le nom ni l’étoile.
        </p>
      </div>
    </section>
  )
}
