export const pourcent = (n: number) =>
  `${n.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}\u00a0%`

export const entier = (n: number) => n.toLocaleString("fr-FR")
