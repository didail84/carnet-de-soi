'use strict';
/*
 * Faux Google Sheets (et sa connexion OAuth), en mémoire, pour les essais automatiques de la 1.13.
 * Jamais utilisé par l'application livrée (seulement si CARNET_GSHEET_FAUX est défini).
 * Il vérifie ce que le vrai service exige : PKCE (S256), state, secret du client, jeton, droits (lecture / écriture).
 */
const crypto = require('node:crypto');
const http = require('node:http');
const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ID = '1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789';
const LECTURE = 'https://www.googleapis.com/auth/spreadsheets.readonly', ECRITURE = 'https://www.googleapis.com/auth/spreadsheets';

function creer(opts) {
  opts = opts || {};
  const E = {
    defis: {}, acces: {}, rafraichir: {}, appels: [], mails: [], drive: {}, fils: {}, pannes: [], refuser: !!opts.refuser, limiterLecture: !!opts.limiterLecture,
    feuilles: {[ID]: {titre: 'Inscriptions yoga', onglets: {
      'Réponses au formulaire 1': [['Horodateur', 'Nom et prénom', 'Adresse e-mail', 'Téléphone', 'Séance choisie'],
        ['10/12/2026 20:14:00', 'Claire Fictive', 'claire@exemple.fr', '', 'Lundi 14/12 18h30 Hatha doux'],
        ['10/12/2026 21:02:00', 'Nouvelle Élève', '', '06 11 22 33 44', 'Mardi 15/12 10h'],
        ['11/12/2026 07:40:00', 'Marc Exemple', 'marc@exemple.fr', '', 'Jeudi 17/12 18h']],
      'Feuille 2': [['x']]
    }}}
  };
  const rep = (statut, corps, h) => ({ok: statut >= 200 && statut < 300, status: statut, headers: {get: (k) => (h || {})[String(k).toLowerCase()] || null}, text: async () => (corps === undefined ? '' : typeof corps === 'string' ? corps : JSON.stringify(corps))});

  async function ouvrir(url) {
    const u = new URL(url);
    const redir = u.searchParams.get('redirect_uri'), state = u.searchParams.get('state'), defi = u.searchParams.get('code_challenge');
    E.appels.push('ouvrir ' + u.hostname);
    if (u.hostname !== 'accounts.google.com' || !redir || !state || !defi || u.searchParams.get('code_challenge_method') !== 'S256' || u.searchParams.get('access_type') !== 'offline') throw new Error('faux : demande incomplète');
    const code = 'code-' + crypto.randomBytes(6).toString('hex');
    let portees = u.searchParams.get('scope');
    if (E.limiterLecture) portees = portees.replace(ECRITURE, LECTURE);
    E.defis[code] = {defi, redir, client: u.searchParams.get('client_id'), portees};
    const cible = new URL(redir);
    if (E.refuser) cible.searchParams.set('error', 'access_denied'); else cible.searchParams.set('code', code);
    cible.searchParams.set('state', state);
    setTimeout(() => { http.get(cible.toString(), (r) => { r.resume(); }).on('error', () => {}); }, 20);
  }
  function jetons(champs) {
    let portees;
    if (!champs.client_secret) return rep(400, {error: 'invalid_client'});
    if (champs.grant_type === 'authorization_code') {
      const x = E.defis[champs.code];
      if (!x) return rep(400, {error: 'invalid_grant'});
      if (b64url(crypto.createHash('sha256').update(champs.code_verifier || '').digest()) !== x.defi) return rep(400, {error: 'invalid_grant', error_description: 'PKCE'});
      if (champs.redirect_uri !== x.redir) return rep(400, {error: 'redirect_uri_mismatch'});
      delete E.defis[champs.code]; portees = x.portees;
    } else if (champs.grant_type === 'refresh_token') {
      portees = E.rafraichir[champs.refresh_token]; if (!portees) return rep(400, {error: 'invalid_grant'});
    } else return rep(400, {error: 'unsupported_grant_type'});
    const a = 'acces-' + crypto.randomBytes(4).toString('hex'), r = champs.refresh_token || 'rafr-' + crypto.randomBytes(4).toString('hex');
    E.acces[a] = portees; E.rafraichir[r] = portees;
    const corps = {access_token: a, refresh_token: champs.grant_type === 'authorization_code' ? r : undefined, expires_in: 3600, scope: portees, token_type: 'Bearer'};
    if (champs.grant_type === 'authorization_code') corps.id_token = 'x.' + b64url(JSON.stringify({email: 'sarah.exemple@gmail.com'})) + '.y';
    return rep(200, corps);
  }
  function lirePlage(p) {
    const m = /^(?:'((?:[^']|'')+)'!)?([A-Z]+\d+)(?::([A-Z]+\d+))?$/.exec(p);
    return m ? {onglet: m[1] ? m[1].replace(/''/g, "'") : null} : null;
  }
  async function fetchF(url, o) {
    o = o || {};
    const u = new URL(url), m = (o.method || 'GET').toUpperCase();
    E.appels.push(m + ' ' + u.hostname + decodeURIComponent(u.pathname));
    if (E.pannes.length) { const p = E.pannes.shift(); return rep(p, {error: {message: 'panne simulée'}}); }
    if (u.hostname === 'oauth2.googleapis.com' && u.pathname === '/revoke') return rep(200, {});
    if (u.hostname === 'oauth2.googleapis.com' && u.pathname === '/token') return jetons(Object.fromEntries(new URLSearchParams(String(o.body || ''))));
    /* l'adresse d'envoi « reprenable » porte son propre jeton : pas d'en-tête Authorization */
    if (u.hostname === 'www.googleapis.com') {
      if (u.pathname === '/upload/drive/v3/files' && m === 'PUT' && u.searchParams.get('upload_id')) {
        const e = (E.envois || {})[u.searchParams.get('upload_id')]; if (!e) return rep(404, {error: {message: 'upload inconnu'}});
        if (!o.body || o.body.length !== e.taille) return rep(400, {error: {message: 'taille'}});
        const id = 'f' + (Object.keys(E.drive).length + 1); E.drive[id] = {nom: e.nom, type: e.type, public: false, taille: o.body.length};
        return rep(200, {id, name: e.nom, webViewLink: 'https://drive.google.com/file/d/' + id + '/view?usp=drivesdk'});
      }
    }
    if (u.hostname === 'gmail.googleapis.com' || u.hostname === 'www.googleapis.com') {
      const tk = String((o.headers || {}).Authorization || '').replace(/^Bearer /, ''), pr = E.acces[tk];
      if (!pr) return rep(401, {error: {message: 'invalid credentials'}});
      if (u.hostname === 'gmail.googleapis.com' && u.pathname === '/gmail/v1/users/me/messages/send' && m === 'POST') {
        if (pr.split(' ').indexOf('https://www.googleapis.com/auth/gmail.send') < 0) return rep(403, {error: {message: 'Request had insufficient authentication scopes.'}});
        if (E.limiteMails !== undefined && E.mails.length >= E.limiteMails) return rep(429, {error: {message: 'User-rate limit exceeded'}});
        const raw = JSON.parse(o.body).raw; if (!/^[A-Za-z0-9_-]+$/.test(raw)) return rep(400, {error: {message: 'raw invalide'}});
        E.mails.push(Buffer.from(raw.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')); const th = crypto.randomBytes(8).toString('hex'); E.fils[th] = [{from: 'Sarah <sarah.exemple@gmail.com>', t: Date.now()}]; if (opts.claireRepond && /claire@exemple\.fr/i.test(E.mails[E.mails.length - 1].split('\r\n\r\n')[0])) E.fils[th].push({from: 'Claire Fictive <claire@exemple.fr>', t: Date.now() + 3600000}); return rep(200, {id: 'm' + E.mails.length, threadId: th});
      }
      const fm = /^\/gmail\/v1\/users\/me\/threads\/([^/]+)$/.exec(u.pathname);
      if (u.hostname === 'gmail.googleapis.com' && fm && m === 'GET') {
        if (pr.split(' ').indexOf('https://www.googleapis.com/auth/gmail.metadata') < 0) return rep(403, {error: {message: 'insufficient scopes'}});
        if (u.searchParams.get('format') !== 'metadata') return rep(403, {error: {message: 'Metadata scope does not allow format FULL'}});
        const fil = E.fils[fm[1]]; if (!fil) return rep(404, {error: {message: 'Not Found'}});
        return rep(200, {id: fm[1], messages: fil.map((x, i) => ({id: fm[1] + '-' + i, internalDate: String(x.t), payload: {headers: [{name: 'From', value: x.from}, {name: 'Date', value: new Date(x.t).toUTCString()}]}}))});
      }
      if (pr.split(' ').indexOf('https://www.googleapis.com/auth/drive.file') < 0) return rep(403, {error: {message: 'insufficient scopes'}});
      if (u.pathname === '/upload/drive/v3/files' && m === 'POST' && u.searchParams.get('uploadType') === 'multipart') {
        const ct = String((o.headers || {})['Content-Type'] || ''), fr = (/boundary=(.+)$/.exec(ct) || [])[1];
        if (!fr || String(o.body).indexOf('--' + fr) !== 0) return rep(400, {error: {message: 'multipart'}});
        const meta = JSON.parse(String(o.body).split('\r\n\r\n')[1].split('\r\n--')[0]);
        const id = 'f' + (Object.keys(E.drive).length + 1); E.drive[id] = {nom: meta.name, type: meta.mimeType, public: false};
        return rep(200, {id, name: meta.name, webViewLink: 'https://drive.google.com/file/d/' + id + '/view?usp=drivesdk'});
      }
      if (u.pathname === '/upload/drive/v3/files' && m === 'POST' && u.searchParams.get('uploadType') === 'resumable' && !u.searchParams.get('upload_id')) {
        const meta = JSON.parse(o.body); E.envois = E.envois || {}; const uid = 'u' + (Object.keys(E.envois).length + 1);
        E.envois[uid] = {nom: meta.name, type: meta.mimeType, taille: +((o.headers || {})['X-Upload-Content-Length'] || 0)};
        return rep(200, '', {location: 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=' + uid});
      }
      const pm = /^\/drive\/v3\/files\/([^/]+)\/permissions$/.exec(u.pathname);
      if (pm && m === 'POST') { const f = E.drive[pm[1]]; if (!f) return rep(404, {error: {message: 'File not found'}}); const b = JSON.parse(o.body); f.public = b.type === 'anyone' && b.role === 'reader'; return rep(200, {id: 'anyoneWithLink'}); }
      return rep(404, {error: {message: 'chemin inconnu'}});
    }
    if (u.hostname === 'analyticsadmin.googleapis.com' || u.hostname === 'analyticsdata.googleapis.com') {
      const tk = String((o.headers || {}).Authorization || '').replace(/^Bearer /, ''), pr = E.acces[tk];
      if (!pr) return rep(401, {error: {message: 'invalid credentials'}});
      if (pr.split(' ').indexOf('https://www.googleapis.com/auth/analytics.readonly') < 0) return rep(403, {error: {message: 'insufficient scopes'}});
      if (u.hostname === 'analyticsadmin.googleapis.com' && u.pathname === '/v1beta/accountSummaries') return rep(200, {accountSummaries: [{account: 'accounts/1', displayName: 'Un chemin vers Soi', propertySummaries: [{property: 'properties/123456', displayName: 'yoga-therapie-04.fr'}, {property: 'pas-bon', displayName: 'x'}]}]});
      const gm = /^\/v1beta\/(properties\/\d+):runReport$/.exec(u.pathname);
      if (u.hostname === 'analyticsdata.googleapis.com' && gm && m === 'POST') {
        if (gm[1] !== 'properties/123456') return rep(403, {error: {message: 'User does not have sufficient permissions for this property.'}});
        const c = JSON.parse(o.body), dims = c.dimensions.map((x) => x.name), du = c.dateRanges[0].startDate, au = c.dateRanges[0].endDate;
        E.ga = (E.ga || 0) + 1;
        const jours = []; for (let t = Date.parse(du + 'T00:00:00Z'); t <= Date.parse(au + 'T00:00:00Z') && jours.length < 400; t += 86400000) jours.push(new Date(t).toISOString().slice(0, 10));
        let rows;
        if (dims[0] === 'date') rows = jours.map((j, i) => ({dimensionValues: [{value: j.replace(/-/g, '')}], metricValues: [String(10 + (i % 7)), String(25 + (i % 7) * 2), String(12 + (i % 7)), '84.5', String(i % 3)].map((v) => ({value: v}))}));
        else if (dims[0] === 'pagePath') rows = [['/', 'Accueil', 40, 60], ['/stages/', 'Stages et ateliers', 15, 22], ['/tarifs/', 'Tarifs', 9, 11]].map((r) => ({dimensionValues: [{value: r[0]}, {value: r[1]}], metricValues: [{value: String(r[2])}, {value: String(r[3])}]}));
        else if (dims[0] === 'sessionSource') rows = [['google', 'Organic Search', 30, 35], ['l.facebook.com', 'Organic Social', 12, 14], ['(direct)', 'Direct', 8, 9]].map((r) => ({dimensionValues: [{value: r[0]}, {value: r[1]}], metricValues: [{value: String(r[2])}, {value: String(r[3])}]}));
        else rows = ({country: [['France', 50], ['Belgium', 2]], city: [['Manosque', 20], ['Forcalquier', 9]], deviceCategory: [['mobile', 35], ['desktop', 17]]}[dims[0]] || []).map((r) => ({dimensionValues: [{value: r[0]}], metricValues: [{value: String(r[1])}]}));
        return rep(200, {rows, rowCount: rows.length});
      }
      return rep(404, {error: {message: 'chemin inconnu'}});
    }
    if (u.hostname !== 'sheets.googleapis.com') return rep(404, {error: {message: 'hôte inconnu'}});
    const tok = String((o.headers || {}).Authorization || '').replace(/^Bearer /, ''), portees = E.acces[tok];
    if (!portees) return rep(401, {error: {message: 'Request had invalid authentication credentials.'}});
    const chemin = decodeURIComponent(u.pathname).replace(/^\/v4\/spreadsheets\//, '');
    const mm = /^([A-Za-z0-9_-]+)(?::batchUpdate)?(?:\/values\/(.+?))?(:clear)?$/.exec(chemin);
    if (!mm) return rep(404, {error: {message: 'chemin inconnu'}});
    const f = E.feuilles[mm[1]]; if (!f) return rep(404, {error: {message: 'Requested entity was not found.'}});
    const ecrire = m !== 'GET';
    if (ecrire && portees.indexOf(ECRITURE) < 0 && !portees.split(' ').includes(ECRITURE)) return rep(403, {error: {message: 'Request had insufficient authentication scopes.'}});
    if (!ecrire && !portees.split(' ').some((p) => p === LECTURE || p === ECRITURE)) return rep(403, {error: {message: 'insufficient scopes'}});
    if (/:batchUpdate$/.test(chemin)) {
      const corps = JSON.parse(o.body || '{}'); (corps.requests || []).forEach((r) => { if (r.addSheet) f.onglets[r.addSheet.properties.title] = []; });
      return rep(200, {replies: []});
    }
    if (!mm[2]) return rep(200, {properties: {title: f.titre}, sheets: Object.keys(f.onglets).map((t, i) => ({properties: {title: t, sheetId: i, index: i}}))});
    const pl = lirePlage(mm[2]); if (!pl) return rep(400, {error: {message: 'Unable to parse range: ' + mm[2]}});
    const nom = pl.onglet || Object.keys(f.onglets)[0];
    if (!(nom in f.onglets)) return rep(400, {error: {message: 'Unable to parse range: ' + mm[2]}});
    if (mm[3]) { f.onglets[nom] = []; return rep(200, {}); }
    if (m === 'PUT') {
      if (u.searchParams.get('valueInputOption') !== 'RAW') return rep(400, {error: {message: 'valueInputOption'}});
      f.onglets[nom] = JSON.parse(o.body).values; return rep(200, {updatedRows: f.onglets[nom].length});
    }
    if (u.searchParams.get('valueRenderOption') !== 'FORMATTED_VALUE') return rep(400, {error: {message: 'valueRenderOption'}});
    return rep(200, {range: mm[2], majorDimension: 'ROWS', values: f.onglets[nom]});
  }
  return {fetch: fetchF, ouvrir, E, ID};
}
module.exports = {creer, ID};
