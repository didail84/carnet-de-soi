/*
 * Un chemin vers Soi — Bibliothèque : fiches à imprimer (PDF) et documents PDF de l'association
 * ------------------------------------------------------------------
 * Fiches : celles de départ (fiches.js) + celles écrites ou modifiées par Sarah (D.fiches).
 * Une fiche modifiée garde « remplace » = identifiant de la fiche de départ, qui est alors masquée.
 * Documents : les PDF importés vont dans la médiathèque (IndexedDB), D.documents garde la liste.
 */
(function () {
  'use strict';
  var U = window.CarnetUI; if (!U) return;
  var O = U.outils, esc = O.esc, champ = O.champ, options = O.options;
  var D = function () { return U.donnees(); };
  var CATS = window.CDS_CATEGORIES_FICHES || {};
  var choisies = {};
  var filtre = {q: '', cat: '', lq: '', lcat: '', lgratuit: '', rcat: '', fav: '', dq: '', dcat: '', dfav: ''};
  function pictos(f, t) { return window.PICTOS && f.poses && f.poses.length ? '<div class="pictos">' + f.poses.slice(0, 6).map(function (k) { return PICTOS.svg(k, t || 56); }).join('') + '</div>' : ''; }
  function ouvrirLien(u) { if (!u) return; if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(u); else window.open(u, '_blank', 'noopener'); }

  function toutesLesFiches() {
    var perso = D().fiches || [], masquees = {};
    perso.forEach(function (f) { if (f.remplace) masquees[f.remplace] = true; });
    var RET = window.CDS_CATEGORIES_RETIREES || {};
    return (window.CDS_FICHES || []).filter(function (f) { return !masquees[f.id]; }).concat(perso.map(function (f) { var g = Object.assign({perso: true}, f); if (RET[g.cat]) g.cat = RET[g.cat]; return g; }));
  }
  function fiche(id) { var l = toutesLesFiches(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }

  /* ================== Écrans ================== */
  function vue(s) { return s === 'documents' ? vueDocuments() : s === 'livres' ? vueLivres() : s === 'ressources' ? vueRessources() : vueFiches(); }
  function vueFiches() {
    var q = filtre.q.toLowerCase();
    var l = CDS.filtrerFiches ? CDS.filtrerFiches(D(), toutesLesFiches(), {cat: filtre.cat, fav: filtre.fav, q: filtre.q}) : toutesLesFiches().filter(function (f) {
      if (filtre.cat && f.cat !== filtre.cat) return false;
      if (q && (f.titre + ' ' + f.intro + ' ' + (f.public || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var n = Object.keys(choisies).filter(function (k) { return choisies[k] && fiche(k); }).length;
    return '<div class="outils-liste"><input type="search" id="q-fiches" placeholder="Rechercher une fiche…" value="' + esc(filtre.q) + '" data-bib="q">' +
      '<select data-bib="cat"><option value="">Toutes les catégories</option>' + options(CATS, filtre.cat) + '</select>' + (CDS.estFavori ? '<select data-bib="fav" aria-label="Favorites"><option value="">Toutes</option><option value="1"' + (filtre.fav ? ' selected' : '') + '>★ Favorites</option></select>' : '') + '<span class="compte">' + l.length + ' fiche(s)' + (n ? ' · ' + n + ' cochée(s)' : '') + '</span><span class="esp"></span>' +
      '<button class="btn" data-act="bib-livret"' + (n ? '' : ' disabled') + '>📘 Livret PDF des fiches cochées</button><button class="btn" data-act="bib-livret" data-tout="1">Tout en un livret</button><button class="btn prim" data-act="bib-nouvelle">+ Ma fiche</button></div>' +
      '<p class="compte" style="margin-top:-4px">Fiches de départ rédigées pour l’association : relisez-les avant de les distribuer, et modifiez-les à votre façon (votre version remplace celle de départ).</p>' +
      (l.length ? '<div class="fiches">' + l.map(function (f) {
        return '<div class="mini fiche-carte" data-act="bib-lire" data-id="' + f.id + '">' + (f.poses && window.PICTOS ? '<span class="fiche-picto">' + PICTOS.svg(f.poses[0], 38) + '</span>' : '') + '<input type="checkbox" class="coche-fiche" data-act="bib-cocher" data-id="' + f.id + '"' + (choisies[f.id] ? ' checked' : '') + ' title="Ajouter au livret" aria-label="Ajouter au livret"><span class="fiche-cat">' + esc(CATS[f.cat] || f.cat) + (f.perso ? (f.blocs ? ' · créée ici' : ' · ma version') : '') + '</span><b>' + (CDS.estFavori && CDS.estFavori(D(), f.id) ? '<span class="bib-etoile" title="Favorite">★</span> ' : '') + esc(f.titre) + '</b><small class="compte">' + esc([f.public, f.duree].filter(Boolean).join(' · ')) + '</small><p class="compte" style="margin:8px 0 0">' + esc((f.intro || '').slice(0, 130)) + ((f.intro || '').length > 130 ? '…' : '') + '</p></div>';
      }).join('') + '</div>' : '<div class="carte vide"><p>Aucune fiche ne correspond.</p></div>');
  }
  function lecture(f) {
    if (f.blocs && window.CarnetV121) return CarnetV121.apercuHTML(f);
    return '<div class="lecture"><span class="fiche-cat">' + esc(CATS[f.cat] || f.cat) + '</span><p class="compte">' + esc([f.public ? 'Pour : ' + f.public : '', f.duree].filter(Boolean).join(' · ')) + '</p>' + pictos(f, 64) + '<p>' + esc(f.intro) + '</p>' +
      (f.sections || []).map(function (s) { var t = s.o ? 'ol' : 'ul'; return '<h3>' + esc(s.t) + '</h3><' + t + '>' + (s.l || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</' + t + '>'; }).join('') +
      (f.source ? '<p class="compte" style="margin-top:10px">Source : ' + esc(f.source) + '</p>' : '') + '<div class="confid" style="margin-top:14px">⚠ ' + esc(window.CDS_PRECAUTION) + '</div></div>';
  }
  function ouvrirFiche(id) {
    var f = fiche(id); if (!f) return;
    O.ouvrirDetail(f.titre, '<div class="btns" style="margin-bottom:12px"><button class="btn prim" data-act="bib-pdf" data-id="' + f.id + '">📄 PDF de la fiche</button>' + (f.blocs && window.CarnetV121 ? '<button class="btn" data-act="bib-createur" data-id="' + f.id + '">Modifier dans le créateur</button>' : '<button class="btn" data-act="bib-modifier" data-id="' + f.id + '">' + (f.perso ? 'Modifier' : 'Faire ma version') + '</button>' + (window.CarnetV121 ? '<button class="btn" data-act="v121-transformer" data-id="' + f.id + '">Faire ma version en blocs</button>' : '')) +
      (window.CarnetV121 ? '<button class="btn" data-act="v121-envoyer-fiche" data-id="' + f.id + '">✉ Envoyer</button><button class="btn" data-act="v121-fav-fiche" data-id="' + f.id + '">' + (CDS.estFavori(D(), f.id) ? '★ Favorite' : '☆ Favorite') + '</button>' : '') +
      '<button class="btn" data-act="bib-copier" data-id="' + f.id + '">Copier le texte</button>' + (f.perso ? '<button class="btn dang" data-act="bib-suppr" data-id="' + f.id + '">' + (f.remplace ? 'Revenir à la fiche de départ' : 'Supprimer') + '</button>' : '') + '</div>' + lecture(f));
  }
  function texteFiche(f) {
    return f.titre + '\n' + [f.public ? 'Pour : ' + f.public : '', f.duree].filter(Boolean).join(' · ') + '\n\n' + f.intro + '\n\n' +
      (f.sections || []).map(function (s) { return s.t + '\n' + (s.l || []).map(function (x, i) { return (s.o ? (i + 1) + '. ' : '• ') + x; }).join('\n'); }).join('\n\n') + (f.source ? '\n\nSource : ' + f.source : '') + '\n\n' + window.CDS_PRECAUTION;
  }
  /* Sections <-> texte simple : « ## Titre » puis une ligne par point ; « 1. » pour une liste numérotée */
  function sectionsVersTexte(sec) { return (sec || []).map(function (s) { return '## ' + s.t + '\n' + (s.l || []).map(function (x, i) { return (s.o ? (i + 1) + '. ' : '- ') + x; }).join('\n'); }).join('\n\n'); }
  function texteVersSections(t) {
    var r = [], cur = null;
    String(t || '').split('\n').forEach(function (l) {
      l = l.trim(); if (!l) return;
      if (/^#+\s*/.test(l)) { cur = {t: l.replace(/^#+\s*/, ''), l: [], o: false}; r.push(cur); return; }
      if (!cur) { cur = {t: 'À retenir', l: [], o: false}; r.push(cur); }
      if (/^\d+[.)]\s+/.test(l)) cur.o = true;
      cur.l.push(l.replace(/^(\d+[.)]|[-•*])\s+/, ''));
    });
    return r;
  }
  function formFiche(f) {
    f = f || {cat: 'yoga', sections: [{t: 'Pas à pas', o: true, l: ['Première étape', 'Deuxième étape']}]};
    return '<div class="form">' + champ({k: 'titre', label: 'Titre', val: f.titre, req: true}) + '<div class="ligne3">' + champ({k: 'cat', label: 'Catégorie', type: 'select', options: options(CATS, f.cat)}) + champ({k: 'public', label: 'Pour qui', val: f.public}) + champ({k: 'duree', label: 'Durée', val: f.duree}) + '</div>' +
      champ({k: 'intro', label: 'Présentation', type: 'textarea', val: f.intro}) + champ({k: 'corps', label: 'Contenu', type: 'textarea', val: sectionsVersTexte(f.sections), aide: '« ## Titre » pour une partie, puis un point par ligne (« 1. » pour numéroter, « - » pour une puce).'}) +
      '<div class="btns"><button class="btn prim" data-act="bib-enregistrer" data-id="' + esc(f.id || '') + '" data-remplace="' + esc(f.perso ? (f.remplace || '') : (f.id || '')) + '" data-perso="' + (f.perso ? 1 : 0) + '">Enregistrer</button></div></div>';
  }

  /* ================== PDF (jsPDF, A4) ================== */
  var ACC = [74, 124, 111], TXT = [36, 48, 45];
  function nouveauPDF() { return new window.jspdf.jsPDF({unit: 'mm', format: 'a4'}); }
  function enTete(doc, titrePage) {
    doc.setFillColor.apply(doc, ACC); doc.rect(0, 0, 210, 14, 'F');
    var lx = window.CarnetV132 ? CarnetV132.logoBandeau(doc, 6, 1.5, 11) : 0;
    doc.setTextColor(255); doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    doc.text(D().asso.nom || 'Un chemin vers Soi', lx ? 6 + lx + 4 : 15, 9); doc.text(titrePage || '', 195, 9, {align: 'right'});
  }
  function piedsDePage(doc) {
    var n = doc.getNumberOfPages();
    for (var i = 1; i <= n; i++) {
      doc.setPage(i); doc.setFontSize(8); doc.setTextColor(140);
      doc.text((D().asso.site || '').replace(/^https?:\/\//, '').replace(/\/$/, '') + (D().asso.tel ? ' · ' + D().asso.tel : ''), 15, 290);
      doc.text(i + ' / ' + n, 195, 290, {align: 'right'});
    }
  }
  function ecrireFiche(doc, f) {
    if (f.blocs && window.CarnetV121) return CarnetV121.ecrirePDF(doc, f);
    enTete(doc, CATS[f.cat] || '');
    var y = 30, M = 18, L = 210 - 2 * M;
    function place(h) { if (y + h > 278) { doc.addPage(); enTete(doc, (CATS[f.cat] || '') + ' — suite'); y = 26; } }
    doc.setTextColor.apply(doc, TXT); doc.setFont('times', 'bold'); doc.setFontSize(22);
    doc.splitTextToSize(f.titre, L).forEach(function (l) { place(10); doc.text(l, M, y); y += 9; });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(110);
    var meta = [f.public ? 'Pour : ' + f.public : '', f.duree].filter(Boolean).join('   ·   ');
    if (meta) { doc.text(meta, M, y); y += 7; }
    doc.setDrawColor.apply(doc, ACC); doc.setLineWidth(0.6); doc.line(M, y, M + 30, y); y += 5;
    if (window.PICTOS && f.poses && f.poses.length) { var tp = 22; f.poses.slice(0, 6).forEach(function (k, i) { PICTOS.pdf(doc, k, M + i * (tp + 6), y, tp, ACC); }); y += tp + 5; }
    y += 2;
    doc.setFontSize(11); doc.setTextColor.apply(doc, TXT);
    doc.splitTextToSize(f.intro || '', L).forEach(function (l) { place(6); doc.text(l, M, y); y += 5.6; }); y += 4;
    (f.sections || []).forEach(function (s) {
      place(14); doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor.apply(doc, ACC); doc.text(s.t, M, y); y += 7;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor.apply(doc, TXT);
      (s.l || []).forEach(function (x, i) {
        var puce = s.o ? (i + 1) + '.' : '•', lignes = doc.splitTextToSize(x, L - 8);
        place(5.4 * lignes.length + 1.5);
        doc.text(puce, M + 1, y);
        lignes.forEach(function (l, k) { doc.text(l, M + 8, y + k * 5.2); });
        y += 5.2 * lignes.length + 1.8;
      });
      y += 3;
    });
    if (f.source) { var so = doc.splitTextToSize('Source : ' + f.source, L); place(so.length * 4.4 + 3); doc.setFont('helvetica', 'italic'); doc.setFontSize(8.8); doc.setTextColor(110); so.forEach(function (l) { doc.text(l, M, y); y += 4.4; }); y += 3; doc.setFont('helvetica', 'normal'); }
    var pr = doc.splitTextToSize(window.CDS_PRECAUTION, L - 10);
    place(pr.length * 4.6 + 10);
    doc.setFillColor(246, 244, 239); doc.setDrawColor(227, 224, 216); doc.roundedRect(M, y, L, pr.length * 4.6 + 7, 2, 2, 'FD');
    doc.setFontSize(9); doc.setTextColor(95); pr.forEach(function (l, k) { doc.text(l, M + 5, y + 6 + k * 4.6); });
  }
  function telecharger(nom, doc) { if (window.Socle) Socle.exports.telecharger(nom, doc.output('blob')); O.toast('PDF prêt : ' + nom, 'ok'); }
  function nomSur(t) { return String(t || 'fiche').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9 _-]+/g, ' ').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 60); }
  function pdfFiche(f) {
    if (f.blocs && window.CarnetV121) return CarnetV121.pdf(f);
    if (!O.horsCadre()) return; if (!window.jspdf) return O.toast('Module PDF absent', 'bad');
    var doc = nouveauPDF(); ecrireFiche(doc, f); piedsDePage(doc); telecharger('fiche-' + nomSur(f.titre) + '.pdf', doc);
  }
  function docFiche(f) { if (!window.jspdf) return null; var doc = nouveauPDF(); ecrireFiche(doc, f); piedsDePage(doc); return doc; }
  /* Le numéro de page du sommaire suppose une page par fiche : on le vérifie en préparant le livret */
  function livretAvecPages(liste, titre) {
    if (!window.jspdf || !liste.length) return pdfLivretPages(liste, titre, []);
    var probe = nouveauPDF(), pages = [], p = 2;
    liste.forEach(function (f) { var avant = probe.getNumberOfPages(); ecrireFiche(probe, f); pages.push(p); p += probe.getNumberOfPages() - avant + 1; probe.addPage(); });
    pdfLivretPages(liste, titre, pages);
  }
  function pdfLivretPages(liste, titre, pages) {
    if (!O.horsCadre()) return;
    if (!window.jspdf) return O.toast('Module PDF absent', 'bad');
    if (!liste.length) return O.toast('Cochez au moins une fiche', 'warn');
    var doc = nouveauPDF(), a = D().asso;
    doc.setFillColor.apply(doc, ACC); doc.rect(0, 0, 210, 100, 'F');
    doc.setTextColor(255); doc.setFont('times', 'bold'); doc.setFontSize(32); doc.text(titre, 105, 52, {align: 'center'});
    doc.setFont('helvetica', 'normal'); doc.setFontSize(13); doc.text(a.nom || '', 105, 66, {align: 'center'});
    doc.setFontSize(10); doc.text([a.responsable, a.sousTitre].filter(Boolean).join(' — '), 105, 75, {align: 'center'});
    doc.setTextColor.apply(doc, TXT); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text('Sommaire', 25, 116);
    var y = 125, cat = '';
    liste.forEach(function (f, i) {
      if (y > 278) return;
      if (f.cat !== cat) { cat = f.cat; doc.setTextColor.apply(doc, ACC); doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text(CATS[cat] || cat, 25, y); y += 6.5; }
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor.apply(doc, TXT);
      doc.text('·  ' + f.titre, 30, y); doc.text(String(pages[i]), 185, y, {align: 'right'}); y += 5.4;
    });
    doc.setFontSize(8.5); doc.setTextColor(120); doc.text('Livret composé le ' + CDS.dateFR(O.auj()) + ' avec Un chemin vers Soi.', 25, 284);
    liste.forEach(function (f) { doc.addPage(); ecrireFiche(doc, f); });
    piedsDePage(doc);
    telecharger('livret-' + nomSur(titre) + '.pdf', doc);
  }


  /* ================== Livres ================== */
  var CATL = window.CDS_CATEGORIES_LIVRES || {};
  function tousLesLivres() { return (window.CDS_LIVRES || []).concat((D().livres || []).map(function (l) { return Object.assign({perso: true}, l); })); }
  function livre(id) { var l = tousLesLivres(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function suivi() { var d = D(); if (!d.suiviLivres) d.suiviLivres = {}; return d.suiviLivres; }
  var SUIVI = {alire: 'À lire', lu: 'Lu', possede: 'Dans ma bibliothèque'};
  function couvertureHTML(l, grand) {
    var li = window.CDS_LIENS_LIVRE(l), initiales = esc(String(l.titre || '?').replace(/^(Le|La|Les|L’|The|A)\s*/i, '').slice(0, 1).toUpperCase());
    var repli = '<div class="couv-repli"><span>' + initiales + '</span><small>' + esc(l.titre) + '</small></div>';
    if (!li.couverture || O.cadre()) return '<div class="couv' + (grand ? ' grand' : '') + '">' + repli + '</div>';
    return '<div class="couv' + (grand ? ' grand' : '') + '"><img loading="lazy" alt="Couverture : ' + esc(l.titre) + '" src="' + esc(li.couverture) + '" onerror="this.remove()">' + repli + '</div>';
  }
  function vueLivres() {
    var q = filtre.lq.toLowerCase(), su = suivi();
    var l = tousLesLivres().filter(function (x) {
      if (filtre.lcat && x.cat !== filtre.lcat) return false;
      if (filtre.lgratuit === 'gratuit' && !x.gratuit) return false;
      if (filtre.lgratuit === 'fr' && x.langue !== 'fr') return false;
      if (SUIVI[filtre.lgratuit] && su[x.id] !== filtre.lgratuit) return false;
      if (q && (x.titre + ' ' + x.auteur + ' ' + (x.resume || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    return '<div class="outils-liste"><input type="search" placeholder="Titre, auteur, sujet…" value="' + esc(filtre.lq) + '" data-bib="lq">' +
      '<select data-bib="lcat"><option value="">Tous les sujets</option>' + options(CATL, filtre.lcat) + '</select>' +
      '<select data-bib="lgratuit"><option value="">Tous les livres</option>' + options({gratuit: 'Gratuits à lire en ligne', fr: 'En français', alire: 'Ma liste « à lire »', lu: 'Déjà lus', possede: 'Dans ma bibliothèque'}, filtre.lgratuit) + '</select>' +
      '<span class="compte">' + l.length + ' livre(s)</span><span class="esp"></span><button class="btn prim" data-act="bib-livre-nouveau">+ Ajouter un livre</button></div>' +
      '<p class="compte" style="margin-top:-4px">Cliquez sur un livre : couverture et résumé (Open Library), aperçu (Google Livres) ou lecture gratuite quand le livre est dans le domaine public. Les couvertures s’affichent quand l’ordinateur est connecté à Internet.</p>' +
      (l.length ? '<div class="livres">' + l.map(function (x) {
        return '<div class="mini livre-carte" data-act="bib-livre" data-id="' + esc(x.id) + '">' + couvertureHTML(x) + '<b>' + esc(x.titre) + '</b><small class="compte">' + esc(x.auteur || '') + (x.annee ? ' · ' + x.annee : '') + '</small><div class="btns" style="margin-top:6px">' +
          (x.gratuit ? O.tag('Gratuit', 'ok') : '') + (x.langue === 'en' ? O.tag('Anglais', 'neutre') : '') + (su[x.id] ? O.tag(SUIVI[su[x.id]], 'info') : '') + (x.perso ? O.tag('Ajouté', 'neutre') : '') + '</div></div>';
      }).join('') + '</div>' : '<div class="carte vide"><p>Aucun livre ne correspond.</p></div>');
  }
  function ficheLivre(id) {
    var x = livre(id); if (!x) return '';
    var li = window.CDS_LIENS_LIVRE(x), su = suivi();
    return '<div class="livre-detail">' + couvertureHTML(x, true) + '<div><p class="compte">' + esc([x.auteur, x.editeur, x.annee, x.langue === 'en' ? 'en anglais' : ''].filter(Boolean).join(' · ')) + '</p>' +
      (x.isbn ? '<p class="compte">ISBN ' + esc(x.isbn) + '</p>' : '') + '<p>' + esc(x.resume || '') + '</p>' + (x.notes ? '<p><i>' + esc(x.notes) + '</i></p>' : '') + '</div></div>' +
      '<div class="grille" style="margin-top:12px">' + (li.lire ? '<button class="btn prim" data-act="bib-lien" data-u="' + esc(li.lire) + '">📖 Lire gratuitement en ligne</button>' : '') +
      (li.fiche ? '<button class="btn" data-act="bib-lien" data-u="' + esc(li.fiche) + '">Couverture et résumé (Open Library)</button>' : '') +
      (li.google ? '<button class="btn" data-act="bib-lien" data-u="' + esc(li.google) + '">Aperçu sur Google Livres</button>' : '') + '</div>' +
      '<div class="section-titre">Pour moi</div><div class="btns">' + Object.keys(SUIVI).map(function (k) { return '<button class="btn petit' + (su[x.id] === k ? ' prim' : '') + '" data-act="bib-livre-suivi" data-id="' + esc(x.id) + '" data-s="' + k + '">' + SUIVI[k] + '</button>'; }).join('') +
      (su[x.id] ? '<button class="btn petit" data-act="bib-livre-suivi" data-id="' + esc(x.id) + '" data-s="">Retirer</button>' : '') + '</div>' +
      (x.perso ? '<div class="btns" style="margin-top:12px"><button class="btn" data-act="bib-livre-modifier" data-id="' + esc(x.id) + '">Modifier</button><button class="btn dang" data-act="bib-livre-suppr" data-id="' + esc(x.id) + '">Supprimer</button></div>' : '') +
      (x.gratuit ? '<p class="compte" style="margin-top:12px">Texte ancien du domaine public : il reflète les idées de son époque.</p>' : '<p class="compte" style="margin-top:12px">Livre protégé par le droit d’auteur : les liens mènent à sa notice, l’aperçu dépend de l’éditeur.</p>');
  }
  function formLivre(x) {
    x = x || {cat: 'yoga', langue: 'fr'};
    return '<div class="form">' + champ({k: 'titre', label: 'Titre', val: x.titre, req: true}) + '<div class="ligne2">' + champ({k: 'auteur', label: 'Auteur', val: x.auteur}) + champ({k: 'isbn', label: 'ISBN (au dos du livre)', val: x.isbn, ph: '978…'}) + '</div>' +
      '<div class="ligne3">' + champ({k: 'cat', label: 'Sujet', type: 'select', options: options(CATL, x.cat)}) + champ({k: 'editeur', label: 'Éditeur', val: x.editeur}) + champ({k: 'annee', label: 'Année', val: x.annee}) + '</div>' +
      champ({k: 'lire', label: 'Lien pour le lire (s’il est gratuit)', val: x.lire, ph: 'https://…'}) + champ({k: 'resume', label: 'Résumé', type: 'textarea', val: x.resume}) + champ({k: 'notes', label: 'Mes notes', type: 'textarea', val: x.notes}) +
      '<button class="btn prim" data-act="bib-livre-enr" data-id="' + esc(x.id || '') + '">Enregistrer</button></div>';
  }

  /* ================== Ressources gratuites ================== */
  function vueRessources() {
    var CR = window.CDS_CATEGORIES_RESSOURCES || {}, l = (window.CDS_RESSOURCES || []).filter(function (r) { return !filtre.rcat || r.cat === filtre.rcat; });
    return '<div class="outils-liste"><select data-bib="rcat"><option value="">Tous les sujets</option>' + options(CR, filtre.rcat) + '</select><span class="compte">' + l.length + ' ressource(s) gratuite(s)</span></div>' +
      '<div class="alerte info" style="margin-bottom:12px"><span>Ces fiches appartiennent à leurs auteurs. Pour les garder : ouvrez-les, enregistrez le PDF, puis <b>Mes documents PDF › Ajouter des PDF</b>. Pour les photocopier et les distribuer aux adhérents, demandez d’abord l’accord de l’organisme.</span></div>' +
      Object.keys(CR).filter(function (c) { return l.some(function (r) { return r.cat === c; }); }).map(function (c) {
        return '<div class="section-titre">' + esc(CR[c]) + '</div><ul class="liste-simple ressources">' + l.filter(function (r) { return r.cat === c; }).map(function (r) {
          return '<li><span><b>' + esc(r.titre) + '</b> ' + O.tag(r.type, 'neutre') + '<br><small class="compte">' + esc(r.source) + ' — ' + esc(r.note) + '</small></span><span><button class="btn petit" data-act="bib-lien" data-u="' + esc(r.url) + '">Ouvrir</button></span></li>';
        }).join('') + '</ul>';
      }).join('');
  }

  /* ================== Mes documents PDF ================== */
  function vueDocuments() {
    var brut = CDS.filtrerDocuments ? CDS.filtrerDocuments(D(), {q: filtre.dq, cat: filtre.dcat, fav: filtre.dfav}) : (D().documents || []);
    var l = brut.map(function (x) { var ex = filtre.dq && CDS.chercherTexte ? CDS.chercherTexte([x.titre, x.notes, x.texte].join(' '), filtre.dq).extrait : ''; return Object.assign({}, x, {catL: CATS[x.cat] || 'Autre', ko: Math.round((x.taille || 0) / 1024), orig: x.source ? (x.source.site || 'Internet') : 'Mon ordinateur', extrait: ex, fav: CDS.estFavori && CDS.estFavori(D(), x.id)}); });
    return '<div class="outils-liste"><input type="search" id="q-docs" placeholder="Chercher dans les documents (titre et texte)…" value="' + esc(filtre.dq) + '" data-bib="dq"><select data-bib="dcat"><option value="">Toutes les catégories</option>' + options(CATS, filtre.dcat) + '</select><select data-bib="dfav" aria-label="Favoris"><option value="">Tous</option><option value="1"' + (filtre.dfav ? ' selected' : '') + '>★ Favoris</option></select><span class="compte">' + l.length + ' document(s)</span></div><div class="outils-liste"><span class="compte">Rangez ici vos propres documents : programmes de stage, fiches reçues en formation, statuts, attestation d’assurance… Ils restent sur cet ordinateur.</span><span class="esp"></span>' +
      '<label class="btn prim">+ Ajouter des PDF<input type="file" id="bib-import" accept="application/pdf,.pdf" multiple hidden></label></div>' +
      O.tableau('docs', [{k: 'titre', titre: 'Document', html: function (x) { return (x.fav ? '<span class="bib-etoile">★</span> ' : '') + esc(x.titre) + ((x.mots || []).length ? ' <small class="compte">' + esc(x.mots.join(', ')) + '</small>' : '') + (x.extrait ? '<br><small class="compte">' + esc(x.extrait) + '</small>' : ''); }}, {k: 'catL', titre: 'Catégorie'}, {k: 'orig', titre: 'Origine', html: function (x) { return x.source ? esc(x.orig) + ' ' + O.tag(x.source.libre ? 'libre' : 'personnel', x.source.libre ? 'ok' : 'info') : esc(x.orig); }}, {k: 'ko', titre: 'Taille', num: true, html: function (x) { return x.ko > 1024 ? (x.ko / 1024).toFixed(1).replace('.', ',') + ' Mo' : x.ko + ' Ko'; }}, {k: 'ajoute', titre: 'Ajouté le', html: function (x) { return CDS.dateFR((x.ajoute || '').slice(0, 10)); }}],
        l, {act: 'bib-doc', triDefaut: 'ajoute', triDesc: true, vide: 'Aucun document. Ajoutez vos PDF : ils seront rangés par catégorie et consultables ici.', videIco: '📚'}) +
      '<div class="carte" style="margin-top:16px"><h3>Sauvegarde des documents et des photos</h3><p class="compte">Les PDF et les photos des flyers sont gardés à part des autres données. Pensez à les sauvegarder sur une clé USB de temps en temps.</p><div class="btns"><button class="btn" data-act="bib-media-exporter">Sauvegarder documents et photos</button><label class="btn">Restaurer<input type="file" id="bib-media-import" accept=".json,application/json" hidden></label></div></div>';
  }
  function ouvrirDocument(id) {
    var x = CDS.parId(D().documents, id); if (!x) return;
    MEDIA.lire(id).then(function (r) {
      var url = r ? URL.createObjectURL(r.blob) : '';
      var dr = CDS.droitsDistribution ? CDS.droitsDistribution(x) : {ok: true};
      O.ouvrirDetail(x.titre, (x.source ? '<p class="compte">' + (x.type === 'page' ? 'Page' : 'PDF') + ' récupéré le ' + esc(CDS.dateFR(x.source.date)) + ' — <a href="#" data-act="bib-lien" data-u="' + esc(x.source.url) + '">' + esc(x.source.site || x.source.url) + '</a>' + (x.source.auteur ? ' · ' + esc(x.source.auteur) : '') + ' ' + O.tag(x.source.libre ? 'licence libre' : 'usage personnel', x.source.libre ? 'ok' : 'info') + '</p>' : '') + '<div class="btns" style="margin-bottom:10px"><button class="btn" data-act="bib-doc-copie" data-id="' + id + '">Enregistrer une copie</button>' + (window.CarnetV121 ? '<button class="btn" data-act="v121-fav-fiche" data-id="' + id + '">' + (CDS.estFavori(D(), id) ? '★ Favori' : '☆ Favori') + '</button>' + (dr.ok ? '<button class="btn" data-act="v121-envoyer-doc" data-id="' + id + '">✉ Envoyer</button>' : '<button class="btn" disabled title="' + esc(dr.message) + '">✉ Envoi réservé aux documents libres</button>') : '') + '<button class="btn" data-act="bib-doc-modifier" data-id="' + id + '">Renommer, classer</button><button class="btn dang" data-act="bib-doc-suppr" data-id="' + id + '">Supprimer</button></div>' +
        (r ? '<iframe class="visionneuse" src="' + url + '" title="' + esc(x.titre) + '"></iframe><p class="compte">Si le document ne s’affiche pas, utilisez « Enregistrer une copie » puis ouvrez-le avec le lecteur PDF de l’ordinateur.</p>' : '<div class="alerte warn">Fichier introuvable sur cet ordinateur (il a peut-être été ajouté sur un autre ordinateur : restaurez la sauvegarde des documents).</div>') +
        (x.notes ? '<p>' + esc(x.notes) + '</p>' : ''), function () { document.getElementById('detail').classList.add('large'); });
    });
  }
  function importerPDF(fichiers) {
    var l = Array.prototype.slice.call(fichiers || []).filter(function (f) { return /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name); });
    if (!l.length) return O.toast('Choisissez des fichiers PDF', 'warn');
    var n = 0;
    l.reduce(function (p, f) {
      return p.then(function () { return MEDIA.mettre({nom: f.name, blob: f}); }).then(function (rec) {
        D().documents.push({id: rec.id, titre: f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '), cat: devinerCat(f.name), notes: '', taille: f.size, ajoute: rec.ajoute});
        n++;
      }).catch(function (e) { O.toast(f.name + ' : ' + e.message, 'bad'); });
    }, Promise.resolve()).then(function () { O.enregistrer(); U.rendre(); if (n) O.toast(n + ' document(s) ajouté(s)', 'ok'); });
  }
  function devinerCat(nom) {
    var n = nom.toLowerCase();
    if (/respir|pranayama|souffle/.test(n)) return 'respiration';
    if (/relax|medit|nidra/.test(n)) return 'relaxation';
    if (/sutra|patanjali|pradipika|samhita|philo|histoire|yama|niyama|sanskrit/.test(n)) return 'tradition';
    if (/yoga|asana|posture|hatha/.test(n)) return 'yoga'; return 'autre';
  }

  /* ================== Actions ================== */
  U.ajouterActions({
    'bib-lien': function (el) { ouvrirLien(el.dataset.u); },
    'bib-livre': function (el) { var x = livre(el.dataset.id); if (x) O.ouvrirDetail(x.titre, ficheLivre(x.id)); },
    'bib-livre-suivi': function (el) { var id = el.dataset.id, s = el.dataset.s; O.modifier(function (d) { if (!d.suiviLivres) d.suiviLivres = {}; if (s) d.suiviLivres[id] = s; else delete d.suiviLivres[id]; }); O.ouvrirDetail(livre(id).titre, ficheLivre(id)); },
    'bib-livre-nouveau': function () { O.ouvrirDetail('Ajouter un livre', formLivre()); },
    'bib-livre-modifier': function (el) { O.ouvrirDetail('Modifier le livre', formLivre(livre(el.dataset.id))); },
    'bib-livre-enr': function (el) {
      var v = O.lireForm(O.zoneDe(el)); if (!v) return;
      if (v.isbn && !window.CDS_ISBN_VALIDE(v.isbn)) return O.toast('Cet ISBN ne semble pas juste : vérifiez les chiffres au dos du livre', 'warn');
      if (v.lire && !/^https?:\/\//i.test(v.lire)) return O.toast('Le lien doit commencer par https://', 'warn');
      var id = el.dataset.id;
      if (O.modifier(function (d) { if (!d.livres) d.livres = []; if (id) Object.assign(CDS.parId(d.livres, id), v); else { v.id = CDS.id('liv'); v.langue = 'fr'; d.livres.push(v); id = v.id; } }, 'Livre enregistré')) O.ouvrirDetail(v.titre, ficheLivre(id));
    },
    'bib-livre-suppr': function (el) { var id = el.dataset.id; Socle.ui.confirmer('Supprimer ce livre de la liste ?', function () { O.modifier(function (d) { d.livres = d.livres.filter(function (x) { return x.id !== id; }); if (d.suiviLivres) delete d.suiviLivres[id]; }, 'Livre supprimé'); O.fermerDetail(); }); },
    'bib-lire': function (el, e) { if (e && e.target && e.target.classList.contains('coche-fiche')) return; ouvrirFiche(el.dataset.id); },
    'bib-cocher': function (el) { choisies[el.dataset.id] = el.checked; U.rendre(); },
    'bib-pdf': function (el) { var f = fiche(el.dataset.id); if (f) pdfFiche(f); },
    'bib-copier': function (el) { var f = fiche(el.dataset.id); if (f) O.copier(texteFiche(f), 'Texte copié : collez-le dans un e-mail ou un message'); },
    'bib-livret': function (el) {
      var l = el.dataset.tout ? toutesLesFiches() : toutesLesFiches().filter(function (f) { return choisies[f.id]; });
      l.sort(function (a, b) { var k = Object.keys(CATS); return k.indexOf(a.cat) - k.indexOf(b.cat); });
      var titreL = el.dataset.tout ? 'Livret de pratique' : 'Mes fiches de pratique';
      if (window.CarnetV121) Promise.all(l.filter(function (f) { return f.blocs; }).map(CarnetV121.preparerPhotos)).then(function () { livretAvecPages(l, titreL); }); else livretAvecPages(l, titreL);
    },
    'bib-nouvelle': function () { O.ouvrirDetail('Nouvelle fiche', formFiche()); },
    'bib-createur': function (el) { if (window.CarnetV121) CarnetV121.ouvrirCreateur(el.dataset.id); },
    'bib-modifier': function (el) { var f = fiche(el.dataset.id); O.ouvrirDetail(f.perso ? 'Modifier la fiche' : 'Ma version de la fiche', formFiche(f)); },
    'bib-enregistrer': function (el) {
      var v = O.lireForm(O.zoneDe(el)); if (!v) return;
      var secs = texteVersSections(v.corps); if (!secs.length) return O.toast('Ajoutez au moins une partie', 'warn');
      var f = {titre: v.titre, cat: v.cat, public: v.public, duree: v.duree, intro: v.intro, sections: secs};
      var id = el.dataset.id, perso = el.dataset.perso === '1', nouvelId;
      O.modifier(function (d) {
        if (perso) { var x = CDS.parId(d.fiches, id); Object.assign(x, f); nouvelId = x.id; }
        else { nouvelId = CDS.id('fp'); d.fiches.push(Object.assign({id: nouvelId, remplace: el.dataset.remplace || ''}, f)); }
      }, 'Fiche enregistrée');
      ouvrirFiche(nouvelId);
    },
    'bib-suppr': function (el) {
      var id = el.dataset.id, f = fiche(id);
      Socle.ui.confirmer(f.remplace ? 'Effacer votre version et revenir à la fiche de départ ?' : 'Supprimer cette fiche ?', function () { O.modifier(function (d) { d.fiches = d.fiches.filter(function (x) { return x.id !== id; }); }, 'Fiche retirée'); O.fermerDetail(); });
    },
    'bib-doc': function (el) { ouvrirDocument(el.dataset.id); },
    'bib-doc-copie': function (el) { var x = CDS.parId(D().documents, el.dataset.id); MEDIA.lire(el.dataset.id).then(function (r) { if (!r) return O.toast('Fichier introuvable', 'bad'); if (!O.horsCadre()) return; Socle.exports.telecharger(nomSur(x.titre) + '.pdf', r.blob); }); },
    'bib-doc-modifier': function (el) {
      var x = CDS.parId(D().documents, el.dataset.id);
      O.ouvrirDetail('Document', '<div class="form">' + champ({k: 'titre', label: 'Titre', val: x.titre, req: true}) + champ({k: 'cat', label: 'Catégorie', type: 'select', options: options(Object.assign({}, CATS, {autre: 'Autre'}), x.cat)}) + champ({k: 'mots', label: 'Mots-clés (séparés par des virgules)', val: (x.mots || []).join(', ')}) + champ({k: 'notes', label: 'Notes', type: 'textarea', val: x.notes}) + '<button class="btn prim" data-act="bib-doc-enr" data-id="' + x.id + '">Enregistrer</button></div>');
    },
    'bib-doc-enr': function (el) { var v = O.lireForm(O.zoneDe(el)); if (!v) return; var id = el.dataset.id; if (v.mots !== undefined && CDS.lireMots) v.mots = CDS.lireMots(v.mots); O.modifier(function (d) { Object.assign(CDS.parId(d.documents, id), v); }, 'Document enregistré'); ouvrirDocument(id); },
    'bib-doc-suppr': function (el) { var id = el.dataset.id; Socle.ui.confirmer('Supprimer ce document de la bibliothèque ?', function () { MEDIA.supprimer(id); O.modifier(function (d) { d.documents = d.documents.filter(function (x) { return x.id !== id; }); }, 'Document supprimé'); O.fermerDetail(); }); },
    'bib-media-exporter': function () {
      if (O.cadre()) return O.toast('Dans la page Claude, les fichiers ne peuvent pas être téléchargés : faites-le depuis l’application.', 'warn');
      O.toast('Préparation de la sauvegarde…', 'info');
      MEDIA.exporter().then(function (t) { Socle.exports.telecharger('un-chemin-vers-soi-documents-photos-' + O.auj() + '.json', t, 'application/json'); });
    }
  });
  document.addEventListener('DOMContentLoaded', function () {
    var vueEl = document.getElementById('vue'), det = document.getElementById('detail-fermer');
    if (det) det.addEventListener('click', function () { document.getElementById('detail').classList.remove('large'); });
    vueEl.addEventListener('input', function (e) {
      var k = e.target.dataset && e.target.dataset.bib; if (!k) return;
      filtre[k] = e.target.value; U.rendre();
    });
    vueEl.addEventListener('change', function (e) {
      var k = e.target.dataset && e.target.dataset.bib; if (k && e.target.tagName === 'SELECT') { filtre[k] = e.target.value; U.rendre(); return; }
      if (e.target.id === 'bib-import') importerPDF(e.target.files);
      if (e.target.id === 'bib-media-import' && e.target.files[0]) {
        var fr = new FileReader(); fr.onload = function () { MEDIA.importer(String(fr.result)).then(function (n) { O.toast(n + ' fichier(s) restauré(s)', 'ok'); U.rendre(); }, function (err) { O.toast(err.message, 'bad'); }); }; fr.readAsText(e.target.files[0]);
      }
    });
  });

  window.CarnetBiblio = {docFiche: docFiche, rouvrir: function (id) { if (fiche(id)) ouvrirFiche(id); else if (CDS.parId(D().documents || [], id)) ouvrirDocument(id); }, vue: vue, livres: tousLesLivres, ficheLivre: ficheLivre, fiches: toutesLesFiches, pdfFiche: pdfFiche, pdfLivret: livretAvecPages, texteVersSections: texteVersSections, sectionsVersTexte: sectionsVersTexte};
})();
