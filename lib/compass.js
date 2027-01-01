// Compass, l'agent qui cherche des évolutions possibles. On lui donne un poste de départ, un souhait et trois outils.
// Il ne sait rien de la personne : ni son nom, ni son étoile, ni son dossier. Il compare des postes occupés par 20 personnes au moins.
const { INTENTION, REGLES, erreursDe, lancerAgent, pourcent, texte } = require('./agent');
const { Refus, enFrancais, propre } = require('./ask-stance');
const { GROUPE_MINIMUM, SERVICES, estParti, taux } = require('./calculs');
const { lireFiches } = require('./demo');
const { mediane } = require('./groupes');

const ETAPES_MIN = 3;
const ETAPES_MAX = 8;

const SOUHAITS = {
  responsabilites: 'Prendre des responsabilités',
  metier: 'Changer de métier',
  service: 'Découvrir un autre service',
  expertise: 'Aller plus loin dans son métier',
};

const CONSIGNE = `Tu es Compass, l'agent de Stance qui aide un RH à préparer une discussion sur l'évolution d'un salarié. Ton but : trouver deux ou trois postes vers lesquels il serait réaliste d'évoluer, en partant de son poste actuel et de son souhait.

Tu mènes la recherche toi-même. À chaque tour, tu appelles un seul outil, tu lis le résultat, puis tu décides de la suite : explorer un service, comparer deux postes, regarder les conditions de travail, écarter une piste trop éloignée. Ne refais pas un calcul déjà fait. Compare toujours un poste au poste de départ avant de le proposer. Propose au moins une piste moins évidente si elle tient. Conclus après trois à six calculs.

Règles :
${REGLES}
- Tu ne connais pas la personne. Ne suppose rien sur elle : parle du poste et de ceux qui l'occupent.
- Une valeur du milieu décrit les collègues en poste. Ce n'est pas une condition pour y accéder. N'écris pas « valeur du milieu » : écris par exemple « en général 9 ans d'expérience ».
- Ne dis qu'une condition est fréquente ou rare que par rapport à toute l'entreprise, en recopiant le sens donné.
- Le nombre de personnes en poste n'est pas un argument : ne le cite pas.
- Ne promets rien : ni promotion, ni augmentation, ni délai.
- Un niveau de poste plus élevé veut dire plus de responsabilités. Si le souhait est de prendre des responsabilités ou d'aller plus loin dans son métier, ne propose jamais un niveau plus bas. Si le souhait est de découvrir un autre service, cherche hors du service de départ.`;

const OUTILS = [
  {
    name: 'explorer_postes',
    description: `Liste les postes existants avec leur clé, leur service, leur niveau de 1 à 5 et le nombre de personnes en poste. Les postes de moins de ${GROUPE_MINIMUM} personnes ne sont pas rendus.`,
    input_schema: { type: 'object', required: ['intention', 'service'], properties: {
      intention: INTENTION, service: { type: 'string', enum: [...SERVICES.map(s => s.libelle), 'Tous'] } } },
  },
  {
    name: 'comparer_postes',
    description: 'Compare le parcours des personnes en poste : années d’expérience, ancienneté, niveau d’études sur 5, formations suivies l’an dernier. Donne la valeur du milieu pour chaque poste.',
    input_schema: { type: 'object', required: ['intention', 'depart', 'arrivee'], properties: {
      intention: INTENTION, depart: texte('Clé du premier poste'), arrivee: texte('Clé du second poste') } },
  },
  {
    name: 'regarder_conditions',
    description: 'Décrit les conditions de travail d’un poste : part des personnes avec heures supplémentaires, avec déplacements fréquents, insatisfaites, et part de départs.',
    input_schema: { type: 'object', required: ['intention', 'poste'], properties: { intention: INTENTION, poste: texte('Clé du poste') } },
  },
  {
    name: 'proposer',
    description: 'Termine la recherche et remet les pistes au RH.',
    input_schema: { type: 'object', required: ['resume', 'pistes', 'limite'], properties: {
      resume: texte('Ce que tu retiens, en une phrase de 20 mots au plus, sans dire qu’une piste est sûre ou facile'),
      pistes: { type: 'array', minItems: 2, maxItems: 3, items: { type: 'object', required: ['poste', 'pourquoi', 'a_preparer', 'question'], properties: {
        poste: texte('Clé du poste proposé, déjà comparé au poste de départ'),
        pourquoi: texte('Ce qui rapproche les deux postes et ce qui répond au souhait, puis le principal écart. Deux phrases courtes, 35 mots au plus, deux chiffres au plus'),
        a_preparer: texte('Ce qu’il faudrait préparer, en une phrase de 20 mots au plus'),
        question: texte('Une seule question ouverte à poser au salarié sur cette piste, 20 mots au plus, sans chiffre'),
      } } },
      limite: texte('Ce que ces données ne permettent pas de dire, en une phrase de 20 mots au plus'),
    } },
  },
];

let memoire = null;
// Un poste : un service, un métier et un niveau.
function lirePostes() {
  if (memoire) return memoire;
  const groupes = new Map();
  for (const f of lireFiches()) {
    const s = SERVICES.find(x => x.cle === f.Department);
    const cle = `${s.libelle} ${f.JobRole} ${f.JobLevel}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (!groupes.has(cle)) groupes.set(cle, { cle, service: s.libelle, metier: enFrancais('JobRole', f.JobRole), niveau: +f.JobLevel, tous: [] });
    groupes.get(cle).tous.push(f);
  }
  memoire = [...groupes.values()].map(p => ({ ...p, presents: p.tous.filter(f => !estParti(f)) }))
    .filter(p => p.presents.length >= GROUPE_MINIMUM)
    .sort((a, b) => a.service.localeCompare(b.service) || a.metier.localeCompare(b.metier) || a.niveau - b.niveau);
  return memoire;
}
const nommer = p => `${p.metier}, niveau ${p.niveau}`;
function trouver(cle) {
  const p = lirePostes().find(x => x.cle === cle);
  if (!p) throw new Refus('Ce poste n’existe pas, ou compte trop peu de personnes. Utilise une clé donnée par explorer_postes.');
  return p;
}

const vuePostes = () => ({
  postes: lirePostes().map(p => ({ cle: p.cle, service: p.service, libelle: nommer(p) })),
  souhaits: Object.entries(SOUHAITS).map(([cle, libelle]) => ({ cle, libelle })),
});

function explorer({ service }) {
  const postes = lirePostes().filter(p => service === 'Tous' || p.service === service);
  if (!postes.length) throw new Refus('Service inconnu.');
  return {
    resultat: { service, postes: postes.map(p => ({ cle: p.cle, service: p.service, poste: nommer(p), personnes_en_poste: p.presents.length })) },
    etape: {
      groupe: service === 'Tous' ? 'Toute l’entreprise' : `Service : ${service}`, action: 'Personnes en poste', colonnes: ['Poste', 'Personnes'],
      lignes: postes.map(p => [`${nommer(p)} (${p.service})`, String(p.presents.length)]),
    },
  };
}

const CRITERES = [
  ['annees_experience', 'TotalWorkingYears', 'Années d’expérience'],
  ['anciennete_annees', 'YearsAtCompany', 'Ancienneté, en années'],
  ['niveau_etudes_sur_5', 'Education', 'Niveau d’études, sur 5'],
  ['formations_an_dernier', 'TrainingTimesLastYear', 'Formations suivies l’an dernier'],
];
const milieux = p => Object.fromEntries(CRITERES.map(([cle, champ]) => [cle, mediane(p.presents.map(f => +f[champ]))]));

function comparer({ depart, arrivee }) {
  const [a, b] = [trouver(depart), trouver(arrivee)];
  if (a === b) throw new Refus('Compare deux postes différents.');
  const [x, y] = [milieux(a), milieux(b)];
  const decrire = (p, m) => ({ cle: p.cle, poste: nommer(p), service: p.service, personnes_en_poste: p.presents.length, valeurs_du_milieu: m });
  return {
    resultat: { compares: [a.cle, b.cle], depart: decrire(a, x), arrivee: decrire(b, y) },
    etape: {
      groupe: `${nommer(a)} (${a.service}) et ${nommer(b)} (${b.service})`, action: 'Valeur du milieu', colonnes: ['Critère', nommer(a), nommer(b)],
      lignes: CRITERES.map(([cle, , libelle]) => [libelle, x[cle].toLocaleString('fr-FR'), y[cle].toLocaleString('fr-FR')]),
    },
  };
}

const CONDITIONS = [
  ['heures_supplementaires_pct', 'Heures supplémentaires', f => f.OverTime === 'Yes'],
  ['deplacements_frequents_pct', 'Déplacements fréquents', f => f.BusinessTravel === 'Travel_Frequently'],
  ['insatisfaits_pct', 'Insatisfaction au travail', f => +f.JobSatisfaction === 1],
];
const mesurer = tous => {
  const presents = tous.filter(f => !estParti(f));
  const part = test => Math.round((1000 * presents.filter(test).length) / presents.length) / 10;
  return { ...Object.fromEntries(CONDITIONS.map(([cle, , test]) => [cle, part(test)])), departs_pct: taux(tous) };
};

// Le taux de toute l'entreprise et le sens de l'écart sont donnés : sans repère, l'agent jugerait au hasard.
function regarder({ poste }) {
  const p = trouver(poste);
  const [ici, partout] = [mesurer(p.tous), mesurer(lireFiches())];
  const sens = Object.fromEntries(Object.keys(ici).map(c => [c.replace('_pct', ''), ici[c] > partout[c] ? 'plus haut que l’entreprise' : ici[c] < partout[c] ? 'plus bas que l’entreprise' : 'égal à l’entreprise']));
  return {
    resultat: { cle: p.cle, poste: nommer(p), service: p.service, conditions: ici, toute_l_entreprise: partout, sens },
    etape: {
      groupe: `${nommer(p)} (${p.service})`, action: 'Conditions de travail', colonnes: ['Condition', 'Ce poste', 'Toute l’entreprise'],
      lignes: [...CONDITIONS.map(([cle, libelle]) => [libelle, cle]), ['Départs', 'departs_pct']].map(([l, c]) => [l, pourcent(ici[c]), pourcent(partout[c])]),
    },
  };
}

const CALCULS = { explorer_postes: explorer, comparer_postes: comparer, regarder_conditions: regarder };
function executer(nom, entree) {
  if (!Object.hasOwn(CALCULS, nom)) throw new Refus('Outil inconnu.');
  return CALCULS[nom](entree);
}

const PROMESSES = /\bgaranti|\bsera promu|\bsera augment|\bassuré(?:e|s|es)? d/i;
// Pour ces souhaits, un poste d'un niveau plus bas n'est pas une réponse.
const SANS_RECUL = ['responsabilites', 'expertise'];
function relirePistes(brut, resultats, depart, souhait) {
  const niveau = trouver(depart).niveau;
  const pistes = (Array.isArray(brut.pistes) ? brut.pistes : []).slice(0, 3).map(p => ({
    cle: p?.poste, pourquoi: propre(p?.pourquoi), a_preparer: propre(p?.a_preparer), question: propre(p?.question) }));
  const conclusion = { resume: propre(brut.resume), limite: propre(brut.limite), pistes };
  const erreurs = [];
  if (pistes.length < 2) erreurs.push('donne au moins deux pistes');
  if (new Set(pistes.map(p => p.cle)).size < pistes.length) erreurs.push('deux pistes portent sur le même poste');
  for (const p of pistes) {
    const poste = lirePostes().find(x => x.cle === p.cle);
    if (!poste || p.cle === depart) { erreurs.push(`${p.cle} n’est pas un poste possible`); continue; }
    if (SANS_RECUL.includes(souhait) && poste.niveau < niveau) erreurs.push(`${p.cle} est d’un niveau plus bas que le poste de départ, il ne répond pas au souhait`);
    // Vérifié par le code : pas de piste sans comparaison faite pendant la recherche.
    if (!resultats.some(r => r.compares?.includes(depart) && r.compares.includes(p.cle))) erreurs.push(`compare d’abord ${p.cle} au poste de départ`);
    Object.assign(p, { titre: nommer(poste), service: poste.service });
  }
  const phrases = [conclusion.resume, conclusion.limite, ...pistes.flatMap(p => [p.pourquoi, p.a_preparer, p.question])];
  if (phrases.some(t => !t)) erreurs.push('un texte est vide');
  for (const t of phrases) {
    erreurs.push(...erreursDe(t, resultats));
    if (PROMESSES.test(t)) erreurs.push('ne promets rien');
  }
  return { conclusion, erreurs: [...new Set(erreurs)] };
}

const accepte = (poste, souhait) => typeof souhait === 'string' && Object.hasOwn(SOUHAITS, souhait) && lirePostes().some(p => p.cle === poste);

function orienter({ poste, souhait, surEtape, arret }) {
  const p = trouver(poste);
  return lancerAgent({
    consigne: CONSIGNE, outils: OUTILS, executer, fin: 'proposer',
    mission: `Mission : un échange se prépare avec une personne dont le poste est ${nommer(p)}, service ${p.service} (clé ${p.cle}). Son souhait : ${SOUHAITS[souhait].toLowerCase()}. Quelles évolutions explorer avec elle ?`,
    relire: (brut, resultats) => relirePistes(brut, resultats, p.cle, souhait),
    etapesMin: ETAPES_MIN, etapesMax: ETAPES_MAX, surEtape, arret,
  });
}

module.exports = { accepte, orienter, vuePostes };
