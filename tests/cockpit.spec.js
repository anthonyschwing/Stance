// Le Cockpit (/dashboard) : un rapport complet, ses filtres, ses états, le clavier et l'impression.
const { test, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const { controler } = require('./outils');

const CAPTURES = path.join(__dirname, 'captures');
fs.mkdirSync(CAPTURES, { recursive: true });

const API = '**/api/v2/rapport*';
const ouvrir = async (page) => {
  await page.goto('/dashboard');
  await expect(page.locator('.rp-cles')).toBeVisible();
};
const texte = async (page) => (await page.locator('body').innerText()).replace(/[\u00a0\u202f]/g, ' ');
const bloc = (page, nom) => page.getByRole('region', { name: nom });
const chiffres = (page) => page.locator('.rp-cles dt + dd');
const detailler = (page) => page.getByRole('button', { name: 'Voir le détail' }).click();
const h1 = (page) => page.getByRole('heading', { level: 1 });

test('à l’ouverture : un rapport complet, avec les bons chiffres', async ({ page }) => {
  await ouvrir(page);
  await expect(h1(page)).toHaveText('Le service Commercial perd un salarié sur cinq.');
  await expect(chiffres(page)).toHaveText([/^1.470$/, '237', /^16,1.%$/, 'Commercial, 0 à 2 ans']);
  // L'essentiel d'abord : trois graphiques, le reste à la demande.
  const visibles = page.locator('.rp-bloc h2:visible');
  await expect(visibles).toHaveText(['D’où viennent les départs', 'À quel moment on part', 'Ce qui distingue ceux qui partent']);
  await expect(page.locator('.rp-ecarts li')).toHaveCount(3);
  await detailler(page);
  await expect(visibles).toHaveText(['D’où viennent les départs', 'À quel moment on part', 'Ce qui distingue ceux qui partent', 'Service et ancienneté croisés', 'Départs par poste', 'Selon la note']);
  const t = await texte(page);
  for (const attendu of ['20,6 %', '29,8 %', '35,0 %', '39,8 %', '30,5 % contre 10,4 %', 'Trop peu', 'Rien sous 20 personnes', 'pas une cause prouvée', 'il ne note et ne désigne personne']) expect(t).toContain(attendu);
  for (const absent of ['risque', 'score', 'Salarié n°', 'NaN', 'undefined']) expect(t).not.toContain(absent);
  await expect(page.getByRole('navigation').getByRole('link')).toHaveText(['Cockpit', 'Groupes', 'Échange', 'Mes données']);
});

test('deux clics : du constat à la piste, puis retour', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Voir ce groupe' }).click();
  await expect(h1(page)).toHaveText(/^Commercial, 0 à 2 ans.: 35,0.% de départs, contre 16,1.% dans l’entreprise\.$/);
  await expect(chiffres(page)).toHaveText(['103', '36', /35,0/, 'Heures supplémentaires']);
  await expect(page.locator('.rp-phare')).toContainText(/62,1.% de départs, contre 24,3.%/);
  await expect(page.getByLabel('Service', { exact: true })).toHaveValue('Sales');
  // Le graphique filtré garde ses autres barres.
  await expect(bloc(page, 'D’où viennent les départs').getByRole('button', { name: /R&D/ })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('link', { name: 'Comprendre ce groupe' }).click();
  await expect(page).toHaveURL(/\/groupes\/commercial-0-2$/);
  await page.goBack();
  await page.getByRole('button', { name: 'Voir ce groupe' }).click();
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await expect(chiffres(page).first()).toHaveText(/^1.470$/);
});

test('un clic sur une barre filtre, un deuxième enlève le filtre', async ({ page }) => {
  await ouvrir(page);
  await detailler(page);
  const barre = bloc(page, 'Départs par poste').getByRole('button', { name: /Chercheur/ });
  await barre.click();
  await expect(chiffres(page).first()).toHaveText('292');
  await expect(barre).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Poste', { exact: true })).toHaveValue('Research Scientist');
  // Une valeur qui donnerait un groupe trop petit ne peut pas être choisie.
  await expect(page.getByLabel('Service', { exact: true }).locator('option[value="Sales"]')).toBeDisabled();
  await barre.click();
  await expect(chiffres(page).first()).toHaveText(/^1.470$/);
  await page.getByLabel('Heures sup.').selectOption({ label: 'Avec' });
  await expect(h1(page)).toHaveText(/^Avec heures supplémentaires.: 30,5/);
  await page.getByLabel('Note affichée').selectOption({ label: 'Équilibre de vie' });
  await expect(bloc(page, 'Selon la note')).toContainText('quand la note est basse');
});

test('l’anneau et la courbe filtrent aussi', async ({ page }) => {
  await ouvrir(page);
  const origine = bloc(page, 'D’où viennent les départs');
  await expect(origine).toContainText('R&D a le plus de départs, Commercial le taux le plus haut.');
  await expect(origine.locator('circle')).toHaveCount(3);
  await origine.getByRole('button', { name: /R&D/ }).click();
  await expect(chiffres(page).first()).toHaveText('961');
  await expect(origine.locator('.rp-rond')).toContainText('133');
  const moment = bloc(page, 'À quel moment on part');
  await moment.getByRole('button', { name: /0 à 2 ans/ }).click();
  await expect(chiffres(page).first()).toHaveText('226');
  await expect(moment.getByRole('button', { name: /0 à 2 ans/ })).toHaveAttribute('aria-pressed', 'true');
});

test('la bulle donne le détail à la souris et au clavier', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1500 });
  await ouvrir(page);
  await detailler(page);
  await bloc(page, 'Départs par poste').getByRole('button', { name: /Technicien/ }).hover();
  const bulle = page.locator('.rp-bulle');
  await expect(bulle).toHaveClass(/rp-vue/);
  await expect(bulle).toContainText(/23,9.% de départs, 62 sur 259/);
  await expect(bulle).toContainText('points de plus que l’entreprise');
  await page.mouse.move(2, 2);
  await expect(bulle).not.toHaveClass(/rp-vue/);
  await page.getByRole('button', { name: 'Voir ce groupe' }).focus();
  await page.keyboard.press('Tab');
  await expect(bulle).toContainText('Commercial');
  await page.keyboard.press('Escape');
  await expect(bulle).not.toHaveClass(/rp-vue/);
});

test.describe('mouvements', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('la barre glisse vers sa nouvelle taille, et les chiffres finissent justes', async ({ page }) => {
    await ouvrir(page);
    await detailler(page);
    const barre = bloc(page, 'Selon la note').locator('.rp-barre').nth(2);
    await expect.poll(() => barre.evaluate((e) => e.getAnimations().length)).toBe(0);
    await page.getByRole('button', { name: 'Voir ce groupe' }).click();
    await expect.poll(() => barre.evaluate((e) => e.getAnimations().length), { intervals: [10] }).toBeGreaterThan(0);
    await expect(chiffres(page)).toHaveText(['103', '36', /35,0/, 'Heures supplémentaires']);
  });
});

test('aucun chiffre écrit en dur : la page suit les données reçues', async ({ page }) => {
  await page.route(API, async (route) => {
    const d = await (await route.fetch()).json();
    const faux = (c, i) => Object.assign(c, { effectif: 900 + i, departs: 300 + i, part: 7 + i });
    d.groupeMinimum = 99;
    Object.assign(d.entreprise, { effectif: 4321, departs: 700, part: 7.7 });
    d.groupe = d.entreprise;
    d.decoupages.service.forEach(faux);
    d.decoupages.service[1].part = 33.4;
    d.decoupages.poste.forEach(faux);
    d.decoupages.anciennete.forEach(faux);
    Object.values(d.notes).forEach((n) => n.forEach(faux));
    d.carte.forEach((l) => l.cases.forEach(faux));
    d.courbe.forEach(faux);
    d.ecarts.forEach((e, i) => { faux(e.avec, 40 + i); faux(e.sans, i); });
    faux(d.premier, 50);
    await route.fulfill({ json: d });
  });
  await ouvrir(page);
  await detailler(page);
  await expect(h1(page)).toHaveText('Le service RH perd un salarié sur trois.');
  await expect(chiffres(page).nth(2)).toHaveText(/7,7/);
  const t = await texte(page);
  for (const ancien of ['16,1', '1 233', '237', '446', '961', '35,0', '30,5', 'sous 20']) expect(t).not.toContain(ancien);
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
  await expect(page.locator('.rp-cles')).toHaveCount(0);
  repondre();
  await expect(page.getByRole('status')).toContainText('Les chiffres ne sont pas disponibles.');
  expect(await page.locator('main').innerText()).not.toMatch(/\d/);
  panne = false;
  await page.getByRole('button', { name: 'Réessayer' }).focus();
  await page.keyboard.press('Enter');
  await expect(h1(page)).toBeFocused();
  repondre();
  await expect(page.locator('.rp-cles')).toBeVisible();
  // Une panne après un clic : le rapport reste, et le clic peut être rejoué.
  await page.unroute(API);
  await page.route(API, (r) => r.fulfill({ status: 503, json: {} }));
  await page.getByRole('button', { name: 'Voir ce groupe' }).click();
  await expect(page.getByRole('alert')).toContainText('Le serveur n’a pas répondu.');
  await expect(chiffres(page).first()).toHaveText(/^1.470$/);
  await page.unroute(API);
  await page.getByRole('button', { name: 'Réessayer' }).click();
  await expect(chiffres(page).first()).toHaveText('103');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('clavier : ordre logique, repère visible, le focus reste après un filtre', async ({ page }) => {
  await ouvrir(page);
  const vus = [];
  for (let i = 0; i < 13; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => {
      const e = document.activeElement;
      return { nom: e.getAttribute('aria-label') || (e.labels?.[0]?.firstChild ?? e).textContent.trim(), trait: getComputedStyle(e).outlineStyle };
    });
    expect(f.trait, f.nom).toBe('solid');
    vus.push(f.nom);
  }
  expect(vus.slice(0, 12)).toEqual(['Aller au contenu', 'Stance, accueil', 'Cockpit', 'Groupes', 'Échange', 'Mes données', 'Télécharger la synthèse', 'Service', 'Poste', 'Ancienneté', 'Heures sup.', 'Voir ce groupe']);
  await page.keyboard.press('Enter');
  await expect(h1(page)).toHaveText(/^Commercial/);
  await expect(bloc(page, 'D’où viennent les départs').getByRole('button', { name: /Commercial/ })).toBeFocused();
});

test('Cockpit imprimé : une seule feuille A4', async ({ page }) => {
  await ouvrir(page);
  const pdf = await page.pdf({ preferCSSPageSize: true, path: path.join(CAPTURES, 'cockpit-synthese.pdf') });
  const brut = pdf.toString('latin1');
  expect(brut.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  const [l, h] = brut.match(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/).slice(1).map(Number);
  expect([Math.round(l), Math.round(h)]).toEqual([595, 842]);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('button', { name: 'Télécharger la synthèse' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Voir ce groupe' })).toBeHidden();
  await expect(page.getByRole('navigation')).toBeHidden();
});

for (const width of [360, 390, 768, 1024, 1280, 1440]) {
  test(`${width} px : contrastes, débordement et capture`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await ouvrir(page);
    await page.evaluate(() => document.fonts.ready);
    for (const etat of ['entier', 'filtre', 'detail']) {
      const m = await page.evaluate(controler);
      expect(m.vus).toBeGreaterThan(40);
      expect(m.faibles).toEqual([]);
      expect(m.interdits, 'ombre, dégradé ou capitales').toBe(0);
      expect(m.deborde).toBe(0);
      // Aucun nom coupé au milieu d'un mot, aucun libellé sur l'axe de la courbe.
      expect(await page.evaluate(() => {
        const etroits = [...document.querySelectorAll('.rp-anneau .rp-nom')].filter((e) => !e.textContent.includes(' ') && e.getClientRects().length && e.getBoundingClientRect().height > 30);
        const axe = document.querySelector('.rp-trace').getBoundingClientRect().bottom;
        const hauts = [...document.querySelectorAll('.rp-bandes .rp-nom')].filter((e) => e.getBoundingClientRect().top < axe - 1);
        return [...etroits, ...hauts].map((e) => e.textContent);
      })).toEqual([]);
      await page.screenshot({ path: path.join(CAPTURES, `cockpit-${etat}-${width}.png`), fullPage: true });
      if (etat === 'entier') await page.getByRole('button', { name: 'Voir ce groupe' }).click();
      if (etat === 'filtre') await detailler(page);
      await expect(h1(page)).toHaveText(/Commercial/);
    }
  });
}

test('accueil : les deux boutons ouvrent le Cockpit', async ({ page }) => {
  await page.goto('/');
  const boutons = page.getByRole('link', { name: 'Ouvrir le Cockpit' });
  await expect(boutons).toHaveCount(2);
  await boutons.first().click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.locator('.rp-cles')).toBeVisible();
});
