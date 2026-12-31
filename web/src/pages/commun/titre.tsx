import { type ComponentProps, useLayoutEffect, useRef } from "react"

// Le titre change d'élément entre chargement, erreur et contenu. S'il avait le focus,
// le titre suivant le reprend, pour que le clavier ne perde pas sa place.
let aReprendre = false

export function Titre(props: ComponentProps<"h1">) {
  const ref = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    const titre = ref.current
    if (aReprendre) titre?.focus({ preventScroll: true })
    aReprendre = false
    return () => {
      aReprendre = document.activeElement === titre
    }
  }, [])
  return <h1 ref={ref} tabIndex={-1} {...props} />
}
