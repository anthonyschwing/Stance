// Les calculs communs aux agents. Aucun appel à Claude.
process.env.ANTHROPIC_API_KEY = 'cle-de-test';
delete process.env.AIRTABLE_API_KEY;
const test = require('node:test');
const assert = require('node:assert/strict');
const { calculer, creerLimite, nombresInconnus } = require('../lib/ask-stance');
const app = require('../server.js');

let base;
let serveur;
test.before(async () => {
  serveur = app.listen(0);
  await new Promise(r => serveur.once('listening', r));
  base = `http://127.0.0.1:${serveur.address().port}`;
});
test.after(() => serveur.close());

const calcul = plan => calculer({ faisable: true, filtres: [], ...plan });
const filtre = (champ, ...valeurs) => ({ champ, valeurs });
const part = (r, valeur) => r.groupes.lignes.find(l => l.valeur === valeur).taux_depart_pct;

test('calculs : les questions de référence validées dans N8N', () => {
  assert.equal(part(calcul({ grouper_par: 'Department' }), 'Commercial'), 20.6);
  assert.equal(part(calcul({ grouper_par: 'JobRole' }), 'Représentant commercial'), 39.8);
  const heures = calcul({ grouper_par: 'OverTime' });
  assert.deepEqual([part(heures, 'Avec'), part(heures, 'Sans')], [30.5, 10.4]);
  const commerciaux = calcul({ filtres: [filtre('Department', 'Sales'), filtre('OverTime', 'Oui')] });
  assert.deepEqual(commerciaux.comparaisons[1].lignes.map(l => l.taux_depart_pct), [37.5, 13.8]);
  assert.equal(part(calcul({ grouper_par: 'Anciennete' }), '0 à 2 ans'), 29.8);
  const deplacements = calcul({ grouper_par: 'BusinessTravel' });
  assert.deepEqual([part(deplacements, 'Déplacements fréquents'), part(deplacements, 'Aucun déplacement')], [24.9, 8]);
  const satisfaction = calcul({ grouper_par: 'JobSatisfaction' });
  assert.deepEqual([part(satisfaction, '1'), part(satisfaction, '4')], [22.8, 11.3]);
});

test('sens des écarts : calculé par le serveur', () => {
  const rd = calcul({ filtres: [filtre('Department', 'Research & Development')] });
  assert.deepEqual([rd.selection.taux_depart_pct, rd.selection.par_rapport_a_l_entreprise], [13.8, 'plus bas']);
  assert.deepEqual(calcul({ grouper_par: 'Department' }).groupes.lignes.map(l => l.par_rapport_a_l_entreprise), ['plus haut', 'plus haut', 'plus bas']);
});

test('aucun score ni niveau de risque', () => {
  assert.throws(() => calcul({ grouper_par: 'NiveauRisque' }), /pas compris/);
  assert.throws(() => calcul({ filtres: [filtre('NiveauRisque', 'Critical')] }), /pas compris/);
});

test('moins de 20 personnes : jamais de chiffre', () => {
  assert.throws(() => calcul({ filtres: [filtre('Department', 'Human Resources'), filtre('Anciennete', '0 à 2 ans')] }), /ne désigner personne/);
  const rh = calcul({ filtres: [filtre('Department', 'Human Resources')], grouper_par: 'Anciennete' });
  assert.ok(rh.groupes.lignes.every(l => l.effectif >= 20));
});

test('plan refusé : hors sujet, champ ou valeur inconnus', () => {
  assert.throws(() => calcul({ faisable: false, pourquoi_non: 'Pas de météo ici.' }), /Pas de météo ici\. Je peux répondre/);
  for (const plan of [
    { filtres: [filtre('Department', 'Marketing')] }, { filtres: [filtre('Salaire', '1')] },
    { filtres: [filtre('constructor', '1')] }, { grouper_par: 'Age' },
  ]) assert.throws(() => calcul(plan), /pas compris/);
});

test('nombres écrits : ils viennent tous du calcul', () => {
  const r = calcul({ grouper_par: 'Department' });
  const ecrire = texte => nombresInconnus(texte, r);
  assert.deepEqual(ecrire('L’équipe commerciale : 20,6 % de départs, contre 16,1\u00a0% sur 1 470 salariés.'), []);
  assert.deepEqual(ecrire('Le Commercial est à 20,6 contre 13,8 % en R&D.'), []);
  assert.deepEqual(ecrire('Le Commercial est à 20,7 contre 13,8 % en R&D.'), ['20,7']);
  assert.deepEqual(ecrire('De 0 à 2 ans d’ancienneté, 35 % de départs.'), []);
  assert.deepEqual(ecrire('Environ 21 % de départs, 237 %, et 999 salariés.'), ['21 %', '237 %', '999']);
});

test('limite : par visiteur sur une heure, et pour tous sur la journée', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-02-01') });
  const limiter = creerLimite({ parVisiteur: 2, parJour: 4 });
  assert.deepEqual(['a', 'a', 'a', 'b'].map(limiter), [null, null, 'visiteur', null]);
  t.mock.timers.tick(61 * 60 * 1000);
  assert.deepEqual(['a', 'b'].map(limiter), [null, 'jour']);
  t.mock.timers.tick(24 * 60 * 60 * 1000);
  assert.equal(limiter('b'), null);
});

test('ancien Ask Stance : fermé, sans appel à Claude', async () => {
  for (const chemin of ['/api/ask', '/api/rag-ask']) {
    const res = await fetch(base + chemin, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"question":"test"}' });
    assert.equal(res.status, 410, chemin);
  }
});
