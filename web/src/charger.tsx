import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./pages/accueil/accueil.css"
import "./pages/vue-cockpit/vue-cockpit.css"
import "./pages/charger/charger.css"
import { Charger } from "@/pages/charger/charger"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Charger />
  </StrictMode>,
)
