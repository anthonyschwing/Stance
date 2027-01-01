// Compass, l'agent. Fausse clé et faux réseau : aucun appel réel à Claude.
process.env.ANTHROPIC_API_KEY = 'cle-de-test';
const test = require('node:test');
const assert = require('node:assert/strict');
const { accepte, orienter, vuePostes } = require('../lib/compass');

let suite = [];
let appels = [];
globalThis.fetch = async (url, options) => {
  assert.equal(String(url), 'https://api.anthropic.com/v1/messages');
  appels.push(JSON.parse(options.body));
  const [name, input] = suite.length > 1 ? suite.shift() : suite[0];
  return new Response(JSON.stringify({ content: [{ type: 'tool_use', id: `t${appels.length}`, name, input }], stop_reason: 'tool_use' }), { status: 200 });
};
test.beforeEach(() => { appels = []; });
const { postes } = vuePostes();
const cle = (metier, niveau, service) => postes.find(p => p.libelle === `${metier}, niveau ${niveau}` && (!service || p.service === service)).cle;
const DEPART = cle('Représentant commercial', 1);
const A = cle('Chargé d’affaires', 2);
const B = cle('Délégué médical', 2);
const intention = 'Je regarde les postes proches.';
const comparer = arrivee => ['comparer_postes', { intention, depart: DEPART, arrivee }];
const piste = poste => ({ poste, pourquoi: 'Le métier est proche.', a_preparer: 'Suivre un collègue sur le terrain.', question: 'Qu’est-ce qui vous attire ?' });
const proposer = (pistes, resume = 'Deux pistes tiennent.') => ['proposer', { resume, pistes, limite: 'Les données ne disent rien des envies.' }];
const lancer = (o = {}) => orienter({ poste: DEPART, souhait: 'responsabilites', ...o });

test('postes : 20 personnes au moins, et seuls les choix de la liste sont acceptés', () => {
  assert.ok(postes.length >= 10);
  assert.ok(accepte(DEPART, 'metier'));
  for (const [p, s] of [['x', 'metier'], [DEPART, 'x'], [DEPART, 'constructor'], [undefined, undefined], [{}, {}]]) assert.ok(!accepte(p, s));
});

test('il explore, compare, puis propose des postes comparés', async () => {
  suite = [['explorer_postes', { intention, service: 'Tous' }], comparer(A), comparer(B), proposer([piste(A), piste(B)])];
  const etapes = [];
  const c = await lancer({ surEtape: e => etapes.push(e) });
  assert.deepEqual(c.pistes.map(p => p.titre), ['Chargé d’affaires, niveau 2', 'Délégué médical, niveau 2']);
  assert.deepEqual([c.pistes[1].service, c.calculs, etapes.length], ['R&D', 3, 3]);
  const envoye = JSON.stringify(appels);
  assert.doesNotMatch(envoye, /EmployeeNumber|Gender|MaritalStatus|MonthlyIncome|"Age"/);
  for (const m of envoye.matchAll(/personnes_en_poste\\*":(\d+)/g)) assert.ok(+m[1] >= 20);
});

test('un niveau plus bas n’est pas une prise de responsabilités', async () => {
  const DE = cle('Chargé d’affaires', 2), BAS = cle('Chargé de ressources humaines', 1), HAUT = cle('Chargé d’affaires', 3);
  const de = arrivee => ['comparer_postes', { intention, depart: DE, arrivee }];
  suite = [de(BAS), de(HAUT), de(B), proposer([piste(HAUT), piste(BAS)]), proposer([piste(HAUT), piste(B)])];
  await orienter({ poste: DE, souhait: 'responsabilites' });
  assert.match(appels.at(-1).messages.at(-1).content[0].content, /niveau plus bas/);
  suite = [de(BAS), de(HAUT), de(B), proposer([piste(HAUT), piste(BAS)])];
  assert.equal((await orienter({ poste: DE, souhait: 'metier' })).pistes.length, 2);
});

test('conditions : le taux de l’entreprise et le sens de l’écart sont donnés', async () => {
  suite = [['regarder_conditions', { intention, poste: cle('Chargé d’affaires', 3) }], comparer(A), comparer(B), proposer([piste(A), piste(B)])];
  await lancer();
  const r = JSON.parse(appels[1].messages.at(-1).content[0].content);
  assert.equal(r.conditions.heures_supplementaires_pct, 24.2);
  assert.ok(r.toute_l_entreprise.heures_supplementaires_pct > 0);
  assert.equal(r.sens.heures_supplementaires, r.conditions.heures_supplementaires_pct > r.toute_l_entreprise.heures_supplementaires_pct ? 'plus haut que l’entreprise' : 'plus bas que l’entreprise');
});

test('piste jamais comparée, promesse ou chiffre inventé : refusés', async () => {
  const base = [['explorer_postes', { intention, service: 'Tous' }], comparer(A), ['regarder_conditions', { intention, poste: A }]];
  suite = [...base, proposer([piste(A), piste(B)]), comparer(B), proposer([piste(A), { ...piste(B), pourquoi: 'La personne sera promue, garanti.' }]), proposer([piste(A), piste(B)])];
  await lancer();
  const retours = appels.at(-1).messages.filter(m => m.role === 'user' && Array.isArray(m.content)).map(m => m.content[0].content);
  assert.match(retours[3], /compare d’abord/);
  assert.match(retours[5], /ne promets rien/);
  suite = [...base.slice(0, 2), comparer(B), proposer([piste(A), piste(B)], 'Il faut 47 ans d’expérience.')];
  await assert.rejects(lancer(), /47 ne figure/);
});
