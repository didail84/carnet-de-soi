'use strict';
/*
 * Un chemin vers Soi 1.13 — liaison avec la feuille Google Sheet des inscriptions (côté « main » seulement).
 * - Connexion OAuth 2.0 « application de bureau » (navigateur habituel, adresse locale 127.0.0.1, PKCE, state).
 * - Lecture seule par défaut (spreadsheets.readonly) ; écriture seulement si Sarah coche l'écriture des places,
 *   et seulement dans un onglet à part que le logiciel crée et remplit (jamais dans ses colonnes).
 * - Jetons et identifiants chiffrés par le système (safeStorage) dans un fichier à part :
 *   jamais dans la page, jamais dans les données ni dans les sauvegardes.
 */
const http = require('node:http');
const crypto = require('node:crypto');
const path = require('node:path');

const G = {
  auth: 'https://accounts.google.com/o/oauth2/v2/auth',
  jeton: 'https://oauth2.googleapis.com/token',
  api: 'https://sheets.googleapis.com/v4/spreadsheets',
  lecture: 'https://www.googleapis.com/auth/spreadsheets.readonly',
  ecriture: 'https://www.googleapis.com/auth/spreadsheets',
  mail: 'https://www.googleapis.com/auth/gmail.send',
  drive: 'https://www.googleapis.com/auth/drive.file',
  reponses: 'https://www.googleapis.com/auth/gmail.metadata',
  fils: 'https://gmail.googleapis.com/gmail/v1/users/me/threads/',
  gmail: 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
  televerser: 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink,name',
  televerserGros: 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,webViewLink,name',
  fichiers: 'https://www.googleapis.com/drive/v3/files/',
  analytics: 'https://www.googleapis.com/auth/analytics.readonly',
  gaComptes: 'https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=200',
  gaDonnees: 'https://analyticsdata.googleapis.com/v1beta/'
};
/* 1.18 : rapports Google Analytics permis (dimensions et mesures fixées ici, jamais venues de la page) */
const RAPPORTS_GA = {
  jours: {dimensions: ['date'], mesures: ['activeUsers', 'screenPageViews', 'sessions', 'averageSessionDuration', 'newUsers']},
  pages: {dimensions: ['pagePath', 'pageTitle'], mesures: ['activeUsers', 'screenPageViews']},
  sources: {dimensions: ['sessionSource', 'sessionDefaultChannelGroup'], mesures: ['activeUsers', 'sessions']},
  pays: {dimensions: ['country'], mesures: ['activeUsers']},
  villes: {dimensions: ['city'], mesures: ['activeUsers']},
  appareils: {dimensions: ['deviceCategory'], mesures: ['activeUsers']}
};
/* Portées demandées : toujours la lecture de la feuille, le reste seulement si Sarah le coche */
const portees = (o) => ['openid', 'email', o && o.ecriture ? G.ecriture : G.lecture].concat(o && o.mail ? [G.mail] : [], o && o.drive ? [G.drive] : [], o && o.reponses ? [G.reponses] : [], o && o.analytics ? [G.analytics] : []).join(' ');
const TYPES_PJ = {xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', csv: 'text/csv', pdf: 'application/pdf', vcf: 'text/vcard'};
const MAX_PJ = 8 * 1024 * 1024, MAX_DEST = 300, PAR_MAIL = 50;
const mailOk = (m) => typeof m === 'string' && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/i.test(m) && m.length <= 200;
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const entete = (s) => '=?UTF-8?B?' + b64(String(s).replace(/[\r\n]+/g, ' ')) + '?=';
const lignes76 = (s) => s.replace(/.{1,76}/g, '$&\r\n');
function pieceValide(p) {
  if (!p || typeof p.nom !== 'string' || typeof p.base64 !== 'string') return 'Pièce jointe invalide.';
  const ext = (/\.([a-z0-9]+)$/i.exec(p.nom) || [])[1];
  if (!ext || !TYPES_PJ[ext.toLowerCase()]) return 'Type de pièce jointe refusé (Excel, CSV, PDF ou carnet d’adresses seulement).';
  if (!/^[A-Za-z0-9+/=]+$/.test(p.base64) || p.base64.length * 0.75 > MAX_PJ) return 'Pièce jointe trop grosse (8 Mo au plus).';
  if (/[\\/:*?"<>|\r\n]/.test(p.nom) || p.nom.length > 120) return 'Nom de fichier invalide.';
  return '';
}
/* Message MIME : texte + pièces jointes, destinataires en copie cachée */
function mime(o) {
  const fr = '=_carnet_' + crypto.randomBytes(8).toString('hex');
  let m = (o.a ? 'To: ' + o.a + '\r\n' : '') + (o.bcc.length ? 'Bcc: ' + o.bcc.join(', ') + '\r\n' : '') + 'Subject: ' + entete(o.sujet) + '\r\nMIME-Version: 1.0\r\n';
  m += 'Content-Type: multipart/mixed; boundary="' + fr + '"\r\n\r\n--' + fr + '\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n' + lignes76(b64(o.texte));
  (o.pieces || []).forEach((p) => {
    const ext = /\.([a-z0-9]+)$/i.exec(p.nom)[1].toLowerCase();
    m += '--' + fr + '\r\nContent-Type: ' + TYPES_PJ[ext] + '; name="' + entete(p.nom) + '"\r\nContent-Disposition: attachment; filename="' + entete(p.nom) + '"\r\nContent-Transfer-Encoding: base64\r\n\r\n' + lignes76(p.base64);
  });
  return m + '--' + fr + '--\r\n';
}
const DELAI_CONNEXION = 5 * 60 * 1000;
const MAX_LIGNES = 5000, MAX_COLONNES = 60, MAX_ECRIRE = 400;

const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const idValide = (id) => typeof id === 'string' && /^[A-Za-z0-9_-]{20,100}$/.test(id);
const ongletValide = (o) => typeof o === 'string' && o.length <= 90 && !/[\[\]*?\/\\:]/.test(o);
const plage = (onglet, zone) => (onglet ? "'" + onglet.replace(/'/g, "''") + "'" + (zone ? '!' + zone : '') : (zone || 'A1:BH5000'));

function pageReponse(ok, texte) {
  return '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Un chemin vers Soi</title><body style="font-family:system-ui,sans-serif;background:#F6F4EF;color:#24302D;display:flex;align-items:center;justify-content:center;height:100vh;margin:0">' +
    '<div style="background:#fff;padding:32px 40px;border-radius:14px;box-shadow:0 4px 24px rgba(0,0,0,.08);max-width:460px;text-align:center"><div style="font-size:42px">' + (ok ? '✓' : '⚠') + '</div><h1 style="font-size:20px">' +
    (ok ? 'C’est fait !' : 'La connexion n’a pas abouti') + '</h1><p>' + String(texte).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]) + '</p></div></body></html>';
}
function erreurLisible(statut, corps) {
  let msg = '';
  try { const j = typeof corps === 'string' ? JSON.parse(corps) : corps; msg = (j.error && (j.error.message || j.error_description || j.error)) || j.error_description || j.message || ''; if (typeof msg === 'object') msg = JSON.stringify(msg); } catch (e) { msg = String(corps || '').slice(0, 160); }
  if (statut === 400 && /Unable to parse range/i.test(msg)) return 'Onglet introuvable dans la feuille : vérifiez son nom (Liaison et colonnes).';
  if (statut === 401) return 'Accès refusé : reliez de nouveau votre compte Google (Inscriptions Google Sheet › Liaison).';
  if (statut === 403) return /insufficient|scope/i.test(msg) ? 'Le compte Google n’a donné que la lecture : reliez-le de nouveau en cochant l’écriture des places.' : 'Ce compte Google n’a pas accès à cette feuille : ouvrez-la avec le même compte, ou demandez qu’elle vous soit partagée.';
  if (statut === 404) return 'Feuille introuvable : vérifiez le lien.';
  if (statut === 429) return 'Trop de demandes : réessayez dans une minute.';
  if (statut >= 500) return 'Google Sheets ne répond pas (' + statut + ').';
  return msg ? String(msg).slice(0, 200) : 'Erreur ' + statut;
}

/* deps : {fetch, ouvrir(url), lire() → texte|'', ecrire(texte), maintenant() → ms, identifiantsAgenda() → {clientId, clientSecret}|null} */
function creer(deps) {
  const fetchF = deps.fetch;
  const maintenant = deps.maintenant || (() => Date.now());
  let etat = null;   // {identifiants: {clientId, clientSecret}, jetons: {acces, rafraichir, expire}, compte, ecriture}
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
      }
      return etat;
    })().finally(() => { chargement = null; });
    return chargement;
  }

  async function sauver() { try { await deps.ecrire(JSON.stringify(etat)); } catch (e) { etat = null; throw e; } }
  async function formulaire(url, champs) {
    const r = await fetchF(url, {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json'}, body: new URLSearchParams(champs).toString()});
    const texte = await r.text();
    let j = {}; try { j = JSON.parse(texte); } catch (e) { j = {}; }
    return {ok: r.ok, statut: r.status, json: j, texte};
  }

  /* Identifiants d'application Google (les mêmes que l'agenda peuvent servir) */
  async function identifiants(o) {
    await charger(); o = o || {};
    let id = String(o.clientId || '').trim(), sec = String(o.clientSecret || '').trim();
    if (o.reprendreAgenda) {
      const a = deps.identifiantsAgenda ? await deps.identifiantsAgenda() : null;
      if (!a || !a.clientId) return {ok: false, erreur: 'Aucun identifiant Google enregistré pour l’agenda.'};
      id = a.clientId; sec = a.clientSecret;
    }
    if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(id)) return {ok: false, erreur: 'L’identifiant client Google se termine par « .apps.googleusercontent.com ».'};
    if (!sec || sec.length < 8 || sec.length > 200) return {ok: false, erreur: 'Collez le code secret du client (il commence souvent par « GOCSPX- »).'};
    etat.identifiants = {clientId: id, clientSecret: sec};
    await sauver();
    return {ok: true};
  }
  async function statut() {
    await charger();
    const ag = deps.identifiantsAgenda ? await deps.identifiantsAgenda().catch(() => null) : null;
    return {configure: !!(etat.identifiants && etat.identifiants.clientId), connecte: !!(etat.jetons && etat.jetons.rafraichir), compte: etat.compte || '', ecriture: !!etat.ecriture, mail: !!etat.mail, drive: !!etat.drive, reponses: !!etat.reponses, analytics: !!etat.analytics, agendaDisponible: !!(ag && ag.clientId), enCours: !!connexionEnCours};
  }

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
      minuterie = setTimeout(() => terminer(new Error('Temps dépassé : la connexion n’a pas été terminée dans le navigateur (5 min).')), deps.delai || DELAI_CONNEXION);
      portOk(s4.address().port);
    });
    return {port, code, terminer};
  }

  async function connecter(o) {
    await charger();
    const ids = etat.identifiants;
    if (!ids || !ids.clientId) return {ok: false, erreur: 'Il manque l’identifiant d’application Google (Liaison et colonnes, à faire une fois par la personne qui vous aide).'};
    if (connexionEnCours) return {ok: false, erreur: 'Une connexion est déjà en cours : terminez-la dans le navigateur.'};
    const ecriture = !!(o && o.ecriture), veutMail = !!(o && o.mail), veutDrive = !!(o && o.drive), veutRep = !!(o && o.reponses), veutAna = !!(o && o.analytics);
    const verif = b64url(crypto.randomBytes(48)), state = b64url(crypto.randomBytes(24));
    const defi = b64url(crypto.createHash('sha256').update(verif).digest());
    const attente = serveurLocal(state);
    connexionEnCours = attente;
    try {
      const port = await attente.port;
      const redirection = 'http://127.0.0.1:' + port;
      const p = new URLSearchParams({client_id: ids.clientId, redirect_uri: redirection, response_type: 'code', scope: portees({ecriture, mail: veutMail, drive: veutDrive, reponses: veutRep, analytics: veutAna}), state, include_granted_scopes: 'true', code_challenge: defi, code_challenge_method: 'S256', access_type: 'offline', prompt: 'consent'});
      await deps.ouvrir(G.auth + '?' + p.toString());
      const code = await attente.code;
      const r = await formulaire(G.jeton, {client_id: ids.clientId, client_secret: ids.clientSecret, code, code_verifier: verif, grant_type: 'authorization_code', redirect_uri: redirection});
      if (!r.ok || !r.json.access_token) return {ok: false, erreur: 'Connexion refusée : ' + erreurLisible(r.statut, r.json && Object.keys(r.json).length ? r.json : r.texte)};
      if (!r.json.refresh_token) return {ok: false, erreur: 'Le compte n’a pas donné d’accès durable. Recommencez la connexion.'};
      const accorde = ' ' + String(r.json.scope || portees({ecriture, mail: veutMail, drive: veutDrive, reponses: veutRep, analytics: veutAna})) + ' ';
      etat.jetons = {acces: r.json.access_token, rafraichir: r.json.refresh_token, expire: maintenant() + ((+r.json.expires_in || 3600) - 60) * 1000};
      etat.ecriture = ecriture && accorde.indexOf(' ' + G.ecriture + ' ') >= 0;
      etat.mail = veutMail && accorde.indexOf(' ' + G.mail + ' ') >= 0;
      etat.drive = veutDrive && accorde.indexOf(' ' + G.drive + ' ') >= 0;
      etat.reponses = veutRep && accorde.indexOf(' ' + G.reponses + ' ') >= 0;
      etat.analytics = veutAna && accorde.indexOf(' ' + G.analytics + ' ') >= 0;
      etat.compte = '';
      if (r.json.id_token) { try { etat.compte = JSON.parse(Buffer.from(r.json.id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')).email || ''; } catch (e) { etat.compte = ''; } }
      await sauver();
      return {ok: true, compte: etat.compte, ecriture: etat.ecriture, mail: etat.mail, drive: etat.drive, reponses: etat.reponses, analytics: etat.analytics};
    } catch (e) {
      return {ok: false, erreur: e.message};
    } finally { connexionEnCours = null; }
  }
  function annulerConnexion() { if (connexionEnCours) connexionEnCours.terminer(new Error('Connexion annulée.')); return {ok: true}; }
  async function deconnecter() {
    await charger();
    const j = etat.jetons;
    if (j && j.rafraichir) { try { await fetchF('https://oauth2.googleapis.com/revoke', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams({token: j.rafraichir}).toString()}); } catch (e) { /* hors ligne */ } }
    etat.jetons = null; etat.compte = ''; etat.ecriture = false; etat.mail = false; etat.drive = false; etat.reponses = false; etat.analytics = false;
    await sauver();
    return {ok: true};
  }
  async function effacer() { etat = {}; await sauver(); return {ok: true}; }

  async function jeton() {
    await charger();
    const j = etat.jetons;
    if (!j || !j.rafraichir) throw Object.assign(new Error('Compte Google pas encore relié.'), {code: 'deconnecte'});
    if (j.acces && j.expire > maintenant()) return j.acces;
    const ids = etat.identifiants || {};
    const r = await formulaire(G.jeton, {client_id: ids.clientId, client_secret: ids.clientSecret, grant_type: 'refresh_token', refresh_token: j.rafraichir});
    if (!r.ok || !r.json.access_token) {
      if (r.json && r.json.error === 'invalid_grant') { etat.jetons = null; await sauver(); throw Object.assign(new Error('La liaison Google a expiré : reliez de nouveau votre compte.'), {code: 'deconnecte'}); }
      throw new Error('Impossible de renouveler l’accès : ' + erreurLisible(r.statut, r.json));
    }
    j.acces = r.json.access_token; j.expire = maintenant() + ((+r.json.expires_in || 3600) - 60) * 1000;
    if (r.json.refresh_token) j.rafraichir = r.json.refresh_token;
    await sauver();
    return j.acces;
  }
  async function appel(methode, url, corps) {
    let essais = 0;
    for (;;) {
      const t = await jeton();
      const h = {Authorization: 'Bearer ' + t, Accept: 'application/json'};
      if (corps !== undefined) h['Content-Type'] = 'application/json';
      let r;
      try { r = await fetchF(url, {method: methode, headers: h, body: corps === undefined ? undefined : JSON.stringify(corps)}); } catch (e) { throw new Error('Pas de connexion à Google (' + e.message + ').'); }
      const texte = await r.text();
      let json = {}; try { json = texte ? JSON.parse(texte) : {}; } catch (e) { json = {}; }
      if (r.status === 401 && essais === 0 && etat.jetons) { etat.jetons.expire = 0; essais++; continue; }
      if ((r.status === 429 || r.status === 503) && essais < 2) { essais++; await attendre(deps.pause != null ? deps.pause : 2000 * essais); continue; }
      return {ok: r.ok, statut: r.status, json, texte};
    }
  }
  const sur = async (fn) => { try { return await fn(); } catch (e) { return {ok: false, erreur: e.message, deconnecte: e.code === 'deconnecte'}; } };

  /* Titre et onglets de la feuille */
  function infos(o) {
    return sur(async () => {
      const id = o && o.id; if (!idValide(id)) return {ok: false, erreur: 'Lien de feuille invalide.'};
      const r = await appel('GET', G.api + '/' + id + '?fields=properties.title,sheets.properties(title,sheetId,index)');
      if (!r.ok) return {ok: false, erreur: erreurLisible(r.statut, r.json)};
      return {ok: true, titre: (r.json.properties && r.json.properties.title) || '', onglets: (r.json.sheets || []).map((s) => s.properties && s.properties.title).filter(Boolean)};
    });
  }
  /* Lecture des valeurs (telles qu'affichées dans la feuille) */
  function lire(o) {
    return sur(async () => {
      const id = o && o.id, onglet = (o && o.onglet) || '';
      if (!idValide(id)) return {ok: false, erreur: 'Lien de feuille invalide.'};
      if (onglet && !ongletValide(onglet)) return {ok: false, erreur: 'Nom d’onglet invalide.'};
      let nom = onglet;
      if (!nom) { const i = await infos({id}); if (!i.ok) return i; nom = i.onglets[0] || ''; }
      const r = await appel('GET', G.api + '/' + id + '/values/' + encodeURIComponent(plage(nom, 'A1:BH' + MAX_LIGNES)) + '?valueRenderOption=FORMATTED_VALUE&majorDimension=ROWS');
      if (!r.ok) return {ok: false, erreur: erreurLisible(r.statut, r.json)};
      const valeurs = (Array.isArray(r.json.values) ? r.json.values : []).slice(0, MAX_LIGNES).map((l) => (Array.isArray(l) ? l : []).slice(0, MAX_COLONNES).map((v) => String(v == null ? '' : v).slice(0, 300)));
      return {ok: true, onglet: nom, valeurs};
    });
  }
  /* Écriture du tableau des places dans un onglet à part (créé s'il manque), jamais ailleurs */
  function ecrirePlaces(o) {
    return sur(async () => {
      await charger();
      if (!etat.ecriture) return {ok: false, erreur: 'Le compte Google n’a donné que la lecture : reliez-le de nouveau en cochant l’écriture des places.'};
      const id = o && o.id, onglet = String((o && o.onglet) || '').trim(), source = String((o && o.ongletSource) || '');
      if (!idValide(id)) return {ok: false, erreur: 'Lien de feuille invalide.'};
      if (!onglet || !ongletValide(onglet)) return {ok: false, erreur: 'Nom d’onglet des places invalide.'};
      if (source && source === onglet) return {ok: false, erreur: 'L’onglet des places doit être différent de celui des inscriptions.'};
      const v = o && o.valeurs;
      if (!Array.isArray(v) || !v.length || v.length > MAX_ECRIRE || v.some((l) => !Array.isArray(l) || l.length > 12)) return {ok: false, erreur: 'Tableau des places invalide.'};
      /* RAW : les textes sont écrits tels quels, jamais interprétés comme des formules */
      const valeurs = v.map((l) => l.map((x) => String(x == null ? '' : x).slice(0, 200)));
      const i = await infos({id}); if (!i.ok) return i;
      if (i.onglets.indexOf(onglet) < 0) {
        const c = await appel('POST', G.api + '/' + id + ':batchUpdate', {requests: [{addSheet: {properties: {title: onglet}}}]});
        if (!c.ok) return {ok: false, erreur: erreurLisible(c.statut, c.json)};
      }
      const e = await appel('POST', G.api + '/' + id + '/values/' + encodeURIComponent(plage(onglet, 'A1:L' + (MAX_ECRIRE + 10))) + ':clear', {});
      if (!e.ok) return {ok: false, erreur: erreurLisible(e.statut, e.json)};
      const w = await appel('PUT', G.api + '/' + id + '/values/' + encodeURIComponent(plage(onglet, 'A1')) + '?valueInputOption=RAW', {range: plage(onglet, 'A1'), majorDimension: 'ROWS', values: valeurs});
      if (!w.ok) return {ok: false, erreur: erreurLisible(w.statut, w.json)};
      return {ok: true, lignes: valeurs.length, cree: i.onglets.indexOf(onglet) < 0};
    });
  }
  /* Envoi groupé par Gmail : chacun en copie cachée, par paquets de 50, copie à Sarah */
  function envoyerMail(o) {
    return sur(async () => {
      await charger();
      if (!etat.mail) return {ok: false, erreur: 'Gmail n’est pas relié : reliez le compte Google en cochant « Envoyer des mails ».'};
      o = o || {};
      const dest = Array.isArray(o.destinataires) ? o.destinataires.map((m) => String(m || '').trim().toLowerCase()) : [];
      const bons = dest.filter((m, i) => mailOk(m) && dest.indexOf(m) === i);
      if (!bons.length) return {ok: false, erreur: 'Aucune adresse mail valable.'};
      if (bons.length > MAX_DEST) return {ok: false, erreur: 'Trop de destinataires d’un coup (' + MAX_DEST + ' au plus).'};
      const sujet = String(o.sujet || '').trim().slice(0, 200), texte = String(o.texte || '').slice(0, 20000);
      if (!sujet) return {ok: false, erreur: 'Écrivez un objet.'};
      if (!texte.trim()) return {ok: false, erreur: 'Écrivez le message.'};
      const pieces = Array.isArray(o.pieces) ? o.pieces.slice(0, 3) : [];
      for (const p of pieces) { const e = pieceValide(p); if (e) return {ok: false, erreur: e}; }
      let envoyes = 0; const fils = [];
      for (let i = 0; i < bons.length; i += PAR_MAIL) {
        const paquet = bons.slice(i, i + PAR_MAIL);
        const raw = Buffer.from(mime({a: etat.compte && mailOk(etat.compte) ? etat.compte : '', bcc: paquet, sujet, texte, pieces}), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        const r = await appel('POST', G.gmail, {raw});
        if (r.ok && r.json && typeof r.json.threadId === 'string') fils.push(r.json.threadId);
        if (!r.ok) return {ok: envoyes > 0, envoyes, fils, erreur: 'Envoi arrêté après ' + envoyes + ' adresse(s) : ' + (r.statut === 403 ? 'Gmail a refusé (droit d’envoi non accordé ou limite du jour atteinte).' : erreurLisible(r.statut, r.json))};
        envoyes += paquet.length;
      }
      return {ok: true, envoyes, ignores: dest.length - bons.length, fils};
    });
  }
  /* Fichier déposé dans le Google Drive de Sarah, lien « lecture pour qui a le lien » */
  function deposerFichier(o) {
    return sur(async () => {
      await charger();
      if (!etat.drive) return {ok: false, erreur: 'Google Drive n’est pas relié : reliez le compte Google en cochant « Partager des fichiers ».'};
      const e = pieceValide(o); if (e) return {ok: false, erreur: e};
      const ext = /\.([a-z0-9]+)$/i.exec(o.nom)[1].toLowerCase(), fr = 'carnet' + crypto.randomBytes(6).toString('hex');
      const corps = '--' + fr + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify({name: o.nom, mimeType: TYPES_PJ[ext]}) + '\r\n--' + fr + '\r\nContent-Type: ' + TYPES_PJ[ext] + '\r\nContent-Transfer-Encoding: base64\r\n\r\n' + o.base64 + '\r\n--' + fr + '--';
      const t = await jeton();
      let r;
      try { r = await fetchF(G.televerser, {method: 'POST', headers: {Authorization: 'Bearer ' + t, 'Content-Type': 'multipart/related; boundary=' + fr}, body: corps}); } catch (x) { throw new Error('Pas de connexion à Google (' + x.message + ').'); }
      const txt = await r.text(); let j = {}; try { j = JSON.parse(txt); } catch (x) { j = {}; }
      if (!r.ok || !j.id) return {ok: false, erreur: erreurLisible(r.status, j)};
      const p = await appel('POST', G.fichiers + encodeURIComponent(j.id) + '/permissions', {role: 'reader', type: 'anyone'});
      if (!p.ok) return {ok: false, erreur: 'Fichier déposé mais pas partagé : ' + erreurLisible(p.statut, p.json)};
      return {ok: true, lien: j.webViewLink || ('https://drive.google.com/file/d/' + j.id + '/view'), id: j.id};
    });
  }
  /* 1.23 : vidéo de la vidéothèque déposée sur Drive (envoi « reprenable », lien « lecture pour qui a le lien ») */
  const TYPES_VIDEO = {mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm'};
  function deposerVideo(o) {
    return sur(async () => {
      await charger();
      if (!etat.drive) return {ok: false, erreur: 'Google Drive n’est pas relié : reliez le compte Google en cochant « Partager des fichiers ».'};
      if (!deps.cheminVideo || !deps.lireFichier) return {ok: false, erreur: 'Vidéothèque indisponible'};
      let f; try { f = deps.cheminVideo(o && o.fichier); } catch (e) { return {ok: false, erreur: e.message}; }
      const ext = /\.([a-z0-9]+)$/i.exec(f)[1].toLowerCase(), type = TYPES_VIDEO[ext];
      const nom = String((o && o.nom) || 'Vidéo').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 80) + '.' + ext;
      let corps; try { corps = await deps.lireFichier(f); } catch (e) { return {ok: false, erreur: 'Vidéo introuvable sur l’ordinateur'}; }
      const t = await jeton();
      let r1;
      try { r1 = await fetchF(G.televerserGros, {method: 'POST', headers: {Authorization: 'Bearer ' + t, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': type, 'X-Upload-Content-Length': String(corps.length)}, body: JSON.stringify({name: nom, mimeType: type})}); } catch (x) { throw new Error('Pas de connexion à Google (' + x.message + ').'); }
      const loc = r1.headers && r1.headers.get ? r1.headers.get('location') : '';
      if (!r1.ok || !/^https:\/\/www\.googleapis\.com\/upload\/drive\/v3\/files\?/.test(loc || '')) { let j1 = {}; try { j1 = JSON.parse(await r1.text()); } catch (x) { j1 = {}; } return {ok: false, erreur: erreurLisible(r1.status, j1)}; }
      let r2; try { r2 = await fetchF(loc, {method: 'PUT', headers: {'Content-Type': type}, body: corps}); } catch (x) { throw new Error('Envoi interrompu (' + x.message + ') : réessayez.'); }
      const txt = await r2.text(); let j = {}; try { j = JSON.parse(txt); } catch (x) { j = {}; }
      if (!r2.ok || !j.id) return {ok: false, erreur: erreurLisible(r2.status, j)};
      const p = await appel('POST', G.fichiers + encodeURIComponent(j.id) + '/permissions', {role: 'reader', type: 'anyone'});
      if (!p.ok) return {ok: false, erreur: 'Vidéo déposée mais pas partagée : ' + erreurLisible(p.statut, p.json)};
      return {ok: true, lien: j.webViewLink || ('https://drive.google.com/file/d/' + j.id + '/view'), id: j.id};
    });
  }
  /* 8. Réponses aux mails envoyés : en-têtes seulement (expéditeur, date), jamais le contenu */
  function reponsesMail(o) {
    return sur(async () => {
      await charger();
      if (!etat.reponses) return {ok: false, erreur: 'Le repérage des réponses n’est pas autorisé : reliez le compte Google en le cochant.'};
      const fils = (o && Array.isArray(o.fils) ? o.fils : []).filter((f, i, t) => typeof f === 'string' && /^[0-9a-f]{6,40}$/i.test(f) && t.indexOf(f) === i).slice(0, 100);
      const moi = String(etat.compte || '').toLowerCase(), out = [];
      for (const f of fils) {
        const r = await appel('GET', G.fils + f + '?format=metadata&metadataHeaders=From&metadataHeaders=Date');
        if (r.statut === 404) continue;
        if (!r.ok) return {ok: false, erreur: erreurLisible(r.statut, r.json)};
        (r.json.messages || []).forEach((m) => {
          const h = {}; ((m.payload && m.payload.headers) || []).forEach((x) => { h[String(x.name).toLowerCase()] = String(x.value || ''); });
          const de = ((/<([^>]+)>/.exec(h.from) || [])[1] || h.from || '').trim().toLowerCase();
          if (!de || de === moi || !mailOk(de)) return;
          const t = +m.internalDate ? new Date(+m.internalDate).toISOString() : (Date.parse(h.date) ? new Date(Date.parse(h.date)).toISOString() : '');
          out.push({fil: f, de, date: t});
        });
      }
      return {ok: true, reponses: out};
    });
  }
  /* 1.18 : Google Analytics (lecture seule) — propriétés du compte, puis rapports fixés (chiffres agrégés seulement) */
  const erreurGA = (statut, json) => statut === 403 ? 'Google refuse l’accès à Google Analytics : vérifiez que ce compte voit bien la propriété du site et que les API « Google Analytics Admin » et « Google Analytics Data » sont activées dans le projet Google Cloud.' : erreurLisible(statut, json);
  function gaProprietes() {
    return sur(async () => {
      await charger();
      if (!etat.analytics) return {ok: false, erreur: 'Google Analytics n’est pas autorisé : reliez le compte Google en cochant Google Analytics.'};
      const r = await appel('GET', G.gaComptes);
      if (!r.ok) return {ok: false, erreur: erreurGA(r.statut, r.json)};
      const l = [];
      (r.json.accountSummaries || []).forEach((a) => (a.propertySummaries || []).forEach((p) => { if (/^properties\/\d{1,15}$/.test(String(p.property))) l.push({id: p.property, nom: String(p.displayName || p.property).slice(0, 120), compte: String(a.displayName || '').slice(0, 120)}); }));
      return {ok: true, proprietes: l.slice(0, 100)};
    });
  }
  const dateGA = (x) => { if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false; const t = new Date(x + 'T00:00:00Z'); return !isNaN(t) && t.toISOString().slice(0, 10) === x; };
  function gaRapport(o) {
    return sur(async () => {
      await charger();
      if (!etat.analytics) return {ok: false, erreur: 'Google Analytics n’est pas autorisé.'};
      o = o || {};
      const prop = String(o.propriete || ''), type = String(o.type || ''), R = RAPPORTS_GA[type];
      if (!/^properties\/\d{1,15}$/.test(prop)) return {ok: false, erreur: 'Propriété Google Analytics incorrecte.'};
      if (!R) return {ok: false, erreur: 'Rapport inconnu.'};
      if (!dateGA(o.du) || !dateGA(o.au) || o.du > o.au) return {ok: false, erreur: 'Période incorrecte.'};
      const corps = {dateRanges: [{startDate: o.du, endDate: o.au}], dimensions: R.dimensions.map((n) => ({name: n})), metrics: R.mesures.map((n) => ({name: n})), limit: type === 'jours' ? 400 : 50,
        orderBys: type === 'jours' ? [{dimension: {dimensionName: 'date'}}] : [{metric: {metricName: R.mesures[0]}, desc: true}]};
      const r = await appel('POST', G.gaDonnees + prop + ':runReport', corps);
      if (!r.ok) return {ok: false, erreur: erreurGA(r.statut, r.json)};
      const lignes = (r.json.rows || []).slice(0, 400).map((x) => ({d: (x.dimensionValues || []).map((v) => String(v.value || '').slice(0, 200)), m: (x.metricValues || []).map((v) => { const n = +v.value; return isFinite(n) && n >= 0 ? n : 0; })}));
      return {ok: true, type, dimensions: R.dimensions, mesures: R.mesures, lignes};
    });
  }
  return {identifiants, statut, connecter, annulerConnexion, deconnecter, effacer, infos, lire, ecrirePlaces, envoyerMail, deposerFichier, deposerVideo, reponsesMail, gaProprietes, gaRapport, _etat: () => etat};
}

/* Branchement dans l'application Electron */
function installer({app, ipcMain, shell, safeStorage, net, cheminVideo}) {
  const fs = require('node:fs/promises');
  const fichier = () => path.join(app.getPath('userData'), 'gsheet-liaison.bin');
  let fetchF = (u, o) => net.fetch(u, o);
  let ouvrir = (u) => shell.openExternal(u);
  if (process.env.CARNET_GSHEET_FAUX) {
    const faux = require(path.join(__dirname, 'tests', 'gsheet-faux.js')).creer({claireRepond: true});
    fetchF = faux.fetch; ouvrir = faux.ouvrir;
    if (process.platform === 'linux' && !safeStorage.isEncryptionAvailable() && safeStorage.setUsePlainTextEncryption) safeStorage.setUsePlainTextEncryption(true);
  }
  const lireChiffre = async (f) => { try { const b = await fs.readFile(f); return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(b) : ''; } catch (e) { return ''; } };
  const GS = creer({
    fetch: fetchF, ouvrir, cheminVideo, lireFichier: (f) => fs.readFile(f),
    lire: () => lireChiffre(fichier()),
    ecrire: async (t) => {
      if (!safeStorage.isEncryptionAvailable()) throw new Error('Chiffrement indisponible sur cet ordinateur : la liaison ne peut pas être enregistrée.');
      await fs.writeFile(fichier(), safeStorage.encryptString(String(t)));
    },
    /* Les identifiants d'application déjà saisis pour l'agenda Google peuvent resservir (jamais envoyés à la page) */
    identifiantsAgenda: async () => { const t = await lireChiffre(path.join(app.getPath('userData'), 'agenda-liaison.bin')); try { const j = JSON.parse(t || '{}'); return (j.identifiants && j.identifiants.google) || null; } catch (e) { return null; } }
  });
  const sur = (fn) => async (_e, o) => { try { return await fn(o); } catch (e) { return {ok: false, erreur: e.message}; } };
  ipcMain.handle('carnet:gsStatut', sur(() => GS.statut()));
  ipcMain.handle('carnet:gsIdentifiants', sur((o) => GS.identifiants(o)));
  ipcMain.handle('carnet:gsConnecter', sur((o) => GS.connecter(o)));
  ipcMain.handle('carnet:gsAnnuler', sur(() => GS.annulerConnexion()));
  ipcMain.handle('carnet:gsDeconnecter', sur(() => GS.deconnecter()));
  ipcMain.handle('carnet:gsEffacer', sur(() => GS.effacer()));
  ipcMain.handle('carnet:gsInfos', sur((o) => GS.infos(o)));
  ipcMain.handle('carnet:gsLire', sur((o) => GS.lire(o)));
  ipcMain.handle('carnet:gsEcrirePlaces', sur((o) => GS.ecrirePlaces(o)));
  ipcMain.handle('carnet:gsEnvoyerMail', sur((o) => GS.envoyerMail(o)));
  ipcMain.handle('carnet:gsDeposer', sur((o) => GS.deposerFichier(o)));
  ipcMain.handle('carnet:gsDeposerVideo', sur((o) => GS.deposerVideo(o)));
  ipcMain.handle('carnet:gsReponsesMail', sur((o) => GS.reponsesMail(o)));
  ipcMain.handle('carnet:gsGaProprietes', sur(() => GS.gaProprietes()));
  ipcMain.handle('carnet:gsGaRapport', sur((o) => GS.gaRapport(o)));
  return GS;
}

module.exports = {creer, installer, erreurLisible, G};
