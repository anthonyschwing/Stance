import * as React from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { StanceLogo } from "@/components/brand/logo"
import { useT } from "@/lib/i18n"
import { gate } from "./content"
import { ImportFlow } from "./import-flow"

/*
  Écran d'entrée (port de ImportGate) : une seule action principale, charger le
  dataset IBM, et un accès secondaire à l'import de ses propres données.
*/
export function ImportGate({ onLoad }: { onLoad: () => void }) {
  const t = useT()
  const [showImport, setShowImport] = React.useState(false)

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-8 bg-background px-4 py-16">
      <a href="/" aria-label="Stance" className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <StanceLogo />
      </a>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{t(gate.title)}</CardTitle>
          <CardDescription>{t(gate.desc)}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button size="lg" className="h-auto w-full flex-col gap-1 py-3" onClick={onLoad}>
            <span>{t(gate.cta)}</span>
            <span className="text-xs font-normal opacity-80">{t(gate.ctaSub)}</span>
          </Button>
        </CardContent>
        <CardFooter className="justify-center">
          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setShowImport(true)}>
            {t(gate.own)}
          </Button>
        </CardFooter>
      </Card>
      {showImport && <ImportFlow open onClose={() => setShowImport(false)} />}
    </div>
  )
}
