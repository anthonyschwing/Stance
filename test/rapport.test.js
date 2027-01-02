// Le rapport du Cockpit : mêmes chiffres que partout, filtres croisés, jamais un petit groupe.
const test = require('node:test');
const assert = require('node:assert/strict');
const { lireFiches, vueCockpit } = require('../lib/demo');
const { vueRapport, FiltreInconnu } = require('../lib/rapport');
const { lireCsv, versTableau, proposer, convertir } = require('../lib/import');
const exemple = require('../scripts/exemple-salaries');
const app = require('../server.js');

const fiches = lireFiches();
const importer = contenu => { const t = versTableau(lireCsv(contenu)); return convertir(t, proposer(t)); };

test('sans filtre : mêmes chiffres que les calculs de référence', () => {
  const [r, c] = [vueRapport(fiches), vueCockpit(fiches)];
  assert.deepEqual(r.entreprise, { effectif: 1470, departs: 237, part: 16.1 });
  assert.deepEqual(r.groupe, r.entreprise);
  assert.deepEqual(r.decoupages.service.map(s => [s.libelle, s.effectif, s.departs, s.part]), c.services.map(s => [s.libelle, s.effectif, s.departs, s.partDeparts]));
  assert.deepEqual(r.carte.map(l => l.cases.map(x => x.part)), c.carte.services.map(s => s.cases));
  assert.deepEqual(r.ecarts.map(e => [e.cle, e.avec.part, e.sans.part]),
    c.facteurs.filter(f => f.ecart > 0).sort((a, b) => b.ecart - a.ecart).slice(0, 4).map(f => [f.cle, f.avec.partDeparts, f.sans.partDeparts]));
  assert.deepEqual([r.premier.service.libelle, r.premier.anciennete.libelle, r.premier.part, r.lienGroupe], ['Commercial', '0 à 2 ans', 35, null]);
});

test('Commercial, 0 à 2 ans : le groupe, le premier écart et le lien vers son analyse', () => {
  const r = vueRapport(fiches, undefined, { service: 'Sales', anciennete: '0-2' });
  assert.deepEqual(r.groupe, { effectif: 103, departs: 36, part: 35 });
  assert.deepEqual([r.ecarts[0].cle, r.ecarts[0].avec.part, r.ecarts[0].sans.part], ['heures', 62.1, 24.3]);
  assert.equal(r.lienGroupe, 'commercial-0-2');
  // Le graphique d'un filtre garde ses autres barres.
  assert.equal(r.decoupages.service.find(s => s.cle === 'Research & Development').part, 26.5);
  assert.equal(vueRapport(fiches, undefined, { service: 'Sales', anciennete: '0-2', heures: 'avec' }).lienGroupe, null);
});

// Tous les chemins possibles, filtre après filtre.
function parcourir(f, services) {
  const vus = new Set();
  const suite = [{}];
  while (suite.length) {
    const filtres = suite.pop();
    const cle = JSON.stringify(Object.entries(filtres).sort());
    if (vus.has(cle)) continue;
    vus.add(cle);
    const r = vueRapport(f, services, filtres);
    assert.ok(r.groupe.effectif >= 20, cle);
    JSON.stringify(r, (k, v) => {
      if (v && typeof v === 'object' && 'effectif' in v) {
        assert.ok(v.effectif === null ? v.departs === null && v.part === null : v.effectif >= 20, `${cle} ${k}`);
      }
      return v;
    });
    for (const [d, parties] of Object.entries(r.decoupages)) for (const p of parties ?? []) if (p.part !== null) suite.push({ ...filtres, [d]: p.cle });
  }
  return vus.size;
}
test('tous les filtres possibles : 20 personnes au moins, partout', () => {
  assert.ok(parcourir(fiches) > 50);
  const { fiches: f, services } = importer(exemple.generer());
  assert.ok(parcourir(f, services) > 20);
});

test('courbe de l’ancienneté : chaque salarié compté une fois, 20 personnes au moins par point', () => {
  const { courbe } = vueRapport(fiches);
  assert.deepEqual([courbe.reduce((s, p) => s + p.effectif, 0), courbe.reduce((s, p) => s + p.departs, 0)], [1470, 237]);
  courbe.forEach((p, i) => assert.ok(p.effectif >= 20 && p.de <= p.a && (i === 0 || p.de > courbe[i - 1].a)));
});

test('départs dans le temps : seulement si le fichier donne les dates', () => {
  assert.equal(vueRapport(fiches).temps, null);
  const { fiches: f, services } = importer(exemple.generer());
  const { temps } = vueRapport(f, services);
  assert.deepEqual([temps.length, temps[0].mois, temps.at(-1).mois, temps.reduce((s, m) => s + m.departs, 0)], [24, '2025-01', '2026-12', 88]);
  // Le mois seul est gardé, et un filtre garde la même période.
  assert.ok(f.every(x => x.MoisDepart === undefined || /^\d{4}-\d{2}$/.test(x.MoisDepart)));
  const boutiques = vueRapport(f, services, { service: 'Boutiques' }).temps;
  assert.deepEqual([boutiques.length, boutiques.reduce((s, m) => s + m.departs, 0)], [24, 28]);
  // Trop de départs sans date : la courbe serait fausse, elle n'est pas montrée.
  const partis = f.filter(x => x.MoisDepart);
  const troues = f.map(x => (partis.indexOf(x) >= 0 && partis.indexOf(x) < 30 ? { ...x, MoisDepart: undefined } : x));
  assert.equal(vueRapport(troues, services).temps, null);
});

test('filtre inconnu, ou groupe trop petit : refusé', () => {
  for (const f of [{ service: 'Inconnu' }, { salaire: '1' }, { service: 'Human Resources', anciennete: '0-2' }, { __proto__: null, constructor: 'x' }, { service: ['Sales', 'x'] }]) {
    assert.throws(() => vueRapport(fiches, undefined, f), FiltreInconnu);
  }
  assert.equal(vueRapport(fiches, undefined, { service: '' }).groupe.effectif, 1470);
});

test('colonnes absentes du fichier d’un visiteur : ni filtre ni graphique', () => {
  const { fiches: f, services } = importer(['Service;Parti;Ancienneté;Niveau de poste;Années depuis la dernière promotion',
    ...Array.from({ length: 60 }, (_, i) => `${i % 2 ? 'Vente' : 'Achats'};${i % 5 ? 'non' : 'oui'};${i % 9};${1 + (i % 3)};1`)].join('\n'));
  const r = vueRapport(f, services);
  assert.deepEqual([r.decoupages.poste, r.decoupages.heures, r.notes], [null, null, {}]);
  assert.throws(() => vueRapport(f, services, { heures: 'avec' }), FiltreInconnu);
});

test('/api/v2/rapport : répond, et refuse proprement', async () => {
  const serveur = app.listen(0);
  await new Promise(r => serveur.once('listening', r));
  const lire = async q => { const res = await fetch(`http://127.0.0.1:${serveur.address().port}/api/v2/rapport${q}`); return [res.status, await res.json()]; };
  const [ok, r] = await lire('?service=Research+%26+Development');
  assert.deepEqual([ok, r.groupe.effectif], [200, 961]);
  assert.deepEqual(await lire('?service=x'), [400, { error: 'Ce filtre n’est pas possible.' }]);
  serveur.close();
});
