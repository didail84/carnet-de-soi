/*
 * Un chemin vers Soi — 1.17.0 : alertes d'échéances (sans interface, testé sous Node)
 *  1. date de péremption du matériel (trousse de secours, huiles essentielles…) + fin de vie déjà calculée ;
 *  2. abonnements et contrats de l'association : fin, reconduction, préavis, renouvellement ;
 *  3. fin de l'adhésion annuelle (31 août) : qui ne s'est pas réinscrit ;
 *  4. une seule liste d'échéances (alertes, vu, reporté), notification du jour, agenda ;
 *  5. réglages : délais, types ; 6. Excel, PDF, coût annuel des abonnements.
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT || !C.ajouterMois || !C.vieMateriel) return;
  var parId = C.parId, ajouterMois = C.ajouterMois;
  var ISO = /^\d{4}-\d{2}-\d{2}$/;
  function dateOK(s) { return typeof s === 'string' && ISO.test(s) && (!C.dateValide || C.dateValide(s)); }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  var MAX_PREAVIS = 365, MAX_JOURS = 365;

  /* ================== Réglages ================== */
  C.REGLAGES_DEFAUT.echeances = {jours1: 30, jours2: 7, peremption: true, materiel: true, abonnements: true, adhesions: true, notifier: true};
  C.BORNES_REGLAGES['echeances.jours1'] = [1, 180, 1];
  C.BORNES_REGLAGES['echeances.jours2'] = [0, 60, 1];
  function R(d) { var r = C.reglages(d).echeances; var j1 = +r.jours1 || 30, j2 = Math.min(+r.jours2 || 0, j1); return {jours1: j1, jours2: j2, peremption: r.peremption !== false, materiel: r.materiel !== false, abonnements: r.abonnements !== false, adhesions: r.adhesions !== false, notifier: r.notifier !== false}; }
  C.reglagesEcheances = R;

  /* ================== 1. Péremption du matériel ================== */
  /* La date est lue et contrôlée par nettoyer() de metier19 (champ « peremption ») */
  C.peremption = function (m, auj) {
    auj = auj || C.dateISO(new Date());
    if (!m || !dateOK(m.peremption)) return null;
    var j = C.ecartJours(auj, m.peremption);
    return {date: m.peremption, jours: j, depassee: j < 0};
  };

  /* ================== 2. Abonnements et contrats ================== */
  C.RYTHMES = {mois: {nom: 'Tous les mois', mois: 1}, trimestre: {nom: 'Tous les trimestres', mois: 3}, semestre: {nom: 'Tous les 6 mois', mois: 6}, annee: {nom: 'Tous les ans', mois: 12}, deuxans: {nom: 'Tous les 2 ans', mois: 24}, unique: {nom: 'Une seule fois', mois: 0}};
  C.CATEGORIES_ABO = {assurance: 'Assurance', salle: 'Location de salle', site: 'Site internet, nom de domaine', telephone: 'Téléphone, internet', logiciel: 'Logiciel, application', federation: 'Fédération, affiliation', banque: 'Banque', formation: 'Formation', autre: 'Autre'};
  var VERS_DEPENSE = {assurance: 'assurance', salle: 'salle', site: 'communication', telephone: 'communication', logiciel: 'communication', federation: 'autre', banque: 'banque', formation: 'formation', autre: 'autre'};
  C.categorieDepenseAbo = function (cat) { var c = VERS_DEPENSE[cat] || 'autre'; return C.CATEGORIES_DEPENSES && C.CATEGORIES_DEPENSES[c] ? c : 'autre'; };
  function entier(v, max, quoi) {
    if (v === '' || v == null) return 0;
    var n = C.nombre(v, max);
    if (n == null || Math.floor(n) !== n) throw new Error(quoi + ' impossible : ' + v + ' (de 0 à ' + max + ')');
    return n;
  }
  function nettoyerAbo(x, base) {
    x = x || {}; base = base || {};
    var g = function (k, def) { return x[k] !== undefined ? x[k] : (base[k] !== undefined ? base[k] : def); };
    var nom = String(g('nom', '')).trim().slice(0, 120);
    if (!nom) throw new Error('Donnez un nom à l’abonnement (ex. Assurance responsabilité civile)');
    var montant = g('montant', null);
    if (montant === '' || montant == null) montant = null;
    else { montant = C.montant(montant); if (montant == null) throw new Error('Montant impossible : ' + g('montant')); }
    var fin = String(g('fin', '') || '');
    if (fin && !dateOK(fin)) throw new Error('Date de fin impossible : ' + fin);
    var rythme = C.RYTHMES[g('rythme')] ? g('rythme') : 'annee';
    var cat = C.CATEGORIES_ABO[g('categorie')] ? g('categorie') : 'autre';
    var lien = String(g('lien', '') || '').trim().slice(0, 300);
    if (lien && !/^(https?:\/\/|mailto:|tel:)/i.test(lien)) lien = /^[\w.-]+\.[a-z]{2,}/i.test(lien) ? 'https://' + lien : '';
    return {
      nom: nom, fournisseur: String(g('fournisseur', '') || '').trim().slice(0, 120), categorie: cat, montant: montant, rythme: rythme,
      fin: fin, tacite: !!g('tacite', false) && rythme !== 'unique',
      preavisJours: entier(g('preavisJours', 0), MAX_PREAVIS, 'Préavis'),
      contact: String(g('contact', '') || '').trim().slice(0, 200), lien: lien,
      note: String(g('note', '') || '').slice(0, 500), actif: g('actif', true) !== false
    };
  }
  C.ajouterAbonnement = function (d, x) {
    if (!Array.isArray(d.abonnements)) d.abonnements = [];
    if (d.abonnements.length >= 500) throw new Error('Trop d’abonnements (500 au plus)');
    var a = nettoyerAbo(x); a.id = C.id('ab'); a.historique = [];
    d.abonnements.push(a); return a;
  };
  C.modifierAbonnement = function (d, id, x) {
    var a = parId(d.abonnements || [], id); if (!a) throw new Error('Abonnement introuvable');
    var n = nettoyerAbo(x, a); Object.keys(n).forEach(function (k) { a[k] = n[k]; }); return a;
  };
  C.supprimerAbonnement = function (d, id) {
    var n = (d.abonnements || []).length;
    d.abonnements = (d.abonnements || []).filter(function (a) { return a.id !== id; });
    return d.abonnements.length < n;
  };
  /* Avec reconduction automatique, une date passée avance d'un cycle tant qu'elle est passée */
  /* (toujours compté depuis la date d'origine : un contrat du 31 reste au 31 quand le mois le permet) */
  function cycles(a, auj) {
    var m = (C.RYTHMES[a.rythme] || {}).mois || 0, k = 0;
    if (a.tacite && m) while (ajouterMois(a.fin, k * m) < auj && k < 2400) k++;
    return k;
  }
  C.prochaineFin = function (a, auj) {
    auj = auj || C.dateISO(new Date());
    if (!a || !dateOK(a.fin)) return '';
    var m = (C.RYTHMES[a.rythme] || {}).mois || 0;
    return m ? ajouterMois(a.fin, cycles(a, auj) * m) : a.fin;
  };
  /* Dernier jour pour résilier (préavis) : seulement si le contrat se reconduit tout seul */
  C.dateResiliation = function (a, auj) {
    var f = C.prochaineFin(a, auj);
    if (!f || !a.tacite || !(a.preavisJours > 0)) return '';
    return C.ajouterJours(f, -a.preavisJours);
  };
  C.coutAnnuelAbo = function (a) {
    if (!a || a.actif === false || a.montant == null) return 0;
    var m = (C.RYTHMES[a.rythme] || {}).mois;
    if (!m) return 0;
    return C.arrondi(a.montant * 12 / m);
  };
  C.coutAbonnements = function (d) {
    var lignes = (d.abonnements || []).filter(function (a) { return a.actif !== false; }).map(function (a) { return {id: a.id, nom: a.nom, categorie: a.categorie, rythme: a.rythme, montant: a.montant, annuel: C.coutAnnuelAbo(a)}; });
    var parCat = {}; lignes.forEach(function (l) { parCat[l.categorie] = C.arrondi((parCat[l.categorie] || 0) + l.annuel); });
    var total = C.arrondi(lignes.reduce(function (s, l) { return s + l.annuel; }, 0));
    var sansMontant = lignes.filter(function (l) { return l.montant == null; }).map(function (l) { return l.nom; });
    return {lignes: lignes.sort(function (a, b) { return b.annuel - a.annuel; }), parCategorie: parCat, total: total, parMois: C.arrondi(total / 12), sansMontant: sansMontant};
  };
  /* « Renouvelé » : la date avance d'un cycle (depuis la prochaine fin), dépense notée si demandé */
  C.renouvelerAbonnement = function (d, id, opts, auj) {
    opts = opts || {}; auj = auj || C.dateISO(new Date());
    var a = parId(d.abonnements || [], id); if (!a) throw new Error('Abonnement introuvable');
    var m = (C.RYTHMES[a.rythme] || {}).mois || 0, avant = a.fin;
    var montant = opts.montant != null && opts.montant !== '' ? opts.montant : a.montant;
    if (opts.depense && (montant == null || C.montant(montant) == null)) throw new Error(montant == null ? 'Indiquez le montant payé' : 'Montant impossible : ' + montant);
    if (!m) { a.actif = false; }
    else if (!dateOK(a.fin)) a.fin = ajouterMois(auj, m);
    else a.fin = ajouterMois(a.fin, (cycles(a, auj) + 1) * m);
    var dep = null;
    if (opts.depense) {
      dep = C.ajouterDepense(d, {date: dateOK(opts.date) ? opts.date : auj, libelle: 'Abonnement — ' + a.nom, categorie: C.categorieDepenseAbo(a.categorie), montant: montant, mode: opts.mode || 'virement'});
    }
    if (!Array.isArray(a.historique)) a.historique = [];
    a.historique.unshift({date: auj, avant: avant, apres: a.fin, depenseId: dep ? dep.id : ''});
    a.historique = a.historique.slice(0, 30);
    return {abonnement: a, depense: dep};
  };

  /* ================== 3. Fin de l'adhésion annuelle ================== */
  C.adhesionsAFinir = function (d, auj) {
    auj = auj || C.dateISO(new Date());
    var saison = C.saison(auj), fin = C.bornesSaison(saison).fin, suivante = C.saison(C.ajouterJours(fin, 1));
    var ids = (d.adherents || []).filter(function (a) { return a.statut === 'actif' && C.adhesionAJour(d, a.id, saison) && !C.adhesionAJour(d, a.id, suivante); }).map(function (a) { return a.id; });
    return {fin: fin, saison: saison, suivante: suivante, ids: ids, debutAlerte: C.ajouterJours(fin, -61)};
  };

  /* ================== 4. Toutes les échéances ================== */
  C.TYPES_ECHEANCE = {peremption: 'Péremption', materiel: 'Matériel à changer', abonnement: 'Abonnement', resiliation: 'Date limite pour résilier', adhesion: 'Adhésions', echeance: 'Échéance'};
  C.FILTRES_ECHEANCE = {tout: 'Tout', materiel: 'Matériel', abonnements: 'Abonnements', adhesions: 'Adhésions', autres: 'Autres'};
  var FAMILLE = {peremption: 'materiel', materiel: 'materiel', abonnement: 'abonnements', resiliation: 'abonnements', adhesion: 'adhesions', echeance: 'autres'};
  C.familleEcheance = function (t) { return FAMILLE[t] || 'autres'; };
  function etatDe(d) { if (!d.echeancesEtat || typeof d.echeancesEtat !== 'object' || Array.isArray(d.echeancesEtat)) d.echeancesEtat = {}; return d.echeancesEtat; }
  /* Liste triée par date. alerte = à traiter maintenant (dans le délai, ni vue ni reportée) */
  C.echeances = function (d, auj, opts) {
    auj = auj || C.dateISO(new Date()); opts = opts || {};
    var r = R(d), out = [], et = d.echeancesEtat && typeof d.echeancesEtat === 'object' ? d.echeancesEtat : {};
    var horizon = C.ajouterJours(auj, opts.horizon != null ? opts.horizon : 365);
    function ajouter(o, fenetre) {
      if (!o.date || o.date > horizon) return;
      o.jours = C.ecartJours(auj, o.date);
      o.niveau = o.jours < 0 ? 'bad' : o.jours <= r.jours2 ? 'warn' : o.jours <= (fenetre || r.jours1) ? 'info' : 'ok';
      var e = et[o.cle] || {};
      o.vu = !!e.vu; o.reporte = e.reporte && e.reporte > auj ? e.reporte : '';
      o.alerte = o.niveau !== 'ok' && !o.vu && !o.reporte;
      out.push(o);
    }
    (d.materiel || []).forEach(function (m) {
      if (r.peremption) { var p = C.peremption(m, auj); if (p) ajouter({cle: 'per-' + m.id + '-' + p.date, type: 'peremption', date: p.date, titre: m.nom, detail: (p.depassee ? 'Périmé depuis le ' : 'Périme le ') + dfr(p.date) + (m.quantite > 1 ? ' — ' + m.quantite + ' pièces' : '') + (m.lieu ? ' — ' + m.lieu : ''), ref: {vue: 'yoga', sous: 'materiel', id: m.id}}); }
      if (r.materiel) {
        var v = C.vieMateriel(m, auj);
        if (m.etat === 'remplacer') ajouter({cle: 'vie-' + m.id + '-remplacer', type: 'materiel', date: v.fin && v.fin < auj ? v.fin : auj, titre: m.nom, detail: 'Noté « à remplacer »' + (m.quantite > 1 ? ' — ' + m.quantite + ' pièces' : ''), ref: {vue: 'yoga', sous: 'materiel', id: m.id}});
        else if (v.fin) ajouter({cle: 'vie-' + m.id + '-' + v.fin, type: 'materiel', date: v.fin, titre: m.nom, detail: 'Fin de vie estimée le ' + dfr(v.fin) + ' (achat + ' + v.duree + ' mois)' + (m.quantite > 1 ? ' — ' + m.quantite + ' pièces' : ''), ref: {vue: 'yoga', sous: 'materiel', id: m.id}});
      }
    });
    if (r.abonnements) (d.abonnements || []).forEach(function (a) {
      if (a.actif === false) return;
      var f = C.prochaineFin(a, auj); if (!f) return;
      var prix = a.montant != null ? ' — ' + C.euros(a.montant) : '';
      ajouter({cle: 'abo-' + a.id + '-' + f, type: 'abonnement', date: f, titre: a.nom, detail: (a.tacite ? 'Se renouvelle tout seul le ' : (f < auj ? 'Terminé depuis le ' : 'Se termine le ')) + dfr(f) + prix + (a.fournisseur ? ' — ' + a.fournisseur : ''), ref: {vue: 'echeances', sous: 'abonnements', id: a.id}, tacite: !!a.tacite});
      var lim = C.dateResiliation(a, auj);
      if (lim && lim >= auj) ajouter({cle: 'res-' + a.id + '-' + lim, type: 'resiliation', date: lim, titre: a.nom, detail: 'Dernier jour pour résilier avant le renouvellement du ' + dfr(f) + ' (préavis de ' + a.preavisJours + ' j)', ref: {vue: 'echeances', sous: 'abonnements', id: a.id}});
    });
    if (r.adhesions) {
      var ad = C.adhesionsAFinir(d, auj);
      if (ad.ids.length) ajouter({cle: 'adh-' + ad.saison, type: 'adhesion', date: ad.fin, titre: ad.ids.length + ' adhésion' + (ad.ids.length > 1 ? 's' : '') + ' ' + ad.saison + ' à renouveler', detail: 'Fin de la saison le ' + dfr(ad.fin) + ' : pas encore réinscrit' + (ad.ids.length > 1 ? 's' : '') + ' pour ' + ad.suivante, ref: {vue: 'echeances', sous: 'adhesions'}, ids: ad.ids}, Math.max(r.jours1, 61));
    }
    ((d.asso && d.asso.echeances) || []).forEach(function (e, i) {
      if (!e || !e.libelle || !dateOK(e.date)) return;
      ajouter({cle: 'ech-' + i + '-' + e.date, type: 'echeance', date: e.date, titre: e.libelle, detail: 'Le ' + dfr(e.date), ref: {vue: 'reglages'}});
    });
    return out.sort(function (a, b) { return (a.date + '|' + a.cle).localeCompare(b.date + '|' + b.cle); });
  };
  C.alertesEcheances = function (d, auj) { return C.echeances(d, auj).filter(function (e) { return e.alerte; }); };
  C.marquerEcheanceVue = function (d, cle, auj) {
    if (!cle) throw new Error('Échéance inconnue');
    etatDe(d)[String(cle).slice(0, 120)] = {vu: auj || C.dateISO(new Date())}; nettoyerEtat(d, auj);
  };
  C.reporterEcheance = function (d, cle, jours, auj) {
    auj = auj || C.dateISO(new Date());
    var n = C.nombre(jours, MAX_JOURS);
    if (!cle) throw new Error('Échéance inconnue');
    if (n == null || n < 1 || Math.floor(n) !== n) throw new Error('Report impossible : ' + jours + ' (de 1 à ' + MAX_JOURS + ' jours)');
    var date = C.ajouterJours(auj, n); etatDe(d)[String(cle).slice(0, 120)] = {reporte: date}; nettoyerEtat(d, auj); return date;
  };
  C.retablirEcheance = function (d, cle) { delete etatDe(d)[cle]; };
  /* On oublie les marques de plus d'un an (et on en garde 500 au plus) */
  function nettoyerEtat(d, auj) {
    var et = etatDe(d), lim = C.ajouterJours(auj || C.dateISO(new Date()), -400), k = Object.keys(et);
    k.forEach(function (c) { var e = et[c] || {}; var dt = e.vu || e.reporte; if (!dt || !dateOK(dt) || dt < lim) delete et[c]; });
    k = Object.keys(et); k.sort(function (a, b) { return String(et[a].vu || et[a].reporte).localeCompare(String(et[b].vu || et[b].reporte)); }).slice(0, Math.max(0, k.length - 500)).forEach(function (c) { delete et[c]; });
  }
  C.nettoyerEtatEcheances = nettoyerEtat;

  /* Notification Windows : une fois par jour, s'il y a des alertes */
  C.notificationEcheances = function (d, auj) {
    auj = auj || C.dateISO(new Date());
    if (!R(d).notifier || d.echeancesNotif === auj) return null;
    var l = C.alertesEcheances(d, auj); if (!l.length) return null;
    var txt = l.slice(0, 3).map(function (e) { return e.titre + ' : ' + (e.jours < 0 ? 'dépassé (' + dfr(e.date) + ')' : e.jours === 0 ? 'aujourd’hui' : 'dans ' + e.jours + ' j'); }).join(' · ') + (l.length > 3 ? ' · et ' + (l.length - 3) + ' autre(s)' : '');
    return {titre: l.length + ' échéance' + (l.length > 1 ? 's' : '') + ' à surveiller', texte: txt, nombre: l.length};
  };
  C.noterNotificationEcheances = function (d, auj) { d.echeancesNotif = auj || C.dateISO(new Date()); };

  /* « À faire aujourd'hui » de l'accueil */
  var accueilBase = C.accueil;
  if (accueilBase && !accueilBase.__v117) {
    C.accueil = function (d, auj) {
      var r = accueilBase.apply(this, arguments); if (!r || !Array.isArray(r.aFaire)) return r;
      var n = C.alertesEcheances(d, auj || C.dateISO(new Date())).length;
      if (n) r.aFaire.push({cle: 'echeances', n: n, libelle: n > 1 ? 'échéances à surveiller (péremption, abonnements…)' : 'échéance à surveiller (péremption, abonnement…)', vue: 'echeances', sous: 'alertes'});
      return r;
    };
    C.accueil.__v117 = true;
  }

  /* Agenda Google / Outlook : les échéances en rendez-vous « journée entière » (à cocher) */
  if (C.ELEMENTS_AGENDA && !C.ELEMENTS_AGENDA.echeances) C.ELEMENTS_AGENDA.echeances = 'Échéances (péremption, abonnements, adhésions)';
  var agendaBase = C.evenementsAgenda;
  if (agendaBase && !agendaBase.__v117) {
    C.evenementsAgenda = function (d, du, au, Rg) {
      var out = agendaBase.apply(this, arguments);
      var el = (Rg || (C.reglages ? C.reglages(d).agenda : {})).elements || [];
      if (el.indexOf('echeances') < 0) return out;
      C.echeances(d, du, {horizon: Math.max(0, C.ecartJours(du, au))}).forEach(function (e) {
        if (e.date < du || e.date > au) return;
        var t = {peremption: '⚠ Périme : ', materiel: '🔧 À changer : ', abonnement: '🔁 ', resiliation: '✂ Dernier jour pour résilier : ', adhesion: '🪪 ', echeance: '📌 '}[e.type] || '';
        out['ech-' + e.cle] = {titre: t + e.titre, date: e.date, journee: true, debut: '', fin: '', finDate: C.ajouterJours(e.date, 1), lieu: '', description: e.detail + '\nAjouté par Un chemin vers Soi.'};
      });
      return out;
    };
    C.evenementsAgenda.__v117 = true;
  }

  /* ================== 6. Excel ================== */
  if (C.TABLEAUX_EXCEL) { C.TABLEAUX_EXCEL.echeances = 'Échéances (péremption, abonnements, adhésions)'; C.TABLEAUX_EXCEL.abonnements = 'Abonnements et contrats'; }
  if (C.EXCEL_PERSONNEL) C.EXCEL_PERSONNEL.echeances = true;
  var excelBase = C.tableauExcel;
  if (excelBase && !excelBase.__v117) {
    C.tableauExcel = function (d, type, o, auj) {
      auj = auj || C.dateISO(new Date());
      if (type === 'echeances') {
        var l = C.echeances(d, auj).map(function (e) {
          var noms = e.ids ? e.ids.map(function (id) { var a = parId(d.adherents, id); return a ? C.nomComplet(a) : ''; }).filter(Boolean).join(', ') : '';
          return [dfr(e.date), C.TYPES_ECHEANCE[e.type], e.titre, e.detail + (noms ? ' : ' + noms : ''), e.jours, e.jours < 0 ? 'Dépassé' : e.vu ? 'Vu' : e.reporte ? 'Reporté au ' + dfr(e.reporte) : e.alerte ? 'À traiter' : 'À venir'];
        });
        return {fichier: 'Échéances ' + dfr(auj).replace(/\//g, '-'), feuilles: [{nom: 'Échéances', lignes: [['Date', 'Type', 'Quoi', 'Détail', 'Dans (jours)', 'État']].concat(l)}]};
      }
      if (type === 'abonnements') {
        var c = C.coutAbonnements(d);
        var a = (d.abonnements || []).map(function (x) { return [x.nom, x.fournisseur, C.CATEGORIES_ABO[x.categorie], x.montant == null ? '' : x.montant, C.RYTHMES[x.rythme].nom, C.coutAnnuelAbo(x), dfr(C.prochaineFin(x, auj)), x.tacite ? 'Oui' : 'Non', x.preavisJours || '', dfr(C.dateResiliation(x, auj)), x.actif === false ? 'Arrêté' : 'En cours', x.contact, x.lien]; });
        return {fichier: 'Abonnements ' + dfr(auj).replace(/\//g, '-'), feuilles: [{nom: 'Abonnements', lignes: [['Nom', 'Fournisseur', 'Catégorie', 'Montant (€)', 'Rythme', 'Coût par an (€)', 'Prochaine échéance', 'Reconduction auto', 'Préavis (j)', 'Résilier avant le', 'État', 'Contact', 'Lien']].concat(a).concat([[], ['Total par an', '', '', '', '', c.total], ['Soit par mois', '', '', '', '', c.parMois]])}]};
      }
      return excelBase.apply(this, arguments);
    };
    C.tableauExcel.__v117 = true;
  }

  /* Modèle de message pour la réadhésion */
  if (C.MODELES_CONTACT && !C.MODELES_CONTACT.some(function (m) { return m.id === 'readhesion'; }))
    C.MODELES_CONTACT.splice(C.MODELES_CONTACT.length - 1, 0, {id: 'readhesion', titre: 'Renouveler l’adhésion', sujet: 'Votre adhésion à {association}', texte: 'Bonjour {prénom},\n\nVotre adhésion à l’association se termine le 31 août. Pour continuer à pratiquer à la rentrée, pensez à la renouveler : je peux vous envoyer le bulletin ou un lien de paiement.\n\nMerci et belle pratique,\n{signature}'});

  /* ================== Comment faire ? ================== */
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'echeances'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'echeances', q: 'Comment être prévenue d’une péremption ou de la fin d’un abonnement ?', mots: 'echeance peremption perime abonnement contrat assurance renouvellement resilier preavis alerte adhesion fin', etapes: ['Matériel : dans Le yoga › Matériel, ouvrez une ligne et remplissez « Périme le ».', 'Abonnements : Échéances › Abonnements › + Ajouter (date de fin, reconduction, préavis).', 'Les alertes arrivent 30 jours puis 7 jours avant (réglable), sur l’accueil, dans la barre de gauche et en notification Windows.', 'Pour chaque alerte : « Vu », « Reporter » ou « Renouvelé ».'], aller: {vue: 'echeances'}});

  /* ================== Exemple fictif ================== */
  var exempleBase = C.exemple;
  if (exempleBase && !exempleBase.__v117) {
    C.exemple = function () {
      var d = exempleBase.apply(this, arguments);
      if (d && Array.isArray(d.materiel) && !d.materiel.some(function (m) { return m.peremption; })) {
        C.ajouterMateriel(d, {type: 'autre', nom: 'Trousse de secours', quantite: 1, etat: 'bon', achat: '2025-01-10', peremption: '2027-01-05', lieu: 'Sac de Sarah', note: 'Désinfectant et compresses à remplacer'});
        C.ajouterMateriel(d, {type: 'autre', nom: 'Huile essentielle de lavande', quantite: 2, etat: 'bon', prix: 6.5, achat: '2024-06-01', peremption: '2026-11-30', lieu: 'Placard de la salle'});
      }
      if (d && (!Array.isArray(d.abonnements) || !d.abonnements.length)) {
        d.abonnements = [];
        C.ajouterAbonnement(d, {nom: 'Assurance responsabilité civile', fournisseur: 'Assureur de l’association', categorie: 'assurance', montant: 145, rythme: 'annee', fin: '2027-09-15', tacite: true, preavisJours: 60});
        C.ajouterAbonnement(d, {nom: 'Hébergement du site et nom de domaine', fournisseur: 'Hébergeur', categorie: 'site', montant: 72, rythme: 'annee', fin: '2027-01-02', tacite: false, lien: 'https://yoga-therapie-04.fr'});
        C.ajouterAbonnement(d, {nom: 'Forfait téléphone', fournisseur: 'Opérateur', categorie: 'telephone', montant: 9.99, rythme: 'mois', fin: '2026-12-28', tacite: true});
      }
      return d;
    };
    C.exemple.__v117 = true;
  }

  /* ================== Migration (données 14) ================== */
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v117) {
    C.migrer = function (dd) {
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object') {
        if (!Array.isArray(x.abonnements)) x.abonnements = [];
        x.abonnements = x.abonnements.filter(function (a) { return a && typeof a === 'object'; }).map(function (a) {
          var n; try { n = nettoyerAbo(a); } catch (e) { return null; }
          n.id = typeof a.id === 'string' && a.id ? a.id : C.id('ab');
          n.historique = Array.isArray(a.historique) ? a.historique.filter(function (h) { return h && typeof h === 'object'; }).slice(0, 30) : [];
          return n;
        }).filter(Boolean).slice(0, 500);
        if (!x.echeancesEtat || typeof x.echeancesEtat !== 'object' || Array.isArray(x.echeancesEtat)) x.echeancesEtat = {};
        if (typeof x.echeancesNotif !== 'string' || !ISO.test(x.echeancesNotif)) x.echeancesNotif = '';
        (x.materiel || []).forEach(function (m) { if (m && m.peremption !== undefined && !dateOK(m.peremption)) m.peremption = ''; });
        x.version = C.VERSION_DONNEES;
      }
      return r;
    };
    C.migrer.__v117 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
