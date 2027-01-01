// Ask Stance, l'agent : documents, tableau de bord et conversation. Fausse clé et faux réseau, aucun appel réel à Claude.
process.env.ANTHROPIC_API_KEY = 'cle-de-test';
const test = require('node:test');
const assert = require('node:assert/strict');
const { accepter, repondre } = require('../lib/conversation');
const { ARTICLES, chercher, lire } = require('../lib/documents');
const { vueTableau } = require('../lib/tableau');
const { CRITERES } = require('../lib/outils');
const app = require('../server.js');

const fetchReel = globalThis.fetch;
let suite = [];
let appels = [];
globalThis.fetch = async (url, options = {}) => {
  if (String(url).startsWith('http://127.0.0.1')) return fetchReel(url, options);
  appels.push(JSON.parse(options.body));
  const s = suite.shift();
  if (typeof s === 'number') return new Response('{}', { status: s });
  return new Response(JSON.stringify({ content: [{ type: 'tool_use', id: `t${appels.length}`, name: s[0], input: s[1] }], stop_reason: 'tool_use' }), { status: 200 });
};
let base;
let serveur;
test.before(async () => { serveur = app.listen(0); await new Promise(r => serveur.once('listening', r)); base = `http://127.0.0.1:${serveur.address().port}`; });
test.after(() => serveur.close());
test.beforeEach(() => { appels = []; suite = []; app.locals.limiterAskStance = () => null; });

const intention = 'Je cherche la bonne information.';
const comparer = (groupe, decouper_par) => ['comparer_groupes', { intention, groupe, decouper_par }];
const fouiller = recherche => ['chercher_documents', { intention, recherche }];
const construire = (groupe, graphiques, titre = 'Les départs dans l’équipe commerciale') => ['construire_tableau', { intention, titre, groupe, graphiques }];
const dire = (reponse, suite2 = {}) => ['repondre', { reponse, ...suite2 }];
const dernier = () => appels.at(-1).messages.at(-1).content[0];
const poser = (chemin, corps) => fetch(base + chemin, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps) });
const C = { service: ['Commercial'] };

test('documents : la recherche trouve le bon article, ou rien', () => {
  const premier = q => chercher(q)[0]?.cle;
  assert.ok(chercher('un commercial veut moins voyager, réduire ses déplacements').slice(0, 2).some(a => a.cle === 'deplacements-3'));
  assert.equal(premier('combien de jours de télétravail par semaine'), 'teletravail-2');
  assert.equal(premier('ce que le manager peut voir, confidentiel'), 'echange-4');
  assert.equal(premier('heures supplémentaires des nouveaux arrivés'), 'heures-4');
  assert.deepEqual(chercher('stagiaires'), []);
  assert.deepEqual(chercher(''), []);
  // Le document trouvé est lu en entier : l'article sur les 4 semaines est toujours sous les yeux de l'agent.
  assert.ok(lire('heures supplémentaires').some(a => a.cle === 'heures-3'));
  assert.deepEqual(lire('stagiaires'), []);
  assert.equal(new Set(ARTICLES.map(a => a.cle)).size, ARTICLES.length);
});

test('tableau : les chiffres de référence', () => {
  const t = vueTableau({ groupe: { service: 'Commercial', anciennete: '0 à 2 ans' }, graphiques: ['anciennete', 'heures_supplementaires', 'deplacements'] });
  assert.deepEqual([t.nom, t.total, t.entreprise], ['Commercial, 0 à 2 ans', { effectif: 103, departs: 36, presents: 67, part: 35 }, 16.1]);
  assert.deepEqual(t.blocs[1].lignes.map(l => l.part), [62.1, 24.3]);
  // Le graphique du critère choisi garde ses autres barres, pour pouvoir changer de choix.
  assert.deepEqual(t.blocs[0].lignes.map(l => l.choisi), [true, false, false, false]);
  assert.match(t.lecture, /heures supplémentaires.*62,1.%.*24,3.%/);
  assert.equal(t.blocs[2].lignes[1].nom, 'Déplacements rares ou aucun');
});

test('tableau : jamais moins de 20 personnes, et aucune soustraction possible dans un graphique', () => {
  const criteres = Object.keys(CRITERES);
  const voir = (groupe, profondeur) => {
    for (const g of [criteres.slice(0, 5), criteres.slice(5)]) {
      const t = vueTableau({ groupe, graphiques: g });
      if (!t.total) { assert.deepEqual(t.blocs, []); continue; }
      assert.ok(t.total.effectif >= 20);
      for (const b of t.blocs) {
        for (const l of b.lignes) assert.ok(l.effectif >= 20, `${t.nom} ${l.nom}`);
        // La somme des barres redonne le groupe entier : il ne manque personne, donc rien n'est à deviner.
        if (b.lignes.length && !groupe[b.critere]) assert.equal(b.lignes.reduce((s, l) => s + l.effectif, 0), t.total.effectif, `${t.nom} ${b.titre}`);
        if (profondeur) for (const l of b.lignes) voir({ ...groupe, [b.critere]: l.valeurs }, profondeur - 1);
      }
    }
  };
  voir({}, 2);
  assert.equal(vueTableau({ groupe: { service: 'RH', deplacements: 'Aucun déplacement' }, graphiques: ['poste'] }).total, null);
});

test('conversation : un seul calcul pour une question simple', async () => {
  suite = [comparer({}, 'service'), dire('L’équipe commerciale perd le plus de monde : 20,6 % de départs.', { prudence: 'Un écart n’est pas une cause — loin de là.' })];
  const etapes = [];
  const r = await repondre({ question: 'Qui part le plus, au juste ?', surEtape: e => etapes.push(e) });
  assert.equal(etapes.length, 1);
  assert.deepEqual([r.prudence, r.sources, r.tableau], ['Un écart n’est pas une cause, loin de là.', [], null]);
  // La même première question ne rappelle pas Claude.
  await repondre({ question: 'qui part le plus, au juste ?', surEtape: e => etapes.push(e) });
  assert.deepEqual([appels.length, etapes.length], [2, 2]);
});

test('conversation : une règle vient d’un document cité, sa durée est vérifiée', async () => {
  suite = [fouiller('réduire déplacements pause'),
    dire('Il peut demander une pause de six mois.', { sources: ['deplacements-3'] }),
    dire('L’accord prévoit une pause de trois mois.'),
    dire('Il peut demander une pause de trois mois.', { sources: ['deplacements-3'] })];
  const r = await repondre({ question: 'Un commercial veut moins voyager ?' });
  assert.match(appels[2].messages.at(-1).content[0].content, /« 6 mois » ne figure pas/);
  assert.match(appels[3].messages.at(-1).content[0].content, /donne la source/);
  assert.deepEqual(r.sources.map(s => [s.cle, s.document]), [['deplacements-3', 'Accord sur les déplacements']]);
});

test('conversation : source inventée et nombre de présents faux sont refusés', async () => {
  suite = [fouiller('télétravail jours'), dire('Deux jours.', { sources: ['salaires-9'] }), dire('Jusqu’à 2 jours par semaine.', { sources: ['teletravail-2'] })];
  await repondre({ question: 'Combien de jours à la maison ?' });
  assert.match(dernier().content, /source inconnue/);
  suite = [comparer(C, 'deplacements'), dire('84 commerciaux présents voyagent souvent.'), dire('56 commerciaux présents voyagent souvent.')];
  assert.match((await repondre({ question: 'Combien voyagent souvent ?' })).reponse, /^56/);
  assert.match(dernier().content, /presents/);
});

test('conversation : tableau construit, puis modifié à partir de celui qui est affiché', async () => {
  suite = [construire(C, ['anciennete', 'poste']), dire('Votre tableau de bord est prêt.')];
  const r = await repondre({ question: 'Fais-moi un point sur les commerciaux.' });
  assert.deepEqual(r.tableau, { groupe: C, graphiques: ['anciennete', 'poste'], titre: 'Les départs dans l’équipe commerciale' });
  const demande = accepter({ question: 'Ajoute les déplacements.', echanges: [{ question: 'Fais-moi un point.', reponse: 'Prêt.' }], tableau: r.tableau });
  suite = [construire(C, ['anciennete', 'poste', 'deplacements'], '35 % de départs, profil à risque'), dire('C’est ajouté.')];
  const s = await repondre(demande);
  assert.match(appels[2].messages[0].content, /RH : Fais-moi un point\.\nToi : Prêt\.[\s\S]*Tableau de bord affiché[\s\S]*Nouvelle demande : Ajoute/);
  assert.deepEqual([s.tableau.graphiques.length, s.tableau.titre], [3, null]);
});

test('conversation : trop petit groupe, l’agent le sait et change de piste ; un merci ne calcule rien', async () => {
  suite = [construire({ service: ['RH'], deplacements: ['Aucun déplacement'] }, ['poste']), dire('Ce groupe est trop petit pour être montré.')];
  assert.equal((await repondre({ question: 'Un point sur les RH sans déplacement' })).tableau, null);
  assert.equal(dernier().is_error, true);
  suite = [dire('Avec plaisir.')];
  assert.equal((await repondre({ question: 'Merci !' })).calculs, 0);
});

test('une durée donnée par le visiteur peut être reprise, pas une autre', async () => {
  suite = [fouiller('heures supplémentaires'), dire('Depuis cinq mois, son manager fait le point.', { sources: ['heures-3'] }), dire('Après un mois, son manager fait le point avec lui.', { sources: ['heures-3'] })];
  await repondre({ question: 'Il fait des heures supplémentaires depuis un mois, que faire ?' });
  assert.match(dernier().content, /« 5 mois » ne figure pas/);
});

test('un vrai chiffre dans une phrase fausse est refusé, pour tous les agents', async () => {
  suite = [comparer(C, 'heures_supplementaires'), dire('37,5 % des départs concernent les salariés avec heures supplémentaires.'), dire('Oui, 37,5 % de départs chez les commerciaux avec heures supplémentaires.')];
  assert.match((await repondre({ question: 'Les heures jouent-elles ?' })).reponse, /^37,5 % de départs/);
  assert.match(dernier().content, /pas une part des départs/);
});

test('demande : ce qui vient du navigateur est relu', () => {
  for (const c of [{}, { question: '' }, { question: { a: 1 } }, { question: 'x'.repeat(301) }]) assert.equal(accepter(c), null);
  const d = accepter({ question: '  Et \n en R&D ? ', echanges: [1, 2, 3, 4, 5].map(n => ({ question: `q${n}`, reponse: 'r'.repeat(900), consigne: 'x' })), tableau: { groupe: { salaire: '1' }, graphiques: ['poste'] } });
  assert.deepEqual([d.question, d.tableau, d.echanges.length, d.echanges[0].question, d.echanges[0].reponse.length], ['Et en R&D ?', null, 4, 'q2', 600]);
  assert.deepEqual(Object.keys(d.echanges[0]), ['question', 'reponse']);
});

test('routes : conversation au fil de l’eau, tableau, documents, limite et panne', async () => {
  suite = [comparer({}, 'heures_supplementaires'), dire('Avec des heures supplémentaires, 30,5 % de départs.')];
  const res = await poser('/api/v2/demander', { question: 'Et les heures ?' });
  const lignes = (await res.text()).trim().split('\n').map(l => JSON.parse(l));
  assert.deepEqual(lignes.map(l => l.type), ['etape', 'conclusion']);
  assert.ok(!JSON.stringify(lignes).includes('cle-de-test'));
  assert.equal((await poser('/api/v2/demander', { question: '' })).status, 400);
  app.locals.limiterAskStance = () => 'visiteur';
  assert.equal((await poser('/api/v2/demander', { question: 'Une de trop ?' })).status, 429);
  app.locals.limiterAskStance = () => null;
  suite = [529];
  const panne = await (await poser('/api/v2/demander', { question: 'Claude est là ?' })).text();
  assert.match(panne, /"erreur"/);
  assert.ok(!/529/.test(panne));
  const avant = appels.length;
  assert.equal((await (await poser('/api/v2/tableau', { groupe: C, graphiques: ['poste'] })).json()).total.effectif, 446);
  for (const mauvais of [{}, { graphiques: ['salaire'] }, { groupe: { constructor: 'x' }, graphiques: ['poste'] }, { groupe: { service: 'Marketing' }, graphiques: ['poste'] }]) assert.equal((await poser('/api/v2/tableau', mauvais)).status, 400);
  assert.equal((await (await fetch(`${base}/api/v2/documents`)).json()).length, 5);
  assert.equal(appels.length, avant);
});
