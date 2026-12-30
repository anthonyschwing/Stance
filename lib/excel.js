// Classeur Excel vers des lignes de texte. La bibliothèque est passée en paramètre : le navigateur ne la charge qu'au besoin.
const { compterColonnes } = require('./import');

const deux = n => String(n).padStart(2, '0');

// Une cellule s'affiche selon le réglage du fichier (« 3 » pour 2,7, « 12/30/26 » pour une date) : on reprend sa vraie valeur.
function vraiesValeurs({ SSF }, feuille, date1904) {
  for (const [adresse, c] of Object.entries(feuille)) {
    if (adresse[0] === '!' || c.t !== 'n') continue;
    if (c.z && SSF.is_date(c.z)) {
      const d = SSF.parse_date_code(c.v, { date1904 });
      if (d && c.v >= 1) c.w = `${d.y}-${deux(d.m)}-${deux(d.d)}`;
    } else c.w = String(/%/.test(c.z ?? '') ? Math.round(c.v * 1000) / 10 : Math.round(c.v * 1e6) / 1e6);
  }
}

// La feuille retenue est celle où Stance reconnaît le plus de colonnes, pas forcément la première.
function lireClasseur(XLSX, octets) {
  const classeur = XLSX.read(octets, { cellNF: true });
  const date1904 = Boolean(classeur.Workbook?.WBProps?.date1904);
  let choisie = null;
  for (const nom of classeur.SheetNames) {
    const feuille = classeur.Sheets[nom];
    if (!feuille?.['!ref']) continue;
    vraiesValeurs(XLSX, feuille, date1904);
    const lignes = XLSX.utils.sheet_to_json(feuille, { header: 1, raw: false, defval: '', blankrows: false });
    const reconnues = Math.max(0, ...lignes.slice(0, 20).map(compterColonnes));
    if (!choisie || reconnues > choisie.reconnues) choisie = { nom, lignes, reconnues };
  }
  return { lignes: choisie?.lignes ?? [], feuille: classeur.SheetNames.length > 1 ? choisie?.nom ?? null : null };
}

module.exports = { lireClasseur };
