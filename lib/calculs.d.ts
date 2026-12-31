export type Fiche = Record<string, string>
export type Service = { cle: string; libelle: string }
export function vueCockpit(fiches: Fiche[], services?: Service[]): unknown
export const GROUPE_MINIMUM: number
export const FACTEURS: { cle: string; libelle: string }[]
