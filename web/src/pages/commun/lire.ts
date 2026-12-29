import { lireImporte, repondre } from "./importe"

const DELAI = 15000

export class Introuvable extends Error {}

// Lecture d'une route de l'API, abandonnée au bout de 15 secondes.
// Si le visiteur a chargé son fichier, la réponse est calculée sur place.
export async function lireJson<T>(chemin: string, arret?: AbortSignal): Promise<T> {
  const importe = lireImporte()
  if (importe) {
    const reponse = repondre(importe, chemin)
    if (reponse === null) throw new Introuvable(chemin)
    return reponse as T
  }
  const demande = new AbortController()
  const minuteur = setTimeout(() => demande.abort(), DELAI)
  arret?.addEventListener("abort", () => demande.abort())
  try {
    const res = await fetch(chemin, { signal: demande.signal })
    if (res.status === 404) throw new Introuvable(chemin)
    if (!res.ok) throw new Error(`${chemin} répond ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(minuteur)
  }
}
