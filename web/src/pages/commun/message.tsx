import type { ReactNode } from "react"
import { Titre } from "./titre"

// Chargement ou erreur, à la place du titre de la page.
export function Message({ titre, texte, action }: { titre: string; texte?: string; action?: ReactNode }) {
  return (
    <section className="ac-aplat-lavande ck-ouverture">
      <div className="ac-cadre">
        <div role="status">
          <Titre>{titre}</Titre>
          {texte && <p className="ck-erreur">{texte}</p>}
        </div>
        {action}
      </div>
    </section>
  )
}

export function Panne({ titre, reessayer }: { titre: string; reessayer: () => void }) {
  return (
    <Message
      titre={titre}
      texte="Le serveur n’a pas répondu. Vérifiez votre connexion, puis réessayez."
      action={
        <button
          type="button"
          className="ac-bouton"
          onClick={() => {
            reessayer()
            // Le bouton disparaît : le clavier repart du titre.
            requestAnimationFrame(() => document.querySelector<HTMLElement>("main h1")?.focus())
          }}
        >
          Réessayer
        </button>
      }
    />
  )
}
