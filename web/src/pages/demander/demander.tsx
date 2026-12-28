import { type FormEvent, useEffect, useRef, useState } from "react"
import { PiedDePage } from "@/pages/accueil/elements"
import { Entete } from "@/pages/commun/entete"
import { type Calcul, demander, type Reponse } from "./donnees"

const MAX = 300
const SUGGESTIONS = [
  "Quelle équipe perd le plus de monde, et pourquoi ?",
  "Les heures supplémentaires jouent-elles un rôle chez les commerciaux ?",
  "Les déplacements jouent-ils un rôle en R&D ?",
  "Combien de salariés sont en risque critique ?",
]

const composer = (t: string) => t.replace(/ ([?!:;%])/g, "\u00a0$1")
const nombre = (n: number) => n.toLocaleString("fr-FR")

type Etat =
  | { etape: "accueil" }
  | { etape: "attente"; question: string }
  | { etape: "reponse"; question: string; reponse: Reponse }
  | { etape: "erreur"; question: string; message: string }

export function Demander() {
  const [question, setQuestion] = useState("")
  const [etat, setEtat] = useState<Etat>({ etape: "accueil" })
  const demande = useRef<AbortController | null>(null)
  const resultat = useRef<HTMLHeadingElement>(null)
  useEffect(() => () => demande.current?.abort(), [])
  // Le clavier et le lecteur d'écran partent de la réponse.
  useEffect(() => {
    if (etat.etape === "reponse" || etat.etape === "erreur") resultat.current?.focus()
  }, [etat])

  async function poser(q: string) {
    const texte = q.trim()
    if (!texte || etat.etape === "attente") return
    const arret = new AbortController()
    demande.current = arret
    setQuestion(texte)
    setEtat({ etape: "attente", question: texte })
    try {
      const reponse = await demander(texte, arret.signal)
      setEtat({ etape: "reponse", question: texte, reponse })
    } catch (err) {
      if (arret.signal.aborted) return
      setEtat({ etape: "erreur", question: texte, message: (err as Error).message })
    }
  }
  const envoyer = (e: FormEvent) => {
    e.preventDefault()
    poser(question)
  }
  const occupe = etat.etape === "attente"

  return (
    <>
      <Entete page="demander" />
      <main id="contenu" tabIndex={-1}>
        <section className="ac-aplat-lavande ck-ouverture">
          <div className="ac-cadre">
            <h1>Posez votre question.</h1>
            <form className="dm-question" onSubmit={envoyer}>
              <input
                aria-label="Votre question"
                aria-describedby="dm-avis"
                type="text"
                maxLength={MAX}
                value={question}
                placeholder="Où les départs sont-ils les plus fréquents ?"
                onChange={(e) => setQuestion(e.target.value)}
              />
              <button type="submit" className="ac-bouton" aria-disabled={occupe}>
                Demander
              </button>
            </form>
            <p id="dm-avis" className="dm-avis">
              Votre question est envoyée à Claude, d’Anthropic. N’écrivez aucun nom ni donnée personnelle.
            </p>
          </div>
        </section>
        <section className="ck-section">
          <div className="ac-cadre dm-colonnes">
            <div className="dm-resultat" aria-busy={occupe}>
              <p role="status" className={occupe ? "dm-attente" : "dm-muet"}>
                {occupe ? "Stance fait le calcul, puis rédige la réponse…" : ""}
              </p>
              {etat.etape === "accueil" && <Methode />}
              {etat.etape === "erreur" && (
                <>
                  <h2 ref={resultat} tabIndex={-1}>
                    Pas de réponse cette fois.
                  </h2>
                  <p>{etat.message}</p>
                </>
              )}
              {etat.etape === "reponse" && (
                <>
                  <p className="dm-rappel">{composer(etat.question)}</p>
                  {etat.reponse.faisable ? (
                    <>
                      <h2 ref={resultat} tabIndex={-1}>
                        {composer(etat.reponse.reponse)}
                      </h2>
                      <dl className="dm-raisons">
                        {etat.reponse.raisons.map((r) => (
                          <div key={r.titre}>
                            <dt>{composer(r.titre)}</dt>
                            <dd>{composer(r.texte)}</dd>
                          </div>
                        ))}
                      </dl>
                      {etat.reponse.a_envisager && (
                        <div className="dm-piste">
                          <h3>Piste possible</h3>
                          <p>{composer(etat.reponse.a_envisager)}</p>
                        </div>
                      )}
                      <Tableau calcul={etat.reponse.calcul} />
                      <p className="ck-note">
                        {composer(etat.reponse.prudence)} Réponse rédigée par Claude à partir de ces chiffres. Source :
                        IBM HR Analytics, données fictives.
                      </p>
                    </>
                  ) : (
                    <>
                      <h2 ref={resultat} tabIndex={-1}>
                        Je ne peux pas répondre à cette question.
                      </h2>
                      <p>{composer(etat.reponse.message)}</p>
                    </>
                  )}
                </>
              )}
            </div>
            <div className="dm-suggestions">
              <h2>{etat.etape === "accueil" ? "Pour commencer" : "Autres questions possibles"}</h2>
              <ul>
                {SUGGESTIONS.filter((s) => etat.etape !== "reponse" || s !== etat.question).map((s) => (
                  <li key={s}>
                    <button type="button" aria-disabled={occupe} onClick={() => poser(s)}>
                      {composer(s)}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="ck-note">
                Stance ne répond pas sur les salaires, les régions ou l’avenir : ces données n’existent pas ici.
              </p>
            </div>
          </div>
        </section>
      </main>
      <PiedDePage />
    </>
  )
}

function Methode() {
  return (
    <>
      <h2>D’où viennent les réponses</h2>
      <p>Claude traduit votre question en calcul. Stance fait ce calcul sur les 1&nbsp;470 fiches du fichier.</p>
      <p>
        Claude rédige ensuite la réponse, et Stance vérifie que chaque nombre écrit vient bien du calcul. Le tableau des
        chiffres utilisés s’affiche avec la réponse.
      </p>
    </>
  )
}

function Tableau({ calcul }: { calcul: Calcul }) {
  const departs = calcul.mesure === "départs"
  const compte = calcul.lignes.some((l) => l.nombre !== null)
  return (
    <div className="dm-calcul">
      <h3>Les chiffres utilisés</h3>
      {calcul.groupe && <p>{composer(calcul.groupe)}.</p>}
      <table>
        <thead>
          <tr>
            <th scope="col">{calcul.champ ?? "Groupe"}</th>
            <th scope="col">Salariés</th>
            {compte && <th scope="col">{departs ? "Départs" : "Concernés"}</th>}
            <th scope="col">{departs ? "Taux" : "Part"}</th>
          </tr>
        </thead>
        <tbody>
          {calcul.lignes.map((l) => (
            <tr key={l.valeur}>
              <th scope="row">{l.valeur}</th>
              <td>{nombre(l.effectif)}</td>
              {compte && <td>{nombre(l.nombre ?? 0)}</td>}
              <td>
                <b>{(l.part ?? 0).toLocaleString("fr-FR", { minimumFractionDigits: 1 })}&nbsp;%</b>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!departs && <p className="ck-note">Salariés présents seulement.</p>}
    </div>
  )
}
