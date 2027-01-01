// Sentinelle, l'agent. Fausse clé et faux réseau : aucun appel réel à Claude.
process.env.ANTHROPIC_API_KEY = 'cle-de-test';
const test = require('node:test');
const assert = require('node:assert/strict');
const { ETAPES_MAX, enqueter } = require('../lib/sentinelle');
const app = require('../server.js');

const fetchReel = globalThis.fetch;
let suite = [];
let appels = [];
globalThis.fetch = async (url, options = {}) => {
  if (String(url).startsWith('http://127.0.0.1')) return fetchReel(url, options);
  assert.equal(String(url), 'https://api.anthropic.com/v1/messages');
  const corps = JSON.parse(options.body);
  appels.push(corps);
  const suivant = suite.length > 1 ? suite.shift() : suite[0];
  if (typeof suivant === 'number') return new Response('{}', { status: suivant });
  const force = corps.tool_choice.name;
  const [name, input] = force && suivant[0] !== force ? [force, CONCLUSION[1]] : suivant;
  return new Response(JSON.stringify({ content: [{ type: 'tool_use', id: `t${appels.length}`, name, input }], stop_reason: 'tool_use' }), { status: 200 });
};
const S = { champ: 'Department', valeurs: ['Sales'] };
const A = { champ: 'Anciennete', valeurs: ['0 à 2 ans'] };
const comparer = (filtres, decouper_par, intention = 'Je regarde où les départs se concentrent.') => ['comparer_groupes', { intention, filtres, decouper_par }];
const tester = filtres => ['tester_conditions', { intention: 'Je cherche ce qui change dans ce groupe.', filtres }];
const CONCLUSION = ['conclure', {
  constat: 'Au Commercial, 35 % des salariés de 0 à 2 ans sont partis, contre 16,1 % dans toute l’entreprise.',
  hypothese: 'Les heures supplémentaires pourraient jouer : 62,1 % de départs avec, 24,3 % sans.',
  verification: 'J’ai comparé les services avant de regarder ce groupe.',
  piste: 'Revoir la charge des premiers mois.', question: 'Qu’est-ce qui déborde dans vos semaines ?', limite: 'Un écart n’est pas une cause prouvée.', groupe: 'commercial-0-2',
}];
const ENQUETE = [comparer([], 'Department'), comparer([S], 'Anciennete'), tester([S, A]), CONCLUSION];

let base;
let serveur;
test.before(async () => {
  serveur = app.listen(0);
  await new Promise(r => serveur.once('listening', r));
  base = `http://127.0.0.1:${serveur.address().port}`;
});
test.after(() => serveur.close());
test.beforeEach(() => { appels = []; suite = []; app.locals.limiterSentinelle = () => null; });

test('elle choisit ses étapes, reçoit chaque résultat, puis conclut', async () => {
  suite = [...ENQUETE];
  const etapes = [];
  const c = await enqueter({ surEtape: e => etapes.push(e) });
  assert.deepEqual([c.calculs, c.groupe], [3, 'commercial-0-2']);
  assert.deepEqual(etapes.map(e => e.groupe), ['Toute l’entreprise', 'Service : Commercial', 'Service : Commercial, Ancienneté : 0 à 2 ans']);
  assert.deepEqual([etapes[2].lignes[0].valeur, etapes[2].lignes[0].part, etapes[2].lignes[0].sans], ['Heures supplémentaires', 62.1, 24.3]);
  assert.equal(appels[0].tool_choice.type, 'any');
  assert.match(appels[3].messages.at(-1).content[0].content, /62\.1/);
});

test('Claude ne reçoit que des groupes de 20 personnes au moins', async () => {
  suite = [comparer([S], 'JobRole'), comparer([{ champ: 'Department', valeurs: ['Human Resources'] }], 'Anciennete'), tester([S, A]), CONCLUSION];
  await enqueter();
  for (const m of appels.at(-1).messages.filter(x => Array.isArray(x.content) && x.content[0].type === 'tool_result')) {
    JSON.parse(m.content[0].content, (k, v) => { if (k === 'effectif') assert.ok(v >= 20, String(v)); return v; });
  }
  assert.doesNotMatch(JSON.stringify(appels), /EmployeeNumber|Gender|MaritalStatus|MonthlyIncome/);
});

test('groupe trop petit ou valeur inconnue : elle est prévenue, et l’enquête continue', async () => {
  suite = [tester([{ champ: 'Department', valeurs: ['Human Resources'] }, A]), comparer([{ champ: 'Department', valeurs: ['Marketing'] }], 'JobRole'), ...ENQUETE];
  const etapes = [];
  await enqueter({ surEtape: e => etapes.push(e) });
  assert.equal(etapes.length, 3);
  assert.equal(appels[1].messages.at(-1).content[0].is_error, true);
  assert.match(appels[1].messages.at(-1).content[0].content, /ne désigner personne/);
});

test('conclusion trop rapide, chiffre inventé ou personne visée : refusée', async () => {
  suite = [ENQUETE[0], CONCLUSION, ...ENQUETE.slice(1, 3), ['conclure', { ...CONCLUSION[1], hypothese: 'Il y a 58 % de départs.' }], ['conclure', { ...CONCLUSION[1], piste: 'Suivre les salariés à surveiller.' }], CONCLUSION];
  const c = await enqueter();
  assert.match(appels[2].messages.at(-1).content[0].content, /Trop tôt/);
  assert.match(appels[5].messages.at(-1).content[0].content, /58 %/);
  assert.match(appels[6].messages.at(-1).content[0].content, /surveiller/);
  assert.equal(c.hypothese, CONCLUSION[1].hypothese);
  suite = [...ENQUETE.slice(0, 3), ['conclure', { ...CONCLUSION[1], constat: 'Il y a 99 % de départs.' }]];
  await assert.rejects(enqueter(), /conclusion refusée/);
});

test('elle ne tourne jamais en rond : la fin est imposée', async () => {
  suite = [comparer([], 'Department')];
  const c = await enqueter().catch(e => e);
  assert.ok(appels.length <= ETAPES_MAX + 3);
  assert.equal(appels[ETAPES_MAX].tool_choice.name, 'conclure');
  assert.ok(c instanceof Error); // un seul calcul connu : les chiffres de la conclusion n'y sont pas
});

test('une phrase d’étape avec un chiffre inventé n’est pas montrée', async () => {
  suite = [comparer([], 'Department', 'Je vois 77 % de départs.'), ...ENQUETE.slice(1)];
  const etapes = [];
  await enqueter({ surEtape: e => etapes.push(e) });
  assert.deepEqual([etapes[0].intention, typeof etapes[1].intention], [null, 'string']);
});

const lancer = (corps = {}) => fetch(`${base}/api/v2/enqueter`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps) });
const lignes = async r => (await r.text()).trim().split('\n').map(l => JSON.parse(l));

test('route : les étapes arrivent une par une, puis la conclusion', async () => {
  suite = [...ENQUETE];
  const r = await lancer({ groupe: 'commercial-0-2' });
  assert.equal(r.status, 200);
  assert.deepEqual((await lignes(r)).map(l => l.type), ['etape', 'etape', 'etape', 'conclusion']);
  assert.match(appels[0].messages[0].content, /Commercial, 0 à 2 ans/);
});

test('route : groupe inconnu, limite et panne', async () => {
  for (const groupe of ['rh-0-2', 'x', 3, { a: 1 }]) assert.equal((await lancer({ groupe })).status, 400);
  app.locals.limiterSentinelle = () => 'visiteur';
  assert.equal((await lancer()).status, 429);
  app.locals.limiterSentinelle = () => null;
  assert.equal(appels.length, 0);
  suite = [529];
  const l = await lignes(await lancer());
  assert.equal(l.at(-1).type, 'erreur');
  assert.doesNotMatch(JSON.stringify(l), /529|Claude|cle-de-test/);
});
