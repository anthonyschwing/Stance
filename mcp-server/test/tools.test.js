// Tests des 3 outils MCP avec donnees Airtable simulees (fetch mocke).
// Verifie en particulier que seuls les champs autorises sont renvoyes.

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.AIRTABLE_TOKEN = 'pat_test_token';
process.env.AIRTABLE_BASE_ID = 'appTEST000000';
process.env.AIRTABLE_TABLE = 'Employee Analytics';

const { clearCache } = await import('../src/airtable.js');
const listerProfilsCritiques = await import('../src/tools/listerProfilsCritiques.js');
const lireProfilRisque = await import('../src/tools/lireProfilRisque.js');
const lireTrajectoire = await import('../src/tools/lireTrajectoire.js');

const originalFetch = globalThis.fetch;

beforeEach(() => {
  clearCache();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('lister_profils_critiques ne renvoie que identifiant/Risk Score/Risk Level/HR_Recommendation', async () => {
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      records: [
        {
          id: 'rec1',
          fields: {
            ID: 42,
            'Risk Score': 95,
            'Risk Level': 'Critical',
            HR_Recommendation: 'Entretien de retention urgent',
            // champ RH sensible qui ne doit JAMAIS sortir de l'outil :
            MonthlyIncome: 12000,
            AI_Insights: 'texte interne'
          }
        }
      ]
    })
  });

  const result = await listerProfilsCritiques.execute({ limite: 10 });

  assert.equal(result.length, 1);
  assert.deepEqual(Object.keys(result[0]).sort(), ['HR_Recommendation', 'Risk Level', 'Risk Score', 'identifiant'].sort());
  assert.equal(result[0].identifiant, 42);
  assert.equal(result[0]['Risk Score'], 95);
  assert.equal('MonthlyIncome' in result[0], false);
  assert.equal('AI_Insights' in result[0], false);
});

test('lister_profils_critiques respecte la limite demandee', async () => {
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      records: Array.from({ length: 20 }, (_, i) => ({
        id: `rec${i}`,
        fields: { ID: i, 'Risk Score': 100 - i, 'Risk Level': 'Critical' }
      }))
    })
  });

  const result = await listerProfilsCritiques.execute({ limite: 3 });
  assert.equal(result.length, 3);
});

test("lire_profil_risque renvoie les champs attendus pour un identifiant connu", async () => {
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      records: [
        {
          id: 'rec1',
          fields: {
            EmployeeNumber: 42,
            'Risk Score': 77,
            'Risk Level': 'High',
            AI_Insights: 'Signal de desengagement detecte',
            HR_Recommendation: 'Point individuel sous 2 semaines',
            Last_AI_Analysis: '2026-09-30',
            MonthlyIncome: 9000
          }
        }
      ]
    })
  });

  const result = await lireProfilRisque.execute({ identifiant: '42' });

  assert.deepEqual(
    Object.keys(result).sort(),
    ['AI_Insights', 'HR_Recommendation', 'Last_AI_Analysis', 'Risk Level', 'Risk Score', 'identifiant'].sort()
  );
  assert.equal(result['Risk Score'], 77);
  assert.equal('MonthlyIncome' in result, false);
});

test('lire_profil_risque leve une erreur claire pour un identifiant inconnu', async () => {
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ records: [] }) });

  await assert.rejects(
    () => lireProfilRisque.execute({ identifiant: '999999' }),
    (err) => /Aucun employe trouve/.test(err.message)
  );
});

test('lire_trajectoire renvoie les champs attendus pour un identifiant connu', async () => {
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      records: [
        {
          id: 'rec1',
          fields: {
            EmployeeNumber: 7,
            JobLevel_Cible: 3,
            Match_Score: 0.82,
            Trajectoire_Analysis: 'Progression coherente vers Lead',
            Ecart_Competences: 'Gestion de projet',
            'Risk Score': 20
          }
        }
      ]
    })
  });

  const result = await lireTrajectoire.execute({ identifiant: 7 });

  assert.deepEqual(
    Object.keys(result).sort(),
    ['Ecart_Competences', 'JobLevel_Cible', 'Match_Score', 'Trajectoire_Analysis', 'identifiant'].sort()
  );
  assert.equal(result.JobLevel_Cible, 3);
  assert.equal('Risk Score' in result, false);
});

test('lire_trajectoire leve une erreur claire pour un identifiant inconnu', async () => {
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ records: [] }) });

  await assert.rejects(
    () => lireTrajectoire.execute({ identifiant: 'inconnu' }),
    (err) => /Aucun employe trouve/.test(err.message)
  );
});
