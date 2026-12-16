/*
 * Un chemin vers Soi — 1.32.0 (sans interface, testé sous Node)
 *   1. En-tête des imprimés : logo + coordonnées de Sarah (réglables) en haut des PDF, factures et devis compris
 *   2. L'appel sur l'iPhone : paquet de la semaine (noms réduits, cartes), retour des présences, sans doublon
 *   3. Cartes d'adhérent à QR code : code anonyme, scan (téléphone, webcam, douchette), carte perdue
 *   4. Campagne de réinscription : trois listes, relances 1 à 3, motifs sans santé, taux comparé
 *   5. Budget prévisionnel de la saison et trésorerie mois par mois, simulation d'un stage
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT || !C.compta || !C.pointer) return;
  var parId = C.parId, ISO = /^\d{4}-\d{2}-\d{2}$/;
  function txt(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 200); }
  function dateOK(s) { return typeof s === 'string' && ISO.test(s) && (!C.dateValide || C.dateValide(s)); }
  function arrondi(x) { return Math.round((+x || 0) * 100) / 100; }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function auj0(a) { return dateOK(a) ? a : C.dateISO(new Date()); }
  function euros(x) { return C.eurosTexte ? C.eurosTexte(x) : arrondi(x).toFixed(2).replace('.', ',') + ' €'; }
  function suivanteDe(s) { var m = /^(\d{4})-(\d{4})$/.exec(s || ''); return m ? (+m[1] + 1) + '-' + (+m[2] + 1) : s; }
  function precedenteDe(s) { var m = /^(\d{4})-(\d{4})$/.exec(s || ''); return m ? (+m[1] - 1) + '-' + (+m[2] - 1) : s; }
  C.saisonSuivante = suivanteDe;

  /* ================== Réglages ================== */
  var R = C.REGLAGES_DEFAUT;
  ['enteteNom', 'enteteLigne2', 'enteteAdresse', 'enteteCp', 'enteteVille', 'enteteTel', 'enteteMail', 'enteteSite'].forEach(function (k) { if (!(k in R.documents)) R.documents[k] = ''; });
  if (!('enteteActif' in R.documents)) R.documents.enteteActif = true;
  if (!R.reinscription) R.reinscription = {debut: '06-15', delaiRelance: 10, message: ''};
  if (!R.appel) R.appel = {jours: 7, garderJours: 8};
  if (C.BORNES_REGLAGES) {
    C.BORNES_REGLAGES['reinscription.delaiRelance'] = [3, 60, 1];
    C.BORNES_REGLAGES['appel.jours'] = [1, 14, 1];
    C.BORNES_REGLAGES['appel.garderJours'] = [1, 31, 1];
  }
  var verifBase = C.verifierReglage;
  if (verifBase && !verifBase.__v132) {
    C.verifierReglage = function (chemin, v) {
      var r = verifBase.apply(this, arguments);
      if (/^documents\.entete/.test(chemin) && typeof r === 'string') {
        r = txt(r, chemin === 'documents.enteteAdresse' ? 160 : 120);
        if (chemin === 'documents.enteteMail' && r && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(r)) throw new Error('Adresse e-mail incomplète (ex. : prenom@exemple.fr)');
        if (chemin === 'documents.enteteTel' && r && (r.replace(/\D/g, '').length < 9 || r.replace(/\D/g, '').length > 15 || /[^\d\s.+()-]/.test(r))) throw new Error('Numéro de téléphone attendu (ex. : 06 12 34 56 78)');
        if (chemin === 'documents.enteteCp' && r && !/^\d{5}$/.test(r)) throw new Error('Code postal à 5 chiffres attendu');
        if (chemin === 'documents.enteteSite' && r && !/^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(r)) throw new Error('Adresse de site attendue (ex. : www.exemple.fr)');
      }
      if (chemin === 'reinscription.debut' && !/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(String(r))) throw new Error('Date de début au format MM-JJ attendue (ex. : 06-15 pour le 15 juin)');
      if (chemin === 'reinscription.message') r = String(r).slice(0, 3000);
      return r;
    };
    C.verifierReglage.__v132 = true;
  }

  /* ================== 1. En-tête des imprimés ================== */
  /* Coordonnées imprimées : les réglages « En-tête » priment ; une case vide reprend la fiche de l'association */
  C.coordonneesImprimes = function (d) {
    var r = C.reglages(d).documents || {}, a = (d && d.asso) || {};
    function pick(k, ka) { var v = txt(r[k], 160); return v || txt(a[ka], 160); }
    var nom = pick('enteteNom', 'nom') || 'Un chemin vers Soi';
    var ligne2 = txt(r.enteteLigne2, 120) || [txt(a.responsable, 80), txt(a.sousTitre, 80)].filter(Boolean).join(' — ');
    var rue = pick('enteteAdresse', 'adresse'), cp = pick('enteteCp', 'cp'), ville = pick('enteteVille', 'ville');
    var tel = pick('enteteTel', 'tel'), mail = pick('enteteMail', 'mail'), site = pick('enteteSite', 'site').replace(/^https?:\/\//, '').replace(/\/$/, '');
    var adresse = [rue, [cp, ville].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    var contact = [tel ? 'Tél. ' + tel : '', mail].filter(Boolean).join(' · ');
    return {actif: r.enteteActif !== false, nom: nom, ligne2: ligne2, rue: rue, cp: cp, ville: ville, adresse: adresse, tel: tel, mail: mail, site: site, contact: contact,
      lignes: [ligne2, adresse, contact, site].filter(Boolean), complet: !!(rue && ville && (tel || mail))};
  };
  /* Factures et devis : l'émetteur reprend les coordonnées imprimées, plus les numéros légaux de l'association */
  var contenuBase = C.contenuPiece;
  if (contenuBase && !contenuBase.__v132) {
    C.contenuPiece = function (d, f) {
      var c = contenuBase.apply(this, arguments), k = C.coordonneesImprimes(d), a = d.asso || {};
      var legaux = (c.emetteur || []).filter(function (l) { return /SIRET|RNA|APE|TVA|Association loi/i.test(l); });
      if (a.rna && !legaux.some(function (l) { return /RNA/.test(l); })) legaux.push('RNA ' + a.rna);
      c.emetteur = [k.nom, k.ligne2, k.rue, [k.cp, k.ville].filter(Boolean).join(' '), k.tel ? 'Tél. ' + k.tel : '', k.mail].filter(Boolean).concat(legaux);
      if (k.rue && k.ville) c.alertes = (c.alertes || []).filter(function (x) { return !/Adresse de l’association manquante/.test(x); });
      return c;
    };
    C.contenuPiece.__v132 = true;
  }

  /* ================== 3. Cartes d'adhérent (code anonyme) ================== */
  var ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   /* sans I, O, 0, 1 : pas de confusion à l'œil */
  C.PREFIXE_CARTE = 'UCVS-C:';
  function hasard(n) {
    var s = '', g = racine.crypto && racine.crypto.getRandomValues ? racine.crypto : null, t = new Uint8Array(n);
    if (g) g.getRandomValues(t); else for (var i = 0; i < n; i++) t[i] = Math.floor(Math.random() * 256);
    for (var j = 0; j < n; j++) s += ALPHA[t[j] % ALPHA.length];
    return s;
  }
  C.codeCarteValide = function (c) { return typeof c === 'string' && new RegExp('^[' + ALPHA + ']{8}$').test(c); };
  /* Donne (ou crée) le code de la carte ; regenerer = carte perdue : l'ancien code ne marche plus */
  C.codeCarte = function (d, adherentId, regenerer) {
    var a = parId(d.adherents, adherentId); if (!a) throw new Error('Adhérent introuvable');
    if (a.carteCode && !regenerer) return a.carteCode;
    var pris = {}; d.adherents.forEach(function (x) { if (x.carteCode) pris[x.carteCode] = 1; });
    (d.cartesPerdues || []).forEach(function (c) { pris[c] = 1; });
    var c; do { c = hasard(8); } while (pris[c]);
    if (a.carteCode && regenerer) { d.cartesPerdues = (d.cartesPerdues || []).concat([a.carteCode]).slice(-500); a.carteVersion = (+a.carteVersion || 1) + 1; }
    else a.carteVersion = a.carteVersion || 1;
    a.carteCode = c; a.carteDate = C.dateISO(new Date());
    return c;
  };
  C.texteQRCarte = function (code) { return C.PREFIXE_CARTE + code; };
  /* Lit ce qu'a renvoyé un scanner (QR, douchette, saisie) : rend le code ou '' */
  C.lireCodeCarte = function (t) {
    var s = String(t == null ? '' : t).trim().toUpperCase().replace(/^UCVS-C[:;]?/, '').replace(/[\s-]/g, '');
    return C.codeCarteValide(s) ? s : '';
  };
  C.adherentParCarte = function (d, t) {
    var c = C.lireCodeCarte(t); if (!c) return null;
    for (var i = 0; i < d.adherents.length; i++) if (d.adherents[i].carteCode === c) return d.adherents[i];
    return null;
  };
  function minutes(h) { var m = /^(\d{1,2})[:h](\d{2})?/.exec(String(h || '')); return m ? +m[1] * 60 + (+m[2] || 0) : null; }
  /* La séance « en cours » : de 45 min avant le début jusqu'à la fin du cours */
  C.seanceEnCours = function (d, auj, heure) {
    var now = minutes(heure); if (now == null) return null;
    var cands = d.seances.filter(function (s) { return s.date === auj && !s.annulee; }).map(function (s) {
      var c = parId(d.cours, s.coursId) || {}, deb = minutes(C.heureSeance(d, s)); if (deb == null) return null;
      var fin = deb + (+c.duree || 75);
      return now >= deb - 45 && now <= fin ? {s: s, ecart: Math.abs(now - deb)} : null;
    }).filter(Boolean).sort(function (x, y) { return x.ecart - y.ecart; });
    return cands.length ? cands[0].s : null;
  };
  /* Scan d'une carte : coche la présence et dit tout de suite ce qui ne va pas */
  C.scannerCarte = function (d, texte, o) {
    o = o || {};
    var auj = auj0(o.date), code = C.lireCodeCarte(texte);
    if (!code) return {ok: false, niveau: 'bad', message: 'Ce QR code n’est pas une carte d’adhérent'};
    var a = C.adherentParCarte(d, code);
    if (!a) return {ok: false, niveau: 'bad', message: (d.cartesPerdues || []).indexOf(code) >= 0 ? 'Carte déclarée perdue : elle ne marche plus. Imprimez la nouvelle carte.' : 'Carte inconnue'};
    var s = o.seanceId ? parId(d.seances, o.seanceId) : C.seanceEnCours(d, auj, o.heure);
    if (!s) return {ok: false, niveau: 'warn', adherent: a, message: C.nomComplet(a) + ' : aucun cours en ce moment. Choisissez la séance.'};
    var c = parId(d.cours, s.coursId) || {}, avert = [];
    var deja = s.presents.indexOf(a.id) >= 0 || s.essais.indexOf(a.id) >= 0;
    if (a.statut === 'ancien') avert.push('fiche marquée « ancien adhérent »');
    if (a.statut !== 'essai' && !C.adhesionAJour(d, a.id, C.saison(auj))) avert.push('adhésion ' + C.saison(auj).replace('-', '–') + ' non payée');
    if (!deja) C.pointer(d, s.id, a.id, true);
    var solde = a.statut === 'essai' ? null : C.soldeSeances(d, a.id).solde;
    if (solde != null && solde < 0) avert.push('carte de séances vide (' + solde + ')');
    else if (solde === 0) avert.push('dernière séance de la carte');
    return {ok: true, niveau: avert.length ? 'warn' : 'ok', adherent: a, seance: s, deja: deja, solde: solde, avertissements: avert,
      message: C.nomComplet(a) + (deja ? ' : déjà pointé(e)' : ' : présent(e)') + ' — ' + (c.nom || 'cours') + (avert.length ? ' · ' + avert.join(' · ') : '')};
  };
  /* Contenu d'une carte à imprimer (aucune donnée de santé, pas d'adresse) */
  C.contenuCarteAdherent = function (d, adherentId, auj) {
    var a = parId(d.adherents, adherentId); if (!a) throw new Error('Adhérent introuvable');
    var code = C.codeCarte(d, adherentId), sa = C.saison(auj0(auj)), k = C.coordonneesImprimes(d);
    return {nom: C.nomComplet(a), saison: sa.replace('-', '–'), code: code, qr: C.texteQRCarte(code), asso: k.nom, contact: [k.tel, k.site || k.mail].filter(Boolean).join(' · '), essai: a.statut === 'essai', version: +a.carteVersion || 1};
  };

  /* ================== 2. L'appel sur l'iPhone ================== */
  /* Prénom + initiale(s) du nom, rallongée en cas d'homonymes : on n'emporte que le nécessaire */
  C.nomsCourts = function (liste) {
    var out = {}, n = 1, ok = false;
    while (!ok && n < 30) {
      var vu = {}; ok = true;
      liste.forEach(function (a) { var nm = (a.nom || '').trim(), s = ((a.prenom || '').trim() + (nm ? ' ' + nm.slice(0, n) + (nm.length > n ? '.' : '') : '')).trim() || 'Sans nom'; out[a.id] = s; if (vu[s]) ok = false; vu[s] = 1; });
      n++;
    }
    return out;
  };
  /* Paquet emporté sur le téléphone : séances des prochains jours, inscrits et adhérents actifs (pour les cartes) */
  C.paquetAppel = function (d, o) {
    o = o || {};
    var debut = auj0(o.debut), jours = Math.max(1, Math.min(14, +o.jours || C.reglages(d).appel.jours || 7)), fin = C.ajouterJours(debut, jours - 1);
    var seances = d.seances.filter(function (s) { return s.date >= debut && s.date <= fin && !s.annulee; }).sort(function (x, y) { return (x.date + C.heureSeance(d, x)).localeCompare(y.date + C.heureSeance(d, y)); }).slice(0, 40);
    if (!seances.length) throw new Error('Aucune séance du ' + dfr(debut) + ' au ' + dfr(fin) + ' : créez d’abord les séances dans le planning');
    var ids = {}; seances.forEach(function (s) { s.presents.concat(s.essais, s.reserves || []).forEach(function (i) { ids[i] = 1; }); });
    var gens = d.adherents.filter(function (a) { return ids[a.id] || a.statut === 'actif' || a.statut === 'essai'; }).slice(0, 400);
    var courts = C.nomsCourts(gens), rang = {};
    gens.forEach(function (a, i) { rang[a.id] = i; });
    var p = {v: 1, id: C.id('ap'), cree: o.maintenant || new Date().toISOString().slice(0, 16), debut: debut, fin: fin, asso: C.coordonneesImprimes(d).nom,
      g: gens.map(function (a) { var so = a.statut === 'essai' ? null : C.soldeSeances(d, a.id).solde; return [courts[a.id], a.statut === 'essai' ? 'e' : 'a', a.carteCode || '', so == null ? '' : so]; }),
      s: seances.map(function (s) { var c = parId(d.cours, s.coursId) || {}; return [s.id, txt(c.nom, 40) || 'Cours', s.date, C.heureSeance(d, s), s.presents.concat(s.essais).filter(function (i) { return i in rang; }).map(function (i) { return rang[i]; }), (s.reserves || []).filter(function (i) { return i in rang; }).map(function (i) { return rang[i]; })]; })};
    /* le PC garde la correspondance rang → adhérent, le téléphone n'a que les noms courts */
    d.appelsTel = (d.appelsTel || []).filter(function (x) { return x.debut >= C.ajouterJours(debut, -120); }).concat([{id: p.id, cree: p.cree, debut: debut, fin: fin, ids: gens.map(function (a) { return a.id; }), seances: seances.map(function (s) { return s.id; }), importe: ''}]).slice(-30);
    return p;
  };
  /* Retour du téléphone : {v, p: id du paquet, r: [[seanceId, [rangs présents], [noms libres]]]} */
  C.appliquerRetourAppel = function (d, retour, o) {
    o = o || {};
    if (!retour || retour.v !== 1 || !Array.isArray(retour.r)) throw new Error('Ce n’est pas un appel du téléphone');
    var pq = (d.appelsTel || []).filter(function (x) { return x.id === retour.p; })[0];
    if (!pq) throw new Error('Cet appel ne correspond à aucun envoi de cet ordinateur (préparé sur un autre ordinateur ou trop ancien)');
    var r = {pointes: 0, retires: 0, deja: 0, seances: 0, libres: [], inconnus: 0, dejaImporte: !!pq.importe};
    retour.r.forEach(function (x) {
      if (!Array.isArray(x) || pq.seances.indexOf(x[0]) < 0) { r.inconnus++; return; }
      var s = parId(d.seances, x[0]); if (!s) { r.inconnus++; return; }
      r.seances++;
      var voulus = {};
      (Array.isArray(x[1]) ? x[1] : []).forEach(function (k) { var id = pq.ids[k]; if (!id || !parId(d.adherents, id)) { r.inconnus++; return; } voulus[id] = 1; if (s.presents.indexOf(id) >= 0 || s.essais.indexOf(id) >= 0) r.deja++; else { C.pointer(d, s.id, id, true); r.pointes++; } });
      /* décoché sur le téléphone : retiré seulement si le téléphone l'avait au départ (rang 4 = inscrits envoyés) */
      if (o.retirer && Array.isArray(x[3])) x[3].forEach(function (k) { var id = pq.ids[k]; if (id && !voulus[id] && (s.presents.indexOf(id) >= 0 || s.essais.indexOf(id) >= 0)) { C.pointer(d, s.id, id, false); r.retires++; } });
      (Array.isArray(x[2]) ? x[2] : []).forEach(function (n) { n = txt(n, 60); if (n) r.libres.push({nom: n, seanceId: s.id, date: s.date}); });
    });
    pq.importe = o.maintenant || new Date().toISOString().slice(0, 16);
    return r;
  };
  /* Morceaux de QR : « UCVS1|n/t|id|… » ; tailles bornées pour rester lisibles sur un écran */
  C.decouperQR = function (texte, taille, id) {
    taille = Math.max(200, Math.min(2000, +taille || 900)); id = String(id || 'x').replace(/\|/g, '').slice(0, 12);
    var t = Math.max(1, Math.ceil(texte.length / taille)), out = [];
    if (t > 12) throw new Error('Trop de données pour des QR codes (' + t + ' morceaux) : réduisez le nombre de jours');
    for (var i = 0; i < t; i++) out.push('UCVS1|' + (i + 1) + '/' + t + '|' + id + '|' + texte.slice(i * taille, (i + 1) * taille));
    return out;
  };
  C.recomposerQR = function (morceaux) {
    var vu = {}, total = 0, id = null;
    (morceaux || []).forEach(function (m) {
      var x = /^UCVS1\|(\d{1,2})\/(\d{1,2})\|([^|]*)\|([\s\S]*)$/.exec(String(m || '')); if (!x) return;
      if (id !== null && x[3] !== id) return;
      id = x[3]; total = +x[2]; vu[+x[1]] = x[4];
    });
    var manque = []; for (var i = 1; i <= total; i++) if (!(i in vu)) manque.push(i);
    return {complet: total > 0 && !manque.length, total: total, manque: manque, id: id, texte: total && !manque.length ? Object.keys(vu).sort(function (a, b) { return a - b; }).map(function (k) { return vu[k]; }).join('') : ''};
  };

  /* ================== 4. Campagne de réinscription ================== */
  C.MOTIFS_DEPART = {demenagement: 'Déménagement', horaires: 'Horaires ou jours qui ne conviennent plus', tarif: 'Tarif', activite: 'Autre activité', temps: 'Manque de temps', sansReponse: 'Pas de réponse', autre: 'Autre (sans détail)'};
  function etatsReinsc(d, suivante) { d.reinscription = d.reinscription && typeof d.reinscription === 'object' ? d.reinscription : {}; d.reinscription[suivante] = d.reinscription[suivante] || {}; return d.reinscription[suivante]; }
  C.campagneReinscription = function (d, auj) {
    auj = auj0(auj);
    var sa = C.saison(auj), suiv = suivanteDe(sa), r = C.reglages(d).reinscription, debut = sa.slice(5, 9) + '-' + r.debut;
    var etats = (d.reinscription && d.reinscription[suiv]) || {};
    var membres = d.adherents.filter(function (a) { return C.adhesionAJour(d, a.id, sa); });
    var lignes = membres.map(function (a) {
      var e = etats[a.id] || {}, rel = Array.isArray(e.relances) ? e.relances : [], der = rel.length ? rel[rel.length - 1].date : '';
      var etat = C.adhesionAJour(d, a.id, suiv) ? 'reinscrit' : e.etat === 'parti' ? 'parti' : 'relancer';
      var aRelancer = etat === 'relancer' && !e.stop && auj >= debut && rel.length < 3 && (!der || auj >= C.ajouterJours(der, r.delaiRelance));
      return {id: a.id, nom: C.nomComplet(a), prenom: a.prenom || '', mail: a.mail || '', tel: a.tel || '', etat: etat, stop: !!e.stop, motif: e.motif || '', relances: rel.length, derniere: der, aRelancer: aRelancer,
        prochaine: etat === 'relancer' && !e.stop && rel.length < 3 ? (der ? C.ajouterJours(der, r.delaiRelance) : debut) : ''};
    }).sort(function (x, y) { return x.nom.localeCompare(y.nom, 'fr'); });
    var n = {total: lignes.length, reinscrits: 0, relancer: 0, partis: 0, aRelancer: 0};
    lignes.forEach(function (l) { if (l.etat === 'reinscrit') n.reinscrits++; else if (l.etat === 'parti') n.partis++; else n.relancer++; if (l.aRelancer) n.aRelancer++; });
    return {saison: sa, suivante: suiv, debut: debut, ouverte: auj >= debut, lignes: lignes, compte: n, taux: n.total ? Math.round(n.reinscrits * 100 / n.total) : 0, tauxPrecedent: C.tauxReinscription(d, precedenteDe(sa))};
  };
  /* Part des membres d'une saison qui ont repris l'adhésion la saison suivante (null si personne) */
  C.tauxReinscription = function (d, saison) {
    var m = d.adherents.filter(function (a) { return C.adhesionAJour(d, a.id, saison); });
    if (!m.length) return null;
    var ok = m.filter(function (a) { return C.adhesionAJour(d, a.id, suivanteDe(saison)); }).length;
    return Math.round(ok * 100 / m.length);
  };
  C.noterRelanceReinscription = function (d, ids, date, moyen, auj) {
    var camp = C.campagneReinscription(d, auj || date), e = etatsReinsc(d, camp.suivante), n = 0;
    date = dateOK(date) ? date : auj0(auj);
    (ids || []).forEach(function (id) {
      var l = camp.lignes.filter(function (x) { return x.id === id; })[0]; if (!l || l.etat !== 'relancer' || l.stop || l.relances >= 3) return;
      var x = e[id] = e[id] || {}; x.relances = (x.relances || []).concat([{date: date, moyen: moyen === 'whatsapp' || moyen === 'sms' ? moyen : 'mail'}]); n++;
    });
    return n;
  };
  C.marquerReinscription = function (d, id, quoi, motif, auj) {
    var camp = C.campagneReinscription(d, auj); if (!camp.lignes.some(function (l) { return l.id === id; })) throw new Error('Cette personne n’était pas adhérente cette saison');
    var e = etatsReinsc(d, camp.suivante), x = e[id] = e[id] || {};
    if (quoi === 'parti') { if (motif && !C.MOTIFS_DEPART[motif]) throw new Error('Motif inconnu'); x.etat = 'parti'; x.motif = motif || ''; }
    else if (quoi === 'stop') x.stop = true;
    else if (quoi === 'relancer') { delete x.etat; delete x.motif; x.stop = false; }
    else throw new Error('Action inconnue');
    return x;
  };
  /* Message prêt à envoyer ; {prénom} est rempli au moment de l'envoi */
  C.messageReinscription = function (d, niveau, auj) {
    var camp = C.campagneReinscription(d, auj), sv = camp.suivante.replace('-', '–'), t = d.asso && d.asso.tarifs ? d.asso.tarifs : (d.tarifs || C.TARIFS_DEFAUT || {});
    var ha = (C.reglages(d).helloasso || {}).lienAdhesion || '', sign = (C.reglages(d).contact || {}).signature || (d.asso && d.asso.responsable ? String(d.asso.responsable).split(' ')[0] : 'Sarah');
    var cours = (d.cours || []).filter(function (c) { return c.actif !== false; }).slice(0, 8).map(function (c) { var l = c.lieuId ? parId(d.lieux || [], c.lieuId) : null; return '• ' + (C.JOURS ? C.JOURS[c.jour] || '' : '') + ' ' + (c.debut || '') + ' — ' + (c.nom || 'Cours') + (l && l.nom ? ' (' + l.nom + ')' : ''); }).map(function (s) { return s.replace(/\s+/g, ' ').replace('• ', '• ').trim(); });
    var tarifs = [t.adhesion ? 'adhésion ' + euros(t.adhesion) : '', t.carte10 ? 'carte 10 séances ' + euros(t.carte10) : '', t.carte5 ? 'carte 5 séances ' + euros(t.carte5) : ''].filter(Boolean).join(', ');
    var perso = (C.reglages(d).reinscription.message || '').trim();
    var sujets = ['Saison ' + sv + ' : on continue ensemble ?', 'Petit rappel : réinscription pour la saison ' + sv, 'Dernier rappel : votre place pour la saison ' + sv];
    var intro = [
      'Bonjour {prénom},\n\nLa saison touche à sa fin, merci pour tous ces moments partagés sur le tapis. La saison ' + sv + ' se prépare : j’espère vous y retrouver !',
      'Bonjour {prénom},\n\nJe me permets un petit rappel : les réinscriptions pour la saison ' + sv + ' sont ouvertes.',
      'Bonjour {prénom},\n\nDernier petit message au sujet de la saison ' + sv + ' : si vous souhaitez garder votre place, c’est le bon moment. Et si vous ne revenez pas, un simple mot me suffit, sans aucune obligation.'][Math.max(1, Math.min(3, +niveau || 1)) - 1];
    var texte = (perso ? perso.replace(/\{saison\}/g, sv) : intro) +
      (cours.length ? '\n\nLes cours prévus :\n' + cours.join('\n') : '') + (tarifs ? '\n\nTarifs : ' + tarifs + '.' : '') +
      (ha ? '\n\nInscription en ligne : ' + ha : '\n\nPour vous réinscrire, répondez simplement à ce message.') + '\n\nBelle journée,\n' + sign;
    return {sujet: sujets[Math.max(1, Math.min(3, +niveau || 1)) - 1], texte: texte, lien: ha};
  };
  /* Bilan pour l'AG : chiffres et motifs, aucun nom */
  C.bilanReinscription = function (d, auj) {
    var c = C.campagneReinscription(d, auj), motifs = {};
    c.lignes.forEach(function (l) { if (l.etat === 'parti') { var k = l.motif || 'sansReponse'; motifs[k] = (motifs[k] || 0) + 1; } });
    return {saison: c.saison, suivante: c.suivante, membres: c.compte.total, reinscrits: c.compte.reinscrits, enAttente: c.compte.relancer, partis: c.compte.partis, taux: c.taux, tauxPrecedent: c.tauxPrecedent,
      motifs: Object.keys(motifs).map(function (k) { return {motif: C.MOTIFS_DEPART[k] || k, nombre: motifs[k]}; }).sort(function (a, b) { return b.nombre - a.nombre; })};
  };

  /* ================== 5. Budget prévisionnel et trésorerie ================== */
  C.RECETTES_BUDGET = Object.assign({}, C.OBJETS, {subvention: 'Subventions'});
  C.DEPENSES_BUDGET = Object.assign({}, C.CATEGORIES_DEPENSES);
  function moisDeSaison(saison) { var b = C.bornesSaison(saison), out = [], y = +b.debut.slice(0, 4), m = +b.debut.slice(5, 7); for (var i = 0; i < 12; i++) { out.push(y + '-' + (m < 10 ? '0' : '') + m); m++; if (m > 12) { m = 1; y++; } } return out; }
  C.moisDeSaison = moisDeSaison;
  function compta2(d, saison) {
    var c = C.compta(d, saison), rec = {}, dep = {};
    Object.keys(C.RECETTES_BUDGET).forEach(function (k) { rec[k] = 0; }); Object.keys(C.DEPENSES_BUDGET).forEach(function (k) { dep[k] = 0; });
    d.paiements.forEach(function (p) { if (C.dansSaison(p.date, saison)) { var k = p.subventionId || p.objet === 'subvention' ? 'subvention' : (rec[p.objet] !== undefined ? p.objet : 'autre'); rec[k] += p.montant; } });
    Object.keys(c.depenses).forEach(function (k) { dep[dep[k] !== undefined ? k : 'autre'] += c.depenses[k]; });
    /* subventions accordées pour la saison (sans paiement saisi) : comptées au mois de la réponse */
    var pm = JSON.parse(JSON.stringify(c.parMois || {})), tr = c.totalRecettes;
    (d.subventions || []).forEach(function (x) {
      if (x.saison !== saison || x.statut !== 'accorde' || !(+x.accorde > 0)) return;
      if (d.paiements.some(function (p) { return p.subventionId === x.id; })) return;
      rec.subvention += +x.accorde; tr += +x.accorde;
      var m = String(x.reponse || x.envoye || C.bornesSaison(saison).debut).slice(0, 7); pm[m] = pm[m] || {recettes: 0, depenses: 0}; pm[m].recettes += +x.accorde;
    });
    Object.keys(rec).forEach(function (k) { rec[k] = arrondi(rec[k]); }); Object.keys(dep).forEach(function (k) { dep[k] = arrondi(dep[k]); });
    return {recettes: rec, depenses: dep, parMois: pm, totalRecettes: arrondi(tr), totalDepenses: c.totalDepenses};
  }
  function arr10(x) { return Math.round((+x || 0) / 10) * 10; }
  /* Proposition : la saison passée arrondie à 10 €, sinon une estimation d'après les tarifs et les adhérents actifs */
  C.propositionBudget = function (d, saison) {
    var p = compta2(d, precedenteDe(saison)), rec = {}, dep = {}, vide = !p.totalRecettes && !p.totalDepenses;
    Object.keys(p.recettes).forEach(function (k) { rec[k] = arr10(p.recettes[k]); }); Object.keys(p.depenses).forEach(function (k) { dep[k] = arr10(p.depenses[k]); });
    if (vide) {
      var t = (d.asso && d.asso.tarifs) || C.TARIFS_DEFAUT || {}, n = d.adherents.filter(function (a) { return a.statut === 'actif'; }).length;
      rec.adhesion = arr10(n * (+t.adhesion || 0)); rec.carte = arr10(n * (+t.carte10 || 0));
    }
    return {recettes: rec, depenses: dep, origine: vide ? 'estimation' : 'saison ' + precedenteDe(saison).replace('-', '–'), soldeDebut: 0, seuil: 0};
  };
  function lireMontantBudget(v, nom) { var n = typeof v === 'string' ? +v.replace(/\s/g, '').replace(',', '.') : +v; if (v === '' || v == null) n = 0; if (!isFinite(n) || n < 0 || n > 1e6) throw new Error(nom + ' : montant entre 0 et 1 000 000 € attendu'); return arrondi(n); }
  C.enregistrerBudget = function (d, saison, b) {
    if (!/^\d{4}-\d{4}$/.test(saison || '')) throw new Error('Saison attendue (ex. : 2026-2027)');
    var rec = {}, dep = {};
    Object.keys(C.RECETTES_BUDGET).forEach(function (k) { rec[k] = lireMontantBudget((b.recettes || {})[k], C.RECETTES_BUDGET[k]); });
    Object.keys(C.DEPENSES_BUDGET).forEach(function (k) { dep[k] = lireMontantBudget((b.depenses || {})[k], C.DEPENSES_BUDGET[k]); });
    var sd = typeof b.soldeDebut === 'string' ? +b.soldeDebut.replace(/\s/g, '').replace(',', '.') : +(b.soldeDebut || 0);
    if (!isFinite(sd) || Math.abs(sd) > 1e6) throw new Error('Solde en banque au début de la saison : montant attendu');
    d.budgets = d.budgets && typeof d.budgets === 'object' && !Array.isArray(d.budgets) ? d.budgets : {};
    d.budgets[saison] = {recettes: rec, depenses: dep, soldeDebut: arrondi(sd), seuil: lireMontantBudget(b.seuil, 'Seuil d’alerte'), maj: C.dateISO(new Date())};
    return d.budgets[saison];
  };
  C.budgetDe = function (d, saison) { return d.budgets && d.budgets[saison] ? d.budgets[saison] : null; };
  function somme(o) { var t = 0; Object.keys(o).forEach(function (k) { t += +o[k] || 0; }); return arrondi(t); }
  /* Prévu / réalisé par poste et mois par mois (prévu cumulé réparti sur 12 mois) */
  C.suiviBudget = function (d, saison, auj) {
    var b = C.budgetDe(d, saison); if (!b) return null;
    var r = compta2(d, saison), mois = moisDeSaison(saison), aj = auj0(auj).slice(0, 7);
    function postes(prev, real, noms) { return Object.keys(noms).map(function (k) { var p = +prev[k] || 0, x = +real[k] || 0; return {cle: k, nom: noms[k], prevu: p, realise: x, ecart: arrondi(x - p), pct: p ? Math.round(x * 100 / p) : null}; }).filter(function (l) { return l.prevu || l.realise; }); }
    var tp = {r: somme(b.recettes), d: somme(b.depenses)}, cumR = 0, cumD = 0;
    var parMois = mois.map(function (m, i) {
      var pm = r.parMois[m] || {recettes: 0, depenses: 0}; cumR += pm.recettes; cumD += pm.depenses;
      return {mois: m, recettes: arrondi(pm.recettes), depenses: arrondi(pm.depenses), prevuCumule: arrondi((tp.r - tp.d) * (i + 1) / 12), realiseCumule: m <= aj ? arrondi(cumR - cumD) : null};
    });
    return {saison: saison, recettes: postes(b.recettes, r.recettes, C.RECETTES_BUDGET), depenses: postes(b.depenses, r.depenses, C.DEPENSES_BUDGET),
      totalPrevuRecettes: tp.r, totalPrevuDepenses: tp.d, resultatPrevu: arrondi(tp.r - tp.d), totalRealiseRecettes: r.totalRecettes, totalRealiseDepenses: r.totalDepenses, resultatRealise: arrondi(r.totalRecettes - r.totalDepenses), parMois: parMois};
  };
  /* Trésorerie : solde de départ + réel jusqu'à ce mois ; ensuite le reste du prévu réparti sur les mois restants,
     plus les dépenses à payer et les factures en attente à leur échéance. Alerte si le solde passe sous le seuil. */
  C.tresoreriePrevue = function (d, saison, auj) {
    var b = C.budgetDe(d, saison); if (!b) return null;
    auj = auj0(auj);
    var r = compta2(d, saison), mois = moisDeSaison(saison), cur = auj.slice(0, 7), idx = mois.indexOf(cur);
    if (idx < 0) idx = cur < mois[0] ? -1 : 11;
    var flux = {}; mois.forEach(function (m) { flux[m] = {e: 0, s: 0, ce: 0, cs: 0}; });
    function moisFutur(iso) { var m = String(iso || '').slice(0, 7); if (!flux[m]) return m > mois[11] ? null : (idx + 1 <= 11 ? mois[Math.max(0, idx + 1)] : null); return mois.indexOf(m) <= idx ? (idx + 1 <= 11 ? mois[idx + 1] : null) : m; }
    /* encaissé : paiements (et subventions accordées) au mois où ils sont entrés */
    Object.keys(r.parMois).forEach(function (m) { if (flux[m]) flux[m].e += r.parMois[m].recettes; });
    /* payé : dépenses réglées, au mois du paiement ; une facture reçue « à payer » n'est pas encore sortie du compte */
    var payees = 0, connuesD = 0, connuesR = 0;
    (d.depenses || []).forEach(function (x) {
      if (!C.dansSaison(x.date, saison)) return;
      if (x.aPayer) { var mf = moisFutur(x.echeance || x.date); if (mf) { flux[mf].cs += x.montant; connuesD += x.montant; } return; }
      payees += x.montant; var mp = String(x.payeLe || x.date).slice(0, 7); if (!flux[mp]) mp = mp < mois[0] ? mois[0] : null; if (mp) flux[mp].s += x.montant;
    });
    /* factures émises pas encore payées : attendues à leur échéance (en retard : le mois prochain) */
    (d.factures || []).forEach(function (f) {
      if (f.type !== 'facture' || f.statut === 'annulee' || !C.etatFacture) return;
      var e = C.etatFacture(d, f, auj); if (!e || e.statut === 'payee' || e.statut === 'annulee' || !(+e.reste > 0)) return;
      var mf = moisFutur(f.echeance); if (mf) { flux[mf].ce += +e.reste; connuesR += +e.reste; }
    });
    var futurs = mois.length - 1 - idx, resteR = Math.max(0, somme(b.recettes) - r.totalRecettes - connuesR), resteD = Math.max(0, somme(b.depenses) - payees - connuesD);
    var partR = futurs > 0 ? resteR / futurs : 0, partD = futurs > 0 ? resteD / futurs : 0;
    var solde = (+b.soldeDebut || 0), lignes = [], alerte = null;
    mois.forEach(function (m, i) {
      var reel = i <= idx, f = flux[m], e = reel ? f.e : partR + f.ce, s = reel ? f.s : partD + f.cs;
      solde = arrondi(solde + e - s);
      lignes.push({mois: m, entrees: arrondi(e), sorties: arrondi(s), solde: solde, reel: reel});
      if (!reel && !alerte && b.seuil && solde < b.seuil) alerte = {mois: m, solde: solde, seuil: b.seuil};
    });
    return {saison: saison, soldeDebut: +b.soldeDebut || 0, seuil: b.seuil || 0, soldeActuel: idx >= 0 ? lignes[idx].solde : +b.soldeDebut || 0, soldeFin: lignes[11].solde, mois: lignes, alerte: alerte, aPayer: arrondi(connuesD), aRecevoir: arrondi(connuesR)};
  };
  /* « Si je fais ce stage » : résultat et nombre de participants pour être à l'équilibre */
  C.simulationStage = function (o) {
    function n(v, nom, max) { var x = typeof v === 'string' ? +v.replace(',', '.') : +(v || 0); if (!isFinite(x) || x < 0 || x > (max || 1e6)) throw new Error(nom + ' : valeur impossible'); return x; }
    var prix = n(o.prix, 'Prix par personne', 1e5), p = Math.round(n(o.participants, 'Participants', 500)), fixes = n(o.salle, 'Salle') + n(o.intervenant, 'Intervenant') + n(o.autresFixes, 'Autres frais fixes'), varPP = n(o.parPersonne, 'Frais par personne (repas…)', 1e5);
    var recette = arrondi(prix * p), cout = arrondi(fixes + varPP * p), marge = prix - varPP;
    return {recette: recette, cout: cout, resultat: arrondi(recette - cout), equilibre: marge > 0 ? Math.ceil(fixes / marge - 1e-9) : null, margeParPersonne: arrondi(marge)};
  };

  /* ================== Échéances, guides, migration ================== */
  var echBase = C.echeances;
  if (echBase && !echBase.__v132) {
    C.echeances = function (d, auj) {
      var l = echBase.apply(this, arguments);
      (l || []).forEach(function (e) { if (e && e.type === 'adhesion') e.ref = {vue: 'adherents', sous: 'reinscription'}; });
      try {
        var sa = C.saison(auj0(auj)), t = C.tresoreriePrevue(d, sa, auj);
        if (t && t.alerte && Array.isArray(l)) l.push({cle: 'treso-' + t.alerte.mois, type: 'echeance', famille: 'autres', date: t.alerte.mois + '-01', titre: 'Trésorerie basse prévue', detail: 'Solde prévu de ' + euros(t.alerte.solde) + ' en ' + t.alerte.mois.split('-').reverse().join('/') + ' (seuil ' + euros(t.alerte.seuil) + ')', ref: {vue: 'association', sous: 'budget'}, niveau: 'warn', alerte: true});
      } catch (e) { /* budget absent ou incomplet */ }
      return l;
    };
    C.echeances.__v132 = true;
  }
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'appel-iphone'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'appel-iphone', q: 'Comment faire l’appel sur l’iPhone ?', mots: 'appel iphone telephone presences cocher cours salle sans reseau qr', etapes: ['Planning › « 📱 Appel sur l’iPhone » : la première fois, scannez le QR « Installer » avec l’appareil photo puis « Sur l’écran d’accueil ».', 'Choisissez votre code (4 à 8 chiffres), puis « Préparer l’appel » : scannez les QR codes affichés avec la page Appel.', 'À la salle, cochez les présents (ou scannez les cartes). Au retour, « Envoyer au PC » : montrez le QR à la webcam ou collez le code reçu par mail.'], aller: {vue: 'planning'}},
    {id: 'cartes-adherent', q: 'Comment imprimer les cartes d’adhérent ?', mots: 'carte adherent qr code imprimer scanner perdue douchette', etapes: ['Adhérents › Cartes d’adhérent : cochez les personnes puis « Imprimer les cartes » (10 par feuille A4).', 'À l’arrivée, scannez la carte (iPhone, webcam ou douchette) : la présence est cochée au cours en cours.', 'Carte perdue : « Nouvelle carte » ; l’ancienne ne marche plus.'], aller: {vue: 'adherents'}},
    {id: 'reinscription', q: 'Comment lancer les réinscriptions ?', mots: 'reinscription renouveler adhesion fin de saison relance helloasso', etapes: ['Adhérents › Réinscriptions : trois listes (à relancer, réinscrits, ne revient pas).', '« Relancer » prépare le message (lien HelloAsso, tarifs, planning) et note la relance ; trois relances au plus.', 'Le taux de réinscription, comparé à l’an dernier, part dans le dossier d’AG sans aucun nom.'], aller: {vue: 'adherents'}},
    {id: 'budget', q: 'Comment faire le budget prévisionnel ?', mots: 'budget previsionnel tresorerie solde banque prevoir stage equilibre seuil', etapes: ['Association › Budget : « Proposer d’après la saison passée », puis ajustez chaque ligne.', 'Indiquez le solde en banque au 1er septembre et un seuil d’alerte.', 'Le graphique compare le prévu et le réel ; « Si je fais ce stage » donne le nombre de participants pour être à l’équilibre.'], aller: {vue: 'association'}},
    {id: 'icone-bureau', q: 'Comment mettre l’icône du logiciel sur le Bureau ?', mots: 'icone raccourci bureau barre des taches epingler menu demarrer lancer ouvrir', etapes: ['Réglages › Apparence › « Icône du logiciel » : « Créer les icônes » (Bureau et menu Démarrer).', 'Barre du bas : ouvrez le logiciel, clic droit sur son icône dans la barre des tâches › « Épingler à la barre des tâches ».', 'Version portable : si vous déplacez le fichier du logiciel, recréez les icônes.'], aller: {vue: 'reglages'}},
    {id: 'entete-imprimes', q: 'Comment mettre mon logo et mes coordonnées sur les documents ?', mots: 'logo entete en-tete adresse telephone mail coordonnees facture devis imprime pdf', etapes: ['Réglages › Documents PDF : choisissez le logo (« Choisir une image »).', 'Remplissez « En-tête des imprimés » : nom, adresse, téléphone, e-mail (case vide = fiche de l’association).', 'L’aperçu montre l’en-tête ; il apparaît sur les factures, devis, attestations, lettres et relevés.'], aller: {vue: 'reglages'}});

  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v132) {
    C.migrer = function (dd) {
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object') {
        if (!Array.isArray(x.appelsTel)) x.appelsTel = [];
        x.appelsTel = x.appelsTel.filter(function (a) { return a && a.id && Array.isArray(a.ids) && Array.isArray(a.seances); });
        if (!x.reinscription || typeof x.reinscription !== 'object' || Array.isArray(x.reinscription)) x.reinscription = {};
        if (!x.budgets || typeof x.budgets !== 'object' || Array.isArray(x.budgets)) x.budgets = {};
        if (!Array.isArray(x.cartesPerdues)) x.cartesPerdues = [];
        (x.adherents || []).forEach(function (a) { if (a && a.carteCode && !C.codeCarteValide(a.carteCode)) delete a.carteCode; });
      }
      return r;
    };
    C.migrer.__v132 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
