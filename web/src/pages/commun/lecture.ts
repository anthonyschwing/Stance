import { useEffect, useState } from "react"
import { lireJson } from "./lire"

// Lecture d'une adresse de l'API, avec un nouvel essai possible.
export function useLecture<T>(chemin: string) {
  const [donnees, setDonnees] = useState<T>()
  const [erreur, setErreur] = useState(false)
  const [essai, setEssai] = useState(0)

  useEffect(() => {
    const arret = new AbortController()
    lireJson<T>(chemin, arret.signal)
      .then((d) => {
        if (arret.signal.aborted) return
        setDonnees(d)
        setErreur(false)
      })
      .catch((err) => {
        if (arret.signal.aborted) return
        console.error(`[${chemin}]`, err)
        setErreur(true)
      })
    return () => arret.abort()
  }, [chemin, essai])

  return {
    donnees,
    erreur,
    reessayer: () => {
      setErreur(false)
      setEssai((n) => n + 1)
    },
  }
}
