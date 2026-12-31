// Calcule à l'avance les données de la page d'accueil.
// Usage : node scripts/accueil-donnees.js
// La page n'appelle ni Airtable, ni Claude, ni N8N : elle lit le fichier produit ici.
const fs = require('node:fs');
const path = require('node:path');
const { GROUPE_MINIMUM, TRANCHES, calculerCockpit, dansTranche, estParti, lireFiches, taux } = require('../lib/demo');
const { vueGroupes, vueParcours } = require('../lib/groupes');
const { POSTES } = require('../lib/postes');

const SORTIE = path.join(__dirname, '..', 'web', 'src', 'pages', 'accueil', 'donnees.json');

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

// Une barre par groupe : un poste et une tranche d'ancienneté, au moins 20 personnes.
function calculerBarres(fiches) {
  return Object.entries(POSTES).flatMap(([cle, poste]) => TRANCHES.flatMap(t => {
    const g = fiches.filter(f => f.JobRole === cle && dansTranche(t)(f));
    if (g.length < GROUPE_MINIMUM) return [];
    return [{ poste, tranche: t.libelle, effectif: g.length, departs: g.filter(estParti).length, part: taux(g) }];
  })).sort((a, b) => a.part - b.part || a.effectif - b.effectif)
    // Ordre d'affichage mélangé, mais fixe : 7 est premier avec 24.
    .map((_, i, l) => l[(i * 7) % l.length]);
}

function calculer(fiches) {
  const partis = fiches.filter(estParti).length;
  const { groupes } = vueGroupes(fiches);
  const commercial = vueParcours(fiches).services.find(s => s.libelle === 'Commercial');
  return {
    total: fiches.length, partis, presents: fiches.length - partis, groupeMinimum: GROUPE_MINIMUM,
    barres: calculerBarres(fiches),
    cockpit: calculerCockpit(fiches), commercial: calculerCommercial(fiches),
    // Le groupe montré en exemple, le même que sur /groupes.
    groupe: groupes.find(g => g.cle === 'commercial-0-2'), groupes: groupes.length,
    parcours: commercial.marches.find(m => m.niveau === 2),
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

module.exports = { generer, SORTIE };
