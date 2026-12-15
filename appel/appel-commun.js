/*
 * Un chemin vers Soi — 1.32.0 : commun au PC et à la page « Appel » de l'iPhone
 *   compression (fflate) + chiffrement AES-GCM, clé tirée du code de Sarah (PBKDF2, 150 000 tours)
 *   découpage en QR codes « UCVS1|n/t|id|… » et recomposition dans n'importe quel ordre
 * Aucun serveur : ce qui passe d'un appareil à l'autre est illisible sans le code.
 */
(function (racine) {
  'use strict';
  var F = racine.fflate || (typeof require === 'function' ? (function () { try { return require('./lib/fflate.min.js'); } catch (e) { return null; } })() : null);
  var A = racine.AppelCommun = {VERSION: 1, TOURS: 150000};
  function sub() { var c = racine.crypto; if (!c || !c.subtle) throw new Error('Chiffrement indisponible sur cet appareil (page à ouvrir en https)'); return c; }
  function b64(u8) {
    var s = '', i; for (i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return (typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function deb64(t) {
    t = String(t).replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '=';
    var s = typeof atob === 'function' ? atob(t) : Buffer.from(t, 'base64').toString('binary'), u = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u;
  }
  A.codeValide = function (c) { return /^\d{4,8}$/.test(String(c || '')); };
  var CACHE = {};
  function cle(code, sel) {
    var c = sub(), enc = new TextEncoder(), k0 = String(code) + '|' + b64(sel);
    if (CACHE[k0]) return CACHE[k0];
    return CACHE[k0] = c.subtle.importKey('raw', enc.encode(String(code)), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return c.subtle.deriveKey({name: 'PBKDF2', salt: sel, iterations: A.TOURS, hash: 'SHA-256'}, k, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
    }).catch(function (e) { delete CACHE[k0]; throw e; });
  }
  A.oublierCles = function () { CACHE = {}; };
  /* objet → texte compact chiffré (base64 url) */
  /* sel : facultatif (16 octets) ; le même sel réutilise la clé déjà calculée (enregistrements rapides sur le téléphone) */
  A.nouveauSel = function () { return sub().getRandomValues(new Uint8Array(16)); };
  A.chiffrer = function (obj, code, sel0) {
    return Promise.resolve().then(function () {
      if (!A.codeValide(code)) throw new Error('Code de 4 à 8 chiffres attendu');
      if (!F) throw new Error('Module de compression absent');
      var c = sub(), brut = F.deflateSync(F.strToU8(JSON.stringify(obj)), {level: 9}), sel = sel0 && sel0.length === 16 ? sel0 : c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
      return cle(code, sel).then(function (k) { return c.subtle.encrypt({name: 'AES-GCM', iv: iv}, k, brut); }).then(function (ct) {
        var u = new Uint8Array(29 + ct.byteLength); u[0] = A.VERSION; u.set(sel, 1); u.set(iv, 17); u.set(new Uint8Array(ct), 29);
        return b64(u);
      });
    });
  };
  A.dechiffrer = function (texte, code) {
    return Promise.resolve().then(function () {
      if (!A.codeValide(code)) throw new Error('Code de 4 à 8 chiffres attendu');
      var u; try { u = deb64(String(texte || '').trim()); } catch (e) { throw new Error('Texte reçu abîmé'); }
      if (u.length < 30 || u[0] !== A.VERSION) throw new Error('Texte reçu abîmé ou d’une autre version');
      var c = sub();
      return cle(code, u.slice(1, 17)).then(function (k) { return c.subtle.decrypt({name: 'AES-GCM', iv: u.slice(17, 29)}, k, u.slice(29)); })
        .then(function (b) { return JSON.parse(F.strFromU8(F.inflateSync(new Uint8Array(b)))); }, function () { throw new Error('Code incorrect (ou texte incomplet)'); });
    });
  };
  A.selDe = function (texte) { var u = deb64(String(texte || '').trim()); return u.slice(1, 17); };
  /* QR : morceaux de taille bornée (lisibles sur un écran), recomposés dans le désordre */
  A.decouper = function (texte, taille, id) {
    taille = Math.max(200, Math.min(2000, +taille || 900)); id = String(id || 'x').replace(/\|/g, '').slice(0, 12);
    var t = Math.max(1, Math.ceil(texte.length / taille)), out = [];
    if (t > 12) throw new Error('Trop de données pour des QR codes : réduisez le nombre de jours');
    for (var i = 0; i < t; i++) out.push('UCVS1|' + (i + 1) + '/' + t + '|' + id + '|' + texte.slice(i * taille, (i + 1) * taille));
    return out;
  };
  /* Collecteur : on lui donne chaque QR lu ; il dit ce qui manque */
  A.collecteur = function () {
    var vu = {}, total = 0, id = null;
    return {
      ajouter: function (m) {
        var x = /^UCVS1\|(\d{1,2})\/(\d{1,2})\|([^|]*)\|([\s\S]*)$/.exec(String(m || '')); if (!x) return {ok: false, raison: 'pas un QR de l’appel'};
        if (id !== null && x[3] !== id) { vu = {}; }   /* nouvel envoi : on repart de zéro */
        id = x[3]; total = +x[2]; var neuf = !(+x[1] in vu); vu[+x[1]] = x[4];
        return {ok: true, neuf: neuf, n: +x[1], total: total, recus: Object.keys(vu).length};
      },
      complet: function () { if (!total) return false; for (var i = 1; i <= total; i++) if (!(i in vu)) return false; return true; },
      manque: function () { var m = []; for (var i = 1; i <= total; i++) if (!(i in vu)) m.push(i); return m; },
      texte: function () { var s = ''; for (var i = 1; i <= total; i++) s += vu[i] || ''; return s; },
      etat: function () { return {total: total, recus: Object.keys(vu).length, id: id}; }
    };
  };
  /* Retour du téléphone partagé en texte (mail, WhatsApp) */
  A.PREFIXE_RETOUR = 'UCVS-RETOUR:';
  A.extraireRetour = function (t) { var m = /UCVS-RETOUR:([A-Za-z0-9_-]{30,})/.exec(String(t || '')); return m ? m[1] : (/^[A-Za-z0-9_-]{40,}$/.test(String(t || '').trim()) ? String(t).trim() : ''); };
  if (typeof module === 'object' && module.exports) module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
