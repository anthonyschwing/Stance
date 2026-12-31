const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = require('../server.js');

const RACINE = path.join(__dirname, '..');
let base;
let serveur;
test.before(async () => {
  serveur = app.listen(0);
  await new Promise(r => serveur.once('listening', r));
  base = `http://127.0.0.1:${serveur.address().port}`;
});
test.after(() => serveur.close());

test('les anciennes adresses renvoient au Cockpit, quel que soit le rôle', async () => {
  for (const chemin of ['/cockpit', '/employee', '/v2/dashboard', '/v2/cockpit']) {
    for (const cookie of ['', 'stance_role=RH', 'stance_role=Direction']) {
      const res = await fetch(base + chemin, { redirect: 'manual', headers: { cookie } });
      assert.deepEqual([res.status, res.headers.get('location')], [302, '/dashboard'], `${chemin} ${cookie}`);
    }
  }
});

test('les anciennes fiches de salariés renvoient aux groupes', async () => {
  for (const chemin of ['/salaries', '/salaries/1242']) {
    const res = await fetch(base + chemin, { redirect: 'manual' });
    assert.deepEqual([res.status, res.headers.get('location')], [302, '/groupes'], chemin);
  }
});

test("les anciennes pages ne sont plus servies, mais restent dans le dépôt", async () => {
  for (const page of ['Stance Dashboard.html', 'Stance Cockpit.html']) {
    assert.ok(fs.existsSync(path.join(RACINE, page)), page);
    assert.equal((await fetch(`${base}/${encodeURIComponent(page)}`)).status, 404, page);
  }
  assert.match(fs.readFileSync(path.join(RACINE, 'assets', 'dashboard-charts.jsx'), 'utf8'), /function Radar\(/);
});

test('la compilation publique contient le Cockpit, sans les anciennes pages', () => {
  const config = fs.readFileSync(path.join(RACINE, 'web', 'vite.config.ts'), 'utf8');
  const [publiques, internes] = config.split("mode === 'public'").map(t => t.replace(/\/\/.*/g, ''));
  assert.match(publiques, /vue-cockpit\.html/);
  assert.match(publiques, /groupes\.html/);
  assert.match(publiques, /echange\.html/);
  assert.doesNotMatch(publiques, /dashboard\.html|'cockpit\.html'/);
  assert.match(internes, /dashboard\.html/);
});
