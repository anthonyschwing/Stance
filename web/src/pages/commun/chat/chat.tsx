import { type FormEvent, useEffect, useRef, useState } from "react"
import { type Calcul, demander, type Reponse } from "./donnees"

const MAX = 300
const MEMOIRE = "stance-discussion"
const ANCRE = "#demander"
const SUGGESTIONS = [
  "Quelle équipe perd le plus de monde, et pourquoi ?",
  "Les heures supplémentaires jouent-elles un rôle chez les commerciaux ?",
  "Combien de salariés sont en risque critique ?",
]

type Echange = { id: number; question: string; reponse?: Reponse; erreur?: string }
type Memoire = { ouvert: boolean; echanges: Echange[] }

const composer = (t: string) => t.replace(/ ([?!:;%])/g, "\u00a0$1")
const nombre = (n: number) => n.toLocaleString("fr-FR")
const comprise = (e: Echange) => e.reponse?.faisable === true

// La discussion suit le visiteur d'une page à l'autre, jusqu'à la fermeture de l'onglet.
function relire(): Memoire {
  try {
    const m = JSON.parse(sessionStorage.getItem(MEMOIRE) ?? "")
    // Une question restée sans réponse au changement de page n'en aura plus.
    if (Array.isArray(m.echanges)) return { ouvert: !!m.ouvert, echanges: m.echanges.filter((e: Echange) => e.reponse) }
  } catch {
    // Mémoire absente, illisible ou interdite : la discussion part de zéro.
  }
  return { ouvert: false, echanges: [] }
}

export function Chat() {
  const [depart] = useState(relire)
  const [ouvert, setOuvert] = useState(depart.ouvert || location.hash === ANCRE)
  const [echanges, setEchanges] = useState(depart.echanges)
  const [question, setQuestion] = useState("")
  const demande = useRef<AbortController | null>(null)
  const champ = useRef<HTMLInputElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  const dernier = useRef<HTMLLIElement>(null)
  const occupe = echanges.some((e) => !e.reponse && !e.erreur)

  useEffect(() => () => demande.current?.abort(), [])
  useEffect(() => {
    try {
      sessionStorage.setItem(MEMOIRE, JSON.stringify({ ouvert, echanges: echanges.slice(-20) }))
    } catch {
      // Sans mémoire, la discussion marche quand même sur cette page.
    }
  }, [ouvert, echanges])
  // La dernière question remonte en haut du fil : sa réponse se lit depuis le début.
  useEffect(() => {
    if (ouvert) dernier.current?.scrollIntoView({ block: "start" })
  }, [ouvert, echanges])
  useEffect(() => {
    const suivre = () => location.hash === ANCRE && ouvrir()
    window.addEventListener("hashchange", suivre)
    return () => window.removeEventListener("hashchange", suivre)
  }, [])

  function ouvrir() {
    setOuvert(true)
    requestAnimationFrame(() => champ.current?.focus())
  }
  function fermer() {
    setOuvert(false)
    if (location.hash === ANCRE) history.replaceState(history.state, "", location.pathname + location.search)
    requestAnimationFrame(() => bouton.current?.focus())
  }
  function effacer() {
    demande.current?.abort()
    setEchanges([])
    champ.current?.focus()
  }
  async function poser(q: string) {
    const texte = q.trim()
    if (!texte || occupe) return
    const arret = new AbortController()
    demande.current = arret
    const id = Date.now()
    const precedentes = echanges.filter(comprise).slice(-3).map((e) => e.question)
    const completer = (suite: Partial<Echange>) => {
      if (!arret.signal.aborted) setEchanges((l) => l.map((e) => (e.id === id ? { ...e, ...suite } : e)))
    }
    setQuestion("")
    setEchanges((l) => [...l, { id, question: texte }])
    champ.current?.focus()
    try {
      completer({ reponse: await demander(texte, precedentes, arret.signal) })
    } catch (err) {
      completer({ erreur: (err as Error).message })
    }
  }
  const envoyer = (e: FormEvent) => {
    e.preventDefault()
    poser(question)
  }

  if (!ouvert) {
    return (
      <button ref={bouton} type="button" className="ac-bouton ch-ouvrir" onClick={ouvrir}>
        Demander à Stance
      </button>
    )
  }
  return (
    <section
      className="ch-fenetre"
      role="dialog"
      aria-labelledby="ch-titre"
      onKeyDown={(e) => e.key === "Escape" && fermer()}
    >
      <header>
        <h2 id="ch-titre">Demander à Stance</h2>
        {echanges.length > 0 && (
          <button type="button" className="ch-lien" onClick={effacer}>
            Effacer
          </button>
        )}
        <button type="button" className="ch-lien" onClick={fermer}>
          Fermer
        </button>
      </header>
      <div className="ch-fil" tabIndex={0} role="log" aria-label="Discussion" aria-busy={occupe}>
        {echanges.length === 0 && (
          <div className="ch-accueil">
            <p>
              Posez une question sur les départs ou les niveaux de risque. Stance fait le calcul sur les 1&nbsp;470 fiches
              du fichier, puis Claude rédige la réponse.
            </p>
            <Suggestions liste={SUGGESTIONS} poser={poser} />
          </div>
        )}
        <ul>
          {echanges.map((e, i) => (
            <li key={e.id} ref={i === echanges.length - 1 ? dernier : undefined}>
              <p className="ch-question">{composer(e.question)}</p>
              {e.reponse ? <Texte reponse={e.reponse} /> : <p>{e.erreur ?? "Stance fait le calcul…"}</p>}
              {i === echanges.length - 1 && e.reponse?.faisable === false && (
                <Suggestions liste={SUGGESTIONS} poser={poser} />
              )}
            </li>
          ))}
        </ul>
      </div>
      <form onSubmit={envoyer}>
        <input
          ref={champ}
          aria-label="Votre question"
          aria-describedby="ch-avis"
          type="text"
          autoComplete="off"
          maxLength={MAX}
          value={question}
          placeholder={echanges.some(comprise) ? "Et en R&D ?" : "Votre question"}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type="submit" className="ac-bouton" aria-disabled={occupe}>
          Envoyer
        </button>
        <p id="ch-avis">Envoyé à Claude, d’Anthropic. N’écrivez aucune donnée personnelle.</p>
      </form>
    </section>
  )
}

function Suggestions({ liste, poser }: { liste: string[]; poser: (q: string) => void }) {
  return (
    <ul className="ch-suggestions">
      {liste.map((s) => (
        <li key={s}>
          <button type="button" onClick={() => poser(s)}>
            {composer(s)}
          </button>
        </li>
      ))}
    </ul>
  )
}

function Texte({ reponse: r }: { reponse: Reponse }) {
  if (!r.faisable) return <p>{composer(r.message)}</p>
  return (
    <div className="ch-reponse">
      <p className="ch-principale">{composer(r.reponse)}</p>
      {r.raisons.map((x) => (
        <p key={x.titre}>
          <b>{composer(x.titre)}.</b> {composer(x.texte)}
        </p>
      ))}
      {r.a_envisager && (
        <p>
          <b>Piste possible.</b> {composer(r.a_envisager)}
        </p>
      )}
      <p className="ch-prudence">{composer(r.prudence)}</p>
      <Chiffres calcul={r.calcul} />
    </div>
  )
}

function Chiffres({ calcul }: { calcul: Calcul }) {
  const departs = calcul.mesure === "départs"
  const compte = calcul.lignes.some((l) => l.nombre !== null)
  return (
    <details>
      <summary>Voir les chiffres utilisés</summary>
      {calcul.groupe && <p>{composer(calcul.groupe)}</p>}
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
      <p>{departs ? "" : "Salariés présents seulement. "}Source&nbsp;: IBM HR Analytics, données fictives.</p>
    </details>
  )
}
