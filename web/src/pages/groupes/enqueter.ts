export type Etape = {
  type: "etape"
  intention: string | null
  action: string
  groupe: string
  lignes: { valeur: string; effectif: number; part: number; sans?: number }[]
}
export type Conclusion = {
  type: "conclusion"
  constat: string
  hypothese: string
  verification: string
  piste: string
  question: string
  limite: string
  groupe: string | null
  calculs: number
}
type Ligne = Etape | Conclusion | { type: "erreur"; error: string }

const PANNE = "L’enquête s’est interrompue. Vérifiez votre connexion, puis relancez-la."

// Le serveur envoie une ligne JSON par étape. Une ligne peut arriver coupée en deux.
export async function enqueter(groupe: string | undefined, arret: AbortSignal, recevoir: (l: Ligne) => void) {
  let res: Response
  try {
    res = await fetch("/api/v2/enqueter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupe }),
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
    const ligne = JSON.parse(texte) as Ligne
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
