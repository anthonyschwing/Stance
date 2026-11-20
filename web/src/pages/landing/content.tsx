import type { ReactNode } from "react"
import type { Lang } from "@/lib/i18n"
import type { RiskLevel } from "@/components/risk-badge"

/*
  Textes de la landing, EN et FR.
  Les données de l'aperçu et de la section Ask sont des données d'exemple,
  reprises de la landing actuelle (Stance Landing.html, assets/landing.js).
*/

type L<T = string> = Record<Lang, T>

/** Mise en avant d'un chiffre ou d'un nom dans une phrase. */
export function Em({ children }: { children: ReactNode }) {
  return <span className="font-medium text-foreground">{children}</span>
}

export const nav = {
  ask: { EN: "Ask Stance", FR: "Demandez à Stance" },
  how: { EN: "How it works", FR: "Comment ça marche" },
  usecases: { EN: "Use cases", FR: "Cas d'usage" },
  signin: { EN: "Sign in", FR: "Connexion" },
  demo: { EN: "Book a demo", FR: "Demander une démo" },
  menu: { EN: "Menu", FR: "Menu" },
  lang: { EN: "Language", FR: "Langue" },
  toLight: { EN: "Switch to light theme", FR: "Passer en thème clair" },
  toDark: { EN: "Switch to dark theme", FR: "Passer en thème sombre" },
  lightmode: { EN: "Light mode", FR: "Mode clair" },
  darkmode: { EN: "Dark mode", FR: "Mode sombre" },
} satisfies Record<string, L>

export const hero = {
  h1: {
    EN: "See which teams are about to lose people, and what to do first",
    FR: "Voyez quelles équipes risquent de perdre des talents, et par où commencer",
  },
  lead: {
    EN: "Stance reads your HR data, scores the risk of departure for every team and explains what drives it. Your leadership committee gets ranked priorities instead of another dashboard to interpret.",
    FR: "Stance lit vos données RH, mesure le risque de départ de chaque équipe et explique ce qui le provoque. Votre comité de direction reçoit des priorités classées plutôt qu'un tableau de bord de plus à interpréter.",
  },
  cta1: { EN: "Try the demo", FR: "Essayer la démo" },
  cta2: { EN: "See Stance in action", FR: "Voir Stance en action" },
  note: {
    EN: "Demo on the IBM HR Analytics dataset · 1,470 employees · no sign-up",
    FR: "Démo sur le jeu de données IBM HR Analytics · 1 470 employés · sans inscription",
  },
} satisfies Record<string, L>

export const preview = {
  title: { EN: "Workforce", FR: "Effectifs" },
  sample: { EN: "Sample data", FR: "Données d'exemple" },
  health: { EN: "Workforce health score", FR: "Score de santé des effectifs" },
  healthDelta: { EN: "+3 pts vs last quarter", FR: "+3 pts vs trimestre précédent" },
  risk: { EN: "Workforce risk index", FR: "Indice de risque des effectifs" },
  moderate: { EN: "Moderate", FR: "Modéré" },
  riskDelta: { EN: "−5 pts, risk easing", FR: "−5 pts, risque en baisse" },
  fcLabel: { EN: "Attrition forecast · 12 months", FR: "Prévision d'attrition · 12 mois" },
  fcTitle: {
    EN: "Attrition projected to ease to 14% by Q4",
    FR: "Attrition projetée à 14 % au T4",
  },
  actual: { EN: "Actual", FR: "Réel" },
  projected: { EN: "Projected", FR: "Projeté" },
  exec: { EN: "Executive summary", FR: "Synthèse" },
  execNarr: {
    EN: (
      <>
        Workforce health is <Em>stable and improving</Em>. Risk stays concentrated in{" "}
        <Em>2 of 14 units</Em>. Acting now is projected to protect <Em>$4.2M</Em> in
        replacement cost and <Em>140 roles</Em> over the next 12 months.
      </>
    ),
    FR: (
      <>
        La santé des effectifs est <Em>stable et en amélioration</Em>. Le risque reste
        concentré sur <Em>2 des 14 unités</Em>. Agir maintenant permettrait de protéger{" "}
        <Em>4,2 M€</Em> de coûts de remplacement et <Em>140 postes</Em> sur les 12 prochains
        mois.
      </>
    ),
  } satisfies L<ReactNode>,
  rec: { EN: "Recommendations", FR: "Recommandations" },
  recs: [
    {
      level: "high" as RiskLevel,
      t: { EN: "Prioritize EMEA Sales retention", FR: "Prioriser la rétention Ventes EMEA" },
      s: {
        EN: "Targeted comp review · ~140 roles at risk",
        FR: "Révision ciblée des rémunérations · ~140 postes à risque",
      },
    },
    {
      level: "medium" as RiskLevel,
      t: { EN: "Rebalance Engineering workload", FR: "Rééquilibrer la charge Engineering" },
      s: {
        EN: "After-hours +42% · burnout cluster forming",
        FR: "Heures supp. +42 % · foyer d'épuisement en formation",
      },
    },
  ],
  askLabel: { EN: "Ask Stance", FR: "Ask Stance" },
  ph: { EN: "Ask a question", FR: "Posez une question" },
  ask: { EN: "Ask", FR: "Demander" },
  answer: { EN: "Stance answer", FR: "Réponse de Stance" },
}

/* Données d'exemple de la courbe (attrition annualisée, %), forme reprise de l'aperçu actuel. */
export const forecast: { m: string; actual?: number; projected?: number }[] = [
  { m: "−6m", actual: 21.0 },
  { m: "−5m", actual: 20.4 },
  { m: "−4m", actual: 19.7 },
  { m: "−3m", actual: 19.0 },
  { m: "−2m", actual: 18.3 },
  { m: "−1m", actual: 17.7 },
  { m: "0", actual: 17.2, projected: 17.2 },
  { m: "+2m", projected: 16.3 },
  { m: "+4m", projected: 15.5 },
  { m: "+6m", projected: 14.9 },
  { m: "+8m", projected: 14.4 },
  { m: "+10m", projected: 14.1 },
  { m: "+12m", projected: 14.0 },
]

/* Réponses du champ copilot de l'aperçu : port à l'identique de assets/landing.js. */
export const copilotAnswers = {
  en: {
    emea: "EMEA Sales attrition is driven by the 1–2y tenure cohort (+31% risk). Top drivers: compensation (42%) and workload (18%). Recommended: targeted retention for 38 high-risk reps — projected −9% attrition, protecting ~€1.4M in cost-to-replace this quarter.",
    burnout:
      "Engineering shows a burnout precursor: after-hours activity +42% over 3 weeks, concentrated in Platform. Recommend rebalancing on-call load and a manager check-in cadence — modeled to cut burnout index by 6 pts.",
    default:
      "Across 12,480 employees, risk is concentrated, not systemic: 2 units drive 64% of projected exits. Workforce Health is 78/100 (▲5). Recommended focus: EMEA Sales retention + Engineering workload — projected to protect ~€1.4M over two quarters.",
  },
  fr: {
    emea: "L'attrition des Ventes EMEA est portée par la cohorte 1–2 ans (+31 % de risque). Facteurs principaux : rémunération (42 %) et charge de travail (18 %). Recommandé : rétention ciblée pour 38 commerciaux à risque — projetée à −9 % d'attrition, protégeant ~1,4 M€ de coûts de remplacement ce trimestre.",
    burnout:
      "L'ingénierie présente un signe précurseur d'épuisement : activité hors heures +42 % sur 3 semaines, concentrée sur Platform. Recommandé : rééquilibrer la charge d'astreinte et instaurer un rythme de points managers — modélisé pour réduire l'indice d'épuisement de 6 pts.",
    default:
      "Sur 12 480 employés, le risque est concentré, pas systémique : 2 unités concentrent 64 % des départs projetés. La santé des effectifs est de 78/100 (▲5). Priorités recommandées : rétention Ventes EMEA + charge Ingénierie — projetées pour protéger ~1,4 M€ sur deux trimestres.",
  },
}

export const askSection = {
  h2: {
    EN: "Ask a question, get the reasoning behind the answer",
    FR: "Posez une question, obtenez le raisonnement derrière la réponse",
  },
  lead: {
    EN: "Ask Stance answers in plain language and shows its work: the figures it relied on, how confident it is and what to do next.",
    FR: "Ask Stance répond en langage courant et montre son travail : les chiffres utilisés, son niveau de confiance et l'action à mener.",
  },
  query: { EN: "Question", FR: "Question" },
  reasoning: { EN: "Reasoning", FR: "Raisonnement" },
  conf: { EN: "Confidence", FR: "Confiance" },
  actions: { EN: "Recommended actions", FR: "Actions recommandées" },
  priority: {
    high: { EN: "High priority", FR: "Priorité élevée" },
    med: { EN: "Medium priority", FR: "Priorité moyenne" },
  },
}

type AskItem = {
  q: L
  verdict: L<ReactNode>
  reason: L<[string, ReactNode][]>
  conf: number
  cnote: L
  actions: L<["high" | "med", string][]>
}

/* Les trois questions de démonstration : port à l'identique du tableau ASK de Stance Landing.html. */
export const ASK: AskItem[] = [
  {
    q: {
      EN: "Which department is most likely to lose talent next quarter?",
      FR: "Quel département risque le plus de perdre des talents le trimestre prochain ?",
    },
    verdict: {
      EN: (
        <>
          <Em>EMEA Sales</Em>, projected <Em>23% attrition</Em> next quarter, the highest of
          all 14 units.
        </>
      ),
      FR: (
        <>
          <Em>Ventes EMEA</Em>, attrition projetée à <Em>23 %</Em> le trimestre prochain, la
          plus élevée des 14 unités.
        </>
      ),
    },
    reason: {
      EN: [
        ["Compensation", <><Em>12% below market</Em> for the 1–2yr tenure cohort</>],
        ["Engagement", <>Pulse down <Em>8 pts</Em> since Q3, sharpest org-wide</>],
        ["Early signal", <>Regretted-exit rate up <Em>2.4×</Em> over 90 days</>],
      ],
      FR: [
        ["Rémunération", <><Em>12 % sous le marché</Em> pour la cohorte 1–2 ans</>],
        ["Engagement", <>Pouls en baisse de <Em>8 pts</Em> depuis le T3, la plus forte de l'organisation</>],
        ["Signal précoce", <>Départs regrettés <Em>×2,4</Em> sur 90 jours</>],
      ],
    },
    conf: 87,
    cnote: {
      EN: "Based on 18 months of HRIS + pulse data",
      FR: "Basé sur 18 mois de données SIRH + pouls",
    },
    actions: {
      EN: [["high", "Run a targeted comp review"], ["med", "Manager 1:1s for at-risk cohort"]],
      FR: [["high", "Lancer une révision ciblée des rémunérations"], ["med", "1:1 manager pour la cohorte à risque"]],
    },
  },
  {
    q: {
      EN: "Where is burnout risk highest right now?",
      FR: "Où le risque d'épuisement est-il le plus élevé actuellement ?",
    },
    verdict: {
      EN: (
        <>
          <Em>Engineering</Em>, burnout risk is <Em>elevated and rising</Em>, concentrated in 3
          squads.
        </>
      ),
      FR: (
        <>
          <Em>Ingénierie</Em>, le risque d'épuisement est <Em>élevé et croissant</Em>,
          concentré sur 3 squads.
        </>
      ),
    },
    reason: {
      EN: [
        ["After-hours", <>Activity <Em>+42%</Em> over the last 3 weeks</>],
        ["Recovery", <>PTO utilization <Em>−31%</Em> versus plan</>],
        ["Load", <>Sustained overtime <Em>+18%</Em> across the org</>],
      ],
      FR: [
        ["Heures supp.", <>Activité <Em>+42 %</Em> sur les 3 dernières semaines</>],
        ["Récupération", <>Utilisation des congés <Em>−31 %</Em> vs prévu</>],
        ["Charge", <>Heures supplémentaires soutenues <Em>+18 %</Em> dans l'organisation</>],
      ],
    },
    conf: 81,
    cnote: {
      EN: "Modeled on activity + workload telemetry",
      FR: "Modélisé sur l'activité + la charge de travail",
    },
    actions: {
      EN: [["high", "Rebalance sprint workload"], ["med", "Enforce a PTO recovery window"]],
      FR: [["high", "Rééquilibrer la charge de sprint"], ["med", "Imposer une fenêtre de récupération"]],
    },
  },
  {
    q: {
      EN: "What's our 12-month retention outlook?",
      FR: "Quelle est notre perspective de rétention à 12 mois ?",
    },
    verdict: {
      EN: (
        <>
          <Em>91.4% projected retention</Em>, improving <Em>+2.3 pts</Em>, with risk
          concentrated in 2 of 14 units.
        </>
      ),
      FR: (
        <>
          <Em>91,4 % de rétention projetée</Em>, en hausse de <Em>+2,3 pts</Em>, risque
          concentré sur 2 des 14 unités.
        </>
      ),
    },
    reason: {
      EN: [
        ["Trajectory", <>Stabilizing since the Q3 intervention</>],
        ["Hotspots", <>Sales + Ops drive <Em>68%</Em> of total risk</>],
        ["Drivers", <>Compensation <Em>42%</Em>, career path <Em>28%</Em></>],
      ],
      FR: [
        ["Trajectoire", <>Stabilisation depuis l'intervention du T3</>],
        ["Foyers", <>Ventes + Opérations concentrent <Em>68 %</Em> du risque</>],
        ["Facteurs", <>Rémunération <Em>42 %</Em>, parcours de carrière <Em>28 %</Em></>],
      ],
    },
    conf: 84,
    cnote: {
      EN: "12-month forecast · 1,240 records",
      FR: "Prévision 12 mois · 1 240 dossiers",
    },
    actions: {
      EN: [["med", "Protect Sales + Ops retention"], ["med", "Quarterly comp benchmarking"]],
      FR: [["med", "Protéger la rétention Ventes + Opérations"], ["med", "Benchmark trimestriel des rémunérations"]],
    },
  },
]

export const how = {
  h2: {
    EN: "From your HR files to a decision, in three steps",
    FR: "De vos fichiers RH à une décision, en trois étapes",
  },
  lead: {
    EN: "Stance works on top of the data you already have.",
    FR: "Stance s'appuie sur les données que vous avez déjà.",
  },
  steps: [
    {
      t: { EN: "Connect", FR: "Connectez" },
      p: {
        EN: "Bring in your HRIS export, surveys, payroll and spreadsheets. Stance maps the fields and unifies them into one record per employee.",
        FR: "Importez votre export SIRH, vos enquêtes, la paie et vos tableurs. Stance associe les champs et les réunit en une fiche par collaborateur.",
      },
    },
    {
      t: { EN: "Analyze", FR: "Analysez" },
      p: {
        EN: "Stance scores the risk of departure for every team and employee, and lists the factors behind each score.",
        FR: "Stance mesure le risque de départ de chaque équipe et de chaque collaborateur, et liste les facteurs derrière chaque score.",
      },
    },
    {
      t: { EN: "Decide", FR: "Décidez" },
      p: {
        EN: "Leadership receives ranked recommendations and a briefing ready for the committee, each with its reasoning and confidence level.",
        FR: "La direction reçoit des recommandations classées et une synthèse prête pour le comité, chacune avec son raisonnement et son niveau de confiance.",
      },
    },
  ],
}

export const useCases = {
  h2: { EN: "The decisions Stance prepares", FR: "Les décisions que Stance prépare" },
  items: [
    {
      t: { EN: "Reduce attrition", FR: "Réduire l'attrition" },
      p: {
        EN: "Spot regretted exits before they happen and act on the comp, workload and manager drivers behind them.",
        FR: "Identifiez les départs regrettés avant qu'ils n'arrivent et agissez sur les leviers de rémunération, de charge et de management.",
      },
    },
    {
      t: { EN: "Identify burnout", FR: "Détecter l'épuisement" },
      p: {
        EN: "Detect burnout clusters from after-hours, PTO and workload data before they surface in surveys.",
        FR: "Repérez les foyers d'épuisement à partir des heures supplémentaires, des congés et de la charge, avant qu'ils n'apparaissent dans les enquêtes.",
      },
    },
    {
      t: { EN: "Improve retention", FR: "Améliorer la rétention" },
      p: {
        EN: "Model the impact of interventions before you spend, and direct retention budget where it has an effect.",
        FR: "Modélisez l'impact des interventions avant d'investir, et allouez le budget de rétention là où il a un effet.",
      },
    },
    {
      t: { EN: "Forecast the workforce", FR: "Prévoir les effectifs" },
      p: {
        EN: "Project headcount, attrition and cost 3 to 24 months out, with a scenario for each strategic plan.",
        FR: "Projetez effectifs, attrition et coûts de 3 à 24 mois, avec un scénario pour chaque plan stratégique.",
      },
    },
    {
      t: { EN: "Detect talent risk", FR: "Détecter le risque talent" },
      p: {
        EN: "Score flight risk across every unit and tenure cohort, ranked and explained for leadership review.",
        FR: "Mesurez le risque de départ dans chaque unité et chaque cohorte d'ancienneté, classé et expliqué pour la revue de direction.",
      },
    },
    {
      t: { EN: "Plan succession", FR: "Planifier la succession" },
      p: {
        EN: "See exposure on critical roles and the depth of the bench, so leadership transitions are prepared in advance.",
        FR: "Mesurez l'exposition sur les rôles critiques et la profondeur du vivier, pour préparer les transitions de direction à l'avance.",
      },
    },
  ],
}

export const features = {
  h2: { EN: "What Stance does", FR: "Ce que fait Stance" },
  lead: {
    EN: "Stance sits on top of your HRIS, surveys and spreadsheets, and turns the signals behind retention, performance and cost into decisions.",
    FR: "Stance s'appuie sur votre SIRH, vos enquêtes et vos tableurs, et transforme les signaux de rétention, de performance et de coûts en décisions.",
  },
  f1: {
    t: { EN: "Detect workforce risk", FR: "Détecter le risque RH" },
    p: {
      EN: "Surface attrition, burnout and engagement risk before it reaches your P&L, with the factors explained on every flag.",
      FR: "Faites apparaître les risques d'attrition, d'épuisement et de désengagement avant qu'ils n'atteignent votre compte de résultat, avec les facteurs expliqués sur chaque alerte.",
    },
    heat: { EN: "Attrition risk · region × unit", FR: "Risque d'attrition · région × unité" },
  },
  f2: {
    t: { EN: "Answer leadership questions", FR: "Répondre aux questions de la direction" },
    p: {
      EN: "Ask any workforce question in plain language. Stance reads your data and answers with its reasoning and sources.",
      FR: "Posez n'importe quelle question RH en langage courant. Stance lit vos données et répond avec son raisonnement et ses sources.",
    },
  },
  f3: {
    t: { EN: "Act on the forecast", FR: "Agir sur les prévisions" },
    p: {
      EN: "Trigger interventions, alerts and committee briefings from the signals that matter, on a schedule or as they happen.",
      FR: "Déclenchez interventions, alertes et synthèses pour le comité à partir des signaux qui comptent, à date fixe ou au fil de l'eau.",
    },
  },
  levels: {
    critical: { EN: "Critical", FR: "Critique" },
    high: { EN: "High", FR: "Élevé" },
    medium: { EN: "Medium", FR: "Moyen" },
    low: { EN: "Low", FR: "Faible" },
  } satisfies Record<RiskLevel, L>,
}

/* Heatmap d'exemple reprise de l'aperçu actuel (valeurs /100). */
export const heat = {
  cols: ["Sales", "Eng", "Ops", "CS"],
  rows: [
    { r: "EMEA", v: [82, 60, 35, 46] },
    { r: "AMER", v: [55, 71, 42, 33] },
    { r: "APAC", v: [38, 48, 60, 26] },
  ],
}

export const cta = {
  h2: {
    EN: "Start with the demo dataset, then bring your own data",
    FR: "Commencez avec le jeu de démo, puis importez vos données",
  },
  lead: {
    EN: "The demo runs on the IBM HR Analytics dataset, 1,470 employees. When you are ready, import your own HR export as CSV or Excel.",
    FR: "La démo tourne sur le jeu de données IBM HR Analytics, 1 470 employés. Quand vous êtes prêts, importez votre propre export RH en CSV ou Excel.",
  },
  see: { EN: "See Stance in action", FR: "Voir Stance en action" },
  demo: { EN: "Book a demo", FR: "Demander une démo" },
}

export const footer = {
  features: { EN: "Features", FR: "Fonctionnalités" },
  dashboard: { EN: "Dashboard", FR: "Tableau de bord" },
  meta: { EN: "© 2026 Stance", FR: "© 2026 Stance" },
}
