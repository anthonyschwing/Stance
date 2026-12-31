// Les groupes (un service, une tranche d'ancienneté) et les parcours par niveau de poste.
// Utilisé aussi dans le navigateur. Jamais de salarié seul : sous 20 personnes, rien n'est rendu.
const { GROUPE_MINIMUM, LEVIERS, SERVICES, TRANCHES, comparer, dansTranche, estParti, taux } = require('./calculs');

const simplifier = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// « Et si on agissait ? » : combien de départs si les salariés concernés étaient partis autant que les autres.
function simuler(fiches, facteurs) {
  const departs = fiches.filter(estParti).length;
  return facteurs.filter(f => LEVIERS.includes(f.cle) && f.ecart > 0).map(({ cle, libelle, avec, sans }) => ({
    cle, libelle, departs, departsSimules: Math.round((fiches.length * sans.partDeparts) / 100),
    effectif: avec.effectif,
  })).filter(s => s.departsSimules < s.departs);
}

function vueGroupes(fiches, services = SERVICES) {
  const vues = new Set();
  const groupes = services.flatMap(s => TRANCHES.flatMap(t => {
    const g = fiches.filter(f => f.Department === s.cle && dansTranche(t)(f));
    if (g.length < GROUPE_MINIMUM) return [];
    let cle = `${simplifier(s.libelle)}-${t.cle}`;
    while (vues.has(cle)) cle += '-bis';
    vues.add(cle);
    const departs = g.filter(estParti).length;
    const facteurs = comparer(g).filter(f => f.ecart > 0).sort((a, b) => b.ecart - a.ecart).slice(0, 3);
    return [{
      cle, service: s.libelle, tranche: t.libelle, trancheCle: t.cle,
      effectif: g.length, departs, presents: g.length - departs, partDeparts: taux(g),
      facteurs, simulation: simuler(g, facteurs),
    }];
  }));
  return {
    partDeparts: taux(fiches), groupeMinimum: GROUPE_MINIMUM,
    masques: services.length * TRANCHES.length - groupes.length,
    groupes: groupes.sort((a, b) => b.partDeparts - a.partDeparts || b.effectif - a.effectif),
  };
}

function mediane(valeurs) {
  const v = [...valeurs].sort((a, b) => a - b);
  const milieu = Math.floor(v.length / 2);
  return v.length % 2 ? v[milieu] : (v[milieu - 1] + v[milieu]) / 2;
}

const CRITERES = [
  { cle: 'experience', champ: 'TotalWorkingYears' },
  { cle: 'anciennete', champ: 'YearsAtCompany' },
  { cle: 'etudes', champ: 'Education' },
  { cle: 'formations', champ: 'TrainingTimesLastYear' },
];

// Compass : d'un niveau de poste au suivant, le parcours de la moitié des présents. Aucun salarié comparé.
function marches(presents) {
  const niveaux = new Map();
  for (const f of presents) if (f.JobLevel) niveaux.set(+f.JobLevel, [...(niveaux.get(+f.JobLevel) ?? []), f]);
  const milieu = (g, champ) => {
    const v = g.map(f => f[champ]).filter(x => x !== undefined && x !== '').map(Number);
    return v.length < GROUPE_MINIMUM ? null : mediane(v);
  };
  return [...niveaux.keys()].sort((a, b) => a - b).flatMap(n => {
    const [ici, apres] = [niveaux.get(n), niveaux.get(n + 1) ?? []];
    if (ici.length < GROUPE_MINIMUM || apres.length < GROUPE_MINIMUM) return [];
    const criteres = CRITERES.map(({ cle, champ }) => ({ cle, niveau: milieu(ici, champ), suivant: milieu(apres, champ) }))
      .filter(c => c.niveau !== null && c.suivant !== null);
    return criteres.length ? [{ niveau: n, effectif: ici.length, effectifSuivant: apres.length, criteres }] : [];
  });
}

function vueParcours(fiches, services = SERVICES) {
  const presents = fiches.filter(f => !estParti(f));
  return {
    groupeMinimum: GROUPE_MINIMUM,
    services: [
      ...services.map(s => ({ libelle: s.libelle, marches: marches(presents.filter(f => f.Department === s.cle)) })),
      { libelle: 'Toute l’entreprise', marches: marches(presents) },
    ].filter(s => s.marches.length),
  };
}

module.exports = { mediane, vueGroupes, vueParcours };
