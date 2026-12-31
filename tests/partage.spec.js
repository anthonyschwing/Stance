// Aperçu LinkedIn et référencement : lus sans JavaScript, comme le font les robots.
const { test, expect } = require('@playwright/test');

const lire = (html, cle) => html.match(new RegExp(`(?:property|name)="${cle}" content="([^"]*)"`))?.[1];

test('chaque page a son titre, sa description et son aperçu', async ({ request }) => {
  const vus = new Set();
  for (const adresse of ['/', '/dashboard', '/groupes', '/echange', '/confiance', '/v2/mentions-legales']) {
    const html = await (await request.get(adresse)).text();
    const titre = html.match(/<title>([^<]+)</)[1];
    const description = lire(html, 'description');
    expect(description.length, adresse).toBeGreaterThan(20);
    for (const t of [titre, description]) { expect(vus.has(t), t).toBe(false); vus.add(t); }
    if (adresse === '/v2/mentions-legales') continue;
    expect(lire(html, 'og:title'), adresse).toBeTruthy();
    expect(lire(html, 'og:description')).toBe(description);
    expect(lire(html, 'og:image')).toBe('https://www.stancehr.com/partage.png');
  }
});

test('image de partage, robots.txt et plan du site', async ({ request }) => {
  const image = await request.get('/partage.png');
  expect(image.headers()['content-type']).toBe('image/png');
  const octets = await image.body();
  expect([octets.readUInt32BE(16), octets.readUInt32BE(20)]).toEqual([1200, 630]);
  expect(octets.length).toBeLessThan(1_000_000);
  expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap: https://www.stancehr.com/sitemap.xml');
  const plan = await (await request.get('/sitemap.xml')).text();
  const pages = [...plan.matchAll(/<loc>https:\/\/www\.stancehr\.com([^<]*)</g)].map((m) => m[1]);
  expect(pages).toHaveLength(6);
  for (const p of pages) expect((await request.get(p)).status(), p).toBe(200);
});
