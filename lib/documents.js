// Les documents RH de la démo, écrits pour Stance : l'entreprise n'existe pas, ses règles non plus.
// Les durées sont en chiffres, pour que le code puisse vérifier qu'Ask Stance les recopie sans erreur.
const DOCUMENTS = [
  {
    cle: 'deplacements', titre: 'Accord sur les déplacements',
    articles: [
      ['Qui est concerné', 'Cet accord concerne tous les salariés qui se déplacent pour leur travail, quel que soit leur service. Un salarié se déplace souvent quand il passe plus de 6 nuits par mois loin de chez lui.'],
      ['Le planning', 'Les déplacements sont annoncés au moins 2 semaines à l’avance, sauf urgence chez un client. Le manager évite de programmer un départ le dimanche.'],
      ['Réduire ses déplacements', 'Un salarié qui voyage souvent peut demander une pause de 3 mois dans ses déplacements. Son manager lui répond sous 15 jours. Un refus est écrit et expliqué.'],
      ['Le repos après un voyage', 'Après 3 nuits de suite loin de chez lui, le salarié prend une journée de repos dans la semaine qui suit.'],
      ['Les trajets longs', 'Le temps de trajet qui dépasse 2 heures par jour, en plus du trajet habituel, est récupéré. Le salarié le note, le manager le valide à la fin du mois.'],
    ],
  },
  {
    cle: 'teletravail', titre: 'Accord de télétravail',
    articles: [
      ['Qui peut télétravailler', 'Le télétravail est ouvert après 3 mois dans l’entreprise, si le poste le permet. Les postes de laboratoire et de production n’y ont accès que pour leurs tâches administratives.'],
      ['Combien de jours', 'Un salarié peut télétravailler jusqu’à 2 jours par semaine. Un jour par semaine, choisi par l’équipe, réunit tout le monde sur place.'],
      ['Faire sa demande', 'La demande se fait par écrit auprès du manager, qui répond sous 15 jours. Un refus est expliqué et peut être revu avec les RH.'],
      ['Les horaires et la déconnexion', 'Le salarié reste joignable pendant ses horaires habituels. Aucune réponse n’est attendue entre 19 heures et 8 heures, ni le week-end.'],
      ['Arrêter ou changer', 'Le salarié ou son manager peut arrêter le télétravail en prévenant 1 mois à l’avance.'],
    ],
  },
  {
    cle: 'heures', titre: 'Règles sur les heures supplémentaires',
    articles: [
      ['L’accord du manager', 'Les heures supplémentaires sont demandées ou acceptées par le manager avant d’être faites. Elles restent une exception, pas une façon d’organiser le travail.'],
      ['Récupérer ou être payé', 'Le salarié choisit entre le paiement et la récupération. Les heures à récupérer sont prises dans les 2 mois.'],
      ['Quand la charge déborde', 'Si un salarié fait des heures supplémentaires pendant 4 semaines de suite, son manager fait le point avec lui sur sa charge et prévient les RH. Ensemble, ils retirent ou déplacent une partie du travail.'],
      ['Les nouveaux arrivés', 'Pendant les 6 premiers mois, un salarié ne fait pas d’heures supplémentaires, sauf s’il le demande lui-même.'],
    ],
  },
  {
    cle: 'mobilite', titre: 'Politique de mobilité interne',
    articles: [
      ['Qui peut postuler', 'Tout salarié présent depuis 1 an peut postuler à un poste ouvert dans l’entreprise. Les postes sont affichés en interne 2 semaines avant d’être proposés à l’extérieur.'],
      ['Prévenir son manager', 'Le salarié prévient son manager quand sa candidature est retenue pour un premier échange, pas avant. Le manager ne peut pas bloquer la demande.'],
      ['Le délai de départ', 'Quand la mobilité est acceptée, le salarié rejoint son nouveau poste dans les 3 mois.'],
      ['Découvrir un métier', 'Un salarié peut passer jusqu’à 5 jours dans un autre service pour découvrir un métier, avec l’accord des deux managers.'],
      ['Revenir en arrière', 'Pendant les 2 premiers mois, le salarié ou son nouveau manager peut mettre fin à l’essai. Le salarié retrouve alors son poste précédent, ou un poste proche.'],
    ],
  },
  {
    cle: 'echange', titre: 'Guide de l’échange avec un salarié',
    articles: [
      ['Avant l’échange', 'L’échange est proposé à tout le groupe, jamais à une seule personne désignée par des chiffres. Le salarié peut refuser, sans avoir à se justifier.'],
      ['Pendant l’échange', 'Le RH pose des questions ouvertes et écoute. Il parle des conditions de travail, pas de la vie privée ni de la santé.'],
      ['Après l’échange', 'Le RH, le manager et le salarié choisissent ensemble 3 actions au plus. Ils refont le point 3 mois plus tard.'],
      ['Ce que le manager peut voir', 'Le manager voit le plan d’action. Ce que le salarié a confié aux RH reste confidentiel, sauf s’il accepte de le partager.'],
    ],
  },
];

const ARTICLES = DOCUMENTS.flatMap(d => d.articles.map(([titre, texte], i) => ({ cle: `${d.cle}-${i + 1}`, document: d.titre, article: `Article ${i + 1}. ${titre}`, texte })));

// Recherche par mots : chaque mot compte d'autant plus qu'il est rare dans les documents (méthode BM25).
const VIDES = new Set('a ai au aux avec ce ces cet cette combien comment dans de des du elle elles en est et etre fait il ils je la le les leur lui mais me mon ne nos notre nous on ou par pas peut plus pour quand que quel quelle quels quelles qui quoi sa se ses si son sont sur un une vos votre y salarie salaries entreprise prevoit regle regles accord document documents dit'.split(' '));
// Une racine grossière suffit : « déplacements » et « déplacer » se retrouvent.
const racine = m => m.replace(/(?:ements?|ations?|ees?|er|es|s|e)$/, '').slice(0, 8);
const mots = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9]+/).filter(m => m.length > 2 && !VIDES.has(m)).map(racine);
const PROCHES = { voyage: 'deplacer', voyager: 'deplacer', voyages: 'deplacer', domicile: 'teletravail', maison: 'teletravail', distance: 'teletravail', charge: 'heures', surcharge: 'heures', evoluer: 'mobilite', evolution: 'mobilite', entretien: 'echange' };
const elargir = t => `${t} ${t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z]+/).map(m => PROCHES[m] || '').join(' ')}`;
// Le titre compte double : il dit de quoi parle l'article.
const INDEX = ARTICLES.map(a => mots(`${a.document} ${a.article} ${a.article} ${a.texte}`));
const MOYENNE = INDEX.reduce((s, x) => s + x.length, 0) / INDEX.length;

function chercher(recherche, nombre = 3) {
  const demandes = [...new Set(mots(elargir(String(recherche || ''))))];
  return ARTICLES.map((a, i) => ({
    a, points: demandes.reduce((s, m) => {
      const ici = INDEX[i].filter(x => x === m).length;
      const ailleurs = INDEX.filter(x => x.includes(m)).length;
      return s + (ici ? Math.log(1 + (INDEX.length - ailleurs + 0.5) / (ailleurs + 0.5)) * (ici * 2.2) / (ici + 1.2 * (0.25 + 0.75 * INDEX[i].length / MOYENNE)) : 0);
    }, 0),
  })).filter(x => x.points > 0).sort((x, y) => y.points - x.points).slice(0, nombre).map(x => x.a);
}

// Le document le plus proche est rendu en entier, avec les meilleurs extraits des autres : il est court,
// et l'article utile n'est pas toujours celui qui contient le plus de mots de la question.
function lire(recherche) {
  const trouves = chercher(recherche);
  if (!trouves.length) return [];
  return [...ARTICLES.filter(a => a.document === trouves[0].document), ...trouves.filter(a => a.document !== trouves[0].document)];
}

const vueDocuments = () => DOCUMENTS.map(d => ({ cle: d.cle, titre: d.titre, articles: ARTICLES.filter(a => a.document === d.titre).map(({ cle, article, texte }) => ({ cle, titre: article, texte })) }));

module.exports = { ARTICLES, DOCUMENTS, chercher, lire, vueDocuments };
