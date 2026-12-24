import type { Liste, Salarie } from "./donnees"

export const SEUIL = { min: 25, max: 60, pas: 5, depart: 40 }
export const PAR_PAGE = 10

export type Filtres = {
  seuil: number
  service: string
  anciennete: string
  raison: string
  numero: string
  lignes: number
}

const entierValide = (texte: string | null, defaut: number, valide: (n: number) => boolean) => {
  const n = Number(texte)
  return texte !== null && Number.isInteger(n) && valide(n) ? n : defaut
}

export function lireFiltres(recherche: string): Filtres {
  const p = new URLSearchParams(recherche)
  return {
    seuil: entierValide(p.get("seuil"), SEUIL.depart, (n) => n >= SEUIL.min && n <= SEUIL.max && n % SEUIL.pas === 0),
    service: p.get("service") ?? "",
    anciennete: p.get("anciennete") ?? "",
    raison: p.get("raison") ?? "",
    numero: (p.get("numero") ?? "").replace(/\D/g, "").slice(0, 7),
    lignes: entierValide(p.get("lignes"), PAR_PAGE, (n) => n > 0 && n % PAR_PAGE === 0),
  }
}

// Seuls les réglages modifiés apparaissent dans l'adresse.
export function ecrireFiltres(f: Filtres) {
  const p = new URLSearchParams()
  if (f.seuil !== SEUIL.depart) p.set("seuil", String(f.seuil))
  for (const cle of ["service", "anciennete", "raison", "numero"] as const) if (f[cle]) p.set(cle, f[cle])
  if (f.lignes !== PAR_PAGE) p.set("lignes", String(f.lignes))
  const texte = p.toString()
  return texte && `?${texte}`
}

// Une valeur inconnue dans l'adresse (lien abîmé) est ignorée.
export function nettoyer(f: Filtres, liste: Liste): Filtres {
  return {
    ...f,
    service: liste.services.includes(f.service) ? f.service : "",
    anciennete: liste.tranches.some((t) => t.cle === f.anciennete) ? f.anciennete : "",
    raison: liste.raisons.some((r) => r.cle === f.raison) ? f.raison : "",
  }
}

export function filtrer(liste: Liste, f: Filtres): Salarie[] {
  const { seuil, service, anciennete, raison, numero } = nettoyer(f, liste)
  return liste.salaries.filter(
    (s) =>
      s.score >= seuil &&
      (!service || s.service === service) &&
      (!anciennete || s.tranche === anciennete) &&
      (!raison || s.raison === raison) &&
      (!numero || s.numero === Number(numero)),
  )
}
