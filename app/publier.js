/*
 * Un chemin vers Soi — Publier : écrire une fois, envoyer sur le site, Facebook et Instagram (TikTok préparé)
 * ------------------------------------------------------------------
 * Les règles et les requêtes sont dans publication.js (PUB). Ici : l'écran, les comptes, l'envoi.
 * L'envoi passe par l'application installée (window.carnetWeb) ; les mots de passe et jetons sont chiffrés
 * par le système (window.carnetSecret) et ne sont jamais dans les sauvegardes.
 */
(function () {
  'use strict';
  var U = window.CarnetUI; if (!U || !window.PUB) return;
  var O = U.outils, esc = O.esc, champ = O.champ, options = O.options, R = window.RENDU;
  var D = function () { return U.donnees(); };
  var enLigne = function () { return !!(window.carnetWeb && window.carnetSecret) && !O.cadre(); };
  function comptes() { var d = D(); if (!d.comptesPub) d.comptesPub = {}; return d.comptesPub; }

  /* ================== Secrets ================== */
  var secrets = null;
  function lireSecrets() {
    if (secrets) return Promise.resolve(secrets);
    if (!window.carnetSecret) return Promise.resolve({});
    return window.carnetSecret.lire().then(function (t) { try { secrets = JSON.parse(t || '{}'); } catch (e) { secrets = {}; } return secrets; });
  }
  function ecrireSecrets(modif) {
    return lireSecrets().then(function (s) { modif(s); secrets = s; return window.carnetSecret.ecrire(JSON.stringify(s)); }).then(function (r) { if (r && r.ok === false) throw new Error(r.erreur); });
  }

  /* ================== Requêtes ================== */
  function web(q) {
    return window.carnetWeb.requete(q).then(function (r) {
      if (!r.ok) throw new Error(PUB.erreurLisible(r.statut, r.texte));
      try { return JSON.parse(r.texte); } catch (e) { return r.texte; }
    });
  }
  function enFormulaire(q, fichier) {
    var champs = {}; new URLSearchParams(q.corps || '').forEach(function (v, k) { champs[k] = v; });
    delete q.corps; q.formulaire = {champs: champs, fichier: fichier}; return q;
  }
  function attendre(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  /* ================== Images ================== */
  function octetsImage(id) { return MEDIA.lire(id).then(function (r) { if (!r) throw new Error('Photo introuvable'); return r.blob.arrayBuffer().then(function (b) { return {octets: new Uint8Array(b), type: r.blob.type || 'image/jpeg', nom: r.nom || id + '.jpg'}; }); }); }
  function chargerImg(blob) { return new Promise(function (ok, ko) { var u = URL.createObjectURL(blob), im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ko(new Error('Image illisible')); }; im.src = u; }); }
  /* Image au bon rapport : Instagram (bandes si besoin) ou TikTok (1080 × 1920) */
  function recadrer(id, mode) {
    return MEDIA.lire(id).then(function (r) { return chargerImg(r.blob); }).then(function (im) {
      var c = document.createElement('canvas'), x = c.getContext('2d'), fond = (D().comptesPub && D().comptesPub.couleurBandes) || '#F6F4EF';
      if (mode === 'tiktok') {
        c.width = 1080; c.height = 1920; x.fillStyle = fond; x.fillRect(0, 0, 1080, 1920);
        var e = Math.min(1080 / im.width, 1920 / im.height); x.drawImage(im, (1080 - im.width * e) / 2, (1920 - im.height * e) / 2, im.width * e, im.height * e);
      } else {
        var f = PUB.formatInstagram(im.width, im.height), k = Math.min(1, 1440 / Math.max(f.l, f.h));
        c.width = Math.round(f.l * k); c.height = Math.round(f.h * k); x.fillStyle = fond; x.fillRect(0, 0, c.width, c.height);
        x.drawImage(im, f.x * k, f.y * k, im.width * k, im.height * k);
      }
      return new Promise(function (ok) { c.toBlob(function (b) { b.arrayBuffer().then(function (a) { ok({octets: new Uint8Array(a), type: 'image/jpeg', nom: 'image-' + mode + '.jpg', blob: b}); }); }, 'image/jpeg', 0.9); });
    });
  }
  function imageDeFlyer(fl, i) {
    return R.preparer(fl).then(function (imgs) {
      var F = CDS.FORMATS[fl.format], t = F.unite === 'px' ? {l: F.l, h: F.h} : {l: 1500, h: Math.round(1500 * F.h / F.l)};
      return new Promise(function (ok) { R.rendreCanvas(R.facesDe(fl)[i || 0], t.l, t.h, 0, imgs, D()).toBlob(ok, 'image/jpeg', 0.9); });
    }).then(function (b) { return MEDIA.mettre({nom: 'flyer-' + fl.id + '.jpg', blob: b}); }).then(function (rec) { return rec.id; });
  }

  /* ================== Brouillon en cours ================== */
  var P = null;
  function nouveau(o) {
    var c = comptes();
    P = Object.assign({id: CDS.id('pub'), cree: new Date().toISOString(), titre: '', texte: '', hashtags: '', lien: '', images: [], categories: c.site && c.site.categorieDefaut ? [c.site.categorieDefaut] : [],
      reseaux: {site: !!(c.site && c.site.ok), facebook: !!(c.meta && c.meta.pageId), instagram: !!(c.meta && c.meta.igId), tiktok: false}, versions: null, quand: null, source: null, rapport: {}}, o || {});
    return P;
  }
  function majVersions(force) {
    if (P.versions && !force) return;
    P.versions = PUB.versions({titre: P.titre, texte: P.texte, hashtags: P.hashtags, lien: P.lien}, D().asso);
  }
  function verifierTout() {
    var err = {}, opts = {maintenant: Date.now(), quand: P.quand, images: P.images.length};
    Object.keys(P.reseaux).forEach(function (k) { if (P.reseaux[k] && P.versions) err[k] = PUB.verifier(k, P.versions[k], opts); });
    return err;
  }

  /* ================== Écran « Nouvelle publication » ================== */
  function compteur(n, max) { return '<div class="pub-compteur' + (max && n > max ? ' trop' : '') + '">' + n + (max ? ' / ' + max : '') + ' caractères</div>'; }
  function vueNouvelle() {
    if (!P) nouveau();
    var c = comptes(), err = verifierTout(), cad = !enLigne();
    var h = cad ? '<div class="carte" style="border-left:4px solid var(--warn,#C2571A)"><b>Dans la page Claude, rien ne part sur Internet.</b> <span class="compte">Préparez et copiez les textes ici ; l’envoi se fait depuis l’application installée.</span></div>' : '';
    h += '<div class="grille g2"><div class="carte"><h3>1. Écrire une fois</h3><div class="form" id="pub-form">' +
      champ({k: 'titre', label: 'Titre', val: P.titre, ph: 'Ex. : Stage de printemps les 20 et 21 mars'}) +
      '<div class="champ"><label for="pub-texte">Texte</label><textarea id="pub-texte" data-pub="texte" rows="9" placeholder="Votre message… (**gras** et *italique* pour le site)">' + esc(P.texte) + '</textarea></div>' +
      '<div class="btns"><button class="btn petit" data-act="pub-ia" data-m="rediger">✨ Rédiger avec l’IA</button><button class="btn petit" data-act="pub-ia" data-m="ameliorer">✨ Améliorer mon texte</button><button class="btn petit" data-act="pub-ia" data-m="hashtags">✨ Hashtags</button></div><div id="pub-ia"></div>' +
      '<div class="ligne2">' + champ({k: 'lien', label: 'Lien (facultatif)', val: P.lien, ph: 'https://yoga-therapie-04.fr/…'}) + champ({k: 'hashtags', label: 'Hashtags (Instagram)', val: P.hashtags, ph: '#yoga #stage (sinon ceux de base)'}) + '</div>' +
      '<div class="section-titre">Photos (' + P.images.length + ' / 10)</div><div class="pub-images">' + P.images.map(function (id, i) { return '<span style="position:relative"><img data-pub-img="' + id + '" alt=""><button class="btn petit" style="position:absolute;top:2px;right:2px" data-act="pub-img-retirer" data-i="' + i + '" title="Retirer">✕</button></span>'; }).join('') + '</div>' +
      '<div class="btns" style="margin-top:6px"><label class="btn petit">+ Photo<input type="file" accept="image/*" multiple data-pub-photo="1" hidden></label><select id="pub-flyer"><option value="">+ Un de mes flyers…</option>' + D().flyers.map(function (f) { return '<option value="' + f.id + '">' + esc(f.titre) + '</option>'; }).join('') + '</select></div>' +
      '</div></div>';
    h += '<div class="carte"><h3>2. Où publier</h3><div class="pub-reseaux">' + Object.keys(PUB.RESEAUX).map(function (k) {
      var pret = k === 'site' ? c.site && c.site.ok : k === 'facebook' ? c.meta && c.meta.pageId : k === 'instagram' ? c.meta && c.meta.igId : true;
      var info = k === 'site' ? (pret ? PUB.urlSite(c.site.site).replace(/^https:\/\//, '') : 'à connecter') : k === 'facebook' ? (pret ? c.meta.pageNom : 'à connecter') : k === 'instagram' ? (pret ? '@' + c.meta.igNom : 'à connecter') : 'images + texte à poster depuis le téléphone';
      return '<label class="pub-reseau' + (pret ? '' : ' off') + '"><input type="checkbox" data-pub-reseau="' + k + '"' + (P.reseaux[k] ? ' checked' : '') + (pret ? '' : ' disabled') + '> <span><b>' + esc(PUB.RESEAUX[k]) + '</b><br><small class="compte">' + esc(info) + '</small></span></label>';
    }).join('') + '</div>' + (!(c.site && c.site.ok) || !(c.meta && c.meta.pageId) ? '<p class="compte">Connectez les comptes dans l’onglet « Comptes ».</p>' : '') +
      (P.reseaux.site && c.site && (c.site.categories || []).length ? '<div class="champ"><label for="pub-cat">Catégorie du blog</label><select id="pub-cat" data-pub="categorie"><option value="">—</option>' + c.site.categories.map(function (x) { return '<option value="' + x.id + '"' + (P.categories.indexOf(x.id) >= 0 ? ' selected' : '') + '>' + esc(x.nom) + '</option>'; }).join('') + '</select></div>' : '') +
      '<h3 style="margin-top:16px">4. Quand</h3><div class="btns"><label class="coche"><input type="radio" name="pub-quand" data-pub-quand="maintenant"' + (P.quand ? '' : ' checked') + '> Maintenant</label><label class="coche"><input type="radio" name="pub-quand" data-pub-quand="plus-tard"' + (P.quand ? ' checked' : '') + '> Programmer</label>' +
      (P.quand ? '<input type="datetime-local" data-pub="quand" value="' + versLocal(P.quand) + '">' : '') + '</div>' +
      (P.quand && P.reseaux.instagram ? '<p class="compte">Instagram partira à l’heure prévue si l’application est ouverte à ce moment-là (sinon dès sa prochaine ouverture). Le site et Facebook partent tout seuls.</p>' : '') + '</div></div>';
    h += '<div class="carte" style="margin-top:16px"><div class="outils-liste"><h3 style="margin:0">3. Versions par réseau</h3><span class="esp"></span><button class="btn petit" data-act="pub-versions">' + (P.versions ? '↻ Refaire depuis le texte' : 'Préparer les versions') + '</button></div>';
    if (P.versions) {
      h += '<div class="grille g2">' + Object.keys(PUB.RESEAUX).filter(function (k) { return P.reseaux[k] || k === 'tiktok'; }).map(function (k) {
        var v = P.versions[k], t = k === 'site' ? v.html : v.texte, max = k === 'instagram' ? PUB.MAX_INSTAGRAM : k === 'tiktok' ? PUB.MAX_TIKTOK : 0;
        return '<div class="pub-version"><div class="outils-liste"><b>' + esc(PUB.RESEAUX[k]) + '</b><span class="esp"></span><button class="btn petit" data-act="pub-copier" data-k="' + k + '">Copier</button></div>' +
          (k === 'site' ? '<input data-pub-v="site.titre" value="' + esc(v.titre) + '" style="width:100%;margin-bottom:6px" aria-label="Titre de l’article">' : '') +
          '<textarea data-pub-v="' + k + (k === 'site' ? '.html' : '.texte') + '" rows="' + (k === 'site' ? 8 : 6) + '">' + esc(t) + '</textarea>' + compteur(String(t).length, max) +
          (k === 'instagram' ? '<div class="compte">' + PUB.compterHashtags(t) + ' hashtag(s) / ' + PUB.MAX_HASHTAGS_INSTAGRAM + '</div>' : '') +
          ((err[k] || []).length ? '<ul style="color:var(--bad,#B3261E);margin:4px 0">' + err[k].map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
      }).join('') + '</div>';
    } else h += '<p class="compte">Les versions (article long pour le site, texte moyen pour Facebook, légende courte avec hashtags pour Instagram) se préparent à partir du texte ; vous pouvez ensuite les retoucher une par une.</p>';
    var nbErr = Object.keys(err).reduce(function (m, k) { return m + err[k].length; }, 0), choisis = Object.keys(P.reseaux).filter(function (k) { return P.reseaux[k]; });
    h += '</div><div class="outils-liste" style="margin-top:12px"><button class="btn" data-act="pub-brouillon">Enregistrer le brouillon</button><button class="btn" data-act="pub-vider">Recommencer</button><span class="esp"></span>' +
      '<button class="btn prim" data-act="pub-envoyer"' + (cad || !P.versions || nbErr || !choisis.length ? ' disabled' : '') + '>' + (P.quand ? '🕒 Programmer' : '📣 Publier partout') + ' (' + choisis.map(function (k) { return PUB.RESEAUX[k].replace(' (préparé)', ''); }).join(', ') + ')</button></div>';
    return h;
  }
  function versLocal(ms) { var d = new Date(ms), z = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); }

  /* ================== Envoi ================== */
  function envoyer(p) {
    var c = comptes(), rap = p.rapport = p.rapport || {}, futur = p.quand && p.quand > Date.now() + 60000;
    var images = [], wpImages = [], fbIds = [];
    function noter(k, o) { rap[k] = Object.assign({quand: new Date().toISOString()}, o); O.enregistrer(); }
    return lireSecrets().then(function (s) {
      return Promise.all(p.images.map(octetsImage)).then(function (l) { images = l; }).then(function () {
        /* 1. Site */
        if (!p.reseaux.site || (rap.site && /ok|programme/.test(rap.site.etat))) return;
        var cs = Object.assign({}, c.site, {motDePasse: s.wp}), v = p.versions.site;
        return images.reduce(function (ch, im) {
          return ch.then(function () { var q = PUB.requeteWPMedia(cs, im.nom, im.type); q.octets = im.octets; return web(q); }).then(function (r) { wpImages.push({id: r.id, url: r.source_url}); });
        }, Promise.resolve()).then(function () {
          var html = v.html + wpImages.slice(1).map(function (x) { return '\n<figure><img src="' + esc(x.url) + '" alt=""></figure>'; }).join('');
          return web(PUB.requeteWPArticle(cs, {titre: v.titre, html: html, quand: futur ? p.quand : null, categories: p.categories, mediaId: wpImages[0] && wpImages[0].id}));
        }).then(function (r) { noter('site', {etat: futur ? 'programme' : 'ok', lien: r.link}); }).catch(function (e) { noter('site', {etat: 'erreur', erreur: e.message}); });
      }).then(function () {
        /* 2. Facebook */
        if (!p.reseaux.facebook || (rap.facebook && /ok|programme/.test(rap.facebook.etat))) return;
        var j = s.metaPage, page = c.meta.pageId, v = p.versions.facebook;
        return images.reduce(function (ch, im) {
          return ch.then(function () { return web(enFormulaire(PUB.requeteFBPhoto(page, j, {cachee: true}), {champ: 'source', nom: im.nom, type: im.type, octets: im.octets})); }).then(function (r) { fbIds.push(r.id); });
        }, Promise.resolve()).then(function () {
          return web(PUB.requeteFBPost(page, j, {message: v.texte, lien: images.length ? undefined : p.lien || undefined, photos: fbIds, quand: futur ? p.quand : null}));
        }).then(function (r) { noter('facebook', {etat: futur ? 'programme' : 'ok', lien: 'https://www.facebook.com/' + r.id}); }).catch(function (e) { noter('facebook', {etat: 'erreur', erreur: e.message}); });
      }).then(function () {
        /* 3. Instagram */
        if (!p.reseaux.instagram || (rap.instagram && rap.instagram.etat === 'ok')) return;
        if (futur) return noter('instagram', {etat: 'attente', info: 'Partira le ' + new Date(p.quand).toLocaleString('fr-FR') + ' si l’application est ouverte'});
        return envoyerInstagram(p, s).then(function (lien) { noter('instagram', {etat: 'ok', lien: lien}); }).catch(function (e) { noter('instagram', {etat: 'erreur', erreur: e.message}); });
      }).then(function () {
        /* 4. TikTok : préparé (images 1080 × 1920 + texte copié) */
        if (!p.reseaux.tiktok || (rap.tiktok && rap.tiktok.etat === 'prepare')) return;
        return p.images.reduce(function (ch, id, i) { return ch.then(function () { return recadrer(id, 'tiktok'); }).then(function (im) { Socle.exports.telecharger('tiktok-' + (i + 1) + '.jpg', im.blob); }); }, Promise.resolve()).then(function () {
          O.copier(p.versions.tiktok.texte, 'Texte TikTok copié');
          noter('tiktok', {etat: 'prepare', info: 'Images téléchargées et texte copié : publiez depuis l’application TikTok du téléphone.'});
        }).catch(function (e) { noter('tiktok', {etat: 'erreur', erreur: e.message}); });
      });
    }).then(function () { p.etat = PUB.etatGlobal(p); O.enregistrer(); return p; });
  }
  /* Instagram : il faut une adresse publique pour chaque image → photo Facebook non publiée (au bon rapport) */
  function envoyerInstagram(p, s) {
    var c = comptes(), j = s.metaPage, ig = c.meta.igId, page = c.meta.pageId, urls = [];
    if (!p.images.length) return Promise.reject(new Error('Instagram demande au moins une photo'));
    return p.images.slice(0, 10).reduce(function (ch, id) {
      return ch.then(function () { return recadrer(id, 'instagram'); })
        .then(function (im) { return web(enFormulaire(PUB.requeteFBPhoto(page, j, {cachee: true}), {champ: 'source', nom: im.nom, type: im.type, octets: im.octets})); })
        .then(function (r) { return web(PUB.requeteFBImages(r.id, j)); })
        .then(function (r) { var l = (r.images || []).slice().sort(function (a, b) { return b.width - a.width; }); if (!l[0]) throw new Error('Image Facebook sans adresse'); urls.push(l[0].source); });
    }, Promise.resolve()).then(function () {
      var leg = p.versions.instagram.texte;
      if (urls.length === 1) return web(PUB.requeteIGConteneur(ig, j, {imageUrl: urls[0], legende: leg})).then(function (r) { return r.id; });
      return Promise.all(urls.map(function (u) { return web(PUB.requeteIGConteneur(ig, j, {imageUrl: u, carrouselEnfant: true})).then(function (r) { return r.id; }); }))
        .then(function (enf) { return web(PUB.requeteIGCarrousel(ig, j, enf, leg)); }).then(function (r) { return r.id; });
    }).then(function (conteneur) {
      /* Instagram prépare l'image : on attend qu'il soit prêt (2 minutes au plus) */
      function etat(n) {
        return web(PUB.requeteIGEtat(conteneur, j)).then(function (r) {
          if (r.status_code === 'FINISHED') return conteneur;
          if (r.status_code === 'ERROR' || r.status_code === 'EXPIRED') throw new Error('Instagram a refusé l’image (' + r.status_code + ')');
          if (n > 24) throw new Error('Instagram met trop de temps à préparer l’image : réessayez plus tard');
          return attendre(5000).then(function () { return etat(n + 1); });
        });
      }
      return etat(0);
    }).then(function (conteneur) { return web(PUB.requeteIGPublier(ig, j, conteneur)); })
      .then(function (r) { return web(PUB.requeteIGLien(r.id, j)).then(function (x) { return x.permalink; }).catch(function () { return 'https://www.instagram.com/' + c.meta.igNom; }); });
  }
  /* File d'attente Instagram : vérifiée chaque minute tant que l'application est ouverte */
  function fileAttente() {
    if (!enLigne()) return;
    var l = PUB.aEnvoyer(D().publications, Date.now()); if (!l.length) return;
    lireSecrets().then(function (s) {
      return l.reduce(function (ch, p) {
        return ch.then(function () { return envoyerInstagram(p, s); }).then(function (lien) { p.rapport.instagram = {etat: 'ok', lien: lien, quand: new Date().toISOString()}; O.toast('Instagram : « ' + p.titre + ' » publié', 'ok'); })
          .catch(function (e) { p.rapport.instagram = {etat: 'erreur', erreur: e.message, quand: new Date().toISOString()}; O.toast('Instagram : échec pour « ' + p.titre + ' »', 'bad'); })
          .then(function () { p.etat = PUB.etatGlobal(p); O.enregistrer(); });
      }, Promise.resolve());
    }).then(majPastille);
  }
  setInterval(fileAttente, 60000); setTimeout(fileAttente, 15000);
  function majPastille() {
    var e = document.getElementById('past-pub'); if (!e) return;
    var n = D().publications.filter(function (p) { return p.etat === 'erreur' || p.etat === 'partielle'; }).length;
    e.hidden = !n; e.textContent = n;
  }

  /* ================== Historique ================== */
  var ETATS = {brouillon: ['Brouillon', 'neutre'], programmee: ['Programmée', 'info'], envoyee: ['Publiée', 'ok'], partielle: ['En partie', 'warn'], erreur: ['Erreur', 'bad']};
  function vueHistorique() {
    var l = D().publications.slice().sort(function (a, b) { return (b.cree || '').localeCompare(a.cree || ''); }).map(function (p) { return Object.assign({}, p, {etatL: (ETATS[p.etat] || ETATS.brouillon)[0], ou: Object.keys(p.reseaux || {}).filter(function (k) { return p.reseaux[k]; }).map(function (k) { return PUB.RESEAUX[k].split(' ')[0]; }).join(', ')}); });
    return O.tableau('pubs', [{k: 'cree', titre: 'Créée', html: function (x) { return CDS.dateFR((x.cree || '').slice(0, 10)); }}, {k: 'titre', titre: 'Titre'}, {k: 'ou', titre: 'Où'},
      {k: 'quand', titre: 'Programmée', html: function (x) { return x.quand ? new Date(x.quand).toLocaleString('fr-FR', {dateStyle: 'short', timeStyle: 'short'}) : ''; }},
      {k: 'etatL', titre: 'État', html: function (x) { var e = ETATS[x.etat] || ETATS.brouillon; return O.tag(e[0], e[1]); }}], l, {act: 'pub-fiche', triDefaut: 'cree', triDesc: true, vide: 'Aucune publication. Écrivez la première dans « Nouvelle publication ».', videIco: '📣'});
  }
  function fichePub(id) {
    var p = CDS.parId(D().publications, id); if (!p) return '';
    var r = p.rapport || {};
    return '<div class="btns" style="margin-bottom:12px"><button class="btn prim" data-act="pub-reprendre" data-id="' + id + '">' + (p.etat === 'brouillon' ? 'Reprendre' : 'Reprendre une copie') + '</button>' +
      (/erreur|partielle/.test(p.etat) && enLigne() ? '<button class="btn" data-act="pub-reessayer" data-id="' + id + '">Réessayer les envois en erreur</button>' : '') + '<button class="btn dang" data-act="pub-suppr" data-id="' + id + '">Supprimer</button></div>' +
      '<div class="section-titre">Rapport</div><ul class="liste-simple pub-rapport">' + Object.keys(p.reseaux || {}).filter(function (k) { return p.reseaux[k]; }).map(function (k) {
        var x = r[k] || {etat: 'aucun'}, lab = {ok: '✅ Publié', programme: '🕒 Programmé', attente: '🕒 En attente', prepare: '📦 Préparé', erreur: '❌ Erreur', aucun: '— Pas envoyé'}[x.etat];
        return '<li><span><b>' + esc(PUB.RESEAUX[k]) + '</b> : ' + lab + (x.erreur ? '<br><small style="color:var(--bad,#B3261E)">' + esc(x.erreur) + '</small>' : '') + (x.info ? '<br><small class="compte">' + esc(x.info) + '</small>' : '') + '</span>' + (x.lien ? '<span><a href="#" data-act="pub-lien" data-u="' + esc(x.lien) + '">Voir</a></span>' : '') + '</li>';
      }).join('') + '</ul><div class="section-titre">Texte</div><p style="white-space:pre-wrap">' + esc(p.texte) + '</p>';
  }

  /* ================== Comptes ================== */
  function vueComptes() {
    var c = comptes(), s = c.site || {}, m = c.meta || {}, cad = !enLigne();
    return (cad ? '<div class="carte"><b>Les comptes se connectent depuis l’application installée.</b></div>' : '') +
      '<div class="grille g2"><div class="carte"><h3>Site internet (WordPress)</h3><p class="compte">Dans l’administration du site : <b>Comptes › Profil › Mots de passe d’application</b>, tapez « Un chemin vers Soi » puis « Ajouter ». Copiez le mot de passe affiché (24 lettres) ici. Votre mot de passe habituel n’est jamais demandé.</p>' +
      '<div class="form">' + champ({k: 'site', label: 'Adresse du site', val: s.site || D().asso.site || 'https://yoga-therapie-04.fr'}) + champ({k: 'utilisateur', label: 'Identifiant WordPress', val: s.utilisateur}) +
      champ({k: 'motDePasse', label: 'Mot de passe d’application', ph: s.ok ? '•••• enregistré (laisser vide pour le garder)' : 'xxxx xxxx xxxx xxxx xxxx xxxx'}) +
      '<div class="btns"><button class="btn prim" data-act="pub-wp-tester"' + (cad ? ' disabled' : '') + '>Tester et enregistrer</button>' + (s.ok ? '<button class="btn" data-act="pub-wp-oublier">Déconnecter</button>' : '') + '</div>' +
      (s.ok ? '<p>✅ Connecté' + (s.nom ? ' en tant que ' + esc(s.nom) : '') + ' · ' + (s.categories || []).length + ' catégorie(s)</p>' + ((s.categories || []).length ? champ({k: 'categorieDefaut', label: 'Catégorie par défaut', type: 'select', options: '<option value="">—</option>' + s.categories.map(function (x) { return '<option value="' + x.id + '"' + (+s.categorieDefaut === x.id ? ' selected' : '') + '>' + esc(x.nom) + '</option>'; }).join('')}) + '<button class="btn petit" data-act="pub-wp-cat">Enregistrer la catégorie</button>' : '') : '') + '</div></div>' +
      '<div class="carte"><h3>Facebook et Instagram (Meta)</h3><ol class="compte" style="padding-left:18px"><li>Il faut une <b>Page Facebook</b> (pas un profil personnel) et, pour Instagram, un compte <b>professionnel ou créateur relié à cette Page</b> (Instagram › Paramètres › Type de compte).</li>' +
      '<li>Sur <b>developers.facebook.com</b>, créez une application de type « Entreprise » ; notez son <b>identifiant</b> et sa <b>clé secrète</b> (Paramètres › Général).</li>' +
      '<li>Dans l’« Explorateur de l’API Graph », choisissez l’application, cochez les autorisations <i>pages_show_list, pages_manage_posts, pages_read_engagement, instagram_basic, instagram_content_publish, business_management</i>, puis « Générer un jeton d’accès ». Copiez le jeton ici.</li></ol>' +
      '<div class="form">' + champ({k: 'appId', label: 'Identifiant de l’application', val: m.appId}) + champ({k: 'secret', label: 'Clé secrète de l’application', ph: m.pageId ? '•••• enregistrée' : ''}) + champ({k: 'jeton', label: 'Jeton d’accès (Explorateur)', type: 'textarea'}) +
      '<div class="btns"><button class="btn prim" data-act="pub-meta-connecter"' + (cad ? ' disabled' : '') + '>Connecter</button>' + (m.pageId ? '<button class="btn" data-act="pub-meta-oublier">Déconnecter</button>' : '') + '</div></div>' +
      (m.pageId ? '<p>✅ Page Facebook : <b>' + esc(m.pageNom) + '</b><br>' + (m.igId ? '✅ Instagram : <b>@' + esc(m.igNom) + '</b>' : '⚠️ Aucun compte Instagram professionnel n’est relié à cette Page : reliez-le dans les paramètres de la Page, puis « Connecter » à nouveau.') + '</p>' : '') + '<div id="pub-pages"></div></div></div>' +
      '<div class="carte" style="margin-top:16px"><h3>TikTok</h3><p class="compte">TikTok n’autorise la publication automatique qu’aux applications vérifiées par lui (sinon les vidéos restent privées). Le logiciel prépare donc tout : images au format 1080 × 1920 téléchargées et texte copié ; il reste à les poster depuis l’application TikTok du téléphone.</p></div>' +
      '<div class="carte" style="margin-top:16px"><h3>Couleur des bandes</h3><p class="compte">Quand une image n’a pas le bon format (Instagram, TikTok), des bandes de cette couleur sont ajoutées.</p><input type="color" data-pub-bandes="1" value="' + esc(c.couleurBandes || '#F6F4EF') + '"></div>';
  }

  /* ================== Vue ================== */
  function vuePublier() {
    var o = O.onglets('publier', [['nouvelle', 'Nouvelle publication'], ['historique', 'Historique'], ['comptes', 'Comptes']]);
    var s = O.sous('publier', 'nouvelle');
    if (s === 'historique') return o + vueHistorique();
    if (s === 'comptes') return o + vueComptes();
    return o + vueNouvelle();
  }
  function apres() {
    majPastille();
    document.querySelectorAll('img[data-pub-img]').forEach(function (im) { MEDIA.lire(im.dataset.pubImg).then(function (r) { if (r) im.src = URL.createObjectURL(r.blob); }); });
    var f = document.getElementById('pub-form'); if (!f) return;
    f.addEventListener('input', function (e) { var k = e.target.dataset.pub || e.target.name || e.target.dataset.k; if (k && ['titre', 'texte', 'lien', 'hashtags'].indexOf(k) >= 0) P[k] = e.target.value; });
  }
  function aller(onglet) { U.etat.sous.publier = onglet; U.aller('publier'); }
  document.addEventListener('input', function (e) {
    var t = e.target; if (U.etat.vue !== 'publier' || !P) return;
    if (t.dataset.pubV) { var k = t.dataset.pubV.split('.'); P.versions[k[0]][k[1]] = t.value; var cpt = t.parentNode.querySelector('.pub-compteur'); if (cpt) { var max = k[0] === 'instagram' ? PUB.MAX_INSTAGRAM : k[0] === 'tiktok' ? PUB.MAX_TIKTOK : 0; cpt.outerHTML = compteur(t.value.length, max); } }
    if (t.closest && t.closest('#pub-form')) { var c = t.dataset.pub || (t.id || '').replace(/^ch-/, ''); var nom = t.getAttribute('name') || c; ['titre', 'texte', 'lien', 'hashtags'].forEach(function (x) { if (nom === x || t.id === 'pub-' + x || t.dataset.k === x) P[x] = t.value; }); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (U.etat.vue !== 'publier') return;
    if (t.dataset.pubV) { U.rendre(); return; }
    if (t.dataset.pubReseau) { P.reseaux[t.dataset.pubReseau] = t.checked; U.rendre(); }
    if (t.dataset.pubQuand) { P.quand = t.dataset.pubQuand === 'plus-tard' ? Date.now() + 24 * 3600000 : null; U.rendre(); }
    if (t.dataset.pub === 'quand') { var ms = new Date(t.value).getTime(); if (isFinite(ms)) P.quand = ms; U.rendre(); }
    if (t.dataset.pub === 'categorie') P.categories = t.value ? [+t.value] : [];
    if (t.dataset.pubBandes) { comptes().couleurBandes = t.value; O.enregistrer(); }
    if (t.dataset.pubPhoto) {
      Array.prototype.reduce.call(t.files, function (ch, f) { return ch.then(function () { return MEDIA.preparerPhoto(f); }).then(function (b) { return MEDIA.mettre({nom: f.name, blob: b}); }).then(function (r) { if (P.images.length < 10) P.images.push(r.id); }); }, Promise.resolve()).then(function () { U.rendre(); }).catch(function (er) { O.toast(er.message, 'bad'); });
    }
    if (t.id === 'pub-flyer' && t.value) { var fl = CDS.parId(D().flyers, t.value); O.toast('Image du flyer en préparation…', 'info'); imageDeFlyer(fl, 0).then(function (id) { P.images.push(id); U.rendre(); }); }
  });
  /* Lecture du formulaire principal avant chaque action (les champs du socle ont leurs propres noms) */
  function lireForm() {
    var f = document.getElementById('pub-form'); if (!f || !P) return;
    ['titre', 'lien', 'hashtags'].forEach(function (k) { var el = f.querySelector('[data-k="' + k + '"], [name="' + k + '"], #ch-' + k); if (el) P[k] = el.value; });
    var t = document.getElementById('pub-texte'); if (t) P.texte = t.value;
  }
  function depuisStage(st, annulation) {
    var a = D().asso, per = CDS.periodeTexte(st.debut, st.fin);
    var texte = annulation ? 'Nous sommes désolés : « ' + st.titre + ' » prévu ' + per + (st.lieu ? ' à ' + st.lieu : '') + ' est annulé.\n\nLes personnes inscrites sont remboursées ou peuvent reporter leur inscription. Merci de votre compréhension.' + (a.tel ? '\n\nRenseignements : ' + a.tel : '')
      : (st.description ? st.description + '\n\n' : '') + '📅 ' + per.charAt(0).toUpperCase() + per.slice(1) + '\n📍 ' + (st.lieu || '') + (st.prix ? '\n💶 ' + String(st.prix).replace('.', ',') + ' €' + (st.acompte ? ' (acompte ' + st.acompte + ' €)' : '') : '') + (st.places ? '\n👥 ' + st.places + ' places' : '') + '\n\nInscriptions' + (a.tel ? ' : ' + a.tel : '') + (a.mail ? ' · ' + a.mail : '');
    nouveau({titre: (annulation ? 'Annulation : ' : '') + st.titre, texte: texte, lien: a.site || '', hashtags: '#stageyoga #yoga #hathayoga', source: {type: annulation ? 'annulation' : 'stage', id: st.id}});
    majVersions(true);
    var fl = !annulation && D().flyers.filter(function (f) { return f.stageId === st.id; })[0];
    U.fermerDetail && U.fermerDetail(); O.fermerDetail(); aller('nouvelle');
    if (fl) imageDeFlyer(fl, 0).then(function (id) { P.images.push(id); U.rendre(); O.toast('Le flyer du stage est joint', 'ok'); });
  }

  /* ================== Actions ================== */
  var ACT = {
    'pub-versions': function () { lireForm(); majVersions(true); U.rendre(); },
    'pub-copier': function (el) { var k = el.dataset.k, v = P.versions[k]; O.copier(k === 'site' ? v.titre + '\n\n' + CDS.texteBrut(P.texte) : v.texte, 'Texte ' + PUB.RESEAUX[k] + ' copié'); },
    'pub-img-retirer': function (el) { lireForm(); P.images.splice(+el.dataset.i, 1); U.rendre(); },
    'pub-ia': function (el) {
      lireForm(); var m = el.dataset.m, a = D().asso;
      var q = m === 'rediger' ? 'Rédige un court article chaleureux (120 à 200 mots, sans promesse de santé, sans emoji excessif) pour le site et les réseaux de l’association de yoga « ' + a.nom + ' » (Hatha yoga doux, vallée du Jabron). Sujet : « ' + (P.titre || P.texte || 'les cours de yoga') + ' ». ' + (P.texte ? 'Éléments à reprendre : ' + P.texte : '') + ' Donne seulement le texte.'
        : m === 'ameliorer' ? 'Améliore ce texte (orthographe, clarté, ton chaleureux, sans promesse de santé), même longueur, en français. Donne seulement le texte corrigé :\n\n' + P.texte
        : 'Propose 12 hashtags Instagram pertinents en français et en anglais pour ce message d’une association de yoga en Provence (Sisteron, vallée du Jabron). Une seule ligne, séparés par des espaces :\n\n' + (P.titre + '\n' + P.texte);
      O.demanderIA(q, 'pub-ia');
      var n = 0, t = setInterval(function () {
        var z = document.getElementById('pub-ia'); n++; if (!z || n > 120) return clearInterval(t);
        if (z.dataset.texte) { clearInterval(t); var x = z.dataset.texte; z.dataset.texte = ''; z.insertAdjacentHTML('beforeend', '<button class="btn petit prim" data-act="pub-ia-utiliser" data-m="' + m + '">Utiliser</button>'); z._texte = x; }
      }, 500);
    },
    'pub-ia-utiliser': function (el) { var z = document.getElementById('pub-ia'), x = z && z._texte; if (!x) return; lireForm(); if (el.dataset.m === 'hashtags') P.hashtags = x.replace(/\s+/g, ' ').trim(); else P.texte = x.trim(); P.versions = null; majVersions(true); U.rendre(); },
    'pub-brouillon': function () { lireForm(); var l = D().publications, i = l.findIndex(function (x) { return x.id === P.id; }); P.etat = 'brouillon'; if (i >= 0) l[i] = P; else l.push(P); O.enregistrer(); O.toast('Brouillon enregistré (Historique)', 'ok'); },
    'pub-vider': function () { Socle.ui.confirmer('Recommencer une publication vide ?', function () { nouveau(); U.rendre(); }); },
    'pub-envoyer': function (el) {
      lireForm(); if (!enLigne()) return;
      var err = verifierTout(), n = Object.keys(err).reduce(function (m, k) { return m + err[k].length; }, 0); if (n) { U.rendre(); return O.toast('Corrigez d’abord les points en rouge', 'warn'); }
      el.disabled = true; el.textContent = 'Envoi en cours…';
      var p = P, l = D().publications, i = l.findIndex(function (x) { return x.id === p.id; }); if (i >= 0) l[i] = p; else l.push(p);
      envoyer(p).then(function (p) {
        var bilan = Object.keys(p.rapport).map(function (k) { var x = p.rapport[k]; return PUB.RESEAUX[k] + ' : ' + ({ok: 'publié', programme: 'programmé', attente: 'en attente', prepare: 'préparé', erreur: 'erreur'})[x.etat]; }).join(' · ');
        O.toast(bilan, p.etat === 'erreur' ? 'bad' : p.etat === 'partielle' ? 'warn' : 'ok');
        nouveau(); aller('historique'); O.ouvrirDetail(p.titre, fichePub(p.id));
      });
    },
    'pub-fiche': function (el) { var p = CDS.parId(D().publications, el.dataset.id); if (p) O.ouvrirDetail(p.titre || 'Publication', fichePub(p.id)); },
    'pub-reprendre': function (el) {
      var p = CDS.parId(D().publications, el.dataset.id); if (!p) return;
      P = p.etat === 'brouillon' ? p : Object.assign(JSON.parse(JSON.stringify(p)), {id: CDS.id('pub'), cree: new Date().toISOString(), rapport: {}, etat: 'brouillon', quand: null});
      O.fermerDetail(); aller('nouvelle');
    },
    'pub-reessayer': function (el) {
      var p = CDS.parId(D().publications, el.dataset.id); if (!p) return;
      Object.keys(p.rapport).forEach(function (k) { if (p.rapport[k].etat === 'erreur') delete p.rapport[k]; });
      O.toast('Nouvel essai…', 'info'); envoyer(p).then(function () { O.ouvrirDetail(p.titre, fichePub(p.id)); U.rendre(); });
    },
    'pub-suppr': function (el) { var id = el.dataset.id; Socle.ui.confirmer('Supprimer cette publication de l’historique ? (Elle reste sur le site et les réseaux.)', function () { O.modifier(function (d) { d.publications = d.publications.filter(function (x) { return x.id !== id; }); }, 'Supprimée'); O.fermerDetail(); }); },
    'pub-lien': function (el) { if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(el.dataset.u); else window.open(el.dataset.u, '_blank'); },
    /* Raccourcis */
    'pub-stage': function (el) { var st = CDS.parId(D().stages, el.dataset.id); if (st) depuisStage(st, false); },
    'pub-annulation': function (el) { var st = CDS.parId(D().stages, el.dataset.id); if (st) depuisStage(st, true); },
    'pub-depuis-flyer': function (el) {
      var fl = CDS.parId(D().flyers, el.dataset.id); if (!fl) return;
      var st = fl.stageId ? CDS.parId(D().stages, fl.stageId) : null;
      if (st) depuisStage(st, false); else { nouveau({titre: fl.titre, texte: '', lien: D().asso.site || '', source: {type: 'flyer', id: fl.id}}); O.fermerDetail(); aller('nouvelle'); }
      imageDeFlyer(fl, 0).then(function (id) { if (P.images.indexOf(id) < 0 && !(st && P.images.length)) P.images.push(id); U.rendre(); });
    },
    'pub-depuis-doc': function (el) {
      var o = CDS.parId(D().creations, el.dataset.id); if (!o) return;
      nouveau({titre: o.titre, texte: '', lien: D().asso.site || '', source: {type: 'document', id: o.id}}); O.fermerDetail(); aller('nouvelle');
      R.preparer(o).then(function (imgs) { return new Promise(function (ok) { R.rendreCanvas(o.pages[0], 1240, 1754, 0, imgs, D()).toBlob(ok, 'image/jpeg', 0.9); }); }).then(function (b) { return MEDIA.mettre({nom: 'document.jpg', blob: b}); }).then(function (r) { P.images.push(r.id); U.rendre(); });
    },
    /* Comptes */
    'pub-wp-tester': function (el) {
      var v = O.lireForm(O.zoneDe(el)); if (!v) return;
      var c = comptes(), cs = {site: PUB.urlSite(v.site), utilisateur: v.utilisateur};
      lireSecrets().then(function (s) {
        cs.motDePasse = v.motDePasse || s.wp;
        if (!cs.site || !cs.utilisateur || !cs.motDePasse) throw new Error('Adresse, identifiant et mot de passe d’application sont nécessaires');
        return web(PUB.requeteWPTest(cs)).then(function (moi) { return web(PUB.requeteWPCategories(cs)).then(function (cats) { return [moi, cats]; }); });
      }).then(function (r) {
        c.site = {site: cs.site, utilisateur: cs.utilisateur, ok: true, nom: r[0].name, categories: (r[1] || []).map(function (x) { return {id: x.id, nom: x.name}; }), categorieDefaut: (c.site || {}).categorieDefaut || ''};
        return ecrireSecrets(function (s) { s.wp = cs.motDePasse.replace(/\s+/g, ''); });
      }).then(function () { O.enregistrer(); O.toast('Site connecté', 'ok'); U.rendre(); }).catch(function (e) { O.toast(e.message, 'bad'); });
    },
    'pub-wp-cat': function (el) { var v = O.lireForm(O.zoneDe(el)); comptes().site.categorieDefaut = v && v.categorieDefaut ? +v.categorieDefaut : ''; O.enregistrer(); O.toast('Catégorie enregistrée', 'ok'); },
    'pub-wp-oublier': function () { Socle.ui.confirmer('Déconnecter le site ?', function () { ecrireSecrets(function (s) { delete s.wp; }).then(function () { comptes().site = {}; O.enregistrer(); U.rendre(); }); }); },
    'pub-meta-connecter': function (el) {
      var v = O.lireForm(O.zoneDe(el)); if (!v) return;
      var c = comptes();
      lireSecrets().then(function (s) {
        var secret = v.secret || s.metaApp;
        if (!v.appId || !secret || !v.jeton) throw new Error('Identifiant, clé secrète et jeton sont nécessaires');
        /* Jeton de 2 heures → jeton de 60 jours → jetons de Page (sans date d'expiration) */
        return web(PUB.requeteEchangeJeton(v.appId.trim(), secret.trim(), v.jeton.trim())).then(function (r) {
          return ecrireSecrets(function (x) { x.metaApp = secret.trim(); x.metaUtilisateur = r.access_token; }).then(function () { return web(PUB.requetePages(r.access_token)); });
        });
      }).then(function (r) {
        var pages = r.data || [];
        if (!pages.length) throw new Error('Aucune Page Facebook trouvée pour ce compte (ou autorisation « pages_show_list » non cochée). Il faut une Page, pas un profil.');
        c.meta = Object.assign({}, c.meta, {appId: v.appId.trim()});
        c.pagesTrouvees = pages.map(function (p) { return {id: p.id, nom: p.name, igId: p.instagram_business_account ? p.instagram_business_account.id : '', igNom: p.instagram_business_account ? p.instagram_business_account.username : ''}; });
        secrets.__pages = {}; pages.forEach(function (p) { secrets.__pages[p.id] = p.access_token; });
        if (pages.length === 1) return ACT['pub-meta-page']({dataset: {id: pages[0].id}});
        document.getElementById('pub-pages').innerHTML = '<div class="section-titre">Choisissez la Page</div>' + c.pagesTrouvees.map(function (p) { return '<button class="btn" style="display:block;margin-bottom:6px" data-act="pub-meta-page" data-id="' + p.id + '">' + esc(p.nom) + (p.igNom ? ' · @' + esc(p.igNom) : ' · (pas d’Instagram relié)') + '</button>'; }).join('');
      }).catch(function (e) { O.toast(e.message, 'bad'); });
    },
    'pub-meta-page': function (el) {
      var c = comptes(), p = (c.pagesTrouvees || []).filter(function (x) { return x.id === el.dataset.id; })[0]; if (!p) return;
      var jeton = secrets && secrets.__pages && secrets.__pages[p.id];
      return ecrireSecrets(function (s) { delete s.__pages; s.metaPage = jeton; }).then(function () {
        c.meta = Object.assign({}, c.meta, {pageId: p.id, pageNom: p.nom, igId: p.igId, igNom: p.igNom}); delete c.pagesTrouvees; O.enregistrer();
        O.toast('Page « ' + p.nom + ' » connectée' + (p.igId ? ' avec Instagram @' + p.igNom : ' (Instagram non relié)'), p.igId ? 'ok' : 'warn'); U.rendre();
      });
    },
    'pub-meta-oublier': function () { Socle.ui.confirmer('Déconnecter Facebook et Instagram ?', function () { ecrireSecrets(function (s) { delete s.metaPage; delete s.metaUtilisateur; delete s.metaApp; }).then(function () { comptes().meta = {}; O.enregistrer(); U.rendre(); }); }); }
  };
  U.ajouterVue('publier', 'Publier', vuePublier, apres);
  U.ajouterActions(ACT);
  window.PUBLIER = {nouveau: nouveau, brouillon: function () { return P; }, envoyer: envoyer, depuisStage: depuisStage, majVersions: majVersions, verifierTout: verifierTout};
})();
