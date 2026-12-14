/*
 * RETOUCHE — modifier un PDF existant (module réutilisable : Un chemin vers Soi, puis RetouchePDF)
 * ------------------------------------------------------------------
 * Sans interface. S'appuie sur pdf-lib (MIT) et fontkit pour les polices.
 * Le PDF d'origine est conservé (texte et dessins vectoriels restent nets) ; on ajoute par-dessus.
 *
 *   RETOUCHE.infos(octets)                         → {pages: [{l, h, rot}]}  (points PDF, rotation d'origine)
 *   RETOUCHE.appliquer(octets, ops, ressources)    → Uint8Array
 *       ops.pages   : [{src, rot}]  nouvel ordre des pages (une page absente = supprimée), rot = rotation ajoutée (0/90/180/270)
 *       ops.ajouts  : [{page, type: 'texte'|'image'|'rect', u, v, w, h, …}]  positions en fraction de la page AFFICHÉE
 *                     (u, v = coin haut-gauche ; page = indice dans le NOUVEL ordre)
 *                     texte : texte, taille (points), couleur '#rrggbb', police (clé), interligne, opacite
 *                     image : octets (PNG ou JPG), typeImage 'png'|'jpg', opacite
 *                     rect  : couleur, opacite (surligner = jaune 0,35 ; cacher = blanc ou noir 1)
 *       ops.aplatir : {indice: {octets, typeImage}}  page remplacée par une image (caviardage réel)
 *       ressources  : {PDFLib, fontkit, polices: {cle: octetsTTF}}
 *   RETOUCHE.assembler([octets, …], ressources)    → Uint8Array
 */
(function (racine) {
  'use strict';
  var R = {};
  function lib(res) { var L = (res && res.PDFLib) || racine.PDFLib; if (!L) throw new Error('Module PDF (pdf-lib) absent'); return L; }
  function rgb(L, hex) {
    var h = String(hex || '#000000').replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16); if (!isFinite(n)) n = 0;
    return L.rgb((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255);
  }
  function rotDe(p) { var a = p.getRotation().angle || 0; return ((a % 360) + 360) % 360; }
  /* Point (u, v) de la page affichée → point de la page PDF non tournée */
  R.versPage = function (u, v, W, H, rot) {
    if (rot === 90) return {x: v * W, y: u * H};
    if (rot === 180) return {x: (1 - u) * W, y: v * H};
    if (rot === 270) return {x: (1 - v) * W, y: (1 - u) * H};
    return {x: u * W, y: (1 - v) * H};
  };
  R.tailleAffichee = function (W, H, rot) { return rot % 180 ? {l: H, h: W} : {l: W, h: H}; };

  R.infos = function (octets, res) {
    var L = lib(res);
    return L.PDFDocument.load(octets, {ignoreEncryption: true}).then(function (doc) {
      return {pages: doc.getPages().map(function (p) { var s = p.getSize(); return {l: s.width, h: s.height, rot: rotDe(p)}; })};
    });
  };
  function couperTexte(texte, police, taille, largeur) {
    var lignes = [];
    String(texte || '').split('\n').forEach(function (par) {
      var mots = par.split(/\s+/).filter(Boolean), l = '';
      if (!mots.length) { lignes.push(''); return; }
      mots.forEach(function (m) { var e = l ? l + ' ' + m : m; if (!l || police.widthOfTextAtSize(e, taille) <= largeur) l = e; else { lignes.push(l); l = m; } });
      lignes.push(l);
    });
    return lignes;
  }
  /* Remplace les caractères que la police standard ne sait pas écrire */
  function nettoyer(t, standard) { return standard ? String(t).replace(/[’‘]/g, "'").replace(/[“”«»]/g, '"').replace(/…/g, '...').replace(/[  ]/g, ' ').replace(/[^\x20-\x7e -ÿ\n€œŒ]/g, '?') : String(t).replace(/[ ]/g, ' '); }

  R.appliquer = function (octets, ops, res) {
    var L = lib(res); ops = ops || {}; res = res || {};
    var fontkit = res.fontkit || racine.fontkit;
    return L.PDFDocument.load(octets, {ignoreEncryption: true}).then(function (src) {
      return L.PDFDocument.create().then(function (doc) {
        if (fontkit) doc.registerFontkit(fontkit);
        var ordre = ops.pages || src.getPages().map(function (p, i) { return {src: i, rot: 0}; });
        if (!ordre.length) throw new Error('Le document doit garder au moins une page');
        ordre.forEach(function (o) { if (!(o.src >= 0 && o.src < src.getPageCount())) throw new Error('Page ' + (o.src + 1) + ' inexistante'); });
        return doc.copyPages(src, ordre.map(function (o) { return o.src; })).then(function (copies) {
          var polices = {}, attente = [];
          function police(cle) {
            if (polices[cle]) return polices[cle];
            var ttf = res.polices && res.polices[cle];
            polices[cle] = ttf && fontkit ? doc.embedFont(ttf, {subset: true}).then(function (f) { return {f: f, standard: false}; })
              : doc.embedFont(L.StandardFonts.Helvetica).then(function (f) { return {f: f, standard: true}; });
            return polices[cle];
          }
          var aplatir = ops.aplatir || {};
          copies.forEach(function (p, i) {
            if (aplatir[i]) {
              var a = aplatir[i], s = p.getSize(), r0 = rotDe(p), t = R.tailleAffichee(s.width, s.height, r0);
              var np = doc.addPage([t.l, t.h]);
              attente.push((a.typeImage === 'png' ? doc.embedPng(a.octets) : doc.embedJpg(a.octets)).then(function (im) { np.drawImage(im, {x: 0, y: 0, width: t.l, height: t.h}); }));
              np.__rot0 = 0; np.__ajoutRot = ordre[i].rot || 0;
            } else { doc.addPage(p); p.__rot0 = rotDe(p); p.__ajoutRot = ordre[i].rot || 0; }
          });
          return Promise.all(attente).then(function () {
            var pages = doc.getPages();
            return (ops.ajouts || []).reduce(function (ch, aj) {
              return ch.then(function () {
                var p = pages[aj.page]; if (!p) return;
                var s = p.getSize(), r0 = p.__rot0 || 0, W = s.width, H = s.height, aff = R.tailleAffichee(W, H, r0);
                var bas = R.versPage(aj.u, aj.v + aj.h, W, H, r0), deg = L.degrees(r0), op = aj.opacite == null ? 1 : aj.opacite;
                var lw = aj.w * aff.l, lh = aj.h * aff.h;
                if (aj.type === 'rect') { p.drawRectangle({x: bas.x, y: bas.y, width: lw, height: lh, rotate: deg, color: rgb(L, aj.couleur || '#ffffff'), opacity: op, borderWidth: 0}); return; }
                if (aj.type === 'image') {
                  return (aj.typeImage === 'png' ? doc.embedPng(aj.octets) : doc.embedJpg(aj.octets)).then(function (im) { p.drawImage(im, {x: bas.x, y: bas.y, width: lw, height: lh, rotate: deg, opacity: op}); });
                }
                if (aj.type === 'texte') {
                  return police(aj.police || 'standard').then(function (pf) {
                    var taille = Math.max(4, Math.min(200, +aj.taille || 12)), il = (aj.interligne || 1.2) * taille;
                    var asc = pf.f.heightAtSize(taille, {descender: false}) || taille * 0.8;
                    couperTexte(nettoyer(aj.texte, pf.standard), pf.f, taille, lw).forEach(function (ligne, k) {
                      var pt = R.versPage(aj.u, aj.v + (k * il + asc) / aff.h, W, H, r0);
                      if (ligne) p.drawText(ligne, {x: pt.x, y: pt.y, size: taille, font: pf.f, color: rgb(L, aj.couleur), opacity: op, rotate: deg});
                    });
                  });
                }
              });
            }, Promise.resolve()).then(function () {
              pages.forEach(function (p) { if (p.__ajoutRot) p.setRotation(L.degrees(((p.__rot0 || 0) + p.__ajoutRot) % 360)); });
              return doc.save({useObjectStreams: false});
            });
          });
        });
      });
    });
  };
  R.assembler = function (liste, res) {
    var L = lib(res);
    if (!liste || !liste.length) return Promise.reject(new Error('Aucun PDF à assembler'));
    return L.PDFDocument.create().then(function (doc) {
      return liste.reduce(function (ch, o) {
        return ch.then(function () { return L.PDFDocument.load(o, {ignoreEncryption: true}); }).then(function (s) { return doc.copyPages(s, s.getPageIndices()); }).then(function (ps) { ps.forEach(function (p) { doc.addPage(p); }); });
      }, Promise.resolve()).then(function () { return doc.save({useObjectStreams: false}); });
    });
  };
  racine.RETOUCHE = R;
  if (typeof module !== 'undefined' && module.exports) module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
