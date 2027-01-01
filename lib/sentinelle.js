// Sentinelle, l'agent qui enquête sur les départs. On lui donne un but et trois outils ; elle choisit ses étapes.
// Elle ne reçoit que des totaux de groupes d'au moins 20 personnes : jamais une fiche, jamais un salarié.
const { INTENTION, REGLES, erreursDe, lancerAgent, pourcent, texte } = require('./agent');
const { Refus, calculer, enFrancais, nommer, propre } = require('./ask-stance');
const { evaluer } = require('./ask-stance-donnees');
const { comparer, GROUPE_MINIMUM } = require('./calculs');
const { lireFiches } = require('./demo');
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

// Ce que l'agent peut demander, en français et en choix fermés : une valeur mal écrite ferait échouer un calcul.
const CRITERES = {
  service: 'Department', poste: 'JobRole', niveau_de_poste: 'JobLevel', anciennete: 'Anciennete', heures_supplementaires: 'OverTime',
  deplacements: 'BusinessTravel', satisfaction_au_travail: 'JobSatisfaction', equilibre_de_vie: 'WorkLifeBalance', environnement_de_travail: 'EnvironmentSatisfaction',
};
const choix = champ => Object.fromEntries([...evaluer().valeurs[champ]].sort().map(v => [enFrancais(champ, v), v]));
const GROUPE = {
  type: 'object', additionalProperties: false,
  description: 'Le groupe étudié. Chaque critère indiqué le réduit. Objet vide : toute l’entreprise. Les notes vont de 1 à 4, 4 est le mieux.',
  properties: Object.fromEntries(Object.entries(CRITERES).map(([nom, champ]) => [nom, { type: 'array', items: { type: 'string', enum: Object.keys(choix(champ)) } }])),
};
function lireGroupe(groupe) {
  return Object.entries(groupe && typeof groupe === 'object' ? groupe : {}).filter(([, v]) => Array.isArray(v) && v.length).map(([nom, valeurs]) => {
    if (!Object.hasOwn(CRITERES, nom)) throw new Refus(`Critère inconnu : ${nom}. Critères possibles : ${Object.keys(CRITERES).join(', ')}.`);
    const possibles = choix(CRITERES[nom]);
    const inconnue = valeurs.find(v => !Object.hasOwn(possibles, String(v)));
    if (inconnue !== undefined) throw new Refus(`Valeur inconnue pour ${nom} : ${inconnue}. Valeurs possibles : ${Object.keys(possibles).join(', ')}.`);
    return { champ: CRITERES[nom], valeurs: valeurs.map(v => possibles[String(v)]) };
  });
}
const OUTILS = [
  {
    name: 'comparer_groupes',
    description: `Découpe un groupe selon un critère et donne la part de départs de chaque partie. Les parties de moins de ${GROUPE_MINIMUM} personnes ne sont pas rendues.`,
    input_schema: { type: 'object', required: ['intention', 'groupe', 'decouper_par'], properties: {
      intention: INTENTION, groupe: GROUPE, decouper_par: { type: 'string', enum: Object.keys(CRITERES) } } },
  },
  {
    name: 'tester_conditions',
    description: `Dans un groupe, compare les départs avec et sans chaque condition : heures supplémentaires, déplacements fréquents, insatisfaction, équilibre de vie, environnement, premier niveau de poste, promotion ancienne, faible ancienneté. Une condition trop rare dans le groupe n’est pas rendue.`,
    input_schema: { type: 'object', required: ['intention', 'groupe'], properties: { intention: INTENTION, groupe: GROUPE } },
  },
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

function comparerGroupes(filtres, { decouper_par: critere }) {
  if (!Object.hasOwn(CRITERES, critere)) throw new Refus(`Critère inconnu. Critères possibles : ${Object.keys(CRITERES).join(', ')}.`);
  // Le détail du groupe n'est pas donné : si elle veut en savoir plus, elle doit le demander.
  const { entreprise, selection, groupes, filtres: lus } = calculer({ faisable: true, filtres, grouper_par: CRITERES[critere] });
  return {
    resultat: { entreprise, groupe_etudie: { filtres: lus, ...selection }, decoupage: groupes.champ, parties: groupes.lignes },
    action: 'Pourcentage de départs', colonnes: [groupes.champ, 'Départs'],
    lignes: groupes.lignes.map(l => [l.valeur, pourcent(l.taux_depart_pct)]),
  };
}

function testerConditions(filtres) {
  const { entreprise, selection, filtres: lus } = calculer({ faisable: true, filtres });
  const { lignes } = evaluer();
  const garder = x => filtres.every(f => f.valeurs.map(String).includes(x[f.champ]));
  const mesurer = m => ({ effectif: m.effectif, taux_depart_pct: m.partDeparts });
  const conditions = comparer(lireFiches().filter((_, i) => garder(lignes[i])))
    // Un côté de moins de 20 personnes : la comparaison n'est pas rendue.
    .filter(c => c.ecart !== null).sort((a, b) => b.ecart - a.ecart)
    .map(c => ({ condition: c.libelle, avec: mesurer(c.avec), sans: mesurer(c.sans) }));
  if (!conditions.length) throw new Refus(`Trop peu de personnes pour comparer : il en faut ${GROUPE_MINIMUM} de chaque côté.`);
  return {
    resultat: { entreprise, groupe_etudie: { filtres: lus, ...selection }, conditions },
    action: 'Pourcentage de départs', colonnes: ['Condition', 'Avec', 'Sans'],
    lignes: conditions.slice(0, 4).map(c => [propre(c.condition), pourcent(c.avec.taux_depart_pct), pourcent(c.sans.taux_depart_pct)]),
  };
}

const CALCULS = { comparer_groupes: comparerGroupes, tester_conditions: testerConditions };
function executer(nom, entree) {
  if (!Object.hasOwn(CALCULS, nom)) throw new Refus('Outil inconnu.');
  const filtres = lireGroupe(entree.groupe);
  const { resultat, ...etape } = CALCULS[nom](filtres, entree);
  return { resultat, etape: { groupe: filtres.map(nommer).join(', ') || 'Toute l’entreprise', ...etape } };
}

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
