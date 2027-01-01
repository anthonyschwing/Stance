import { useEffect } from "react"
import { Arrivee } from "@/pages/accueil/agents"
import { useAgent } from "@/pages/commun/agent/suivre"
import { Travail } from "@/pages/commun/agent/travail"
import { lireImporte } from "@/pages/commun/importe"
import type { Groupe } from "./groupes"

type Conclusion = { constat: string; hypothese: string; verification: string; piste: string; question: string; limite: string; groupe: string | null }

function CompteRendu({ c, groupes }: { c: Conclusion; groupes?: Groupe[] }) {
  const vise = groupes?.find((g) => g.cle === c.groupe)
  return (
    <div className="eq-rendu">
      <h3>{c.constat}</h3>
      <dl>
        <div>
          <dt>Son hypothèse</dt>
          <dd>{c.hypothese}</dd>
        </div>
        <div>
          <dt>Ce qu’elle a vérifié</dt>
          <dd>{c.verification}</dd>
        </div>
        <div>
          <dt>Une piste</dt>
          <dd>{c.piste}</dd>
        </div>
        <div>
          <dt>À demander à l’équipe</dt>
          <dd>{c.question}</dd>
        </div>
      </dl>
      <p className="ck-note">{c.limite} Écrit par une IA, à relire avant d’agir.</p>
      {vise && (
        <a className="ac-bouton" href={`/groupes/${vise.cle}`}>
          Ouvrir {vise.service}, {vise.tranche}
        </a>
      )}
    </div>
  )
}

export function Enquete({ groupe, groupes, titre, texte }: { groupe?: string; groupes?: Groupe[]; titre: string; texte: string }) {
  const { etapes, conclusion, erreur, enCours, lancer } = useAgent<Conclusion>("/api/v2/enqueter")
  useEffect(() => {
    // La section n'existe qu'une fois les groupes chargés : le navigateur ne peut pas y aller seul.
    if (location.hash === "#enquete") document.getElementById("enquete")?.scrollIntoView()
  }, [])
  return (
    <section id="enquete" className="ck-section ac-aplat-clair" aria-labelledby="enquete-titre">
      <div className="ac-cadre">
        <div className="ck-intervient">
          <Arrivee nom="sentinelle" />
          <div>
            <h2 id="enquete-titre">{titre}</h2>
            <p>{texte}</p>
          </div>
        </div>
        {lireImporte() ? (
          <p>Sentinelle n’enquête que sur la démo. Votre fichier reste sur votre appareil&nbsp;: elle ne peut pas le lire.</p>
        ) : (
          <>
            {!enCours && (
              <button type="button" className={conclusion ? "ac-bouton ac-bouton-contour" : "ac-bouton"} onClick={() => lancer({ groupe })}>
                {conclusion || erreur ? "Relancer l’enquête" : "Lancer l’enquête"}
              </button>
            )}
            <Travail nom="Sentinelle" etapes={etapes} enCours={enCours} erreur={erreur}>
              {conclusion && <CompteRendu c={conclusion} groupes={groupes} />}
            </Travail>
            {!etapes.length && !enCours && !erreur && (
              <p className="ck-note">Une dizaine de secondes. Elle ne reçoit que des totaux de groupes d’au moins 20 personnes.</p>
            )}
          </>
        )}
      </div>
    </section>
  )
}
