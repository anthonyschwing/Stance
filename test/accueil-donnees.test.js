const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { generer, SORTIE } = require('../scripts/accueil-donnees.js');

const d = generer();

test('totaux du fichier IBM', () => {
  assert.deepEqual([d.total, d.partis, d.presents], [1470, 237, 1233]);
});

test('les barres : des groupes de 20 personnes au moins', () => {
  assert.equal(d.barres.length, 24);
  for (const b of d.barres) {
    assert.deepEqual(Object.keys(b).sort(), ['departs', 'effectif', 'part', 'poste', 'tranche']);
    assert.ok(b.effectif >= 20);
    assert.equal(b.part, Math.round((1000 * b.departs) / b.effectif) / 10);
  }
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
