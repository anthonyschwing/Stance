import { type ReactNode, useState } from "react"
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

// Un anneau montre une répartition : sur tous les départs, combien viennent de chaque service.
// Au-delà de six services, il ne se lit plus : ce sont des barres.
export const ANNEAU_MAXIMUM = 6
const COULEURS = ["#5b2bc4", "#1e1433", "#a98bee", "#d9cffa", "#7a6b99", "#c3277d"]
const ECART = 0.9

export function Anneau({ parties, actif, choisir, entreprise }: Omit<Props, "moyenne">) {
  const [vise, setVise] = useState<string>()
  const connues = parties.filter(connu)
  const total = connues.reduce((s, p) => s + p.departs, 0)
  const centre = connues.find((p) => p.cle === (vise ?? actif))
  let debut = 0
  const parts = connues.map((p) => {
    const taille = total ? (100 * p.departs) / total : 0
    const part = { ...p, taille, debut }
    debut += taille
    return part
  })
  const couleur = (cle: string) => COULEURS[parties.findIndex((p) => p.cle === cle)]
  const efface = (cle: string) => (vise ?? actif) !== undefined && (vise ?? actif) !== cle
  const texte = (p: Partie & Connu, taille: number) =>
    [p.libelle.replaceAll("|", " "), `${pourcent(taille)} de tous les départs, ${entier(p.departs)} sur ${entier(total)}`, `Taux du service\u00a0: ${pourcent(p.part)}`, points(p.part - entreprise), geste(actif === p.cle)].join("|")
  return (
    <div className="rp-anneau">
      <div className="rp-rond">
        <svg viewBox="0 0 42 42" aria-hidden="true">
          {parts.map((p) => (
            <circle
              key={p.cle}
              cx="21"
              cy="21"
              r="15.915"
              stroke={couleur(p.cle)}
              style={{ strokeDasharray: `${Math.max(0, p.taille - ECART)} ${100 - Math.max(0, p.taille - ECART)}`, strokeDashoffset: -p.debut, opacity: efface(p.cle) ? 0.3 : 1 }}
              data-bulle={texte(p, p.taille)}
              onMouseEnter={() => setVise(p.cle)}
              onMouseLeave={() => setVise(undefined)}
              onClick={() => choisir?.(p.cle)}
            />
          ))}
        </svg>
        <p>
          <b>{entier(centre ? centre.departs : total)}</b>
          départs
        </p>
      </div>
      <ul>
        {parties.map((p) => {
          const part = parts.find((x) => x.cle === p.cle)
          return (
            <li key={p.cle}>
              {part ? (
                <button
                  type="button"
                  className={actif === p.cle ? "rp-fort" : undefined}
                  aria-pressed={actif === p.cle}
                  data-bulle={texte(part, part.taille)}
                  onMouseEnter={() => setVise(p.cle)}
                  onMouseLeave={() => setVise(undefined)}
                  onClick={() => choisir?.(p.cle)}
                >
                  <i style={{ background: couleur(p.cle) }} />
                  <span className="rp-nom">{p.libelle}</span>
                  <span className="rp-valeur">{pourcent(part.taille)}</span>
                  <span className="rp-vide">
                    {entier(part.departs)} départs, taux de {pourcent(part.part)}
                  </span>
                </button>
              ) : (
                <p>
                  <span className="rp-nom">{p.libelle}</span>
                  <span className="rp-vide">Trop peu de salariés</span>
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// Le plus grand nombre de départs et le taux le plus haut ne désignent pas toujours le même service.
export function constatAnneau(parties: Partie[], actif?: string) {
  const connues = parties.filter(connu)
  if (actif !== undefined || connues.length < 2) return constat(parties, actif)
  const reserve = connues.length < parties.length ? " Sans les services trop petits." : ""
  const nombre = [...connues].sort((a, b) => b.departs - a.departs)[0]
  const taux = plusHaut(connues) as Partie & Connu
  if (nombre.departs === 0) return "Aucun départ dans ces services."
  return nombre.cle === taux.cle
    ? `${nombre.libelle} a le plus de départs, ${entier(nombre.departs)}, et aussi le taux le plus haut\u00a0: ${pourcent(taux.part)}.${reserve}`
    : `${nombre.libelle} compte le plus de départs, ${entier(nombre.departs)}. Mais ${taux.libelle} a le taux le plus haut\u00a0: ${pourcent(taux.part)}.${reserve}`
}

const ans = (n: number) => (n === 0 ? "moins d’un an" : `${n} an${n > 1 ? "s" : ""}`)
const periode = ({ de, a }: { de: number; a: number }) => (de === a ? ans(de) : `${de} à ${ans(a)}`)

// Une courbe montre une évolution : le taux, année d'ancienneté après année d'ancienneté.
export function Courbe({ d, choisir }: { d: Rapport; choisir: Choisir }) {
  const tranches = d.decoupages.anciennete ?? []
  const actif = d.filtres.anciennete?.cle
  const largeur = 100 / tranches.length
  const max = Math.max(...d.courbe.map((p) => p.part), d.groupe.part, 1)
  const haut = (part: number) => (82 * part) / max
  const sommets = tranches.flatMap((t, k) => {
    const ici = d.courbe.filter((p) => p.tranche === t.cle)
    return ici.map((p, i) => ({ ...p, x: (k + (i + 0.5) / ici.length) * largeur, y: haut(p.part), k }))
  })
  // Une tranche trop petite coupe la ligne : on ne relie pas par-dessus un trou.
  const lignes: (typeof sommets)[] = []
  for (const p of sommets) {
    const avant = lignes.at(-1)?.at(-1)
    if (avant && p.k - avant.k <= 1) lignes.at(-1)!.push(p)
    else lignes.push([p])
  }
  const pic = [...sommets].sort((a, b) => b.part - a.part)[0]
  const trace = (l: typeof sommets) => l.map((p) => `${p.x},${100 - p.y}`).join(" ")
  return (
    <div className="rp-courbe">
      <div className="rp-bandes">
        {tranches.map((t) => (
          <button key={t.cle} type="button" disabled={!connu(t)} className={actif === undefined ? undefined : actif === t.cle ? "rp-fort" : "rp-pale"} aria-pressed={actif === t.cle}
            data-bulle={connu(t) ? bulle(t.libelle, t, d.entreprise.part, geste(actif === t.cle)) : undefined} onClick={() => choisir(t.cle)}>
            <span className="rp-nom">{t.libelle}</span>
            <span className={connu(t) ? "rp-valeur" : "rp-vide"}>{connu(t) ? pourcent(t.part) : "Trop peu"}</span>
          </button>
        ))}
      </div>
      <div className="rp-trace" key={sommets.map((p) => `${p.de}-${p.part}`).join()}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {lignes.filter((l) => l.length > 1).map((l) => (
            <g key={l[0].x}>
              <polygon points={`${l[0].x},100 ${trace(l)} ${l.at(-1)!.x},100`} />
              <polyline points={trace(l)} />
            </g>
          ))}
        </svg>
        <span className="rp-moyenne" style={{ bottom: `${haut(d.groupe.part)}%` }} />
        {sommets.map((p) => (
          <span key={p.x} className={p === pic ? "rp-sommet rp-pic" : "rp-sommet"} style={{ left: `${p.x}%`, bottom: `${p.y}%` }} data-bulle={bulle(periode(p).replace(/^m/, "M"), p, d.entreprise.part)} onClick={() => choisir(p.tranche)}>
            {p === pic && <b className="rp-valeur">{pourcent(p.part)}</b>}
          </span>
        ))}
      </div>
    </div>
  )
}
export function constatCourbe(d: Rapport) {
  const actif = d.filtres.anciennete?.cle
  const tranches = d.decoupages.anciennete ?? []
  const pic = [...d.courbe].sort((a, b) => b.part - a.part)[0]
  if (actif !== undefined || !pic || pic.part === 0) return constat(tranches, actif)
  const fin = tranches.at(-1)
  const suite = fin && connu(fin) && pic.tranche !== fin.cle ? ` ${fin.libelle}\u00a0: ${pourcent(fin.part)}.` : ""
  return `Le pic\u00a0: ${periode(pic)} d’ancienneté, avec ${pourcent(pic.part)} de départs, ${entier(pic.departs)} sur ${entier(pic.effectif)}.${suite}`
}

const enDate = (mois: string) => new Date(Date.UTC(+mois.slice(0, 4), +mois.slice(5) - 1, 1))
export const nommerMois = (mois: string, month: "long" | "short" = "long") => enDate(mois).toLocaleDateString("fr-FR", { month, year: "numeric", timeZone: "UTC" })
const departs = (n: number) => `${entier(n)} départ${n > 1 ? "s" : ""}`
const somme = (l: { departs: number }[]) => l.reduce((s, m) => s + m.departs, 0)

// Les départs dans le temps : un nombre par mois, pas un taux.
export function Temps({ mois }: { mois: NonNullable<Rapport["temps"]> }) {
  const max = Math.max(...mois.map((m) => m.departs), 1)
  const moyenne = somme(mois) / mois.length
  const points = mois.map((m, i) => ({ ...m, x: (100 * (i + 0.5)) / mois.length, y: (80 * m.departs) / max }))
  const pic = [...points].sort((a, b) => b.departs - a.departs)[0]
  const trace = points.map((p) => `${p.x},${100 - p.y}`).join(" ")
  // Un repère par trimestre, ou par semestre quand la période est longue.
  const pas = mois.length > 24 ? 6 : 3
  return (
    <div className="rp-courbe rp-temps">
      <div className="rp-trace" key={trace}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polygon points={`${points[0].x},100 ${trace} ${points.at(-1)!.x},100`} />
          <polyline points={trace} />
        </svg>
        <span className="rp-moyenne" style={{ bottom: `${(80 * moyenne) / max}%` }} />
        {points.map((p, i) => (
          <span key={p.mois} className={p === pic ? "rp-sommet rp-pic" : "rp-sommet"} style={{ left: `${p.x}%`, bottom: `${p.y}%` }} data-bulle={`${nommerMois(p.mois).replace(/^./, (l) => l.toUpperCase())}|${departs(p.departs)}|Moyenne\u00a0: ${moyenne.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} par mois`}>
            {p === pic && p.departs > 0 && <b className={i === 0 ? "rp-valeur rp-au-bord" : "rp-valeur"}>{p.departs}</b>}
          </span>
        ))}
      </div>
      <div className="rp-reperes" aria-hidden="true">
        {points.map((p) => (enDate(p.mois).getUTCMonth() % pas === 0 ? <span key={p.mois} style={{ left: `${p.x}%` }}>{nommerMois(p.mois, "short")}</span> : null))}
      </div>
    </div>
  )
}
export function constatTemps(mois: NonNullable<Rapport["temps"]>) {
  const pic = [...mois].sort((a, b) => b.departs - a.departs)[0]
  if (pic.departs === 0) return "Aucun départ daté dans ce groupe."
  const egaux = mois.filter((m) => m.departs === pic.departs)
  const sommet = egaux.length === 2
    ? `Les pics\u00a0: ${egaux.map((m) => nommerMois(m.mois)).join(" et ")}, ${departs(pic.departs)} chacun.`
    : egaux.length > 2 ? `Jamais plus de ${departs(pic.departs)} par mois.` : `Le pic\u00a0: ${nommerMois(pic.mois)}, ${departs(pic.departs)}.`
  if (mois.length < 24) return sommet
  return `${departs(somme(mois.slice(-12)))} sur les 12 derniers mois, contre ${entier(somme(mois.slice(-24, -12)))} sur les 12 mois d’avant. ${sommet}`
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
