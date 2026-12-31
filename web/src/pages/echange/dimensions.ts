// Les cinq branches de l'étoile, dans l'ordre du dessin. Questions et actions sont écrites à l'avance, sans IA.
export type Dimension = {
  cle: string
  // Libellé coupé en deux autour du dessin.
  lignes: [string, string]
  phrase: string
  question: string
  action: string
  qui: "Manager" | "RH"
}

export const DIMENSIONS: Dimension[] = [
  {
    cle: "satisfaction",
    lignes: ["Satisfaction au travail", ""],
    phrase: "la satisfaction au travail",
    question: "Qu’est-ce qui vous donne envie de venir, et qu’est-ce qui vous pèse\u00a0?",
    action: "Revoir ensemble le contenu du poste",
    qui: "Manager",
  },
  {
    cle: "relations",
    lignes: ["Relations", "de travail"],
    phrase: "les relations de travail",
    question: "Avec qui travaillez-vous bien, et où est-ce plus difficile\u00a0?",
    action: "Proposer un temps d’écoute, sans le manager",
    qui: "RH",
  },
  {
    cle: "equilibre",
    lignes: ["Équilibre", "de vie"],
    phrase: "l’équilibre de vie",
    question: "À quel moment de la semaine le travail déborde-t-il\u00a0?",
    action: "Alléger ou mieux répartir la charge",
    qui: "Manager",
  },
  {
    cle: "perspectives",
    lignes: ["Perspectives", "d’évolution"],
    phrase: "les perspectives d’évolution",
    question: "Où aimeriez-vous être dans deux ans\u00a0?",
    action: "Regarder les évolutions possibles et une formation",
    qui: "RH",
  },
  {
    cle: "environnement",
    lignes: ["Environnement", "de travail"],
    phrase: "l’environnement de travail",
    question: "Que faudrait-il changer autour de vous pour mieux travailler\u00a0?",
    action: "Régler ce qui gêne au quotidien\u00a0: lieu, outils, bruit",
    qui: "Manager",
  },
]

// Exemple inventé, à modifier. De 1, ça ne va pas, à 4, ça va bien.
export const EXEMPLE = [2, 3, 1, 2, 3]

// Ce qui passe en premier dans l'échange : les réponses basses, la plus basse d'abord.
export const aAborder = (valeurs: number[]) =>
  DIMENSIONS.map((d, k) => ({ ...d, valeur: valeurs[k] }))
    .filter((d) => d.valeur <= 2)
    .sort((a, b) => a.valeur - b.valeur)
