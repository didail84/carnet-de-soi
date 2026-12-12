/* Banc d'essai de la liaison aux annuaires publics (annuaire-main.js) — sans réseau, avec tests/annuaire-faux.js */
'use strict';
process.env.CARNET_ANNUAIRE_FAUX = '1';
const path = require('path');
const A = require(path.join(__dirname, '..', 'annuaire-main.js'));
const F = require('./annuaire-faux.js');
let ok = 0, ko = 0;
const v = (c, m) => { if (c) ok++; else { ko++; console.log('✘ ' + m); } };
(async () => {
  const handlers = {};
  A.installer({ipcMain: {handle: (n, f) => { handlers[n] = f; }}, net: {fetch: () => { throw new Error('réseau interdit'); }}});
  v(handlers['carnet:annuaireCommunes'] && handlers['carnet:annuaireMairie'], 'deux canaux installés');
  let r = await handlers['carnet:annuaireCommunes'](null, '13');
  v(r.ok && r.communes.length === 2 && r.communes[0].code === '13001', 'communes du 13');
  v(/geo\.api\.gouv\.fr\/departements\/13\/communes\?fields=nom,code,centre,codesPostaux$/.test(F.journal.slice(-1)[0]), 'adresse geo.api exacte');
  r = await handlers['carnet:annuaireCommunes'](null, '2a'); v(r.ok, 'Corse 2A acceptée (minuscule)');
  for (const x of ['00', '96', '1', 'abc', '../', '04/../x', null, 4]) { const n = F.journal.length; r = await handlers['carnet:annuaireCommunes'](null, x); v(!r.ok && F.journal.length === n, 'département refusé sans appel : ' + x); }
  r = await handlers['carnet:annuaireCommunes'](null, '99'); v(!r.ok, '99 refusé');
  r = await handlers['carnet:annuaireMairie'](null, {insee: '26340', nom: 'Séderon'});
  v(r.ok && r.enregistrements.length === 2, 'fiches de Séderon');
  const w = new URL(F.journal.slice(-1)[0]).searchParams.get('where');
  v(w === 'code_insee_commune="26340" and pivot like "mairie"', 'filtre de l’annuaire : ' + w);
  r = await handlers['carnet:annuaireMairie'](null, {insee: '26200', nom: 'Montfroc'});
  v(!r.ok && /réessayez/.test(r.erreur), 'annuaire saturé (429) : message clair');
  const n0 = F.journal.length;
  r = await handlers['carnet:annuaireMairie'](null, {insee: '26022', nom: 'Bal"lons'});
  v(r.ok && r.enregistrements.length === 1 && F.journal.length === n0 + 2, 'repli sur le nom (guillemet retiré)');
  for (const x of [{insee: '2634'}, {insee: '263400'}, {insee: '26340"or"1'}, {}, null]) { const n = F.journal.length; r = await handlers['carnet:annuaireMairie'](null, x); v(!r.ok && F.journal.length === n, 'code commune refusé : ' + JSON.stringify(x)); }
  v(F.journal.every(u => /^https:\/\/(geo\.api\.gouv\.fr|api-lannuaire\.service-public\.gouv\.fr)\//.test(u)), 'seules les deux adresses officielles sont appelées');
  v(F.journal.every(u => !/@|adherent|sarah/i.test(u)), 'aucune donnée personnelle envoyée');
  console.log((ko ? '✘' : '✔') + ' Annuaires publics : ' + ok + ' vérification(s) réussie(s)' + (ko ? ', ' + ko + ' échec(s)' : ''));
  process.exit(ko ? 1 : 0);
})();
