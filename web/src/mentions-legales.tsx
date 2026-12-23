import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./pages/accueil/accueil.css"
import { MentionsLegales } from "@/pages/accueil/mentions-legales"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MentionsLegales />
  </StrictMode>,
)
