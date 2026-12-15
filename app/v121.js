/*
 * Un chemin vers Soi — 1.21.0 : créateur de fiches d'exercice et récupération sur Internet
 *   « Fiches et séances » › Créer une fiche : blocs, postures dessinées, photo, aperçu en direct, PDF A4/A5, envoi
 *   « Fiches et séances » › Récupérer sur Internet : page ou PDF par son adresse, « Garder pour moi », « M'en inspirer »,
 *   images libres (Wikimedia Commons) avec la mention de l'auteur, sources libres
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS, S = window.Socle;
  if (!U || !C || !C.nettoyerFicheBlocs) return;
  var O = U.outils, esc = O.esc, RC = window.carnetRecup || null;
  var V = window.CarnetV121 = {};
  function D() { return U.donnees(); }
  function CATS() { return window.CDS_CATEGORIES_FICHES || {}; }
  function PI() { return window.PICTOS; }
  var FE = V.edition = {id: null, f: null, modifie: false, choix: false};
  var RE = V.recup = {url: '', occupe: false, res: null, lu: null, erreur: '', pdfTexte: '', commons: [], q: 'yoga posture', cherche: false, iaTexte: ''};
  V.photos = {};

  /* ================== Photos (cache pour l'aperçu et le PDF) ================== */
  function chargerPhoto(id) {
    if (!id || V.photos[id]) return Promise.resolve(V.photos[id] || null);
    if (!window.MEDIA) return Promise.resolve(null);
    return MEDIA.lire(id).then(function (r) {
      if (!r || !r.blob) return null;
      return new Promise(function (ok) {
        var fr = new FileReader(); fr.onload = function () { var im = new Image(); im.onload = function () { V.photos[id] = {url: String(fr.result), ratio: im.naturalWidth / im.naturalHeight || 1, type: /png/.test(r.blob.type) ? 'PNG' : 'JPEG'}; ok(V.photos[id]); }; im.onerror = function () { ok(null); }; im.src = String(fr.result); };
        fr.onerror = function () { ok(null); }; fr.readAsDataURL(r.blob);
      });
    });
  }
  V.preparerPhotos = function (f) { return Promise.all((f.blocs || []).filter(function (b) { return b.type === 'photo' && b.photoId; }).map(function (b) { return chargerPhoto(b.photoId); })); };
  function remplirImages(z) { (z || document).querySelectorAll('img[data-photo]').forEach(function (im) { var id = im.dataset.photo; chargerPhoto(id).then(function (p) { if (p) im.src = p.url; }); }); }

  /* ================== Aperçu (écran) ================== */
  function picto(k, t) { return PI() ? PI().svg(k, t) : ''; }
  function nomPose(k) { return PI() && PI().liste[k] ? PI().liste[k].nom : k; }
  V.apercuHTML = function (f) {
    var h = '<div class="v121-feuille v121-' + (f.format === 'A5' ? 'a5' : 'a4') + '"><div class="v121-bande">' + esc((D().asso || {}).nom || 'Un chemin vers Soi') + '<span>' + esc(CATS()[f.cat] || '') + '</span></div>' +
      '<h1>' + esc(f.titre || 'Sans titre') + '</h1><p class="v121-meta">' + esc([f.public ? 'Pour : ' + f.public : '', f.duree].filter(Boolean).join(' · ')) + '</p>' + (f.intro ? '<p class="v121-intro">' + esc(f.intro) + '</p>' : '');
    (f.blocs || []).forEach(function (b) {
      var T = b.titre ? '<h3>' + esc(b.titre) + '</h3>' : '';
      if (b.type === 'objectif') h += '<div class="v121-b v121-objectif">' + T + '<p>' + esc(b.texte) + '</p></div>';
      else if (b.type === 'materiel' || b.type === 'precautions') h += '<div class="v121-b v121-' + b.type + '">' + T + '<ul>' + b.lignes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
      else if (b.type === 'etapes') h += '<div class="v121-b">' + T + '<ol>' + b.lignes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>';
      else if (b.type === 'postures') h += '<div class="v121-b">' + T + '<div class="v121-poses">' + b.poses.map(function (k, i) { return '<figure>' + picto(k, 70) + '<figcaption><b>' + (i + 1) + '. ' + esc(nomPose(k)) + '</b>' + (b.legendes[i] ? '<br>' + esc(b.legendes[i]) : '') + '</figcaption></figure>'; }).join('') + '</div></div>';
      else if (b.type === 'respiration') h += '<div class="v121-b v121-souffle">' + T + '<p><b>' + esc(C.texteRespiration(b)) + '</b></p>' + (b.texte ? '<p>' + esc(b.texte) + '</p>' : '') + '</div>';
      else if (b.type === 'duree') h += '<div class="v121-b v121-duree">⏱ ' + (b.titre ? '<b>' + esc(b.titre) + ' :</b> ' : '') + esc(C.texteDuree(b)) + '</div>';
      else if (b.type === 'variantes') h += '<div class="v121-b">' + T + '<div class="v121-deux"><div><b>Plus facile</b><p>' + esc(b.facile || '—') + '</p></div><div><b>Plus difficile</b><p>' + esc(b.difficile || '—') + '</p></div></div></div>';
      else if (b.type === 'retenir') h += '<div class="v121-b v121-retenir">' + (T || '<h3>À retenir</h3>') + '<p>' + esc(b.texte).replace(/\n/g, '<br>') + '</p></div>';
      else if (b.type === 'photo') h += '<div class="v121-b v121-photo">' + (b.photoId ? '<img data-photo="' + esc(b.photoId) + '" alt="' + esc(b.legende || 'Photo') + '">' : '<div class="v121-sans-photo">📷 Photo à choisir</div>') + (b.legende ? '<p>' + esc(b.legende) + '</p>' : '') + (b.credit ? '<small>' + esc(b.credit) + '</small>' : '') + '</div>';
      else if (b.type === 'texte') h += '<div class="v121-b">' + T + '<p>' + esc(b.texte).replace(/\n/g, '<br>') + '</p></div>';
      else if (b.type === 'video') { var qv = b.lien && window.CarnetV123 ? CarnetV123.qr(b.lien) : null; h += '<div class="v121-b v121-video">' + T + '<div class="v121-deux"><div>' + (qv ? qv.createSvgTag({cellSize: 3, margin: 2, scalable: true}) : '<div class="v121-sans">Pas encore de lien : déposez la vidéo (Drive, site ou YouTube)</div>') + '</div><div><p>' + esc(b.texte || 'Scannez le code avec l’appareil photo du téléphone') + '</p>' + (b.lien ? '<p class="compte">' + esc(b.lien) + '</p>' : '') + '</div></div></div>'; }
    });
    if (f.inspiree && f.inspiree.url) h += '<p class="v121-source">Fiche rédigée par l’association, inspirée de : ' + esc(f.inspiree.titre || f.inspiree.url) + '</p>';
    else if (f.source) h += '<p class="v121-source">Source : ' + esc(f.source) + '</p>';
    return h + '<div class="v121-prec">⚠ ' + esc(window.CDS_PRECAUTION || '') + '</div></div>';
  };

  /* ================== PDF (jsPDF) ================== */
  var ACC = [74, 124, 111], TXT = [36, 48, 45];
  function pdfTxt(t) { return String(t == null ? '' : t).replace(/²/g, '2').replace(/[  ]/g, ' ').replace(/…/g, '...').replace(/[←-⇿⌀-⏿☀-➿️]|[\ud800-\udfff]/g, '').replace(/×/g, 'x'); }
  V.ecrirePDF = function (doc, f) {
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), a5 = W < 160, M = a5 ? 12 : 18, L = W - 2 * M, k = a5 ? 0.85 : 1, y;
    var cat = pdfTxt(CATS()[f.cat] || '');
    function entete(suite) { doc.setFillColor.apply(doc, ACC); doc.rect(0, 0, W, 12 * k, 'F'); var lx = window.CarnetV132 ? CarnetV132.logoBandeau(doc, M - 3, 1.2 * k, 9.6 * k) : 0; doc.setTextColor(255); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5 * k); doc.text(pdfTxt((D().asso || {}).nom || 'Un chemin vers Soi'), lx ? M - 3 + lx + 3 : M, 8 * k); doc.text(cat + (suite ? ' — suite' : ''), W - M, 8 * k, {align: 'right'}); y = suite ? 22 * k : 26 * k; }
    function place(h) { if (y + h > H - 14) { doc.addPage(); entete(true); } }
    function lignesTexte(t, taille, style, couleur, retrait) {
      doc.setFont('helvetica', style || 'normal'); doc.setFontSize(taille * k); doc.setTextColor.apply(doc, couleur || TXT);
      var ls = doc.splitTextToSize(pdfTxt(t), L - (retrait || 0)), lh = taille * k * 0.48;
      ls.forEach(function (l) { place(lh + 0.5); doc.text(l, M + (retrait || 0), y); y += lh; });
    }
    function titre(t) { if (!t) return; place(12 * k); doc.setFont('helvetica', 'bold'); doc.setFontSize(12 * k); doc.setTextColor.apply(doc, ACC); doc.text(pdfTxt(t), M, y); y += 6.5 * k; }
    function liste(l, num) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5 * k); doc.setTextColor.apply(doc, TXT);
      l.forEach(function (x, i) { var ls = doc.splitTextToSize(pdfTxt(x), L - 8), lh = 5.1 * k; place(lh * ls.length + 1); doc.text(num ? (i + 1) + '.' : '•', M + 1, y); ls.forEach(function (s, j) { doc.text(s, M + 8, y + j * lh); }); y += lh * ls.length + 1.6 * k; });
    }
    /* Cadre autour d'un bloc (dessiné après le texte, en trait seulement ; pas de cadre s'il passe à la page suivante) */
    function encadre(fond, bord, fn) {
      var y0 = y, p0 = doc.getNumberOfPages();
      y += 4; fn(); y += 2;
      if (doc.getNumberOfPages() === p0) { doc.setDrawColor.apply(doc, bord); doc.setLineWidth(0.3); doc.roundedRect(M - 3, y0, L + 6, y - y0, 2, 2, 'S'); }
    }
    entete(false);
    place(12); doc.setFont('times', 'bold'); doc.setFontSize(22 * k); doc.setTextColor.apply(doc, TXT);
    doc.splitTextToSize(pdfTxt(f.titre || 'Sans titre'), L).forEach(function (l) { place(9 * k); doc.text(l, M, y); y += 8.5 * k; });
    var meta = [f.public ? 'Pour : ' + f.public : '', f.duree].filter(Boolean).join('   ·   ');
    if (meta) lignesTexte(meta, 9.5, 'normal', [110, 110, 110]);
    doc.setDrawColor.apply(doc, ACC); doc.setLineWidth(0.6); doc.line(M, y, M + 30, y); y += 5;
    if (f.intro) { lignesTexte(f.intro, 11); y += 3; }
    (f.blocs || []).forEach(function (b) {
      if (b.type === 'objectif') { encadre([228, 239, 235], ACC, function () { titre(b.titre); lignesTexte(b.texte, 10.5, 'normal', TXT, 0); }); y += 3; }
      else if (b.type === 'materiel' || b.type === 'etapes') { titre(b.titre); liste(b.lignes, b.type === 'etapes'); y += 2; }
      else if (b.type === 'precautions') { encadre([251, 240, 223], [168, 101, 18], function () { titre(b.titre); liste(b.lignes, false); }); y += 3; }
      else if (b.type === 'postures' && PI()) {
        titre(b.titre);
        var t = a5 ? 22 : 26, col = Math.max(1, Math.floor((L + 4) / (t + 14))), w = L / col;
        for (var i = 0; i < b.poses.length; i += col) {
          var rang = b.poses.slice(i, i + col), hLeg = 0;
          rang.forEach(function (kk, j) { var leg = doc.splitTextToSize(pdfTxt((i + j + 1) + '. ' + nomPose(kk)), w - 2).length + (b.legendes[i + j] ? doc.splitTextToSize(pdfTxt(b.legendes[i + j]), w - 2).length : 0); hLeg = Math.max(hLeg, leg); });
          place(t + 4 + hLeg * 4.2);
          rang.forEach(function (kk, j) {
            var x = M + j * w; PI().pdf(doc, kk, x + (w - t) / 2, y, t, ACC);
            var yy = y + t + 4; doc.setFont('helvetica', 'bold'); doc.setFontSize(8.6 * k); doc.setTextColor.apply(doc, TXT);
            doc.splitTextToSize(pdfTxt((i + j + 1) + '. ' + nomPose(kk)), w - 2).forEach(function (s) { doc.text(s, x + w / 2, yy, {align: 'center'}); yy += 3.9; });
            doc.setFont('helvetica', 'normal'); doc.setTextColor(90);
            if (b.legendes[i + j]) doc.splitTextToSize(pdfTxt(b.legendes[i + j]), w - 2).forEach(function (s) { doc.text(s, x + w / 2, yy, {align: 'center'}); yy += 3.9; });
          });
          y += t + 6 + hLeg * 4.2;
        }
        y += 2;
      }
      else if (b.type === 'respiration') { titre(b.titre); var r = C.texteRespiration(b); if (r) lignesTexte(r, 11, 'bold'); if (b.texte) lignesTexte(b.texte, 10.5); y += 3; }
      else if (b.type === 'duree') { var dt = C.texteDuree(b); if (dt) { lignesTexte((b.titre ? b.titre + ' : ' : 'Durée : ') + dt, 10.5, 'bold', ACC); y += 2; } }
      else if (b.type === 'variantes') {
        titre(b.titre); var w2 = (L - 6) / 2, fa = doc.splitTextToSize(pdfTxt(b.facile || '-'), w2), di = doc.splitTextToSize(pdfTxt(b.difficile || '-'), w2), n = Math.max(fa.length, di.length);
        place(6 + n * 4.8); doc.setFont('helvetica', 'bold'); doc.setFontSize(10 * k); doc.setTextColor.apply(doc, ACC); doc.text('Plus facile', M, y); doc.text('Plus difficile', M + w2 + 6, y); y += 5;
        doc.setFont('helvetica', 'normal'); doc.setTextColor.apply(doc, TXT); fa.forEach(function (s, j) { doc.text(s, M, y + j * 4.8); }); di.forEach(function (s, j) { doc.text(s, M + w2 + 6, y + j * 4.8); }); y += n * 4.8 + 4;
      }
      else if (b.type === 'retenir') {
        var ls = doc.splitTextToSize(pdfTxt(b.texte), L - 10), hh = ls.length * 5.2 + 12; place(hh + 2);
        doc.setFillColor(228, 239, 235); doc.roundedRect(M, y, L, hh, 2, 2, 'F'); doc.setFont('helvetica', 'bold'); doc.setFontSize(11 * k); doc.setTextColor.apply(doc, ACC); doc.text(pdfTxt(b.titre || 'À retenir'), M + 5, y + 6.5);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5 * k); doc.setTextColor.apply(doc, TXT); ls.forEach(function (s, j) { doc.text(s, M + 5, y + 12 + j * 5.2); }); y += hh + 4;
      }
      else if (b.type === 'photo') {
        var p = V.photos[b.photoId];
        if (p) { var mh = a5 ? 60 : 80, iw = Math.min(L, mh * p.ratio), ih = iw / p.ratio; place(ih + 10); try { doc.addImage(p.url, p.type, M + (L - iw) / 2, y, iw, ih); } catch (e) { /* image illisible */ } y += ih + 3; }
        if (b.legende) lignesTexte(b.legende, 9.5, 'italic', [90, 90, 90]);
        if (b.credit) lignesTexte(b.credit, 7.5, 'normal', [130, 130, 130]);
        y += 3;
      }
      else if (b.type === 'texte') { titre(b.titre); b.texte.split('\n').filter(Boolean).forEach(function (pa) { lignesTexte(pa, 10.5); y += 1; }); y += 2; }
      else if (b.type === 'video' && b.lien) {
        var q = window.CarnetV123 ? CarnetV123.qr(b.lien) : null, cq = a5 ? 26 : 32;
        place(cq + 14); titre(b.titre);
        if (q) { var nq = q.getModuleCount(), mq = cq / nq; doc.setFillColor(0, 0, 0); for (var qr = 0; qr < nq; qr++) for (var qc = 0; qc < nq; qc++) if (q.isDark(qr, qc)) doc.rect(M + qc * mq, y + qr * mq, mq, mq, 'F'); }
        var yq = y; y += 2; var Ls = L; doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(40, 40, 40);
        doc.splitTextToSize(pdfTxt(b.texte || 'Scannez le code avec l’appareil photo du téléphone'), Ls - cq - 6).forEach(function (l) { doc.text(l, M + cq + 6, y + 4); y += 5; });
        doc.setFontSize(8); doc.setTextColor(120, 120, 120); doc.splitTextToSize(b.lien, Ls - cq - 6).forEach(function (l) { doc.text(l, M + cq + 6, y + 4); y += 4; });
        y = Math.max(y, yq + cq) + 4;
      }
    });
    if (f.inspiree && f.inspiree.url) lignesTexte('Fiche rédigée par l’association, inspirée de : ' + (f.inspiree.titre || f.inspiree.url), 8, 'italic', [120, 120, 120]);
    else if (f.source) lignesTexte('Source : ' + f.source, 8, 'italic', [120, 120, 120]);
    var pr = doc.splitTextToSize(pdfTxt(window.CDS_PRECAUTION || ''), L - 10); y += 2; place(pr.length * 4.3 + 8);
    doc.setFillColor(246, 244, 239); doc.setDrawColor(227, 224, 216); doc.roundedRect(M, y, L, pr.length * 4.3 + 6, 2, 2, 'FD');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5 * k); doc.setTextColor(95); pr.forEach(function (l, j) { doc.text(l, M + 5, y + 5.5 + j * 4.3); });
    return doc;
  };
  V.documentPDF = function (f) {
    if (!window.jspdf) return null;
    var doc = new window.jspdf.jsPDF({unit: 'mm', format: f.format === 'A5' ? 'a5' : 'a4'});
    V.ecrirePDF(doc, f);
    var n = doc.getNumberOfPages(), W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), a = D().asso || {};
    for (var i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(140); doc.text(pdfTxt([(a.site || '').replace(/^https?:\/\//, '').replace(/\/$/, ''), a.tel].filter(Boolean).join(' · ')), W < 160 ? 12 : 18, H - 7); doc.text(i + ' / ' + n, W - (W < 160 ? 12 : 18), H - 7, {align: 'right'}); }
    return doc;
  };
  function nomFichier(t) { return String(t || 'fiche').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9 _-]+/g, ' ').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 60) || 'fiche'; }
  V.pdf = function (f) {
    if (!O.horsCadre()) return;
    V.preparerPhotos(f).then(function () { var doc = V.documentPDF(f); if (!doc) return O.toast('Module PDF absent', 'bad'); if (S) S.exports.telecharger(nomFichier(f.titre) + (f.format === 'A5' ? '-a5' : '') + '.pdf', doc.output('blob')); O.toast('PDF prêt', 'ok'); });
  };

  /* ================== Pièce jointe pour Contacter ================== */
  var PIECES = {};
  V.preparer = function (cle) {
    var m = String(cle).match(/^(fiche|doc):(.+)$/); if (!m) return Promise.reject(new Error('Pièce inconnue'));
    if (m[1] === 'fiche') {
      var f = (window.CarnetBiblio ? CarnetBiblio.fiches() : []).filter(function (x) { return x.id === m[2]; })[0]; if (!f) return Promise.reject(new Error('Fiche introuvable'));
      var dr = C.droitsDistribution(f); if (!dr.ok) return Promise.reject(new Error(dr.message));
      return V.preparerPhotos(f).then(function () {
        var doc = f.blocs ? V.documentPDF(f) : (window.CarnetBiblio && CarnetBiblio.docFiche ? CarnetBiblio.docFiche(f) : null); if (!doc) throw new Error('Module PDF absent');
        var dataUrl = doc.output('datauristring'); PIECES[cle] = {nom: nomFichier(f.titre) + '.pdf', base64: dataUrl.split(',')[1], blob: doc.output('blob'), excel: false, titre: f.titre, rappel: dr.rappel || ''};
        return PIECES[cle];
      });
    }
    var x = C.parId(D().documents || [], m[2]); if (!x) return Promise.reject(new Error('Document introuvable'));
    var dd = C.droitsDistribution(x); if (!dd.ok) return Promise.reject(new Error(dd.message));
    return MEDIA.lire(x.id).then(function (r) {
      if (!r || !r.blob) throw new Error('Fichier absent de cet ordinateur');
      return new Promise(function (ok) { var fr = new FileReader(); fr.onload = function () { PIECES[cle] = {nom: nomFichier(x.titre) + '.pdf', base64: String(fr.result).split(',')[1], blob: r.blob, excel: false, titre: x.titre, mention: dd.mention, rappel: dd.rappel}; ok(PIECES[cle]); }; fr.readAsDataURL(r.blob); });
    });
  };
  V.piece = function (cle) { return PIECES[cle] || null; };
  V.nomPiece = function (cle) { var p = PIECES[cle]; return p ? (/^doc:/.test(cle) ? 'Document' : 'Fiche') + ' « ' + p.titre + ' »' : 'Fiche'; };
  V.envoyer = function (cle) {
    V.preparer(cle).then(function (p) {
      var CV = window.CarnetV114 && CarnetV114.etat; if (!CV) return O.toast('Rubrique Contacter absente', 'bad');
      CV.piece = cle; CV.modele = 'libre';
      CV.sujet = (/^doc:/.test(cle) ? 'Document : ' : 'Fiche : ') + p.titre;
      CV.texte = 'Bonjour {prénom},\n\nVoici ' + (/^doc:/.test(cle) ? 'le document' : 'la fiche') + ' « ' + p.titre + ' », à garder et à pratiquer à votre rythme.' + (p.mention ? '\n\nSource : ' + p.mention : '') + '\n\nBelle pratique,\n' + (((D().asso || {}).responsable || '').split(' ')[0] || '');
      if (p.rappel) O.toast(p.rappel, 'info');
      O.fermerDetail && O.fermerDetail(); U.etat.sous.contacter = 'groupe'; U.aller('contacter'); U.rendre();
    }, function (e) { O.toast(e.message, 'bad'); });
  };

  /* ================== Créer une fiche ================== */
  function mesFichesBlocs() { return (D().fiches || []).filter(function (f) { return f.blocs; }); }
  function ouvrirEditeur(f, id) { FE.f = JSON.parse(JSON.stringify(f)); FE.id = id || null; FE.modifie = !id; FE.choix = false; V.preparerPhotos(FE.f).then(majApercu); }
  V.ouvrirCreateur = function (id) {
    var f = C.parId(D().fiches || [], id); if (!f) return;
    ouvrirEditeur(f, id); O.fermerDetail && O.fermerDetail(); U.etat.sous.bibliotheque = 'createur'; U.aller('bibliotheque'); U.rendre();
  };
  V.creerDepuis = function (f) { ouvrirEditeur(f, null); U.etat.sous.bibliotheque = 'createur'; U.aller('bibliotheque'); U.rendre(); };
  function vueCreateur() {
    if (!FE.f) {
      var l = mesFichesBlocs();
      return '<div class="carte"><h3>Partir d’un modèle</h3><div class="v121-modeles">' + C.MODELES_FICHE.map(function (m) { var p = (m.f.blocs.filter(function (b) { return b.type === 'postures'; })[0] || {}).poses || []; return '<button class="v121-modele" data-act="v121-modele" data-id="' + m.id + '">' + (p[0] ? picto(p[0], 48) : '<span class="v121-ico">📝</span>') + '<b>' + esc(m.nom) + '</b><small>' + esc(m.f.titre) + '</small></button>'; }).join('') +
        '<button class="v121-modele" data-act="v121-modele" data-id=""><span class="v121-ico">➕</span><b>Page blanche</b><small>Juste un titre</small></button></div></div>' +
        '<div class="carte"><h3>Mes fiches créées ici (' + l.length + ')</h3>' + (l.length ? '<ul class="liste-simple">' + l.map(function (f) { return '<li><span>' + (C.estFavori(D(), f.id) ? '★ ' : '') + '<a href="#" data-act="v121-ouvrir" data-id="' + f.id + '">' + esc(f.titre) + '</a> <small class="compte">' + esc([f.format, (f.blocs || []).length + ' blocs', (f.mots || []).join(', ')].filter(Boolean).join(' · ')) + '</small></span><button class="btn petit" data-act="v121-ouvrir" data-id="' + f.id + '">Modifier</button></li>'; }).join('') + '</ul>' : '<p class="compte">Aucune pour l’instant. Les fiches de départ (onglet « Fiches à imprimer ») se transforment aussi en fiche en blocs avec « Faire ma version en blocs ».</p>') + '</div>';
    }
    var f = FE.f;
    var h = '<div class="v121-editeur"><div class="v121-gauche"><div class="v114-ligne v121-haut"><h2 class="v121-h">' + (FE.id ? 'Modifier la fiche' : 'Nouvelle fiche') + (FE.modifie ? ' <span class="tag warn">non enregistrée</span>' : '') + '</h2><span class="esp"></span><button class="btn" data-act="v121-fermer">Fermer</button></div><div class="carte form v121-entete-fiche">' +
      O.champ({k: 'titre', label: 'Titre', val: f.titre, req: true}) +
      '<div class="ligne3">' + O.champ({k: 'cat', label: 'Catégorie', type: 'select', options: O.options(CATS(), f.cat)}) + O.champ({k: 'public', label: 'Pour qui', val: f.public}) + O.champ({k: 'duree', label: 'Durée', val: f.duree}) + '</div>' +
      O.champ({k: 'intro', label: 'Présentation (facultatif)', type: 'textarea', val: f.intro}) +
      '<div class="ligne2">' + O.champ({k: 'format', label: 'Format du PDF', type: 'select', options: O.options(C.FORMATS_FICHE, f.format)}) + O.champ({k: 'mots', label: 'Mots-clés (séparés par des virgules)', val: (f.mots || []).join(', '), ph: 'dos, maison, débutants'}) + '</div></div>';
    h += (f.blocs || []).map(function (b, i) { return blocHTML(b, i, f.blocs.length); }).join('');
    h += '<div class="carte v121-ajout"><div class="v114-ligne"><div class="champ"><label for="v121-type">Ajouter un bloc</label><select id="v121-type">' + Object.keys(C.TYPES_BLOCS).map(function (t) { return '<option value="' + t + '">' + C.TYPES_BLOCS[t].ico + ' ' + esc(C.TYPES_BLOCS[t].nom) + '</option>'; }).join('') + '</select></div><button class="btn" data-act="v121-ajouter">+ Ajouter</button></div></div>';
    h += '<div class="btns v121-actions"><button class="btn prim" data-act="v121-enregistrer">Enregistrer</button><button class="btn" data-act="v121-pdf">📄 PDF ' + esc(f.format) + '</button><button class="btn" data-act="v121-envoyer">✉ Envoyer aux adhérents</button>' +
      (FE.id ? '<button class="btn" data-act="v121-fav">' + (C.estFavori(D(), FE.id) ? '★ Favorite' : '☆ Favorite') + '</button><button class="btn" data-act="v121-dupliquer">Dupliquer</button><button class="btn danger" data-act="v121-supprimer">Supprimer</button>' : '') + '</div>';
    h += '</div><div class="v121-droite"><div class="v121-titre-apercu">Aperçu ' + esc(f.format) + '</div><div id="v121-apercu">' + V.apercuHTML(f) + '</div></div></div>';
    return h;
  }
  function champBloc(b, k, label, type, extra) {
    var v = b[k] == null ? '' : b[k], id = 'v121-' + b.id + '-' + k;
    if (type === 'textarea') return '<div class="champ"><label for="' + id + '">' + esc(label) + '</label><textarea id="' + id + '" data-bl="' + b.id + '" data-k="' + k + '" rows="' + (extra || 3) + '">' + esc(Array.isArray(v) ? v.join('\n') : v) + '</textarea></div>';
    return '<div class="champ"><label for="' + id + '">' + esc(label) + '</label><input id="' + id + '" data-bl="' + b.id + '" data-k="' + k + '" value="' + esc(v) + '"' + (type === 'nombre' ? ' inputmode="decimal"' : '') + '></div>';
  }
  function blocHTML(b, i, n) {
    var T = C.TYPES_BLOCS[b.type], corps = '';
    if (b.type === 'objectif' || b.type === 'retenir' || b.type === 'texte') corps = champBloc(b, 'texte', 'Texte', 'textarea', 3);
    else if (b.type === 'materiel' || b.type === 'precautions') corps = champBloc(b, 'lignes', 'Une ligne par point', 'textarea', 3);
    else if (b.type === 'etapes') corps = champBloc(b, 'lignes', 'Une étape par ligne (numérotées automatiquement)', 'textarea', 5);
    else if (b.type === 'respiration') corps = '<div class="ligne4">' + champBloc(b, 'inspire', 'Inspirer (s)', 'nombre') + champBloc(b, 'retenue', 'Retenir (s)', 'nombre') + champBloc(b, 'expire', 'Expirer (s)', 'nombre') + champBloc(b, 'cycles', 'Cycles', 'nombre') + '</div><p class="compte v121-calc" data-calc="' + b.id + '">' + esc(C.texteRespiration(b)) + '</p>' + champBloc(b, 'texte', 'Consignes', 'textarea', 2);
    else if (b.type === 'duree') corps = '<div class="ligne3">' + champBloc(b, 'minutes', 'Minutes', 'nombre') + champBloc(b, 'series', 'Séries', 'nombre') + champBloc(b, 'repetitions', 'Répétitions', 'nombre') + '</div>' + champBloc(b, 'texte', 'Précision (facultatif)');
    else if (b.type === 'variantes') corps = '<div class="ligne2">' + champBloc(b, 'facile', 'Plus facile', 'textarea', 2) + champBloc(b, 'difficile', 'Plus difficile', 'textarea', 2) + '</div>';
    else if (b.type === 'photo') corps = '<div class="v114-ligne">' + (b.photoId ? '<img class="v121-mini" data-photo="' + esc(b.photoId) + '" alt="">' : '') + '<label class="btn">📷 Choisir une photo<input type="file" accept="image/*" data-photo-bloc="' + b.id + '" hidden></label><button class="btn" data-act="v121-commons" data-id="' + b.id + '">Image libre (Wikimedia)</button></div>' + champBloc(b, 'legende', 'Légende') + champBloc(b, 'credit', 'Crédit (auteur, licence)');
    else if (b.type === 'video') { var dv = D(), lv = (dv.videos || []).filter(function (v) { return C.lienVideo(v); }); corps = '<div class="champ"><label for="v121-' + b.id + '-vid">Vidéo de la vidéothèque</label><select id="v121-' + b.id + '-vid" data-v121-video="' + b.id + '"><option value="">— choisir —</option>' + lv.map(function (v) { return '<option value="' + v.id + '"' + (v.id === b.videoId ? ' selected' : '') + '>' + esc(v.titre) + '</option>'; }).join('') + '</select><span class="aide-champ">Seules les vidéos déjà déposées (Drive, site ou YouTube) ont un lien.</span></div>' + champBloc(b, 'lien', 'ou lien de la vidéo (https://…)') + champBloc(b, 'texte', 'Texte à côté du code', 'textarea', 2); }
    else if (b.type === 'postures') {
      corps = '<div class="v121-choisies">' + (b.poses.length ? b.poses.map(function (k, j) { return '<div class="v121-pose">' + picto(k, 40) + '<div class="v121-pose-txt"><b>' + (j + 1) + '. ' + esc(nomPose(k)) + '</b><input data-leg="' + b.id + '" data-i="' + j + '" value="' + esc(b.legendes[j] || '') + '" placeholder="Consigne (souffle, durée…)" aria-label="Consigne pour ' + esc(nomPose(k)) + '"></div><span class="v121-bt"><button class="btn petit" data-act="v121-pose-haut" data-id="' + b.id + '" data-i="' + j + '"' + (j ? '' : ' disabled') + ' aria-label="Monter">↑</button><button class="btn petit" data-act="v121-pose-retirer" data-id="' + b.id + '" data-i="' + j + '" aria-label="Retirer">✕</button></span></div>'; }).join('') : '<p class="compte">Touchez les dessins ci-dessous pour les ajouter dans l’ordre.</p>') + '</div>' +
        '<details class="v121-galerie" data-gal="' + b.id + '"' + (!b.poses.length || GAL[b.id] ? ' open' : '') + '><summary>Choisir des postures (' + (PI() ? PI().cles().length : 0) + ' dessins)</summary><div class="v121-pictos">' + (PI() ? PI().cles().map(function (k) { return '<button class="v121-picto' + (b.poses.indexOf(k) >= 0 ? ' pris' : '') + '" data-act="v121-pose-ajouter" data-id="' + b.id + '" data-k="' + k + '" title="' + esc(nomPose(k)) + '">' + picto(k, 44) + '<small>' + esc(nomPose(k)) + '</small></button>'; }).join('') : '') + '</div></details>';
    }
    return '<div class="carte v121-bloc" data-bloc="' + b.id + '"><div class="v121-bloc-tete"><span class="v121-ico">' + T.ico + '</span><span class="tag">' + esc(T.nom) + '</span><input class="v121-bloc-titre" data-bl="' + b.id + '" data-k="titre" value="' + esc(b.titre) + '" placeholder="Titre du bloc (facultatif)" aria-label="Titre du bloc"><span class="v121-bt">' +
      '<button class="btn petit" data-act="v121-haut" data-i="' + i + '"' + (i ? '' : ' disabled') + ' aria-label="Monter le bloc">↑</button><button class="btn petit" data-act="v121-bas" data-i="' + i + '"' + (i < n - 1 ? '' : ' disabled') + ' aria-label="Descendre le bloc">↓</button><button class="btn petit" data-act="v121-copie-bloc" data-i="' + i + '" aria-label="Dupliquer le bloc">⧉</button><button class="btn petit" data-act="v121-retirer" data-i="' + i + '" aria-label="Supprimer le bloc">✕</button></span></div>' + corps + '</div>';
  }
  var tAp = null, GAL = {};
  document.addEventListener('toggle', function (e) { var t = e.target; if (t && t.dataset && t.dataset.gal) GAL[t.dataset.gal] = t.open; }, true);
  function majApercu() { var z = document.getElementById('v121-apercu'); if (!z || !FE.f) return; z.innerHTML = V.apercuHTML(FE.f); remplirImages(z); }
  function majApercuBientot() { clearTimeout(tAp); tAp = setTimeout(majApercu, 250); }
  function bloc(id) { return (FE.f.blocs || []).filter(function (b) { return b.id === id; })[0]; }
  function marquer() { if (!FE.modifie) { FE.modifie = true; var t = document.querySelector('.v121-h'); if (t && !t.querySelector('.tag')) t.insertAdjacentHTML('beforeend', ' <span class="tag warn">non enregistrée</span>'); } }
  /* Valeur saisie → fiche en cours (les nombres faux sont signalés dans le champ, sans bloquer la saisie) */
  function saisie(el) {
    if (!FE.f) return;
    var k = el.dataset.k, v = el.value;
    if (el.dataset.bl) {
      var b = bloc(el.dataset.bl); if (!b) return;
      if (k === 'lignes') b.lignes = v.split('\n'); else if (['inspire', 'retenue', 'expire', 'cycles', 'minutes', 'series', 'repetitions'].indexOf(k) >= 0) {
        var essai = Object.assign({}, b); essai[k] = v;
        try { var n = C.nettoyerBloc(essai); b[k] = n[k]; el.setCustomValidity(''); el.classList.remove('erreur'); el.title = ''; } catch (e) { el.setCustomValidity(e.message); el.classList.add('erreur'); el.title = e.message; return; }
        var c = document.querySelector('[data-calc="' + b.id + '"]'); if (c) c.textContent = C.texteRespiration(b);
      } else b[k] = v;
    } else if (el.dataset.leg) { var bb = bloc(el.dataset.leg); if (bb) bb.legendes[+el.dataset.i] = v; }
    else if (el.closest('.v121-entete-fiche') && k) { if (k === 'mots') FE.f.mots = v; else FE.f[k] = v; }
    marquer(); majApercuBientot();
  }
  function lireFiche() { var f = JSON.parse(JSON.stringify(FE.f)); f.blocs = (f.blocs || []).map(function (b) { if (b.type === 'postures') b.legendes = b.poses.map(function (_, i) { return (b.legendes || [])[i] || ''; }); return b; }); return f; }
  function structure(fn) { fn(FE.f.blocs); marquer(); U.rendre(); }

  /* ================== Récupérer sur Internet ================== */
  function vueRecuperer() {
    var h = '<div class="carte"><h3>Récupérer une page ou un PDF</h3>' + (RC ? '' : '<p class="alerte info">Dans la page Claude, les sites extérieurs ne sont pas joignables : ouvrez l’application pour récupérer une page. Vous pouvez aussi enregistrer le PDF depuis le navigateur puis l’ajouter dans « Mes documents PDF ».</p>') +
      '<div class="v114-ligne"><div class="champ v121-url"><label for="v121-url">Adresse de la page ou du PDF</label><input id="v121-url" value="' + esc(RE.url) + '" placeholder="https://…" inputmode="url"' + (RC ? '' : ' disabled') + '></div><button class="btn prim" data-act="v121-recuperer"' + (RC && !RE.occupe ? '' : ' disabled') + '>' + (RE.occupe ? 'Récupération…' : 'Récupérer') + '</button></div>' +
      '<p class="compte">Seule l’adresse est demandée au site : pas de compte, pas de cookie. Adresses locales (box, NAS…) refusées.</p>' + (RE.erreur ? '<p class="alerte bad">' + esc(RE.erreur) + '</p>' : '') + '</div>';
    if (RE.res) {
      var r = RE.res, lu = RE.lu || {}, libre = r.type === 'pdf' ? !!RE.libre : !!lu.libre, texte = r.type === 'pdf' ? RE.pdfTexte : lu.texte;
      h += '<div class="carte v121-resultat"><div class="v114-ligne"><h3>' + (r.type === 'pdf' ? '📄 ' : '🌐 ') + esc(RE.titre || lu.titre || r.url) + '</h3><span class="esp"></span>' + O.tag(libre ? 'Licence libre : partageable en citant l’auteur' : 'Usage personnel', libre ? 'ok' : 'warn') + '</div>' +
        '<p class="compte">' + esc([lu.site || hote(r.url), lu.auteur ? 'par ' + lu.auteur : '', (r.taille / 1024 >= 1024 ? (r.taille / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(r.taille / 1024)) + ' Ko'), texte ? texte.split(/\s+/).length + ' mots' : ''].filter(Boolean).join(' · ')) + ' — <a href="#" data-act="v121-lien" data-u="' + esc(r.url) + '">ouvrir dans le navigateur</a></p>' +
        (texte ? '<pre class="v121-texte">' + esc(texte.slice(0, 2500)) + (texte.length > 2500 ? '\n…' : '') + '</pre>' : '<p class="compte">' + (r.type === 'pdf' ? 'Texte non lisible (PDF scanné en image ?) : il sera gardé tel quel.' : 'Pas de texte lisible sur cette page.') + '</p>') +
        ((lu.pdfs || []).length ? '<h3>PDF trouvés sur la page</h3><ul class="liste-simple">' + lu.pdfs.slice(0, 12).map(function (p) { return '<li><span>📄 ' + esc(p.titre) + '</span><button class="btn petit" data-act="v121-recup-pdf" data-u="' + esc(p.url) + '">Récupérer ce PDF</button></li>'; }).join('') + '</ul>' : '') +
        '<div class="form"><div class="ligne3">' + O.champ({k: 'r_titre', label: 'Titre', val: RE.titre || lu.titre || ''}) + O.champ({k: 'r_cat', label: 'Catégorie', type: 'select', options: O.options(CATS(), 'yoga')}) + O.champ({k: 'r_mots', label: 'Mots-clés', ph: 'dos, respiration…'}) + '</div></div>' +
        '<div class="btns"><button class="btn prim" data-act="v121-garder">Garder pour moi (Mes documents)</button><button class="btn" data-act="v121-inspirer"' + (texte ? '' : ' disabled') + '>✨ M’en inspirer (fiche réécrite par l’assistant)</button></div>' +
        '<p class="compte">« Garder pour moi » : le ' + (r.type === 'pdf' ? 'PDF' : 'texte de la page (mis en PDF)') + ' est rangé avec son adresse et la date. ' + (libre ? 'Sa licence libre permet de le partager en citant l’auteur.' : 'Sans licence libre, il reste pour votre usage : le logiciel ne l’enverra pas aux adhérents.') + ' « M’en inspirer » : l’assistant rédige une nouvelle fiche avec ses propres mots, à relire, que vous pourrez distribuer.</p>' +
        '<div id="v121-ia-zone"></div>' + (RE.iaTexte ? '<div class="btns"><button class="btn prim" data-act="v121-ia-fiche">Ouvrir cette fiche dans le créateur</button></div>' : '') + '</div>';
    }
    h += ongletCommons(null);
    var recents = (D().documents || []).filter(function (x) { return x.source; }).slice(-8).reverse();
    h += '<div class="carte"><h3>Sources libres</h3><ul class="liste-simple">' + C.SOURCES_LIBRES.map(function (s) { return '<li><span><b>' + esc(s.nom) + '</b> — ' + esc(s.quoi) + '</span><button class="btn petit" data-act="v121-lien" data-u="' + esc(s.url) + '">Ouvrir</button></li>'; }).join('') + '</ul><p class="compte">D’autres fiches gratuites sont listées dans l’onglet « Ressources gratuites » : elles appartiennent à leurs auteurs (à lire et à garder pour soi).</p></div>';
    if (recents.length) h += '<div class="carte"><h3>Derniers documents récupérés</h3><ul class="liste-simple">' + recents.map(function (x) { return '<li><span>' + (x.type === 'page' ? '🌐 ' : '📄 ') + '<a href="#" data-act="bib-doc" data-id="' + x.id + '">' + esc(x.titre) + '</a> <small class="compte">' + esc((x.source.site || '') + ' · ' + x.source.date.split('-').reverse().join('/')) + '</small></span>' + O.tag(x.source.libre ? 'libre' : 'personnel', x.source.libre ? 'ok' : 'info') + '</li>'; }).join('') + '</ul></div>';
    return h;
  }
  function ongletCommons(blocId) {
    return '<div class="carte"><h3>Images libres (Wikimedia Commons)</h3>' + (RC ? '' : '<p class="compte">Dans l’application seulement.</p>') +
      '<div class="v114-ligne"><div class="champ"><label for="v121-q">Chercher (de préférence en anglais : « yoga cat pose »)</label><input id="v121-q" value="' + esc(RE.q) + '"' + (RC ? '' : ' disabled') + '></div><button class="btn" data-act="v121-commons-chercher"' + (RC && !RE.cherche ? '' : ' disabled') + '>' + (RE.cherche ? 'Recherche…' : 'Chercher') + '</button></div>' +
      (RE.commons.length ? '<div class="v121-images">' + RE.commons.map(function (im, i) { return '<figure><img src="' + esc(im.url) + '" alt="' + esc(im.titre) + '" loading="lazy" referrerpolicy="no-referrer"><figcaption>' + esc(im.titre) + '<br><small>' + esc(im.auteur + ' · ' + im.licence) + '</small></figcaption><button class="btn petit" data-act="v121-commons-prendre" data-i="' + i + '"' + (blocId ? ' data-id="' + blocId + '"' : '') + '>' + (FE.f ? 'Mettre dans la fiche' : 'Utiliser dans une nouvelle fiche') + '</button></figure>'; }).join('') + '</div><p class="compte">Seules les images sous licence libre (CC BY, CC BY-SA, CC0, domaine public) sont montrées ; le crédit de l’auteur est ajouté sous la photo.</p>' : '') + '</div>';
  }
  function hote(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function base64VersBlob(b64, type) { var s = atob(b64), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], {type: type}); }
  function textePDF(b64) {
    if (!window.pdfjsLib) return Promise.resolve('');
    try { pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js'; } catch (e) { /* rien */ }
    var s = atob(b64), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return pdfjsLib.getDocument({data: a}).promise.then(function (pdf) {
      var n = Math.min(pdf.numPages, 40), p = Promise.resolve(''), titre = '';
      pdf.getMetadata().then(function (m) { titre = m && m.info && m.info.Title || ''; RE.titrePDF = titre; }, function () {});
      for (var k = 1; k <= n; k++) (function (k) { p = p.then(function (acc) { return pdf.getPage(k).then(function (pg) { return pg.getTextContent(); }).then(function (tc) { var l = [], y = null; tc.items.forEach(function (it) { var yy = it.transform ? Math.round(it.transform[5]) : 0; if (y !== null && yy !== y) l.push('\n'); l.push(it.str); y = yy; }); return acc + l.join('') + '\n\n'; }); }); })(k);
      return p;
    }).then(function (t) { return C.texteNettoye(t); }, function () { return ''; });
  }
  function recuperer(url) {
    var u; try { u = C.analyserAdresse(url); } catch (e) { RE.erreur = e.message; return U.rendre(); }
    RE.url = u; RE.occupe = true; RE.erreur = ''; RE.res = null; RE.lu = null; RE.pdfTexte = ''; RE.titre = ''; RE.iaTexte = ''; RE.libre = false; U.rendre();
    RC.recuperer({url: u}).then(function (r) {
      if (!r || !r.ok) { RE.occupe = false; RE.erreur = (r && r.erreur) || 'Récupération impossible'; return U.rendre(); }
      if (r.type === 'html') { RE.res = r; RE.lu = C.lireHTML(r.texte, r.url); RE.titre = RE.lu.titre; delete r.texte; RE.occupe = false; return U.rendre(); }
      if (r.type === 'pdf') { RE.res = r; RE.lu = {site: hote(r.url), pdfs: []}; return textePDF(r.base64).then(function (t) { RE.pdfTexte = t; RE.titre = RE.titrePDF || decodeURIComponent(r.url.split('/').pop().replace(/\.pdf.*$/i, '')).replace(/[_-]+/g, ' '); RE.libre = C.LICENCES_LIBRES.test(t.slice(0, 20000)); RE.occupe = false; U.rendre(); }); }
      RE.occupe = false; RE.erreur = 'Cette adresse donne ' + (r.type === 'image' ? 'une image : utilisez la recherche d’images libres, ou enregistrez-la depuis le navigateur.' : 'un fichier qui n’est ni une page ni un PDF.'); U.rendre();
    }, function (e) { RE.occupe = false; RE.erreur = e.message; U.rendre(); });
  }
  /* Une page gardée devient un petit PDF lisible partout (texte, adresse, date) */
  function pageEnPDF(titre, texte, src) {
    var doc = new window.jspdf.jsPDF({unit: 'mm', format: 'a4'}), M = 18, L = 174, y = 20;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.splitTextToSize(pdfTxt(titre), L).forEach(function (l) { doc.text(l, M, y); y += 7; });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(110); doc.splitTextToSize(pdfTxt('Page récupérée le ' + src.date.split('-').reverse().join('/') + ' depuis ' + src.url + (src.licence ? ' — licence : ' + src.licence : ' — usage personnel')), L).forEach(function (l) { doc.text(l, M, y); y += 4; });
    y += 4; doc.setTextColor(30); doc.setFontSize(10.5);
    String(texte || '').split('\n').forEach(function (p) {
      var titreP = /^## /.test(p); p = p.replace(/^## /, ''); if (!p.trim()) { y += 2; return; }
      doc.setFont('helvetica', titreP ? 'bold' : 'normal'); doc.setFontSize(titreP ? 12 : 10.5);
      doc.splitTextToSize(pdfTxt(p), L).forEach(function (l) { if (y > 280) { doc.addPage(); y = 20; } doc.text(l, M, y); y += titreP ? 6 : 5; }); if (titreP) y += 1;
    });
    return doc.output('blob');
  }
  function garder() {
    var r = RE.res, lu = RE.lu || {}; if (!r) return;
    var z = document.querySelector('.v121-resultat .form'), v = z ? O.lireForm(z) : {}; if (!v) return;
    var src = {url: r.url, date: O.auj(), licence: r.type === 'pdf' ? (RE.libre ? 'licence libre indiquée dans le document' : '') : lu.licence || ''};
    var titre = v.r_titre || RE.titre || r.url, texte = r.type === 'pdf' ? RE.pdfTexte : lu.texte;
    var blob = r.type === 'pdf' ? base64VersBlob(r.base64, 'application/pdf') : pageEnPDF(titre, texte, src);
    MEDIA.mettre({nom: nomFichier(titre) + '.pdf', blob: blob}).then(function (rec) {
      var doc = null;
      if (!O.modifier(function (d) { doc = C.ajouterDocumentRecupere(d, {id: rec.id, url: r.url, titre: titre, cat: v.r_cat, mots: v.r_mots, taille: blob.size, ajoute: rec.ajoute, type: r.type === 'pdf' ? 'pdf' : 'page', texte: texte, site: lu.site || hote(r.url), auteur: lu.auteur, licence: src.licence, libre: r.type === 'pdf' ? RE.libre : lu.libre}, O.auj()); }, 'Rangé dans « Mes documents PDF »')) { MEDIA.supprimer(rec.id); return; }
      U.rendre();
    }, function (e) { O.toast(e.message, 'bad'); });
  }
  function chercherCommons() {
    var i = document.getElementById('v121-q'); if (i) RE.q = i.value;
    var u; try { u = C.adresseCommons(RE.q, 24); } catch (e) { return O.toast(e.message, 'warn'); }
    RE.cherche = true; U.rendre();
    RC.recuperer({url: u, accepte: 'json'}).then(function (r) {
      RE.cherche = false;
      if (!r || !r.ok) { O.toast((r && r.erreur) || 'Recherche impossible', 'bad'); return U.rendre(); }
      try { RE.commons = C.lireCommons(JSON.parse(r.texte)); } catch (e) { RE.commons = []; }
      if (!RE.commons.length) O.toast('Aucune image libre trouvée : essayez d’autres mots (en anglais)', 'info');
      U.rendre();
    }, function (e) { RE.cherche = false; O.toast(e.message, 'bad'); U.rendre(); });
  }
  function prendreCommons(im, blocId) {
    RC.recuperer({url: im.url}).then(function (r) {
      if (!r || !r.ok || r.type !== 'image') return O.toast((r && r.erreur) || 'Image illisible', 'bad');
      return MEDIA.mettre({nom: nomFichier(im.titre) + '.' + (/png/.test(r.contentType) ? 'png' : 'jpg'), blob: base64VersBlob(r.base64, r.contentType || 'image/jpeg')}).then(function (rec) {
        if (!FE.f) ouvrirEditeur(C.nettoyerFicheBlocs({titre: 'Nouvelle fiche', blocs: []}), null);
        var b = blocId && bloc(blocId);
        if (!b) { b = C.nettoyerBloc({type: 'photo'}); FE.f.blocs.push(b); }
        b.photoId = rec.id; b.credit = C.mentionCredit(im); if (!b.legende) b.legende = im.titre;
        FE.modifie = true; delete V.photos[rec.id];
        O.fermerDetail && O.fermerDetail(); U.etat.sous.bibliotheque = 'createur'; U.aller('bibliotheque'); U.rendre();
        chargerPhoto(rec.id).then(majApercu); O.toast('Image ajoutée avec le crédit de l’auteur', 'ok');
      });
    }, function (e) { O.toast(e.message, 'bad'); });
  }

  /* ================== Branchements ================== */
  V.vue = function (s) { return s === 'recuperer' ? vueRecuperer() : vueCreateur(); };
  V.apres = function (z) {
    remplirImages(z);
    var u = z.querySelector('#v121-url'); if (u) { u.oninput = function () { RE.url = u.value; }; u.onkeydown = function (e) { if (e.key === 'Enter') recuperer(u.value); }; }
    var q = z.querySelector('#v121-q'); if (q) { q.oninput = function () { RE.q = q.value; }; q.onkeydown = function (e) { if (e.key === 'Enter') chercherCommons(); }; }
  };
  document.addEventListener('input', function (e) { var t = e.target; if (!t.closest || !t.closest('.v121-editeur')) return; if (t.dataset.bl || t.dataset.leg || (t.closest('.v121-entete-fiche') && t.dataset.k)) saisie(t); }, true);
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.closest) return;
    if (t.closest('.v121-entete-fiche') && t.tagName === 'SELECT') { FE.f[t.dataset.k] = t.value; marquer(); if (t.dataset.k === 'format') U.rendre(); else majApercu(); }
    if (t.dataset && t.dataset.v121Video) { var bv = bloc(t.dataset.v121Video), vv = C.parId(D().videos || [], t.value); if (bv) { bv.videoId = vv ? vv.id : ''; if (vv) bv.lien = C.lienVideo(vv); marquer(); U.rendre(); } return; }
    if (t.dataset && t.dataset.photoBloc && t.files && t.files[0]) {
      var id = t.dataset.photoBloc;
      MEDIA.preparerPhoto(t.files[0]).then(function (blob) { return MEDIA.mettre({nom: t.files[0].name, blob: blob}); }).then(function (rec) { var b = bloc(id); if (!b) return; b.photoId = rec.id; b.credit = b.credit || ''; marquer(); U.rendre(); chargerPhoto(rec.id).then(majApercu); }, function (err) { O.toast(err.message, 'bad'); });
    }
  });
  U.ajouterActions({
    'v121-modele': function (el) { try { ouvrirEditeur(el.dataset.id ? C.nouvelleFicheDepuisModele(el.dataset.id) : C.nettoyerFicheBlocs({titre: 'Nouvelle fiche', blocs: [{type: 'objectif', texte: ''}, {type: 'etapes', lignes: []}]}), null); U.rendre(); } catch (e) { O.toast(e.message, 'bad'); } },
    'v121-ouvrir': function (el) { var f = C.parId(D().fiches || [], el.dataset.id); if (f) { ouvrirEditeur(f, f.id); U.rendre(); } },
    'v121-fermer': function () { var go = function () { FE.f = null; FE.id = null; FE.modifie = false; U.rendre(); }; if (FE.modifie && S && S.ui && S.ui.confirmer) S.ui.confirmer('Fermer sans enregistrer les changements ?', go); else go(); },
    'v121-ajouter': function () { var s = document.getElementById('v121-type'); if (!s) return; structure(function (l) { if (l.length >= 40) return O.toast('40 blocs au plus', 'warn'); l.push(C.nettoyerBloc({type: s.value})); }); var z = document.querySelectorAll('.v121-bloc'); if (z.length) z[z.length - 1].scrollIntoView({block: 'center'}); },
    'v121-haut': function (el) { var i = +el.dataset.i; structure(function (l) { if (i > 0) l.splice(i - 1, 0, l.splice(i, 1)[0]); }); },
    'v121-bas': function (el) { var i = +el.dataset.i; structure(function (l) { if (i < l.length - 1) l.splice(i + 1, 0, l.splice(i, 1)[0]); }); },
    'v121-retirer': function (el) { var i = +el.dataset.i; structure(function (l) { l.splice(i, 1); }); },
    'v121-copie-bloc': function (el) { var i = +el.dataset.i; structure(function (l) { if (l.length >= 40) return; var c = JSON.parse(JSON.stringify(l[i])); c.id = C.id('bl'); l.splice(i + 1, 0, c); }); },
    'v121-pose-ajouter': function (el) { var b = bloc(el.dataset.id); if (!b) return; var k = el.dataset.k; GAL[b.id] = true; structure(function () { if (b.poses.length >= 12) return O.toast('12 postures au plus par bloc', 'warn'); b.poses.push(k); b.legendes.push(''); }); },
    'v121-pose-retirer': function (el) { var b = bloc(el.dataset.id), i = +el.dataset.i; if (b) structure(function () { b.poses.splice(i, 1); b.legendes.splice(i, 1); }); },
    'v121-pose-haut': function (el) { var b = bloc(el.dataset.id), i = +el.dataset.i; if (b && i > 0) structure(function () { b.poses.splice(i - 1, 0, b.poses.splice(i, 1)[0]); b.legendes.splice(i - 1, 0, b.legendes.splice(i, 1)[0]); }); },
    'v121-enregistrer': function () {
      var f = lireFiche(), r = null;
      if (O.modifier(function (d) { r = C.enregistrerFicheBlocs(d, f, FE.id); }, 'Fiche enregistrée')) { FE.id = r.id; FE.f = JSON.parse(JSON.stringify(r)); FE.modifie = false; U.rendre(); }
    },
    'v121-pdf': function () { var f; try { f = C.nettoyerFicheBlocs(lireFiche()); } catch (e) { return O.toast(e.message, 'bad'); } V.pdf(f); },
    'v121-envoyer': function () {
      if (FE.modifie || !FE.id) { var f = lireFiche(), r = null; if (!O.modifier(function (d) { r = C.enregistrerFicheBlocs(d, f, FE.id); }, 'Fiche enregistrée')) return; FE.id = r.id; FE.f = JSON.parse(JSON.stringify(r)); FE.modifie = false; }
      V.envoyer('fiche:' + FE.id);
    },
    'v121-fav': function () { O.modifier(function (d) { C.basculerFavori(d, FE.id); }); U.rendre(); },
    'v121-dupliquer': function () { var r = null; if (O.modifier(function (d) { r = C.dupliquerFiche(d, lireFiche()); }, 'Copie créée')) { ouvrirEditeur(r, r.id); U.rendre(); } },
    'v121-supprimer': function () { var id = FE.id; S.ui.confirmer('Supprimer cette fiche ?', function () { O.modifier(function (d) { d.fiches = d.fiches.filter(function (x) { return x.id !== id; }); if (Array.isArray(d.fichesFavorites)) d.fichesFavorites = d.fichesFavorites.filter(function (x) { return x !== id; }); }, 'Fiche supprimée'); FE.f = null; FE.id = null; U.rendre(); }); },
    'v121-commons': function (el) { if (!RC) return O.toast('Dans l’application seulement (Internet)', 'info'); FE.blocCommons = el.dataset.id; O.ouvrirDetail('Image libre', ongletCommons(el.dataset.id) + '<p class="compte">Ou depuis l’onglet « Récupérer sur Internet ».</p>'); var q = document.querySelector('#detail-contenu #v121-q'); if (q) { q.oninput = function () { RE.q = q.value; }; q.onkeydown = function (e) { if (e.key === 'Enter') chercherCommonsDetail(el.dataset.id); }; } },
    'v121-commons-chercher': function (el) { if (el.closest('#detail-contenu')) return chercherCommonsDetail(FE.blocCommons); chercherCommons(); },
    'v121-commons-prendre': function (el) { var im = RE.commons[+el.dataset.i]; if (im) prendreCommons(im, el.dataset.id); },
    'v121-recuperer': function () { var u = document.getElementById('v121-url'); recuperer(u ? u.value : RE.url); },
    'v121-recup-pdf': function (el) { recuperer(el.dataset.u); },
    'v121-garder': garder,
    'v121-lien': function (el) { var u = el.dataset.u; if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(u); else window.open(u, '_blank', 'noopener'); },
    'v121-inspirer': function () {
      var r = RE.res, lu = RE.lu || {}; if (!r) return;
      var src = {texte: r.type === 'pdf' ? RE.pdfTexte : lu.texte, titre: RE.titre || lu.titre, site: lu.site || hote(r.url), url: r.url};
      RE.source = src; RE.iaTexte = '';
      O.demanderIA(C.promptFicheInspiree(src, ''), 'v121-ia-zone');
      (function attendre(n) { var z = document.getElementById('v121-ia-zone'); if (z && z.dataset.texte) { RE.iaTexte = z.dataset.texte; if (!document.querySelector('[data-act="v121-ia-fiche"]')) z.insertAdjacentHTML('afterend', '<div class="btns"><button class="btn prim" data-act="v121-ia-fiche">Ouvrir cette fiche dans le créateur</button></div>'); } else if (n < 120) setTimeout(function () { attendre(n + 1); }, 1000); })(0);
    },
    'v121-ia-fiche': function () { try { var f = C.lireReponseFiche(RE.iaTexte, RE.source || {}); V.creerDepuis(f); O.toast('Fiche à relire : elle est inspirée de la page, avec d’autres mots', 'info'); } catch (e) { O.toast(e.message, 'bad'); } },
    'v121-transformer': function (el) { var f = (window.CarnetBiblio ? CarnetBiblio.fiches() : []).filter(function (x) { return x.id === el.dataset.id; })[0]; if (!f) return; var c = JSON.parse(JSON.stringify(f)); delete c.id; delete c.perso; c.blocs = C.sectionsVersBlocs(c.sections || [], c.poses || []); var n = C.nettoyerFicheBlocs(c); O.fermerDetail && O.fermerDetail(); V.creerDepuis(n); },
    'v121-envoyer-fiche': function (el) { V.envoyer('fiche:' + el.dataset.id); },
    'v121-envoyer-doc': function (el) { V.envoyer('doc:' + el.dataset.id); },
    'v121-fav-fiche': function (el) { O.modifier(function (d) { C.basculerFavori(d, el.dataset.id); }); U.rendre(); if (window.CarnetBiblio && CarnetBiblio.rouvrir) CarnetBiblio.rouvrir(el.dataset.id); }
  });
  /* Après chaque affichage : photos de l'aperçu, touches Entrée des champs de recherche */
  function brancher() {
    var v = document.getElementById('vue'), d = document.getElementById('detail-contenu');
    var obs = new MutationObserver(function () { if (U.etat.vue === 'bibliotheque' && v) V.apres(v); });
    if (v) obs.observe(v, {childList: true});
    if (d) new MutationObserver(function () { remplirImages(d); }).observe(d, {childList: true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else brancher();
  function chercherCommonsDetail(blocId) {
    var i = document.querySelector('#detail-contenu #v121-q'); if (i) RE.q = i.value;
    var u; try { u = C.adresseCommons(RE.q, 24); } catch (e) { return O.toast(e.message, 'warn'); }
    RC.recuperer({url: u, accepte: 'json'}).then(function (r) {
      if (!r || !r.ok) return O.toast((r && r.erreur) || 'Recherche impossible', 'bad');
      try { RE.commons = C.lireCommons(JSON.parse(r.texte)); } catch (e) { RE.commons = []; }
      O.ouvrirDetail('Image libre', ongletCommons(blocId));
      var q = document.querySelector('#detail-contenu #v121-q'); if (q) q.onkeydown = function (e) { if (e.key === 'Enter') chercherCommonsDetail(blocId); };
    });
  }
})();
