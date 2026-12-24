const DELAI = 15000

export class Introuvable extends Error {}

// Lecture d'une route de l'API, abandonnée au bout de 15 secondes.
export async function lireJson<T>(chemin: string, arret?: AbortSignal): Promise<T> {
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
