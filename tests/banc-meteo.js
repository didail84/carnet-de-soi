/* Banc de la météo (partie « main ») avec de faux services : adresses permises, paramètres vérifiés, réponses nettoyées */
'use strict';
const faux = require('./meteo-faux.js');
const M = require('../meteo-main.js').creer({fetch: faux.fetch});
let ok = 0, ko = 0; const verif = (c, m) => { if (c) ok++; else { ko++; console.log('  ✘ ' + m); } };
(async () => {
  let r = await M.position('Séderon');
  verif(r.ok && r.communes.length === 1 && r.communes[0].lat === 44.206 && r.communes[0].lon === 5.537 && r.communes[0].cp === '26560', 'commune trouvée (latitude et longitude dans le bon ordre)');
  verif(/^https:\/\/geo\.api\.gouv\.fr\/communes\?nom=S%C3%A9deron&/.test(faux.etat.appels[0]), 'adresse du service des communes');
  for (const x of ['', 'a', 'Séderon&x=1', '<script>', 'x'.repeat(90)]) { r = await M.position(x); verif(!r.ok, 'nom refusé : ' + x.slice(0, 12)); }
  r = await M.position('Inconnue'); verif(r.ok && r.communes.length === 0, 'commune inconnue : liste vide');
  r = await M.position('casse'); verif(!r.ok && /illisible/.test(r.erreur), 'réponse illisible : message clair');
  r = await M.previsions({lat: 44.206, lon: 5.537, jours: 3});
  verif(r.ok && r.meteo.heures.length === 72 && r.meteo.pluie[19] === 80 && r.meteo.vent[12] === 55, 'prévisions sur 3 jours, heure par heure');
  verif(/^https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=44\.2060&longitude=5\.5370&hourly=temperature_2m,precipitation_probability,wind_speed_10m&wind_speed_unit=kmh&timezone=Europe%2FParis&forecast_days=3$/.test(faux.etat.appels[faux.etat.appels.length - 1]), 'adresse Open-Meteo exacte (heure de Paris, km/h)');
  for (const x of [{lat: 0, lon: 0}, {lat: 48, lon: 200}, {lat: 'a', lon: 2}, {lat: 44, lon: 5, jours: 30}, {lat: 44, lon: 5, jours: 0}]) { r = await M.previsions(x); verif(!r.ok, 'prévision refusée : ' + JSON.stringify(x)); }
  faux.etat.panne = true; r = await M.previsions({lat: 44.2, lon: 5.5}); verif(!r.ok && /Internet/.test(r.erreur), 'sans Internet : message clair'); faux.etat.panne = false;
  console.log((ko ? '❌' : '✔') + ' Météo : ' + ok + ' vérification(s) réussie(s)' + (ko ? ', ' + ko + ' en échec' : ''));
  process.exit(ko ? 1 : 0);
})();
