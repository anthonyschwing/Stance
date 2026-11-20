import { ArrowUpRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { useT } from "@/lib/i18n"
import { pending, type ViewId } from "../content"

/* Vue pas encore migrée (lots 2 et 3) : renvoie vers son équivalent sur /dashboard. */
export function PendingView({ view }: { view: ViewId }) {
  const t = useT()
  return (
    <Card className="max-w-lg">
      <CardHeader>
        <CardTitle>{t(pending.title)}</CardTitle>
        <CardDescription>{t(pending.body)}</CardDescription>
      </CardHeader>
      <CardFooter>
        <Button asChild variant="outline">
          <a href={"/dashboard#" + view}>
            {t(pending.cta)}
            <ArrowUpRightIcon />
          </a>
        </Button>
      </CardFooter>
    </Card>
  )
}
