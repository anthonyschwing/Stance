// Lecture du fichier d'un visiteur, dans son navigateur : colonnes reconnues, valeurs traduites
// vers les champs du barème. Rien n'est envoyé. Aucun accès au disque ni au réseau ici.
const { BAREME, GROUPE_MINIMUM } = require('./calculs');

const LIGNES_MAXIMUM = 20000;
const CRITERES_MINIMUM = 5;
const SERVICES_MAXIMUM = 12;
const MOITIE = 0.5;

const simplifier = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// ─── Traduire une valeur ─────────────────────────────────────────────────────
// Chaque lecteur rend un texte, ou undefined si la valeur n'est pas comprise.

const OUI = new Set(['oui', 'o', 'yes', 'y', 'true', 'vrai', '1', 'x']);
const NON = new Set(['non', 'n', 'no', 'false', 'faux', '0', 'aucune', 'aucun', 'jamais']);
const ouiNon = v => (OUI.has(simplifier(v)) ? 'Yes' : NON.has(simplifier(v)) ? 'No' : undefined);

const PARTI = new Set(['parti', 'partie', 'sorti', 'sortie', 'demission', 'demissionne', 'licencie', 'depart', 'left', 'inactif']);
const PRESENT = new Set(['present', 'presente', 'actif', 'active', 'en poste', 'en activite', 'employed']);
const DATE = /^\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}/;
const depart = v => {
  const s = simplifier(v);
  if (PARTI.has(s) || DATE.test(String(v).trim())) return 'Yes';
  return PRESENT.has(s) ? 'No' : ouiNon(v);
};

const nombre = v => {
  const m = String(v).trim().replace(/[\s\u00a0\u202f]/g, '').replace(',', '.').match(/^(\d+(?:\.\d+)?)(?:ans?|annees?|années?)?$/i);
  return m ? Number(m[1]) : undefined;
};
const entier = (min, max) => v => {
  const n = nombre(v);
  if (n === undefined) return undefined;
  const e = Math.floor(n);
  return e >= min && e <= max ? String(e) : undefined;
};
const note = v => {
  const n = nombre(v);
  return n !== undefined && Number.isInteger(n) && n >= 1 && n <= 4 ? String(n) : undefined;
};
const actions = v => ({ Yes: '1', No: '0' })[/^\d/.test(String(v).trim()) ? '' : ouiNon(v)] ?? entier(0, 1000)(v);
const deplacements = v => {
  const s = simplifier(v);
  if (/^(travel )?(frequen|souvent|regulier)/.test(s)) return 'Travel_Frequently';
  if (/^(travel )?(rare|parfois|occasion)/.test(s)) return 'Travel_Rarely';
  if (/^(non|aucun|jamais|no)\b/.test(s)) return 'Non-Travel';
  return undefined;
};
const texte = v => String(v).trim().slice(0, 80) || undefined;

// ─── Les données que Stance sait lire ────────────────────────────────────────
// critere : la ligne du barème qui en dépend.

const NOTE_ATTENDUE = 'des notes de 1 à 4';
const CHAMPS = [
  { cle: 'Department', groupe: 'indispensable', libelle: 'Service', attendu: 'un nom de service', lire: texte,
    noms: ['service', 'departement', 'department', 'direction', 'equipe', 'pole', 'entite'] },
  { cle: 'Attrition', groupe: 'indispensable', libelle: 'A quitté l’entreprise', attendu: 'oui ou non, ou une date de départ', lire: depart,
    noms: ['attrition', 'a quitte l entreprise', 'a quitte', 'parti', 'depart', 'sorti', 'statut', 'date de depart', 'date de sortie', 'date depart', 'date sortie', 'left'] },
  { cle: 'YearsAtCompany', groupe: 'indispensable', critere: 'anciennete', libelle: 'Ancienneté', attendu: 'un nombre d’années', lire: entier(0, 60),
    noms: ['yearsatcompany', 'anciennete', 'anciennete annees', 'anciennete en annees', 'annees d anciennete', 'years at company'] },
  { cle: 'OverTime', groupe: 'score', critere: 'heures', libelle: 'Heures supplémentaires', attendu: 'oui ou non', lire: ouiNon,
    noms: ['overtime', 'heures supplementaires', 'heures supp', 'heures sup', 'fait des heures supplementaires', 'over time'] },
  { cle: 'JobLevel', groupe: 'score', critere: 'niveau', libelle: 'Niveau de poste', attendu: 'un nombre, 1 pour le premier niveau', lire: entier(1, 20),
    noms: ['joblevel', 'niveau de poste', 'niveau du poste', 'niveau', 'niveau hierarchique', 'job level'] },
  { cle: 'WorkLifeBalance', groupe: 'score', critere: 'equilibre', libelle: 'Équilibre de vie', attendu: NOTE_ATTENDUE, lire: note,
    noms: ['worklifebalance', 'equilibre de vie', 'equilibre', 'equilibre vie pro vie perso', 'equilibre vie professionnelle', 'work life balance'] },
  { cle: 'StockOptionLevel', groupe: 'score', critere: 'actions', libelle: 'Stock-options', attendu: 'un nombre, ou oui et non', lire: actions,
    noms: ['stockoptionlevel', 'stock options', 'stock option', 'actions', 'niveau de stock options', 'stock option level'] },
  { cle: 'EnvironmentSatisfaction', groupe: 'score', critere: 'environnement', libelle: 'Environnement de travail', attendu: NOTE_ATTENDUE, lire: note,
    noms: ['environmentsatisfaction', 'environnement de travail', 'environnement', 'satisfaction environnement', 'environment satisfaction'] },
  { cle: 'BusinessTravel', groupe: 'score', critere: 'deplacements', libelle: 'Déplacements', attendu: 'fréquents, rares ou aucun', lire: deplacements,
    noms: ['businesstravel', 'deplacements', 'deplacements professionnels', 'frequence des deplacements', 'business travel'] },
  { cle: 'JobSatisfaction', groupe: 'score', critere: 'satisfaction', libelle: 'Satisfaction au travail', attendu: NOTE_ATTENDUE, lire: note,
    noms: ['jobsatisfaction', 'satisfaction au travail', 'satisfaction', 'satisfaction poste', 'job satisfaction'] },
  { cle: 'YearsSinceLastPromotion', groupe: 'score', critere: 'promotion', libelle: 'Années depuis la dernière promotion', attendu: 'un nombre d’années', lire: entier(0, 60),
    noms: ['yearssincelastpromotion', 'annees depuis la derniere promotion', 'annees depuis promotion', 'derniere promotion', 'years since last promotion'] },
  { cle: 'JobInvolvement', groupe: 'score', critere: 'implication', libelle: 'Implication', attendu: NOTE_ATTENDUE, lire: note,
    noms: ['jobinvolvement', 'implication', 'engagement', 'job involvement'] },
  { cle: 'EmployeeNumber', groupe: 'fiche', libelle: 'Numéro du salarié', attendu: 'un nombre, différent pour chacun', lire: v => (/^[1-9]\d{0,6}$/.test(String(v).trim()) ? String(v).trim() : undefined),
    noms: ['employeenumber', 'matricule', 'numero', 'numero du salarie', 'numero salarie', 'id', 'identifiant', 'employee number', 'employee id'] },
  { cle: 'JobRole', groupe: 'fiche', libelle: 'Poste', attendu: 'un intitulé de poste', lire: texte,
    noms: ['jobrole', 'poste', 'intitule du poste', 'intitule de poste', 'metier', 'fonction', 'emploi', 'job role', 'job title'] },
  { cle: 'RelationshipSatisfaction', groupe: 'fiche', libelle: 'Relations de travail', attendu: NOTE_ATTENDUE, lire: note,
    noms: ['relationshipsatisfaction', 'relations de travail', 'relations', 'relationship satisfaction'] },
  { cle: 'TotalWorkingYears', groupe: 'fiche', libelle: 'Expérience totale', attendu: 'un nombre d’années', lire: entier(0, 60),
    noms: ['totalworkingyears', 'experience totale', 'annees d experience', 'experience', 'total working years'] },
  { cle: 'Education', groupe: 'fiche', libelle: 'Niveau d’études', attendu: 'un nombre de 1 à 5', lire: entier(1, 5),
    noms: ['education', 'niveau d etudes', 'etudes', 'education level'] },
  { cle: 'TrainingTimesLastYear', groupe: 'fiche', libelle: 'Formations suivies l’an dernier', attendu: 'un nombre', lire: entier(0, 100),
    noms: ['trainingtimeslastyear', 'formations suivies l an dernier', 'formations suivies', 'formations', 'nombre de formations', 'training times last year'] },
];

// ─── Lire le fichier ─────────────────────────────────────────────────────────

class FichierIllisible extends Error {}

// CSV d'Excel français (points-virgules, accents Windows) comme CSV standard.
function decoder(octets) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(octets);
  } catch {
    return new TextDecoder('windows-1252').decode(octets);
  }
}

function lireCsv(contenu) {
  const t = contenu.replace(/^\uFEFF/, '');
  const premiere = t.slice(0, (t.search(/\r?\n/) + 1 || t.length + 1) - 1).replace(/"[^"]*"/g, '');
  const separateur = [';', ',', '\t'].map(s => [s, premiere.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  const lignes = [];
  let ligne = [], valeur = '', cite = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (cite) {
      if (c !== '"') valeur += c;
      else if (t[i + 1] === '"') { valeur += '"'; i++; }
      else cite = false;
    } else if (c === '"' && valeur === '') cite = true;
    else if (c === separateur) { ligne.push(valeur); valeur = ''; }
    else if (c === '\n') { ligne.push(valeur.replace(/\r$/, '')); lignes.push(ligne); ligne = []; valeur = ''; }
    else valeur += c;
  }
  if (valeur !== '' || ligne.length) { ligne.push(valeur.replace(/\r$/, '')); lignes.push(ligne); }
  return lignes;
}

// Lignes brutes vers un tableau : la première ligne remplie donne les noms de colonnes.
function versTableau(lignes) {
  const remplies = lignes.filter(l => l.some(v => String(v ?? '').trim() !== ''));
  if (remplies.length === 0) throw new FichierIllisible('Ce fichier est vide.');
  const [entete, ...suite] = remplies;
  if (entete.length < 2) throw new FichierIllisible('Stance ne reconnaît pas de colonnes dans ce fichier.');
  if (suite.length < GROUPE_MINIMUM) throw new FichierIllisible(`Il faut au moins ${GROUPE_MINIMUM} salariés, un par ligne. Ce fichier en contient ${suite.length}.`);
  if (suite.length > LIGNES_MAXIMUM) throw new FichierIllisible(`Ce fichier dépasse ${LIGNES_MAXIMUM.toLocaleString('fr-FR')} lignes.`);
  const vus = new Map();
  const colonnes = entete.map((nom, i) => {
    const propre = String(nom ?? '').trim() || `Colonne ${i + 1}`;
    const n = (vus.get(propre) ?? 0) + 1;
    vus.set(propre, n);
    return n === 1 ? propre : `${propre} (${n})`;
  });
  return { colonnes, lignes: suite.map(l => colonnes.map((_, i) => String(l[i] ?? '').trim())) };
}

// ─── Reconnaître les colonnes ────────────────────────────────────────────────

// Colonne de dates de départ : une case vide veut dire « toujours là ».
const estDatee = (champ, valeurs) => champ.cle === 'Attrition' && valeurs.some(v => DATE.test(v));

function examiner(champ, tableau, colonne) {
  const i = tableau.colonnes.indexOf(colonne);
  if (i < 0) return null;
  const valeurs = tableau.lignes.map(l => l[i]);
  const datee = estDatee(champ, valeurs);
  let lues = 0, vides = 0, illisible = null, illisibles = 0;
  const exemples = [];
  for (const v of valeurs) {
    if (v === '') { if (datee) lues++; else vides++; continue; }
    if (exemples.length < 3 && !exemples.includes(v)) exemples.push(v);
    if (champ.lire(v) === undefined) { illisibles++; illisible ??= v; } else lues++;
  }
  return { lues, vides, illisibles, illisible, exemples, utilisable: lues >= valeurs.length * MOITIE };
}

// Correspondance proposée : nom exact d'abord, puis nom contenu ; toujours vérifiée sur les valeurs.
function proposer(tableau) {
  const choix = Object.fromEntries(CHAMPS.map(c => [c.cle, null]));
  const prises = new Set();
  const noms = tableau.colonnes.map(simplifier);
  const essayer = correspond => {
    for (const champ of CHAMPS) {
      if (choix[champ.cle]) continue;
      for (const alias of champ.noms) {
        const i = noms.findIndex((n, k) => !prises.has(k) && correspond(n, alias) && examiner(champ, tableau, tableau.colonnes[k]).utilisable);
        if (i < 0) continue;
        choix[champ.cle] = tableau.colonnes[i];
        prises.add(i);
        break;
      }
    }
  };
  essayer((nom, alias) => nom === alias);
  essayer((nom, alias) => (alias.includes(' ') || alias.length >= 9) && ` ${nom} `.includes(` ${alias} `));
  return choix;
}

// Ce qui manque ou ce qui empêche le calcul, avant de lancer.
function verifier(tableau, choix) {
  const examens = Object.fromEntries(CHAMPS.map(c => [c.cle, choix[c.cle] ? examiner(c, tableau, choix[c.cle]) : null]));
  const manquants = CHAMPS.filter(c => c.groupe === 'indispensable' && !examens[c.cle]?.utilisable).map(c => c.libelle);
  const criteresAbsents = CHAMPS.filter(c => c.critere && !examens[c.cle]?.utilisable).map(c => c.critere);
  const criteres = BAREME.length - criteresAbsents.length;
  const perdus = BAREME.filter(c => criteresAbsents.includes(c.cle)).reduce((s, c) => s + c.points, 0);
  return { examens, manquants, criteresAbsents, criteres, scoreMaximum: 100 - perdus, pret: manquants.length === 0 && criteres >= CRITERES_MINIMUM };
}

// ─── Traduire le fichier ─────────────────────────────────────────────────────

function convertir(tableau, choix) {
  const { examens, criteresAbsents, scoreMaximum } = verifier(tableau, choix);
  // Seules les colonnes choisies sont gardées ; les autres (un nom, par exemple) ne sont jamais lues.
  const actifs = CHAMPS.filter(c => examens[c.cle]?.utilisable).map(c => {
    const i = tableau.colonnes.indexOf(choix[c.cle]);
    return { ...c, i, datee: estDatee(c, tableau.lignes.map(l => l[i])) };
  });
  let ignorees = 0;
  const fiches = [];
  for (const ligne of tableau.lignes) {
    const fiche = {};
    for (const { cle, i, lire, datee } of actifs) {
      const v = ligne[i] === '' ? (datee ? 'No' : undefined) : lire(ligne[i]);
      // Une donnée absente n'est pas un zéro : le champ n'existe pas, et aucun critère ne s'applique.
      if (v !== undefined) fiche[cle] = v;
    }
    if (fiche.Department && fiche.Attrition && fiche.YearsAtCompany !== undefined) fiches.push(fiche);
    else ignorees++;
  }
  if (fiches.length < GROUPE_MINIMUM) throw new FichierIllisible(`Il faut au moins ${GROUPE_MINIMUM} salariés avec un service, un départ et une ancienneté lisibles.`);
  if (!fiches.some(f => f.Attrition === 'No')) throw new FichierIllisible('Tous les salariés de ce fichier sont partis : il n’y a personne à suivre.');

  // Numéros absents ou en double : on numérote dans l'ordre du fichier.
  const renumerotes = new Set(fiches.map(f => f.EmployeeNumber)).size < fiches.length || fiches.some(f => !f.EmployeeNumber);
  fiches.forEach((f, i) => {
    if (renumerotes) f.EmployeeNumber = String(i + 1);
    f.JobRole ??= 'Poste non précisé';
  });

  const effectifs = new Map();
  for (const f of fiches) effectifs.set(f.Department, (effectifs.get(f.Department) ?? 0) + 1);
  const noms = [...effectifs.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr')).map(([n]) => n);
  const gardes = noms.length > SERVICES_MAXIMUM ? noms.slice(0, SERVICES_MAXIMUM - 1) : noms;
  if (gardes.length < noms.length) {
    const garde = new Set(gardes);
    for (const f of fiches) if (!garde.has(f.Department)) f.Department = 'Autres services';
    gardes.push('Autres services');
  }
  return { fiches, services: gardes.map(n => ({ cle: n, libelle: n })), ignorees, renumerotes, criteresAbsents, scoreMaximum };
}

module.exports = { CHAMPS, FichierIllisible, decoder, lireCsv, versTableau, examiner, proposer, verifier, convertir };
