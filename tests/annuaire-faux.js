/* Faux annuaires (geo.api.gouv.fr et service-public) pour les essais : CARNET_ANNUAIRE_FAUX=1 */
'use strict';
const journal = [];
const rep = (status, corps) => ({ok: status >= 200 && status < 300, status, text: async () => typeof corps === 'string' ? corps : JSON.stringify(corps)});
const FICHE_SEDERON = {
  nom: 'Mairie - Séderon',
  pivot: JSON.stringify([{type_service_local: 'mairie', code_insee_commune: ['26340']}]),
  adresse: JSON.stringify([{type_adresse: 'Adresse', adresse: 'Place de la Mairie', code_postal: '26560', nom_commune: 'Séderon', longitude: '5.5602', latitude: '44.1945'}]),
  telephone: JSON.stringify([{valeur: '04 75 28 50 00', description: ''}]),
  adresse_courriel: JSON.stringify(['mairie.sederon@exemple.fr']),
  site_internet: JSON.stringify([{valeur: 'https://www.sederon.exemple.fr'}]),
  plage_ouverture: JSON.stringify([{nom_jour_debut: 'Lundi', nom_jour_fin: 'Mardi', valeur_heure_debut_1: '09:00:00', valeur_heure_fin_1: '12:00:00'}, {nom_jour_debut: 'Jeudi', nom_jour_fin: 'Jeudi', valeur_heure_debut_1: '14:00:00', valeur_heure_fin_1: '17:00:00'}])
};
const ANNEXE = {nom: 'Mairie annexe - Séderon', pivot: JSON.stringify([{type_service_local: 'mairie', code_insee_commune: ['26340']}]), adresse: '[]', adresse_courriel: '["annexe@exemple.fr"]'};
async function fetch(url) {
  journal.push(url);
  const u = new URL(url);
  if (u.hostname === 'geo.api.gouv.fr') {
    if (/\/departements\/13\/communes$/.test(u.pathname)) return rep(200, [{nom: 'Aix-en-Provence', code: '13001', codesPostaux: ['13090', '13100'], centre: {type: 'Point', coordinates: [5.4198, 43.5359]}}, {nom: 'Sans centre', code: '13999'}]);
    if (/\/departements\/99\//.test(u.pathname)) return rep(500, 'erreur');
    return rep(200, []);
  }
  if (u.hostname === 'api-lannuaire.service-public.gouv.fr') {
    const w = u.searchParams.get('where') || '';
    if (/26340/.test(w)) return rep(200, {total_count: 2, results: [ANNEXE, FICHE_SEDERON]});
    if (/26200/.test(w)) return rep(429, 'trop de demandes');
    if (/Mairie - Ballons/.test(w)) return rep(200, {total_count: 1, results: [Object.assign({}, FICHE_SEDERON, {nom: 'Mairie - Ballons', pivot: JSON.stringify([{type_service_local: 'mairie', code_insee_commune: ['26022']}]), adresse_courriel: '["mairie.ballons@exemple.fr"]'})]});
    return rep(200, {total_count: 0, results: []});
  }
  return rep(404, 'inconnu');
}
module.exports = {fetch, journal, FICHE_SEDERON};
