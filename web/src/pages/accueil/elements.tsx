import { Chat } from "@/pages/commun/chat/chat"
import symbole from "../../../../assets/stance-symbol.svg"

export const LINKEDIN = "https://www.linkedin.com/in/anthony-schwing"

export function Logo() {
  return (
    <span className="ac-logo">
      <img src={symbole} alt="" width="26" height="33" />
      Stance
    </span>
  )
}

// Commun à toutes les pages : Ask Stance y est donc partout.
export function PiedDePage() {
  return (
    <>
      <footer className="ac-pied">
        <div className="ac-cadre">
          <Logo />
          <p>Stance, un projet d’Anthony Schwing</p>
          <a href="/confiance">Confiance</a>
          <a href="/v2/mentions-legales">Mentions légales</a>
        </div>
      </footer>
      <Chat />
    </>
  )
}
