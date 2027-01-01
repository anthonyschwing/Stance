const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { lireFiches } = require('../lib/demo');
const { vueGroupes } = require('../lib/groupes');
const { generer, SORTIE } = require('../scripts/accueil-donnees.js');

const d = generer();

test('totaux du fichier IBM', () => {
  assert.deepEqual([d.total, d.partis, d.presents], [1470, 237, 1233]);
});

test('les barres : les mêmes groupes que /api/v2/groupes', () => {
  const { groupes } = vueGroupes(lireFiches());
  assert.deepEqual(d.barres.map(b => [b.cle, b.effectif, b.departs, b.part]), groupes.map(g => [g.cle, g.effectif, g.departs, g.partDeparts]));
});

test('chiffres du Cockpit et de l\'exemple commercial, identiques à la maquette', () => {
  assert.equal(d.cockpit.taux, 16.1);
  assert.deepEqual(d.cockpit.services.map(s => s.cases), [
    [35, 20.5, 13.9, 14.6],
    [null, 17.4, null, null],
    [26.5, 10.9, 11.9, 4.5],
  ]);
  assert.deepEqual(d.commercial, {
    taux: 20.6, avecHeures: 37.5, sansHeures: 13.8, jusquaDeuxAns: 35, aPartirDeSixAns: 14.2,
  });
});

test('le fichier lu par la page est à jour', () => {
  assert.deepEqual(JSON.parse(fs.readFileSync(SORTIE, 'utf8')), d);
});
