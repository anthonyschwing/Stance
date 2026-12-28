// Image de partage (LinkedIn, messageries) : web/public/partage.png, 1200 × 630.
// Relancer après un changement de titre ou de couleurs : node scripts/image-partage.js
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');

const racine = path.join(__dirname, '..');
const lire = f => fs.readFileSync(path.join(racine, f));
const police = lire('web/node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2').toString('base64');
const logo = lire('assets/stance-symbol.svg').toString('base64');
// Les barres de l'accueil : la hauteur suit l'ancienneté, celles qui penchent atteignent 40.
const { barres } = JSON.parse(lire('web/src/pages/accueil/donnees.json'));
const hauteur = Math.max(...barres.map(b => b.annees));
const traits = barres.slice(0, 40).map(b => {
  const h = Math.round(24 + 150 * Math.sqrt(b.annees / hauteur));
  // Une barre penchée prend la place qu'il lui faut pour ne pas toucher sa voisine.
  return b.score >= 40 ? `<i class="penche" style="height:${h}px;margin-right:${Math.round(h * 0.25)}px"></i>` : `<i style="height:${h}px"></i>`;
}).join('');

const page = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: S; src: url(data:font/woff2;base64,${police}) format("woff2"); font-weight: 400 900; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; padding: 56px 72px 0; background: #d9cffa; color: #1e1433; font-family: S; display: flex; flex-direction: column; overflow: hidden; }
header { display: flex; align-items: center; gap: 16px; font-size: 42px; font-weight: 700; letter-spacing: -0.02em; }
header img { height: 50px; }
h1 { margin-top: 34px; font-size: 90px; line-height: 1; letter-spacing: -0.035em; font-weight: 700; }
p { margin-top: 24px; font-size: 31px; font-weight: 500; }
div { flex: 1; display: flex; align-items: flex-end; justify-content: space-between; }
i { width: 11px; border-radius: 6px 6px 0 0; background: #1e1433; transform-origin: 50% 100%; }
i.penche { background: #5b2bc4; transform: rotate(14deg); }
</style><header><img src="data:image/svg+xml;base64,${logo}" alt="">Stance</header>
<h1>Repérez les départs avant qu’ils n’arrivent.</h1>
<p>RH, data et IA. Un projet d’Anthony Schwing.</p><div>${traits}</div>`;

(async () => {
  const navigateur = await chromium.launch();
  const onglet = await navigateur.newPage({ viewport: { width: 1200, height: 630 } });
  await onglet.setContent(page);
  await onglet.evaluate(() => document.fonts.ready);
  await onglet.screenshot({ path: path.join(racine, 'web/public/partage.png') });
  await navigateur.close();
})();
