// Charger mes données : tout se passe dans le navigateur, et les écrans affichent le fichier du visiteur.
const { test, expect } = require('@playwright/test');
const path = require('path');
const XLSX = require('xlsx');
const { controler } = require('./outils');
const CAPTURES = path.join(__dirname, 'captures');

const fichier = (name, contenu) => ({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(contenu) });
const lignes = (entete, ligne, n = 60) => [entete, ...Array.from({ length: n }, (_, i) => ligne(i))].join('\n');

test('exemple : colonnes reconnues, puis Cockpit et groupes avec ces chiffres, sans rien envoyer', async ({ page }) => {
  const api = [];
  page.on('request', (r) => { if (r.method() !== 'GET' || r.url().includes('/api/')) api.push(`${r.method()} ${r.url()}`); });
  await page.goto('/charger');
  await page.getByRole('button', { name: 'Essayer avec l’exemple' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vérifiez vos colonnes.');
  await expect(page.getByText('Stance a reconnu 15 données sur 15.')).toBeVisible();
  await page.getByRole('button', { name: 'Voir mon Cockpit' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator('.ck-bandeau')).toContainText('exemple-salaries.csv, 420 salariés');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Le service Boutiques perd un salarié sur trois.');
  await expect(page.locator('.rp-cles')).toContainText('332');
  await expect(page.locator('.rp-carte tbody tr')).toHaveCount(6);
  await expect(page.getByText('IBM')).toHaveCount(0);
  const pdf = await page.pdf({ preferCSSPageSize: true });
  expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  const temps = page.getByRole('region', { name: 'Les départs mois après mois' });
  await expect(temps).toContainText('47 départs sur les 12 derniers mois, contre 41 sur les 12 mois d’avant.');
  await page.getByRole('button', { name: 'Voir le détail' }).click();
  await expect(temps.locator('.rp-sommet')).toHaveCount(24);
  await page.getByRole('button', { name: 'Voir ce groupe' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Boutiques, 0 à 2 ans/);
  await expect(page.locator('[class*="chat"]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Groupes', exact: true }).click();
  await expect(page.locator('.gr-liste a').first()).toContainText('Boutiques');
  await page.locator('.gr-liste a').first().click();
  await expect(page.getByRole('heading', { name: 'Ce qui pèse le plus' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Ce qui pèse le plus' })).toBeVisible();
  expect(api).toEqual([]);

  await page.getByRole('button', { name: 'Revenir à la démo' }).click();
  await expect(page.getByText('Données fictives, IBM HR Analytics')).toBeVisible();
  await expect(page.locator('.rp-cles')).toContainText('1 233');
});

test('Excel : le même exemple en .xlsx donne les mêmes chiffres', async ({ page }) => {
  const { generer } = require('../scripts/exemple-salaries');
  const { lireCsv } = require('../lib/import');
  const classeur = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(classeur, XLSX.utils.aoa_to_sheet(lireCsv(generer())), 'Salariés');
  await page.goto('/charger');
  await page.locator('#fichier').setInputFiles(fichier('effectifs.xlsx', XLSX.write(classeur, { type: 'buffer', bookType: 'xlsx' })));
  await expect(page.getByText('Stance a reconnu 15 données sur 15.')).toBeVisible();
  await page.getByRole('button', { name: 'Voir mon Cockpit' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Le service Boutiques perd un salarié sur trois.');
});

test('fichier abîmé : lu quand même, et chaque adaptation est annoncée', async ({ page }) => {
  const { generer } = require('../scripts/exemple-salaries');
  const { lireCsv } = require('../lib/import');
  const [entete, ...salaries] = lireCsv(generer().trim());
  const notes = ['Satisfaction au travail', 'Équilibre de vie', 'Environnement de travail'].map((n) => entete.indexOf(n));
  const sur5 = salaries.map((l) => l.map((v, i) => (notes.includes(i) && v === '4' ? '5' : v)));
  const classeur = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(classeur, XLSX.utils.aoa_to_sheet([['Notice']]), 'Notice');
  XLSX.utils.book_append_sheet(classeur, XLSX.utils.aoa_to_sheet([['Effectifs 2026'], [], entete, ...sur5, ...sur5.slice(0, 7)]), 'Effectifs');
  await page.goto('/charger');
  await page.locator('#fichier').setInputFiles(fichier('export.xlsx', XLSX.write(classeur, { type: 'buffer', bookType: 'xlsx' })));
  const adapte = page.getByRole('region', { name: 'Ce que Stance a adapté' });
  for (const texte of ['« Effectifs »', '3 colonnes de notes sont sur 5', '1 ligne sautée', '7 lignes en double retirées']) await expect(adapte).toContainText(texte);
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const m = await page.evaluate(controler);
    expect([m.faibles, m.interdits, m.deborde]).toEqual([[], 0, 0]);
  }
  await page.getByRole('button', { name: 'Voir mon Cockpit' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Le service Boutiques perd un salarié sur trois.');
  await expect(page.locator('.rp-cles')).toContainText('332');
});

test('colonne mal nommée : signalée, corrigée à la main, puis les comparaisons absentes sont annoncées', async ({ page }) => {
  await page.goto('/charger');
  await page.locator('#fichier').setInputFiles(fichier('rh.csv', lignes('BU;Nom;Parti;Ancienneté;Heures supplémentaires;Niveau de poste;Déplacements;Années depuis la dernière promotion',
    (i) => `${i % 2 ? 'Vente' : 'Achats'};Dupont${i};${i % 6 ? 'non' : 'oui'};${i % 9};${i % 3 ? 'non' : 'oui'};${1 + (i % 3)};rares;1`)));
  await expect(page.getByText('Il manque une colonne indispensable : Service.')).toBeVisible();
  await page.getByRole('button', { name: 'Voir mon Cockpit' }).click({ force: true });
  await expect(page).toHaveURL(/\/charger$/);
  await page.getByLabel('Service', { exact: true }).selectOption('BU');
  await expect(page.getByText('5 comparaisons sur 8')).toBeVisible();
  await page.getByRole('button', { name: 'Voir mon Cockpit' }).click();
  await expect(page.locator('.ck-bandeau')).toContainText('3 comparaisons impossibles');
  expect(await page.evaluate(() => sessionStorage.getItem('stance-fichier'))).not.toContain('Dupont');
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
    await expect(page.locator('.rp-cles')).toBeVisible();
    await verifier('cockpit');
    await page.goto('/groupes');
    await expect(page.locator('.gr-liste')).toBeVisible();
    await verifier('groupes');
  });
}
