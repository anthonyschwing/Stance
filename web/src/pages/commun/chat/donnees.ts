import { type Etape, suivre } from "@/pages/commun/agent/suivre"

export type Groupe = Record<string, string[]>
export type DemandeTableau = { groupe: Groupe; graphiques: string[]; titre: string | null }
export type Source = { cle: string; document: string; article: string }
export type Reponse = {
  reponse: string
  complement: string
  prudence: string
  sources: Source[]
  tableau: DemandeTableau | null
}
export type Barre = { valeurs: string[]; nom: string; choisi: boolean; effectif: number; departs: number; presents: number; part: number }
export type Bloc = { critere: string; titre: string; fixe: string | null; enColonnes: boolean; plusHaut: string | null; lignes: Barre[] }
export type VueTableau = {
  groupe: Groupe
  graphiques: string[]
  noms: { critere: string; nom: string }[]
  nom: string
  entreprise: number
  minimum: number
  total: { effectif: number; departs: number; presents: number; part: number } | null
  blocs: Bloc[]
  lecture: string
}
export type DocumentRh = { cle: string; titre: string; articles: { cle: string; titre: string; texte: string }[] }

// La synthèse ne dépend pas de l'IA : elle s'ouvre tout de suite, et même si Claude ne répond pas.
export const SYNTHESE: DemandeTableau = {
  groupe: {},
  graphiques: ["service", "anciennete", "heures_supplementaires", "deplacements"],
  titre: "La synthèse de l’entreprise",
}

const PANNE = "Le serveur n’a pas répondu. Vérifiez votre connexion, puis réessayez."

type Demande = { question: string; echanges: { question: string; reponse: string }[]; tableau: DemandeTableau | null }
export async function demander(demande: Demande, arret: AbortSignal, surEtape: (e: Etape) => void): Promise<Reponse> {
  let reponse: Reponse | undefined
  await suivre<Reponse>("/api/v2/demander", demande, arret, (l) => {
    if (l.type === "etape") surEtape(l)
    else if (l.type === "conclusion") reponse = l
  })
  if (!reponse) throw new Error(PANNE)
  return reponse
}

async function lire<T>(chemin: string, options: RequestInit): Promise<T> {
  const res = await fetch(chemin, options).catch(() => null)
  const corps = await res?.json().catch(() => null)
  if (!res?.ok || !corps) throw new Error(corps?.error ?? PANNE)
  return corps as T
}
export const lireTableau = ({ groupe, graphiques }: DemandeTableau, signal: AbortSignal) =>
  lire<VueTableau>("/api/v2/tableau", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ groupe, graphiques }),
    signal,
  })
export const lireDocuments = (signal: AbortSignal) => lire<DocumentRh[]>("/api/v2/documents", { signal })
