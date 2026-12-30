// Simulation d'une action sur la fiche : même barème, et seulement des actions possibles.
const test = require('node:test');
const assert = require('node:assert/strict');
const { BAREME, lireFiches, estParti, noter, niveau, simuler } = require('../lib/bareme');

const presents = lireFiches().filter(f => !estParti(f));
const points = Object.fromEntries(BAREME.map(c => [c.cle, c.points]));

test('chaque combinaison retire exactement les critères visés, pour tous les présents', () => {
  const vises = { heures: ['heures'], deplacements: ['deplacements'], promotion: ['promotion', 'niveau'] };
  for (const f of presents) {
    const { score, criteres } = noter(f);
    const { leviers, resultats } = simuler(f);
    assert.equal(Object.keys(resultats).length, 2 ** leviers.length);
    assert.deepEqual(resultats[''], { score, niveau: niveau(score).cle });
    for (const [cle, r] of Object.entries(resultats)) {
      const retires = cle.split('+').filter(Boolean).flatMap(l => vises[l]).filter(c => criteres.includes(c));
      const attendu = score - retires.reduce((s, c) => s + points[c], 0);
      assert.deepEqual(r, { score: attendu, niveau: niveau(attendu).cle }, `n° ${f.EmployeeNumber}, ${cle}`);
    }
  }
});

test('seules les actions utiles sont proposées', () => {
  for (const f of presents) {
    const { leviers } = simuler(f);
    const cles = leviers.map(l => l.cle);
    assert.equal(cles.includes('heures'), f.OverTime === 'Yes');
    assert.ok(leviers.every(l => l.points > 0));
    assert.ok(cles.every(c => ['heures', 'deplacements', 'promotion'].includes(c)));
  }
});

test('fichier incomplet : une donnée absente ne propose rien, et la fiche n\'est pas modifiée', () => {
  const f = Object.freeze({ OverTime: 'Yes' });
  assert.deepEqual(simuler(f).leviers, [{ cle: 'heures', points: 17 }]);
  assert.deepEqual(simuler({}).leviers, []);
});
