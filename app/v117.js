/*
 * Un chemin vers Soi — 1.17.0 : rubrique « Échéances »
 *   À traiter : alertes (péremption, matériel, abonnements, résiliation, adhésions) — Vu, Reporter, Renouvelé
 *   Calendrier : tout ce qui arrive dans les 12 mois, filtré par type
 *   Abonnements : liste, fiche, renouvellement (+ dépense), coût annuel
 *   Adhésions : qui ne s'est pas réinscrit avant le 31 août, relance groupée
 *   Réglages : délais, types d'alertes, notification Windows, agenda
 *   + pastille dans la barre de gauche, notification du jour, Statistiques › Abonnements
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS, S = window.Socle;
  if (!U || !C || !C.echeances) return;
  var O = U.outils, esc = O.esc;
  var V = window.CarnetV117 = {}, EV = {filtre: 'tout', report: 7};
  V.etat = EV;
  function D() { return U.donnees(); }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function eur(n) { return n == null ? '—' : C.euros(n); }
  var ICO = {peremption: '⚠️', materiel: '🔧', abonnement: '🔁', resiliation: '✂️', adhesion: '🪪', echeance: '📌'};
  var NIV = {bad: ['Dépassé', 'bad'], warn: ['Très bientôt', 'warn'], info: ['Bientôt', 'info'], ok: ['À venir', 'ok']};
  function quand(e) { return e.jours < 0 ? 'il y a ' + (-e.jours) + ' j' : e.jours === 0 ? 'aujourd’hui' : e.jours === 1 ? 'demain' : 'dans ' + e.jours + ' j'; }

  function ligne(e, avecActions) {
    var n = NIV[e.niveau], extra = '';
    if (e.type === 'adhesion' && e.ids) extra = '<br><small class="compte">' + esc(e.ids.slice(0, 8).map(function (id) { var a = C.parId(D().adherents, id); return a ? C.nomComplet(a) : ''; }).filter(Boolean).join(', ') + (e.ids.length > 8 ? '…' : '')) + '</small>';
    var b = '';
    if (avecActions) {
      b = '<div class="btns v117-act">' +
        (e.type === 'abonnement' || e.type === 'resiliation' ? '<button class="btn petit prim" data-act="v117-renouveler" data-id="' + esc(e.ref.id) + '">Renouvelé</button>' : '') +
        (e.type === 'adhesion' ? '<button class="btn petit prim" data-act="v117-relancer">Relancer</button>' : '') +
        '<button class="btn petit" data-act="v117-ouvrir" data-cle="' + esc(e.cle) + '">Ouvrir</button>' +
        (e.vu || e.reporte ? '<button class="btn petit" data-act="v117-retablir" data-cle="' + esc(e.cle) + '">Remettre en alerte</button>' :
          '<button class="btn petit" data-act="v117-vu" data-cle="' + esc(e.cle) + '">Vu</button><button class="btn petit" data-act="v117-reporter" data-cle="' + esc(e.cle) + '">Reporter ' + EV.report + ' j</button>') + '</div>';
    }
    return '<li class="v117-ech v117-' + e.niveau + '"><span class="v117-ico" aria-hidden="true">' + (ICO[e.type] || '•') + '</span><div class="v117-corps"><div><b>' + esc(e.titre) + '</b> ' + O.tag(n[0], n[1]) + ' <small class="compte">' + esc(C.TYPES_ECHEANCE[e.type]) + ' · ' + dfr(e.date) + ' · ' + quand(e) + (e.vu ? ' · vu' : '') + (e.reporte ? ' · reporté au ' + dfr(e.reporte) : '') + '</small></div><div class="compte">' + esc(e.detail) + extra + '</div>' + b + '</div></li>';
  }

  /* ---------- À traiter ---------- */
  function ongletAlertes() {
    var d = D(), auj = O.auj(), tout = C.echeances(d, auj), l = tout.filter(function (e) { return e.alerte; });
    var mises = tout.filter(function (e) { return e.niveau !== 'ok' && !e.alerte; });
    var r = C.reglagesEcheances(d);
    var h = '<div class="grille g4">' + [[l.length, 'à traiter'], [tout.filter(function (e) { return e.jours < 0 && e.alerte; }).length, 'dépassées'], [tout.filter(function (e) { return e.niveau === 'ok'; }).length, 'à venir (12 mois)'], [eur(C.coutAbonnements(d).total), 'abonnements par an']].map(function (k) { return '<div class="carte chiffre"><span class="val">' + esc(String(k[0])) + '</span><span class="lib">' + esc(k[1]) + '</span></div>'; }).join('') + '</div>';
    h += '<div class="carte"><div class="v114-ligne"><p class="compte">Alertes ' + r.jours1 + ' jours avant, puis ' + r.jours2 + ' jours avant (Réglages de cet écran).</p><span class="esp"></span><label>Reporter de <select id="v117-report">' + [1, 3, 7, 14, 30].map(function (j) { return '<option value="' + j + '"' + (EV.report === j ? ' selected' : '') + '>' + j + ' j</option>'; }).join('') + '</select></label></div>' +
      (l.length ? '<ul class="v117-liste">' + l.map(function (e) { return ligne(e, true); }).join('') + '</ul>' : '<div class="vide"><div class="gros">🌿</div><p>Rien à traiter pour l’instant.</p></div>') + '</div>';
    if (mises.length) h += '<details class="carte"><summary>' + mises.length + ' alerte(s) vue(s) ou reportée(s)</summary><ul class="v117-liste">' + mises.map(function (e) { return ligne(e, true); }).join('') + '</ul></details>';
    return h;
  }
  /* ---------- Calendrier (12 mois) ---------- */
  function ongletCalendrier() {
    var d = D(), l = C.echeances(d, O.auj()).filter(function (e) { return EV.filtre === 'tout' || C.familleEcheance(e.type) === EV.filtre; });
    var parMois = {}; l.forEach(function (e) { var m = e.date.slice(0, 7); (parMois[m] = parMois[m] || []).push(e); });
    var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    return '<div class="carte"><div class="v114-ligne"><div class="champ"><label for="v117-filtre">Afficher</label><select id="v117-filtre">' + O.options(C.FILTRES_ECHEANCE, EV.filtre) + '</select></div><span class="esp"></span><button class="btn" data-act="v117-excel">Excel</button><button class="btn" data-act="v117-pdf">PDF</button></div></div>' +
      (l.length ? Object.keys(parMois).sort().map(function (m) { return '<div class="section-titre">' + MOIS[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4) + '</div><ul class="v117-liste carte">' + parMois[m].map(function (e) { return ligne(e, false); }).join('') + '</ul>'; }).join('') :
        '<div class="carte"><div class="vide"><div class="gros">📅</div><p>Aucune échéance dans les 12 mois. Ajoutez un abonnement ou une date de péremption sur le matériel.</p><div class="btns" style="justify-content:center"><button class="btn prim" data-act="v117-abo-ajouter">+ Un abonnement</button><button class="btn" data-act="aller" data-v="yoga" data-s="materiel">Le matériel</button></div></div></div>');
  }
  /* ---------- Abonnements ---------- */
  function ongletAbonnements() {
    var d = D(), auj = O.auj(), c = C.coutAbonnements(d);
    var t = O.tableau('v117-abos', [
      {k: 'nom', titre: 'Abonnement', html: function (a) { return esc(a.nom) + (a.fournisseur ? '<br><small class="compte">' + esc(a.fournisseur) + '</small>' : ''); }},
      {k: 'categorie', titre: 'Catégorie', html: function (a) { return esc(C.CATEGORIES_ABO[a.categorie]); }},
      {k: 'montant', titre: 'Montant', num: true, html: function (a) { return eur(a.montant) + '<br><small class="compte">' + esc(C.RYTHMES[a.rythme].nom.toLowerCase()) + '</small>'; }, tri: function (a) { return a.montant == null ? -1 : a.montant; }},
      {k: 'annuel', titre: 'Par an', num: true, html: function (a) { return eur(C.coutAnnuelAbo(a)); }, tri: function (a) { return C.coutAnnuelAbo(a); }},
      {k: 'fin', titre: 'Prochaine échéance', html: function (a) { var f = C.prochaineFin(a, auj), r = C.dateResiliation(a, auj); if (a.actif === false) return O.tag('Arrêté', 'neutre'); return (f ? dfr(f) : '—') + (a.tacite ? ' ' + O.tag('auto', 'info') : '') + (r && r >= auj ? '<br><small class="compte">résilier avant le ' + dfr(r) + '</small>' : ''); }, tri: function (a) { return a.actif === false ? '9999' : C.prochaineFin(a, auj) || '9998'; }}
    ], d.abonnements || [], {act: 'v117-abo-modifier', triDefaut: 'fin', vide: 'Aucun abonnement noté. Ajoutez l’assurance, la salle, le site, le téléphone…', videIco: '🔁', videBtn: '<button class="btn primaire" data-act="v117-abo-ajouter">+ Ajouter un abonnement</button>'});
    return '<div class="grille g4">' + [[eur(c.total), 'par an'], [eur(c.parMois), 'par mois'], [String(c.lignes.length), 'en cours'], [String((d.abonnements || []).filter(function (a) { return a.tacite && a.actif !== false; }).length), 'se renouvellent seuls']].map(function (k) { return '<div class="carte chiffre"><span class="val">' + esc(k[0]) + '</span><span class="lib">' + esc(k[1]) + '</span></div>'; }).join('') + '</div>' +
      '<div class="outils-liste"><span class="esp"></span><button class="btn" data-act="v117-abo-excel">Excel</button><button class="btn primaire" data-act="v117-abo-ajouter">+ Ajouter un abonnement</button></div>' + t +
      (c.sansMontant.length ? '<p class="compte">Sans montant (non compté dans le total) : ' + esc(c.sansMontant.join(', ')) + '.</p>' : '');
  }
  function formAbo(a) {
    a = a || {};
    return '<div class="form v117-form">' +
      O.champ({k: 'nom', label: 'Nom', val: a.nom || '', ph: 'ex. Assurance responsabilité civile', req: true}) +
      '<div class="ligne2">' + O.champ({k: 'fournisseur', label: 'Fournisseur', val: a.fournisseur || ''}) + O.champ({k: 'categorie', label: 'Catégorie', type: 'select', options: O.options(C.CATEGORIES_ABO, a.categorie || 'autre')}) + '</div>' +
      '<div class="ligne3">' + O.champ({k: 'montant', label: 'Montant', type: 'euros', val: a.montant == null ? '' : a.montant}) + O.champ({k: 'rythme', label: 'Rythme', type: 'select', options: O.options((function () { var o = {}; Object.keys(C.RYTHMES).forEach(function (k) { o[k] = C.RYTHMES[k].nom; }); return o; })(), a.rythme || 'annee')}) + O.champ({k: 'fin', label: 'Fin ou renouvellement le', type: 'date', val: a.fin || ''}) + '</div>' +
      O.champ({k: 'tacite', label: 'Se renouvelle tout seul (reconduction automatique)', type: 'coche', val: !!a.tacite}) +
      O.champ({k: 'preavisJours', label: 'Préavis pour résilier (jours)', type: 'nombre', val: a.preavisJours || '', max: 365, aide: 'Ex. 60 pour une assurance : une alerte arrive avant la date limite pour résilier.'}) +
      '<div class="ligne2">' + O.champ({k: 'contact', label: 'Contact (téléphone, mail)', val: a.contact || ''}) + O.champ({k: 'lien', label: 'Lien (espace client)', val: a.lien || '', ph: 'https://…'}) + '</div>' +
      O.champ({k: 'note', label: 'Note (n° de contrat…)', type: 'textarea', val: a.note || ''}) +
      (a.id ? O.champ({k: 'actif', label: 'Toujours en cours', type: 'coche', val: a.actif !== false}) : '') +
      (a.historique && a.historique.length ? '<details><summary>Renouvellements (' + a.historique.length + ')</summary><ul class="liste-simple">' + a.historique.map(function (h) { return '<li><span>' + dfr(h.date) + '</span><small class="compte">' + dfr(h.avant) + ' → ' + (h.apres ? dfr(h.apres) : 'arrêté') + (h.depenseId ? ' · dépense notée' : '') + '</small></li>'; }).join('') + '</ul></details>' : '') +
      '<div class="btns"><button class="btn primaire" data-act="v117-abo-enregistrer"' + (a.id ? ' data-id="' + a.id + '"' : '') + '>Enregistrer</button>' +
      (a.id ? '<button class="btn" data-act="v117-renouveler" data-id="' + a.id + '">Renouvelé…</button>' + (a.lien ? '<button class="btn" data-act="bib-lien" data-u="' + esc(a.lien) + '">Espace client</button>' : '') + '<button class="btn dang" data-act="v117-abo-supprimer" data-id="' + a.id + '">Supprimer</button>' : '') + '</div></div>';
  }
  function formRenouveler(a) {
    var m = (C.RYTHMES[a.rythme] || {}).mois, base = C.prochaineFin(a, O.auj()) || O.auj();
    return '<div class="form v117-form-ren"><p>' + (m ? 'La prochaine échéance passera du <b>' + dfr(base) + '</b> au <b>' + dfr(C.ajouterMois(base, m)) + '</b>.' : 'Abonnement payé une seule fois : il sera marqué comme arrêté.') + '</p>' +
      O.champ({k: 'depense', label: 'Noter le paiement dans les dépenses', type: 'coche', val: true}) +
      '<div class="ligne3">' + O.champ({k: 'montant', label: 'Montant payé', type: 'euros', val: a.montant == null ? '' : a.montant}) + O.champ({k: 'date', label: 'Payé le', type: 'date', val: O.auj()}) + O.champ({k: 'mode', label: 'Mode', type: 'select', options: O.options({virement: 'Virement / prélèvement', cheque: 'Chèque', carte: 'Carte bancaire', especes: 'Espèces'}, 'virement')}) + '</div>' +
      '<div class="btns"><button class="btn primaire" data-act="v117-renouveler-ok" data-id="' + a.id + '">Valider le renouvellement</button></div></div>';
  }
  /* ---------- Adhésions ---------- */
  function ongletAdhesions() {
    var d = D(), x = C.adhesionsAFinir(d, O.auj());
    return '<div class="carte"><h3>Fin de la saison ' + esc(x.saison) + ' le ' + dfr(x.fin) + '</h3><p class="compte">Adhérents actifs à jour pour ' + esc(x.saison) + ' mais pas encore pour ' + esc(x.suivante) + '. L’alerte arrive à partir du ' + dfr(x.debutAlerte) + ' (juillet-août).</p>' +
      (x.ids.length ? '<ul class="liste-simple">' + x.ids.map(function (id) { var a = C.parId(d.adherents, id); return '<li><button class="lien-btn" data-act="ouvrir-adherent" data-id="' + id + '">' + esc(C.nomComplet(a)) + '</button></li>'; }).join('') + '</ul><div class="btns"><button class="btn prim" data-act="v117-relancer">Relancer ces ' + x.ids.length + ' personne(s)</button></div>' : '<p>Tout le monde est déjà réinscrit pour ' + esc(x.suivante) + '. 🎉</p>') + '</div>';
  }
  /* ---------- Réglages ---------- */
  function ongletReglages() {
    var r = C.reglagesEcheances(D()), ag = C.reglages(D()).agenda || {};
    var coche = function (k, t) { return '<label class="coche"><input type="checkbox" data-r="echeances.' + k + '"' + (r[k] ? ' checked' : '') + '> ' + esc(t) + '</label>'; };
    return '<div class="carte form"><h3>Quand prévenir</h3><div class="ligne2"><div class="champ"><label for="v117-j1">Première alerte (jours avant)</label><input id="v117-j1" data-r="echeances.jours1" inputmode="numeric" value="' + r.jours1 + '"></div><div class="champ"><label for="v117-j2">Alerte « très bientôt » (jours avant)</label><input id="v117-j2" data-r="echeances.jours2" inputmode="numeric" value="' + r.jours2 + '"></div></div>' +
      '<h3>Quoi surveiller</h3>' + coche('peremption', 'Dates de péremption du matériel') + coche('materiel', 'Fin de vie du matériel (tapis, sangles…)') + coche('abonnements', 'Abonnements et contrats (fin et date limite pour résilier)') + coche('adhesions', 'Adhésions qui se terminent le 31 août') +
      '<h3>Comment prévenir</h3>' + coche('notifier', 'Notification Windows au démarrage (une fois par jour)') +
      '<label class="coche"><input type="checkbox" data-act="v117-agenda"' + ((ag.elements || []).indexOf('echeances') >= 0 ? ' checked' : '') + '> Mettre les échéances dans l’agenda Google ou Outlook relié (journée entière)</label>' +
      '<p class="compte">Les échéances de Réglages › Association (assurance, assemblée générale) apparaissent aussi ici.</p></div>';
  }

  function vue() {
    var o = O.onglets('echeances', [['alertes', 'À traiter'], ['calendrier', 'Calendrier'], ['abonnements', 'Abonnements'], ['adhesions', 'Adhésions'], ['reglages', 'Réglages']]);
    var s = O.sous('echeances', 'alertes');
    return o + (s === 'calendrier' ? ongletCalendrier() : s === 'abonnements' ? ongletAbonnements() : s === 'adhesions' ? ongletAdhesions() : s === 'reglages' ? ongletReglages() : ongletAlertes());
  }
  function apres(z) {
    var f = z.querySelector('#v117-filtre'); if (f) f.onchange = function () { EV.filtre = f.value; U.rendre(); };
    var r = z.querySelector('#v117-report'); if (r) r.onchange = function () { EV.report = +r.value || 7; U.rendre(); };
  }
  U.ajouterVue('echeances', 'Échéances', vue, apres);

  /* ---------- Exports ---------- */
  function excel(type) {
    if (!O.horsCadre() || !window.CarnetV114 || !CarnetV114.fichier) return;
    try { CarnetV114.telecharger(CarnetV114.fichier(C.tableauExcel(D(), type, {}, O.auj()))); } catch (e) { O.toast(e.message, 'bad'); }
  }
  V.pdfBlocs = function () {
    var l = C.echeances(D(), O.auj()).filter(function (e) { return EV.filtre === 'tout' || C.familleEcheance(e.type) === EV.filtre; });
    return [{texte: 'Échéances des 12 prochains mois au ' + dfr(O.auj()) + (EV.filtre !== 'tout' ? ' — ' + C.FILTRES_ECHEANCE[EV.filtre] : '') + '.'},
      l.length ? {tableau: {colonnes: [{cle: 'date', titre: 'Date'}, {cle: 'type', titre: 'Type'}, {cle: 'titre', titre: 'Quoi'}, {cle: 'detail', titre: 'Détail'}], lignes: l.map(function (e) { return {date: dfr(e.date), type: C.TYPES_ECHEANCE[e.type], titre: e.titre, detail: e.detail}; })}} : {texte: 'Aucune échéance.'},
      {texte: 'Abonnements : ' + eur(C.coutAbonnements(D()).total) + ' par an.'}];
  };
  function aboChoisi(id) { return C.parId(D().abonnements || [], id); }

  U.ajouterActions({
    'v117-vu': function (el) { O.modifier(function (d) { C.marquerEcheanceVue(d, el.dataset.cle, O.auj()); }, 'Marqué comme vu'); },
    'v117-reporter': function (el) { O.modifier(function (d) { var x = C.reporterEcheance(d, el.dataset.cle, EV.report, O.auj()); O.toast('Reporté au ' + dfr(x), 'ok'); }); },
    'v117-retablir': function (el) { O.modifier(function (d) { C.retablirEcheance(d, el.dataset.cle); }, 'Remis en alerte'); },
    'v117-ouvrir': function (el) {
      var e = C.echeances(D(), O.auj()).filter(function (x) { return x.cle === el.dataset.cle; })[0]; if (!e) return;
      if (e.ref.vue === 'echeances' && e.ref.id) { U.etat.sous.echeances = 'abonnements'; U.rendre(); var a = aboChoisi(e.ref.id); if (a) O.ouvrirDetail(a.nom, formAbo(a)); return; }
      if (e.ref.sous) U.etat.sous[e.ref.vue] = e.ref.sous;
      U.aller(e.ref.vue); U.rendre();
      if (e.ref.vue === 'yoga' && e.ref.id && U.actions['v19-mat-modifier']) U.actions['v19-mat-modifier']({dataset: {id: e.ref.id}});
    },
    'v117-relancer': function () {
      var x = C.adhesionsAFinir(D(), O.auj()); if (!x.ids.length) return O.toast('Personne à relancer', 'info');
      var V114 = window.CarnetV114; if (!V114 || !V114.etat) return O.toast('La rubrique Contacter n’est pas disponible', 'bad');
      var CV = V114.etat, m = (C.MODELES_CONTACT || []).filter(function (z) { return z.id === 'readhesion'; })[0];
      CV.type = 'choix'; CV.ids = x.ids.slice(); CV.moyen = 'prefere'; CV.modele = 'readhesion';
      if (m) { CV.sujet = m.sujet; CV.texte = m.texte; }
      U.etat.sous.contacter = 'groupe'; U.aller('contacter'); U.rendre();
    },
    'v117-abo-ajouter': function () { O.ouvrirDetail('Nouvel abonnement', formAbo()); },
    'v117-abo-modifier': function (el) { var a = aboChoisi(el.dataset.id); if (a) O.ouvrirDetail(a.nom, formAbo(a)); },
    'v117-abo-enregistrer': function (el) {
      var z = document.querySelector('.v117-form'); var v = z && O.lireForm(z); if (!v) return;
      var id = el.dataset.id;
      if (O.modifier(function (d) { if (id) C.modifierAbonnement(d, id, v); else C.ajouterAbonnement(d, v); }, id ? 'Abonnement enregistré' : 'Abonnement ajouté')) O.fermerDetail();
    },
    'v117-abo-supprimer': function (el) { var a = aboChoisi(el.dataset.id); if (!a) return; if (!confirm('Supprimer « ' + a.nom + ' » ?')) return; if (O.modifier(function (d) { C.supprimerAbonnement(d, a.id); }, 'Abonnement supprimé')) O.fermerDetail(); },
    'v117-renouveler': function (el) { var a = aboChoisi(el.dataset.id); if (a) O.ouvrirDetail('Renouveler — ' + a.nom, formRenouveler(a)); },
    'v117-renouveler-ok': function (el) {
      var z = document.querySelector('.v117-form-ren'); var v = z && O.lireForm(z); if (!v) return;
      if (O.modifier(function (d) { C.renouvelerAbonnement(d, el.dataset.id, {depense: v.depense, montant: v.montant, date: v.date, mode: v.mode}, O.auj()); }, v.depense ? 'Renouvelé, dépense notée' : 'Renouvelé')) O.fermerDetail();
    },
    'v117-abo-excel': function () { excel('abonnements'); },
    'v117-excel': function () { excel('echeances'); },
    'v117-pdf': function () { if (!O.horsCadre() || !S || !S.exports) return; S.exports.exporterPDF('echeances', 'Échéances — ' + ((D().asso && D().asso.nom) || 'Un chemin vers Soi'), V.pdfBlocs()); },
    'v117-agenda': function (el) {
      var l = ((C.reglages(D()).agenda || {}).elements || []).filter(function (k) { return k !== 'echeances'; }); if (el.checked) l.push('echeances');
      if (window.CarnetV15 && CarnetV15.enregistrerReglage) CarnetV15.enregistrerReglage('agenda.elements', l);
    }
  });

  /* ---------- Statistiques › Abonnements ---------- */
  V.vueStats = function () {
    var d = D(), c = C.coutAbonnements(d);
    var cats = Object.keys(c.parCategorie).map(function (k) { return {l: C.CATEGORIES_ABO[k], v: c.parCategorie[k]}; }).sort(function (a, b) { return b.v - a.v; });
    var dep = 0, b = C.bornesSaison ? C.bornesSaison(C.saison(O.auj())) : null;
    if (b) (d.depenses || []).forEach(function (x) { if (/^Abonnement — /.test(x.libelle || '') && x.date >= b.debut && x.date <= b.fin) dep += x.montant; });
    return '<div class="grille g4">' + [[eur(c.total), 'abonnements par an'], [eur(c.parMois), 'par mois'], [String(c.lignes.length), 'abonnements en cours'], [eur(C.arrondi(dep)), 'renouvellements payés cette saison']].map(function (k) { return '<div class="carte chiffre"><span class="val">' + esc(k[0]) + '</span><span class="lib">' + esc(k[1]) + '</span></div>'; }).join('') + '</div>' +
      '<div class="grille g2"><div class="carte"><h3>Coût par an, par catégorie</h3>' + (cats.length ? O.barres(cats, eur) : '<p class="compte">Aucun abonnement noté.</p>') + '</div>' +
      '<div class="carte"><h3>Les plus chers</h3>' + (c.lignes.length ? '<table class="tableau"><thead><tr><th>Abonnement</th><th class="num">Par an</th><th class="num">Part</th></tr></thead><tbody>' + c.lignes.slice(0, 10).map(function (l) { return '<tr><td>' + esc(l.nom) + '</td><td class="num">' + eur(l.annuel) + '</td><td class="num">' + (c.total ? Math.round(l.annuel / c.total * 100) : 0) + ' %</td></tr>'; }).join('') + '</tbody></table>' : '<p class="compte">—</p>') + '</div></div>' +
      '<div class="btns"><button class="btn" data-act="aller" data-v="echeances" data-s="abonnements">Gérer les abonnements</button><button class="btn" data-act="v117-abo-excel">Excel</button></div>';
  };

  /* ---------- Pastille et notification ---------- */
  function pastille() {
    var p = document.getElementById('past-ech'); if (!p) return;
    var n = 0; try { n = C.alertesEcheances(D(), O.auj()).length; } catch (e) { n = 0; }
    p.hidden = !n; p.textContent = n;
    var r = document.querySelector('#nav-simple [data-rub=accueil]');
    if (r) { var q = r.querySelector('.pastille'); if (!q) { q = document.createElement('span'); q.className = 'pastille'; q.id = 'past-ech-simple'; r.appendChild(q); } q.hidden = !n; q.textContent = n; q.title = n + ' échéance(s) à surveiller'; }
  }
  V.pastille = pastille;
  var vu = new MutationObserver(function () { pastille(); });
  function brancher() { var z = document.getElementById('vue'); if (z) vu.observe(z, {childList: true}); pastille(); }
  V.notifier = function () {
    var d = D(), n = C.notificationEcheances(d, O.auj()); if (!n) return null;
    var fait = false;
    if (window.socleDisque && socleDisque.notifier) { try { socleDisque.notifier(n.titre, n.texte); fait = true; } catch (e) { /* rien */ } }
    if (!fait && O.cadre && !O.cadre()) { O.toast('📅 ' + n.titre + ' — ' + n.texte, 'info'); fait = true; }
    if (!fait) O.toast('📅 ' + n.titre, 'info');
    C.noterNotificationEcheances(d, O.auj()); O.enregistrer();
    return n;
  };
  function demarrer() { brancher(); setTimeout(function () { try { V.notifier(); } catch (e) { /* rien */ } }, 2500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
