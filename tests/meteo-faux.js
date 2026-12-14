/* Faux services (communes et Open-Meteo) pour les essais de la météo */
'use strict';
const E = {appels: [], panne: false};
function rep(statut, corps) { const t = typeof corps === 'string' ? corps : JSON.stringify(corps); return {ok: statut >= 200 && statut < 300, status: statut, text: async () => t}; }
async function fetch(url) {
  E.appels.push(url);
  if (E.panne) throw new Error('réseau');
  const u = new URL(url);
  if (u.hostname === 'geo.api.gouv.fr' && u.pathname === '/communes') {
    const nom = (u.searchParams.get('nom') || '').toLowerCase();
    if (nom.startsWith('séderon') || nom.startsWith('sederon')) return rep(200, [{nom: 'Séderon', code: '26340', codesPostaux: ['26560'], centre: {type: 'Point', coordinates: [5.537, 44.206]}}]);
    if (nom === 'casse') return rep(200, '<html>');
    return rep(200, []);
  }
  if (u.hostname === 'api.open-meteo.com' && u.pathname === '/v1/forecast') {
    if (!u.searchParams.get('hourly') || u.searchParams.get('timezone') !== 'Europe/Paris') return rep(400, {error: true});
    const j = +u.searchParams.get('forecast_days'), time = [], p = [], v = [], t = [];
    for (let k = 0; k < j * 24; k++) { const dt = new Date(Date.UTC(2027, 4, 10) + k * 3600000); time.push(dt.toISOString().slice(0, 16)); p.push(k % 24 === 19 ? 80 : 10); v.push(k % 24 === 12 ? 55 : 8); t.push(15 + (k % 24) / 4); }
    return rep(200, {hourly: {time, precipitation_probability: p, wind_speed_10m: v, temperature_2m: t}});
  }
  return rep(404, {});
}
module.exports = {fetch, etat: E};
