// Sentinelle, l'agent qui enquête sur les départs. On lui donne un but et trois outils ; elle choisit ses étapes.
// Elle ne reçoit que des totaux de groupes d'au moins 20 personnes : jamais une fiche, jamais un salarié.
const { CHAMPS, MODELE, Refus, calculer, nommer, nombresInconnus, propre } = require('./ask-stance');
const { evaluer } = require('./ask-stance-donnees');
const { comparer, GROUPE_MINIMUM } = require('./calculs');
const { lireFiches } = require('./demo');
const { vueGroupes } = require('./groupes');

const ETAPES_MIN = 3;
const ETAPES_MAX = 7;
const CORRECTIONS_MAX = 2;
// Passé ce délai, elle conclut avec ce qu'elle a : la fonction est coupée à 60 secondes.
const TEMPS_MAX = 35000;

const CONSIGNE = `Tu es Sentinelle, l'agent de Stance qui enquête sur les départs de salariés pour une équipe RH. Ton but : trouver où les départs se concentrent, ce qui peut l'expliquer, et dire quoi faire ensuite.

Tu mènes l'enquête toi-même. À chaque tour, tu appelles un seul outil, tu lis le résultat, puis tu décides de la suite : creuser un groupe, vérifier si une explication tient ailleurs, écarter une fausse piste. Ne refais pas un calcul déjà fait. Vérifie ton explication avant de conclure, par exemple en regardant si elle tient aussi dans un autre groupe. Conclus dès que tu en sais assez, après trois à six calculs.

Règles :
- Tu étudies des groupes et des conditions de travail. Jamais un salarié, jamais de score, jamais de personne ou de profil à surveiller.
- Un écart observé n'est pas une cause prouvée : parle d'hypothèse.
- Dans tes textes, utilise uniquement les chiffres reçus, recopiés tels quels avec une virgule décimale. N'additionne rien, n'arrondis rien, ne calcule pas d'écart.
- Quand tu cites un taux, nomme toujours le groupe auquel il appartient.
- L'effectif d'un groupe compte les présents et les partis : ne les appelle pas salariés présents.
- Les données sont une photo : pas de date, pas de motif de départ, pas de prévision.
- Écris en français simple, en phrases courtes, sans jargon, sans tiret long ni barre verticale. Écris Commercial, R&D et RH, jamais les noms techniques des champs.`;

const VALEURS = `Champs et valeurs : Department (Sales, Research & Development, Human Resources), JobRole (Sales Executive, Research Scientist, Laboratory Technician, Manufacturing Director, Healthcare Representative, Manager, Sales Representative, Research Director, Human Resources), JobLevel (1 à 5), OverTime (Oui, Non), BusinessTravel (Non-Travel, Travel_Rarely, Travel_Frequently), Anciennete (0 à 2 ans, 3 à 5 ans, 6 à 10 ans, 11 ans et plus), EnvironmentSatisfaction, JobSatisfaction, WorkLifeBalance (1 à 4, 4 est le mieux).`;

const texte = description => ({ type: 'string', description });
const INTENTION = texte('Ce que tu cherches à savoir à cette étape et pourquoi, à la première personne, en une phrase de 20 mots au plus, sans chiffre. Le RH la lit en direct.');
const FILTRES = {
  type: 'array', description: 'Le groupe étudié. Liste vide : toute l’entreprise.',
  items: { type: 'object', required: ['champ', 'valeurs'], properties: {
    champ: { type: 'string', enum: Object.keys(CHAMPS) }, valeurs: { type: 'array', items: { type: 'string' } } } },
};
const OUTILS = [
  {
    name: 'comparer_groupes',
    description: `Découpe un groupe selon un critère et donne la part de départs de chaque partie. ${VALEURS} Les parties de moins de ${GROUPE_MINIMUM} personnes ne sont pas rendues.`,
    input_schema: { type: 'object', required: ['intention', 'filtres', 'decouper_par'], properties: {
      intention: INTENTION, filtres: FILTRES, decouper_par: { type: 'string', enum: Object.keys(CHAMPS) } } },
  },
  {
    name: 'tester_conditions',
    description: `Dans un groupe, compare les départs avec et sans chaque condition : heures supplémentaires, déplacements fréquents, insatisfaction, équilibre de vie, environnement, premier niveau de poste, promotion ancienne, faible ancienneté. ${VALEURS}`,
    input_schema: { type: 'object', required: ['intention', 'filtres'], properties: { intention: INTENTION, filtres: FILTRES } },
  },
  {
    name: 'conclure',
    description: 'Termine l’enquête et remet le compte rendu au RH.',
    input_schema: { type: 'object', required: ['constat', 'hypothese', 'verification', 'piste', 'question', 'limite'], properties: {
      constat: texte('Où les départs se concentrent, en une phrase de 30 mots au plus, avec son chiffre principal'),
      hypothese: texte('Ce qui peut l’expliquer, en une ou deux phrases, avec les chiffres qui appuient cette idée'),
      verification: texte('Ce que tu as vérifié ou écarté, en une phrase, avec les chiffres si besoin'),
      piste: texte('Une action sur les conditions de travail, à étudier par le RH et le manager, en une phrase sans chiffre'),
      question: texte('Une question ouverte à poser à l’équipe concernée, sans chiffre'),
      limite: texte('Ce que ces données ne permettent pas de dire, en une phrase'),
      groupe: texte('Le groupe à regarder en premier, parmi les clés données dans la mission. Absent si aucun ne convient.'),
    } },
  },
];

const simplifier = l => ({ valeur: l.valeur, effectif: l.effectif, part: l.taux_depart_pct });

function comparerGroupes({ filtres, decouper_par: champ }) {
  if (!Object.hasOwn(CHAMPS, champ)) throw new Refus('Critère inconnu.');
  // Le détail du groupe n'est pas donné : si elle veut en savoir plus, elle doit le demander.
  const { entreprise, selection, groupes, filtres: lus } = calculer({ faisable: true, filtres, grouper_par: champ });
  return {
    resultat: { entreprise, groupe_etudie: { filtres: lus, ...selection }, decoupage: groupes.champ, parties: groupes.lignes },
    action: `Départs par critère : ${groupes.champ}`,
    lignes: groupes.lignes.map(simplifier),
  };
}

function testerConditions({ filtres }) {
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
    action: 'Départs avec et sans chaque condition de travail',
    lignes: conditions.slice(0, 4).map(c => ({ valeur: c.condition, effectif: c.avec.effectif, part: c.avec.taux_depart_pct, sans: c.sans.taux_depart_pct })),
  };
}

const EXECUTER = { comparer_groupes: comparerGroupes, tester_conditions: testerConditions };
const INTERDITS = /\bscores?\b|\bnot(?:er|ation)\b|à surveiller|profils? à risque/i;

function erreursDe(phrase, resultats) {
  const erreurs = nombresInconnus(phrase, resultats).map(n => `${n} ne figure dans aucun calcul`);
  if (INTERDITS.test(phrase)) erreurs.push('ne parle ni de score ni de personne à surveiller');
  if (/salariés? présents?/i.test(phrase)) erreurs.push('l’effectif compte aussi les salariés partis, n’écris pas salariés présents');
  return erreurs;
}

const PARTIES = ['constat', 'hypothese', 'verification', 'piste', 'question', 'limite'];
function lireConclusion(brut, resultats, cles) {
  const c = Object.fromEntries(PARTIES.map(p => [p, propre(brut[p])]));
  const erreurs = PARTIES.filter(p => !c[p]).map(p => `${p} est vide`);
  for (const p of PARTIES) erreurs.push(...erreursDe(c[p], resultats).map(e => `${p} : ${e}`));
  return { conclusion: { ...c, groupe: cles.includes(brut.groupe) ? brut.groupe : null }, erreurs };
}

async function appelerClaude(messages, choix, arret) {
  const cle = process.env.ANTHROPIC_API_KEY;
  if (!cle) throw new Error('ANTHROPIC_API_KEY absente');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': cle, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODELE, max_tokens: 2000, system: CONSIGNE, messages, tools: OUTILS, tool_choice: { ...choix, disable_parallel_tool_use: true } }),
    signal: AbortSignal.any([AbortSignal.timeout(20000), ...(arret ? [arret] : [])]),
  });
  if (!res.ok) throw new Error(`Claude répond ${res.status}`);
  const j = await res.json();
  const bloc = (j.content || []).find(b => b.type === 'tool_use');
  if (!bloc || j.stop_reason === 'max_tokens') throw new Error('réponse de Claude incomplète');
  return bloc;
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

// surEtape reçoit chaque étape dès qu'elle est faite. Rend la conclusion, relue.
async function enqueter({ groupe, surEtape = () => {}, arret } = {}) {
  const { cles, message } = ecrireMission(groupe);
  const messages = [{ role: 'user', content: message }];
  const resultats = [];
  const debut = Date.now();
  let corrections = 0;
  // Chaque tour compte, même raté : la boucle s'arrête toujours.
  for (let tour = 0; tour < ETAPES_MAX + 1 + CORRECTIONS_MAX; tour++) {
    const finir = resultats.length > 0 && (tour >= ETAPES_MAX || Date.now() - debut > TEMPS_MAX);
    const bloc = await appelerClaude(messages, finir ? { type: 'tool', name: 'conclure' } : { type: 'any' }, arret);
    const entree = { ...bloc.input };
    entree.filtres = (Array.isArray(entree.filtres) ? entree.filtres : []).filter(f => f && Array.isArray(f.valeurs) && f.valeurs.length);
    let retour;
    let erreur = false;
    if (bloc.name === 'conclure') {
      const { conclusion, erreurs } = lireConclusion(entree, resultats, cles);
      if (!finir && resultats.length < ETAPES_MIN) {
        erreur = true;
        retour = `Trop tôt : fais au moins ${ETAPES_MIN} calculs, dont une vérification.`;
      } else if (!erreurs.length) {
        return { ...conclusion, calculs: resultats.length };
      } else if (corrections++ >= CORRECTIONS_MAX) {
        throw new Error(`conclusion refusée : ${erreurs.join(' ; ')}`);
      } else {
        erreur = true;
        retour = `Compte rendu refusé : ${erreurs.join(' ; ')}. Corrige et conclus.`;
      }
    } else {
      try {
        if (!Object.hasOwn(EXECUTER, bloc.name)) throw new Refus('Outil inconnu.');
        const { resultat, action, lignes } = EXECUTER[bloc.name](entree);
        resultats.push(resultat);
        retour = JSON.stringify(resultat);
        const intention = propre(entree.intention);
        surEtape({
          // Une phrase douteuse n'est pas montrée : l'action, écrite par le code, suffit.
          intention: intention && !erreursDe(intention, resultats).length ? intention : null,
          action, groupe: entree.filtres.map(nommer).join(', ') || 'Toute l’entreprise', lignes,
        });
      } catch (err) {
        if (!(err instanceof Refus)) throw err;
        erreur = true;
        retour = err.message;
      }
    }
    messages.push({ role: 'assistant', content: [bloc] }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: bloc.id, content: retour, is_error: erreur }] });
  }
  throw new Error('enquête sans conclusion');
}

module.exports = { ETAPES_MAX, ETAPES_MIN, enqueter, existe };
