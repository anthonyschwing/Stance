import type { Fiche, Service } from "./calculs"
export type Champ = { cle: string; groupe: "indispensable" | "score" | "fiche"; critere?: string; libelle: string; attendu: string }
export type Tableau = { colonnes: string[]; lignes: string[][] }
export type Choix = Record<string, string | null>
export type Examen = { lues: number; vides: number; illisibles: number; illisible: string | null; exemples: string[]; utilisable: boolean }
export const CHAMPS: Champ[]
export class FichierIllisible extends Error {}
export function decoder(octets: ArrayBuffer | Uint8Array): string
export function lireCsv(contenu: string): string[][]
export function versTableau(lignes: unknown[][]): Tableau
export function proposer(tableau: Tableau): Choix
export function verifier(tableau: Tableau, choix: Choix): {
  examens: Record<string, Examen | null>
  manquants: string[]
  criteresAbsents: string[]
  criteres: number
  scoreMaximum: number
  pret: boolean
}
export function convertir(tableau: Tableau, choix: Choix): {
  fiches: Fiche[]
  services: Service[]
  ignorees: number
  renumerotes: boolean
  criteresAbsents: string[]
  scoreMaximum: number
}
