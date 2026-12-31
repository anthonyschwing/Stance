import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./pages/accueil/accueil.css"
import "./pages/vue-cockpit/vue-cockpit.css"
import "./pages/echange/echange.css"
import { Echange } from "@/pages/echange/echange"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Echange />
  </StrictMode>,
)
