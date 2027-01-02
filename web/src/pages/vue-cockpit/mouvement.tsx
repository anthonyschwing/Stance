import { useEffect, useLayoutEffect, useRef, useState } from "react"

const calme = () => matchMedia("(prefers-reduced-motion: reduce)").matches
const DUREE = 500

// Un chiffre clé qui défile jusqu'à sa nouvelle valeur.
export function Nombre({ valeur, ecrire }: { valeur: number; ecrire: (n: number) => string }) {
  const [vu, setVu] = useState(valeur)
  const actuel = useRef(valeur)
  useEffect(() => {
    const depart = actuel.current
    const poser = (n: number) => {
      actuel.current = n
      setVu(n)
    }
    if (depart === valeur || calme()) return poser(valeur)
    const debut = performance.now()
    let image = 0
    const avancer = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - debut) / DUREE))
      poser(p === 1 ? valeur : depart + (valeur - depart) * (1 - (1 - p) ** 3))
      if (p < 1) image = requestAnimationFrame(avancer)
    }
    image = requestAnimationFrame(avancer)
    // Onglet en arrière-plan : les images s'arrêtent, le bon chiffre est quand même posé.
    const fin = setTimeout(() => poser(valeur), DUREE + 100)
    return () => {
      cancelAnimationFrame(image)
      clearTimeout(fin)
    }
  }, [valeur])
  return <>{ecrire(vu)}</>
}

// Quand l'ordre change, chaque ligne glisse de son ancienne place à la nouvelle.
export function useGlissement<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const places = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    const neuves = new Map<string, number>()
    ref.current?.querySelectorAll<HTMLElement>("[data-cle]").forEach((e) => {
      const cle = e.dataset.cle!
      const avant = places.current.get(cle)
      neuves.set(cle, e.offsetTop)
      if (avant !== undefined && avant !== e.offsetTop && !calme())
        e.animate([{ transform: `translateY(${avant - e.offsetTop}px)` }, { transform: "none" }], { duration: 450, easing: "cubic-bezier(.2,.8,.2,1)" })
    })
    places.current = neuves
  })
  return ref
}

// La bulle suit la souris. Au clavier, elle se place sous l'élément. Son texte vient de data-bulle, une ligne par « | ».
export function Bulle() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const b = ref.current!
    const cacher = () => b.classList.remove("rp-vue")
    const montrer = (e: HTMLElement, x: number, y: number) => {
      b.replaceChildren(
        ...e.dataset.bulle!.split("|").map((texte, i) => {
          const ligne = document.createElement(i ? "span" : "b")
          ligne.textContent = texte
          return ligne
        }),
      )
      b.style.left = `${Math.max(8, Math.min(x + 16, innerWidth - b.offsetWidth - 8))}px`
      b.style.top = `${y + 18 + b.offsetHeight > innerHeight - 8 ? Math.max(8, y - b.offsetHeight - 12) : y + 18}px`
      b.classList.add("rp-vue")
    }
    const trouver = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>("[data-bulle]") : null)
    const bouger = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const cible = trouver(e)
      if (cible) montrer(cible, e.clientX, e.clientY)
      else cacher()
    }
    const viser = (e: FocusEvent) => {
      const cible = trouver(e)
      if (!cible?.matches(":focus-visible")) return cacher()
      const r = cible.getBoundingClientRect()
      montrer(cible, r.left, r.bottom - 10)
    }
    const fuir = (e: KeyboardEvent) => e.key === "Escape" && cacher()
    document.addEventListener("pointermove", bouger)
    document.addEventListener("focusin", viser)
    document.addEventListener("click", cacher)
    document.addEventListener("keydown", fuir)
    document.documentElement.addEventListener("pointerleave", cacher)
    addEventListener("scroll", cacher, { passive: true })
    return () => {
      document.removeEventListener("pointermove", bouger)
      document.removeEventListener("focusin", viser)
      document.removeEventListener("click", cacher)
      document.removeEventListener("keydown", fuir)
      document.documentElement.removeEventListener("pointerleave", cacher)
      removeEventListener("scroll", cacher)
    }
  }, [])
  return <div ref={ref} className="rp-bulle" aria-hidden="true" />
}
