// Accueil : ordre du récit, liens vers les écrans et graphique dont la hauteur suit la part de départs.
const { test, expect } = require('@playwright/test');
const { controler } = require('./outils');

test('accueil : on explique avant de montrer', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main h1, main h2')).toHaveText([
    'Voyez où vos salariés décrochent, et pourquoi.',
    'Comment ça marche',
    'Trois agents, chacun son rôle.',
    'Sentinelle repère les groupes où les départs sont les plus fréquents.',
    'Représentants commerciaux',
    'Voyez où l’entreprise perd ses salariés.',
    'Puis construisez un plan avec chacun.',
    'Posez une question, Ask Stance répond avec les chiffres.',
    'Compass montre la marche suivante.',
    'Pourquoi j’ai créé Stance',
    'Stance ne note personne',
    'Les limites',
    /^Vous recrutez/,
  ]);
  for (const a of await page.locator('a[href^="#"]').evaluateAll(l => l.map(e => e.getAttribute('href')))) {
    await expect(page.locator(a), a).toHaveCount(1);
  }
  await expect(page.getByRole('link', { name: 'Préparer un échange' })).toHaveAttribute('href', '/echange');
});

test('accueil : « Essayer avec vos données » est visible sans défiler et ouvre Mes données', async ({ page }) => {
  for (const [width, height] of [[1280, 720], [390, 740]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Essayer avec vos données' })).toBeInViewport({ ratio: 1 });
  }
  await page.getByRole('link', { name: 'Essayer avec vos données' }).click();
  await expect(page).toHaveURL(/\/charger$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Voyez Stance avec vos données.');
});

test('accueil : les trois personnages regardent des deux côtés, sans que les yeux sortent du visage', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await page.locator('.ac-agents').scrollIntoViewIfNeeded();
  const lire = () => page.locator('.ac-agents .ag-scene .ag-yeux').evaluateAll((l) => l.map((y) => {
    const [a, b] = [y, y.parentElement.firstElementChild].map((e) => e.getBoundingClientRect());
    return { ecart: a.x + a.width / 2 - (b.x + b.width / 2), dedans: a.x > b.x && a.right < b.right && a.y > b.y && a.bottom < b.bottom };
  }));
  for (const [x, sens] of [[2, -1], [1278, 1]]) {
    await page.mouse.move(x, 450);
    await page.waitForTimeout(400);
    const yeux = await lire();
    expect(yeux).toHaveLength(3);
    for (const y of yeux) {
      expect(y.ecart * sens).toBeGreaterThan(8);
      expect(y.dedans).toBe(true);
    }
  }
});

test('accueil : Poser une question ouvre Ask Stance', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Poser une question' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('accueil : en violet, les groupes au-dessus de la moyenne, et le détail au clic', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const barres = await page.evaluate(() => {
    const ligne = document.querySelector('.ac-ligne').getBoundingClientRect().top;
    return [...document.querySelectorAll('.ac-barre')].map(b => [b.classList.contains('ac-barre-penchee'), b.querySelector('.ac-trait').getBoundingClientRect().top <= ligne + 1]);
  });
  expect(barres).toHaveLength(24);
  for (const [violette, depasse] of barres) expect(depasse).toBe(violette);
  expect(barres.filter(([v]) => v)).toHaveLength(9);
  await expect(page.locator('input[type="range"]')).toHaveCount(0);
  await page.getByRole('radio', { name: /Chercheurs, 0 à 2 ans/ }).click();
  await expect(page.locator('.ac-detail h2')).toHaveText('Chercheurs');
});

test('accueil : les agents suivent la souris du regard, sauf animations réduites', async ({ page }) => {
  const regard = () => page.locator('.ag-scene .ag-yeux').first().evaluate(e => e.style.transform);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.locator('#agents').scrollIntoViewIfNeeded();
  await expect(page.locator('.ag-scene').first()).toBeVisible();
  await expect.poll(async () => {
    await page.mouse.move(100, 300);
    await page.mouse.move(900, 300, { steps: 3 });
    return regard();
  }).toContain('translate');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.mouse.move(900, 300);
  await page.waitForTimeout(150);
  expect(await regard()).toBe('');
});

for (const width of [360, 768, 1024, 1280]) {
  test(`accueil, ${width} px : contrastes et débordement`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const m = await page.evaluate(controler);
    expect(m.vus).toBeGreaterThan(50);
    expect(await page.locator('main').innerText()).not.toMatch(/risque critique|niveau de risque|sur 100/i);
    // Le chiffre au-dessus de la barre choisie est lu sur le fond lavande, pas sur la barre violette qui le contient.
    const repere = await page.locator('.ac-repere').innerText();
    expect(m.faibles.filter(f => !repere.includes(f.replace(/ [\d.]+$/, '').trim()))).toEqual([]);
    expect(m.interdits, 'ombre, dégradé ou capitales').toBe(0);
    expect(m.deborde).toBe(0);
  });
}

test('accueil : le menu et le contact restent visibles, sans cacher les titres', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Les agents' }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(600);
  await expect(page.getByRole('link', { name: 'Me contacter', exact: true })).toBeInViewport();
  const [menu, titre] = await page.evaluate(() => [
    document.querySelector('header').getBoundingClientRect().bottom,
    document.querySelector('#agents h2').getBoundingClientRect().top,
  ]);
  expect(titre).toBeGreaterThan(menu);
});
