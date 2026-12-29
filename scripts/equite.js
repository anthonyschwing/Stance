// Part des salariés présents signalés (score d'au moins 40), par groupe exclu du score.
// Écrit web/src/pages/confiance/equite.json. À relancer si le barème change : node scripts/equite.js
const fs = require('node:fs');
const path = require('node:path');
const { lireFiches, noter, estParti } = require('../lib/bareme');

const GROUPES = {
  famille: [['Célibataires', f => f.MaritalStatus === 'Single'], ['Mariés', f => f.MaritalStatus === 'Married'], ['Divorcés', f => f.MaritalStatus === 'Divorced']],
  genre: [['Femmes', f => f.Gender === 'Female'], ['Hommes', f => f.Gender === 'Male']],
  age: [['Moins de 30 ans', f => +f.Age < 30], ['30 à 39 ans', f => +f.Age >= 30 && +f.Age < 40], ['40 à 49 ans', f => +f.Age >= 40 && +f.Age < 50], ['50 ans et plus', f => +f.Age >= 50]],
};

function mesurer() {
  const presents = lireFiches().filter(f => !estParti(f));
  return Object.fromEntries(Object.entries(GROUPES).map(([cle, groupes]) => [cle, groupes.map(([libelle, test]) => {
    const g = presents.filter(test);
    const signales = g.filter(f => noter(f).score >= 40).length;
    return { libelle, effectif: g.length, signales, part: Math.round((1000 * signales) / g.length) / 10 };
  })]));
}

module.exports = { mesurer };
if (require.main === module) fs.writeFileSync(path.join(__dirname, '..', 'web/src/pages/confiance/equite.json'), JSON.stringify(mesurer(), null, 2) + '\n');
