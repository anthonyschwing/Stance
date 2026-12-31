// Discussion Ask Stance, présente sur toutes les pages. Le serveur de test n'a pas de clé Claude : les
// réponses sont simulées dans la page.
const { test, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const { controler } = require('./outils');

const CAPTURES = path.join(__dirname, 'captures');
fs.mkdirSync(CAPTURES, { recursive: true });
const API = '**/api/v2/demander';
const REPONSE = {
  faisable: true,
  reponse: 'L’équipe commerciale a le taux de départ le plus élevé, 20,6 %, mais la R&D compte le plus de départs, 133.',
  raisons: [
    { titre: 'Les heures supplémentaires', texte: 'Chez les commerciaux, 37,5 % de départs avec heures supplémentaires, contre 13,8 % sans.' },
    { titre: 'Les premières années', texte: 'Chez les commerciaux, 35 % de départs jusqu’à deux ans d’ancienneté.' },
  ],
  a_envisager: 'Regarder la charge des commerciaux arrivés récemment pourrait aider à comprendre.',
  prudence: 'Un écart observé n’est pas une cause prouvée.',
  calcul: { mesure: 'départs', groupe: null, champ: 'Service', lignes: [
    { valeur: 'Commercial', effectif: 446, nombre: 92, part: 20.6 }, { valeur: 'RH', effectif: 63, nombre: 12, part: 19 }, { valeur: 'R&D', effectif: 961, nombre: 133, part: 13.8 }] },
};
const fenetre = (page) => page.getByRole('dialog', { name: 'Ask Stance' });
const ouvrir = (page) => page.getByRole('button', { name: 'Ask Stance' }).click();
const champ = (page) => page.getByLabel('Votre question');

test('discussion : ouverture, attente, réponse, question de suite', async ({ page }) => {
  const recues = [];
  let repondre;
  await page.route(API, async (r) => {
    recues.push(r.request().postDataJSON());
    await new Promise((f) => { repondre = f; });
    await r.fulfill({ json: REPONSE });
  });
  await page.goto('/dashboard');
  await expect(fenetre(page)).toHaveCount(0);
  await ouvrir(page);
  await expect(champ(page)).toBeFocused();
  await champ(page).press('Enter');
  expect(recues).toEqual([]);
  await champ(page).fill('Qui part le plus ?');
  await champ(page).press('Enter');
  await expect(page.getByText('Stance fait le calcul…')).toBeVisible();
  await champ(page).fill('Et en R&D ?');
  await champ(page).press('Enter');
  await expect(page.locator('.ch-question')).toHaveCount(1);
  repondre();
  await expect(page.locator('.ch-principale')).toHaveText(/20,6.%/);
  await page.getByText('Voir les chiffres utilisés').click();
  await expect(page.locator('.ch-fil tbody tr').first()).toHaveText(/Commercial4469220,6.%/);
  await champ(page).press('Enter');
  await expect.poll(() => recues.length).toBe(2);
  repondre();
  await expect(page.locator('.ch-principale')).toHaveCount(2);
  expect(recues).toEqual([{ question: 'Qui part le plus ?', precedentes: [] }, { question: 'Et en R&D ?', precedentes: ['Qui part le plus ?'] }]);
});

test('la discussion suit le visiteur : Cockpit, groupes, un groupe', async ({ page }) => {
  await page.route(API, (r) => r.fulfill({ json: REPONSE }));
  await page.goto('/demander');
  await expect(page).toHaveURL(/\/dashboard#demander$/);
  await page.getByRole('button', { name: /Quelle équipe/ }).click();
  await expect(page.locator('.ch-principale')).toBeVisible();
  for (const adresse of ['/groupes', '/groupes/commercial-0-2']) {
    await page.goto(adresse);
    await expect(fenetre(page).locator('.ch-principale')).toBeVisible();
  }
  await champ(page).press('Escape');
  await expect(fenetre(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ask Stance' })).toBeFocused();
  await page.reload();
  await expect(fenetre(page)).toHaveCount(0);
  await ouvrir(page);
  await expect(page.locator('.ch-question')).toHaveCount(1);
  await page.getByRole('button', { name: 'Effacer' }).click();
  await expect(page.locator('.ch-question')).toHaveCount(0);
});

for (const adresse of ['/', '/dashboard', '/groupes', '/groupes/commercial-0-2', '/echange', '/charger', '/confiance', '/v2/mentions-legales', '/une-page-absente']) {
  test(`le personnage ouvre la discussion : ${adresse}`, async ({ page }) => {
    await page.goto(adresse);
    await expect(page.locator('.ch-ouvrir .ag-yeux')).toHaveCount(1);
    for (const width of [360, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
      const [b, l] = [await page.locator('.ch-ouvrir').boundingBox(), await page.getByRole('link', { name: 'Mentions légales' }).last().boundingBox()];
      expect(l.y + l.height).toBeLessThanOrEqual(b.y);
      const m = await page.evaluate(controler);
      expect([m.faibles.filter((f) => f.startsWith('Ask Stance')), m.interdits, m.deborde]).toEqual([[], 0, 0]);
    }
    await ouvrir(page);
    await expect(fenetre(page)).toBeVisible();
    await expect(champ(page)).toBeFocused();
  });
}

test('avec le fichier d’un visiteur : Ask Stance dit qu’il ne peut pas le lire', async ({ page }) => {
  let envois = 0;
  await page.route(API, (r) => { envois++; return r.fulfill({ json: REPONSE }); });
  await page.goto('/charger');
  await page.getByRole('button', { name: 'Essayer avec l’exemple' }).click();
  await page.getByRole('button', { name: 'Voir mon Cockpit' }).click();
  await expect(page.locator('.ck-bandeau')).toBeVisible();
  await ouvrir(page);
  await expect(fenetre(page)).toContainText('Je ne peux pas lire votre fichier.');
  await expect(champ(page)).toHaveCount(0);
  await fenetre(page).getByRole('button', { name: 'Revenir à la démo' }).click();
  await expect(page.locator('.ck-bandeau')).toHaveCount(0);
  await expect(champ(page)).toBeVisible();
  expect(envois).toBe(0);
});

test('refus, limite atteinte et panne : le message reste dans le fil', async ({ page }) => {
  const suites = [
    { json: { faisable: false, message: 'Je n’ai pas les salaires.' } },
    { status: 429, json: { error: 'Vous avez posé beaucoup de questions. Réessayez dans une heure.' } },
    null,
  ];
  await page.route(API, (r) => { const s = suites.shift(); return s ? r.fulfill(s) : r.abort(); });
  await page.goto('/dashboard');
  await ouvrir(page);
  for (const attendu of ['Je n’ai pas les salaires.', /Réessayez dans une heure/, /Vérifiez votre connexion/]) {
    await champ(page).fill('Une question ?');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await expect(page.locator('.ch-fil').getByText(attendu)).toBeVisible();
  }
});

for (const [width, height] of [[360, 700], [390, 844], [768, 900], [1280, 900]]) {
  test(`${width} px : contrastes, débordement et capture`, async ({ page }) => {
    await page.route(API, (r) => r.fulfill({ json: REPONSE }));
    await page.setViewportSize({ width, height });
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Commercial/);
    await page.evaluate(() => document.fonts.ready);
    const verifier = async () => {
      const m = await page.evaluate(controler);
      expect(m.faibles).toEqual([]);
      expect(m.interdits, 'ombre, dégradé ou capitales').toBe(0);
      expect(m.deborde).toBe(0);
      expect(await page.locator('.ch-fil').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
      const r = await fenetre(page).boundingBox();
      expect(r.x >= 0 && r.y >= 0 && r.x + r.width <= width && r.y + r.height <= height).toBe(true);
    };
    // Le bouton ne cache pas les mentions légales, tout en bas.
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    const [b, l] = [await page.locator('.ch-ouvrir').boundingBox(), await page.getByRole('link', { name: 'Mentions légales' }).boundingBox()];
    expect(l.y + l.height).toBeLessThanOrEqual(b.y);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: path.join(CAPTURES, `chat-ferme-${width}.png`) });
    await ouvrir(page);
    await verifier();
    await page.screenshot({ path: path.join(CAPTURES, `chat-accueil-${width}.png`) });
    await page.getByRole('button', { name: /Quelle équipe/ }).click();
    await expect(page.locator('.ch-principale')).toBeVisible();
    await verifier();
    await page.screenshot({ path: path.join(CAPTURES, `chat-${width}.png`) });
    await page.getByText('Voir les chiffres utilisés').click();
    await verifier();
  });
}
