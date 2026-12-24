// Chiffres du dashboard et lecture d'Airtable. Fausse clé et faux réseau :
// aucun appel réel, et toute écriture fait échouer le test.
process.env.AIRTABLE_API_KEY = 'cle-de-test';
process.env.AIRTABLE_BASE_ID = 'base-de-test';
process.env.AGENTS_N8N_DEPUIS = '2027-01-05';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const bareme = require('../lib/bareme');
const { generer, SORTIE } = require('../scripts/accueil-donnees.js');
const { lireDateDepart, lireTexteSentinelle, lireTexteCompass } = require('../lib/textes-ia');
const app = require('../server.js');

const fetchReel = globalThis.fetch;
let airtable; // (url) => { records, offset } ; peut lever une erreur
let appels = [];
globalThis.fetch = async (url, options = {}) => {
  if (String(url).startsWith('http://127.0.0.1')) return fetchReel(url, options);
  assert.ok(String(url).startsWith('https://api.airtable.com/'), `appel inattendu : ${url}`);
  assert.equal(options.method || 'GET', 'GET', 'écriture Airtable interdite');
  appels.push(new URL(url));
  return new Response(JSON.stringify(await airtable(new URL(url))), { status: 200 });
};

// Faux Airtable paginé, 100 fiches par page, qui respecte maxRecords comme le vrai.
const paginer = fiches => url => {
  const max = +(url.searchParams.get('maxRecords') || Infinity);
  const debut = +(url.searchParams.get('offset') || 0);
  const dispo = fiches.slice(0, max);
  const fin = debut + 100;
  return { records: dispo.slice(debut, fin), ...(fin < dispo.length && { offset: String(fin) }) };
};
const fiches = n => Array.from({ length: n }, (_, i) => ({ id: `rec${i}`, fields: { N: i } }));

let base;
let serveur;
test.before(async () => {
  serveur = app.listen(0);
  await new Promise(r => serveur.once('listening', r));
  base = `http://127.0.0.1:${serveur.address().port}`;
});
test.after(() => serveur.close());
test.beforeEach(() => { appels = []; airtable = () => { throw new Error('Airtable en panne'); }; });
const lire = async chemin => {
  const res = await fetch(base + chemin);
  assert.equal(res.status, 200);
  return res.json();
};

test('/api/v2/cockpit : valeurs de référence, sans Airtable', async () => {
  const c = await lire('/api/v2/cockpit');
  assert.deepEqual([c.total, c.departs, c.presents, c.partDeparts], [1470, 237, 1233, 16.1]);
  assert.deepEqual(c.services.map(s => [s.libelle, s.partDeparts]), [['Commercial', 20.6], ['RH', 19], ['R&D', 13.8]]);
  assert.deepEqual(c.niveaux.map(n => [n.cle, n.nombre]), [['critique', 11], ['eleve', 103], ['modere', 365], ['faible', 754]]);
  assert.equal(appels.length, 0);
});

test('/api/v2/cockpit : présents et risques par service', async () => {
  const c = await lire('/api/v2/cockpit');
  assert.deepEqual(c.services.map(s => [s.libelle, s.presents, s.critiques, s.eleves]),
    [['Commercial', 354, 2, 11], ['RH', 51, 0, 6], ['R&D', 828, 9, 86]]);
  const somme = cle => c.services.reduce((t, s) => t + s[cle], 0);
  assert.deepEqual([somme('presents'), somme('critiques'), somme('eleves')], [c.presents, c.niveaux[0].nombre, c.niveaux[1].nombre]);
});

test('/api/v2/cockpit : pas de chiffre sous 20 personnes', async () => {
  const { carte } = await lire('/api/v2/cockpit');
  const f = bareme.lireFiches();
  const bornes = [[0, 2], [3, 5], [6, 10], [11, Infinity]];
  ['Sales', 'Human Resources', 'Research & Development'].forEach((service, i) => bornes.forEach(([min, max], j) => {
    const n = f.filter(x => x.Department === service && +x.YearsAtCompany >= min && +x.YearsAtCompany <= max).length;
    assert.equal(carte.services[i].cases[j] === null, n < 20, `${service} ${carte.tranches[j]} : ${n}`);
  }));
  assert.deepEqual(carte.services[1].cases.map(x => x === null), [true, false, true, true]);
});

test('/api/v2/cockpit : écart avec et sans chaque facteur', async () => {
  const { facteurs } = await lire('/api/v2/cockpit');
  assert.equal(facteurs.length, 10);
  const heures = facteurs.find(x => x.cle === 'heures');
  assert.deepEqual([heures.avec, heures.sans, heures.ecart],
    [{ effectif: 416, partDeparts: 30.5 }, { effectif: 1054, partDeparts: 10.4 }, 20.1]);
  for (const x of facteurs) assert.equal(x.avec.effectif + x.sans.effectif, 1470);
});

test('/api/v2/cockpit : aucun salarié désigné', async () => {
  const cles = new Set();
  JSON.stringify(await lire('/api/v2/cockpit'), (k, v) => { cles.add(k); return v; });
  for (const k of cles) assert.doesNotMatch(k, /numero|employee|^nom$|prenom|name|poste|^id$/i);
});

test("l'accueil et le cockpit donnent les mêmes chiffres", async () => {
  const publie = JSON.parse(fs.readFileSync(SORTIE, 'utf8'));
  assert.deepEqual(publie, generer(), 'relancer node scripts/accueil-donnees.js');
  const c = await lire('/api/v2/cockpit');
  assert.deepEqual([publie.total, publie.partis, publie.presents, publie.cockpit.taux], [c.total, c.departs, c.presents, c.partDeparts]);
  assert.deepEqual([publie.cockpit.critique, publie.cockpit.eleve], [c.niveaux[0].nombre, c.niveaux[1].nombre]);
  assert.deepEqual(publie.cockpit.services, c.carte.services);
});

test('/api/v2/salaries : textes, panne puis mémoire de 15 minutes', async (t) => {
  await t.test("Airtable en panne : la liste complète, sans texte", async () => {
    const r = await lire('/api/v2/salaries');
    assert.deepEqual([r.presents, r.salaries.length, r.textesDisponibles], [1233, 1233, false]);
    assert.ok(r.salaries.every(s => s.sentinelle === null && s.compass === null));
    for (const s of r.salaries) assert.equal(s.points.reduce((x, p) => x + p.points, 0), s.score);
    assert.deepEqual(Object.keys(r.salaries[0]).sort(),
      ['anciennete', 'compass', 'niveau', 'numero', 'points', 'poste', 'score', 'sentinelle', 'service']);
    assert.ok(!r.salaries.some(s => s.numero === 1), 'le salarié 1 est parti');
  });

  await t.test('Airtable trop lent : la liste part sans attendre', async () => {
    let finir;
    airtable = () => new Promise(r => { finir = () => r({ records: [] }); });
    app.locals.delaiTextes = 30;
    assert.equal((await lire('/api/v2/salaries')).textesDisponibles, false);
    delete app.locals.delaiTextes;
    airtable = () => { throw new Error('fin de la lecture lente'); };
    t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 16 * 60 * 1000 });
    finir();
  });

  await t.test('textes rapprochés par numéro, ceux d’avant N8N ignorés', async () => {
    airtable = paginer([
      { id: 'a', fields: { EmployeeNumber: 2, 'Risk Score': 82, 'Risk Level': 'High', AI_Insights: 'Trajet long.\n\nRaisons du score : trajet (+5)', HR_Recommendation: 'Proposer du télétravail.', Last_AI_Analysis: '2027-01-05T08:00:00.000Z', Trajectoire_Analysis: 'Parcours régulier.\n\nPiste : manager.', Last_Trajectoire_Analysis: '2027-01-05' } },
      { id: 'b', fields: { EmployeeNumber: 5, AI_Insights: 'Risk score: 82\nInsight: Long commute.\nRecommendation: Act.', Trajectoire_Analysis: 'Ancien parcours.', Last_Trajectoire_Analysis: '2026-08-21' } }
    ]);
    const r = await lire('/api/v2/salaries');
    assert.equal(r.textesDisponibles, true);
    const deux = r.salaries.find(s => s.numero === 2);
    assert.deepEqual(deux.sentinelle, { analyse: 'Trajet long.', recommandation: 'Proposer du télétravail.', date: '2027-01-05T08:00:00.000Z' });
    assert.deepEqual(deux.compass, { texte: 'Parcours régulier.', piste: 'manager.', date: '2027-01-05' });
    const cinq = r.salaries.find(s => s.numero === 5);
    assert.deepEqual([cinq.sentinelle, cinq.compass], [null, null]);
    assert.doesNotMatch(JSON.stringify(r), /"score":82|High|Raisons du score/);
    assert.ok(appels.at(-1).searchParams.getAll('fields[]').includes('HR_Recommendation'));
  });

  await t.test('sans AGENTS_N8N_DEPUIS : aucun texte, mais textesDisponibles reste vrai', async () => {
    const avant = process.env.AGENTS_N8N_DEPUIS;
    try {
      for (const valeur of [undefined, '', '05/01/2027']) {
        if (valeur === undefined) delete process.env.AGENTS_N8N_DEPUIS;
        else process.env.AGENTS_N8N_DEPUIS = valeur;
        const r = await lire('/api/v2/salaries');
        assert.equal(r.textesDisponibles, true);
        assert.ok(r.salaries.every(s => s.sentinelle === null && s.compass === null));
      }
    } finally {
      process.env.AGENTS_N8N_DEPUIS = avant;
    }
  });

  await t.test('Airtable répond sans aucune fiche : textesDisponibles reste vrai', async () => {
    t.mock.timers.tick(16 * 60 * 1000);
    airtable = () => ({ records: [] });
    const r = await lire('/api/v2/salaries');
    assert.deepEqual([r.textesDisponibles, r.salaries.length], [true, 1233]);
    assert.ok(r.salaries.every(s => s.sentinelle === null && s.compass === null));
  });

  await t.test('réponse gardée 15 minutes, puis relue', async () => {
    appels = [];
    await lire('/api/v2/salaries');
    t.mock.timers.tick(14 * 60 * 1000);
    await lire('/api/v2/salaries');
    assert.equal(appels.length, 0);
    t.mock.timers.tick(61 * 1000);
    await lire('/api/v2/salaries');
    assert.equal(appels.length, 1);
  });
});

test('airtableFetch : toutes les pages, jusqu’à maxRecords', async () => {
  airtable = paginer(fiches(1472));
  assert.equal((await app.airtableFetch('T', { maxRecords: 1500 })).length, 1472);
  assert.equal(appels.length, 15);
  assert.equal((await app.airtableFetch('T')).length, 1472);
  assert.equal((await app.airtableFetch('T', { maxRecords: 250 })).length, 250);
  appels = [];
  assert.equal((await app.airtableFetch('T', { maxRecords: 1 })).length, 1);
  assert.equal(appels.length, 1);
});

test('mémoire : lectures simultanées partagées, erreurs non gardées, airtableFetch direct', async () => {
  await assert.rejects(app.airtableLireEnMemoire('M'));
  airtable = paginer(fiches(3));
  const [a, b] = await Promise.all([app.airtableLireEnMemoire('M'), app.airtableLireEnMemoire('M')]);
  assert.equal(a.length, 3);
  assert.equal(a, b);
  assert.equal(appels.length, 2); // l'échec, puis une seule lecture
  await app.airtableFetch('M');
  assert.equal(appels.length, 3);
});

test('cases à cocher : cochée vaut Yes, vide vaut No', () => {
  const lues = app.normaliserCases([{ Attrition: true, OverTime: true }, {}, { Attrition: 'Yes', OverTime: 'No' }]);
  assert.deepEqual(lues.map(e => [e.Attrition, e.OverTime]), [['Yes', 'Yes'], ['No', 'No'], ['Yes', 'No']]);
});

test('/api/employees : mêmes totaux et même barème que le cockpit', async () => {
  for (const chemin of ['/api/employees', '/api/employees?source=IBM%20Demo']) {
    const e = await lire(chemin);
    const agregats = app.computeStabilityAggregates(e);
    assert.deepEqual([agregats.total, agregats.attritionRate, agregats.criticalCount, agregats.highCount], [1470, 16.1, 11, 103]);
    assert.ok(e.filter(x => x.Attrition === 'Yes').every(x => x['Risk Score'] === undefined));
    assert.equal(`${e[0]['First Name']} ${e[0]['Last Name']}`, 'Salarié n° 1');
  }
  const s = await lire('/api/cockpit/summary');
  assert.deepEqual([s.headcount, s.critical, s.high, s.moderate, s.low], [1233, 11, 103, 365, 754]);
  assert.equal(appels.length, 0);
});

const DEPUIS = lireDateDepart('2027-01-05');

test('Sentinelle : analyse sans les raisons du score', () => {
  const s = (AI_Insights, HR_Recommendation = 'Prévoir un entretien.') =>
    lireTexteSentinelle({ AI_Insights, HR_Recommendation, Last_AI_Analysis: '2027-01-06T09:00:00.000Z' }, DEPUIS);
  assert.deepEqual(s('Première phrase.\nDeuxième phrase.\n\nRaisons du score : heures supplémentaires (+20)'),
    { analyse: 'Première phrase. Deuxième phrase.', recommandation: 'Prévoir un entretien.', date: '2027-01-06T09:00:00.000Z' });
  assert.equal(s('Situation stable.\r\n\r\nAucun facteur de risque du barème.').analyse, 'Situation stable.');
  assert.equal(s('**Analyse.**\n\n**Raisons du score\u00a0:** trajet').analyse, 'Analyse.');
  // Analyse absente : la recommandation reste.
  for (const seul of ['Raisons du score : trajet', '\n\nRaisons du score : trajet', 'Aucun facteur de risque du barème.', undefined]) {
    assert.deepEqual([s(seul).analyse, s(seul).recommandation], [null, 'Prévoir un entretien.']);
  }
  assert.equal(s('Analyse seule.', undefined).analyse, 'Analyse seule.');
  assert.equal(s('Raisons du score : trajet', ''), null);
  // L'ancien filtre a disparu : une analyse récente peut parler de score ou de risque.
  assert.equal(s('Le score vient surtout du trajet.').analyse, 'Le score vient surtout du trajet.');
});

test('Compass : analyse et piste séparées', () => {
  const c = Trajectoire_Analysis => lireTexteCompass({ Trajectoire_Analysis, Last_Trajectoire_Analysis: '2027-01-06' }, DEPUIS);
  assert.deepEqual(c('Parcours régulier.\n\nPiste : poste de manager.'), { texte: 'Parcours régulier.', piste: 'poste de manager.', date: '2027-01-06' });
  assert.deepEqual(c('Parcours régulier.'), { texte: 'Parcours régulier.', piste: null, date: '2027-01-06' });
  assert.equal(c('Plusieurs voies. Piste : la vente.').texte, 'Plusieurs voies. Piste : la vente.');
  assert.equal(c(undefined), null);
});

test('AGENTS_N8N_DEPUIS : date de départ incluse, sans date aucun texte', () => {
  const s = (Last_AI_Analysis, depuis) => lireTexteSentinelle({ AI_Insights: 'Analyse.', Last_AI_Analysis }, depuis) !== null;
  const c = (Last_Trajectoire_Analysis, depuis) => lireTexteCompass({ Trajectoire_Analysis: 'Analyse.', Last_Trajectoire_Analysis }, depuis) !== null;
  assert.deepEqual(['2027-01-04T23:59:59.999Z', '2027-01-05T00:00:00.000Z', '2027-02-01T00:00:00.000Z', undefined, 'hier'].map(d => s(d, DEPUIS)), [false, true, true, false, false]);
  assert.deepEqual(['2027-01-04', '2027-01-05', '2027-02-01', undefined].map(d => c(d, DEPUIS)), [false, true, true, false]);
  assert.deepEqual([s('2027-01-05T00:00:00.000Z', null), c('2027-01-05', null)], [false, false]);
  // Avec une heure : à la minute pour Sentinelle, au jour pour Compass.
  const midi = lireDateDepart('2027-01-05T13:00:00+01:00');
  assert.deepEqual([s('2027-01-05T11:59:00.000Z', midi), s('2027-01-05T12:00:00.000Z', midi), c('2027-01-04', midi), c('2027-01-05', midi)], [false, true, false, true]);
  for (const refusee of [undefined, '', '05/01/2027', '2027-13-45', '2027-01-05T14:00', 'demain']) assert.equal(lireDateDepart(refusee), null, refusee);
});

test('déploiement : aucune tâche planifiée, la route snapshot-stability est gardée', () => {
  assert.equal(JSON.parse(fs.readFileSync(require.resolve('../vercel.json'), 'utf8')).crons, undefined);
  assert.match(fs.readFileSync(require.resolve('../server.js'), 'utf8'), /app\.get\('\/api\/snapshot-stability'/);
});

test('déploiement : le fichier IBM est inclus', () => {
  const inclus = JSON.parse(fs.readFileSync(require.resolve('../vercel.json'), 'utf8')).builds[0].config.includeFiles;
  assert.ok(inclus.includes('data/ibm-hr.csv'));
  assert.ok(fs.existsSync(bareme.SOURCE));
});
