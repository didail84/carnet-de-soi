/*
 * Un chemin vers Soi — 1.26.0 : interface
 *   Adhérents › Intervenants et prestataires · Cartes et paiements › Factures et devis
 *   Association › Voiture (trajets, indemnités, entretien, pleins, distances)
 *   Dépenses : prestataire, voiture, facture reçue à payer · Comptabilité et dossier d'AG enrichis
 *   Réglages › Sauvegarde : dossier des sauvegardes (et question au premier lancement)
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS, S = window.Socle;
  if (!U || !C || !C.nouveauPrestataire) return;
  var O = U.outils, esc = O.esc, champ = O.champ, options = O.options, tag = O.tag, ME = window.carnetMeteo || null, DISQUE = window.socleDisque || null;
  var V = window.CarnetV126 = {etat: {voiture: '', vsous: 'trajets', fType: '', fEtat: '', pq: '', pcat: ''}};
  function D() { return U.donnees(); }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function eur(x) { return C.eurosTexte(x || 0); }
  function km(x) { return (Math.round((+x || 0) * 10) / 10).toLocaleString('fr-FR') + ' km'; }
  function ouvrirLien(u) { if (DISQUE && DISQUE.ouvrirExterne) DISQUE.ouvrirExterne(u); else window.open(u, '_blank', 'noopener'); }
  function zone(sel) { return document.querySelector(sel); }
  function versContacter(o) {
    var CV = window.CarnetV114 && CarnetV114.etat; if (!CV) return false;
    CV.type = 'choix'; CV.ids = o.ids.slice(); CV.piece = ''; CV.modele = 'libre'; CV.moyen = o.moyen || 'mail'; CV.sujet = o.sujet; CV.texte = o.texte;
    O.fermerDetail(true); U.etat.sous.contacter = 'groupe'; U.aller('contacter'); U.rendre(); return true;
  }
  function envoyerTexte(mail, adherentId, sujet, texte) {
    if (adherentId && versContacter({ids: [adherentId], moyen: 'mail', sujet: sujet, texte: texte})) return;
    if (mail) ouvrirLien('mailto:' + encodeURIComponent(mail) + '?subject=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(texte));
    else O.copier(texte, 'Message copié (pas d’adresse mail)');
  }
  function excel(t) { try { CarnetV114.telecharger(CarnetV114.fichier(C.tableauExcel(D(), t, {}, O.auj()))); } catch (e) { O.toast(e.message, 'bad'); } }

  /* ---------- PDF ---------- */
  var LOGO = null;
  (function chargerLogo() {
    try {
      var im = new Image(); im.onload = function () { try { var k = Math.min(1, 360 / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); LOGO = {data: c.toDataURL('image/jpeg', 0.9), r: im.naturalHeight / im.naturalWidth}; } catch (e) { LOGO = null; } };
      im.src = 'logo-association.png';
    } catch (e) { LOGO = null; }
  })();
  function pdfTxt(t) { return String(t == null ? '' : t).replace(/[  ]/g, ' ').replace(/[^\x0a\x20-\x7e -ÿ€’‘“”–—…Œœ]/g, ''); }
  function nouveauPDF(titrePied) {
    var doc = new window.jspdf.jsPDF({unit: 'mm', format: 'a4'}), M = 18, L = 174, y = 20;
    var pied = function () { doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(140, 140, 140); doc.text(pdfTxt(titrePied), M, 289); doc.text(String(doc.getNumberOfPages()), M + L, 289, {align: 'right'}); };
    var place = function (h) { if (y + h > 278) { pied(); doc.addPage(); y = 20; } };
    return {doc: doc, M: M, L: L, y: function (v) { if (v != null) y = v; return y; }, place: place,
      texte: function (t, o) { o = o || {}; doc.setFont('helvetica', o.gras ? 'bold' : 'normal'); doc.setFontSize(o.taille || 10); doc.setTextColor(o.gris ? 110 : 35, o.gris ? 110 : 35, o.gris ? 110 : 35);
        String(t).split('\n').forEach(function (l) { doc.splitTextToSize(pdfTxt(l), o.largeur || L).forEach(function (s) { place(5); doc.text(s, o.x || M, y, o.droite ? {align: 'right'} : undefined); y += (o.taille || 10) * 0.45; }); }); },
      saut: function (h) { y += h || 4; },
      trait: function () { doc.setDrawColor(200, 200, 200); doc.line(M, y, M + L, y); y += 4; },
      fin: function () { pied(); return doc; }};
  }
  function pdfPiece(f) {
    var d = D(), c = C.contenuPiece(d, f), p = nouveauPDF((d.asso.nom || '') + ' — ' + c.titre), doc = p.doc, M = p.M, L = p.L;
    var yLogo = 18, yG;
    if (window.CarnetV132 && C.coordonneesImprimes(d).actif) {
      /* 1.32 : en-tête commun (logo + coordonnées réglées), puis les numéros légaux */
      yG = CarnetV132.entetePDF(doc, {x: M, y: 12, largeur: 104, grand: true, sansTrait: true}); p.y(yG);
      c.emetteur.filter(function (l) { return /SIRET|RNA|APE|TVA|Association loi/i.test(l); }).forEach(function (l) { p.texte(l, {taille: 8.5, gris: true, largeur: 100}); });
      yG = p.y(); LOGO = null;
    } else {
      if (LOGO) { try { doc.addImage(LOGO.data, 'JPEG', M, yLogo, 26, 26 * LOGO.r); } catch (e) { /* logo illisible */ } }
      p.y(20); c.emetteur.forEach(function (l, i) { p.texte(l, {x: LOGO ? M + 32 : M, gras: i === 0, taille: i === 0 ? 12 : 9.5, largeur: 90}); });
      yG = p.y();
    }
    p.y(22); doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(36, 48, 45); doc.text(pdfTxt(c.titre), M + L, 22, {align: 'right'});
    p.y(29); p.texte('Date : ' + c.date, {x: M + L, droite: true, taille: 10});
    p.y(Math.max(yG, LOGO ? yLogo + 26 * LOGO.r : 0, 40) + 6);
    var yC = p.y(); doc.setDrawColor(210, 210, 210); doc.roundedRect(M + 92, yC - 5, 82, 8 + c.client.length * 4.6, 2, 2);
    p.texte(f.type === 'devis' ? 'Pour :' : 'Facturé à :', {x: M + 96, gris: true, taille: 8.5}); c.client.forEach(function (l, i) { p.texte(l, {x: M + 96, gras: i === 0, taille: 10, largeur: 74}); });
    p.y(Math.max(p.y(), yC + 8 + c.client.length * 4.6) + 6);
    var col = [M, M + 108, M + 130, M + L];
    doc.setFillColor(238, 243, 240); doc.rect(M, p.y() - 4.5, L, 7, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(36, 48, 45);
    doc.text('Désignation', col[0] + 2, p.y()); doc.text('Qté', col[1] + 8, p.y(), {align: 'right'}); doc.text('Prix unitaire', col[2] + 18, p.y(), {align: 'right'}); doc.text('Total', col[3] - 2, p.y(), {align: 'right'}); p.saut(7);
    c.lignes.forEach(function (x) {
      var l = doc.splitTextToSize(pdfTxt(x.libelle), 102); p.place(5 * l.length + 2);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(35, 35, 35);
      doc.text(l, col[0] + 2, p.y()); doc.text(String(x.quantite).replace('.', ','), col[1] + 8, p.y(), {align: 'right'}); doc.text(pdfTxt(eur(x.prix)), col[2] + 18, p.y(), {align: 'right'}); doc.text(pdfTxt(eur(x.total)), col[3] - 2, p.y(), {align: 'right'});
      p.saut(4.6 * l.length + 1.5);
    });
    p.trait(); doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.text(pdfTxt('Total à payer : ' + eur(c.total)), M + L - 2, p.y(), {align: 'right'}); p.saut(9);
    if (c.note) { p.texte(c.note, {taille: 9.5}); p.saut(3); }
    c.mentions.forEach(function (m) { p.texte(m, {taille: 8.5, gris: true}); });
    return {doc: p.fin(), alertes: c.alertes};
  }
  function pdfEtatFrais(dep) {
    var d = D(), v = C.parId(d.vehicules, dep.vehiculeId), tr = (d.trajets || []).filter(function (t) { return (dep.trajetIds || []).indexOf(t.id) >= 0; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var p = nouveauPDF((d.asso.nom || '') + ' — état de frais kilométriques');
    if (window.CarnetV132) p.y(CarnetV132.entetePDF(p.doc, {x: p.M, y: 10, largeur: p.L, date: true}) + 4);
    p.texte('État de frais kilométriques', {gras: true, taille: 15}); p.saut(2);
    p.texte((d.asso.nom || '') + ' · ' + (d.asso.responsable || '')); p.texte('Voiture : ' + (v ? v.nom + (v.immat ? ' (' + v.immat + ')' : '') + ' · ' + v.cv + ' CV · ' + C.ENERGIES[v.energie] : '—'), {taille: 9.5}); p.saut(3);
    tr.forEach(function (t) { p.texte(dfr(t.date) + '   ' + t.motif + (t.arrivee && t.motif.indexOf(t.arrivee) < 0 ? ' — ' + t.arrivee : '') + '   ' + String(t.km).replace('.', ',') + ' km', {taille: 9.5}); });
    p.saut(2); p.trait();
    p.texte('Total : ' + String(Math.round(tr.reduce(function (s, t) { return s + t.km; }, 0) * 10) / 10).replace('.', ',') + ' km — indemnités : ' + eur(dep.montant), {gras: true});
    p.texte(C.BAREME_KM_SOURCE + '. Le barème s’applique au total des kilomètres de l’année civile.', {taille: 8.5, gris: true}); p.saut(8);
    p.texte('Date et signature :', {taille: 9.5});
    return p.fin();
  }

  /* =========================================================== 1. Dossier des sauvegardes */
  V.carteDossier = function () {
    setTimeout(V.remplirDossier, 0);
    return '<div class="carte" id="v126-dossier"><h3>Dossier des sauvegardes</h3><p class="compte">' + (DISQUE && DISQUE.infoDossierSauvegardes ? 'Lecture…' : 'Dans l’application seulement (ici, les sauvegardes restent dans le navigateur).') + '</p></div>';
  };
  function logiciel() { return (S && S.conf && (S.conf.dossier || S.conf.logiciel)) || 'Un chemin vers Soi'; }
  V.infoDossier = function () { return DISQUE && DISQUE.infoDossierSauvegardes ? DISQUE.infoDossierSauvegardes(logiciel()) : Promise.resolve(null); };
  V.remplirDossier = function () {
    var z = document.getElementById('v126-dossier'); if (!z || !DISQUE || !DISQUE.infoDossierSauvegardes) return;
    V.infoDossier().then(function (i) {
      if (!i) return;
      z.innerHTML = '<h3>Dossier des sauvegardes</h3><p class="compte">Les sauvegardes automatiques (chaque jour, et avant chaque mise à jour) sont rangées ici. En changeant de dossier, les sauvegardes déjà faites y sont déplacées.</p>' +
        '<p><b>' + esc(i.dossier) + '</b> ' + (i.accessible ? tag('accessible', 'ok') : tag('introuvable : clé ou disque débranché ?', 'bad')) + (i.choisi ? '' : ' ' + tag('dossier d’origine', 'neutre')) + '</p>' +
        (i.accessible ? '' : '<p class="alerte warn">En attendant, les sauvegardes vont dans le dossier d’origine : ' + esc(i.defaut) + '</p>') +
        '<div class="btns"><button class="btn prim" data-act="v126-dossier-choisir">Choisir un autre dossier…</button>' + (i.choisi ? '<button class="btn" data-act="v126-dossier-defaut">Revenir au dossier d’origine</button>' : '') + '</div>';
    }).catch(function (e) { z.innerHTML = '<h3>Dossier des sauvegardes</h3><p class="alerte warn">' + esc(e.message) + '</p>'; });
  };
  function apresChangement(r) {
    if (!r) return;
    try { S.stock.ecrire('dossier-sauvegardes-demande', 'oui'); } catch (e) { /* rien */ }
    O.toast('Sauvegardes rangées dans ' + r.dossier + (r.deplaces ? ' (' + r.deplaces + ' déplacée(s))' : ''), 'ok');
    V.remplirDossier(); majAccueil();
    if (S && S.sauvegarde && S.sauvegarde.sauvegarder) S.sauvegarde.sauvegarder('manuelle').catch(function () { /* rien */ });
  }
  /* Question posée une fois, sur l'accueil, après l'installation */
  function bandeauDossier() {
    if (!DISQUE || !DISQUE.infoDossierSauvegardes) return Promise.resolve('');
    return V.infoDossier().then(function (i) {
      if (!i) return '';
      var deja = S && S.stock ? S.stock.lire('dossier-sauvegardes-demande', '') : 'oui';
      if (!i.accessible) return '<div class="carte alerte-carte" id="v126-bandeau-dossier"><h3>⚠ Dossier des sauvegardes introuvable</h3><p>' + esc(i.dossier) + ' ne répond pas (clé USB ou disque débranché ?). Les sauvegardes continuent dans le dossier d’origine.</p><div class="btns"><button class="btn prim" data-act="v126-dossier-choisir">Choisir un autre dossier…</button><button class="btn" data-act="v126-dossier-defaut">Revenir au dossier d’origine</button></div></div>';
      if (deja) return '';
      return '<div class="carte" id="v126-bandeau-dossier"><h3>💾 Où ranger les sauvegardes ?</h3><p>Le logiciel fait une sauvegarde chaque jour. Pour l’instant elles vont dans <b>' + esc(i.dossier) + '</b>. Vous pouvez choisir un autre dossier : clé USB laissée branchée, disque externe, Google Drive, NAS…</p><div class="btns"><button class="btn prim" data-act="v126-dossier-choisir">Choisir un dossier…</button><button class="btn" data-act="v126-dossier-garder">Garder ce dossier</button></div><p class="compte">Modifiable plus tard dans Réglages › Sauvegarde et sécurité.</p></div>';
    }).catch(function () { return ''; });
  }
  function majAccueil() {
    if (U.etat.vue !== 'tableau') return;
    bandeauDossier().then(function (h) {
      var vue = document.getElementById('vue'); if (!vue || U.etat.vue !== 'tableau') return;
      var ancien = document.getElementById('v126-bandeau-dossier');
      if (!h) { if (ancien) ancien.remove(); return; }
      var t = document.createElement('div'); t.innerHTML = h; var nv = t.firstChild;
      if (ancien) ancien.replaceWith(nv); else vue.insertBefore(nv, vue.firstChild);
    });
  }
  V.majAccueil = majAccueil;
  function brancher() {
    var vue = document.getElementById('vue');
    if (vue) new MutationObserver(function () { if (U.etat.vue === 'tableau' && !document.getElementById('v126-bandeau-dossier')) majAccueil(); }).observe(vue, {childList: true});
    majAccueil();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else setTimeout(brancher, 0);

  /* =========================================================== 2. Intervenants et prestataires */
  function filtrePrest() {
    var d = D(), q = C.sansAccents ? C.sansAccents(V.etat.pq) : V.etat.pq.toLowerCase();
    return (d.prestataires || []).filter(function (p) {
      if (V.etat.pcat && p.categorie !== V.etat.pcat) return false;
      if (!q) return true;
      var t = [p.nom, p.contact, p.tel, p.mail, p.notes, C.CATEGORIES_PRESTATAIRES[p.categorie]].join(' ');
      return (C.sansAccents ? C.sansAccents(t) : t.toLowerCase()).indexOf(q) >= 0;
    });
  }
  V.vuePrestataires = function () {
    var d = D(), l = filtrePrest(), al = C.alertesPrestataires(d, O.auj()), alM = {}; al.forEach(function (a) { alM[a.id] = a; });
    var h = '<div class="outils-liste"><input type="search" id="v126-pq" placeholder="Nom, métier, téléphone…" value="' + esc(V.etat.pq) + '" aria-label="Chercher un prestataire">' +
      '<select id="v126-pcat" aria-label="Métier"><option value="">Tous les métiers</option>' + options(C.CATEGORIES_PRESTATAIRES, V.etat.pcat) + '</select>' +
      '<span class="compte">' + l.length + ' fiche(s)</span><span class="esp"></span><button class="btn" data-act="v126-excel" data-t="prestataires">Excel</button><button class="btn prim" data-act="v126-prest" data-id="">+ Nouveau prestataire</button></div>';
    if (al.length) h += '<div class="carte"><ul class="liste-simple">' + al.map(function (a) { return '<li><span>' + (a.niveau === 'expiree' ? '⛔' : '⚠') + ' Assurance de <b>' + esc(a.nom) + '</b> ' + (a.niveau === 'expiree' ? 'terminée' : 'se termine dans ' + a.jours + ' jour(s)') + '</span><button class="btn petit" data-act="v126-prest" data-id="' + a.id + '">Ouvrir</button></li>'; }).join('') + '</ul></div>';
    if (!(d.prestataires || []).length) return h + '<div class="carte vide"><div class="gros">🤝</div><p>Le répertoire des personnes qui travaillent avec l’association : professeurs remplaçants, intervenants de stage, traiteur, gîte, salle, photographe, garage…</p><p class="compte">Leurs coordonnées restent sur cet ordinateur, comme celles des adhérents.</p><button class="btn prim" data-act="v126-prest" data-id="">+ Nouveau prestataire</button></div>';
    var tot = {}; (d.depenses || []).forEach(function (x) { if (x.prestataireId) tot[x.prestataireId] = (tot[x.prestataireId] || 0) + x.montant; });
    return h + O.tableau('v126-prest', [
      {k: 'nom', titre: 'Nom', html: function (p) { return '<b>' + esc(p.nom) + '</b>' + (p.actif === false ? ' ' + tag('ancien', 'neutre') : '') + (p.contact ? '<br><small class="compte">' + esc(p.contact) + '</small>' : ''); }},
      {k: 'categorie', titre: 'Métier', tri: function (p) { return C.CATEGORIES_PRESTATAIRES[p.categorie]; }, html: function (p) { return esc(C.CATEGORIES_PRESTATAIRES[p.categorie]); }},
      {k: 'tel', titre: 'Téléphone', html: function (p) { return esc(p.tel); }},
      {k: 'tarif', titre: 'Tarif', num: true, tri: function (p) { return p.tarif || 0; }, html: function (p) { return p.tarif == null ? '' : eur(p.tarif) + ' ' + esc(C.UNITES_TARIF[p.unite]); }},
      {k: 'ass', titre: 'Assurance', tri: function (p) { return p.assuranceFin || ''; }, html: function (p) { var a = alM[p.id]; return p.assuranceFin ? (a ? tag(a.niveau === 'expiree' ? 'terminée' : 'fin le ' + dfr(p.assuranceFin), a.niveau === 'expiree' ? 'bad' : 'warn') : tag('jusqu’au ' + dfr(p.assuranceFin), 'ok')) : ''; }},
      {k: 'total', titre: 'Total payé', num: true, tri: function (p) { return tot[p.id] || 0; }, html: function (p) { return tot[p.id] ? eur(tot[p.id]) : ''; }}
    ], l, {act: 'v126-prest', triDefaut: 'nom', vide: 'Aucune fiche ne correspond.'});
  };
  function formPrest(p) {
    var x = p || {categorie: 'intervenant', unite: 'jour', actif: true}, d = D();
    var h = '<div class="form v126-form-prest">' + champ({k: 'nom', label: 'Nom (personne ou entreprise)', val: x.nom, req: true}) +
      '<div class="ligne2">' + champ({k: 'categorie', label: 'Métier', type: 'select', options: options(C.CATEGORIES_PRESTATAIRES, x.categorie)}) + champ({k: 'contact', label: 'Personne à contacter', val: x.contact}) + '</div>' +
      '<div class="ligne2">' + champ({k: 'tel', label: 'Téléphone', val: x.tel}) + champ({k: 'mail', label: 'Mail', val: x.mail}) + '</div>' +
      champ({k: 'adresse', label: 'Adresse', type: 'textarea', val: x.adresse}) +
      '<div class="ligne2">' + champ({k: 'tarif', label: 'Tarif', type: 'euros', val: x.tarif, max: 100000}) + champ({k: 'unite', label: 'Par', type: 'select', options: options(C.UNITES_TARIF, x.unite)}) + '</div>' +
      '<div class="section-titre">Documents</div>' +
      champ({k: 'siret', label: 'SIRET', val: x.siret, aide: '14 chiffres, vérifiés automatiquement'}) +
      '<div class="ligne2">' + champ({k: 'assureur', label: 'Assurance (responsabilité civile pro)', val: x.assureur}) + champ({k: 'assuranceFin', label: 'Attestation valable jusqu’au', type: 'date', val: x.assuranceFin}) + '</div>' +
      champ({k: 'documents', label: 'Où sont les documents (contrat, attestation, diplôme…)', type: 'textarea', val: x.documents, ph: 'ex. : dossier Drive « Prestataires », classeur bleu'}) +
      champ({k: 'notes', label: 'Notes', type: 'textarea', val: x.notes}) + champ({k: 'actif', label: 'Travaille encore avec l’association', type: 'coche', val: x.actif !== false}) +
      '<div class="btns"><button class="btn prim" data-act="v126-prest-enr" data-id="' + (p ? p.id : '') + '">Enregistrer</button>' + (p ? (p.mail ? '<button class="btn" data-act="v126-lien" data-u="mailto:' + esc(p.mail) + '">✉ Mail</button>' : '') + (p.tel ? '<button class="btn" data-act="v126-lien" data-u="tel:' + esc(p.tel.replace(/[^\d+]/g, '')) + '">📞 Appeler</button>' : '') + '<button class="btn dang" data-act="v126-prest-suppr" data-id="' + p.id + '">Supprimer</button>' : '') + '</div></div>';
    if (!p) return h;
    var hi = C.historiquePrestataire(d, p.id);
    h += '<div class="section-titre">Paiements et factures reçues</div><p class="compte">Total : <b>' + eur(hi.total) + '</b>' + (hi.aPayer ? ' · reste à payer : <b>' + eur(hi.aPayer) + '</b>' : '') + Object.keys(hi.parSaison).sort().reverse().map(function (s) { return ' · ' + s.replace('-', '–') + ' : ' + eur(hi.parSaison[s]); }).join('') + '</p>' +
      '<div class="btns"><button class="btn petit prim" data-act="v126-facture-recue" data-id="' + p.id + '">+ Facture reçue ou paiement</button></div>' +
      (hi.depenses.length ? '<ul class="liste-simple">' + hi.depenses.slice(0, 40).map(function (x) { return '<li><span>' + dfr(x.date) + ' · ' + esc(x.libelle) + (x.numeroFacture ? ' <small class="compte">(facture ' + esc(x.numeroFacture) + ')</small>' : '') + '</span><span>' + (x.aPayer ? tag('à payer avant le ' + dfr(x.echeance), 'warn') + ' <button class="btn petit" data-act="v126-payer" data-id="' + x.id + '">Payée</button> ' : '') + '<b>' + eur(x.montant) + '</b></span></li>'; }).join('') + '</ul>' : '<p class="compte">Rien encore.</p>');
    h += '<div class="section-titre">Stages</div>' + (hi.stages.length ? '<ul class="liste-simple">' + hi.stages.map(function (s) { return '<li><span>' + esc(s.titre) + ' · ' + dfr(s.debut) + '</span><button class="btn petit" data-act="v126-stage" data-id="' + s.id + '">Ouvrir</button></li>'; }).join('') + '</ul>' : '<p class="compte">Pas encore de stage. Dans un stage : Organisation › Intervenants › « Depuis le répertoire ».</p>');
    return h;
  }
  function formFactureRecue(p) {
    var d = D(), st = (d.stages || []).filter(function (s) { return !s.annule; }).sort(function (a, b) { return a.debut < b.debut ? 1 : -1; }).slice(0, 30);
    var cat = {traiteur: 'stage', hebergement: 'stage', intervenant: 'stage', salle: 'salle', impression: 'communication', photo: 'communication', garage: 'deplacement', prof: 'autre', conseil: 'autre'}[p.categorie] || 'autre';
    return '<div class="form v126-form-recue"><p class="compte">Pour <b>' + esc(p.nom) + '</b> : la dépense entre dans la comptabilité.</p>' + champ({k: 'libelle', label: 'Objet', val: C.CATEGORIES_PRESTATAIRES[p.categorie] + ' — ' + p.nom, req: true}) +
      '<div class="ligne2">' + champ({k: 'montant', label: 'Montant', type: 'euros', val: p.tarif}) + champ({k: 'date', label: 'Date de la facture', type: 'date', val: O.auj()}) + '</div>' +
      '<div class="ligne2">' + champ({k: 'numeroFacture', label: 'N° de sa facture', val: ''}) + champ({k: 'categorie', label: 'Catégorie', type: 'select', options: options(C.CATEGORIES_DEPENSES, cat)}) + '</div>' +
      champ({k: 'stageId', label: 'Pour le stage (facultatif)', type: 'select', options: '<option value="">—</option>' + st.map(function (s) { return '<option value="' + s.id + '">' + esc(s.titre + ' · ' + dfr(s.debut)) + '</option>'; }).join('')}) +
      champ({k: 'aPayer', label: 'Pas encore payée', type: 'coche', val: true}) +
      '<div class="ligne2">' + champ({k: 'echeance', label: 'À payer avant le', type: 'date', val: C.ajouterJours(O.auj(), 30)}) + champ({k: 'mode', label: 'Mode', type: 'select', options: options(C.MODES, 'virement')}) + '</div>' +
      '<div class="btns"><button class="btn prim" data-act="v126-facture-recue-enr" data-id="' + p.id + '">Enregistrer</button><button class="btn" data-act="v126-prest" data-id="' + p.id + '">Retour</button></div></div>';
  }
  V.boutonRepertoire = function (st) {
    var l = (D().prestataires || []).filter(function (p) { return p.actif !== false && !((st.orga && st.orga.intervenants) || []).some(function (i) { return i.prestataireId === p.id; }); });
    if (!l.length) return '';
    return '<select id="v126-rep-stage" aria-label="Intervenant du répertoire"><option value="">Depuis le répertoire…</option>' + l.map(function (p) { return '<option value="' + p.id + '">' + esc(p.nom + ' · ' + C.CATEGORIES_PRESTATAIRES[p.categorie]) + '</option>'; }).join('') + '</select><button class="btn petit" data-act="v126-rep-ajouter" data-st="' + st.id + '">Ajouter</button>';
  };

  /* =========================================================== 3. Dépenses et compta */
  V.champsDepense = function (x) {
    var d = D(), pr = (d.prestataires || []).filter(function (p) { return p.actif !== false || p.id === x.prestataireId; }), ve = d.vehicules || [];
    return '<div class="ligne2">' + champ({k: 'prestataireId', label: 'Prestataire', type: 'select', options: '<option value="">—</option>' + pr.map(function (p) { return '<option value="' + p.id + '"' + (p.id === x.prestataireId ? ' selected' : '') + '>' + esc(p.nom) + '</option>'; }).join('')}) +
      (ve.length ? champ({k: 'vehiculeId', label: 'Voiture', type: 'select', options: '<option value="">—</option>' + ve.map(function (v) { return '<option value="' + v.id + '"' + (v.id === x.vehiculeId ? ' selected' : '') + '>' + esc(v.nom) + '</option>'; }).join('')}) : '') + '</div>' +
      '<div class="ligne2">' + champ({k: 'numeroFacture', label: 'N° de facture reçue', val: x.numeroFacture || ''}) + champ({k: 'echeance', label: 'À payer avant le', type: 'date', val: x.echeance || ''}) + '</div>' +
      champ({k: 'aPayer', label: 'Pas encore payée', type: 'coche', val: !!x.aPayer});
  };
  V.blocAPayer = function () {
    var l = C.depensesAPayer(D()); if (!l.length) return '';
    var auj = O.auj();
    return '<div class="carte"><h3>À payer (' + l.length + ' · ' + eur(l.reduce(function (s, x) { return s + x.montant; }, 0)) + ')</h3><ul class="liste-simple">' + l.map(function (x) { var j = C.ecartJours(auj, x.echeance); return '<li><span>' + esc(C.nomPrestataireDepense(D(), x) || x.libelle) + (x.numeroFacture ? ' · facture ' + esc(x.numeroFacture) : '') + ' · ' + (j < 0 ? tag('en retard depuis le ' + dfr(x.echeance), 'bad') : tag('avant le ' + dfr(x.echeance), 'warn')) + '</span><span><b>' + eur(x.montant) + '</b> <button class="btn petit prim" data-act="v126-payer" data-id="' + x.id + '">Payée</button></span></li>'; }).join('') + '</ul></div>';
  };
  V.cartesCompta = function (c) {
    if (!c.parPrestataire) return '';
    var pp = c.parPrestataire.slice(0, 12).map(function (x) { return {l: x.nom, v: x.montant}; }), pv = c.parVehicule.map(function (x) { return {l: x.nom, v: x.montant}; });
    var b = C.bilanFactures(D(), U.etat.saison, O.auj());
    return '<div class="grille g2" style="margin-top:16px"><div class="carte"><h3>Dépenses par prestataire</h3>' + (pp.length ? O.barres(pp, eur) : '<p class="compte">Reliez les dépenses à un prestataire (formulaire de la dépense) pour les voir ici.</p>') + (c.aPayer.n ? '<p class="compte">Reste à payer : <b>' + eur(c.aPayer.montant) + '</b> (' + c.aPayer.n + ' facture(s) reçue(s))</p>' : '') + '</div>' +
      '<div class="carte"><h3>Voiture et factures émises</h3>' + (pv.length ? O.barres(pv, eur) : '<p class="compte">Aucune dépense de voiture sur la saison.</p>') + '<p class="compte">Factures émises : ' + b.emises + ' · ' + eur(b.total) + ' · reçu ' + eur(b.paye) + (b.reste ? ' · <b>à recevoir ' + eur(b.reste) + '</b>' : '') + (b.retard ? ' · ' + tag(b.retard + ' en retard', 'bad') : '') + '</p></div></div>';
  };
  V.sectionsAG = function (sa) {
    var b = C.bilanAG126(D(), sa, O.auj()), out = [];
    if (b.parPrestataire.length) out.push({tableau: {lignes: b.parPrestataire.map(function (x) { return {poste: x.nom.length > 40 ? x.nom.slice(0, 39) + '…' : x.nom, montant: eur(x.montant)}; }), colonnes: [{cle: 'poste', titre: 'Dépenses par prestataire'}, {cle: 'montant', titre: 'Montant'}]}});
    if (b.vehicules.length) out.push({texte: 'Déplacements : ' + b.vehicules.map(function (v) { return v.vehicule.nom + ' — ' + String(v.km).replace('.', ',') + ' km' + (v.indemnites ? ', indemnités ' + eur(v.indemnites) : '') + (v.entretien ? ', entretien ' + eur(v.entretien) : '') + (v.carburant ? ', carburant ' + eur(v.carburant) : ''); }).join(' ; ') + '.'});
    if (b.factures.emises) out.push({texte: 'Factures émises : ' + b.factures.emises + ' pour ' + eur(b.factures.total) + ', dont ' + eur(b.factures.reste) + ' encore à recevoir.'});
    if (b.aPayer.n) out.push({texte: 'Factures reçues restant à payer : ' + b.aPayer.n + ' pour ' + eur(b.aPayer.montant) + '.'});
    return out;
  };

  /* =========================================================== 4. Factures et devis */
  var ETATS = {payee: ['Payée', 'ok'], partielle: ['Payée en partie', 'info'], attente: ['À recevoir', 'neutre'], retard: ['En retard', 'bad'], annulee: ['Annulée', 'neutre']};
  function tagPiece(d, f) {
    var e = C.etatFacture(d, f, O.auj());
    if (f.type === 'devis') return e.expire ? tag('Expiré', 'neutre') : tag(C.STATUTS_DEVIS[f.statut], f.statut === 'accepte' ? 'ok' : f.statut === 'refuse' ? 'bad' : 'info');
    return tag(ETATS[e.statut][0] + (e.statut === 'retard' ? ' (' + e.joursRetard + ' j)' : ''), ETATS[e.statut][1]);
  }
  V.vueFactures = function () {
    var d = D(), auj = O.auj(), b = C.bilanFactures(d, null, auj);
    var l = (d.factures || []).filter(function (f) {
      if (V.etat.fType && f.type !== V.etat.fType) return false;
      if (V.etat.fEtat) { var e = C.etatFacture(d, f, auj); if (f.type !== 'facture' || (V.etat.fEtat === 'arecevoir' ? ['attente', 'partielle', 'retard'].indexOf(e.statut) < 0 : e.statut !== V.etat.fEtat)) return false; }
      return true;
    });
    var h = '<div class="grille g4">' + O.kpi(eur(b.reste), 'à recevoir', b.emises + ' facture(s)') + O.kpi(String(b.retard), 'en retard', b.retard ? eur(b.montantRetard) : 'aucune') + O.kpi(eur(b.paye), 'déjà reçu', 'toutes saisons') + O.kpi(String(b.devisAttente), 'devis en attente', 'de réponse') + '</div>';
    h += '<div class="outils-liste" style="margin-top:12px"><select id="v126-ftype" aria-label="Type"><option value="">Factures et devis</option>' + options(C.TYPES_PIECE, V.etat.fType) + '</select>' +
      '<select id="v126-fetat" aria-label="État"><option value="">Tous les états</option>' + options({arecevoir: 'À recevoir', retard: 'En retard', payee: 'Payées', annulee: 'Annulées'}, V.etat.fEtat) + '</select><span class="compte">' + l.length + ' pièce(s)</span><span class="esp"></span>' +
      '<button class="btn" data-act="v126-excel" data-t="factures">Excel</button><button class="btn" data-act="v126-piece" data-type="devis" data-id="">+ Nouveau devis</button><button class="btn prim" data-act="v126-piece" data-type="facture" data-id="">+ Nouvelle facture</button></div>';
    if (!(d.factures || []).length) return h + '<div class="carte vide"><div class="gros">🧾</div><p>Factures et devis numérotés automatiquement (F2027-001, D2027-001…), au nom de l’association : accompagnements, cours pour une mairie, une maison de retraite, un comité d’entreprise…</p><p class="compte">Pensez à remplir l’adresse de l’association dans Réglages › Association et tarifs : elle est obligatoire sur une facture.</p><button class="btn prim" data-act="v126-piece" data-type="facture" data-id="">+ Nouvelle facture</button></div>';
    return h + O.tableau('v126-fact', [
      {k: 'numero', titre: 'N°', html: function (f) { return '<b>' + esc(f.numero) + '</b>'; }},
      {k: 'date', titre: 'Date', html: function (f) { return dfr(f.date); }},
      {k: 'client', titre: 'Client', tri: function (f) { return f.client.nom; }, html: function (f) { return esc(f.client.nom); }},
      {k: 'total', titre: 'Total', num: true, tri: function (f) { return C.totalPiece(f); }, html: function (f) { return eur(C.totalPiece(f)); }},
      {k: 'reste', titre: 'Reste', num: true, tri: function (f) { return f.type === 'facture' ? C.etatFacture(d, f, auj).reste : 0; }, html: function (f) { if (f.type !== 'facture') return ''; var e = C.etatFacture(d, f, auj); return e.reste ? eur(e.reste) : ''; }},
      {k: 'echeance', titre: 'Échéance', html: function (f) { return dfr(f.echeance); }},
      {k: 'etat', titre: 'État', tri: function (f) { return f.type + C.etatFacture(d, f, auj).statut; }, html: function (f) { return tagPiece(d, f); }}
    ], l, {act: 'v126-piece', triDefaut: 'numero', triDesc: true, vide: 'Aucune pièce ne correspond.'});
  };
  function formPiece(f, type) {
    var d = D(), x = f || {type: type, date: O.auj(), client: {}, lignes: [], objet: 'individuel'}, verrou = f && C.factureVerrouillee(f), e = f ? C.etatFacture(d, f, O.auj()) : null;
    var autres = (d.adherents || []).filter(function (a) { return a.statut !== 'ancien' || (x.client && a.id === x.client.adherentId); }).sort(function (a, b) { return C.nomComplet(a).localeCompare(C.nomComplet(b), 'fr'); });
    var h = '';
    if (f) h += '<p>' + tagPiece(d, f) + ' <b>' + eur(e.total) + '</b>' + (f.type === 'facture' && e.statut !== 'annulee' ? ' · reçu ' + eur(e.paye) + (e.reste ? ' · reste <b>' + eur(e.reste) + '</b>' : '') : '') + (f.envois.length ? ' · envoyée le ' + dfr(f.envois[f.envois.length - 1].date) : '') + (f.relances.length ? ' · ' + f.relances.length + ' relance(s)' : '') + '</p>';
    if (verrou) {
      h += '<div class="carte"><p><b>' + esc(x.client.nom) + '</b>' + (x.client.adresse ? '<br><small class="compte">' + esc(x.client.adresse).replace(/\n/g, '<br>') + '</small>' : '') + '</p><ul class="liste-simple">' + x.lignes.map(function (l) { return '<li><span>' + esc(l.libelle) + ' × ' + String(l.quantite).replace('.', ',') + '</span><b>' + eur(l.quantite * l.prix) + '</b></li>'; }).join('') + '</ul><p class="compte">Facture envoyée ou payée : elle ne se modifie plus. En cas d’erreur, annulez-la et faites-en une nouvelle.</p></div>';
    } else {
      var cl = x.client || {}, autre = !cl.adherentId;
      h += '<div class="form v126-form-piece" data-type="' + x.type + '">' +
        '<div class="ligne2"><div class="champ"><label for="v126-cli">Client</label><select id="v126-cli"><option value="">Autre (mairie, entreprise, particulier…)</option>' + autres.map(function (a) { return '<option value="' + a.id + '"' + (a.id === cl.adherentId ? ' selected' : '') + '>' + esc(C.nomComplet(a)) + '</option>'; }).join('') + '</select></div>' + champ({k: 'date', label: 'Date', type: 'date', val: x.date}) + '</div>' +
        '<div class="v126-autre"' + (autre ? '' : ' hidden') + '>' + champ({k: 'cnom', label: 'Nom du client', val: autre ? cl.nom : ''}) + '</div>' +
        champ({k: 'cadresse', label: 'Adresse du client', type: 'textarea', val: cl.adresse}) +
        '<div class="ligne2">' + champ({k: 'cmail', label: 'Mail', val: cl.mail}) + champ({k: 'objet', label: 'Dans la compta', type: 'select', options: options(C.OBJETS, x.objet)}) + '</div>' +
        champ({k: 'cpro', label: 'Client professionnel ou collectivité (ajoute les pénalités de retard)', type: 'coche', val: !!cl.pro}) +
        champ({k: 'lignesTexte', label: 'Prestations (une par ligne : désignation ; quantité ; prix)', type: 'textarea', val: C.texteLignesPiece(x.lignes), ph: 'Séance de yoga à la maison de retraite ; 4 ; 45\nDéplacement ; 1 ; 12'}) +
        '<div class="ligne2">' + champ({k: 'echeance', label: x.type === 'devis' ? 'Valable jusqu’au' : 'À payer avant le', type: 'date', val: x.echeance || ''}) + '<div class="champ"><label>Total</label><p id="v126-total" class="gros-chiffre">' + eur(C.totalPiece(x)) + '</p></div></div>' +
        champ({k: 'note', label: 'Note sur la pièce (facultatif)', type: 'textarea', val: x.note}) +
        '<div class="btns"><button class="btn prim" data-act="v126-piece-enr" data-id="' + (f ? f.id : '') + '">Enregistrer</button></div></div>';
    }
    if (!f) return h;
    h += '<div class="section-titre">Actions</div><div class="btns"><button class="btn" data-act="v126-piece-pdf" data-id="' + f.id + '">📄 PDF</button>';
    if (f.statut !== 'annulee') h += '<button class="btn" data-act="v126-piece-envoyer" data-id="' + f.id + '">✉ Envoyer</button><button class="btn" data-act="v126-piece-envoyee" data-id="' + f.id + '">Noter comme remise en main propre</button>';
    if (f.type === 'devis') {
      if (f.statut === 'attente') h += '<button class="btn prim" data-act="v126-devis-accepte" data-id="' + f.id + '">Accepté : faire la facture</button><button class="btn" data-act="v126-devis-refuse" data-id="' + f.id + '">Refusé</button>';
      if (f.factureId) h += '<button class="btn" data-act="v126-piece" data-id="' + f.factureId + '">Voir la facture</button>';
      h += '<button class="btn dang" data-act="v126-piece-suppr" data-id="' + f.id + '">Supprimer</button>';
    } else if (e.statut !== 'annulee') {
      if (e.statut === 'retard') h += '<button class="btn prim" data-act="v126-relancer" data-id="' + f.id + '">Relancer (' + (Math.min(3, f.relances.length + 1)) + ')</button>';
      if (!f.paiementIds.length) h += '<button class="btn dang" data-act="v126-annuler" data-id="' + f.id + '">Annuler la facture</button>';
    }
    h += '<button class="btn" data-act="v126-dupliquer" data-id="' + f.id + '">Dupliquer</button></div>';
    if (f.type === 'facture' && e.reste > 0 && e.statut !== 'annulee') h += '<div class="section-titre">Encaisser</div><div class="v114-ligne"><input type="date" id="v126-enc-date" value="' + O.auj() + '" aria-label="Date du paiement"><input id="v126-enc-montant" placeholder="' + String(e.reste).replace('.', ',') + '" size="8" aria-label="Montant reçu"><select id="v126-enc-mode" aria-label="Mode">' + options(C.MODES, 'virement') + '</select><button class="btn prim petit" data-act="v126-encaisser" data-id="' + f.id + '">Encaisser</button></div><p class="compte">Le paiement entre dans les recettes (« ' + esc(C.OBJETS[f.objet]) + ' »).</p>';
    if (f.paiementIds.length) h += '<ul class="liste-simple">' + f.paiementIds.map(function (id) { var p = C.parId(d.paiements, id); return p ? '<li><span>' + dfr(p.date) + ' · ' + esc(C.MODES[p.mode]) + '</span><b>' + eur(p.montant) + '</b></li>' : ''; }).join('') + '</ul>';
    if (f.statut === 'annulee') h += '<p class="compte">Annulée le ' + dfr(f.annulee.date) + (f.annulee.motif ? ' : ' + esc(f.annulee.motif) : '') + '.</p>';
    return h;
  }
  function lirePiece(z) {
    var v = O.lireForm(z); if (!v) return null;
    var cli = z.querySelector('#v126-cli').value;
    return {date: v.date, echeance: v.echeance, objet: v.objet, note: v.note, lignesTexte: v.lignesTexte,
      client: cli ? {adherentId: cli, adresse: v.cadresse, mail: v.cmail, pro: v.cpro} : {nom: v.cnom, adresse: v.cadresse, mail: v.cmail, pro: v.cpro}};
  }
  function ouvrirPiece(id, type) {
    var f = id ? C.parId(D().factures, id) : null;
    O.ouvrirDetail(f ? C.TYPES_PIECE[f.type] + ' ' + f.numero : (type === 'devis' ? 'Nouveau devis' : 'Nouvelle facture'), formPiece(f, type), function (c) {
      var s = c.querySelector('#v126-cli'); if (s) s.onchange = function () { c.querySelector('.v126-autre').hidden = !!s.value; var a = s.value && C.parId(D().adherents, s.value); if (a) { c.querySelector('[data-k="cmail"]').value = a.mail || ''; c.querySelector('[data-k="cadresse"]').value = [a.adresse, [a.cp, a.ville].filter(Boolean).join(' ')].filter(Boolean).join('\n'); } };
      var t = c.querySelector('[data-k="lignesTexte"]'); if (t) t.oninput = function () { var o = c.querySelector('#v126-total'); try { o.textContent = eur(C.totalPiece({lignes: C.lireLignesPiece(t.value)})); } catch (e) { o.textContent = '—'; } };
    });
  }

  /* =========================================================== 5. Voiture */
  function vehiculeCourant() { var d = D(), l = d.vehicules || []; var v = C.parId(l, V.etat.voiture) || l.filter(function (x) { return x.actif !== false; })[0] || l[0]; if (v) V.etat.voiture = v.id; return v || null; }
  V.vueVoiture = function () {
    var d = D(), v = vehiculeCourant();
    if (!v) return '<div class="carte vide"><div class="gros">🚗</div><p>Suivez les trajets pour l’association, calculez les indemnités kilométriques au barème fiscal, et n’oubliez plus la vidange, le contrôle technique ou l’assurance.</p><button class="btn prim" data-act="v126-vehicule" data-id="">+ Ajouter la voiture</button></div>';
    var b = C.bilanVehicule(d, v.id, U.etat.saison), al = C.alertesVehicules(d, O.auj()).filter(function (a) { return a.vehiculeId === v.id; });
    var h = '<div class="outils-liste">' + (d.vehicules.length > 1 ? '<select id="v126-veh" aria-label="Voiture">' + d.vehicules.map(function (x) { return '<option value="' + x.id + '"' + (x.id === v.id ? ' selected' : '') + '>' + esc(x.nom) + '</option>'; }).join('') + '</select>' : '<b>' + esc(v.nom) + '</b>') +
      '<span class="compte">' + v.cv + ' CV · ' + esc(C.ENERGIES[v.energie]) + ' · ' + esc(v.proprietaire === 'asso' ? 'voiture de l’association' : 'voiture personnelle') + '</span><span class="esp"></span><button class="btn" data-act="v126-vehicule" data-id="' + v.id + '">Fiche de la voiture</button><button class="btn" data-act="v126-vehicule" data-id="">+ Autre voiture</button></div>';
    h += '<div class="grille g4">' + O.kpi(km(b.km), 'cette saison', b.trajets + ' trajet(s)') + (v.proprietaire === 'perso' ? O.kpi(km(b.aIndemniser), 'à indemniser', 'pas encore calculés') + O.kpi(eur(b.indemnites), 'indemnités', 'saison ' + U.etat.saison) : O.kpi(eur(b.carburant), 'carburant', 'saison') + O.kpi(eur(b.entretien), 'entretien', 'saison')) + O.kpi(b.kmActuel == null ? '—' : b.kmActuel.toLocaleString('fr-FR') + ' km', 'compteur estimé', b.conso && b.conso.parCent ? b.conso.parCent.toString().replace('.', ',') + (v.energie === 'electrique' ? ' kWh' : ' L') + '/100 · ' + String(b.conso.coutKm).replace('.', ',') + ' €/km' : 'dernier relevé + trajets') + '</div>';
    if (al.length) h += '<div class="carte"><ul class="liste-simple">' + al.map(function (a) { return '<li><span>' + (a.niveau === 'bad' ? '⛔ ' : '⚠ ') + '<b>' + esc(a.titre) + '</b> · ' + esc(a.detail) + '</span></li>'; }).join('') + '</ul></div>';
    var SOUS = [['trajets', 'Trajets et indemnités'], ['entretien', 'Entretien'], ['pleins', v.energie === 'electrique' ? 'Recharges' : 'Pleins'], ['distances', 'Distances des lieux']];
    h += '<div class="onglets petits" role="tablist" style="margin-top:12px">' + SOUS.map(function (s) { return '<button role="tab" data-act="v126-vsous" data-s="' + s[0] + '"' + (V.etat.vsous === s[0] ? ' class="actif"' : '') + '>' + esc(s[1]) + '</button>'; }).join('') + '</div>';
    return h + ({trajets: vueTrajets, entretien: vueEntretien, pleins: vuePleins, distances: vueDistances}[V.etat.vsous] || vueTrajets)(d, v);
  };
  function debutPropositions() { var s = C.bornesSaison(U.etat.saison).debut, m = C.ajouterJours(O.auj(), -120); return s > m ? s : m; }
  function vueTrajets(d, v) {
    var aj = O.auj(), prop = C.trajetsAProposer(d, v.id, debutPropositions(), aj, aj), h = '';
    if (prop.length) h += '<div class="carte"><h3>Trajets à noter (' + prop.length + ')</h3><p class="compte">Cours, stages et accompagnements à domicile déjà passés, aller-retour. Sans distance : remplissez les km, ou réglez les « Distances des lieux ».</p><ul class="liste-simple">' + prop.slice(0, 60).map(function (p, i) { return '<li><label><input type="checkbox" data-v126-prop="' + i + '"' + (p.km ? ' checked' : '') + '> ' + dfr(p.date) + ' · ' + esc(p.motif) + '</label><span class="unite"><input data-v126-propkm="' + i + '" value="' + (p.km == null ? '' : String(p.km).replace('.', ',')) + '" size="5" inputmode="decimal" aria-label="Kilomètres"><span>km</span></span></li>'; }).join('') + '</ul><div class="btns"><button class="btn prim" data-act="v126-prop-ajouter">Ajouter les trajets cochés</button></div></div>';
    var tr = (d.trajets || []).filter(function (t) { return t.vehiculeId === v.id && C.dansSaison(t.date, U.etat.saison); });
    var libres = tr.filter(function (t) { return !t.ikId; });
    h += '<div class="outils-liste"><span class="compte">' + tr.length + ' trajet(s) · ' + km(tr.reduce(function (s, t) { return s + t.km; }, 0)) + '</span><span class="esp"></span><button class="btn" data-act="v126-excel" data-t="trajets">Excel</button>' + (v.proprietaire === 'perso' && libres.length ? '<button class="btn prim" data-act="v126-ik">Calculer les indemnités (' + km(libres.reduce(function (s, t) { return s + t.km; }, 0)) + ')</button>' : '') + '<button class="btn" data-act="v126-trajet" data-id="">+ Trajet</button></div>';
    h += O.tableau('v126-traj', [
      {k: 'date', titre: 'Date', html: function (t) { return dfr(t.date); }},
      {k: 'motif', titre: 'Motif', html: function (t) { return esc(t.motif) + (t.arrivee && t.motif.indexOf(t.arrivee) < 0 ? ' <small class="compte">→ ' + esc(t.arrivee) + '</small>' : ''); }},
      {k: 'km', titre: 'Km', num: true, html: function (t) { return String(t.km).replace('.', ','); }},
      {k: 'ik', titre: 'Indemnités', tri: function (t) { return t.ikId ? 1 : 0; }, html: function (t) { return t.ikId ? tag('calculées', 'ok') : v.proprietaire === 'perso' ? tag('à calculer', 'neutre') : ''; }}
    ], tr, {act: 'v126-trajet', triDefaut: 'date', triDesc: true, vide: 'Aucun trajet sur cette saison.'});
    var ik = (d.depenses || []).filter(function (x) { return x.vehiculeId === v.id && x.trajetIds; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    if (ik.length) h += '<div class="carte"><h3>Indemnités calculées</h3><ul class="liste-simple">' + ik.map(function (x) { return '<li><span>' + dfr(x.date) + ' · ' + esc(x.libelle) + ' ' + (x.aPayer ? tag('à verser', 'warn') : tag('versées', 'ok')) + '</span><span><b>' + eur(x.montant) + '</b> <button class="btn petit" data-act="v126-etat-frais" data-id="' + x.id + '">📄 État de frais</button>' + (x.aPayer ? ' <button class="btn petit" data-act="v126-payer" data-id="' + x.id + '">Versées</button>' : '') + '</span></li>'; }).join('') + '</ul><p class="compte">' + esc(C.BAREME_KM_SOURCE) + '. L’indemnité couvre carburant, entretien, assurance et usure : pas de frais réels en plus pour une voiture personnelle.</p></div>';
    return h;
  }
  function vueEntretien(d, v) {
    var l = (d.entretiens || []).filter(function (e) { return e.vehiculeId === v.id; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return '<div class="outils-liste"><span class="compte">' + l.length + ' entretien(s)' + (v.ct ? ' · contrôle technique avant le ' + dfr(v.ct) : '') + (v.assurance ? ' · assurance jusqu’au ' + dfr(v.assurance) : '') + '</span><span class="esp"></span><button class="btn" data-act="v126-excel" data-t="entretiens">Excel</button><button class="btn prim" data-act="v126-entretien" data-id="">+ Entretien</button></div>' +
      O.tableau('v126-ent', [
        {k: 'date', titre: 'Date', html: function (e) { return dfr(e.date); }},
        {k: 'type', titre: 'Type', tri: function (e) { return C.TYPES_ENTRETIEN[e.type]; }, html: function (e) { return esc(C.TYPES_ENTRETIEN[e.type]) + (e.garage ? ' <small class="compte">· ' + esc(e.garage) + '</small>' : ''); }},
        {k: 'km', titre: 'Compteur', num: true, html: function (e) { return e.km == null ? '' : e.km.toLocaleString('fr-FR'); }},
        {k: 'montant', titre: 'Montant', num: true, html: function (e) { return e.montant == null ? '' : eur(e.montant); }},
        {k: 'prochain', titre: 'Prochain', tri: function (e) { return e.prochaineDate || ''; }, html: function (e) { return [e.prochaineDate ? dfr(e.prochaineDate) : '', e.prochainKm != null ? e.prochainKm.toLocaleString('fr-FR') + ' km' : ''].filter(Boolean).join(' ou '); }}
      ], l, {act: 'v126-entretien', triDefaut: 'date', triDesc: true, vide: 'Aucun entretien noté.'});
  }
  function vuePleins(d, v) {
    var l = (d.pleins || []).filter(function (p) { return p.vehiculeId === v.id; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }), c = C.consommation(d, v.id), u = v.energie === 'electrique' ? 'kWh' : 'L';
    return '<div class="outils-liste"><span class="compte">' + (c ? 'Moyenne ' + String(c.parCent).replace('.', ',') + ' ' + u + '/100 km · ' + String(c.coutKm).replace('.', ',') + ' €/km sur ' + c.km.toLocaleString('fr-FR') + ' km' : 'Notez au moins deux pleins avec le compteur pour la consommation.') + '</span><span class="esp"></span><button class="btn prim" data-act="v126-plein" data-id="">+ ' + (v.energie === 'electrique' ? 'Recharge' : 'Plein') + '</button></div>' +
      O.tableau('v126-pl', [
        {k: 'date', titre: 'Date', html: function (p) { return dfr(p.date); }},
        {k: 'km', titre: 'Compteur', num: true, html: function (p) { return p.km == null ? '' : p.km.toLocaleString('fr-FR'); }},
        {k: 'quantite', titre: u, num: true, html: function (p) { return p.quantite == null ? '' : String(p.quantite).replace('.', ','); }},
        {k: 'montant', titre: 'Montant', num: true, html: function (p) { return eur(p.montant); }}
      ], l, {act: 'v126-plein', triDefaut: 'date', triDesc: true, vide: 'Aucun plein noté.'}) + (v.proprietaire === 'perso' ? '<p class="compte">Voiture personnelle : les pleins servent au suivi (consommation, coût). Ils n’entrent pas dans la compta de l’association, déjà couverts par les indemnités.</p>' : '');
  }
  function vueDistances(d) {
    var dom = d.trajetsConfig || {};
    return '<div class="carte"><h3>Point de départ</h3><div class="v114-ligne"><input id="v126-dom" placeholder="Commune de départ (ex. Séderon)" value="' + esc(dom.commune || '') + '" aria-label="Commune de départ"><button class="btn petit" data-act="v126-dom-chercher"' + (ME ? '' : ' disabled title="Dans l’application seulement"') + '>Chercher</button><span class="compte" id="v126-dom-pos">' + (dom.lat != null ? '✓ position connue' : '') + '</span></div></div>' +
      '<div class="carte"><h3>Distance de chaque lieu (aller)</h3><p class="compte">Elle sert à proposer les trajets (× 2 pour l’aller-retour). « Estimer » calcule à vol d’oiseau × 1,3 : vérifiez avec le compteur ou un GPS.</p><ul class="liste-simple">' + (d.lieux || []).map(function (l) {
        return '<li><span><b>' + esc(l.nom) + '</b>' + (l.commune ? ' <small class="compte">' + esc(l.commune) + '</small>' : '') + '</span><span class="v114-ligne"><input data-v126-lcom="' + l.id + '" placeholder="Commune" value="' + esc(l.commune || '') + '" size="12" aria-label="Commune de ' + esc(l.nom) + '"><button class="btn petit" data-act="v126-lieu-estimer" data-id="' + l.id + '"' + (ME ? '' : ' disabled') + '>Estimer</button><span class="unite"><input data-v126-lkm="' + l.id + '" value="' + (l.kmAller ? String(l.kmAller).replace('.', ',') : '') + '" size="5" inputmode="decimal" aria-label="Km de ' + esc(l.nom) + '"><span>km</span></span></span></li>';
      }).join('') + '</ul><div class="btns"><button class="btn prim" data-act="v126-lieux-enr">Enregistrer les distances</button></div><p class="compte">Les accompagnements à domicile prennent la distance notée dans l’accompagnement.</p></div>';
  }
  function formVehicule(v) {
    var x = v || {cv: 5, energie: 'thermique', proprietaire: 'perso', kmDate: O.auj(), actif: true};
    return '<div class="form v126-form-veh">' + champ({k: 'nom', label: 'Nom', val: x.nom, req: true, ph: 'Clio de Sarah'}) +
      '<div class="ligne2">' + champ({k: 'immat', label: 'Immatriculation', val: x.immat}) + champ({k: 'cv', label: 'Puissance fiscale (CV)', type: 'nombre', val: x.cv, max: 50, aide: 'Carte grise, case P.6'}) + '</div>' +
      '<div class="ligne2">' + champ({k: 'energie', label: 'Énergie', type: 'select', options: options(C.ENERGIES, x.energie)}) + champ({k: 'proprietaire', label: 'À qui', type: 'select', options: options(C.PROPRIETAIRES, x.proprietaire)}) + '</div>' +
      '<div class="ligne2">' + champ({k: 'kmReleve', label: 'Compteur relevé', type: 'km', val: x.kmReleve, max: 2000000}) + champ({k: 'kmDate', label: 'Relevé le', type: 'date', val: x.kmDate}) + '</div>' +
      '<div class="ligne2">' + champ({k: 'ct', label: 'Prochain contrôle technique avant le', type: 'date', val: x.ct}) + champ({k: 'assurance', label: 'Assurance à renouveler le', type: 'date', val: x.assurance}) + '</div>' +
      champ({k: 'actif', label: 'En service', type: 'coche', val: x.actif !== false}) +
      '<div class="btns"><button class="btn prim" data-act="v126-vehicule-enr" data-id="' + (v ? v.id : '') + '">Enregistrer</button>' + (v ? '<button class="btn dang" data-act="v126-vehicule-suppr" data-id="' + v.id + '">Supprimer</button>' : '') + '</div></div>';
  }
  function formTrajet(t) {
    var v = vehiculeCourant(), x = t || {date: O.auj(), km: '', motif: ''};
    return '<div class="form v126-form-traj">' + champ({k: 'date', label: 'Date', type: 'date', val: x.date}) + champ({k: 'motif', label: 'Motif', val: x.motif, ph: 'Achat de tapis, réunion à la mairie…'}) +
      '<div class="ligne2">' + champ({k: 'depart', label: 'Départ', val: x.depart}) + champ({k: 'arrivee', label: 'Arrivée', val: x.arrivee}) + '</div>' + champ({k: 'km', label: 'Distance (aller-retour)', type: 'km', val: x.km, max: 2000}) +
      (t && t.ikId ? '<p class="compte">Indemnités déjà calculées pour ce trajet.</p>' : '<div class="btns"><button class="btn prim" data-act="v126-trajet-enr" data-id="' + (t ? t.id : '') + '" data-v="' + (v ? v.id : '') + '">Enregistrer</button>' + (t ? '<button class="btn dang" data-act="v126-trajet-suppr" data-id="' + t.id + '">Supprimer</button>' : '') + '</div>') + '</div>';
  }
  function formEntretien(e) {
    var d = D(), x = e || {date: O.auj(), type: 'vidange', km: C.kmActuel(d, V.etat.voiture)}, gar = (d.prestataires || []).filter(function (p) { return p.categorie === 'garage'; });
    if (e) return '<div class="carte"><p><b>' + esc(C.TYPES_ENTRETIEN[e.type]) + '</b> le ' + dfr(e.date) + (e.km != null ? ' à ' + e.km.toLocaleString('fr-FR') + ' km' : '') + (e.montant != null ? ' · ' + eur(e.montant) : '') + (e.garage ? ' · ' + esc(e.garage) : '') + '</p>' + (e.note ? '<p>' + esc(e.note) + '</p>' : '') + '<p class="compte">Prochain : ' + ([e.prochaineDate ? dfr(e.prochaineDate) : '', e.prochainKm != null ? e.prochainKm.toLocaleString('fr-FR') + ' km' : ''].filter(Boolean).join(' ou ') || '—') + '</p><div class="btns"><button class="btn dang" data-act="v126-entretien-suppr" data-id="' + e.id + '">Supprimer</button></div></div>';
    return '<div class="form v126-form-ent">' + '<div class="ligne2">' + champ({k: 'type', label: 'Type', type: 'select', options: options(C.TYPES_ENTRETIEN, x.type)}) + champ({k: 'date', label: 'Date', type: 'date', val: x.date}) + '</div>' +
      '<div class="ligne2">' + champ({k: 'km', label: 'Compteur', type: 'km', val: x.km, max: 2000000}) + champ({k: 'montant', label: 'Montant', type: 'euros', val: '', max: 100000}) + '</div>' +
      '<div class="ligne2">' + (gar.length ? champ({k: 'prestataireId', label: 'Garage (répertoire)', type: 'select', options: '<option value="">—</option>' + gar.map(function (p) { return '<option value="' + p.id + '">' + esc(p.nom) + '</option>'; }).join('')}) : '') + champ({k: 'garage', label: 'Garage', val: ''}) + '</div>' +
      champ({k: 'note', label: 'Note', type: 'textarea', val: ''}) +
      '<div class="section-titre">Prochain entretien</div><div class="ligne2">' + champ({k: 'prochaineDate', label: 'Date', type: 'date', val: ''}) + champ({k: 'prochainKm', label: 'Kilométrage', type: 'km', val: '', max: 2000000}) + '</div><p class="compte">Laissés vides : proposés selon le type (vidange 15 000 km ou 1 an, contrôle technique 2 ans…), à adapter au carnet d’entretien.</p>' +
      '<div class="btns"><button class="btn prim" data-act="v126-entretien-enr">Enregistrer</button></div></div>';
  }
  function formPlein(p) {
    var d = D(), v = vehiculeCourant(), x = p || {date: O.auj(), km: C.kmActuel(d, V.etat.voiture)};
    if (p) return '<div class="carte"><p>' + dfr(p.date) + (p.km != null ? ' · ' + p.km.toLocaleString('fr-FR') + ' km' : '') + (p.quantite != null ? ' · ' + String(p.quantite).replace('.', ',') + (v && v.energie === 'electrique' ? ' kWh' : ' L') : '') + ' · <b>' + eur(p.montant) + '</b></p><div class="btns"><button class="btn dang" data-act="v126-plein-suppr" data-id="' + p.id + '">Supprimer</button></div></div>';
    return '<div class="form v126-form-pl">' + '<div class="ligne2">' + champ({k: 'date', label: 'Date', type: 'date', val: x.date}) + champ({k: 'km', label: 'Compteur', type: 'km', val: x.km, max: 2000000}) + '</div>' +
      '<div class="ligne2">' + champ({k: 'quantite', label: v && v.energie === 'electrique' ? 'kWh' : 'Litres', type: 'nombre', val: '', max: 300}) + champ({k: 'montant', label: 'Montant', type: 'euros', val: '', max: 1000}) + '</div>' +
      '<div class="btns"><button class="btn prim" data-act="v126-plein-enr">Enregistrer</button></div></div>';
  }

  /* =========================================================== Réglages */
  if (window.CarnetV15 && CarnetV15.SPEC) CarnetV15.SPEC.push(
    ['documents', 'facture.delaiJours', 'Délai de paiement des factures (jours)', 'Date d’échéance proposée sur chaque facture ; 0 = paiement à réception.'],
    ['documents', 'facture.mention', 'Mention de TVA sur les factures et devis', 'Le plus souvent « art. 293 B » ; « art. 261-7-1° » si l’association est exonérée comme organisme sans but lucratif. En cas de doute, demandez au trésorier ou au centre des impôts.'],
    ['rappels', 'voiture.alerteJours', 'Prévenir … jours avant le contrôle technique, l’assurance ou l’entretien de la voiture', ''],
    ['rappels', 'voiture.alerteKm', 'Prévenir … km avant l’entretien de la voiture', '']);

  /* =========================================================== Actions */
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t || !t.id) return;
    if (t.id === 'v126-pq') { V.etat.pq = t.value; var pos = t.selectionStart; U.rendre(); var n = document.getElementById('v126-pq'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) { /* rien */ } } }
  }, true);
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.id) return;
    if (t.id === 'v126-pcat') { V.etat.pcat = t.value; U.rendre(); }
    else if (t.id === 'v126-ftype') { V.etat.fType = t.value; U.rendre(); }
    else if (t.id === 'v126-fetat') { V.etat.fEtat = t.value; U.rendre(); }
    else if (t.id === 'v126-veh') { V.etat.voiture = t.value; U.rendre(); }
  }, true);
  function chercherCommune(nom) {
    if (!ME || !ME.position) return Promise.reject(new Error('Dans l’application seulement'));
    return ME.position(nom).then(function (r) { if (!r.ok) throw new Error(r.erreur || 'Recherche impossible'); if (!r.communes.length) throw new Error('Commune introuvable'); return r.communes[0]; });
  }
  U.ajouterActions({
    'v126-excel': function (el) { excel(el.dataset.t); },
    'v126-lien': function (el) { ouvrirLien(el.dataset.u); },
    /* sauvegardes */
    'v126-dossier-choisir': function () { if (!DISQUE || !DISQUE.choisirDossierSauvegardes) return O.toast('Dans l’application seulement', 'warn'); DISQUE.choisirDossierSauvegardes(logiciel()).then(apresChangement).catch(function (e) { O.toast(e.message, 'bad'); }); },
    'v126-dossier-defaut': function () { if (!DISQUE) return; S.ui.confirmer('Revenir au dossier d’origine ? Les sauvegardes y seront déplacées.', function () { DISQUE.dossierSauvegardesDefaut(logiciel()).then(apresChangement).catch(function (e) { O.toast(e.message, 'bad'); }); }); },
    'v126-dossier-garder': function () { try { S.stock.ecrire('dossier-sauvegardes-demande', 'oui'); } catch (e) { /* rien */ } var b = document.getElementById('v126-bandeau-dossier'); if (b) b.remove(); O.toast('C’est noté : modifiable dans Réglages › Sauvegarde', 'ok'); },
    /* prestataires */
    'v126-prest': function (el) { var p = el.dataset.id ? C.parId(D().prestataires, el.dataset.id) : null; V.etat.prestOuvert = p ? p.id : ''; O.ouvrirDetail(p ? p.nom : 'Nouveau prestataire', formPrest(p)); },
    'v126-prest-enr': function (el) {
      var v = O.lireForm(document.querySelector('.v126-form-prest')); if (!v) return; var id = el.dataset.id, p = null;
      if (O.modifier(function (d) { p = id ? C.modifierPrestataire(d, id, v) : C.nouveauPrestataire(d, v, O.auj()); }, 'Fiche enregistrée')) O.ouvrirDetail(p.nom, formPrest(C.parId(D().prestataires, p.id)));
    },
    'v126-prest-suppr': function (el) { var id = el.dataset.id; S.ui.confirmer('Supprimer cette fiche ? Les dépenses déjà notées gardent son nom.', function () { if (O.modifier(function (d) { C.supprimerPrestataire(d, id); }, 'Fiche supprimée')) O.fermerDetail(true); }); },
    'v126-facture-recue': function (el) { var p = C.parId(D().prestataires, el.dataset.id); O.ouvrirDetail('Facture reçue — ' + p.nom, formFactureRecue(p)); },
    'v126-facture-recue-enr': function (el) {
      var v = O.lireForm(document.querySelector('.v126-form-recue')); if (!v) return; if (v.montant == null) return O.toast('Montant ?', 'warn');
      var id = el.dataset.id; v.prestataireId = id;
      if (O.modifier(function (d) { C.ajouterDepense(d, v); }, v.aPayer ? 'Facture notée : à payer' : 'Dépense enregistrée')) O.ouvrirDetail(C.parId(D().prestataires, id).nom, formPrest(C.parId(D().prestataires, id)));
    },
    'v126-payer': function (el) { var id = el.dataset.id, dansFiche = !!(el.closest && el.closest('#detail')); if (O.modifier(function (d) { C.payerDepense(d, id, O.auj()); }, 'Notée comme payée') && dansFiche && V.etat.prestOuvert) { var p = C.parId(D().prestataires, V.etat.prestOuvert); if (p) O.ouvrirDetail(p.nom, formPrest(p)); } },
    'v126-stage': function (el) { if (U.ouvrirStage) U.ouvrirStage(el.dataset.id); },
    'v126-rep-ajouter': function (el) { var s = document.getElementById('v126-rep-stage'); if (!s || !s.value) return O.toast('Choisissez dans le répertoire', 'warn'); var st = el.dataset.st, pid = s.value; O.modifier(function (d) { C.ajouterIntervenantRepertoire(d, st, pid); }, 'Intervenant ajouté avec son tarif'); },
    /* factures */
    'v126-piece': function (el) { ouvrirPiece(el.dataset.id, el.dataset.type); },
    'v126-piece-enr': function (el) {
      var z = document.querySelector('.v126-form-piece'), v = lirePiece(z); if (!v) return; var id = el.dataset.id, f = null;
      if (O.modifier(function (d) { if (id) f = C.modifierPiece(d, id, v); else { v.type = z.dataset.type; f = C.nouvellePiece(d, v, O.auj()); } }, 'Pièce enregistrée')) { ouvrirPiece(f.id); var c = C.contenuPiece(D(), f); if (c.alertes.length) O.toast(c.alertes[0], 'warn'); }
    },
    'v126-piece-pdf': function (el) {
      try { var f = C.parId(D().factures, el.dataset.id), r = pdfPiece(f); S.exports.telecharger((C.TYPES_PIECE[f.type] + ' ' + f.numero + ' ' + f.client.nom).replace(/[^\wÀ-ſ -]+/g, '') + '.pdf', r.doc.output('blob')); if (r.alertes.length) O.toast(r.alertes[0], 'warn'); } catch (e) { O.toast(e.message, 'bad'); }
    },
    'v126-piece-envoyer': function (el) {
      var d = D(), f = C.parId(d.factures, el.dataset.id); if (!f) return;
      ACT_PDF(f);
      var a = d.asso || {}, e = C.etatFacture(d, f), t = 'Bonjour,\n\nVous trouverez ci-joint ' + (f.type === 'devis' ? 'le devis ' : 'la facture ') + f.numero + ' du ' + dfr(f.date) + ' (' + eur(e.total) + ')' + (f.type === 'facture' ? ', à régler avant le ' + dfr(f.echeance) + (a.iban ? ' (IBAN : ' + a.iban + ')' : '') : ', valable jusqu’au ' + dfr(f.echeance)) + '.\n\nBien à vous,\n' + (a.responsable || '') + '\n' + (a.nom || '');
      O.modifier(function (dd) { C.noterEnvoiPiece(dd, f.id, 'mail', O.auj()); });
      O.toast('Le PDF est téléchargé : joignez-le au mail', 'info');
      envoyerTexte(f.client.mail, f.client.adherentId && C.parId(d.adherents, f.client.adherentId) && C.parId(d.adherents, f.client.adherentId).mail ? f.client.adherentId : '', C.TYPES_PIECE[f.type] + ' ' + f.numero + ' — ' + (a.nom || ''), t);
    },
    'v126-piece-envoyee': function (el) { var id = el.dataset.id; if (O.modifier(function (d) { C.noterEnvoiPiece(d, id, 'main', O.auj()); }, 'Remise notée')) ouvrirPiece(id); },
    'v126-piece-suppr': function (el) { var id = el.dataset.id; S.ui.confirmer('Supprimer ce devis ?', function () { if (O.modifier(function (d) { C.supprimerPiece(d, id); }, 'Devis supprimé')) O.fermerDetail(true); }); },
    'v126-devis-accepte': function (el) { var id = el.dataset.id, f = null; if (O.modifier(function (d) { f = C.devisVersFacture(d, id, O.auj()); }, 'Facture faite depuis le devis')) ouvrirPiece(f.id); },
    'v126-devis-refuse': function (el) { var id = el.dataset.id; if (O.modifier(function (d) { C.modifierPiece(d, id, {statut: 'refuse'}); }, 'Devis noté refusé')) ouvrirPiece(id); },
    'v126-annuler': function (el) { var id = el.dataset.id; S.ui.confirmer('Annuler cette facture ? Elle garde son numéro, marquée « annulée ».', function () { if (O.modifier(function (d) { C.annulerFacture(d, id, 'Annulée', O.auj()); }, 'Facture annulée')) ouvrirPiece(id); }); },
    'v126-dupliquer': function (el) {
      var f = C.parId(D().factures, el.dataset.id), n = null;
      if (O.modifier(function (d) { n = C.nouvellePiece(d, {type: f.type, date: O.auj(), client: f.client, lignes: f.lignes, objet: f.objet, note: f.note}, O.auj()); }, 'Copie faite : ' + C.TYPES_PIECE[f.type].toLowerCase() + ' nouvelle')) ouvrirPiece(n.id);
    },
    'v126-encaisser': function (el) { var id = el.dataset.id; if (O.modifier(function (d) { C.encaisserFacture(d, id, {date: zone('#v126-enc-date').value, montant: zone('#v126-enc-montant').value, mode: zone('#v126-enc-mode').value}); }, 'Paiement encaissé')) ouvrirPiece(id); },
    'v126-relancer': function (el) {
      var d = D(), f = C.parId(d.factures, el.dataset.id), m = C.relanceFacture(d, f, O.auj());
      if (!O.modifier(function (dd) { C.noterRelanceFacture(dd, f.id, O.auj()); }, 'Relance ' + m.niveau + ' notée')) return;
      envoyerTexte(f.client.mail, f.client.adherentId && C.parId(d.adherents, f.client.adherentId) && C.parId(d.adherents, f.client.adherentId).mail ? f.client.adherentId : '', m.sujet, m.texte);
    },
    /* voiture */
    'v126-vsous': function (el) { V.etat.vsous = el.dataset.s; U.rendre(); },
    'v126-vehicule': function (el) { var v = el.dataset.id ? C.parId(D().vehicules, el.dataset.id) : null; O.ouvrirDetail(v ? v.nom : 'Nouvelle voiture', formVehicule(v)); },
    'v126-vehicule-enr': function (el) {
      var v = O.lireForm(document.querySelector('.v126-form-veh')); if (!v) return; var id = el.dataset.id, x = null;
      if (O.modifier(function (d) { x = id ? C.modifierVehicule(d, id, v) : C.nouveauVehicule(d, v, O.auj()); }, 'Voiture enregistrée')) { V.etat.voiture = x.id; O.fermerDetail(true); U.rendre(); }
    },
    'v126-vehicule-suppr': function (el) { var id = el.dataset.id; S.ui.confirmer('Supprimer cette voiture, ses trajets, entretiens et pleins ?', function () { if (O.modifier(function (d) { C.supprimerVehicule(d, id); }, 'Voiture supprimée')) { V.etat.voiture = ''; O.fermerDetail(true); U.rendre(); } }); },
    'v126-trajet': function (el) { var t = el.dataset.id ? C.parId(D().trajets, el.dataset.id) : null; O.ouvrirDetail(t ? 'Trajet du ' + dfr(t.date) : 'Nouveau trajet', formTrajet(t)); },
    'v126-trajet-enr': function (el) { var v = O.lireForm(document.querySelector('.v126-form-traj')); if (!v) return; v.vehiculeId = el.dataset.v; var id = el.dataset.id; if (O.modifier(function (d) { if (id) C.modifierTrajet(d, id, v); else C.ajouterTrajet(d, v); }, 'Trajet enregistré')) O.fermerDetail(true); },
    'v126-trajet-suppr': function (el) { var id = el.dataset.id; if (O.modifier(function (d) { C.supprimerTrajet(d, id); }, 'Trajet supprimé')) O.fermerDetail(true); },
    'v126-prop-ajouter': function () {
      var d = D(), v = vehiculeCourant(), aj = O.auj(), prop = C.trajetsAProposer(d, v.id, debutPropositions(), aj, aj), choix = [], err = '';
      document.querySelectorAll('[data-v126-prop]').forEach(function (c) { if (!c.checked) return; var i = +c.dataset.v126Prop, p = prop[i]; if (!p) return; var k = C.nombre(document.querySelector('[data-v126-propkm="' + i + '"]').value, 2000); if (k == null || !(k > 0)) { err = 'Distance manquante pour le ' + dfr(p.date); return; } choix.push(Object.assign({}, p, {km: k})); });
      if (err) return O.toast(err, 'warn'); if (!choix.length) return O.toast('Cochez des trajets', 'warn');
      var r = null; if (O.modifier(function (dd) { r = C.ajouterTrajetsProposes(dd, v.id, choix); })) O.toast(r.ajoutes + ' trajet(s) ajouté(s)', 'ok');
    },
    'v126-ik': function () {
      var d = D(), v = vehiculeCourant(), ids = (d.trajets || []).filter(function (t) { return t.vehiculeId === v.id && !t.ikId && C.dansSaison(t.date, U.etat.saison); }).map(function (t) { return t.id; });
      var r = C.calculIK(d, v.id, ids);
      S.ui.confirmer('Indemnités pour ' + String(r.km).replace('.', ',') + ' km avec ' + v.nom + ' (' + v.cv + ' CV) : ' + eur(r.montant) + r.detail.map(function (x) { return ' — ' + x.annee + ' : ' + String(x.km).replace('.', ',') + ' km' + (x.deja ? ' (après ' + String(x.deja).replace('.', ',') + ' km déjà indemnisés)' : ''); }).join('') + '. Créer la dépense (à verser) ?', function () {
        var res = null; if (O.modifier(function (dd) { res = C.enregistrerIK(dd, v.id, ids, O.auj()); }, 'Indemnités enregistrées : ' + eur(r.montant))) { try { S.exports.telecharger('Etat de frais kilometriques ' + O.auj() + '.pdf', pdfEtatFrais(res.depense).output('blob')); } catch (e) { /* PDF facultatif */ } }
      });
    },
    'v126-etat-frais': function (el) { try { var x = C.parId(D().depenses, el.dataset.id); S.exports.telecharger('Etat de frais kilometriques ' + x.date + '.pdf', pdfEtatFrais(x).output('blob')); } catch (e) { O.toast(e.message, 'bad'); } },
    'v126-entretien': function (el) { var e = el.dataset.id ? C.parId(D().entretiens, el.dataset.id) : null; O.ouvrirDetail(e ? 'Entretien' : 'Nouvel entretien', formEntretien(e)); },
    'v126-entretien-enr': function () {
      var v = O.lireForm(document.querySelector('.v126-form-ent')); if (!v) return; v.vehiculeId = V.etat.voiture;
      var s = C.suggestionProchain(v.type, v.date, v.km), propose = false;
      if (!v.prochaineDate && s.date) { v.prochaineDate = s.date; propose = true; }
      if (v.prochainKm == null && s.km) { v.prochainKm = s.km; propose = true; }
      if (O.modifier(function (d) { C.ajouterEntretien(d, v); }, 'Entretien noté' + (propose ? ' (prochain proposé, modifiable)' : ''))) O.fermerDetail(true);
    },
    'v126-entretien-suppr': function (el) { var id = el.dataset.id; if (O.modifier(function (d) { C.supprimerEntretien(d, id); }, 'Entretien supprimé')) O.fermerDetail(true); },
    'v126-plein': function (el) { var p = el.dataset.id ? C.parId(D().pleins, el.dataset.id) : null; O.ouvrirDetail(p ? 'Plein' : 'Nouveau plein', formPlein(p)); },
    'v126-plein-enr': function () { var v = O.lireForm(document.querySelector('.v126-form-pl')); if (!v) return; v.vehiculeId = V.etat.voiture; if (O.modifier(function (d) { C.ajouterPlein(d, v); }, 'Plein noté')) O.fermerDetail(true); },
    'v126-plein-suppr': function (el) { var id = el.dataset.id; if (O.modifier(function (d) { C.supprimerPlein(d, id); }, 'Plein supprimé')) O.fermerDetail(true); },
    'v126-dom-chercher': function () {
      var n = zone('#v126-dom').value, sp = zone('#v126-dom-pos'); sp.textContent = 'Recherche…';
      chercherCommune(n).then(function (c) { if (O.modifier(function (d) { C.reglerDomicile(d, {commune: c.nom, lat: c.lat, lon: c.lon}); }, 'Départ : ' + c.nom)) U.rendre(); }).catch(function (e) { sp.textContent = e.message; });
    },
    'v126-lieu-estimer': function (el) {
      var id = el.dataset.id, d = D(), dom = d.trajetsConfig || {}, n = document.querySelector('[data-v126-lcom="' + id + '"]').value;
      if (dom.lat == null) return O.toast('Cherchez d’abord la commune de départ', 'warn');
      chercherCommune(n).then(function (c) {
        var k = C.distanceEstimee(dom.lat, dom.lon, c.lat, c.lon);
        O.modifier(function (dd) { var l = C.parId(dd.lieux, id); l.commune = c.nom; l.lat = c.lat; l.lon = c.lon; });
        var i = document.querySelector('[data-v126-lkm="' + id + '"]'); if (i) i.value = String(k).replace('.', ',');
        O.toast('⚠️ Estimation : ' + String(k).replace('.', ',') + ' km (vérifiez, puis « Enregistrer »)', 'info');
      }).catch(function (e) { O.toast(e.message, 'bad'); });
    },
    'v126-lieux-enr': function () {
      var err = ''; var vals = {};
      document.querySelectorAll('[data-v126-lkm]').forEach(function (i) { var t = i.value.trim(); if (!t) { vals[i.dataset.v126Lkm] = 0; return; } var k = C.nombre(t, 1000); if (k == null) err = 'Distance impossible : ' + t; else vals[i.dataset.v126Lkm] = k; });
      if (err) return O.toast(err, 'warn');
      O.modifier(function (d) { Object.keys(vals).forEach(function (id) { C.reglerKmLieu(d, id, vals[id]); }); }, 'Distances enregistrées');
    }
  });
  function ACT_PDF(f) { try { var r = pdfPiece(f); S.exports.telecharger((C.TYPES_PIECE[f.type] + ' ' + f.numero + ' ' + f.client.nom).replace(/[^\wÀ-ſ -]+/g, '') + '.pdf', r.doc.output('blob')); } catch (e) { O.toast(e.message, 'bad'); } }
  V.pdfPiece = pdfPiece; V.pdfEtatFrais = pdfEtatFrais;
})();
