/* Faux sites pour les essais de récupération : CARNET_RECUP_FAUX=1 */
'use strict';
const journal = [];
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj 4 0 obj<</Length 44>>stream\nBT /F1 18 Tf 20 100 Td (Fiche du chat) Tj ET\nendstream endobj 5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n', 'latin1');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const PAGE = '<!doctype html><html><head><meta charset="utf-8"><title>Le chat-vache, pas à pas | Yoga Exemple</title><meta name="author" content="Claire Exemple"></head><body><nav>Accueil Contact</nav><article><h1>Le chat-vache</h1><p>Une mobilisation douce de la colonne, à faire à quatre pattes.</p><h2>Pas à pas</h2><ol><li>Mains sous les épaules, genoux sous les hanches.</li><li>Inspirez en creusant le dos.</li><li>Expirez en arrondissant le dos.</li></ol><p>Poignets sensibles : posez les avant-bras.</p><a href="/fiches/chat.pdf">Télécharger la fiche PDF</a></article><footer>© Yoga Exemple</footer><script>pister()</script></body></html>';
const LIBRE = '<html><head><title>Respiration (libre)</title></head><body><main><p>Inspirez, expirez.</p><p>Texte sous licence <a rel="license" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p></main></body></html>';
const COMMONS = {query: {pages: {
  '11': {title: 'File:Yoga cat pose.jpg', index: 1, imageinfo: [{thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Yoga.jpg/800px-Yoga.jpg', thumbwidth: 800, thumbheight: 533, descriptionurl: 'https://commons.wikimedia.org/wiki/File:Yoga_cat_pose.jpg', extmetadata: {LicenseShortName: {value: 'CC BY-SA 4.0'}, Artist: {value: '<a href="//commons.wikimedia.org/wiki/User:Exemple">Marie Exemple</a>'}}}]},
  '12': {title: 'File:Interdit.jpg', index: 2, imageinfo: [{thumburl: 'https://upload.wikimedia.org/x.jpg', extmetadata: {LicenseShortName: {value: 'CC BY-NC-ND 3.0'}, Artist: {value: 'X'}}}]},
  '13': {title: 'File:Sun salutation.png', index: 3, imageinfo: [{thumburl: 'https://upload.wikimedia.org/wikipedia/commons/b/b2/Sun.png', thumbwidth: 640, thumbheight: 480, descriptionurl: 'https://commons.wikimedia.org/wiki/File:Sun.png', extmetadata: {LicenseShortName: {value: 'Public domain'}, Artist: {value: 'Inconnu'}}}]}
}}};
const rep = (status, corps, ct, h) => { const b = Buffer.isBuffer(corps) ? corps : Buffer.from(typeof corps === 'string' ? corps : JSON.stringify(corps), 'utf8'); const hd = Object.assign({'content-type': ct || 'text/html; charset=utf-8', 'content-length': String(b.length)}, h || {}); return {ok: status >= 200 && status < 300, status, headers: {get: (k) => hd[k.toLowerCase()] || null}, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length)}; };
async function fetch(url, o) {
  journal.push(url);
  const u = new URL(url), p = u.pathname;
  if (o && o.redirect !== 'manual') throw new Error('redirections non contrôlées');
  if (u.hostname === 'yoga.exemple.fr') {
    if (p === '/chat-vache') return rep(200, PAGE);
    if (p === '/fiches/chat.pdf') return rep(200, PDF, 'application/pdf');
    if (p === '/ancien') return rep(301, '', 'text/html', {location: '/chat-vache'});
    if (p === '/piege') return rep(302, '', 'text/html', {location: 'http://192.168.1.1/admin'});
    if (p === '/boucle') return rep(302, '', 'text/html', {location: '/boucle'});
    if (p === '/prive') return rep(403, 'interdit');
    if (p === '/gros') return rep(200, 'x', 'application/pdf', {'content-length': String(20 * 1024 * 1024)});
    if (p === '/faux.pdf') return rep(200, 'pas un pdf', 'application/pdf');
    if (p === '/video') return rep(200, 'x', 'video/mp4');
    if (p === '/libre') return rep(200, LIBRE);
    return rep(404, 'non');
  }
  if (u.hostname === 'commons.wikimedia.org') return rep(200, COMMONS, 'application/json; charset=utf-8');
  if (u.hostname === 'upload.wikimedia.org') return rep(200, PNG, 'image/png');
  throw new Error('réseau');
}
module.exports = {fetch, journal, PAGE, PDF};
