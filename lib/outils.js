// Les outils de calcul communs à Sentinelle et à Ask Stance. Critères et valeurs en français, à choix fermés.
// Ils ne rendent que des totaux de groupes d'au moins 20 personnes.
const { INTENTION, pourcent } = require('./agent');
const { Refus, calculer, enFrancais, nommer, propre } = require('./ask-stance');
const { evaluer } = require('./ask-stance-donnees');
const { comparer, GROUPE_MINIMUM } = require('./calculs');
const { lireFiches } = require('./demo');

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
const OUTILS_CALCUL = [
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

module.exports = { CRITERES, GROUPE, OUTILS_CALCUL, choix, executer, lireGroupe };
