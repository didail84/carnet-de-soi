/*
 * Un chemin vers Soi — 1.19.0 : annuaires publics (partie « main »)
 *  - communes d'un département (geo.api.gouv.fr) : nom, code INSEE, codes postaux, centre ;
 *  - fiche d'une mairie (annuaire de l'administration, service-public.gouv.fr) : adresse, téléphone, e-mail, site, horaires.
 * Seules ces deux adresses, avec des paramètres vérifiés ici, peuvent être demandées. Aucune donnée personnelle n'est envoyée.
 * Mode essai : CARNET_ANNUAIRE_FAUX=1 répond avec tests/annuaire-faux.js.
 */
'use strict';
const GEO = 'https://geo.api.gouv.fr/departements/';
const ANNUAIRE = 'https://api-lannuaire.service-public.gouv.fr/api/explore/v2.1/catalog/datasets/api-lannuaire-administration/records';
const DEP = /^(0[1-9]|[1-8]\d|9[0-5]|2A|2B|97[1-6])$/;
const INSEE = /^(\d{5}|2[AB]\d{3})$/;

function creer(dep) {
  const faux = process.env.CARNET_ANNUAIRE_FAUX ? require('./tests/annuaire-faux.js') : null;
  const fetcher = faux ? faux.fetch : (u, o) => dep.net.fetch(u, o);
  async function demander(url) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 20000) : null;
    try {
      const r = await fetcher(url, {method: 'GET', headers: {Accept: 'application/json'}, signal: ctrl ? ctrl.signal : undefined});
      const texte = await r.text();
      if (!r.ok) return {ok: false, statut: r.status, erreur: r.status === 429 ? 'L’annuaire est très demandé : réessayez dans une minute.' : 'L’annuaire a répondu une erreur (' + r.status + ').'};
      let json; try { json = JSON.parse(texte); } catch (e) { return {ok: false, statut: r.status, erreur: 'Réponse illisible de l’annuaire.'}; }
      return {ok: true, json};
    } catch (e) {
      return {ok: false, statut: 0, erreur: 'Pas de connexion à l’annuaire : vérifiez Internet.'};
    } finally { if (t) clearTimeout(t); }
  }
  async function communes(depCode) {
    depCode = String(depCode || '').toUpperCase();
    if (!DEP.test(depCode)) return {ok: false, erreur: 'Département inconnu : ' + String(depCode).slice(0, 5)};
    const r = await demander(GEO + depCode + '/communes?fields=nom,code,centre,codesPostaux');
    if (!r.ok) return r;
    return {ok: true, communes: Array.isArray(r.json) ? r.json.slice(0, 1000) : []};
  }
  async function mairie(o) {
    o = o || {};
    const insee = String(o.insee || '');
    if (!INSEE.test(insee)) return {ok: false, erreur: 'Code de commune incorrect.'};
    const nom = String(o.nom || '').replace(/["\\]/g, '').slice(0, 80);
    let r = await demander(ANNUAIRE + '?where=' + encodeURIComponent('code_insee_commune="' + insee + '" and pivot like "mairie"') + '&limit=10');
    if (r.ok && !(r.json.results || []).length && nom) r = await demander(ANNUAIRE + '?where=' + encodeURIComponent('nom="Mairie - ' + nom + '"') + '&limit=10');
    if (!r.ok) return r;
    return {ok: true, enregistrements: (r.json.results || []).slice(0, 10)};
  }
  return {communes, mairie};
}

function installer(dep) {
  const A = creer(dep);
  const sur = (f) => async (_e, x) => { try { return await f(x); } catch (e) { return {ok: false, erreur: 'Erreur : ' + String(e && e.message || e).slice(0, 120)}; } };
  dep.ipcMain.handle('carnet:annuaireCommunes', sur((d) => A.communes(d)));
  dep.ipcMain.handle('carnet:annuaireMairie', sur((o) => A.mairie(o)));
  return A;
}
module.exports = {installer, creer};
