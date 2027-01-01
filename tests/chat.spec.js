// Ask Stance, présent sur toutes les pages. Le serveur de test n'a pas de clé Claude : ses réponses sont
// simulées dans la page. Le tableau de bord et les documents, eux, viennent du vrai serveur.
const { test, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const { controler } = require('./outils');

const CAPTURES = path.join(__dirname, 'captures');
fs.mkdirSync(CAPTURES, { recursive: true });
const API = '**/api/v2/demander';
const ETAPE = { type: 'etape', intention: 'Je compare les services.', groupe: 'Toute l’entreprise', action: 'Pourcentage de départs', colonnes: ['Service', 'Départs'], lignes: [['Commercial', '20,6 %'], ['RH', '19,0 %'], ['R&D', '13,8 %']] };
const REPONSE = { type: 'conclusion', reponse: 'L’équipe commerciale a le taux de départ le plus élevé, 20,6 %.', complement: 'La R&D compte le plus de départs, 133.', prudence: 'Un écart observé n’est pas une cause prouvée.', sources: [], tableau: null };
const REGLE = { ...REPONSE, reponse: 'Il peut demander une pause de 3 mois.', sources: [{ cle: 'deplacements-3', document: 'Accord sur les déplacements', article: 'Article 3. Réduire ses déplacements' }] };
const POINT = { ...REPONSE, reponse: 'Votre tableau de bord est prêt.', tableau: { groupe: { service: ['Commercial'] }, graphiques: ['anciennete', 'heures_supplementaires', 'poste', 'deplacements'], titre: 'Les départs dans l’équipe commerciale' } };
const flux = (...lignes) => ({ contentType: 'application/x-ndjson', body: lignes.map((l) => `${JSON.stringify(l)}\n`).join('') });
const fenetre = (page) => page.getByRole('dialog', { name: 'Ask Stance' });
const ouvrir = (page) => page.getByRole('button', { name: 'Ask Stance' }).click();
const champ = (page) => page.getByLabel('Votre question');
const barre = (page, nom) => page.locator('.tb-barres button').filter({ has: page.locator('.tb-nom', { hasText: nom }) });
const SUGGESTION = /Quelle équipe/;

test('conversation : attente, réponse, travail visible, question de suite', async ({ page }) => {
  const recues = [];
  let repondre;
  await page.route(API, async (r) => {
    recues.push(r.request().postDataJSON());
    await new Promise((f) => { repondre = f; });
    await r.fulfill(flux(ETAPE, REPONSE));
  });
  await page.goto('/dashboard');
  await expect(fenetre(page)).toHaveCount(0);
  await ouvrir(page);
  await expect(champ(page)).toBeFocused();
  await champ(page).press('Enter');
  expect(recues).toEqual([]);
  await champ(page).fill('Qui part le plus ?');
  await champ(page).press('Enter');
  await expect(page.getByText('Ask Stance réfléchit…')).toBeVisible();
  await champ(page).fill('Et en R&D ?');
  await champ(page).press('Enter');
  await expect(page.locator('.ch-question')).toHaveCount(1);
  repondre();
  await expect(page.locator('.ch-principale')).toHaveText(/20,6.%/);
  await page.getByText('Voir comment j’ai trouvé').click();
  await expect(page.locator('.ch-fil tbody tr').first()).toHaveText(/Commercial20,6.%/);
  await champ(page).press('Enter');
  await expect.poll(() => recues.length).toBe(2);
  repondre();
  await expect(page.locator('.ch-principale')).toHaveCount(2);
  expect(recues).toEqual([
    { question: 'Qui part le plus ?', echanges: [], tableau: null },
    { question: 'Et en R&D ?', echanges: [{ question: 'Qui part le plus ?', reponse: REPONSE.reponse }], tableau: null },
  ]);
});

test('la conversation suit le visiteur : Cockpit, groupes, un groupe', async ({ page }) => {
  await page.route(API, (r) => r.fulfill(flux(ETAPE, REPONSE)));
  await page.goto('/demander');
  await expect(page).toHaveURL(/\/dashboard#demander$/);
  await page.getByRole('button', { name: SUGGESTION }).click();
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

test('« Télécharger la synthèse » ouvre le tableau de bord, qui s’exporte', async ({ page }) => {
  let envois = 0;
  await page.route(API, (r) => { envois++; return r.abort(); });
  await page.addInitScript(() => { window.print = () => { window.imprime = document.title; }; });
  await page.goto('/dashboard');
  const bouton = page.getByRole('button', { name: 'Télécharger la synthèse' });
  await bouton.click();
  await expect(page.getByRole('heading', { name: 'La synthèse de l’entreprise' })).toBeVisible();
  await expect(page.locator('.tb-graphique')).toHaveCount(4);
  await expect(page.locator('.tb-resume')).toContainText(/237 départs sur 1.470 salariés, soit 16,1.%/);
  await expect(page.locator('.tb-parti')).toHaveCount(16);
  await page.getByRole('button', { name: 'Exporter en PDF' }).click();
  expect(await page.evaluate(() => window.imprime)).toBe('Tableau de bord Stance');
  const brut = (await page.pdf({ preferCSSPageSize: true, path: path.join(CAPTURES, 'synthese.pdf') })).toString('latin1');
  expect(brut.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  // La page derrière est hors d'atteinte, puis revient. Le bouton marche une deuxième fois.
  expect(await page.locator('main').evaluate((e) => e.hasAttribute('inert'))).toBe(true);
  await page.getByRole('button', { name: 'Fermer' }).click();
  expect(await page.locator('main').evaluate((e) => e.hasAttribute('inert'))).toBe(false);
  await bouton.click();
  await expect(page.locator('.tb-graphique')).toHaveCount(4);
  expect(envois).toBe(0);
});

test('tableau de bord : un clic filtre tout, et la conversation suit', async ({ page }) => {
  await page.route(API, (r) => r.fulfill(flux(ETAPE, POINT)));
  await page.goto('/groupes');
  await ouvrir(page);
  await page.getByRole('button', { name: /Fais-moi un point/ }).click();
  await expect(page.getByRole('heading', { name: 'Les départs dans l’équipe commerciale' })).toBeVisible();
  await expect(page.locator('.ch-note')).toHaveCount(0);
  await barre(page, '0 à 2 ans').click();
  await expect(page.locator('.tb-tete h2')).toHaveText('Commercial, 0 à 2 ans');
  await expect(page.locator('.tb-resume')).toContainText(/36 départs sur 103 salariés, soit 35,0.%/);
  await expect(barre(page, 'Avec heures')).toContainText(/18 sur 29.*62,1.%/);
  await expect(page.locator('.ch-note')).toContainText(/L’écart le plus net concerne les heures supplémentaires/);
  await expect(barre(page, '0 à 2 ans')).toHaveAttribute('aria-pressed', 'true');
  // Les managers sont 7 : ils sont réunis aux chargés d'affaires, jamais montrés seuls.
  await expect(barre(page, 'manager')).toContainText('Chargé d’affaires ou manager15 sur 55');
  await page.getByRole('button', { name: 'Nombre', exact: true }).click();
  await expect(barre(page, 'Avec heures').locator('b')).toHaveText('18');
  await page.getByRole('button', { name: 'Retirer le filtre 0 à 2 ans' }).click();
  await expect(page.locator('.tb-tete h2')).toHaveText('Commercial');
  await page.getByRole('button', { name: 'Retirer le graphique Poste' }).click();
  await expect(page.locator('.tb-graphique')).toHaveCount(3);
  await page.getByRole('button', { name: 'Réduire' }).click();
  await expect(page.locator('.tb')).toHaveCount(0);
  await expect(champ(page)).toBeVisible();
  await page.getByRole('button', { name: 'Agrandir' }).click();
  await expect(page.locator('.tb-graphique')).toHaveCount(3);
});

test('une règle : le document s’ouvre sur l’extrait cité', async ({ page }) => {
  await page.route(API, (r) => r.fulfill(flux(ETAPE, REGLE)));
  await page.goto('/echange');
  await ouvrir(page);
  await page.getByRole('button', { name: /moins voyager/ }).click();
  await page.getByRole('button', { name: 'Accord sur les déplacements, article 3' }).click();
  await expect(page.locator('.dc-extrait')).toContainText('une pause de 3 mois');
  await expect(page.locator('.dc')).toContainText('Document fictif');
  await page.getByRole('button', { name: 'Fermer le document' }).click();
  await expect(page.locator('.dc')).toHaveCount(0);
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
  await page.route(API, (r) => { envois++; return r.fulfill(flux(REPONSE)); });
  await page.goto('/charger');
  await page.getByRole('button', { name: 'Essayer avec l’exemple' }).click();
  await page.getByRole('button', { name: 'Voir mon Cockpit' }).click();
  await expect(page.locator('.ck-bandeau')).toBeVisible();
  // La synthèse du fichier s'imprime depuis le Cockpit : Ask Stance n'y a pas accès.
  await page.evaluate(() => { window.print = () => { window.imprime = true; }; });
  await page.getByRole('button', { name: 'Télécharger la synthèse' }).click();
  expect(await page.evaluate(() => window.imprime)).toBe(true);
  await ouvrir(page);
  await expect(fenetre(page)).toContainText('Je ne peux pas lire votre fichier.');
  await expect(champ(page)).toHaveCount(0);
  await fenetre(page).getByRole('button', { name: 'Revenir à la démo' }).click();
  await expect(page.locator('.ck-bandeau')).toHaveCount(0);
  await expect(champ(page)).toBeVisible();
  expect(envois).toBe(0);
});

test('limite atteinte, panne de l’agent et coupure : le message reste dans le fil', async ({ page }) => {
  const suites = [
    { status: 429, json: { error: 'Vous avez beaucoup fait travailler les agents. Réessayez dans une heure.' } },
    flux(ETAPE, { type: 'erreur', error: 'Ask Stance n’a pas pu finir son travail.' }),
    null,
  ];
  await page.route(API, (r) => { const s = suites.shift(); return s ? r.fulfill(s) : r.abort(); });
  await page.goto('/dashboard');
  await ouvrir(page);
  for (const attendu of [/Réessayez dans une heure/, /pas pu finir/, /Vérifiez votre connexion/]) {
    await champ(page).fill('Une question ?');
    await page.getByRole('button', { name: 'Envoyer' }).click();
    await expect(page.locator('.ch-fil').getByText(attendu)).toBeVisible();
  }
});

for (const [width, height] of [[360, 700], [390, 844], [768, 900], [1280, 900]]) {
  test(`${width} px : contrastes, débordement et capture`, async ({ page }) => {
    await page.route(API, (r) => r.fulfill(flux(ETAPE, POINT)));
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
    await page.getByRole('button', { name: /Fais-moi un point/ }).click();
    await expect(page.locator('.tb-graphique')).toHaveCount(4);
    await verifier();
    await page.screenshot({ path: path.join(CAPTURES, `chat-${width}.png`) });
    await barre(page, '0 à 2 ans').click();
    await expect(page.locator('.tb-tete h2')).toHaveText('Commercial, 0 à 2 ans');
    await verifier();
    await page.locator('.ch-panneau, .ch-corps').evaluateAll((l) => l.forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) throw new Error('débordement'); }));
    await page.getByRole('button', { name: 'Réduire' }).click();
    await page.getByText('Voir comment j’ai trouvé').click();
    await verifier();
  });
}
