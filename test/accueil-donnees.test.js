const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { generer, BAREME, SORTIE } = require('../scripts/accueil-donnees.js');

const d = generer();
const seuil = s => d.seuils.find(x => x.seuil === s);

test('totaux du fichier IBM', () => {
  assert.deepEqual([d.total, d.partis, d.presents], [1470, 237, 1233]);
});

test('le barème totalise 100', () => {
  assert.equal(BAREME.reduce((s, c) => s + c.points, 0), 100);
});

test('valeurs de contrôle du curseur', () => {
  assert.deepEqual(seuil(25), { seuil: 25, signales: 479, partDeparts: 29.6, manques: 36 });
  assert.deepEqual(seuil(40), { seuil: 40, signales: 114, partDeparts: 53.1, manques: 108 });
  assert.deepEqual(seuil(55), { seuil: 55, signales: 11, partDeparts: 79.6, manques: 194 });
});

test('le curseur va de 25 à 60 par pas de 5', () => {
  assert.deepEqual(d.seuils.map(s => s.seuil), [25, 30, 35, 40, 45, 50, 55, 60]);
});

test("les échantillons respectent les proportions réelles, à une barre près", () => {
  const mobile = d.barres.filter(b => b.mobile);
  assert.equal(d.barres.length, 60);
  assert.equal(mobile.length, 20);
  for (const s of d.seuils) {
    for (const e of [d.barres, mobile]) {
      const attendu = (s.signales / d.presents) * e.length;
      const obtenu = e.filter(b => b.score >= s.seuil).length;
      assert.ok(Math.abs(obtenu - attendu) <= 1, `seuil ${s.seuil} : ${obtenu} pour ${attendu.toFixed(1)}`);
    }
  }
});

test('le détail des points donne le score, sans identifiant de salarié', () => {
  const points = Object.fromEntries(d.bareme.map(c => [c.cle, c.points]));
  for (const b of d.barres) {
    assert.deepEqual(Object.keys(b).sort(), ['annees', 'criteres', 'mobile', 'score']);
    assert.equal(b.criteres.reduce((s, c) => s + points[c], 0), b.score);
  }
});

test('chiffres du Cockpit et de l\'exemple commercial, identiques à la maquette', () => {
  assert.deepEqual([d.cockpit.taux, d.cockpit.critique, d.cockpit.eleve], [16.1, 11, 103]);
  assert.deepEqual(d.cockpit.services.map(s => s.cases), [
    [35, 20.5, 13.9, 14.6],
    [null, 17.4, null, null],
    [26.5, 10.9, 11.9, 4.5],
  ]);
  assert.deepEqual(d.commercial, {
    taux: 20.6, avecHeures: 37.5, sansHeures: 13.8, jusquaDeuxAns: 35, aPartirDeSixAns: 14.2,
  });
});

test('extrait de la liste : les trois scores les plus élevés, sans numéro', () => {
  assert.equal(d.extrait.length, 3);
  assert.ok(d.extrait[0].score >= d.extrait[1].score && d.extrait[1].score >= d.extrait[2].score);
  for (const e of d.extrait) assert.deepEqual(Object.keys(e).sort(), ['poste', 'raison', 'score', 'service']);
});

test('le fichier lu par la page est à jour', () => {
  assert.deepEqual(JSON.parse(fs.readFileSync(SORTIE, 'utf8')), d);
});
