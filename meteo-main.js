/*
 * Un chemin vers Soi — 1.25.0 : météo des cours en plein air (partie « main »)
 *  - position d'une commune : geo.api.gouv.fr (nom de commune → centre) ;
 *  - prévisions heure par heure sur 1 à 14 jours : Open-Meteo (gratuit, sans clé, usage non commercial).
 * Seules ces deux adresses, avec des paramètres vérifiés ici, peuvent être demandées. Seule la position du lieu est envoyée.
 * Mode essai : CARNET_METEO_FAUX=1 répond avec tests/meteo-faux.js.
 */
'use strict';
const GEO = 'https://geo.api.gouv.fr/communes';
const METEO = 'https://api.open-meteo.com/v1/forecast';

function creer(dep) {
  const faux = process.env.CARNET_METEO_FAUX ? require('./tests/meteo-faux.js') : null;
  const fetcher = dep.fetch || (faux ? faux.fetch : (u, o) => dep.net.fetch(u, o));
  async function demander(url, nom) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 20000) : null;
    try {
      const r = await fetcher(url, {method: 'GET', headers: {Accept: 'application/json'}, signal: ctrl ? ctrl.signal : undefined});
      const texte = await r.text();
      if (!r.ok) return {ok: false, statut: r.status, erreur: r.status === 429 ? nom + ' est très demandé : réessayez plus tard.' : nom + ' a répondu une erreur (' + r.status + ').'};
      if (texte.length > 3000000) return {ok: false, erreur: 'Réponse trop grosse de ' + nom + '.'};
      try { return {ok: true, json: JSON.parse(texte)}; } catch (e) { return {ok: false, erreur: 'Réponse illisible de ' + nom + '.'}; }
    } catch (e) { return {ok: false, statut: 0, erreur: 'Pas de connexion à ' + nom + ' : vérifiez Internet.'}; } finally { if (t) clearTimeout(t); }
  }
  async function position(nom) {
    nom = String(nom || '').trim();
    if (nom.length < 2 || nom.length > 80 || !/^[\p{L}0-9' -]+$/u.test(nom)) return {ok: false, erreur: 'Nom de commune incorrect.'};
    const r = await demander(GEO + '?nom=' + encodeURIComponent(nom) + '&fields=nom,code,codesPostaux,centre&boost=population&limit=6', 'Le service des communes');
    if (!r.ok) return r;
    const l = (Array.isArray(r.json) ? r.json : []).filter((c) => c && c.centre && Array.isArray(c.centre.coordinates) && c.centre.coordinates.length === 2)
      .map((c) => ({nom: String(c.nom).slice(0, 80), code: String(c.code || '').slice(0, 5), cp: Array.isArray(c.codesPostaux) ? String(c.codesPostaux[0] || '') : '', lat: +c.centre.coordinates[1], lon: +c.centre.coordinates[0]}))
      .filter((c) => isFinite(c.lat) && isFinite(c.lon));
    return {ok: true, communes: l};
  }
  async function previsions(o) {
    o = o || {};
    const lat = +o.lat, lon = +o.lon, jours = o.jours == null ? 7 : Math.round(+o.jours);
    if (!isFinite(lat) || !isFinite(lon) || lat < 41 || lat > 51.5 || lon < -5.5 || lon > 10) return {ok: false, erreur: 'Position hors de France.'};
    if (!(jours >= 1 && jours <= 14)) return {ok: false, erreur: 'Nombre de jours impossible.'};
    const url = METEO + '?latitude=' + lat.toFixed(4) + '&longitude=' + lon.toFixed(4) + '&hourly=temperature_2m,precipitation_probability,wind_speed_10m&wind_speed_unit=kmh&timezone=Europe%2FParis&forecast_days=' + jours;
    const r = await demander(url, 'Le service météo');
    if (!r.ok) return r;
    const h = r.json && r.json.hourly;
    if (!h || !Array.isArray(h.time)) return {ok: false, erreur: 'Prévisions absentes.'};
    const n = Math.min(h.time.length, 24 * 14);
    const nb = (l, i) => { const v = Array.isArray(l) ? l[i] : null; return v == null || !isFinite(+v) ? null : +v; };
    const heures = [], pluie = [], vent = [], temp = [];
    for (let i = 0; i < n; i++) { if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(h.time[i])) continue; heures.push(h.time[i]); pluie.push(nb(h.precipitation_probability, i)); vent.push(nb(h.wind_speed_10m, i)); temp.push(nb(h.temperature_2m, i)); }
    return {ok: true, meteo: {heures, pluie, vent, temp, source: 'Open-Meteo', le: new Date().toISOString()}};
  }
  return {position, previsions};
}
function installer(dep) {
  const M = creer(dep);
  const sur = (f) => async (_e, x) => { try { return await f(x); } catch (e) { return {ok: false, erreur: 'Erreur : ' + String(e && e.message || e).slice(0, 120)}; } };
  dep.ipcMain.handle('carnet:meteoPosition', sur((n) => M.position(n)));
  dep.ipcMain.handle('carnet:meteoPrevisions', sur((o) => M.previsions(o)));
  return M;
}
module.exports = {installer, creer};
