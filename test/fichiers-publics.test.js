const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../server.js');

// Chemins bruts (http.request ne normalise pas les « .. », contrairement à fetch).
const INTERDITS = [
  '/server.js', '/package.json', '/vercel.json', '/field-schema.js', '/CLAUDE.md', '/README.md',
  '/.env', '/.env.example', '/.git/config', '/.claude/settings.json',
  '/data/', '/data/ibm-hr.csv', '/lib/bareme.js', '/docs/', '/docs/superpowers/specs/2026-07-02-workforce-stability-history-design.md',
  '/test/cockpit.test.js', '/tests/responsive.spec.js', '/scripts/accueil-donnees.js', '/api/ask.py',
  '/rag/', '/mcp-server/package.json', '/web/package.json', '/web/src/pages/accueil/accueil.tsx',
  '/SERVER.JS', '//server.js', '/server%2ejs',
  '/assets/../server.js', '/assets/..%2fserver.js', '/assets/%2e%2e/server.js', '/assets/..%5cserver.js',
  '/assets/..%2fdata%2fibm-hr.csv', '/v2/assets/..%2f..%2f..%2fserver.js', '/v2/../server.js'
];

test('les fichiers internes ne sont pas accessibles aux visiteurs', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());
  await new Promise((r) => server.once('listening', r));
  const { port } = server.address();
  const statut = (chemin) => new Promise((resolve, reject) => {
    http.get({ port, path: chemin }, (res) => { res.resume(); resolve(res.statusCode); }).on('error', reject);
  });

  for (const chemin of INTERDITS) {
    await t.test(chemin, async () => {
      const code = await statut(chemin);
      assert.ok([400, 403, 404].includes(code), `${chemin} répond ${code}`);
    });
  }
  // Contrôle : le test échouerait aussi si le serveur ne servait plus rien.
  await t.test('/assets/i18n.js reste servi', async () => assert.equal(await statut('/assets/i18n.js'), 200));
});
