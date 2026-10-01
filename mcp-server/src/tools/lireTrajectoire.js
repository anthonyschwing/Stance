// Outil MCP : lire_trajectoire
// Prend un identifiant employe et renvoie JobLevel_Cible, Match_Score,
// Trajectoire_Analysis, Ecart_Competences. Jamais la ligne complete.

import { z } from 'zod';
import { fetchEmployeeRecord, AirtableError } from '../airtable.js';

export const name = 'lire_trajectoire';

export const description =
  "Renvoie la trajectoire de carriere projetee d'un employe (JobLevel_Cible, " +
  'Match_Score, Trajectoire_Analysis, Ecart_Competences) a partir de son identifiant.';

export const inputShape = {
  identifiant: z.coerce
    .string()
    .min(1)
    .describe('Identifiant employe (EmployeeNumber).')
};

function toPublicShape(record, identifiant) {
  const fields = record.fields || {};
  return {
    identifiant,
    JobLevel_Cible: fields.JobLevel_Cible ?? null,
    Match_Score: fields.Match_Score ?? null,
    Trajectoire_Analysis: fields.Trajectoire_Analysis ?? null,
    Ecart_Competences: fields.Ecart_Competences ?? null
  };
}

export async function execute({ identifiant }) {
  const record = await fetchEmployeeRecord(identifiant);
  if (!record) {
    throw new AirtableError('NOT_FOUND', `Aucun employe trouve pour l'identifiant "${identifiant}".`);
  }
  return toPublicShape(record, identifiant);
}
