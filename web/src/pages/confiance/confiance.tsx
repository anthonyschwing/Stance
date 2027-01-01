import { FACTEURS, GROUPE_MINIMUM } from "../../../../lib/calculs"
import { Logo, PiedDePage } from "../accueil/elements"
import { typographier } from "../vue-cockpit/donnees"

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
    ou: "La conversation part chez Anthropic. Claude reçoit des totaux de groupes d’au moins 20 personnes et des extraits des documents fictifs de la démo. Jamais une fiche de salarié.",
  },
  {
    quoi: "Le travail de Sentinelle et de Compass",
    ou: "Claude, d’Anthropic, reçoit des totaux de groupes d’au moins 20 personnes. Jamais une fiche, ni votre fichier. Pour Compass, il reçoit aussi un poste et un souhait, sans nom.",
  },
  {
    quoi: "Les réponses de l’étoile, dans Échange",
    ou: "Elles restent sur la page. Rien n’est enregistré ni envoyé, et tout disparaît quand vous la quittez.",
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
      "La CNIL la demande pour les traitements RH qui établissent des profils de personnes. Stance n’en établit pas, mais il lit des données de salariés. Mieux vaut faire cette analyse et la garder.",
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
    titre: "Respecter les droits de chacun",
    texte:
      "Aucune décision importante ne doit venir uniquement d’une machine. Chaque salarié peut aussi demander à voir ses données et à les faire corriger.",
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

export function Confiance() {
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
            <h1>Stance regarde des groupes, jamais une personne.</h1>
            <p>
              Voici comment Stance calcule, où passent les données, et ce qu’il faudrait faire avant de l’utiliser sur
              de vrais salariés.
            </p>
          </div>
        </section>

        <section className="ac-section ac-aplat-clair">
          <div className="ac-cadre cf-duo">
            <div>
              <h2>Pourquoi il n’y a plus de score</h2>
              <p>
                Une première version donnait à chaque salarié un score de risque de départ. Estimer cela à partir des
                données d’une personne, c’est ce que le RGPD appelle du profilage. Ce n’est pas interdit, mais c’est
                encadré.
              </p>
              <p>
                Ce score était surtout disproportionné. Pour savoir où agir, comparer des groupes suffit. Pour aider
                quelqu’un, il faut lui parler. Je l’ai donc retiré.
              </p>
              <p className="cf-sources">
                <a href="https://www.cnil.fr/fr/profilage-et-decision-entierement-automatisee">La définition de la CNIL</a>
              </p>
            </div>
            <div>
              <h3>Stance ne doit jamais servir à</h3>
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
              <h2>Ce que Stance calcule</h2>
              <p>
                Il compte les départs par service et par ancienneté. Puis il compare, dans un même groupe, les salariés
                concernés par une condition de travail et les autres.
              </p>
              <p>
                Un groupe de moins de {GROUPE_MINIMUM} personnes n’est jamais affiché, pour que personne ne soit
                reconnaissable.
              </p>
              <p>
                L’âge, le genre et la situation familiale ne sont pas utilisés. Les calculs sont faits
                par du code. L’IA choisit quoi calculer et rédige, pour les trois agents. Un chiffre absent des
                calculs est refusé.
              </p>
            </div>
            <div>
              <h3>Les {FACTEURS.length} comparaisons</h3>
              <ul className="cf-exclus">
                {FACTEURS.map((f) => (
                  <li key={f.cle}>{typographier(f.libelle)}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="ac-section ac-aplat-clair">
          <div className="ac-cadre cf-duo">
            <h2>Et le suivi de chacun&nbsp;?</h2>
            <div>
              <p>
                Il commence par un échange, proposé à tout le groupe et que chacun peut refuser. Le salarié dit lui-même
                comment il se sent. Le plan se construit avec lui, son manager et le RH.
              </p>
              <p>
                <a className="ac-bouton" href="/echange">
                  Voir l’échange
                </a>
              </p>
            </div>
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
                <li>Il n’y a pas encore de comptes. Un RH et un manager devraient avoir des accès différents.</li>
                <li>Les réponses sur la satisfaction viennent souvent d’enquêtes anonymes. Les ranger par groupe doit se décider avec les salariés.</li>
                <li>Un petit groupe masqué peut parfois se déduire, en soustrayant les autres du total. Il faudrait alors en masquer un deuxième.</li>
                <li>Stance n’a aucune certification et n’a pas été contrôlé par un organisme extérieur.</li>
              </ul>
              <p className="ac-note cf-date">
                Textes de loi vérifiés le 31 décembre 2026. Cette page informe, elle ne remplace pas l’avis d’un juriste.
              </p>
            </div>
          </div>
        </section>
      </main>
      <PiedDePage />
    </>
  )
}
