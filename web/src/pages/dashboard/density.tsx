import * as React from "react"
import { readTweaks, writeTweaks, type Density, type Tweaks } from "@/lib/dashboard/store"

/* Densité partagée par la barre du haut et les vues (ex-data-density sur <body>). */
type Ctx = readonly [Density, (d: Density) => void]
const DensityContext = React.createContext<Ctx | null>(null)

export function DensityProvider({ children }: { children: React.ReactNode }) {
  const [tweaks, setTweaks] = React.useState<Tweaks>(readTweaks)
  const setDensity = React.useCallback((density: Density) => {
    setTweaks((prev) => {
      const next = { ...prev, density }
      writeTweaks(next)
      return next
    })
  }, [])
  const value = React.useMemo(() => [tweaks.density, setDensity] as const, [tweaks.density, setDensity])
  return <DensityContext value={value}>{children}</DensityContext>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDensity() {
  const ctx = React.use(DensityContext)
  if (!ctx) throw new Error("useDensity doit être utilisé dans <DensityProvider>")
  return ctx
}
