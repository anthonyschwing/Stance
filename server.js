require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');
const { REQUIRED_FIELDS, MAPPABLE_FIELDS, describeFieldsForPrompt } = require('./field-schema');
const demo = require('./lib/demo');
const { vueGroupes, vueParcours } = require('./lib/groupes');
const askStance = require('./lib/ask-stance');
const sentinelle = require('./lib/sentinelle');
const compass = require('./lib/compass');

const app = express();
// ─── Import kill switch ─────────────────────────────────────────────────────
// Hiding the button is not enough: these routes need no login. Keep in sync
// with IMPORT_ENABLED in assets/dashboard-app.jsx. Runs before the body parser
// so that nothing sent to a blocked route is read.
const IMPORT_ENABLED = false;

app.use(['/api/upload', '/api/import'], (req, res, next) => {
  if (IMPORT_ENABLED) return next();
  res.status(403).json({ error: 'Import is disabled' });
});

// L'ancien Ask Stance (RAG) est fermé : sans limite, il pouvait vider le crédit Claude.
// Le code reste dans api/ask.py et rag/. Le nouveau : POST /api/v2/demander.
app.use(['/api/ask', '/api/rag-ask'], (req, res) => res.status(410).json({ error: 'Cette adresse est fermée. Utilisez /api/v2/demander.' }));

// Anciennes adresses, fermées avant tout traitement. Les dernières donnaient un score par salarié :
// Stance n'en calcule plus depuis le 31/12/2026.
const ADRESSES_FERMEES = [
  '/api/employees', '/api/departments', '/api/summary', '/api/cockpit',
  '/api/stability-history', '/api/snapshot-stability', '/api/v2/salaries',
];
app.use(ADRESSES_FERMEES, (req, res) => res.status(410).json({ error: 'Cette adresse est fermée.' }));

// Seul Ask Stance reçoit du texte ; 15 Mo ne servent qu'à l'ancien import, coupé.
app.use(express.json({ limit: IMPORT_ENABLED ? '15mb' : '100kb' }));

// ─── IBM HR data helpers ─────────────────────────────────────────────

function parseCSV(text) {
  const lines = text.replace(/\r/g, '').split('\n');
  if (!lines.length) return [];
  const headers = lines[0]
    .replace(/^﻿/, '') // strip BOM (IBM CSV starts with ﻿Age)
    .split(',')
    .map(h => h.trim().replace(/^"|"$/g, ''));
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const vals = lines[i].split(',');
    const obj = {};
    headers.forEach((h, j) => { obj[h] = (vals[j] || '').replace(/^"|"$/g, '').trim(); });
    rows.push(obj);
  }
  return rows;
}

const PORT = process.env.PORT || 3000;

const BASE_URL = 'https://api.airtable.com/v0';
const API_KEY = process.env.AIRTABLE_API_KEY;
const BASE_ID = process.env.AIRTABLE_BASE_ID;
const MAKE_CSV_WEBHOOK_URL = process.env.MAKE_CSV_WEBHOOK_URL;

const TABLE_MAPPING           = process.env.AIRTABLE_MAPPING_TABLE           || 'Client_Field_Mappings';

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const ANTHROPIC_MODEL   = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5';

// ─── Airtable helper ────────────────────────────────────────────────────────

async function airtableFetch(tableName, options = {}) {
  if (!API_KEY || !BASE_ID) {
    throw new Error('AIRTABLE_API_KEY and AIRTABLE_BASE_ID must be set in .env');
  }

  const url = new URL(`${BASE_URL}/${BASE_ID}/${encodeURIComponent(tableName)}`);

  if (options.maxRecords) url.searchParams.set('maxRecords', options.maxRecords);
  if (options.fields)     options.fields.forEach(f => url.searchParams.append('fields[]', f));
  if (options.view)       url.searchParams.set('view', options.view);
  if (options.sort)       options.sort.forEach((s, i) => {
    url.searchParams.set(`sort[${i}][field]`, s.field);
    url.searchParams.set(`sort[${i}][direction]`, s.direction || 'desc');
  });
  if (options.filterByFormula) {
    url.searchParams.set('filterByFormula', options.filterByFormula);
  }

  const records = [];
  let offset = null;

  do {
    if (offset) url.searchParams.set('offset', offset);

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${API_KEY}` }
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Airtable ${res.status}: ${body}`);
    }

    const json = await res.json();
    records.push(...json.records);
    offset = json.offset || null;
  } while (offset && (!options.maxRecords || records.length < options.maxRecords));

  return records.slice(0, options.maxRecords || records.length).map(r => ({ id: r.id, ...r.fields }));
}

async function airtableWrite(method, tableName, fields, recordId) {
  const url = `${BASE_URL}/${BASE_ID}/${encodeURIComponent(tableName)}${recordId ? '/' + recordId : ''}`;
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ fields })
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Airtable ${res.status}: ${body}`);
  }
  return res.json();
}

// ─── Client data import — smart column mapping ──────────────────────────────
// Translates a client's raw CSV/Excel export into the IBM-schema column
// names Sentinelle/Make already expect, upstream of the existing
// /api/upload → Make pipeline. Never writes to Airtable/Employee Analytics
// directly and never touches the Make scenario — purely a translation layer.

function normalizeHeader(h) {
  return String(h || '').trim().toLowerCase();
}

function parseExcelBuffer(buffer) {
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
}

function parseImportFile(fileData, filename) {
  const name = (filename || '').toLowerCase();
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    return parseExcelBuffer(Buffer.from(fileData, 'base64'));
  }
  return parseCSV(fileData);
}

function csvEscape(v) {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function rowsToCSV(rows) {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const lines = [headers.map(csvEscape).join(',')];
  rows.forEach(row => lines.push(headers.map(h => csvEscape(row[h])).join(',')));
  return lines.join('\n');
}

// Renames columns to their mapped internal field name; unmapped source
// columns are dropped. Never guesses — only what the user confirmed.
function applyMapping(rows, mapping) {
  const active = mapping.filter(m => m.internalField && m.internalField !== 'none');
  return rows.map(row => {
    const out = {};
    active.forEach(m => { out[m.internalField] = row[m.sourceColumn]; });
    return out;
  });
}

const MAPPING_TOOL = {
  name: 'propose_field_mapping',
  description: 'Propose which internal Stance field each raw column from a client HR export corresponds to.',
  input_schema: {
    type: 'object',
    properties: {
      mappings: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            sourceColumn: { type: 'string' },
            internalField: { type: 'string', description: 'One of the listed internal field keys, or "none" if no confident match exists.' },
            confidence: { type: 'number', description: '0-100' }
          },
          required: ['sourceColumn', 'internalField', 'confidence']
        }
      }
    },
    required: ['mappings']
  }
};

async function suggestFieldMapping(headers, sampleRows) {
  if (!ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY not configured');

  const columnLines = headers.map(h => {
    const examples = sampleRows.map(r => r[h]).filter(v => v !== undefined && v !== '').slice(0, 3).join(' | ');
    return `- "${h}" — example values: ${examples || '(empty)'}`;
  }).join('\n');

  const prompt = `Internal Stance fields available for mapping:\n${describeFieldsForPrompt()}\n\n` +
    `Raw columns detected in the client's file:\n${columnLines}\n\n` +
    `For every raw column, propose the single best-matching internal field key from the list above, ` +
    `or "none" if nothing matches confidently. Never invent a field key that isn't in the list above.`;

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: 1536,
      system: 'You are Stance\'s data-import assistant. Map raw HR export columns to a fixed internal schema. Be conservative: if a column\'s meaning is ambiguous, return "none" rather than guessing.',
      tools: [MAPPING_TOOL],
      tool_choice: { type: 'tool', name: 'propose_field_mapping' },
      messages: [{ role: 'user', content: prompt }]
    })
  });

  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const block = (data.content || []).find(b => b.type === 'tool_use' && b.name === 'propose_field_mapping');
  if (!block) throw new Error('Claude did not return a structured mapping');
  return block.input.mappings || [];
}

async function getConfirmedMapping(client) {
  if (!API_KEY || !BASE_ID || !client) return {};
  try {
    const records = await airtableFetch(TABLE_MAPPING, {
      filterByFormula: `AND({Client}='${String(client).replace(/'/g, "\\'")}', {Status}='Confirmed')`
    });
    const map = {};
    records.forEach(r => {
      if (r.Source_Column && r.Internal_Field) map[normalizeHeader(r.Source_Column)] = r.Internal_Field;
    });
    return map;
  } catch (err) {
    console.warn('[getConfirmedMapping] falling back to no cached mapping:', err.message);
    return {};
  }
}

async function upsertMappingRecords(client, filename, mapping) {
  if (!API_KEY || !BASE_ID) return;
  const active = mapping.filter(m => m.internalField && m.internalField !== 'none');
  const today = new Date().toISOString().slice(0, 10);

  for (const m of active) {
    try {
      const existing = await airtableFetch(TABLE_MAPPING, {
        filterByFormula: `AND({Client}='${String(client).replace(/'/g, "\\'")}', {Internal_Field}='${m.internalField}')`,
        maxRecords: 1
      });
      const fields = {
        Client: client,
        Internal_Field: m.internalField,
        Source_Column: m.sourceColumn,
        Sample_Value: m.sampleValue != null ? String(m.sampleValue) : '',
        Status: 'Confirmed',
        Confirmed_At: today,
        Source_File: filename || ''
      };
      if (existing.length) await airtableWrite('PATCH', TABLE_MAPPING, fields, existing[0].id);
      else await airtableWrite('POST', TABLE_MAPPING, fields);
    } catch (err) {
      console.warn(`[upsertMappingRecords] could not persist mapping for ${m.internalField}:`, err.message);
    }
  }
}

async function forwardCsvToMake(csvData, filename) {
  if (!MAKE_CSV_WEBHOOK_URL) throw new Error('MAKE_CSV_WEBHOOK_URL not configured');
  const makeRes = await fetch(MAKE_CSV_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ csv_data: csvData, filename: filename || 'upload.csv' })
  });
  console.log('[forwardCsvToMake] Make responded:', makeRes.status);
  return makeRes.status;
}

// ─── API v2 : fichier IBM, par groupes ───────────────────────────────────────

// Des groupes d'au moins 20 personnes, jamais un salarié. Aucune de ces réponses ne dépend d'Airtable.
const VUES = {
  '/api/v2/cockpit': demo.vueCockpit,
  '/api/v2/groupes': vueGroupes,
  '/api/v2/parcours': vueParcours,
  '/api/v2/postes': compass.vuePostes,
};
for (const [chemin, vue] of Object.entries(VUES)) {
  app.get(chemin, (req, res) => {
    try {
      res.json(vue(demo.lireFiches()));
    } catch (err) {
      console.error(`[${chemin}]`, err.message);
      res.status(503).json({ error: 'Données indisponibles' });
    }
  });
}

// Ask Stance, sans N8N : le calcul est fait ici, Claude traduit la question puis rédige.
const reponsesAskStance = new Map();
const limiterAskStance = askStance.creerLimite();

// Vercel écrit lui-même cet en-tête : un visiteur ne peut pas le falsifier.
const lireVisiteur = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim();

app.post('/api/v2/demander', async (req, res) => {
  const nettoyer = t => (typeof t === 'string' ? t.replace(/\s+/g, ' ').trim() : '');
  const question = nettoyer(req.body?.question);
  // Pour comprendre une question de suite, comme « et en R&D ? ».
  const precedentes = (Array.isArray(req.body?.precedentes) ? req.body.precedentes : [])
    .map(nettoyer).filter(t => t && t.length <= askStance.QUESTION_MAX).slice(-3);
  if (!question || question.length > askStance.QUESTION_MAX) {
    return res.status(400).json({ error: `Écrivez une question de ${askStance.QUESTION_MAX} caractères au plus.` });
  }
  const cle = [...precedentes, question].join('\n').toLowerCase();
  // Une question déjà posée ne coûte rien et ne compte pas dans la limite.
  if (reponsesAskStance.has(cle)) return res.json(reponsesAskStance.get(cle));
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'Ask Stance n’est pas disponible pour le moment.' });
  const limite = (app.locals.limiterAskStance || limiterAskStance)(lireVisiteur(req));
  if (limite) {
    return res.status(429).json({ error: limite === 'visiteur'
      ? 'Vous avez posé beaucoup de questions. Réessayez dans une heure.'
      : 'Ask Stance a reçu beaucoup de questions aujourd’hui. Réessayez demain.' });
  }
  try {
    const reponse = await askStance.repondre(question, precedentes);
    if (reponsesAskStance.size >= 200) reponsesAskStance.delete(reponsesAskStance.keys().next().value);
    reponsesAskStance.set(cle, reponse);
    res.json(reponse);
  } catch (err) {
    console.error('[/api/v2/demander]', err.message);
    res.status(502).json({ error: 'Stance n’a pas réussi à répondre. Reposez la question dans un instant.' });
  }
});

// Les agents, Sentinelle et Compass : le travail est envoyé au fil de l'eau, une ligne JSON par étape, puis la conclusion.
const limiterAgents = askStance.creerLimite({ parVisiteur: 15, parJour: 250 });

// preparer(corps) rend la fonction qui lance l'agent, ou null si la demande n'est pas valable.
function servirAgent(chemin, nom, preparer) {
  app.post(chemin, async (req, res) => {
    const lancer = preparer(req.body || {});
    if (!lancer) return res.status(400).json({ error: 'Cette demande n’est pas valable.' });
    if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: `${nom} n’est pas disponible pour le moment.` });
    const limite = (app.locals.limiterAgents || limiterAgents)(lireVisiteur(req));
    if (limite) {
      return res.status(429).json({ error: limite === 'visiteur'
        ? 'Vous avez beaucoup fait travailler les agents. Réessayez dans une heure.'
        : 'Les agents ont beaucoup travaillé aujourd’hui. Réessayez demain.' });
    }
    // Le visiteur s'en va : l'agent s'arrête, et ne coûte plus rien.
    const arret = new AbortController();
    res.on('close', () => arret.abort());
    res.set({ 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' });
    res.flushHeaders();
    const envoyer = ligne => { if (!res.writableEnded && !res.destroyed) res.write(`${JSON.stringify(ligne)}\n`); };
    try {
      envoyer({ type: 'conclusion', ...(await lancer({ arret: arret.signal, surEtape: e => envoyer({ type: 'etape', ...e }) })) });
    } catch (err) {
      if (!arret.signal.aborted) {
        console.error(`[${chemin}]`, err.message);
        envoyer({ type: 'erreur', error: `${nom} n’a pas pu finir son travail. Relancez dans un instant.` });
      }
    }
    res.end();
  });
}
servirAgent('/api/v2/enqueter', 'Sentinelle', ({ groupe }) =>
  (groupe === undefined || (typeof groupe === 'string' && sentinelle.existe(groupe)) ? o => sentinelle.enqueter({ groupe, ...o }) : null));
servirAgent('/api/v2/orienter', 'Compass', ({ poste, souhait }) =>
  (compass.accepte(poste, souhait) ? o => compass.orienter({ poste, souhait, ...o }) : null));

// ─── CSV Upload → Make Ingestion ────────────────────────────────────────────

app.post('/api/upload', async (req, res) => {
  const { csv_data, filename } = req.body || {};
  if (!csv_data) return res.status(400).json({ error: 'csv_data is required' });

  try {
    await forwardCsvToMake(csv_data, filename);
    res.json({ ok: true });
  } catch (err) {
    console.error('[/api/upload]', err.message);
    const status = err.message === 'MAKE_CSV_WEBHOOK_URL not configured' ? 503 : 500;
    res.status(status).json({ error: err.message });
  }
});

// ─── Client data import — smart column mapping ─────────────────────────────

app.get('/api/import/fields', (req, res) => res.json(MAPPABLE_FIELDS));

app.post('/api/import/inspect', (req, res) => {
  const { file_data, filename } = req.body || {};
  if (!file_data) return res.status(400).json({ error: 'file_data is required' });

  try {
    const rows = parseImportFile(file_data, filename);
    if (!rows.length) return res.status(400).json({ error: 'File has no readable rows' });
    res.json({ headers: Object.keys(rows[0]), sampleRows: rows.slice(0, 5), rowCount: rows.length });
  } catch (err) {
    console.error('[/api/import/inspect]', err.message);
    res.status(400).json({ error: `Could not read file: ${err.message}` });
  }
});

app.post('/api/import/mapping/suggest', async (req, res) => {
  const { file_data, filename, client } = req.body || {};
  if (!file_data) return res.status(400).json({ error: 'file_data is required' });

  try {
    const rows = parseImportFile(file_data, filename);
    if (!rows.length) return res.status(400).json({ error: 'File has no readable rows' });

    const headers = Object.keys(rows[0]);
    const sample = rows.slice(0, 5);

    const cached = await getConfirmedMapping(client);
    const unresolved = headers.filter(h => !cached[normalizeHeader(h)]);

    const suggestions = unresolved.length ? await suggestFieldMapping(unresolved, sample) : [];

    const mapping = headers.map(h => {
      const firstNonEmpty = sample.find(r => r[h] !== undefined && r[h] !== '');
      const sampleValue = firstNonEmpty ? firstNonEmpty[h] : '';
      const cachedField = cached[normalizeHeader(h)];

      if (cachedField) {
        return { sourceColumn: h, internalField: cachedField, confidence: 100, status: 'Reused', sampleValue };
      }
      const s = unresolved.includes(h) ? suggestions.find(x => x.sourceColumn === h) : null;
      const internalField = s && s.internalField !== 'none' ? s.internalField : null;
      return {
        sourceColumn: h,
        internalField,
        confidence: s ? s.confidence : 0,
        status: internalField ? 'Suggested' : 'Unmapped',
        sampleValue
      };
    });

    const missingRequired = REQUIRED_FIELDS.filter(f => !mapping.some(m => m.internalField === f));

    res.json({ mapping, missingRequired, rowCount: rows.length });
  } catch (err) {
    console.error('[/api/import/mapping/suggest]', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/import/mapping/confirm', async (req, res) => {
  const { file_data, filename, client, mapping } = req.body || {};
  if (!file_data) return res.status(400).json({ error: 'file_data is required' });
  if (!client || !String(client).trim()) return res.status(400).json({ error: 'client is required to save this mapping' });
  if (!Array.isArray(mapping) || !mapping.length) return res.status(400).json({ error: 'mapping is required' });

  const seen = new Map();
  for (const m of mapping) {
    if (!m.internalField || m.internalField === 'none') continue;
    if (seen.has(m.internalField)) {
      return res.status(400).json({ error: `Two columns are both mapped to "${m.internalField}" — pick one before confirming.` });
    }
    seen.set(m.internalField, m.sourceColumn);
  }

  const missingRequired = REQUIRED_FIELDS.filter(f => !seen.has(f));
  if (missingRequired.length) {
    return res.status(400).json({ error: 'Required fields are not mapped', missingRequired });
  }

  try {
    const rows = parseImportFile(file_data, filename);
    if (!rows.length) return res.status(400).json({ error: 'File has no readable rows' });

    const transformed = applyMapping(rows, mapping);
    const csvText = rowsToCSV(transformed);

    await upsertMappingRecords(client, filename, mapping);
    await forwardCsvToMake(csvText, filename || 'import.csv');

    res.json({ ok: true, client, rowsImported: transformed.length });
  } catch (err) {
    console.error('[/api/import/mapping/confirm]', err.message);
    const status = err.message === 'MAKE_CSV_WEBHOOK_URL not configured' ? 503 : 500;
    res.status(status).json({ error: err.message });
  }
});

app.get('/api/import/mapping/:client', async (req, res) => {
  try {
    const records = await airtableFetch(TABLE_MAPPING, {
      filterByFormula: `AND({Client}='${req.params.client.replace(/'/g, "\\'")}', {Status}='Confirmed')`
    });
    res.json(records.map(r => ({
      internalField: r.Internal_Field,
      sourceColumn: r.Source_Column,
      confirmedAt: r.Confirmed_At
    })));
  } catch (err) {
    console.error('[/api/import/mapping/:client]', err.message);
    res.json([]);
  }
});

// Le serveur répond. Rien sur sa configuration : l'adresse est publique.
app.get('/api/health', (req, res) => res.json({ ok: true }));

// ─── Static files ────────────────────────────────────────────────────────────

// Vercel donne la même date à tous les fichiers : deux versions d'une page de même taille
// auraient la même empreinte, et un visiteur de retour garderait l'ancienne.
const SANS_MEMOIRE = { etag: false, lastModified: false, cacheControl: false, headers: { 'Cache-Control': 'no-cache' } };

// Pages withdrawn from the public site.
app.get(['/sign-in', '/signin.html', '/landing.html'], (req, res) => res.redirect('/'));

// Liste blanche : seul assets/ est servi en statique. Les pages HTML passent
// par les routes explicites ci-dessous (sendFile). Servir __dirname exposait
// tout le repo (server.js, package.json, api/, rag/, tests, .git/config...).
app.use('/assets', express.static(path.join(__dirname, 'assets')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'web', 'dist', 'index.html'), SANS_MEMOIRE));
// Le Cockpit : des totaux seulement, ouvert à tous.
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'web', 'dist', 'vue-cockpit.html'), SANS_MEMOIRE));
// Les groupes : une seule page, qui lit l'adresse.
app.get(['/groupes', '/groupes/:cle'], (req, res) => res.sendFile(path.join(__dirname, 'web', 'dist', 'groupes.html'), SANS_MEMOIRE));
app.get('/echange', (req, res) => res.sendFile(path.join(__dirname, 'web', 'dist', 'echange.html'), SANS_MEMOIRE));
// Il n'y a plus de liste ni de fiche par salarié.
app.get(['/salaries', '/salaries/:numero'], (req, res) => res.redirect('/groupes'));
// Fichier d'un visiteur : lu et calculé dans son navigateur, rien n'arrive ici.
app.get('/charger', (req, res) => res.sendFile(path.join(__dirname, 'web', 'dist', 'charger.html'), SANS_MEMOIRE));
app.get('/confiance', (req, res) => res.sendFile(path.join(__dirname, 'web', 'dist', 'confiance.html'), SANS_MEMOIRE));
// Le chatbot s'ouvre sur le Cockpit.
app.get('/demander', (req, res) => res.redirect('/dashboard#demander'));
// Anciennes adresses. Les anciennes pages restent dans le dépôt, mais ne sont plus servies.
app.get(['/cockpit', '/employee', '/v2/dashboard', '/v2/cockpit'], (req, res) => res.redirect('/dashboard'));

// ─── Nouveau front (web/dist) ────────────────────────────────────────────────
const WEB_DIST = path.join(__dirname, 'web', 'dist');
app.use('/v2/assets', express.static(path.join(WEB_DIST, 'assets'), { immutable: true, maxAge: '1y' }));
for (const fichier of ['partage.png', 'robots.txt', 'sitemap.xml', 'exemple-salaries.csv']) {
  app.get(`/${fichier}`, (req, res) => res.sendFile(path.join(WEB_DIST, fichier)));
}
app.get('/v2/favicon.svg', (req, res) => res.sendFile(path.join(WEB_DIST, 'favicon.svg')));
app.get(['/v2', '/v2/'], (req, res) => res.sendFile(path.join(WEB_DIST, 'index.html'), SANS_MEMOIRE));
app.get('/v2/mentions-legales', (req, res) => res.sendFile(path.join(WEB_DIST, 'mentions-legales.html'), SANS_MEMOIRE));
// Connexion encore en préparation : le build Vercel (`vercel-build`) ne la compile pas.
app.get('/v2/sign-in', (req, res) => {
  const page = path.join(WEB_DIST, 'sign-in.html');
  return fs.existsSync(page) ? res.sendFile(page, SANS_MEMOIRE) : res.redirect('/');
});

// Adresse inconnue : une page pour les visiteurs, une réponse courte pour le reste.
app.use((req, res) => {
  res.status(404);
  if (req.path.startsWith('/api/')) return res.json({ error: 'Adresse inconnue' });
  if (req.method !== 'GET' || !req.accepts('html') || /\.\w+$/.test(req.path)) return res.type('txt').send('Introuvable');
  res.sendFile(path.join(WEB_DIST, 'introuvable.html'), SANS_MEMOIRE);
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n  Stance running → http://localhost:${PORT}`);
    if (!API_KEY || !BASE_ID) {
      console.log('  ⚠  No Airtable credentials — copy .env.example to .env and fill in your keys\n');
    } else {
      console.log('  ✓  Airtable configured\n');
    }
  });
}

Object.assign(app, {
  airtableFetch,
  normalizeHeader, applyMapping, rowsToCSV, csvEscape, parseImportFile
});

module.exports = app;
