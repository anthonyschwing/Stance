const { test, expect } = require('@playwright/test');
const path = require('path');
const { controler } = require('./outils');

for (const width of [360, 390, 768, 1280]) {
  test(`adresse inconnue, ${width} px : page en français, contrastes et débordement`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const res = await page.goto('/une-adresse/qui-n-existe-pas');
    expect(res.status()).toBe(404);
    await expect(page).toHaveTitle('Page introuvable, Stance');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cette page n’existe pas.');
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(controler);
    expect(m.faibles).toEqual([]);
    expect(m.interdits).toBe(0);
    expect(m.deborde).toBe(0);
    await page.screenshot({ path: path.join(__dirname, 'captures', `introuvable-${width}.png`) });
  });
}

test('les deux boutons mènent au Cockpit et à l’accueil', async ({ page }) => {
  await page.goto('/perdu');
  await page.getByRole('link', { name: 'Ouvrir le Cockpit' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto('/perdu');
  await page.getByRole('link', { name: 'Retour à l’accueil' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Voyez où vos salariés/);
});

test('API et fichiers inconnus : réponse courte, sans page', async ({ request }) => {
  const api = await request.get('/api/inconnue');
  expect([api.status(), await api.json()]).toEqual([404, { error: 'Adresse inconnue' }]);
  const fichier = await request.get('/v2/assets/ancien.js');
  expect([fichier.status(), await fichier.text()]).toEqual([404, 'Introuvable']);
});
