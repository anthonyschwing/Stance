import donnees from "./donnees.json"

// Score qui correspond à une barre de pleine hauteur : la borne haute du curseur.
export const SCORE_MAX = 60

// Échantillon de 60 salariés présents, dont 20 pour les petits écrans.
export const BARRES = donnees.barres.map((b, id) => ({
  ...b,
  id,
  // La hauteur suit le score. Un score de zéro reste visible, sous forme de point.
  hauteur: Math.max(0.05, b.score / SCORE_MAX),
}))
