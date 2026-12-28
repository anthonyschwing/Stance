// Liste, fiches et textes des salariés. Fausse clé et faux réseau : aucun appel réel,
// et toute écriture fait échouer le test.
process.env.AIRTABLE_API_KEY = 'cle-de-test';
process.env.AIRTABLE_BASE_ID = 'base-de-test';
process.env.AGENTS_N8N_DEPUIS = '2027-01-05';

const test = require('node:test');
const assert = require('node:assert/strict');
const bareme = require('../lib/bareme');
const { POSTES, mediane, raisonPrincipale } = require('../lib/salaries');
const app = require('../server.js');

const fetchReel = globalThis.fetch;
let airtable;
let appels = [];
globalThis.fetch = async (url, options = {}) => {
  if (String(url).startsWith('http://127.0.0.1')) return fetchReel(url, options);
  assert.ok(String(url).startsWith('https://api.airtable.com/'), `appel inattendu : ${url}`);
  assert.equal(options.method || 'GET', 'GET', 'écriture Airtable interdite');
  appels.push(new URL(url));
  return new Response(JSON.stringify(await airtable(new URL(url))), { status: 200 });
};

let base;
let serveur;
test.before(async () => {
  serveur = app.listen(0);
  await new Promise(r => serveur.once('listening', r));
  base = `http://127.0.0.1:${serveur.address().port}`;
});
test.after(() => serveur.close());
test.beforeEach(() => { appels = []; airtable = () => { throw new Error('Airtable en panne'); }; });
const lire = async (chemin, statut = 200) => {
  const res = await fetch(base + chemin);
  assert.equal(res.status, statut, chemin);
  return res.json();
};
const compter = (liste, cle) => liste.reduce((t, s) => ({ ...t, [s[cle]]: (t[s[cle]] || 0) + 1 }), {});

test('liste : nombre de salariés par seuil, service et raison principale', async () => {
  const r = await lire('/api/v2/salaries');
  assert.deepEqual([r.presents, r.salaries.length], [1233, 1233]);
  assert.deepEqual([25, 30, 35, 40, 45, 50, 55, 60].map(s => r.salaries.filter(x => x.score >= s).length), [479, 327, 193, 114, 63, 26, 11, 2]);
  const quarante = r.salaries.filter(s => s.score >= 40);
  assert.deepEqual(compter(quarante, 'service'), { 'R&D': 95, Commercial: 13, RH: 6 });
  assert.equal(compter(quarante, 'raison').heures, 75);
  assert.equal(r.raisons.find(x => x.cle === 'heures').libelle, 'Heures supplémentaires');
  assert.equal(appels.length, 0);
});

test('liste : ordre, postes en français, ni texte ni nom', async () => {
  const r = await lire('/api/v2/salaries');
  assert.deepEqual(r.salaries.slice(0, 10).map(s => s.numero), [1242, 1704, 875, 1646, 2021, 493, 1131, 1837, 1961, 1402]);
  for (let i = 1; i < r.salaries.length; i++) {
    const [a, b] = [r.salaries[i - 1], r.salaries[i]];
    assert.ok(a.score > b.score || (a.score === b.score && a.numero < b.numero));
  }
  for (const f of bareme.lireFiches()) assert.ok(POSTES[f.JobRole], f.JobRole);
  assert.deepEqual([...new Set(r.salaries.map(s => s.poste))].sort(), Object.values(POSTES).sort());
  assert.deepEqual(Object.keys(r.salaries[0]).sort(), ['anciennete', 'niveau', 'numero', 'points', 'poste', 'raison', 'score', 'service', 'tranche']);
  for (const s of r.salaries) assert.equal(s.points.reduce((x, p) => x + p.points, 0), s.score);
  assert.ok(!r.salaries.some(s => s.numero === 1), 'le salarié 1 est parti');
  assert.deepEqual(compter(r.salaries, 'tranche'), Object.fromEntries(r.tranches.map(({ cle }) => {
    const [min, max = Infinity] = cle.split(/[-+]/).map(x => (x === '' ? Infinity : +x));
    return [cle, r.salaries.filter(s => s.anciennete >= min && s.anciennete <= max).length];
  })));
});

test('raison principale : le premier du barème en cas d’égalité, null sans point', () => {
  assert.equal(raisonPrincipale([{ cle: 'a', points: 11 }, { cle: 'b', points: 11 }, { cle: 'c', points: 10 }]), 'a');
  assert.equal(raisonPrincipale([{ cle: 'a', points: 7 }, { cle: 'b', points: 11 }]), 'b');
  assert.equal(raisonPrincipale([]), null);
});

test('fiche : notes, moyennes et points du n° 1242', async () => {
  const f = await lire('/api/v2/salaries/1242');
  assert.deepEqual([f.numero, f.poste, f.service, f.anciennete, f.score, f.niveau, f.pointsMaximum], [1242, 'Directeur de recherche', 'R&D', 1, 64, 'critique', 17]);
  assert.deepEqual(f.notes.map(n => n.valeur), [1, 3, 3, 3, 1]);
  assert.deepEqual(f.notes.map(n => n.moyenne.toFixed(4)), ['2.7693', '2.7391', '2.7488', '2.7717', '2.7874']);
  assert.deepEqual(f.compass.criteres.map(c => [c.valeur, c.mediane]), [[20, 25], [1, 9], [5, 3], [3, 3], [6, 3]]);
  assert.equal(appels.length, 0);
});

test('Compass : valeurs de contrôle, repli et niveau 5', async () => {
  for (const [numero, score, effectif, perimetre] of [
    [1242, 74, 67, 'service'], [1704, 70, 266, 'service'], [2021, 46, 203, 'service'], [1961, 78, 203, 'service'], [103, 81, 186, 'entreprise'],
  ]) {
    const { compass } = await lire(`/api/v2/salaries/${numero}`);
    assert.deepEqual([compass.score, compass.effectif, compass.perimetre], [score, effectif, perimetre], `n° ${numero}`);
  }
  assert.equal((await lire('/api/v2/salaries/32')).compass, null);
  assert.deepEqual([mediane([3, 1, 2]), mediane([4, 1, 2, 3]), mediane([0, 0, 5])], [2, 2.5, 0]);
});

test('numéro invalide, inconnu ou salarié parti : 404, sans lire Airtable', async () => {
  for (const n of ['1', '999999', '0', '-2', 'abc', '2.5', '2e3', '02', '12345678', '1%20OR%201', '2)%2C1%3D1', '%7BAge%7D']) {
    await lire(`/api/v2/salaries/${n}`, 404);
    await lire(`/api/v2/salaries/${n}/textes`, 404);
  }
  assert.equal(appels.length, 0);
});

test('textes : un seul salarié lu, et gardé 15 minutes', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-02-01') });
  airtable = () => ({ records: [{ id: 'a', fields: { EmployeeNumber: 2, AI_Insights: 'Trajet long.\n\nRaisons du score : trajet (+5)', HR_Recommendation: 'Pistes possibles :\n- Proposer du télétravail.\n\nQuestions possibles :\n- Comment vont les trajets ?', Last_AI_Analysis: '2027-01-05T08:00:00.000Z', Trajectoire_Analysis: 'Parcours régulier.\n\nPiste : manager.', Last_Trajectoire_Analysis: '2027-01-05' } }] });
  const r = await lire('/api/v2/salaries/2/textes');
  assert.deepEqual(r, {
    textesDisponibles: true,
    sentinelle: { analyse: 'Trajet long.', pistes: ['Proposer du télétravail.'], questions: ['Comment vont les trajets ?'], date: '2027-01-05T08:00:00.000Z' },
    compass: { texte: 'Parcours régulier.', piste: 'manager.', date: '2027-01-05' },
  });
  assert.equal(appels.length, 1);
  assert.equal(appels[0].searchParams.get('filterByFormula'), '{EmployeeNumber}=2');
  assert.equal(appels[0].searchParams.get('maxRecords'), '1');
  t.mock.timers.tick(14 * 60 * 1000);
  await lire('/api/v2/salaries/2/textes');
  assert.equal(appels.length, 1);
  t.mock.timers.tick(61 * 1000);
  await lire('/api/v2/salaries/2/textes');
  assert.equal(appels.length, 2);
});

test('textes : anciens, absents, en panne ou trop lents', async () => {
  const vide = { sentinelle: null, compass: null };
  airtable = () => ({ records: [{ id: 'a', fields: { EmployeeNumber: 5, AI_Insights: 'Risk score: 82', HR_Recommendation: 'Act.', Trajectoire_Analysis: 'Ancien.', Last_Trajectoire_Analysis: '2026-08-21' } }] });
  assert.deepEqual(await lire('/api/v2/salaries/5/textes'), { textesDisponibles: true, ...vide });
  airtable = () => ({ records: [] });
  assert.deepEqual(await lire('/api/v2/salaries/7/textes'), { textesDisponibles: true, ...vide });
  airtable = () => { throw new Error('panne'); };
  assert.deepEqual(await lire('/api/v2/salaries/8/textes'), { textesDisponibles: false, ...vide });
  let finir;
  airtable = () => new Promise(r => { finir = () => r({ records: [] }); });
  app.locals.delaiTextes = 30;
  assert.deepEqual(await lire('/api/v2/salaries/10/textes'), { textesDisponibles: false, ...vide });
  delete app.locals.delaiTextes;
  finir();
});

test('textes : sans AGENTS_N8N_DEPUIS valable, Airtable n’est pas lu', async () => {
  const avant = process.env.AGENTS_N8N_DEPUIS;
  try {
    for (const valeur of [undefined, '', '05/01/2027']) {
      if (valeur === undefined) delete process.env.AGENTS_N8N_DEPUIS;
      else process.env.AGENTS_N8N_DEPUIS = valeur;
      assert.deepEqual(await lire('/api/v2/salaries/1242/textes'), { textesDisponibles: true, sentinelle: null, compass: null });
    }
    assert.equal(appels.length, 0);
  } finally {
    process.env.AGENTS_N8N_DEPUIS = avant;
  }
});
