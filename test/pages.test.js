// Un visiteur de retour reçoit toujours la dernière version des pages.
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server.js');

test('pages : jamais « inchangées » pour le navigateur', async (t) => {
  const serveur = app.listen(0);
  t.after(() => serveur.close());
  await new Promise(r => serveur.once('listening', r));
  for (const page of ['/', '/dashboard', '/salaries', '/salaries/1242', '/charger', '/v2', '/v2/mentions-legales']) {
    const res = await fetch(`http://127.0.0.1:${serveur.address().port}${page}`, { headers: { 'If-None-Match': 'W/"6db-49773873e8"', 'If-Modified-Since': new Date().toUTCString() } });
    assert.equal(res.status, 200, page);
    assert.equal(res.headers.get('etag'), null, page);
    assert.equal(res.headers.get('last-modified'), null, page);
    assert.equal(res.headers.get('cache-control'), 'no-cache', page);
  }
});
