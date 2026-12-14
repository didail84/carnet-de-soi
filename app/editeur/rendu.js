/*
 * Un chemin vers Soi — moteur de rendu des flyers et documents
 * ------------------------------------------------------------------
 * Un seul dessin pour l'aperçu, les images, les PDF de flyers et les documents du Studio PDF.
 * Page = face : couleur de fond, fond (dégradé, motif, texture), photo, voile, puis blocs.
 * Bloc : x, y, w, h en fraction de la page ; rot (degrés) ; opacite ; taille du texte en millièmes de la largeur.
 * Types : texte, forme, accessoire (et ancien « icone »), badge (pastille), photo, qr, champ (formulaire).
 * Export PDF « net » : texte vectoriel (polices TTF intégrées, sélectionnable), champs de formulaire réels,
 * le reste en images haute définition.
 */
(function (racine) {
  'use strict';
  var PI = Math.PI;

  /* ================== Polices ================== */
  var POLICES = [
    ['Cormorant Garamond', 'cormorant-garamond', 'Élégantes', 1], ['Playfair Display', 'playfair-display', 'Élégantes', 1], ['Lora', 'lora', 'Élégantes', 1], ['Libre Baskerville', 'libre-baskerville', 'Élégantes', 1],
    ['EB Garamond', 'eb-garamond', 'Élégantes', 1], ['Cinzel', 'cinzel', 'Élégantes', 1], ['Marcellus', 'marcellus', 'Élégantes', 0],
    ['Caveat', 'caveat', 'Manuscrites', 1], ['Dancing Script', 'dancing-script', 'Manuscrites', 1], ['Great Vibes', 'great-vibes', 'Manuscrites', 0], ['Satisfy', 'satisfy', 'Manuscrites', 0],
    ['Sacramento', 'sacramento', 'Manuscrites', 0], ['Pacifico', 'pacifico', 'Manuscrites', 0], ['Amatic SC', 'amatic-sc', 'Manuscrites', 1], ['Indie Flower', 'indie-flower', 'Manuscrites', 0],
    ['Josefin Sans', 'josefin-sans', 'Modernes', 1], ['Quicksand', 'quicksand', 'Modernes', 1], ['Montserrat', 'montserrat', 'Modernes', 1], ['Poppins', 'poppins', 'Modernes', 1],
    ['Raleway', 'raleway', 'Modernes', 1], ['Nunito', 'nunito', 'Modernes', 1], ['Lato', 'lato', 'Modernes', 1], ['Work Sans', 'work-sans', 'Modernes', 1],
    ['Comfortaa', 'comfortaa', 'Titres et zen', 1], ['Abril Fatface', 'abril-fatface', 'Titres et zen', 0], ['Bebas Neue', 'bebas-neue', 'Titres et zen', 0], ['Righteous', 'righteous', 'Titres et zen', 0]
  ].map(function (p) { return {nom: p[0], fichier: p[1], groupe: p[2], gras: !!p[3]}; });
  var POL = {}; POLICES.forEach(function (p) { POL[p.nom] = p; });
  var persos = {};   // polices ajoutées par Sarah : nom → {octets, ttf}
  var pretes = null;
  function chargerPolices() {
    if (pretes) return pretes;
    if (!racine.FontFace || !racine.document || !document.fonts) return (pretes = Promise.resolve());
    var l = [];
    POLICES.forEach(function (p) {
      (p.gras ? [400, 700] : [400]).forEach(function (g) {
        var f = new FontFace(p.nom, 'url(polices/' + p.fichier + '-latin-' + g + '-normal.woff2)', {weight: String(g)});
        l.push(f.load().then(function (x) { document.fonts.add(x); }).catch(function () { /* police absente : police du système */ }));
      });
    });
    pretes = Promise.all(l);
    return pretes;
  }
  /* Police ajoutée par l'utilisatrice (fichier .ttf, .otf, .woff, .woff2) */
  function ajouterPolicePerso(nom, octets) {
    if (!racine.FontFace) return Promise.resolve();
    var f = new FontFace(nom, octets);
    return f.load().then(function (x) { document.fonts.add(x); var v = new Uint8Array(octets.slice ? octets.slice(0, 4) : octets); persos[nom] = {octets: octets, ttf: v[0] === 0 && v[1] === 1 && v[2] === 0 && v[3] === 0}; });
  }
  function graisseDispo(nom) { return POL[nom] ? POL[nom].gras : false; }

  /* ================== Petits outils ================== */
  function rgba(hex, a) {
    var h = String(hex || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16); if (!isFinite(n)) n = 0;
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + (a == null ? 1 : Math.max(0, Math.min(1, a))) + ')';
  }
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function couvrir(ctx, img, X, Y, W, H, zoom, px, py) {
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height; if (!iw || !ih) return;
    var s = Math.max(W / iw, H / ih) * Math.max(1, Math.min(4, +zoom || 1));
    var dw = iw * s, dh = ih * s;
    ctx.drawImage(img, X + (W - dw) * (1 + Math.max(-1, Math.min(1, +px || 0))) / 2, Y + (H - dh) * (1 + Math.max(-1, Math.min(1, +py || 0))) / 2, dw, dh);
  }
  /* Hasard reproductible (même texture à chaque dessin) */
  function hasard(graine) { var a = graine >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function texteDe(b, D) { return b.auto ? CDS.texteAuto(D, b.auto) : (b.texte || ''); }

  /* ================== Fonds : dégradé, motifs, textures ================== */
  function dessinerFond(ctx, face, TW, TH, W) {
    var f = face.fond || {}, c2 = f.couleur2 || '#ffffff', op = f.opaciteMotif == null ? 0.5 : f.opaciteMotif, e = Math.max(0.3, +f.echelle || 1);
    if (f.type === 'degrade') {
      var a = ((+f.angle || 180) - 90) * PI / 180, cx = TW / 2, cy = TH / 2, r = Math.hypot(TW, TH) / 2;
      var g = ctx.createLinearGradient(cx - Math.cos(a) * r, cy - Math.sin(a) * r, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.addColorStop(0, face.couleurFond || '#4A7C6F'); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH); return;
    }
    if (f.type === 'radial') { var gr = ctx.createRadialGradient(TW / 2, TH / 2, 0, TW / 2, TH / 2, Math.hypot(TW, TH) / 2); gr.addColorStop(0, c2); gr.addColorStop(1, face.couleurFond || '#4A7C6F'); ctx.fillStyle = gr; ctx.fillRect(0, 0, TW, TH); return; }
    ctx.save(); ctx.globalAlpha = op; ctx.fillStyle = c2; ctx.strokeStyle = c2;
    var pas = W * 0.04 * e, x, y, rnd = hasard(1234);
    if (f.type === 'motif') {
      if (f.motif === 'points' || f.motif === 'pois') { var rp = f.motif === 'pois' ? pas * 0.28 : pas * 0.09; for (y = 0; y < TH + pas; y += pas) for (x = (Math.round(y / pas) % 2) * pas / 2; x < TW + pas; x += pas) { ctx.beginPath(); ctx.arc(x, y, rp, 0, 2 * PI); ctx.fill(); } }
      else if (f.motif === 'lignes') { ctx.lineWidth = pas * 0.08; for (x = -TH; x < TW; x += pas * 0.6) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + TH, TH); ctx.stroke(); } }
      else if (f.motif === 'vagues') { ctx.lineWidth = pas * 0.07; for (y = 0; y < TH + pas; y += pas * 0.7) { ctx.beginPath(); for (x = 0; x <= TW; x += pas / 8) ctx.lineTo(x, y + Math.sin(x / pas * PI) * pas * 0.18); ctx.stroke(); } }
      else if (f.motif === 'chevrons') { ctx.lineWidth = pas * 0.08; for (y = 0; y < TH + pas; y += pas * 0.6) { ctx.beginPath(); for (x = 0; x <= TW + pas; x += pas) { ctx.lineTo(x, y); ctx.lineTo(x + pas / 2, y + pas * 0.3); } ctx.stroke(); } }
      else if (f.motif === 'losanges') { ctx.lineWidth = pas * 0.06; for (y = 0; y < TH + pas; y += pas) for (x = 0; x < TW + pas; x += pas) { ctx.beginPath(); ctx.moveTo(x, y - pas / 2); ctx.lineTo(x + pas / 2, y); ctx.lineTo(x, y + pas / 2); ctx.lineTo(x - pas / 2, y); ctx.closePath(); ctx.stroke(); } }
      else if (f.motif === 'feuilles') { for (y = 0; y < TH + pas; y += pas * 1.3) for (x = (Math.round(y / pas) % 2) * pas * 0.7; x < TW + pas; x += pas * 1.4) { ctx.save(); ctx.translate(x, y); ctx.rotate(rnd() * PI); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(pas * 0.18, -pas * 0.25, 0, -pas * 0.5); ctx.quadraticCurveTo(-pas * 0.18, -pas * 0.25, 0, 0); ctx.fill(); ctx.restore(); } }
    } else if (f.type === 'texture') {
      if (f.texture === 'papier' || f.texture === 'kraft') { var n = Math.round(TW * TH / (W * W) * 6000); for (var i = 0; i < n; i++) { ctx.globalAlpha = op * (0.15 + rnd() * 0.35); ctx.fillRect(rnd() * TW, rnd() * TH, W * 0.002 * (1 + rnd()), W * 0.002 * (1 + rnd())); } }
      else if (f.texture === 'lin') { ctx.lineWidth = Math.max(0.5, W * 0.0012); for (y = 0; y < TH; y += W * 0.004 * e) { ctx.globalAlpha = op * (0.1 + rnd() * 0.25); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(TW, y + rnd() * 2); ctx.stroke(); } for (x = 0; x < TW; x += W * 0.004 * e) { ctx.globalAlpha = op * (0.08 + rnd() * 0.2); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + rnd() * 2, TH); ctx.stroke(); } }
      else { for (var k = 0; k < 18; k++) { var cx2 = rnd() * TW, cy2 = rnd() * TH, rr2 = (0.15 + rnd() * 0.35) * W * e, gg = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, rr2); gg.addColorStop(0, rgba(c2, 0.55 * rnd())); gg.addColorStop(1, rgba(c2, 0)); ctx.globalAlpha = op; ctx.fillStyle = gg; ctx.fillRect(cx2 - rr2, cy2 - rr2, 2 * rr2, 2 * rr2); } }
    }
    ctx.restore();
  }

  /* ================== Mise en page du texte ================== */
  function police(gras, ital, px, nom) {
    var fam = nom || 'Josefin Sans';
    return (ital ? 'italic ' : '') + (gras && (graisseDispo(fam) || !POL[fam]) ? '700 ' : '400 ') + Math.max(1, px).toFixed(2) + 'px "' + fam + '", "Segoe UI", Arial, sans-serif';
  }
  /* Renvoie les lignes de morceaux positionnés (en pixels de la page), après réduction si le texte déborde */
  /* Ombre du texte : demandée (true), refusée (false), ou par défaut seulement pour un texte clair sans encadré */
  function aOmbre(b) {
    if (b.fond) return false; if (b.ombre === true || b.ombre === false) return b.ombre;
    var h = String(b.couleur || '#ffffff').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16); if (!isFinite(n)) return false;
    return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255 > 0.6;
  }
  function mettreEnPage(ctx, b, W, H, D) {
    var X = b.x * W, Y = b.y * H, BW = b.w * W, BH = b.h * H;
    var pad = b.fond ? 0.025 * W : 0, fs = (+b.taille || 40) / 1000 * W, min = fs * 0.3;
    var il = +b.interligne || 1.22, maj = !!b.majuscules;
    var paras = CDS.texteRiche(texteDe(b, D));
    var res;
    for (var essai = 0; essai < 40; essai++) {
      var esp = (+b.espacement || 0) / 100 * fs, lignes = [], largeur = Math.max(1, BW - 2 * pad);
      try { ctx.letterSpacing = esp.toFixed(2) + 'px'; } catch (e) { /* navigateur ancien */ }
      paras.forEach(function (runs) {
        var mots = [];   // mots avec leurs morceaux de style
        runs.forEach(function (r) {
          var t = maj ? r.t.toUpperCase() : r.t;
          t.split(/(\s+)/).forEach(function (m) { if (m === '') return; if (/^\s+$/.test(m)) mots.push({espace: true, r: r}); else mots.push({t: m, r: r}); });
        });
        var ligne = [], lx = 0, hmax = 0;
        function fermer() { while (ligne.length && ligne[ligne.length - 1].espace) { lx -= ligne[ligne.length - 1].l; ligne.pop(); } lignes.push({morceaux: ligne, largeur: lx, h: hmax || fs}); ligne = []; lx = 0; hmax = 0; }
        mots.forEach(function (m) {
          var taille = fs * (m.r.echelle || 1); ctx.font = police(m.r.gras || b.gras, m.r.italique || b.italique, taille, b.police);
          var l = ctx.measureText(m.espace ? ' ' : m.t).width;
          if (m.espace) { if (ligne.length) { ligne.push({espace: true, l: l}); lx += l; } return; }
          if (lx + l > largeur && ligne.length) fermer();
          ligne.push({t: m.t, l: l, taille: taille, gras: !!(m.r.gras || b.gras), italique: !!(m.r.italique || b.italique), couleur: m.r.couleur || b.couleur || '#ffffff', police: b.police || 'Josefin Sans'});
          lx += l; hmax = Math.max(hmax, taille);
        });
        fermer();
      });
      var total = lignes.reduce(function (s, l) { return s + l.h * il; }, 0);
      res = {lignes: lignes, total: total, fs: fs, pad: pad, esp: esp, il: il};
      if (total <= BH - 2 * pad + 0.5 || fs <= min) break;
      fs *= 0.94;
    }
    /* Positions définitives */
    var y = Y + Math.max(pad, (BH - res.total) / 2);
    res.lignes.forEach(function (l) {
      var x0 = b.align === 'left' ? X + pad : b.align === 'right' ? X + BW - pad - l.largeur : X + (BW - l.largeur) / 2;
      var base = y + l.h * (il - 1) / 2 + l.h * 0.8;
      var x = x0;
      l.morceaux.forEach(function (m) { if (m.espace) { x += m.l; return; } m.x = x; m.y = base; x += m.l; });
      y += l.h * il;
    });
    try { ctx.letterSpacing = '0px'; } catch (e) { /* rien */ }
    return res;
  }

  /* ================== Dessin d'un bloc ================== */
  function avecTransformation(ctx, b, W, H, fn) {
    ctx.save();
    ctx.globalAlpha *= (b.opacite == null || b.type === 'accessoire' || b.type === 'forme' || b.type === 'icone') ? 1 : b.opacite;
    if (b.rot) { var cx = (b.x + b.w / 2) * W, cy = (b.y + b.h / 2) * H; ctx.translate(cx, cy); ctx.rotate(b.rot * PI / 180); ctx.translate(-cx, -cy); }
    try { fn(); } finally { ctx.restore(); }
  }
  function dessinerTexte(ctx, b, W, H, D) {
    var X = b.x * W, Y = b.y * H, BW = b.w * W, BH = b.h * H;
    if (b.fond) { ctx.save(); ctx.fillStyle = rgba(b.fond, b.fondOpacite == null ? 0.85 : b.fondOpacite); rr(ctx, X, Y, BW, BH, (b.rayon || 0) * W); ctx.fill(); ctx.restore(); }
    if (b.courbe) return texteEnArc(ctx, b, W, H, D);
    var m = mettreEnPage(ctx, b, W, H, D);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    try { ctx.letterSpacing = m.esp.toFixed(2) + 'px'; } catch (e) { /* rien */ }
    var ombre = aOmbre(b);
    var grad = b.degrade ? (function () { var g = ctx.createLinearGradient(X, Y, b.degradeSens === 'h' ? X + BW : X, b.degradeSens === 'h' ? Y : Y + BH); g.addColorStop(0, b.couleur || '#fff'); g.addColorStop(1, b.couleur2 || '#E9A27A'); return g; })() : null;
    m.lignes.forEach(function (l) {
      l.morceaux.forEach(function (r) {
        if (r.espace) return;
        ctx.font = police(r.gras, r.italique, r.taille, r.police);
        if (ombre) { ctx.shadowColor = rgba(b.ombreCouleur || '#000000', b.ombreOpacite == null ? 0.35 : b.ombreOpacite); ctx.shadowBlur = r.taille * (b.ombreFlou == null ? 0.25 : b.ombreFlou); ctx.shadowOffsetY = r.taille * 0.04; }
        if (b.contour) { ctx.lineJoin = 'round'; ctx.lineWidth = r.taille * (b.contourEp || 0.06); ctx.strokeStyle = b.contourCouleur || '#1E2A27'; ctx.strokeText(r.t, r.x, r.y); ctx.shadowColor = 'transparent'; }
        ctx.fillStyle = grad && r.couleur === (b.couleur || '#ffffff') ? grad : r.couleur;
        ctx.fillText(r.t, r.x, r.y);
      });
    });
    try { ctx.letterSpacing = '0px'; } catch (e) { /* rien */ }
  }
  /* Texte courbé : une seule ligne posée sur un arc (courbe de -100 à 100) */
  function texteEnArc(ctx, b, W, H, D) {
    var t = CDS.texteBrut(texteDe(b, D)).replace(/\n/g, ' '); if (b.majuscules) t = t.toUpperCase();
    var BW = b.w * W, BH = b.h * H, fs = (+b.taille || 40) / 1000 * W, ang = Math.abs(b.courbe) / 100 * PI;
    ctx.font = police(b.gras, b.italique, fs, b.police);
    var esp = (+b.espacement || 0) / 100 * fs, larg = function () { return t.split('').reduce(function (s, c) { return s + ctx.measureText(c).width + esp; }, 0); };
    var R = BW / 2 / Math.sin(Math.max(0.05, ang) / 2), L = larg();
    while (L > R * ang * 0.98 && fs > 4) { fs *= 0.94; ctx.font = police(b.gras, b.italique, fs, b.police); esp = (+b.espacement || 0) / 100 * fs; L = larg(); }
    var haut = b.courbe > 0, cx = (b.x + b.w / 2) * W, cy = haut ? b.y * H + BH * 0.85 + R - R * (1 - Math.cos(ang / 2)) : b.y * H + BH * 0.15 - R + R * (1 - Math.cos(ang / 2));
    var a = (haut ? -PI / 2 : PI / 2) + (haut ? -1 : 1) * L / R / 2;
    ctx.fillStyle = b.couleur || '#fff'; ctx.textBaseline = haut ? 'alphabetic' : 'top'; ctx.textAlign = 'left';
    if (aOmbre(b)) { ctx.shadowColor = rgba(b.ombreCouleur || '#000', b.ombreOpacite == null ? 0.35 : b.ombreOpacite); ctx.shadowBlur = fs * 0.2; }
    t.split('').forEach(function (c) {
      var lc = ctx.measureText(c).width;
      ctx.save(); ctx.translate(cx + R * Math.cos(a), cy + R * Math.sin(a)); ctx.rotate(a + (haut ? PI / 2 : -PI / 2));
      if (b.contour) { ctx.lineWidth = fs * (b.contourEp || 0.06); ctx.strokeStyle = b.contourCouleur || '#1E2A27'; ctx.strokeText(c, 0, 0); }
      ctx.fillText(c, 0, 0); ctx.restore();
      a += (haut ? 1 : -1) * (lc + esp) / R;
    });
  }
  var qrCache = {};
  function qrDe(txt) {
    txt = String(txt || '').trim(); if (!txt || !racine.qrcode) return null;
    if (qrCache[txt]) return qrCache[txt];
    try { if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; var q = qrcode(0, 'M'); q.addData(txt); q.make(); qrCache[txt] = q; return q; } catch (e) { return null; }
  }
  function masquePhoto(ctx, b, X, Y, BW, BH, W) {
    ctx.beginPath();
    var m = b.masque || (b.rond ? 'rond' : 'rect');
    if (m === 'rond' || m === 'flou') ctx.ellipse(X + BW / 2, Y + BH / 2, BW / 2, BH / 2, 0, 0, 2 * PI);
    else if (m === 'arche') { ctx.moveTo(X, Y + BH); ctx.lineTo(X, Y + BW / 2); ctx.arc(X + BW / 2, Y + BW / 2, BW / 2, PI, 2 * PI); ctx.lineTo(X + BW, Y + BH); ctx.closePath(); }
    else if (m === 'goutte') { ctx.moveTo(X + BW / 2, Y); ctx.bezierCurveTo(X + BW * 0.62, Y + BH * 0.25, X + BW, Y + BH * 0.45, X + BW, Y + BH * 0.66); ctx.bezierCurveTo(X + BW, Y + BH * 0.9, X + BW * 0.75, Y + BH, X + BW / 2, Y + BH); ctx.bezierCurveTo(X + BW * 0.25, Y + BH, X, Y + BH * 0.9, X, Y + BH * 0.66); ctx.bezierCurveTo(X, Y + BH * 0.45, X + BW * 0.38, Y + BH * 0.25, X + BW / 2, Y); }
    else rr(ctx, X, Y, BW, BH, (b.rayon || 0) * W);
  }
  function dessinerBloc(ctx, b, W, H, imgs, D) {
    var X = b.x * W, Y = b.y * H, BW = b.w * W, BH = b.h * H;
    if (!(BW > 0 && BH > 0) || b.cache) return;
    avecTransformation(ctx, b, W, H, function () {
      if (b.type === 'texte') return dessinerTexte(ctx, b, W, H, D);
      if (b.type === 'forme') {
        ctx.globalAlpha *= b.opacite == null ? 1 : b.opacite; ctx.fillStyle = b.couleur || '#fff';
        if (b.forme === 'rond') { ctx.beginPath(); ctx.ellipse(X + BW / 2, Y + BH / 2, BW / 2, BH / 2, 0, 0, 2 * PI); ctx.fill(); }
        else if (b.forme === 'ligne') ctx.fillRect(X, Y + BH / 2 - Math.max(1, W * 0.002), BW, Math.max(2, W * 0.004));
        else { rr(ctx, X, Y, BW, BH, (b.rayon || 0) * W); ctx.fill(); }
        if (b.bordure) { ctx.globalAlpha = 1; ctx.strokeStyle = b.bordure; ctx.lineWidth = W * (b.bordureEp || 0.004); ctx.stroke(); }
        return;
      }
      if (b.type === 'accessoire' || b.type === 'icone') {
        var cle = b.type === 'icone' ? (ACCESSOIRES.anciens[b.icone] || 'lotus') : b.accessoire, a = ACCESSOIRES.liste[cle]; if (!a) return;
        ctx.globalAlpha *= b.opacite == null ? 1 : b.opacite; ctx.fillStyle = b.couleur || '#fff'; ctx.strokeStyle = b.couleur || '#fff';
        if (b.miroir) { ctx.translate(X + BW, Y); ctx.scale(-1, 1); ctx.translate(-X, -Y); }
        if (a.etire) { ctx.translate(X, Y); a.d(ctx, BW, BH); }
        else { var s = Math.min(BW, BH) / 100; ctx.translate(X + (BW - 100 * s) / 2, Y + (BH - 100 * s) / 2); ctx.scale(s, s); a.d(ctx, 100, 100); }
        return;
      }
      if (b.type === 'badge') {
        ctx.save(); ctx.translate(X, Y); ctx.fillStyle = b.fond || '#2F7D4F'; ctx.strokeStyle = b.fond || '#B23A3A';
        ACCESSOIRES.formePastille(ctx, b.forme || 'rond', BW, BH); ctx.restore();
        var tb = {x: b.x + b.w * 0.12, y: b.y + b.h * 0.12, w: b.w * 0.76, h: b.h * (b.forme === 'bulle' ? 0.56 : 0.76), texte: b.texte, taille: b.taille || 60, police: b.police || 'Josefin Sans', gras: b.gras !== false, couleur: b.forme === 'tampon' ? (b.fond || '#B23A3A') : (b.couleur || '#ffffff'), align: 'center', ombre: false, majuscules: b.forme === 'tampon'};
        return dessinerTexte(ctx, tb, W, H, D);
      }
      if (b.type === 'qr') {
        var q = qrDe(b.cible); if (!q) return;
        var n = q.getModuleCount(), cote = Math.min(BW, BH), m = cote / (n + 4), x0 = X + (BW - cote) / 2, yq = Y + (BH - cote) / 2;
        ctx.fillStyle = '#ffffff'; rr(ctx, x0, yq, cote, cote, m * 1.5); ctx.fill(); ctx.fillStyle = b.couleur || '#1E2A27';
        for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(x0 + (c + 2) * m, yq + (r + 2) * m, m + 0.4, m + 0.4);
        return;
      }
      if (b.type === 'photo') {
        var im = imgs[b.photoId];
        ctx.save(); masquePhoto(ctx, b, X, Y, BW, BH, W); ctx.clip();
        if (im) couvrir(ctx, im, X, Y, BW, BH, b.zoom, b.px, b.py); else { ctx.fillStyle = 'rgba(200,210,205,0.6)'; ctx.fillRect(X, Y, BW, BH); ctx.fillStyle = '#5F6B67'; ctx.font = (W * 0.03) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Photo', X + BW / 2, Y + BH / 2); }
        if ((b.masque === 'flou')) { var g = ctx.createRadialGradient(X + BW / 2, Y + BH / 2, Math.min(BW, BH) * 0.3, X + BW / 2, Y + BH / 2, Math.max(BW, BH) / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = g; ctx.fillRect(X, Y, BW, BH); }
        ctx.restore();
        if (b.bordure) { masquePhoto(ctx, b, X, Y, BW, BH, W); ctx.lineWidth = W * (b.bordureEp || 0.008); ctx.strokeStyle = b.bordure; ctx.stroke(); }
        return;
      }
      if (b.type === 'champ') {
        var t = Math.max(8, W * 0.016);
        ctx.fillStyle = b.couleur || '#24302D'; ctx.font = '400 ' + t + 'px Lato, Arial, sans-serif'; ctx.textBaseline = 'alphabetic';
        if (b.coche) { var s2 = Math.min(BH, t * 1.2); ctx.strokeStyle = b.couleur || '#24302D'; ctx.lineWidth = Math.max(1, W * 0.0015); ctx.strokeRect(X, Y + (BH - s2) / 2, s2, s2); ctx.fillText(b.libelle || '', X + s2 * 1.6, Y + BH / 2 + t * 0.35); return; }
        ctx.fillText(b.libelle || '', X, Y + t * 0.9);
        ctx.strokeStyle = 'rgba(36,48,45,0.55)'; ctx.lineWidth = Math.max(1, W * 0.0015);
        if (b.multiligne || BH > t * 3) { rr(ctx, X, Y + t * 1.3, BW, BH - t * 1.3, W * 0.004); ctx.stroke(); }
        else { ctx.beginPath(); ctx.moveTo(X, Y + BH - 1); ctx.lineTo(X + BW, Y + BH - 1); ctx.stroke(); }
      }
    });
  }

  /* ================== Dessin d'une page complète ================== */
  function dessinerFond2(ctx, face, W, H, f, imgs) {
    var TW = W + 2 * f, TH = H + 2 * f;
    ctx.fillStyle = face.couleurFond || '#ffffff'; ctx.fillRect(0, 0, TW, TH);
    dessinerFond(ctx, face, TW, TH, W);
    var img = face.photoId ? imgs[face.photoId] : null;
    if (img) {
      var fl = face.filtres || {};
      ctx.save(); ctx.filter = 'brightness(' + (fl.lum || 100) + '%) contrast(' + (fl.contraste || 100) + '%) grayscale(' + (fl.nb || 0) + '%) sepia(' + (fl.sepia || 0) + '%)' + (fl.flou ? ' blur(' + (fl.flou * W / 1000).toFixed(1) + 'px)' : '');
      couvrir(ctx, img, 0, 0, TW, TH, face.zoom, face.px, face.py); ctx.restore();
    }
    var v = face.voile || {};
    if (v.sens && v.sens !== 'aucun' && v.opacite > 0) {
      if (v.sens === 'plein') ctx.fillStyle = rgba(v.couleur, v.opacite);
      else { var g = v.sens === 'haut' ? ctx.createLinearGradient(0, TH, 0, 0) : ctx.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, rgba(v.couleur, v.opacite * 0.55)); g.addColorStop(0.35, rgba(v.couleur, v.opacite * 0.15)); g.addColorStop(0.6, rgba(v.couleur, v.opacite * 0.45)); g.addColorStop(1, rgba(v.couleur, v.opacite)); ctx.fillStyle = g; }
      ctx.fillRect(0, 0, TW, TH);
    }
  }
  function dessinerFace(ctx, face, W, H, f, imgs, D, opts) {
    f = f || 0; imgs = imgs || {}; D = D || (racine.CarnetUI && CarnetUI.donnees()); opts = opts || {};
    ctx.save();
    if (!opts.sansFond) dessinerFond2(ctx, face, W, H, f, imgs);
    ctx.translate(f, f);
    (face.blocs || []).forEach(function (b) { if (opts.filtre && !opts.filtre(b)) return; try { dessinerBloc(ctx, b, W, H, imgs, D); } catch (e) { /* un bloc abîmé ne bloque pas les autres */ } });
    ctx.restore();
  }
  function facesDe(o) { return o.pages ? o.pages : [o.recto, o.verso].filter(Boolean); }
  function preparer(o) {
    var ids = [];
    facesDe(o).forEach(function (f) { if (f.photoId) ids.push(f.photoId); (f.blocs || []).forEach(function (b) { if (b.photoId) ids.push(b.photoId); }); });
    return chargerPolices().then(function () { return Promise.all(ids.map(function (id) { return MEDIA.image(id).then(function (im) { return [id, im]; }); })); })
      .then(function (l) { var m = {}; l.forEach(function (x) { if (x[1]) m[x[0]] = x[1]; }); return m; });
  }
  function rendreCanvas(face, W, H, f, imgs, D) {
    var c = document.createElement('canvas'); c.width = Math.round(W + 2 * (f || 0)); c.height = Math.round(H + 2 * (f || 0));
    dessinerFace(c.getContext('2d'), face, W, H, f || 0, imgs, D); return c;
  }

  /* ================== Export PDF « net » ================== */
  var ttfCache = {};
  function ttfBase64(fichier) {
    if (ttfCache[fichier]) return ttfCache[fichier];
    ttfCache[fichier] = fetch('polices/ttf/' + fichier + '.ttf').then(function (r) { if (!r.ok) throw new Error('police'); return r.arrayBuffer(); }).then(function (b) {
      var u = new Uint8Array(b), s = '', k = 0x8000; for (var i = 0; i < u.length; i += k) s += String.fromCharCode.apply(null, u.subarray(i, i + k)); return btoa(s);
    });
    return ttfCache[fichier];
  }
  var CARS_SURS = /^[\x20-\x7E -ÿ‘’“”…–—€Œœ •·]*$/;
  /* Un texte peut-il être écrit en vrai texte PDF ? (sinon : image haute définition) */
  function vectorisable(b, D) {
    if (b.type !== 'texte' || b.rot || b.courbe || b.contour || b.degrade || b.italique) return false;
    var t = texteDe(b, D); if (!CARS_SURS.test(t.replace(/\n/g, ''))) return false;
    if (!POL[b.police || 'Josefin Sans']) return false;
    return !CDS.texteRiche(t).some(function (p) { return p.some(function (r) { return r.italique; }); });
  }
  function hexRGB(h) { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); var n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  /* doc : jsPDF ; face ; mm : taille de la page en mm {l, h} ; f : fond perdu en mm ; dpi des parties en image */
  function ecrirePageNette(doc, face, mm, f, imgs, D, dpi, champs) {
    dpi = dpi || 300;
    var pxmm = dpi / 25.4, W = mm.l * pxmm, H = mm.h * pxmm, fpx = f * pxmm, k = 1 / pxmm;   // px → mm
    var polices = {}, attente = [];
    /* 1. Fond (couleur unie en vectoriel, sinon image) */
    var fond = face.fond || {}, simple = !face.photoId && (!fond.type || fond.type === 'uni') && !(face.voile && face.voile.sens && face.voile.sens !== 'aucun' && face.voile.opacite > 0);
    if (simple) { doc.setFillColor.apply(doc, hexRGB(face.couleurFond || '#ffffff')); doc.rect(0, 0, mm.l + 2 * f, mm.h + 2 * f, 'F'); }
    else { var cf = document.createElement('canvas'); var r2 = Math.min(1, 200 / dpi); cf.width = Math.round((W + 2 * fpx) * r2); cf.height = Math.round((H + 2 * fpx) * r2); var cx = cf.getContext('2d'); cx.scale(r2, r2); dessinerFond2(cx, face, W, H, fpx, imgs); doc.addImage(cf.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, mm.l + 2 * f, mm.h + 2 * f, undefined, 'FAST'); }
    /* 2. Blocs dans l'ordre */
    var mesure = document.createElement('canvas').getContext('2d');
    var chaine = Promise.resolve();
    (face.blocs || []).forEach(function (b) {
      if (b.cache) return;
      chaine = chaine.then(function () {
        if (vectorisable(b, D)) {
          var p = POL[b.police || 'Josefin Sans'];
          var besoins = [400].concat(p.gras ? [700] : []);
          return Promise.all(besoins.map(function (g) {
            var cle = p.fichier + '-' + g; if (polices[cle]) return null;
            return ttfBase64(p.fichier + '-latin-' + g + '-normal').then(function (b64) { doc.addFileToVFS(cle + '.ttf', b64); doc.addFont(cle + '.ttf', p.nom, g === 700 ? 'bold' : 'normal'); polices[cle] = 1; });
          })).then(function () {
            /* Ombre : seule en image (le texte reste du vrai texte par-dessus) */
            if (aOmbre(b)) enImage(b, true);
            if (b.fond) { doc.setFillColor.apply(doc, hexRGB(b.fond)); var op = b.fondOpacite == null ? 0.85 : b.fondOpacite; if (op < 1 && doc.GState) doc.setGState(new doc.GState({opacity: op})); doc.roundedRect(f + b.x * mm.l, f + b.y * mm.h, b.w * mm.l, b.h * mm.h, (b.rayon || 0) * mm.l, (b.rayon || 0) * mm.l, 'F'); if (op < 1 && doc.GState) doc.setGState(new doc.GState({opacity: 1})); }
            var m = mettreEnPage(mesure, b, W, H, D);
            doc.setCharSpace(m.esp * k);
            m.lignes.forEach(function (l) { l.morceaux.forEach(function (r) {
              if (r.espace) return;
              doc.setFont(p.nom, r.gras && p.gras ? 'bold' : 'normal'); doc.setFontSize(r.taille * k / 25.4 * 72); doc.setTextColor.apply(doc, hexRGB(r.couleur));
              doc.text(r.t.replace(/ /g, ' '), f + r.x * k, f + r.y * k, {baseline: 'alphabetic'});
            }); });
            doc.setCharSpace(0);
          }).catch(function () { return enImage(b); });
        }
        if (b.type === 'forme' && !b.rot && (b.forme === 'rect' || b.forme === 'rond' || !b.forme)) {
          var op2 = b.opacite == null ? 1 : b.opacite; doc.setFillColor.apply(doc, hexRGB(b.couleur || '#ffffff')); if (op2 < 1 && doc.GState) doc.setGState(new doc.GState({opacity: op2}));
          if (b.forme === 'rond') doc.ellipse(f + (b.x + b.w / 2) * mm.l, f + (b.y + b.h / 2) * mm.h, b.w * mm.l / 2, b.h * mm.h / 2, 'F');
          else doc.roundedRect(f + b.x * mm.l, f + b.y * mm.h, b.w * mm.l, b.h * mm.h, (b.rayon || 0) * mm.l, (b.rayon || 0) * mm.l, 'F');
          if (op2 < 1 && doc.GState) doc.setGState(new doc.GState({opacity: 1}));
          return;
        }
        if (b.type === 'champ' && !b.rot) {
          var t = Math.max(8, W * 0.016) * k / 25.4 * 72;
          doc.setFont('helvetica', 'normal'); doc.setFontSize(t); doc.setTextColor.apply(doc, hexRGB(b.couleur || '#24302D'));
          var x0 = f + b.x * mm.l, y0 = f + b.y * mm.h, bw = b.w * mm.l, bh = b.h * mm.h, th = t / 72 * 25.4;
          if (champs && doc.AcroFormTextField) {
            if (b.coche) {
              var s = Math.min(bh, th * 1.2); doc.setDrawColor(36, 48, 45); doc.rect(x0, y0 + (bh - s) / 2, s, s);
              doc.text(PDFtexte(b.libelle), x0 + s * 1.6, y0 + bh / 2 + th * 0.35);
              var cb = new doc.AcroFormCheckBox(); cb.fieldName = champs.nom(b); cb.Rect = [x0, y0 + (bh - s) / 2, s, s]; cb.appearanceState = 'Off'; doc.addField(cb);
            } else {
              doc.text(PDFtexte(b.libelle), x0, y0 + th * 0.9);
              var tf = new doc.AcroFormTextField(); tf.fieldName = champs.nom(b); tf.Rect = [x0, y0 + th * 1.3, bw, Math.max(th * 1.4, bh - th * 1.3)]; tf.fontSize = Math.min(11, t); tf.multiline = !!b.multiligne || bh > th * 3;
              doc.addField(tf);
              doc.setDrawColor(150); doc.setLineWidth(0.2); if (tf.multiline) doc.roundedRect(x0, y0 + th * 1.3, bw, bh - th * 1.3, 1, 1); else doc.line(x0, y0 + bh, x0 + bw, y0 + bh);
            }
          }
          return;
        }
        return enImage(b);
      });
    });
    function enImage(b, ombreSeule) {
      /* Le bloc seul, dans un cadre qui contient sa rotation, sur fond transparent */
      var cx = (b.x + b.w / 2) * W, cy = (b.y + b.h / 2) * H, a = (b.rot || 0) * PI / 180;
      var dw = Math.abs(b.w * W * Math.cos(a)) + Math.abs(b.h * H * Math.sin(a)), dh = Math.abs(b.w * W * Math.sin(a)) + Math.abs(b.h * H * Math.cos(a));
      var marge = b.type === 'texte' ? (b.taille || 40) / 1000 * W * 0.6 : 0;
      dw += 2 * marge; dh += 2 * marge;
      var ech = Math.min(1, 4000 / Math.max(dw, dh)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(dw * ech)); c.height = Math.max(1, Math.round(dh * ech));
      var x = c.getContext('2d'); x.scale(ech, ech); x.translate(-(cx - dw / 2), -(cy - dh / 2));
      try {
        dessinerBloc(x, b, W, H, imgs, D);
        if (ombreSeule) { x.globalCompositeOperation = 'destination-out'; dessinerBloc(x, Object.assign({}, b, {ombre: false}), W, H, imgs, D); x.globalCompositeOperation = 'source-over'; }
      } catch (e) { return; }
      doc.addImage(c.toDataURL('image/png'), 'PNG', f + (cx - dw / 2) * k, f + (cy - dh / 2) * k, dw * k, dh * k, undefined, 'FAST');
    }
    return chaine;
  }
  function PDFtexte(t) { return String(t || '').replace(/[  ]/g, ' ').replace(/[’‘]/g, "'"); }
  /* Document complet (plusieurs pages) → Blob PDF */
  function exporterPDFNet(o, opts) {
    opts = opts || {};
    var F = CDS.FORMATS[o.format] || CDS.FORMATS.A4, f = opts.fondPerdu ? CDS.FOND_PERDU : 0;
    return preparer(o).then(function (imgs) {
      var D = racine.CarnetUI ? CarnetUI.donnees() : null, J = racine.jspdf.jsPDF;
      /* jsPDF : la compression abîme le formulaire (AcroForm) ; on ne compresse que sans champs */
      var avecChamps = !opts.sansFormulaire && facesDe(o).some(function (fc) { return (fc.blocs || []).some(function (b) { return b.type === 'champ' && !b.cache; }); });
      var L = F.l + 2 * f, Hm = F.h + 2 * f, doc = new J({orientation: L > Hm ? 'landscape' : 'portrait', unit: 'mm', format: [L, Hm], compress: !avecChamps});
      doc.setProperties({title: o.titre || 'Document', creator: 'Un chemin vers Soi', author: (D && D.asso.nom) || ''});
      var vus = {}, champs = {nom: function (b) { var n = String(b.nom || 'champ').replace(/[^\w]/g, '_'), k2 = n, j = 2; while (vus[k2]) k2 = n + '_' + j++; vus[k2] = 1; return k2; }};
      var faces = facesDe(o), ch = Promise.resolve();
      faces.forEach(function (face, i) { ch = ch.then(function () { if (i) doc.addPage([L, Hm], L > Hm ? 'landscape' : 'portrait'); return ecrirePageNette(doc, face, {l: F.l, h: F.h}, f, imgs, D, opts.dpi || 300, opts.sansFormulaire ? null : champs); }); });
      return ch.then(function () { return doc.output('blob'); });
    });
  }

  racine.RENDU = {POLICES: POLICES, POL: POL, chargerPolices: chargerPolices, ajouterPolicePerso: ajouterPolicePerso, persos: persos,
    dessinerFace: dessinerFace, dessinerBloc: dessinerBloc, mettreEnPage: mettreEnPage, preparer: preparer, rendreCanvas: rendreCanvas, facesDe: facesDe,
    exporterPDFNet: exporterPDFNet, aOmbre: aOmbre, vectorisable: vectorisable, texteDe: texteDe, rgba: rgba};
})(typeof window !== 'undefined' ? window : globalThis);
