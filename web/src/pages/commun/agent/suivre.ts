import { useEffect, useRef, useState } from "react"

export type Etape = { intention: string | null; groupe: string; action: string; colonnes: string[]; lignes: string[][] }
export type Ligne<C> = ({ type: "etape" } & Etape) | ({ type: "conclusion" } & C) | { type: "erreur"; error: string }

const PANNE = "Le travail de l’agent s’est interrompu. Vérifiez votre connexion, puis relancez."

// Le serveur envoie une ligne JSON par étape. Une ligne peut arriver coupée en deux.
export async function suivre<C>(chemin: string, demande: object, arret: AbortSignal, recevoir: (l: Ligne<C>) => void) {
  let res: Response
  try {
    res = await fetch(chemin, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(demande),
      signal: AbortSignal.any([arret, AbortSignal.timeout(65000)]),
    })
  } catch {
    throw new Error(PANNE)
  }
  if (!res.ok || !res.body) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? PANNE)
  const lecteur = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let reste = ""
  let finie = false
  const traiter = (texte: string) => {
    if (!texte.trim()) return
    const ligne = JSON.parse(texte) as Ligne<C>
    if (ligne.type === "erreur") throw new Error(ligne.error)
    finie = ligne.type === "conclusion"
    recevoir(ligne)
  }
  for (;;) {
    const lu = await lecteur.read().catch(() => null)
    if (!lu) throw new Error(PANNE)
    const morceaux = (reste + (lu.value ?? "")).split("\n")
    reste = morceaux.pop() ?? ""
    morceaux.forEach(traiter)
    if (lu.done) break
  }
  if (!finie) throw new Error(PANNE)
}

// Un agent au travail : ses étapes, sa conclusion, et l'arrêt si l'on quitte la page.
export function useAgent<C>(chemin: string) {
  const [etapes, setEtapes] = useState<Etape[]>([])
  const [conclusion, setConclusion] = useState<C>()
  const [erreur, setErreur] = useState("")
  const [enCours, setEnCours] = useState(false)
  const arret = useRef<AbortController>(undefined)
  useEffect(() => () => arret.current?.abort(), [])

  function effacer() {
    arret.current?.abort()
    setEtapes([])
    setConclusion(undefined)
    setErreur("")
    setEnCours(false)
  }
  async function lancer(demande: object) {
    effacer()
    const a = new AbortController()
    arret.current = a
    setEnCours(true)
    try {
      await suivre<C>(chemin, demande, a.signal, (l) => {
        if (a.signal.aborted) return
        if (l.type === "etape") setEtapes((t) => [...t, l])
        else if (l.type === "conclusion") setConclusion(l)
      })
    } catch (err) {
      if (!a.signal.aborted) setErreur((err as Error).message)
    }
    if (!a.signal.aborted) setEnCours(false)
  }
  return { etapes, conclusion, erreur, enCours, lancer, effacer }
}
