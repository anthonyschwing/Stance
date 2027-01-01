import { type FormEvent, useCallback, useEffect, useRef, useState } from "react"
import { Agent, useRegards } from "@/pages/accueil/agents"
import type { Etape } from "@/pages/commun/agent/suivre"
import { lireImporte, oublierImporte } from "@/pages/commun/importe"
import "@/pages/commun/agent/agent.css"
import "./chat.css"
import { type DemandeTableau, demander, type Reponse, type Source, SYNTHESE, type VueTableau } from "./donnees"
import { Document } from "./document"
import { Tableau } from "./tableau"

const MAX = 300
const MEMOIRE = "stance-conversation"
const ANCRE = "#demander"
const ANCRE_SYNTHESE = "#synthese"
const ANCRES = [ANCRE, ANCRE_SYNTHESE]
const SUGGESTIONS = [
  "Fais-moi un point sur les commerciaux pour le comité de direction.",
  "Quelle équipe perd le plus de monde, et pourquoi ?",
  "Un salarié veut moins voyager. Que prévoit notre accord ?",
]

type Echange = { id: number; question: string; etapes: Etape[]; reponse?: Reponse; erreur?: string }
type Memoire = { ouvert: boolean; grand: boolean; echanges: Echange[]; tableau: DemandeTableau | null }

const composer = (t: string) => t.replace(/ ([?!:;%])/g, "\u00a0$1")

// La conversation suit le visiteur d'une page à l'autre, jusqu'à la fermeture de l'onglet.
function relire(): Memoire {
  const vide = { ouvert: false, grand: false, echanges: [], tableau: null }
  // Ask Stance ne connaît que la démo : avec le fichier d'un visiteur, rien ne s'ouvre tout seul.
  if (lireImporte()) return vide
  try {
    const m = JSON.parse(sessionStorage.getItem(MEMOIRE) ?? "")
    // Une question restée sans réponse au changement de page n'en aura plus.
    if (Array.isArray(m.echanges)) return { ouvert: !!m.ouvert, grand: false, echanges: m.echanges.filter((e: Echange) => e.reponse), tableau: m.tableau ?? null }
  } catch {
    // Mémoire absente, illisible ou interdite : la conversation part de zéro.
  }
  return vide
}

export function Chat() {
  const [depart] = useState(relire)
  const importe = lireImporte()
  const synthese = location.hash === ANCRE_SYNTHESE && !importe
  const [ouvert, setOuvert] = useState(depart.ouvert || ANCRES.includes(location.hash))
  const [grand, setGrand] = useState(synthese)
  const [echanges, setEchanges] = useState(depart.echanges)
  const [tableau, setTableau] = useState(synthese ? SYNTHESE : depart.tableau)
  const [source, setSource] = useState<string | null>(null)
  const [lecture, setLecture] = useState<VueTableau | null>(null)
  const [question, setQuestion] = useState("")
  const demande = useRef<AbortController | null>(null)
  const clic = useRef(false)
  const champ = useRef<HTMLInputElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  const dernier = useRef<HTMLLIElement>(null)
  const note = useRef<HTMLDivElement>(null)
  const zone = useRef<HTMLDivElement>(null)
  const occupe = echanges.some((e) => !e.reponse && !e.erreur)
  const enGrand = ouvert && grand && !importe

  useRegards(zone)
  useEffect(() => () => demande.current?.abort(), [])
  useEffect(() => {
    if (importe) return
    try {
      sessionStorage.setItem(MEMOIRE, JSON.stringify({ ouvert, echanges: echanges.slice(-20), tableau }))
    } catch {
      // Sans mémoire, la conversation marche quand même sur cette page.
    }
  }, [ouvert, echanges, tableau, importe])
  // La dernière question remonte en haut du fil : sa réponse se lit depuis le début.
  const nombre = echanges.length
  useEffect(() => {
    if (ouvert) dernier.current?.scrollIntoView({ block: "start" })
  }, [ouvert, nombre, occupe])
  // Sur un petit écran, la note est au-dessus du tableau : y remonter ferait perdre la barre cliquée.
  useEffect(() => {
    if (matchMedia("(min-width: 901px)").matches) note.current?.scrollIntoView({ block: "nearest" })
  }, [lecture])
  // En grand, la page derrière ne se lit plus et ne défile plus.
  useEffect(() => {
    if (!enGrand) return
    const autres = [...(zone.current?.parentElement?.children ?? [])].filter((e) => e !== zone.current)
    autres.forEach((e) => e.setAttribute("inert", ""))
    document.documentElement.classList.add("ch-bloque")
    return () => {
      autres.forEach((e) => e.removeAttribute("inert"))
      document.documentElement.classList.remove("ch-bloque")
    }
  }, [enGrand])

  const montrer = useCallback((t: DemandeTableau) => {
    clic.current = false
    setLecture(null)
    setSource(null)
    setTableau(t)
    setGrand(true)
  }, [])
  const ouvrir = useCallback(() => {
    setOuvert(true)
    requestAnimationFrame(() => champ.current?.focus())
  }, [])
  useEffect(() => {
    const suivre = () => {
      if (!ANCRES.includes(location.hash)) return
      if (location.hash === ANCRE_SYNTHESE && !lireImporte()) montrer(SYNTHESE)
      ouvrir()
    }
    window.addEventListener("hashchange", suivre)
    return () => window.removeEventListener("hashchange", suivre)
  }, [montrer, ouvrir])

  // L'adresse redevient simple : un deuxième clic sur le même bouton marche encore.
  const nettoyerAdresse = () => ANCRES.includes(location.hash) && history.replaceState(history.state, "", location.pathname + location.search)
  function reduire() {
    setGrand(false)
    nettoyerAdresse()
    requestAnimationFrame(() => champ.current?.focus())
  }
  function fermer() {
    setOuvert(false)
    setGrand(false)
    nettoyerAdresse()
    requestAnimationFrame(() => bouton.current?.focus())
  }
  function effacer() {
    demande.current?.abort()
    setEchanges([])
    setTableau(null)
    setSource(null)
    setLecture(null)
    setGrand(false)
    champ.current?.focus()
  }
  function ouvrirSource(s: Source) {
    setSource(s.cle)
    setGrand(true)
  }
  function fermerSource() {
    setSource(null)
    if (!tableau) setGrand(false)
  }
  async function poser(q: string) {
    const texte = q.trim()
    if (!texte || occupe) return
    const arret = new AbortController()
    demande.current = arret
    const id = Date.now()
    const precedents = echanges.filter((e) => e.reponse).slice(-4).map((e) => ({ question: e.question, reponse: e.reponse?.reponse ?? "" }))
    const completer = (suite: (e: Echange) => Partial<Echange>) => {
      if (!arret.signal.aborted) setEchanges((l) => l.map((e) => (e.id === id ? { ...e, ...suite(e) } : e)))
    }
    setQuestion("")
    setLecture(null)
    setEchanges((l) => [...l, { id, question: texte, etapes: [] }])
    champ.current?.focus()
    try {
      const reponse = await demander({ question: texte, echanges: precedents, tableau }, arret.signal, (e) =>
        completer((x) => ({ etapes: [...x.etapes, e] })),
      )
      if (arret.signal.aborted) return
      completer(() => ({ reponse }))
      if (reponse.tableau) montrer(reponse.tableau)
    } catch (err) {
      completer(() => ({ erreur: (err as Error).message }))
    }
  }
  const envoyer = (e: FormEvent) => {
    e.preventDefault()
    poser(question)
  }

  return <div ref={zone}>{ouvert ? fenetre() : lanceur()}</div>

  function lanceur() {
    return (
      <button ref={bouton} id="demander" type="button" className="ch-ouvrir" onClick={ouvrir}>
        <Agent nom="ask" />
        <span>Ask Stance</span>
      </button>
    )
  }
  function fenetre() {
    return (
      <section
        id="demander"
        className={`ch-fenetre${enGrand ? " ch-grande" : ""}`}
        role="dialog"
        aria-modal={enGrand || undefined}
        aria-labelledby="ch-titre"
        onKeyDown={(e) => e.key === "Escape" && (enGrand ? reduire() : fermer())}
      >
        <header>
          <Agent nom="ask" />
          <h2 id="ch-titre">Ask Stance</h2>
          {!importe && (echanges.length > 0 || tableau) && !enGrand && (
            <button type="button" className="ch-lien" onClick={effacer}>
              Effacer
            </button>
          )}
          {!importe && (enGrand || tableau) && (
            <button type="button" className="ch-lien" onClick={() => (enGrand ? reduire() : setGrand(true))}>
              {enGrand ? "Réduire" : "Agrandir"}
            </button>
          )}
          <button type="button" className="ch-lien" onClick={fermer}>
            Fermer
          </button>
        </header>
        {importe ? <AutreFichier nom={importe.nom} /> : <div className={`ch-corps${echanges.length ? "" : " ch-vide"}`}>{conversation()}{enGrand && panneau()}</div>}
      </section>
    )
  }
  function panneau() {
    return (
      <div className="ch-panneau" tabIndex={0} role="region" aria-label={source ? "Document" : "Tableau de bord"}>
        {source ? (
          <Document cle={source} fermer={fermerSource} retour={tableau ? "Revenir au tableau de bord" : "Fermer le document"} />
        ) : (
          tableau && (
            <Tableau
              demande={tableau}
              changer={(t) => {
                clic.current = true
                setTableau(t)
              }}
              surLecture={(v) => clic.current && setLecture(v)}
            />
          )
        )}
      </div>
    )
  }
  function conversation() {
    return (
      <div className="ch-conversation">
        <div className="ch-fil" tabIndex={0} role="log" aria-label="Discussion" aria-busy={occupe}>
          {echanges.length === 0 && (
            <div className="ch-accueil">
              <p>
                {enGrand
                  ? "Voici la synthèse. Dites-moi ce que vous voulez changer, ou posez-moi une question."
                  : "Posez une question sur les départs ou sur les règles de l’entreprise. Je peux aussi construire un tableau de bord."}
              </p>
              <Suggestions liste={SUGGESTIONS} poser={poser} />
            </div>
          )}
          <ul>
            {echanges.map((e, i) => (
              <li key={e.id} ref={i === echanges.length - 1 ? dernier : undefined}>
                <p className="ch-question">{composer(e.question)}</p>
                {e.reponse ? (
                  <Texte reponse={e.reponse} etapes={e.etapes} ouvrirSource={ouvrirSource} montrer={montrer} />
                ) : (
                  <p>{e.erreur ?? e.etapes.at(-1)?.intention ?? "Ask Stance réfléchit…"}</p>
                )}
              </li>
            ))}
          </ul>
          {lecture && enGrand && (
            <div ref={note} className="ch-reponse ch-note">
              {lecture.total && (
                <p className="ch-principale">
                  {lecture.nom}&nbsp;: {lecture.total.departs.toLocaleString("fr-FR")} départs sur {lecture.total.effectif.toLocaleString("fr-FR")} salariés.
                </p>
              )}
              <p>{lecture.lecture}</p>
            </div>
          )}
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
            placeholder={enGrand && tableau ? "Ajoute les déplacements" : echanges.some((e) => e.reponse) ? "Et en R&D ?" : "Votre question"}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button type="submit" className="ac-bouton" aria-disabled={occupe}>
            Envoyer
          </button>
          <p id="ch-avis">Envoyé à Claude, d’Anthropic. N’écrivez aucune donnée personnelle.</p>
        </form>
      </div>
    )
  }
}

// Le fichier d'un visiteur ne quitte pas son navigateur : Ask Stance, qui répond depuis le serveur, ne peut pas le lire.
// Le laisser répondre ici donnerait les chiffres de la démo pour ceux du visiteur.
function AutreFichier({ nom }: { nom: string }) {
  return (
    <div className="ch-fil ch-autre">
      <p className="ch-principale">Je ne peux pas lire votre fichier.</p>
      <p>
        <b>{nom}</b> reste dans votre navigateur. Moi, je réponds depuis un serveur, et seulement sur l’entreprise fictive
        de la démo.
      </p>
      <p>Pour me poser une question, revenez à la démo. Votre fichier sera alors oublié.</p>
      <button
        type="button"
        className="ac-bouton"
        onClick={() => {
          oublierImporte()
          location.assign("/dashboard#demander")
          location.reload()
        }}
      >
        Revenir à la démo
      </button>
    </div>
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

function Texte({ reponse: r, etapes, ouvrirSource, montrer }: { reponse: Reponse; etapes: Etape[]; ouvrirSource: (s: Source) => void; montrer: (t: DemandeTableau) => void }) {
  const { tableau } = r
  return (
    <div className="ch-reponse">
      <p className="ch-principale">{composer(r.reponse)}</p>
      {r.complement && <p>{composer(r.complement)}</p>}
      {r.sources.map((s) => (
        <p key={s.cle}>
          <button type="button" className="ch-lien" onClick={() => ouvrirSource(s)}>
            {s.document}, {s.article.split(".")[0].toLowerCase()}
          </button>
        </p>
      ))}
      {tableau && (
        <p>
          <button type="button" className="ch-lien" onClick={() => montrer(tableau)}>
            Ouvrir ce tableau de bord
          </button>
        </p>
      )}
      {r.prudence && <p className="ch-prudence">{composer(r.prudence)}</p>}
      {etapes.length > 0 && <Travail etapes={etapes} />}
    </div>
  )
}

// Ce que l'agent a fait pour répondre : chaque étape, avec ce qu'il a lu.
function Travail({ etapes }: { etapes: Etape[] }) {
  return (
    <details>
      <summary>Voir comment j’ai trouvé</summary>
      {etapes.map((e, i) => (
        <div key={i} className="ch-etape">
          <p>{e.intention ?? `${e.action}.`}</p>
          <table>
            <caption>{composer(`${e.groupe}. ${e.action}.`)}</caption>
            <thead>
              <tr>
                {e.colonnes.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {e.lignes.map(([tete, ...suite]) => (
                <tr key={tete}>
                  <th scope="row">{tete}</th>
                  {suite.map((v, k) => (
                    <td key={k}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </details>
  )
}
