export const annees = (n: number) => `${n.toLocaleString("fr-FR")}\u00a0${n >= 2 ? "ans" : "an"}`

const EN_LETTRES = ["deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix"]
// « un salarié sur cinq » : l'arrondi de 100 / part. Au-dessus de deux sur trois : null.
export function unSur(part: number) {
  const sur = Math.round(100 / part)
  return sur < 2 ? null : `un salarié sur ${EN_LETTRES[sur - 2] ?? sur.toLocaleString("fr-FR")}`
}

export function enumerer(mots: string[], vide: string) {
  if (mots.length < 2) return mots[0] ?? vide
  return `${mots.slice(0, -1).join(", ")} et ${mots.at(-1)}`
}

// Ce que Compass compare d'un niveau de poste au suivant.
export const PARCOURS: Record<string, { libelle: string; unite: (n: number) => string }> = {
  experience: { libelle: "Expérience totale", unite: annees },
  anciennete: { libelle: "Ancienneté", unite: annees },
  etudes: { libelle: "Niveau d’études", unite: (n) => `${n.toLocaleString("fr-FR")}\u00a0sur\u00a05` },
  formations: { libelle: "Formations suivies l’an dernier", unite: (n) => n.toLocaleString("fr-FR") },
}

export type Marche = {
  niveau: number
  effectif: number
  effectifSuivant: number
  criteres: { cle: string; niveau: number; suivant: number }[]
}
