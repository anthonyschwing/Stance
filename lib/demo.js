// Le fichier IBM de la démo, et les calculs communs (lib/calculs.js).
const fs = require('node:fs');
const path = require('node:path');
const calculs = require('./calculs');

const SOURCE = path.join(__dirname, '..', 'data', 'ibm-hr.csv');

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

let fichesEnMemoire = null;
// Le fichier fait partie du déploiement : il ne change pas tant que le serveur tourne.
function lireFiches() {
  fichesEnMemoire ??= lireCsv(fs.readFileSync(SOURCE, 'utf8'));
  return fichesEnMemoire;
}

module.exports = { ...calculs, SOURCE, lireFiches };
