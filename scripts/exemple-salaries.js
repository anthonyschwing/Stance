// Fabrique web/public/exemple-salaries.csv : une entreprise inventée, pour essayer le chargement.
// Usage : node scripts/exemple-salaries.js. Tirage à graine fixe : le fichier est toujours le même.
const fs = require('node:fs');
const path = require('node:path');

const SORTIE = path.join(__dirname, '..', 'web', 'public', 'exemple-salaries.csv');

const SERVICES = [
  { nom: 'Atelier', effectif: 150, sites: ['Lyon', 'Nantes'], postes: ['Opérateur', 'Régleur', 'Chef d’équipe'], parti: 0.0 },
  { nom: 'Logistique', effectif: 90, sites: ['Nantes'], postes: ['Préparateur', 'Cariste', 'Responsable d’entrepôt'], parti: 1.0 },
  { nom: 'Boutiques', effectif: 85, sites: ['Paris', 'Lyon'], postes: ['Conseiller de vente', 'Responsable de boutique'], parti: 0.5 },
  { nom: 'Informatique', effectif: 45, sites: ['Paris'], postes: ['Développeur', 'Technicien support', 'Chef de projet'], parti: -0.2 },
  { nom: 'Finance', effectif: 35, sites: ['Paris'], postes: ['Comptable', 'Contrôleur de gestion'], parti: -0.6 },
  { nom: 'Ressources humaines', effectif: 15, sites: ['Paris'], postes: ['Chargé de recrutement', 'Gestionnaire de paie'], parti: -0.6 },
];

function hasard(graine) {
  let a = graine;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generer() {
  const r = hasard(2026);
  const tirer = (choix) => choix[Math.floor(r() * choix.length)];
  const parmi = (paires) => { let x = r(); for (const [v, p] of paires) { x -= p; if (x < 0) return v; } return paires.at(-1)[0]; };
  const notes = (p1) => parmi([[1, p1], [2, 0.2], [3, 0.45 - p1 / 2], [4, 1]]);
  const lignes = [];
  let matricule = 1000;
  for (const s of SERVICES) {
    for (let n = 0; n < s.effectif; n++) {
      const anciennete = Math.floor(22 * r() ** 2.1);
      const niveau = Math.min(5, 1 + Math.floor((anciennete / 7) + r() * 1.7));
      const heures = r() < 0.27;
      const voyage = parmi([['Fréquents', 0.16], ['Rares', 0.5], ['Aucun', 1]]);
      const actions = r() < 0.38 ? 0 : 1 + Math.floor(r() * 2);
      const promotion = Math.min(anciennete, Math.floor(9 * r() ** 2));
      const [sat, equ, env, imp, rel] = [notes(0.15), notes(0.1), notes(0.15), notes(0.07), notes(0.14)];
      const poids = -3.6 + s.parti + 1.5 * heures + 0.7 * (niveau === 1) + 1.1 * (equ === 1) + 0.9 * (anciennete <= 2)
        + 0.7 * (actions === 0) + 0.8 * (env === 1) + 0.6 * (voyage === 'Fréquents') + 0.6 * (sat === 1) + 0.4 * (promotion >= 5) + 0.5 * (imp <= 2);
      const parti = r() < 1 / (1 + Math.exp(-poids));
      matricule += 1 + Math.floor(r() * 3);
      lignes.push([matricule, s.nom, tirer(s.postes), tirer(s.sites), anciennete, parti ? 'Oui' : 'Non', heures ? 'Oui' : 'Non', niveau, actions, voyage, promotion,
        sat, equ, env, imp, rel, anciennete + Math.floor(r() * 9), 1 + Math.floor(r() * 5), Math.floor(r() * 6)]);
    }
  }
  // Ordre mélangé, comme dans un vrai export.
  for (let i = lignes.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [lignes[i], lignes[j]] = [lignes[j], lignes[i]]; }
  // Les départs, sur deux ans : plus nombreux en janvier et en septembre, et de plus en plus en boutique et en logistique.
  // Un second tirage, à part : le reste du fichier ne change pas.
  const d = hasard(77);
  for (const l of lignes) {
    if (l[5] !== 'Oui') { l.push(''); continue; }
    const mois = Array.from({ length: 24 }, (_, m) => (m % 12 === 0 || m % 12 === 8 ? 2.4 : 1) * (m >= 12 && ['Boutiques', 'Logistique'].includes(l[1]) ? 2 : 1));
    let x = d() * mois.reduce((a, b) => a + b, 0), m = 0;
    while (x >= mois[m] && m < 23) x -= mois[m++];
    l.push(`${String(1 + Math.floor(d() * 28)).padStart(2, '0')}/${String(1 + (m % 12)).padStart(2, '0')}/${2025 + Math.floor(m / 12)}`);
  }
  const entete = ['Matricule', 'Service', 'Poste', 'Site', 'Ancienneté (années)', 'A quitté l’entreprise', 'Heures supplémentaires', 'Niveau de poste', 'Stock-options',
    'Déplacements', 'Années depuis la dernière promotion', 'Satisfaction au travail', 'Équilibre de vie', 'Environnement de travail', 'Implication', 'Relations de travail',
    'Années d’expérience', 'Niveau d’études', 'Formations suivies', 'Date de départ'];
  return '\uFEFF' + [entete, ...lignes].map(l => l.join(';')).join('\r\n') + '\r\n';
}

if (require.main === module) {
  fs.writeFileSync(SORTIE, generer());
  console.log(`Écrit : ${SORTIE}`);
}
module.exports = { generer, SORTIE };
