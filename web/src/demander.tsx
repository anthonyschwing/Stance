import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./pages/accueil/accueil.css"
import "./pages/vue-cockpit/vue-cockpit.css"
import "./pages/demander/demander.css"
import { Demander } from "@/pages/demander/demander"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Demander />
  </StrictMode>,
)
