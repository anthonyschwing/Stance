// Textes rédigés par les agents dans Airtable (table « ibm hr »).
// Seuls comptent ceux du workflow N8N : les plus anciens contredisent souvent le
// barème. AGENTS_N8N_DEPUIS fixe la date de départ ; sans elle, aucun texte.
const FORMAT_DATE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/;

// « 2027-01-05 » (minuit UTC) ou « 2027-01-05T14:30:00Z ». Tout autre format est
// refusé : « 05/01/2027 » serait lu comme le 1er mai.
function lireDateDepart(valeur) {
  const texte = String(valeur || '').trim();
  return FORMAT_DATE.test(texte) && !Number.isNaN(Date.parse(texte)) ? new Date(texte) : null;
}

// Compass n'enregistre que le jour : on compare alors les jours.
function estDuWorkflow(date, depuis) {
  if (!depuis || typeof date !== 'string' || Number.isNaN(Date.parse(date))) return false;
  if (date.length === 10) return date >= depuis.toISOString().slice(0, 10);
  return Date.parse(date) >= depuis.getTime();
}

const sansMarques = t => (typeof t === 'string' ? t.replace(/[*#`]+/g, '') : '');
const enLigne = t => t.replace(/\s+/g, ' ').trim() || null;

// AI_Insights : analyse (facultative), ligne vide, puis les raisons du score, déjà
// affichées avec les points.
const RAISONS = /^\s*(raisons du score\s*:|aucun facteur de risque du barème)/im;

// Lignes « - … » placées sous un titre, jusqu'au titre suivant.
function lireListe(texte, titre) {
  const lignes = texte.split(/\r?\n/).map(l => l.trim());
  const debut = lignes.findIndex(l => l.toLowerCase().replace(/\s*:$/, '') === titre);
  if (debut < 0) return [];
  const suite = lignes.slice(debut + 1);
  const fin = suite.findIndex(l => l && !l.startsWith('- '));
  return (fin < 0 ? suite : suite.slice(0, fin)).map(l => enLigne(l.slice(2))).filter(Boolean);
}

// HR_Recommendation : « Pistes possibles : » puis « Questions possibles : », en listes.
// Seuls les risques élevés et critiques en ont ; sans elles, rien à afficher.
function lireTexteSentinelle(fiche, depuis) {
  if (!estDuWorkflow(fiche.Last_AI_Analysis, depuis)) return null;
  const recommandation = sansMarques(fiche.HR_Recommendation);
  const pistes = lireListe(recommandation, 'pistes possibles');
  const questions = lireListe(recommandation, 'questions possibles');
  if (!pistes.length && !questions.length) return null;
  const analyse = enLigne(sansMarques(fiche.AI_Insights).split(RAISONS)[0]);
  return { analyse, pistes, questions, date: fiche.Last_AI_Analysis };
}

// Trajectoire_Analysis : analyse, ligne vide, puis « Piste : … ».
function lireTexteCompass(fiche, depuis) {
  if (!estDuWorkflow(fiche.Last_Trajectoire_Analysis, depuis)) return null;
  const [analyse, suite] = sansMarques(fiche.Trajectoire_Analysis).split(/^\s*piste\s*:/im);
  const texte = enLigne(analyse);
  const piste = enLigne(suite || '');
  if (!texte && !piste) return null;
  return { texte, piste, date: fiche.Last_Trajectoire_Analysis };
}

module.exports = { lireDateDepart, lireTexteSentinelle, lireTexteCompass };
