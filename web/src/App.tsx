import { TooltipProvider } from "@/components/ui/tooltip"
import { LangProvider } from "@/lib/i18n"
import { Landing } from "@/pages/landing/landing"

export default function App() {
  return (
    <LangProvider>
      <TooltipProvider>
        <Landing />
      </TooltipProvider>
    </LangProvider>
  )
}
