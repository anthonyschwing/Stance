// Chargement de la configuration .env a un chemin resolu depuis
// l'emplacement de ce fichier source (mcp-server/), et non depuis le
// dossier courant du process. Important car quand Claude Code lance ce
// serveur, le dossier courant n'est pas forcement mcp-server/.

import { config } from 'dotenv';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// mcp-server/.env, quel que soit process.cwd().
export const ENV_PATH = join(__dirname, '..', '.env');

/**
 * Charge le fichier .env. Accepte un chemin optionnel (utilise par les
 * tests) ; par defaut, charge toujours mcp-server/.env.
 */
export function loadEnv(path = ENV_PATH) {
  return config({ path });
}
