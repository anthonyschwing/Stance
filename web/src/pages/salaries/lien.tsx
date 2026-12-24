import type { AnchorHTMLAttributes, MouseEvent } from "react"
import { aller } from "./adresse"

// Vrai lien, ouvert sans recharger la page. Ctrl, Maj et clic du milieu gardent leur rôle.
export function Lien({ href, ...reste }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  function ouvrir(e: MouseEvent) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    aller(href)
  }
  return <a href={href} onClick={ouvrir} {...reste} />
}
