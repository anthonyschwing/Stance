// Calcule à l'avance les données de la page d'accueil.
// Usage : node scripts/accueil-donnees.js
// La page n'appelle ni Airtable, ni Claude, ni N8N : elle lit le fichier produit ici.
const fs = require('node:fs');
const path = require('node:path');

const SOURCE = path.join(__dirname, '..', 'data', 'ibm-hr.csv');
const SORTIE = path.join(__dirname, '..', 'web', 'src', 'pages', 'accueil', 'donnees.json');

const SEUILS = [25, 30, 35, 40, 45, 50, 55, 60];
const NB_BARRES = 60;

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

// Chiffres de l'exemple de réponse d'Ask Stance.
function calculerCommercial(fiches) {
  const c = fiches.filter(f => f.Department === 'Sales');
  return {
    taux: taux(c),
    avecHeures: taux(c.filter(f => f.OverTime === 'Yes')),
    sansHeures: taux(c.filter(f => f.OverTime !== 'Yes')),
    jusquaDeuxAns: taux(c.filter(f => +f.YearsAtCompany <= 2)),
    aPartirDeSixAns: taux(c.filter(f => +f.YearsAtCompany >= 6)),
  };
}

function calculer(fiches) {
  const notees = fiches.map(f => ({
    ...noter(f), annees: +f.YearsAtCompany, parti: f.Attrition === 'Yes', numero: +f.EmployeeNumber,
  }));
  const presents = notees.filter(f => !f.parti);
  const partis = notees.length - presents.length;

  const seuils = SEUILS.map(seuil => {
    const auDessus = notees.filter(f => f.score >= seuil);
    const departs = auDessus.filter(f => f.parti).length;
    return {
      seuil,
      signales: auDessus.length - departs,
      partDeparts: Math.round((1000 * departs) / auDessus.length) / 10,
      manques: partis - departs,
    };
  });

  // Tirage régulier dans la liste triée par score : chaque niveau de risque
  // garde sa part réelle, et le résultat est toujours le même.
  const tries = [...presents].sort((a, b) => a.score - b.score || a.annees - b.annees || a.numero - b.numero);
  const barres = Array.from({ length: NB_BARRES }, (_, i) => {
    const f = tries[Math.floor(((i + 0.5) * tries.length) / NB_BARRES)];
    // Une barre sur trois forme l'échantillon mobile, tout aussi régulier.
    return { score: f.score, annees: f.annees, criteres: f.criteres, mobile: i % 3 === 1 };
  });
  // Ordre d'affichage mélangé, mais fixe : 23 est premier avec 60.
  const melangees = barres.map((_, i) => barres[(i * 23) % NB_BARRES]);

  return {
    total: notees.length, partis, presents: presents.length,
    bareme: BAREME.map(({ cle, points, libelle }) => ({ cle, points, libelle })),
    seuils, barres: melangees,
    cockpit: calculerCockpit(fiches), commercial: calculerCommercial(fiches),
  };
}

function generer() {
  return calculer(lireCsv(fs.readFileSync(SOURCE, 'utf8')));
}

if (require.main === module) {
  fs.mkdirSync(path.dirname(SORTIE), { recursive: true });
  fs.writeFileSync(SORTIE, JSON.stringify(generer(), null, 2) + '\n');
  console.log(`Écrit : ${SORTIE}`);
}

module.exports = { generer, noter, BAREME, SORTIE };
