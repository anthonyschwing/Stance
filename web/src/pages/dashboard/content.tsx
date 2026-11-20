import type { Lang } from "@/lib/i18n"

/*
  Textes du dashboard, EN et FR.
  EN = valeur de repli passée à T(key, fallback) dans le code actuel ;
  FR = valeur de assets/i18n.js pour la même clé (clé indiquée en commentaire).
  Quand i18n.js n'a pas de traduction, le texte anglais est conservé en FR,
  comme aujourd'hui. Copy inchangée (décision validée), sauf mention contraire.
*/

type L = Record<Lang, string>
const same = (s: string): L => ({ EN: s, FR: s })

export type ViewId =
  | "overview"
  | "attrition"
  | "engagement"
  | "retention"
  | "employee"
  | "heatmaps"
  | "insights"
  | "reports"

export const NAV: { id: ViewId; group: "Analytics" | "People" | "Workspace"; badge?: string }[] = [
  { id: "overview", group: "Analytics" },
  { id: "attrition", group: "Analytics" },
  { id: "engagement", group: "Analytics", badge: "10" },
  { id: "retention", group: "Analytics" },
  { id: "employee", group: "People" },
  { id: "heatmaps", group: "Workspace" },
  { id: "insights", group: "Workspace" },
  { id: "reports", group: "Workspace", badge: "3" },
]

export const BNAV: ViewId[] = ["overview", "attrition", "employee", "heatmaps"]

// d.nav.* (le libellé et le titre sont identiques dans le code actuel)
export const navLabel: Record<ViewId, L> = {
  overview: { EN: "Executive Briefing", FR: "Briefing Exécutif" },
  attrition: same("Analytics Hub"),
  engagement: same("Workforce Pulse"),
  retention: same("Risk Intelligence"),
  employee: same("Employee Intelligence"),
  heatmaps: same("Pipelines"),
  insights: { EN: "Saved Reports", FR: "Rapports sauvegardés" },
  reports: { EN: "Config", FR: "Configuration" },
}

// d.title.*
export const viewTitle: Record<ViewId, L> = {
  ...navLabel,
  reports: { EN: "Config", FR: "Configuration" },
}

// d.bnav.*
export const bnavLabel: Partial<Record<ViewId, L>> = {
  overview: same("Briefing"),
  attrition: { EN: "Analytics", FR: "Analyses" },
  employee: { EN: "People", FR: "Employés" },
  heatmaps: same("Pipelines"),
}

// d.group.*
export const groupLabel: Record<"Analytics" | "People" | "Workspace", L> = {
  Analytics: { EN: "Analytics", FR: "Analytique" },
  People: { EN: "People", FR: "Personnes" },
  Workspace: { EN: "Workspace", FR: "Espace de travail" },
}

export const shell = {
  menu: same("Menu"), // d.menu
  close: { EN: "Close", FR: "Fermer" }, // d.close
  cockpitLink: same("Cockpit — Direction view"), // d.nav.cockpit (pas de FR)
  user: same("Claire Lefèvre"),
  userRole: { EN: "Chief People Officer", FR: "Directrice des Ressources Humaines" }, // d.userrole
  crumbWorkspace: { EN: "Workspace", FR: "Espace de travail" }, // d.crumb.workspace
  crumbCockpit: same("Cockpit"), // d.crumb.cockpit
  live: { EN: "Live", FR: "En direct" }, // d.live
  synced: { EN: "Synced 2m ago", FR: "Synchronisé il y a 2 min" }, // d.synced
  // Renommé (décision validée) : « Calm / Cockpit » prêtait à confusion avec le Cockpit COMEX.
  densityLabel: { EN: "Density", FR: "Densité" },
  densityCalm: { EN: "Comfortable", FR: "Confortable" },
  densityCompact: { EN: "Compact", FR: "Compact" },
  lang: { EN: "Language", FR: "Langue" },
  toLight: { EN: "Switch to light theme", FR: "Passer en thème clair" },
  toDark: { EN: "Switch to dark theme", FR: "Passer en thème sombre" },
  toggleSidebar: { EN: "Toggle sidebar", FR: "Afficher ou masquer la barre latérale" },
}

export const search = {
  placeholder: { EN: "Search people, teams, signals…", FR: "Rechercher personnes, équipes, signaux…" }, // d.search
  noResults: same("No results for"),
  employees: same("Employees"),
  departments: same("Departments"),
  employeesCount: same("employees"),
  risk: same("risk"),
}

export const banner = {
  demo: { EN: "Demo based on the IBM HR Analytics dataset (1,470 employees)", FR: "Démo basée sur le dataset IBM HR Analytics (1 470 employés)" }, // demo.banner
  client: { EN: "Showing your imported HR data.", FR: "Affichage de vos données RH importées." }, // data.banner.client
  clientEmpty: {
    EN: "No imported data yet — processing can take a few minutes after upload. Switch back to the demo, or check again shortly.",
    FR: "Aucune donnée importée pour l'instant — le traitement peut prendre quelques minutes après l'envoi. Revenez à la démo, ou vérifiez à nouveau sous peu.",
  }, // data.banner.clientEmpty
  sourceLabel: same("Data source"),
  sourceDemo: { EN: "IBM Demo", FR: "Démo IBM" }, // data.source.demo
  sourceClient: { EN: "My data", FR: "Mes données" }, // data.source.client
}

export const gate = {
  title: { EN: "Load the dataset", FR: "Charger le jeu de données" },
  desc: {
    EN: "This Stance demo analyzes the IBM HR Analytics Employee Attrition dataset — the standard reference in HR research, used to illustrate the analysis engine's capabilities.",
    FR: "Cette démo de Stance analyse le dataset IBM HR Analytics Employee Attrition — la référence standard en recherche RH, utilisée pour illustrer les capacités du moteur d'analyse.",
  },
  cta: { EN: "Load the IBM HR dataset", FR: "Charger le jeu de données IBM HR" },
  ctaSub: { EN: "1,470 employees · results in 3 seconds", FR: "1 470 employés · résultat en 3 secondes" },
  own: { EN: "Import your own HR data (CSV or Excel) →", FR: "Importer vos propres données RH (CSV ou Excel) →" },
}

export const copilotText = {
  fab: { EN: "Ask Stance", FR: "Demander à Stance" }, // d.fab
  title: same("Stance Copilot"),
  author: same("Stance"),
  greeting: {
    EN: "Hi — I'm your Stance Copilot. Ask me anything about your workforce data and I'll answer with sources.",
    FR: "Bonjour — je suis votre Copilote Stance. Posez-moi n'importe quelle question sur vos données RH.",
  }, // d.cop.greeting
  sub: { EN: "Reading 12,480 employee records", FR: "12 480 dossiers employés lus" }, // d.cop.sub
  ph: { EN: "Ask about attrition, engagement, retention…", FR: "Demandez sur l'attrition, l'engagement, la rétention…" }, // d.cop.ph
  ask: { EN: "Ask", FR: "Demander" }, // d.cop.ask
  clear: { EN: "Clear conversation", FR: "Effacer la conversation" }, // d.cop.clear
  insightQ: { EN: "Tell me more about", FR: "En savoir plus sur" }, // d.cop.insightQ
  typing: { EN: "Stance is writing…", FR: "Stance rédige…" },
  // Réponse structurée du RAG (libellés codés en dur en anglais dans formatStanceResponse jusqu'ici)
  risk: { EN: "Risk", FR: "Risque" },
  confidence: { EN: "Confidence", FR: "Confiance" },
  recommendations: { EN: "Recommendations", FR: "Recommandations" },
  you: { EN: "You", FR: "Vous" },
  suggestions: [
    { EN: "Why is attrition rising?", FR: "Pourquoi l'attrition augmente-t-elle ?" }, // d.cop.s1
    { EN: "Where is burnout risk highest?", FR: "Où le risque d'épuisement est-il le plus élevé ?" }, // d.cop.s2
    { EN: "Forecast retention next quarter", FR: "Prévoir la rétention pour le prochain trimestre" }, // d.cop.s3
  ] as L[],
}

export const bf = {
  metaline: { EN: "Executive briefing", FR: "Briefing exécutif · déc. 2026 · 12 480 employés" },
  employees: same("employees"),
  loading: same("loading…"),
  gauge: { EN: "Workforce Health Score", FR: "Score de Santé de la Workforce" },
  healthStatus: { EN: "Healthy · improving", FR: "Sain · en amélioration" },
  narr: {
    EN: "Risk is concentrated, not systemic — 2 of 14 units drive 64% of projected exits. Acting now protects ~€1.4M in cost-to-replace.",
    FR: "Le risque est concentré, pas systémique — 2 unités sur 14 concentrent 64 % des départs projetés. Agir maintenant protège ~1,4 M€ de coûts de remplacement.",
  },
  execTitle: { EN: "Executive Summary", FR: "Synthèse exécutive" },
  confSub: { EN: "Briefing reliability", FR: "Fiabilité du briefing" },
  confTitle: { EN: "AI Confidence", FR: "Confiance IA" },
  conf1: { EN: "Analysis confidence", FR: "Confiance de l'analyse" },
  conf2: { EN: "Forecast reliability", FR: "Fiabilité de la prévision" },
  stabSub: {
    "3M": { EN: "Last 12 weeks", FR: "12 dernières semaines" },
    "6M": { EN: "Last 6 months", FR: "6 derniers mois" },
    "1A": { EN: "Last 12 months", FR: "12 derniers mois" },
    "3A": { EN: "Last 3 years", FR: "3 dernières années" },
  } as Record<"3M" | "6M" | "1A" | "3A", L>,
  stabTitle: { EN: "Workforce Stability is Improving", FR: "La stabilité de la Workforce s'améliore" },
  stabNote: {
    EN: "AI Insight: Removing the top 3 exit drivers is modeled to sustain this improving trend into Q2.",
    FR: "IA Insight : Supprimer les 3 principaux facteurs d'attrition est modélisé pour maintenir la tendance améliorée au T2.",
  },
  stabDemo: { EN: "Demo data", FR: "Données de démo" },
  stabRange: { EN: "Period", FR: "Période" },
  stabValue: { EN: "Stability", FR: "Stabilité" },
  retSub: { EN: "Forecast · 12 months", FR: "Prévision · 12 mois" },
  retTitle: { EN: "Retention projection", FR: "Projection de rétention" },
  retForecast: same("12M FORECAST"),
  retTrailing: same("▲ vs 89.8% trailing"),
  retWith: { EN: "With actions: 93.1%", FR: "Avec actions : 93,1 %" },
  topRiskSub: { EN: "Exit driver breakdown", FR: "Répartition des facteurs de départ" },
  topRiskTitle: { EN: "Top risk categories", FR: "Top catégories de risque" },
  heatSub: { EN: "Attrition risk · region × department", FR: "Risque attrition · région × département" },
  heatTitle: { EN: "Attrition by region", FR: "Attrition par région" },
  critSub: { EN: "Critical signals", FR: "Signaux critiques" },
  needsTitle: { EN: "Needs Attention", FR: "Nécessite attention" },
  live: same("LIVE"),
  spotSub: { EN: "Employee spotlight", FR: "Focus employé" },
  spotTitle: { EN: "Highest Flight Risk", FR: "Risque de départ le plus élevé" },
  spotLine: {
    EN: "Top-quartile closer. External profile activity up sharply. Act within 6–8 weeks.",
    FR: "Closeuse top-5%, signaux d'engagement en baisse. Fenêtre de 6–8 semaines pour agir.",
  },
  spotCta: { EN: "View Employee Intelligence", FR: "ADN Employé · archétype IA" }, // emp.dna
  recSub: { EN: "AI-generated · High confidence", FR: "Généré par IA" },
  recTitle: { EN: "Strategic Recommendations", FR: "Recommandations stratégiques" },
  wcSub: { EN: "Since last month", FR: "Depuis le mois dernier" },
  wcTitle: { EN: "What changed", FR: "Ce qui a changé" },
  wcAttrition: { EN: "Attrition risk", FR: "Risque d'attrition" },
  wcEngagement: { EN: "Engagement", FR: "Engagement" },
  wcPromo: { EN: "Promotion velocity", FR: "Vélocité de promotion" },
  wcOvertime: { EN: "Overtime load", FR: "Charge horaire" },
  showAll: { EN: "Show all", FR: "Tout afficher" }, // hm.showAll
  showLess: { EN: "Show less", FR: "Réduire" }, // hm.showLess
}

export const kpi = {
  headcount: { EN: "Headcount", FR: "Effectif total" },
  attrition: same("Attrition 12M"),
  risk: { EN: "Risk Index", FR: "Indice de risque" },
  retention: { EN: "Retention 12M", FR: "Rétention 12M" },
  engagement: same("Engagement"),
  enps: same("eNPS"),
}

export const riskCat = {
  comp: { EN: "Compensation", FR: "Rémunération" },
  career: { EN: "Career path", FR: "Parcours carrière" },
  workload: { EN: "Workload", FR: "Charge de travail" },
  manager: { EN: "Manager", FR: "Management" },
  other: { EN: "Other", FR: "Autre" },
}

// hm.lvl.*
export const heatLevel = {
  high: { EN: "High", FR: "Élevé" },
  mid: { EN: "Medium", FR: "Moyen" },
  low: { EN: "Low", FR: "Faible" },
}

// val.risk.* : libellés des niveaux de risque des données (RiskBadge)
export const riskLevelLabel = {
  Critical: { EN: "Critical", FR: "Critique" },
  High: { EN: "High", FR: "Élevé" },
  Moderate: { EN: "Moderate", FR: "Modéré" },
  Low: { EN: "Low", FR: "Faible" },
}

// val.effort.* et val.pri.*
export const effortLabel: Record<string, L> = {
  Low: { EN: "Low", FR: "Faible" },
  Medium: { EN: "Medium", FR: "Moyen" },
  High: { EN: "High", FR: "Élevé" },
}
export const priorityLabel: Record<string, L> = {
  hi: { EN: "High", FR: "Élevé" },
  md: { EN: "Med", FR: "Moyen" },
}

// emp.*
export const emp = {
  back: { EN: "Back to Dashboard", FR: "Retour au tableau de bord" },
  shortlist: { EN: "Shortlist", FR: "Sélection" },
  dna: { EN: "Employee DNA · AI archetype", FR: "ADN Employé · archétype IA" },
  dept: { EN: "Department", FR: "Département" },
  role: { EN: "Role", FR: "Poste" },
  riskScore: { EN: "Risk score", FR: "Score de risque" },
  riskLevel: { EN: "Risk level", FR: "Niveau de risque" },
  tenure: { EN: "Tenure", FR: "Ancienneté" },
  base: { EN: "Location", FR: "Lieu" },
  profile: { EN: "Profile", FR: "Profil" },
  radarSub: { EN: "Workforce Profile", FR: "Profil Workforce" },
  radarTitle: { EN: "Performance & retention radar", FR: "Radar performance & rétention" },
  radarChip: { EN: "8-dimension model", FR: "Modèle 8 dimensions" },
  vsLast: same("vs last review"),
  summarySub: { EN: "AI summary", FR: "Synthèse IA" },
  summaryTitle: { EN: "Scouting read", FR: "Lecture scouting" },
  summaryConf: { EN: "Confidence 92%", FR: "Confiance 92 %" },
  summaryModel: { EN: "Model · Stance People-Intelligence v4", FR: "Modèle · Stance People-Intelligence v4" },
  summaryUpdated: { EN: "Updated 2h ago", FR: "Mis à jour il y a 2h" },
  actionsSub: { EN: "Recommended actions", FR: "Actions recommandées" },
  actionsTitle: { EN: "The retention play", FR: "Le plan de rétention" },
  actionsMoves: { EN: "moves", FR: "actions" },
  priority: { EN: "Priority", FR: "Priorité" },
  effort: same("Effort"),
  factorsSub: { EN: "Top risk factors", FR: "Facteurs de risque principaux" },
  factorsTitle: { EN: "What is driving the score", FR: "Ce qui influence le score" },
  trendUp: { EN: "Rising", FR: "En hausse" },
  trendDown: { EN: "Falling", FR: "En baisse" },
  trendFlat: { EN: "Stable", FR: "Stable" },
  empty: { EN: "No employee data for this source yet.", FR: "Aucune donnée collaborateur pour cette source." },
}

// ret.*
export const ret = {
  proj: { EN: "Retention 12M (proj.)", FR: "Rétention 12M (proj.)" },
  projD: { EN: "▲ vs 89.8 trailing", FR: "▲ vs 89,8 % tendance" },
  interv: { EN: "With interventions", FR: "Avec interventions" },
  intervD: { EN: "▲ +1.7 pts", FR: "▲ +1,7 pts" },
  ci: { EN: "Confidence interval", FR: "Intervalle de confiance" },
  ciD: { EN: "model 94%", FR: "modèle 94 %" },
  stab: { EN: "Workforce stability", FR: "Stabilité de la workforce" },
  stabV: { EN: "High", FR: "Haute" },
  stabD: { EN: "2 units at risk", FR: "2 unités à risque" },
  p1Sub: { EN: "Forecast · 12 months", FR: "Prévision · 12 mois" },
  p1Title: { EN: "Projected headcount stability", FR: "Projection de la stabilité des effectifs" },
  projected: { EN: "Projected", FR: "Projeté" },
}

// val.driver.*
export const driverLabel: Record<string, L> = {
  Compensation: { EN: "Compensation", FR: "Rémunération" },
  "Career path": { EN: "Career path", FR: "Parcours" },
  Workload: { EN: "Workload", FR: "Charge" },
  Manager: { EN: "Manager", FR: "Manager" },
}

// val.status.*
export const statusLabel: Record<string, L> = {
  Ready: { EN: "Ready", FR: "Prêt" },
  Draft: { EN: "Draft", FR: "Brouillon" },
}

// attr.*
export const attr = {
  exits: { EN: "Predicted exits (12M)", FR: "Départs projetés (12M)" },
  exitsD: { EN: "▼ 132 vs no-action", FR: "▼ 132 vs. sans action" },
  highrisk: { EN: "High-risk employees", FR: "Employés à haut risque" },
  highriskD: { EN: "▲ 32 flagged", FR: "▲ 32 signalés" },
  regret: { EN: "Regretted attrition", FR: "Attrition regrettable" },
  regretD: { EN: "▼ 0.8 vs LY", FR: "▼ 0,8 vs. N-1" },
  cost: { EN: "Cost-to-replace at risk", FR: "Coût de remplacement à risque" },
  costD: { EN: "addressable now", FR: "adressable maintenant" },
  p1Sub: { EN: "High-risk employees", FR: "Employés à haut risque" },
  p1Title: { EN: "Ranked by model risk score", FR: "Classés par score de risque modèle" },
  p1Chip: { EN: "Showing top 8 of 847", FR: "Top 8 sur 847" },
  thEmp: { EN: "Employee", FR: "Employé" },
  thDept: { EN: "Department", FR: "Département" },
  thTenure: { EN: "Tenure", FR: "Ancienneté" },
  thDriver: { EN: "Top driver", FR: "Facteur principal" },
  thRisk: { EN: "Risk", FR: "Risque" },
  p2Sub: { EN: "Risk by department", FR: "Risque par département" },
  p2Title: { EN: "Where the risk lives", FR: "Où réside le risque" },
  p3Sub: { EN: "Cohort analysis", FR: "Analyse par cohorte" },
  p3Title: { EN: "Risk by tenure band", FR: "Risque par tranche d'ancienneté" },
  bands: [
    { EN: "<1 year", FR: "< 1 an" },
    { EN: "1–2 years", FR: "1–2 ans" },
    { EN: "2–4 years", FR: "2–4 ans" },
    { EN: "4–8 years", FR: "4–8 ans" },
    { EN: "8+ years", FR: "8 ans et +" },
  ] as L[],
  p4Sub: { EN: "Recommendations", FR: "Recommandations" },
  p4Title: { EN: "Prioritized actions", FR: "Actions prioritaires" },
  effort: { EN: "effort", FR: "effort" },
}

// eng.*
export const eng = {
  enps: same("eNPS"),
  enpsD: { EN: "▲ 6 vs Q3", FR: "▲ 6 vs T3" },
  pulse: { EN: "Pulse score", FR: "Score Pulse" },
  pulseD: same("▲ 3 pts"),
  part: same("Participation"),
  partD: same("▲ 4 pts"),
  atrisk: { EN: "At-risk teams", FR: "Équipes à risque" },
  atriskD: same("Ops · APAC"),
  p1Sub: { EN: "Pulse trend · 12 months", FR: "Tendance Pulse · 12 mois" },
  p1Title: { EN: "Engagement is recovering", FR: "L'engagement se redresse" },
  p2Sub: { EN: "By department", FR: "Par département" },
  p2Title: { EN: "Engagement score", FR: "Score d'engagement" },
  p3Sub: { EN: "Drivers", FR: "Facteurs" },
  p3Title: { EN: "What moves engagement", FR: "Ce qui fait bouger l'engagement" },
  recognition: { EN: "Recognition", FR: "Reconnaissance" },
  manager: same("Manager"),
  growth: { EN: "Growth", FR: "Évolution" },
  workload: { EN: "Workload", FR: "Charge" },
  p4Sub: { EN: "Weak signal", FR: "Signal faible" },
  p4Title: { EN: "Engagement drift · Ops APAC", FR: "Dérive engagement · Ops APAC" },
  p4Body: {
    EN: "Pulse −6 pts since Q3, 1:1 cadence −22%, correlated with two manager transitions.",
    FR: "Pulse −6 pts depuis T3, cadence 1:1 −22 %, corrélé avec deux transitions managériales.",
  },
  chipPulse: same("Pulse −6"),
  chipCadence: { EN: "1:1s −22%", FR: "1:1 −22 %" },
  chipPto: { EN: "PTO unused ↑", FR: "Congés non pris ↑" },
  score: { EN: "Score", FR: "Score" },
}

// hm.p*
export const hm = {
  p1Sub: { EN: "Attrition risk", FR: "Risque d'attrition" },
  p1Title: { EN: "Risk × region", FR: "Risque × région" },
  p2Sub: { EN: "Overtime load", FR: "Charge horaire" },
  p2Title: { EN: "Hours × region", FR: "Heures × région" },
  p3Sub: same("Engagement"),
  p3Title: { EN: "Pulse × region (inverse)", FR: "Pulse × région (inversé)" },
  p4Sub: { EN: "Compensation gap", FR: "Écart de rémunération" },
  p4Title: { EN: "Below-band % × region", FR: "% sous-bande × région" },
}

// ins.*
export const ins = {
  active: { EN: "Active signals", FR: "Signaux actifs" },
  activeD: { EN: "3 high severity", FR: "3 haute sévérité" },
  week: { EN: "Detected this week", FR: "Détectés cette semaine" },
  weekD: { EN: "▲ 4 vs last wk", FR: "▲ 4 vs semaine préc." },
  conf: { EN: "Avg confidence", FR: "Confiance moyenne" },
  confD: { EN: "model health: good", FR: "santé modèle : bonne" },
  actions: { EN: "Actions generated", FR: "Actions générées" },
  actionsD: { EN: "9 prioritized", FR: "9 priorisées" },
  recSub: { EN: "Generated recommendations", FR: "Recommandations générées" },
  recTitle: { EN: "What to do next", FR: "Que faire ensuite" },
  impact: same("Impact"),
  effort: same("Effort"),
}

// rep.* et d.sum.*
export const rep = {
  intro: {
    EN: "Board-ready executive summaries, generated from your live workforce data. Every number is explainable and sourced.",
    FR: "Synthèses exécutives prêtes pour le conseil, générées depuis vos données RH en temps réel. Chaque chiffre est explicable et sourcé.",
  },
  generate: { EN: "Generate summary", FR: "Générer une synthèse" },
  ai: { EN: "AI-generated", FR: "Généré par IA" },
  preparedFor: { EN: "PREPARED FOR", FR: "PRÉPARÉ POUR" },
  employees: { EN: "12,480 EMPLOYEES", FR: "12 480 EMPLOYÉS" },
  export: { EN: "Export PDF", FR: "Exporter PDF" },
  close: { EN: "Close", FR: "Fermer" },
}
