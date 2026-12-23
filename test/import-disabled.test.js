const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server.js');

const ROUTES = [
  ['POST', '/api/upload'],
  ['GET', '/api/import/fields'],
  ['POST', '/api/import/inspect'],
  ['POST', '/api/import/mapping/suggest'],
  ['POST', '/api/import/mapping/confirm'],
  ['GET', '/api/import/mapping/acme'],
  // variants that Express routes to the same handlers
  ['POST', '/api/upload/'],
  ['POST', '/API/Upload'],
  ['GET', '/api/import/unknown']
];

test('import routes answer 403 while import is disabled', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  for (const [method, route] of ROUTES) {
    await t.test(`${method} ${route}`, async () => {
      const res = await fetch(base + route, {
        method,
        headers: { 'Content-Type': 'application/json' },
        // valid-looking payload: without the guard this would not be a 403
        body: method === 'POST' ? JSON.stringify({ csv_data: 'a,b\n1,2', file_data: 'a,b\n1,2', filename: 'x.csv' }) : undefined
      });
      assert.equal(res.status, 403);
      assert.deepEqual(await res.json(), { error: 'Import is disabled' });
    });
  }

  await t.test('malformed body is rejected before being parsed', async () => {
    const res = await fetch(base + '/api/upload', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{not json' });
    assert.equal(res.status, 403);
  });

  await t.test('other API routes are not blocked', async () => {
    assert.equal((await fetch(base + '/api/health')).status, 200);
  });
});

test('every import route declared in server.js is covered', () => {
  const src = require('node:fs').readFileSync(require.resolve('../server.js'), 'utf8');
  const declared = [...src.matchAll(/app\.(get|post|put|delete)\('(\/api\/(?:upload|import)[^']*)'/g)]
    .map((m) => `${m[1].toUpperCase()} ${m[2].replace(':client', 'acme')}`);
  const covered = ROUTES.map((r) => r.join(' '));
  assert.ok(declared.length >= 6);
  for (const d of declared) assert.ok(covered.includes(d), `${d} is not covered`);
});
