import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./pages/accueil/accueil.css"
import { Accueil } from "@/pages/accueil/accueil"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Accueil />
  </StrictMode>,
)
