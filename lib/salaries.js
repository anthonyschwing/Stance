// Liste et fiches des salariés présents, à partir du fichier IBM et du barème commun.
// Aucun appel réseau : les textes des agents sont lus à part (server.js).
const { BAREME, SERVICES, TRANCHES, estParti, listerPresents } = require('./bareme');

const POSTES = {
  'Sales Executive': 'Chargé d’affaires',
  'Sales Representative': 'Représentant commercial',
  'Research Scientist': 'Chercheur',
  'Laboratory Technician': 'Technicien de laboratoire',
  'Research Director': 'Directeur de recherche',
  'Manufacturing Director': 'Directeur de production',
  'Healthcare Representative': 'Délégué médical',
  'Human Resources': 'Chargé de ressources humaines',
  'Manager': 'Manager',
};

// Dans l'ordre des branches de l'étoile.
const NOTES = [
  { cle: 'satisfaction', champ: 'JobSatisfaction' },
  { cle: 'relations', champ: 'RelationshipSatisfaction' },
  { cle: 'equilibre', champ: 'WorkLifeBalance' },
  { cle: 'implication', champ: 'JobInvolvement' },
  { cle: 'environnement', champ: 'EnvironmentSatisfaction' },
];

const CRITERES_COMPASS = [
  { cle: 'experience', champ: 'TotalWorkingYears', poids: 40 },
  { cle: 'anciennete', champ: 'YearsAtCompany', poids: 20 },
  { cle: 'etudes', champ: 'Education', poids: 15 },
  { cle: 'implication', champ: 'JobInvolvement', poids: 15 },
  { cle: 'formations', champ: 'TrainingTimesLastYear', poids: 10 },
];
const NIVEAU_MAXIMUM = 5;
const GROUPE_COMPASS = 10;

const cleTranche = t => (t.max === Infinity ? `${t.min}+` : `${t.min}-${t.max}`);

// Le critère qui pèse le plus ; à égalité, le premier du barème. Aucun point : null.
function raisonPrincipale(points) {
  return points.reduce((a, p) => (a === null || p.points > a.points ? p : a), null)?.cle ?? null;
}

function vueSalaries(fiches) {
  const salaries = listerPresents(fiches).map(s => ({
    ...s,
    poste: POSTES[s.poste] || s.poste,
    tranche: cleTranche(TRANCHES.find(t => s.anciennete >= t.min && s.anciennete <= t.max)),
    raison: raisonPrincipale(s.points),
  }));
  return {
    presents: salaries.length,
    // Choix proposés par les filtres.
    services: SERVICES.map(s => s.libelle),
    tranches: TRANCHES.map(t => ({ cle: cleTranche(t), libelle: t.libelle })),
    raisons: BAREME.map(({ cle, libelle }) => ({ cle, libelle })),
    salaries: salaries.sort((a, b) => b.score - a.score || a.numero - b.numero),
  };
}

const moyenne = valeurs => valeurs.reduce((s, v) => s + v, 0) / valeurs.length;

function mediane(valeurs) {
  const v = [...valeurs].sort((a, b) => a - b);
  const milieu = Math.floor(v.length / 2);
  return v.length % 2 ? v[milieu] : (v[milieu - 1] + v[milieu]) / 2;
}

// Parcours comparé à la médiane du niveau de poste supérieur, dans le service ou,
// si le groupe est trop petit, dans toute l'entreprise. Niveau 5 : null.
function comparer(fiche, presents) {
  const niveau = +fiche.JobLevel;
  if (niveau >= NIVEAU_MAXIMUM) return null;
  const superieurs = presents.filter(f => +f.JobLevel === niveau + 1);
  const duService = superieurs.filter(f => f.Department === fiche.Department);
  const repli = duService.length < GROUPE_COMPASS;
  const groupe = repli ? superieurs : duService;
  const criteres = CRITERES_COMPASS.map(({ cle, champ, poids }) => ({
    cle, poids, valeur: +fiche[champ], mediane: mediane(groupe.map(f => +f[champ])),
  }));
  const total = criteres.reduce((s, c) => s + c.poids * (c.mediane === 0 ? 1 : Math.min(1, c.valeur / c.mediane)), 0);
  return {
    score: Math.round(total),
    effectif: groupe.length,
    perimetre: repli ? 'entreprise' : 'service',
    criteres: criteres.map(({ cle, valeur, mediane }) => ({ cle, valeur, mediane })),
  };
}

// Numéro reçu dans une adresse : null s'il est invalide, inconnu, ou celui d'un salarié parti.
function trouverPresent(fiches, numero) {
  if (!/^[1-9]\d{0,6}$/.test(String(numero))) return null;
  return fiches.find(f => +f.EmployeeNumber === +numero && !estParti(f)) || null;
}

function vueFiche(fiches, numero) {
  const fiche = trouverPresent(fiches, numero);
  if (!fiche) return null;
  const presents = fiches.filter(f => !estParti(f));
  const service = presents.filter(f => f.Department === fiche.Department);
  const [salarie] = listerPresents([fiche]);
  return {
    ...salarie,
    poste: POSTES[salarie.poste] || salarie.poste,
    // Échelle des barres : le critère le plus lourd du barème.
    pointsMaximum: Math.max(...BAREME.map(c => c.points)),
    notes: NOTES.map(({ cle, champ }) => ({ cle, valeur: +fiche[champ], moyenne: moyenne(service.map(f => +f[champ])) })),
    compass: comparer(fiche, presents),
  };
}

module.exports = { POSTES, mediane, raisonPrincipale, trouverPresent, vueSalaries, vueFiche };
