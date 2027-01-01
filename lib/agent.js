// Le moteur commun aux agents de Stance. Un agent, c'est un but, des outils et une boucle :
// Claude choisit un outil, le code calcule, Claude lit le résultat et décide de la suite.
// Les garde-fous sont ici, dans le code : ils ne dépendent pas de la bonne volonté de l'IA.
const { MODELE, Refus, nombresInconnus, propre } = require('./ask-stance');

const CORRECTIONS_MAX = 2;
// Passé ce délai, l'agent conclut avec ce qu'il a : la fonction est coupée à 60 secondes.
const TEMPS_MAX = 35000;

// Règles d'écriture, les mêmes pour tous les agents.
const REGLES = `- Tu étudies des groupes et des conditions de travail. Jamais un salarié, jamais de score, jamais de personne ou de profil à surveiller.
- Dans tes textes, utilise uniquement les chiffres reçus, recopiés tels quels avec une virgule décimale. N'additionne rien, n'arrondis rien, ne calcule pas d'écart.
- Quand tu cites un chiffre, nomme toujours le groupe auquel il appartient. Cite peu de chiffres : trois au plus par texte.
- Écris l'équipe commerciale, la R&D, les RH, jamais « les Commercial ».
- Les données sont une photo : pas de date, pas de motif de départ, pas de prévision.
- Écris en français simple, en phrases courtes, sans jargon, sans tiret long ni barre verticale. N'écris jamais les noms techniques des champs ni les clés.`;

const texte = description => ({ type: 'string', description });
const INTENTION = texte('Ce que tu cherches à savoir à cette étape et pourquoi, à la première personne, en une phrase de 20 mots au plus, sans chiffre. Le RH la lit en direct.');

const INTERDITS = /\bscores?\b|\bnot(?:er|ation)\b|à surveiller|profils? à risque/i;
// Les outils donnent la part des gens d'un groupe qui sont partis, jamais la part des départs venant d'un groupe.
// « 37,5 % des départs viennent de ce groupe » reprend un vrai chiffre et dit pourtant autre chose.
const SENS_INVERSE = /%[\s\u00a0]+(?:de tous |de )?(?:des|les|ces|ses|leurs)[\s\u00a0]+(?:départs|personnes parties|salariés partis)/i;
function erreursDe(phrase, resultats) {
  const erreurs = nombresInconnus(phrase, resultats).map(n => `${n} ne figure dans aucun calcul`);
  if (INTERDITS.test(phrase)) erreurs.push('ne parle ni de score ni de personne à surveiller');
  if (SENS_INVERSE.test(phrase)) erreurs.push('un taux est la part des salariés d’un groupe qui sont partis, pas une part des départs : écris « 37,5 % de départs chez ces salariés »');
  return erreurs;
}

async function appelerClaude({ consigne, outils, messages, choix, arret }) {
  const cle = process.env.ANTHROPIC_API_KEY;
  if (!cle) throw new Error('ANTHROPIC_API_KEY absente');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': cle, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODELE, max_tokens: 2000, system: consigne, messages, tools: outils, tool_choice: { ...choix, disable_parallel_tool_use: true } }),
    signal: AbortSignal.any([AbortSignal.timeout(20000), ...(arret ? [arret] : [])]),
  });
  if (!res.ok) throw new Error(`Claude répond ${res.status}`);
  const j = await res.json();
  const bloc = (j.content || []).find(b => b.type === 'tool_use');
  if (!bloc || j.stop_reason === 'max_tokens') throw new Error('réponse de Claude incomplète');
  return bloc;
}

// executer(nom, entree) rend { resultat, etape } : le résultat va à Claude, l'étape au RH.
// relire(entree, resultats) rend { conclusion, erreurs }. surEtape reçoit chaque étape dès qu'elle est faite.
async function lancerAgent({ consigne, outils, mission, executer, fin, relire, etapesMin, etapesMax, surEtape = () => {}, arret }) {
  const messages = [{ role: 'user', content: mission }];
  const resultats = [];
  const debut = Date.now();
  let corrections = 0;
  // Chaque tour compte, même raté : la boucle s'arrête toujours.
  for (let tour = 0; tour < etapesMax + 1 + CORRECTIONS_MAX; tour++) {
    const finir = (resultats.length > 0 || !etapesMin) && (tour >= etapesMax || Date.now() - debut > TEMPS_MAX);
    const bloc = await appelerClaude({ consigne, outils, messages, arret, choix: finir ? { type: 'tool', name: fin } : { type: 'any' } });
    const entree = bloc.input || {};
    let retour;
    let erreur = false;
    if (bloc.name === fin) {
      const { conclusion, erreurs } = relire(entree, resultats);
      if (!finir && resultats.length < etapesMin) {
        erreur = true;
        retour = `Trop tôt : fais au moins ${etapesMin} calculs, dont une vérification.`;
      } else if (!erreurs.length) {
        return { ...conclusion, calculs: resultats.length };
      } else if (corrections++ >= CORRECTIONS_MAX) {
        throw new Error(`conclusion refusée : ${erreurs.join(' ; ')}`);
      } else {
        erreur = true;
        retour = `Compte rendu refusé : ${erreurs.join(' ; ')}. Corrige et recommence.`;
      }
    } else {
      try {
        const { resultat, etape } = executer(bloc.name, entree);
        resultats.push(resultat);
        retour = JSON.stringify(resultat);
        const intention = propre(entree.intention);
        // Une phrase douteuse n'est pas montrée : l'action, écrite par le code, suffit.
        surEtape({ intention: intention && !erreursDe(intention, resultats).length ? intention : null, ...etape });
      } catch (err) {
        // Un refus est une information pour l'agent : il change de piste. Le reste est une vraie panne.
        if (!(err instanceof Refus)) throw err;
        erreur = true;
        retour = err.message;
      }
    }
    messages.push({ role: 'assistant', content: [bloc] }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: bloc.id, content: retour, is_error: erreur }] });
  }
  throw new Error('enquête sans conclusion');
}

const pourcent = n => `${n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}\u00a0%`;

module.exports = { INTENTION, REGLES, erreursDe, lancerAgent, pourcent, texte };
