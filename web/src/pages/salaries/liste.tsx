import { useEffect, useMemo, useRef, type ReactNode } from "react"
import { BARRES, SCORE_MAX } from "@/pages/accueil/echantillon"
import { lireImporte } from "@/pages/commun/importe"
import { typographier } from "@/pages/vue-cockpit/donnees"
import { remplacer } from "./adresse"
import type { Liste, Salarie } from "./donnees"
import { ecrireFiltres, type Filtres, filtrer, nettoyer, PAR_PAGE, SEUIL } from "./filtres"
import { Lien } from "./lien"
import { Titre } from "./titre"
import { anciennete, NIVEAUX, titreListe } from "./textes"

// Fichier du visiteur : même tirage régulier que l'échantillon de la démo (scripts/accueil-donnees.js).
function echantillonner(liste: Liste) {
  const tries = [...liste.salaries].sort((a, b) => a.score - b.score)
  const n = Math.min(BARRES.length, tries.length)
  const barres = Array.from({ length: n }, (_, i) => {
    const { score } = tries[Math.floor(((i + 0.5) * tries.length) / n)]
    return { id: i, score, mobile: i % 3 === 1, hauteur: Math.min(1.1, Math.max(0.05, score / SCORE_MAX)) }
  })
  return n === 60 ? barres.map((_, i) => barres[(i * 23) % 60]) : barres
}

function Barres({ seuil, liste }: { seuil: number; liste: Liste }) {
  const barres = useMemo(() => (lireImporte() ? echantillonner(liste) : BARRES), [liste])
  return (
    <div className="ac-barres sl-barres" aria-hidden="true">
      {barres.map((b) => (
        <span
          key={b.id}
          className={`ac-barre${b.score >= seuil ? " ac-barre-penchee" : ""}${b.mobile ? "" : " sl-grand-ecran"}`}
          style={{ "--h": b.hauteur } as React.CSSProperties}
        >
          <span className="ac-trait" />
        </span>
      ))}
    </div>
  )
}

function Choix({ libelle, valeur, changer, children }: { libelle: string; valeur: string; changer: (v: string) => void; children: ReactNode }) {
  return (
    <label className="sl-champ">
      {libelle}
      <select value={valeur} onChange={(e) => changer(e.target.value)}>
        {children}
      </select>
    </label>
  )
}

// Rôles explicites : sur mobile, chaque ligne devient un bloc et perdrait son sens de tableau.
function Tableau({ salaries, liste, suite }: { salaries: Salarie[]; liste: Liste; suite: string }) {
  const raisons = new Map(liste.raisons.map((r) => [r.cle, typographier(r.libelle)]))
  return (
    <table className="sl-table" role="table" aria-label="Salariés, du score le plus haut au plus bas">
      <thead role="rowgroup">
        <tr role="row">
          {["Salarié", "Poste", "Service", "Ancienneté", "Raison principale", "Score"].map((t) => (
            <th key={t} role="columnheader" scope="col">
              {t}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {salaries.map((s) => (
          <tr key={s.numero} role="row">
            <td role="cell" className="sl-numero">
              <Lien href={`/salaries/${s.numero}${suite}`}>n°&nbsp;{s.numero}</Lien>
            </td>
            <td role="cell" className="sl-poste">{s.poste}</td>
            <td role="cell" className="sl-service">{s.service}</td>
            <td role="cell" className="sl-anciennete">{anciennete(s.anciennete)}</td>
            <td role="cell" className="sl-raison">{s.raison ? raisons.get(s.raison) : "Aucune"}</td>
            <td role="cell" className="sl-score">
              <b>{s.score}</b> <span>{NIVEAUX[s.niveau]}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Vide({ liste, filtres, suite }: { liste: Liste; filtres: Filtres; suite: string }) {
  const { numero } = filtres
  if (!numero) return <p>Aucun salarié ne correspond. Baissez le score ou élargissez les filtres.</p>
  if (!liste.salaries.some((s) => s.numero === Number(numero)))
    return <p>Aucun salarié présent ne porte le n°&nbsp;{numero}.</p>
  return (
    <p>
      Le salarié n°&nbsp;{Number(numero)} est présent, mais hors du score ou des filtres choisis.{" "}
      <Lien href={`/salaries/${Number(numero)}${suite}`}>Ouvrir sa fiche</Lien>
    </p>
  )
}

export function VueListe({ liste, filtres: demandes }: { liste: Liste; filtres: Filtres }) {
  const filtres = nettoyer(demandes, liste)
  const trouves = filtrer(liste, filtres)
  const affiches = trouves.slice(0, filtres.lignes)
  const suite = ecrireFiltres(filtres)
  const tableau = useRef<HTMLDivElement>(null)
  const aFocaliser = useRef<number | null>(null)

  const changer = (nouveaux: Partial<Filtres>) =>
    remplacer(`/salaries${ecrireFiltres({ ...filtres, lignes: PAR_PAGE, ...nouveaux })}`)

  // Après « Afficher les suivants », le clavier reprend à la première ligne ajoutée.
  useEffect(() => {
    if (aFocaliser.current === null) return
    tableau.current?.querySelectorAll<HTMLAnchorElement>("tbody a")[aFocaliser.current]?.focus({ preventScroll: true })
    aFocaliser.current = null
  }, [filtres.lignes])

  return (
    <>
      <section className="ac-aplat-lavande ck-ouverture sl-ouverture">
        <div className="ac-cadre">
          <div className="sl-reglage">
            <Titre aria-live="polite">
              {titreListe(trouves.length)}
            </Titre>
            <div>
              <label htmlFor="seuil">À partir d’un score de {filtres.seuil}</label>
              <input
                id="seuil"
                type="range"
                min={SEUIL.min}
                max={SEUIL.max}
                step={SEUIL.pas}
                value={filtres.seuil}
                aria-valuetext={`${filtres.seuil} sur 100`}
                onChange={(e) => changer({ seuil: Number(e.target.value) })}
              />
            </div>
          </div>
          <Barres seuil={filtres.seuil} liste={liste} />
        </div>
      </section>

      <section className="sl-liste">
        <div className="ac-cadre">
          <div className="sl-filtres" role="group" aria-label="Filtres">
            <Choix libelle="Service" valeur={filtres.service} changer={(service) => changer({ service })}>
              <option value="">Tous</option>
              {liste.services.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Choix>
            <Choix libelle="Ancienneté" valeur={filtres.anciennete} changer={(v) => changer({ anciennete: v })}>
              <option value="">Toutes</option>
              {liste.tranches.map((t) => (
                <option key={t.cle} value={t.cle}>
                  {t.libelle}
                </option>
              ))}
            </Choix>
            <Choix libelle="Raison principale" valeur={filtres.raison} changer={(raison) => changer({ raison })}>
              <option value="">Toutes</option>
              {liste.raisons.map((r) => (
                <option key={r.cle} value={r.cle}>
                  {typographier(r.libelle)}
                </option>
              ))}
            </Choix>
            <label className="sl-champ">
              Numéro
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="Rechercher"
                value={filtres.numero}
                onChange={(e) => changer({ numero: e.target.value.replace(/\D/g, "").slice(0, 7) })}
              />
            </label>
          </div>

          <div ref={tableau}>
            {affiches.length > 0 ? (
              <Tableau salaries={affiches} liste={liste} suite={suite} />
            ) : (
              <Vide liste={liste} filtres={filtres} suite={suite} />
            )}
          </div>

          {affiches.length > 0 && (
            <div className="sl-suite">
              <p role="status">
                {affiches.length} sur {trouves.length}
              </p>
              {affiches.length < trouves.length && (
                <button
                  type="button"
                  className="sl-lien"
                  onClick={() => {
                    aFocaliser.current = affiches.length
                    changer({ lignes: affiches.length + PAR_PAGE })
                  }}
                >
                  Afficher les suivants
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
