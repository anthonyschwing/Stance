// Tests du module Airtable : cache, gestion d'erreurs. Aucun appel reseau
// reel — `fetch` est remplace par un mock pour chaque test.

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.AIRTABLE_TOKEN = 'pat_test_token';
process.env.AIRTABLE_BASE_ID = 'appTEST000000';
process.env.AIRTABLE_TABLE = 'Employee Analytics';

const { fetchCriticalProfiles, fetchEmployeeRecord, clearCache, AirtableError } = await import('../src/airtable.js');

const originalFetch = globalThis.fetch;

function mockFetch(status, body) {
  globalThis.fetch = async () => ({
    ok: status >= 200 && status < 300,
    status,
    statusText: 'mock',
    json: async () => body,
    text: async () => JSON.stringify(body)
  });
}

beforeEach(() => {
  clearCache();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('fetchCriticalProfiles renvoie les enregistrements et les met en cache', async () => {
  let callCount = 0;
  globalThis.fetch = async () => {
    callCount++;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        records: [
          { id: 'rec1', fields: { EmployeeNumber: 1, 'Risk Score': 90, 'Risk Level': 'Critical' } },
          { id: 'rec2', fields: { EmployeeNumber: 2, 'Risk Score': 80, 'Risk Level': 'Critical' } }
        ]
      })
    };
  };

  const first = await fetchCriticalProfiles(10);
  const second = await fetchCriticalProfiles(10);

  assert.equal(first.length, 2);
  assert.equal(second.length, 2);
  assert.equal(callCount, 1, 'le second appel doit utiliser le cache, pas un nouvel appel reseau');
});

test('fetchCriticalProfiles tronque localement selon maxRecords', async () => {
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      records: Array.from({ length: 5 }, (_, i) => ({
        id: `rec${i}`,
        fields: { EmployeeNumber: i, 'Risk Score': 100 - i, 'Risk Level': 'Critical' }
      }))
    })
  });

  const result = await fetchCriticalProfiles(2);
  assert.equal(result.length, 2);
});

test('fetchEmployeeRecord renvoie null si aucun enregistrement trouve', async () => {
  mockFetch(200, { records: [] });
  const record = await fetchEmployeeRecord('9999');
  assert.equal(record, null);
});

test('fetchEmployeeRecord leve AirtableError INVALID_TOKEN sur 401', async () => {
  mockFetch(401, { error: { message: 'unauthorized' } });
  await assert.rejects(
    () => fetchEmployeeRecord('1'),
    (err) => err instanceof AirtableError && err.code === 'INVALID_TOKEN'
  );
});

test('fetchEmployeeRecord leve AirtableError RATE_LIMITED sur 429', async () => {
  mockFetch(429, { error: { message: 'rate limited' } });
  await assert.rejects(
    () => fetchEmployeeRecord('1'),
    (err) => err instanceof AirtableError && err.code === 'RATE_LIMITED'
  );
});
