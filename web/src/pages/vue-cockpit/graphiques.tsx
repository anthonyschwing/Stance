import type { ReactNode } from "react"
import { entier, pourcent } from "@/pages/accueil/format"
import { type Compte, type Connu, connu, enMinuscule, type Partie, plusHaut, points, type Rapport, typographier } from "./donnees"
import { useGlissement } from "./mouvement"

export type Choisir = (cle: string) => void
type Props = { parties: Partie[]; actif?: string; choisir?: Choisir; moyenne: number; entreprise: number }

const POSTES_AFFICHES = 10
const compte = (c: Connu) => `${entier(c.departs)} départs sur ${entier(c.effectif)}`
const bulle = (nom: string, c: Connu, entreprise: number, geste?: string) =>
  [nom.replaceAll("|", " "), `${pourcent(c.part)} de départs, ${entier(c.departs)} sur ${entier(c.effectif)}`, points(c.part - entreprise), geste].filter(Boolean).join("|")
const geste = (choisi: boolean) => (choisi ? "Cliquez pour enlever le filtre" : "Cliquez pour filtrer")
const ton = (p: Partie, actif: string | undefined, haut: Partie | undefined) =>
  actif !== undefined ? (actif === p.cle ? " rp-fort" : " rp-pale") : p.cle === haut?.cle ? " rp-fort" : ""

export function Bloc({ titre, place, dit, outil, children }: { titre: string; place: string; dit: string; outil?: ReactNode; children: ReactNode }) {
  const id = `rp-titre-${place}`
  return (
    <section className={`rp-bloc rp-bloc-${place}`} aria-labelledby={id}>
      <div className="rp-haut">
        <h2 id={id}>{titre}</h2>
        {outil}
      </div>
      <div className="rp-corps">{children}</div>
      <p className="rp-dit">{dit}</p>
    </section>
  )
}

// Ce qu'il faut retenir d'un graphique.
export function constat(parties: Partie[], actif?: string) {
  const connues = parties.filter(connu).sort((a, b) => b.part - a.part)
  const choisie = connues.find((p) => p.cle === actif)
  if (choisie) return `Filtre actif\u00a0: ${choisie.libelle}, ${compte(choisie)}. Cliquez encore pour l’enlever.`
  const [haut, bas] = [connues[0], connues.at(-1)]
  if (!haut || !bas) return "Groupes trop petits pour être comparés."
  if (connues.length === 1) return `${haut.libelle}\u00a0: ${pourcent(haut.part)} de départs. Rien d’assez grand pour comparer.`
  if (haut.part === bas.part) return `Même taux partout\u00a0: ${pourcent(haut.part)}.`
  return `${haut.libelle}\u00a0: ${pourcent(haut.part)}, soit ${compte(haut)}. C’est le taux le plus haut. ${bas.libelle} a le plus bas\u00a0: ${pourcent(bas.part)}.`
}

// Les postes peuvent être nombreux : les taux les plus hauts d'abord, sans les groupes trop petits.
export function trierPostes(parties: Partie[], actif?: string) {
  const connues = parties.filter(connu).sort((a, b) => b.part - a.part)
  const vus = connues.slice(0, POSTES_AFFICHES)
  const choisi = connues.find((p) => p.cle === actif)
  if (choisi && !vus.includes(choisi)) vus[vus.length - 1] = choisi
  return { vus, petits: parties.length - connues.length, autres: connues.length - vus.length }
}

export function Barres({ parties, actif, choisir, moyenne, entreprise, serre }: Props & { serre?: boolean }) {
  const ref = useGlissement<HTMLDivElement>()
  const max = Math.max(...parties.filter(connu).map((p) => p.part), moyenne, 1)
  const haut = plusHaut(parties)
  return (
    <div ref={ref} className={serre ? "rp-barres rp-serre" : "rp-barres"}>
      {parties.map((p) =>
        connu(p) ? (
          <button
            key={p.cle}
            type="button"
            data-cle={p.cle}
            className={`rp-ligne${ton(p, actif, haut)}`}
            aria-pressed={actif === p.cle}
            data-bulle={bulle(p.libelle, p, entreprise, geste(actif === p.cle))}
            onClick={() => choisir?.(p.cle)}
          >
            <span className="rp-nom">{p.libelle}</span>
            <span className="rp-piste">
              <span className="rp-barre" style={{ width: `${(100 * p.part) / max}%` }} />
              <span className="rp-moyenne" style={{ left: `${(100 * moyenne) / max}%` }} />
            </span>
            <span className="rp-valeur">{pourcent(p.part)}</span>
          </button>
        ) : (
          <div key={p.cle} data-cle={p.cle} className="rp-ligne rp-pale">
            <span className="rp-nom">{p.libelle}</span>
            <span className="rp-vide">Trop peu de salariés</span>
          </div>
        ),
      )}
    </div>
  )
}

export function Colonnes({ parties, actif, choisir, moyenne, entreprise }: Props) {
  const max = Math.max(...parties.filter(connu).map((p) => p.part), moyenne, 1)
  const haut = plusHaut(parties)
  return (
    <div className="rp-colonnes">
      {parties.map((p) => {
        const contenu = (
          <>
            <span className="rp-aire">
              {connu(p) ? <span className="rp-valeur">{pourcent(p.part)}</span> : <span className="rp-vide">Trop peu</span>}
              {connu(p) && <span className="rp-barre" style={{ height: `${(84 * p.part) / max}%` }} />}
              {connu(p) && <span className="rp-moyenne" style={{ bottom: `${(84 * moyenne) / max}%` }} />}
            </span>
            <span className="rp-nom">{p.libelle}</span>
          </>
        )
        const classe = `rp-colonne${connu(p) ? ton(p, actif, haut) : " rp-pale"}`
        if (!connu(p)) return <div key={p.cle} className={classe}>{contenu}</div>
        if (!choisir) return <div key={p.cle} className={`${classe} rp-vif`} data-bulle={bulle(`Note ${p.libelle}`, p, entreprise)}>{contenu}</div>
        return (
          <button key={p.cle} type="button" className={`${classe} rp-vif`} aria-pressed={actif === p.cle} data-bulle={bulle(p.libelle, p, entreprise, geste(actif === p.cle))} onClick={() => choisir(p.cle)}>
            {contenu}
          </button>
        )
      })}
    </div>
  )
}

export function Ecarts({ ecarts }: { ecarts: Rapport["ecarts"] }) {
  const max = Math.max(...ecarts.map((e) => e.avec.part), 1)
  if (!ecarts.length) return <p className="rp-vide">Groupes trop petits, ou aucun écart dans ce sens.</p>
  return (
    <>
      <ul className="rp-ecarts">
        {ecarts.map(({ cle, libelle, avec, sans }) => (
          <li key={cle} data-bulle={`${typographier(libelle)}|Concernés\u00a0: ${compte(avec)}|Les autres\u00a0: ${compte(sans)}`}>
            <span className="rp-nom">{typographier(libelle)}</span>
            <span className="rp-valeur">
              {pourcent(avec.part)} <span className="rp-vide">contre {pourcent(sans.part)}</span>
            </span>
            <span className="rp-axe">
              <i style={{ left: `${(100 * sans.part) / max}%`, width: `${(100 * (avec.part - sans.part)) / max}%` }} />
              <span className="rp-point rp-point-sans" style={{ left: `${(100 * sans.part) / max}%` }} />
              <span className="rp-point" style={{ left: `${(100 * avec.part) / max}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <p className="rp-legende">
        <span>
          <i />
          Salariés concernés
        </span>
        <span>
          <i className="rp-point-sans" />
          Les autres
        </span>
      </p>
    </>
  )
}
export const constatEcarts = (ecarts: Rapport["ecarts"]) =>
  ecarts.length
    ? `Plus grand écart\u00a0: ${enMinuscule(typographier(ecarts[0].libelle))}. C’est une piste à vérifier sur le terrain, pas une cause prouvée.`
    : "Élargissez le groupe pour comparer."

const teinte = (part: number) => (part >= 30 ? 4 : part >= 20 ? 3 : part >= 10 ? 2 : 1)

export function CarteCroisee({ d, choisir }: { d: Rapport; choisir: (service: string, anciennete: string) => void }) {
  const tranches = d.decoupages.anciennete ?? []
  const choisie = (s: string, a: string) => d.filtres.service?.cle === s && d.filtres.anciennete?.cle === a
  return (
    <table className={d.carte.length > 4 ? "rp-carte rp-serre" : "rp-carte"}>
      <thead>
        <tr>
          <td />
          {d.tranches.map((t) => (
            <th key={t} scope="col">
              {t}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {d.carte.map((l) => (
          <tr key={l.cle}>
            <th scope="row">{l.libelle}</th>
            {l.cases.map((c: Compte, i) => {
              const { cle: a, libelle } = tranches[i]
              const nom = `${l.libelle}, ${libelle}`
              return (
                <td key={a}>
                  {connu(c) ? (
                    <button
                      type="button"
                      className={`rp-case rp-c${teinte(c.part)}`}
                      aria-pressed={choisie(l.cle, a)}
                      aria-label={`${nom}\u00a0: ${pourcent(c.part)}, ${compte(c)}`}
                      data-bulle={bulle(nom, c, d.entreprise.part, choisie(l.cle, a) ? "Cliquez pour enlever le filtre" : "Cliquez pour voir ce groupe")}
                      onClick={() => choisir(l.cle, a)}
                    >
                      {pourcent(c.part)}
                    </button>
                  ) : (
                    <span className="rp-case rp-c0">Trop peu</span>
                  )}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
export function constatCarte(d: Rapport) {
  const cases = d.carte.flatMap((l) => l.cases.map((c, i) => ({ ...c, cle: `${l.cle}-${i}`, libelle: `${l.libelle}, ${d.tranches[i]}` })))
  const haut = plusHaut(cases)
  return haut ? `${haut.libelle}\u00a0: ${compte(haut)}. C’est la case la plus haute.` : "Groupes trop petits pour être croisés."
}
