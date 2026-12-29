import { useEffect, useLayoutEffect, useRef } from "react"
import { PiedDePage } from "@/pages/accueil/elements"
import { Chat } from "@/pages/commun/chat/chat"
import { Entete } from "@/pages/commun/entete"
import { lireImporte } from "@/pages/commun/importe"
import { useAdresse } from "./adresse"
import { LISTE, type Liste, useLecture } from "./donnees"
import { VueFiche } from "./fiche"
import { lireFiltres } from "./filtres"
import { VueListe } from "./liste"
import { Message, Panne } from "./message"

const titreFocus = () => document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true })

export function Salaries() {
  const adresse = useAdresse()
  const { pathname, search } = new URL(adresse, location.origin)
  const numero = decodeURIComponent(pathname.match(/^\/salaries\/([^/]+)/)?.[1] ?? "")
  const filtres = lireFiltres(search)
  const liste = useLecture<Liste>(LISTE)
  const vue = numero ? "fiche" : "liste"

  // De la liste à une fiche : haut de page, et le clavier part du titre. Au retour, la
  // liste retrouve sa position. D'une fiche à l'autre, rien ne bouge.
  const precedente = useRef(vue)
  const position = useRef(0)
  useEffect(() => {
    if (vue !== "liste") return
    const noter = () => {
      position.current = window.scrollY
    }
    window.addEventListener("scroll", noter, { passive: true })
    return () => window.removeEventListener("scroll", noter)
  }, [vue])
  useLayoutEffect(() => {
    if (precedente.current === vue) return
    precedente.current = vue
    window.scrollTo({ top: vue === "liste" ? position.current : 0, behavior: "instant" })
    titreFocus()
  }, [vue])

  useEffect(() => {
    document.title = numero ? `Salarié n° ${numero}, Stance` : "Salariés, Stance"
  }, [numero])

  return (
    <>
      <Entete page="salaries" />
      <main id="contenu" tabIndex={-1}>
        {numero ? (
          <VueFiche numero={numero} liste={liste.donnees} filtres={filtres} />
        ) : liste.donnees ? (
          <VueListe liste={liste.donnees} filtres={filtres} />
        ) : liste.erreur ? (
          <Panne titre="La liste n’est pas disponible." reessayer={liste.reessayer} />
        ) : (
          <Message titre="Chargement des salariés…" />
        )}
      </main>
      <PiedDePage />
      {/* Ask Stance ne connaît que la démo. */}
      {!lireImporte() && <Chat />}
    </>
  )
}
