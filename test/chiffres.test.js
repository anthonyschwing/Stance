// Chiffres du Cockpit, des groupes et des parcours. Aucun appel extérieur.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const demo = require('../lib/demo');
const { generer, SORTIE } = require('../scripts/accueil-donnees.js');
const app = require('../server.js');

const fetchReel = globalThis.fetch;
globalThis.fetch = (url, options) => {
  assert.ok(String(url).startsWith('http://127.0.0.1'), `appel inattendu : ${url}`);
  return fetchReel(url, options);
};

let base;
let serveur;
test.before(async () => {
  serveur = app.listen(0);
  await new Promise(r => serveur.once('listening', r));
  base = `http://127.0.0.1:${serveur.address().port}`;
});
test.after(() => serveur.close());
const lire = async chemin => {
  const res = await fetch(base + chemin);
  assert.equal(res.status, 200);
  return res.json();
};

test('/api/v2/cockpit : valeurs de référence', async () => {
  const c = await lire('/api/v2/cockpit');
  assert.deepEqual([c.total, c.departs, c.presents, c.partDeparts], [1470, 237, 1233, 16.1]);
  assert.deepEqual(c.services.map(s => [s.libelle, s.partDeparts]), [['Commercial', 20.6], ['RH', 19], ['R&D', 13.8]]);
  assert.deepEqual(c.groupes, { nombre: 9, auDessus: 4 });
});

test('/api/v2/cockpit : départs par service', async () => {
  const c = await lire('/api/v2/cockpit');
  assert.deepEqual(c.services.map(s => [s.effectif, s.departs]), [[446, 92], [63, 12], [961, 133]]);
});

test('/api/v2/cockpit : pas de chiffre sous 20 personnes', async () => {
  const { carte } = await lire('/api/v2/cockpit');
  const f = demo.lireFiches();
  const bornes = [[0, 2], [3, 5], [6, 10], [11, Infinity]];
  ['Sales', 'Human Resources', 'Research & Development'].forEach((service, i) => bornes.forEach(([min, max], j) => {
    const n = f.filter(x => x.Department === service && +x.YearsAtCompany >= min && +x.YearsAtCompany <= max).length;
    assert.equal(carte.services[i].cases[j] === null, n < 20, `${service} ${carte.tranches[j]} : ${n}`);
  }));
  assert.deepEqual(carte.services[1].cases.map(x => x === null), [true, false, true, true]);
});

test('/api/v2/cockpit : écart avec et sans chaque facteur', async () => {
  const { facteurs } = await lire('/api/v2/cockpit');
  assert.equal(facteurs.length, 8);
  const heures = facteurs.find(x => x.cle === 'heures');
  assert.deepEqual([heures.avec, heures.sans, heures.ecart],
    [{ effectif: 416, partDeparts: 30.5 }, { effectif: 1054, partDeparts: 10.4 }, 20.1]);
  for (const x of facteurs) assert.equal(x.avec.effectif + x.sans.effectif, 1470);
});

test('aucune réponse ne note ni ne désigne un salarié', async () => {
  for (const chemin of ['/api/v2/cockpit', '/api/v2/groupes', '/api/v2/parcours']) {
    const cles = new Set();
    JSON.stringify(await lire(chemin), (k, v) => { cles.add(k); return v; });
    for (const k of cles) assert.doesNotMatch(k, /numero|employee|^nom$|prenom|name|poste|^id$|score|risque|points/i, chemin);
  }
});

test('/api/v2/groupes : 20 personnes au moins, partout', async () => {
  const g = await lire('/api/v2/groupes');
  assert.deepEqual([g.groupes.length, g.masques, g.groupeMinimum], [9, 3, 20]);
  for (const x of g.groupes) {
    assert.ok(x.effectif >= 20 && x.departs + x.presents === x.effectif);
    for (const f of x.facteurs) assert.ok(f.avec.effectif >= 20 && f.sans.effectif >= 20 && f.ecart > 0, `${x.cle} ${f.cle}`);
  }
  const c = g.groupes[0];
  assert.deepEqual([c.cle, c.effectif, c.departs, c.presents, c.partDeparts], ['commercial-0-2', 103, 36, 67, 35]);
  assert.deepEqual([c.facteurs[0].cle, c.facteurs[0].avec.partDeparts, c.facteurs[0].sans.partDeparts], ['heures', 62.1, 24.3]);
  assert.deepEqual(c.simulation.map(s => [s.cle, s.departs, s.departsSimules]), [['heures', 36, 25], ['deplacements', 36, 30]]);
});

test('/api/v2/parcours : jamais moins de 20 personnes par niveau', async () => {
  const p = await lire('/api/v2/parcours');
  assert.ok(p.services.length > 0);
  for (const s of p.services) for (const m of s.marches) assert.ok(m.effectif >= 20 && m.effectifSuivant >= 20 && m.criteres.length);
});

test("l'accueil et le cockpit donnent les mêmes chiffres", async () => {
  const publie = JSON.parse(fs.readFileSync(SORTIE, 'utf8'));
  assert.deepEqual(publie, generer(), 'relancer node scripts/accueil-donnees.js');
  const c = await lire('/api/v2/cockpit');
  assert.deepEqual([publie.total, publie.partis, publie.presents, publie.cockpit.taux], [c.total, c.departs, c.presents, c.partDeparts]);
  assert.deepEqual(publie.cockpit.services, c.carte.services);
});

test('déploiement : le fichier IBM est inclus', () => {
  const inclus = JSON.parse(fs.readFileSync(require.resolve('../vercel.json'), 'utf8')).builds[0].config.includeFiles;
  assert.ok(inclus.includes('data/ibm-hr.csv'));
  assert.ok(fs.existsSync(demo.SOURCE));
});
