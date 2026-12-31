import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./pages/accueil/accueil.css"
import "./pages/vue-cockpit/vue-cockpit.css"
import "./pages/groupes/groupes.css"
import { PageGroupes } from "@/pages/groupes/groupes"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PageGroupes />
  </StrictMode>,
)
