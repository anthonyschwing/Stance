// Un vrai export RH est rarement propre. Chaque défaut est ajouté à l'exemple : les chiffres doivent rester ceux du fichier propre,
// ou l'écart doit être annoncé.
const test = require('node:test');
const assert = require('node:assert/strict');
const XLSX = require('xlsx');
const { vueCockpit } = require('../lib/demo');
const { vueGroupes } = require('../lib/groupes');
const { lireCsv, versTableau, proposer, verifier, convertir } = require('../lib/import');
const { lireClasseur } = require('../lib/excel');
const { generer } = require('../scripts/exemple-salaries');

const [ENTETE, ...LIGNES] = lireCsv(generer().trimEnd());
const col = nom => { const i = ENTETE.indexOf(nom); assert.ok(i >= 0, nom); return i; };
const modifier = f => [ENTETE, ...LIGNES.map((l, i) => f([...l], i))];
const analyser = lignes => {
  const t = versTableau(lignes), choix = proposer(t), v = verifier(t, choix);
  if (!v.pret) return { t, choix, v };
  const r = convertir(t, choix);
  return { t, choix, v, r, cockpit: vueCockpit(r.fiches, r.services), liste: vueGroupes(r.fiches, r.services) };
};
const PROPRE = analyser([ENTETE, ...LIGNES]);
const pareil = a => { assert.deepEqual(a.cockpit, PROPRE.cockpit); assert.deepEqual(a.liste, PROPRE.liste); };
const NOTES = ['Satisfaction au travail', 'Équilibre de vie', 'Environnement de travail'];
const iso = j => new Date(j * 86400000).toISOString().slice(0, 10);
const fr = j => iso(j).split('-').reverse().join('/');
const us = j => { const [a, m, d] = iso(j).split('-'); return `${m}/${d}/${a}`; };
const JOUR = Math.floor(Date.now() / 86400000);

test('fichier propre : rien à signaler', () => {
  assert.deepEqual([PROPRE.v.remarques, PROPRE.v.douteux], [['Dates de départ lues dans « Date de départ ». Seuls le mois et l’année sont gardés.'], []]);
});

test('titre, ligne vide et date d’export au-dessus des colonnes', () => {
  const a = analyser([['Effectifs 2026', 'Direction RH'], [], ['Export du', '30/12/2026'], ENTETE, ...LIGNES]);
  pareil(a);
  assert.match(a.v.remarques.join(), /2 lignes sautées/);
});

test('notes sur 5, 10, 20 ou 100, ou en mots : mêmes chiffres que sur 4', () => {
  const vers = { 5: { 1: 1, 2: 2, 3: 3, 4: 5 }, 10: { 1: 1, 2: 4, 3: 7, 4: 10 }, 20: { 1: 2, 2: 7, 3: 13, 4: 20 }, 100: { 1: 10, 2: 35, 3: 65, 4: 100 } };
  for (const [e, table] of Object.entries(vers)) {
    const a = analyser(modifier(l => { for (const n of NOTES) l[col(n)] = String(table[l[col(n)]]); return l; }));
    pareil(a);
    assert.match(a.v.remarques.join(), new RegExp(`3 colonnes de notes sont sur ${e} `));
  }
  const mots = { 1: 'Très insatisfait', 2: 'Plutôt insatisfait', 3: 'Satisfait', 4: 'Très satisfait' };
  pareil(analyser(modifier(l => { for (const n of NOTES) l[col(n)] = mots[l[col(n)]]; return l; })));
});

test('notes : une question où personne n’a mis 5, l’échelle écrite dans le nom, une faute de frappe', () => {
  const t = versTableau([['Satisfaction au travail', 'Équilibre de vie', 'Environnement de travail'],
    ...Array.from({ length: 100 }, (_, i) => [1 + (i % 5), 1 + (i % 4), i === 7 ? 44 : 1 + (i % 4)])]);
  const e = verifier(t, proposer(t)).examens;
  assert.deepEqual([e.JobSatisfaction.echelle, e.WorkLifeBalance.echelle], [5, 5]);
  assert.equal(e.EnvironmentSatisfaction.illisible, '44');
  assert.notEqual(e.EnvironmentSatisfaction.echelle, 100);
});

test('date d’embauche à la place de l’ancienneté, format français ou américain', () => {
  const iA = col('Ancienneté (années)'), iP = col('A quitté l’entreprise');
  // Le fichier a déjà une date de départ : ici, c'est la nouvelle colonne qui compte.
  const sansDate = ENTETE.slice(0, -1);
  for (const f of [fr, us, iso]) {
    const a = analyser([[...sansDate.slice(0, iA), 'Date d’embauche', ...sansDate.slice(iA + 1), 'Date de sortie'], ...LIGNES.map((l, i) => {
      const fin = JOUR - (l[iP] === 'Oui' ? 10 + (i % 300) : 0), x = l.slice(0, -1);
      x[iA] = f(Math.floor(fin - l[iA] * 365.25 - 40));
      return [...x, l[iP] === 'Oui' ? f(fin) : ''];
    })]);
    assert.equal(a.choix.YearsAtCompany, 'Date d’embauche');
    pareil(a);
    assert.match(a.v.remarques.join(), /date d’embauche/);
  }
});

test('embauche sans date de départ : refusée, avec la raison', () => {
  const a = analyser([['Service', 'Parti', 'Date d’embauche'], ...Array.from({ length: 60 }, (_, i) => ['Vente', i < 9 ? 'oui' : 'non', '01/02/2020'])]);
  assert.equal(a.v.pret, false);
  assert.match(verifier(a.t, { ...a.choix, YearsAtCompany: 'Date d’embauche' }).examens.YearsAtCompany.refus, /date de départ/);
});

test('départ à venir, ou date « 31/12/2999 » : toujours présent', () => {
  const iP = col('A quitté l’entreprise');
  const l = [ENTETE.with?.(iP, 'Date de départ') ?? ENTETE.map((x, i) => (i === iP ? 'Date de départ' : x)), ...LIGNES.map((x, i) => x.map((v, k) => (k !== iP ? v : v === 'Oui' ? fr(JOUR - 5) : i % 2 ? '31/12/2999' : fr(JOUR + 30))))];
  const a = analyser(l);
  pareil(a);
  assert.match(a.v.remarques.join(), /à venir/);
});

test('lignes en double retirées, ligne de total écartée, service écrit autrement regroupé', () => {
  const iS = col('Service');
  const lignes = LIGNES.map((l, i) => (i % 9 === 0 ? l.with(iS, l[iS].toUpperCase() + ' ') : l));
  const a = analyser([ENTETE, ...lignes, ...lignes.slice(0, 12), ['TOTAL', '', '420']]);
  pareil(a);
  const r = a.v.remarques.join();
  assert.match(r, /12 lignes en double retirées/);
  assert.match(r, /6 services écrits de plusieurs façons/);
  assert.match(r, /1 ligne écartée/);
});

test('sans numéro de salarié, deux lignes identiques sont deux personnes', () => {
  const a = analyser([['Service', 'Parti', 'Ancienneté', 'Heures supplémentaires', 'Niveau', 'Déplacements', 'Stock-options'], ...Array.from({ length: 50 }, (_, i) => ['Vente', i < 5 ? 'oui' : 'non', '3', 'non', '2', 'aucun', '1'])]);
  assert.equal(a.r.fiches.length, 50);
});

test('même numéro, informations différentes : gardées, et signalées', () => {
  const a = analyser([ENTETE, ...LIGNES, LIGNES[0].with(col('Poste'), 'Autre poste')]);
  assert.equal(a.r.fiches.length, 421);
  assert.match(a.v.remarques.join(), /1 numéro de salarié revient/);
});

test('heures supplémentaires en nombre, ancienneté en mois', () => {
  const a = analyser(modifier((l, i) => l.with(col('Heures supplémentaires'), l[col('Heures supplémentaires')] === 'Oui' ? `${4 + (i % 30)},5` : '0').with(col('Ancienneté (années)'), `${l[col('Ancienneté (années)')]} ans et ${i % 12} mois`)));
  pareil(a);
  assert.match(a.v.remarques.join(), /Heures supplémentaires en nombre/);
});

test('valeurs manquantes écrites « N/C », « - » ou « #N/A » : vides, pas illisibles', () => {
  const a = analyser(modifier((l, i) => (i % 10 === 0 ? l.with(col('Environnement de travail'), ['N/C', '-', '#N/A'][i % 3]) : l)));
  const e = a.v.examens.EnvironmentSatisfaction;
  assert.deepEqual([e.vides, e.illisibles, e.douteux], [42, 0, false]);
});

test('trop de valeurs incomprises : signalé, jamais passé sous silence', () => {
  const a = analyser(modifier((l, i) => (i % 5 === 0 ? l.with(col('Déplacements'), 'Lyon') : l)));
  assert.deepEqual(a.v.douteux, ['Déplacements']);
});

test('Excel : bonne feuille, dates et nombres lus dans leur vraie valeur', () => {
  const classeur = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(classeur, XLSX.utils.aoa_to_sheet([['À lire'], ['Export du SIRH']]), 'Notice');
  const feuille = XLSX.utils.aoa_to_sheet([['Service', 'Date de départ', 'Ancienneté'], ...Array.from({ length: 40 }, () => ['Vente', null, 2.7])]);
  // Format 14 : la date courte d'Excel, que la bibliothèque affiche à l'américaine.
  feuille.B2 = { t: 'n', v: 45721, z: 'm/d/yy' };
  for (let i = 2; i <= 41; i++) feuille[`C${i}`].z = '0';
  XLSX.utils.book_append_sheet(classeur, feuille, 'Salariés');
  const lu = lireClasseur(XLSX, XLSX.write(classeur, { type: 'buffer', bookType: 'xlsx' }));
  assert.equal(lu.feuille, 'Salariés');
  assert.deepEqual(lu.lignes[1], ['Vente', '2025-03-05', '2.7']);
  const t = versTableau(lu.lignes);
  assert.equal(convertir(t, proposer(t)).fiches[0].YearsAtCompany, '2');
});
