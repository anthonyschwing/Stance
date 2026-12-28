// Ask Stance. Fausse clé et faux réseau : aucun appel réel à Claude.
process.env.ANTHROPIC_API_KEY = 'cle-de-test';
delete process.env.AIRTABLE_API_KEY;

const test = require('node:test');
const assert = require('node:assert/strict');
const { calculer, creerLimite, nombresInconnus, resumerCalcul } = require('../lib/ask-stance');
const app = require('../server.js');

const fetchReel = globalThis.fetch;
let reponses = [];
let appels = [];
globalThis.fetch = async (url, options = {}) => {
  if (String(url).startsWith('http://127.0.0.1')) return fetchReel(url, options);
  assert.equal(String(url), 'https://api.anthropic.com/v1/messages');
  appels.push(JSON.parse(options.body));
  const r = reponses.shift();
  if (typeof r === 'number') return new Response('{}', { status: r });
  return new Response(JSON.stringify({ content: [{ type: 'tool_use', input: r }], stop_reason: 'tool_use' }), { status: 200 });
};

let base;
let serveur;
test.before(async () => {
  serveur = app.listen(0);
  await new Promise(r => serveur.once('listening', r));
  base = `http://127.0.0.1:${serveur.address().port}`;
});
test.after(() => serveur.close());
test.beforeEach(() => { appels = []; reponses = []; app.locals.limiterAskStance = () => null; });
const demander = async (question, statut = 200, precedentes) => {
  const res = await fetch(`${base}/api/v2/demander`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question, precedentes }) });
  assert.equal(res.status, statut);
  return res.json();
};

const calcul = plan => calculer({ faisable: true, filtres: [], ...plan });
const filtre = (champ, ...valeurs) => ({ champ, valeurs });
const part = (r, valeur) => resumerCalcul(r).lignes.find(l => l.valeur === valeur).part;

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
  assert.deepEqual(calcul({ filtres: [filtre('Department', 'Human Resources'), filtre('Anciennete', '0 à 2 ans')] }).selection,
    { effectif: 13, departs: 6, taux_depart_pct: 46.2, prudence: 'petit effectif', par_rapport_a_l_entreprise: 'plus haut' });
});

test('sens des écarts : calculé par le serveur', () => {
  const rd = calcul({ filtres: [filtre('Department', 'Research & Development')] });
  assert.deepEqual([rd.selection.taux_depart_pct, rd.selection.par_rapport_a_l_entreprise], [13.8, 'plus bas']);
  assert.deepEqual(calcul({ grouper_par: 'Department' }).groupes.lignes.map(l => l.par_rapport_a_l_entreprise), ['plus haut', 'plus haut', 'plus bas']);
});

test('risque : salariés présents seulement, jamais de départs', () => {
  const critique = calcul({ filtres: [filtre('NiveauRisque', 'Critical')] });
  assert.deepEqual(critique.entreprise, { effectif: 1233, concernes: 11, part_pct: 0.9 });
  assert.ok(!JSON.stringify(critique).includes('depart'));
  assert.deepEqual(resumerCalcul(calcul({ grouper_par: 'NiveauRisque' })).lignes.map(l => l.effectif), [754, 365, 103, 11]);
  const services = calcul({ filtres: [filtre('NiveauRisque', 'High', 'Critical')], grouper_par: 'Department' });
  assert.deepEqual([services.groupes.premier_en_nombre.valeur, services.groupes.premier_en_nombre.concernes], ['R&D', 95]);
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
  assert.deepEqual(ecrire('De 0 à 2 ans d’ancienneté, 35 % de départs.'), []);
  assert.deepEqual(ecrire('Environ 21 % de départs, 237 %, et 999 salariés.'), ['21 %', '237 %', '999']);
});

const REPONSE = { reponse: 'Le commercial a 20,6 % de départs.', raisons: [{ titre: 'Entreprise', texte: "L'ensemble est à 16,1 %." }], a_envisager: 'Regarder la charge — sans attendre.', prudence: 'Calculé sur 1470 salariés.' };

const REPONSE_HEURES = { ...REPONSE, reponse: 'Il y a 30,5 % de départs.' };

test('route : deux appels, réponse nettoyée, puis gardée en mémoire', async () => {
  reponses = [{ faisable: true, filtres: [], grouper_par: 'Department' }, REPONSE];
  const r = await demander('  Quelle équipe perd\n le plus de monde ? ');
  assert.equal(r.reponse, REPONSE.reponse);
  assert.equal(r.raisons[0].texte, 'L’ensemble est à 16,1 %.');
  assert.equal(r.a_envisager, 'Regarder la charge, sans attendre.');
  assert.equal(r.prudence, 'Calculé sur 1\u00a0470 salariés.');
  assert.equal(r.calcul.lignes.length, 3);
  assert.equal(appels.length, 2);
  assert.deepEqual(appels.map(a => a.model), ['claude-haiku-5-5', 'claude-haiku-5-5']);
  assert.ok(!JSON.stringify(r).includes('cle-de-test'));
  app.locals.limiterAskStance = () => 'visiteur';
  assert.deepEqual(await demander('quelle équipe perd le plus de monde ?'), r);
  assert.equal(appels.length, 2);
});

test('route : un nombre inventé est refusé, avec deux nouveaux essais au plus', async () => {
  const plan = { faisable: true, filtres: [], grouper_par: 'OverTime' };
  const faux = { ...REPONSE, reponse: 'Il y a 55 % de départs.' };
  reponses = [plan, faux, { ...REPONSE, reponse: 'Il y a 30,5 % de départs.' }];
  assert.equal((await demander('Et les heures ?')).reponse, 'Il y a 30,5 % de départs.');
  assert.match(appels[2].messages[0].content, /55 %/);
  reponses = [plan, { ...REPONSE, prudence: 'Sur 416 salariés présents.' }, REPONSE_HEURES];
  assert.equal((await demander('Et les heures, avec effectif ?')).reponse, REPONSE_HEURES.reponse);
  assert.match(appels[5].messages[0].content, /compte aussi les salariés partis/);
  reponses = [plan, { ...REPONSE_HEURES, reponse: 'Oui, il y a 30,5 % de départs.' }];
  assert.equal((await demander('Et les heures, vraiment ?')).reponse, REPONSE_HEURES.reponse);
  // Réponse principale juste, une raison fausse à chaque essai : elle est retirée.
  const douteux = { ...REPONSE_HEURES, raisons: [...REPONSE.raisons, { titre: 'Écart', texte: 'Soit 20,1 points de plus.' }] };
  reponses = [plan, douteux, douteux, douteux];
  assert.deepEqual((await demander('Et les heures, au fond ?')).raisons.map(x => x.titre), ['Entreprise']);
  reponses = [plan, faux, faux, faux];
  assert.match((await demander('Et les heures, encore ?', 502)).error, /pas réussi/);
});

test('route : question de suite, trois questions précédentes au plus', async () => {
  reponses = [{ faisable: true, filtres: [], grouper_par: 'Department' }, REPONSE];
  await demander('Et en R&D ?', 200, ['un', 'deux', 'trois', 'quatre', 5, 'x'.repeat(301)]);
  assert.equal(appels[0].messages[0].content, 'Questions précédentes :\n- deux\n- trois\n- quatre\n\nQuestion : Et en R&D ?');
  reponses = [{ faisable: false, filtres: [] }];
  assert.equal((await demander('Et en R&D ?')).faisable, false);
});

test('route : refus honnête, question invalide, limite et panne', async () => {
  reponses = [{ faisable: false, filtres: [], pourquoi_non: 'Je n’ai pas les salaires.' }];
  const refus = await demander('Quel est le salaire moyen ?');
  assert.deepEqual([refus.faisable, appels.length], [false, 1]);
  assert.match(refus.message, /^Je n’ai pas les salaires\. Je peux répondre/);
  await demander('', 400);
  await demander({ a: 1 }, 400);
  await demander('a'.repeat(301), 400);
  app.locals.limiterAskStance = () => 'visiteur';
  assert.match((await demander('Une de trop ?', 429)).error, /dans une heure/);
  app.locals.limiterAskStance = () => null;
  reponses = [529];
  const panne = await demander('Claude est là ?', 502);
  assert.ok(!/529|Claude/.test(panne.error));
  assert.equal(appels.length, 2);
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
  assert.equal(appels.length, 0);
});
