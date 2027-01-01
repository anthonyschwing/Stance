// Les calculs communs aux agents de Stance, sur le fichier IBM, et la vérification des nombres écrits par Claude.
// L'agent Ask Stance est dans lib/conversation.js.
const { evaluer } = require('./ask-stance-donnees');
const { GROUPE_MINIMUM } = require('./calculs');

const MODELE = 'claude-haiku-5-5';
const QUESTION_MAX = 300;
const AIDE = 'Je peux répondre sur les départs, par service, poste, ancienneté, heures supplémentaires, déplacements ou satisfaction.';

const CHAMPS = {
  Department: 'Service', JobRole: 'Poste', JobLevel: 'Niveau de poste', OverTime: 'Heures supplémentaires',
  BusinessTravel: 'Déplacements', Anciennete: 'Ancienneté', EnvironmentSatisfaction: 'Environnement de travail, note sur 4',
  JobSatisfaction: 'Satisfaction au travail, note sur 4', WorkLifeBalance: 'Équilibre de vie, note sur 4',
};
const FR = {
  Sales: 'Commercial', 'Research & Development': 'R&D', 'Human Resources': 'RH', 'Sales Executive': 'Chargé d’affaires',
  'Sales Representative': 'Représentant commercial', 'Research Scientist': 'Chercheur', 'Laboratory Technician': 'Technicien de laboratoire',
  'Research Director': 'Directeur de recherche', 'Manufacturing Director': 'Directeur de production', 'Healthcare Representative': 'Délégué médical',
  'Non-Travel': 'Aucun déplacement', Travel_Rarely: 'Déplacements rares', Travel_Frequently: 'Déplacements fréquents',
};
const enFrancais = (champ, v) => (champ === 'OverTime' ? (v === 'Oui' ? 'Avec' : 'Sans') : champ === 'JobRole' && v === 'Human Resources' ? 'Chargé de ressources humaines' : FR[v] || v);

class Refus extends Error {}

// Un champ ou une valeur inconnus donneraient un calcul faux : la question est refusée.
function verifierPlan(plan) {
  const valeurs = evaluer().valeurs;
  if (!plan || plan.faisable === false) throw new Refus(`${(plan && plan.pourquoi_non) || 'Je n’ai pas la donnée pour répondre.'} ${AIDE}`);
  const filtres = (Array.isArray(plan.filtres) ? plan.filtres : []).filter(f => f && Array.isArray(f.valeurs) && f.valeurs.length);
  const grouper = plan.grouper_par || null;
  for (const f of filtres) {
    f.valeurs = f.valeurs.map(String);
    if (!Object.hasOwn(CHAMPS, f.champ) || !f.valeurs.every(v => valeurs[f.champ].has(v))) throw new Refus(`Je n’ai pas compris cette question. ${AIDE}`);
  }
  if (grouper && !Object.hasOwn(CHAMPS, grouper)) throw new Refus(`Je n’ai pas compris cette question. ${AIDE}`);
  return { filtres, grouper };
}

const nommer = f => `${CHAMPS[f.champ]} : ${f.valeurs.map(v => enFrancais(f.champ, v)).join(' ou ')}`;
const pct = (n, total) => (total ? Math.round((1000 * n) / total) / 10 : null);

function calculer(planBrut) {
  const { filtres, grouper } = verifierPlan(planBrut);
  const tous = evaluer().lignes;
  const garder = liste => x => liste.every(f => f.valeurs.includes(x[f.champ]));
  const base = tous.filter(garder(filtres));
  if (!base.length) throw new Refus('Aucun salarié ne correspond à ces critères.');
  // Même règle que partout dans Stance : un petit groupe désignerait des personnes.
  if (base.length < GROUPE_MINIMUM) throw new Refus(`Ce groupe compte moins de ${GROUPE_MINIMUM} personnes : je ne donne pas de chiffre, pour ne désigner personne.`);

  const bilan = g => {
    const n = g.filter(x => x.parti).length;
    return { effectif: g.length, departs: n, presents: g.length - n, taux_depart_pct: pct(n, g.length) };
  };
  const par = (g, champ) => Object.entries(g.reduce((o, x) => { (o[x[champ]] ??= []).push(x); return o; }, {}))
    .filter(([, l]) => l.length >= GROUPE_MINIMUM)
    .map(([brut, l]) => ({ valeur: enFrancais(champ, brut), brut, ...bilan(l) }))
    .sort((a, b) => b.taux_depart_pct - a.taux_depart_pct);
  const net = l => l.map(({ brut, ...x }) => x);
  // Le sens des écarts est calculé ici : Claude ne le déduit pas.
  const general = bilan(tous).taux_depart_pct;
  const situer = l => ({ ...l, par_rapport_a_l_entreprise: l.taux_depart_pct > general ? 'plus haut' : l.taux_depart_pct < general ? 'plus bas' : 'égal' });

  const resultat = { mesure: 'départs', entreprise: bilan(tous), filtres: filtres.map(f => ({ champ: CHAMPS[f.champ], valeurs: f.valeurs.map(v => enFrancais(f.champ, v)) })), selection: filtres.length ? situer(bilan(base)) : bilan(base) };
  let zoom = base;
  const noms = filtres.map(nommer);
  if (grouper) {
    const lignes = par(base, grouper);
    if (!lignes.length) throw new Refus(`Ces groupes comptent moins de ${GROUPE_MINIMUM} personnes : je ne donne pas de chiffre, pour ne désigner personne.`);
    zoom = base.filter(x => x[grouper] === lignes[0].brut);
    noms.push(`${CHAMPS[grouper]} : ${lignes[0].valeur}`);
    resultat.groupes = { champ: CHAMPS[grouper], lignes: net(lignes).map(situer) };
    resultat.groupes.premier_en_nombre = [...resultat.groupes.lignes].sort((a, b) => b.departs - a.departs)[0];
    resultat.groupes.premier_en_taux = resultat.groupes.lignes[0];
  }
  if (filtres.length) resultat.comparaisons = filtres.map(f => {
    const autres = filtres.filter(x => x !== f);
    const lignes = net(par(tous.filter(garder(autres)), f.champ));
    return { parmi: autres.map(nommer).join(', ') || 'toute l’entreprise', champ: CHAMPS[f.champ], ordre: 'du taux le plus haut au plus bas', lignes };
  });
  // Le nom du groupe est toujours donné, pour ne pas attribuer son détail à toute l'entreprise.
  resultat.detail_du_groupe = {
    groupe: noms.join(', ') || 'toute l’entreprise', effectif: zoom.length,
    criteres: Object.fromEntries(['OverTime', 'Anciennete', 'JobLevel', 'BusinessTravel', 'EnvironmentSatisfaction']
      .filter(c => c !== grouper && !filtres.some(f => f.champ === c)).map(c => [CHAMPS[c], net(par(zoom, c))]).filter(([, l]) => l.length > 1)),
  };
  return resultat;
}

const NOMBRES = /\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?(?=([ \u00a0\u202f]?%)?)/g;
const enNombre = t => +t.replace(/[ \u00a0\u202f]/g, '').replace(',', '.');

// Tout nombre écrit par Claude doit venir du calcul, et tout pourcentage d'un taux calculé.
function nombresInconnus(phrase, resultat) {
  const connus = new Set();
  const taux = new Set();
  (function parcourir(v, cle = '') {
    if (typeof v === 'number') (cle.endsWith('pct') ? taux : connus).add(v);
    else if (typeof v === 'string') for (const m of v.matchAll(NOMBRES)) connus.add(enNombre(m[0]));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) parcourir(x, k);
  })(resultat);
  // « 13,6 contre 11,4 % » : le premier taux n'est pas suivi du signe. Seul un nombre à virgule peut être lu ainsi.
  const connu = m => (m[1] ? taux : connus).has(enNombre(m[0])) || (!m[1] && /[.,]\d/.test(m[0]) && taux.has(enNombre(m[0])));
  return [...phrase.matchAll(NOMBRES)].filter(m => !connu(m)).map(m => m[0] + (m[1] || ''));
}

const propre = t => String(t || '').replace(/\s*[—|]\s*/g, ', ').replace(/'/g, '’').replace(/\b(\d)(\d{3})\b/g, '$1\u00a0$2').trim();

// Limites gardées en mémoire, par instance du serveur : elles freinent les abus sans être un
// plafond absolu. Le vrai plafond est le crédit prépayé du compte Anthropic.
const HEURE = 3600000;
function creerLimite({ parVisiteur = 15, parJour = 300 } = {}) {
  const visiteurs = new Map();
  let jour = { debut: 0, n: 0 };
  return visiteur => {
    const t = Date.now();
    if (t - jour.debut > 24 * HEURE) jour = { debut: t, n: 0 };
    for (const [v, dates] of visiteurs) if (t - dates.at(-1) > HEURE) visiteurs.delete(v);
    const dates = (visiteurs.get(visiteur) || []).filter(d => t - d < HEURE);
    if (jour.n >= parJour) return 'jour';
    if (dates.length >= parVisiteur) return 'visiteur';
    jour.n++;
    visiteurs.set(visiteur, [...dates, t]);
    return null;
  };
}

module.exports = { CHAMPS, MODELE, QUESTION_MAX, Refus, calculer, creerLimite, enFrancais, nombresInconnus, nommer, propre };
