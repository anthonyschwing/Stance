import { useEffect, useRef, useState } from "react"
import { type DocumentRh, lireDocuments } from "./donnees"

// Le document cité, ouvert sur l'extrait utilisé.
export function Document({ cle, fermer, retour }: { cle: string; fermer: () => void; retour: string }) {
  const [documents, setDocuments] = useState<DocumentRh[]>([])
  const [erreur, setErreur] = useState("")
  const extrait = useRef<HTMLElement>(null)
  useEffect(() => {
    const arret = new AbortController()
    lireDocuments(arret.signal)
      .then(setDocuments)
      .catch((err) => !arret.signal.aborted && setErreur((err as Error).message))
    return () => arret.abort()
  }, [])
  const doc = documents.find((d) => d.articles.some((a) => a.cle === cle))
  useEffect(() => {
    extrait.current?.scrollIntoView({ block: "nearest" })
  }, [doc, cle])
  return (
    <article className="dc">
      <button type="button" className="ch-lien" onClick={fermer}>
        {retour}
      </button>
      {erreur && <p role="alert">{erreur}</p>}
      {doc && (
        <>
          <h2>{doc.titre}</h2>
          <p>Document fictif, écrit pour la démo.</p>
          {doc.articles.map((a) => (
            <section key={a.cle} ref={a.cle === cle ? extrait : undefined} className={a.cle === cle ? "dc-extrait" : undefined}>
              <h3>{a.titre}</h3>
              <p>{a.texte}</p>
              {a.cle === cle && <p className="dc-marque">L’extrait utilisé pour répondre</p>}
            </section>
          ))}
        </>
      )}
    </article>
  )
}
