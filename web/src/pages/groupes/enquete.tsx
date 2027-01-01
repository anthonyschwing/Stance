import { useEffect, useRef, useState } from "react"
import { Arrivee } from "@/pages/accueil/agents"
import { pourcent } from "@/pages/accueil/format"
import { lireImporte } from "@/pages/commun/importe"
import { type Conclusion, enqueter, type Etape } from "./enqueter"
import type { Groupe } from "./groupes"

function LigneEtape({ e }: { e: Etape }) {
  const conditions = e.lignes.some((l) => l.sans !== undefined)
  return (
    <li>
      <p className="eq-intention">{e.intention ?? e.action}</p>
      <details>
        <summary>Voir le calcul</summary>
        <p>
          {e.groupe}. {e.action}.
        </p>
        <table className="eq-table">
          <thead>
            <tr>
              <th scope="col">{conditions ? "Condition" : "Groupe"}</th>
              <th scope="col">{conditions ? "Départs avec" : "Départs"}</th>
              {conditions && <th scope="col">Sans</th>}
            </tr>
          </thead>
          <tbody>
            {e.lignes.map((l) => (
              <tr key={l.valeur}>
                <th scope="row">{l.valeur.replace(/'/g, "’")}</th>
                <td>{pourcent(l.part)}</td>
                {conditions && <td>{pourcent(l.sans ?? 0)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </li>
  )
}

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

// L'agent au travail : ses étapes s'affichent au fur et à mesure, puis son compte rendu.
export function Enquete({ groupe, groupes, titre, texte }: { groupe?: string; groupes?: Groupe[]; titre: string; texte: string }) {
  const [etapes, setEtapes] = useState<Etape[]>([])
  const [conclusion, setConclusion] = useState<Conclusion>()
  const [erreur, setErreur] = useState("")
  const [enCours, setEnCours] = useState(false)
  const arret = useRef<AbortController>(undefined)
  useEffect(() => {
    // La section n'existe qu'une fois les groupes chargés : le navigateur ne peut pas y aller seul.
    if (location.hash === "#enquete") document.getElementById("enquete")?.scrollIntoView()
    return () => arret.current?.abort()
  }, [])
  const importe = lireImporte()

  async function lancer() {
    arret.current = new AbortController()
    setEtapes([])
    setConclusion(undefined)
    setErreur("")
    setEnCours(true)
    try {
      await enqueter(groupe, arret.current.signal, (l) => {
        if (l.type === "etape") setEtapes((t) => [...t, l])
        else if (l.type === "conclusion") setConclusion(l)
      })
    } catch (err) {
      if (!arret.current.signal.aborted) setErreur((err as Error).message)
    }
    setEnCours(false)
  }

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
        {importe ? (
          <p>Sentinelle n’enquête que sur la démo. Votre fichier reste sur votre appareil&nbsp;: elle ne peut pas le lire.</p>
        ) : (
          <>
            {!enCours && (
              <button type="button" className={conclusion ? "ac-bouton ac-bouton-contour" : "ac-bouton"} onClick={lancer}>
                {conclusion || erreur ? "Relancer l’enquête" : "Lancer l’enquête"}
              </button>
            )}
            <div aria-live="polite">
              {etapes.length > 0 && (
                <ol className="eq-etapes">
                  {etapes.map((e, i) => (
                    <LigneEtape key={i} e={e} />
                  ))}
                </ol>
              )}
              {enCours && <p className="eq-attente">{etapes.length ? "Sentinelle réfléchit à la suite…" : "Sentinelle commence son enquête…"}</p>}
              {conclusion && <CompteRendu c={conclusion} groupes={groupes} />}
              {erreur && <p className="eq-attente">{erreur}</p>}
            </div>
            {!etapes.length && !enCours && !erreur && (
              <p className="ck-note">Environ 20 secondes. Elle ne reçoit que des totaux de groupes d’au moins 20 personnes.</p>
            )}
          </>
        )}
      </div>
    </section>
  )
}
