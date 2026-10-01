// Outil MCP : lister_profils_critiques
// Renvoie les profils dont le niveau de risque est "Critical", limites a
// `limite` resultats (defaut 10, maximum 50), tries par Risk Score decroissant.

import { z } from 'zod';
import { fetchCriticalProfiles, EMPLOYEE_ID_FIELDS } from '../airtable.js';

export const name = 'lister_profils_critiques';

export const description =
  'Liste les profils employes dont le niveau de risque de depart est "Critical", ' +
  'avec leur Risk Score, Risk Level et HR_Recommendation. Ne renvoie jamais la ligne complete.';

export const inputShape = {
  limite: z
    .number()
    .int()
    .min(1)
    .max(50)
    .optional()
    .default(10)
    .describe('Nombre maximum de profils a renvoyer (1 a 50, defaut 10).')
};

function pickIdentifiant(fields) {
  for (const key of EMPLOYEE_ID_FIELDS) {
    if (fields[key] !== undefined) return fields[key];
  }
  return null;
}

// Projection stricte : seuls ces champs sortent de l'outil, jamais la ligne
// Airtable complete (qui peut contenir des donnees RH sensibles hors scope).
function toPublicShape(record) {
  const fields = record.fields || {};
  return {
    identifiant: pickIdentifiant(fields),
    'Risk Score': fields['Risk Score'] ?? null,
    'Risk Level': fields['Risk Level'] ?? null,
    HR_Recommendation: fields.HR_Recommendation ?? null
  };
}

export async function execute({ limite }) {
  const records = await fetchCriticalProfiles(limite);
  return records.map(toPublicShape);
}
