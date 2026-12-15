/*
 * Un chemin vers Soi — 1.32.0 : interface
 *   En-tête des imprimés (Réglages › Documents PDF) et dessin commun de l'en-tête dans les PDF
 *   Planning › « 📱 Appel sur l'iPhone » (préparer, recevoir) et « ▦ Scanner les cartes »
 *   Adhérents › Cartes d'adhérent · Adhérents › Réinscriptions · Association › Budget et trésorerie
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS, S = window.Socle, A = window.AppelCommun;
  if (!U || !C || !C.coordonneesImprimes) return;
  var O = U.outils, esc = O.esc, champ = O.champ, tag = O.tag, GS = window.carnetGSheet || null, DISQUE = window.socleDisque || null;
  var V = window.CarnetV132 = {etat: {cq: '', cstatut: 'actuels', csel: {}, rfiltre: 'relancer', jours: 7, sim: {prix: 60, participants: 10, salle: 200, intervenant: 0, autresFixes: 0, parPersonne: 15}}};
  V.URL_APPEL = 'https://didail84.github.io/carnet-de-soi/appel/';
  function D() { return U.donnees(); }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function eur(x) { return C.eurosTexte(x || 0); }
  function moisTxt(m) { var M = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']; return M[+m.slice(5, 7) - 1] + ' ' + m.slice(2, 4); }
  function heureMaintenant() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function pdfTxt(t) { return String(t == null ? '' : t).replace(/[  ]/g, ' ').replace(/[^\x0a\x20-\x7e -ÿ€’‘“”–—…Œœ]/g, ''); }
  function stock(k, v) { if (!S || !S.stock) return null; if (v === undefined) return S.stock.lire(k, null); S.stock.ecrire(k, v); return v; }
  function telecharger(nom, blob) { if (S && S.exports) S.exports.telecharger(nom, blob); }
  function qrSvg(t, cell) { try { if (!window.qrcode) return ''; if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; var q = qrcode(0, 'L'); q.addData(t); q.make(); return q.createSvgTag({cellSize: cell || 4, margin: 3}); } catch (e) { return '<p class="compte">QR impossible : ' + esc(e.message) + '</p>'; } }

  /* =========================================================== 1. En-tête des imprimés */
  function logoPDF() { return window.CarnetV15 && CarnetV15.logoPDF ? CarnetV15.logoPDF() : null; }
  /* Dessine l'en-tête (logo + nom + coordonnées) ; renvoie la hauteur où le contenu peut commencer.
     o : {x, y, largeur, date: true|'texte', grand, compact, sansTrait} */
  V.entetePDF = function (doc, o) {
    o = o || {};
    var k = C.coordonneesImprimes(D()), L = doc.internal.pageSize.getWidth(), x = o.x != null ? o.x : 15, y = o.y != null ? o.y : 10, w = o.largeur || (L - 2 * x);
    if (!k.actif) return y;
    var lg = logoPDF(), h = o.grand ? 22 : o.compact ? 12.5 : 16, lw = 0;
    doc.__ucvsEntete = true;
    if (lg) { lw = Math.min(o.grand ? 44 : 34, h * lg.ratio); var lh = lw / lg.ratio; try { doc.addImage(lg.url, 'JPEG', x, y, lw, lh); } catch (e) { lw = 0; } h = Math.max(lw ? lh : 0, 8); }
    var tx = x + (lw ? lw + 5 : 0), lignes = k.lignes.slice(0, o.compact ? 3 : 4), ty = y + (o.grand ? 5.5 : 4.2), droite = o.date ? 32 : 0;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(o.grand ? 14 : o.compact ? 10.5 : 12); doc.setTextColor(36, 48, 45);
    doc.text(pdfTxt(k.nom), tx, ty);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(o.compact ? 7.6 : 8.6); doc.setTextColor(95, 105, 100);
    var pas = o.compact ? 3.3 : 3.9;
    lignes.forEach(function (l, i) { doc.text(doc.splitTextToSize(pdfTxt(l), w - (tx - x) - droite)[0] || '', tx, ty + (o.grand ? 5.5 : 4.4) + i * pas); });
    if (o.date) { doc.setFontSize(8.5); doc.text(pdfTxt(o.date === true ? new Date().toLocaleDateString('fr-FR') : o.date), x + w, ty, {align: 'right'}); }
    var bas = Math.max(y + h, ty + (o.grand ? 5.5 : 4.4) + (lignes.length - 1) * pas + 1.5);
    if (!o.sansTrait) { var c = couleur(); doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(0.5); doc.line(x, bas + 1.5, x + w, bas + 1.5); doc.setLineWidth(0.2); }
    doc.setTextColor(0); doc.setDrawColor(0);
    return bas + (o.sansTrait ? 3 : 6);
  };
  /* Petit logo sur fond blanc arrondi, pour les bandeaux colorés (fiches, défis) ; renvoie sa largeur (0 sans logo) */
  V.logoBandeau = function (doc, x, y, h) {
    var lg = logoPDF(); if (!lg || !C.coordonneesImprimes(D()).actif) return 0;
    var w = Math.min(h * 2.2, (h - 2) * lg.ratio + 2);
    try { doc.setFillColor(255, 255, 255); doc.roundedRect(x, y, w, h, 1.5, 1.5, 'F'); doc.addImage(lg.url, 'JPEG', x + 1, y + 1, w - 2, (w - 2) / lg.ratio > h - 2 ? h - 2 : (w - 2) / lg.ratio); } catch (e) { return 0; }
    doc.__ucvsEntete = true;
    return w;
  };
  function couleur() { var h = (C.reglages(D()).documents || {}).couleur || '#4A7C6F'; return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  V.couleurPDF = couleur;
  V.enteteActive = function () { try { return C.coordonneesImprimes(D()).actif; } catch (e) { return false; } };
  /* PDF simples du socle (relevés, attestations de paiement, listes) : l'en-tête remplace la ligne grise du haut */
  if (S && S.exports && S.exports.pdf && !S.exports.pdf.__v132) {
    var basePdf = S.exports.pdf;
    S.exports.pdf = function () {
      var doc = basePdf.apply(this, arguments);
      try {
        if (doc && doc.getNumberOfPages && C.coordonneesImprimes(D()).actif) {
          var n = doc.getNumberOfPages();
          for (var p = 1; p <= n; p++) { doc.setPage(p); doc.setFillColor(255, 255, 255); doc.rect(10, 4.2, 190, 19.5, 'F'); V.entetePDF(doc, {x: 15, y: 5.5, largeur: 180, compact: true, date: true}); }
        }
      } catch (e) { /* en-tête facultatif : le document reste valable */ }
      return doc;
    };
    S.exports.pdf.__v132 = true;
  }
  /* Réglages › Documents PDF : carte « En-tête des imprimés » */
  var CHAMPS_ENTETE = [['enteteNom', 'Nom affiché', 'nom'], ['enteteLigne2', 'Deuxième ligne (ex. : Sarah Paquet — professeure de Hatha yoga)', ''], ['enteteAdresse', 'Adresse', 'adresse'], ['enteteCp', 'Code postal', 'cp'], ['enteteVille', 'Ville', 'ville'], ['enteteTel', 'Téléphone', 'tel'], ['enteteMail', 'E-mail', 'mail'], ['enteteSite', 'Site internet', 'site']];
  V.blocEntete = function () {
    var d = D(), r = C.reglages(d).documents, a = d.asso || {}, k = C.coordonneesImprimes(d);
    var ph = function (c) { if (c[0] === 'enteteLigne2') return [a.responsable, a.sousTitre].filter(Boolean).join(' — '); return c[2] ? a[c[2]] || '' : ''; };
    var lignes = CHAMPS_ENTETE.map(function (c) { return '<div class="rg-ligne"><label for="v132-' + c[0] + '">' + esc(c[1]) + '</label><div class="rg-ctl"><input id="v132-' + c[0] + '" data-r="documents.' + c[0] + '" data-v132-apercu value="' + esc(r[c[0]] || '') + '" placeholder="' + esc(ph(c) || '') + '"' + (c[0] === 'enteteTel' ? ' inputmode="tel"' : c[0] === 'enteteMail' ? ' inputmode="email"' : c[0] === 'enteteCp' ? ' inputmode="numeric" maxlength="5"' : '') + '></div></div>'; }).join('');
    return '<div class="carte v132-entete-carte"><h3>En-tête des imprimés</h3><p class="compte">Logo et coordonnées en haut des factures, devis, attestations, lettres, relevés, cartes et budgets. Le logo se choisit dans le réglage « Logo ». Une case vide reprend la fiche de l’association (texte grisé).</p>' +
      '<div class="rg-ligne rg-coche"><label class="coche"><input type="checkbox" data-r="documents.enteteActif"' + (r.enteteActif !== false ? ' checked' : '') + '> Mettre l’en-tête sur les imprimés</label></div>' + lignes +
      '<h4 style="margin:14px 0 6px">Aperçu</h4><div class="v132-apercu" id="v132-apercu">' + apercuHtml(k) + '</div>' +
      (k.complet ? '' : '<p class="compte" style="color:var(--warn,#B7791F)">⚠ Adresse ou ville manquante : elles sont obligatoires sur une facture.</p>') +
      '<div class="btns"><button class="btn" data-act="v132-apercu-pdf">Voir un exemple en PDF</button></div></div>';
  };
  function apercuHtml(k) {
    var lg = logoPDF();
    return '<div class="v132-ap-logo">' + (lg ? '<img alt="Logo" src="' + esc(lg.url) + '">' : '<img alt="Logo" src="logo-association.png">') + '</div><div class="v132-ap-txt"><b>' + esc(k.nom) + '</b>' + k.lignes.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') + '</div>';
  }
  /* Impression d'un écran (Fichier › Imprimer) : même en-tête, en HTML, en haut de la première page */
  V.enteteHtml = function () {
    var k = C.coordonneesImprimes(D()); if (!k.actif) return '';
    var lg = logoPDF(), c = couleur();
    return '<div style="display:flex;gap:12px;align-items:center;padding-bottom:8px;margin-bottom:12px;border-bottom:2px solid rgb(' + c.join(',') + ')">' + (lg ? '<img alt="" src="' + esc(lg.url) + '" style="max-height:52px;max-width:130px">' : '') +
      '<div style="font:9pt/1.4 sans-serif;color:#5f6964"><div style="font:600 12pt sans-serif;color:#24302D">' + esc(k.nom) + '</div>' + k.lignes.map(esc).join('<br>') + '</div></div>';
  };
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.matches || !t.matches('[data-v132-apercu]')) return;
    var z = document.getElementById('v132-apercu'); if (!z) return;
    var d = JSON.parse(JSON.stringify(D())); d.reglages = d.reglages || {}; d.reglages.documents = Object.assign({}, d.reglages.documents);
    document.querySelectorAll('[data-v132-apercu]').forEach(function (i) { d.reglages.documents[i.dataset.r.split('.')[1]] = i.value; });
    z.innerHTML = apercuHtml(C.coordonneesImprimes(d));
  });

  /* =========================================================== 3. Cartes d'adhérent */
  function listeCartes() {
    var d = D(), q = (V.etat.cq || '').toLowerCase(), f = V.etat.cstatut;
    return d.adherents.filter(function (a) { return (f === 'tous' || (f === 'actuels' ? a.statut !== 'ancien' : a.statut === f)) && (!q || C.nomComplet(a).toLowerCase().indexOf(q) >= 0); })
      .sort(function (x, y) { return C.nomComplet(x).localeCompare(C.nomComplet(y), 'fr'); });
  }
  V.vueCartes = function () {
    var l = listeCartes(), sel = V.etat.csel, nsel = l.filter(function (a) { return sel[a.id]; }).length;
    var h = '<div class="outils-liste"><input type="search" data-v132="cq" placeholder="Chercher…" value="' + esc(V.etat.cq) + '" aria-label="Chercher un adhérent"><select data-v132="cstatut" aria-label="Statut">' + O.options({actuels: 'Adhérents actuels', actif: 'Actifs', essai: 'À l’essai', ancien: 'Anciens', tous: 'Tous'}, V.etat.cstatut) + '</select>' +
      '<span class="compte">' + l.length + ' personne(s) · ' + nsel + ' cochée(s)</span><span class="esp"></span><button class="btn" data-act="v132-cartes-tout">' + (nsel === l.length && l.length ? 'Tout décocher' : 'Tout cocher') + '</button><button class="btn prim" data-act="v132-cartes-pdf"' + (nsel ? '' : ' disabled') + '>Imprimer les cartes (' + nsel + ')</button></div>';
    h += O.tableau('v132-cartes', [
      {k: 'sel', titre: '', html: function (a) { return '<input type="checkbox" data-v132-sel="' + a.id + '"' + (sel[a.id] ? ' checked' : '') + ' aria-label="Choisir ' + esc(C.nomComplet(a)) + '">'; }},
      {k: 'nom', titre: 'Nom', tri: function (a) { return C.nomComplet(a); }, html: function (a) { return esc(C.nomComplet(a)); }},
      {k: 'statut', titre: 'Statut', html: function (a) { return a.statut === 'essai' ? tag('À l’essai', 'info') : a.statut === 'ancien' ? tag('Ancien', 'neutre') : tag('Actif', 'ok'); }},
      {k: 'carte', titre: 'Carte', html: function (a) { return a.carteCode ? '<code>' + esc(a.carteCode.slice(0, 4) + ' ' + a.carteCode.slice(4)) + '</code>' + (+a.carteVersion > 1 ? ' ' + tag('n° ' + a.carteVersion, 'warn') : '') : '<span class="compte">pas encore imprimée</span>'; }},
      {k: 'act', titre: '', html: function (a) { return '<div class="btns"><button class="btn petit" data-act="v132-carte-pdf" data-id="' + a.id + '">PDF</button>' + (a.mail ? '<button class="btn petit" data-act="v132-carte-mail" data-id="' + a.id + '">Envoyer</button>' : '') + (a.carteCode ? '<button class="btn petit" data-act="v132-carte-perdue" data-id="' + a.id + '">Carte perdue</button>' : '') + '</div>'; }}
    ], l, {vide: 'Personne avec ce filtre.'});
    h += '<div class="grille g2" style="margin-top:14px"><div class="carte"><h3>Scanner à l’arrivée</h3><p class="compte">Avec l’iPhone (page Appel), la webcam du PC ou une douchette USB : la présence est cochée au cours en cours.</p><div class="btns"><button class="btn prim" data-act="v132-scan">▦ Scanner les cartes</button></div></div>' +
      '<div class="carte"><h3>Ce qu’il y a sur la carte</h3><p class="compte">Logo, nom de l’association, prénom et nom, saison, et un QR code qui ne contient qu’un numéro au hasard : aucune adresse, aucun téléphone, rien sur la santé. Carte perdue : la nouvelle remplace l’ancienne, qui ne marche plus.</p></div></div>';
    return h;
  };
  document.addEventListener('input', function (e) { var t = e.target; if (t.dataset && t.dataset.v132 && (t.dataset.v132 === 'cq')) { V.etat.cq = t.value; clearTimeout(V._tq); V._tq = setTimeout(function () { U.rendre(); var n = document.querySelector('[data-v132="cq"]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); } });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset && t.dataset.v132 === 'cstatut') { V.etat.cstatut = t.value; U.rendre(); }
    else if (t.dataset && t.dataset.v132Sel) { if (t.checked) V.etat.csel[t.dataset.v132Sel] = 1; else delete V.etat.csel[t.dataset.v132Sel]; U.rendre(); }
    else if (t.dataset && t.dataset.v132Motif) { var id = t.dataset.v132Motif, m = t.value; if (!m) return; O.modifier(function (d) { C.marquerReinscription(d, id, 'parti', m === 'aucun' ? '' : m, O.auj()); }, 'Noté : ne revient pas'); }
    else if (t.dataset && t.dataset.v132Sim) { V.etat.sim[t.dataset.v132Sim] = t.value; var z = document.getElementById('v132-sim-res'); if (z) z.innerHTML = resultatSim(); }
  });
  /* Dessin d'une carte (85 × 54 mm) en x, y ; le QR est dessiné module par module (net à l'impression) */
  function dessinerCarte(doc, c, x, y) {
    var W = 85, H = 54, col = couleur(), lg = logoPDF();
    doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.2); doc.setLineDashPattern([1.2, 1.2], 0); doc.roundedRect(x, y, W, H, 3, 3); doc.setLineDashPattern([], 0);
    doc.setFillColor(col[0], col[1], col[2]); doc.rect(x + 0.1, y + H - 5.5, W - 0.2, 5.4, 'F');
    var tx = x + 5;
    if (lg) { var lw = Math.min(20, 11 * lg.ratio); try { doc.addImage(lg.url, 'JPEG', x + 4, y + 4, lw, lw / lg.ratio); tx = x + 6 + lw; } catch (e) { /* sans logo */ } }
    doc.setTextColor(36, 48, 45); doc.setFont('helvetica', 'bold'); doc.setFontSize(8.6);
    var la = doc.splitTextToSize(pdfTxt(c.asso), x + 52 - tx).slice(0, 2), ly = y + 7.5;
    la.forEach(function (t, i) { doc.text(t, tx, ly + i * 3.5); }); ly += la.length * 3.5 + 0.6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.6); doc.setTextColor(95, 105, 100); doc.text(pdfTxt(c.essai ? 'Carte de séance d’essai' : 'Carte d’adhérent'), tx, ly); doc.text(pdfTxt('Saison ' + c.saison), tx, ly + 3);
    doc.setTextColor(20, 30, 28); doc.setFont('helvetica', 'bold'); doc.setFontSize(c.nom.length > 22 ? 10 : 12); doc.text(doc.splitTextToSize(pdfTxt(c.nom), 48), x + 5, y + 30);
    doc.setFont('courier', 'normal'); doc.setFontSize(7.5); doc.setTextColor(95, 105, 100); doc.text('N° ' + c.code.slice(0, 4) + ' ' + c.code.slice(4) + (c.version > 1 ? '  (carte ' + c.version + ')' : ''), x + 5, y + 41);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.4); doc.setTextColor(255, 255, 255); doc.text(pdfTxt(c.contact || ''), x + W / 2, y + H - 1.9, {align: 'center'});
    try {
      if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
      var q = qrcode(0, 'M'); q.addData(c.qr); q.make(); var n = q.getModuleCount(), taille = 27, m = taille / n, qx = x + W - taille - 4, qy = y + 12;
      doc.setFillColor(255, 255, 255); doc.rect(qx - 1.5, qy - 1.5, taille + 3, taille + 3, 'F'); doc.setFillColor(20, 20, 20);
      for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) doc.rect(qx + k * m, qy + r * m, m + 0.02, m + 0.02, 'F');
    } catch (e) { /* QR impossible */ }
    doc.setTextColor(0);
  }
  V.pdfCartes = function (ids, format) {
    var J = window.jspdf && window.jspdf.jsPDF; if (!J) throw new Error('Module PDF indisponible');
    var cartes = []; O.modifier(function (d) { ids.forEach(function (id) { cartes.push(C.contenuCarteAdherent(d, id, O.auj())); }); }, '');
    if (!cartes.length) throw new Error('Aucune carte à imprimer');
    var doc;
    if (format === 'carte') { doc = new J({unit: 'mm', format: [85, 54], orientation: 'landscape'}); dessinerCarte(doc, cartes[0], 0, 0); return doc; }
    doc = new J({unit: 'mm', format: 'a4'});
    cartes.forEach(function (c, i) { var p = i % 10; if (i && !p) doc.addPage(); dessinerCarte(doc, c, 18 + (p % 2) * 89, 9 + Math.floor(p / 2) * 56.5); });
    return doc;
  };
  function nomFichier(s) { return String(s).replace(/[^\p{L}\p{N} _-]+/gu, '-').slice(0, 80); }

  /* ---------- Scanner (webcam, douchette) ---------- */
  var CAM = null;
  function camera(video, surCode) {
    var flux = null, fini = false, cv = document.createElement('canvas'), g = cv.getContext('2d', {willReadFrequently: true}), dernier = '', quand = 0;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.jsQR) { O.toast('Webcam indisponible sur cet ordinateur', 'bad'); return function () {}; }
    navigator.mediaDevices.getUserMedia({video: {width: {ideal: 1280}, height: {ideal: 720}}, audio: false}).then(function (f) {
      if (fini) { f.getTracks().forEach(function (t) { t.stop(); }); return; }
      flux = f; video.srcObject = f; video.muted = true; video.play();
      (function boucle() {
        if (fini || !document.body.contains(video)) { fini = true; if (flux) flux.getTracks().forEach(function (t) { t.stop(); }); return; }
        if (video.readyState >= 2 && video.videoWidth) {
          var k = Math.min(1, 900 / video.videoWidth); cv.width = Math.round(video.videoWidth * k); cv.height = Math.round(video.videoHeight * k);
          g.drawImage(video, 0, 0, cv.width, cv.height);
          var r = window.jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, {inversionAttempts: 'attemptBoth'});
          if (r && r.data && (r.data !== dernier || Date.now() - quand > 3000)) { dernier = r.data; quand = Date.now(); surCode(r.data); }
        }
        setTimeout(boucle, 200);
      })();
    }, function () { O.toast('La webcam n’a pas pu s’ouvrir (branchée ? utilisée par un autre logiciel ?)', 'bad'); });
    return function () { fini = true; if (flux) flux.getTracks().forEach(function (t) { t.stop(); }); };
  }
  function couperCam() { if (CAM) { CAM(); CAM = null; } }
  V._scanJournal = [];
  function seancesDuJour() { var d = D(), j = O.auj(); return d.seances.filter(function (s) { return s.date === j && !s.annulee; }).sort(function (a, b) { return C.heureSeance(d, a).localeCompare(C.heureSeance(d, b)); }); }
  function ouvrirScan() {
    var d = D(), ss = seancesDuJour(), cur = C.seanceEnCours(d, O.auj(), heureMaintenant());
    V.etat.scanSeance = cur ? cur.id : '';
    var html = '<div class="form"><div class="champ"><label for="v132-scan-seance">Séance</label><select id="v132-scan-seance"><option value="">Le cours en cours (selon l’heure)</option>' + ss.map(function (s) { var c = C.parId(d.cours, s.coursId) || {}; return '<option value="' + s.id + '"' + (cur && cur.id === s.id ? ' selected' : '') + '>' + esc(C.heureSeance(d, s) + ' — ' + (c.nom || 'Cours')) + '</option>'; }).join('') + '</select>' + (ss.length ? '' : '<p class="compte">Aucune séance aujourd’hui.</p>') + '</div>' +
      '<div class="champ"><label for="v132-scan-champ">Douchette ou saisie du numéro</label><input id="v132-scan-champ" autocomplete="off" placeholder="Scannez une carte… (le curseur doit être ici)"></div>' +
      '<div class="btns"><button class="btn" data-act="v132-scan-cam">📷 Utiliser la webcam</button></div><div id="v132-scan-video"></div><div id="v132-scan-journal" class="v132-journal"></div></div>';
    O.ouvrirDetail('Scanner les cartes', html, function (z) { var i = z.querySelector('#v132-scan-champ'); if (i) i.focus(); journal(); });
  }
  function journal() { var z = document.getElementById('v132-scan-journal'); if (z) z.innerHTML = V._scanJournal.slice(0, 12).map(function (r) { return '<div class="v132-scan-ligne ' + r.niveau + '">' + esc(r.heure + ' · ' + r.message) + '</div>'; }).join(''); }
  V.scanner = function (texte) {
    var r = null, sid = (document.getElementById('v132-scan-seance') || {}).value || '';
    O.modifier(function (d) { r = C.scannerCarte(d, texte, {date: O.auj(), heure: heureMaintenant(), seanceId: sid || undefined}); }, '');
    if (!r) return null;
    V._scanJournal.unshift({heure: heureMaintenant(), message: r.message, niveau: r.niveau});
    O.toast(r.message, r.niveau === 'ok' ? 'ok' : r.niveau === 'warn' ? 'warn' : 'bad'); journal();
    return r;
  };
  document.addEventListener('keydown', function (e) {
    var t = e.target; if (!t || t.id !== 'v132-scan-champ' || e.key !== 'Enter') return;
    e.preventDefault(); var v = t.value.trim(); t.value = ''; if (v) V.scanner(v);
  });

  /* =========================================================== 2. Appel sur l'iPhone */
  var DIFF = null;   /* diffusion des QR (minuteur) */
  function arreterDiffusion() { if (DIFF) { clearInterval(DIFF); DIFF = null; } }
  function codeMemorise() { return stock('appel-code') || ''; }
  function ouvrirAppel() {
    arreterDiffusion(); couperCam();
    var code = V._code || codeMemorise(), r = C.reglages(D()).appel;
    var html = '<div class="v132-appel">' +
      '<details class="carte"' + (stock('appel-installe') ? '' : ' open') + '><summary><b>1. Installer la page sur l’iPhone</b> (une seule fois)</summary><div class="v132-qr-petit">' + qrSvg(V.URL_APPEL, 3) + '</div><ol class="compte"><li>Ouvrez l’appareil photo de l’iPhone et visez ce QR code, puis touchez le lien.</li><li>Dans Safari : bouton Partager ⬆︎, puis « Sur l’écran d’accueil ».</li><li>Ouvrez « Appel » depuis l’écran d’accueil. Elle marchera ensuite sans réseau.</li></ol><p class="compte">Adresse : ' + esc(V.URL_APPEL) + '</p><label class="coche"><input type="checkbox" id="v132-installe"' + (stock('appel-installe') ? ' checked' : '') + '> C’est fait</label></details>' +
      '<div class="carte"><h3>2. Préparer l’appel de la semaine</h3><div class="form"><div class="ligne2"><div class="champ"><label for="v132-code">Votre code (4 à 8 chiffres)</label><input id="v132-code" type="password" inputmode="numeric" maxlength="8" autocomplete="off" value="' + esc(code) + '"></div>' +
      '<div class="champ"><label for="v132-jours">Combien de jours</label><select id="v132-jours">' + [1, 3, 7, 10, 14].map(function (n) { return '<option value="' + n + '"' + (n === (V.etat.jours || r.jours) ? ' selected' : '') + '>' + n + ' jour' + (n > 1 ? 's' : '') + ' à partir d’aujourd’hui</option>'; }).join('') + '</select></div></div>' +
      '<label class="coche"><input type="checkbox" id="v132-retenir"' + (codeMemorise() ? ' checked' : '') + '> Retenir le code sur cet ordinateur</label>' +
      '<div class="btns"><button class="btn prim" data-act="v132-appel-preparer">Préparer l’appel</button></div></div><div id="v132-diffusion"></div>' +
      '<p class="compte">Sur l’iPhone : « Recevoir la semaine » puis visez l’écran. Seuls les prénoms et l’initiale du nom partent, chiffrés avec votre code, sans passer par Internet.</p></div>' +
      '<div class="carte"><h3>3. Recevoir l’appel</h3><p class="compte">Au retour : sur l’iPhone « Envoyer l’appel au PC ». Montrez le QR code à la webcam, ou collez le code reçu par mail ou WhatsApp.</p>' +
      '<div class="btns"><button class="btn" data-act="v132-appel-cam">📷 Lire avec la webcam</button></div><div id="v132-appel-video"></div>' +
      '<div class="champ"><label for="v132-colle">Ou collez le code ici</label><textarea id="v132-colle" rows="3" placeholder="UCVS-RETOUR:…"></textarea></div>' +
      '<label class="coche"><input type="checkbox" id="v132-retirer" checked> Retirer les personnes décochées sur l’iPhone</label>' +
      '<div class="btns"><button class="btn prim" data-act="v132-appel-coller">Enregistrer l’appel</button></div><div id="v132-appel-res"></div></div></div>';
    O.ouvrirDetail('Appel sur l’iPhone', html, function () {});
  }
  function lireCode() {
    var i = document.getElementById('v132-code'), c = i ? i.value.trim() : '';
    if (!A.codeValide(c)) { O.toast('Code de 4 à 8 chiffres (le même que sur l’iPhone)', 'bad'); if (i) i.focus(); return ''; }
    V._code = c; var ret = document.getElementById('v132-retenir'); if (ret) stock('appel-code', ret.checked ? c : '');
    return c;
  }
  function preparer() {
    var c = lireCode(); if (!c) return;
    var jours = +(document.getElementById('v132-jours') || {}).value || 7, p = null; V.etat.jours = jours;
    if (!O.modifier(function (d) { p = C.paquetAppel(d, {debut: O.auj(), jours: jours}); }, '')) return;
    var z = document.getElementById('v132-diffusion'); z.innerHTML = '<p class="compte">Chiffrement…</p>';
    A.chiffrer(p, c).then(function (texte) {
      var m = A.decouper(texte, 800, p.id.slice(-6)), k = 0;
      z.innerHTML = '<div class="v132-diff"><div class="v132-qr-grand" id="v132-qr"></div><div class="v132-diff-txt"><b id="v132-qrn"></b><p class="compte">' + p.s.length + ' séance(s) du ' + dfr(p.debut) + ' au ' + dfr(p.fin) + ', ' + p.g.length + ' personne(s).' + (m.length > 1 ? ' Les QR défilent : laissez l’iPhone devant l’écran.' : '') + '</p><button class="btn" data-act="v132-appel-stop">Arrêter</button></div></div>';
      var montre = function () { var q = document.getElementById('v132-qr'); if (!q) return arreterDiffusion(); q.innerHTML = qrSvg(m[k], 5); document.getElementById('v132-qrn').textContent = m.length > 1 ? 'QR ' + (k + 1) + ' sur ' + m.length : 'Un seul QR code'; k = (k + 1) % m.length; };
      montre(); if (m.length > 1) DIFF = setInterval(montre, 1800);
      V._dernierEnvoi = {texte: texte, morceaux: m};
    }).catch(function (e) { z.innerHTML = '<p class="compte">' + esc(e.message) + '</p>'; });
  }
  function recevoir(texte) {
    var c = lireCode(); if (!c) return Promise.resolve(null);
    var retirer = !!(document.getElementById('v132-retirer') || {checked: true}).checked;
    return A.dechiffrer(texte, c).then(function (ret) {
      var res = null;
      if (!O.modifier(function (d) { res = C.appliquerRetourAppel(d, ret, {retirer: retirer}); }, '')) return null;
      var z = document.getElementById('v132-appel-res');
      if (z) z.innerHTML = '<div class="carte v132-ok"><b>Appel enregistré ✓</b><p>' + res.seances + ' séance(s) · ' + res.pointes + ' présence(s) ajoutée(s)' + (res.deja ? ', ' + res.deja + ' déjà notée(s)' : '') + (res.retires ? ', ' + res.retires + ' retirée(s)' : '') + '.' + (res.dejaImporte ? ' (Cet appel avait déjà été reçu : rien n’est compté deux fois.)' : '') + '</p>' +
        (res.libres.length ? '<p><b>Personnes hors liste</b> (à créer si besoin, puis à cocher dans la séance) :</p><ul>' + res.libres.map(function (l) { return '<li>' + esc(l.nom) + ' — ' + esc(dfr(l.date)) + '</li>'; }).join('') + '</ul><button class="btn petit" data-act="aller" data-v="adherents">Aller aux adhérents</button>' : '') + '</div>';
      O.toast('Appel du téléphone enregistré', 'ok');
      return res;
    }).catch(function (e) { O.toast(e.message, 'bad'); return null; });
  }
  V.recevoirTexte = recevoir;

  /* =========================================================== 4. Réinscriptions */
  function versContacter(o) {
    var CV = window.CarnetV114 && CarnetV114.etat; if (!CV) return false;
    CV.type = 'choix'; CV.ids = o.ids.slice(); CV.piece = ''; CV.modele = 'libre'; CV.moyen = o.moyen || 'prefere'; CV.sujet = o.sujet; CV.texte = o.texte;
    O.fermerDetail(true); U.etat.sous.contacter = 'groupe'; U.aller('contacter'); U.rendre(); return true;
  }
  V.vueReinscription = function () {
    var d = D(), c = C.campagneReinscription(d, O.auj()), r = C.reglages(d).reinscription, f = V.etat.rfiltre;
    var k = c.compte, h = '<div class="grille g4">' + O.kpi(k.total, 'adhérents ' + c.saison.replace('-', '–'), '', 'adherents', 'reinscription') + O.kpi(k.reinscrits, 'déjà réinscrits', c.taux + ' %', 'adherents', 'reinscription') + O.kpi(k.relancer, 'à relancer', k.aRelancer + ' à faire aujourd’hui', 'adherents', 'reinscription') + O.kpi(k.partis, 'ne reviennent pas', '', 'adherents', 'reinscription') + '</div>';
    h += '<div class="carte"><p>' + (c.ouverte ? '✅ Campagne ouverte depuis le ' + dfr(c.debut) : '⏳ La campagne s’ouvrira le ' + dfr(c.debut) + ' (réglable ci-dessous). Les relances seront proposées à partir de cette date.') + ' · Taux de réinscription : <b>' + c.taux + ' %</b>' + (c.tauxPrecedent != null ? ' (l’an dernier : ' + c.tauxPrecedent + ' %)' : '') + '.</p>';
    var niv = [0, 0, 0]; c.lignes.forEach(function (l) { if (l.aRelancer) niv[l.relances]++; });
    h += '<div class="btns">' + [1, 2, 3].map(function (n) { return niv[n - 1] ? '<button class="btn prim" data-act="v132-relancer" data-n="' + n + '">' + (n === 1 ? 'Premier message' : n === 2 ? 'Deuxième relance' : 'Dernière relance') + ' (' + niv[n - 1] + ')</button>' : ''; }).join('') +
      (niv[0] + niv[1] + niv[2] ? '' : '<span class="compte">Aucune relance à faire aujourd’hui.</span>') + '<button class="btn" data-act="v132-reinsc-pdf">Bilan pour l’AG (PDF)</button></div></div>';
    var filtres = {relancer: 'À relancer', reinscrit: 'Réinscrits', parti: 'Ne reviennent pas', tous: 'Tous'};
    h += '<div class="outils-liste">' + Object.keys(filtres).map(function (x) { return '<button class="btn petit' + (x === f ? ' prim' : '') + '" data-act="v132-rfiltre" data-f="' + x + '">' + filtres[x] + ' (' + (x === 'tous' ? k.total : c.lignes.filter(function (l) { return l.etat === x; }).length) + ')</button>'; }).join('') + '</div>';
    var l = c.lignes.filter(function (x) { return f === 'tous' || x.etat === f; });
    h += O.tableau('v132-reinsc', [
      {k: 'nom', titre: 'Nom', tri: function (x) { return x.nom; }, html: function (x) { return esc(x.nom); }},
      {k: 'etat', titre: 'Où on en est', html: function (x) { return x.etat === 'reinscrit' ? tag('Réinscrit(e)', 'ok') : x.etat === 'parti' ? tag('Ne revient pas', 'neutre') + (x.motif ? ' <span class="compte">' + esc(C.MOTIFS_DEPART[x.motif] || '') + '</span>' : '') : x.stop ? tag('Plus de relance', 'neutre') : x.aRelancer ? tag('À relancer', 'warn') : tag('Relancé(e)', 'info'); }},
      {k: 'rel', titre: 'Relances', html: function (x) { return x.relances + ' / 3' + (x.derniere ? ' <span class="compte">(' + dfr(x.derniere) + ')</span>' : ''); }},
      {k: 'proch', titre: 'Prochaine', html: function (x) { return x.prochaine ? dfr(x.prochaine) : '—'; }},
      {k: 'act', titre: '', html: function (x) {
        if (x.etat === 'reinscrit') return '';
        if (x.etat === 'parti' || x.stop) return '<button class="btn petit" data-act="v132-reinsc-remettre" data-id="' + x.id + '">Remettre à relancer</button>';
        return '<div class="btns"><select data-v132-motif="' + x.id + '" aria-label="Ne revient pas : motif"><option value="">Ne revient pas…</option>' + Object.keys(C.MOTIFS_DEPART).map(function (m) { return '<option value="' + m + '">' + esc(C.MOTIFS_DEPART[m]) + '</option>'; }).join('') + '</select><button class="btn petit" data-act="v132-reinsc-stop" data-id="' + x.id + '">Ne plus relancer</button></div>';
      }}
    ], l, {vide: f === 'relancer' ? 'Personne à relancer.' : 'Personne dans cette liste.'});
    h += '<div class="carte" style="margin-top:14px"><h3>Réglages de la campagne</h3><div class="form"><div class="ligne2"><div class="champ"><label for="v132-rdeb">Début (mois-jour)</label><input id="v132-rdeb" data-r="reinscription.debut" value="' + esc(r.debut) + '" placeholder="06-15"></div><div class="champ"><label for="v132-rdel">Jours entre deux relances</label><input id="v132-rdel" type="number" min="3" max="60" data-r="reinscription.delaiRelance" value="' + r.delaiRelance + '"></div></div>' +
      '<div class="champ"><label for="v132-rmsg">Votre propre début de message (facultatif)</label><textarea id="v132-rmsg" rows="3" data-r="reinscription.message" placeholder="Vide : le message proposé. Vous pouvez écrire {prénom} et {saison}.">' + esc(r.message) + '</textarea></div></div>' +
      '<p class="compte">Les motifs sont choisis dans une liste : rien sur la santé n’est noté. Le bilan d’AG ne contient aucun nom.</p></div>';
    return h;
  };
  function relancer(n) {
    var d = D(), c = C.campagneReinscription(d, O.auj()), ids = c.lignes.filter(function (l) { return l.aRelancer && l.relances === n - 1; }).map(function (l) { return l.id; });
    if (!ids.length) return O.toast('Personne à relancer à ce niveau', 'warn');
    var m = C.messageReinscription(d, n, O.auj());
    S.ui.confirmer('Préparer le message pour ' + ids.length + ' personne(s) et noter la relance ?', function () {
      O.modifier(function (dd) { C.noterRelanceReinscription(dd, ids, O.auj(), 'mail', O.auj()); }, 'Relance notée');
      if (!versContacter({ids: ids, moyen: 'prefere', sujet: m.sujet, texte: m.texte})) O.copier(m.texte, 'Message copié');
    });
  }
  function pdfReinscription() {
    var J = window.jspdf.jsPDF, doc = new J({unit: 'mm', format: 'a4'}), b = C.bilanReinscription(D(), O.auj()), M = 18, y = V.entetePDF(doc, {x: M, y: 10, largeur: 174, date: true});
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(pdfTxt('Réinscriptions pour la saison ' + b.suivante.replace('-', '–')), M, y + 4); y += 14;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
    [['Adhérents de la saison ' + b.saison.replace('-', '–'), b.membres], ['Déjà réinscrits', b.reinscrits], ['En attente de réponse', b.enAttente], ['Ne reviennent pas', b.partis], ['Taux de réinscription', b.taux + ' %'], ['Taux de l’an dernier', b.tauxPrecedent != null ? b.tauxPrecedent + ' %' : '—']].forEach(function (l) { doc.text(pdfTxt(l[0]), M, y); doc.text(pdfTxt(String(l[1])), M + 174, y, {align: 'right'}); y += 7; });
    if (b.motifs.length) { y += 4; doc.setFont('helvetica', 'bold'); doc.text('Raisons données (sans nom)', M, y); y += 7; doc.setFont('helvetica', 'normal'); b.motifs.forEach(function (m) { doc.text(pdfTxt(m.motif), M + 4, y); doc.text(String(m.nombre), M + 174, y, {align: 'right'}); y += 6; }); }
    if (window.CarnetV15 && CarnetV15.piedPDF) CarnetV15.piedPDF(doc);
    telecharger('reinscriptions-' + b.suivante + '.pdf', doc.output('blob'));
  }

  /* =========================================================== 5. Budget et trésorerie */
  function saisonBudget() { return (U.etat && U.etat.saison) || C.saison(O.auj()); }
  V.vueBudget = function () {
    var d = D(), sa = saisonBudget(), b = C.budgetDe(d, sa), edit = V.etat.budgetEdit || !b;
    var h = '<div class="outils-liste"><b>Saison ' + esc(sa.replace('-', '–')) + '</b><span class="compte">(changez de saison en haut de la fenêtre)</span><span class="esp"></span>' + (b && !edit ? '<button class="btn" data-act="v132-budget-modifier">Modifier le budget</button><button class="btn" data-act="v132-budget-excel">Excel</button><button class="btn prim" data-act="v132-budget-pdf">PDF pour l’AG</button>' : '') + '</div>';
    if (edit) {
      var base = V.etat.budgetPropose || b || {recettes: {}, depenses: {}, soldeDebut: 0, seuil: 0};
      var ch = function (pref, k, nom, v) { return champ({k: pref + k, label: nom, type: 'euros', val: v || ''}); };
      h += '<div class="carte"><h3>' + (b ? 'Modifier le budget' : 'Créer le budget de la saison') + '</h3>' + (V.etat.budgetPropose ? '<p class="compte">Proposition d’après la ' + esc(V.etat.budgetPropose.origine) + ' : ajustez chaque ligne.</p>' : '<div class="btns"><button class="btn" data-act="v132-budget-proposer">Proposer d’après la saison passée</button></div>') +
        '<div class="form" id="v132-budget-form"><div class="grille g2"><div><h4>Recettes prévues</h4>' + Object.keys(C.RECETTES_BUDGET).map(function (k) { return ch('r_', k, C.RECETTES_BUDGET[k], base.recettes[k]); }).join('') + '</div><div><h4>Dépenses prévues</h4>' + Object.keys(C.DEPENSES_BUDGET).map(function (k) { return ch('d_', k, C.DEPENSES_BUDGET[k], base.depenses[k]); }).join('') + '</div></div>' +
        '<div class="ligne2">' + champ({k: 'soldeDebut', label: 'Solde en banque au début de la saison', type: 'euros', val: base.soldeDebut || '', aide: 'Relevé de compte du 1er septembre'}) + champ({k: 'seuil', label: 'Me prévenir si le solde prévu passe sous', type: 'euros', val: base.seuil || '', aide: '0 = pas d’alerte'}) + '</div>' +
        '<div class="btns"><button class="btn prim" data-act="v132-budget-enregistrer">Enregistrer le budget</button>' + (b ? '<button class="btn" data-act="v132-budget-annuler">Annuler</button>' : '') + '</div></div></div>';
      return h + carteSimulation();
    }
    var s = C.suiviBudget(d, sa, O.auj()), t = C.tresoreriePrevue(d, sa, O.auj());
    h += '<div class="grille g4">' + O.kpi(eur(s.resultatPrevu), 'résultat prévu', eur(s.totalPrevuRecettes) + ' − ' + eur(s.totalPrevuDepenses), 'association', 'budget') + O.kpi(eur(s.resultatRealise), 'résultat à ce jour', eur(s.totalRealiseRecettes) + ' − ' + eur(s.totalRealiseDepenses), 'association', 'budget') + O.kpi(eur(t.soldeActuel), 'solde estimé ce mois-ci', 'départ ' + eur(t.soldeDebut), 'association', 'budget') + O.kpi(eur(t.soldeFin), 'solde prévu au 31 août', t.seuil ? 'seuil ' + eur(t.seuil) : '', 'association', 'budget') + '</div>';
    if (t.alerte) h += '<div class="carte v132-alerte">⚠ Le solde prévu passe sous votre seuil en <b>' + esc(moisTxt(t.alerte.mois)) + '</b> (' + eur(t.alerte.solde) + '). Pensez à décaler une dépense ou à relancer les factures en attente.</div>';
    h += '<div class="carte"><h3>Trésorerie mois par mois</h3>' + grapheTreso(t) + '<p class="compte">Plein : réel. Pointillés : prévision (reste du budget réparti sur les mois restants, plus les dépenses à payer et les factures à recevoir à leur échéance).</p></div>';
    var tab = function (titre, lignes) { return '<div class="carte"><h3>' + titre + '</h3>' + O.tableau('v132-b-' + titre.slice(0, 3), [{k: 'nom', titre: 'Poste', html: function (x) { return esc(x.nom); }}, {k: 'prevu', titre: 'Prévu', num: true, html: function (x) { return eur(x.prevu); }}, {k: 'realise', titre: 'Réalisé', num: true, html: function (x) { return eur(x.realise); }}, {k: 'pct', titre: '%', num: true, html: function (x) { return x.pct == null ? '—' : x.pct + ' %'; }}], lignes, {vide: 'Aucun poste.'}) + '</div>'; };
    h += '<div class="grille g2">' + tab('Recettes', s.recettes) + tab('Dépenses', s.depenses) + '</div>';
    return h + carteSimulation();
  };
  function grapheTreso(t) {
    var W = 680, H = 210, P = 34, vals = t.mois.map(function (m) { return m.solde; }).concat([t.seuil || 0, 0]), mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals);
    if (mx === mn) mx = mn + 1;
    var X = function (i) { return P + i * (W - 2 * P) / 11; }, Y = function (v) { return H - 24 - (v - mn) * (H - 44) / (mx - mn); };
    var reel = t.mois.filter(function (m) { return m.reel; }), dernier = reel.length - 1;
    var pts = function (l, off) { return l.map(function (m, i) { return X(i + off) + ',' + Y(m.solde).toFixed(1); }).join(' '); };
    var svg = '<svg class="v132-graphe" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Solde prévu mois par mois">';
    svg += '<line x1="' + P + '" x2="' + (W - P) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" class="axe"/>';
    if (t.seuil) svg += '<line x1="' + P + '" x2="' + (W - P) + '" y1="' + Y(t.seuil) + '" y2="' + Y(t.seuil) + '" class="seuil"/><text x="' + (W - P) + '" y="' + (Y(t.seuil) - 4) + '" text-anchor="end" class="lib">seuil</text>';
    if (reel.length) svg += '<polyline points="' + pts(reel, 0) + '" class="reel"/>';
    var fut = t.mois.slice(Math.max(0, dernier)); if (fut.length > 1) svg += '<polyline points="' + pts(fut, Math.max(0, dernier)) + '" class="prev"/>';
    t.mois.forEach(function (m, i) { svg += '<circle cx="' + X(i) + '" cy="' + Y(m.solde) + '" r="3.2" class="' + (m.reel ? 'reel' : 'prev') + (t.seuil && m.solde < t.seuil ? ' bas' : '') + '"><title>' + esc(moisTxt(m.mois) + ' : ' + eur(m.solde)) + '</title></circle><text x="' + X(i) + '" y="' + (H - 6) + '" text-anchor="middle" class="lib">' + esc(moisTxt(m.mois).split(' ')[0]) + '</text>'; });
    svg += '<text x="4" y="' + (Y(mx) + 4) + '" class="lib">' + esc(eur(Math.round(mx))) + '</text><text x="4" y="' + (Y(mn) + 4) + '" class="lib">' + esc(eur(Math.round(mn))) + '</text>';
    return svg + '</svg>';
  }
  function resultatSim() {
    var r; try { r = C.simulationStage(V.etat.sim); } catch (e) { return '<p class="compte" style="color:var(--bad,#B83A3A)">' + esc(e.message) + '</p>'; }
    return '<p>Recettes <b>' + eur(r.recette) + '</b> · coûts <b>' + eur(r.cout) + '</b> · résultat <b class="' + (r.resultat >= 0 ? 'v132-pos' : 'v132-neg') + '">' + eur(r.resultat) + '</b></p><p>' + (r.equilibre == null ? '⚠ Le prix ne couvre pas les frais par personne : le stage perd de l’argent quel que soit le nombre de participants.' : 'Équilibre à partir de <b>' + r.equilibre + ' participant' + (r.equilibre > 1 ? 's' : '') + '</b> (marge de ' + eur(r.margeParPersonne) + ' par personne).') + '</p>';
  }
  function carteSimulation() {
    var s = V.etat.sim, ch = function (k, l) { return '<div class="champ"><label for="v132-sim-' + k + '">' + l + '</label><input id="v132-sim-' + k + '" data-v132-sim="' + k + '" inputmode="decimal" value="' + esc(s[k]) + '"></div>'; };
    return '<div class="carte"><h3>Si je fais ce stage…</h3><div class="form"><div class="ligne3">' + ch('prix', 'Prix par personne (€)') + ch('participants', 'Participants') + ch('parPersonne', 'Frais par personne (repas…)') + '</div><div class="ligne3">' + ch('salle', 'Salle (€)') + ch('intervenant', 'Intervenant (€)') + ch('autresFixes', 'Autres frais fixes (€)') + '</div></div><div id="v132-sim-res">' + resultatSim() + '</div></div>';
  }
  function lireBudgetForm() {
    var v = O.lireForm(document.getElementById('v132-budget-form')); if (!v) return null;
    var b = {recettes: {}, depenses: {}, soldeDebut: v.soldeDebut, seuil: v.seuil};
    Object.keys(C.RECETTES_BUDGET).forEach(function (k) { b.recettes[k] = v['r_' + k]; }); Object.keys(C.DEPENSES_BUDGET).forEach(function (k) { b.depenses[k] = v['d_' + k]; });
    return b;
  }
  function pdfBudget() {
    var d = D(), sa = saisonBudget(), s = C.suiviBudget(d, sa, O.auj()), t = C.tresoreriePrevue(d, sa, O.auj()); if (!s) return O.toast('Pas de budget pour cette saison', 'warn');
    var J = window.jspdf.jsPDF, doc = new J({unit: 'mm', format: 'a4'}), M = 18, y = V.entetePDF(doc, {x: M, y: 10, largeur: 174, date: true});
    var place = function (h) { if (y + h > 280) { doc.addPage(); y = 20; } };
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(pdfTxt('Budget prévisionnel — saison ' + sa.replace('-', '–')), M, y + 4); y += 13;
    var bloc = function (titre, l, tp, tr) {
      place(16); doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text(pdfTxt(titre), M, y); doc.text('Prévu', M + 128, y, {align: 'right'}); doc.text('Réalisé', M + 174, y, {align: 'right'}); y += 6;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
      l.forEach(function (x) { place(6); doc.text(pdfTxt(x.nom), M + 2, y); doc.text(pdfTxt(eur(x.prevu)), M + 128, y, {align: 'right'}); doc.text(pdfTxt(eur(x.realise)), M + 174, y, {align: 'right'}); y += 5.5; });
      doc.setFont('helvetica', 'bold'); doc.text('Total', M + 2, y); doc.text(pdfTxt(eur(tp)), M + 128, y, {align: 'right'}); doc.text(pdfTxt(eur(tr)), M + 174, y, {align: 'right'}); y += 9;
    };
    bloc('Recettes', s.recettes, s.totalPrevuRecettes, s.totalRealiseRecettes); bloc('Dépenses', s.depenses, s.totalPrevuDepenses, s.totalRealiseDepenses);
    place(20); doc.setFontSize(11); doc.text(pdfTxt('Résultat prévu : ' + eur(s.resultatPrevu) + '   ·   à ce jour : ' + eur(s.resultatRealise)), M, y); y += 10;
    place(20 + 12 * 5.5); doc.text('Trésorerie mois par mois', M, y); doc.setFontSize(9.5); doc.text('Entrées', M + 90, y, {align: 'right'}); doc.text('Sorties', M + 130, y, {align: 'right'}); doc.text('Solde', M + 174, y, {align: 'right'}); y += 6; doc.setFont('helvetica', 'normal');
    t.mois.forEach(function (m) { doc.text(pdfTxt(moisTxt(m.mois) + (m.reel ? '' : ' (prévu)')), M + 2, y); doc.text(pdfTxt('+ ' + eur(m.entrees)), M + 90, y, {align: 'right'}); doc.text(pdfTxt('− ' + eur(m.sorties)), M + 130, y, {align: 'right'}); doc.text(pdfTxt(eur(m.solde)), M + 174, y, {align: 'right'}); y += 5.5; });
    if (window.CarnetV15 && CarnetV15.piedPDF) CarnetV15.piedPDF(doc);
    telecharger('budget-' + sa + '.pdf', doc.output('blob'));
  }
  /* Dossier d'AG : bilan des réinscriptions et budget (sans aucun nom) */
  if (window.CarnetV126 && CarnetV126.sectionsAG && !CarnetV126.sectionsAG.__v132) {
    var agBase = CarnetV126.sectionsAG;
    CarnetV126.sectionsAG = function (sa) {
      var out = agBase.apply(this, arguments) || [], d = D();
      try { var s = C.suiviBudget(d, sa, O.auj()); if (s) out.push({texte: 'Budget prévisionnel : recettes ' + eur(s.totalPrevuRecettes) + ', dépenses ' + eur(s.totalPrevuDepenses) + ' (résultat prévu ' + eur(s.resultatPrevu) + ' ; à ce jour ' + eur(s.resultatRealise) + ').'}); } catch (e) { /* sans budget */ }
      try { var t = C.tauxReinscription(d, C.saisonPrecedente ? C.saisonPrecedente(sa) : sa); if (t != null) out.push({texte: 'Réinscriptions : ' + t + ' % des adhérents de la saison précédente se sont réinscrits.'}); } catch (e) { /* rien */ }
      return out;
    };
    CarnetV126.sectionsAG.__v132 = true;
  }

  /* =========================================================== Actions */
  function exemplePDF() {
    var J = window.jspdf.jsPDF, doc = new J({unit: 'mm', format: 'a4'}), y = V.entetePDF(doc, {x: 18, y: 12, largeur: 174, date: true});
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text('Exemple de document', 18, y + 4);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.text(doc.splitTextToSize(pdfTxt('Voici l’en-tête tel qu’il apparaîtra sur les factures, devis, attestations, lettres, relevés, budgets et cartes. Modifiez-le dans Réglages › Documents PDF.'), 174), 18, y + 14);
    if (window.CarnetV15 && CarnetV15.piedPDF) CarnetV15.piedPDF(doc);
    return doc;
  }
  V._exemplePDF = exemplePDF;
  U.ajouterActions({
    'v132-apercu-pdf': function () { telecharger('exemple-en-tete.pdf', exemplePDF().output('blob')); },
    'v132-cartes-tout': function () { var l = listeCartes(), tous = l.every(function (a) { return V.etat.csel[a.id]; }); V.etat.csel = {}; if (!tous) l.forEach(function (a) { V.etat.csel[a.id] = 1; }); U.rendre(); },
    'v132-cartes-pdf': function () { var ids = listeCartes().filter(function (a) { return V.etat.csel[a.id]; }).map(function (a) { return a.id; }); try { var doc = V.pdfCartes(ids); telecharger('cartes-adherents-' + C.saison(O.auj()) + '.pdf', doc.output('blob')); U.rendre(); } catch (e) { O.toast(e.message, 'bad'); } },
    'v132-carte-pdf': function (el) { try { var a = C.parId(D().adherents, el.dataset.id), doc = V.pdfCartes([el.dataset.id], 'carte'); telecharger('carte-' + nomFichier(C.nomComplet(a)) + '.pdf', doc.output('blob')); U.rendre(); } catch (e) { O.toast(e.message, 'bad'); } },
    'v132-carte-mail': function (el) {
      var a = C.parId(D().adherents, el.dataset.id); if (!a || !a.mail) return;
      var doc; try { doc = V.pdfCartes([a.id], 'carte'); } catch (e) { return O.toast(e.message, 'bad'); }
      var nom = 'carte-' + nomFichier(C.nomComplet(a)) + '.pdf', k = C.coordonneesImprimes(D()), texte = 'Bonjour ' + (a.prenom || '') + ',\n\nVoici votre carte d’adhérent' + ' pour la saison ' + C.saison(O.auj()).replace('-', '–') + '. Vous pouvez l’imprimer ou la garder sur votre téléphone : il suffit de la présenter à l’arrivée.\n\nÀ bientôt sur le tapis,\n' + (k.ligne2.split(' — ')[0] || 'Sarah');
      var b64 = doc.output('datauristring').split(',')[1];
      var repli = function () { telecharger(nom, doc.output('blob')); var u = 'mailto:' + encodeURIComponent(a.mail) + '?subject=' + encodeURIComponent('Votre carte d’adhérent') + '&body=' + encodeURIComponent(texte + '\n\n(carte jointe)'); if (DISQUE && DISQUE.ouvrirExterne) DISQUE.ouvrirExterne(u); else window.open(u, '_blank', 'noopener'); O.toast('Carte enregistrée : joignez-la au mail', 'info'); };
      if (!GS || !GS.statut) return repli();
      GS.statut().then(function (s) {
        if (!s || !s.mail || !GS.envoyerMail) return repli();
        S.ui.confirmer('Envoyer la carte à ' + a.mail + ' (une seule personne) ?', function () { GS.envoyerMail({destinataires: [a.mail], sujet: 'Votre carte d’adhérent', texte: texte, pieces: [{nom: nom, base64: b64}]}).then(function (r) { O.toast(r && r.ok ? 'Carte envoyée à ' + a.mail : 'Envoi impossible : ' + ((r && r.erreur) || 'erreur'), r && r.ok ? 'ok' : 'bad'); }); });
      }, repli);
    },
    'v132-carte-perdue': function (el) { var a = C.parId(D().adherents, el.dataset.id); S.ui.confirmer('Carte perdue de ' + C.nomComplet(a) + ' : créer une nouvelle carte ? L’ancienne ne marchera plus.', function () { O.modifier(function (d) { C.codeCarte(d, a.id, true); }, 'Nouvelle carte créée : imprimez-la'); }); },
    'v132-scan': function () { ouvrirScan(); },
    'v132-scan-cam': function () { couperCam(); var z = document.getElementById('v132-scan-video'); if (!z) return; z.innerHTML = '<video class="v132-video" muted playsinline></video><button class="btn petit" data-act="v132-cam-stop">Arrêter la webcam</button>'; CAM = camera(z.querySelector('video'), function (t) { V.scanner(t); }); },
    'v132-cam-stop': function () { couperCam(); ['v132-scan-video', 'v132-appel-video'].forEach(function (i) { var z = document.getElementById(i); if (z) z.innerHTML = ''; }); },
    'v132-appel': function () { ouvrirAppel(); },
    'v132-appel-preparer': function () { preparer(); },
    'v132-appel-stop': function () { arreterDiffusion(); var z = document.getElementById('v132-diffusion'); if (z) z.innerHTML = ''; },
    'v132-appel-cam': function () {
      if (!lireCode()) return; couperCam(); arreterDiffusion();
      var z = document.getElementById('v132-appel-video'); z.innerHTML = '<video class="v132-video" muted playsinline></video><b id="v132-cam-prog">Montrez le QR code de l’iPhone à la webcam</b> <button class="btn petit" data-act="v132-cam-stop">Arrêter</button>';
      var col = A.collecteur();
      CAM = camera(z.querySelector('video'), function (t) {
        var r = col.ajouter(t); if (!r.ok) return;
        var p = document.getElementById('v132-cam-prog'); if (p) p.textContent = 'QR reçus : ' + r.recus + ' sur ' + r.total;
        if (col.complet()) { var texte = col.texte(); couperCam(); z.innerHTML = ''; recevoir(texte); }
      });
    },
    'v132-appel-coller': function () { var t = (document.getElementById('v132-colle') || {}).value || '', x = A.extraireRetour(t); if (!x) return O.toast('Collez le code reçu de l’iPhone (il commence par UCVS-RETOUR:)', 'bad'); recevoir(x).then(function (r) { if (r) document.getElementById('v132-colle').value = ''; }); },
    'v132-rfiltre': function (el) { V.etat.rfiltre = el.dataset.f; U.rendre(); },
    'v132-relancer': function (el) { relancer(+el.dataset.n); },
    'v132-reinsc-stop': function (el) { O.modifier(function (d) { C.marquerReinscription(d, el.dataset.id, 'stop', '', O.auj()); }, 'Plus de relance pour cette personne'); },
    'v132-reinsc-remettre': function (el) { O.modifier(function (d) { C.marquerReinscription(d, el.dataset.id, 'relancer', '', O.auj()); }, 'Remis dans la liste à relancer'); },
    'v132-reinsc-pdf': function () { pdfReinscription(); },
    'v132-budget-proposer': function () { V.etat.budgetPropose = C.propositionBudget(D(), saisonBudget()); V.etat.budgetEdit = true; U.rendre(); },
    'v132-budget-modifier': function () { V.etat.budgetEdit = true; V.etat.budgetPropose = null; U.rendre(); },
    'v132-budget-annuler': function () { V.etat.budgetEdit = false; V.etat.budgetPropose = null; U.rendre(); },
    'v132-budget-enregistrer': function () { var b = lireBudgetForm(); if (!b) return; if (O.modifier(function (d) { C.enregistrerBudget(d, saisonBudget(), b); }, 'Budget enregistré')) { V.etat.budgetEdit = false; V.etat.budgetPropose = null; U.rendre(); } },
    'v132-budget-pdf': function () { pdfBudget(); },
    'v132-budget-excel': function () {
      var d = D(), sa = saisonBudget(), s = C.suiviBudget(d, sa, O.auj()), t = C.tresoreriePrevue(d, sa, O.auj()); if (!s || !S) return;
      var lignes = s.recettes.map(function (x) { return {sens: 'Recette', poste: x.nom, prevu: x.prevu, realise: x.realise}; }).concat(s.depenses.map(function (x) { return {sens: 'Dépense', poste: x.nom, prevu: x.prevu, realise: x.realise}; }));
      S.exports.exporterExcel('budget-' + sa, {'Budget': {lignes: lignes, colonnes: [{cle: 'sens', titre: 'Sens'}, {cle: 'poste', titre: 'Poste'}, {cle: 'prevu', titre: 'Prévu (€)'}, {cle: 'realise', titre: 'Réalisé (€)'}]}, 'Trésorerie': {lignes: t.mois.map(function (m) { return {mois: m.mois, entrees: m.entrees, sorties: m.sorties, solde: m.solde, nature: m.reel ? 'réel' : 'prévu'}; }), colonnes: [{cle: 'mois', titre: 'Mois'}, {cle: 'entrees', titre: 'Entrées (€)'}, {cle: 'sorties', titre: 'Sorties (€)'}, {cle: 'solde', titre: 'Solde (€)'}, {cle: 'nature', titre: 'Réel ou prévu'}]}});
    }
  });
  document.addEventListener('change', function (e) { if (e.target && e.target.id === 'v132-installe') stock('appel-installe', e.target.checked ? '1' : ''); });
  /* on coupe la webcam et la diffusion quand le panneau se ferme */
  var fermerBase = O.fermerDetail;
  if (fermerBase && !fermerBase.__v132) { O.fermerDetail = function () { couperCam(); arreterDiffusion(); return fermerBase.apply(this, arguments); }; O.fermerDetail.__v132 = true; }
})();
