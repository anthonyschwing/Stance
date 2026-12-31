// Calculs RH, partagés par la page d'accueil (scripts/accueil-donnees.js), le serveur (server.js)
// et le navigateur, quand un visiteur charge son propre fichier. Aucun accès au disque ni au réseau ici.
// Règle de fond : on compte des départs dans des groupes d'au moins 20 personnes. On ne note jamais un salarié.

// Ce que l'on compare à l'intérieur d'un groupe : les départs avec, et sans.
const FACTEURS = [
  { cle: 'heures', libelle: 'Heures supplémentaires', test: f => f.OverTime === 'Yes' },
  { cle: 'niveau', libelle: 'Premier niveau de poste', test: f => +f.JobLevel === 1 },
  { cle: 'equilibre', libelle: 'Équilibre de vie jugé mauvais', test: f => +f.WorkLifeBalance === 1 },
  { cle: 'anciennete', libelle: "Deux ans d'ancienneté ou moins", test: f => +f.YearsAtCompany <= 2 },
  { cle: 'environnement', libelle: 'Environnement de travail jugé mauvais', test: f => +f.EnvironmentSatisfaction === 1 },
  { cle: 'deplacements', libelle: 'Déplacements fréquents', test: f => f.BusinessTravel === 'Travel_Frequently' },
  { cle: 'satisfaction', libelle: 'Insatisfaction au travail', test: f => +f.JobSatisfaction === 1 },
  { cle: 'promotion', libelle: 'Pas de promotion depuis cinq ans ou plus', test: f => +f.YearsSinceLastPromotion >= 5 },
];
// Ce sur quoi une équipe RH et un manager peuvent agir directement.
const LEVIERS = ['heures', 'deplacements'];

const SERVICES = [
  { cle: 'Sales', libelle: 'Commercial' },
  { cle: 'Human Resources', libelle: 'RH' },
  { cle: 'Research & Development', libelle: 'R&D' },
];
const TRANCHES = [
  { cle: '0-2', libelle: '0 à 2 ans', min: 0, max: 2 },
  { cle: '3-5', libelle: '3 à 5 ans', min: 3, max: 5 },
  { cle: '6-10', libelle: '6 à 10 ans', min: 6, max: 10 },
  { cle: '11-plus', libelle: '11 ans et plus', min: 11, max: Infinity },
];
const GROUPE_MINIMUM = 20;

const estParti = f => f.Attrition === 'Yes';
const arrondir = n => Math.round(10 * n) / 10;
const dansTranche = t => f => +f.YearsAtCompany >= t.min && +f.YearsAtCompany <= t.max;

function taux(fiches) {
  return Math.round((1000 * fiches.filter(estParti).length) / fiches.length) / 10;
}

function calculerCockpit(fiches, services = SERVICES) {
  return {
    taux: taux(fiches),
    tranches: TRANCHES.map(t => t.libelle),
    services: services.map(({ cle, libelle }) => ({
      libelle,
      // null : groupe trop petit pour être affiché.
      cases: TRANCHES.map(t => {
        const g = fiches.filter(f => f.Department === cle && dansTranche(t)(f));
        return g.length < GROUPE_MINIMUM ? null : taux(g);
      }),
    })),
  };
}

// Groupe trop petit : ni effectif, ni taux.
function resumer(fiches) {
  if (fiches.length < GROUPE_MINIMUM) return { effectif: null, partDeparts: null };
  return { effectif: fiches.length, partDeparts: taux(fiches) };
}

function comparer(fiches) {
  return FACTEURS.map(({ cle, libelle, test }) => {
    const avec = resumer(fiches.filter(test));
    const sans = resumer(fiches.filter(f => !test(f)));
    const ecart = avec.partDeparts === null || sans.partDeparts === null
      ? null : arrondir(avec.partDeparts - sans.partDeparts);
    return { cle, libelle, avec, sans, ecart };
  });
}

// Vue d'ensemble : des totaux seulement, aucun salarié désigné.
function vueCockpit(fiches, services = SERVICES) {
  const partis = fiches.filter(estParti).length;
  const { tranches, services: lignes } = calculerCockpit(fiches, services);
  const parts = lignes.flatMap(s => s.cases).filter(c => c !== null);
  return {
    total: fiches.length,
    departs: partis,
    presents: fiches.length - partis,
    partDeparts: taux(fiches),
    services: services.map(({ cle, libelle }) => {
      const s = fiches.filter(f => f.Department === cle);
      const r = resumer(s);
      return { libelle, ...r, departs: r.effectif === null ? null : s.filter(estParti).length };
    }),
    groupes: { nombre: parts.length, auDessus: parts.filter(p => p > taux(fiches)).length },
    carte: { groupeMinimum: GROUPE_MINIMUM, tranches, services: lignes },
    facteurs: comparer(fiches),
  };
}

module.exports = {
  FACTEURS, LEVIERS, SERVICES, TRANCHES, GROUPE_MINIMUM,
  estParti, taux, dansTranche, calculerCockpit, comparer, vueCockpit,
};
