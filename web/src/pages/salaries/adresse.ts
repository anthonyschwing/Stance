import { useSyncExternalStore } from "react"

// Navigation sans rechargement. L'adresse est la seule source : page, filtres et salarié.
const CHANGEMENT = "stance:adresse"

function ecouter(fn: () => void) {
  window.addEventListener("popstate", fn)
  window.addEventListener(CHANGEMENT, fn)
  return () => {
    window.removeEventListener("popstate", fn)
    window.removeEventListener(CHANGEMENT, fn)
  }
}

export const useAdresse = () => useSyncExternalStore(ecouter, () => location.pathname + location.search)

export function aller(adresse: string) {
  history.pushState(null, "", adresse)
  window.dispatchEvent(new Event(CHANGEMENT))
}

// Pour le curseur et les filtres : le bouton retour ne repasse pas par chaque réglage.
export function remplacer(adresse: string) {
  history.replaceState(history.state, "", adresse)
  window.dispatchEvent(new Event(CHANGEMENT))
}
