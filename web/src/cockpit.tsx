import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/globals.css'
import { Cockpit } from '@/pages/cockpit/cockpit'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Cockpit />
  </StrictMode>,
)
