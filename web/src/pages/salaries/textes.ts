export const NIVEAUX: Record<string, string> = { critique: "Critique", eleve: "Élevé", modere: "Modéré", faible: "Faible" }

export const annees = (n: number) => `${n.toLocaleString("fr-FR")}\u00a0${n >= 2 ? "ans" : "an"}`
export const anciennete = (n: number) => (n === 0 ? "Moins d’un an" : annees(n))

// Dans l'ordre des branches de l'étoile. `lignes` : libellé coupé en deux autour du dessin.
export const NOTES: Record<string, { lignes: [string, string]; phrase: string }> = {
  satisfaction: { lignes: ["Satisfaction au travail", ""], phrase: "la satisfaction au travail" },
  relations: { lignes: ["Relations", "de travail"], phrase: "les relations de travail" },
  equilibre: { lignes: ["Équilibre", "de vie"], phrase: "l’équilibre de vie" },
  implication: { lignes: ["Implication", ""], phrase: "l’implication" },
  environnement: { lignes: ["Environnement", "de travail"], phrase: "l’environnement de travail" },
}

export const LEVIERS: Record<string, string> = {
  heures: "Arrêter les heures supplémentaires",
  deplacements: "Réduire les déplacements",
  promotion: "Lui proposer une promotion",
}

export function enumerer(mots: string[], vide: string) {
  if (mots.length < 2) return mots[0] ?? vide
  return `${mots.slice(0, -1).join(", ")} et ${mots.at(-1)}`
}

const nombre = (n: number) => n.toLocaleString("fr-FR")
export const CRITERES: Record<string, { libelle: string; unite: (n: number) => string }> = {
  experience: { libelle: "Expérience totale", unite: annees },
  anciennete: { libelle: "Ancienneté", unite: annees },
  etudes: { libelle: "Niveau d’études", unite: (n) => `${nombre(n)}\u00a0sur\u00a05` },
  implication: { libelle: "Implication", unite: (n) => `${nombre(n)}\u00a0sur\u00a04` },
  formations: { libelle: "Formations suivies l’an dernier", unite: nombre },
}

export function titreListe(n: number) {
  if (n === 0) return "Aucun salarié à regarder de plus près."
  return `${nombre(n)} ${n > 1 ? "salariés" : "salarié"} à regarder de plus près.`
}

// Texte d'un agent : apostrophes courbes, et ponctuation double jamais seule en début de ligne.
export const composer = (t: string) => t.replace(/'/g, "’").replace(/ ([?!:;])/g, "\u00a0$1")
