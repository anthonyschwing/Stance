import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./pages/accueil/accueil.css"
import "./pages/confiance/confiance.css"
import { Confiance } from "@/pages/confiance/confiance"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Confiance />
  </StrictMode>,
)
