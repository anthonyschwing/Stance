import donnees from "./donnees.json"

const ANNEES_MAX = Math.max(...donnees.barres.map((b) => b.annees))

// Échantillon de 60 salariés présents, dont 20 pour les petits écrans.
export const BARRES = donnees.barres.map((b, id) => ({
  ...b,
  id,
  // Racine carrée : l'ordre des anciennetés est respecté et les plus courtes restent visibles.
  hauteur: 0.14 + 0.86 * Math.sqrt(b.annees / ANNEES_MAX),
}))
