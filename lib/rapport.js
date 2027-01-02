// Le Cockpit : un rapport complet, recalculé à chaque filtre. Utilisé par le serveur, et dans le navigateur
// avec le fichier d'un visiteur. Sous 20 personnes, aucun chiffre ne sort d'ici.
const { FACTEURS, GROUPE_MINIMUM, SERVICES, TRANCHES, dansTranche, estParti, taux } = require('./calculs');
const { vueGroupes } = require('./groupes');
const { enFrancais } = require('./libelles');

class FiltreInconnu extends Error {}

const NOTES = { satisfaction: 'JobSatisfaction', equilibre: 'WorkLifeBalance', environnement: 'EnvironmentSatisfaction' };
const ECARTS_AFFICHES = 4;

// Une colonne absente du fichier : pas de filtre, pas de graphique.
const present = (fiches, champ) => fiches.some(f => f[champ] !== undefined);

function definir(fiches, services) {
  const postes = [...new Set(fiches.map(f => f.JobRole).filter(Boolean))];
  return {
    service: services.map(s => ({ ...s, test: f => f.Department === s.cle })),
    poste: postes.length ? postes.map(p => ({ cle: p, libelle: enFrancais('JobRole', p), test: f => f.JobRole === p })) : null,
    anciennete: TRANCHES.map(t => ({ cle: t.cle, libelle: t.libelle, test: dansTranche(t) })),
    heures: present(fiches, 'OverTime')
      ? [{ cle: 'avec', libelle: 'Avec', test: f => f.OverTime === 'Yes' }, { cle: 'sans', libelle: 'Sans', test: f => f.OverTime === 'No' }]
      : null,
  };
}

function compter(fiches) {
  if (fiches.length < GROUPE_MINIMUM) return { effectif: null, departs: null, part: null };
  return { effectif: fiches.length, departs: fiches.filter(estParti).length, part: taux(fiches) };
}

function vueRapport(fiches, services = SERVICES, filtres = {}) {
  const dimensions = definir(fiches, services);
  const actifs = Object.entries(filtres).filter(([, v]) => v).map(([d, cle]) => {
    const valeur = Object.hasOwn(dimensions, d) && dimensions[d]?.find(v => v.cle === cle);
    if (!valeur) throw new FiltreInconnu(`${d} : ${cle}`);
    return { dimension: d, cle, libelle: valeur.libelle, test: valeur.test };
  });
  const choisir = (sauf = []) => fiches.filter(f => actifs.every(a => sauf.includes(a.dimension) || a.test(f)));
  const groupe = choisir();
  if (groupe.length < GROUPE_MINIMUM) throw new FiltreInconnu(`moins de ${GROUPE_MINIMUM} personnes`);
  const actif = d => actifs.find(a => a.dimension === d);

  // Comme dans Power BI : un graphique garde toutes ses barres, même quand l'une d'elles sert de filtre.
  const decouper = d => dimensions[d] && (base => dimensions[d]
    .map(({ cle, libelle, test }) => { const g = base.filter(test); return { cle, libelle, vide: g.length === 0, ...compter(g) }; })
    .filter(p => !p.vide || d !== 'poste'))(choisir([d]));

  const base = choisir(['service', 'anciennete']);
  const carte = dimensions.service.map(s => ({
    cle: s.cle, libelle: s.libelle,
    cases: dimensions.anciennete.map(t => compter(base.filter(f => s.test(f) && t.test(f)))),
  }));
  const ecarts = FACTEURS.map(({ cle, libelle, test }) => ({
    cle, libelle, avec: compter(groupe.filter(test)), sans: compter(groupe.filter(f => !test(f))),
  })).filter(e => e.avec.part !== null && e.sans.part !== null && e.avec.part > e.sans.part)
    .sort((a, b) => (b.avec.part - b.sans.part) - (a.avec.part - a.sans.part)).slice(0, ECARTS_AFFICHES);

  // Le groupe à regarder en premier, parmi ceux que les filtres laissent visibles.
  const premier = carte.flatMap(l => l.cases.map((c, i) => ({
    service: { cle: l.cle, libelle: l.libelle }, anciennete: { cle: TRANCHES[i].cle, libelle: TRANCHES[i].libelle }, ...c,
  }))).filter(c => c.part > 0 && ['service', 'anciennete'].every(d => !actif(d) || actif(d).cle === c[d].cle))
    .sort((a, b) => b.part - a.part || b.effectif - a.effectif)[0] ?? null;
  const seul = actifs.length === 2 && actif('service') && actif('anciennete');

  return {
    groupeMinimum: GROUPE_MINIMUM,
    entreprise: compter(fiches),
    groupe: compter(groupe),
    filtres: Object.fromEntries(actifs.map(a => [a.dimension, { cle: a.cle, libelle: a.libelle }])),
    decoupages: Object.fromEntries(Object.keys(dimensions).map(d => [d, decouper(d)])),
    notes: Object.fromEntries(Object.entries(NOTES).filter(([, champ]) => present(fiches, champ)).map(([cle, champ]) => [
      cle, [1, 2, 3, 4].map(n => ({ cle: String(n), libelle: `${n} sur 4`, ...compter(groupe.filter(f => +f[champ] === n)) })),
    ])),
    tranches: TRANCHES.map(t => t.libelle),
    carte, ecarts, premier,
    // Sentinelle enquête sur un service et une ancienneté : le rapport y mène quand ce sont les deux seuls filtres.
    lienGroupe: seul
      ? vueGroupes(fiches, services).groupes.find(g => g.service === actif('service').libelle && g.trancheCle === actif('anciennete').cle)?.cle ?? null
      : null,
  };
}

module.exports = { FiltreInconnu, vueRapport };
