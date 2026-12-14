/*
 * Un chemin vers Soi — 1.23.0 : photos et vidéos
 *   Fiche de l'adhérent : photo d'identité (fichier ou webcam, recadrage, accord), photothèque, vidéos reçues
 *   « Fiches et séances » › Vidéothèque : importer, filmer, vidéo animée à partir d'une fiche, retoucher, lecteur (ralenti, miroir, boucle),
 *   diffusion (Google Drive, site, YouTube, code QR, Contacter) avec contrôle du droit à l'image.
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS, S = window.Socle;
  if (!U || !C || !C.ajouterVideo) return;
  var O = U.outils, esc = O.esc, VD = window.carnetVideos || null, GS = window.carnetGSheet || null;
  var V = window.CarnetV123 = {};
  function D() { return U.donnees(); }
  function PI() { return window.PICTOS; }
  function CATS() { return window.CDS_CATEGORIES_FICHES || {}; }
  var VT = V.etat = {q: '', cat: '', niveau: '', source: '', fav: '', infos: null, choixPhotos: {}, gs: null};
  function urlVideo(f) { return new URL('__videos/' + encodeURIComponent(f), location.href).toString(); }
  var MOYENS = {whatsapp: 'WhatsApp', mail: 'mail', sms: 'SMS', main: 'en main propre', qr: 'code QR'};
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }

  /* ================== Petite fenêtre (recadrage, studio, visionneuse) ================== */
  function modale(titre, html, large) {
    fermerModale();
    var m = document.createElement('div'); m.id = 'v123-modale'; m.className = 'v123-fond';
    m.innerHTML = '<div class="v123-boite' + (large ? ' large' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(titre) + '"><div class="v123-tete"><b>' + esc(titre) + '</b><button class="btn petit" data-v123="fermer" aria-label="Fermer">✕</button></div><div class="v123-corps">' + html + '</div></div>';
    m.addEventListener('click', function (e) { if (e.target === m || (e.target.dataset && e.target.dataset.v123 === 'fermer')) fermerModale(); });
    document.body.appendChild(m); return m.querySelector('.v123-corps');
  }
  function fermerModale() { arreterCamera(); if (V.studioStop) { try { V.studioStop(); } catch (e) { /* rien */ } V.studioStop = null; } var m = document.getElementById('v123-modale'); if (m) m.parentNode.removeChild(m); }
  V.fermerModale = fermerModale;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.getElementById('v123-modale') && !V.enregistrement) fermerModale(); });
  var flux = null;
  function camera(audio) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('Pas de webcam accessible ici'));
    return navigator.mediaDevices.getUserMedia({video: {width: {ideal: 1280}, height: {ideal: 720}}, audio: !!audio}).then(function (s) { flux = s; return s; }, function (e) { throw new Error(/NotFound|Overconstrained/.test(e.name) ? 'Aucune webcam trouvée : branchez-en une, ou importez une photo ou une vidéo du téléphone' : /NotAllowed|Security/.test(e.name) ? 'La webcam est refusée : autorisez-la dans les réglages de Windows (Confidentialité › Caméra)' : 'Webcam indisponible (' + e.name + ')'); });
  }
  function arreterCamera() { if (flux) { flux.getTracks().forEach(function (t) { t.stop(); }); flux = null; } }

  /* ================== 1. Photo d'identité ================== */
  var CAD = {img: null, zoom: 1, dx: 0, dy: 0, id: null};
  function dessinerCadrage() {
    var cv = document.getElementById('v123-cadre'); if (!cv || !CAD.img) return;
    var w = CAD.img.naturalWidth || CAD.img.videoWidth || CAD.img.width, h = CAD.img.naturalHeight || CAD.img.videoHeight || CAD.img.height;
    var r = C.cadrageCarre(w, h, CAD.zoom, CAD.dx, CAD.dy), x = cv.getContext('2d');
    x.clearRect(0, 0, cv.width, cv.height); x.drawImage(CAD.img, r.x, r.y, r.cote, r.cote, 0, 0, cv.width, cv.height);
  }
  function ouvrirCadrage(img, id) {
    CAD.img = img; CAD.zoom = 1; CAD.dx = 0; CAD.dy = 0; CAD.id = id;
    var a = C.parId(D().adherents, id);
    var z = modale('Photo de ' + C.nomComplet(a), '<div class="v123-cadrage"><canvas id="v123-cadre" width="320" height="320" aria-label="Aperçu de la photo recadrée"></canvas><div class="form">' +
      '<div class="champ"><label for="v123-zoom">Zoom</label><input type="range" id="v123-zoom" min="1" max="4" step="0.05" value="1"></div>' +
      '<div class="champ"><label for="v123-dx">Gauche ↔ droite</label><input type="range" id="v123-dx" min="-1" max="1" step="0.02" value="0"></div>' +
      '<div class="champ"><label for="v123-dy">Haut ↕ bas</label><input type="range" id="v123-dy" min="-1" max="1" step="0.02" value="0"></div>' +
      '<label class="coche"><input type="checkbox" id="v123-accord"> La personne est d’accord pour que sa photo soit gardée dans le fichier de l’association</label>' +
      '<p class="compte">La photo sert seulement dans le logiciel (fiche, listes, pointage). Elle est effacée avec la fiche.</p>' +
      '<div class="btns"><button class="btn prim" data-v123="garder-photo">Garder</button><button class="btn" data-v123="fermer">Annuler</button></div></div></div>');
    ['zoom', 'dx', 'dy'].forEach(function (k) { var i = z.querySelector('#v123-' + k); i.oninput = function () { CAD[k] = +i.value; dessinerCadrage(); }; });
    dessinerCadrage();
    z.querySelector('[data-v123="garder-photo"]').onclick = function () {
      var acc = z.querySelector('#v123-accord').checked;
      var c2 = document.createElement('canvas'); c2.width = c2.height = C.TAILLE_MINI; var w = CAD.img.naturalWidth || CAD.img.videoWidth, h = CAD.img.naturalHeight || CAD.img.videoHeight, r = C.cadrageCarre(w, h, CAD.zoom, CAD.dx, CAD.dy);
      c2.getContext('2d').drawImage(CAD.img, r.x, r.y, r.cote, r.cote, 0, 0, C.TAILLE_MINI, C.TAILLE_MINI);
      var mini = c2.toDataURL('image/jpeg', 0.8);
      if (O.modifier(function (d) { C.photoIdentite(d, CAD.id, {mini: mini, accord: acc}, O.auj()); }, 'Photo enregistrée')) { fermerModale(); rouvrirFiche(CAD.id); }
    };
  }
  function rouvrirFiche(id) { if (U.ouvrirAdherent) U.ouvrirAdherent(id); else U.rendre(); }
  function photoDepuisFichier(fichier, id) {
    if (!/^image\//.test(fichier.type)) return O.toast('Choisissez une photo (JPEG ou PNG)', 'warn');
    var u = URL.createObjectURL(fichier), im = new Image();
    im.onload = function () { ouvrirCadrage(im, id); }; im.onerror = function () { URL.revokeObjectURL(u); O.toast('Photo illisible (format HEIC de l’iPhone ? Enregistrez-la en JPEG)', 'bad'); };
    im.src = u;
  }
  function photoWebcam(id, suite) {
    var z = modale('Webcam', '<div class="v123-webcam"><video id="v123-cam" autoplay playsinline muted></video><div class="btns"><button class="btn prim" data-v123="declic">📸 Prendre la photo</button><button class="btn" data-v123="fermer">Annuler</button></div></div>');
    camera(false).then(function (s) {
      var vid = z.querySelector('#v123-cam'); vid.srcObject = s;
      z.querySelector('[data-v123="declic"]').onclick = function () {
        var c = document.createElement('canvas'); c.width = vid.videoWidth; c.height = vid.videoHeight; c.getContext('2d').drawImage(vid, 0, 0);
        arreterCamera();
        if (suite) return c.toBlob(function (b) { fermerModale(); suite(b); }, 'image/jpeg', 0.9);
        var im = new Image(); im.onload = function () { ouvrirCadrage(im, id); }; im.src = c.toDataURL('image/jpeg', 0.92);
      };
    }, function (e) { fermerModale(); O.toast(e.message, 'bad'); });
  }

  /* ================== 2. Photothèque de l'adhérent ================== */
  function imgMedia(id, cls) { return '<img class="' + (cls || '') + '" data-media="' + esc(id) + '" alt="">'; }
  function remplirMedias(z) { (z || document).querySelectorAll('img[data-media]').forEach(function (im) { if (im.dataset.rempli) return; im.dataset.rempli = '1'; if (window.MEDIA && MEDIA.image) MEDIA.image(im.dataset.media).then(function (x) { if (x) im.src = x.src; }); }); }
  V.remplirMedias = remplirMedias;
  function ajouterPhotos(fichiers, id, type) {
    var l = Array.prototype.slice.call(fichiers || []).filter(function (f) { return /^image\//.test(f.type); }); if (!l.length) return;
    var n = 0;
    (function suivant(i) {
      if (i >= l.length) { O.toast(n + ' photo(s) ajoutée(s)', 'ok'); return rouvrirFiche(id); }
      MEDIA.preparerPhoto(l[i]).then(function (b) { return MEDIA.mettre({nom: 'adh-' + id + '-' + l[i].name.slice(0, 60), blob: b}); }).then(function (rec) {
        var dt = l[i].lastModified ? new Date(l[i].lastModified).toISOString().slice(0, 10) : O.auj();
        if (O.modifier(function (d) { C.ajouterPhotoAdherent(d, id, {id: rec.id, date: dt, type: type || 'posture'}, O.auj()); })) n++; else MEDIA.supprimer(rec.id);
        suivant(i + 1);
      }, function (e) { O.toast(e.message, 'bad'); suivant(i + 1); });
    })(0);
  }
  V.sectionAdherent = function (a) {
    var ph = C.photosAdherent(D(), a.id), vd = C.videosAdherent(D(), a.id), choix = Object.keys(VT.choixPhotos).filter(function (k) { return VT.choixPhotos[k]; });
    var h = '<div class="section-titre">Photo et vidéos</div><div class="v123-identite">' + (a.photo ? '<img src="' + esc(a.photo.mini) + '" alt="Photo de ' + esc(C.nomComplet(a)) + '" class="v123-id-img">' : '<span class="avatar grand">' + esc(((a.prenom || '?')[0] + (a.nom || '')[0] || '').toUpperCase()) + '</span>') +
      '<div class="btns"><label class="btn petit">' + (a.photo ? 'Changer la photo' : 'Ajouter la photo') + '<input type="file" accept="image/*" data-v123-id="' + a.id + '" hidden></label><button class="btn petit" data-act="v123-webcam-id" data-id="' + a.id + '">📷 Webcam</button>' + (a.photo ? '<button class="btn petit" data-act="v123-retirer-id" data-id="' + a.id + '">Retirer la photo</button>' : '') + '</div></div>';
    h += '<div class="v123-sous">Photothèque (' + ph.length + ')' + '<span class="esp"></span><label class="btn petit">+ Photos<input type="file" accept="image/*" multiple data-v123-photos="' + a.id + '" hidden></label><button class="btn petit" data-act="v123-webcam-photo" data-id="' + a.id + '">📷</button>' + (choix.length === 2 ? '<button class="btn petit prim" data-act="v123-comparer" data-id="' + a.id + '">Comparer les 2</button>' : '') + '</div>';
    h += ph.length ? '<div class="v123-galerie">' + ph.map(function (p) { return '<figure><button class="v123-vignette" data-act="v123-photo" data-id="' + a.id + '" data-p="' + p.id + '" title="' + esc(p.legende || '') + '">' + imgMedia(p.id) + '</button><figcaption><label><input type="checkbox" data-v123-choix="' + p.id + '"' + (VT.choixPhotos[p.id] ? ' checked' : '') + ' aria-label="Choisir pour comparer"> ' + dfr(p.date) + '</label><small>' + esc(C.TYPES_PHOTO[p.type]) + '</small></figcaption></figure>'; }).join('') + '</div><p class="compte">Cochez deux photos pour les comparer côte à côte.' + (a.image ? '' : ' Sans droit à l’image : envoi seulement à la personne elle-même.') + '</p>' : '<p class="compte">Postures, progrès, stages, documents photographiés… rangés par date.</p>';
    h += '<div class="v123-sous">Vidéos<span class="esp"></span><button class="btn petit" data-act="v123-envoyer-a" data-id="' + a.id + '">Envoyer une vidéo</button></div>';
    h += vd.envoyees.length || vd.apparait.length ? '<ul class="liste-simple">' + vd.envoyees.slice(0, 15).map(function (e) { return '<li><span>🎬 <a href="#" data-act="v123-video" data-id="' + e.video.id + '">' + esc(e.video.titre) + '</a></span><small class="compte">envoyée le ' + dfr(e.date) + ' · ' + esc(MOYENS[e.moyen] || e.moyen) + '</small></li>'; }).join('') +
      vd.apparait.map(function (v) { return '<li><span>👤 <a href="#" data-act="v123-video" data-id="' + v.id + '">' + esc(v.titre) + '</a></span><small class="compte">apparaît dans la vidéo</small></li>'; }).join('') + '</ul>' : '<p class="compte">Aucune vidéo envoyée pour l’instant.</p>';
    return h;
  };
  function ouvrirPhoto(id, pid) {
    var a = C.parId(D().adherents, id), p = (a.photos || []).filter(function (x) { return x.id === pid; })[0]; if (!p) return;
    var z = modale('Photo de ' + C.nomComplet(a), '<div class="v123-visionneuse">' + imgMedia(p.id, 'v123-grande') + '<div class="form v123-form-photo">' +
      '<div class="ligne3">' + O.champ({k: 'date', label: 'Date', type: 'date', val: p.date}) + O.champ({k: 'type', label: 'Type', type: 'select', options: O.options(C.TYPES_PHOTO, p.type)}) + O.champ({k: 'legende', label: 'Légende', val: p.legende}) + '</div>' +
      '<div class="btns"><button class="btn prim" data-v123="photo-enr">Enregistrer</button><button class="btn" data-v123="photo-copie">Enregistrer une copie</button><button class="btn" data-v123="photo-envoyer">✉ Envoyer à ' + esc(a.prenom || 'la personne') + '</button><button class="btn danger" data-v123="photo-suppr">Supprimer</button></div></div></div>', true);
    remplirMedias(z);
    z.querySelector('[data-v123="photo-enr"]').onclick = function () { var v = O.lireForm(z.querySelector('.v123-form-photo')); if (v && O.modifier(function (d) { C.modifierPhotoAdherent(d, id, pid, v); }, 'Photo enregistrée')) { fermerModale(); rouvrirFiche(id); } };
    z.querySelector('[data-v123="photo-copie"]').onclick = function () { MEDIA.lire(pid).then(function (r) { if (r && r.blob && S) S.exports.telecharger(('photo-' + (a.prenom || '') + '-' + p.date).replace(/[^\w-]+/g, '-') + '.jpg', r.blob); }); };
    z.querySelector('[data-v123="photo-envoyer"]').onclick = function () {
      var dr = C.droitsPhotoAdherent(D(), id, [id]); if (!dr.ok) return O.toast(dr.message, 'bad');
      MEDIA.lire(pid).then(function (r) {
        if (!r || !r.blob) return O.toast('Photo absente de cet ordinateur', 'bad');
        var fr = new FileReader(); fr.onload = function () {
          V.pieces['photo:' + pid] = {nom: 'photo-' + p.date + '.jpg', base64: String(fr.result).split(',')[1], blob: r.blob, excel: false, titre: 'Photo du ' + dfr(p.date)};
          var CV = window.CarnetV114 && CarnetV114.etat; if (!CV) return;
          CV.type = 'choix'; CV.ids = [id]; CV.piece = 'photo:' + pid; CV.modele = 'libre'; CV.sujet = 'Votre photo du ' + dfr(p.date); CV.texte = 'Bonjour {prénom},\n\nVoici la photo prise le ' + dfr(p.date) + (p.legende ? ' (' + p.legende + ')' : '') + '.\n\nBelle pratique,\n' + (((D().asso || {}).responsable || '').split(' ')[0] || '');
          fermerModale(); O.fermerDetail && O.fermerDetail(); U.etat.sous.contacter = 'groupe'; U.aller('contacter'); U.rendre();
        }; fr.readAsDataURL(r.blob);
      });
    };
    z.querySelector('[data-v123="photo-suppr"]').onclick = function () { S.ui.confirmer('Supprimer cette photo ?', function () { if (O.modifier(function (d) { C.retirerPhotoAdherent(d, id, pid); }, 'Photo supprimée')) { MEDIA.supprimer(pid); delete VT.choixPhotos[pid]; fermerModale(); rouvrirFiche(id); } }); };
  }
  V.pieces = {};

  /* ================== 3. Vidéothèque ================== */
  function infos() { if (!VD) return Promise.resolve(null); return VD.infos().then(function (r) { VT.infos = r && r.ok ? r : null; return VT.infos; }, function () { return null; }); }
  function vignetteEtDuree(fichier) {
    return new Promise(function (ok) {
      var v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = urlVideo(fichier);
      var fini = false, fin = function (r) { if (!fini) { fini = true; v.removeAttribute('src'); v.load(); ok(r); } };
      setTimeout(function () { fin({duree: 0, vignette: ''}); }, 15000);
      v.onloadedmetadata = function () { var d = isFinite(v.duration) ? v.duration : 0; v.currentTime = Math.min(1.5, d / 3 || 0); v.onseeked = function () {
        try { var c = document.createElement('canvas'), k = 320 / (v.videoWidth || 320); c.width = 320; c.height = Math.round((v.videoHeight || 180) * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
          c.toBlob(function (b) { if (!b) return fin({duree: d, vignette: ''}); MEDIA.mettre({nom: 'vignette-' + fichier + '.jpg', blob: b}).then(function (rec) { fin({duree: d, vignette: rec.id}); }, function () { fin({duree: d, vignette: ''}); }); }, 'image/jpeg', 0.8);
        } catch (e) { fin({duree: d, vignette: ''}); } }; };
      v.onerror = function () { fin({duree: 0, vignette: ''}); };
    });
  }
  /* Une vidéo arrivée dans le dossier (importée ou enregistrée) → rangée avec sa vignette et sa durée */
  function ranger(r, x) {
    return vignetteEtDuree(r.fichier).then(function (vi) {
      var v = null;
      if (!O.modifier(function (d) { v = C.ajouterVideo(d, Object.assign({fichier: r.fichier, taille: r.taille, duree: vi.duree, vignette: vi.vignette, origine: r.origine}, x), O.auj()); })) { VD.supprimer(r.fichier); return null; }
      return v;
    });
  }
  function importer(fichiers) {
    if (!VD) return O.toast('Dans l’application seulement', 'info');
    return importerChemins(Array.prototype.slice.call(fichiers || []).map(function (f) { return {chemin: VD.chemin(f), nom: f.name}; }));
  }
  /* [{chemin, nom}] → vidéos copiées dans le dossier Vidéos et rangées */
  function importerChemins(l) {
    if (!l.length) return Promise.resolve(0);
    var n = 0; O.toast('Import de ' + l.length + ' vidéo(s)…', 'info');
    return new Promise(function (fini) {
      (function suivant(i) {
        if (i >= l.length) { O.toast(n + ' vidéo(s) rangée(s)', n ? 'ok' : 'warn'); infos().then(U.rendre); return fini(n); }
        var x = l[i]; if (!x.chemin) { O.toast(x.nom + ' : fichier introuvable', 'bad'); return suivant(i + 1); }
        VD.importer({chemin: x.chemin}).then(function (r) {
          if (!r || !r.ok) { O.toast(x.nom + ' : ' + ((r && r.erreur) || 'import impossible'), 'bad'); return suivant(i + 1); }
          return ranger(r, {titre: String(x.nom || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 120) || 'Vidéo', source: 'import'}).then(function (v) { if (v) n++; suivant(i + 1); });
        }, function (e) { O.toast(e.message, 'bad'); suivant(i + 1); });
      })(0);
    });
  }
  V.importerChemins = importerChemins;
  function vueVideos() {
    var d = D(), l = C.filtrerVideos(d, VT), inf = VT.infos, tot = C.placeVideos(d);
    if (VD && !inf) infos().then(function (x) { if (x && U.etat.vue === 'bibliotheque' && U.etat.sous.bibliotheque === 'videos') U.rendre(); });
    var h = '<div class="carte"><div class="v114-ligne">' + (VD ? '<label class="btn prim">⬆ Importer des vidéos<input type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm" multiple data-v123-import hidden></label><button class="btn" data-act="v123-filmer">🎥 Filmer avec la webcam</button><button class="btn" data-act="v123-depuis-fiche">✨ À partir d’une fiche</button>' : '<p class="alerte info">Les vidéos restent sur le PC : elles se regardent, se créent et s’envoient dans l’application. Ici, seule la liste est visible.</p>') +
      '<span class="esp"></span>' + (VD ? '<button class="btn" data-act="v123-copier">Copier les vidéos (clé USB…)</button>' : '') + '<button class="btn" data-act="v123-excel">Excel</button></div>' +
      '<p class="compte">' + (d.videos || []).length + ' vidéo(s) · ' + C.formatTaille(tot) + (inf && inf.libre != null ? ' · ' + C.formatTaille(inf.libre) + ' libres sur le disque' : '') + (inf ? ' — dossier : ' + esc(inf.dossier) : '') + '</p>' +
      (inf && C.alerteDisque(inf.libre) ? '<p class="alerte warn">Il reste moins de 5 Go sur le disque : copiez des vidéos sur une clé ou un disque, puis supprimez celles dont vous n’avez plus besoin.</p>' : '') + '</div>';
    h += '<div class="outils-liste"><input type="search" id="v123-q" placeholder="Chercher (titre, postures, mots-clés)…" value="' + esc(VT.q) + '"><select data-v123-f="cat"><option value="">Toutes les catégories</option>' + O.options(CATS(), VT.cat) + '</select><select data-v123-f="niveau"><option value="">Tous niveaux</option>' + O.options(C.NIVEAUX_VIDEO, VT.niveau) + '</select><select data-v123-f="source"><option value="">Toutes origines</option>' + O.options(C.SOURCES_VIDEO, VT.source) + '</select><select data-v123-f="fav"><option value="">Toutes</option><option value="1"' + (VT.fav ? ' selected' : '') + '>★ Favorites</option></select><span class="compte">' + l.length + ' vidéo(s)</span></div>';
    h += l.length ? '<div class="v123-videos">' + l.map(function (v) { var dr = C.droitsVideo(d, v); return '<button class="v123-carte-video" data-act="v123-video" data-id="' + v.id + '"><div class="v123-vig">' + (v.vignette ? imgMedia(v.vignette) : '<span>🎬</span>') + '<span class="v123-duree">' + C.formatDuree(v.duree) + '</span></div><b>' + (C.estFavori(d, v.id) ? '★ ' : '') + esc(v.titre) + '</b><small>' + esc(C.NIVEAUX_VIDEO[v.niveau]) + ' · ' + esc(C.SOURCES_VIDEO[v.source]) + (C.lienVideo(v) ? ' · 🔗' : '') + (!dr.ok ? ' · 🔒' : '') + '</small></button>'; }).join('') + '</div>' :
      '<div class="vide"><div class="gros">🎬</div><p>' + ((d.videos || []).length ? 'Aucune vidéo avec ces filtres.' : 'Pas encore de vidéo. Importez celles du téléphone, filmez avec la webcam, ou créez une vidéo animée à partir d’une fiche d’exercice.') + '</p></div>';
    return h;
  }
  V.vue = vueVideos;
  function lecteur(v) {
    if (!VD) return '<p class="alerte info">Vidéo rangée sur le PC : à regarder dans l’application.</p>';
    return '<div class="v123-lecteur"><video id="v123-lec" src="' + esc(urlVideo(v.fichier)) + '" controls preload="metadata" playsinline></video>' +
      '<div class="btns v123-commandes"><span class="compte">Vitesse</span>' + [0.5, 0.75, 1].map(function (x) { return '<button class="btn petit" data-v123-vit="' + x + '"' + (x === 1 ? ' aria-pressed="true"' : '') + '>×' + String(x).replace('.', ',') + '</button>'; }).join('') +
      '<button class="btn petit" data-v123-cmd="miroir" aria-pressed="false">⇋ Miroir</button><button class="btn petit" data-v123-cmd="a">Début de boucle</button><button class="btn petit" data-v123-cmd="b">Fin de boucle</button><button class="btn petit" data-v123-cmd="sans">Sans boucle</button><button class="btn petit" data-v123-cmd="plein">⛶ Plein écran</button><span class="compte" id="v123-boucle"></span></div></div>';
  }
  var BOUCLE = {a: null, b: null};
  function brancherLecteur(z) {
    var vi = z.querySelector('#v123-lec'); if (!vi) return; BOUCLE.a = BOUCLE.b = null;
    vi.ontimeupdate = function () { if (BOUCLE.a != null && BOUCLE.b != null && vi.currentTime >= BOUCLE.b) vi.currentTime = BOUCLE.a; };
    z.querySelectorAll('[data-v123-vit]').forEach(function (b) { b.onclick = function () { vi.playbackRate = +b.dataset.v123Vit; z.querySelectorAll('[data-v123-vit]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); }; });
    var info = z.querySelector('#v123-boucle'), maj = function () { info.textContent = BOUCLE.a != null ? 'Boucle ' + C.formatDuree(BOUCLE.a) + (BOUCLE.b != null ? ' → ' + C.formatDuree(BOUCLE.b) : ' → …') : ''; };
    z.querySelectorAll('[data-v123-cmd]').forEach(function (b) { b.onclick = function () {
      var c = b.dataset.v123Cmd;
      if (c === 'miroir') { var on = !vi.classList.contains('miroir'); vi.classList.toggle('miroir', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
      if (c === 'a') { BOUCLE.a = vi.currentTime; if (BOUCLE.b != null && BOUCLE.b <= BOUCLE.a) BOUCLE.b = null; }
      if (c === 'b') { if (BOUCLE.a == null) BOUCLE.a = 0; if (vi.currentTime > BOUCLE.a + 0.5) { BOUCLE.b = vi.currentTime; vi.currentTime = BOUCLE.a; vi.play(); } else O.toast('La fin de la boucle doit être après le début', 'warn'); }
      if (c === 'sans') BOUCLE.a = BOUCLE.b = null;
      if (c === 'plein' && vi.requestFullscreen) vi.requestFullscreen();
      maj();
    }; });
  }
  function ficheVideo(id) {
    var d = D(), v = C.parId(d.videos || [], id); if (!v) return '';
    var dr = C.droitsVideo(d, v), l = v.liens || {}, fiches = (d.fiches || []).filter(function (f) { return f.blocs; });
    var gens = d.adherents.filter(function (a) { return a.statut !== 'ancien' || v.personnes.indexOf(a.id) >= 0; }).sort(function (x, y) { return C.nomComplet(x).localeCompare(C.nomComplet(y), 'fr'); });
    return lecteur(v) +
      '<p class="compte">' + esc(C.SOURCES_VIDEO[v.source]) + ' le ' + dfr(v.cree) + ' · ' + C.formatDuree(v.duree) + ' · ' + C.formatTaille(v.taille) + (v.origine ? ' · fichier d’origine : ' + esc(v.origine) : '') + '</p>' +
      '<div class="form v123-form-video">' + O.champ({k: 'titre', label: 'Titre', val: v.titre, req: true}) +
      '<div class="ligne3">' + O.champ({k: 'cat', label: 'Catégorie', type: 'select', options: O.options(CATS(), v.cat)}) + O.champ({k: 'niveau', label: 'Niveau', type: 'select', options: O.options(C.NIVEAUX_VIDEO, v.niveau)}) + O.champ({k: 'ficheId', label: 'Fiche liée', type: 'select', options: '<option value="">—</option>' + fiches.map(function (f) { return '<option value="' + f.id + '"' + (f.id === v.ficheId ? ' selected' : '') + '>' + esc(f.titre) + '</option>'; }).join('')}) + '</div>' +
      O.champ({k: 'mots', label: 'Mots-clés', val: (v.mots || []).join(', ')}) + O.champ({k: 'notes', label: 'Description (sert aussi pour YouTube)', type: 'textarea', val: v.notes}) +
      '<details' + (v.poses.length ? ' open' : '') + '><summary>Postures montrées (' + v.poses.length + ')</summary><div class="v123-chips">' + (PI() ? PI().cles().map(function (k) { return '<label class="v123-chip"><input type="checkbox" data-v123-pose="' + k + '"' + (v.poses.indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(PI().liste[k].nom) + '</label>'; }).join('') : '') + '</div></details>' +
      '<details' + (v.personnes.length ? ' open' : '') + '><summary>Personnes visibles dans la vidéo (' + v.personnes.length + ')</summary><p class="compte">Cochez chaque adhérent qu’on voit : sans son droit à l’image, la vidéo ne peut pas être diffusée.</p><div class="v123-chips">' + gens.map(function (a) { return '<label class="v123-chip"><input type="checkbox" data-v123-pers="' + a.id + '"' + (v.personnes.indexOf(a.id) >= 0 ? ' checked' : '') + '> ' + esc(C.nomComplet(a)) + (a.image ? '' : ' 🔒') + '</label>'; }).join('') + '</div></details>' +
      '<div class="btns"><button class="btn prim" data-act="v123-video-enr" data-id="' + v.id + '">Enregistrer</button><button class="btn" data-act="v123-fav" data-id="' + v.id + '">' + (C.estFavori(d, v.id) ? '★ Favorite' : '☆ Favorite') + '</button>' + (VD ? '<button class="btn" data-act="v123-retoucher" data-id="' + v.id + '">✂ Retoucher</button><button class="btn" data-act="v123-montrer" data-id="' + v.id + '">Montrer le fichier</button>' : '') + '<button class="btn danger" data-act="v123-video-suppr" data-id="' + v.id + '">Supprimer</button></div></div>' +
      '<div class="section-titre">Diffuser</div>' + (dr.ok ? '' : '<p class="alerte bad">' + esc(dr.message) + '</p>') +
      '<ul class="liste-simple v123-diff">' +
      '<li><span><b>Google Drive</b>' + (l.drive ? ' — <a href="#" data-act="v123-lien" data-u="' + esc(l.drive) + '">lien</a>' : '') + '<br><small class="compte">Lien à envoyer par WhatsApp, SMS ou mail.</small></span><button class="btn petit" data-act="v123-drive" data-id="' + v.id + '"' + (dr.ok && VD ? '' : ' disabled') + '>' + (l.drive ? 'Redéposer' : 'Déposer') + '</button></li>' +
      '<li><span><b>Site yoga-therapie-04.fr</b>' + (l.site ? ' — <a href="#" data-act="v123-lien" data-u="' + esc(l.site) + '">lien</a>' : '') + '<br><small class="compte">Dans la médiathèque du site (taille limitée par l’hébergeur).</small></span><button class="btn petit" data-act="v123-site" data-id="' + v.id + '"' + (dr.ok && VD ? '' : ' disabled') + '>Envoyer</button></li>' +
      '<li><span><b>YouTube</b> (non répertoriée)' + (l.youtube ? ' — <a href="#" data-act="v123-lien" data-u="' + esc(l.youtube) + '">lien</a>' : '') + '<br><small class="compte">Titre et description prêts à coller ; YouTube Studio s’ouvre.</small></span><button class="btn petit" data-act="v123-youtube" data-id="' + v.id + '"' + (dr.ok ? '' : ' disabled') + '>Préparer</button></li>' +
      '<li><span><b>Code QR sur une fiche</b><br><small class="compte">Ajoute un bloc « Vidéo » à la fiche liée (ou à une nouvelle fiche).</small></span><button class="btn petit" data-act="v123-qr" data-id="' + v.id + '"' + (dr.ok && C.lienVideo(v) ? '' : ' disabled title="Déposez d’abord la vidéo (Drive, site ou YouTube)"') + '>Mettre sur la fiche</button></li>' +
      '<li><span><b>Envoyer à des adhérents</b><br><small class="compte">Le lien part depuis Contacter ; l’envoi est noté dans leur fiche.</small></span><button class="btn petit prim" data-act="v123-envoyer" data-id="' + v.id + '"' + (dr.ok && C.lienVideo(v) ? '' : ' disabled title="Déposez d’abord la vidéo (Drive, site ou YouTube)"') + '>Choisir</button></li></ul>' +
      '<div class="form"><div class="ligne2">' + O.champ({k: 'lien_youtube', label: 'Lien YouTube (après dépôt)', val: l.youtube || '', ph: 'https://youtu.be/…'}) + '<div class="champ"><label>&nbsp;</label><button class="btn" data-act="v123-lien-yt" data-id="' + v.id + '">Garder le lien</button></div></div></div>' +
      ((v.envois || []).length ? '<div class="section-titre">Envois (' + v.envois.length + ')</div><ul class="liste-simple">' + v.envois.slice().reverse().slice(0, 20).map(function (e) { return '<li><span>' + dfr(e.date) + ' · ' + esc(MOYENS[e.moyen] || e.moyen) + '</span><small class="compte">' + esc(e.ids.map(function (i) { var a = C.parId(d.adherents, i); return a ? C.nomComplet(a) : '?'; }).join(', ')) + '</small></li>'; }).join('') + '</ul>' : '');
  }
  function ouvrirVideo(id) { var v = C.parId(D().videos || [], id); if (!v) return; O.ouvrirDetail(v.titre, ficheVideo(id)); var z = document.getElementById('detail-contenu'); remplirMedias(z); brancherLecteur(z); }
  V.ouvrirVideo = ouvrirVideo;

  /* ================== 4. Studio : enregistrer un canevas (webcam, fiche, retouche) ================== */
  function formatEnregistrement() {
    var l = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    for (var i = 0; i < l.length; i++) if (window.MediaRecorder && MediaRecorder.isTypeSupported(l[i])) return {mime: l[i], ext: /mp4/.test(l[i]) ? 'mp4' : 'webm'};
    return null;
  }
  V.formatEnregistrement = formatEnregistrement;
  function enregistreur(canvas, pistesSon) {
    var f = formatEnregistrement(); if (!f) throw new Error('Enregistrement vidéo impossible sur cet ordinateur');
    var s = canvas.captureStream(30); (pistesSon || []).forEach(function (t) { s.addTrack(t); });
    var morceaux = [], rec = new MediaRecorder(s, {mimeType: f.mime, videoBitsPerSecond: 3500000});
    rec.ondataavailable = function (e) { if (e.data && e.data.size) morceaux.push(e.data); };
    return {f: f, rec: rec, fin: function () { return new Promise(function (ok) { rec.onstop = function () { ok(new Blob(morceaux, {type: f.mime.split(';')[0]})); }; if (rec.state !== 'inactive') rec.stop(); else ok(new Blob(morceaux)); }); }};
  }
  function garderEnregistrement(blob, ext, x) {
    if (!VD) return Promise.reject(new Error('Dans l’application seulement'));
    if (!blob || blob.size < 1000) return Promise.reject(new Error('Enregistrement vide'));
    return blob.arrayBuffer().then(function (ab) { return VD.ecrire({ext: ext, octets: ab}); }).then(function (r) {
      if (!r || !r.ok) throw new Error((r && r.erreur) || 'Enregistrement impossible');
      return ranger(r, x);
    });
  }
  var LOGO = null; (function () { var im = new Image(); im.onload = function () { LOGO = im; }; im.src = 'logo-association.png'; })();
  function accent() { return (getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#4A7C6F').trim() || '#4A7C6F'; }
  function bandeau(x, W, H, texte, couleur) {
    x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, H - 70, W, 70);
    x.fillStyle = '#fff'; x.font = '600 30px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texte, W / 2, H - 35, W - 60);
  }
  function logoCoin(x, W) { if (LOGO) { var h = 70, w = h * LOGO.width / LOGO.height; x.globalAlpha = 0.9; x.drawImage(LOGO, W - w - 20, 16, w, h); x.globalAlpha = 1; } }
  function texteCentre(x, t, y, taille, couleur, poids, W) { x.fillStyle = couleur; x.font = (poids || '600') + ' ' + taille + 'px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; var mots = String(t).split(' '), l = [], c = ''; mots.forEach(function (m) { var e = c ? c + ' ' + m : m; if (x.measureText(e).width > W - 120 && c) { l.push(c); c = m; } else c = e; }); if (c) l.push(c); l.forEach(function (s, i) { x.fillText(s, W / 2, y + (i - (l.length - 1) / 2) * taille * 1.25); }); }

  /* --- a. Filmer avec la webcam --- */
  V.filmer = function () {
    if (!VD) return O.toast('Dans l’application seulement', 'info');
    var z = modale('Filmer avec la webcam', '<div class="v123-studio"><canvas id="v123-toile" width="1280" height="720"></canvas><div class="form v114-ligne">' +
      '<div class="champ"><label for="v123-titre-film">Titre à l’écran</label><input id="v123-titre-film" placeholder="ex. Le chat-vache"></div><label class="coche"><input type="checkbox" id="v123-micro" checked> Micro (expliquer en même temps)</label><label class="coche"><input type="checkbox" id="v123-logo" checked> Logo</label><span class="esp"></span>' +
      '<span id="v123-chrono" class="v123-chrono">0:00</span><button class="btn prim" data-v123="rec">● Enregistrer</button></div><p class="compte">Placez-vous dans le cadre, puis « Enregistrer » : un compte à rebours de 3 secondes vous laisse le temps de vous installer. « Arrêter » termine la vidéo.</p></div>', true);
    var toile = z.querySelector('#v123-toile'), x = toile.getContext('2d'), vid = document.createElement('video'); vid.muted = true; vid.playsInline = true;
    var etat = {rebours: 0, debut: 0, rec: null, anim: 0};
    camera(true).then(function (s) {
      vid.srcObject = s; vid.play();
      (function dessiner() {
        var W = 1280, H = 720; x.fillStyle = '#111'; x.fillRect(0, 0, W, H);
        if (vid.videoWidth) { var k = Math.max(W / vid.videoWidth, H / vid.videoHeight), w = vid.videoWidth * k, h = vid.videoHeight * k; x.drawImage(vid, (W - w) / 2, (H - h) / 2, w, h); }
        var t = z.querySelector('#v123-titre-film').value.trim(); if (t) bandeau(x, W, H, t);
        if (z.querySelector('#v123-logo').checked) logoCoin(x, W);
        if (etat.rebours > 0) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, W, H); texteCentre(x, String(etat.rebours), H / 2, 220, '#fff', '700', W); }
        if (etat.rec) { var s2 = (performance.now() - etat.debut) / 1000; z.querySelector('#v123-chrono').textContent = C.formatDuree(s2); x.fillStyle = '#d33'; x.beginPath(); x.arc(40, 40, 12, 0, 7); x.fill(); }
        etat.anim = requestAnimationFrame(dessiner);
      })();
    }, function (e) { fermerModale(); O.toast(e.message, 'bad'); });
    V.studioStop = function () { cancelAnimationFrame(etat.anim); if (etat.rec) etat.rec.rec.stop(); };
    var btn = z.querySelector('[data-v123="rec"]');
    btn.onclick = function () {
      if (etat.rec) {
        btn.disabled = true; btn.textContent = 'Enregistrement…';
        var titre = z.querySelector('#v123-titre-film').value.trim() || ('Vidéo du ' + dfr(O.auj()));
        return etat.rec.fin().then(function (b) { V.enregistrement = false; cancelAnimationFrame(etat.anim); arreterCamera(); return garderEnregistrement(b, etat.rec.f.ext, {titre: titre, source: 'webcam'}); }).then(function (v) { fermerModale(); if (v) { O.toast('Vidéo rangée dans la vidéothèque', 'ok'); U.rendre(); ouvrirVideo(v.id); } }, function (e) { fermerModale(); O.toast(e.message, 'bad'); });
      }
      etat.rebours = 3; btn.disabled = true;
      var tic = setInterval(function () {
        etat.rebours--; if (etat.rebours > 0) return; clearInterval(tic);
        try { var son = z.querySelector('#v123-micro').checked && flux ? flux.getAudioTracks() : []; etat.rec = enregistreur(toile, son); etat.rec.rec.start(1000); etat.debut = performance.now(); V.enregistrement = true; btn.disabled = false; btn.textContent = '■ Arrêter'; } catch (e) { O.toast(e.message, 'bad'); btn.disabled = false; }
      }, 1000);
    };
  };

  /* --- b. Vidéo animée à partir d'une fiche --- */
  var PICTO_IMG = {};
  function imagePicto(k) {
    if (PICTO_IMG[k]) return PICTO_IMG[k];
    var im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(PI().svg(k, 400, accent()).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); PICTO_IMG[k] = im; return im;
  }
  /* Une image du film à l'instant t (secondes) */
  V.dessinerFiche = function (x, plan, t, W, H, asso) {
    var a = C.segmentA(plan, t) || {s: plan.segments[plan.segments.length - 1], dans: 0, reste: 0}, s = a.s, ac = accent();
    x.fillStyle = '#F6F4EF'; x.fillRect(0, 0, W, H);
    x.fillStyle = ac; x.fillRect(0, 0, W, 56); x.fillStyle = '#fff'; x.font = '500 24px Inter, Arial, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(asso || 'Un chemin vers Soi', 28, 28);
    if (LOGO) { var lh = 44, lw = lh * LOGO.width / LOGO.height; x.drawImage(LOGO, W - lw - 20, 6, lw, lh); }
    if (s.type === 'titre' || s.type === 'fin') {
      texteCentre(x, s.texte, H / 2 - 20, 64, '#24302D', '700', W);
      if (s.sous) texteCentre(x, s.sous, H / 2 + 60, 30, '#6b6b6b', '400', W);
    } else if (s.type === 'pose') {
      var im = imagePicto(s.k); if (im.complete) x.drawImage(im, 120, 110, 480, 480);
      texteCentre(x, s.rang + ' / ' + s.total, 150, 28, '#6b6b6b', '500', W + 700);
      x.save(); x.translate(330, 0); texteCentre(x, s.nom, 260, 52, '#24302D', '700', W - 100); if (s.consigne) texteCentre(x, s.consigne, 380, 34, '#3d4a46', '400', W - 100); x.restore();
      var p = Math.max(0, Math.min(1, a.reste / s.duree)), cx = W - 170, cy = H - 150;
      x.lineWidth = 14; x.strokeStyle = 'rgba(0,0,0,.1)'; x.beginPath(); x.arc(cx, cy, 70, 0, 7); x.stroke();
      x.strokeStyle = ac; x.beginPath(); x.arc(cx, cy, 70, -Math.PI / 2, -Math.PI / 2 + p * 2 * Math.PI); x.stroke();
      x.fillStyle = '#24302D'; x.font = '700 48px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.fillText(String(Math.ceil(a.reste)), cx, cy);
    } else if (s.type === 'respiration') {
      var ph = C.phaseSouffle(s, a.dans), r = 90 + 150 * (ph.part || 0);
      x.fillStyle = ac; x.globalAlpha = 0.18; x.beginPath(); x.arc(W / 2, H / 2 + 20, r + 30, 0, 7); x.fill(); x.globalAlpha = 0.85; x.beginPath(); x.arc(W / 2, H / 2 + 20, r, 0, 7); x.fill(); x.globalAlpha = 1;
      texteCentre(x, C.MOTS_SOUFFLE[ph.phase], H / 2 + 20, 56, '#fff', '700', W);
      texteCentre(x, Math.ceil(ph.reste) + ' s · cycle ' + ph.cycle + ' / ' + s.cycles, H - 70, 30, '#3d4a46', '500', W);
      if (s.consigne) texteCentre(x, s.consigne, 110, 28, '#3d4a46', '400', W);
    }
  };
  V.depuisFiche = function (ficheId) {
    var fiches = (D().fiches || []).filter(function (f) { return f.blocs && f.blocs.some(function (b) { return (b.type === 'postures' && b.poses.length) || b.type === 'respiration'; }); });
    if (!fiches.length) return O.toast('Créez d’abord une fiche avec des postures dessinées ou une respiration (Créer une fiche)', 'warn');
    var r = C.reglages(D()).videos;
    var z = modale('Vidéo à partir d’une fiche', '<div class="v123-studio"><canvas id="v123-toile" width="1280" height="720"></canvas><div class="form v114-ligne">' +
      '<div class="champ"><label for="v123-fiche">Fiche</label><select id="v123-fiche">' + fiches.map(function (f) { return '<option value="' + f.id + '"' + (f.id === ficheId ? ' selected' : '') + '>' + esc(f.titre) + '</option>'; }).join('') + '</select></div>' +
      '<div class="champ"><label for="v123-sp">Secondes par posture</label><input id="v123-sp" inputmode="numeric" value="' + r.secondesPose + '"></div>' + (VD ? '<label class="coche"><input type="checkbox" id="v123-micro"> Ma voix au micro</label>' : '') + '<span class="esp"></span><span id="v123-chrono" class="v123-chrono"></span>' +
      '<button class="btn" data-v123="apercu">▶ Aperçu</button>' + (VD ? '<button class="btn prim" data-v123="rec">● Enregistrer la vidéo</button>' : '') + '</div><p class="compte">La vidéo se crée en temps réel (la durée affichée) : laissez la fenêtre ouverte jusqu’à la fin. Avec le micro, parlez en suivant l’image.</p></div>', true);
    var toile = z.querySelector('#v123-toile'), x = toile.getContext('2d'), etat = {anim: 0, debut: 0, plan: null, rec: null};
    function plan() {
      var f = C.parId(D().fiches, z.querySelector('#v123-fiche').value), sp = +z.querySelector('#v123-sp').value;
      if (!(sp >= 5 && sp <= 120)) throw new Error('Secondes par posture : de 5 à 120');
      var p = C.planVideoFiche(f, {secondesPose: sp}); (f.blocs || []).forEach(function (b) { if (b.type === 'postures') b.poses.forEach(imagePicto); }); return {f: f, p: p};
    }
    function apercuFixe() { try { var q = plan(); z.querySelector('#v123-chrono').textContent = 'Durée : ' + C.formatDuree(q.p.total); V.dessinerFiche(x, q.p, 0.5, 1280, 720, (D().asso || {}).nom); } catch (e) { z.querySelector('#v123-chrono').textContent = e.message; } }
    z.querySelector('#v123-fiche').onchange = apercuFixe; z.querySelector('#v123-sp').oninput = apercuFixe; setTimeout(apercuFixe, 300);
    function jouer(fin) {
      cancelAnimationFrame(etat.anim); etat.debut = performance.now();
      (function boucle() {
        var t = (performance.now() - etat.debut) / 1000;
        V.dessinerFiche(x, etat.plan, t, 1280, 720, (D().asso || {}).nom);
        z.querySelector('#v123-chrono').textContent = C.formatDuree(t) + ' / ' + C.formatDuree(etat.plan.total);
        if (t >= etat.plan.total) { if (fin) fin(); return; }
        etat.anim = requestAnimationFrame(boucle);
      })();
    }
    V.studioStop = function () { cancelAnimationFrame(etat.anim); if (etat.rec) etat.rec.rec.stop(); V.enregistrement = false; };
    z.querySelector('[data-v123="apercu"]').onclick = function () { try { etat.plan = plan().p; } catch (e) { return O.toast(e.message, 'warn'); } jouer(); };
    var b = z.querySelector('[data-v123="rec"]');
    if (b) b.onclick = function () {
      var q; try { q = plan(); } catch (e) { return O.toast(e.message, 'warn'); }
      etat.plan = q.p; b.disabled = true; b.textContent = 'Enregistrement…';
      var micro = z.querySelector('#v123-micro') && z.querySelector('#v123-micro').checked;
      (micro ? camera(false).then(function () { return null; }).catch(function () { return null; }).then(function () { return navigator.mediaDevices.getUserMedia({audio: true}).then(function (s) { flux = s; return s.getAudioTracks(); }); }) : Promise.resolve([])).then(function (son) {
        etat.rec = enregistreur(toile, son || []); etat.rec.rec.start(1000); V.enregistrement = true;
        jouer(function () {
          etat.rec.fin().then(function (blob) { V.enregistrement = false; arreterCamera(); return garderEnregistrement(blob, etat.rec.f.ext, {titre: q.f.titre, source: 'fiche', ficheId: q.f.id, cat: q.f.cat, poses: q.p.segments.filter(function (s) { return s.type === 'pose'; }).map(function (s) { return s.k; }), mots: q.f.mots}); })
            .then(function (v) { fermerModale(); if (v) { O.toast('Vidéo créée et rangée dans la vidéothèque', 'ok'); U.rendre(); ouvrirVideo(v.id); } }, function (e) { fermerModale(); O.toast(e.message, 'bad'); });
        });
      }, function (e) { b.disabled = false; b.textContent = '● Enregistrer la vidéo'; O.toast('Micro indisponible : ' + e.message, 'bad'); });
    };
  };

  /* --- c. Retoucher : couper, titre au début, texte en bas, logo --- */
  V.retoucher = function (id) {
    var v = C.parId(D().videos || [], id); if (!v || !VD) return;
    var z = modale('Retoucher « ' + v.titre + ' »', '<div class="v123-studio"><canvas id="v123-toile" width="1280" height="720"></canvas><video id="v123-src" src="' + esc(urlVideo(v.fichier)) + '" preload="auto" playsinline hidden></video>' +
      '<div class="v123-barre"><input type="range" id="v123-pos" min="0" max="' + Math.max(1, v.duree) + '" step="0.1" value="0" aria-label="Position dans la vidéo"><span id="v123-t" class="v123-chrono">0:00</span></div>' +
      '<div class="form"><div class="ligne4"><div class="champ"><label for="v123-deb">Garder à partir de</label><input id="v123-deb" value="0:00"></div><div class="champ"><label>&nbsp;</label><button class="btn petit" data-v123="prendre-deb">← position actuelle</button></div>' +
      '<div class="champ"><label for="v123-fin">Jusqu’à</label><input id="v123-fin" value="' + C.formatDuree(v.duree) + '"></div><div class="champ"><label>&nbsp;</label><button class="btn petit" data-v123="prendre-fin">← position actuelle</button></div></div>' +
      '<div class="ligne3"><div class="champ"><label for="v123-intro">Titre au début (3 s, facultatif)</label><input id="v123-intro" value="' + esc(v.titre) + '"></div><div class="champ"><label for="v123-bas">Texte en bas de l’écran (facultatif)</label><input id="v123-bas" placeholder="ex. Respirez par le nez"></div><label class="coche"><input type="checkbox" id="v123-logo" checked> Logo de l’association</label></div>' +
      '<div class="btns"><span id="v123-info" class="compte"></span><span class="esp"></span><button class="btn prim" data-v123="rec">✂ Créer la vidéo retouchée</button></div><p class="compte">La nouvelle vidéo est créée en temps réel (la durée gardée + 3 s) ; l’originale reste dans la vidéothèque.</p></div></div>', true);
    var src = z.querySelector('#v123-src'), toile = z.querySelector('#v123-toile'), x = toile.getContext('2d'), pos = z.querySelector('#v123-pos'), etat = {anim: 0, rec: null};
    function img(intro, texteIntro) {
      var W = 1280, H = 720; x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
      if (intro) { x.fillStyle = '#F6F4EF'; x.fillRect(0, 0, W, H); texteCentre(x, texteIntro, H / 2, 64, '#24302D', '700', W); }
      else if (src.videoWidth) { var k = Math.min(W / src.videoWidth, H / src.videoHeight), w = src.videoWidth * k, h = src.videoHeight * k; x.drawImage(src, (W - w) / 2, (H - h) / 2, w, h); var bt = z.querySelector('#v123-bas').value.trim(); if (bt) bandeau(x, W, H, bt); }
      if (z.querySelector('#v123-logo').checked) logoCoin(x, W);
      z.querySelector('#v123-t').textContent = C.formatDuree(src.currentTime);
    }
    src.onloadeddata = function () { img(false); }; src.onseeked = function () { img(false); };
    pos.oninput = function () { src.currentTime = +pos.value; };
    z.querySelector('[data-v123="prendre-deb"]').onclick = function () { z.querySelector('#v123-deb').value = C.formatDuree(src.currentTime); };
    z.querySelector('[data-v123="prendre-fin"]').onclick = function () { z.querySelector('#v123-fin').value = C.formatDuree(src.currentTime); };
    ['#v123-bas'].forEach(function (s) { z.querySelector(s).oninput = function () { img(false); }; }); z.querySelector('#v123-logo').onchange = function () { img(false); };
    V.studioStop = function () { cancelAnimationFrame(etat.anim); try { src.pause(); } catch (e) { /* rien */ } if (etat.rec) etat.rec.rec.stop(); V.enregistrement = false; };
    var b = z.querySelector('[data-v123="rec"]');
    b.onclick = function () {
      var c; try { c = C.verifierCoupe(src.duration || v.duree, C.lireDuree(z.querySelector('#v123-deb').value) || 0, C.lireDuree(z.querySelector('#v123-fin').value)); } catch (e) { return O.toast(e.message, 'warn'); }
      var intro = z.querySelector('#v123-intro').value.trim(), ac = new (window.AudioContext || window.webkitAudioContext)(), dst = ac.createMediaStreamDestination();
      try { ac.createMediaElementSource(src).connect(dst); } catch (e) { /* déjà branché */ }
      b.disabled = true; b.textContent = 'Création… ' + C.formatDuree(c.duree + (intro ? 3 : 0));
      etat.rec = enregistreur(toile, dst.stream.getAudioTracks()); etat.rec.rec.start(1000); V.enregistrement = true;
      var t0 = performance.now(), dureeIntro = intro ? 3 : 0;
      src.currentTime = c.debut;
      (function boucle() {
        var t = (performance.now() - t0) / 1000;
        if (t < dureeIntro) img(true, intro);
        else { if (src.paused && src.currentTime < c.fin) src.play(); img(false); }
        z.querySelector('#v123-info').textContent = C.formatDuree(t) + ' / ' + C.formatDuree(c.duree + dureeIntro);
        if (t >= dureeIntro && (src.currentTime >= c.fin || src.ended)) {
          src.pause();
          return etat.rec.fin().then(function (blob) { V.enregistrement = false; try { ac.close(); } catch (e) { /* rien */ } return garderEnregistrement(blob, etat.rec.f.ext, {titre: (v.titre + ' (retouchée)').slice(0, 120), source: 'retouche', cat: v.cat, niveau: v.niveau, poses: v.poses, mots: v.mots, notes: v.notes, personnes: v.personnes, ficheId: v.ficheId}); })
            .then(function (n) { fermerModale(); if (n) { O.toast('Vidéo retouchée créée', 'ok'); U.rendre(); ouvrirVideo(n.id); } }, function (e) { fermerModale(); O.toast(e.message, 'bad'); });
        }
        etat.anim = requestAnimationFrame(boucle);
      })();
    };
  };

  /* ================== 6. Diffuser ================== */
  /* Site WordPress : adresse et identifiant dans les données (Publier), mot de passe d'application dans le coffre du système */
  function auth() {
    var c = (D().comptesPub || {}).site || {};
    if (!window.carnetSecret || !window.PUB || !c.site || !c.utilisateur) return Promise.resolve(null);
    return carnetSecret.lire().then(function (t) { var j = {}; try { j = JSON.parse(t || '{}'); } catch (e) { j = {}; } return j.wp ? {site: PUB.urlSite(c.site), auth: PUB.authWP({utilisateur: c.utilisateur, motDePasse: j.wp})} : null; });
  }
  V.auth = auth;
  function choisirDestinataires(v, preselection) {
    var d = D(), gens = d.adherents.filter(function (a) { return a.statut !== 'ancien'; }).sort(function (x, y) { return C.nomComplet(x).localeCompare(C.nomComplet(y), 'fr'); });
    var z = modale('Envoyer « ' + v.titre + ' »', '<div class="form"><div class="btns"><button class="lien-btn" data-v123="tous">Tout cocher</button><button class="lien-btn" data-v123="aucun">Tout décocher</button></div><div class="v123-chips v123-dest">' + gens.map(function (a) { return '<label class="v123-chip"><input type="checkbox" data-v123-dest="' + a.id + '"' + ((preselection || []).indexOf(a.id) >= 0 ? ' checked' : '') + '> ' + esc(C.nomComplet(a)) + '</label>'; }).join('') + '</div>' +
      '<div class="champ"><label for="v123-moyen">Par</label><select id="v123-moyen">' + O.options({whatsapp: 'WhatsApp', mail: 'Mail', sms: 'SMS'}, 'whatsapp') + '</select></div><div class="btns"><button class="btn prim" data-v123="go">Préparer le message (Contacter)</button></div></div>');
    z.querySelector('[data-v123="tous"]').onclick = function () { z.querySelectorAll('[data-v123-dest]').forEach(function (c) { c.checked = true; }); };
    z.querySelector('[data-v123="aucun"]').onclick = function () { z.querySelectorAll('[data-v123-dest]').forEach(function (c) { c.checked = false; }); };
    z.querySelector('[data-v123="go"]').onclick = function () {
      var ids = Array.prototype.slice.call(z.querySelectorAll('[data-v123-dest]:checked')).map(function (c) { return c.dataset.v123Dest; }), moyen = z.querySelector('#v123-moyen').value, lien = C.lienVideo(v);
      if (!O.modifier(function (dd) { C.noterEnvoiVideo(dd, v.id, ids, moyen, lien, O.auj()); }, 'Envoi noté dans la fiche des adhérents')) return;
      var CV = window.CarnetV114 && CarnetV114.etat; if (!CV) return;
      CV.type = 'choix'; CV.ids = ids.slice(); CV.piece = ''; CV.modele = 'libre'; CV.moyen = moyen;
      CV.sujet = 'Vidéo : ' + v.titre; CV.texte = 'Bonjour {prénom},\n\nVoici la vidéo « ' + v.titre + ' » pour pratiquer à la maison, à votre rythme et sans douleur :\n' + lien + '\n\nBelle pratique,\n' + (((D().asso || {}).responsable || '').split(' ')[0] || '');
      fermerModale(); O.fermerDetail && O.fermerDetail(); U.etat.sous.contacter = 'groupe'; U.aller('contacter'); U.rendre();
    };
  }

  /* ================== Branchements ================== */
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.v123Id && t.files && t.files[0]) photoDepuisFichier(t.files[0], t.dataset.v123Id);
    if (t.dataset.v123Photos && t.files) ajouterPhotos(t.files, t.dataset.v123Photos);
    if (t.dataset.v123Import !== undefined && t.files) importer(t.files);
    if (t.dataset.v123Choix) { VT.choixPhotos[t.dataset.v123Choix] = t.checked; var n = Object.keys(VT.choixPhotos).filter(function (k) { return VT.choixPhotos[k]; }); if (n.length > 2) { VT.choixPhotos[n[0]] = false; } var a = t.closest('#detail-contenu') && document.querySelector('#detail-contenu [data-v123-photos]'); if (a) rouvrirFiche(a.dataset.v123Photos); }
    if (t.dataset.v123F) { VT[t.dataset.v123F] = t.value; U.rendre(); }
  }, true);
  document.addEventListener('input', function (e) { var t = e.target; if (t && t.id === 'v123-q') { VT.q = t.value; clearTimeout(V._tq); V._tq = setTimeout(function () { U.rendre(); var q = document.getElementById('v123-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 300); } });
  U.ajouterActions({
    'v123-webcam-id': function (el) { photoWebcam(el.dataset.id); },
    'v123-retirer-id': function (el) { var id = el.dataset.id; S.ui.confirmer('Retirer la photo d’identité ?', function () { if (O.modifier(function (d) { C.retirerPhotoIdentite(d, id); }, 'Photo retirée')) rouvrirFiche(id); }); },
    'v123-webcam-photo': function (el) { var id = el.dataset.id; photoWebcam(id, function (blob) { var f = new File([blob], 'webcam-' + O.auj() + '.jpg', {type: 'image/jpeg'}); ajouterPhotos([f], id); }); },
    'v123-photo': function (el) { ouvrirPhoto(el.dataset.id, el.dataset.p); },
    'v123-comparer': function (el) {
      var a = C.parId(D().adherents, el.dataset.id), ids = Object.keys(VT.choixPhotos).filter(function (k) { return VT.choixPhotos[k]; }), ph = (a.photos || []).filter(function (p) { return ids.indexOf(p.id) >= 0; }).sort(function (x, y) { return x.date < y.date ? -1 : 1; });
      if (ph.length !== 2) return;
      var z = modale('Comparer — ' + C.nomComplet(a), '<div class="v123-comparer">' + ph.map(function (p) { return '<figure>' + imgMedia(p.id) + '<figcaption><b>' + dfr(p.date) + '</b> ' + esc(p.legende || C.TYPES_PHOTO[p.type]) + '</figcaption></figure>'; }).join('') + '</div><p class="compte">' + Math.round((new Date(ph[1].date) - new Date(ph[0].date)) / 86400000) + ' jours d’écart.</p>', true);
      remplirMedias(z);
    },
    'v123-envoyer-a': function (el) {
      var d = D(), l = (d.videos || []).filter(function (v) { return C.droitsVideo(d, v).ok && C.lienVideo(v); });
      if (!l.length) return O.toast('Aucune vidéo prête à envoyer : déposez-en une sur Drive, le site ou YouTube (Vidéothèque)', 'warn');
      var z = modale('Envoyer une vidéo', '<div class="form"><div class="champ"><label for="v123-choix-video">Vidéo</label><select id="v123-choix-video">' + l.map(function (v) { return '<option value="' + v.id + '">' + esc(v.titre) + '</option>'; }).join('') + '</select></div><div class="btns"><button class="btn prim" data-v123="suite">Continuer</button></div></div>');
      z.querySelector('[data-v123="suite"]').onclick = function () { var v = C.parId(D().videos, z.querySelector('#v123-choix-video').value); choisirDestinataires(v, [el.dataset.id]); };
    },
    'v123-video': function (el) { ouvrirVideo(el.dataset.id); },
    'v123-filmer': function () { V.filmer(); },
    'v123-depuis-fiche': function () { V.depuisFiche(); },
    'v123-retoucher': function (el) { V.retoucher(el.dataset.id); },
    'v123-copier': function () { VD.copier().then(function (r) { if (r && r.ok) O.toast(r.copies + ' vidéo(s) copiée(s)' + (r.deja ? ', ' + r.deja + ' déjà présente(s)' : '') + ' dans « ' + r.dossier + ' »', 'ok'); else if (r && !r.annule) O.toast((r && r.erreur) || 'Copie impossible', 'bad'); }); },
    'v123-excel': function () { try { CarnetV114.telecharger(CarnetV114.fichier(C.tableauExcel(D(), 'videos', {}, O.auj()))); } catch (e) { O.toast(e.message, 'bad'); } },
    'v123-montrer': function (el) { var v = C.parId(D().videos, el.dataset.id); if (v && VD) VD.montrer(v.fichier); },
    'v123-fav': function (el) { O.modifier(function (d) { C.basculerFavori(d, el.dataset.id); }); ouvrirVideo(el.dataset.id); },
    'v123-video-enr': function (el) {
      var z = document.querySelector('.v123-form-video'), v = z && O.lireForm(z); if (!v) return;
      v.poses = Array.prototype.slice.call(document.querySelectorAll('[data-v123-pose]:checked')).map(function (c) { return c.dataset.v123Pose; });
      v.personnes = Array.prototype.slice.call(document.querySelectorAll('[data-v123-pers]:checked')).map(function (c) { return c.dataset.v123Pers; });
      if (O.modifier(function (d) { C.modifierVideo(d, el.dataset.id, v); }, 'Vidéo enregistrée')) ouvrirVideo(el.dataset.id);
    },
    'v123-video-suppr': function (el) {
      var id = el.dataset.id; S.ui.confirmer('Supprimer cette vidéo de l’ordinateur ? (Les liens déjà envoyés restent valables s’ils pointent vers Drive, le site ou YouTube.)', function () {
        var r = null; if (!O.modifier(function (d) { r = C.supprimerVideo(d, id); }, 'Vidéo supprimée')) return;
        if (r) { if (VD) VD.supprimer(r.fichier); if (r.vignette && window.MEDIA) MEDIA.supprimer(r.vignette); }
        O.fermerDetail && O.fermerDetail(); infos().then(U.rendre);
      });
    },
    'v123-lien': function (el) { var u = el.dataset.u; if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(u); else window.open(u, '_blank', 'noopener'); },
    'v123-drive': function (el) {
      var v = C.parId(D().videos, el.dataset.id), dr = C.droitsVideo(D(), v); if (!dr.ok) return O.toast(dr.message, 'bad');
      el.disabled = true; el.textContent = 'Envoi… (' + C.formatTaille(v.taille) + ')';
      VD.drive({fichier: v.fichier, nom: v.titre}).then(function (r) { if (!r || !r.ok) { el.disabled = false; el.textContent = 'Déposer'; return O.toast((r && r.erreur) || 'Dépôt impossible', 'bad'); } O.modifier(function (d) { C.enregistrerLien(d, v.id, 'drive', r.lien); }, 'Vidéo déposée sur Google Drive (lecture pour qui a le lien)'); ouvrirVideo(v.id); }, function (e) { el.disabled = false; O.toast(e.message, 'bad'); });
    },
    'v123-site': function (el) {
      var v = C.parId(D().videos, el.dataset.id), dr = C.droitsVideo(D(), v); if (!dr.ok) return O.toast(dr.message, 'bad');
      auth().then(function (a) {
        if (!a || !a.site) return O.toast('Reliez d’abord le site (Réglages › Publication : adresse, utilisateur, mot de passe d’application)', 'warn');
        el.disabled = true; el.textContent = 'Envoi…';
        return VD.site({fichier: v.fichier, nom: v.titre, url: a.site.replace(/\/+$/, '') + '/wp-json/wp/v2/media', auth: a.auth}).then(function (r) { el.disabled = false; el.textContent = 'Envoyer'; if (!r || !r.ok) return O.toast((r && r.erreur) || 'Envoi impossible', 'bad'); O.modifier(function (d) { C.enregistrerLien(d, v.id, 'site', r.lien); }, 'Vidéo envoyée sur le site'); ouvrirVideo(v.id); });
      });
    },
    'v123-youtube': function (el) {
      var v = C.parId(D().videos, el.dataset.id), y = C.texteYouTube(D(), v);
      O.copier(y.titre + '\n\n' + y.description, 'Titre et description copiés : collez-les dans YouTube');
      if (VD) VD.montrer(v.fichier);
      var u = 'https://studio.youtube.com/'; if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(u); else window.open(u, '_blank', 'noopener');
      O.toast('Dans YouTube Studio : « Créer » › « Importer des vidéos », glissez le fichier montré, choisissez « Non répertoriée », puis collez le lien ici', 'info');
    },
    'v123-lien-yt': function (el) { var i = document.querySelector('#detail-contenu [data-k="lien_youtube"]'); if (!i) return; if (O.modifier(function (d) { C.enregistrerLien(d, el.dataset.id, 'youtube', i.value.trim()); }, 'Lien YouTube gardé')) ouvrirVideo(el.dataset.id); },
    'v123-envoyer': function (el) { var v = C.parId(D().videos, el.dataset.id), dr = C.droitsVideo(D(), v); if (!dr.ok) return O.toast(dr.message, 'bad'); choisirDestinataires(v, []); },
    'v123-qr': function (el) {
      var d = D(), v = C.parId(d.videos, el.dataset.id), lien = C.lienVideo(v); if (!lien || !window.CarnetV121) return;
      var f = v.ficheId && C.parId(d.fiches, v.ficheId), b = {type: 'video', titre: 'La vidéo de l’exercice', videoId: v.id, lien: lien, texte: 'Scannez le code avec l’appareil photo du téléphone'};
      if (f) { CarnetV121.ouvrirCreateur(f.id); CarnetV121.edition.f.blocs.push(C.nettoyerBloc(b)); CarnetV121.edition.modifie = true; U.rendre(); O.toast('Bloc « Vidéo » ajouté en bas de la fiche : enregistrez-la', 'info'); }
      else CarnetV121.creerDepuis(C.nettoyerFicheBlocs({titre: v.titre, cat: v.cat, blocs: [{type: 'objectif', texte: v.notes || ''}, b]}));
    }
  });
  V.piece = function (cle) { return V.pieces[cle] || null; };

  /* Code QR (modules) pour l'aperçu et le PDF des fiches */
  V.qr = function (lien) {
    if (!window.qrcode || !lien) return null;
    try { if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; var q = qrcode(0, 'M'); q.addData(lien); q.make(); return q; } catch (e) { return null; }
  };

  /* Les photos des adhérents supprimés (et sortis de la corbeille) sont effacées de l'ordinateur */
  function nettoyerOrphelins() {
    if (!window.MEDIA || !MEDIA.tout) return;
    var d = D(), vivants = {}; (d.adherents || []).forEach(function (a) { vivants[a.id] = 1; });
    try { ((S && S.corbeille && S.corbeille.liste()) || []).forEach(function (x) { var o = x && (x.objet || x.o || x.donnees); if (o && o.id) vivants[o.id] = 1; }); } catch (e) { return; }
    MEDIA.tout().then(function (l) { (l || []).forEach(function (r) { var m = /^adh-([\w-]+?)-/.exec(r.nom || ''); if (m && !vivants[m[1]] && !(d.adherents || []).some(function (a) { return String(r.nom).indexOf('adh-' + a.id + '-') === 0; })) MEDIA.supprimer(r.id); }); });
  }
  setTimeout(function () { try { nettoyerOrphelins(); } catch (e) { /* rien */ } }, 20000);
  /* Images de la photothèque et des vignettes après chaque affichage */
  function brancher() {
    var v = document.getElementById('vue'), d = document.getElementById('detail-contenu');
    if (v) new MutationObserver(function () { remplirMedias(v); }).observe(v, {childList: true, subtree: true});
    if (d) new MutationObserver(function () { remplirMedias(d); }).observe(d, {childList: true, subtree: true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else brancher();
})();
