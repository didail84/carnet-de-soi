/*
 * Un chemin vers Soi — 1.13.0 : inscriptions aux séances par Google Sheet (sans interface, testé sous Node)
 *  1. lecture de la feuille (liaison Google dans l'application de bureau, ou fichier / copier-coller partout) ;
 *  2. rapprochement des personnes (mail, téléphone, nom, choix mémorisés) ;
 *  3. rapprochement des séances (date, heure, nom du cours ou du lieu) ;
 *  4. réservations sans doublon, liste d'attente, lignes effacées → annulation proposée ;
 *  7. tableau des places restantes à écrire dans un onglet à part de la feuille ;
 *  8. message WhatsApp avec le lien de la feuille et les places de la semaine, rappel hebdomadaire.
 * Formats reconnus : une ligne par inscription (formulaire Google, feuille simple) ou une grille
 * (une colonne par séance, les noms dessous — ou une ligne par séance, les noms à droite).
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT || !C.OPTIONS) return;
  var parId = C.parId;

  /* ================== Option et réglages ================== */
  C.OPTIONS.gsheet = {titre: 'Inscriptions par Google Sheet', aide: 'Les élèves s’inscrivent aux séances sur une feuille Google : le logiciel la relit, reconnaît les personnes et les cours, réserve les places et peut envoyer la feuille par WhatsApp.'};
  C.REGLAGES_DEFAUT.options.gsheet = false;
  C.REGLAGES_DEFAUT.gsheet = {
    lien: '', onglet: '', lienEnvoi: '', format: 'auto',
    colNom: '', colPrenom: '', colMail: '', colTel: '', colDate: '', colHeure: '', colCours: '', colAnnule: '',
    auto: true, minutes: 15, annulerEfface: true,
    ecrire: false, ongletPlaces: 'Places – Un chemin vers Soi',
    semaines: 1, message: '', rappelJour: 'aucun'
  };
  C.BORNES_REGLAGES['gsheet.minutes'] = [5, 240, 5];
  C.BORNES_REGLAGES['gsheet.semaines'] = [1, 6, 1];
  C.FORMATS_FEUILLE = {auto: 'Reconnaître tout seul', lignes: 'Une ligne par inscription (formulaire Google…)', grille: 'Une colonne par séance, les noms dessous', grilleLignes: 'Une ligne par séance, les noms à droite'};
  C.JOURS_RAPPEL = {aucun: 'Pas de rappel', 1: 'Lundi', 2: 'Mardi', 3: 'Mercredi', 4: 'Jeudi', 5: 'Vendredi', 6: 'Samedi', 7: 'Dimanche'};
  C.CHOIX_REGLAGES['gsheet.format'] = C.FORMATS_FEUILLE;
  C.CHOIX_REGLAGES['gsheet.rappelJour'] = C.JOURS_RAPPEL;

  /* Identifiant d'une feuille Google à partir de son lien (ou de l'identifiant collé tel quel) */
  C.idFeuille = function (lien) {
    var s = String(lien == null ? '' : lien).trim(); if (!s) return '';
    var m = /^https:\/\/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,100})(?:[\/?#]|$)/.exec(s);
    if (m) return m[1];
    return /^[A-Za-z0-9_-]{25,100}$/.test(s) ? s : '';
  };
  C.lienFeuille = function (lien) { var id = C.idFeuille(lien); return id ? 'https://docs.google.com/spreadsheets/d/' + id + '/edit' : ''; };
  /* Lien envoyé aux élèves : formulaire Google ou feuille (https seulement, domaines Google) */
  C.lienEnvoiValide = function (u) {
    if (!u) return true;
    try { var x = new URL(String(u)); return x.protocol === 'https:' && /^(docs\.google\.com|forms\.gle|goo\.gl|sheets\.google\.com)$/.test(x.hostname); } catch (e) { return false; }
  };
  var verifBase = C.verifierReglage;
  C.verifierReglage = function (chemin, v) {
    var r = verifBase.apply(this, arguments);
    if (chemin === 'gsheet.lien') { r = String(r).trim(); if (r && !C.idFeuille(r)) throw new Error('Lien de feuille Google attendu (https://docs.google.com/spreadsheets/d/…)'); if (r) r = C.lienFeuille(r); }
    if (chemin === 'gsheet.lienEnvoi') { r = String(r).trim(); if (!C.lienEnvoiValide(r)) throw new Error('Lien Google attendu (feuille docs.google.com ou formulaire forms.gle)'); }
    if (chemin === 'gsheet.onglet' || chemin === 'gsheet.ongletPlaces') { r = String(r).trim().slice(0, 90); if (/[\[\]*?\/\\:]/.test(r)) throw new Error('Nom d’onglet sans [ ] * ? / \\ :'); if (chemin === 'gsheet.ongletPlaces' && !r) throw new Error('Donnez un nom à l’onglet des places'); }
    if (/^gsheet\.col/.test(chemin)) r = String(r).trim().slice(0, 80);
    if (chemin === 'gsheet.message') r = String(r).slice(0, 600);
    return r;
  };

  /* ================== Lecture du contenu ================== */
  /* Texte CSV ou copié-collé (tabulations) → tableau de lignes */
  C.lireTableau = function (texte) {
    var t = String(texte == null ? '' : texte).replace(/^﻿/, '');
    if (t.length > 5e6) throw new Error('Contenu trop gros (5 Mo au plus)');
    var premiere = t.split(/\r?\n/)[0] || '';
    var sep = premiere.indexOf('\t') >= 0 ? '\t' : (premiere.split(';').length > premiere.split(',').length ? ';' : ',');
    var lignes = [], ligne = [], champ = '', guil = false;
    for (var i = 0; i < t.length; i++) {
      var ch = t[i];
      if (guil) { if (ch === '"') { if (t[i + 1] === '"') { champ += '"'; i++; } else guil = false; } else champ += ch; continue; }
      if (ch === '"' && champ === '') { guil = true; continue; }
      if (ch === sep) { ligne.push(champ); champ = ''; continue; }
      if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; ligne.push(champ); lignes.push(ligne); ligne = []; champ = ''; continue; }
      champ += ch;
    }
    if (champ !== '' || ligne.length) { ligne.push(champ); lignes.push(ligne); }
    return C.tableauPropre(lignes);
  };
  /* Valeurs (API, Excel, texte) → lignes de textes nettoyés, lignes vides retirées en fin */
  C.tableauPropre = function (valeurs) {
    if (!Array.isArray(valeurs)) throw new Error('Tableau attendu');
    var r = valeurs.slice(0, 5000).map(function (l) {
      return (Array.isArray(l) ? l : [l]).slice(0, 60).map(function (v) {
        if (v === null || v === undefined) return '';
        if (typeof v === 'number') return isFinite(v) ? String(v) : '';
        if (v instanceof Date) return isNaN(v.getTime()) ? '' : C.dateISO(v);
        return String(v).replace(/\s+/g, ' ').trim().slice(0, 300);
      });
    });
    while (r.length && r[r.length - 1].every(function (x) { return !x; })) r.pop();
    return r;
  };

  /* ---------- Dates et heures écrites à la main ---------- */
  var MOIS = {janv: 1, janvier: 1, jan: 1, fev: 2, fevr: 2, fevrier: 2, mars: 3, mar: 3, avr: 4, avril: 4, mai: 5, juin: 6, juil: 7, juillet: 7, aout: 8, sept: 9, sep: 9, septembre: 9, oct: 10, octobre: 10, nov: 11, novembre: 11, dec: 12, decembre: 12};
  function sansAccents(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  C.normaliserNom = function (s) { return sansAccents(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
  function valide(a, m, j) { var d = new Date(Date.UTC(a, m - 1, j)); return d.getUTCFullYear() === a && d.getUTCMonth() === m - 1 && d.getUTCDate() === j; }
  function iso(a, m, j) { return a + '-' + (m < 10 ? '0' : '') + m + '-' + (j < 10 ? '0' : '') + j; }
  /* Année la plus proche de la date du jour (± 6 mois) quand elle n'est pas écrite */
  function anneeProche(m, j, auj) {
    var a0 = +String(auj || C.dateISO(new Date())).slice(0, 4), best = '', ecart = Infinity;
    [a0 - 1, a0, a0 + 1].forEach(function (a) { if (!valide(a, m, j)) return; var e = Math.abs(C.ecartJours(auj, iso(a, m, j))); if (e < ecart) { ecart = e; best = iso(a, m, j); } });
    return best;
  }
  C.lireDateFeuille = function (v, auj) {
    var s = String(v == null ? '' : v).trim(); if (!s) return '';
    auj = auj || C.dateISO(new Date());
    var m;
    if (/^\d{5}(\.\d+)?$/.test(s)) { var n = Math.floor(+s); if (n > 30000 && n < 80000) { var d0 = new Date(Date.UTC(1899, 11, 30) + n * 86400000); return d0.toISOString().slice(0, 10); } return ''; }
    if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) return valide(+m[1], +m[2], +m[3]) ? iso(+m[1], +m[2], +m[3]) : '';
    if ((m = /(?:^|[^\d])(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?(?![\d\/])/.exec(' ' + s))) {
      var j = +m[1], mo = +m[2], a = m[3] ? +m[3] : 0; if (a && a < 100) a += 2000;
      if (a) return valide(a, mo, j) ? iso(a, mo, j) : '';
      return mo >= 1 && mo <= 12 ? anneeProche(mo, j, auj) : '';
    }
    var t = C.normaliserNom(s);
    if ((m = /(?:^|\s)(\d{1,2})(?:er)?\s+([a-z]{3,9})(?:\s+(\d{4}))?(?:\s|$)/.exec(t)) && MOIS[m[2]]) {
      var a2 = m[3] ? +m[3] : 0; if (a2) return valide(a2, MOIS[m[2]], +m[1]) ? iso(a2, MOIS[m[2]], +m[1]) : '';
      return anneeProche(MOIS[m[2]], +m[1], auj);
    }
    return '';
  };
  C.lireHeureFeuille = function (v) {
    var s = String(v == null ? '' : v).toLowerCase(), m = /(?:^|[^\d])([01]?\d|2[0-3])\s*(?:h|:)\s*([0-5]\d)?(?![\d])/.exec(' ' + s.replace(/(\d{1,2})[\/.\-]\d{1,2}([\/.\-]\d{2,4})?/g, ' '));
    if (!m) return '';
    return (m[1].length === 1 ? '0' : '') + m[1] + ':' + (m[2] || '00');
  };

  /* ---------- Colonnes ---------- */
  var MOTS = {
    horodatage: /horodat|timestamp|soumis|envoye le|reponse le/,
    nomComplet: /nom (et|&) prenom|prenom (et|&) nom|nom complet|participant|eleve|personne|qui |^qui$|^nom prenom$|^prenom nom$|inscrit/,
    prenom: /prenom|first ?name/,
    nom: /^nom\b|nom de famille|last ?name|^name$/,
    mail: /mail|courriel/,
    tel: /tel|portable|mobile|whatsapp|numero/,
    date: /date|jour|quand/,
    heure: /heure|horaire/,
    cours: /cours|seance|creneau|atelier|lieu|choix/,
    annule: /annul|desist|absent|desinscri/
  };
  var COLS = ['nom', 'prenom', 'mail', 'tel', 'date', 'heure', 'cours', 'annule'];
  /* Colonne donnée par sa lettre (B, AA) ou par son titre */
  C.indexColonne = function (entetes, v) {
    var s = String(v == null ? '' : v).trim(); if (!s) return -1;
    if (/^[A-Za-z]{1,2}$/.test(s) && !entetes.some(function (e) { return C.normaliserNom(e) === C.normaliserNom(s); })) {
      var n = 0; s.toUpperCase().split('').forEach(function (c) { n = n * 26 + (c.charCodeAt(0) - 64); }); return n - 1;
    }
    var k = C.normaliserNom(s);
    for (var i = 0; i < entetes.length; i++) if (C.normaliserNom(entetes[i]) === k) return i;
    return -1;
  };
  function devinerColonnes(entetes) {
    var c = {}, pris = {};
    ['horodatage', 'annule', 'mail', 'tel', 'nomComplet', 'prenom', 'nom', 'heure', 'date', 'cours'].forEach(function (k) {
      for (var i = 0; i < entetes.length; i++) {
        if (pris[i]) continue;
        var e = C.normaliserNom(entetes[i]); if (!e) continue;
        if (k === 'nom' && /prenom/.test(e)) continue;
        if (k === 'date' && MOTS.horodatage.test(e)) continue;
        if (MOTS[k].test(e)) { c[k] = i; pris[i] = true; break; }
      }
    });
    return c;
  }
  function estDate(v, auj) { return !!C.lireDateFeuille(v, auj); }

  /* Format de la feuille et colonnes, à partir des réglages (réglage vide = reconnu tout seul) */
  C.analyserFeuille = function (lignes, reglages, auj) {
    auj = auj || C.dateISO(new Date());
    var r = reglages || C.REGLAGES_DEFAUT.gsheet, T = C.tableauPropre(lignes || []);
    var debut = 0; while (debut < T.length && T[debut].every(function (x) { return !x; })) debut++;
    var out = {format: '', colonnes: {}, inscriptions: [], ignorees: [], entetes: T[debut] || [], lignes: T.length};
    if (debut >= T.length) { out.format = 'vide'; return out; }
    var ent = T[debut], corps = T.slice(debut + 1);
    var datesEnTete = ent.filter(function (x) { return estDate(x, auj); }).length;
    var datesColA = corps.filter(function (l) { return estDate(l[0], auj); }).length;
    var dv = devinerColonnes(ent), largeur = ent.filter(Boolean).length;
    /* une ligne par séance : dates en colonne A et des lignes plus longues que les titres (ou aucun titre de nom) */
    var grilleL = datesColA >= 2 && corps.some(function (l) { return l.slice(1).filter(Boolean).length >= 2; }) &&
      (corps.some(function (l) { return l.filter(Boolean).length > largeur; }) || (dv.nom === undefined && dv.nomComplet === undefined && dv.prenom === undefined && dv.mail === undefined));
    var f = r.format && r.format !== 'auto' ? r.format : datesEnTete >= 2 ? 'grille' : grilleL ? 'grilleLignes' : 'lignes';
    out.format = f;
    function ajouter(o, ligne) {
      o.ligne = ligne + 1;
      o.nomComplet = (o.nomComplet || [o.prenom, o.nom].filter(Boolean).join(' ')).trim();
      if (!o.nomComplet && !o.mail && !o.tel) { out.ignorees.push({ligne: o.ligne, raison: 'sans nom'}); return; }
      if (!o.date) { out.ignorees.push({ligne: o.ligne, raison: 'date illisible', texte: o.texteSeance || ''}); return; }
      if (/^(complet|annule|annulee|pas de cours|ferme|vacances|x+|-+|\.+)$/.test(C.normaliserNom(o.nomComplet))) return;
      o.cle = C.cleInscription(o);
      if (out.inscriptions.some(function (x) { return x.cle === o.cle; })) return;   // même personne, même séance, écrite deux fois
      out.inscriptions.push(o);
    }
    function decouperNom(s) {
      var m = /([^\s@]+@[^\s@]+\.[a-z]{2,})/i.exec(s), mail = m ? m[1].toLowerCase() : '';
      var t = /((?:\+|00)?\d[\d .-]{7,}\d)/.exec(s), tel = t ? t[1] : '';
      var nom = s.replace(mail, '').replace(tel, '').replace(/[()\[\],;]+/g, ' ').replace(/\s+/g, ' ').trim();
      return {nomComplet: nom, mail: mail, tel: tel};
    }
    if (f === 'grille') {
      ent.forEach(function (e, j) {
        var dt = C.lireDateFeuille(e, auj); if (!dt) return;
        var h = C.lireHeureFeuille(e);
        corps.forEach(function (l, i) { var v = l[j]; if (v) ajouter(Object.assign(decouperNom(v), {date: dt, heure: h, cours: e, texteSeance: e}), debut + 1 + i); });
      });
      return out;
    }
    if (f === 'grilleLignes') {
      [ent].concat(corps).forEach(function (l, i) {
        var dt = C.lireDateFeuille(l[0], auj); if (!dt) return;
        var h = C.lireHeureFeuille(l[0]) || C.lireHeureFeuille(l[1]), txt = l[0] + (l[1] && !C.lireHeureFeuille(l[1]) ? '' : ' ' + (l[1] || ''));
        l.slice(1).forEach(function (v) { if (v && !(C.lireHeureFeuille(v) && v.length <= 8)) ajouter(Object.assign(decouperNom(v), {date: dt, heure: h, cours: txt, texteSeance: txt}), debut + i); });
      });
      return out;
    }
    /* Une ligne par inscription */
    var dev = devinerColonnes(ent), col = {};
    COLS.forEach(function (k) {
      var choisi = r['col' + k.charAt(0).toUpperCase() + k.slice(1)];
      col[k] = choisi ? C.indexColonne(ent, choisi) : (dev[k] !== undefined ? dev[k] : -1);
    });
    if (!r.colNom && dev.nomComplet !== undefined && dev.nom === undefined) col.nom = dev.nomComplet;
    col.nomComplet = dev.nomComplet !== undefined && !r.colNom ? dev.nomComplet : -1;
    if (col.nomComplet >= 0 && col.nom === col.nomComplet) col.nom = -1;
    if (col.date < 0 && col.cours >= 0) col.date = col.cours;
    out.colonnes = col;
    if (col.date < 0) { out.format = 'inconnu'; out.erreur = 'Colonne des dates introuvable : choisissez-la dans « Liaison et colonnes ».'; return out; }
    if (col.nom < 0 && col.nomComplet < 0 && col.prenom < 0 && col.mail < 0) { out.format = 'inconnu'; out.erreur = 'Colonne des noms introuvable : choisissez-la dans « Liaison et colonnes ».'; return out; }
    corps.forEach(function (l, i) {
      var g = function (k) { return col[k] >= 0 ? (l[col[k]] || '') : ''; };
      if (!l.some(Boolean)) return;
      var annule = /^(oui|x|annule|annulee|yes|absent|absente|1)$/.test(C.normaliserNom(g('annule')));
      if (annule) return;
      var base = {nom: g('nom'), prenom: g('prenom'), nomComplet: g('nomComplet'), mail: g('mail').toLowerCase(), tel: g('tel')};
      if (col.nom >= 0 && col.prenom < 0 && col.nomComplet < 0) { base.nomComplet = base.nom; base.nom = ''; }
      /* Une case peut contenir plusieurs séances (cases à cocher d'un formulaire) */
      var texte = g('date'), morceaux = texte.split(/\s*[;\n]\s*|,\s+(?=\D*\d{1,2}[\/.\-]\d{1,2}|(?:lun|mar|mer|jeu|ven|sam|dim))/i).filter(Boolean);
      if (!morceaux.length) morceaux = [texte];
      morceaux.forEach(function (m) {
        var dt = C.lireDateFeuille(m, auj), h = C.lireHeureFeuille(m) || C.lireHeureFeuille(g('heure'));
        var cours = [col.cours >= 0 && col.cours !== col.date ? g('cours') : '', m].filter(Boolean).join(' ');
        ajouter(Object.assign({}, base, {date: dt, heure: h, cours: cours, texteSeance: m}), debut + 1 + i);
      });
    });
    return out;
  };
  /* Clé stable d'une inscription : personne + jour + heure (ou texte de la séance) */
  C.cleInscription = function (o) {
    var qui = C.normaliserNom(o.nomComplet || [o.prenom, o.nom].join(' ')) || String(o.mail || '').toLowerCase() || String(C.numeroWhatsApp ? C.numeroWhatsApp(o.tel) : o.tel);
    return qui + '|' + o.date + '|' + (o.heure || C.normaliserNom(o.texteSeance || o.cours || '').slice(0, 40));
  };

  /* ================== 2. Rapprochement des personnes ================== */
  function nomsAdherent(a) { return {complet: C.normaliserNom((a.prenom || '') + ' ' + (a.nom || '')), prenom: C.normaliserNom(a.prenom), nom: C.normaliserNom(a.nom)}; }
  function memesMots(x, y) { var a = x.split(' ').filter(Boolean).sort().join(' '), b = y.split(' ').filter(Boolean).sort().join(' '); return !!a && a === b; }
  C.rapprocherPersonne = function (d, ins) {
    d.gsheet = d.gsheet || {};
    var memo = (d.gsheet.correspondances || {}), cle = C.normaliserNom(ins.nomComplet);
    var vivants = d.adherents.filter(function (a) { return a.statut !== 'supprime'; });
    if (cle && memo[cle] && parId(d.adherents, memo[cle])) return {adherentId: memo[cle], sur: true, raison: 'choix mémorisé', candidats: []};
    if (ins.mail) { var pm = vivants.filter(function (a) { return a.mail && String(a.mail).toLowerCase().trim() === ins.mail; }); if (pm.length === 1) return {adherentId: pm[0].id, sur: true, raison: 'mail', candidats: []}; }
    var tel = C.numeroWhatsApp ? C.numeroWhatsApp(ins.tel) : '';
    if (tel) { var pt = vivants.filter(function (a) { return C.numeroWhatsApp(a.tel) === tel; }); if (pt.length === 1) return {adherentId: pt[0].id, sur: true, raison: 'téléphone', candidats: []}; }
    if (!cle) return {adherentId: '', sur: false, raison: 'sans nom', candidats: []};
    var exact = vivants.filter(function (a) { return memesMots(nomsAdherent(a).complet, cle); });
    if (exact.length === 1) return {adherentId: exact[0].id, sur: true, raison: 'nom', candidats: []};
    if (exact.length > 1) return {adherentId: '', sur: false, raison: 'homonymes', candidats: exact.map(function (a) { return a.id; })};
    /* « Claire F. », « Claire » : proposé, jamais choisi tout seul */
    var mots = cle.split(' ');
    var proches = vivants.filter(function (a) {
      var n = nomsAdherent(a);
      if (mots.length === 1) return mots[0] === n.prenom || mots[0] === n.nom;
      return (mots[0] === n.prenom && n.nom.indexOf(mots[1]) === 0) || (mots[1] === n.prenom && n.nom.indexOf(mots[0]) === 0) || (mots.indexOf(n.prenom) >= 0 && mots.indexOf(n.nom) >= 0);
    });
    return {adherentId: '', sur: false, raison: proches.length ? 'à confirmer' : 'inconnue', candidats: proches.map(function (a) { return a.id; }).slice(0, 6)};
  };

  /* ================== 3. Rapprochement des séances ================== */
  var MOTS_VIDES = ['salle', 'gite', 'foyer', 'maison', 'centre', 'chez', 'route', 'chemin', 'place', 'avenue', 'plein', 'yoga', 'cours', 'hatha', 'drome', 'alpes', 'haute', 'provence'];
  function minutes(h) { var p = String(h || '').split(':'); return p.length === 2 ? +p[0] * 60 + +p[1] : NaN; }
  C.rapprocherSeance = function (d, ins) {
    if (!ins.date) return {seanceId: '', sur: false, raison: 'date illisible', candidats: []};
    C.genererSeances(d, ins.date, ins.date);
    var l = d.seances.filter(function (s) { return s.date === ins.date; });
    if (!l.length) return {seanceId: '', sur: false, raison: 'pas de cours ce jour-là', candidats: []};
    if (ins.heure) {
      var mh = minutes(ins.heure), parH = l.filter(function (s) { return Math.abs(minutes(C.heureSeance(d, s)) - mh) <= 20; });
      if (parH.length) l = parH; else return {seanceId: '', sur: false, raison: 'pas de cours à ' + ins.heure.replace(':', 'h'), candidats: l.map(function (s) { return s.id; })};
    }
    if (l.length > 1) {
      var txt = ' ' + C.normaliserNom(ins.cours || ins.texteSeance) + ' ';
      var parT = l.filter(function (s) {
        var c = parId(d.cours, s.coursId) || {}, lieu = parId(d.lieux, c.lieuId) || {};
        var n = C.normaliserNom(c.nom);
        if (n && n.length > 2 && txt.indexOf(' ' + n + ' ') >= 0) return true;
        /* lieu : un mot marquant suffit (« Sisteron », « Séderon », « Amrita ») */
        return C.normaliserNom([lieu.nom, lieu.adresse].join(' ')).split(' ').some(function (m) { return m.length >= 4 && MOTS_VIDES.indexOf(m) < 0 && txt.indexOf(' ' + m + ' ') >= 0; });
      });
      if (parT.length) l = parT;
    }
    if (l.length > 1) return {seanceId: '', sur: false, raison: 'plusieurs cours ce jour-là', candidats: l.map(function (s) { return s.id; })};
    var s = l[0];
    if (s.annulee) return {seanceId: s.id, sur: false, raison: 'cours annulé', candidats: [s.id], annulee: true};
    return {seanceId: s.id, sur: true, raison: ins.heure ? 'date et heure' : 'date', candidats: []};
  };

  /* ================== 4. Plan de synchronisation et application ================== */
  function etatGS(d) {
    if (!d.gsheet || typeof d.gsheet !== 'object' || Array.isArray(d.gsheet)) d.gsheet = {};
    var g = d.gsheet; ['correspondances', 'inscriptions', 'ignorees'].forEach(function (k) { if (!g[k] || typeof g[k] !== 'object' || Array.isArray(g[k])) g[k] = {}; });
    if (typeof g.derniere !== 'string') g.derniere = ''; if (typeof g.dernierEnvoi !== 'string') g.dernierEnvoi = '';
    return g;
  }
  C.etatFeuille = etatGS;
  function dejaInscrit(s, id) { return (s.reserves || []).indexOf(id) >= 0 || (s.attente || []).indexOf(id) >= 0 || (s.presents || []).indexOf(id) >= 0; }
  C.planFeuille = function (d, analyse, auj) {
    auj = auj || C.dateISO(new Date());
    var g = etatGS(d), plan = {nouvelles: [], aVerifier: [], deja: [], passees: 0, ignorees: 0, disparues: [], illisibles: (analyse.ignorees || []).filter(function (x) { return x.raison !== 'sans nom'; }), format: analyse.format, erreur: analyse.erreur || ''};
    var vues = {};
    (analyse.inscriptions || []).forEach(function (ins) {
      vues[ins.cle] = true;
      if (ins.date < auj) { plan.passees++; return; }
      if (g.ignorees[ins.cle]) { plan.ignorees++; return; }
      var connu = g.inscriptions[ins.cle];
      if (connu && parId(d.seances, connu.seanceId)) { plan.deja.push({ins: ins, seanceId: connu.seanceId, adherentId: connu.adherentId}); return; }
      var p = C.rapprocherPersonne(d, ins), s = C.rapprocherSeance(d, ins), x = {cle: ins.cle, ins: ins, personne: p, seance: s};
      if (p.sur && s.sur) {
        var se = parId(d.seances, s.seanceId);
        if (dejaInscrit(se, p.adherentId)) { plan.deja.push({ins: ins, seanceId: s.seanceId, adherentId: p.adherentId, sansTrace: true}); return; }
        plan.nouvelles.push(x);
      } else plan.aVerifier.push(x);
    });
    Object.keys(g.inscriptions).forEach(function (cle) {
      if (vues[cle]) return;
      var x = g.inscriptions[cle], s = parId(d.seances, x.seanceId);
      if (!s || s.date < auj || !dejaInscrit(s, x.adherentId)) return;
      var a = parId(d.adherents, x.adherentId);
      plan.disparues.push({cle: cle, seanceId: s.id, adherentId: x.adherentId, nom: a ? C.nomComplet(a) : '', date: s.date, heure: C.heureSeance(d, s)});
    });
    plan.disparues.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return plan;
  };
  /* choix : {personnes: {cle: adherentId | 'nouveau' | 'ignorer'}, seances: {cle: seanceId | 'ignorer'}, annuler: [cle], toutes: bool (appliquer aussi les sûres) } */
  C.appliquerFeuille = function (d, plan, choix, quandMs, auj) {
    choix = choix || {}; auj = auj || C.dateISO(new Date());
    var g = etatGS(d), cp = choix.personnes || {}, cs = choix.seances || {}, creesIci = {}, res = {reservees: 0, attente: 0, crees: 0, annulees: 0, ignorees: 0, restent: 0, details: []};
    function enregistrer(x, adherentId, seanceId) {
      var r = C.reserver(d, seanceId, adherentId);
      g.inscriptions[x.cle] = {seanceId: seanceId, adherentId: adherentId, etat: r.etat, le: auj};
      if (r.etat === 'attente') res.attente++; else res.reservees++;
      var a = parId(d.adherents, adherentId), s = parId(d.seances, seanceId);
      res.details.push({nom: a ? C.nomComplet(a) : '', date: s.date, heure: C.heureSeance(d, s), etat: r.etat, rang: r.rang || 0});
    }
    (plan.nouvelles || []).forEach(function (x) { if (choix.toutes !== false) enregistrer(x, x.personne.adherentId, x.seance.seanceId); });
    (plan.aVerifier || []).forEach(function (x) {
      var p = cp[x.cle], s = cs[x.cle];
      if (p === 'ignorer' || s === 'ignorer') { g.ignorees[x.cle] = true; res.ignorees++; return; }
      var adherentId = x.personne.sur ? x.personne.adherentId : p, seanceId = x.seance.sur ? x.seance.seanceId : s;
      if (!adherentId || !seanceId) { res.restent++; return; }
      var se = parId(d.seances, seanceId); if (!se) { res.restent++; return; }
      if (se.annulee) { res.restent++; return; }
      var cleNom = C.normaliserNom(x.ins.nomComplet);
      if (adherentId === 'nouveau' && cleNom && creesIci[cleNom]) adherentId = creesIci[cleNom];   // même nouvelle personne sur plusieurs séances : une seule fiche
      if (adherentId === 'nouveau') {
        var i = x.ins, mots = String(i.nomComplet || '').split(' ');
        var a = {id: C.id('a'), prenom: i.prenom || mots[0] || '', nom: i.nom || mots.slice(1).join(' '), tel: i.tel || '', mail: i.mail || '', statut: 'essai', dateEssai: se.date, niveau: 'Débutant', cree: auj, source: 'Google Sheet'};
        d.adherents.push(a); if (d.exemple) d.exemple = false; adherentId = a.id; res.crees++; if (cleNom) creesIci[cleNom] = a.id;
      } else if (!parId(d.adherents, adherentId)) { res.restent++; return; }
      if (cleNom && !x.personne.sur) g.correspondances[cleNom] = adherentId;
      if (dejaInscrit(se, adherentId)) { g.inscriptions[x.cle] = {seanceId: seanceId, adherentId: adherentId, etat: 'reserve', le: auj}; return; }
      enregistrer(x, adherentId, seanceId);
    });
    (choix.annuler || []).forEach(function (cle) {
      var x = (plan.disparues || []).filter(function (z) { return z.cle === cle; })[0]; if (!x) return;
      var r = C.desister(d, x.seanceId, x.adherentId, quandMs || Date.now());
      delete g.inscriptions[cle];
      if (r.etat !== 'aucune') res.annulees++;
    });
    g.derniere = new Date(quandMs || Date.now()).toISOString();
    return res;
  };
  C.oublierCorrespondance = function (d, nom) { var g = etatGS(d), k = C.normaliserNom(nom); if (!g.correspondances[k]) return false; delete g.correspondances[k]; return true; };

  /* ================== 7. Places restantes ================== */
  C.placesSeances = function (d, du, au) {
    C.genererSeances(d, du, au);
    return d.seances.filter(function (s) { return s.date >= du && s.date <= au; }).map(function (s) {
      var c = parId(d.cours, s.coursId) || {}, l = parId(d.lieux, c.lieuId) || {}, cap = +c.capacite || 0, prises = C.placesPrises(d, s);
      var reste = cap ? Math.max(0, cap - prises) : null;
      return {seanceId: s.id, date: s.date, heure: C.heureSeance(d, s), cours: c.nom || '', lieu: l.nom || '', capacite: cap, prises: prises, restantes: reste, attente: (s.attente || []).length, annulee: !!s.annulee,
        etat: s.annulee ? 'Annulé' : reste === null ? 'Places libres' : reste === 0 ? 'COMPLET' + ((s.attente || []).length ? ' (' + s.attente.length + ' en attente)' : '') : reste + (reste > 1 ? ' places' : ' place')};
    }).sort(function (a, b) { return (a.date + a.heure) < (b.date + b.heure) ? -1 : 1; });
  };
  C.heureCourte = function (h) { return String(h || '').replace(/^(\d{2}):00$/, '$1h').replace(':', 'h').replace(/^0(\d)h/, '$1h'); };
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MOIS_C = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  C.jourCourt = function (dt) { var p = dt.split('-'), x = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); var j = JOURS[x.getUTCDay()]; return j.charAt(0).toUpperCase() + j.slice(1) + ' ' + (+p[2]) + ' ' + MOIS_C[+p[1] - 1]; };
  /* Tableau écrit dans l'onglet à part de la feuille (jamais dans les colonnes de Sarah) */
  C.tableauPlaces = function (d, auj, semaines, maintenant) {
    auj = auj || C.dateISO(new Date());
    var n = Math.max(1, Math.min(6, +semaines || 2)), l = C.placesSeances(d, auj, C.ajouterJours(auj, n * 7 - 1));
    var maj = maintenant ? new Date(maintenant) : new Date(), hh = ('0' + maj.getHours()).slice(-2) + 'h' + ('0' + maj.getMinutes()).slice(-2);
    var t = [['Date', 'Jour', 'Heure', 'Cours', 'Lieu', 'Places restantes', 'État']];
    l.forEach(function (x) { t.push([x.date.split('-').reverse().join('/'), C.jourCourt(x.date).split(' ')[0], C.heureCourte(x.heure), x.cours, x.lieu, x.annulee ? '' : x.restantes === null ? '' : String(x.restantes), x.etat]); });
    t.push(['', '', '', '', '', '', '']);
    t.push(['Mis à jour par Un chemin vers Soi le ' + auj.split('-').reverse().join('/') + ' à ' + hh, '', '', '', '', '', '']);
    return t;
  };

  /* ================== 8. Envoi de la feuille par WhatsApp ================== */
  C.lienAEnvoyer = function (d) { var r = C.reglages(d).gsheet; return r.lienEnvoi || C.lienFeuille(r.lien) || ''; };
  C.MESSAGE_FEUILLE = 'Bonjour à toutes et à tous,\n\nPour réserver votre place aux prochaines séances, inscrivez-vous sur la feuille :';
  C.messageFeuille = function (d, auj, opts) {
    auj = auj || C.dateISO(new Date()); opts = opts || {};
    var r = C.reglages(d).gsheet, lien = C.lienAEnvoyer(d);
    if (!lien) throw new Error('Collez d’abord le lien de la feuille (Inscriptions Google Sheet › Liaison et colonnes)');
    var n = Math.max(1, Math.min(6, +(opts.semaines || r.semaines) || 1));
    var l = C.placesSeances(d, auj, C.ajouterJours(auj, n * 7 - 1)).filter(function (x) { return opts.avecAnnules || !x.annulee; });
    var intro = String(r.message || C.MESSAGE_FEUILLE).trim();
    var t = intro + '\n' + lien;
    if (opts.places !== false && l.length) {
      t += '\n\n' + (n === 1 ? 'Les séances des 7 prochains jours :' : 'Les séances des ' + n + ' prochaines semaines :') + '\n' + l.map(function (x) {
        return '• ' + C.jourCourt(x.date) + ' ' + C.heureCourte(x.heure) + ' – ' + x.cours + (x.lieu ? ' (' + x.lieu + ')' : '') + ' : ' + (x.annulee ? 'annulé' : x.etat.replace(/^COMPLET.*/, 'COMPLET (liste d’attente)'));
      }).join('\n');
    }
    var sign = (d.asso && d.asso.responsable ? String(d.asso.responsable).split(' ')[0] : '') || 'Sarah';
    return (t + '\n\nÀ bientôt sur le tapis,\n' + sign).slice(0, 3000);
  };
  /* Liens WhatsApp : à une personne (son numéro) ou au groupe (choisir la discussion dans WhatsApp) */
  C.envoisFeuille = function (d, ids, texte) {
    return (ids || []).map(function (id) {
      var a = parId(d.adherents, id); if (!a) return null;
      var lien = C.lienWhatsApp(a.tel, texte);
      return {adherentId: id, nom: C.nomComplet(a), lien: lien, possible: !!(a.tel && lien)};
    }).filter(Boolean);
  };
  C.lienGroupeFeuille = function (texte) { return C.lienWhatsApp('', texte); };
  C.noterEnvoiFeuille = function (d, auj) { etatGS(d).dernierEnvoi = auj || C.dateISO(new Date()); };
  /* Rappel hebdomadaire : le jour choisi, tant que l'envoi n'est pas fait */
  C.rappelEnvoiFeuille = function (d, auj) {
    auj = auj || C.dateISO(new Date());
    if (!C.optionActive(d, 'gsheet')) return false;
    var r = C.reglages(d).gsheet; if (r.rappelJour === 'aucun' || !C.lienAEnvoyer(d)) return false;
    var g = etatGS(d);
    if (String(C.jourSemaine(auj)) !== String(r.rappelJour)) return false;
    return g.dernierEnvoi !== auj;
  };
  var accueilBase = C.accueil;
  if (accueilBase && !accueilBase.__v113) {
    C.accueil = function (d, auj) {
      var r = accueilBase.apply(this, arguments); if (!r || !Array.isArray(r.aFaire)) return r;
      if (C.rappelEnvoiFeuille(d, auj)) r.aFaire.push({cle: 'gsheet', n: 1, libelle: 'envoi de la feuille d’inscription par WhatsApp', vue: 'gsheet', sous: 'envoyer'});
      return r;
    };
    C.accueil.__v113 = true;
  }

  /* ================== Comment faire ? ================== */
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'gsheet'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'gsheet', q: 'Comment relier la feuille Google Sheet des inscriptions ?', mots: 'google sheet feuille inscription inscriptions tableur formulaire reserver reservation relier liaison drive', etapes: ['Réglages › Options : cochez « Inscriptions par Google Sheet ».', 'Rubrique « Inscriptions Google Sheet » › Liaison et colonnes : collez le lien de la feuille.', 'Application de bureau : touchez « Relier mon compte Google » (lecture seule, sauf si vous cochez l’écriture des places).', 'Ailleurs : téléchargez la feuille (Fichier › Télécharger › .csv) ou copiez-collez les lignes.', 'Touchez « Relire maintenant » : les inscriptions reconnues deviennent des réservations, les autres attendent votre choix.'], aller: {vue: 'gsheet'}},
    {id: 'gsheet-whatsapp', q: 'Comment envoyer la feuille d’inscription par WhatsApp ?', mots: 'whatsapp envoyer feuille inscription lien groupe google sheet places semaine', etapes: ['Rubrique « Inscriptions Google Sheet » › Envoyer par WhatsApp.', 'Vérifiez le message (lien et places restantes).', '« Au groupe » : WhatsApp s’ouvre, choisissez le groupe des élèves puis Envoyer.', '« À une personne » ou « À plusieurs » : WhatsApp s’ouvre avec le message prêt, appuyez sur Envoyer.'], aller: {vue: 'gsheet'}}
  );

  /* ================== Migration ================== */
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v113) {
    C.migrer = function (dd) {
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object') {
        etatGS(x);
        var g = x.gsheet;
        Object.keys(g.inscriptions).forEach(function (k) { var v = g.inscriptions[k]; if (!v || typeof v !== 'object' || typeof v.seanceId !== 'string' || typeof v.adherentId !== 'string') delete g.inscriptions[k]; });
        Object.keys(g.correspondances).forEach(function (k) { if (typeof g.correspondances[k] !== 'string') delete g.correspondances[k]; });
        x.version = C.VERSION_DONNEES;
      }
      return r;
    };
    C.migrer.__v113 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
