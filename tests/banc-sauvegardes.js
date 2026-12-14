/*
 * Banc des anciennes sauvegardes (1.25) : chaque sauvegarde de tests/sauvegardes (versions 1.0 → 1.24) est relue
 * par la version actuelle (migration), puis comparée élément par élément :
 *   - chaque liste garde tous ses éléments (même identifiant), sauf ce que la confidentialité oblige à retirer ;
 *   - les montants payés et les présences sont identiques ;
 *   - la version des données est la dernière, et une 2e migration ne change plus rien.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = process.env.SERIE_RACINE || path.join(__dirname, '..');
const serie = JSON.parse(fs.readFileSync(path.join(RACINE, 'tests', 'serie.json'), 'utf8'));
const ctx = {console, Date, Math, JSON, Intl, structuredClone, URL, setTimeout, clearTimeout, localStorage: {getItem() { return null; }, setItem() {}, removeItem() {}}, navigator: {onLine: true, language: 'fr-FR'}, location: {href: '', hash: '', search: ''}};
ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of serie.bancNoeud) { if (/qualite|cas-/.test(f)) continue; vm.runInContext(fs.readFileSync(path.join(RACINE, f), 'utf8'), ctx, {filename: f}); }
const C = ctx.CDS;
/* Listes dont des éléments peuvent légitimement partir à la migration (confidentialité, purge des régimes, doublons) */
const PURGE = {regimes: 'purgés après le stage (santé)', reponsesSante: 'jamais gardées'};
const dossier = path.join(RACINE, 'tests', 'sauvegardes');
const fichiers = fs.readdirSync(dossier).filter((f) => /^v\d+\.\d+\.\d+\.json$/.test(f)).sort((a, b) => a.localeCompare(b, 'fr', {numeric: true}));
let ok = 0, ko = 0; const pb = [];
const verif = (c, m) => { if (c) ok++; else { ko++; pb.push(m); console.log('  ✘ ' + m); } };
const somme = (l, k) => (l || []).reduce((s, x) => s + (+(x && x[k]) || 0), 0);
for (const f of fichiers) {
  const t = JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8'));
  const brut = t.donnees && (t.donnees['carnetdesoi.donnees'] || t.donnees.donnees);
  const avant = typeof brut === 'string' ? JSON.parse(brut) : brut;
  if (!avant || typeof avant !== 'object') { verif(false, f + ' : données illisibles'); continue; }
  let apres;
  try { apres = C.migrer(JSON.parse(JSON.stringify(avant))); } catch (e) { verif(false, f + ' : migration impossible (' + e.message + ')'); continue; }
  apres = apres || avant;
  let perdus = 0, listes = 0;
  for (const k of Object.keys(avant)) {
    const a = avant[k];
    if (Array.isArray(a)) {
      listes++;
      const b = Array.isArray(apres[k]) ? apres[k] : [];
      const ids = new Set(b.map((x) => x && x.id).filter(Boolean));
      const manquants = a.filter((x) => x && x.id && !ids.has(x.id));
      if (manquants.length && !PURGE[k]) { perdus += manquants.length; verif(false, f + ' : ' + k + ' — ' + manquants.length + ' élément(s) perdu(s) (' + manquants.slice(0, 3).map((x) => x.id).join(', ') + ')'); }
      if (!a.some((x) => x && x.id) && b.length < a.length && !PURGE[k]) verif(false, f + ' : ' + k + ' — ' + (a.length - b.length) + ' valeur(s) perdue(s)');
    } else if (a && typeof a === 'object' && !Array.isArray(a) && k !== 'reglages') {
      const kb = apres[k] && typeof apres[k] === 'object' ? Object.keys(apres[k]) : [];
      const absentes = Object.keys(a).filter((x) => kb.indexOf(x) < 0);
      if (absentes.length && !PURGE[k]) verif(false, f + ' : ' + k + ' — clé(s) perdue(s) : ' + absentes.slice(0, 5).join(', '));
    }
  }
  verif(perdus === 0, f + ' : aucun élément perdu (' + listes + ' listes)');
  verif(Math.abs(somme(avant.paiements, 'montant') - somme(apres.paiements, 'montant')) < 0.005, f + ' : total des paiements identique (' + somme(avant.paiements, 'montant') + ' €)');
  const pres = (d) => (d.seances || []).reduce((s, x) => s + ((x && x.presents) || []).length, 0);
  verif(pres(avant) === pres(apres), f + ' : présences identiques (' + pres(avant) + ')');
  verif(apres.version === C.VERSION_DONNEES || apres.version === undefined, f + ' : données à la dernière version (' + apres.version + ')');
  const deux = C.migrer(JSON.parse(JSON.stringify(apres))) || apres;
  const sans = (o) => JSON.stringify(o, (k, v) => (k === 'migreLe' || k === 'derniereMigration' ? undefined : v));
  verif(sans(deux) === sans(apres), f + ' : une 2e ouverture ne change plus rien');
  verif(typeof C.echeances(apres, '2026-12-14') === 'object' && typeof C.alertes(apres, '2026-12-14') === 'object' && typeof C.statsMessages === 'function', f + ' : échéances et alertes calculables');
}
const vues = fichiers.map((f) => f.slice(1, -5));
console.log((ko ? '❌' : '✔') + ' Anciennes sauvegardes : ' + fichiers.length + ' versions (' + vues[0] + ' → ' + vues[vues.length - 1] + '), ' + ok + ' vérification(s) réussie(s)' + (ko ? ', ' + ko + ' en échec' : ''));
process.exit(ko ? 1 : 0);
