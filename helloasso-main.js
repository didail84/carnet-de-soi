'use strict';
/*
 * Un chemin vers Soi 1.12 — HelloAsso (côté « main » seulement).
 * - Identifiants de l'API (client ID + secret) et nom court de l'association, chiffrés par le système
 *   (safeStorage, DPAPI sous Windows) : jamais dans la page, ni dans les données, ni dans les sauvegardes.
 * - Jeton OAuth 2.0 « client_credentials » (30 minutes), gardé en mémoire seulement.
 * - La page ne reçoit que des commandes (paiements reçus) et l'adresse d'une page de paiement.
 * - Mode « essai » : bac à sable HelloAsso, pour tester sans vrai argent.
 */
const path = require('node:path');

const URLS = {
  prod: {api: 'https://api.helloasso.com/v5', jeton: 'https://api.helloasso.com/oauth2/token'},
  essai: {api: 'https://api.helloasso-sandbox.com/v5', jeton: 'https://api.helloasso-sandbox.com/oauth2/token'}
};
const MAX_PAGES = 20;

function erreurLisible(statut, texte) {
  let msg = '';
  try { const j = JSON.parse(texte); msg = j.message || j.error_description || j.error || (j.errors && j.errors[0] && j.errors[0].message) || ''; } catch (e) { msg = ''; }
  if (statut === 400) return 'Demande refusée par HelloAsso' + (msg ? ' : ' + String(msg).slice(0, 160) : '') + '.';
  if (statut === 401) return 'Identifiants HelloAsso refusés : vérifiez le client ID et le secret (Réglages › Options).';
  if (statut === 403) return 'HelloAsso refuse l’accès : le client API doit avoir les droits « Checkout » et « AccessTransactions » pour cette association.';
  if (statut === 404) return 'Association introuvable sur HelloAsso : vérifiez son nom court.';
  if (statut === 409) return 'HelloAsso n’a pas encore vérifié l’association : les paiements en ligne ne sont pas encore possibles.';
  if (statut === 429) return 'Trop de demandes : réessayez dans une minute.';
  if (statut >= 500) return 'HelloAsso ne répond pas (' + statut + ') : réessayez plus tard.';
  return msg ? String(msg).slice(0, 200) : 'Erreur ' + statut;
}

/* deps : {fetch, lire() → texte|'', ecrire(texte), maintenant() → ms} */
function creer(deps) {
  const fetchF = deps.fetch, maintenant = deps.maintenant || (() => Date.now());
  let etat = null, jeton = null;
  const appeler = async (u, o) => { try { return await fetchF(u, o); } catch (e) { throw new Error('Pas de connexion à HelloAsso (' + e.message + ') : vérifiez Internet et réessayez.'); } };

  /* Une seule lecture du fichier à la fois : deux demandes simultanées ne s'écrasent pas */
  let chargement = null;
  async function charger() {
    if (etat) return etat;
    if (!chargement) chargement = (async () => {
      let t = '';
      try { t = await deps.lire(); } catch (e) { t = ''; }
      if (!etat) {
        try { etat = t ? JSON.parse(t) : {}; } catch (e) { etat = {}; }
      }
      return etat;
    })().finally(() => { chargement = null; });
    return chargement;
  }

  async function sauver() { try { await deps.ecrire(JSON.stringify(etat)); } catch (e) { etat = null; throw e; } }
  const urls = () => (etat && etat.essai ? URLS.essai : URLS.prod);

  async function identifiants(o) {
    await charger(); o = o || {};
    const id = String(o.clientId || '').trim(), sec = String(o.clientSecret || '').trim(), org = String(o.organisation || '').trim().toLowerCase();
    if (!/^[A-Za-z0-9._-]{8,100}$/.test(id)) return {ok: false, erreur: 'Collez le « client ID » donné par HelloAsso (Mon compte › Intégrations et API).'};
    if (sec.length < 8 || sec.length > 300) return {ok: false, erreur: 'Collez le « client secret » donné par HelloAsso.'};
    if (!/^[a-z0-9][a-z0-9-]{1,120}$/.test(org)) return {ok: false, erreur: 'Nom court de l’association attendu, tel qu’il apparaît dans l’adresse HelloAsso (ex. : un-chemin-vers-soi).'};
    etat = {clientId: id, clientSecret: sec, organisation: org, essai: !!o.essai};
    jeton = null;
    await sauver();
    return {ok: true};
  }
  async function statut() {
    await charger();
    return {configure: !!(etat.clientId && etat.clientSecret), organisation: etat.organisation || '', essai: !!etat.essai};
  }
  async function effacer() { etat = {}; jeton = null; await sauver(); return {ok: true}; }

  async function obtenirJeton() {
    await charger();
    if (!etat.clientId) throw new Error('HelloAsso n’est pas encore relié : ajoutez les identifiants dans Réglages › Options.');
    if (jeton && jeton.expire - 60000 > maintenant()) return jeton.acces;
    const r = await appeler(urls().jeton, {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json'},
      body: new URLSearchParams({grant_type: 'client_credentials', client_id: etat.clientId, client_secret: etat.clientSecret}).toString()});
    const texte = await r.text();
    if (!r.ok) throw new Error(erreurLisible(r.status === 400 ? 401 : r.status, texte));
    let j = {}; try { j = JSON.parse(texte); } catch (e) { j = {}; }
    if (!j.access_token) throw new Error('HelloAsso n’a pas donné d’accès.');
    jeton = {acces: j.access_token, expire: maintenant() + (+j.expires_in || 1800) * 1000};
    return jeton.acces;
  }
  async function api(methode, chemin, corps) {
    const acces = await obtenirJeton();
    const r = await appeler(urls().api + chemin, {method: methode, headers: Object.assign({Authorization: 'Bearer ' + acces, Accept: 'application/json'}, corps ? {'Content-Type': 'application/json'} : {}), body: corps ? JSON.stringify(corps) : undefined});
    const texte = await r.text();
    if (r.status === 401) jeton = null;
    if (!r.ok) throw new Error(erreurLisible(r.status, texte));
    try { return JSON.parse(texte); } catch (e) { return {}; }
  }
  const org = () => '/organizations/' + encodeURIComponent(etat.organisation);

  async function tester() { await charger(); await api('GET', org()); return {ok: true, organisation: etat.organisation, essai: !!etat.essai}; }
  /* Commandes depuis une date (ISO), toutes pages comprises */
  async function commandes(o) {
    await charger(); o = o || {};
    const du = /^\d{4}-\d{2}-\d{2}$/.test(o.depuis || '') ? o.depuis : '';
    let page = 1, toutes = [];
    for (; page <= MAX_PAGES; page++) {
      const q = new URLSearchParams({pageIndex: String(page), pageSize: '100', sortOrder: 'Asc'});
      if (du) q.set('from', du + 'T00:00:00');
      const j = await api('GET', org() + '/orders?' + q.toString());
      const data = Array.isArray(j.data) ? j.data : [];
      toutes = toutes.concat(data);
      const pg = j.pagination || {};
      if (!data.length || (pg.totalPages && page >= pg.totalPages)) break;
    }
    return {ok: true, commandes: toutes, pages: page, tronque: page > MAX_PAGES};
  }
  /* Paiement immédiat : la page ne fournit que le corps déjà contrôlé (montant en centimes, libellé, adresses de retour) */
  async function paiement(corps) {
    await charger();
    if (!corps || !Number.isInteger(corps.totalAmount) || corps.totalAmount <= 0 || corps.totalAmount !== corps.initialAmount || corps.totalAmount > 1000000) return {ok: false, erreur: 'Montant impossible.'};
    if (!corps.itemName || String(corps.itemName).length > 250) return {ok: false, erreur: 'Libellé impossible.'};
    if (!['backUrl', 'errorUrl', 'returnUrl'].every((k) => /^https:\/\//.test(corps[k] || ''))) return {ok: false, erreur: 'Adresses de retour impossibles.'};
    const j = await api('POST', org() + '/checkout-intents', corps);
    if (!j.redirectUrl || !/^https:\/\//.test(j.redirectUrl)) throw new Error('HelloAsso n’a pas donné de page de paiement.');
    return {ok: true, id: j.id, url: j.redirectUrl, expire: maintenant() + 15 * 60000};
  }
  /* L'état d'un paiement immédiat : payé quand une commande est attachée avec un paiement autorisé */
  async function etatPaiement(o) {
    await charger();
    const id = String(o && o.id || ''); if (!/^\d{1,20}$/.test(id)) return {ok: false, erreur: 'Paiement inconnu.'};
    const j = await api('GET', org() + '/checkout-intents/' + id);
    const ordre = j.order || null, pays = ordre && Array.isArray(ordre.payments) ? ordre.payments : [];
    const paye = !!ordre && (pays.length === 0 || pays.some((p) => /authori[sz]ed|registered|processed/i.test(String(p.state || ''))));
    return {ok: true, paye, montant: ordre && ordre.amount && isFinite(+ordre.amount.total) ? +ordre.amount.total / 100 : null, date: ordre && ordre.date ? String(ordre.date).slice(0, 10) : ''};
  }
  return {identifiants, statut, effacer, tester, commandes, paiement, etatPaiement, _etat: () => etat};
}

function installer({app, ipcMain, shell, safeStorage, net}) {
  const fs = require('node:fs/promises');
  const fichier = () => path.join(app.getPath('userData'), 'helloasso-liaison.bin');
  let fetchF = (u, o) => net.fetch(u, o);
  /* Essais automatiques seulement : faux HelloAsso en mémoire (jamais dans l'application livrée) */
  if (process.env.CARNET_HELLOASSO_FAUX) {
    fetchF = require(path.join(__dirname, 'tests', 'helloasso-faux.js')).creer().fetch;
    if (process.platform === 'linux' && !safeStorage.isEncryptionAvailable() && safeStorage.setUsePlainTextEncryption) safeStorage.setUsePlainTextEncryption(true);
  }
  const H = creer({
    fetch: fetchF,
    lire: async () => { try { const b = await fs.readFile(fichier()); return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(b) : ''; } catch (e) { return ''; } },
    ecrire: async (t) => {
      if (!safeStorage.isEncryptionAvailable()) throw new Error('Chiffrement indisponible sur cet ordinateur : les identifiants HelloAsso ne peuvent pas être enregistrés.');
      await fs.writeFile(fichier(), safeStorage.encryptString(String(t)));
    }
  });
  const sur = (fn) => async (_e, o) => { try { return await fn(o); } catch (e) { return {ok: false, erreur: e.message}; } };
  ipcMain.handle('carnet:haStatut', sur(() => H.statut()));
  ipcMain.handle('carnet:haIdentifiants', sur((o) => H.identifiants(o)));
  ipcMain.handle('carnet:haEffacer', sur(() => H.effacer()));
  ipcMain.handle('carnet:haTester', sur(() => H.tester()));
  ipcMain.handle('carnet:haCommandes', sur((o) => H.commandes(o)));
  ipcMain.handle('carnet:haPaiement', sur((o) => H.paiement(o)));
  ipcMain.handle('carnet:haEtatPaiement', sur((o) => H.etatPaiement(o)));
  ipcMain.handle('carnet:haOuvrir', sur((o) => { const u = String(o && o.url || ''); if (!/^https:\/\/([a-z0-9-]+\.)*helloasso(-sandbox)?\.com\//.test(u)) return {ok: false, erreur: 'Adresse non permise.'}; shell.openExternal(u); return {ok: true}; }));
  return H;
}

module.exports = {creer, installer, erreurLisible, URLS};
