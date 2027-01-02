import { useEffect, useRef, useState, type DragEvent } from "react"
import { CHAMPS, type Champ, type Choix, convertir, type Examen, FichierIllisible, proposer, type Tableau, verifier } from "../../../../lib/import"
import { PiedDePage } from "@/pages/accueil/elements"
import { entier } from "@/pages/accueil/format"
import { Entete } from "@/pages/commun/entete"
import { garderImporte } from "@/pages/commun/importe"
import { EXEMPLE, ouvrir, ouvrirExemple } from "./fichier"

const GROUPES: { cle: Champ["groupe"]; titre: string; texte: string }[] = [
  { cle: "indispensable", titre: "Indispensables", texte: "Sans ces trois colonnes, Stance ne peut pas compter les départs." },
  { cle: "causes", titre: "Pour comparer", texte: "Chaque colonne permet une comparaison\u00a0: les départs avec, et sans." },
  { cle: "parcours", titre: "Pour aller plus loin", texte: "Facultatif\u00a0: le poste sert au Cockpit, les autres aux parcours d’un niveau de poste au suivant." },
]

function etat(champ: Champ, examen: Examen | null) {
  if (!examen) return { ton: champ.groupe === "indispensable" ? "alerte" : "absent", texte: "Pas dans le fichier" }
  if (!examen.utilisable)
    return {
      ton: "alerte",
      texte: examen.refus ?? `Non utilisée : Stance attend ${champ.attendu}${examen.illisible ? `, pas « ${examen.illisible} »` : ""}.`,
    }
  const oublis = [
    examen.vides > 0 && `${entier(examen.vides)} vide${examen.vides > 1 ? "s" : ""}`,
    examen.illisibles > 0 && `${entier(examen.illisibles)} non comprise${examen.illisibles > 1 ? "s" : ""}, comme « ${examen.illisible} »`,
  ].filter(Boolean)
  return {
    ton: examen.douteux ? "alerte" : "bon",
    texte: [`${entier(examen.lues)} valeurs lues`, ...oublis].join(", "),
  }
}

function Colonnes({ tableau, choix, examens, changer }: { tableau: Tableau; choix: Choix; examens: Record<string, Examen | null>; changer: (cle: string, colonne: string | null) => void }) {
  return GROUPES.map((g) => (
    <section key={g.cle} className="ch-groupe" aria-labelledby={`groupe-${g.cle}`}>
      <div>
        <h2 id={`groupe-${g.cle}`}>{g.titre}</h2>
        <p>{g.texte}</p>
      </div>
      <ul>
        {CHAMPS.filter((c) => c.groupe === g.cle).map((c) => {
          const e = etat(c, examens[c.cle])
          return (
            <li key={c.cle}>
              <label htmlFor={`champ-${c.cle}`}>{c.libelle}</label>
              <select id={`champ-${c.cle}`} value={choix[c.cle] ?? ""} aria-describedby={`etat-${c.cle}`} onChange={(ev) => changer(c.cle, ev.target.value || null)}>
                <option value="">Pas dans le fichier</option>
                {tableau.colonnes.map((nom) => (
                  <option key={nom}>{nom}</option>
                ))}
              </select>
              <p id={`etat-${c.cle}`} className={`ch-etat ch-${e.ton}`}>
                {e.texte}
                {examens[c.cle]?.utilisable && examens[c.cle]!.remarque && <span>{examens[c.cle]!.remarque}</span>}
                {examens[c.cle]?.utilisable && <span>Par exemple&nbsp;: {examens[c.cle]!.exemples.join(", ")}</span>}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  ))
}

type Lu = { nom: string; feuille: string | null; tableau: Tableau; choix: Choix }

function Verification({ lu, changer, recommencer }: { lu: Lu; changer: (cle: string, colonne: string | null) => void; recommencer: () => void }) {
  const [erreur, setErreur] = useState("")
  const titre = useRef<HTMLHeadingElement>(null)
  useEffect(() => titre.current?.focus(), [])
  const { tableau, choix } = lu
  const v = verifier(tableau, choix)
  const reconnues = CHAMPS.filter((c) => v.examens[c.cle]?.utilisable).length

  const lancer = () => {
    try {
      const { fiches, services, criteresAbsents } = convertir(tableau, choix)
      const garde = garderImporte({ nom: lu.nom, fiches, services, criteresAbsents: criteresAbsents.length })
      if (garde) location.assign("/dashboard")
      else setErreur("Votre navigateur refuse de garder ces données dans l’onglet. Essayez un fichier plus petit, ou une fenêtre normale si vous êtes en navigation privée.")
    } catch (err) {
      if (!(err instanceof FichierIllisible)) throw err
      setErreur(err.message)
    }
  }

  const remarques = [...(lu.feuille ? [`Feuille lue : « ${lu.feuille} ».`] : []), ...v.remarques]

  const probleme =
    v.manquants.length > 0
      ? `Il manque ${v.manquants.length > 1 ? "des colonnes indispensables" : "une colonne indispensable"} : ${v.manquants.join(", ")}.`
      : !v.pret
        ? "Il manque de quoi comparer : ajoutez au moins une colonne de la partie « Pour comparer »."
        : v.douteux.length > 0
          ? `Trop de valeurs non comprises, les chiffres peuvent être faux : ${v.douteux.join(", ")}.`
          : ""

  return (
    <>
      <section className="ac-aplat-lavande ck-ouverture">
        <div className="ac-cadre ch-resume">
          <div>
            <h1 ref={titre} tabIndex={-1}>
              Vérifiez vos colonnes.
            </h1>
            <p>
              <b>{lu.nom}</b>, {entier(tableau.lignes.length)} lignes. Stance a reconnu {reconnues} données sur {CHAMPS.length}.
              Corrigez ce qui ne va pas, puis ouvrez votre Cockpit.
            </p>
          </div>
          <div>
            <button type="button" className="ac-bouton" aria-disabled={!v.pret} aria-describedby="ch-bilan" onClick={() => v.pret && lancer()}>
              Voir mon Cockpit
            </button>
            <button type="button" className="ac-bouton ac-bouton-contour" onClick={recommencer}>
              Changer de fichier
            </button>
          </div>
          <p id="ch-bilan" role="status">
            {erreur || probleme || (v.criteresAbsents.length ? `Stance fera ${v.criteres} comparaisons sur ${v.criteres + v.criteresAbsents.length}, avec les colonnes trouvées.` : "Tout est là pour comparer les groupes.")}
          </p>
        </div>
      </section>
      {remarques.length > 0 && (
        <section className="ac-cadre ch-remarques" aria-labelledby="ch-adapte">
          <h2 id="ch-adapte">Ce que Stance a adapté</h2>
          <ul>
            {remarques.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </section>
      )}
      <div className="ac-cadre ch-colonnes">
        <Colonnes tableau={tableau} choix={choix} examens={v.examens} changer={(cle, colonne) => {
          setErreur("")
          changer(cle, colonne)
        }} />
      </div>
    </>
  )
}

function Depot({ deposer, exemple, erreur, occupe }: { deposer: (f: File) => void; exemple: () => void; erreur: string; occupe: boolean }) {
  const [survol, setSurvol] = useState(false)
  const choisir = useRef<HTMLInputElement>(null)
  const glisser = (e: DragEvent, dessus: boolean) => {
    e.preventDefault()
    setSurvol(dessus)
  }
  return (
    <>
      <section className="ac-aplat-lavande ck-ouverture">
        <div className="ac-cadre ch-depot">
          <div>
            <h1>Voyez Stance avec vos données.</h1>
            <p>Choisissez un fichier de salariés. Vous vérifiez les colonnes, puis le Cockpit et les groupes affichent vos chiffres.</p>
            <p className="ch-prudence">
              <b>Prenez un fichier fictif, ou dans lequel personne n’est reconnaissable.</b> Stance ne montre que
              des groupes, mais de vrais salariés doivent être prévenus avant. <a href="/confiance">Voir pourquoi</a>
            </p>
          </div>
          <div
            className={survol ? "ch-zone ch-survol" : "ch-zone"}
            onDragOver={(e) => glisser(e, true)}
            onDragLeave={(e) => glisser(e, false)}
            onDrop={(e) => {
              glisser(e, false)
              const f = e.dataTransfer.files[0]
              if (f) deposer(f)
            }}
          >
            <p>
              <b>Déposez votre fichier ici</b>
              <br />
              Excel ou CSV, un salarié par ligne
            </p>
            <input
              ref={choisir}
              id="fichier"
              type="file"
              accept=".csv,.txt,.tsv,.xlsx,.xls"
              aria-label="Choisir un fichier"
              onChange={(e) => {
                const f = e.target.files?.[0]
                // Le même fichier, corrigé, doit pouvoir être choisi de nouveau.
                e.target.value = ""
                if (f) deposer(f)
              }}
            />
            <button type="button" className="ac-bouton" disabled={occupe} onClick={() => choisir.current?.click()}>
              {occupe ? "Lecture du fichier…" : "Choisir un fichier"}
            </button>
            <p role="alert" className="ch-erreur">
              {erreur}
            </p>
          </div>
        </div>
      </section>

      <section className="ck-section">
        <div className="ac-cadre ch-essai">
          <div>
            <h2>Pas de fichier sous la main&nbsp;?</h2>
            <p>Essayez avec une entreprise inventée de 420 salariés.</p>
            <div className="ck-actions">
              <button type="button" className="ac-bouton" disabled={occupe} onClick={exemple}>
                Essayer avec l’exemple
              </button>
              <a className="ac-bouton ac-bouton-contour" href={EXEMPLE} download>
                Télécharger l’exemple
              </a>
            </div>
          </div>
          <div>
            <h2>Votre fichier ne quitte pas votre appareil</h2>
            <ul>
              <li>Votre navigateur le lit et fait les calculs. Rien n’est envoyé à Stance.</li>
              <li>Seules les colonnes choisies sont gardées. Les noms et les numéros de salariés ne le sont jamais.</li>
              <li>Tout disparaît quand vous fermez l’onglet, ou quand vous revenez à la démo.</li>
            </ul>
          </div>
        </div>
      </section>
    </>
  )
}

export function Charger() {
  const [lu, setLu] = useState<Lu | null>(null)
  const [erreur, setErreur] = useState("")
  const [occupe, setOccupe] = useState(false)

  const lire = async (source: File | (() => Promise<File>)) => {
    setErreur("")
    setOccupe(true)
    try {
      const fichier = typeof source === "function" ? await source() : source
      const { tableau, feuille } = await ouvrir(fichier)
      setLu({ nom: fichier.name, feuille, tableau, choix: proposer(tableau) })
      window.scrollTo({ top: 0, behavior: "instant" })
    } catch (err) {
      if (!(err instanceof FichierIllisible)) console.error("[fichier]", err)
      setErreur(err instanceof FichierIllisible ? err.message : "Le fichier n’a pas pu être lu. Réessayez.")
    } finally {
      setOccupe(false)
    }
  }

  return (
    <>
      <Entete page="charger" />
      <main id="contenu" tabIndex={-1}>
        {lu ? (
          <Verification
            lu={lu}
            changer={(cle, colonne) => setLu({ ...lu, choix: { ...lu.choix, [cle]: colonne } })}
            recommencer={() => setLu(null)}
          />
        ) : (
          <Depot deposer={lire} exemple={() => lire(ouvrirExemple)} erreur={erreur} occupe={occupe} />
        )}
      </main>
      <PiedDePage />
    </>
  )
}
