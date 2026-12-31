// Page Confiance : calculs, usages exclus, trajet des données et sources officielles.
const { test, expect } = require('@playwright/test');
const path = require('path');
const { controler } = require('./outils');

test('le score abandonné est expliqué, avec les usages exclus', async ({ page }) => {
  await page.goto('/confiance');
  await expect(page.getByRole('heading', { name: 'Pourquoi il n’y a plus de score' })).toBeVisible();
  await expect(page.locator('.cf-exclus').first().locator('li')).toHaveCount(4);
  await page.goto('/charger');
  await expect(page.getByText('Prenez un fichier fictif, ou dans lequel personne n’est reconnaissable.')).toBeVisible();
  await page.getByRole('link', { name: 'Voir pourquoi' }).click();
  await expect(page).toHaveURL(/\/confiance$/);
});

test('les huit comparaisons et les sources', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Ce que Stance calcule, et ce qu’il ne fait pas' }).click();
  await expect(page).toHaveURL(/\/confiance$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Stance regarde des groupes, jamais une personne.');
  await expect(page.locator('.cf-exclus').nth(1).locator('li')).toHaveCount(8);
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
