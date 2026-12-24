// Textes rédigés par les agents dans Airtable (table « ibm hr »).
// Les analyses de Sentinelle datent d'avant le barème : elles citent d'anciens
// scores. On ne garde que l'analyse et la recommandation, et on écarte tout texte
// qui cite encore un score ou un niveau, note sur 5 au lieu de 4 ou signale
// des données manquantes ou un modèle non rempli (« [short HR insight] »). Même chose
// s'il évoque des heures supplémentaires pour un salarié qui n'en fait pas.
const DOUTEUX = /\bscores?\b|risk level|\b(very )?(critical|high|elevated|moderate|medium|low)[- ](attrition |burnout |flight |turnover |departure )?risk\b|\d\s*\/\s*(5|10|100)\b|out of (5|five)\b|incomplete|missing|insufficient|not provided|unavailable|unable to|cannot|invalid|"error"|[[\]]/i;
// Phrases qui supposent des heures supplémentaires, une fois retirées les négations.
const SANS_HEURES = /\b(no|without|lack of|absence of|not working)( \w+)? overtime\b/gi;

const nettoyer = t => t.replace(/[*#`]+/g, '').replace(/\s+/g, ' ').trim();

function lireTexteSentinelle(fiche, faitDesHeures = true) {
  const brut = typeof fiche.AI_Insights === 'string' ? nettoyer(fiche.AI_Insights) : '';
  const m = brut.match(/\binsights?\s*:\s*(.+?)\s*\brecommendations?\s*:\s*(.+)$/i);
  if (!m || DOUTEUX.test(m[1]) || DOUTEUX.test(m[2])) return null;
  if (!faitDesHeures && /overtime/i.test(`${m[1]} ${m[2]}`.replace(SANS_HEURES, ''))) return null;
  return {
    analyse: m[1],
    recommandation: m[2],
    date: fiche.Last_AI_Analysis || null,
    // Sans date, le texte vient des premiers essais de Sentinelle.
    ancienneAnalyse: !fiche.Last_AI_Analysis
  };
}

// Compass décrit un parcours : son « score de proximité » n'est pas un score de risque.
function lireTexteCompass(fiche) {
  const texte = typeof fiche.Trajectoire_Analysis === 'string' ? nettoyer(fiche.Trajectoire_Analysis) : '';
  if (!texte || /[[\]]|"error"/i.test(texte)) return null;
  return { texte, date: fiche.Last_Trajectoire_Analysis || null };
}

module.exports = { lireTexteSentinelle, lireTexteCompass };
