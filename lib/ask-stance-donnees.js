// Les 1 470 fiches du fichier IBM, avec les seuls champs qu'Ask Stance peut interroger.
const { lireFiches, noter, niveau, TRANCHES } = require('./bareme');

const NIVEAUX = { faible: 'Low', modere: 'Medium', eleve: 'High', critique: 'Critical' };
let memoire = null;

function evaluer() {
  if (memoire) return memoire;
  const lignes = lireFiches().map(f => ({
    parti: f.Attrition === 'Yes',
    Department: f.Department, JobRole: f.JobRole, JobLevel: f.JobLevel,
    OverTime: f.OverTime === 'Yes' ? 'Oui' : 'Non', BusinessTravel: f.BusinessTravel,
    Anciennete: TRANCHES.find(t => +f.YearsAtCompany <= t.max).libelle,
    EnvironmentSatisfaction: f.EnvironmentSatisfaction, JobSatisfaction: f.JobSatisfaction,
    WorkLifeBalance: f.WorkLifeBalance, JobInvolvement: f.JobInvolvement,
    NiveauRisque: NIVEAUX[niveau(noter(f).score).cle],
  }));
  const valeurs = {};
  for (const champ of Object.keys(lignes[0]).filter(c => c !== 'parti')) valeurs[champ] = new Set(lignes.map(l => l[champ]));
  memoire = { lignes, valeurs };
  return memoire;
}

module.exports = { evaluer };
