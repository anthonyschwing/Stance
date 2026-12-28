import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./pages/accueil/accueil.css"
import "./pages/vue-cockpit/vue-cockpit.css"
import "./pages/salaries/salaries.css"
import "./pages/commun/chat/chat.css"
import { Salaries } from "@/pages/salaries/salaries"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Salaries />
  </StrictMode>,
)
