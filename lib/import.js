// Lecture du fichier d'un visiteur, dans son navigateur : colonnes reconnues, valeurs traduites
// vers les champs du barème. Rien n'est envoyé. Aucun accès au disque ni au réseau ici.
const { BAREME, GROUPE_MINIMUM } = require('./calculs');

const LIGNES_MAXIMUM = 20000;
const CRITERES_MINIMUM = 5;
const SERVICES_MAXIMUM = 12;
const MOITIE = 0.5;
// Au-delà d'une valeur illisible sur dix, on le signale : le score peut en être faussé.
const TROP_ILLISIBLE = 0.1;
const LIGNES_AVANT_ENTETE = 20;
// Ce que les exports écrivent à la place d'une case vide.
const VIDE = /^(?:[-–—?]+|n\/[acd]|n\.[acd]\.?|n[acd]|néant|#n\/a|#n\/d|null|nan|non renseigne|non renseigné|non communiqué)$/i;
const nettoyer = v => { const t = String(v ?? '').trim(); return VIDE.test(t) ? '' : t; };

const simplifier = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// ─── Traduire une valeur ─────────────────────────────────────────────────────
// Chaque lecteur rend un texte, ou undefined si la valeur n'est pas comprise.

const OUI = new Set(['oui', 'o', 'yes', 'y', 'true', 'vrai', '1', 'x']);
const NON = new Set(['non', 'n', 'no', 'false', 'faux', '0', 'aucune', 'aucun', 'jamais']);
const ouiNon = v => (OUI.has(simplifier(v)) ? 'Yes' : NON.has(simplifier(v)) ? 'No' : undefined);

const PARTI = new Set(['parti', 'partie', 'sorti', 'sortie', 'demission', 'demissionne', 'licencie', 'depart', 'left', 'inactif']);
const PRESENT = new Set(['present', 'presente', 'actif', 'active', 'en poste', 'en activite', 'employed']);
const DATE = /^\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}/;

// Une date en jours, ou undefined. Jour d'abord, sauf si la colonne prouve le contraire (« 03/28/2025 »).
function lireDate(v, moisDabord = false) {
  const m = String(v).trim().match(/^(\d{1,4})[/.-](\d{1,2})[/.-](\d{1,4})(?:[ T].*)?$/);
  if (!m) return undefined;
  let [a, b, c] = m.slice(1).map(Number);
  let [annee, mois, jour] = m[1].length === 4 ? [a, b, c] : moisDabord ? [c, a, b] : [c, b, a];
  if (annee < 100) annee += annee > 50 ? 1900 : 2000;
  const d = new Date(Date.UTC(annee, mois - 1, jour));
  return d.getUTCMonth() === mois - 1 && d.getUTCDate() === jour ? d.getTime() / 86400000 : undefined;
}
const estMoisDabord = valeurs => {
  const p = valeurs.map(v => v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-]\d{2,4}/)).filter(Boolean);
  return p.some(m => +m[2] > 12) && !p.some(m => +m[1] > 12);
};
const aujourdhui = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000; };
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
// « 3 ans et 4 mois », « 18 mois » : le nombre d'années entières.
const annees = v => {
  const m = simplifier(v).match(/^(?:(\d+) (?:ans?|annees?))?(?: et)? ?(?:(\d+) mois)?$/);
  return m && (m[1] || m[2]) ? entier(0, 60)(Number(m[1] ?? 0) + Math.floor(Number(m[2] ?? 0) / 12)) : entier(0, 60)(v);
};
// Un nombre d'heures compte comme oui dès qu'il dépasse zéro.
const heures = v => {
  const n = nombre(String(v).replace(/\s*h(?:eures?)?$/i, ''));
  return ouiNon(v) ?? (n === undefined ? undefined : n > 0 ? 'Yes' : 'No');
};
const note = v => {
  const n = nombre(v);
  return n !== undefined && Number.isInteger(n) && n >= 1 && n <= 4 ? String(n) : undefined;
};
const MOTS = [
  [/^(tres (insatisf|mauvais|faible|mal)|pas du tout)/, '1'],
  [/^(insatisf|mauvais|faible|peu |plutot (insatisf|mauvais|faible|pas))/, '2'],
  [/^(tres |excellent|tout a fait)/, '4'],
  [/^(satisf|bon|plutot |assez |moyen|neutre|correct)/, '3'],
];
const ECHELLES = [4, 5, 10, 20, 100];
const nombreNote = v => nombre(String(v).replace(/\s*%$/, '').replace(/\s*\/\s*\d+$/, ''));
// De l'échelle du fichier vers 1 à 4 : le bas reste 1, le haut devient 4.
const noteSur = echelle => v => {
  const n = nombreNote(v);
  if (n === undefined) return MOTS.find(([mot]) => mot.test(simplifier(v)))?.[1];
  if (n > echelle || (n < 1 && echelle < 10)) return undefined;
  return String(Math.max(1, Math.round(1 + ((n - 1) * 3) / (echelle - 1))));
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

const NOTE_ATTENDUE = 'des notes, par exemple de 1 à 4 ou de 1 à 5';
const CHAMPS = [
  { cle: 'Department', groupe: 'indispensable', libelle: 'Service', attendu: 'un nom de service', lire: texte,
    noms: ['service', 'departement', 'department', 'direction', 'equipe', 'pole', 'entite'] },
  { cle: 'Attrition', groupe: 'indispensable', libelle: 'A quitté l’entreprise', attendu: 'oui ou non, ou une date de départ', lire: depart,
    noms: ['attrition', 'a quitte l entreprise', 'a quitte', 'parti', 'depart', 'sorti', 'statut', 'date de depart', 'date de sortie', 'date depart', 'date sortie', 'left'] },
  { cle: 'YearsAtCompany', groupe: 'indispensable', critere: 'anciennete', libelle: 'Ancienneté', attendu: 'un nombre d’années, ou une date d’embauche', lire: annees, sauf: /poste|fonction/,
    noms: ['yearsatcompany', 'anciennete', 'anciennete annees', 'anciennete en annees', 'annees d anciennete', 'years at company',
      'date d embauche', 'date embauche', 'date d entree', 'date entree', 'date d arrivee', 'date debut contrat', 'date de debut de contrat', 'embauche', 'hire date', 'start date'] },
  { cle: 'OverTime', groupe: 'score', critere: 'heures', libelle: 'Heures supplémentaires', attendu: 'oui ou non, ou un nombre d’heures', lire: heures,
    noms: ['overtime', 'heures supplementaires', 'heures supp', 'heures sup', 'fait des heures supplementaires', 'over time'] },
  { cle: 'JobLevel', groupe: 'score', critere: 'niveau', libelle: 'Niveau de poste', attendu: 'un nombre, 1 pour le premier niveau', lire: entier(1, 20),
    noms: ['joblevel', 'niveau de poste', 'niveau du poste', 'niveau', 'niveau hierarchique', 'job level'] },
  { cle: 'WorkLifeBalance', groupe: 'score', critere: 'equilibre', libelle: 'Équilibre de vie', attendu: NOTE_ATTENDUE, lire: note, note: true,
    noms: ['worklifebalance', 'equilibre de vie', 'equilibre', 'equilibre vie pro vie perso', 'equilibre vie professionnelle', 'work life balance'] },
  { cle: 'StockOptionLevel', groupe: 'score', critere: 'actions', libelle: 'Stock-options', attendu: 'un nombre, ou oui et non', lire: actions,
    noms: ['stockoptionlevel', 'stock options', 'stock option', 'actions', 'niveau de stock options', 'stock option level'] },
  { cle: 'EnvironmentSatisfaction', groupe: 'score', critere: 'environnement', libelle: 'Environnement de travail', attendu: NOTE_ATTENDUE, lire: note, note: true,
    noms: ['environmentsatisfaction', 'environnement de travail', 'environnement', 'satisfaction environnement', 'environment satisfaction'] },
  { cle: 'BusinessTravel', groupe: 'score', critere: 'deplacements', libelle: 'Déplacements', attendu: 'fréquents, rares ou aucun', lire: deplacements,
    noms: ['businesstravel', 'deplacements', 'deplacements professionnels', 'frequence des deplacements', 'business travel'] },
  { cle: 'JobSatisfaction', groupe: 'score', critere: 'satisfaction', libelle: 'Satisfaction au travail', attendu: NOTE_ATTENDUE, lire: note, note: true,
    noms: ['jobsatisfaction', 'satisfaction au travail', 'satisfaction', 'satisfaction poste', 'job satisfaction'] },
  { cle: 'YearsSinceLastPromotion', groupe: 'score', critere: 'promotion', libelle: 'Années depuis la dernière promotion', attendu: 'un nombre d’années', lire: entier(0, 60),
    noms: ['yearssincelastpromotion', 'annees depuis la derniere promotion', 'annees depuis promotion', 'derniere promotion', 'years since last promotion'] },
  { cle: 'JobInvolvement', groupe: 'score', critere: 'implication', libelle: 'Implication', attendu: NOTE_ATTENDUE, lire: note, note: true,
    noms: ['jobinvolvement', 'implication', 'engagement', 'job involvement'] },
  { cle: 'EmployeeNumber', groupe: 'fiche', libelle: 'Numéro du salarié', attendu: 'un nombre, différent pour chacun', lire: v => (/^[1-9]\d{0,6}$/.test(String(v).trim()) ? String(v).trim() : undefined),
    noms: ['employeenumber', 'matricule', 'numero', 'numero du salarie', 'numero salarie', 'id', 'identifiant', 'employee number', 'employee id'] },
  { cle: 'JobRole', groupe: 'fiche', libelle: 'Poste', attendu: 'un intitulé de poste', lire: texte,
    noms: ['jobrole', 'poste', 'intitule du poste', 'intitule de poste', 'metier', 'fonction', 'emploi', 'job role', 'job title'] },
  { cle: 'RelationshipSatisfaction', groupe: 'fiche', libelle: 'Relations de travail', attendu: NOTE_ATTENDUE, lire: note, note: true,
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

const correspondExact = (nom, alias) => nom === alias;
const correspondContenu = (nom, alias) => (alias.includes(' ') || alias.length >= 9) && ` ${nom} `.includes(` ${alias} `);

// Combien de données Stance reconnaît dans une ligne : la ligne des noms de colonnes est la plus reconnue.
function compterColonnes(ligne) {
  const noms = ligne.map(simplifier).filter(Boolean);
  return CHAMPS.filter(c => c.noms.some(a => noms.some(n => correspondExact(n, a) || correspondContenu(n, a)))).length;
}

function trouverEntete(lignes) {
  const debut = lignes.slice(0, LIGNES_AVANT_ENTETE);
  const scores = debut.map(compterColonnes);
  const meilleur = Math.max(...scores);
  if (meilleur >= 2) return scores.indexOf(meilleur);
  return Math.max(0, debut.findIndex(l => l.filter(v => nettoyer(v) !== '').length >= 2));
}

// Lignes brutes vers un tableau. Un titre ou des lignes vides au-dessus des colonnes sont sautés.
function versTableau(lignes) {
  const remplies = lignes.filter(l => l.some(v => String(v ?? '').trim() !== ''));
  if (remplies.length === 0) throw new FichierIllisible('Ce fichier est vide.');
  const sautees = trouverEntete(remplies);
  const [entete, ...suite] = remplies.slice(sautees);
  if (entete.filter(v => String(v ?? '').trim() !== '').length < 2) throw new FichierIllisible('Stance ne reconnaît pas de colonnes dans ce fichier.');
  if (suite.length < GROUPE_MINIMUM) throw new FichierIllisible(`Il faut au moins ${GROUPE_MINIMUM} salariés, un par ligne. Ce fichier en contient ${suite.length}.`);
  if (suite.length > LIGNES_MAXIMUM) throw new FichierIllisible(`Ce fichier dépasse ${LIGNES_MAXIMUM.toLocaleString('fr-FR')} lignes.`);
  const vus = new Map();
  const colonnes = entete.map((nom, i) => {
    const propre = String(nom ?? '').trim().replace(/\s+/g, ' ') || `Colonne ${i + 1}`;
    const n = (vus.get(propre) ?? 0) + 1;
    vus.set(propre, n);
    return n === 1 ? propre : `${propre} (${n})`;
  });
  return { colonnes, sautees, lignes: suite.map(l => colonnes.map((_, i) => nettoyer(l[i]))) };
}

// ─── Lire une colonne selon ce qu'elle contient ──────────────────────────────

const valeursDe = (tableau, i) => tableau.lignes.map(l => l[i]);

// Échelle d'une colonne de notes : écrite dans son nom, sinon déduite des valeurs.
function echelleDe(nom, valeurs) {
  const nombres = valeurs.map(nombreNote).filter(n => n !== undefined);
  // Une faute de frappe ne doit pas changer toute l'échelle.
  const tolerance = Math.floor(nombres.length * 0.02);
  const tient = e => nombres.filter(n => n > e).length <= tolerance;
  const [, dite] = ` ${nom.toLowerCase().replace(/[()]/g, ' ')} `.match(/(?:\/\s*|sur\s+|[01]\s*(?:à|a|-|–)\s*)(4|5|10|20|100)(?=\s)/) ?? [];
  const lue = ECHELLES.find(tient);
  return dite && tient(+dite) ? { echelle: +dite, sure: true } : { echelle: lue ?? 100, sure: false };
}

// Dans un même questionnaire, personne n'a parfois mis la note la plus haute à une question.
function echelle(tableau, i, choix) {
  const e = echelleDe(tableau.colonnes[i], valeursDe(tableau, i));
  if (e.sure || e.echelle !== 4) return e.echelle;
  const autres = CHAMPS.filter(c => c.note && choix[c.cle]).map(c => tableau.colonnes.indexOf(choix[c.cle])).filter(k => k >= 0 && k !== i);
  return autres.some(k => echelleDe(tableau.colonnes[k], valeursDe(tableau, k)).echelle === 5) ? 5 : 4;
}

const DATES_DE_DEPART = ['date de depart', 'date depart', 'date de sortie', 'date sortie', 'date de fin', 'date de fin de contrat', 'exit date', 'termination date'];

// Rend de quoi lire la colonne i : lire(valeur, ligne), une remarque, et si une case vide a un sens.
function lecteur(champ, tableau, i, choix) {
  const valeurs = valeursDe(tableau, i).filter(v => v !== '');
  const dates = valeurs.filter(v => DATE.test(v)).length;

  if (champ.cle === 'Attrition' && dates > 0) {
    // Case vide, ou date à venir : la personne est toujours là.
    const mois = estMoisDabord(valeurs), jour = aujourdhui();
    const futures = valeurs.filter(v => lireDate(v, mois) > jour).length;
    return {
      videCompris: true,
      lire: v => (lireDate(v, mois) > jour ? 'No' : champ.lire(v)),
      remarque: futures ? `${futures.toLocaleString('fr-FR')} départ${futures > 1 ? 's' : ''} à venir : ces salariés comptent comme présents.` : null,
    };
  }

  if (champ.cle === 'YearsAtCompany' && dates > valeurs.length * MOITIE) {
    const mois = estMoisDabord(valeurs), jour = aujourdhui();
    const iDepart = tableau.colonnes.indexOf(choix.Attrition);
    const parti = iDepart < 0 ? null : lecteur(CHAMPS.find(c => c.cle === 'Attrition'), tableau, iDepart, choix);
    const estSorti = ligne => (parti && ligne[iDepart] !== '' ? parti.lire(ligne[iDepart]) === 'Yes' : false);
    const iFin = parti?.videCompris ? iDepart : tableau.colonnes.findIndex((n, k) => k !== i && DATES_DE_DEPART.includes(simplifier(n)));
    const moisFin = iFin >= 0 && estMoisDabord(valeursDe(tableau, iFin));
    // Sans date de départ, l'ancienneté d'un parti continuerait de monter : mieux vaut ne rien calculer.
    const sortis = tableau.lignes.filter(estSorti);
    const sansDate = sortis.filter(l => iFin < 0 || lireDate(l[iFin], moisFin) === undefined).length;
    return {
      lire: (v, ligne) => {
        const debut = lireDate(v, mois);
        const fin = estSorti(ligne) ? (iFin < 0 ? undefined : lireDate(ligne[iFin], moisFin)) : jour;
        return debut === undefined || fin === undefined || fin < debut ? undefined : entier(0, 60)(Math.floor((fin - debut) / 365.25));
      },
      remarque: 'Ancienneté calculée depuis la date d’embauche, jusqu’à aujourd’hui ou jusqu’au départ.',
      refus: sansDate > sortis.length * TROP_ILLISIBLE ? 'Non utilisée : pour calculer l’ancienneté depuis l’embauche, il faut aussi la date de départ de ceux qui sont partis.' : null,
    };
  }

  if (champ.note) {
    const e = echelle(tableau, i, choix);
    return { lire: noteSur(e), echelle: e, remarque: e === 4 ? null : `Notes sur ${e}, ramenées à une échelle de 1 à 4.` };
  }

  if (champ.cle === 'OverTime' && valeurs.some(v => ouiNon(v) === undefined && heures(v) !== undefined)) {
    return { lire: champ.lire, remarque: 'Heures supplémentaires en nombre : au-dessus de zéro, Stance retient « oui ».' };
  }
  return { lire: champ.lire };
}

// ─── Reconnaître les colonnes ────────────────────────────────────────────────

function examiner(champ, tableau, colonne, choix = {}) {
  const i = tableau.colonnes.indexOf(colonne);
  if (i < 0) return null;
  const { lire, remarque = null, refus = null, videCompris = false, echelle: sur = null } = lecteur(champ, tableau, i, choix);
  let lues = 0, vides = 0, illisible = null, illisibles = 0;
  const exemples = [];
  for (const ligne of tableau.lignes) {
    const v = ligne[i];
    if (v === '') { if (videCompris) lues++; else vides++; continue; }
    const vu = v.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1');
    if (exemples.length < 3 && !exemples.includes(vu)) exemples.push(vu);
    if (lire(v, ligne) === undefined) { illisibles++; illisible ??= v; } else lues++;
  }
  const utilisable = !refus && lues >= tableau.lignes.length * MOITIE;
  return { lues, vides, illisibles, illisible, exemples, remarque, refus, echelle: sur, utilisable, douteux: utilisable && illisibles > (lues + illisibles) * TROP_ILLISIBLE };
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
        const i = noms.findIndex((n, k) => !prises.has(k) && correspond(n, alias) && !champ.sauf?.test(n) && examiner(champ, tableau, tableau.colonnes[k], choix).utilisable);
        if (i < 0) continue;
        choix[champ.cle] = tableau.colonnes[i];
        prises.add(i);
        break;
      }
    }
  };
  essayer(correspondExact);
  essayer(correspondContenu);
  return choix;
}

// Une ligne copiée deux fois n'est retirée que si un numéro de salarié prouve que c'est la même personne.
function lireLignes(tableau, choix, examens) {
  const actifs = CHAMPS.filter(c => examens[c.cle]?.utilisable).map(c => {
    const i = tableau.colonnes.indexOf(choix[c.cle]);
    return { cle: c.cle, i, ...lecteur(c, tableau, i, choix) };
  });
  const iNumero = examens.EmployeeNumber?.utilisable ? tableau.colonnes.indexOf(choix.EmployeeNumber) : -1;
  const copies = new Set(), numeros = new Set();
  let ignorees = 0, doublons = 0, numerosRepetes = 0;
  const fiches = [];
  for (const ligne of tableau.lignes) {
    const fiche = {};
    for (const { cle, i, lire, videCompris } of actifs) {
      const v = ligne[i] === '' ? (videCompris ? 'No' : undefined) : lire(ligne[i], ligne);
      // Une donnée absente n'est pas un zéro : le champ n'existe pas, et aucun critère ne s'applique.
      if (v !== undefined) fiche[cle] = v;
    }
    if (!fiche.Department || !fiche.Attrition || fiche.YearsAtCompany === undefined) { ignorees++; continue; }
    if (iNumero >= 0 && ligne[iNumero] !== '') {
      const copie = ligne.join('\u0001');
      if (copies.has(copie)) { doublons++; continue; }
      copies.add(copie);
      if (numeros.has(ligne[iNumero])) numerosRepetes++;
      numeros.add(ligne[iNumero]);
    }
    fiches.push(fiche);
  }
  return { fiches, ignorees, doublons, numerosRepetes, ecritures: regrouper(fiches) };
}

// « RESTAURATION » et « Restauration » sont un seul service : l'écriture la plus fréquente l'emporte.
function regrouper(fiches) {
  const groupes = new Map();
  for (const { Department: d } of fiches) {
    const cle = simplifier(d);
    const g = groupes.get(cle) ?? groupes.set(cle, new Map()).get(cle);
    g.set(d, (g.get(d) ?? 0) + 1);
  }
  const retenus = new Map([...groupes].map(([cle, g]) => [cle, [...g].sort((a, b) => b[1] - a[1])[0][0]]));
  for (const f of fiches) f.Department = retenus.get(simplifier(f.Department));
  return [...groupes.values()].filter(g => g.size > 1).length;
}

const compte = (n, un, plusieurs) => `${n.toLocaleString('fr-FR')} ${n > 1 ? plusieurs : un}`;

// Tout ce que Stance a adapté ou écarté, en phrases : rien ne doit être corrigé en silence.
function remarquer(tableau, examens, l) {
  const r = [];
  const parEchelle = new Map();
  for (const c of CHAMPS) {
    const e = examens[c.cle];
    if (e?.utilisable && e.echelle && e.echelle !== 4) parEchelle.set(e.echelle, (parEchelle.get(e.echelle) ?? 0) + 1);
  }
  for (const [e, n] of parEchelle) r.push(`${n > 1 ? `${n} colonnes de notes sont` : 'Une colonne de notes est'} sur ${e} : Stance les ramène à une échelle de 1 à 4.`.replace(/^(Une.*)les ramène/, '$1la ramène'));
  for (const cle of ['Attrition', 'YearsAtCompany', 'OverTime']) if (examens[cle]?.utilisable && examens[cle].remarque) r.push(examens[cle].remarque);
  if (tableau.sautees) r.push(`${compte(tableau.sautees, 'ligne sautée', 'lignes sautées')} au-dessus des noms de colonnes.`);
  if (l.doublons) r.push(`${compte(l.doublons, 'ligne en double retirée', 'lignes en double retirées')}.`);
  if (l.numerosRepetes) r.push(`${compte(l.numerosRepetes, 'numéro de salarié revient', 'numéros de salarié reviennent')} avec des informations différentes : chaque ligne compte pour une personne. À vérifier dans votre fichier.`);
  if (l.ecritures) r.push(`${compte(l.ecritures, 'service écrit de plusieurs façons, regroupé', 'services écrits de plusieurs façons, regroupés')}.`);
  if (l.ignorees) r.push(`${compte(l.ignorees, 'ligne écartée', 'lignes écartées')} : il y manque le service, le départ ou l’ancienneté.`);
  return r;
}

function examinerTout(tableau, choix) {
  const examens = Object.fromEntries(CHAMPS.map(c => [c.cle, choix[c.cle] ? examiner(c, tableau, choix[c.cle], choix) : null]));
  const manquants = CHAMPS.filter(c => c.groupe === 'indispensable' && !examens[c.cle]?.utilisable).map(c => c.libelle);
  const criteresAbsents = CHAMPS.filter(c => c.critere && !examens[c.cle]?.utilisable).map(c => c.critere);
  const criteres = BAREME.length - criteresAbsents.length;
  const perdus = BAREME.filter(c => criteresAbsents.includes(c.cle)).reduce((s, c) => s + c.points, 0);
  return { examens, manquants, criteresAbsents, criteres, scoreMaximum: 100 - perdus, pret: manquants.length === 0 && criteres >= CRITERES_MINIMUM };
}

// Ce qui manque, ce qui empêche le calcul, et ce que Stance a adapté, avant de lancer.
function verifier(tableau, choix) {
  const v = examinerTout(tableau, choix);
  const douteux = CHAMPS.filter(c => v.examens[c.cle]?.douteux).map(c => c.libelle);
  return { ...v, douteux, remarques: v.manquants.length ? [] : remarquer(tableau, v.examens, lireLignes(tableau, choix, v.examens)) };
}

// ─── Traduire le fichier ─────────────────────────────────────────────────────

function convertir(tableau, choix) {
  const { examens, criteresAbsents, scoreMaximum } = examinerTout(tableau, choix);
  // Seules les colonnes choisies sont gardées ; les autres (un nom, par exemple) ne sont jamais reprises.
  const { fiches, ignorees, doublons } = lireLignes(tableau, choix, examens);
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
  return { fiches, services: gardes.map(n => ({ cle: n, libelle: n })), ignorees, doublons, renumerotes, criteresAbsents, scoreMaximum };
}

module.exports = { CHAMPS, FichierIllisible, decoder, lireCsv, versTableau, compterColonnes, examiner, proposer, verifier, convertir };
