// Client Airtable en lecture seule, avec cache memoire de 5 minutes.
//
// Ce module n'appelle QUE l'endpoint GET /v0/{baseId}/{table} de l'API
// Airtable. Aucune fonction d'ecriture (create/update/delete) n'existe ici
// volontairement : meme en cas de bug cote appelant, ce module ne peut pas
// modifier Airtable.

const AIRTABLE_API_URL = 'https://api.airtable.com/v0';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

// Champ(s) candidats pour l'identifiant employe, par ordre de preference.
// Verifie contre la vraie base (tache 4) : la table utilise un champ "ID"
// (numerique) ; "EmployeeNumber"/"Employee Number" n'existent pas du tout
// dans le schema. A dessein, on ne garde ici QUE des noms de champs
// confirmes presents : Airtable renvoie une erreur 422 (champ inconnu) des
// qu'un filterByFormula reference un nom de champ absent du schema, meme
// dans un OR(...) — un simple "repli" theorique casserait donc la requete
// reelle plutot que d'etre ignore silencieusement.
const EMPLOYEE_ID_FIELDS = ['ID'];

/** Erreur Airtable avec un message clair, destine a etre renvoye tel quel a l'appelant. */
export class AirtableError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'AirtableError';
    this.code = code; // 'INVALID_TOKEN' | 'NOT_FOUND' | 'RATE_LIMITED' | 'CONFIG' | 'UNKNOWN'
  }
}

const cache = new Map();

/** Vide le cache. Utilise par les tests ; peut aussi servir en debug manuel. */
export function clearCache() {
  cache.clear();
}

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  return entry.value;
}

function setCached(key, value) {
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function getConfig() {
  const token = process.env.AIRTABLE_TOKEN;
  const baseId = process.env.AIRTABLE_BASE_ID;
  const table = process.env.AIRTABLE_TABLE;
  if (!token || !baseId || !table) {
    throw new AirtableError(
      'CONFIG',
      "Configuration manquante : verifiez AIRTABLE_TOKEN, AIRTABLE_BASE_ID et AIRTABLE_TABLE dans le fichier .env."
    );
  }
  return { token, baseId, table };
}

// Echappe une valeur destinee a etre inseree dans une formule Airtable
// (entre guillemets doubles), pour empecher l'injection de formule.
function escapeFormulaValue(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

async function airtableGet(path, searchParams) {
  const { token, baseId } = getConfig();
  const url = new URL(`${AIRTABLE_API_URL}/${baseId}/${path}`);
  for (const [key, value] of Object.entries(searchParams || {})) {
    if (value !== undefined) url.searchParams.set(key, value);
  }

  let response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
  } catch (err) {
    throw new AirtableError('UNKNOWN', `Impossible de contacter Airtable : ${err.message}`);
  }

  if (response.status === 401 || response.status === 403) {
    throw new AirtableError('INVALID_TOKEN', "Jeton Airtable invalide ou sans droit de lecture sur cette base.");
  }
  if (response.status === 404) {
    throw new AirtableError('CONFIG', "Base ou table Airtable introuvable (verifiez AIRTABLE_BASE_ID et AIRTABLE_TABLE).");
  }
  if (response.status === 429) {
    throw new AirtableError('RATE_LIMITED', "Limite de requetes Airtable atteinte, reessayez dans quelques instants.");
  }
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new AirtableError('UNKNOWN', `Erreur Airtable (${response.status}) : ${body || response.statusText}`);
  }

  return response.json();
}

/**
 * Renvoie jusqu'a `maxRecords` profils dont {Risk Level} = "Critical",
 * tries par Risk Score decroissant. Resultat mis en cache 5 minutes
 * independamment de la limite demandee par l'appelant (on recupere un lot
 * de 50 une seule fois, puis on tronque localement).
 */
export async function fetchCriticalProfiles(maxRecords = 50) {
  const cacheKey = 'critical_profiles_top50';
  let records = getCached(cacheKey);
  if (!records) {
    const table = getConfig().table;
    const data = await airtableGet(encodeURIComponent(table), {
      filterByFormula: '{Risk Level}="Critical"',
      maxRecords: '50',
      'sort[0][field]': 'Risk Score',
      'sort[0][direction]': 'desc'
    });
    records = data.records || [];
    setCached(cacheKey, records);
  }
  return records.slice(0, maxRecords);
}

/**
 * Cherche un employe par identifiant (champ ID).
 * Renvoie l'enregistrement Airtable brut (tous champs) ou null si non trouve.
 * Resultat mis en cache 5 minutes par identifiant.
 */
export async function fetchEmployeeRecord(employeeId) {
  const cacheKey = `employee:${employeeId}`;
  const cached = getCached(cacheKey);
  if (cached !== undefined) return cached;

  const safeId = escapeFormulaValue(employeeId);
  const formula = `OR(${EMPLOYEE_ID_FIELDS.map(
    (f) => `{${f}}&""="${safeId}"`
  ).join(',')})`;

  const table = getConfig().table;
  const data = await airtableGet(encodeURIComponent(table), {
    filterByFormula: formula,
    maxRecords: '1'
  });

  const record = (data.records || [])[0] || null;
  setCached(cacheKey, record);
  return record;
}

export { EMPLOYEE_ID_FIELDS };
