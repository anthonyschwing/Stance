import * as React from "react"

/*
  Port de assets/i18n.js : même clé localStorage ("stance_lang"),
  mêmes valeurs ("EN" | "FR"), EN par défaut.
*/
export type Lang = "EN" | "FR"

const STORAGE_KEY = "stance_lang"

function readStoredLang(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === "FR" ? "FR" : "EN"
  } catch {
    return "EN"
  }
}

type LangContextValue = { lang: Lang; setLang: (lang: Lang) => void }

const LangContext = React.createContext<LangContextValue | null>(null)

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState<Lang>(readStoredLang)

  React.useEffect(() => {
    document.documentElement.lang = lang.toLowerCase()
  }, [lang])

  const setLang = React.useCallback((next: Lang) => {
    setLangState((current) => {
      if (next === current) return current
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        /* stockage indisponible : on garde la langue en mémoire */
      }
      return next
    })
  }, [])

  return <LangContext value={{ lang, setLang }}>{children}</LangContext>
}

export function useLang() {
  const ctx = React.use(LangContext)
  if (!ctx) throw new Error("useLang doit être utilisé dans <LangProvider>")
  return ctx
}

/** Choisit la variante de langue d'un contenu { EN, FR }. */
export function useT() {
  const { lang } = useLang()
  return React.useCallback(<T,>(entry: Record<Lang, T>): T => entry[lang], [lang])
}
