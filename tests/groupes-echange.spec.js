// Groupes et Échange : des groupes seulement, et une étoile remplie par le salarié, sans rien envoyer.
const { test, expect } = require('@playwright/test');
const path = require('path');
const { controler } = require('./outils');

test('groupes : la liste, un groupe, puis l’échange', async ({ page }) => {
  await page.goto('/groupes');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('4 groupes sur 9 perdent plus de monde que la moyenne.');
  await expect(page.locator('.gr-liste li')).toHaveCount(9);
  await page.getByRole('link', { name: 'Commercial, 0 à 2 ans' }).click();
  await expect(page).toHaveURL(/\/groupes\/commercial-0-2$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/un salarié sur trois est parti/);
  await expect(page.locator('.gr-simulation li').first()).toContainText('25 départs au lieu de 36');
  expect(await page.locator('main').innerText()).not.toMatch(/score|risque|salarié n°/i);
  await page.getByRole('link', { name: 'Préparer l’échange' }).click();
  await expect(page).toHaveURL(/\/echange\?groupe=commercial-0-2$/);
  await expect(page.getByRole('combobox', { name: 'Groupe' })).toHaveValue('commercial-0-2');
  await expect(page.getByText('67 salariés présents à inviter')).toBeVisible();
});

test('invitation : le même message pour tout le groupe, sans chiffre de départ, et copiable', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/echange?groupe=inconnu');
  const message = page.getByLabel('Le message, le même pour tous');
  await page.getByRole('combobox', { name: 'Groupe' }).selectOption('r-d-11-plus');
  await expect(page).toHaveURL(/groupe=r-d-11-plus$/);
  await expect(message).toHaveValue(/service R&D qui ont 11 ans d’ancienneté ou plus/);
  const texte = await message.inputValue();
  expect(texte).toContain('Vous pouvez refuser');
  expect(texte).not.toMatch(/%|départ|risque|score/);
  await page.getByRole('button', { name: 'Copier le message' }).click();
  await expect(page.getByText('Message copié.')).toBeVisible();
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r/g, '')).toBe(texte);
});

test('groupe inconnu ou trop petit : un message clair', async ({ page }) => {
  await page.goto('/groupes/rh-0-2');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Groupe introuvable.');
  await page.goto('/salaries/1242');
  await expect(page).toHaveURL(/\/groupes$/);
});

test('échange : l’étoile et le plan suivent les réponses, sans rien envoyer', async ({ page }) => {
  const envois = [];
  page.on('request', (r) => { if (r.method() !== 'GET') envois.push(r.url()); });
  await page.goto('/echange');
  const relations = page.getByRole('group', { name: 'Relations de travail' });
  await expect(page.locator('.ec-table').first()).not.toContainText('temps d’écoute');
  await relations.getByRole('radio', { name: 'Ça ne va pas' }).check();
  await expect(page.locator('.ec-table').first()).toContainText('Proposer un temps d’écoute, sans le manager');
  await expect(page.locator('.et-branche-choisie')).toContainText('Relations');
  for (const g of await page.getByRole('group').all()) await g.getByRole('radio', { name: 'Ça va bien' }).check();
  await expect(page.locator('.ec-lecture')).toContainText('rien d’urgent');
  expect(envois).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }))).not.toMatch(/relations|satisfaction/i);
  await page.getByLabel('Service').selectOption('R&D');
  await page.getByLabel('Niveau de poste actuel').selectOption('2');
  await expect(page.locator('.ec-table').nth(1)).toContainText('Niveau 3');
});

for (const width of [360, 768, 1280]) for (const [nom, adresse] of [['groupes', '/groupes'], ['groupe', '/groupes/commercial-0-2'], ['echange', '/echange']]) {
  test(`${nom}, ${width} px : contrastes et débordement`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(adresse);
    await expect(page.locator(nom === 'echange' ? '.ec-choix >> nth=1' : 'main h1')).toBeVisible();
    await page.waitForLoadState('networkidle');
    const m = await page.evaluate(controler);
    expect([m.faibles, m.interdits, m.deborde]).toEqual([[], 0, 0]);
    await page.screenshot({ path: path.join(__dirname, 'captures', `${nom}-${width}.png`), fullPage: true });
  });
}
