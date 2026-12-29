// La page Confiance donne des chiffres et une explication : les deux doivent rester vrais.
const { test } = require('node:test');
const assert = require('node:assert');
const { mesurer } = require('../scripts/equite');
const { lireFiches, BAREME } = require('../lib/bareme');

test('les chiffres d’équité affichés sont ceux du barème actuel', () => {
  assert.deepStrictEqual(require('../web/src/pages/confiance/equite.json'), mesurer());
});
test('célibataires signalés environ deux fois plus que les mariés, à cause des stock-options', () => {
  const [celibataires, maries] = mesurer().famille;
  const rapport = celibataires.part / maries.part;
  assert.ok(rapport > 1.8 && rapport < 2.3, String(rapport));
  assert.ok(lireFiches().filter(f => f.MaritalStatus === 'Single').every(f => +f.StockOptionLevel === 0));
  assert.strictEqual(BAREME.find(c => c.cle === 'actions').points, 11);
  assert.strictEqual(BAREME.length, 10);
});
