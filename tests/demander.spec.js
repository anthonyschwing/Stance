// Demander à Stance (/demander). Le serveur de test n'a pas de clé Claude : les réponses
// sont simulées dans la page.
const { test, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const { controler } = require('./outils');

const CAPTURES = path.join(__dirname, 'captures');
fs.mkdirSync(CAPTURES, { recursive: true });
const API = '**/api/v2/demander';
const REPONSE = {
  faisable: true,
  reponse: 'L’équipe commerciale a le taux le plus élevé, 20,6 % de départs, mais la R&D compte le plus de départs, 133.',
  raisons: [
    { titre: 'Les heures supplémentaires', texte: 'Chez les commerciaux, 37,5 % de départs avec heures supplémentaires, contre 13,8 % sans.' },
    { titre: 'Les premières années', texte: 'Chez les commerciaux, 35 % de départs jusqu’à deux ans d’ancienneté.' },
  ],
  a_envisager: 'Regarder la charge des commerciaux arrivés récemment pourrait aider à comprendre.',
  prudence: 'Un écart observé n’est pas une cause prouvée.',
  calcul: { mesure: 'départs', groupe: null, champ: 'Service', lignes: [
    { valeur: 'Commercial', effectif: 446, nombre: 92, part: 20.6 }, { valeur: 'RH', effectif: 63, nombre: 12, part: 19 }, { valeur: 'R&D', effectif: 961, nombre: 133, part: 13.8 }] },
};
const h2 = (page) => page.locator('.dm-resultat h2');
const champ = (page) => page.getByLabel('Votre question');

test('question tapée : attente, réponse, chiffres et focus', async ({ page }) => {
  let repondre;
  let recue;
  await page.route(API, async (r) => {
    recue = r.request().postDataJSON();
    await new Promise((f) => { repondre = f; });
    await r.fulfill({ json: REPONSE });
  });
  await page.goto('/demander');
  await expect(page).toHaveTitle('Demander à Stance, Stance');
  await expect(page.locator('nav a[aria-current="page"]')).toHaveText('Demander à Stance');
  await expect(h2(page)).toHaveText('D’où viennent les réponses');
  await champ(page).press('Enter');
  await expect(h2(page)).toHaveText('D’où viennent les réponses');
  await champ(page).fill('Qui part le plus ?');
  await champ(page).press('Enter');
  await expect(page.getByRole('status')).toHaveText(/Stance fait le calcul/);
  await page.getByRole('button', { name: 'Demander', exact: true }).click({ force: true });
  repondre();
  await expect(h2(page)).toHaveText(/20,6.% de départs/);
  await expect(h2(page)).toBeFocused();
  expect(recue).toEqual({ question: 'Qui part le plus ?' });
  await expect(page.locator('.dm-raisons dt')).toHaveText(['Les heures supplémentaires', 'Les premières années']);
  await expect(page.locator('.dm-calcul tbody tr').first()).toHaveText(/Commercial4469220,6.%/);
  await expect(page.getByText('Source : IBM HR Analytics, données fictives.')).toBeVisible();
});

test('suggestion, refus, erreur du serveur et panne', async ({ page }) => {
  const suites = [
    { json: { faisable: false, message: 'Je n’ai pas les salaires.' } },
    { status: 429, json: { error: 'Vous avez posé beaucoup de questions. Réessayez dans une heure.' } },
    null,
  ];
  await page.route(API, (r) => { const s = suites.shift(); return s ? r.fulfill(s) : r.abort(); });
  await page.goto('/demander');
  await page.getByRole('button', { name: /risque critique/ }).click();
  await expect(champ(page)).toHaveValue('Combien de salariés sont en risque critique ?');
  await expect(h2(page)).toHaveText('Je ne peux pas répondre à cette question.');
  await expect(page.getByText('Je n’ai pas les salaires.')).toBeVisible();
  await page.getByRole('button', { name: 'Demander', exact: true }).click();
  await expect(page.getByText('Réessayez dans une heure.')).toBeVisible();
  await page.getByRole('button', { name: 'Demander', exact: true }).click();
  await expect(page.getByText(/Vérifiez votre connexion/)).toBeVisible();
});

for (const width of [360, 390, 768, 1280]) {
  test(`${width} px : contrastes, débordement et capture`, async ({ page }) => {
    await page.route(API, (r) => r.fulfill({ json: REPONSE }));
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/demander');
    await page.evaluate(() => document.fonts.ready);
    const verifier = async () => {
      const m = await page.evaluate(controler);
      expect(m.vus).toBeGreaterThan(15);
      expect(m.faibles).toEqual([]);
      expect(m.interdits, 'ombre, dégradé ou capitales').toBe(0);
      expect(m.deborde).toBe(0);
    };
    await verifier();
    await page.screenshot({ path: path.join(CAPTURES, `demander-accueil-${width}.png`), fullPage: true });
    await page.getByRole('button', { name: /Quelle équipe/ }).click();
    await expect(h2(page)).toBeFocused();
    await verifier();
    await page.screenshot({ path: path.join(CAPTURES, `demander-${width}.png`), fullPage: true });
  });
}
