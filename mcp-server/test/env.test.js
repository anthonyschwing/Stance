// Verifie que le chargement de .env est resolu depuis l'emplacement du
// fichier source (mcp-server/), pas depuis process.cwd() — essentiel car
// Claude Code lance ce serveur depuis un dossier courant quelconque.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const mcpServerDir = join(__dirname, '..');
const realEnvPath = join(mcpServerDir, '.env');

const { ENV_PATH, loadEnv } = await import('../src/env.js');

test('ENV_PATH pointe toujours vers mcp-server/.env, quel que soit process.cwd()', () => {
  assert.equal(ENV_PATH, realEnvPath);
});

test('loadEnv() charge mcp-server/.env meme si process.cwd() est un autre dossier', async (t) => {
  const marker = `STANCE_ENV_TEST_${Date.now()}`;

  // Sauvegarde un .env preexistant s'il y en a un, pour ne rien ecraser.
  let backup = null;
  try {
    backup = await readFile(realEnvPath, 'utf8');
  } catch {
    backup = null; // pas de .env existant
  }

  const originalCwd = process.cwd();
  const tmpCwd = await mkdtemp(join(tmpdir(), 'stance-mcp-cwd-'));

  t.after(async () => {
    process.chdir(originalCwd);
    delete process.env[marker];
    await rm(tmpCwd, { recursive: true, force: true });
    if (backup !== null) {
      await writeFile(realEnvPath, backup, 'utf8');
    } else {
      await rm(realEnvPath, { force: true });
    }
  });

  await writeFile(realEnvPath, `${marker}=present\n`, 'utf8');
  process.chdir(tmpCwd); // simule un dossier courant different de mcp-server/

  loadEnv();

  assert.equal(process.env[marker], 'present');
});
