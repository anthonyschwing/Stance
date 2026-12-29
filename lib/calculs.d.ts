export type Fiche = Record<string, string>
export type Service = { cle: string; libelle: string }
export const BAREME: { cle: string; points: number; libelle: string }[]
export function vueCockpit(fiches: Fiche[], services?: Service[]): unknown
