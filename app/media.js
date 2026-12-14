/*
 * Un chemin vers Soi — médiathèque (photos des flyers, documents PDF)
 * ------------------------------------------------------------------
 * Les fichiers lourds ne tiennent pas dans localStorage : ils vont dans IndexedDB
 * (base « carnetdesoi-media », un enregistrement par fichier : {id, nom, type, taille, ajoute, blob}).
 * Les données de gestion n'en gardent que l'identifiant. Sauvegarde à part : MEDIA.exporter / MEDIA.importer.
 */
(function () {
  'use strict';
  var BASE = 'carnetdesoi-media', TABLE = 'fichiers', bd = null, memoire = {};
  var MAX_OCTETS = 60 * 1024 * 1024;   // 60 Mo par fichier au plus

  function ouvrir() {
    if (bd) return Promise.resolve(bd);
    return new Promise(function (ok, ko) {
      if (!window.indexedDB) return ko(new Error('Stockage des fichiers indisponible'));
      var r = indexedDB.open(BASE, 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains(TABLE)) r.result.createObjectStore(TABLE, {keyPath: 'id'}); };
      r.onsuccess = function () { bd = r.result; ok(bd); };
      r.onerror = function () { ko(r.error || new Error('Stockage des fichiers indisponible')); };
    }).catch(function (e) { bd = null; throw e; });
  }
  function tx(mode, fn) {
    return ouvrir().then(function (b) {
      return new Promise(function (ok, ko) {
        var t = b.transaction(TABLE, mode), s = t.objectStore(TABLE), r = fn(s);
        t.oncomplete = function () { ok(r && r.result !== undefined ? r.result : undefined); };
        t.onerror = t.onabort = function () { ko(t.error || new Error('Écriture impossible (disque plein ?)')); };
      });
    });
  }
  /* Repli en mémoire si IndexedDB est refusé (certaines pages protégées) */
  var MEDIA = {
    mettre: function (rec) {
      if (!rec || !rec.blob) return Promise.reject(new Error('Fichier vide'));
      if (rec.blob.size > MAX_OCTETS) return Promise.reject(new Error('Fichier trop lourd (60 Mo au plus)'));
      rec = Object.assign({id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ajoute: new Date().toISOString(), taille: rec.blob.size, type: rec.blob.type}, rec);
      return tx('readwrite', function (s) { return s.put(rec); }).then(function () { return rec; }, function () { memoire[rec.id] = rec; return rec; });
    },
    lire: function (id) {
      if (!id) return Promise.resolve(null);
      if (memoire[id]) return Promise.resolve(memoire[id]);
      return tx('readonly', function (s) { return s.get(id); }).then(function (r) { return r || null; }, function () { return null; });
    },
    supprimer: function (id) { delete memoire[id]; delete images[id]; return tx('readwrite', function (s) { return s.delete(id); }).catch(function () { /* déjà absent */ }); },
    tout: function () { return tx('readonly', function (s) { return s.getAll(); }).then(function (l) { return (l || []).concat(Object.keys(memoire).map(function (k) { return memoire[k]; })); }, function () { return Object.keys(memoire).map(function (k) { return memoire[k]; }); }); },
    /* Image prête à dessiner (mise en cache) */
    image: function (id) {
      if (!id) return Promise.resolve(null);
      if (images[id]) return images[id];
      images[id] = MEDIA.lire(id).then(function (r) {
        if (!r) return null;
        return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = URL.createObjectURL(r.blob); });
      });
      return images[id];
    },
    /* Photo réduite à 2400 px de côté au plus (qualité d'impression A4 conservée, poids raisonnable) */
    preparerPhoto: function (fichier) {
      return new Promise(function (ok, ko) {
        if (!fichier || !/^image\//.test(fichier.type)) return ko(new Error('Ce fichier n’est pas une image (JPG, PNG…)'));
        var im = new Image(), url = URL.createObjectURL(fichier);
        im.onload = function () {
          var max = 2400, k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
          var c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
          c.toBlob(function (b) { b ? ok(b) : ko(new Error('Photo illisible')); }, 'image/jpeg', 0.88);
        };
        im.onerror = function () { URL.revokeObjectURL(url); ko(new Error('Photo illisible (format HEIC de l’iPhone ? Enregistrez-la en JPG)')); };
        im.src = url;
      });
    },
    /* Sauvegarde des fichiers : un JSON avec le contenu en base64 */
    exporter: function () {
      return MEDIA.tout().then(function (l) {
        return Promise.all(l.map(function (r) {
          return new Promise(function (ok) { var fr = new FileReader(); fr.onload = function () { ok({id: r.id, nom: r.nom, type: r.type, ajoute: r.ajoute, donnees: fr.result}); }; fr.readAsDataURL(r.blob); });
        }));
      }).then(function (l) { return JSON.stringify({logiciel: 'Un chemin vers Soi', contenu: 'médiathèque', exporte: new Date().toISOString(), fichiers: l}); });
    },
    importer: function (texte) {
      var o = JSON.parse(texte);
      if (!o || !Array.isArray(o.fichiers)) return Promise.reject(new Error('Ce fichier n’est pas une sauvegarde de la médiathèque'));
      return Promise.all(o.fichiers.map(function (f) {
        return fetch(f.donnees).then(function (r) { return r.blob(); }).then(function (b) { return MEDIA.mettre({id: f.id, nom: f.nom, ajoute: f.ajoute, blob: b}); });
      })).then(function (l) { return l.length; });
    }
  };
  var images = {};
  window.MEDIA = MEDIA;
})();
