'use strict';
/* Faux HelloAsso en mémoire, pour les essais automatiques (jamais dans l'application livrée) */
function creer(opts) {
  opts = opts || {};
  const COMMANDES = opts.commandes || [
    {id: 9001, date: '2026-12-01T10:00:00+01:00', formSlug: 'adhesion-2026-2027', formType: 'Membership', amount: {total: 2000}, payer: {firstName: 'Lucie', lastName: 'Martin', email: 'lucie.martin@exemple.fr'}, items: [{name: 'Adhésion', amount: 2000}], payments: [{id: 1, amount: 2000, state: 'Authorized'}]},
    {id: 9002, date: '2026-12-03T18:30:00+01:00', formSlug: 'seminaire-ete-2027', formType: 'Event', amount: {total: 24500}, payer: {firstName: 'Paul', lastName: 'Durand', email: 'paul.durand@exemple.fr'}, items: [{name: 'Séminaire avec hébergement', amount: 24500}], payments: [{id: 2, amount: 24500, state: 'Authorized'}]},
    {id: 9003, date: '2026-12-04T09:00:00+01:00', formSlug: 'adhesion-2026-2027', formType: 'Membership', amount: {total: 2000}, payer: {firstName: 'Anne', lastName: 'Rey', email: 'anne.rey@exemple.fr'}, items: [{name: 'Adhésion', amount: 2000}], payments: [{id: 3, amount: 2000, state: 'Refunded'}]}
  ];
  const appels = [];
  let checkouts = {}, n = 500;
  const rep = (statut, corps) => ({ok: statut >= 200 && statut < 300, status: statut, text: async () => JSON.stringify(corps)});
  async function fetch(url, o) {
    o = o || {}; appels.push({url, methode: o.method || 'GET'});
    const u = new URL(url);
    if (u.pathname === '/oauth2/token') {
      const p = new URLSearchParams(o.body);
      if (p.get('client_id') === 'mauvais-client' || p.get('client_secret') === 'mauvais-secret') return rep(400, {error: 'invalid_client'});
      return rep(200, {access_token: 'jeton-' + Date.now(), expires_in: 1800, refresh_token: 'r'});
    }
    if (!/^Bearer jeton-/.test((o.headers || {}).Authorization || '')) return rep(401, {message: 'unauthorized'});
    const m = /^\/v5\/organizations\/([^/]+)(\/.*)?$/.exec(u.pathname);
    if (!m) return rep(404, {});
    if (m[1] === 'inconnue') return rep(404, {message: 'not found'});
    const reste = m[2] || '';
    if (!reste) return rep(200, {name: 'Un chemin vers Soi', organizationSlug: m[1]});
    if (reste === '/orders') {
      const page = +u.searchParams.get('pageIndex') || 1, taille = +u.searchParams.get('pageSize') || 20, du = u.searchParams.get('from');
      const l = COMMANDES.filter((c) => !du || c.date.slice(0, 10) >= du.slice(0, 10));
      return rep(200, {data: l.slice((page - 1) * taille, page * taille), pagination: {pageIndex: page, pageSize: taille, totalCount: l.length, totalPages: Math.max(1, Math.ceil(l.length / taille))}});
    }
    if (reste === '/checkout-intents' && o.method === 'POST') {
      if (m[1] === 'non-verifiee') return rep(409, {message: 'Organization not eligible'});
      const c = JSON.parse(o.body); const id = ++n; checkouts[id] = {corps: c, paye: false};
      return rep(200, {id, redirectUrl: 'https://www.helloasso-sandbox.com/associations/' + m[1] + '/checkout/' + id});
    }
    const mc = /^\/checkout-intents\/(\d+)$/.exec(reste);
    if (mc) {
      const c = checkouts[mc[1]]; if (!c) return rep(404, {});
      return rep(200, c.paye ? {id: +mc[1], order: {id: 7000 + +mc[1], date: '2026-12-11T10:00:00', amount: {total: c.corps.totalAmount}, payments: [{state: 'Authorized'}]}} : {id: +mc[1]});
    }
    return rep(404, {});
  }
  return {fetch, appels, payer: (id) => { if (checkouts[id]) checkouts[id].paye = true; }, checkouts: () => checkouts};
}
module.exports = {creer};
