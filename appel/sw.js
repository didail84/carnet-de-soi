/* Un chemin vers Soi — page Appel : fonctionne hors ligne (tout est mis en cache à la première visite) */
var VERSION = 'appel-1.32.0';
var FICHIERS = ['./', 'index.html', 'appel.js', 'appel-commun.js', 'lib/fflate.min.js', 'lib/jsqr.min.js', 'lib/qrcode.js', 'manifest.webmanifest', 'icone-180.png', 'icone-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FICHIERS); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (l) { return Promise.all(l.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(function (r) {
    var reseau = fetch(e.request).then(function (rep) { if (rep && rep.ok) { var copie = rep.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, copie); }); } return rep; }).catch(function () { return r; });
    return r || reseau;
  }));
});
