// Accueil : ordre du récit, liens vers les écrans et graphique dont la hauteur suit le score.
const { test, expect } = require('@playwright/test');

test('accueil : on explique avant de montrer', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main h1, main h2')).toHaveText([
    'Repérez les départs avant qu’ils n’arrivent.',
    'Comment ça marche',
    /^À partir de quel score faut-il s’inquiéter/,
    /^Score de \d+ sur 100$/,
    'Ce que vous pouvez ouvrir',
    'Trois agents, chacun son rôle',
    'Pourquoi j’ai créé Stance',
    'Pourquoi l’IA ne donne plus les notes',
    'Les limites',
    /^Vous recrutez/,
  ]);
  for (const a of await page.locator('a[href^="#"]').evaluateAll(l => l.map(e => e.getAttribute('href')))) {
    await expect(page.locator(a), a).toHaveCount(1);
  }
  await expect(page.getByRole('link', { name: 'Voir les salariés' })).toHaveAttribute('href', '/salaries');
});

test('accueil : Poser une question ouvre Ask Stance', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Poser une question' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('accueil : les barres signalées atteignent la ligne, les autres non', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const seuil of [25, 40, 55]) {
    await page.locator('#seuil').fill(String(seuil));
    const ecarts = await page.evaluate(() => {
      const ligne = document.querySelector('.ac-ligne').getBoundingClientRect().top;
      return [...document.querySelectorAll('.ac-barre')].map(b => ({
        signalee: b.classList.contains('ac-barre-penchee'),
        depasse: b.querySelector('.ac-trait').getBoundingClientRect().top <= ligne + 2,
      }));
    });
    expect(ecarts.length).toBe(60);
    for (const e of ecarts) expect(e.depasse).toBe(e.signalee);
  }
});
