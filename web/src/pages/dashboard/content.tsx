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
  suggestions: [
    { EN: "Why is attrition rising?", FR: "Pourquoi l'attrition augmente-t-elle ?" }, // d.cop.s1
    { EN: "Where is burnout risk highest?", FR: "Où le risque d'épuisement est-il le plus élevé ?" }, // d.cop.s2
    { EN: "Forecast retention next quarter", FR: "Prévoir la rétention pour le prochain trimestre" }, // d.cop.s3
  ] as L[],
}

export const pending = {
  title: { EN: "This view hasn't been migrated yet", FR: "Cette vue n'est pas encore migrée" },
  body: {
    EN: "It is still available in the current dashboard.",
    FR: "Elle reste disponible dans le dashboard actuel.",
  },
  cta: { EN: "Open in the current dashboard", FR: "Ouvrir dans le dashboard actuel" },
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
