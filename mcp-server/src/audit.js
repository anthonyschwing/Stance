// Journal d'audit local : une ligne JSON par appel d'outil dans audit/audit.jsonl.
// Fichier 100% local, jamais transmis ailleurs — sert uniquement de preuve
// de tracabilite pour les acces en lecture aux donnees RH sensibles.

import { appendFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const AUDIT_DIR = join(__dirname, '..', 'audit');
const AUDIT_FILE = join(AUDIT_DIR, 'audit.jsonl');

/**
 * Enregistre un appel d'outil dans le journal d'audit.
 * @param {object} entry
 * @param {string} entry.tool - nom de l'outil appele
 * @param {object} entry.params - parametres recus (deja valides par zod)
 * @param {boolean} entry.success - true si l'appel s'est bien deroule
 * @param {number} [entry.resultCount] - nombre de resultats renvoyes
 * @param {string} [entry.error] - message d'erreur si success=false
 */
export async function logAuditEntry({ tool, params, success, resultCount, error }) {
  const line = JSON.stringify({
    timestamp: new Date().toISOString(),
    tool,
    params,
    resultCount: resultCount ?? null,
    success,
    error: error ?? null
  });

  try {
    await mkdir(AUDIT_DIR, { recursive: true });
    await appendFile(AUDIT_FILE, line + '\n', 'utf8');
  } catch (err) {
    // L'audit ne doit jamais faire planter un appel d'outil : on se contente
    // de signaler l'echec d'ecriture sur stderr (stdout est reserve au
    // protocole MCP en transport stdio).
    console.error(`[audit] impossible d'ecrire dans ${AUDIT_FILE}: ${err.message}`);
  }
}

export { AUDIT_FILE };
