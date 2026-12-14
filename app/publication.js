/*
 * Un chemin vers Soi — publication sur le site et les réseaux (règles, sans réseau)
 * ------------------------------------------------------------------
 * Ce fichier prépare tout ce qui part sur Internet : versions du texte pour chaque réseau,
 * contrôles (longueurs, nombre de hashtags, dates), et les requêtes exactes (adresse, en-têtes, contenu).
 * L'envoi lui-même est fait par publier.js (application installée seulement).
 *
 * Références : API REST WordPress (wp/v2/posts, wp/v2/media, mots de passe d'application) ;
 * API Graph de Meta (/{page}/photos, /{page}/feed, /{ig-user}/media, /{ig-user}/media_publish).
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  var PUB = {};
  PUB.VERSION_GRAPH = 'v26.0';
  PUB.MAX_INSTAGRAM = 2200;          // caractères d'une légende Instagram
  PUB.MAX_HASHTAGS_INSTAGRAM = 30;
  PUB.MAX_TIKTOK = 2200;
  PUB.FB_PROGRAMME_MIN = 10 * 60;    // une publication Facebook programmée : entre 10 minutes…
  PUB.FB_PROGRAMME_MAX = 30 * 86400; // … et 30 jours à l'avance
  PUB.RESEAUX = {site: 'Site internet', facebook: 'Page Facebook', instagram: 'Instagram', tiktok: 'TikTok (préparé)'};
  PUB.HASHTAGS_BASE = ['#yoga', '#hathayoga', '#yogadoux', '#yogatherapie', '#pranayama', '#relaxation', '#sisteron', '#valleedujabron', '#alpesdehauteprovence', '#yogaenprovence'];

  function sansAccents(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  PUB.urlSite = function (u) {
    u = String(u || '').trim(); if (!u) return '';
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    return u.replace(/^http:\/\//i, 'https://').replace(/\/+$/, '').replace(/\/wp-json$/, '');
  };
  /* Coupe proprement (fin de phrase si possible, sinon fin de mot) et ajoute « … » */
  PUB.couper = function (t, max) {
    t = String(t || '').trim(); if (t.length <= max) return t;
    var b = t.slice(0, Math.max(0, max - 1)), p = Math.max(b.lastIndexOf('. '), b.lastIndexOf('! '), b.lastIndexOf('? '), b.lastIndexOf('\n'));
    if (p > max * 0.5) return b.slice(0, p + 1).trim();
    var e = b.lastIndexOf(' '); return (e > max * 0.5 ? b.slice(0, e) : b).replace(/[\s,;:]+$/, '') + '…';
  };
  /* Hashtags : ceux écrits par Sarah d'abord, puis ceux de base ; sans accents, sans doublon */
  PUB.hashtags = function (saisis, max) {
    var vus = {}, r = [];
    String(saisis || '').split(/[\s,;]+/).concat(PUB.HASHTAGS_BASE).forEach(function (h) {
      h = sansAccents(h).replace(/[^#\w]/g, '').replace(/^#*/, ''); if (!h) return;
      var k = h.toLowerCase(); if (vus[k]) return; vus[k] = 1; r.push('#' + h);
    });
    return r.slice(0, max == null ? PUB.MAX_HASHTAGS_INSTAGRAM : max);
  };
  PUB.compterHashtags = function (t) { return (String(t || '').match(/(^|\s)#[^\s#]+/g) || []).length; };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  /* Texte riche du logiciel → HTML WordPress (paragraphes, gras, italique, couleur) */
  PUB.versHTML = function (t) {
    var blocs = String(t || '').split(/\n\s*\n/);
    return blocs.map(function (b) {
      var paras = C.texteRiche(b);
      var lignes = paras.map(function (runs) {
        return runs.map(function (r) {
          var s = esc(r.t);
          if (r.gras) s = '<strong>' + s + '</strong>';
          if (r.italique) s = '<em>' + s + '</em>';
          if (r.couleur) s = '<span style="color:' + r.couleur + '">' + s + '</span>';
          return s;
        }).join('');
      });
      return lignes.join('<br>').trim() ? '<p>' + lignes.join('<br>') + '</p>' : '';
    }).filter(Boolean).join('\n');
  };
  /* article : {titre, texte, hashtags, lien} → une version par réseau, modifiable ensuite */
  PUB.versions = function (art, asso) {
    asso = asso || {};
    var titre = String(art.titre || '').trim(), brut = C.texteBrut(art.texte || '').trim();
    var signature = asso.nom ? '— ' + asso.nom : '';
    var tags = PUB.hashtags(art.hashtags);
    var site = (asso.site || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
    var fb = [titre, brut, art.lien ? '👉 ' + art.lien : (site ? '👉 ' + site : ''), signature].filter(Boolean).join('\n\n');
    var finIG = '\n\n' + (site ? 'Toutes les infos : lien dans la bio\n' : '') + tags.join(' ');
    var ig = (titre ? titre + '\n\n' : '') + PUB.couper(brut, PUB.MAX_INSTAGRAM - finIG.length - titre.length - 2) + finIG;
    var tk = PUB.couper(titre + (brut ? ' — ' + brut : ''), 240) + '\n' + tags.slice(0, 5).join(' ');
    return {
      site: {titre: titre, html: PUB.versHTML(art.texte || '') + (signature ? '\n<p><em>' + esc(signature) + '</em></p>' : '')},
      facebook: {texte: fb},
      instagram: {texte: ig},
      tiktok: {texte: tk}
    };
  };
  /* Contrôles avant envoi. quand : date de programmation (ms) ou null ; maintenant : ms */
  PUB.verifier = function (reseau, v, opts) {
    opts = opts || {}; var e = [];
    var maintenant = opts.maintenant || Date.now(), quand = opts.quand || null, images = opts.images || 0;
    if (reseau === 'site') {
      if (!v.titre) e.push('Le site demande un titre.');
      if (!v.html) e.push('L’article du site est vide.');
    }
    if (reseau === 'facebook') {
      if (!String(v.texte || '').trim() && !images) e.push('Rien à publier sur Facebook (ni texte, ni photo).');
      if (quand) { var s = (quand - maintenant) / 1000; if (s < PUB.FB_PROGRAMME_MIN || s > PUB.FB_PROGRAMME_MAX) e.push('Facebook programme entre 10 minutes et 30 jours à l’avance.'); }
    }
    if (reseau === 'instagram') {
      if (!images) e.push('Instagram demande au moins une photo.');
      if (images > 10) e.push('Instagram : 10 photos au plus dans un carrousel.');
      if (String(v.texte || '').length > PUB.MAX_INSTAGRAM) e.push('Légende Instagram trop longue : ' + String(v.texte).length + ' caractères pour ' + PUB.MAX_INSTAGRAM + ' au plus.');
      if (PUB.compterHashtags(v.texte) > PUB.MAX_HASHTAGS_INSTAGRAM) e.push('Instagram : ' + PUB.MAX_HASHTAGS_INSTAGRAM + ' hashtags au plus.');
    }
    if (reseau === 'tiktok' && String(v.texte || '').length > PUB.MAX_TIKTOK) e.push('Texte TikTok trop long.');
    if (quand && quand < maintenant - 60000) e.push('La date de programmation est passée.');
    return e;
  };

  /* ---------- Requêtes WordPress ---------- */
  function base64(s) {
    var o = unescape(encodeURIComponent(s));
    if (typeof btoa === 'function') return btoa(o);
    return Buffer.from(o, 'binary').toString('base64');
  }
  PUB.authWP = function (c) { return 'Basic ' + base64(String(c.utilisateur || '') + ':' + String(c.motDePasse || '').replace(/\s+/g, '')); };
  PUB.requeteWPTest = function (c) { return {url: PUB.urlSite(c.site) + '/wp-json/wp/v2/users/me?context=edit', method: 'GET', headers: {Authorization: PUB.authWP(c)}}; };
  PUB.requeteWPCategories = function (c) { return {url: PUB.urlSite(c.site) + '/wp-json/wp/v2/categories?per_page=100', method: 'GET', headers: {Authorization: PUB.authWP(c)}}; };
  PUB.requeteWPMedia = function (c, nom, type) {
    var n = sansAccents(nom || 'image.jpg').replace(/[^\w.\-]+/g, '-');
    return {url: PUB.urlSite(c.site) + '/wp-json/wp/v2/media', method: 'POST', headers: {Authorization: PUB.authWP(c), 'Content-Type': type || 'image/jpeg', 'Content-Disposition': 'attachment; filename="' + n + '"'}};
  };
  /* date locale « AAAA-MM-JJTHH:MM:SS » (le site applique son propre fuseau) */
  PUB.dateWP = function (ms) { var d = new Date(ms); var z = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()) + ':00'; };
  PUB.requeteWPArticle = function (c, a) {
    var corps = {title: a.titre, content: a.html, status: a.quand ? 'future' : (a.brouillon ? 'draft' : 'publish')};
    if (a.quand) corps.date = PUB.dateWP(a.quand);
    if (a.categories && a.categories.length) corps.categories = a.categories;
    if (a.mediaId) corps.featured_media = a.mediaId;
    return {url: PUB.urlSite(c.site) + '/wp-json/wp/v2/posts', method: 'POST', headers: {Authorization: PUB.authWP(c), 'Content-Type': 'application/json'}, corps: JSON.stringify(corps)};
  };

  /* ---------- Requêtes Meta (Facebook et Instagram) ---------- */
  function graph(chemin, params, methode) {
    var p = Object.keys(params || {}).filter(function (k) { return params[k] !== undefined && params[k] !== null && params[k] !== ''; })
      .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
    var url = 'https://graph.facebook.com/' + PUB.VERSION_GRAPH + chemin;
    if ((methode || 'GET') === 'GET') return {url: url + (p ? '?' + p : ''), method: 'GET', headers: {}};
    return {url: url, method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, corps: p};
  }
  PUB.requeteEchangeJeton = function (appId, secret, jetonCourt) { return graph('/oauth/access_token', {grant_type: 'fb_exchange_token', client_id: appId, client_secret: secret, fb_exchange_token: jetonCourt}); };
  PUB.requetePages = function (jeton) { return graph('/me/accounts', {fields: 'id,name,access_token,instagram_business_account{id,username}', access_token: jeton}); };
  /* Une photo sur la page : publiée tout de suite, programmée, ou cachée (pour un post à plusieurs photos) */
  PUB.requeteFBPhoto = function (pageId, jeton, o) {
    var p = {url: o.url, caption: o.cachee ? undefined : o.message, access_token: jeton};
    if (o.cachee) p.published = 'false';
    else if (o.quand) { p.published = 'false'; p.scheduled_publish_time = Math.floor(o.quand / 1000); }
    return graph('/' + pageId + '/photos', p, 'POST');
  };
  PUB.requeteFBPost = function (pageId, jeton, o) {
    var p = {message: o.message, link: o.lien, access_token: jeton};
    (o.photos || []).forEach(function (id, i) { p['attached_media[' + i + ']'] = JSON.stringify({media_fbid: id}); });
    if (o.quand) { p.published = 'false'; p.scheduled_publish_time = Math.floor(o.quand / 1000); }
    return graph('/' + pageId + '/feed', p, 'POST');
  };
  PUB.requeteFBImages = function (photoId, jeton) { return graph('/' + photoId, {fields: 'images', access_token: jeton}); };
  PUB.requeteIGConteneur = function (igId, jeton, o) {
    return graph('/' + igId + '/media', {image_url: o.imageUrl, caption: o.carrouselEnfant ? undefined : o.legende, is_carousel_item: o.carrouselEnfant ? 'true' : undefined, access_token: jeton}, 'POST');
  };
  PUB.requeteIGCarrousel = function (igId, jeton, enfants, legende) { return graph('/' + igId + '/media', {media_type: 'CAROUSEL', children: enfants.join(','), caption: legende, access_token: jeton}, 'POST'); };
  PUB.requeteIGEtat = function (conteneurId, jeton) { return graph('/' + conteneurId, {fields: 'status_code', access_token: jeton}); };
  PUB.requeteIGPublier = function (igId, jeton, conteneurId) { return graph('/' + igId + '/media_publish', {creation_id: conteneurId, access_token: jeton}, 'POST'); };
  PUB.requeteIGLien = function (mediaId, jeton) { return graph('/' + mediaId, {fields: 'permalink', access_token: jeton}); };
  /* Message d'erreur lisible à partir d'une réponse de Meta ou de WordPress */
  PUB.erreurLisible = function (statut, texte) {
    var o = null; try { o = JSON.parse(texte); } catch (e) { /* pas du JSON */ }
    var m = o && o.error ? (o.error.error_user_msg || o.error.message) : o && o.message ? o.message : String(texte || '').slice(0, 200);
    if (statut === 401 || statut === 403) return 'Accès refusé (' + statut + ') : vérifiez l’identifiant et le mot de passe ou l’autorisation. ' + (m || '');
    if (o && o.error && (o.error.code === 190)) return 'Autorisation Meta expirée : reconnectez le compte dans Réglages › Comptes. ' + m;
    if (statut === 404) return 'Adresse introuvable (404) : vérifiez l’adresse du site. ' + (m || '');
    return 'Erreur ' + statut + ' : ' + (m || 'réponse vide');
  };

  /* Instagram accepte un rapport largeur/hauteur entre 4:5 (0,8) et 1,91:1 : au-delà on ajoute des bandes.
     → {l, h, x, y} : taille de l'image finale et position de l'image d'origine dedans */
  PUB.formatInstagram = function (l, h) {
    l = Math.max(1, Math.round(l)); h = Math.max(1, Math.round(h));
    var r = l / h;
    if (r < 0.8) { var L = Math.round(h * 0.8); return {l: L, h: h, x: Math.round((L - l) / 2), y: 0}; }
    if (r > 1.91) { var H = Math.round(l / 1.91); return {l: l, h: H, x: 0, y: Math.round((H - h) / 2)}; }
    return {l: l, h: h, x: 0, y: 0};
  };
  /* Publications Instagram programmées dont l'heure est venue (envoyées par l'application ouverte) */
  PUB.aEnvoyer = function (liste, maintenant) {
    return (liste || []).filter(function (p) {
      return p.quand && p.quand <= maintenant && p.reseaux && p.reseaux.instagram && (!p.rapport || !p.rapport.instagram || p.rapport.instagram.etat === 'attente');
    });
  };
  /* État global d'une publication à partir du rapport par réseau */
  PUB.etatGlobal = function (p) {
    var r = p.rapport || {}, cles = Object.keys(p.reseaux || {}).filter(function (k) { return p.reseaux[k]; });
    if (!cles.length) return 'brouillon';
    var etats = cles.map(function (k) { return r[k] ? r[k].etat : 'aucun'; });
    if (etats.every(function (e) { return e === 'ok' || e === 'prepare'; })) return 'envoyee';
    if (etats.some(function (e) { return e === 'erreur'; })) return etats.some(function (e) { return e === 'ok' || e === 'programme'; }) ? 'partielle' : 'erreur';
    if (etats.some(function (e) { return e === 'programme' || e === 'attente'; })) return 'programmee';
    return 'brouillon';
  };

  racine.PUB = PUB;
  if (typeof module !== 'undefined' && module.exports) module.exports = PUB;
})(typeof window !== 'undefined' ? window : globalThis);
