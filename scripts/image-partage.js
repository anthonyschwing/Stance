// Image de partage (LinkedIn, messageries) : web/public/partage.png, 1200 × 630.
// Relancer après un changement de titre ou de couleurs : node scripts/image-partage.js
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');

const racine = path.join(__dirname, '..');
const lire = f => fs.readFileSync(path.join(racine, f));
const police = lire('web/node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2').toString('base64');
const logo = lire('assets/stance-symbol.svg').toString('base64');
// La rangée de salariés de l'accueil : mêmes tailles, un seul commence à partir.
const agents = lire('web/src/pages/accueil/agents.tsx').toString();
const TAILLES = agents.match(/const TAILLES = \[([^\]]+)\]/)[1].split(',').map(Number);
const PARTANT = Number(agents.match(/const PARTANT = (\d+)/)[1]);
const foule = TAILLES.map((h, i) => {
  // La place devant celui qui part reste libre.
  if (i === PARTANT + 1) return '';
  const x = 22 + i * 70;
  const part = i === PARTANT;
  return `<g fill="${part ? '#5b2bc4' : '#1e1433'}"${part ? ` transform="rotate(14 ${x + 13} 230)"` : ''}><circle cx="${x + 13}" cy="${230 - h - 22}" r="16"/><rect x="${x}" y="${230 - h}" width="26" height="${h}" rx="13"/></g>`;
}).join('');

const page = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: S; src: url(data:font/woff2;base64,${police}) format("woff2"); font-weight: 400 900; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; padding: 52px 72px 0; background: #d9cffa; color: #1e1433; font-family: S; display: flex; flex-direction: column; overflow: hidden; }
header { display: flex; align-items: center; gap: 16px; font-size: 42px; font-weight: 700; letter-spacing: -0.02em; }
header img { height: 50px; }
h1 { margin-top: 34px; font-size: 90px; line-height: 1; letter-spacing: -0.035em; font-weight: 700; }
p { margin-top: 24px; font-size: 31px; font-weight: 500; }
svg { width: 1056px; margin-top: auto; flex: none; overflow: visible; }
</style><header><img src="data:image/svg+xml;base64,${logo}" alt="">Stance</header>
<h1>Voyez où vos salariés décrochent, et pourquoi.</h1>
<p>RH, data et IA. Un projet d’Anthony Schwing.</p><svg viewBox="22 48 1076 182">${foule}</svg>`;

(async () => {
  const navigateur = await chromium.launch();
  const onglet = await navigateur.newPage({ viewport: { width: 1200, height: 630 } });
  await onglet.setContent(page);
  await onglet.evaluate(() => document.fonts.ready);
  await onglet.screenshot({ path: path.join(racine, 'web/public/partage.png') });
  await navigateur.close();
})();
