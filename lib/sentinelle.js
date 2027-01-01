// Sentinelle, l'agent qui enquête sur les départs. On lui donne un but et trois outils ; elle choisit ses étapes.
// Elle ne reçoit que des totaux de groupes d'au moins 20 personnes : jamais une fiche, jamais un salarié.
const { REGLES, erreursDe, lancerAgent, texte } = require('./agent');
const { propre } = require('./ask-stance');
const { lireFiches } = require('./demo');
const { OUTILS_CALCUL, executer } = require('./outils');
const { vueGroupes } = require('./groupes');

const ETAPES_MIN = 3;
const ETAPES_MAX = 7;

const CONSIGNE = `Tu es Sentinelle, l'agent de Stance qui enquête sur les départs de salariés pour une équipe RH. Ton but : trouver où les départs se concentrent, ce qui peut l'expliquer, et dire quoi faire ensuite.

Tu mènes l'enquête toi-même. À chaque tour, tu appelles un seul outil, tu lis le résultat, puis tu décides de la suite : creuser un groupe, vérifier si une explication tient ailleurs, écarter une fausse piste. Ne refais pas un calcul déjà fait. Vérifie ton explication avant de conclure, par exemple en regardant si elle tient aussi dans un autre groupe. Croise les critères : un service, puis son ancienneté, puis les conditions de travail de ce groupe. Conclus dès que tu en sais assez, après trois à six calculs.

Règles :
${REGLES}
- Un écart observé n'est pas une cause prouvée : parle d'hypothèse.
- Dis toujours ce que mesure un taux : « 27,3 % de départs avec heures supplémentaires, 8,6 % sans ».
- L'effectif d'un groupe compte les présents et les partis : ne les appelle pas salariés présents.`;

const OUTILS = [
  ...OUTILS_CALCUL,
  {
    name: 'conclure',
    description: 'Termine l’enquête et remet le compte rendu au RH.',
    input_schema: { type: 'object', required: ['constat', 'hypothese', 'verification', 'piste', 'question', 'limite'], properties: {
      constat: texte('Où les départs se concentrent, en une phrase de 30 mots au plus, avec son chiffre principal'),
      hypothese: texte('Ce qui peut l’expliquer, en une ou deux phrases courtes, avec trois chiffres au plus'),
      verification: texte('Ce que tu as vérifié ou écarté pour tester cette idée, en une phrase de 30 mots au plus, avec deux chiffres au plus'),
      piste: texte('Une action sur les conditions de travail, à étudier par le RH et le manager, en une phrase de 20 mots au plus, sans chiffre'),
      question: texte('Une seule question ouverte à poser à l’équipe concernée, 20 mots au plus, sans chiffre'),
      limite: texte('Ce que ces données ne permettent pas de dire, en une phrase de 20 mots au plus'),
      groupe: texte('Le groupe à regarder en premier, parmi les clés données dans la mission. Absent si aucun ne convient.'),
    } },
  },
];

const PARTIES = ['constat', 'hypothese', 'verification', 'piste', 'question', 'limite'];
function lireConclusion(brut, resultats, cles) {
  const c = Object.fromEntries(PARTIES.map(p => [p, propre(brut[p])]));
  const erreurs = PARTIES.filter(p => !c[p]).map(p => `${p} est vide`);
  for (const p of PARTIES) erreurs.push(...erreursDe(c[p], resultats).map(e => `${p} : ${e}`));
  if (/salariés? présents?/i.test(Object.values(c).join(' '))) erreurs.push('l’effectif compte aussi les salariés partis, n’écris pas salariés présents');
  return { conclusion: { ...c, groupe: cles.includes(brut.groupe) ? brut.groupe : null }, erreurs };
}

function ecrireMission(cle) {
  const { groupes } = vueGroupes(lireFiches());
  const cles = groupes.map(g => g.cle);
  const vise = groupes.find(g => g.cle === cle);
  const liste = groupes.map(g => `${g.cle} (${g.service}, ${g.tranche})`).join(' ; ');
  const but = vise
    ? `Mission : enquête sur le groupe ${vise.service}, ${vise.tranche} d'ancienneté. Pourquoi y part-on à ce rythme, et est-ce propre à ce groupe ?`
    : 'Mission : enquête sur toute l’entreprise. Où faut-il agir en premier, et pourquoi ?';
  return { cles, message: `${but}\n\nClés des groupes, pour la conclusion : ${liste}.` };
}

const existe = cle => ecrireMission().cles.includes(cle);

function enqueter({ groupe, surEtape, arret } = {}) {
  const { cles, message } = ecrireMission(groupe);
  return lancerAgent({
    consigne: CONSIGNE, outils: OUTILS, mission: message, executer, fin: 'conclure',
    relire: (brut, resultats) => lireConclusion(brut, resultats, cles),
    etapesMin: ETAPES_MIN, etapesMax: ETAPES_MAX, surEtape, arret,
  });
}

module.exports = { ETAPES_MAX, enqueter, existe };
