// Chargement d'un fichier dans le navigateur : lecture, colonnes, valeurs, et mêmes calculs que la démo.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { lireFiches, SOURCE, vueCockpit } = require('../lib/bareme');
const { vueSalaries, vueFiche } = require('../lib/salaries');
const { CHAMPS, decoder, lireCsv, versTableau, proposer, verifier, convertir } = require('../lib/import');
const exemple = require('../scripts/exemple-salaries');

const charger = contenu => { const t = versTableau(lireCsv(contenu)); return { t, choix: proposer(t) }; };
const lire = cle => CHAMPS.find(c => c.cle === cle).lire;

test('le fichier IBM rechargé donne exactement la démo', () => {
  const { t, choix } = charger(decoder(fs.readFileSync(SOURCE)));
  for (const c of CHAMPS) assert.equal(choix[c.cle], c.cle);
  const { fiches, ignorees, renumerotes, scoreMaximum } = convertir(t, choix);
  assert.deepEqual([fiches.length, ignorees, renumerotes, scoreMaximum], [1470, 0, false, 100]);
  assert.deepEqual(vueCockpit(fiches), vueCockpit(lireFiches()));
  assert.deepEqual(vueSalaries(fiches), vueSalaries(lireFiches()));
  assert.deepEqual(vueFiche(fiches, 1242), vueFiche(lireFiches(), 1242));
});

test('fichier d’exemple : à jour, tout est reconnu, la colonne Site n’est pas gardée', () => {
  const contenu = fs.readFileSync(exemple.SORTIE, 'utf8');
  assert.equal(contenu, exemple.generer());
  const { t, choix } = charger(contenu);
  assert.deepEqual(CHAMPS.filter(c => !choix[c.cle]).map(c => c.cle), []);
  assert.ok(!Object.values(choix).includes('Site'));
  const r = convertir(t, choix);
  assert.equal(r.fiches.length, 420);
  assert.ok(!JSON.stringify(r.fiches).includes('Nantes'));
  const v = vueCockpit(r.fiches, r.services);
  assert.equal(v.services.length, 6);
  assert.equal(v.services.reduce((s, x) => s + x.presents, 0), v.presents);
  const l = vueSalaries(r.fiches, r.services);
  for (const s of l.salaries) assert.ok(vueFiche(r.fiches, s.numero));
});

test('formats : séparateurs, guillemets, accents Windows', () => {
  assert.deepEqual(lireCsv('a;b\r\n"x;1";"dit ""oui"""\r\n'), [['a', 'b'], ['x;1', 'dit "oui"']]);
  assert.deepEqual(lireCsv('a\tb\n1\t2'), [['a', 'b'], ['1', '2']]);
  assert.equal(decoder(Uint8Array.from([0xc9, 0x71])), 'Éq');
  assert.equal(decoder(new TextEncoder().encode('Équipe')), 'Équipe');
});

test('valeurs : ce qui est compris, et ce qui ne l’est pas', () => {
  const cas = {
    OverTime: { Oui: 'Yes', non: 'No', 1: 'Yes', 0: 'No', parfois: undefined },
    Attrition: { Parti: 'Yes', 'En poste': 'No', '31/12/2025': 'Yes', Paris: undefined },
    YearsAtCompany: { '2,5': '2', '7 ans': '7', '12': '12', '-3': undefined, inconnu: undefined },
    WorkLifeBalance: { 1: '1', 4: '4', 5: undefined, '3,5': undefined, 0: undefined },
    BusinessTravel: { Fréquents: 'Travel_Frequently', Rarement: 'Travel_Rarely', Aucun: 'Non-Travel', 'Travel_Rarely': 'Travel_Rarely', Lyon: undefined },
    StockOptionLevel: { 0: '0', 2: '2', Non: '0', Oui: '1' },
  };
  for (const [cle, attendus] of Object.entries(cas)) for (const [v, r] of Object.entries(attendus)) assert.equal(lire(cle)(v), r, `${cle} : ${v}`);
});

const petit = (entete, ligne, n = 40) => [entete, ...Array.from({ length: n }, (_, i) => ligne(i))].join('\n');

test('donnée absente : aucun point donné à tort, et le score maximum le dit', () => {
  const { t, choix } = charger(petit('Service;Parti;Ancienneté;Heures supplémentaires;Niveau de poste;Déplacements;Années depuis la dernière promotion',
    i => `Vente;${i < 5 ? 'oui' : 'non'};8;non;3;aucun;1`));
  const v = verifier(t, choix);
  assert.deepEqual([v.criteres, v.scoreMaximum, v.pret], [5, 55, true]);
  const { fiches, services, renumerotes } = convertir(t, choix);
  assert.equal(renumerotes, true);
  const liste = vueSalaries(fiches, services);
  assert.ok(liste.salaries.every(s => s.score === 0));
  const fiche = vueFiche(fiches, liste.salaries[0].numero);
  assert.deepEqual([fiche.notes, fiche.compass], [[], null]);
});

test('date de départ : une case vide veut dire présent', () => {
  const { t, choix } = charger(petit('Service;Date de sortie;Ancienneté;x', i => `Vente;${i < 4 ? '01/02/2025' : ''};3;`));
  assert.equal(choix.Attrition, 'Date de sortie');
  assert.equal(convertir(t, choix).fiches.filter(f => f.Attrition === 'Yes').length, 4);
});

test('trop peu de données : pas prêt, avec la liste de ce qui manque', () => {
  const { t, choix } = charger(petit('Service;Nom;Ancienneté', i => `Vente;N${i};3`));
  const v = verifier(t, choix);
  assert.equal(v.pret, false);
  assert.deepEqual(v.manquants, ['A quitté l’entreprise']);
});

test('fichiers refusés avec un message clair', () => {
  assert.throws(() => versTableau([]), /vide/);
  assert.throws(() => versTableau(lireCsv('bonjour\nmonde')), /colonnes/);
  assert.throws(() => versTableau(lireCsv('a;b\n1;2')), /au moins 20 salariés/);
});

test('notes sur 5 ou sur 10 : la colonne n’est pas utilisée plutôt que mal lue', () => {
  const { t } = charger(petit('Service;Parti;Satisfaction au travail', i => `Vente;non;${5 + (i % 5)}`));
  assert.equal(proposer(t).JobSatisfaction, null);
  assert.equal(verifier(t, { JobSatisfaction: 'Satisfaction au travail' }).examens.JobSatisfaction.utilisable, false);
});

test('beaucoup de services : les plus petits sont regroupés', () => {
  const { t, choix } = charger(petit('Service;Parti;Ancienneté', i => `S${i % 20};non;3`, 200));
  const { services, fiches } = convertir(t, choix);
  assert.equal(services.length, 12);
  assert.ok(fiches.every(f => services.some(s => s.cle === f.Department)));
});
