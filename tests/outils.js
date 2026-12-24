// Exécuté dans la page : contrastes, effets interdits et débordement.
function controler() {
  const lire = (c) => c.match(/[\d.]+/g).map(Number);
  const lum = ([r, g, b]) => [r, g, b].map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  const faibles = [];
  let vus = 0;
  const marcheur = document.createTreeWalker(document.getElementById('root'), NodeFilter.SHOW_TEXT);
  while (marcheur.nextNode()) {
    if (!marcheur.currentNode.data.trim()) continue;
    const e = marcheur.currentNode.parentElement;
    let f = e;
    while (f && (lire(getComputedStyle(f).backgroundColor)[3] ?? 1) === 0) f = f.parentElement;
    const [a, b] = [lum(lire(getComputedStyle(e).color)), f ? lum(lire(getComputedStyle(f).backgroundColor)) : 1].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05);
    vus++;
    if (ratio < 4.5) faibles.push(`${marcheur.currentNode.data} ${ratio.toFixed(2)}`);
  }
  const interdits = [...document.querySelectorAll('#root *')].filter((e) => {
    const s = getComputedStyle(e);
    return s.boxShadow !== 'none' || s.backgroundImage !== 'none' || s.textTransform !== 'none';
  }).length;
  const de = document.documentElement;
  return { vus, faibles, interdits, deborde: de.scrollWidth - de.clientWidth };
}

module.exports = { controler };
