import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/globals.css'
import { TooltipProvider } from '@/components/ui/tooltip'
import { LangProvider } from '@/lib/i18n'
import { SignIn } from '@/pages/sign-in/sign-in'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LangProvider>
      <TooltipProvider>
        <SignIn />
      </TooltipProvider>
    </LangProvider>
  </StrictMode>,
)
