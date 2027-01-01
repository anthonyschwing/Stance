// Les agents Sentinelle et Compass, avec des réponses simulées : le serveur de test n'a pas de clé Claude.
const { test, expect } = require('@playwright/test');
const path = require('path');
const { controler } = require('./outils');
const ETAPES = [
  { type: 'etape', intention: 'Je commence par comparer les services.', action: 'Pourcentage de départs', groupe: 'Toute l’entreprise', colonnes: ['Service', 'Départs'], lignes: [['Commercial', '20,6 %'], ['RH', '19,0 %'], ['R&D', '13,8 %']] },
  { type: 'etape', intention: 'Le Commercial ressort. Je regarde à quelle ancienneté.', action: 'Pourcentage de départs', groupe: 'Service : Commercial', colonnes: ['Ancienneté', 'Départs'], lignes: [['0 à 2 ans', '35,0 %']] },
  { type: 'etape', intention: null, action: 'Pourcentage de départs', groupe: 'Service : Commercial, Ancienneté : 0 à 2 ans', colonnes: ['Condition', 'Avec', 'Sans'], lignes: [['Heures supplémentaires', '62,1 %', '24,3 %']] },
];
const CONCLUSION = { type: 'conclusion', constat: 'Au Commercial, 35 % des salariés de 0 à 2 ans sont partis.', hypothese: 'Les heures supplémentaires pourraient jouer : 62,1 % de départs avec, 24,3 % sans.', verification: 'La R&D montre le même écart.', piste: 'Revoir la charge des premiers mois.', question: 'Qu’est-ce qui déborde dans vos semaines ?', limite: 'Un écart n’est pas une cause prouvée.', groupe: 'commercial-0-2', calculs: 3 };
const corps = (...l) => l.map((x) => JSON.stringify(x)).join('\n') + '\n';
const API = '**/api/v2/enqueter';

test('l’enquête : étapes, calculs et compte rendu, puis le groupe à ouvrir', async ({ page }) => {
  const recus = [];
  await page.route(API, (r) => { recus.push(r.request().postDataJSON()); return r.fulfill({ contentType: 'application/x-ndjson', body: corps(...ETAPES, CONCLUSION) }); });
  await page.goto('/');
  await page.getByRole('link', { name: 'Voir Sentinelle enquêter' }).click();
  await expect(page.locator('#enquete')).toBeInViewport();
  await page.getByRole('button', { name: 'Lancer l’enquête' }).click();
  await expect(page.locator('.eq-etapes li')).toHaveCount(3);
  await page.getByText('Voir le calcul').nth(2).click();
  await expect(page.locator('.eq-table').nth(2)).toContainText('62,1');
  await expect(page.locator('.eq-rendu h3')).toHaveText(CONCLUSION.constat);
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const m = await page.evaluate(controler);
    expect([m.faibles, m.interdits, m.deborde]).toEqual([[], 0, 0]);
    await page.screenshot({ path: path.join(__dirname, 'captures', `sentinelle-${width}.png`), fullPage: true });
  }
  await page.getByRole('link', { name: 'Ouvrir Commercial, 0 à 2 ans' }).click();
  await expect(page).toHaveURL(/commercial-0-2$/);
  await page.getByRole('button', { name: 'Lancer l’enquête' }).click();
  await expect(page.locator('.eq-rendu')).toBeVisible();
  expect(recus).toEqual([{}, { groupe: 'commercial-0-2' }]);
});

test('enquête interrompue ou limite atteinte : message clair, et on peut relancer', async ({ page }) => {
  const suites = [{ body: corps(ETAPES[0], { type: 'erreur', error: 'Sentinelle n’a pas pu finir son enquête.' }) }, { body: corps(ETAPES[0]) }, { status: 429, json: { error: 'Réessayez dans une heure.' } }];
  await page.route(API, (r) => r.fulfill(suites.shift()));
  await page.goto('/groupes');
  for (const [bouton, attendu] of [['Lancer', 'n’a pas pu finir'], ['Relancer', 's’est interrompu'], ['Relancer', 'dans une heure']]) {
    await page.getByRole('button', { name: `${bouton} l’enquête` }).click();
    await expect(page.locator('.eq-attente')).toContainText(attendu);
  }
});

test('avec le fichier d’un visiteur : aucune enquête, rien n’est envoyé', async ({ page }) => {
  await page.goto('/charger');
  await page.getByRole('button', { name: 'Essayer avec l’exemple' }).click();
  await page.getByRole('button', { name: 'Voir mon Cockpit' }).click();
  await page.goto('/groupes');
  await expect(page.getByText('Sentinelle n’enquête que sur la démo.')).toBeVisible();
  await expect(page.getByRole('button', { name: /enquête/ })).toHaveCount(0);
});

test('Compass : un poste, un souhait, puis des pistes ; un autre choix efface la réponse', async ({ page }) => {
  const recus = [];
  const PISTE = { cle: 'a', titre: 'Chargé d’affaires, niveau 2', service: 'Commercial', pourquoi: 'Le métier est proche.', a_preparer: 'Suivre un collègue.', question: 'Qu’est-ce qui vous attire ?' };
  await page.route('**/api/v2/orienter', (r) => { recus.push(r.request().postDataJSON()); return r.fulfill({ body: corps(ETAPES[0], { type: 'conclusion', resume: 'Deux pistes tiennent.', limite: 'Rien sur les envies.', pistes: [PISTE, { ...PISTE, cle: 'b', titre: 'Délégué médical, niveau 2', service: 'R&D' }] }) }); });
  await page.goto('/');
  await page.getByRole('link', { name: 'Voir Compass chercher' }).click();
  await expect(page.locator('#compass')).toBeInViewport();
  await page.getByRole('combobox', { name: 'Poste actuel' }).selectOption('commercial-sales-representative-1');
  await page.getByRole('combobox', { name: 'Son souhait' }).selectOption('metier');
  await page.getByRole('button', { name: 'Chercher des pistes' }).click();
  await expect(page.locator('.eq-piste')).toHaveCount(2);
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const m = await page.evaluate(controler);
    expect([m.faibles, m.interdits, m.deborde]).toEqual([[], 0, 0]);
    await page.screenshot({ path: path.join(__dirname, 'captures', `compass-${width}.png`), fullPage: true });
  }
  await page.getByRole('combobox', { name: 'Son souhait' }).selectOption('service');
  await expect(page.locator('.eq-piste')).toHaveCount(0);
  expect(recus).toEqual([{ poste: 'commercial-sales-representative-1', souhait: 'metier' }]);
});
