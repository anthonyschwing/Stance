// Le fichier d'un visiteur, gardé dans son onglet (sessionStorage) : il disparaît quand l'onglet se ferme.
// Tant qu'il est là, toutes les lectures de l'API sont calculées ici, et rien ne part vers le serveur.
import { vueCockpit, type Fiche, type Service } from "../../../../lib/calculs"
import { vueFiche, vueSalaries } from "../../../../lib/salaries"

const CLE = "stance-fichier"

export type Importe = { nom: string; fiches: Fiche[]; services: Service[]; scoreMaximum: number; criteresAbsents: number }
type Garde = Omit<Importe, "fiches"> & { champs: string[]; valeurs: (string | null)[][] }

let memoire: Importe | null | undefined

export function lireImporte(): Importe | null {
  if (memoire !== undefined) return memoire
  memoire = null
  try {
    const texte = sessionStorage.getItem(CLE)
    if (texte) {
      const { champs, valeurs, ...reste } = JSON.parse(texte) as Garde
      const fiches = valeurs.map((ligne) => {
        const fiche: Fiche = {}
        ligne.forEach((v, i) => {
          if (v !== null) fiche[champs[i]] = v
        })
        return fiche
      })
      memoire = { ...reste, fiches }
    }
  } catch (err) {
    console.error("[fichier]", err)
  }
  return memoire
}

// Faux si le navigateur refuse de garder le fichier (trop gros, ou stockage bloqué).
export function garderImporte({ fiches, ...reste }: Importe): boolean {
  const champs = [...new Set(fiches.flatMap((f) => Object.keys(f)))]
  try {
    sessionStorage.setItem(CLE, JSON.stringify({ ...reste, champs, valeurs: fiches.map((f) => champs.map((c) => f[c] ?? null)) }))
    memoire = undefined
    return true
  } catch (err) {
    console.error("[fichier]", err)
    return false
  }
}

export function oublierImporte() {
  try {
    sessionStorage.removeItem(CLE)
  } catch {
    // Stockage bloqué : il n'y avait rien à oublier.
  }
  memoire = null
}

// Même réponse que le serveur, pour les mêmes adresses. null : adresse inconnue ou salarié absent.
export function repondre({ fiches, services }: Importe, chemin: string): unknown {
  if (chemin === "/api/v2/cockpit") return vueCockpit(fiches, services)
  if (chemin === "/api/v2/salaries") return vueSalaries(fiches, services)
  const [, numero, textes] = chemin.match(/^\/api\/v2\/salaries\/([^/]+)(\/textes)?$/) ?? []
  if (!numero) return null
  // Les textes des agents ne parlent que des salariés de la démo.
  if (textes) return { sentinelle: null, compass: null }
  return vueFiche(fiches, decodeURIComponent(numero))
}
