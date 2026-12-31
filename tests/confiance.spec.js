// Page Confiance : barème, équité, trajet des données et sources officielles.
const { test, expect } = require('@playwright/test');
const path = require('path');
const { controler } = require('./outils');

test('le profilage est nommé, avec les usages exclus', async ({ page }) => {
  await page.goto('/confiance');
  await expect(page.getByRole('heading', { name: 'Oui, c’est du profilage' })).toBeVisible();
  await expect(page.locator('.cf-exclus li')).toHaveCount(4);
  await page.goto('/charger');
  await expect(page.getByText('Prenez un fichier fictif, ou dans lequel personne n’est reconnaissable.')).toBeVisible();
  await page.getByRole('link', { name: 'Voir à quelles conditions' }).click();
  await expect(page).toHaveURL(/\/confiance$/);
});

test('barème complet, contrôle d’équité et sources', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Comment le score et les données sont traités' }).click();
  await expect(page).toHaveURL(/\/confiance$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Un score sur une personne doit pouvoir s’expliquer.');
  await expect(page.locator('.cf-barres').first().locator('dt')).toHaveCount(10);
  await expect(page.getByText('15,7 %')).toBeVisible();
  await expect(page.getByText('7,6 %')).toBeVisible();
  for (const l of await page.locator('.cf-sources a').all()) {
    expect(await l.getAttribute('href')).toMatch(/^https:\/\/(www\.cnil\.fr|code\.travail\.gouv\.fr|artificialintelligenceact\.eu|eur-lex\.europa\.eu)\//);
  }
  expect(await page.locator('body').innerText()).not.toMatch(/[—|·]/);
});

for (const width of [320, 390, 768, 1440]) {
  test(`affichage à ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/confiance');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const c = await page.evaluate(controler);
    expect(c.faibles).toEqual([]);
    expect(c.interdits).toBe(0);
    expect(c.deborde).toBeLessThanOrEqual(0);
    await page.screenshot({ path: path.join(__dirname, 'captures', `confiance-${width}.png`), fullPage: true });
  });
}
