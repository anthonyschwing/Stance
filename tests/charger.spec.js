// Charger mes données : tout se passe dans le navigateur, et les écrans affichent le fichier du visiteur.
const { test, expect } = require('@playwright/test');
const path = require('path');
const XLSX = require('xlsx');
const { controler } = require('./outils');
const CAPTURES = path.join(__dirname, 'captures');

const fichier = (name, contenu) => ({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(contenu) });
const lignes = (entete, ligne, n = 60) => [entete, ...Array.from({ length: n }, (_, i) => ligne(i))].join('\n');

test('exemple : colonnes reconnues, puis Cockpit, liste et fiche avec ces chiffres, sans rien envoyer', async ({ page }) => {
  const api = [];
  page.on('request', (r) => { if (r.method() !== 'GET' || r.url().includes('/api/')) api.push(`${r.method()} ${r.url()}`); });
  await page.goto('/charger');
  await page.getByRole('button', { name: 'Essayer avec l’exemple' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vérifiez vos colonnes.');
  await expect(page.getByText('Stance a reconnu 18 données sur 18.')).toBeVisible();
  await page.getByRole('button', { name: 'Voir mon Cockpit' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator('.ck-bandeau')).toContainText('exemple-salaries.csv, 420 salariés');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Le service Boutiques perd un salarié sur trois.');
  await expect(page.locator('.ck-chiffres')).toContainText('332');
  await expect(page.locator('.ck-suivi tbody tr')).toHaveCount(6);
  await expect(page.getByText('IBM')).toHaveCount(0);
  await expect(page.locator('[class*="chat"]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Voir les salariés' }).click();
  await expect(page.locator('.sl-table tbody tr')).toHaveCount(10);
  await page.locator('.sl-table tbody a').first().click();
  await expect(page.locator('.sl-etoile')).toBeVisible();
  await expect(page.getByText('issues de votre fichier')).toBeVisible();
  await expect(page.getByText('Pour préparer l’échange')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.sl-etoile')).toBeVisible();
  expect(api).toEqual([]);

  await page.getByRole('button', { name: 'Revenir à la démo' }).click();
  await expect(page.getByText('Données fictives, IBM HR Analytics')).toBeVisible();
  await expect(page.locator('.ck-chiffres')).toContainText('1 233');
});

test('Excel : le même exemple en .xlsx donne les mêmes chiffres', async ({ page }) => {
  const { generer } = require('../scripts/exemple-salaries');
  const { lireCsv } = require('../lib/import');
  const classeur = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(classeur, XLSX.utils.aoa_to_sheet(lireCsv(generer())), 'Salariés');
  await page.goto('/charger');
  await page.locator('#fichier').setInputFiles(fichier('effectifs.xlsx', XLSX.write(classeur, { type: 'buffer', bookType: 'xlsx' })));
  await expect(page.getByText('Stance a reconnu 18 données sur 18.')).toBeVisible();
  await page.getByRole('button', { name: 'Voir mon Cockpit' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Le service Boutiques perd un salarié sur trois.');
});

test('colonne mal nommée : signalée, corrigée à la main, puis le score partiel est annoncé', async ({ page }) => {
  await page.goto('/charger');
  await page.locator('#fichier').setInputFiles(fichier('rh.csv', lignes('BU;Nom;Parti;Ancienneté;Heures supplémentaires;Niveau de poste;Déplacements;Années depuis la dernière promotion',
    (i) => `${i % 2 ? 'Vente' : 'Achats'};Dupont${i};${i % 6 ? 'non' : 'oui'};${i % 9};${i % 3 ? 'non' : 'oui'};${1 + (i % 3)};rares;1`)));
  await expect(page.getByText('Il manque une colonne indispensable : Service.')).toBeVisible();
  await page.getByRole('button', { name: 'Voir mon Cockpit' }).click({ force: true });
  await expect(page).toHaveURL(/\/charger$/);
  await page.getByLabel('Service', { exact: true }).selectOption('BU');
  await expect(page.getByText('il s’arrête à 55')).toBeVisible();
  await page.getByRole('button', { name: 'Voir mon Cockpit' }).click();
  await expect(page.locator('.ck-bandeau')).toContainText('Il manque 5 critères');
  expect(await page.evaluate(() => sessionStorage.getItem('stance-fichier'))).not.toContain('Dupont');
  await page.goto('/salaries?seuil=25');
  await page.locator('.sl-table tbody a').first().click();
  await expect(page.getByText('Pourquoi ce score')).toBeVisible();
  await expect(page.locator('.sl-etoile')).toHaveCount(0);
});

test('fichiers refusés : un message clair, et on peut recommencer', async ({ page }) => {
  await page.goto('/charger');
  const essais = [['vide.csv', '', 'Ce fichier est vide.'], ['court.csv', 'a;b\n1;2', 'au moins 20 salariés'], ['photo.png', 'x', 'Stance lit les fichiers Excel'], ['faux.xlsx', 'PK\u0003\u0004abîmé', 'ne s’ouvre pas']];
  for (const [nom, contenu, message] of essais) {
    await page.locator('#fichier').setInputFiles(fichier(nom, contenu));
    await expect(page.getByRole('alert')).toContainText(message);
  }
  await page.getByRole('button', { name: 'Essayer avec l’exemple' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vérifiez vos colonnes.');
});

for (const width of [360, 768, 1280]) {
  test(`${width} px : contrastes et débordement`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/charger');
    const verifier = async (nom) => {
      const m = await page.evaluate(controler);
      expect(m.faibles, nom).toEqual([]);
      expect(m.interdits, nom).toBe(0);
      expect(m.deborde, nom).toBe(0);
      await page.screenshot({ path: path.join(CAPTURES, `charger-${nom}-${width}.png`), fullPage: true });
    };
    await verifier('depot');
    await page.getByRole('button', { name: 'Essayer avec l’exemple' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vérifiez vos colonnes.');
    await page.getByLabel('Équilibre de vie').selectOption('Service');
    await page.getByLabel('Expérience totale').selectOption('');
    await verifier('colonnes');
    await page.getByRole('button', { name: 'Voir mon Cockpit' }).click();
    await expect(page.locator('.ck-chiffres')).toBeVisible();
    await verifier('cockpit');
    await page.goto('/salaries');
    await expect(page.locator('.sl-table')).toBeVisible();
    await verifier('salaries');
  });
}
