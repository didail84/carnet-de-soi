/*
 * Un chemin vers Soi — Studio PDF
 * ------------------------------------------------------------------
 * 1. Mes documents : documents de plusieurs pages créés dans l'éditeur commun (programme, bulletin, règlement…),
 *    exportés en PDF net (texte sélectionnable, champs à remplir).
 * 2. Modifier un PDF : pages (tourner, supprimer, déplacer, insérer), ajouts (texte, image, signature, tampon),
 *    surligner, cacher, caviarder (vraie suppression), enregistrés par le module RETOUCHE.
 * 3. Assembler des PDF.
 */
(function () {
  'use strict';
  var U = window.CarnetUI; if (!U || !window.RENDU || !window.EDITEUR) return;
  var O = U.outils, esc = O.esc, champ = O.champ, options = O.options, R = window.RENDU;
  var D = function () { return U.donnees(); };
  function nomSur(t) { return String(t || 'document').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9 _-]+/g, ' ').trim().replace(/\s+/g, '-').slice(0, 60) || 'document'; }
  function telecharger(nom, blob) { if (!O.horsCadre()) return; Socle.exports.telecharger(nom, blob); O.toast('Fichier prêt : ' + nom, 'ok'); }

  /* Ressources pour RETOUCHE : polices TTF chargées à la demande */
  var POLICES_RET = {lato: 'lato-latin-400-normal', latoGras: 'lato-latin-700-normal', cormorant: 'cormorant-garamond-latin-700-normal', caveat: 'caveat-latin-400-normal'};
  var ttfCache = {};
  function ressources(cles) {
    return Promise.all(cles.map(function (k) {
      if (ttfCache[k]) return ttfCache[k];
      return (ttfCache[k] = fetch('polices/ttf/' + POLICES_RET[k] + '.ttf').then(function (r) { if (!r.ok) throw new Error(); return r.arrayBuffer(); }).then(function (b) { return [k, new Uint8Array(b)]; }).catch(function () { delete ttfCache[k]; return [k, null]; }));
    })).then(function (l) { var p = {}; l.forEach(function (x) { if (x[1]) p[x[0]] = x[1]; }); return {PDFLib: window.PDFLib, fontkit: window.fontkit, polices: p}; });
  }

  /* ================== 1. Mes documents ================== */
  function vueCreations() {
    var l = D().creations.slice().sort(function (a, b) { return (b.modifie || '').localeCompare(a.modifie || ''); });
    var h = '<div class="outils-liste"><span class="compte">' + l.length + ' document(s). Programmes, bulletins à remplir, règlement, bons cadeaux, attestations…</span><span class="esp"></span><button class="btn prim" data-act="std-nouveau">+ Nouveau document</button></div>';
    if (!l.length) return h + '<div class="carte vide"><div class="gros">📄</div><p>Partez d’un modèle déjà rempli avec les informations de l’association, puis modifiez tout : textes, polices, photos, accessoires, pages.</p><button class="btn prim" data-act="std-nouveau">Créer le premier document</button></div>';
    return h + '<div class="fly-galerie">' + l.map(function (o) {
      return '<div class="mini fly-carte" data-act="std-fiche" data-id="' + o.id + '">' + (o.miniature ? '<img src="' + o.miniature + '" alt="">' : '<div class="fly-sans">Aperçu en préparation</div>') + '<b>' + esc(o.titre) + '</b><small class="compte">' + esc(o.format) + ' · ' + o.pages.length + ' page(s)' + (CDS.champsDocument(o).length ? ' · à remplir' : '') + ' · ' + CDS.dateFR(o.modifie) + '</small></div>';
    }).join('') + '</div>';
  }
  function ficheDoc(id) {
    var o = CDS.parId(D().creations, id); if (!o) return '';
    var nch = CDS.champsDocument(o).length;
    return (o.miniature ? '<img src="' + o.miniature + '" alt="" style="width:100%;border-radius:8px;border:1px solid var(--ligne);margin-bottom:12px">' : '') +
      '<div class="btns" style="margin-bottom:14px"><button class="btn prim" data-act="std-ouvrir" data-id="' + id + '">Modifier</button><button class="btn" data-act="std-dupliquer" data-id="' + id + '">Dupliquer</button><button class="btn dang" data-act="std-supprimer" data-id="' + id + '">Supprimer</button></div>' +
      '<div class="section-titre">Exporter</div><div class="grille">' +
      '<button class="btn" data-act="std-pdf" data-id="' + id + '">📄 PDF' + (nch ? ' à remplir à l’écran (' + nch + ' champs)' : '') + '</button>' +
      (nch ? '<button class="btn" data-act="std-pdf" data-id="' + id + '" data-imprimer="1">🖨 PDF à imprimer (cases vides)</button>' : '') +
      '<button class="btn" data-act="std-png" data-id="' + id + '">🖼 Images PNG des pages</button>' +
      '<button class="btn" data-act="std-ranger" data-id="' + id + '">📚 Ranger le PDF dans la bibliothèque</button>' +
      (window.PUBLIER ? '<button class="btn" data-act="pub-depuis-doc" data-id="' + id + '">📣 Publier (site, Facebook, Instagram)</button>' : '') + '</div>';
  }
  function ouvrirDoc(o) { EDITEUR.ouvrir(o, {retour: 'studio', exporter: function (x) { O.ouvrirDetail(x.titre, ficheDoc(x.id)); }}); }
  function pdfDe(o, imprimer) { return R.exporterPDFNet(o, {sansFormulaire: !!imprimer}); }

  /* ================== 2. Modifier un PDF ================== */
  var M = {octets: null, nom: '', infos: null, pdf: null, pages: [], ajouts: [], cav: {}, cur: 0, outil: '', sel: -1, ech: 1, histo: [], sig: null};
  function etatJSON() { return JSON.stringify({pages: M.pages, ajouts: M.ajouts.map(function (a) { var c = Object.assign({}, a); delete c.octets; c._o = a.octets ? M.ajouts.indexOf(a) : -1; return c; }), cav: M.cav}); }
  var octetsAjouts = [];
  function memo() { octetsAjouts = M.ajouts.map(function (a) { return a.octets; }); M.histo.push({j: etatJSON(), o: octetsAjouts.slice()}); if (M.histo.length > 60) M.histo.shift(); }
  function annulerRet() {
    var h = M.histo.pop(); if (!h) return O.toast('Rien à annuler', 'info');
    var e = JSON.parse(h.j); M.pages = e.pages; M.cav = e.cav; M.ajouts = e.ajouts.map(function (a) { if (a._o >= 0) a.octets = h.o[a._o]; delete a._o; return a; }); M.sel = -1; U.rendre();
  }
  function ouvrirPDF(octets, nom) {
    if (!window.pdfjsLib) return O.toast('Lecteur PDF absent', 'bad');
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
    var copie = new Uint8Array(octets);
    return pdfjsLib.getDocument({data: copie.slice()}).promise.then(function (pdf) {
      M.octets = copie; M.nom = nom || 'document.pdf'; M.pdf = pdf; M.ajouts = []; M.cav = {}; M.cur = 0; M.sel = -1; M.histo = []; M.outil = '';
      M.pages = []; for (var i = 0; i < pdf.numPages; i++) M.pages.push({src: i, rot: 0});
      U.etat.sous.studio = 'modifier'; U.aller('studio', true);
    }).catch(function (e) { O.toast('Ce PDF ne s’ouvre pas' + (/password/i.test(e && e.name || '') ? ' (protégé par mot de passe)' : ''), 'bad'); });
  }
  function rendrePage(src, rot, canvas, largeur, hauteurMax) {
    return M.pdf.getPage(src + 1).then(function (p) {
      var v0 = p.getViewport({scale: 1, rotation: (p.rotate + rot) % 360}), s = Math.min(largeur / v0.width, hauteurMax ? hauteurMax / v0.height : Infinity), v = p.getViewport({scale: s, rotation: (p.rotate + rot) % 360});
      canvas.width = Math.round(v.width); canvas.height = Math.round(v.height);
      return p.render({canvasContext: canvas.getContext('2d'), viewport: v}).promise.then(function () { return v; });
    });
  }
  var OUTILS = [['', '✋', 'Choisir / déplacer'], ['texte', 'T', 'Ajouter du texte'], ['image', '🖼', 'Ajouter une image'], ['signature', '✍', 'Signer'], ['tampon', '◉', 'Tampon'], ['surligner', '▬', 'Surligner'], ['cacher', '▭', 'Cacher (blanc)'], ['caviarder', '■', 'Noircir pour de bon']];
  var TAMPONS = {approuve: ['APPROUVÉ', '#2F7D4F'], paye: ['PAYÉ', '#2F7D4F'], recu: ['REÇU', '#2C5DA8'], copie: ['COPIE', '#8A7FB0'], conforme: ['COPIE CONFORME', '#5A6B66'], annule: ['ANNULÉ', '#B3261E'], urgent: ['URGENT', '#C2571A']};
  function vueModifier() {
    if (!M.pdf) return '<div class="carte vide"><div class="gros">✏️</div><p>Ouvrez un PDF pour le modifier : ajouter du texte, une photo, une signature ou un tampon ; surligner, cacher ou noircir pour de bon ; tourner, supprimer ou remettre les pages dans l’ordre.</p>' +
      '<div class="btns" style="justify-content:center"><label class="btn prim">Ouvrir un PDF<input type="file" accept="application/pdf,.pdf" data-std-ouvrir="1" hidden></label>' + (D().documents.length ? '<button class="btn" data-act="std-depuis-bib">Depuis la bibliothèque</button>' : '') + '</div><p class="compte">Le PDF d’origine n’est jamais modifié : vous enregistrez une nouvelle version.</p></div>';
    var a = M.ajouts[M.sel];
    return '<div class="outils-liste"><b>' + esc(M.nom) + '</b><span class="compte">' + M.pages.length + ' page(s)</span><span class="esp"></span><button class="btn petit" data-act="std-annuler" title="Ctrl+Z">↶ Annuler</button><button class="btn petit" data-act="std-fermer-pdf">Fermer</button><button class="btn prim" data-act="std-enregistrer">⤓ Enregistrer le PDF</button></div>' +
      '<div class="carte"><div class="std-pages" id="std-pages">' + M.pages.map(function (p, i) {
        return '<div class="std-page' + (i === M.cur ? ' sel' : '') + '" data-act="std-aller" data-i="' + i + '"><canvas data-mini="' + i + '"></canvas>Page ' + (i + 1) + (M.cav[i] ? ' ■' : '') + '<div class="btns"><button class="btn petit" data-act="std-tourner" data-i="' + i + '" title="Tourner">↻</button><button class="btn petit" data-act="std-bouger" data-i="' + i + '" data-s="-1" title="Avancer">◀</button><button class="btn petit" data-act="std-bouger" data-i="' + i + '" data-s="1" title="Reculer">▶</button><button class="btn petit dang" data-act="std-suppr-page" data-i="' + i + '" title="Supprimer">✕</button></div></div>';
      }).join('') + '<label class="std-page" style="display:flex;align-items:center;justify-content:center;min-height:120px">+ Insérer un PDF<input type="file" accept="application/pdf,.pdf" data-std-inserer="1" hidden></label></div></div>' +
      '<div class="std-corps" style="margin-top:14px"><div><div class="btns" style="margin-bottom:8px">' + OUTILS.map(function (o) { return '<button class="btn petit' + (M.outil === o[0] ? ' prim' : '') + '" data-act="std-outil" data-o="' + o[0] + '" title="' + o[2] + '">' + o[1] + ' ' + o[2] + '</button>'; }).join('') + '</div>' +
      '<p class="compte">' + aideOutil() + '</p><div class="std-vue" id="std-vue"' + (M.vueTaille ? ' style="width:' + M.vueTaille[0] + 'px;height:' + M.vueTaille[1] + 'px"' : '') + '><canvas id="std-canvas"></canvas><div class="std-calque" id="std-calque"></div></div></div>' +
      '<aside class="carte" id="std-panneau">' + panneauAjout(a) + '</aside></div>';
  }
  function aideOutil() {
    return ({'': 'Cliquez un ajout pour le choisir, glissez-le pour le déplacer, le coin pour l’agrandir.', texte: 'Cliquez sur la page à l’endroit du texte.', image: 'Cliquez sur la page, puis choisissez l’image.', signature: 'Dessinez la signature à droite, puis cliquez sur la page.', tampon: 'Choisissez le tampon à droite, puis cliquez sur la page.',
      surligner: 'Tracez un rectangle sur le passage à surligner.', cacher: 'Tracez un rectangle : la zone est recouverte de blanc (le texte reste dans le fichier).', caviarder: 'Tracez un rectangle : à l’enregistrement, la page devient une image et le texte caché disparaît vraiment du fichier.'})[M.outil];
  }
  function panneauAjout(a) {
    var h = '';
    if (M.outil === 'signature' || (a && a.genre === 'signature')) h += '<h4>Signature</h4><canvas class="std-sig" id="std-sig" width="600" height="220"></canvas><div class="btns"><button class="btn petit" data-act="std-sig-effacer">Effacer</button>' + (M.sig ? '<span class="compte">Signature prête</span>' : '') + '</div>';
    if (M.outil === 'tampon') h += '<h4>Tampon</h4>' + choixTampon();
    if (a) {
      h += '<h4>' + ({texte: 'Texte', image: 'Image', signature: 'Signature', tampon: 'Tampon', surligner: 'Surlignage', cacher: 'Zone cachée', caviarder: 'Zone caviardée'})[a.genre] + '</h4>';
      if (a.type === 'texte') h += '<div class="champ"><label for="std-t">Texte</label><textarea id="std-t" data-std="texte" rows="4">' + esc(a.texte) + '</textarea></div>' +
        '<div class="ligne2"><div class="champ"><label for="std-ta">Taille (points)</label><input id="std-ta" type="number" min="5" max="120" data-std="taille" value="' + a.taille + '"></div><div class="champ"><label for="std-c">Couleur</label><input id="std-c" type="color" data-std="couleur" value="' + esc(a.couleur) + '"></div></div>' +
        '<div class="champ"><label for="std-p">Police</label><select id="std-p" data-std="police">' + options({lato: 'Lato (simple)', latoGras: 'Lato gras', cormorant: 'Cormorant (élégante)', caveat: 'Caveat (manuscrite)'}, a.police) + '</select></div>';
      if (a.type === 'rect' && a.genre === 'surligner') h += '<div class="champ"><label for="std-c2">Couleur</label><input id="std-c2" type="color" data-std="couleur" value="' + esc(a.couleur) + '"></div>';
      if (a.type === 'image' || a.genre === 'surligner') h += '<div class="champ"><label for="std-o">Opacité</label><input id="std-o" type="range" min="10" max="100" step="5" data-std="opacite" value="' + Math.round((a.opacite == null ? 1 : a.opacite) * 100) + '"></div>';
      if (a.genre === 'cacher') h += '<div class="champ"><label for="std-c3">Couleur</label><input id="std-c3" type="color" data-std="couleur" value="' + esc(a.couleur) + '"></div>';
      h += '<div class="btns"><button class="btn petit" data-act="std-ajout-copie">Dupliquer</button><button class="btn petit dang" data-act="std-ajout-suppr">Supprimer</button></div>';
    }
    if (!h) h = '<h4>Mode d’emploi</h4><p class="compte">Choisissez un outil au-dessus de la page. Les ajouts restent modifiables jusqu’à l’enregistrement. Pour remplir un formulaire, utilisez « Texte » sur chaque ligne.</p>';
    return h;
  }
  var tamponChoisi = 'approuve';
  function choixTampon() { return '<div class="btns">' + Object.keys(TAMPONS).map(function (k) { return '<button class="btn petit' + (k === tamponChoisi ? ' prim' : '') + '" data-act="std-tampon" data-k="' + k + '" style="color:' + TAMPONS[k][1] + '">' + TAMPONS[k][0] + '</button>'; }).join('') + '</div>'; }
  function imageTampon(k) {
    var t = TAMPONS[k], c = document.createElement('canvas'), x = c.getContext('2d'); x.font = '700 80px "Josefin Sans", Arial, sans-serif';
    var w = x.measureText(t[0]).width + 80; c.width = Math.ceil(w); c.height = 150; x = c.getContext('2d');
    x.strokeStyle = t[1]; x.fillStyle = t[1]; x.lineWidth = 9; x.strokeRect(8, 8, c.width - 16, c.height - 16); x.lineWidth = 3; x.strokeRect(20, 20, c.width - 40, c.height - 40);
    x.font = '700 80px "Josefin Sans", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t[0], c.width / 2, c.height / 2 + 4);
    return versOctets(c).then(function (o) { return {octets: o, ratio: c.width / c.height}; });
  }
  function versOctets(canvas, type) { return new Promise(function (ok) { canvas.toBlob(function (b) { b.arrayBuffer().then(function (a) { ok(new Uint8Array(a)); }); }, type || 'image/png', 0.9); }); }
  function apresModifier() {
    if (!M.pdf) { var inp = document.querySelector('[data-std-ouvrir]'); return; }
    document.querySelectorAll('canvas[data-mini]').forEach(function (c) { var i = +c.dataset.mini, p = M.pages[i]; rendrePage(p.src, p.rot, c, 110).then(function () { if (M.cav[i] || M.ajouts.some(function (a) { return a.page === i; })) superposer(c.getContext('2d'), i, c.width, c.height); }); });
    var c = document.getElementById('std-canvas'), z = document.getElementById('std-vue'); if (!c) return;
    var larg = Math.min(900, Math.max(420, (z.parentNode.clientWidth || 700) - 10)), p = M.pages[M.cur];
    rendrePage(p.src, p.rot, c, larg, Math.max(500, window.innerHeight - 170)).then(function () { M.vueTaille = [c.width, c.height]; z.style.width = c.width + 'px'; z.style.height = c.height + 'px'; poigneesRet(); });
    document.getElementById('std-calque').addEventListener('pointerdown', surPage);
    var pan = document.getElementById('std-panneau'); pan.addEventListener('input', reglageRet); pan.addEventListener('change', reglageRet);
    sigActiver();
  }
  /* Ajouts dessinés sur les miniatures (aperçu) */
  function superposer(ctx, i, W, H) {
    M.ajouts.forEach(function (a) {
      if (a.page !== i) return;
      if (a.type === 'rect') { ctx.globalAlpha = a.opacite; ctx.fillStyle = a.couleur; ctx.fillRect(a.u * W, a.v * H, a.w * W, a.h * H); ctx.globalAlpha = 1; }
      else if (a.type === 'texte') { ctx.fillStyle = a.couleur; ctx.font = Math.max(4, a.taille / 842 * H) + 'px Lato, Arial'; ctx.textBaseline = 'top'; String(a.texte).split('\n').forEach(function (l, k) { ctx.fillText(l, a.u * W, a.v * H + k * a.taille / 842 * H * 1.2); }); }
      else if (a.apercu) { ctx.globalAlpha = a.opacite == null ? 1 : a.opacite; ctx.drawImage(a.apercu, a.u * W, a.v * H, a.w * W, a.h * H); ctx.globalAlpha = 1; }
    });
  }
  function poigneesRet() {
    var cal = document.getElementById('std-calque'), cv = document.getElementById('std-canvas'); if (!cal || !cv) return;
    var W = cv.width, H = cv.height;
    cal.innerHTML = M.ajouts.map(function (a, k) {
      if (a.page !== M.cur) return '';
      var fond = a.type === 'rect' ? 'background:' + O.esc(a.couleur) + ';opacity:' + (a.genre === 'surligner' ? a.opacite : 0.85) + ';' : '';
      var contenu = a.type === 'texte' ? '<div style="font:' + (a.taille / 842 * H * (H / W > 1 ? 1 : W / H * 0.707)).toFixed(1) + 'px ' + ({latoGras: '700 Lato', cormorant: '700 \'Cormorant Garamond\'', caveat: 'Caveat'}[a.police] || 'Lato') + ', Arial;color:' + esc(a.couleur) + ';white-space:pre-wrap;line-height:1.2">' + esc(a.texte) + '</div>'
        : a.apercuURL ? '<img src="' + a.apercuURL + '" style="width:100%;height:100%;opacity:' + (a.opacite == null ? 1 : a.opacite) + '" alt="">' : '';
      return '<div class="std-ajout' + (k === M.sel ? ' sel' : '') + '" data-k="' + k + '" style="' + fond + 'left:' + a.u * 100 + '%;top:' + a.v * 100 + '%;width:' + a.w * 100 + '%;height:' + a.h * 100 + '%">' + contenu + '<span class="fly-coin" data-coin="1"></span></div>';
    }).join('');
  }
  function surPage(e) {
    var cal = e.currentTarget, r = cal.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
    var el = e.target.closest('.std-ajout');
    if (el && !/surligner|cacher|caviarder/.test(M.outil)) return glisserAjout(e, el, r);
    if (!M.outil) { M.sel = -1; poigneesRet(); rafraichirPanneau(); return; }
    e.preventDefault();
    if (/surligner|cacher|caviarder/.test(M.outil)) return tracer(e, r, u, v);
    var ratio = r.width / r.height, page = M.cur;
    if (M.outil === 'texte') { memo(); ajouter({type: 'texte', genre: 'texte', page: page, u: u, v: v, w: Math.min(0.6, 1 - u), h: 0.05, texte: 'Votre texte', taille: 12, couleur: '#1E2A27', police: 'lato'}); setTimeout(function () { var t = document.getElementById('std-t'); if (t) { t.focus(); t.select(); } }, 50); return; }
    if (M.outil === 'signature') {
      if (!M.sig) return O.toast('Dessinez d’abord la signature à droite', 'warn');
      var s = M.sig; memo(); ajouter({type: 'image', genre: 'signature', page: page, u: u, v: v, w: 0.3, h: 0.3 / s.ratio * ratio, octets: s.octets, typeImage: 'png', apercuURL: s.url, opacite: 1}); return;
    }
    if (M.outil === 'tampon') {
      imageTampon(tamponChoisi).then(function (t) { var url = URL.createObjectURL(new Blob([t.octets], {type: 'image/png'})); memo(); ajouter({type: 'image', genre: 'tampon', page: page, u: u, v: v, w: 0.28, h: 0.28 / t.ratio * ratio, octets: t.octets, typeImage: 'png', apercuURL: url, opacite: 0.85}); }); return;
    }
    if (M.outil === 'image') {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/jpeg';
      inp.onchange = function () {
        var f = inp.files[0]; if (!f) return;
        var url = URL.createObjectURL(f), im = new Image();
        im.onload = function () {
          f.arrayBuffer().then(function (b) {
            var png = /png/i.test(f.type), w = 0.35; memo();
            ajouter({type: 'image', genre: 'image', page: page, u: u, v: v, w: w, h: w / (im.width / im.height) * ratio, octets: new Uint8Array(b), typeImage: png ? 'png' : 'jpg', apercuURL: url, opacite: 1});
          });
        };
        im.onerror = function () { O.toast('Image illisible (PNG ou JPG)', 'bad'); }; im.src = url;
      };
      inp.click();
    }
  }
  function ajouter(a) { M.ajouts.push(a); M.sel = M.ajouts.length - 1; poigneesRet(); rafraichirPanneau(); }
  function tracer(e, r, u0, v0) {
    var cal = document.getElementById('std-calque'), box = document.createElement('div'), genre = M.outil;
    box.className = 'std-ajout'; box.style.background = genre === 'surligner' ? 'rgba(255,230,0,.4)' : genre === 'cacher' ? 'rgba(255,255,255,.9)' : 'rgba(0,0,0,.85)';
    cal.appendChild(box);
    function maj(ev) { var u = (ev.clientX - r.left) / r.width, v = (ev.clientY - r.top) / r.height; box.style.left = Math.min(u, u0) * 100 + '%'; box.style.top = Math.min(v, v0) * 100 + '%'; box.style.width = Math.abs(u - u0) * 100 + '%'; box.style.height = Math.abs(v - v0) * 100 + '%'; return {u: Math.max(0, Math.min(u, u0)), v: Math.max(0, Math.min(v, v0)), w: Math.abs(u - u0), h: Math.abs(v - v0)}; }
    var der = {w: 0, h: 0};
    function bouger(ev) { der = maj(ev); }
    function fin() {
      window.removeEventListener('pointermove', bouger); window.removeEventListener('pointerup', fin);
      if (der.w < 0.005 || der.h < 0.003) { box.remove(); return; }
      memo();
      if (genre === 'caviarder') M.cav[M.cur] = true;
      ajouter(Object.assign({type: 'rect', genre: genre, page: M.cur, couleur: genre === 'surligner' ? '#FFE600' : genre === 'cacher' ? '#FFFFFF' : '#000000', opacite: genre === 'surligner' ? 0.38 : 1}, der));
      if (genre === 'caviarder') U.rendre();
    }
    window.addEventListener('pointermove', bouger); window.addEventListener('pointerup', fin);
  }
  function glisserAjout(e, el, r) {
    var k = +el.dataset.k, a = M.ajouts[k]; M.sel = k; e.preventDefault();
    var coin = !!e.target.dataset.coin, x0 = e.clientX, y0 = e.clientY, a0 = {u: a.u, v: a.v, w: a.w, h: a.h}, bouge = false;
    function bouger(ev) {
      var du = (ev.clientX - x0) / r.width, dv = (ev.clientY - y0) / r.height;
      if (!bouge) { if (Math.abs(du) + Math.abs(dv) < 0.004) return; bouge = true; memo(); }
      if (coin) { a.w = Math.max(0.01, a0.w + du); a.h = a.type === 'image' ? a.w * a0.h / a0.w : Math.max(0.006, a0.h + dv); }
      else { a.u = Math.max(-0.1, Math.min(1, a0.u + du)); a.v = Math.max(-0.1, Math.min(1, a0.v + dv)); }
      poigneesRet();
    }
    function fin() { window.removeEventListener('pointermove', bouger); window.removeEventListener('pointerup', fin); if (!bouge) { poigneesRet(); rafraichirPanneau(); } }
    window.addEventListener('pointermove', bouger); window.addEventListener('pointerup', fin);
  }
  function rafraichirPanneau() { var p = document.getElementById('std-panneau'); if (p) { p.innerHTML = panneauAjout(M.ajouts[M.sel]); sigActiver(); } }
  function reglageRet(e) {
    var k = e.target.dataset.std, a = M.ajouts[M.sel]; if (!k || !a) return;
    if (e.type === 'change' || k === 'texte' && !a._memo) { memo(); a._memo = true; }
    var v = e.target.value; a[k] = k === 'taille' ? Math.max(5, Math.min(120, +v || 12)) : k === 'opacite' ? +v / 100 : v;
    poigneesRet();
  }
  function sigActiver() {
    var c = document.getElementById('std-sig'); if (!c || c.dataset.ok) return; c.dataset.ok = 1;
    var x = c.getContext('2d'), trace = false, vide = true; x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#1E2A6E';
    function pt(ev) { var r = c.getBoundingClientRect(); return [(ev.clientX - r.left) * c.width / r.width, (ev.clientY - r.top) * c.height / r.height]; }
    c.addEventListener('pointerdown', function (ev) { trace = true; vide = false; c.setPointerCapture(ev.pointerId); var p = pt(ev); x.beginPath(); x.moveTo(p[0], p[1]); });
    c.addEventListener('pointermove', function (ev) { if (!trace) return; var p = pt(ev); x.lineTo(p[0], p[1]); x.stroke(); });
    c.addEventListener('pointerup', function () {
      trace = false; if (vide) return;
      /* Recadre sur le trait */
      var d = x.getImageData(0, 0, c.width, c.height).data, x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
      for (var y = 0; y < c.height; y += 2) for (var i = 0; i < c.width; i += 2) if (d[(y * c.width + i) * 4 + 3] > 20) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      var m = 8, w = Math.max(10, x1 - x0 + 2 * m), h = Math.max(10, y1 - y0 + 2 * m), k = document.createElement('canvas'); k.width = w; k.height = h;
      k.getContext('2d').drawImage(c, x0 - m, y0 - m, w, h, 0, 0, w, h);
      versOctets(k).then(function (o) { M.sig = {octets: o, ratio: w / h, url: k.toDataURL('image/png')}; });
    });
  }
  /* Page caviardée : rendue en image à 200 ppp, zones noires peintes dans l'image */
  function imageAplatie(i) {
    var p = M.pages[i], c = document.createElement('canvas');
    return M.pdf.getPage(p.src + 1).then(function (pg) {
      var v = pg.getViewport({scale: 200 / 72, rotation: pg.rotate}); c.width = Math.round(v.width); c.height = Math.round(v.height);
      return pg.render({canvasContext: c.getContext('2d'), viewport: v}).promise;
    }).then(function () {
      /* Les zones sont mesurées sur la page affichée (avec la rotation ajoutée) : on les ramène à la page d'origine */
      var x = c.getContext('2d'), rot = p.rot || 0; x.fillStyle = '#000';
      M.ajouts.forEach(function (a) {
        if (a.page !== i || a.genre !== 'caviarder') return;
        var q = sansRotation(a, rot); x.fillRect(q.u * c.width, q.v * c.height, q.w * c.width, q.h * c.height);
      });
      return versOctets(c, 'image/jpeg');
    });
  }
  function sansRotation(a, rot) {
    if (rot === 90) return {u: a.v, v: 1 - a.u - a.w, w: a.h, h: a.w};
    if (rot === 180) return {u: 1 - a.u - a.w, v: 1 - a.v - a.h, w: a.w, h: a.h};
    if (rot === 270) return {u: 1 - a.v - a.h, v: a.u, w: a.h, h: a.w};
    return a;
  }
  function opsRetouche() {
    var aplatir = {}, ch = Promise.resolve();
    Object.keys(M.cav).forEach(function (i) { if (!M.cav[i] || !M.pages[i]) return; ch = ch.then(function () { return imageAplatie(+i); }).then(function (o) { aplatir[i] = {octets: o, typeImage: 'jpg'}; }); });
    return ch.then(function () {
      return {pages: M.pages.map(function (p) { return {src: p.src, rot: p.rot}; }), aplatir: aplatir,
        /* Les ajouts sont posés sur la page tournée : la rotation ajoutée est appliquée après, on les ramène donc à la page d'origine */
        ajouts: M.ajouts.filter(function (a) { return a.genre !== 'caviarder'; }).map(function (a) { var q = sansRotation(a, M.pages[a.page] ? M.pages[a.page].rot || 0 : 0); return Object.assign({}, a, {u: q.u, v: q.v, w: q.w, h: q.h}); })};
    });
  }

  /* ================== 3. Assembler ================== */
  var ASS = [];
  function vueAssembler() {
    return '<div class="carte"><h3>Assembler plusieurs PDF en un seul</h3><p class="compte">Ajoutez les PDF dans l’ordre voulu (fichiers, bibliothèque ou documents du Studio), puis « Assembler ».</p>' +
      '<div class="btns"><label class="btn">+ Fichiers PDF<input type="file" accept="application/pdf,.pdf" multiple data-std-ass="1" hidden></label>' +
      '<select id="std-ass-bib"><option value="">+ Depuis la bibliothèque…</option>' + D().documents.map(function (x) { return '<option value="b:' + x.id + '">' + esc(x.titre) + '</option>'; }).join('') + D().creations.map(function (x) { return '<option value="c:' + x.id + '">Studio : ' + esc(x.titre) + '</option>'; }).join('') + '</select></div>' +
      (ASS.length ? '<ol class="pub-rapport">' + ASS.map(function (x, i) { return '<li>' + esc(x.nom) + ' <button class="btn petit" data-act="std-ass-bouger" data-i="' + i + '" data-s="-1">↑</button><button class="btn petit" data-act="std-ass-bouger" data-i="' + i + '" data-s="1">↓</button><button class="btn petit dang" data-act="std-ass-retirer" data-i="' + i + '">✕</button></li>'; }).join('') + '</ol>' : '<p class="compte">Aucun PDF choisi.</p>') +
      '<div class="btns"><button class="btn prim" data-act="std-assembler"' + (ASS.length < 2 ? ' disabled' : '') + '>Assembler et télécharger</button>' + (ASS.length > 1 ? '<button class="btn" data-act="std-assembler" data-ranger="1">Assembler et ranger dans la bibliothèque</button>' : '') + '</div></div>';
  }

  /* ================== Vue ================== */
  function vueStudio() {
    if (EDITEUR.actif('studio')) return EDITEUR.vue();
    var o = O.onglets('studio', [['creations', 'Mes documents'], ['modifier', 'Modifier un PDF'], ['assembler', 'Assembler des PDF']]);
    var s = O.sous('studio', 'creations');
    if (s === 'modifier') return o + vueModifier();
    if (s === 'assembler') return o + vueAssembler();
    return o + vueCreations();
  }
  function apres() {
    if (EDITEUR.actif('studio')) return EDITEUR.apres();
    var s = O.sous('studio', 'creations');
    if (s === 'modifier') apresModifier();
    else if (s === 'creations') miniatures();
  }
  var miniEnCours = false;
  function miniatures() {
    if (miniEnCours) return; var o = D().creations.filter(function (x) { return !x.miniature; })[0]; if (!o) return;
    miniEnCours = true;
    R.preparer(o).then(function (imgs) { var F = CDS.FORMATS[o.format] || CDS.FORMATS.A4; o.miniature = R.rendreCanvas(o.pages[0], 240, Math.round(240 * F.h / F.l), 0, imgs, D()).toDataURL('image/jpeg', 0.72); O.enregistrer(); miniEnCours = false; if (U.etat.vue === 'studio') U.rendre(); }).catch(function () { miniEnCours = false; });
  }
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset && t.dataset.stdOuvrir && t.files[0]) t.files[0].arrayBuffer().then(function (b) { ouvrirPDF(b, t.files[0].name); });
    if (t.dataset && t.dataset.stdInserer && t.files[0]) insererPDF(t.files[0]);
    if (t.dataset && t.dataset.stdAss) { Array.prototype.forEach.call(t.files, function (f) { f.arrayBuffer().then(function (b) { ASS.push({nom: f.name, octets: new Uint8Array(b)}); U.rendre(); }); }); }
    if (t.id === 'std-ass-bib' && t.value) {
      var v = t.value, id = v.slice(2);
      if (v[0] === 'b') MEDIA.lire(id).then(function (r) { if (!r) return O.toast('Fichier introuvable', 'bad'); return r.blob.arrayBuffer().then(function (b) { ASS.push({nom: CDS.parId(D().documents, id).titre, octets: new Uint8Array(b)}); U.rendre(); }); });
      else { var c = CDS.parId(D().creations, id); O.toast('Préparation de « ' + c.titre + ' »…', 'info'); pdfDe(c).then(function (bl) { return bl.arrayBuffer(); }).then(function (b) { ASS.push({nom: c.titre, octets: new Uint8Array(b)}); U.rendre(); }); }
    }
  });
  /* Insérer les pages d'un autre PDF : on assemble puis on rouvre, en gardant ordre et ajouts */
  function insererPDF(f) {
    f.arrayBuffer().then(function (b) {
      var n0 = M.pdf.numPages;
      return RETOUCHE.assembler([M.octets, new Uint8Array(b)]).then(function (tout) {
        var pages = M.pages.slice(), ajouts = M.ajouts, cav = M.cav, nom = M.nom;
        pdfjsLib.getDocument({data: tout.slice()}).promise.then(function (pdf) {
          memo(); M.octets = tout; M.pdf = pdf;
          for (var i = n0; i < pdf.numPages; i++) pages.splice(M.cur + 1 + (i - n0), 0, {src: i, rot: 0});
          var dec = pdf.numPages - n0; ajouts.forEach(function (a) { if (a.page > M.cur) a.page += dec; });
          var nc = {}; Object.keys(cav).forEach(function (k) { nc[+k > M.cur ? +k + dec : k] = cav[k]; });
          M.pages = pages; M.ajouts = ajouts; M.cav = nc; M.nom = nom; U.rendre(); O.toast(dec + ' page(s) insérée(s)', 'ok');
        });
      });
    }).catch(function (e) { O.toast('Insertion impossible : ' + e.message, 'bad'); });
  }
  function decalerPage(de, vers) {
    /* Les ajouts et le caviardage suivent leur page */
    var map = M.pages.map(function (x, i) { return i; }), p = map.splice(de, 1)[0]; map.splice(vers, 0, p);
    var inv = {}; map.forEach(function (ancien, nouveau) { inv[ancien] = nouveau; });
    M.ajouts.forEach(function (a) { a.page = inv[a.page]; });
    var nc = {}; Object.keys(M.cav).forEach(function (k) { nc[inv[k]] = M.cav[k]; }); M.cav = nc;
    var pg = M.pages.splice(de, 1)[0]; M.pages.splice(vers, 0, pg);
  }
  window.addEventListener('keydown', function (e) {
    if (U.etat.vue !== 'studio' || !M.pdf || O.sous('studio', 'creations') !== 'modifier') return;
    var champ = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '');
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z') && !champ) { e.preventDefault(); e.stopImmediatePropagation(); annulerRet(); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && !champ && M.sel >= 0) { e.preventDefault(); ACT['std-ajout-suppr'](); }
  }, true);

  /* ================== Actions ================== */
  var ACT = {
    'std-nouveau': function () {
      var d = D();
      O.ouvrirDetail('Nouveau document', '<div class="form">' + champ({k: 'modele', label: 'Modèle', type: 'select', options: options(CDS.MODELES_DOC, 'programme')}) +
        champ({k: 'stageId', label: 'Stage ou atelier (programme, inscription, attestation)', type: 'select', options: '<option value="">—</option>' + d.stages.slice().sort(function (a, b) { return (b.debut || '').localeCompare(a.debut || ''); }).map(function (s) { return '<option value="' + s.id + '">' + esc(s.titre) + ' — ' + CDS.dateFR(s.debut) + '</option>'; }).join('')}) +
        champ({k: 'titre', label: 'Titre (facultatif)', ph: 'Laissez vide pour le titre du modèle'}) +
        '<p class="compte">Les coordonnées de l’association, les tarifs, le planning et le stage choisi sont remplis tout seuls. Les bulletins contiennent des champs à remplir à l’écran.</p><button class="btn prim" data-act="std-creer">Créer et modifier</button></div>');
    },
    'std-creer': function (el) {
      var v = O.lireForm(O.zoneDe(el)); if (!v) return;
      var o = CDS.nouveauDocument(D(), v.modele, {stageId: v.stageId, titre: v.titre});
      D().creations.push(o); O.enregistrer(); O.fermerDetail(); ouvrirDoc(o);
    },
    'std-fiche': function (el) { var o = CDS.parId(D().creations, el.dataset.id); if (o) O.ouvrirDetail(o.titre, ficheDoc(o.id)); },
    'std-ouvrir': function (el) { var o = CDS.parId(D().creations, el.dataset.id); if (o) { O.fermerDetail(); ouvrirDoc(o); } },
    'std-dupliquer': function (el) { var o = CDS.parId(D().creations, el.dataset.id); var c = JSON.parse(JSON.stringify(o)); c.id = CDS.id('doc'); c.titre = o.titre + ' (copie)'; c.cree = c.modifie = O.auj(); D().creations.push(c); O.enregistrer(); O.fermerDetail(); ouvrirDoc(c); },
    'std-supprimer': function (el) {
      var id = el.dataset.id, o = CDS.parId(D().creations, id);
      Socle.ui.confirmer('Supprimer « ' + o.titre + ' » ? Il va dans la corbeille (30 jours).', function () {
        O.modifier(function (d) { d.creations = d.creations.filter(function (x) { return x.id !== id; }); if (Socle.corbeille) Socle.corbeille.jeter('document', o, o.titre); }, 'Document supprimé'); O.fermerDetail();
      });
    },
    'std-pdf': function (el) {
      var o = CDS.parId(D().creations, el.dataset.id); if (!o || !O.horsCadre()) return;
      O.toast('Fabrication du PDF…', 'info');
      pdfDe(o, el.dataset.imprimer).then(function (b) { telecharger(nomSur(o.titre) + (el.dataset.imprimer ? '-a-imprimer' : '') + '.pdf', b); }).catch(function (e) { O.toast('PDF impossible : ' + e.message, 'bad'); });
    },
    'std-png': function (el) {
      var o = CDS.parId(D().creations, el.dataset.id); if (!o || !O.horsCadre()) return;
      R.preparer(o).then(function (imgs) {
        var px = CDS.pixelsExport(o.format, 200);
        o.pages.forEach(function (p, i) { setTimeout(function () { R.rendreCanvas(p, px.l, px.h, 0, imgs, D()).toBlob(function (b) { telecharger(nomSur(o.titre) + '-page-' + (i + 1) + '.png', b); }, 'image/png'); }, i * 700); });
      });
    },
    'std-ranger': function (el) {
      var o = CDS.parId(D().creations, el.dataset.id); if (!o) return;
      O.toast('Rangement dans la bibliothèque…', 'info');
      pdfDe(o).then(function (b) { return MEDIA.mettre({nom: nomSur(o.titre) + '.pdf', blob: new Blob([b], {type: 'application/pdf'})}); }).then(function (rec) {
        D().documents.push({id: rec.id, titre: o.titre, cat: 'autre', notes: 'Créé dans le Studio PDF', taille: rec.taille || 0, ajoute: rec.ajoute || O.auj()});
        O.enregistrer(); O.toast('Rangé dans Bibliothèque › Mes documents', 'ok');
      }).catch(function (e) { O.toast(e.message, 'bad'); });
    },
    /* Modifier un PDF */
    'std-depuis-bib': function () {
      O.ouvrirDetail('Ouvrir depuis la bibliothèque', '<div class="liste-simple">' + D().documents.map(function (x) { return '<button class="btn" style="display:block;width:100%;text-align:left;margin-bottom:6px" data-act="std-bib-ouvrir" data-id="' + x.id + '">' + esc(x.titre) + '</button>'; }).join('') + '</div>');
    },
    'std-bib-ouvrir': function (el) { var id = el.dataset.id; MEDIA.lire(id).then(function (r) { if (!r) return O.toast('Fichier introuvable', 'bad'); O.fermerDetail(); return r.blob.arrayBuffer().then(function (b) { ouvrirPDF(b, CDS.parId(D().documents, id).titre + '.pdf'); }); }); },
    'std-fermer-pdf': function () { Socle.ui.confirmer('Fermer ce PDF ? Les modifications non enregistrées seront perdues.', function () { M.pdf = null; M.octets = null; U.rendre(); }); },
    'std-aller': function (el, e) { if (e && e.target.closest('button')) return; M.cur = +el.dataset.i; M.sel = -1; U.rendre(); },
    'std-tourner': function (el) { var i = +el.dataset.i; memo(); M.pages[i].rot = (M.pages[i].rot + 90) % 360; M.ajouts.forEach(function (a) { if (a.page === i) { var u = a.u; a.u = 1 - a.v - a.h; a.v = u; var w = a.w; a.w = a.h; a.h = w; } }); U.rendre(); },
    'std-bouger': function (el) { var i = +el.dataset.i, j = i + +el.dataset.s; if (j < 0 || j >= M.pages.length) return; memo(); decalerPage(i, j); if (M.cur === i) M.cur = j; U.rendre(); },
    'std-suppr-page': function (el) {
      var i = +el.dataset.i; if (M.pages.length < 2) return O.toast('Le document doit garder au moins une page', 'warn');
      memo(); M.ajouts = M.ajouts.filter(function (a) { return a.page !== i; }); M.ajouts.forEach(function (a) { if (a.page > i) a.page--; });
      var nc = {}; Object.keys(M.cav).forEach(function (k) { if (+k !== i) nc[+k > i ? +k - 1 : k] = M.cav[k]; }); M.cav = nc;
      M.pages.splice(i, 1); M.cur = Math.min(M.cur, M.pages.length - 1); M.sel = -1; U.rendre();
    },
    'std-outil': function (el) { M.outil = el.dataset.o; M.sel = -1; U.rendre(); },
    'std-tampon': function (el) { tamponChoisi = el.dataset.k; rafraichirPanneau(); },
    'std-sig-effacer': function () { M.sig = null; var c = document.getElementById('std-sig'); if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height); },
    'std-ajout-suppr': function () { if (M.sel < 0) return; memo(); var a = M.ajouts.splice(M.sel, 1)[0]; if (a.genre === 'caviarder' && !M.ajouts.some(function (x) { return x.page === a.page && x.genre === 'caviarder'; })) delete M.cav[a.page]; M.sel = -1; U.rendre(); },
    'std-ajout-copie': function () { var a = M.ajouts[M.sel]; if (!a) return; memo(); var c = Object.assign({}, a, {u: a.u + 0.03, v: a.v + 0.03}); ajouter(c); },
    'std-annuler': function () { annulerRet(); },
    'std-enregistrer': function () {
      if (!M.pdf || !O.horsCadre()) return;
      O.toast('Enregistrement du PDF…', 'info');
      var cles = []; M.ajouts.forEach(function (a) { if (a.type === 'texte' && cles.indexOf(a.police) < 0) cles.push(a.police); });
      Promise.all([opsRetouche(), ressources(cles)]).then(function (r) { return RETOUCHE.appliquer(M.octets, r[0], r[1]); }).then(function (octets) {
        var nom = M.nom.replace(/\.pdf$/i, '') + '-modifie.pdf';
        O.ouvrirDetail('PDF enregistré', '<p>Le nouveau PDF est prêt (' + M.pages.length + ' page(s)' + (Object.keys(M.cav).length ? ', caviardage appliqué' : '') + ').</p><div class="btns"><button class="btn prim" data-act="std-tel-ret">Télécharger</button><button class="btn" data-act="std-ranger-ret">Ranger dans la bibliothèque</button></div>');
        M.resultat = {nom: nom, blob: new Blob([octets], {type: 'application/pdf'})};
      }).catch(function (e) { O.toast('Enregistrement impossible : ' + e.message, 'bad'); });
    },
    'std-tel-ret': function () { if (M.resultat) telecharger(M.resultat.nom, M.resultat.blob); },
    'std-ranger-ret': function () {
      var r = M.resultat; if (!r) return;
      MEDIA.mettre({nom: r.nom, blob: r.blob}).then(function (rec) { D().documents.push({id: rec.id, titre: r.nom.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '), cat: 'autre', notes: 'Modifié dans le Studio PDF', taille: r.blob.size, ajoute: rec.ajoute || O.auj()}); O.enregistrer(); O.fermerDetail(); O.toast('Rangé dans Bibliothèque › Mes documents', 'ok'); });
    },
    /* Assembler */
    'std-ass-bouger': function (el) { var i = +el.dataset.i, j = i + +el.dataset.s; if (j < 0 || j >= ASS.length) return; ASS.splice(j, 0, ASS.splice(i, 1)[0]); U.rendre(); },
    'std-ass-retirer': function (el) { ASS.splice(+el.dataset.i, 1); U.rendre(); },
    'std-assembler': function (el) {
      if (ASS.length < 2) return; var ranger = !!el.dataset.ranger; if (!ranger && !O.horsCadre()) return;
      RETOUCHE.assembler(ASS.map(function (x) { return x.octets; })).then(function (o) {
        var blob = new Blob([o], {type: 'application/pdf'}), nom = 'assemblage-' + O.auj() + '.pdf';
        if (!ranger) return telecharger(nom, blob);
        return MEDIA.mettre({nom: nom, blob: blob}).then(function (rec) { D().documents.push({id: rec.id, titre: 'Assemblage du ' + CDS.dateFR(O.auj()), cat: 'autre', notes: ASS.map(function (x) { return x.nom; }).join(' + '), taille: blob.size, ajoute: rec.ajoute || O.auj()}); O.enregistrer(); O.toast('Rangé dans la bibliothèque', 'ok'); });
      }).catch(function (e) { O.toast('Assemblage impossible : ' + e.message, 'bad'); });
    }
  };
  U.ajouterVue('studio', 'Studio PDF', vueStudio, apres);
  U.ajouterActions(ACT);
  window.STUDIO = {ouvrirPDF: ouvrirPDF, etat: M, ouvrirDoc: ouvrirDoc, ficheDoc: ficheDoc, pdfDe: pdfDe, opsRetouche: opsRetouche, sansRotation: sansRotation};
})();
