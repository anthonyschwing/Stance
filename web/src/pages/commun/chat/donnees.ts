export type Calcul = {
  mesure: string
  groupe: string | null
  champ: string | null
  lignes: { valeur: string; effectif: number; nombre: number | null; part: number | null }[]
}
export type Reponse =
  | {
      faisable: true
      reponse: string
      raisons: { titre: string; texte: string }[]
      a_envisager: string
      prudence: string
      calcul: Calcul
    }
  | { faisable: false; message: string }

const PANNE = "Le serveur n’a pas répondu. Vérifiez votre connexion, puis reposez la question."

// Le serveur répond en 60 secondes au plus : deux appels à Claude, parfois trois.
export async function demander(question: string, precedentes: string[], arret: AbortSignal): Promise<Reponse> {
  let res: Response
  let corps: Reponse & { error?: string }
  try {
    res = await fetch("/api/v2/demander", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, precedentes }),
      signal: AbortSignal.any([arret, AbortSignal.timeout(65000)]),
    })
    corps = await res.json()
  } catch {
    throw new Error(PANNE)
  }
  if (!res.ok) throw new Error(corps.error ?? PANNE)
  return corps
}
