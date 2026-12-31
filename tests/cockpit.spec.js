// Le Cockpit (/dashboard) : chiffres de l'API, états, clavier, contrastes et impression.
const { test, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const { controler } = require('./outils');

const CAPTURES = path.join(__dirname, 'captures');
fs.mkdirSync(CAPTURES, { recursive: true });

const API = '**/api/v2/cockpit';
const ouvrir = async (page) => {
  await page.goto('/dashboard');
  await expect(page.locator('.ck-chiffres')).toBeVisible();
};
const texte = async (page) => (await page.locator('body').innerText()).replace(/[\u00a0\u202f]/g, ' ');

test('chiffres et textes de la maquette', async ({ page }) => {
  await ouvrir(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Le service Commercial perd un salarié sur cinq.');
  const t = await texte(page);
  for (const attendu of ['16,1 %', '1 233', '35,0 %', '17,4 %', '4,5 %', 'Trop peu', 'Un écart observé n’est pas une cause prouvée.', 'Stance compte des départs, il ne note et ne désigne personne.', 'moins de 20 personnes']) expect(t).toContain(attendu);
  await expect(page.locator('.ck-facteur h3')).toHaveText(['Heures supplémentaires', 'Deux ans d’ancienneté ou moins', 'Premier niveau de poste', 'Équilibre de vie jugé mauvais']);
  await expect(page.locator('tbody tr')).toHaveText([/^Commercial4469220,6/, /^RH631219,0/, /^R&D96113313,8/]);
  for (const absent of ['réservé à l’équipe RH', 'risque', 'score', 'Salarié n°']) expect(t).not.toContain(absent);
  await expect(page.getByRole('navigation').getByRole('link')).toHaveText(['Cockpit', 'Groupes', 'Échange', 'Mes données']);
});

test('aucun chiffre écrit en dur : la page suit les données reçues', async ({ page }) => {
  await page.route(API, async (route) => {
    const res = await route.fetch();
    const d = await res.json();
    d.partDeparts = 7.7;
    d.presents = 4321;
    d.departs = 700;
    d.groupes = { nombre: 12, auDessus: 701 };
    d.services[1].partDeparts = 33.4;
    d.services.forEach((s, i) => Object.assign(s, { effectif: 910 + i, departs: 920 + i }));
    d.carte.groupeMinimum = 99;
    d.carte.services.forEach((s) => { s.cases = [1.1, 1.1, 1.1, null]; });
    d.facteurs.forEach((f, i) => { f.ecart = i; f.avec.partDeparts = 40 + i; f.sans.partDeparts = 40; });
    await route.fulfill({ json: d });
  });
  await ouvrir(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Le service RH perd un salarié sur trois.');
  await expect(page.locator('.ck-facteur h3').first()).toHaveText(/./);
  await expect(page.locator('.ck-chiffres dd')).toHaveText([/7,7/, /4.321/, '700', '701']);
  const t = await texte(page);
  for (const ancien of ['16,1', '1 233', '237', '446', '961', '35,0', '30,5', 'moins de 20']) expect(t).not.toContain(ancien);
});

test('chargement, erreur, puis nouvel essai au clavier', async ({ page }) => {
  let repondre;
  let panne = true;
  await page.route(API, async (route) => {
    await new Promise((r) => { repondre = r; });
    return panne ? route.fulfill({ status: 503, json: {} }) : route.continue();
  });
  await page.goto('/dashboard');
  await expect(page.getByRole('status')).toContainText('Chargement des chiffres…');
  await expect(page.locator('.ck-chiffres')).toHaveCount(0);
  repondre();
  await expect(page.getByRole('status')).toContainText('Les chiffres ne sont pas disponibles.');
  expect(await page.locator('main').innerText()).not.toMatch(/\d/);
  panne = false;
  await page.getByRole('button', { name: 'Réessayer' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('Chargement des chiffres…');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  repondre();
  await expect(page.locator('.ck-chiffres')).toBeVisible();
});

test('clavier : ordre logique et repère visible', async ({ page }) => {
  await ouvrir(page);
  const vus = [];
  for (let i = 0; i < 11; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => {
      const e = document.activeElement;
      return { nom: e.getAttribute('aria-label') || e.textContent.trim(), trait: getComputedStyle(e).outlineStyle };
    });
    expect(f.trait, f.nom).toBe('solid');
    vus.push(f.nom);
  }
  expect(vus).toEqual(['Aller au contenu', 'Stance, accueil', 'Cockpit', 'Groupes', 'Échange', 'Mes données', 'Voir les groupes', 'Télécharger la synthèse', 'Confiance', 'Mentions légales', 'Ask Stance']);
});

test('« Télécharger la synthèse » ouvre l’impression', async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { window.imprime = true; }; });
  await ouvrir(page);
  await page.getByRole('button', { name: 'Télécharger la synthèse' }).click();
  expect(await page.evaluate(() => window.imprime)).toBe(true);
});

test('synthèse : une seule feuille A4', async ({ page }) => {
  await ouvrir(page);
  const pdf = await page.pdf({ preferCSSPageSize: true, path: path.join(CAPTURES, 'cockpit-synthese.pdf') });
  const brut = pdf.toString('latin1');
  expect(brut.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  const [l, h] = brut.match(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/).slice(1).map(Number);
  expect([Math.round(l), Math.round(h)]).toEqual([595, 842]);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('button', { name: 'Télécharger la synthèse' })).toBeHidden();
  await expect(page.getByRole('link', { name: 'Voir les groupes' })).toBeHidden();
  await expect(page.getByRole('navigation')).toBeHidden();
});

for (const width of [390, 1280]) {
  test(`${width} px : contrastes, débordement et capture`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await ouvrir(page);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(controler);
    expect(m.vus).toBeGreaterThan(50);
    expect(m.faibles).toEqual([]);
    expect(m.interdits, 'ombre, dégradé ou capitales').toBe(0);
    expect(m.deborde).toBe(0);
    await page.screenshot({ path: path.join(CAPTURES, `cockpit-${width}.png`), fullPage: true });
  });
}

test('accueil : les deux boutons ouvrent le Cockpit', async ({ page }) => {
  await page.goto('/');
  const boutons = page.getByRole('link', { name: 'Ouvrir le Cockpit' });
  await expect(boutons).toHaveCount(2);
  await boutons.first().click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator('.ck-chiffres')).toBeVisible();
});
