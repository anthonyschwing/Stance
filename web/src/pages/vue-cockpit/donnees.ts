import type { DonneesCarte } from "@/pages/accueil/carte"
import { lireJson } from "@/pages/commun/lire"
import { unSur } from "@/pages/commun/textes"

type Groupe = { effectif: number | null; partDeparts: number | null }

// Réponse de GET /api/v2/cockpit (lib/calculs.js, vueCockpit) : des totaux seulement.
export type Cockpit = {
  presents: number
  partDeparts: number
  departs: number
  services: (Groupe & { libelle: string; departs: number | null })[]
  groupes: { nombre: number; auDessus: number }
  carte: DonneesCarte & { groupeMinimum: number }
  facteurs: { cle: string; libelle: string; avec: Groupe; sans: Groupe; ecart: number | null }[]
}

export const lireCockpit = (arret: AbortSignal) => lireJson<Cockpit>("/api/v2/cockpit", arret)

// « Le service Commercial perd un salarié sur cinq. » : le service au plus fort taux
// de départs, et l'arrondi de 100 / taux.
export function titre(services: Cockpit["services"]) {
  const connus = services.flatMap((s) => (s.partDeparts === null ? [] : [{ libelle: s.libelle, part: s.partDeparts }]))
  const premier = connus.sort((a, b) => b.part - a.part)[0]
  if (!premier) return "Des services trop petits pour être comparés."
  if (premier.part === 0) return "Aucun service ne perd de salarié."
  const sur = unSur(premier.part)
  return `Le service ${premier.libelle} perd ${sur ?? "presque tous ses salariés"}.`
}

export type Facteur = { cle: string; libelle: string; avec: number; sans: number }

// Les plus grands écarts entre les salariés concernés et les autres.
export function plusGrandsEcarts(facteurs: Cockpit["facteurs"], nombre: number): Facteur[] {
  return facteurs
    .flatMap((f) =>
      f.ecart === null || f.avec.partDeparts === null || f.sans.partDeparts === null
        ? []
        : [{ cle: f.cle, libelle: f.libelle, avec: f.avec.partDeparts, sans: f.sans.partDeparts, ecart: f.ecart }],
    )
    .sort((a, b) => b.ecart - a.ecart)
    .slice(0, nombre)
}

// Apostrophe courbe.
export const typographier = (t: string) => t.replace(/'/g, "’")
