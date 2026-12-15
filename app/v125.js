/*
 * Un chemin vers Soi — 1.25.0 : interface
 *   Association › Subventions · Communication › Lettre du mois, Parrainages · Cartes et paiements › ANCV et Pass'Sport
 *   Fiche adhérent : parrainage, lettre · Fiche séance : musique · Accueil : météo des cours en plein air
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS, S = window.Socle;
  if (!U || !C || !C.nouvelleSubvention) return;
  var O = U.outils, esc = O.esc, ME = window.carnetMeteo || null;
  var V = window.CarnetV125 = {};
  function D() { return U.donnees(); }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function ouvrirLien(u) { if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(u); else window.open(u, '_blank', 'noopener'); }
  function versContacter(o) {
    var CV = window.CarnetV114 && CarnetV114.etat; if (!CV) return O.toast('Rubrique Contacter absente', 'bad');
    CV.type = 'choix'; CV.ids = o.ids.slice(); CV.piece = o.piece || ''; CV.modele = 'libre'; CV.moyen = o.moyen || 'mail'; CV.sujet = o.sujet; CV.texte = o.texte;
    if (O.fermerDetail) O.fermerDetail(true); U.etat.sous.contacter = 'groupe'; U.aller('contacter'); U.rendre();
  }
  /* PDF : texte limité aux caractères de la police standard */
  function pdfTxt(t) { return String(t == null ? '' : t).replace(/[  ]/g, ' ').replace(/[^\x0a\x20-\x7e -ÿ€’‘“”–—…Œœ]/g, ''); }
  function nouveauPDF(titre) {
    var doc = new window.jspdf.jsPDF({unit: 'mm', format: 'a4'}), y = 20, M = 18, L = 174, a = D().asso || {};
    var page = function () { doc.setFontSize(8); doc.setTextColor(140, 140, 140); doc.text(pdfTxt((a.nom || 'Un chemin vers Soi') + ' — ' + titre), M, 289); doc.text(String(doc.getNumberOfPages()), 192, 289, {align: 'right'}); };
    var place = function (h) { if (y + h > 280) { page(); doc.addPage(); y = 20; } };
    if (window.CarnetV132) y = CarnetV132.entetePDF(doc, {x: M, y: 10, largeur: L, date: true}) + 4;
    var o = {doc: doc, M: M, L: L,
      titre: function (t, taille) { place(14); doc.setFont('helvetica', 'bold'); doc.setFontSize(taille || 13); doc.setTextColor(36, 48, 45); doc.splitTextToSize(pdfTxt(t), L).forEach(function (l) { place(7); doc.text(l, M, y); y += 7; }); y += 1; },
      texte: function (t, taille, gris) { doc.setFont('helvetica', 'normal'); doc.setFontSize(taille || 10.5); doc.setTextColor(gris ? 110 : 40, gris ? 110 : 40, gris ? 110 : 40); String(t).split('\n').forEach(function (p) { doc.splitTextToSize(pdfTxt(p) || ' ', L).forEach(function (l) { place(5.4); doc.text(l, M, y); y += 5.2; }); }); y += 1.5; },
      ligne: function (g, dr, gras) { place(6); doc.setFont('helvetica', gras ? 'bold' : 'normal'); doc.setFontSize(10); doc.setTextColor(40, 40, 40); doc.text(doc.splitTextToSize(pdfTxt(g), 120)[0], M + 2, y); doc.text(pdfTxt(dr), M + L - 2, y, {align: 'right'}); y += 5.6; },
      trait: function () { doc.setDrawColor(200, 200, 200); doc.line(M, y - 3.5, M + L, y - 3.5); },
      saut: function () { page(); doc.addPage(); y = 20; },
      fin: function () { page(); return doc; }};
    return o;
  }

  /* Réglages (rubrique « Rappels ») */
  if (window.CarnetV15 && CarnetV15.SPEC) CarnetV15.SPEC.push(
    ['rappels', 'parrainage.seances', 'Séances offertes au parrain ou à la marraine', 'Dès que la personne venue grâce à lui ou elle a payé son adhésion ou sa carte.'],
    ['rappels', 'ancv.commission', 'Commission de l’ANCV (%)', 'Voir votre convention ANCV ; 0 si aucune.'],
    ['rappels', 'ancv.delaiJours', 'Rappeler d’envoyer les chèques ANCV après … jours', ''],
    ['rappels', 'passsport.montant', 'Montant du Pass’Sport (€)', '50 € pour la saison 2026-2027.'],
    ['rappels', 'meteo.pluie', 'Plein air : déplacer en salle à partir de … % de pluie', ''],
    ['rappels', 'meteo.vent', 'Plein air : vent fort à partir de … km/h', ''],
    ['rappels', 'meteo.froid', 'Plein air : trop froid en dessous de … °C', ''],
    ['rappels', 'meteo.chaud', 'Plein air : trop chaud au-dessus de … °C', '']
  );

  /* =========================================================== Subventions */
  V.vueSubventions = function () {
    var d = D(), l = d.subventions || [];
    var h = '<div class="carte"><div class="v114-ligne"><p class="compte" style="flex:1">Un dossier complet en PDF : présentation de l’association, chiffres de la saison, projet, budget prévisionnel équilibré et lettre de demande. Aucun nom d’adhérent n’y figure.</p><button class="btn prim" data-act="v125-subv" data-id="">+ Nouveau dossier</button><button class="btn" data-act="v125-excel" data-t="subventions">Excel</button></div></div>';
    if (!l.length) return h + '<div class="vide"><div class="gros">💶</div><p>Aucun dossier pour l’instant. Une mairie, une communauté de communes ou le département aident souvent les associations de leur territoire.</p></div>';
    return h + O.tableau('subventions', [
      {k: 'nom', titre: 'Demandé à', html: function (s) { return '<b>' + esc(s.nom) + '</b><br><small class="compte">' + esc(C.FINANCEURS[s.financeur]) + '</small>'; }},
      {k: 'projet', titre: 'Projet', tri: function (s) { return s.projet.titre; }, html: function (s) { return esc(s.projet.titre || '—'); }},
      {k: 'saison', titre: 'Saison', html: function (s) { return esc(s.saison.replace('-', '–')); }},
      {k: 'demande', titre: 'Demandé', num: true, tri: function (s) { return C.budgetSubvention(s).demande; }, html: function (s) { return C.eurosTexte(C.budgetSubvention(s).demande); }},
      {k: 'statut', titre: 'Où en est-on', tri: function (s) { return ['prepa', 'envoye', 'accorde', 'refuse'].indexOf(s.statut); }, html: function (s) { return O.tag(C.STATUTS_SUBVENTION[s.statut] + (s.statut === 'accorde' && s.accorde != null ? ' : ' + C.eurosTexte(s.accorde) : ''), {prepa: 'neutre', envoye: 'info', accorde: 'ok', refuse: 'bad'}[s.statut]); }}
    ], l, {act: 'v125-subv', triDefaut: 'saison', triDesc: true});
  };
  function formSubvention(s) {
    var b = s ? C.budgetSubvention(s) : null, P = (s && s.projet) || {}, sa = U.etat.saison;
    return '<div class="form v125-form-subv">' +
      '<div class="ligne2">' + O.champ({k: 'nom', label: 'Demandé à', val: s ? s.nom : '', req: true, ph: 'ex. Mairie de Séderon'}) + O.champ({k: 'financeur', label: 'Type de financeur', type: 'select', options: O.options(C.FINANCEURS, s ? s.financeur : 'commune')}) + '</div>' +
      '<div class="ligne3">' + O.champ({k: 'saison', label: 'Saison du projet', type: 'select', options: O.options((function () { var o = {}, a = +sa.slice(0, 4); [a - 1, a, a + 1].forEach(function (x) { o[x + '-' + (x + 1)] = x + '–' + (x + 1); }); return o; })(), s ? s.saison : sa)}) + O.champ({k: 'statut', label: 'Où en est-on', type: 'select', options: O.options(C.STATUTS_SUBVENTION, s ? s.statut : 'prepa')}) + O.champ({k: 'demande', label: 'Montant demandé (vide = calculé)', type: 'euros', val: s && s.demande != null ? s.demande : ''}) + '</div>' +
      '<div class="ligne3">' + O.champ({k: 'envoye', label: 'Envoyé le', type: 'date', val: s ? s.envoye : ''}) + O.champ({k: 'reponse', label: 'Réponse le', type: 'date', val: s ? s.reponse : ''}) + O.champ({k: 'accorde', label: 'Montant accordé', type: 'euros', val: s && s.accorde != null ? s.accorde : ''}) + '</div>' +
      '<div class="section-titre">Le projet</div>' + O.champ({k: 'p_titre', label: 'Titre du projet', val: P.titre, ph: 'ex. Yoga doux pour les aînés du village'}) +
      O.champ({k: 'p_objectif', label: 'Objectif (pourquoi ce projet, ce qu’il apporte)', type: 'textarea', val: P.objectif}) +
      '<div class="ligne2">' + O.champ({k: 'p_public', label: 'Public', type: 'textarea', val: P.public, ph: 'ex. personnes de plus de 60 ans, 12 places'}) + O.champ({k: 'p_calendrier', label: 'Calendrier', type: 'textarea', val: P.calendrier, ph: 'ex. un jeudi sur deux d’octobre à juin'}) + '</div>' +
      '<div class="ligne2">' + O.champ({k: 'p_lieux', label: 'Lieux', val: P.lieux}) + O.champ({k: 'p_indicateurs', label: 'Comment mesurer les résultats', val: P.indicateurs, ph: 'ex. nombre de participants, questionnaire de fin'}) + '</div>' +
      '<div class="section-titre">Budget prévisionnel</div><p class="compte">Une ligne par poste : « Location de la salle ; 600 ». La subvention demandée équilibre le budget.</p>' +
      '<div class="ligne2">' + O.champ({k: 'b_depenses', label: 'Dépenses prévues', type: 'textarea', val: s ? C.texteLignesBudget(s.budget.depenses) : '', ph: 'Location de la salle ; 600\nTapis et coussins ; 300'}) + O.champ({k: 'b_recettes', label: 'Autres recettes (participations, autres aides…)', type: 'textarea', val: s ? C.texteLignesBudget(s.budget.recettes) : '', ph: 'Participations des adhérents ; 400'}) + '</div>' +
      (b ? '<p class="v125-budget">Dépenses <b>' + C.eurosTexte(b.depenses) + '</b> · autres recettes <b>' + C.eurosTexte(b.autresRecettes) + '</b> · subvention ' + (s.demande != null ? 'demandée' : 'à demander') + ' <b>' + C.eurosTexte(b.demande) + '</b> (' + b.part + ' % du budget)' + (b.equilibre ? ' · ✓ équilibré' : ' · <span class="rouge">écart ' + C.eurosTexte(b.ecart) + '</span>') + '</p>' : '') +
      O.champ({k: 'notes', label: 'Notes (non imprimées)', type: 'textarea', val: s ? s.notes : ''}) +
      '<div class="btns"><button class="btn prim" data-act="v125-subv-enr" data-id="' + (s ? s.id : '') + '">Enregistrer</button>' + (s ? '<button class="btn" data-act="v125-subv-pdf" data-id="' + s.id + '">📄 Dossier PDF</button><button class="btn" data-act="v125-subv-lettre" data-id="' + s.id + '">Copier la lettre</button><button class="btn dang" data-act="v125-subv-suppr" data-id="' + s.id + '">Supprimer</button>' : '') + '</div></div>';
  }
  function lireSubvention(z) {
    var v = O.lireForm(z); if (!v) return null;
    try { v.budget = {depenses: C.lireLignesBudget(v.b_depenses), recettes: C.lireLignesBudget(v.b_recettes)}; } catch (e) { O.toast(e.message, 'warn'); return null; }
    v.projet = {titre: v.p_titre, objectif: v.p_objectif, public: v.p_public, calendrier: v.p_calendrier, lieux: v.p_lieux, indicateurs: v.p_indicateurs};
    ['b_depenses', 'b_recettes', 'p_titre', 'p_objectif', 'p_public', 'p_calendrier', 'p_lieux', 'p_indicateurs'].forEach(function (k) { delete v[k]; });
    return v;
  }
  V.pdfSubvention = function (id) {
    var d = D(), s = C.parId(d.subventions, id), x = C.dossierSubvention(d, s, O.auj()), P = nouveauPDF('Demande de subvention');
    P.titre(x.titre, 16); P.texte('Saison ' + s.saison.replace('-', '–') + ' · ' + C.FINANCEURS[s.financeur] + ' · ' + dfr(O.auj()), 9.5, true);
    x.sections.forEach(function (sec) {
      P.titre(sec.t);
      sec.l.forEach(function (l) { P.texte(l); });
      if (sec.tableau) {
        P.texte('Dépenses', 10.5); sec.tableau.depenses.forEach(function (l) { P.ligne(l.libelle, C.eurosTexte(l.montant)); }); P.trait(); P.ligne('Total des dépenses', C.eurosTexte(sec.tableau.totalDepenses), true);
        P.texte(' '); P.texte('Recettes', 10.5); sec.tableau.recettes.forEach(function (l) { P.ligne(l.libelle, C.eurosTexte(l.montant)); }); P.trait(); P.ligne('Total des recettes', C.eurosTexte(sec.tableau.totalRecettes), true);
      }
    });
    P.saut(); P.titre('Lettre de demande'); P.texte(x.lettre);
    return {doc: P.fin(), alertes: x.alertes};
  };

  /* =========================================================== Lettre du mois */
  V.vueLettre = function () {
    var d = D(), l = d.lettresInfo || [], n = C.destinatairesLettre(d).length;
    var h = '<div class="carte"><div class="v114-ligne"><p class="compte" style="flex:1">Une lettre par mois aux ' + n + ' adhérent(s) qui ont un mail : votre mot, les stages à venir, les vacances, la fiche et la vidéo du mois. Ceux qui ont coché « Ne plus recevoir la lettre » dans leur fiche ne la reçoivent pas.</p><button class="btn prim" data-act="v125-lettre" data-id="">+ Nouvelle lettre</button></div></div>';
    if (!l.length) return h + '<div class="vide"><div class="gros">📰</div><p>Pas encore de lettre.</p></div>';
    return h + '<ul class="liste-simple">' + l.map(function (x) { var e = x.envois[x.envois.length - 1]; return '<li><span><b>' + esc(C.nomMois(x.mois)) + '</b>' + (x.titre ? ' · ' + esc(x.titre) : '') + '<br><small class="compte">' + (e ? 'envoyée le ' + dfr(e.date) + ' à ' + e.n + ' personne(s)' : 'pas encore envoyée') + '</small></span><button class="btn petit" data-act="v125-lettre" data-id="' + x.id + '">Ouvrir</button></li>'; }).join('') + '</ul>';
  };
  function formLettre(x) {
    var d = D(), mois = x ? x.mois : O.auj().slice(0, 7);
    var fiches = (d.fiches || []).filter(function (f) { return f.titre; }), videos = (d.videos || []).filter(function (v) { return C.lienVideo(v) && C.droitsVideo(d, v).ok; });
    var c = x ? C.contenuLettreInfo(d, x) : null;
    return '<div class="form v125-form-lettre">' + '<div class="ligne2">' + O.champ({k: 'mois', label: 'Mois', type: 'month', val: mois}) + O.champ({k: 'titre', label: 'Titre (facultatif)', val: x ? x.titre : '', ph: 'Les nouvelles de ' + C.nomMois(mois)}) + '</div>' +
      O.champ({k: 'mot', label: 'Votre mot', type: 'textarea', val: x ? x.mot : '', ph: 'Quelques lignes : l’actualité, un conseil de saison…'}) +
      '<div class="ligne2">' + O.champ({k: 'ficheId', label: 'Fiche du mois (jointe au mail)', type: 'select', options: '<option value="">—</option>' + fiches.map(function (f) { return '<option value="' + f.id + '"' + (x && x.ficheId === f.id ? ' selected' : '') + '>' + esc(f.titre) + '</option>'; }).join('')}) +
      O.champ({k: 'videoId', label: 'Vidéo du mois (déjà diffusable)', type: 'select', options: '<option value="">—</option>' + videos.map(function (v) { return '<option value="' + v.id + '"' + (x && x.videoId === v.id ? ' selected' : '') + '>' + esc(v.titre) + '</option>'; }).join('')}) + '</div>' +
      O.champ({k: 'stages', label: 'Ajouter les stages des deux prochains mois', type: 'coche', val: x ? x.stages : true}) + O.champ({k: 'vacances', label: 'Ajouter les vacances du mois', type: 'coche', val: x ? x.vacances : true}) +
      (c ? '<div class="section-titre">Aperçu</div>' + (c.alertes.length ? '<p class="alerte warn">' + c.alertes.map(esc).join('<br>') + '</p>' : '') + '<pre class="v125-apercu">' + esc(c.texte) + '</pre>' : '') +
      '<div class="btns"><button class="btn prim" data-act="v125-lettre-enr" data-id="' + (x ? x.id : '') + '">Enregistrer</button>' + (x ? '<button class="btn" data-act="v125-lettre-envoyer" data-id="' + x.id + '">✉ Envoyer (Contacter)</button>' : '') + '</div></div>';
  }

  /* =========================================================== Parrainage */
  V.vueParrainages = function () {
    var d = D(), l = d.parrainages || [], b = C.bilanParrainages(d), n = C.reglages(d).parrainage.seances;
    var h = '<div class="carte"><p>Quand une personne fait venir quelqu’un, ' + n + ' séance' + (n > 1 ? 's' : '') + ' lui ' + (n > 1 ? 'sont offertes' : 'est offerte') + ' dès que la nouvelle personne a payé son adhésion ou sa carte (réglage : Réglages › Rappels). Le parrainage se note dans la fiche du nouvel adhérent.</p><p class="compte">' + b.total + ' parrainage(s) · ' + b.attente + ' en attente · <b>' + b.acquis + ' séance(s) à offrir</b> · ' + b.offerts + ' offerte(s)</p><div class="btns"><button class="btn" data-act="v125-excel" data-t="parrainages">Excel</button></div></div>';
    if (!l.length) return h + '<div class="vide"><div class="gros">🤝</div><p>Aucun parrainage pour l’instant.</p></div>';
    return h + O.tableau('parrainages', [
      {k: 'p', titre: 'Parrain ou marraine', tri: function (x) { var a = C.parId(d.adherents, x.parrainId); return a ? C.nomComplet(a) : ''; }, html: function (x) { var a = C.parId(d.adherents, x.parrainId); return esc(a ? C.nomComplet(a) : '—'); }},
      {k: 'f', titre: 'A fait venir', tri: function (x) { var a = C.parId(d.adherents, x.filleulId); return a ? C.nomComplet(a) : ''; }, html: function (x) { var a = C.parId(d.adherents, x.filleulId); return esc(a ? C.nomComplet(a) : '—'); }},
      {k: 'date', titre: 'Depuis le', html: function (x) { return dfr(x.date); }},
      {k: 'e', titre: 'Séance', tri: function (x) { return C.etatParrainage(d, x); }, html: function (x) { var e = C.etatParrainage(d, x); return e === 'acquis' ? '<button class="btn petit prim" data-act="v125-offrir" data-id="' + x.id + '">Offrir la séance</button>' : e === 'offert' ? O.tag('Offerte le ' + dfr(x.offert), 'ok') : O.tag('En attente de l’inscription', 'neutre'); }}
    ], l, {triDefaut: 'date', triDesc: true});
  };
  V.sectionAdherent = function (a) {
    var d = D(), pa = C.parrainagesAdherent(d, a.id), h = '<div class="section-titre">Parrainage et lettre du mois</div><div class="v125-parr">';
    if (pa.parrain) { var p = C.parId(d.adherents, pa.parrain.parrainId), e = C.etatParrainage(d, pa.parrain); h += '<p>Venu(e) grâce à <b>' + esc(p ? C.nomComplet(p) : '—') + '</b> · ' + (e === 'offert' ? 'séance offerte ✓' : e === 'acquis' ? '<button class="btn petit prim" data-act="v125-offrir" data-id="' + pa.parrain.id + '">Offrir la séance à ' + esc(p ? p.prenom : '') + '</button>' : 'séance offerte dès son inscription') + ' <button class="lien-btn" data-act="v125-parr-suppr" data-id="' + pa.parrain.id + '">retirer</button></p>'; }
    else {
      var autres = d.adherents.filter(function (x) { return x.id !== a.id && x.statut !== 'ancien'; }).sort(function (x, y) { return C.nomComplet(x).localeCompare(C.nomComplet(y), 'fr'); });
      h += '<div class="v114-ligne"><div class="champ" style="flex:1"><label for="v125-parrain">Qui l’a fait venir ?</label><select id="v125-parrain"><option value="">—</option>' + autres.map(function (x) { return '<option value="' + x.id + '">' + esc(C.nomComplet(x)) + '</option>'; }).join('') + '</select></div><div class="champ"><label>&nbsp;</label><button class="btn petit" data-act="v125-parr-ajouter" data-id="' + a.id + '">Noter le parrainage</button></div></div>';
    }
    if (pa.filleuls.length) h += '<p class="compte">A fait venir : ' + pa.filleuls.map(function (x) { var f = C.parId(d.adherents, x.filleulId); return esc(f ? C.nomComplet(f) : '—') + ' (' + {attente: 'en attente', acquis: 'séance à offrir', offert: 'offerte'}[C.etatParrainage(d, x)] + ')'; }).join(', ') + '</p>';
    h += '<label class="coche"><input type="checkbox" data-v125-lettre="' + a.id + '"' + (a.pasDeLettre ? ' checked' : '') + '> Ne plus recevoir la lettre du mois</label>';
    return h + '</div>';
  };

  /* =========================================================== ANCV et Pass'Sport */
  V.vueRemboursements = function () {
    var d = D(), b = C.bilanRemboursements(d);
    var bloc = function (t, titre, aide) {
      var l = C.aRembourser(d, t), env = (d.remboursements || []).filter(function (r) { return r.type === t; }).slice().reverse();
      return '<div class="carte"><h3>' + titre + '</h3><p class="compte">' + aide + '</p>' +
        (l.length ? '<ul class="liste-simple">' + l.map(function (p) { var a = C.parId(d.adherents, p.adherentId); return '<li><label><input type="checkbox" data-v125-remb="' + t + '" value="' + p.id + '" checked> ' + dfr(p.date) + ' · ' + esc(a ? C.nomComplet(a) : (p.libelle || '—')) + ' · ' + esc(C.MODES[p.mode]) + (p.code ? ' · code ' + esc(p.code) : '') + '</label><b>' + C.eurosTexte(p.montant) + '</b></li>'; }).join('') + '</ul><div class="btns"><button class="btn prim" data-act="v125-remb-creer" data-t="' + t + '">Créer la demande de remboursement</button></div>' : '<p class="compte">Rien à faire rembourser.</p>') +
        (env.length ? '<div class="section-titre">Demandes</div><ul class="liste-simple">' + env.map(function (r) { return '<li><span>' + dfr(r.date) + ' · ' + r.paiementIds.length + ' paiement(s) · ' + C.eurosTexte(r.montant) + (r.commission ? ' − commission ' + C.eurosTexte(r.commission) : '') + '<br><small class="compte">' + (r.statut === 'rembourse' ? 'reçu le ' + dfr(r.recu) + ' : ' + C.eurosTexte(r.montantRecu) + (r.ecart ? ' (écart ' + C.eurosTexte(r.ecart) + ')' : '') : 'attendu : ' + C.eurosTexte(r.attendu)) + '</small></span>' + (r.statut === 'envoye' ? '<span class="v114-ligne"><input type="date" data-v125-recu="' + r.id + '" value="' + O.auj() + '" aria-label="Reçu le"><input data-v125-montant="' + r.id + '" placeholder="' + String(r.attendu).replace('.', ',') + '" aria-label="Montant reçu" size="7"><button class="btn petit" data-act="v125-remb-recu" data-id="' + r.id + '">Reçu</button></span>' : '') + '</li>'; }).join('') + '</ul>' : '') + '</div>';
    };
    return '<div class="carte"><p class="compte">Encaissez avec le moyen « Chèques-Vacances », « Coupons Sport » ou « Pass’Sport » (le code va dans le champ « N° »). En attente : ANCV ' + C.eurosTexte(b.ancv.montantADemander + b.ancv.montantEnAttente) + ' · Pass’Sport ' + C.eurosTexte(b.passsport.montantADemander + b.passsport.montantEnAttente) + '.</p><div class="btns"><button class="btn" data-act="v125-excel" data-t="remboursements">Excel</button><button class="btn" data-act="v125-lien" data-u="https://espace-ptl.ancv.com">Espace ANCV</button><button class="btn" data-act="v125-lien" data-u="https://lecompteasso.associations.gouv.fr">Le Compte Asso</button></div></div>' +
      bloc('ancv', 'Chèques-Vacances et Coupons Sport (ANCV)', 'Il faut une convention avec l’ANCV (gratuite, sur espace-ptl.ancv.com). Envoyez les chèques avec la demande de remboursement ; la commission éventuelle se règle dans Réglages › Rappels.') +
      bloc('passsport', 'Pass’Sport', 'Réservé aux structures éligibles (association affiliée à une fédération agréée, ou agréée sport ou JEP). Le remboursement se demande sur Le Compte Asso, avant la date limite de la campagne (31 décembre pour 2026-2027).');
  };

  /* =========================================================== Musique d'une séance */
  V.sectionSeance = function (s) {
    var m = C.musiqueSeance(D(), s);
    return '<div class="section-titre">🎵 Musique</div><div class="v125-musique">' + (m ? '<p><button class="btn prim petit" data-act="v125-musique" data-u="' + esc(m.lien) + '">🎵 Ouvrir la musique (' + esc(C.SERVICES_MUSIQUE[m.service]) + ')</button> <small class="compte">de la ' + esc(m.source) + '</small></p>' : '<p class="compte">Pas de musique. Elle peut aussi se mettre dans le cours ou la séance type.</p>') +
      '<div class="v114-ligne"><input data-v125-musique-lien="' + s.id + '" placeholder="Autre musique pour cette séance : https://…" value="' + esc(s.musique || '') + '" style="flex:1" aria-label="Lien de la musique de la séance"><button class="btn petit" data-act="v125-musique-garder" data-id="' + s.id + '">Garder</button></div></div>';
  };

  /* =========================================================== Météo (accueil) */
  var METEO = {cache: {}, encours: {}};
  try { METEO.cache = JSON.parse(localStorage.getItem('carnetdesoi.meteo') || '{}') || {}; } catch (e) { METEO.cache = {}; }
  function charger(l) {
    var k = l.lat + ',' + l.lon, c = METEO.cache[k];
    if (c && Date.now() - c.t < 3 * 3600000) return Promise.resolve(c.meteo);
    if (!ME) return Promise.resolve(c ? c.meteo : null);
    if (METEO.encours[k]) return METEO.encours[k];
    return (METEO.encours[k] = ME.previsions({lat: l.lat, lon: l.lon, jours: C.reglages(D()).meteo.jours}).then(function (r) {
      delete METEO.encours[k];
      if (!r || !r.ok) return c ? c.meteo : null;
      METEO.cache[k] = {t: Date.now(), meteo: r.meteo}; try { localStorage.setItem('carnetdesoi.meteo', JSON.stringify(METEO.cache)); } catch (e) { /* rien */ }
      return r.meteo;
    }, function () { delete METEO.encours[k]; return null; }));
  }
  V.etatMeteo = function () {
    var d = D(), auj = V._auj || O.auj(), R = C.reglages(d).meteo, l = C.seancesPleinAir(d, auj, C.ajouterJours(auj, R.jours - 1));
    return l.map(function (x) {
      var lieu = x.lieu, c = lieu.lat != null ? METEO.cache[lieu.lat + ',' + lieu.lon] : null, p = c ? C.previsionSeance(c.meteo, x.date, x.debut, x.duree) : null;
      return Object.assign({}, x, {prevision: p, avis: x.deplace ? {niveau: 'deplace', raisons: ['déjà déplacé en salle']} : lieu.lat == null ? {niveau: 'inconnu', raisons: ['commune du lieu à choisir']} : C.avisMeteo(p, R)});
    });
  };
  V.carteMeteo = function () {
    var d = D(); if (!(d.lieux || []).some(function (l) { return l.pleinAir; })) return '';
    var l = V.etatMeteo(), ico = {ok: '☀️', surveiller: '⛅', deplacer: '🌧️', inconnu: '❔', deplace: '🏠'};
    var h = '<div class="carte v125-meteo" id="v125-meteo"><div class="v114-ligne"><h3 style="flex:1">🌳 Cours en plein air</h3><button class="btn petit" data-act="v125-meteo-reglages">Réglages plein air</button></div>';
    if (!ME) h += '<p class="compte">La météo s’affiche dans l’application installée.</p>';
    if (!l.length) return h + '<p class="compte">Pas de cours en plein air dans les prochains jours.</p></div>';
    return h + '<ul class="liste-simple">' + l.map(function (x) {
      var p = x.prevision;
      return '<li class="v125-' + x.avis.niveau + '"><span>' + ico[x.avis.niveau] + ' <b>' + esc(C.dateFR(x.date)) + ' ' + C.mh(x.debut) + '</b> · ' + esc(x.titre) + ' · ' + esc(x.lieu.nom) + '<br><small class="compte">' + (p ? 'pluie ' + p.pluie + ' % · vent ' + Math.round(p.vent) + ' km/h · ' + Math.round(p.tmin) + (Math.round(p.tmax) !== Math.round(p.tmin) ? '–' + Math.round(p.tmax) : '') + ' °C — ' : '') + esc(x.avis.raisons.join(', ')) + '</small></span>' +
        (x.avis.niveau === 'deplacer' || x.avis.niveau === 'surveiller' ? '<button class="btn petit' + (x.avis.niveau === 'deplacer' ? ' prim' : '') + '" data-act="v125-meteo-deplacer" data-c="' + x.coursId + '" data-d="' + x.date + '">Prévenir : cours en salle</button>' : '') + '</li>';
    }).join('') + '</ul><p class="compte">Prévisions Open-Meteo, mises à jour toutes les 3 heures.</p></div>';
  };
  function majAccueil() {
    if (U.etat.vue !== 'accueil') return;
    var vue = document.getElementById('vue'); if (!vue) return;
    var html = V.carteMeteo(), ancien = document.getElementById('v125-meteo');
    if (!html) { if (ancien) ancien.remove(); return; }
    var t = document.createElement('div'); t.innerHTML = html; var nv = t.firstChild;
    if (ancien) { if (ancien.innerHTML !== nv.innerHTML) ancien.replaceWith(nv); } else { var ap = document.getElementById('v124-bandeau'); if (ap) ap.after(nv); else vue.insertBefore(nv, vue.firstChild); }
  }
  V.majAccueil = majAccueil;
  V.actualiserMeteo = function () {
    var d = D(), lieux = (d.lieux || []).filter(function (l) { return l.pleinAir && l.lat != null; });
    return Promise.all(lieux.map(charger)).then(function () { majAccueil(); });
  };
  function brancher() {
    var vue = document.getElementById('vue');
    if (vue) new MutationObserver(function () { if (U.etat.vue === 'accueil' && !document.getElementById('v125-meteo')) { majAccueil(); V.actualiserMeteo(); } }).observe(vue, {childList: true});
    setInterval(function () { if (U.etat.vue === 'accueil') V.actualiserMeteo(); }, 15 * 60000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else brancher();
  /* Fenêtre « Réglages plein air » : commune (position) et lieu de repli de chaque lieu */
  function modale(titre, html) {
    var m = document.getElementById('v125-modale'); if (m) m.remove();
    m = document.createElement('div'); m.id = 'v125-modale'; m.className = 'v123-fond';
    m.innerHTML = '<div class="v123-boite" role="dialog" aria-modal="true" aria-label="' + esc(titre) + '"><div class="v123-tete"><b>' + esc(titre) + '</b><button class="btn petit" data-v125="fermer" aria-label="Fermer">✕</button></div><div class="v123-corps">' + html + '</div></div>';
    m.addEventListener('click', function (e) { if (e.target === m || (e.target.dataset && e.target.dataset.v125 === 'fermer')) m.remove(); });
    document.body.appendChild(m); return m.querySelector('.v123-corps');
  }
  V.fermerModale = function () { var m = document.getElementById('v125-modale'); if (m) m.remove(); };
  V.reglagesPleinAir = function () {
    var d = D();
    var z = modale('Réglages plein air', '<p class="compte">Pour chaque lieu en plein air : la commune (pour la météo) et la salle où se replier.</p>' + d.lieux.map(function (l) {
      return '<div class="carte v125-lieu" data-lieu="' + l.id + '"><label class="coche"><input type="checkbox" data-v125-pa="' + l.id + '"' + (l.pleinAir ? ' checked' : '') + '> <b>' + esc(l.nom) + '</b> est en plein air</label>' +
        '<div class="v114-ligne"><input data-v125-commune="' + l.id + '" placeholder="Commune (ex. Séderon)" value="' + esc(l.commune || '') + '" aria-label="Commune de ' + esc(l.nom) + '"><button class="btn petit" data-v125-chercher="' + l.id + '"' + (ME ? '' : ' disabled') + '>Chercher</button><span class="compte" data-v125-pos="' + l.id + '">' + (l.lat != null ? '✓ position trouvée' : '') + '</span></div>' +
        '<div class="champ"><label>Lieu de repli</label><select data-v125-repli="' + l.id + '"><option value="">—</option>' + d.lieux.filter(function (x) { return x.id !== l.id; }).map(function (x) { return '<option value="' + x.id + '"' + (l.repliId === x.id ? ' selected' : '') + '>' + esc(x.nom) + '</option>'; }).join('') + '</select></div></div>';
    }).join('') + '<div class="btns"><button class="btn prim" data-v125="garder-pa">Enregistrer</button></div>');
    var trouve = {};
    z.querySelectorAll('[data-v125-chercher]').forEach(function (b) { b.onclick = function () {
      var id = b.dataset.v125Chercher, n = z.querySelector('[data-v125-commune="' + id + '"]').value, sp = z.querySelector('[data-v125-pos="' + id + '"]');
      sp.textContent = 'Recherche…';
      ME.position(n).then(function (r) {
        if (!r.ok) { sp.textContent = r.erreur; return; } if (!r.communes.length) { sp.textContent = 'Commune introuvable'; return; }
        var c = r.communes[0]; trouve[id] = c; z.querySelector('[data-v125-commune="' + id + '"]').value = c.nom; sp.textContent = '✓ ' + c.nom + ' (' + c.cp + ')';
      });
    }; });
    z.querySelector('[data-v125="garder-pa"]').onclick = function () {
      var ok = O.modifier(function (dd) { dd.lieux.forEach(function (l) {
        var x = {pleinAir: z.querySelector('[data-v125-pa="' + l.id + '"]').checked, repliId: z.querySelector('[data-v125-repli="' + l.id + '"]').value};
        if (trouve[l.id]) { x.lat = trouve[l.id].lat; x.lon = trouve[l.id].lon; x.commune = trouve[l.id].nom; }
        C.reglerPleinAir(dd, l.id, x);
      }); }, 'Réglages plein air enregistrés');
      if (ok) { V.fermerModale(); V.actualiserMeteo(); U.rendre(); }
    };
  };

  /* =========================================================== Actions */
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.v125Lettre) { var id = t.dataset.v125Lettre, v = t.checked; O.modifier(function (d) { var a = C.parId(d.adherents, id); if (a) { if (v) a.pasDeLettre = true; else delete a.pasDeLettre; } }, v ? 'Ne recevra plus la lettre' : 'Recevra la lettre'); }
  }, true);
  U.ajouterActions({
    'v125-excel': function (el) { try { CarnetV114.telecharger(CarnetV114.fichier(C.tableauExcel(D(), el.dataset.t, {}, O.auj()))); } catch (e) { O.toast(e.message, 'bad'); } },
    'v125-lien': function (el) { ouvrirLien(el.dataset.u); },
    'v125-subv': function (el) { var s = el.dataset.id ? C.parId(D().subventions, el.dataset.id) : null; O.ouvrirDetail(s ? s.nom : 'Nouveau dossier de subvention', formSubvention(s)); },
    'v125-subv-enr': function (el) {
      var v = lireSubvention(document.querySelector('.v125-form-subv')); if (!v) return; var id = el.dataset.id, s = null;
      if (O.modifier(function (d) { s = id ? C.modifierSubvention(d, id, v) : C.nouvelleSubvention(d, v, O.auj()); }, 'Dossier enregistré')) O.ouvrirDetail(s.nom, formSubvention(C.parId(D().subventions, s.id)));
    },
    'v125-subv-pdf': function (el) { try { var r = V.pdfSubvention(el.dataset.id), s = C.parId(D().subventions, el.dataset.id); S.exports.telecharger(('Subvention ' + s.nom).replace(/[^\wÀ-ſ -]+/g, '') + '.pdf', r.doc.output('blob')); if (r.alertes.length) O.toast(r.alertes[0], 'warn'); } catch (e) { O.toast(e.message, 'bad'); } },
    'v125-subv-lettre': function (el) { var s = C.parId(D().subventions, el.dataset.id); O.copier(C.dossierSubvention(D(), s, O.auj()).lettre, 'Lettre copiée'); },
    'v125-subv-suppr': function (el) { var id = el.dataset.id; S.ui.confirmer('Supprimer ce dossier ?', function () { if (O.modifier(function (d) { C.supprimerSubvention(d, id); }, 'Dossier supprimé')) O.fermerDetail(true); }); },
    'v125-lettre': function (el) { var x = el.dataset.id ? C.parId(D().lettresInfo, el.dataset.id) : null; O.ouvrirDetail(x ? 'Lettre de ' + C.nomMois(x.mois) : 'Nouvelle lettre', formLettre(x)); },
    'v125-lettre-enr': function (el) {
      var v = O.lireForm(document.querySelector('.v125-form-lettre')); if (!v) return; var id = el.dataset.id, x = null;
      if (O.modifier(function (d) { if (id) { x = C.modifierLettreInfo(d, id, v); if (v.mois && v.mois !== x.mois) { if (d.lettresInfo.some(function (y) { return y.mois === v.mois && y.id !== id; })) throw new Error('La lettre de ce mois existe déjà'); x.mois = v.mois; } } else x = C.nouvelleLettreInfo(d, v, O.auj()); }, 'Lettre enregistrée')) O.ouvrirDetail('Lettre de ' + C.nomMois(x.mois), formLettre(C.parId(D().lettresInfo, x.id)));
    },
    'v125-lettre-envoyer': function (el) {
      var d = D(), x = C.parId(d.lettresInfo, el.dataset.id), c = C.contenuLettreInfo(d, x), ids = C.destinatairesLettre(d);
      if (!ids.length) return O.toast('Aucun adhérent avec un mail', 'warn');
      if (!O.modifier(function (dd) { C.noterEnvoiLettre(dd, x.id, ids, O.auj()); })) return;
      versContacter({ids: ids, moyen: 'mail', sujet: c.sujet, texte: c.texte, piece: c.ficheId ? 'fiche:' + c.ficheId : ''});
    },
    'v125-offrir': function (el) { var id = el.dataset.id; if (O.modifier(function (d) { C.offrirParrainage(d, id, O.auj()); }, 'Séance offerte : ajoutée à sa carte')) U.rendre(); },
    'v125-parr-ajouter': function (el) { var p = document.getElementById('v125-parrain'); if (!p || !p.value) return O.toast('Choisissez la personne', 'warn'); var f = el.dataset.id; if (O.modifier(function (d) { C.ajouterParrainage(d, p.value, f, O.auj()); }, 'Parrainage noté')) U.ouvrirAdherent(f); },
    'v125-parr-suppr': function (el) { var id = el.dataset.id, x = C.parId(D().parrainages, id); if (O.modifier(function (d) { d.parrainages = d.parrainages.filter(function (y) { return y.id !== id; }); }, 'Parrainage retiré') && x) U.ouvrirAdherent(x.filleulId); },
    'v125-remb-creer': function (el) {
      var t = el.dataset.t, ids = Array.prototype.slice.call(document.querySelectorAll('[data-v125-remb="' + t + '"]:checked')).map(function (c) { return c.value; }), r = null;
      if (O.modifier(function (d) { r = C.creerRemboursement(d, t, ids, O.auj()); }, 'Demande créée')) O.toast('À demander : ' + C.eurosTexte(r.attendu) + (t === 'ancv' ? ' — envoyez les chèques à l’ANCV' : ' — sur Le Compte Asso'), 'info');
    },
    'v125-remb-recu': function (el) {
      var id = el.dataset.id, dt = document.querySelector('[data-v125-recu="' + id + '"]').value, m = document.querySelector('[data-v125-montant="' + id + '"]').value;
      O.modifier(function (d) { C.noterRemboursement(d, id, dt, m); }, 'Remboursement noté');
    },
    'v125-musique': function (el) { ouvrirLien(el.dataset.u); },
    'v125-musique-garder': function (el) { var id = el.dataset.id, i = document.querySelector('[data-v125-musique-lien="' + id + '"]'); if (O.modifier(function (d) { C.reglerMusique(d, 'seance', id, i.value.trim()); }, i.value.trim() ? 'Musique gardée' : 'Musique retirée')) U.actions.seance({dataset: {id: id}}); },
    'v125-meteo-reglages': function () { V.reglagesPleinAir(); },
    'v125-meteo-deplacer': function (el) {
      var d = D(), x = V.etatMeteo().filter(function (y) { return y.coursId === el.dataset.c && y.date === el.dataset.d; })[0]; if (!x) return;
      var repli = x.lieu.repliId && C.parId(d.lieux, x.lieu.repliId);
      if (!repli) { O.toast('Choisissez d’abord le lieu de repli (Réglages plein air)', 'warn'); return V.reglagesPleinAir(); }
      S.ui.confirmer('Déplacer le cours du ' + C.dateFR(x.date) + ' à « ' + repli.nom + ' » et prévenir les participants ?', function () {
        if (!O.modifier(function (dd) { C.deplacerEnSalle(dd, x.coursId, x.date, repli.id); }, 'Cours déplacé en salle')) return;
        var m = C.messageMeteo(D(), x, repli, x.avis.raisons), ids = x.personnes.length ? x.personnes : D().adherents.filter(function (a) { return a.statut !== 'ancien'; }).map(function (a) { return a.id; });
        versContacter({ids: ids, moyen: 'whatsapp', sujet: m.sujet, texte: m.texte});
      });
    }
  });
})();
