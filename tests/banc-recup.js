/* Banc d'essai de la récupération sur Internet (recup-main.js) — sans réseau, avec tests/recup-faux.js */
'use strict';
process.env.CARNET_RECUP_FAUX = '1';
const path = require('path');
const R = require(path.join(__dirname, '..', 'recup-main.js'));
const F = require('./recup-faux.js');
let ok = 0, ko = 0;
const v = (c, m) => { if (c) ok++; else { ko++; console.log('✘ ' + m); } };
(async () => {
  const h = {};
  R.installer({ipcMain: {handle: (n, f) => { h[n] = f; }}, net: {fetch: () => { throw new Error('réseau interdit'); }}});
  const get = (u, x) => h['carnet:recuperer'](null, Object.assign({url: u}, x || {}));
  let r = await get('https://yoga.exemple.fr/chat-vache');
  v(r.ok && r.type === 'html' && /Le chat-vache/.test(r.texte), 'page HTML');
  r = await get('https://yoga.exemple.fr/fiches/chat.pdf');
  v(r.ok && r.type === 'pdf' && Buffer.from(r.base64, 'base64').slice(0, 5).toString() === '%PDF-' && r.taille === F.PDF.length, 'PDF en base64');
  r = await get('https://yoga.exemple.fr/ancien');
  v(r.ok && r.url === 'https://yoga.exemple.fr/chat-vache', 'redirection suivie et contrôlée');
  let n = F.journal.length; r = await get('https://yoga.exemple.fr/piege');
  v(!r.ok && /réseau privé/.test(r.erreur) && F.journal.length === n + 1, 'redirection vers la box refusée sans y aller');
  r = await get('https://yoga.exemple.fr/boucle'); v(!r.ok && /redirections/.test(r.erreur), 'boucle de redirections arrêtée');
  r = await get('https://yoga.exemple.fr/prive'); v(!r.ok && /refuse l’accès/.test(r.erreur), '403 : message clair');
  r = await get('https://yoga.exemple.fr/rien'); v(!r.ok && /404/.test(r.erreur), '404');
  r = await get('https://yoga.exemple.fr/gros'); v(!r.ok && /15 Mo/.test(r.erreur), 'plus de 15 Mo refusé');
  r = await get('https://yoga.exemple.fr/faux.pdf'); v(!r.ok && /pas un/.test(r.erreur), 'faux PDF refusé');
  r = await get('https://yoga.exemple.fr/video'); v(!r.ok && /pas pris en charge/.test(r.erreur), 'vidéo refusée');
  r = await get('https://upload.wikimedia.org/wikipedia/commons/b/b2/Sun.png'); v(r.ok && r.type === 'image', 'image');
  r = await get('https://commons.wikimedia.org/w/api.php?action=query', {accepte: 'json'}); v(r.ok && r.type === 'json' && JSON.parse(r.texte).query, 'réponse JSON (Commons)');
  for (const u of ['http://localhost/', 'https://127.0.0.1/', 'http://192.168.0.10/', 'http://10.1.2.3', 'http://172.20.0.1', 'http://169.254.169.254/latest', 'https://[::1]/', 'https://nas/', 'https://box.lan/', 'file:///etc/passwd', 'javascript:alert(1)', 'https://a:b@yoga.exemple.fr/', '', null]) { n = F.journal.length; r = await get(u); v(!r.ok && F.journal.length === n, 'refusé sans appel : ' + u); }
  v(F.journal.every((u) => /^https:\/\/(yoga\.exemple\.fr|commons\.wikimedia\.org|upload\.wikimedia\.org)\//.test(u)), 'seuls les sites demandés sont appelés');
  console.log((ko ? '✘' : '✔') + ' Récupération sur Internet : ' + ok + ' vérification(s) réussie(s)' + (ko ? ', ' + ko + ' échec(s)' : ''));
  process.exit(ko ? 1 : 0);
})();
