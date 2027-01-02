import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./pages/accueil/accueil.css"
import "./pages/vue-cockpit/vue-cockpit.css"
import "./pages/vue-cockpit/rapport.css"
import { VueCockpit } from "@/pages/vue-cockpit/vue-cockpit"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <VueCockpit />
  </StrictMode>,
)
