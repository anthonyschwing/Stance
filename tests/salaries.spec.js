// Liste (/salaries) et fiche (/salaries/:numero). Le serveur de test n'a pas de clé
// Airtable : les textes des agents sont simulés dans la page.
const { test, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const { controler } = require('./outils');

const CAPTURES = path.join(__dirname, 'captures');
fs.mkdirSync(CAPTURES, { recursive: true });

const h1 = (page) => page.getByRole('heading', { level: 1 });
const lignes = (page) => page.locator('.sl-table tbody tr');
const numeros = async (page) => (await page.locator('.sl-numero').allInnerTexts()).map((t) => +t.replace(/\D/g, ''));
const regler = (page, valeur) => page.getByLabel(/À partir d’un score/).fill(String(valeur));
const aire = (page) => page.locator('.sl-aire').getAttribute('points');
const texte = async (page) => (await page.locator('body').innerText()).replace(/[\u00a0\u202f]/g, ' ');

test.describe('liste', () => {
  test('départ à 40, dix salariés, puis dix de plus', async ({ page }) => {
    await page.goto('/salaries');
    await expect(h1(page)).toHaveText('114 salariés à regarder de plus près.');
    expect(await numeros(page)).toEqual([1242, 1704, 875, 1646, 2021, 493, 1131, 1837, 1961, 1402]);
    await expect(lignes(page).first()).toHaveText(/n°.1242Directeur de rechercheR&D1.anHeures supplémentaires64 Critique/);
    await expect(page.getByText('10 sur 114')).toBeVisible();
    await page.getByRole('button', { name: 'Afficher les suivants' }).focus();
    await page.keyboard.press('Enter');
    await expect(lignes(page)).toHaveCount(20);
    await expect(lignes(page).nth(10).getByRole('link')).toBeFocused();
    await expect(page.getByText('20 sur 114')).toBeVisible();
    const t = await texte(page);
    for (const absent of ['confiance', 'archétype']) expect(t).not.toContain(absent);
  });

  test('curseur : titre, barres, liste et adresse', async ({ page }) => {
    await page.goto('/salaries');
    const penchees = () => page.locator('.sl-barres .ac-barre-penchee').count();
    let avant = Infinity;
    for (const [seuil, n] of [[25, 479], [30, 327], [35, 193], [45, 63], [50, 26], [55, 11], [60, 2]]) {
      await regler(page, seuil);
      await expect(h1(page)).toHaveText(`${n} salariés à regarder de plus près.`);
      await expect(page.getByText(`À partir d’un score de ${seuil}`)).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`seuil=${seuil}$`));
      const p = await penchees();
      expect(p).toBeLessThanOrEqual(avant);
      avant = p;
    }
    await expect(lignes(page)).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Afficher les suivants' })).toHaveCount(0);
    await page.getByLabel(/À partir d’un score/).press('ArrowLeft');
    await expect(h1(page)).toHaveText('11 salariés à regarder de plus près.');
  });

  test('filtres, singulier, aucun résultat et recherche hors sélection', async ({ page }) => {
    await page.goto('/salaries');
    await page.getByLabel('Service').selectOption('RH');
    await expect(h1(page)).toHaveText('6 salariés à regarder de plus près.');
    await page.getByLabel('Service').selectOption('');
    await page.getByLabel('Raison principale').selectOption({ label: 'Heures supplémentaires' });
    await expect(h1(page)).toHaveText('75 salariés à regarder de plus près.');
    await page.getByLabel('Raison principale').selectOption('');
    await page.getByRole('combobox', { name: 'Ancienneté', exact: true }).selectOption({ label: '11 ans et plus' });
    for (const t of await page.locator('.sl-anciennete').allInnerTexts()) expect(parseInt(t, 10)).toBeGreaterThanOrEqual(11);
    await page.getByRole('combobox', { name: 'Ancienneté', exact: true }).selectOption('');
    await page.getByLabel('Numéro').fill('1242');
    await expect(h1(page)).toHaveText('1 salarié à regarder de plus près.');
    await page.getByLabel('Numéro').fill('103');
    await expect(h1(page)).toHaveText('Aucun salarié à regarder de plus près.');
    await expect(page.getByText(/103 est présent, mais hors du score/)).toBeVisible();
    await page.getByLabel('Numéro').fill('1');
    await expect(page.getByText(/Aucun salarié présent ne porte le n°.1\./)).toBeVisible();
    await page.getByLabel('Numéro').fill('103');
    await page.getByRole('link', { name: 'Ouvrir sa fiche' }).click();
    await expect(h1(page)).toHaveText(/Salarié n°.103/);
  });

  test('filtres et position retrouvés au retour d’une fiche', async ({ page }) => {
    await page.goto('/salaries');
    await regler(page, 35);
    await page.getByLabel('Service').selectOption('Commercial');
    await page.getByRole('button', { name: 'Afficher les suivants' }).click();
    const avant = await numeros(page);
    expect(avant).toHaveLength(20);
    await lignes(page).nth(17).getByRole('link').scrollIntoViewIfNeeded();
    const y = await page.evaluate(() => window.scrollY);
    expect(y).toBeGreaterThan(100);
    await lignes(page).nth(17).getByRole('link').click();
    await expect(h1(page)).toHaveText(new RegExp(`Salarié n°.${avant[17]}$`));
    await expect(h1(page)).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.goBack();
    expect(await numeros(page)).toEqual(avant);
    await expect.poll(async () => Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(5);
    await expect(page.getByLabel('Service')).toHaveValue('Commercial');
    // Même résultat par le lien, et en rouvrant l'adresse.
    await lignes(page).nth(3).getByRole('link').click();
    await page.getByRole('link', { name: 'Retour aux salariés' }).click();
    expect(await numeros(page)).toEqual(avant);
    await page.reload();
    await expect(lignes(page)).toHaveCount(20);
    expect(await numeros(page)).toEqual(avant);
  });

  test('adresse abîmée : réglages de départ', async ({ page }) => {
    await page.goto('/salaries?seuil=41&service=Inconnu&raison=x&anciennete=y&lignes=3');
    await expect(h1(page)).toHaveText('114 salariés à regarder de plus près.');
  });
});

test.describe('fiche', () => {
  test('n° 1242 : textes et valeurs de la maquette', async ({ page }) => {
    await page.goto('/salaries/1242');
    await expect(h1(page)).toHaveText(/Salarié n°.1242/);
    const t = await texte(page);
    for (const attendu of [
      'Directeur de recherche, service R&D, 1 an d’ancienneté.', 'Risque critique',
      'À aborder : la satisfaction au travail et l’environnement de travail.',
      'Points d’appui : les relations de travail, l’équilibre de vie et l’implication.',
      'Une base de travail pour préparer un échange, pas le reflet du terrain.',
      'Compass compare son parcours à celui des 67 collègues du niveau supérieur, dans le même service.', '74 sur 100',
    ]) expect(t).toContain(attendu);
    await expect(page.locator('.sl-total')).toHaveText('64 sur 100');
    await expect(page.locator('.sl-notes tbody td:last-child')).toHaveText(['2,8', '2,7', '2,7', '2,8', '2,8']);
    await expect(page.locator('.sl-raisons li')).toHaveCount(6);
    await expect(page.locator('.sl-evolution tbody tr')).toHaveText([/Expérience totale20.ans25.ans/, /Ancienneté1.an9.ans/, /Niveau d’études5.sur.53.sur.5/, /Implication3.sur.43.sur.4/, 'Formations suivies l’an dernier63']);
    for (const absent of ['Pour préparer l’échange', 'Sentinelle', 'Proposer un entretien', 'La décision revient']) expect(t).not.toContain(absent);
    await expect(page.locator('.sl-agent')).toHaveCount(0);
  });

  test('cas limites : repli, niveau 5, listes vides, sans critère', async ({ page }) => {
    await page.goto('/salaries/103');
    await expect(page.getByText(/des 186 collègues du niveau supérieur, dans toute l’entreprise/)).toBeVisible();
    await expect(page.getByText('81 sur 100')).toBeVisible();
    await page.goto('/salaries/32');
    await expect(page.getByText('Aucun critère du barème ne s’applique.')).toBeVisible();
    await expect(page.getByText('Et pour évoluer')).toHaveCount(0);
    await page.goto('/salaries/1961');
    await expect(page.getByText('Points d’appui : aucune note haute.')).toBeVisible();
    const { salaries } = await (await page.request.get('/api/v2/salaries')).json();
    for (const s of salaries) {
      const f = await (await page.request.get(`/api/v2/salaries/${s.numero}`)).json();
      if (f.notes.some((n) => n.valeur <= 2)) continue;
      await page.goto(`/salaries/${s.numero}`);
      await expect(page.getByText('À aborder : aucune note basse.')).toBeVisible();
      break;
    }
  });

  test('salarié introuvable : ni fiche ni « Réessayer »', async ({ page }) => {
    for (const n of ['1', '999999', 'abc']) {
      await page.goto(`/salaries/${n}`);
      await expect(h1(page)).toHaveText('Salarié introuvable.');
      await expect(page.locator('main').getByRole('button')).toHaveCount(0);
    }
    await page.getByRole('link', { name: 'Retour aux salariés' }).click();
    await expect(h1(page)).toHaveText(/114 salariés/);
  });

  test('précédent et suivant : liste filtrée, extrémités, adresse et bouton retour', async ({ page }) => {
    await page.goto('/salaries?seuil=60');
    let chargements = 0;
    page.on('load', () => { chargements++; });
    await lignes(page).first().getByRole('link').click();
    const precedent = page.getByRole('button', { name: 'Salarié précédent' });
    const suivant = page.getByRole('button', { name: 'Salarié suivant' });
    await expect(precedent).toBeDisabled();
    await expect(suivant).toBeEnabled();
    await suivant.click();
    await expect(h1(page)).toHaveText(/1704/);
    await expect(page).toHaveURL(/\/salaries\/1704\?seuil=60$/);
    await expect(page).toHaveTitle('Salarié n° 1704, Stance');
    await expect(suivant).toBeDisabled();
    await expect(suivant).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/1704/);
    await page.goBack();
    await expect(h1(page)).toHaveText(/1242/);
    await page.goForward();
    await expect(h1(page)).toHaveText(/1704/);
    await page.goBack();
    await page.goBack();
    await expect(h1(page)).toHaveText('2 salariés à regarder de plus près.');
    expect(chargements).toBe(0);
    // Hors de la liste filtrée : l'ordre de tous les présents.
    const { salaries } = await (await page.request.get('/api/v2/salaries')).json();
    const i = salaries.findIndex((s) => s.numero === 103);
    await page.goto('/salaries/103');
    await suivant.click();
    await expect(page).toHaveURL(new RegExp(`/salaries/${salaries[i + 1].numero}$`));
    await page.goto(`/salaries/${salaries.at(-1).numero}`);
    await expect(suivant).toBeDisabled();
  });

  test('étoile : transformation en 820 ms, sans saut', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' }); // la configuration le réduit partout ailleurs
    await page.goto('/salaries/1242');
    await expect(page.getByRole('button', { name: 'Salarié suivant' })).toBeEnabled();
    await page.waitForLoadState('networkidle');
    const r = await page.evaluate(() => new Promise((fin) => {
      const lire = () => document.querySelector('.sl-aire').getAttribute('points');
      const formes = [lire()];
      const debut = performance.now();
      let dernier = debut;
      [...document.querySelectorAll('button')].find((b) => b.textContent === 'Salarié suivant').click();
      const suivre = () => {
        const f = lire();
        if (f !== formes.at(-1)) { formes.push(f); dernier = performance.now(); }
        if (performance.now() - debut < 1300) requestAnimationFrame(suivre);
        else fin({ formes, duree: dernier - debut });
      };
      requestAnimationFrame(suivre);
    }));
    expect(r.formes.length).toBeGreaterThan(8);
    expect(r.duree).toBeGreaterThan(700);
    expect(r.duree).toBeLessThan(1050);
    const pts = (f) => f.split(' ').map((p) => p.split(',').map(Number));
    const ecart = (a, b) => Math.max(...pts(a).map(([x, y], k) => Math.hypot(x - pts(b)[k][0], y - pts(b)[k][1])));
    expect(ecart(r.formes[0], r.formes[1])).toBeLessThan(ecart(r.formes[0], r.formes.at(-1)) * 0.6);
    await page.goto('/salaries/1704');
    await expect(page.locator('.sl-aire')).toHaveAttribute('points', r.formes.at(-1));
  });

  test('mouvement réduit : ni transformation ni onde', async ({ browser }) => {
    const contexte = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await contexte.newPage();
    await page.goto('/salaries/1242');
    await page.waitForLoadState('networkidle');
    const formes = await page.evaluate(() => new Promise((fin) => {
      const vues = new Set();
      [...document.querySelectorAll('button')].find((b) => b.textContent === 'Salarié suivant').click();
      const debut = performance.now();
      const suivre = () => { vues.add(document.querySelector('.sl-aire').getAttribute('points')); if (performance.now() - debut < 900) requestAnimationFrame(suivre); else fin(vues.size); };
      suivre();
    }));
    expect(formes).toBeLessThanOrEqual(2);
    await page.getByRole('button', { name: 'Implication' }).click();
    expect(await page.locator('.sl-onde').evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
    await contexte.close();
  });

  test('choisir une note, au clavier et à la souris', async ({ page }) => {
    await page.goto('/salaries/1242');
    const note = page.getByRole('button', { name: 'Équilibre de vie' });
    await note.focus();
    await page.keyboard.press('Enter');
    await expect(note).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.sl-axe-choisi')).toHaveCount(1);
    await expect(page.locator('.sl-branche-choisie')).toHaveText('Équilibrede vie');
    expect((await page.evaluate(controler)).faibles).toEqual([]);
    await page.keyboard.press('Space');
    await expect(note).toHaveAttribute('aria-pressed', 'false');
    await page.locator('.sl-cible').nth(4).click();
    await expect(page.getByRole('button', { name: 'Environnement de travail' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Salarié suivant' }).click();
    await expect(page.locator('.sl-notes [aria-pressed="true"]')).toHaveCount(0);
  });

  test('agents : chacun arrive quand sa partie passe à l’écran', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.route('**/api/v2/salaries/1242/textes', (r) => r.fulfill({ json: { textesDisponibles: true, sentinelle: { analyse: 'Analyse simulée.', pistes: ['Piste une.'], questions: ['Une question ?'], date: 'x' }, compass: null } }));
    await page.goto('/salaries/1242');
    const arrivees = page.locator('.ag-arrivee');
    await expect(arrivees).toHaveCount(2);
    for (const k of [0, 1]) await expect(arrivees.nth(k)).toHaveAttribute('data-etat', 'attend');
    await page.getByRole('heading', { name: 'Pour préparer l’échange' }).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(arrivees.nth(0)).toHaveAttribute('data-etat', 'arrive');
    await expect(arrivees.nth(1)).toHaveAttribute('data-etat', 'attend');
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(CAPTURES, 'agent-sentinelle.png') });
    await page.getByRole('heading', { name: 'Et pour évoluer' }).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(arrivees.nth(1)).toHaveAttribute('data-etat', 'arrive');
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(CAPTURES, 'agent-compass.png') });
  });

  test('simulation : le score simulé suit les actions cochées', async ({ page }) => {
    await page.goto('/salaries/1242');
    const zone = page.locator('.sl-simulation');
    const simule = zone.getByRole('status');
    await expect(zone.getByRole('checkbox')).toHaveCount(2);
    await expect(simule).toContainText('64');
    await zone.getByLabel(/heures supplémentaires/).check();
    await expect(simule).toContainText('47');
    await expect(simule).toContainText('Risque élevé');
    await zone.getByLabel(/déplacements/).focus();
    await page.keyboard.press('Space');
    await expect(simule).toContainText('39');
    await expect(simule).toContainText('Risque modéré');
    await expect(page.locator('.sl-total')).toHaveText('64 sur 100');
    await expect(page.getByText(/C’est une simulation, à discuter avec le salarié/)).toBeVisible();
    expect((await page.evaluate(controler)).faibles).toEqual([]);
    for (const width of [1280, 390, 360]) {
      await page.setViewportSize({ width, height: 900 });
      expect((await page.evaluate(controler)).deborde).toBe(0);
      await page.locator('section', { has: zone }).screenshot({ path: path.join(CAPTURES, `simulation-${width}.png`) });
    }
    // Rien ne passe d'un salarié à l'autre.
    await page.getByRole('button', { name: 'Salarié suivant' }).click();
    await expect(h1(page)).toHaveText(/1704/);
    await expect(zone.locator('input:checked')).toHaveCount(0);
    await page.goto('/salaries/32');
    await expect(page.getByText(/Il n’y a rien à simuler ici/)).toBeVisible();
  });

  test('textes des agents : affichés pour le bon salarié seulement', async ({ page }) => {
    await page.route('**/api/v2/salaries/1242/textes', (r) => r.fulfill({ json: { textesDisponibles: true, sentinelle: { analyse: 'Analyse simulée.', pistes: ['Piste une.', 'Piste deux.'], questions: ["Comment s'organise la semaine ?"], date: 'x' }, compass: { texte: 'Parcours simulé.', piste: 'piste simulée.', date: 'x' } } }));
    await page.goto('/salaries/1242');
    await expect(page.getByRole('heading', { name: 'Pour préparer l’échange' })).toBeVisible();
    await expect(page.getByText('Analyse simulée.')).toBeVisible();
    await expect(page.locator('.sl-listes h3')).toHaveText(['Pistes possibles', 'Questions possibles']);
    await expect(page.locator('.sl-listes li')).toHaveText(['Piste une.', 'Piste deux.', 'Comment s’organise la semaine\u00a0?']);
    expect((await page.evaluate(controler)).faibles).toEqual([]);
    await expect(page.getByText('Texte rédigé par Sentinelle à partir des raisons du score. La décision revient à l’équipe RH.')).toBeVisible();
    await expect(page.getByText('Parcours simulé.')).toBeVisible();
    await expect(page.getByText('Piste : piste simulée.')).toBeVisible();
    await page.screenshot({ path: path.join(CAPTURES, 'fiche-textes-1280.png'), fullPage: true });
    await page.getByRole('button', { name: 'Salarié suivant' }).click();
    await expect(h1(page)).toHaveText(/1704/);
    await expect(page.locator('.sl-agent')).toHaveCount(0);
  });
});

for (const [nom, adresse, api] of [['liste', '/salaries', '**/api/v2/salaries'], ['fiche', '/salaries/1242', '**/api/v2/salaries/1242']]) {
  test(`${nom} : chargement, erreur, puis nouvel essai au clavier`, async ({ page }) => {
    let repondre;
    let panne = true;
    await page.route(api, async (route) => {
      await new Promise((r) => { repondre = r; });
      return panne ? route.fulfill({ status: 503, json: {} }) : route.continue();
    });
    await page.goto(adresse);
    await expect(h1(page)).toHaveText(/^Chargement/);
    repondre();
    await expect(h1(page)).toHaveText(/n’est pas disponible\.$/);
    expect(await page.locator('main').innerText()).not.toMatch(/\d/);
    panne = false;
    await page.getByRole('button', { name: 'Réessayer' }).focus();
    await page.keyboard.press('Enter');
    await expect(h1(page)).toHaveText(/^Chargement/);
    await expect(h1(page)).toBeFocused();
    repondre();
    await expect(h1(page)).toHaveText(nom === 'liste' ? /114/ : /1242/);
  });
}

for (const width of [360, 390, 768, 1280]) {
  for (const [nom, adresse] of [['liste', '/salaries'], ['fiche', '/salaries/1242']]) {
    test(`${nom}, ${width} px : contrastes, débordement et capture`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(adresse);
      await expect(h1(page)).toHaveText(/114|1242/);
      await page.evaluate(() => document.fonts.ready);
      const m = await page.evaluate(controler);
      expect(m.vus).toBeGreaterThan(50);
      expect(m.faibles).toEqual([]);
      expect(m.interdits, 'ombre, dégradé ou capitales').toBe(0);
      expect(m.deborde).toBe(0);
      if (nom === 'liste') {
        for (const b of await page.locator('.sl-score').all()) {
          const r = await b.boundingBox();
          expect(r.x + r.width).toBeLessThanOrEqual(width);
        }
      }
      await page.screenshot({ path: path.join(CAPTURES, `${nom}-${width}.png`), fullPage: true });
    });
  }
}

test('clavier : repère visible sur chaque élément', async ({ page }) => {
  for (const [adresse, n] of [['/salaries', 12], ['/salaries/1704', 13]]) {
    await page.goto(adresse);
    await expect(h1(page)).toHaveText(/114|1704/);
    await expect(page.locator('main a').first()).toBeVisible();
    for (let i = 0; i < n; i++) {
      await page.keyboard.press('Tab');
      const f = await page.evaluate(() => ({ nom: document.activeElement.outerHTML.slice(0, 80), trait: getComputedStyle(document.activeElement).outlineStyle }));
      expect(f.trait, f.nom).toBe('solid');
    }
  }
});

test('depuis le Cockpit : « Voir les salariés » et le menu', async ({ page }) => {
  await page.goto('/dashboard');
  await page.getByRole('link', { name: 'Voir les salariés' }).click();
  await expect(h1(page)).toHaveText(/114 salariés/);
  await expect(page.getByRole('navigation').getByRole('link')).toHaveText(['Cockpit', 'Salariés', 'Mes données']);
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Salariés' })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('navigation').getByRole('link', { name: 'Cockpit' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test('390 px : aucun intitulé de poste ne déborde, dans la liste ni dans la fiche', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/salaries?seuil=25&lignes=480');
  await expect(lignes(page)).toHaveCount(479);
  await page.evaluate(() => document.fonts.ready);
  const r = await page.evaluate(() => {
    const cadre = document.querySelector('.sl-table').getBoundingClientRect();
    const defauts = [];
    const postes = new Set();
    for (const tr of document.querySelectorAll('.sl-table tbody tr')) {
      const [poste, service] = ['.sl-poste', '.sl-service'].map((c) => {
        const zone = document.createRange();
        zone.selectNodeContents(tr.querySelector(c));
        return zone.getBoundingClientRect();
      });
      const nom = tr.querySelector('.sl-poste').textContent;
      postes.add(nom);
      if (poste.left < cadre.left - 1 || poste.right > service.left || service.right > cadre.right + 1 || cadre.right > innerWidth) defauts.push(nom);
    }
    return { defauts, postes: [...postes], deborde: document.documentElement.scrollWidth - innerWidth };
  });
  expect(r.defauts).toEqual([]);
  expect(r.deborde).toBe(0);
  for (const p of ['Délégué médical', 'Chargé d’affaires', 'Chargé de ressources humaines']) {
    expect(r.postes).toContain(p);
    await page.goto('/salaries?seuil=25&lignes=480');
    await lignes(page).filter({ hasText: p }).first().getByRole('link').click();
    await expect(page.locator('.sl-identite p').first()).toContainText(p);
    expect((await page.evaluate(controler)).deborde).toBe(0);
  }
  await page.goto('/salaries?seuil=25&service=RH');
  await expect(h1(page)).toHaveText(/salariés/);
  await page.screenshot({ path: path.join(CAPTURES, 'liste-rh-390.png') });
});
