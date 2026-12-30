import { useEffect, useState } from "react"
import { Introuvable, lireJson } from "@/pages/commun/lire"

export type Point = { cle: string; libelle: string; points: number }
export type Salarie = {
  numero: number
  poste: string
  service: string
  anciennete: number
  tranche: string
  score: number
  niveau: string
  raison: string | null
}
type Choix = { cle: string; libelle: string }
export type Liste = { presents: number; services: string[]; tranches: Choix[]; raisons: Choix[]; salaries: Salarie[] }

export type Compass = {
  score: number
  effectif: number
  perimetre: "service" | "entreprise"
  criteres: { cle: string; valeur: number; mediane: number }[]
}
export type Fiche = Omit<Salarie, "tranche" | "raison"> & {
  points: Point[]
  pointsMaximum: number
  notes: { cle: string; valeur: number; moyenne: number }[]
  simulation: {
    leviers: { cle: string; points: number }[]
    // Une entrée par combinaison d'actions, « heures+promotion » par exemple.
    resultats: Record<string, { score: number; niveau: string }>
  }
  compass: Compass | null
}
export type Textes = {
  sentinelle: { analyse: string | null; pistes: string[]; questions: string[] } | null
  compass: { texte: string | null; piste: string | null } | null
}

// Réponses gardées le temps de la visite ; une erreur n'est pas gardée.
const memoire = new Map<string, Promise<unknown>>()
export function lire<T>(chemin: string): Promise<T> {
  const connue = memoire.get(chemin)
  if (connue) return connue as Promise<T>
  const lecture = lireJson<T>(chemin)
  memoire.set(chemin, lecture)
  lecture.catch(() => memoire.delete(chemin))
  return lecture
}

export const LISTE = "/api/v2/salaries"
export const cheminFiche = (numero: string | number) => `${LISTE}/${encodeURIComponent(numero)}`

export type Lecture<T> = {
  // Dernière réponse reçue ; `chemin` dit laquelle.
  donnees?: T
  chemin?: string
  erreur?: "panne" | "introuvable"
  reessayer: () => void
}

export function useLecture<T>(chemin: string | null): Lecture<T> {
  const [etat, setEtat] = useState<Omit<Lecture<T>, "reessayer">>({})
  const [erreur, setErreur] = useState<{ chemin: string; type: "panne" | "introuvable" } | null>(null)
  const [essai, setEssai] = useState(0)

  useEffect(() => {
    if (chemin === null) return
    let actif = true
    lire<T>(chemin)
      .then((donnees) => {
        if (!actif) return
        setEtat({ donnees, chemin })
        setErreur(null)
      })
      .catch((err) => {
        if (!actif) return
        if (!(err instanceof Introuvable)) console.error("[salariés]", err)
        setErreur({ chemin, type: err instanceof Introuvable ? "introuvable" : "panne" })
      })
    return () => {
      actif = false
    }
  }, [chemin, essai])

  return {
    ...etat,
    erreur: erreur?.chemin === chemin ? erreur?.type : undefined,
    reessayer: () => {
      setErreur(null)
      setEssai((n) => n + 1)
    },
  }
}
