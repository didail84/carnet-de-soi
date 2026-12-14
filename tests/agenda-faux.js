'use strict';
/*
 * Faux Google Agenda et faux Outlook, en mémoire, pour les essais automatiques de la liaison d'agenda.
 * Jamais utilisé par l'application livrée (seulement si la variable CARNET_AGENDA_FAUX est définie).
 * Il vérifie ce que les vrais services exigent : PKCE (S256), state, jeton d'accès, formats des rendez-vous.
 */
const crypto = require('node:crypto');
const http = require('node:http');

const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function creer(opts) {
  opts = opts || {};
  const E = {
    defis: {}, acces: new Set(), rafraichir: new Set(), calendriers: {}, evenements: {}, compteur: 0, appels: [], pannes: [],
    occupes: opts.occupes || [{start: '2026-12-15T13:00:00Z', end: '2026-12-15T14:30:00Z'}],
    refuser: !!opts.refuser
  };
  const rep = (statut, corps) => ({ok: statut >= 200 && statut < 300, status: statut, text: async () => (corps === undefined ? '' : typeof corps === 'string' ? corps : JSON.stringify(corps))});
  const nouvelId = (p) => p + (++E.compteur);

  async function ouvrir(url) {
    const u = new URL(url);
    const redir = u.searchParams.get('redirect_uri'), state = u.searchParams.get('state'), defi = u.searchParams.get('code_challenge');
    E.appels.push('ouvrir ' + u.hostname);
    if (!redir || !state || !defi || u.searchParams.get('code_challenge_method') !== 'S256') throw new Error('faux : demande incomplète');
    const code = 'code-' + crypto.randomBytes(6).toString('hex');
    E.defis[code] = {defi, redir, client: u.searchParams.get('client_id'), hote: u.hostname};
    const cible = new URL(redir.replace('//localhost:', '//127.0.0.1:'));
    if (E.refuser) cible.searchParams.set('error', 'access_denied'); else cible.searchParams.set('code', code);
    cible.searchParams.set('state', state);
    setTimeout(() => { http.get(cible.toString(), (r) => { r.resume(); }).on('error', () => {}); }, 20);
  }

  function jetons(hote, champs) {
    if (champs.grant_type === 'authorization_code') {
      const x = E.defis[champs.code];
      if (!x) return rep(400, {error: 'invalid_grant'});
      if (b64url(crypto.createHash('sha256').update(champs.code_verifier || '').digest()) !== x.defi) return rep(400, {error: 'invalid_grant', error_description: 'PKCE'});
      if (champs.redirect_uri !== x.redir) return rep(400, {error: 'redirect_uri_mismatch'});
      if (hote === 'oauth2.googleapis.com' && !champs.client_secret) return rep(400, {error: 'invalid_client'});
      delete E.defis[champs.code];
    } else if (champs.grant_type === 'refresh_token') {
      if (!E.rafraichir.has(champs.refresh_token)) return rep(400, {error: 'invalid_grant'});
    } else return rep(400, {error: 'unsupported_grant_type'});
    const a = 'acces-' + crypto.randomBytes(4).toString('hex'), r = champs.refresh_token || 'rafr-' + crypto.randomBytes(4).toString('hex');
    E.acces.add(a); E.rafraichir.add(r);
    const corps = {access_token: a, refresh_token: champs.grant_type === 'authorization_code' ? r : undefined, expires_in: 3600, token_type: 'Bearer'};
    if (hote === 'oauth2.googleapis.com' && champs.grant_type === 'authorization_code') corps.id_token = 'x.' + b64url(JSON.stringify({email: 'sarah.exemple@gmail.com'})) + '.y';
    return rep(200, corps);
  }

  async function fetchF(url, o) {
    o = o || {};
    const u = new URL(url), m = (o.method || 'GET').toUpperCase();
    E.appels.push(m + ' ' + u.hostname + u.pathname);
    if (E.pannes.length) { const p = E.pannes.shift(); return rep(p, {error: {message: 'panne simulée'}}); }
    if (u.hostname === 'oauth2.googleapis.com' && u.pathname === '/revoke') return rep(200, {});
    if ((u.hostname === 'oauth2.googleapis.com' && u.pathname === '/token') || (u.hostname === 'login.microsoftonline.com' && /\/token$/.test(u.pathname))) {
      return jetons(u.hostname, Object.fromEntries(new URLSearchParams(String(o.body || ''))));
    }
    const auth = (o.headers && o.headers.Authorization) || '';
    if (!E.acces.has(auth.replace(/^Bearer /, ''))) return rep(401, {error: {message: 'jeton invalide'}});
    const corps = o.body ? JSON.parse(o.body) : null;
    let p = decodeURIComponent(u.pathname);
    if (u.hostname === 'www.googleapis.com') {
      p = p.replace('/calendar/v3', '');
      if (p === '/calendars' && m === 'POST') { if (!corps.summary) return rep(400, {}); const id = nouvelId('cal') + '@group.calendar.google.com'; E.calendriers[id] = {summary: corps.summary}; return rep(200, {id, summary: corps.summary}); }
      if (p === '/freeBusy' && m === 'POST') return rep(200, {calendars: {primary: {busy: E.occupes}}});
      let x = /^\/calendars\/([^/]+)$/.exec(p);
      if (x && m === 'GET') return E.calendriers[x[1]] ? rep(200, {id: x[1]}) : rep(404, {error: {message: 'Not Found'}});
      x = /^\/calendars\/([^/]+)\/events(?:\/([^/]+))?$/.exec(p);
      if (x) {
        if (!E.calendriers[x[1]]) return rep(404, {error: {message: 'Not Found'}});
        /* 1.24 : visio Meet (conferenceDataVersion=1 obligatoire, lien donné au 2e coup d'œil si E.meetLent) */
        const visio = (id) => {
          const ev = E.evenements[id], cd = ev.conferenceData;
          if (!cd || !cd.createRequest) return {id};
          if (!cd.createRequest.requestId || !cd.createRequest.conferenceSolutionKey || cd.createRequest.conferenceSolutionKey.type !== 'hangoutsMeet') return {id, conferenceData: {createRequest: {status: {statusCode: 'failure'}}}};
          if (E.meetRefus) return {id, conferenceData: {createRequest: {status: {statusCode: 'failure'}}}};
          ev.vu = (ev.vu || 0) + 1;
          if (E.meetLent && ev.vu < 2) return {id, conferenceData: {createRequest: {status: {statusCode: 'pending'}}}};
          ev.meet = ev.meet || ('https://meet.google.com/abc-' + id.slice(-4).toLowerCase().replace(/[^a-z0-9]/g, 'x') + '-xyz');
          return {id, hangoutLink: ev.meet, conferenceData: {conferenceId: 'abc-xyz', entryPoints: [{entryPointType: 'video', uri: ev.meet}], createRequest: {status: {statusCode: 'success'}}}};
        };
        if (corps && corps.conferenceData && u.searchParams.get('conferenceDataVersion') !== '1') return rep(400, {error: {message: 'conferenceDataVersion manquant'}});
        if (m === 'POST' && !x[2]) {
          if (!corps.summary || !corps.start || !corps.end || !(corps.start.date || (corps.start.dateTime && corps.start.timeZone))) return rep(400, {error: {message: 'format'}});
          const id = nouvelId('ev'); E.evenements[id] = Object.assign({cal: x[1]}, corps); return rep(200, visio(id));
        }
        if (m === 'PATCH' && x[2]) { if (!E.evenements[x[2]]) return rep(404, {}); Object.assign(E.evenements[x[2]], corps); return rep(200, visio(x[2])); }
        if (m === 'GET' && x[2]) { if (!E.evenements[x[2]]) return rep(404, {}); return rep(200, visio(x[2])); }
        if (m === 'GET' && !x[2]) { if (!u.searchParams.get('timeMin') || !u.searchParams.get('timeMax')) return rep(400, {}); return rep(200, {items: Object.keys(E.evenements).filter((k) => E.evenements[k].cal === x[1]).map((k) => ({id: k, extendedProperties: E.evenements[k].extendedProperties}))}); }
        if (m === 'PUT' && x[2]) { if (!E.evenements[x[2]]) return rep(404, {}); E.evenements[x[2]] = Object.assign({cal: x[1]}, corps); return rep(200, {id: x[2]}); }
        if (m === 'DELETE' && x[2]) { if (!E.evenements[x[2]]) return rep(410, {}); delete E.evenements[x[2]]; return rep(204); }
      }
      return rep(404, {error: {message: 'faux : inconnu ' + m + ' ' + p}});
    }
    if (u.hostname === 'graph.microsoft.com') {
      p = p.replace('/v1.0', '');
      if (p === '/me' && m === 'GET') return rep(200, {mail: 'sarah.exemple@outlook.fr'});
      if (p === '/me/calendars' && m === 'POST') { const id = nouvelId('AAMk'); E.calendriers[id] = {name: corps.name}; return rep(201, {id, name: corps.name}); }
      let x = /^\/me\/calendars\/([^/]+)$/.exec(p);
      if (x && m === 'GET') return E.calendriers[x[1]] ? rep(200, {id: x[1]}) : rep(404, {error: {message: 'ErrorItemNotFound'}});
      x = /^\/me\/calendars\/([^/]+)\/events$/.exec(p);
      if (x && m === 'POST') {
        if (!E.calendriers[x[1]]) return rep(404, {});
        if (!corps.subject || !corps.start || corps.start.timeZone !== 'Romance Standard Time') return rep(400, {error: {message: 'format'}});
        const id = nouvelId('ev'); E.evenements[id] = Object.assign({cal: x[1]}, corps); return rep(201, {id});
      }
      x = /^\/me\/calendars\/([^/]+)\/calendarView$/.exec(p);
      if (x && m === 'GET') {
        if (!E.calendriers[x[1]]) return rep(404, {});
        if (!/singleValueExtendedProperties\(\$filter=id eq 'String \{66f5a359/.test(u.searchParams.get('$expand') || '')) return rep(400, {});
        return rep(200, {value: Object.keys(E.evenements).filter((k) => E.evenements[k].cal === x[1]).map((k) => ({id: k, singleValueExtendedProperties: E.evenements[k].singleValueExtendedProperties || []}))});
      }
      x = /^\/me\/events\/([^/]+)$/.exec(p);
      if (x && m === 'PATCH') { if (!E.evenements[x[1]]) return rep(404, {}); Object.assign(E.evenements[x[1]], corps); return rep(200, {id: x[1]}); }
      if (x && m === 'DELETE') { if (!E.evenements[x[1]]) return rep(404, {}); delete E.evenements[x[1]]; return rep(204); }
      if (p === '/me/calendarView' && m === 'GET') {
        const pref = (o.headers && o.headers.Prefer) || '';
        return rep(200, {value: [{start: {dateTime: '2026-12-15T14:00:00.0000000', timeZone: /Europe\/Paris/.test(pref) ? 'Europe/Paris' : 'UTC'}, end: {dateTime: '2026-12-15T15:30:00.0000000', timeZone: /Europe\/Paris/.test(pref) ? 'Europe/Paris' : 'UTC'}, showAs: 'busy', isCancelled: false, categories: []},
          {start: {dateTime: '2026-12-16T09:00:00.0000000', timeZone: 'Europe/Paris'}, end: {dateTime: '2026-12-16T10:00:00.0000000', timeZone: 'Europe/Paris'}, showAs: 'free', isCancelled: false, categories: []}]});
      }
      return rep(404, {error: {message: 'faux : inconnu ' + m + ' ' + p}});
    }
    return rep(404, {});
  }
  return {fetch: fetchF, ouvrir, etat: E};
}
module.exports = {creer};
