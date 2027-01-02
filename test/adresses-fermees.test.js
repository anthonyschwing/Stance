// Adresses de l'ancien Stance : fermées, sans aucun appel à Airtable ni à Claude.
process.env.AIRTABLE_API_KEY = 'cle-de-test';
process.env.AIRTABLE_BASE_ID = 'base-de-test';
process.env.ANTHROPIC_API_KEY = 'cle-de-test';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const app = require('../server.js');

const fetchReel = globalThis.fetch;
let appels = 0;
globalThis.fetch = (url, options) => {
  if (String(url).startsWith('http://127.0.0.1')) return fetchReel(url, options);
  appels++;
  throw new Error(`appel inattendu : ${url}`);
};
let base;
let serveur;
test.before(async () => {
  serveur = app.listen(0);
  await new Promise(r => serveur.once('listening', r));
  base = `http://127.0.0.1:${serveur.address().port}`;
});
test.after(() => serveur.close());

// Toute adresse /api déclarée est soit ouverte ici, soit fermée.
const OUVERTES = ['/api/v2/cockpit', '/api/v2/rapport', '/api/v2/groupes', '/api/v2/parcours', '/api/v2/demander', '/api/v2/enqueter', '/api/v2/orienter', '/api/v2/postes', '/api/v2/documents', '/api/v2/tableau', '/api/health'];
const declarees = [...fs.readFileSync(require.resolve('../server.js'), 'utf8').matchAll(/app\.(get|post|put|patch|delete)\('(\/api\/[^']+)'/g)]
  .map(m => [m[1].toUpperCase(), m[2]]);

test('chaque adresse /api est ouverte volontairement, ou fermée', async () => {
  assert.ok(declarees.length > 5);
  for (const [method, chemin] of declarees.filter(([, c]) => !OUVERTES.includes(c))) {
    for (const variante of [chemin, `${chemin}/`, chemin.toUpperCase()]) {
      const r = await fetch(base + variante, { method });
      assert.ok([403, 410].includes(r.status), `${method} ${variante} répond ${r.status}`);
    }
  }
  assert.equal(appels, 0);
});

test('les adresses qui donnaient un salarié sont fermées', async () => {
  for (const c of ['/api/v2/salaries', '/api/v2/salaries/1242', '/api/v2/salaries/1242/textes']) assert.equal((await fetch(base + c)).status, 410, c);
});

test('/api/health ne dit rien de la configuration', async () => {
  assert.deepEqual(await (await fetch(`${base}/api/health`)).json(), { ok: true });
});

test('un texte énorme est refusé', async () => {
  const r = await fetch(`${base}/api/v2/demander`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: 'a'.repeat(200_000) }),
  });
  assert.equal(r.status, 413);
});
