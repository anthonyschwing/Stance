// Calcule à l'avance les données de la page d'accueil.
// Usage : node scripts/accueil-donnees.js
// La page n'appelle ni Airtable, ni Claude, ni N8N : elle lit le fichier produit ici.
const fs = require('node:fs');
const path = require('node:path');
const { BAREME, lireFiches, noter, taux, calculerCockpit } = require('../lib/bareme');
const { vueSalaries } = require('../lib/salaries');

const SORTIE = path.join(__dirname, '..', 'web', 'src', 'pages', 'accueil', 'donnees.json');

const SEUILS = [25, 30, 35, 40, 45, 50, 55, 60];
const NB_BARRES = 60;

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
    // Trois premières lignes de la page Salariés, montrées en extrait.
    extrait: vueSalaries(fiches).salaries.slice(0, 3)
      .map(({ poste, service, score, raison }) => ({ poste, service, score, raison })),
  };
}

function generer() {
  return calculer(lireFiches());
}

if (require.main === module) {
  fs.mkdirSync(path.dirname(SORTIE), { recursive: true });
  fs.writeFileSync(SORTIE, JSON.stringify(generer(), null, 2) + '\n');
  console.log(`Écrit : ${SORTIE}`);
}

module.exports = { generer, noter, BAREME, SORTIE };
