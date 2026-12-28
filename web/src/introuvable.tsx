import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./pages/accueil/accueil.css"
import "./pages/commun/introuvable.css"
import { Introuvable } from "@/pages/commun/introuvable"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Introuvable />
  </StrictMode>,
)
