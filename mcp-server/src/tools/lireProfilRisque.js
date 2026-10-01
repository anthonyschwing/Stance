// Outil MCP : lire_profil_risque
// Prend un identifiant employe et renvoie Risk Score, Risk Level,
// AI_Insights, HR_Recommendation, Last_AI_Analysis. Jamais la ligne complete.

import { z } from 'zod';
import { fetchEmployeeRecord, AirtableError } from '../airtable.js';

export const name = 'lire_profil_risque';

export const description =
  "Renvoie le profil de risque de depart d'un employe (Risk Score, Risk Level, " +
  'AI_Insights, HR_Recommendation, Last_AI_Analysis) a partir de son identifiant.';

export const inputShape = {
  identifiant: z.coerce
    .string()
    .min(1)
    .describe("Identifiant employe (EmployeeNumber).")
};

function toPublicShape(record, identifiant) {
  const fields = record.fields || {};
  return {
    identifiant,
    'Risk Score': fields['Risk Score'] ?? null,
    'Risk Level': fields['Risk Level'] ?? null,
    AI_Insights: fields.AI_Insights ?? null,
    HR_Recommendation: fields.HR_Recommendation ?? null,
    Last_AI_Analysis: fields.Last_AI_Analysis ?? null
  };
}

export async function execute({ identifiant }) {
  const record = await fetchEmployeeRecord(identifiant);
  if (!record) {
    throw new AirtableError('NOT_FOUND', `Aucun employe trouve pour l'identifiant "${identifiant}".`);
  }
  return toPublicShape(record, identifiant);
}
