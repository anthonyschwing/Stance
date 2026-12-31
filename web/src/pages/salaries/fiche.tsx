import { useEffect, useMemo, useState } from "react"
import { Arrivee } from "@/pages/accueil/agents"
import { lireImporte } from "@/pages/commun/importe"
import { typographier } from "@/pages/vue-cockpit/donnees"
import { aller } from "./adresse"
import { cheminFiche, type Compass, type Fiche, lire, type Liste, type Textes, useLecture } from "./donnees"
import { Etoile } from "./etoile"
import { ecrireFiltres, type Filtres, filtrer } from "./filtres"
import { Lien } from "./lien"
import { Message, Panne } from "./message"
import { Titre } from "./titre"
import { anciennete, annees, composer, CRITERES, enumerer, LEVIERS, NIVEAUX, NOTES } from "./textes"

const uneDecimale = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })

function Appuis({ fiche }: { fiche: Fiche }) {
  // La note choisie ne vaut que pour le salarié affiché.
  const [choix, setChoix] = useState({ numero: fiche.numero, k: -1, tour: 0 })
  const choisie = choix.numero === fiche.numero ? choix.k : -1
  const choisir = (k: number) => setChoix((c) => ({ numero: fiche.numero, k: k === choisie ? -1 : k, tour: c.tour + 1 }))
  const valeurs = useMemo(() => fiche.notes.map((n) => n.valeur), [fiche])
  const phrases = (garder: (note: number) => boolean) =>
    fiche.notes.filter((n) => garder(n.valeur)).map((n) => NOTES[n.cle].phrase)

  return (
    <section className="ck-section ac-aplat-clair">
      <div className="ac-cadre">
        <h2>Points d’appui et points à aborder</h2>
        <div className="sl-appuis">
          <div>
            <Etoile notes={fiche.notes} valeurs={valeurs} choisie={choisie} tour={choix.tour} choisir={choisir} />
            <p className="sl-legende">
              <span>
                <i className="sl-trait-salarie" />
                Ce salarié
              </span>
              <span>
                <i className="sl-trait-service" />
                Moyenne du service {fiche.service}
              </span>
            </p>
          </div>
          <div>
            <p>
              <b>À aborder&nbsp;:</b> {enumerer(phrases((n) => n <= 2), "aucune note basse")}.
            </p>
            <p>
              <b>Points d’appui&nbsp;:</b> {enumerer(phrases((n) => n >= 3), "aucune note haute")}.
            </p>
            <table className={choisie >= 0 ? "sl-tableau sl-notes sl-notes-choix" : "sl-tableau sl-notes"}>
              <thead>
                <tr>
                  <th scope="col">Note</th>
                  <th scope="col">Ce salarié</th>
                  <th scope="col">Service</th>
                </tr>
              </thead>
              <tbody>
                {fiche.notes.map((n, k) => (
                  <tr key={n.cle} className={k === choisie ? "sl-note-choisie" : undefined}>
                    <th scope="row">
                      <button type="button" aria-pressed={k === choisie} onClick={() => choisir(k)}>
                        {NOTES[n.cle].lignes.join(" ").trim()}
                      </button>
                    </th>
                    <td>
                      <b>{n.valeur}</b> sur&nbsp;4
                    </td>
                    <td>{uneDecimale(n.moyenne)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="ck-note">
              Une base de travail pour préparer un échange, pas le reflet du terrain. Notes de 1 à 4 issues{" "}
              {lireImporte() ? "de votre fichier" : "du fichier IBM"}, à ne jamais utiliser pour classer.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Raisons({ fiche }: { fiche: Fiche }) {
  return (
    <section className="ck-section">
      <div className="ac-cadre sl-raisons">
        <h2>Pourquoi ce score</h2>
        {fiche.points.length === 0 ? (
          <p>Aucun critère du barème ne s’applique.</p>
        ) : (
          <ul>
            {fiche.points.map((p) => (
              <li key={p.cle}>
                <span>{typographier(p.libelle)}</span>
                <span className="sl-piste" aria-hidden="true">
                  <span className="ck-trait ck-trait-avec" style={{ width: `${(100 * p.points) / fiche.pointsMaximum}%` }} />
                </span>
                <b>{p.points}&nbsp;points</b>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function Mesure({ libelle, score, niveau, simule }: { libelle: string; score: number; niveau: string; simule?: boolean }) {
  return (
    <div className="sl-mesure">
      <p>
        <span>{libelle}</span>
        <b>{score}</b>
        <span>Risque {NIVEAUX[niveau].toLowerCase()}</span>
      </p>
      <span className="sl-jauge" aria-hidden="true">
        <span className={simule ? "sl-jauge-simulee" : undefined} style={{ width: `${score}%` }} />
      </span>
    </div>
  )
}

function Simulation({ fiche }: { fiche: Fiche }) {
  const { leviers, resultats } = fiche.simulation
  const [choisis, setChoisis] = useState<string[]>([])
  const simule = resultats[leviers.filter((l) => choisis.includes(l.cle)).map((l) => l.cle).join("+")]
  const basculer = (cle: string) => setChoisis((c) => (c.includes(cle) ? c.filter((x) => x !== cle) : [...c, cle]))

  return (
    <section className="ck-section ac-aplat-lavande">
      <div className="ac-cadre">
        <h2>Et si on agissait&nbsp;?</h2>
        {leviers.length === 0 ? (
          <p>
            Les heures supplémentaires, les déplacements et la promotion ne pèsent pas dans ce score. Il n’y a rien à
            simuler ici.
          </p>
        ) : (
          <div className="sl-simulation">
            <fieldset>
              <legend>Cochez une action pour voir le score changer.</legend>
              {leviers.map((l) => (
                <label key={l.cle}>
                  <input type="checkbox" checked={choisis.includes(l.cle)} onChange={() => basculer(l.cle)} />
                  <span>{LEVIERS[l.cle]}</span>
                  <b>{l.points}&nbsp;points de moins</b>
                </label>
              ))}
            </fieldset>
            <div>
              <Mesure libelle="Score actuel" score={fiche.score} niveau={fiche.niveau} />
              <div role="status">
                <Mesure libelle="Score simulé" score={simule.score} niveau={simule.niveau} simule />
              </div>
              <p className="sl-reserve">
                C’est une simulation, à discuter avec le salarié. Elle montre l’effet sur le score, pas sur sa décision de
                partir ou de rester. Rien n’est enregistré.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function Liste({ titre, lignes }: { titre: string; lignes: string[] }) {
  if (lignes.length === 0) return null
  return (
    <div>
      <h3>{titre}</h3>
      <ul>
        {lignes.map((l) => (
          <li key={l}>{composer(l)}</li>
        ))}
      </ul>
    </div>
  )
}

// Risques élevés et critiques seulement : Sentinelle n'écrit rien pour les autres.
function Preparation({ texte }: { texte: NonNullable<Textes["sentinelle"]> }) {
  return (
    <section className="ck-section sl-preparation">
      <div className="ac-cadre sl-agent">
        <div className="sl-intervient">
          <Arrivee nom="sentinelle" />
          <div>
            <h2>Pour préparer l’échange</h2>
            <p>Sentinelle a lu les raisons du score. Voici ce qu’elle propose.</p>
          </div>
        </div>
        {texte.analyse && <p className="sl-lecture">{composer(texte.analyse)}</p>}
        <div className="sl-listes">
          <Liste titre="Pistes possibles" lignes={texte.pistes} />
          <Liste titre="Questions possibles" lignes={texte.questions} />
        </div>
        <p className="ck-note">
          Texte rédigé par Sentinelle à partir des raisons du score. La décision revient à l’équipe RH.
        </p>
      </div>
    </section>
  )
}

function Evolution({ compass, textes }: { compass: Compass; textes?: Textes }) {
  const texte = textes?.compass
  return (
    <section className="ck-section ac-aplat-clair">
      <div className="ac-cadre sl-evolution">
        <div>
          <div className="sl-intervient">
            <Arrivee nom="compass" />
            <h2>Et pour évoluer&nbsp;?</h2>
          </div>
          <p>
            Compass compare son parcours à celui des {compass.effectif} collègues du niveau supérieur,{" "}
            {compass.perimetre === "service"
              ? "dans le même service."
              : "dans toute l’entreprise, car ils sont trop peu nombreux dans son service."}
          </p>
          <p className="sl-proximite">
            <b>{compass.score} sur 100</b>
            <br />
            de proximité
          </p>
          {texte && (
            <div className="sl-agent">
              {texte.texte && <p>{texte.texte}</p>}
              {texte.piste && (
                <p>
                  <b>Piste&nbsp;:</b> {texte.piste}
                </p>
              )}
              <p className="ck-note">
                Texte rédigé par Compass à partir de cette comparaison. La décision revient à l’équipe RH.
              </p>
            </div>
          )}
        </div>
        <table className="sl-tableau">
          <thead>
            <tr>
              <th scope="col">Critère</th>
              <th scope="col">Ce salarié</th>
              <th scope="col">Niveau supérieur</th>
            </tr>
          </thead>
          <tbody>
            {compass.criteres.map((c) => {
              const { libelle, unite } = CRITERES[c.cle]
              const [valeur, ...reste] = unite(c.valeur).split("\u00a0")
              return (
                <tr key={c.cle}>
                  <th scope="row">{libelle}</th>
                  <td>
                    <b>{valeur}</b>
                    {reste.length > 0 && `\u00a0${reste.join("\u00a0")}`}
                  </td>
                  <td>{unite(c.mediane)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

// Salariés voisins dans la liste filtrée ou, si celui-ci n'y est pas, parmi tous les présents.
function voisins(liste: Liste | undefined, filtres: Filtres, numero: string) {
  if (!liste) return [undefined, undefined]
  const estLui = (s: { numero: number }) => s.numero === Number(numero)
  const filtree = filtrer(liste, filtres)
  const ordre = filtree.some(estLui) ? filtree : liste.salaries
  const i = ordre.findIndex(estLui)
  return i < 0 ? [undefined, undefined] : [ordre[i - 1]?.numero, ordre[i + 1]?.numero]
}

export function VueFiche({ numero, liste, filtres }: { numero: string; liste?: Liste; filtres: Filtres }) {
  const lecture = useLecture<Fiche>(cheminFiche(numero))
  const fiche = lecture.donnees
  const lectureTextes = useLecture<Textes>(fiche ? `${cheminFiche(fiche.numero)}/textes` : null)
  const textes = fiche && lectureTextes.chemin === `${cheminFiche(fiche.numero)}/textes` ? lectureTextes.donnees : undefined
  const suite = ecrireFiltres(filtres)
  const [precedent, suivant] = voisins(liste, filtres, numero)

  // Fiches voisines chargées d'avance : l'étoile se transforme dès le clic.
  useEffect(() => {
    for (const n of [suivant, precedent]) if (n !== undefined) lire(cheminFiche(n)).catch(() => {})
  }, [precedent, suivant])

  const retour = <Lien href={`/salaries${suite}`}>Retour aux salariés</Lien>
  if (lecture.erreur === "introuvable")
    return <Message titre="Salarié introuvable." texte="Aucun salarié présent ne porte ce numéro." action={retour} />
  if (lecture.erreur) return <Panne titre="La fiche n’est pas disponible." reessayer={lecture.reessayer} />
  if (!fiche) return <Message titre="Chargement de la fiche…" />

  const bouton = (libelle: string, cible: number | undefined) => (
    // aria-disabled plutôt que disabled : le clavier garde sa place en bout de liste.
    <button
      type="button"
      className="sl-voisin"
      aria-disabled={cible === undefined}
      onClick={() => cible !== undefined && aller(`/salaries/${cible}${suite}`)}
    >
      {libelle}
    </button>
  )

  return (
    <>
      <section className="ac-aplat-lavande sl-ouverture-fiche" aria-busy={lecture.chemin !== cheminFiche(numero)}>
        <div className="ac-cadre">
          <div className="sl-parcours">
            {retour}
            <div>
              {bouton("Salarié précédent", precedent)}
              {bouton("Salarié suivant", suivant)}
            </div>
          </div>
          <div className="sl-identite" aria-live="polite">
            <div>
              <Titre>Salarié n°&nbsp;{fiche.numero}</Titre>
              <p>
                {fiche.poste}, service {fiche.service},{" "}
                {fiche.anciennete === 0 ? anciennete(0).toLowerCase() : annees(fiche.anciennete)} d’ancienneté.
              </p>
            </div>
            <div>
              <p className="sl-total">
                {fiche.score}
                <span> sur 100</span>
              </p>
              <b>Risque {NIVEAUX[fiche.niveau].toLowerCase()}</b>
            </div>
          </div>
        </div>
      </section>
      {fiche.notes.length > 0 && <Appuis fiche={fiche} />}
      <Raisons fiche={fiche} />
      <Simulation key={fiche.numero} fiche={fiche} />
      {textes?.sentinelle && <Preparation texte={textes.sentinelle} />}
      {fiche.compass && <Evolution compass={fiche.compass} textes={textes} />}
    </>
  )
}
