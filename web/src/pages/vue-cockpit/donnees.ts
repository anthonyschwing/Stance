import { pourcent } from "@/pages/accueil/format"
import { unSur } from "@/pages/commun/textes"

// null : groupe trop petit pour être montré.
export type Compte = { effectif: number | null; departs: number | null; part: number | null }
export type Connu = { effectif: number; departs: number; part: number }
export type Partie = Compte & { cle: string; libelle: string }
export type Dimension = "service" | "poste" | "anciennete" | "heures"
export type Mesure = "satisfaction" | "equilibre" | "environnement"
type Valeur = { cle: string; libelle: string }

// Réponse de GET /api/v2/rapport (lib/rapport.js) : des groupes seulement.
export type Rapport = {
  groupeMinimum: number
  entreprise: Connu
  groupe: Connu
  filtres: Partial<Record<Dimension, Valeur>>
  decoupages: Record<Dimension, Partie[] | null>
  notes: Partial<Record<Mesure, Partie[]>>
  tranches: string[]
  // null : le fichier ne donne pas les dates de départ.
  temps: { mois: string; departs: number }[] | null
  courbe: (Connu & { tranche: string; de: number; a: number })[]
  carte: { cle: string; libelle: string; cases: Compte[] }[]
  ecarts: { cle: string; libelle: string; avec: Connu; sans: Connu }[]
  premier: (Connu & { service: Valeur; anciennete: Valeur }) | null
  lienGroupe: string | null
}
export type Filtres = Partial<Record<Dimension, string>>

export const connu = <T extends Compte>(c: T): c is T & Connu => c.part !== null
export const adresse = (filtres: Filtres) => {
  const q = new URLSearchParams(filtres as Record<string, string>).toString()
  return `/api/v2/rapport${q && `?${q}`}`
}

// Apostrophe courbe.
export const typographier = (t: string) => t.replace(/'/g, "’")
export const enMinuscule = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)

// « Le service Commercial perd un salarié sur cinq. » Avec un filtre : le groupe choisi, face à l'entreprise.
export function titre({ filtres, groupe, entreprise, decoupages }: Rapport) {
  const noms = (["service", "poste", "anciennete", "heures"] as const).flatMap((d) => {
    const v = filtres[d]
    return v ? [d === "heures" ? `${enMinuscule(v.libelle)} heures supplémentaires` : v.libelle] : []
  })
  if (noms.length) {
    const nom = noms.join(", ")
    return `${nom.charAt(0).toUpperCase()}${nom.slice(1)}\u00a0: ${pourcent(groupe.part)} de départs, contre ${pourcent(entreprise.part)} dans l’entreprise.`
  }
  const premier = plusHaut(decoupages.service ?? [])
  if (!premier) return "Des services trop petits pour être comparés."
  if (premier.part === 0) return "Aucun service ne perd de salarié."
  return `Le service ${premier.libelle} perd ${unSur(premier.part) ?? "presque tous ses salariés"}.`
}

export const plusHaut = (parties: Partie[]) => parties.filter(connu).sort((a, b) => b.part - a.part)[0]

export const points = (ecart: number) => {
  const n = Math.round(10 * Math.abs(ecart)) / 10
  return n ? `${n.toLocaleString("fr-FR")}\u00a0point${n >= 2 ? "s" : ""} de ${ecart > 0 ? "plus" : "moins"} que l’entreprise` : "Comme l’entreprise"
}
