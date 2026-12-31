import { BAREME } from "../../../../lib/calculs"
import { Logo, PiedDePage } from "../accueil/elements"
import equite from "./equite.json"

const pc = (n: number) => `${n.toLocaleString("fr-FR", { minimumFractionDigits: 1 })} %`
const TOTAL = BAREME.reduce((s, c) => s + c.points, 0)

const DONNEES = [
  {
    quoi: "Les salariés de la démo",
    ou: "Un fichier fictif publié par IBM. Il est lu par le site, hébergé chez Vercel. Aucune vraie personne n’y figure.",
  },
  {
    quoi: "Votre fichier, dans Mes données",
    ou: "Il reste dans votre navigateur, qui fait les calculs. Rien n’est envoyé, et tout disparaît quand vous fermez l’onglet.",
  },
  {
    quoi: "Vos questions à Ask Stance",
    ou: "La question part chez Anthropic, avec des totaux déjà calculés. Claude rédige la réponse sans recevoir de fiche de salarié.",
  },
  {
    quoi: "Les pistes écrites par Sentinelle",
    ou: "Elles sont préparées à l’avance avec N8N, sur un ordinateur. Les fiches fictives passent alors par Airtable et par Claude, deux services en ligne.",
  },
]

const USAGES_EXCLUS = [
  "choisir qui aura une promotion ou une prime",
  "préparer un licenciement ou une sanction",
  "évaluer le travail de quelqu’un",
  "surveiller quelqu’un sans le lui dire",
]

const ETAPES = [
  {
    titre: "Faire une analyse d’impact",
    texte:
      "La CNIL la demande pour les traitements RH qui établissent des profils. Elle cite en exemple la détection des départs de salariés : c’est exactement ce que fait Stance.",
    source: "Liste de la CNIL",
    lien: "https://www.cnil.fr/sites/default/files/atoms/files/liste-traitements-avec-aipd-requise-v2.pdf",
  },
  {
    titre: "Prévenir les salariés et le CSE",
    texte:
      "Un salarié doit savoir à l’avance qu’un outil collecte des informations sur lui. Le CSE est informé avant l’arrivée d’un traitement automatisé de gestion du personnel.",
    source: "Code du travail, article L1222-4",
    lien: "https://code.travail.gouv.fr/code-du-travail/l1222-4",
    source2: "Article L2312-38",
    lien2: "https://code.travail.gouv.fr/code-du-travail/l2312-38",
  },
  {
    titre: "Laisser la décision à une personne",
    texte:
      "Le RGPD protège chacun contre une décision importante prise uniquement par une machine. Chaque salarié peut aussi demander à voir ses données et à les faire corriger.",
    source: "RGPD, articles 15, 16 et 22",
    lien: "https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre3",
  },
  {
    titre: "Vérifier la place de l’outil dans l’AI Act",
    texte:
      "Le règlement classe à haut risque des systèmes d’IA qui servent à évaluer les personnes au travail. Leurs obligations s’appliqueront à partir du 2 décembre 2027. Un juriste devra dire si Stance en fait partie.",
    source: "AI Act, annexe III",
    lien: "https://artificialintelligenceact.eu/fr/annex/3/",
    source2: "Report à 2027, règlement 2026/1744",
    lien2: "https://eur-lex.europa.eu/legal-content/FR/ALL/?uri=OJ%3AL_202601744",
  },
]

function Barres({ lignes, max }: { lignes: { libelle: string; valeur: number; texte: string }[]; max: number }) {
  return (
    <dl className="cf-barres">
      {lignes.map((l) => (
        <div key={l.libelle}>
          <dt>{l.libelle}</dt>
          <dd>
            <i style={{ width: `${(100 * l.valeur) / max}%` }} aria-hidden="true" />
            <b>{l.texte}</b>
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function Confiance() {
  const [celibataires, maries] = equite.famille
  return (
    <>
      <a className="ac-evitement" href="#contenu">
        Aller au contenu
      </a>
      <header className="ac-aplat-lavande">
        <div className="ac-cadre ac-entete">
          <a href="/" aria-label="Stance, accueil">
            <Logo />
          </a>
          <a className="ac-retour" href="/">
            Retour à l’accueil
          </a>
        </div>
      </header>
      <main id="contenu">
        <section className="ac-aplat-lavande cf-ouverture">
          <div className="ac-cadre">
            <h1>Un score sur une personne doit pouvoir s’expliquer.</h1>
            <p>
              Voici comment Stance calcule, où passent les données, et ce qu’il faudrait faire avant de l’utiliser sur
              de vrais salariés.
            </p>
          </div>
        </section>

        <section className="ac-section ac-aplat-clair">
          <div className="ac-cadre cf-duo">
            <div>
              <h2>Oui, c’est du profilage</h2>
              <p>
                Le mot vient du RGPD. On parle de profilage quand des données servent à prévoir le comportement d’une
                personne, par exemple au travail. Un score de risque de départ en fait partie, même sans IA.
              </p>
              <p>
                Ce n’est pas interdit, mais c’est encadré. Il faut un but précis, le moins de données possible, des
                salariés prévenus, et une personne qui décide. Ici, tous les salariés sont fictifs&nbsp;: personne n’est
                profilé.
              </p>
              <p className="cf-sources">
                <a href="https://www.cnil.fr/fr/profilage-et-decision-entierement-automatisee">La définition de la CNIL</a>
              </p>
            </div>
            <div>
              <h3>Ce score ne doit jamais servir à</h3>
              <ul className="cf-exclus">
                {USAGES_EXCLUS.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
              <p>Il sert à une seule chose&nbsp;: repérer des conditions de travail à améliorer, et en parler.</p>
            </div>
          </div>
        </section>

        <section className="ac-section">
          <div className="ac-cadre cf-duo">
            <div>
              <h2>Dix critères, toujours les mêmes</h2>
              <p>
                Chaque critère rempli ajoute ses points. Le total va de 0 à {TOTAL}. À partir de 40, le risque est dit
                élevé, et critique à partir de 55.
              </p>
              <p>L’IA ne donne aucun point. Elle rédige les pistes et les réponses, rien d’autre.</p>
              <p>
                Un score élevé n’annonce pas un départ. Il dit qu’une situation ressemble à celle de salariés déjà
                partis, et qu’une conversation peut être utile.
              </p>
            </div>
            <Barres
              max={23}
              lignes={BAREME.map((c) => ({
                libelle: c.libelle.replace("'", "’"),
                valeur: c.points,
                texte: `${c.points} points`,
              }))}
            />
          </div>
        </section>

        <section className="ac-section ac-aplat-clair">
          <div className="ac-cadre cf-duo">
            <div>
              <h2>Enlever une donnée ne suffit pas</h2>
              <p>
                L’âge, le genre et la situation familiale sont exclus du score. Pourtant, une vérification montre que
                les célibataires sont signalés environ deux fois plus souvent que les mariés.
              </p>
              <p>
                L’explication est dans le fichier : aucun célibataire n’y possède de stock-options, et ne pas en avoir
                ajoute 11 points. Ce critère fait donc revenir la situation familiale sans la nommer.
              </p>
              <p>
                Sur de vrais salariés, il faudrait le retirer ou le corriger. Et refaire ce contrôle régulièrement, pour
                chaque critère.
              </p>
            </div>
            <figure>
              <figcaption>Part des salariés présents signalés, à partir d’un score de 40</figcaption>
              {[
                { titre: "Situation familiale", groupes: [celibataires, maries, equite.famille[2]] },
                { titre: "Genre", groupes: equite.genre },
                { titre: "Âge", groupes: equite.age },
              ].map((g) => (
                <div key={g.titre} className="cf-groupe">
                  <h3>{g.titre}</h3>
                  <Barres
                    max={25}
                    lignes={g.groupes.map((x) => ({ libelle: x.libelle, valeur: x.part, texte: pc(x.part) }))}
                  />
                </div>
              ))}
            </figure>
          </div>
        </section>

        <section className="ac-section">
          <div className="ac-cadre">
            <h2>Où passent les données</h2>
            <dl className="cf-lignes">
              {DONNEES.map((d) => (
                <div key={d.quoi}>
                  <dt>{d.quoi}</dt>
                  <dd>{d.ou}</dd>
                </div>
              ))}
            </dl>
            <p className="cf-fin">
              Ce circuit convient à une démo fictive. Pour de vrais salariés, il faudrait un contrat avec chaque
              prestataire et savoir dans quel pays les données sont gardées.
            </p>
          </div>
        </section>

        <section className="ac-section ac-aplat-lavande">
          <div className="ac-cadre">
            <h2>Avant de l’utiliser sur de vrais salariés</h2>
            <ol className="cf-etapes">
              {ETAPES.map((e) => (
                <li key={e.titre}>
                  <h3>{e.titre}</h3>
                  <p>{e.texte}</p>
                  <p className="cf-sources">
                    <a href={e.lien}>{e.source}</a>
                    {e.lien2 && <a href={e.lien2}>{e.source2}</a>}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="ac-section">
          <div className="ac-cadre cf-duo">
            <h2>Ce qui manque encore à Stance</h2>
            <div>
              <ul className="ac-limites">
                <li>Dans la démo, tout le monde voit toutes les fiches. Un RH et un manager devraient avoir des accès différents.</li>
                <li>Les notes de satisfaction viennent souvent d’enquêtes anonymes. Les relier à un nom demanderait l’accord et la confiance des salariés.</li>
                <li>Stance n’a aucune certification et n’a pas été contrôlé par un organisme extérieur.</li>
              </ul>
              <p className="ac-note cf-date">
                Textes de loi vérifiés le 29 décembre 2026. Cette page informe, elle ne remplace pas l’avis d’un juriste.
              </p>
            </div>
          </div>
        </section>
      </main>
      <PiedDePage />
    </>
  )
}
