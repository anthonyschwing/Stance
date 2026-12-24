// Barème de risque et calculs RH, partagés par la page d'accueil
// (scripts/accueil-donnees.js) et le serveur (server.js).
// Toute règle de calcul se change ici, et nulle part ailleurs.
const fs = require('node:fs');
const path = require('node:path');

const SOURCE = path.join(__dirname, '..', 'data', 'ibm-hr.csv');

const BAREME = [
  { cle: 'heures', points: 17, libelle: 'Heures supplémentaires', test: f => f.OverTime === 'Yes' },
  { cle: 'niveau', points: 12, libelle: 'Premier niveau de poste', test: f => +f.JobLevel === 1 },
  { cle: 'equilibre', points: 11, libelle: 'Équilibre de vie noté 1 sur 4', test: f => +f.WorkLifeBalance === 1 },
  { cle: 'anciennete', points: 11, libelle: "Deux ans d'ancienneté ou moins", test: f => +f.YearsAtCompany <= 2 },
  { cle: 'actions', points: 11, libelle: 'Aucune stock-option', test: f => +f.StockOptionLevel === 0 },
  { cle: 'environnement', points: 10, libelle: 'Environnement noté 1 sur 4', test: f => +f.EnvironmentSatisfaction === 1 },
  { cle: 'deplacements', points: 8, libelle: 'Déplacements fréquents', test: f => f.BusinessTravel === 'Travel_Frequently' },
  { cle: 'satisfaction', points: 7, libelle: 'Satisfaction au travail notée 1 sur 4', test: f => +f.JobSatisfaction === 1 },
  { cle: 'promotion', points: 7, libelle: 'Pas de promotion depuis cinq ans ou plus', test: f => +f.YearsSinceLastPromotion >= 5 },
  { cle: 'implication', points: 6, libelle: 'Implication notée 1 ou 2 sur 4', test: f => +f.JobInvolvement <= 2 },
];

// Le fichier IBM ne contient ni guillemets ni virgules dans ses valeurs.
function lireCsv(texte) {
  const [entete, ...lignes] = texte.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const colonnes = entete.split(',');
  return lignes.map((ligne, i) => {
    const valeurs = ligne.split(',');
    if (valeurs.length !== colonnes.length) throw new Error(`Ligne ${i + 2} illisible`);
    return Object.fromEntries(colonnes.map((c, j) => [c, valeurs[j]]));
  });
}

function noter(fiche) {
  const criteres = BAREME.filter(c => c.test(fiche));
  return { score: criteres.reduce((s, c) => s + c.points, 0), criteres: criteres.map(c => c.cle) };
}

const SERVICES = [
  { cle: 'Sales', libelle: 'Commercial' },
  { cle: 'Human Resources', libelle: 'RH' },
  { cle: 'Research & Development', libelle: 'R&D' },
];
const TRANCHES = [
  { libelle: '0 à 2 ans', min: 0, max: 2 },
  { libelle: '3 à 5 ans', min: 3, max: 5 },
  { libelle: '6 à 10 ans', min: 6, max: 10 },
  { libelle: '11 ans et plus', min: 11, max: Infinity },
];
const GROUPE_MINIMUM = 20;
const CRITIQUE = 55;
const ELEVE = 40;
const NIVEAUX = [
  { cle: 'critique', libelle: 'Critique', min: CRITIQUE },
  { cle: 'eleve', libelle: 'Élevé', min: ELEVE },
  { cle: 'modere', libelle: 'Modéré', min: 25 },
  { cle: 'faible', libelle: 'Faible', min: 0 },
];

const niveau = score => NIVEAUX.find(n => score >= n.min);
const estParti = f => f.Attrition === 'Yes';

function taux(fiches) {
  return Math.round((1000 * fiches.filter(f => f.Attrition === 'Yes').length) / fiches.length) / 10;
}

function calculerCockpit(fiches) {
  const presents = fiches.filter(f => f.Attrition !== 'Yes').map(f => noter(f).score);
  return {
    taux: taux(fiches),
    critique: presents.filter(s => s >= CRITIQUE).length,
    eleve: presents.filter(s => s >= ELEVE && s < CRITIQUE).length,
    tranches: TRANCHES.map(t => t.libelle),
    services: SERVICES.map(({ cle, libelle }) => ({
      libelle,
      // null : groupe trop petit pour être affiché.
      cases: TRANCHES.map(t => {
        const g = fiches.filter(f => f.Department === cle && +f.YearsAtCompany >= t.min && +f.YearsAtCompany <= t.max);
        return g.length < GROUPE_MINIMUM ? null : taux(g);
      }),
    })),
  };
}

let fichesEnMemoire = null;
// Le fichier fait partie du déploiement : il ne change pas tant que le serveur tourne.
function lireFiches() {
  fichesEnMemoire ??= lireCsv(fs.readFileSync(SOURCE, 'utf8'));
  return fichesEnMemoire;
}

const libelleService = cle => (SERVICES.find(s => s.cle === cle) || { libelle: cle }).libelle;

// Groupe trop petit : ni effectif, ni taux.
function resumer(fiches) {
  if (fiches.length < GROUPE_MINIMUM) return { effectif: null, partDeparts: null };
  return { effectif: fiches.length, partDeparts: taux(fiches) };
}

// Vue d'ensemble : des totaux seulement, aucun salarié désigné.
function vueCockpit(fiches) {
  const presents = fiches.filter(f => !estParti(f));
  const notes = presents.map(f => ({ service: f.Department, niveau: niveau(noter(f).score).cle }));
  const compter = (cle, service) => notes.filter(n => n.niveau === cle && (!service || n.service === service)).length;
  const { tranches, services } = calculerCockpit(fiches);
  return {
    total: fiches.length,
    departs: fiches.length - presents.length,
    presents: presents.length,
    partDeparts: taux(fiches),
    // Départs sur tout le fichier ; présents et risques sur les salariés encore là.
    services: SERVICES.map(({ cle, libelle }) => ({
      libelle,
      ...resumer(fiches.filter(f => f.Department === cle)),
      presents: notes.filter(n => n.service === cle).length,
      critiques: compter('critique', cle),
      eleves: compter('eleve', cle),
    })),
    // Les niveaux ne portent que sur les salariés présents.
    niveaux: NIVEAUX.map(n => ({ ...n, nombre: compter(n.cle) })),
    carte: { groupeMinimum: GROUPE_MINIMUM, tranches, services },
    facteurs: BAREME.map(({ cle, points, libelle, test }) => {
      const avec = resumer(fiches.filter(test));
      const sans = resumer(fiches.filter(f => !test(f)));
      const ecart = avec.partDeparts === null || sans.partDeparts === null
        ? null : Math.round(10 * (avec.partDeparts - sans.partDeparts)) / 10;
      return { cle, libelle, points, avec, sans, ecart };
    }),
  };
}

function listerPresents(fiches) {
  return fiches.filter(f => !estParti(f)).map(f => {
    const { score, criteres } = noter(f);
    return {
      numero: +f.EmployeeNumber,
      poste: f.JobRole,
      service: libelleService(f.Department),
      anciennete: +f.YearsAtCompany,
      score,
      niveau: niveau(score).cle,
      points: BAREME.filter(c => criteres.includes(c.cle)).map(({ cle, libelle, points }) => ({ cle, libelle, points })),
    };
  });
}

module.exports = {
  SOURCE, BAREME, SERVICES, TRANCHES, NIVEAUX, GROUPE_MINIMUM,
  lireFiches, noter, niveau, estParti, taux, calculerCockpit, vueCockpit, listerPresents,
};
