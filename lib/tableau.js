// Le tableau de bord d'Ask Stance. L'agent choisit le groupe et les graphiques, tout est calculé ici.
// Un clic sur une barre refait le même calcul pour un groupe plus petit.
const { Refus, enFrancais } = require('./ask-stance');
const { evaluer } = require('./ask-stance-donnees');
const { GROUPE_MINIMUM } = require('./calculs');
const { CRITERES, choix } = require('./outils');

const GRAPHIQUES_MAX = 6;
const NOMS = {
  service: 'Service', poste: 'Poste', niveau_de_poste: 'Niveau de poste', anciennete: 'Ancienneté', heures_supplementaires: 'Heures supplémentaires',
  deplacements: 'Déplacements', satisfaction_au_travail: 'Satisfaction au travail', equilibre_de_vie: 'Équilibre de vie', environnement_de_travail: 'Environnement de travail',
};
const ARTICLES = { service: 'le service', poste: 'le poste', niveau_de_poste: 'le niveau de poste', anciennete: 'l’ancienneté', heures_supplementaires: 'les heures supplémentaires', deplacements: 'les déplacements', satisfaction_au_travail: 'la satisfaction au travail', equilibre_de_vie: 'l’équilibre de vie', environnement_de_travail: 'l’environnement de travail' };
// Ces critères ont un ordre naturel. Les autres vont du taux le plus haut au plus bas.
const ORDRES = {
  anciennete: ['0 à 2 ans', '3 à 5 ans', '6 à 10 ans', '11 ans et plus'],
  deplacements: ['Déplacements fréquents', 'Déplacements rares', 'Aucun déplacement'],
  heures_supplementaires: ['Avec', 'Sans'],
};
const NOTES = ['satisfaction_au_travail', 'equilibre_de_vie', 'environnement_de_travail'];
// Plusieurs valeurs réunies portent un seul nom : « 0 à 5 ans », « Note 1 ou 2 sur 4 ».
function nommerValeurs(critere, valeurs) {
  if (critere === 'anciennete' && valeurs.length > 1) {
    const [debut, fin] = [valeurs[0], valeurs.at(-1)];
    return fin === '11 ans et plus' ? `${parseInt(debut, 10)} ans et plus` : `${parseInt(debut, 10)} à ${fin.split(' à ')[1]}`;
  }
  if (critere === 'deplacements' && valeurs.length === 2 && valeurs[1] === 'Aucun déplacement') return 'Déplacements rares ou aucun';
  if (critere === 'heures_supplementaires') return valeurs.length > 1 ? 'Avec ou sans heures supplémentaires' : `${valeurs[0]} heures supplémentaires`;
  const liste = valeurs.length > 2 ? `${valeurs[0]} à ${valeurs.at(-1)}` : valeurs.join(' ou ');
  return critere === 'niveau_de_poste' ? `Niveau ${liste}` : NOTES.includes(critere) ? `Note ${liste} sur 4` : valeurs.map((v, i) => (i ? bas(v) : v)).join(' ou ');
}
const arrondir = (n, total) => Math.round((1000 * n) / total) / 10;
const bas = t => (/^(RH|R&D)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));

const ordonnes = critere => Object.hasOwn(ORDRES, critere) || NOTES.includes(critere) || critere === 'niveau_de_poste';
const rang = (critere, v) => (ORDRES[critere] ? ORDRES[critere].indexOf(v) : +v);
function ranger(critere, valeurs) {
  return ordonnes(critere) ? [...valeurs].sort((a, b) => rang(critere, a) - rang(critere, b)) : valeurs;
}

function lireDemande({ groupe, graphiques } = {}) {
  const filtres = {};
  for (const [critere, brut] of Object.entries(groupe && typeof groupe === 'object' ? groupe : {})) {
    const valeurs = [...new Set((Array.isArray(brut) ? brut : [brut]).map(String))];
    if (!valeurs.length) continue;
    if (!Object.hasOwn(CRITERES, critere)) throw new Refus(`Critère inconnu : ${critere}.`);
    const possibles = Object.keys(choix(CRITERES[critere]));
    if (!valeurs.every(v => possibles.includes(v))) throw new Refus(`Valeur inconnue pour ${critere}. Valeurs possibles : ${possibles.join(', ')}.`);
    filtres[critere] = ranger(critere, valeurs);
  }
  const liste = [...new Set(Array.isArray(graphiques) ? graphiques : [])];
  if (!liste.length || liste.length > GRAPHIQUES_MAX || !liste.every(g => Object.hasOwn(CRITERES, g))) throw new Refus(`Choisis de un à ${GRAPHIQUES_MAX} graphiques parmi : ${Object.keys(CRITERES).join(', ')}.`);
  return { filtres, graphiques: liste };
}

const sans = (filtres, critere) => Object.fromEntries(Object.entries(filtres).filter(([c]) => c !== critere));
const fiches = filtres => evaluer().lignes.filter(x => Object.entries(filtres).every(([c, v]) => v.includes(enFrancais(CRITERES[c], x[CRITERES[c]]))));
const bilan = l => { const departs = l.filter(x => x.parti).length; return { effectif: l.length, departs, presents: l.length - departs, part: arrondir(departs, l.length) }; };

// Découpe un groupe. Une partie trop petite est réunie à sa voisine, au lieu d'être seulement cachée :
// cachée, une soustraction entre le total et les autres barres la ferait réapparaître.
function decouper(filtres, critere) {
  const base = fiches(filtres);
  const parties = ranger(critere, Object.keys(choix(CRITERES[critere])))
    .map(v => ({ valeurs: [v], l: base.filter(x => enFrancais(CRITERES[critere], x[CRITERES[critere]]) === v) })).filter(p => p.l.length);
  while (parties.length > 1 && parties.some(p => p.l.length < GROUPE_MINIMUM)) {
    const i = parties.indexOf([...parties].sort((a, b) => a.l.length - b.l.length)[0]);
    const voisines = (ordonnes(critere) ? [parties[i - 1], parties[i + 1]] : parties.filter((_, k) => k !== i)).filter(Boolean);
    const v = voisines.sort((a, b) => a.l.length - b.l.length)[0];
    v.valeurs = ranger(critere, [...v.valeurs, ...parties[i].valeurs]);
    v.l = [...v.l, ...parties[i].l];
    parties.splice(i, 1);
  }
  return parties;
}

function bloc(filtres, critere) {
  const lignes = decouper(sans(filtres, critere), critere).map(({ valeurs, l }) => ({
    valeurs, nom: nommerValeurs(critere, valeurs), choisi: !!filtres[critere] && filtres[critere].every(v => valeurs.includes(v)), ...bilan(l),
  }));
  // Le choix en cours est réuni à un petit groupe : sa barre afficherait un autre chiffre que le sien.
  const fixe = !!filtres[critere] && !lignes.some(l => l.choisi && l.valeurs.length === filtres[critere].length);
  if (!ordonnes(critere)) lignes.sort((a, b) => b.part - a.part);
  const [premier, second] = [...lignes].sort((a, b) => b.part - a.part);
  // Une seule barre ne compare rien.
  const utile = lignes.length > 1 && !fixe;
  return { critere, titre: NOMS[critere], fixe: fixe ? nommerValeurs(critere, filtres[critere]) : null, enColonnes: critere === 'anciennete', plusHaut: utile && premier.part > second.part ? premier.nom : null, lignes: utile ? lignes : [] };
}

const ecrire = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
function lire(blocs, filtres) {
  const [e] = blocs.filter(b => b.lignes.length && !Object.hasOwn(filtres, b.critere)).map(b => {
    const l = [...b.lignes].sort((x, y) => y.part - x.part);
    return { b, haut: l[0], bas: l.at(-1), ecart: l[0].part - l.at(-1).part };
  }).sort((a, b) => b.ecart - a.ecart);
  return e ? `L’écart le plus net concerne ${ARTICLES[e.b.critere]}. ${e.haut.nom} : ${ecrire(e.haut.part)}\u00a0%. ${e.bas.nom} : ${ecrire(e.bas.part)}\u00a0%.` : 'Ce groupe est trop petit pour être découpé davantage.';
}

function vueTableau(demande) {
  const { filtres, graphiques } = lireDemande(demande);
  const noms = Object.entries(filtres).map(([critere, v]) => ({ critere, nom: nommerValeurs(critere, v) }));
  const nom = noms.length ? noms.map((n, i) => (i ? bas(n.nom) : n.nom)).join(', ') : 'Toute l’entreprise';
  const commun = { groupe: filtres, graphiques, noms, nom, entreprise: bilan(evaluer().lignes).part, minimum: GROUPE_MINIMUM };
  const choisies = fiches(filtres);
  if (choisies.length < GROUPE_MINIMUM) return { ...commun, total: null, blocs: [], lecture: 'Ce groupe est trop petit : on pourrait deviner de qui il s’agit. Retirez un filtre.' };
  const blocs = graphiques.map(c => bloc(filtres, c));
  return { ...commun, total: bilan(choisies), blocs, lecture: lire(blocs, filtres) };
}

module.exports = { GRAPHIQUES_MAX, vueTableau };
