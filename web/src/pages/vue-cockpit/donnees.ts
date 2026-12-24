import type { DonneesCarte } from "@/pages/accueil/carte"

type Groupe = { effectif: number | null; partDeparts: number | null }

// Réponse de GET /api/v2/cockpit (lib/bareme.js, vueCockpit) : des totaux seulement.
export type Cockpit = {
  presents: number
  partDeparts: number
  services: (Groupe & { libelle: string; presents: number; critiques: number; eleves: number })[]
  niveaux: { cle: string; nombre: number }[]
  carte: DonneesCarte & { groupeMinimum: number }
  facteurs: { cle: string; libelle: string; avec: Groupe; sans: Groupe; ecart: number | null }[]
}

const DELAI = 15000

export async function lireCockpit(arret: AbortSignal): Promise<Cockpit> {
  const demande = new AbortController()
  const minuteur = setTimeout(() => demande.abort(), DELAI)
  arret.addEventListener("abort", () => demande.abort())
  try {
    const res = await fetch("/api/v2/cockpit", { signal: demande.signal })
    if (!res.ok) throw new Error(`/api/v2/cockpit répond ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(minuteur)
  }
}

const EN_LETTRES = ["deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix"]

// « Le service Commercial perd un salarié sur cinq. » : le service au plus fort taux
// de départs, et l'arrondi de 100 / taux.
export function titre(services: Cockpit["services"]) {
  const connus = services.flatMap((s) => (s.partDeparts === null ? [] : [{ libelle: s.libelle, part: s.partDeparts }]))
  const premier = connus.sort((a, b) => b.part - a.part)[0]
  if (!premier || premier.part === 0) return "Aucun service ne perd de salarié."
  const sur = Math.round(100 / premier.part)
  if (sur < 2) return `Le service ${premier.libelle} perd presque tous ses salariés.`
  return `Le service ${premier.libelle} perd un salarié sur ${EN_LETTRES[sur - 2] ?? sur.toLocaleString("fr-FR")}.`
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

// Apostrophe courbe, et « 1 sur 4 » jamais coupé en fin de ligne.
export const typographier = (t: string) =>
  t.replace(/'/g, "’").replace(/(\d) sur (\d)/g, "$1\u00a0sur\u00a0$2")
