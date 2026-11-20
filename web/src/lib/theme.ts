import * as React from "react"

/*
  Même clé localStorage que la version actuelle ("stance-theme", "light" | "dark").
  Le thème est porté par la classe .dark sur <html> ; un script dans
  index.html l'applique avant le premier rendu pour éviter un flash.
*/
export type Theme = "light" | "dark"

const STORAGE_KEY = "stance-theme"
const listeners = new Set<() => void>()

function getTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function setTheme(next: Theme) {
  document.documentElement.classList.toggle("dark", next === "dark")
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    /* stockage indisponible */
  }
  listeners.forEach((l) => l())
}

export function useTheme() {
  const theme = React.useSyncExternalStore(subscribe, getTheme)
  const toggle = React.useCallback(() => setTheme(getTheme() === "dark" ? "light" : "dark"), [])
  return { theme, setTheme, toggle }
}
