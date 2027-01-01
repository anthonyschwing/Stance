import { useEffect, useRef, useState } from "react"
import { entier, pourcent } from "@/pages/accueil/format"
import { type Bloc, type DemandeTableau, type Groupe, lireTableau, type VueTableau } from "./donnees"
import "./tableau.css"

const CENT = Array.from({ length: 100 }, (_, i) => i)

// Le tableau de bord. Un clic sur une barre change le groupe, et le serveur recalcule tout.
export function Tableau({ demande, changer, surLecture }: { demande: DemandeTableau; changer: (d: DemandeTableau) => void; surLecture: (v: VueTableau) => void }) {
  const [vue, setVue] = useState<VueTableau>()
  const [erreur, setErreur] = useState("")
  const [essai, setEssai] = useState(0)
  const [enTaux, setEnTaux] = useState(true)
  const raconter = useRef(surLecture)
  useEffect(() => {
    raconter.current = surLecture
  })
  useEffect(() => {
    const arret = new AbortController()
    lireTableau(demande, arret.signal)
      .then((v) => {
        if (arret.signal.aborted) return
        setVue(v)
        setErreur("")
        raconter.current(v)
      })
      .catch((err) => !arret.signal.aborted && setErreur((err as Error).message))
    return () => arret.abort()
  }, [demande, essai])

  if (erreur)
    return (
      <div className="tb">
        <p role="alert">{erreur}</p>
        <button type="button" className="ac-bouton" onClick={() => setEssai((n) => n + 1)}>
          Réessayer
        </button>
      </div>
    )
  if (!vue) return <div className="tb"><p>Calcul en cours…</p></div>

  const poserGroupe = (groupe: Groupe) => changer({ ...demande, groupe, titre: null })
  const retirerFiltre = (critere: string) => poserGroupe(Object.fromEntries(Object.entries(demande.groupe).filter(([c]) => c !== critere)))
  const barres = vue.blocs.flatMap((b) => b.lignes)
  // La même échelle partout : deux barres de deux graphiques se comparent.
  const maximum = Math.max(1, ...barres.map((l) => (enTaux ? l.part : l.departs)))

  return (
    <article className="tb" aria-busy={vue.groupe !== demande.groupe && JSON.stringify(vue.groupe) !== JSON.stringify(demande.groupe)}>
      <div className="tb-tete">
        <h2>{demande.titre ?? vue.nom}</h2>
        <button type="button" className="ac-bouton" onClick={imprimer}>
          Exporter en PDF
        </button>
      </div>
      <Resume vue={vue} />
      <div className="tb-outils">
        <p>{vue.noms.length ? "Tout le tableau suit votre choix." : "Cliquez sur une barre, tout le tableau suit."}</p>
        <div>
          {vue.noms.map((n) => (
            <button key={n.critere} type="button" className="tb-filtre" aria-label={`Retirer le filtre ${n.nom}`} onClick={() => retirerFiltre(n.critere)}>
              {n.nom}
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          ))}
          <div className="tb-mesure" role="group" aria-label="Ce que montrent les barres">
            <button type="button" aria-pressed={enTaux} onClick={() => setEnTaux(true)}>
              Taux
            </button>
            <button type="button" aria-pressed={!enTaux} onClick={() => setEnTaux(false)}>
              Nombre
            </button>
          </div>
        </div>
      </div>
      <div className="tb-graphiques">
        {vue.blocs.map((b) => (
          <Graphique
            key={b.critere}
            bloc={b}
            enTaux={enTaux}
            maximum={maximum}
            choisir={(valeurs, choisi) => (choisi ? retirerFiltre(b.critere) : poserGroupe({ ...demande.groupe, [b.critere]: valeurs }))}
            retirer={vue.blocs.length > 1 ? () => changer({ ...demande, graphiques: demande.graphiques.filter((g) => g !== b.critere) }) : undefined}
          />
        ))}
      </div>
      <p className="tb-note">
        Données fictives, IBM HR Analytics. Un groupe de moins de {vue.minimum} personnes est réuni à un autre, pour ne désigner personne. Les
        données ne disent ni la période, ni le motif des départs, et un écart n’est pas une preuve.
      </p>
    </article>
  )
}

function imprimer() {
  // Le navigateur propose le titre de la page comme nom de fichier.
  const avant = document.title
  document.title = "Tableau de bord Stance"
  window.print()
  document.title = avant
}

function Resume({ vue }: { vue: VueTableau }) {
  const t = vue.total
  if (!t)
    return (
      <section className="tb-resume" aria-label="Résumé">
        <p className="tb-fort">{vue.lecture}</p>
      </section>
    )
  const rond = Math.round(t.part)
  const sens = t.part > vue.entreprise ? "C’est plus que" : t.part < vue.entreprise ? "C’est moins que" : "C’est autant que"
  return (
    <section className="tb-resume" aria-label="Résumé">
      <div className="tb-cent" role="img" aria-label={`${rond} départs sur 100 salariés`}>
        {CENT.map((i) => (
          <span key={i} className={i < rond ? "tb-parti" : undefined} />
        ))}
      </div>
      <div>
        <p className="tb-fort">
          Sur 100 {vue.noms.length ? "personnes de ce groupe" : "salariés"}, {rond} sont {vue.noms.length ? "parties" : "partis"}.
        </p>
        <p>
          {entier(t.departs)} départs sur {entier(t.effectif)} salariés, soit {pourcent(t.part)}.
        </p>
        {vue.noms.length > 0 && (
          <p>
            {sens} dans toute l’entreprise&nbsp;: {pourcent(vue.entreprise)}.
          </p>
        )}
      </div>
    </section>
  )
}

function Graphique({ bloc, enTaux, maximum, choisir, retirer }: { bloc: Bloc; enTaux: boolean; maximum: number; choisir: (v: string[], choisi: boolean) => void; retirer?: () => void }) {
  const filtre = bloc.lignes.some((l) => l.choisi)
  return (
    <section className={`tb-graphique${bloc.enColonnes ? " tb-colonnes" : ""}`}>
      <div className="tb-titre">
        <h3>{bloc.titre}</h3>
        {retirer && (
          <button type="button" className="ch-lien" aria-label={`Retirer le graphique ${bloc.titre}`} onClick={retirer}>
            Retirer
          </button>
        )}
      </div>
      {bloc.lignes.length === 0 && <p>{bloc.fixe ? `Vous regardez seulement : ${bloc.fixe}.` : "Trop peu de monde pour comparer."}</p>}
      {bloc.plusHaut && enTaux && <p className="tb-constat">Le taux le plus haut&nbsp;: {bloc.plusHaut}</p>}
      <div className="tb-barres">
        {bloc.lignes.map((l) => {
          const valeur = enTaux ? l.part : l.departs
          const forte = filtre ? l.choisi : enTaux && l.nom === bloc.plusHaut
          return (
            <button
              key={l.nom}
              type="button"
              aria-pressed={l.choisi}
              className={forte ? "tb-forte" : filtre ? "tb-pale" : undefined}
              style={{ "--part": valeur / maximum } as React.CSSProperties}
              onClick={() => choisir(l.valeurs, l.choisi)}
            >
              <span className="tb-nom">{l.nom}</span>
              <span className="tb-base">
                {entier(l.departs)} sur {entier(l.effectif)}
              </span>
              <b>{enTaux ? pourcent(l.part) : entier(l.departs)}</b>
              <span className="tb-barre" />
            </button>
          )
        })}
      </div>
    </section>
  )
}
