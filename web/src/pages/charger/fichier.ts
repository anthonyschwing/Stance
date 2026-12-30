import { lireClasseur } from "../../../../lib/excel"
import { decoder, FichierIllisible, lireCsv, type Tableau, versTableau } from "../../../../lib/import"

const POIDS_MAXIMUM = 10 * 1024 * 1024
export const EXEMPLE = "/exemple-salaries.csv"

export async function ouvrir(fichier: File): Promise<{ tableau: Tableau; feuille: string | null }> {
  if (fichier.size > POIDS_MAXIMUM) throw new FichierIllisible("Ce fichier dépasse 10 Mo.")
  const octets = await fichier.arrayBuffer()
  if (/\.(csv|txt|tsv)$/i.test(fichier.name)) return { tableau: versTableau(lireCsv(decoder(octets))), feuille: null }
  if (!/\.xlsx?$/i.test(fichier.name)) throw new FichierIllisible("Stance lit les fichiers Excel (.xlsx, .xls) et CSV.")
  // Le lecteur Excel est lourd : il n'est chargé que si on en a besoin.
  const XLSX = await import("xlsx")
  let classeur: ReturnType<typeof lireClasseur>
  try {
    classeur = lireClasseur(XLSX, octets)
  } catch (err) {
    console.error("[fichier]", err)
    throw new FichierIllisible("Ce fichier Excel ne s’ouvre pas. Enregistrez-le de nouveau, ou exportez-le en CSV.")
  }
  return { tableau: versTableau(classeur.lignes), feuille: classeur.feuille }
}

export async function ouvrirExemple(): Promise<File> {
  const res = await fetch(EXEMPLE)
  if (!res.ok) throw new Error(`${EXEMPLE} répond ${res.status}`)
  return new File([await res.blob()], "exemple-salaries.csv")
}
