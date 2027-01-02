import type { Fiche, Service } from "./calculs"
export type Filtres = Partial<Record<"service" | "poste" | "anciennete" | "heures", string>>
export class FiltreInconnu extends Error {}
export function vueRapport(fiches: Fiche[], services?: Service[], filtres?: Filtres): unknown
