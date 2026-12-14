'use strict';
/*
 * Un chemin vers Soi 1.7 — liaison directe avec Google Agenda ou Outlook (côté « main » seulement).
 * - Connexion OAuth 2.0 « application de bureau » : le navigateur habituel s'ouvre, Sarah accepte,
 *   la réponse revient sur une petite adresse locale (127.0.0.1) avec PKCE et un code « state ».
 * - Les jetons et les identifiants d'application sont chiffrés par le système (safeStorage, DPAPI sous Windows)
 *   dans un fichier à part : jamais dans la page, jamais dans les données ni dans les sauvegardes.
 * - La page n'envoie que des opérations (créer / modifier / supprimer un rendez-vous du calendrier dédié)
 *   et reçoit des identifiants de rendez-vous et des heures occupées.
 */
const http = require('node:http');
const crypto = require('node:crypto');
const path = require('node:path');

const GOOGLE = {
  auth: 'https://accounts.google.com/o/oauth2/v2/auth',
  jeton: 'https://oauth2.googleapis.com/token',
  api: 'https://www.googleapis.com/calendar/v3',
  portees: 'openid email https://www.googleapis.com/auth/calendar.app.created https://www.googleapis.com/auth/calendar.freebusy'
};
const MICROSOFT = {
  auth: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
  jeton: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
  api: 'https://graph.microsoft.com/v1.0',
  portees: 'offline_access User.Read Calendars.ReadWrite'
};
const DELAI_CONNEXION = 5 * 60 * 1000;
const MAX_OPS = 500;

const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
function pageReponse(ok, texte) {
  return '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Un chemin vers Soi</title><body style="font-family:system-ui,sans-serif;background:#F6F4EF;color:#24302D;display:flex;align-items:center;justify-content:center;height:100vh;margin:0">' +
    '<div style="background:#fff;padding:32px 40px;border-radius:14px;box-shadow:0 4px 24px rgba(0,0,0,.08);max-width:460px;text-align:center"><div style="font-size:42px">' + (ok ? '✓' : '⚠') + '</div><h1 style="font-size:20px">' +
    (ok ? 'C’est fait !' : 'La connexion n’a pas abouti') + '</h1><p>' + String(texte).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]) + '</p></div></body></html>';
}
/* Message clair à partir d'une réponse d'erreur */
function erreurLisible(statut, corps) {
  let msg = '';
  try { const j = typeof corps === 'string' ? JSON.parse(corps) : corps; msg = (j.error && (j.error.message || j.error_description || j.error)) || j.error_description || j.message || ''; if (typeof msg === 'object') msg = JSON.stringify(msg); } catch (e) { msg = String(corps || '').slice(0, 160); }
  if (statut === 401) return 'Accès refusé : reconnectez l’agenda (Réglages › Agenda).';
  if (statut === 403) return 'Accès interdit par le compte (' + msg.slice(0, 120) + ').';
  if (statut === 404) return 'Introuvable.';
  if (statut === 429) return 'Trop de demandes : réessayez dans une minute.';
  if (statut >= 500) return 'Le service de l’agenda ne répond pas (' + statut + ').';
  return msg ? String(msg).slice(0, 200) : 'Erreur ' + statut;
}

/*
 * deps : {fetch, ouvrir(url), lire() → texte|'' , ecrire(texte), maintenant() → ms}
 */
function creer(deps) {
  const fetchF = deps.fetch;
  const maintenant = deps.maintenant || (() => Date.now());
  let etat = null;   // {identifiants: {google: {clientId, clientSecret}, outlook: {clientId}}, fournisseur, jetons: {acces, rafraichir, expire}, compte, calendrierId}
  let connexionEnCours = null;

  /* Une seule lecture du fichier à la fois : deux demandes simultanées ne s'écrasent pas */
  let chargement = null;
  async function charger() {
    if (etat) return etat;
    if (!chargement) chargement = (async () => {
      let t = '';
      try { t = await deps.lire(); } catch (e) { t = ''; }
      if (!etat) {
        try { etat = t ? JSON.parse(t) : {}; } catch (e) { etat = {}; }
        etat.identifiants = etat.identifiants || {};
      }
      return etat;
    })().finally(() => { chargement = null; });
    return chargement;
  }

  /* Si l'écriture échoue, on oublie ce qui n'a pas pu être enregistré (rien d'à moitié fait) */
  async function sauver() { try { await deps.ecrire(JSON.stringify(etat)); } catch (e) { etat = null; throw e; } }
  function conf(f) { return f === 'google' ? GOOGLE : f === 'outlook' ? MICROSOFT : null; }

  async function formulaire(url, champs) {
    const r = await fetchF(url, {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json'}, body: new URLSearchParams(champs).toString()});
    const texte = await r.text();
    let j = {}; try { j = JSON.parse(texte); } catch (e) { j = {}; }
    return {ok: r.ok, statut: r.status, json: j, texte};
  }

  /* ---------- Identifiants d'application (créés une fois par la personne qui aide) ---------- */
  async function identifiants(o) {
    await charger();
    o = o || {};
    if (o.fournisseur === 'google') {
      const id = String(o.clientId || '').trim(), sec = String(o.clientSecret || '').trim();
      if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(id)) return {ok: false, erreur: 'L’identifiant client Google se termine par « .apps.googleusercontent.com ».'};
      if (!sec || sec.length < 8 || sec.length > 200) return {ok: false, erreur: 'Collez le code secret du client (il commence souvent par « GOCSPX- »).'};
      etat.identifiants.google = {clientId: id, clientSecret: sec};
    } else if (o.fournisseur === 'outlook') {
      const id = String(o.clientId || '').trim();
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return {ok: false, erreur: 'L’identifiant d’application Microsoft ressemble à 1a2b3c4d-1234-…-abcdef123456.'};
      etat.identifiants.outlook = {clientId: id};
    } else return {ok: false, erreur: 'Choisissez Google ou Outlook.'};
    await sauver();
    return {ok: true};
  }

  async function statut() {
    await charger();
    return {
      fournisseur: etat.fournisseur || '', connecte: !!(etat.jetons && etat.jetons.rafraichir), compte: etat.compte || '', calendrierId: etat.calendrierId || '',
      google: !!(etat.identifiants.google && etat.identifiants.google.clientId), outlook: !!(etat.identifiants.outlook && etat.identifiants.outlook.clientId),
      enCours: !!connexionEnCours
    };
  }

  /* ---------- Connexion (navigateur + adresse locale) ---------- */
  /* Petite adresse locale qui attend la réponse du navigateur : {port: Promise, code: Promise, terminer} */
  function serveurLocal(stateAttendu) {
    let fini = false, minuterie = null, resoudre, rejeter, portOk, portKo;
    const serveurs = [];
    const code = new Promise((r, j) => { resoudre = r; rejeter = j; });
    const port = new Promise((r, j) => { portOk = r; portKo = j; });
    code.catch(() => {}); port.catch(() => {});
    const terminer = (err, val) => {
      if (fini) return; fini = true; clearTimeout(minuterie);
      serveurs.forEach((s) => { try { s.close(); } catch (e) { /* déjà fermé */ } });
      if (err) { rejeter(err); portKo(err); } else resoudre(val);
    };
    const gerer = (req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (u.pathname !== '/' || (!u.searchParams.get('code') && !u.searchParams.get('error'))) { res.writeHead(404); res.end(); return; }
      if (u.searchParams.get('state') !== stateAttendu) { res.writeHead(400, {'Content-Type': 'text/html; charset=utf-8'}); res.end(pageReponse(false, 'Réponse inattendue. Recommencez depuis Un chemin vers Soi.')); return; }
      const erreur = u.searchParams.get('error');
      res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8', Connection: 'close'});
      res.end(pageReponse(!erreur, erreur ? (erreur === 'access_denied' ? 'Vous avez refusé l’accès. Rien n’a été changé.' : 'Erreur : ' + erreur) : 'Vous pouvez fermer cette page et revenir au logiciel Un chemin vers Soi.'));
      terminer(erreur ? new Error(erreur === 'access_denied' ? 'Accès refusé dans le navigateur.' : 'Erreur de connexion : ' + erreur) : null, u.searchParams.get('code'));
    };
    const s4 = http.createServer(gerer);
    s4.on('error', (e) => terminer(new Error('Adresse locale indisponible : ' + e.message)));
    s4.listen(0, '127.0.0.1', () => {
      serveurs.push(s4);
      const p = s4.address().port;
      /* Sous Windows, « localhost » peut viser ::1 : on écoute aussi là quand c'est possible */
      const s6 = http.createServer(gerer);
      s6.on('error', () => { /* pas d'IPv6 : sans importance */ });
      try { s6.listen(p, '::1', () => { if (fini) s6.close(); else serveurs.push(s6); }); } catch (e) { /* idem */ }
      minuterie = setTimeout(() => terminer(new Error('Temps dépassé : la connexion n’a pas été terminée dans le navigateur (5 min).')), deps.delai || DELAI_CONNEXION);
      portOk(p);
    });
    return {port, code, terminer};
  }

  async function connecter(fournisseur) {
    await charger();
    const C = conf(fournisseur);
    if (!C) return {ok: false, erreur: 'Choisissez Google ou Outlook.'};
    const ids = etat.identifiants[fournisseur];
    if (!ids || !ids.clientId) return {ok: false, erreur: 'Il manque l’identifiant d’application ' + (fournisseur === 'google' ? 'Google' : 'Microsoft') + ' (Réglages › Agenda, à faire une fois par la personne qui vous aide).'};
    if (connexionEnCours) return {ok: false, erreur: 'Une connexion est déjà en cours : terminez-la dans le navigateur.'};
    const verif = b64url(crypto.randomBytes(48)), state = b64url(crypto.randomBytes(24));
    const defi = b64url(crypto.createHash('sha256').update(verif).digest());
    const attente = serveurLocal(state);
    connexionEnCours = attente;
    try {
      const port = await attente.port;
      const redirection = (fournisseur === 'google' ? 'http://127.0.0.1:' : 'http://localhost:') + port;
      const p = new URLSearchParams({client_id: ids.clientId, redirect_uri: redirection, response_type: 'code', scope: C.portees, state, code_challenge: defi, code_challenge_method: 'S256'});
      if (fournisseur === 'google') { p.set('access_type', 'offline'); p.set('prompt', 'consent'); }
      else p.set('prompt', 'select_account');
      await deps.ouvrir(C.auth + '?' + p.toString());
      const code = await attente.code;
      const champs = {client_id: ids.clientId, code, code_verifier: verif, grant_type: 'authorization_code', redirect_uri: redirection};
      if (fournisseur === 'google') champs.client_secret = ids.clientSecret;
      else champs.scope = C.portees;
      const r = await formulaire(C.jeton, champs);
      if (!r.ok || !r.json.access_token) return {ok: false, erreur: 'Connexion refusée : ' + erreurLisible(r.statut, r.json && Object.keys(r.json).length ? r.json : r.texte)};
      if (!r.json.refresh_token) return {ok: false, erreur: 'Le compte n’a pas donné d’accès durable. Recommencez la connexion.'};
      etat.fournisseur = fournisseur;
      etat.jetons = {acces: r.json.access_token, rafraichir: r.json.refresh_token, expire: maintenant() + ((+r.json.expires_in || 3600) - 60) * 1000};
      etat.calendrierId = '';
      etat.compte = '';
      if (fournisseur === 'google' && r.json.id_token) {
        try { etat.compte = JSON.parse(Buffer.from(r.json.id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')).email || ''; } catch (e) { etat.compte = ''; }
      }
      if (fournisseur === 'outlook') {
        const moi = await appel('GET', C.api + '/me?$select=mail,userPrincipalName');
        if (moi.ok) etat.compte = moi.json.mail || moi.json.userPrincipalName || '';
      }
      await sauver();
      return {ok: true, compte: etat.compte};
    } catch (e) {
      return {ok: false, erreur: e.message};
    } finally { connexionEnCours = null; }
  }
  function annulerConnexion() { if (connexionEnCours) connexionEnCours.terminer(new Error('Connexion annulée.')); return {ok: true}; }

  async function deconnecter() {
    await charger();
    const f = etat.fournisseur, j = etat.jetons;
    /* Google : on révoque l'accès (le calendrier dédié reste dans le compte, Sarah peut le supprimer elle-même) */
    if (f === 'google' && j && j.rafraichir) { try { await fetchF('https://oauth2.googleapis.com/revoke', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams({token: j.rafraichir}).toString()}); } catch (e) { /* hors ligne : tant pis */ } }
    etat.fournisseur = ''; etat.jetons = null; etat.compte = ''; etat.calendrierId = '';
    await sauver();
    return {ok: true};
  }

  /* ---------- Jeton d'accès à jour ---------- */
  async function jeton() {
    await charger();
    const j = etat.jetons;
    if (!j || !j.rafraichir) throw Object.assign(new Error('Agenda non connecté.'), {code: 'deconnecte'});
    if (j.acces && j.expire > maintenant()) return j.acces;
    const f = etat.fournisseur, C = conf(f), ids = etat.identifiants[f] || {};
    const champs = {client_id: ids.clientId, grant_type: 'refresh_token', refresh_token: j.rafraichir};
    if (f === 'google') champs.client_secret = ids.clientSecret; else champs.scope = C.portees;
    const r = await formulaire(C.jeton, champs);
    if (!r.ok || !r.json.access_token) {
      if (r.json && (r.json.error === 'invalid_grant' || r.json.error === 'interaction_required')) {
        etat.jetons = null; await sauver();
        throw Object.assign(new Error('La liaison avec l’agenda a expiré : reconnectez-vous (Réglages › Agenda).'), {code: 'deconnecte'});
      }
      throw new Error('Impossible de renouveler l’accès : ' + erreurLisible(r.statut, r.json));
    }
    j.acces = r.json.access_token; j.expire = maintenant() + ((+r.json.expires_in || 3600) - 60) * 1000;
    if (r.json.refresh_token) j.rafraichir = r.json.refresh_token;
    await sauver();
    return j.acces;
  }
  async function appel(methode, url, corps, entetes) {
    let essais = 0;
    for (;;) {
      const t = await jeton();
      const h = Object.assign({Authorization: 'Bearer ' + t, Accept: 'application/json'}, entetes || {});
      if (corps !== undefined) h['Content-Type'] = 'application/json';
      const r = await fetchF(url, {method: methode, headers: h, body: corps === undefined ? undefined : JSON.stringify(corps)});
      const texte = r.status === 204 ? '' : await r.text();
      let json = {}; try { json = texte ? JSON.parse(texte) : {}; } catch (e) { json = {}; }
      if (r.status === 401 && essais === 0 && etat.jetons) { etat.jetons.expire = 0; essais++; continue; }
      if ((r.status === 429 || r.status === 503) && essais < 2) { essais++; await attendre(deps.pause != null ? deps.pause : 2000 * essais); continue; }
      return {ok: r.ok, statut: r.status, json, texte};
    }
  }
  async function sur(fn) {
    try { return await fn(); } catch (e) { return {ok: false, erreur: e.message, deconnecte: e.code === 'deconnecte'}; }
  }

  /* ---------- Calendrier dédié « Yoga — Un chemin vers Soi » ---------- */
  async function preparer(o) {
    return sur(async () => {
      await charger();
      const f = etat.fournisseur, C = conf(f); if (!C) return {ok: false, erreur: 'Agenda non connecté.'};
      const nom = String((o && o.nom) || 'Yoga — Un chemin vers Soi').slice(0, 100);
      const voulu = (o && o.calendrierId) || etat.calendrierId;
      if (voulu) {
        const v = await appel('GET', f === 'google' ? C.api + '/calendars/' + encodeURIComponent(voulu) : C.api + '/me/calendars/' + encodeURIComponent(voulu));
        if (v.ok) { etat.calendrierId = voulu; await sauver(); return {ok: true, calendrierId: voulu, cree: false}; }
        if (v.statut !== 404 && v.statut !== 410) return {ok: false, erreur: erreurLisible(v.statut, v.json)};
      }
      const r = f === 'google' ? await appel('POST', C.api + '/calendars', {summary: nom, timeZone: 'Europe/Paris', description: 'Rendez-vous de yoga envoyés par Un chemin vers Soi.'})
        : await appel('POST', C.api + '/me/calendars', {name: nom});
      if (!r.ok || !r.json.id) return {ok: false, erreur: 'Création du calendrier impossible : ' + erreurLisible(r.statut, r.json)};
      etat.calendrierId = r.json.id; await sauver();
      return {ok: true, calendrierId: r.json.id, cree: true};
    });
  }

  /* ---------- Envoi des rendez-vous : ops = [{op: creer|modifier|supprimer, cle, id?, corps?}] ---------- */
  async function appliquer(o) {
    return sur(async () => {
      await charger();
      const f = etat.fournisseur, C = conf(f); if (!C) return {ok: false, erreur: 'Agenda non connecté.'};
      const cal = etat.calendrierId; if (!cal) return {ok: false, erreur: 'Calendrier dédié pas encore créé.'};
      const ops = (o && Array.isArray(o.ops) ? o.ops : []).slice(0, MAX_OPS);
      const res = [];
      const base = f === 'google' ? C.api + '/calendars/' + encodeURIComponent(cal) + '/events' : C.api + '/me/calendars/' + encodeURIComponent(cal) + '/events';
      const unique = (id) => f === 'google' ? base + '/' + encodeURIComponent(id) : C.api + '/me/events/' + encodeURIComponent(id);
      for (const x of ops) {
        if (!x || !['creer', 'modifier', 'supprimer'].includes(x.op) || typeof x.cle !== 'string') { res.push({op: x && x.op, cle: x && x.cle, ok: false, erreur: 'Opération inconnue'}); continue; }
        if (x.op !== 'supprimer' && (!x.corps || typeof x.corps !== 'object')) { res.push({op: x.op, cle: x.cle, ok: false, erreur: 'Rendez-vous vide'}); continue; }
        if (x.op !== 'creer' && (typeof x.id !== 'string' || !x.id)) { res.push({op: x.op, cle: x.cle, ok: false, introuvable: true, erreur: 'Sans identifiant'}); continue; }
        let r;
        if (x.op === 'creer') r = await appel('POST', base, x.corps);
        else if (x.op === 'modifier') {
          r = await appel(f === 'google' ? 'PUT' : 'PATCH', unique(x.id), x.corps);
          if (r.statut === 404 || r.statut === 410) r = await appel('POST', base, x.corps);   // effacé à la main dans l'agenda : on le recrée
        } else {
          r = await appel('DELETE', unique(x.id));
          if (r.statut === 404 || r.statut === 410) { res.push({op: x.op, cle: x.cle, ok: true, deja: true}); continue; }
        }
        if (r.ok) res.push({op: x.op, cle: x.cle, ok: true, id: (r.json && r.json.id) || x.id});
        else {
          res.push({op: x.op, cle: x.cle, ok: false, erreur: erreurLisible(r.statut, r.json)});
          if (r.statut === 401 || r.statut === 403) break;
        }
      }
      return {ok: res.every((r) => r.ok), resultats: res};
    });
  }

  /* ---------- Ce que contient le calendrier dédié : [{id, cle}] (cle = repère du logiciel Un chemin vers Soi, '' si ajouté à la main) ---------- */
  const CLE_OUTLOOK = 'String {66f5a359-4659-4830-9070-00047ec6ac6e} Name carnetCle';
  async function lister(o) {
    return sur(async () => {
      await charger();
      const f = etat.fournisseur, C = conf(f); if (!C) return {ok: false, erreur: 'Agenda non connecté.'};
      const cal = etat.calendrierId; if (!cal) return {ok: false, erreur: 'Calendrier dédié pas encore créé.'};
      const du = String(o && o.du || ''), au = String(o && o.au || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(du) || !/^\d{4}-\d{2}-\d{2}$/.test(au) || au < du) return {ok: false, erreur: 'Période impossible'};
      const out = [];
      if (f === 'google') {
        let jetonPage = '';
        for (let page = 0; page < 20; page++) {
          const q = new URLSearchParams({timeMin: du + 'T00:00:00+01:00', timeMax: au + 'T23:59:59+01:00', singleEvents: 'true', showDeleted: 'false', maxResults: '250', fields: 'items(id,extendedProperties),nextPageToken'});
          if (jetonPage) q.set('pageToken', jetonPage);
          const r = await appel('GET', C.api + '/calendars/' + encodeURIComponent(cal) + '/events?' + q.toString());
          if (!r.ok) return {ok: false, erreur: erreurLisible(r.statut, r.json)};
          (r.json.items || []).forEach((e) => out.push({id: e.id, cle: (e.extendedProperties && e.extendedProperties.private && e.extendedProperties.private.carnetCle) || ''}));
          jetonPage = r.json.nextPageToken || ''; if (!jetonPage) break;
        }
      } else {
        let url = C.api + '/me/calendars/' + encodeURIComponent(cal) + '/calendarView?startDateTime=' + du + 'T00:00:00&endDateTime=' + au + 'T23:59:59&$select=id&$top=200&$expand=' + encodeURIComponent("singleValueExtendedProperties($filter=id eq '" + CLE_OUTLOOK + "')");
        for (let page = 0; url && page < 20; page++) {
          const r = await appel('GET', url);
          if (!r.ok) return {ok: false, erreur: erreurLisible(r.statut, r.json)};
          (r.json.value || []).forEach((e) => { const p = (e.singleValueExtendedProperties || []).filter((x) => x.id && x.id.toLowerCase() === CLE_OUTLOOK.toLowerCase())[0]; out.push({id: e.id, cle: p ? p.value : ''}); });
          url = r.json['@odata.nextLink'] && r.json['@odata.nextLink'].startsWith(C.api + '/') ? r.json['@odata.nextLink'] : '';
        }
      }
      return {ok: true, evenements: out};
    });
  }

  /* ---------- Moments occupés dans l'agenda personnel (pour les chevauchements et les disponibilités) ---------- */
  async function occupes(o) {
    return sur(async () => {
      await charger();
      const f = etat.fournisseur, C = conf(f); if (!C) return {ok: false, erreur: 'Agenda non connecté.'};
      const du = String(o && o.du || ''), au = String(o && o.au || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(du) || !/^\d{4}-\d{2}-\d{2}$/.test(au) || au < du) return {ok: false, erreur: 'Période impossible'};
      if (f === 'google') {
        const r = await appel('POST', C.api + '/freeBusy', {timeMin: du + 'T00:00:00+01:00', timeMax: au + 'T23:59:59+01:00', timeZone: 'Europe/Paris', items: [{id: 'primary'}]});
        if (!r.ok) return {ok: false, erreur: erreurLisible(r.statut, r.json)};
        return {ok: true, fournisseur: f, reponse: {calendars: r.json.calendars || {}}};
      }
      let url = C.api + '/me/calendarView?startDateTime=' + du + 'T00:00:00&endDateTime=' + au + 'T23:59:59&$select=start,end,showAs,isCancelled,categories&$top=200';
      const tout = [];
      for (let page = 0; url && page < 6; page++) {
        const r = await appel('GET', url, undefined, {Prefer: 'outlook.timezone="Europe/Paris"'});
        if (!r.ok) return {ok: false, erreur: erreurLisible(r.statut, r.json)};
        (r.json.value || []).forEach((e) => tout.push({start: e.start, end: e.end, showAs: e.showAs, isCancelled: e.isCancelled, categories: e.categories}));
        url = r.json['@odata.nextLink'] && r.json['@odata.nextLink'].startsWith(C.api + '/') ? r.json['@odata.nextLink'] : '';
      }
      return {ok: true, fournisseur: f, reponse: {value: tout}};
    });
  }

  /* ---------- 1.24 : visio Google Meet attachée au rendez-vous du calendrier dédié ----------
     o = {cle, id?, corps} : si le rendez-vous existe (id), on lui ajoute un lien Meet ; sinon on le crée avec. */
  function lienMeet(ev) {
    const ok = (u) => typeof u === 'string' && /^https:\/\/meet\.google\.com\/[a-z0-9-]{3,60}(\?[^\s]*)?$/i.test(u);
    if (ev && ok(ev.hangoutLink)) return ev.hangoutLink;
    const ep = ((ev && ev.conferenceData && ev.conferenceData.entryPoints) || []).find((e) => e && e.entryPointType === 'video' && ok(e.uri));
    return ep ? ep.uri : '';
  }
  const enAttente = (ev) => !!(ev && ev.conferenceData && ev.conferenceData.createRequest && ev.conferenceData.createRequest.status && ev.conferenceData.createRequest.status.statusCode === 'pending');
  async function visio(o) {
    return sur(async () => {
      await charger();
      const f = etat.fournisseur, C = conf(f);
      if (!C) return {ok: false, erreur: 'Agenda non connecté : reliez Google Agenda (Réglages › Calendrier et agenda), ou collez un lien de visio.'};
      if (f !== 'google') return {ok: false, erreur: 'Le lien Google Meet se crée tout seul seulement avec Google Agenda. Avec Outlook : créez le lien (Teams, Zoom, Meet…) et collez-le.'};
      const cal = etat.calendrierId; if (!cal) return {ok: false, erreur: 'Calendrier dédié pas encore créé : lancez une synchronisation de l’agenda.'};
      if (!o || typeof o.cle !== 'string' || !o.cle || o.cle.length > 120) return {ok: false, erreur: 'Rendez-vous inconnu'};
      if (!o.corps || typeof o.corps !== 'object' || !o.corps.start || !o.corps.end) return {ok: false, erreur: 'Rendez-vous vide'};
      const base = C.api + '/calendars/' + encodeURIComponent(cal) + '/events';
      const demande = {createRequest: {requestId: crypto.randomUUID(), conferenceSolutionKey: {type: 'hangoutsMeet'}}};
      let r = null;
      if (typeof o.id === 'string' && o.id) r = await appel('PATCH', base + '/' + encodeURIComponent(o.id) + '?conferenceDataVersion=1', {conferenceData: demande});
      if (!r || r.statut === 404 || r.statut === 410) r = await appel('POST', base + '?conferenceDataVersion=1', Object.assign({}, o.corps, {conferenceData: demande}));
      if (!r.ok || !r.json || !r.json.id) return {ok: false, erreur: 'Création de la visio impossible : ' + erreurLisible(r.statut, r.json)};
      let ev = r.json;
      for (let i = 0; i < 6 && enAttente(ev) && !lienMeet(ev); i++) {
        await attendre(deps.pause != null ? deps.pause : 1000);
        const g = await appel('GET', base + '/' + encodeURIComponent(ev.id));
        if (g.ok && g.json) ev = g.json;
      }
      const lien = lienMeet(ev);
      if (!lien) return {ok: false, id: ev.id, erreur: (ev.conferenceData && ev.conferenceData.createRequest && ev.conferenceData.createRequest.status && ev.conferenceData.createRequest.status.statusCode === 'failure') ? 'Google a refusé de créer la visio pour ce calendrier : créez le lien sur meet.google.com et collez-le.' : 'Google n’a pas encore donné le lien : réessayez dans une minute.'};
      return {ok: true, id: ev.id, lien, confId: (ev.conferenceData && typeof ev.conferenceData.conferenceId === 'string') ? ev.conferenceData.conferenceId.slice(0, 80) : ''};
    });
  }

  return {identifiants, statut, connecter, annulerConnexion, deconnecter, preparer, appliquer, lister, occupes, visio, _etat: () => etat};
}

/* Branchement dans l'application Electron */
function installer({app, ipcMain, shell, safeStorage, net}) {
  const fs = require('node:fs/promises');
  const fichier = () => path.join(app.getPath('userData'), 'agenda-liaison.bin');
  let fetchF = (u, o) => net.fetch(u, o);
  let ouvrir = (u) => shell.openExternal(u);
  /* Essais automatiques seulement : faux Google / Outlook en mémoire (jamais dans l'application livrée) */
  if (process.env.CARNET_AGENDA_FAUX) {
    const faux = require(path.join(__dirname, 'tests', 'agenda-faux.js')).creer();
    fetchF = faux.fetch; ouvrir = faux.ouvrir;
    /* Machine d'essai Linux sans trousseau : chiffrement de démonstration (jamais sur l'ordinateur de Sarah) */
    if (process.platform === 'linux' && !safeStorage.isEncryptionAvailable() && safeStorage.setUsePlainTextEncryption) safeStorage.setUsePlainTextEncryption(true);
  }
  const A = creer({
    fetch: fetchF, ouvrir,
    lire: async () => {
      try { const b = await fs.readFile(fichier()); return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(b) : ''; } catch (e) { return ''; }
    },
    ecrire: async (t) => {
      if (!safeStorage.isEncryptionAvailable()) throw new Error('Chiffrement indisponible sur cet ordinateur : la liaison ne peut pas être enregistrée.');
      await fs.writeFile(fichier(), safeStorage.encryptString(String(t)));
    }
  });
  const sur = (fn) => async (_e, o) => { try { return await fn(o); } catch (e) { return {ok: false, erreur: e.message}; } };
  ipcMain.handle('carnet:agendaStatut', sur(() => A.statut()));
  ipcMain.handle('carnet:agendaIdentifiants', sur((o) => A.identifiants(o)));
  ipcMain.handle('carnet:agendaConnecter', sur((o) => A.connecter(o && o.fournisseur)));
  ipcMain.handle('carnet:agendaAnnuler', sur(() => A.annulerConnexion()));
  ipcMain.handle('carnet:agendaDeconnecter', sur(() => A.deconnecter()));
  ipcMain.handle('carnet:agendaPreparer', sur((o) => A.preparer(o)));
  ipcMain.handle('carnet:agendaAppliquer', sur((o) => A.appliquer(o)));
  ipcMain.handle('carnet:agendaLister', sur((o) => A.lister(o)));
  ipcMain.handle('carnet:agendaOccupes', sur((o) => A.occupes(o)));
  ipcMain.handle('carnet:agendaVisio', sur((o) => A.visio(o)));
  return A;
}

module.exports = {creer, installer, erreurLisible, GOOGLE, MICROSOFT};
