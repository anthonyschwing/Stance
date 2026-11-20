import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/globals.css'
import { TooltipProvider } from '@/components/ui/tooltip'
import { LangProvider } from '@/lib/i18n'
import { readDataSource } from '@/lib/dashboard/store'
import { loadEmployees } from '@/lib/dashboard/real-data'
import { loadStabilityHistory } from '@/lib/dashboard/stability'
import { Dashboard } from '@/pages/dashboard/dashboard'

// Chargements au démarrage, comme les <script> de Stance Dashboard.html :
// source mémorisée (IBM Demo par défaut) et historique de stabilité.
loadEmployees(readDataSource())
loadStabilityHistory()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LangProvider>
      <TooltipProvider>
        <Dashboard />
      </TooltipProvider>
    </LangProvider>
  </StrictMode>,
)
