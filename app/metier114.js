/*
 * Un chemin vers Soi — 1.14.0 : contacter, sonder, partager, analyser (sans interface, testé sous Node)
 *  1. moyens de contact par personne (SMS, appel, WhatsApp, mail, préféré, refus) ;
 *  2. liens d'appel, de SMS, de WhatsApp et de mail, avec le message déjà écrit ;
 *  3. envois groupés par moyen (mail en copie cachée, SMS groupé, liste d'appels) ;
 *  4. modèles avec trous à remplir ; 5. journal de contact par personne ;
 *  6. sondages « qui sera là ? » (texte à coller dans WhatsApp, réponses par numéro, pointage → réservations) ;
 *  7. fichiers Excel tout prêts ; 9. carnet d'adresses (vCard) ; 10. heures de tranquillité ;
 *  11. statistiques pour décider : profil, fréquentation, croisements, fidélité, argent, stages, communication, conseils.
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT) return;
  var parId = C.parId;
  var r1 = function (x) { return Math.round((+x || 0) * 10) / 10; };
  var pct = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
  var nb = function (x) { return String(x).replace('.', ','); };

  /* ================== Réglages ================== */
  C.REGLAGES_DEFAUT.contact = {telephone: 'android', calmeDebut: '20:00', calmeFin: '08:00', calmeDimanche: true, signature: ''};
  C.CHOIX_REGLAGES['contact.telephone'] = {android: 'Android (Samsung, Xiaomi…)', iphone: 'iPhone'};
  var verifBase = C.verifierReglage;
  C.verifierReglage = function (chemin, v) {
    var r = verifBase.apply(this, arguments);
    if ((chemin === 'contact.calmeDebut' || chemin === 'contact.calmeFin') && r && !/^([01]\d|2[0-3]):[0-5]\d$/.test(r)) throw new Error('Heure au format 20:00 attendue');
    if (chemin === 'contact.signature') r = String(r).slice(0, 200);
    return r;
  };

  /* ================== 1. Moyens de contact ================== */
  C.MOYENS = {whatsapp: 'WhatsApp', sms: 'SMS', appel: 'Appel', mail: 'Mail'};
  C.GENRES = {femme: 'Femme', homme: 'Homme', autre: 'Autre'};
  C.mailValide = function (m) { return /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/i.test(String(m || '').trim()); };
  /* Numéro au format international avec « + » (pour tel: et sms:) */
  C.numeroAppel = function (tel) { var n = C.numeroWhatsApp(tel); return n ? '+' + n : ''; };
  /* Ce que la personne accepte (case jamais touchée = oui si la coordonnée existe) */
  C.moyensContact = function (a) {
    var tel = !!C.numeroWhatsApp(a && a.tel), mail = C.mailValide(a && a.mail), refus = !!(a && a.contactRefus);
    var choix = function (k, possible) { var v = a ? a['contact' + k.charAt(0).toUpperCase() + k.slice(1)] : undefined; return !refus && possible && v !== false; };
    var m = {whatsapp: choix('whatsapp', tel), sms: choix('sms', tel), appel: choix('appel', tel), mail: choix('mail', mail)};
    var pref = a && a.contactPrefere && m[a.contactPrefere] ? a.contactPrefere : (m.whatsapp ? 'whatsapp' : m.sms ? 'sms' : m.mail ? 'mail' : m.appel ? 'appel' : '');
    return {whatsapp: m.whatsapp, sms: m.sms, appel: m.appel, mail: m.mail, prefere: pref, refus: refus,
      problemes: [a && a.tel && !tel ? 'téléphone illisible' : '', a && a.mail && !mail ? 'mail illisible' : '', !(a && a.tel) && !(a && a.mail) ? 'aucune coordonnée' : ''].filter(Boolean)};
  };
  C.reglerContact = function (d, id, v) {
    var a = parId(d.adherents, id); if (!a) throw new Error('Personne introuvable');
    Object.keys(C.MOYENS).forEach(function (k) { var c = 'contact' + k.charAt(0).toUpperCase() + k.slice(1); if (c in v) a[c] = !!v[c]; });
    if ('contactPrefere' in v) { if (v.contactPrefere && !C.MOYENS[v.contactPrefere]) throw new Error('Moyen inconnu'); a.contactPrefere = v.contactPrefere || ''; }
    if ('contactRefus' in v) a.contactRefus = !!v.contactRefus;
    if ('genre' in v) { if (v.genre && !C.GENRES[v.genre]) throw new Error('Genre inconnu'); a.genre = v.genre || ''; }
    return C.moyensContact(a);
  };

  /* ================== 2. Liens ================== */
  C.lienAppel = function (tel) { var n = C.numeroAppel(tel); return n ? 'tel:' + n : ''; };
  C.lienSms = function (tels, texte, telephone) {
    var l = (Array.isArray(tels) ? tels : [tels]).map(C.numeroAppel).filter(Boolean);
    l = l.filter(function (x, i) { return l.indexOf(x) === i; });
    if (!l.length) return '';
    var t = String(texte == null ? '' : texte).slice(0, 1500);
    if (telephone === 'iphone' && l.length > 1) return 'sms:/open?addresses=' + l.join(',') + (t ? '&body=' + encodeURIComponent(t) : '');
    return 'sms:' + l.join(telephone === 'iphone' ? ',' : ';') + (t ? '?&body=' + encodeURIComponent(t) : '');
  };
  /* Mail : copie cachée, découpé pour rester sous la longueur qu'acceptent les messageries */
  C.liensMailGroupe = function (mails, sujet, texte) {
    var l = (mails || []).map(function (m) { return String(m || '').trim().toLowerCase(); }).filter(C.mailValide);
    l = l.filter(function (x, i) { return l.indexOf(x) === i; });
    var corps = '&subject=' + encodeURIComponent(String(sujet || '').slice(0, 150)) + '&body=' + encodeURIComponent(String(texte || '').slice(0, 1200));
    var paquets = [], cur = [];
    l.forEach(function (m) { if (cur.length && (cur.join(',').length + m.length > 1400 || cur.length >= 40)) { paquets.push(cur); cur = []; } cur.push(m); });
    if (cur.length) paquets.push(cur);
    return paquets.map(function (p) { return {nombre: p.length, lien: 'mailto:?bcc=' + p.join(',') + corps}; });
  };

  /* ================== 3. Destinataires d'un envoi groupé ================== */
  C.GROUPES_CONTACT = {tous: 'Tous les adhérents actifs', essais: 'Les personnes à l’essai', seance: 'Les inscrits d’une séance', attente: 'La liste d’attente d’une séance', cours: 'Les habitués d’un cours', stage: 'Les inscrits d’un stage', lieu: 'Les habitués d’un lieu', inactifs: 'Les inactifs (plus venus depuis 30 jours)', choix: 'Des personnes choisies'};
  C.personnesGroupe = function (d, g, auj) {
    g = g || {}; auj = auj || C.dateISO(new Date());
    var vivants = d.adherents.filter(function (a) { return a.statut !== 'ancien'; }), ids;
    switch (g.type) {
      case 'essais': ids = vivants.filter(function (a) { return a.statut === 'essai'; }).map(function (a) { return a.id; }); break;
      case 'seance': case 'attente': { var s = parId(d.seances, g.id); ids = s ? (g.type === 'attente' ? (s.attente || []) : (s.reserves || []).concat(s.presents || [])) : []; break; }
      case 'cours': ids = vivants.filter(function (a) { return d.seances.some(function (s) { return s.coursId === g.id && C.ecartJours(s.date, auj) <= 120 && s.date <= auj && (s.presents || []).indexOf(a.id) >= 0; }); }).map(function (a) { return a.id; }); break;
      case 'stage': { var st = parId(d.stages, g.id); ids = st ? (st.inscrits || []).filter(function (i) { return !i.annule && i.adherentId; }).map(function (i) { return i.adherentId; }) : []; break; }
      case 'lieu': ids = vivants.filter(function (a) { return a.lieuHabituel === g.id; }).map(function (a) { return a.id; }); break;
      case 'inactifs': ids = C.inactifs(d, auj, 30).map(function (x) { return x.id; }); break;
      case 'choix': ids = (g.ids || []).slice(); break;
      default: ids = vivants.filter(function (a) { return a.statut !== 'essai'; }).map(function (a) { return a.id; });
    }
    var vus = {}; return ids.filter(function (id) { if (vus[id] || !parId(d.adherents, id)) return false; vus[id] = 1; return true; });
  };
  /* Qui peut être joint par ce moyen, et pourquoi les autres non */
  C.destinataires = function (d, ids, moyen) {
    var ok = [], exclus = [];
    (ids || []).forEach(function (id) {
      var a = parId(d.adherents, id); if (!a) return;
      var m = C.moyensContact(a);
      if (m.refus) exclus.push({id: id, nom: C.nomComplet(a), raison: 'ne veut pas être contacté(e)'});
      else if (moyen === 'prefere' ? m.prefere : m[moyen]) ok.push({id: id, nom: C.nomComplet(a), moyen: moyen === 'prefere' ? m.prefere : moyen, tel: a.tel || '', mail: a.mail || ''});
      else exclus.push({id: id, nom: C.nomComplet(a), raison: (moyen === 'mail' ? (a.mail ? 'mail non coché ou illisible' : 'pas de mail') : (a.tel ? C.MOYENS[moyen] + ' non coché ou numéro illisible' : 'pas de téléphone'))});
    });
    return {ok: ok, exclus: exclus};
  };

  /* ================== 4. Modèles avec trous à remplir ================== */
  C.TROUS = ['{prénom}', '{nom}', '{date}', '{heure}', '{séance}', '{lieu}', '{places}', '{association}', '{signature}'];
  C.remplirTrous = function (d, texte, a, ctx) {
    ctx = ctx || {};
    var s = ctx.seanceId ? parId(d.seances, ctx.seanceId) : null, c = s ? parId(d.cours, s.coursId) || {} : {}, l = c.lieuId ? parId(d.lieux, c.lieuId) || {} : {};
    var places = '';
    if (s) { var cap = +c.capacite || 0; places = cap ? String(Math.max(0, cap - C.placesPrises(d, s))) : ''; }
    var sign = (C.reglages(d).contact || {}).signature || (d.asso && d.asso.responsable ? String(d.asso.responsable).split(' ')[0] : '') || 'Sarah';
    var val = {prénom: (a && a.prenom) || '', prenom: (a && a.prenom) || '', nom: (a && a.nom) || '', date: (s ? C.jourCourt(s.date) : (ctx.date ? C.jourCourt(ctx.date) : '')).replace(/^./, function (z) { return z.toLowerCase(); }), heure: s ? C.heureCourte(C.heureSeance(d, s)) : (ctx.heure || ''),
      séance: s ? (c.nom || 'le cours') : '', seance: s ? (c.nom || 'le cours') : '', lieu: l.nom || ctx.lieu || '', places: places, association: (d.asso && d.asso.nom) || 'Un chemin vers Soi', signature: sign};
    return String(texte == null ? '' : texte).replace(/\{([a-zéè]+)\}/gi, function (m, k) { k = k.toLowerCase(); return Object.prototype.hasOwnProperty.call(val, k) ? val[k] : m; }).replace(/ +([,.])/g, '$1').replace(/[ \t]+\n/g, '\n');
  };
  C.MODELES_CONTACT = [
    {id: 'rappel', titre: 'Rappel de la séance', sujet: 'Rappel : yoga {date}', texte: 'Bonjour {prénom},\n\nPetit rappel : séance de {séance} {date} à {heure} ({lieu}).\n\nÀ bientôt sur le tapis,\n{signature}'},
    {id: 'annulation', titre: 'Cours annulé', sujet: 'Cours annulé {date}', texte: 'Bonjour {prénom},\n\nLe cours de {séance} {date} à {heure} ({lieu}) est annulé. Je vous prie de m’en excuser.\n\n{signature}'},
    {id: 'place', titre: 'Une place s’est libérée', sujet: 'Une place pour vous {date}', texte: 'Bonjour {prénom},\n\nUne place s’est libérée pour {séance} {date} à {heure} ({lieu}). Elle est pour vous si vous le souhaitez : dites-le-moi vite.\n\n{signature}'},
    {id: 'relance', titre: 'On ne vous voit plus', sujet: 'Au plaisir de vous revoir', texte: 'Bonjour {prénom},\n\nCela fait quelque temps que je ne vous ai pas vu(e) au cours. J’espère que tout va bien ! Le tapis vous attend quand vous voulez.\n\nBelle journée,\n{signature}'},
    {id: 'libre', titre: 'Message libre', sujet: '{association}', texte: 'Bonjour {prénom},\n\n\n\n{signature}'}
  ];

  /* ================== 5. Journal de contact ================== */
  var MAX_JOURNAL = 5000;
  C.noterContact = function (d, ids, moyen, objet, quand) {
    if (!C.MOYENS[moyen]) throw new Error('Moyen inconnu');
    d.contacts = Array.isArray(d.contacts) ? d.contacts : [];
    var q = quand || new Date().toISOString(), g = C.id('g');
    (ids || []).forEach(function (id) { if (parId(d.adherents, id)) d.contacts.push({id: C.id('k'), adherentId: id, date: q, moyen: moyen, objet: String(objet || '').slice(0, 120), groupe: g}); });
    if (d.contacts.length > MAX_JOURNAL) d.contacts.splice(0, d.contacts.length - MAX_JOURNAL);
    return (ids || []).length;
  };
  C.journalContact = function (d, id) { return (d.contacts || []).filter(function (k) { return k.adherentId === id; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); };

  /* ================== 3 bis. Liste d'appels ================== */
  C.ETATS_APPEL = {afaire: 'À appeler', repondu: 'Répondu', message: 'Message laissé', rappeler: 'À rappeler', injoignable: 'Injoignable'};
  C.nouvelleListeAppels = function (d, ids, titre, auj) {
    var l = C.destinataires(d, ids, 'appel').ok;
    if (!l.length) throw new Error('Personne à appeler (aucun numéro coché « Appel »)');
    d.appels = Array.isArray(d.appels) ? d.appels : [];
    var x = {id: C.id('ap'), titre: String(titre || 'Appels').slice(0, 80), cree: auj || C.dateISO(new Date()), lignes: l.map(function (p) { return {adherentId: p.id, etat: 'afaire', note: '', quand: ''}; })};
    d.appels.unshift(x); if (d.appels.length > 50) d.appels.length = 50;
    return x;
  };
  C.majAppel = function (d, listeId, adherentId, v, quand) {
    var x = parId(d.appels || [], listeId); if (!x) throw new Error('Liste introuvable');
    var l = x.lignes.filter(function (z) { return z.adherentId === adherentId; })[0]; if (!l) throw new Error('Personne absente de la liste');
    if (v.etat !== undefined) { if (!C.ETATS_APPEL[v.etat]) throw new Error('État inconnu'); l.etat = v.etat; l.quand = quand || new Date().toISOString(); if (v.etat !== 'afaire') C.noterContact(d, [adherentId], 'appel', x.titre + ' — ' + C.ETATS_APPEL[v.etat], l.quand); }
    if (v.note !== undefined) l.note = String(v.note).slice(0, 300);
    return l;
  };
  C.bilanAppels = function (x) { var b = {total: x.lignes.length}; Object.keys(C.ETATS_APPEL).forEach(function (k) { b[k] = x.lignes.filter(function (l) { return l.etat === k; }).length; }); b.restants = b.afaire + b.rappeler; return b; };

  /* ================== 10. Heures de tranquillité ================== */
  C.momentCalme = function (d, quand) {
    var r = C.reglages(d).contact, x = quand instanceof Date ? quand : new Date(quand || Date.now());
    var m = x.getHours() * 60 + x.getMinutes(), deb = C.hm ? C.hm(r.calmeDebut) : null, fin = C.hm ? C.hm(r.calmeFin) : null;
    if (r.calmeDimanche && x.getDay() === 0) return 'C’est dimanche : le message peut attendre demain.';
    if (deb != null && fin != null) { var dedans = deb > fin ? (m >= deb || m < fin) : (m >= deb && m < fin); if (dedans) return 'Il est ' + x.getHours() + 'h' + ('0' + x.getMinutes()).slice(-2) + ' : heure de tranquillité (de ' + r.calmeDebut.replace(':', 'h') + ' à ' + r.calmeFin.replace(':', 'h') + ').'; }
    return '';
  };

  /* ================== 9. Carnet d'adresses (vCard 3.0) ================== */
  function vEsc(s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'); }
  C.vcard = function (d, ids) {
    var org = (d.asso && d.asso.nom) || 'Un chemin vers Soi';
    return (ids || []).map(function (id) {
      var a = parId(d.adherents, id); if (!a) return '';
      var l = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + vEsc(a.nom) + ';' + vEsc(a.prenom) + ';;;', 'FN:' + vEsc(C.nomComplet(a)), 'ORG:' + vEsc(org), 'CATEGORIES:' + vEsc('Yoga ' + org)];
      if (C.numeroAppel(a.tel)) l.push('TEL;TYPE=CELL:' + C.numeroAppel(a.tel));
      if (C.mailValide(a.mail)) l.push('EMAIL;TYPE=INTERNET:' + String(a.mail).trim());
      l.push('END:VCARD'); return l.join('\r\n');
    }).filter(Boolean).join('\r\n') + '\r\n';
  };

  /* ================== 6. Sondages « qui sera là ? » ================== */
  C.CHOIX_SONDAGE = ['✅ Je viens', '❌ Je ne viens pas', '🤔 Peut-être'];
  C.nouveauSondage = function (d, o, auj) {
    o = o || {}; d.sondages = Array.isArray(d.sondages) ? d.sondages : [];
    var s = o.seanceId ? parId(d.seances, o.seanceId) : null, st = o.stageId ? parId(d.stages, o.stageId) : null;
    if (o.seanceId && !s) throw new Error('Séance introuvable'); if (o.stageId && !st) throw new Error('Stage introuvable');
    var c = s ? parId(d.cours, s.coursId) || {} : {};
    var q = String(o.question || '').trim() || (s ? (c.nom || 'Cours') + ' ' + C.jourCourt(s.date) + ' à ' + C.heureCourte(C.heureSeance(d, s)) + ' : serez-vous là ?' : st ? st.titre + ' (' + C.jourCourt(st.debut) + ') : serez-vous là ?' : '');
    if (!q) throw new Error('Écrivez la question');
    var choix = Array.isArray(o.choix) && o.choix.filter(function (x) { return String(x).trim(); }).length >= 2 ? o.choix.map(function (x) { return String(x).trim().slice(0, 100); }).filter(Boolean).slice(0, 12) : C.CHOIX_SONDAGE.slice();
    var x = {id: C.id('so'), question: q.slice(0, 255), choix: choix, seanceId: s ? s.id : '', stageId: st ? st.id : '', cree: auj || C.dateISO(new Date()), reponses: {}, envoyes: [], clos: false};
    d.sondages.unshift(x); if (d.sondages.length > 200) d.sondages.length = 200;
    return x;
  };
  /* À coller dans WhatsApp : « Sondage », puis la question et les choix un par un */
  C.texteSondageWhatsApp = function (x) { return {question: x.question, choix: x.choix.slice(), tout: x.question + '\n' + x.choix.join('\n')}; };
  C.texteSondageNumeros = function (d, x) {
    var sign = (C.reglages(d).contact || {}).signature || (d.asso && d.asso.responsable ? String(d.asso.responsable).split(' ')[0] : '') || 'Sarah';
    return x.question + '\n\nRépondez simplement par :\n' + x.choix.map(function (c, i) { return (i + 1) + ' → ' + c.replace(/^[^\wÀ-ÿ]+/, ''); }).join('\n') + '\n\nMerci !\n' + sign;
  };
  /* Réponse d'une personne : pour une séance, « je viens » réserve, « je ne viens pas » libère la place */
  C.repondreSondage = function (d, sondageId, adherentId, index, quandMs) {
    var x = parId(d.sondages || [], sondageId); if (!x) throw new Error('Sondage introuvable');
    if (!parId(d.adherents, adherentId)) throw new Error('Personne introuvable');
    if (index === null || index === undefined || index === '') { delete x.reponses[adherentId]; return {etat: 'efface'}; }
    index = +index; if (!(index >= 0 && index < x.choix.length && index === Math.floor(index))) throw new Error('Choix impossible');
    x.reponses[adherentId] = index;
    var r = {etat: 'note'};
    if (x.seanceId) {
      var s = parId(d.seances, x.seanceId);
      if (s && !s.annulee && s.date >= C.dateISO(new Date(quandMs || Date.now())).slice(0, 10)) {
        if (index === 0) r = C.reserver(d, s.id, adherentId);
        else if (index === 1) r = C.desister(d, s.id, adherentId, quandMs || Date.now());
      }
    }
    return r;
  };
  /* Réponses recopiées d'un fil WhatsApp ou de SMS : une ligne par personne (« Claire : 1 », « Marc oui », « Léa - non ») */
  C.lireReponsesSondage = function (d, x, texte) {
    var out = {reconnues: [], inconnues: []};
    String(texte || '').split(/\r?\n/).forEach(function (l) {
      l = l.replace(/^\[[^\]]*\]\s*/, '').replace(/^\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4},?\s*\d{1,2}:\d{2}\s*-\s*/, '').trim(); if (!l) return;
      var m = /^(.+?)\s*[:\-–]?\s*(\d{1,2}|oui|non|ok|present|présent|présente|absent|absente|peut[- ]?[eê]tre|je viens|je ne viens pas|✅|❌|🤔)\s*[.!]*$/i.exec(l);
      if (!m) { out.inconnues.push(l); return; }
      var rep = m[2].toLowerCase(), i = /^\d+$/.test(rep) ? +rep - 1 : /oui|ok|pr[ée]sent|je viens|✅/.test(rep) ? 0 : /^non|absent|ne viens|❌/.test(rep) ? 1 : 2;
      if (!(i >= 0 && i < x.choix.length)) { out.inconnues.push(l); return; }
      var p = C.rapprocherPersonne ? C.rapprocherPersonne(d, {nomComplet: m[1].trim()}) : {sur: false};
      if (p.sur) out.reconnues.push({adherentId: p.adherentId, index: i, ligne: l}); else out.inconnues.push(l);
    });
    return out;
  };
  C.bilanSondage = function (d, x) {
    var n = x.choix.map(function () { return 0; }), ids = Object.keys(x.reponses);
    ids.forEach(function (id) { n[x.reponses[id]]++; });
    var envoyes = x.envoyes.length, sans = x.envoyes.filter(function (id) { return !(id in x.reponses); });
    return {reponses: ids.length, parChoix: n, envoyes: envoyes, tauxReponse: envoyes ? pct(ids.filter(function (id) { return x.envoyes.indexOf(id) >= 0; }).length, envoyes) : null, sansReponse: sans};
  };

  /* ================== 7. Fichiers Excel tout prêts ================== */
  C.TABLEAUX_EXCEL = {places: 'Séances et places restantes', planning: 'Planning du mois', seance: 'Inscrits d’une séance', stage: 'Inscrits d’un stage', releve: 'Relevé d’un adhérent', contacts: 'Liste de contacts', sondage: 'Réponses à un sondage'};
  /* Contient des données personnelles ? (alors jamais partagé par un lien) */
  C.EXCEL_PERSONNEL = {seance: true, stage: true, releve: true, contacts: true, sondage: true};
  function dfr(iso) { return iso ? String(iso).slice(0, 10).split('-').reverse().join('/') : ''; }
  C.tableauExcel = function (d, type, o, auj) {
    o = o || {}; auj = auj || C.dateISO(new Date());
    var asso = (d.asso && d.asso.nom) || 'Un chemin vers Soi', f = function (n, lignes) { return {nom: n.slice(0, 31), lignes: lignes}; };
    switch (type) {
      case 'places': {
        var n = Math.max(1, Math.min(8, +o.semaines || 2));
        var l = C.placesSeances(d, auj, C.ajouterJours(auj, n * 7 - 1)).map(function (x) { return [dfr(x.date), C.jourCourt(x.date).split(' ')[0], C.heureCourte(x.heure), x.cours, x.lieu, x.capacite || '', x.prises, x.annulee ? '' : x.restantes === null ? '' : x.restantes, x.etat]; });
        return {fichier: 'Places ' + asso + ' ' + dfr(auj).replace(/\//g, '-'), feuilles: [f('Places', [['Date', 'Jour', 'Heure', 'Cours', 'Lieu', 'Places', 'Réservées', 'Restantes', 'État']].concat(l))]};
      }
      case 'planning': {
        var mois = /^\d{4}-\d{2}$/.test(o.mois || '') ? o.mois : auj.slice(0, 7), du = mois + '-01', au = C.ajouterJours(C.ajouterJours(du, 32).slice(0, 7) + '-01', -1);
        var p = C.placesSeances(d, du, au).map(function (x) { return [dfr(x.date), C.jourCourt(x.date).split(' ')[0], C.heureCourte(x.heure), x.cours, x.lieu, x.annulee ? 'Annulé' : 'Prévu', x.prises, x.capacite || '']; });
        return {fichier: 'Planning ' + mois, feuilles: [f('Planning ' + mois, [['Date', 'Jour', 'Heure', 'Cours', 'Lieu', 'État', 'Réservées', 'Places']].concat(p))]};
      }
      case 'seance': {
        var s = parId(d.seances, o.seanceId); if (!s) throw new Error('Choisissez une séance');
        var c = parId(d.cours, s.coursId) || {}, ligne = function (id, etat) { var a = parId(d.adherents, id) || {}; return [a.nom || '', a.prenom || '', a.tel || '', a.mail || '', etat]; };
        var li = (s.presents || []).map(function (id) { return ligne(id, 'Présent(e)'); }).concat((s.reserves || []).filter(function (id) { return (s.presents || []).indexOf(id) < 0; }).map(function (id) { return ligne(id, 'Réservé(e)'); }), (s.attente || []).map(function (id, i) { return ligne(id, 'Liste d’attente n° ' + (i + 1)); }));
        return {fichier: 'Inscrits ' + (c.nom || 'cours') + ' ' + s.date, feuilles: [f('Inscrits', [['Nom', 'Prénom', 'Téléphone', 'Mail', 'État']].concat(li))]};
      }
      case 'stage': {
        var st = parId(d.stages, o.stageId); if (!st) throw new Error('Choisissez un stage');
        var ins = (st.inscrits || []).filter(function (i) { return !i.annule; }).map(function (i) {
          var a = i.adherentId ? parId(d.adherents, i.adherentId) || {} : {}, verse = C.verseParInscrit ? C.verseParInscrit(d, st, i.id) : 0, du2 = C.prixInscrit ? C.prixInscrit(st, i) : +st.prix || 0;
          return [a.nom || i.nom || '', a.prenom || '', a.tel || i.tel || '', a.mail || i.mail || '', i.attente ? 'Liste d’attente' : 'Inscrit(e)', i.hebergement ? 'Oui' : 'Non', du2, verse, C.arrondi(du2 - verse)];
        });
        return {fichier: 'Inscrits ' + st.titre, feuilles: [f('Inscrits', [['Nom', 'Prénom', 'Téléphone', 'Mail', 'État', 'Hébergé(e)', 'Prix (€)', 'Versé (€)', 'Reste (€)']].concat(ins))]};
      }
      case 'releve': {
        var a2 = parId(d.adherents, o.adherentId); if (!a2) throw new Error('Choisissez une personne');
        var pr = d.seances.filter(function (x) { return !x.annulee && ((x.presents || []).indexOf(a2.id) >= 0 || (x.essais || []).indexOf(a2.id) >= 0); }).sort(function (x, y) { return x.date < y.date ? -1 : 1; })
          .map(function (x) { var c2 = parId(d.cours, x.coursId) || {}; return [dfr(x.date), C.heureCourte(C.heureSeance(d, x)), c2.nom || '', (parId(d.lieux, c2.lieuId) || {}).nom || '']; });
        var pa = d.paiements.filter(function (p) { return p.adherentId === a2.id; }).sort(function (x, y) { return x.date < y.date ? -1 : 1; }).map(function (p) { return [dfr(p.date), p.libelle || p.objet || '', p.mode || '', p.montant]; });
        var so = C.soldeSeances(d, a2.id);
        return {fichier: 'Relevé ' + C.nomComplet(a2), feuilles: [f('Séances', [['Date', 'Heure', 'Cours', 'Lieu']].concat(pr, [[], ['Séances restantes sur la carte', so.solde]])), f('Paiements', [['Date', 'Objet', 'Mode', 'Montant (€)']].concat(pa))]};
      }
      case 'contacts': {
        var ids = o.ids && o.ids.length ? o.ids : d.adherents.filter(function (a) { return a.statut !== 'ancien'; }).map(function (a) { return a.id; });
        var lc = ids.map(function (id) { var a = parId(d.adherents, id); if (!a) return null; var m = C.moyensContact(a); return [a.nom || '', a.prenom || '', a.tel || '', a.mail || '', a.ville || '', m.whatsapp ? 'Oui' : '', m.sms ? 'Oui' : '', m.appel ? 'Oui' : '', m.mail ? 'Oui' : '', C.MOYENS[m.prefere] || '', m.refus ? 'Ne veut pas être contacté(e)' : '']; }).filter(Boolean);
        return {fichier: 'Contacts ' + asso, feuilles: [f('Contacts', [['Nom', 'Prénom', 'Téléphone', 'Mail', 'Ville', 'WhatsApp', 'SMS', 'Appel', 'Mail', 'Préféré', 'Remarque']].concat(lc))]};
      }
      case 'sondage': {
        var x = parId(d.sondages || [], o.sondageId); if (!x) throw new Error('Choisissez un sondage');
        var lr = Object.keys(x.reponses).map(function (id) { var a = parId(d.adherents, id) || {}; return [a.nom || '', a.prenom || '', x.choix[x.reponses[id]]]; });
        x.envoyes.filter(function (id) { return !(id in x.reponses); }).forEach(function (id) { var a = parId(d.adherents, id) || {}; lr.push([a.nom || '', a.prenom || '', 'Pas de réponse']); });
        var b = C.bilanSondage(d, x);
        return {fichier: 'Sondage ' + x.cree, feuilles: [f('Réponses', [[x.question], [], ['Nom', 'Prénom', 'Réponse']].concat(lr)), f('Bilan', [['Choix', 'Nombre']].concat(x.choix.map(function (c, i) { return [c, b.parChoix[i]]; }), [['Sans réponse', b.sansReponse.length]]))]};
      }
    }
    throw new Error('Tableau inconnu');
  };

  /* ================== 11. Statistiques pour décider ================== */
  C.TRANCHES_AGE = [['moins30', 'Moins de 30 ans', 0, 29], ['30-44', '30 à 44 ans', 30, 44], ['45-59', '45 à 59 ans', 45, 59], ['60-74', '60 à 74 ans', 60, 74], ['75plus', '75 ans et plus', 75, 200]];
  C.TRANCHES_ANCIENNETE = [['moins3m', 'Moins de 3 mois', 0, 89], ['3-12m', '3 à 12 mois', 90, 364], ['1-2a', '1 à 2 ans', 365, 729], ['2aplus', '2 ans et plus', 730, 99999]];
  C.CRENEAUX = [['matin', 'Matin (avant 12h)', 0, 719], ['midi', 'Midi (12h–14h)', 720, 839], ['apres', 'Après-midi (14h–18h)', 840, 1079], ['soir', 'Soir (après 18h)', 1080, 1440]];
  C.FREQUENCES = [['occasionnel', 'Occasionnels (moins de 2 fois par mois)'], ['regulier', 'Réguliers (environ 1 fois par semaine)'], ['assidu', 'Assidus (plus d’une fois par semaine)']];
  C.ageAu = function (naissance, auj) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(naissance || '')) return null;
    var a = +auj.slice(0, 4) - +naissance.slice(0, 4); if (auj.slice(5) < naissance.slice(5)) a--;
    return a >= 0 && a < 120 ? a : null;
  };
  function tranche(liste, v) { if (v === null || v === undefined || isNaN(v)) return null; for (var i = 0; i < liste.length; i++) if (v >= liste[i][2] && v <= liste[i][3]) return liste[i][0]; return null; }
  C.trancheAge = function (age) { return tranche(C.TRANCHES_AGE, age); };
  function minutesH(h) { var p = String(h || '').split(':'); return p.length === 2 ? +p[0] * 60 + +p[1] : NaN; }
  C.creneau = function (h) { return tranche(C.CRENEAUX, minutesH(h)); };
  var JOURS_L = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  function compter(liste, cle) { var m = {}; liste.forEach(function (x) { var k = cle(x); if (k === null || k === undefined || k === '') k = '?'; m[k] = (m[k] || 0) + 1; }); return m; }
  function versListe(m, libelles, ordre) {
    var total = Object.keys(m).reduce(function (s, k) { return s + m[k]; }, 0);
    var cles = ordre ? ordre.filter(function (k) { return m[k]; }).concat(Object.keys(m).filter(function (k) { return ordre.indexOf(k) < 0; })) : Object.keys(m).sort(function (a, b) { return m[b] - m[a] || (a < b ? -1 : 1); });
    return cles.map(function (k) { return {cle: k, libelle: k === '?' ? 'Non renseigné' : (libelles && libelles[k]) || k, n: m[k], part: pct(m[k], total)}; });
  }
  function libellesDe(t) { var o = {}; t.forEach(function (x) { o[x[0]] = x[1]; }); return o; }
  C.PERIODES_STATS = {'3m': '3 derniers mois', '6m': '6 derniers mois', saison: 'Cette saison', '12m': '12 derniers mois', tout: 'Depuis le début'};
  C.bornesPeriode = function (cle, auj) {
    if (cle === '3m') return {du: C.ajouterJours(auj, -91), au: auj};
    if (cle === '6m') return {du: C.ajouterJours(auj, -182), au: auj};
    if (cle === '12m') return {du: C.ajouterJours(auj, -365), au: auj};
    if (cle === 'saison') { var b = C.bornesSaison(C.saison(auj)); return {du: b.debut, au: auj < b.fin ? auj : b.fin}; }
    return {du: '2000-01-01', au: auj};
  };

  C.analyseStrategie = function (d, opts) {
    opts = opts || {};
    var auj = opts.auj || C.dateISO(new Date()), per = opts.du ? {du: opts.du, au: opts.au || auj} : C.bornesPeriode(opts.periode || 'saison', auj);
    var mois = Math.max(1, C.ecartJours(per.du, per.au) / 30.44), semaines = Math.max(1, (C.ecartJours(per.du, per.au) + 1) / 7);
    var coursOk = function (c) { return c && (!opts.lieuId || c.lieuId === opts.lieuId) && (!opts.coursId || c.id === opts.coursId); };
    var seances = d.seances.filter(function (s) { return !s.annulee && s.date >= per.du && s.date <= per.au && s.date <= auj && coursOk(parId(d.cours, s.coursId)); });
    var tous = d.adherents.filter(function (a) { return a.statut !== 'supprime'; });
    /* présences par personne */
    var pres = {}, dates = {}, creneaux = {}, coursDe = {};
    seances.forEach(function (s) {
      var c = parId(d.cours, s.coursId) || {}, h = C.heureSeance(d, s), cr = C.creneau(h);
      (s.presents || []).concat(s.essais || []).forEach(function (id) {
        pres[id] = (pres[id] || 0) + 1; (dates[id] = dates[id] || []).push(s.date);
        (creneaux[id] = creneaux[id] || {})[cr] = (creneaux[id][cr] || 0) + 1; (coursDe[id] = coursDe[id] || {})[c.id] = (coursDe[id][c.id] || 0) + 1;
      });
    });
    var premiere = {}, derniere = {};
    d.seances.forEach(function (s) { if (s.annulee || s.date > auj) return; (s.presents || []).concat(s.essais || []).forEach(function (id) { if (!premiere[id] || s.date < premiere[id]) premiere[id] = s.date; if (!derniere[id] || s.date > derniere[id]) derniere[id] = s.date; }); });
    var pratiquants = tous.filter(function (a) { return pres[a.id]; });
    var groupe = opts.lieuId || opts.coursId ? pratiquants : tous.filter(function (a) { return a.statut !== 'ancien' || pres[a.id]; });
    var age = function (a) { return C.trancheAge(C.ageAu(a.naissance, auj)); };
    var anciennete = function (a) { var dep = a.cree || premiere[a.id]; return dep ? tranche(C.TRANCHES_ANCIENNETE, C.ecartJours(dep, auj)) : null; };
    var freq = function (a) { var parMois = (pres[a.id] || 0) / mois; return !pres[a.id] ? null : parMois < 2 ? 'occasionnel' : parMois <= 5.5 ? 'regulier' : 'assidu'; };
    var villeDe = function (a) { var v = String(a.ville || '').trim(); return v ? v.charAt(0).toUpperCase() + v.slice(1) : null; };
    var res = {periode: {du: per.du, au: per.au, mois: r1(mois)}, filtres: {lieuId: opts.lieuId || '', coursId: opts.coursId || ''}};

    /* Effectifs et profil */
    res.effectifs = {fiches: tous.length, actifs: tous.filter(function (a) { return a.statut === 'actif'; }).length, essais: tous.filter(function (a) { return a.statut === 'essai'; }).length, anciens: tous.filter(function (a) { return a.statut === 'ancien'; }).length, pratiquants: pratiquants.length, groupe: groupe.length};
    var ages = groupe.map(function (a) { return C.ageAu(a.naissance, auj); }).filter(function (x) { return x !== null; });
    res.profil = {
      age: versListe(compter(groupe, age), libellesDe(C.TRANCHES_AGE), C.TRANCHES_AGE.map(function (x) { return x[0]; }).concat('?')),
      ageMoyen: ages.length ? Math.round(ages.reduce(function (s, x) { return s + x; }, 0) / ages.length) : null,
      genre: versListe(compter(groupe, function (a) { return a.genre || null; }), C.GENRES, ['femme', 'homme', 'autre', '?']),
      villes: versListe(compter(groupe, villeDe)).slice(0, 12),
      anciennete: versListe(compter(groupe, anciennete), libellesDe(C.TRANCHES_ANCIENNETE), C.TRANCHES_ANCIENNETE.map(function (x) { return x[0]; }).concat('?')),
      niveau: versListe(compter(groupe, function (a) { return a.niveau || null; })),
      origine: versListe(compter(groupe, function (a) { return a.connu || (a.source === 'Google Sheet' ? 'gsheet' : null); }), Object.assign({gsheet: 'Feuille Google'}, C.ORIGINES)),
      renseigne: {age: pct(ages.length, groupe.length), genre: pct(groupe.filter(function (a) { return a.genre; }).length, groupe.length), ville: pct(groupe.filter(villeDe).length, groupe.length), origine: pct(groupe.filter(function (a) { return a.connu; }).length, groupe.length)}
    };

    /* Fréquentation */
    var totalPres = seances.reduce(function (s, x) { return s + (x.presents || []).length + (x.essais || []).length; }, 0);
    var parMois = {}; seances.forEach(function (s) { var m = s.date.slice(0, 7); parMois[m] = parMois[m] || {mois: m, seances: 0, presences: 0, personnes: {}}; parMois[m].seances++; (s.presents || []).concat(s.essais || []).forEach(function (id) { parMois[m].presences++; parMois[m].personnes[id] = 1; }); });
    var pc = {}; seances.forEach(function (s) {
      var c = parId(d.cours, s.coursId) || {}, k = c.id, cap = +c.capacite || 0, n = (s.presents || []).length + (s.essais || []).length;
      pc[k] = pc[k] || {coursId: k, cours: c.nom || '', lieu: (parId(d.lieux, c.lieuId) || {}).nom || '', jour: JOURS_L[+c.jour] || '', heure: C.heureCourte(c.debut || c.heure || ''), seances: 0, presences: 0, capacite: 0, reserves: 0, absents: 0};
      pc[k].seances++; pc[k].presences += n; pc[k].capacite += cap;
      var r = (s.reserves || []); pc[k].reserves += r.length; pc[k].absents += r.filter(function (id) { return (s.presents || []).indexOf(id) < 0 && (s.essais || []).indexOf(id) < 0; }).length;
    });
    var parCours = Object.keys(pc).map(function (k) { var x = pc[k]; x.moyenne = r1(x.presences / x.seances); x.remplissage = x.capacite ? pct(x.presences, x.capacite) : null; x.tauxAbsence = x.reserves ? pct(x.absents, x.reserves) : null; return x; }).sort(function (a, b) { return b.presences - a.presences; });
    var agreger = function (cle) { var m = {}; parCours.forEach(function (x) { var k = cle(x); m[k] = m[k] || {cle: k, seances: 0, presences: 0, capacite: 0}; m[k].seances += x.seances; m[k].presences += x.presences; m[k].capacite += x.capacite; }); return Object.keys(m).map(function (k) { var x = m[k]; x.moyenne = r1(x.presences / x.seances); x.remplissage = x.capacite ? pct(x.presences, x.capacite) : null; return x; }).sort(function (a, b) { return b.presences - a.presences; }); };
    var desist = []; d.seances.forEach(function (s) { if (s.date >= per.du && s.date <= per.au && coursOk(parId(d.cours, s.coursId))) (s.desistements || []).forEach(function (x) { desist.push(x); }); });
    var crPres = {}; seances.forEach(function (s) { var cr = C.creneau(C.heureSeance(d, s)) || '?'; crPres[cr] = (crPres[cr] || 0) + (s.presents || []).length + (s.essais || []).length; });
    res.frequentation = {
      seances: seances.length, presences: totalPres, moyenneParSeance: seances.length ? r1(totalPres / seances.length) : 0,
      parPersonneParMois: pratiquants.length ? r1(totalPres / pratiquants.length / mois) : 0, parPersonneParSemaine: pratiquants.length ? r1(totalPres / pratiquants.length / semaines) : 0,
      parMois: Object.keys(parMois).sort().map(function (m) { var x = parMois[m]; return {mois: m, seances: x.seances, presences: x.presences, personnes: Object.keys(x.personnes).length, moyenne: r1(x.presences / x.seances)}; }),
      parCours: parCours, parLieu: agreger(function (x) { return x.lieu; }), parJour: agreger(function (x) { return x.jour; }),
      parCreneau: versListe(crPres, libellesDe(C.CRENEAUX), C.CRENEAUX.map(function (x) { return x[0]; })),
      frequence: versListe(compter(pratiquants, freq), libellesDe(C.FREQUENCES), C.FREQUENCES.map(function (x) { return x[0]; })),
      desistements: desist.length, desistementsTardifs: desist.filter(function (x) { return x.tardif; }).length,
      tauxAbsence: (function () { var r = parCours.reduce(function (s, x) { return s + x.reserves; }, 0); return r ? pct(parCours.reduce(function (s, x) { return s + x.absents; }, 0), r) : null; })()
    };

    /* Croisements : chaque groupe de personnes, ce qu'il fait */
    var croiser = function (cleDe, libelles, ordre) {
      var m = {}; groupe.forEach(function (a) { var k = cleDe(a); if (k === null || k === undefined) return; (m[k] = m[k] || []).push(a); });
      var cles = (ordre || Object.keys(m).sort(function (x, y) { return m[y].length - m[x].length; })).filter(function (k) { return m[k]; });
      return cles.map(function (k) {
        var l = m[k], p = l.reduce(function (s, a) { return s + (pres[a.id] || 0); }, 0), venus = l.filter(function (a) { return pres[a.id]; });
        var cr = {}, co = {}, mo = {}; l.forEach(function (a) { Object.keys(creneaux[a.id] || {}).forEach(function (c) { cr[c] = (cr[c] || 0) + creneaux[a.id][c]; }); Object.keys(coursDe[a.id] || {}).forEach(function (c) { co[c] = (co[c] || 0) + coursDe[a.id][c]; }); var pf = C.moyensContact(a).prefere; if (pf) mo[pf] = (mo[pf] || 0) + 1; });
        var top = function (o) { var k2 = Object.keys(o).sort(function (x, y) { return o[y] - o[x]; })[0]; return k2 || ''; };
        var cTop = top(co), cc = parId(d.cours, cTop) || {};
        return {cle: k, libelle: (libelles && libelles[k]) || k, personnes: l.length, pratiquants: venus.length, parMois: venus.length ? r1(p / venus.length / mois) : 0,
          creneau: (libellesDe(C.CRENEAUX)[top(cr)] || '').replace(/ \(.*\)$/, ''), cours: cc.nom ? cc.nom + ' ' + (JOURS_L[+cc.jour] || '').toLowerCase() + ' ' + C.heureCourte(cc.debut || '') : '', contact: C.MOYENS[top(mo)] || ''};
      });
    };
    res.croisements = {
      age: croiser(age, libellesDe(C.TRANCHES_AGE), C.TRANCHES_AGE.map(function (x) { return x[0]; })),
      genre: croiser(function (a) { return a.genre || null; }, C.GENRES, ['femme', 'homme', 'autre']),
      ville: croiser(villeDe).slice(0, 8),
      anciennete: croiser(anciennete, libellesDe(C.TRANCHES_ANCIENNETE), C.TRANCHES_ANCIENNETE.map(function (x) { return x[0]; })),
      niveau: croiser(function (a) { return a.niveau || null; })
    };

    /* Fidélité */
    var essais = tous.filter(function (a) { return a.dateEssai && a.dateEssai >= per.du && a.dateEssai <= per.au; });
    var devenus = essais.filter(function (a) { return a.statut === 'actif' || d.cartes.some(function (c) { return c.adherentId === a.id && c.date >= a.dateEssai; }) || d.paiements.some(function (p) { return p.adherentId === a.id && p.objet === 'adhesion' && p.date >= a.dateEssai; }); });
    var retenue = function (jours) {
      var base = tous.filter(function (a) { return premiere[a.id] && C.ecartJours(premiere[a.id], auj) >= jours; });
      var rest = base.filter(function (a) { return C.ecartJours(premiere[a.id], derniere[a.id]) >= jours; });
      return base.length ? {base: base.length, restes: rest.length, taux: pct(rest.length, base.length)} : null;
    };
    var cohortes = {}; tous.forEach(function (a) { var p = premiere[a.id]; if (!p) return; var m = p.slice(0, 7); cohortes[m] = cohortes[m] || {mois: m, arrivees: 0, encore: 0}; cohortes[m].arrivees++; if (C.ecartJours(derniere[a.id], auj) <= 30) cohortes[m].encore++; });
    res.fidelite = {
      essais: essais.length, convertis: devenus.length, conversion: essais.length ? pct(devenus.length, essais.length) : null,
      retention: {un: retenue(30), trois: retenue(91), six: retenue(182)},
      inactifs: C.inactifs(d, auj, 30).map(function (x) { return {id: x.id, jours: x.jours, derniere: x.derniere}; }),
      cohortes: Object.keys(cohortes).sort().map(function (k) { var c = cohortes[k]; c.taux = pct(c.encore, c.arrivees); return c; })
    };

    /* Argent */
    var pays = d.paiements.filter(function (p) { return p.date >= per.du && p.date <= per.au; });
    var recettes = C.arrondi(pays.reduce(function (s, p) { return s + (+p.montant || 0); }, 0));
    var parObjet = {}; pays.forEach(function (p) { var k = p.objet || 'autre'; parObjet[k] = C.arrondi((parObjet[k] || 0) + (+p.montant || 0)); });
    var parAge = {}; pays.forEach(function (p) { var a = parId(d.adherents, p.adherentId); var k = a ? age(a) || '?' : '?'; parAge[k] = C.arrondi((parAge[k] || 0) + (+p.montant || 0)); });
    var payeurs = {}; pays.forEach(function (p) { if (p.adherentId) payeurs[p.adherentId] = 1; });
    var depenses = C.arrondi((d.depenses || []).filter(function (x) { return x.date >= per.du && x.date <= per.au; }).reduce(function (s, x) { return s + (+x.montant || 0); }, 0));
    var pm = {}; pays.forEach(function (p) { var m = p.date.slice(0, 7); pm[m] = C.arrondi((pm[m] || 0) + (+p.montant || 0)); });
    res.argent = {recettes: recettes, depenses: depenses, resultat: C.arrondi(recettes - depenses), payeurs: Object.keys(payeurs).length, parPayeur: Object.keys(payeurs).length ? C.arrondi(recettes / Object.keys(payeurs).length) : 0,
      parSeance: totalPres ? C.arrondi((parObjet.carte || 0) / totalPres) : 0,
      parObjet: Object.keys(parObjet).sort(function (a, b) { return parObjet[b] - parObjet[a]; }).map(function (k) { return {cle: k, montant: parObjet[k], part: pct(parObjet[k], recettes)}; }),
      parMois: Object.keys(pm).sort().map(function (m) { return {mois: m, montant: pm[m]}; }),
      parAge: C.TRANCHES_AGE.map(function (x) { return x[0]; }).concat('?').filter(function (k) { return parAge[k]; }).map(function (k) { return {cle: k, libelle: k === '?' ? 'Non renseigné' : libellesDe(C.TRANCHES_AGE)[k], montant: parAge[k]}; }),
      accompagnements: {nombre: (d.individuels || []).filter(function (x) { return x.date >= per.du && x.date <= per.au; }).length, montant: C.arrondi((d.individuels || []).filter(function (x) { return x.date >= per.du && x.date <= per.au; }).reduce(function (s, x) { return s + (+x.prix || 0); }, 0))}};

    /* Stages */
    res.stages = (d.stages || []).filter(function (s) { return (s.debut || '') >= per.du && (s.debut || '') <= C.ajouterJours(auj, 365); }).map(function (s) {
      var ins = (s.inscrits || []).filter(function (i) { return !i.annule && !i.attente; }), adh = ins.filter(function (i) { return i.adherentId; }).length;
      var b = C.budgetStage ? C.budgetStage(d, s) : null;
      return {id: s.id, titre: s.titre, debut: s.debut, places: +s.places || 0, inscrits: ins.length, remplissage: +s.places ? pct(ins.length, +s.places) : null, adherents: adh, exterieurs: ins.length - adh, attente: (s.inscrits || []).filter(function (i) { return i.attente && !i.annule; }).length, joursAvant: s.debut > auj ? C.ecartJours(auj, s.debut) : 0, benefice: b ? b.benefice : null, passe: (s.fin || s.debut) < auj};
    });
    res.formations = {nombre: (d.formations || []).filter(function (f) { return (f.debut || f.date || '') >= per.du && (f.debut || f.date || '') <= per.au; }).length};

    /* Communication */
    var prefs = compter(groupe, function (a) { return C.moyensContact(a).prefere || null; });
    var cts = (d.contacts || []).filter(function (k) { return k.date.slice(0, 10) >= per.du && k.date.slice(0, 10) <= per.au; });
    var relances = cts.filter(function (k) { return /relance|revoir|plus vu/i.test(k.objet); }), revenus = relances.filter(function (k) { var a = k.adherentId, j = k.date.slice(0, 10); return d.seances.some(function (s) { return s.date > j && s.date <= C.ajouterJours(j, 21) && ((s.presents || []).indexOf(a) >= 0); }); });
    var sond = (d.sondages || []).filter(function (x) { return x.cree >= per.du && x.cree <= per.au; }), env = 0, rep = 0;
    sond.forEach(function (x) { env += x.envoyes.length; rep += x.envoyes.filter(function (id) { return id in x.reponses; }).length; });
    res.communication = {
      preferes: versListe(prefs, C.MOYENS, ['whatsapp', 'sms', 'mail', 'appel', '?']),
      joignables: {whatsapp: groupe.filter(function (a) { return C.moyensContact(a).whatsapp; }).length, sms: groupe.filter(function (a) { return C.moyensContact(a).sms; }).length, mail: groupe.filter(function (a) { return C.moyensContact(a).mail; }).length, aucun: groupe.filter(function (a) { var m = C.moyensContact(a); return !m.whatsapp && !m.sms && !m.mail && !m.appel; }).length, refus: groupe.filter(function (a) { return a.contactRefus; }).length},
      envois: versListe(compter(cts, function (k) { return k.moyen; }), C.MOYENS),
      relances: relances.length, revenusApresRelance: revenus.length, tauxRetour: relances.length ? pct(revenus.length, relances.length) : null,
      sondages: sond.length, tauxReponse: env ? pct(rep, env) : null,
      satisfaction: C.statsSatisfaction ? C.statsSatisfaction(d) : null
    };
    res.conseils = C.conseilsStrategie(res);
    return res;
  };
  /* Personnes actives plus venues depuis « jours » jours (venues au moins une fois) */
  C.inactifs = function (d, auj, jours) {
    var der = {}; d.seances.forEach(function (s) { if (s.annulee || s.date > auj) return; (s.presents || []).concat(s.essais || []).forEach(function (id) { if (!der[id] || s.date > der[id]) der[id] = s.date; }); });
    return d.adherents.filter(function (a) { return a.statut !== 'ancien' && der[a.id] && C.ecartJours(der[a.id], auj) >= jours; })
      .map(function (a) { return {id: a.id, nom: C.nomComplet(a), derniere: der[a.id], jours: C.ecartJours(der[a.id], auj)}; }).sort(function (a, b) { return b.jours - a.jours; });
  };

  /* Conseils tirés des chiffres (règles simples, expliquées, jamais d'invention) */
  C.DOMAINES_CONSEIL = {cours: 'Cours et horaires', clients: 'Adhérents', communication: 'Communication', stages: 'Stages', exercices: 'Contenu des séances', formation: 'Formation', donnees: 'Fiches à compléter'};
  C.conseilsStrategie = function (r) {
    var c = [], add = function (dom, niveau, texte) { c.push({domaine: dom, niveau: niveau, texte: texte}); };
    var g = r.effectifs.groupe, F = r.frequentation;
    F.parCours.forEach(function (x) {
      if (x.seances < 4 || x.remplissage === null) return;
      if (x.remplissage < 40) add('cours', 'attention', 'Le cours ' + x.cours + ' du ' + x.jour.toLowerCase() + ' ' + x.heure + ' (' + x.lieu + ') n’est rempli qu’à ' + x.remplissage + ' % (' + x.moyenne + ' personnes en moyenne). Pistes : changer l’horaire ou le lieu, le faire connaître, ou le regrouper avec un autre.');
      else if (x.remplissage >= 85) add('cours', 'opportunite', 'Le cours ' + x.cours + ' du ' + x.jour.toLowerCase() + ' ' + x.heure + ' est plein à ' + x.remplissage + ' % : ouvrir un deuxième créneau proche ou une liste d’attente.');
      if (x.tauxAbsence !== null && x.reserves >= 8 && x.tauxAbsence >= 20) add('communication', 'attention', x.tauxAbsence + ' % des réservations du ' + x.jour.toLowerCase() + ' ' + x.heure + ' ne viennent pas : envoyer un rappel la veille.');
    });
    if (F.desistements >= 4 && F.desistementsTardifs / F.desistements >= 0.5) add('communication', 'attention', 'La moitié des désistements arrivent au dernier moment (' + F.desistementsTardifs + ' sur ' + F.desistements + ') : rappel la veille et règle d’annulation à rappeler.');
    var fr = {}; F.frequence.forEach(function (x) { fr[x.cle] = x; });
    if (fr.occasionnel && fr.occasionnel.part >= 40 && r.effectifs.pratiquants >= 5) add('clients', 'opportunite', fr.occasionnel.part + ' % des pratiquants viennent moins de 2 fois par mois : proposer une carte avantageuse ou un défi de régularité (21 jours).');
    if (fr.assidu && fr.assidu.part >= 20 && r.effectifs.pratiquants >= 5) add('exercices', 'opportunite', fr.assidu.part + ' % viennent plus d’une fois par semaine : leur proposer un atelier d’approfondissement (pranayama, postures avancées).');
    var I = r.fidelite.inactifs.length;
    if (I) add('clients', I >= 3 ? 'attention' : 'info', I + (I > 1 ? ' personnes ne sont plus venues' : ' personne n’est plus venue') + ' depuis plus de 30 jours : une relance douce (modèle « On ne vous voit plus »).');
    if (r.fidelite.conversion !== null && r.fidelite.essais >= 3 && r.fidelite.conversion < 50) add('clients', 'attention', 'Seulement ' + r.fidelite.conversion + ' % des séances d’essai deviennent des adhésions (' + r.fidelite.convertis + ' sur ' + r.fidelite.essais + ') : relancer 3 jours après l’essai et présenter la première carte.');
    var t3 = r.fidelite.retention.trois; if (t3 && t3.base >= 5 && t3.taux < 50) add('clients', 'attention', 'Moins de la moitié des personnes reviennent encore 3 mois après leur premier cours (' + t3.taux + ' %) : soigner l’accueil des nouveaux (suivi, petit mot après 2 semaines).');
    var age = r.profil.age.filter(function (x) { return x.cle !== '?'; }), ageConnu = age.reduce(function (s, x) { return s + x.n; }, 0);
    if (ageConnu >= 5) {
      var plus60 = age.filter(function (x) { return x.cle === '60-74' || x.cle === '75plus'; }).reduce(function (s, x) { return s + x.n; }, 0), moins45 = age.filter(function (x) { return x.cle === 'moins30' || x.cle === '30-44'; }).reduce(function (s, x) { return s + x.n; }, 0);
      if (pct(plus60, ageConnu) >= 40) add('exercices', 'info', pct(plus60, ageConnu) + ' % ont 60 ans ou plus : garder des séances douces (chaise, équilibre, souffle) et des horaires en journée.');
      if (pct(moins45, ageConnu) <= 15) add('communication', 'opportunite', 'Peu de moins de 45 ans (' + pct(moins45, ageConnu) + ' %) : pour les attirer, un créneau du soir ou du samedi, et les réseaux sociaux.');
    }
    r.croisements.age.forEach(function (x) { if (x.personnes >= 4 && x.creneau) add('cours', 'info', x.libelle + ' : surtout le ' + x.creneau.toLowerCase() + (x.cours ? ', cours préféré : ' + x.cours : '') + (x.contact ? ', contact préféré : ' + x.contact : '') + '.'); });
    var gen = r.profil.genre.filter(function (x) { return x.cle !== '?'; }), genC = gen.reduce(function (s, x) { return s + x.n; }, 0);
    if (genC >= 5 && gen[0] && gen[0].part >= 80) add('communication', 'info', pct(gen[0].n, genC) + ' % sont des ' + gen[0].libelle.toLowerCase() + 's : adapter les visuels et les messages, ou cibler aussi les autres.');
    var v = r.profil.villes.filter(function (x) { return x.cle !== '?'; });
    if (v.length >= 2 && g >= 5) add('communication', 'info', 'Les adhérents viennent surtout de ' + v.slice(0, 3).map(function (x) { return x.libelle + ' (' + x.n + ')'; }).join(', ') + ' : distribuer les flyers là en priorité' + (v.length > 3 ? ', et proposer le covoiturage aux plus éloignés.' : '.'));
    var o = r.profil.origine.filter(function (x) { return x.cle !== '?'; });
    if (o.length && o[0].n >= 3) add('communication', 'info', 'Premier moyen d’arrivée : ' + o[0].libelle.toLowerCase() + ' (' + o[0].n + ' personnes)' + (o[0].cle === 'bouche' ? ' : un parrainage (séance offerte) le renforcerait.' : o[0].cle === 'flyer' ? ' : continuer les flyers, aux mêmes endroits.' : '.'));
    var p = r.communication.preferes.filter(function (x) { return x.cle !== '?'; });
    if (p.length && p[0].part >= 50) add('communication', 'info', C.MOYENS[p[0].cle] + ' est le moyen préféré de ' + p[0].part + ' % : envoyer d’abord par là.');
    if (r.communication.joignables.aucun) add('donnees', 'attention', r.communication.joignables.aucun + ' fiche(s) sans aucun moyen de contact valable.');
    if (r.communication.tauxRetour !== null && r.communication.relances >= 3) add('communication', r.communication.tauxRetour >= 30 ? 'info' : 'attention', r.communication.tauxRetour + ' % des personnes relancées sont revenues dans les 3 semaines.');
    if (r.communication.tauxReponse !== null && r.communication.tauxReponse < 50) add('communication', 'attention', 'Les sondages n’ont que ' + r.communication.tauxReponse + ' % de réponses : les envoyer par le moyen préféré de chacun, la veille au plus tard.');
    r.stages.forEach(function (s) {
      if (!s.passe && s.remplissage !== null && s.joursAvant > 0 && s.joursAvant <= 45 && s.remplissage < 50) add('stages', 'attention', '« ' + s.titre + ' » dans ' + s.joursAvant + ' jours, rempli à ' + s.remplissage + ' % : relancer les adhérents et les participants des stages passés.');
      if (s.attente) add('stages', 'opportunite', '« ' + s.titre + ' » a ' + s.attente + ' personne(s) en attente : une deuxième date ou une salle plus grande.');
      if (s.inscrits >= 4 && s.exterieurs / s.inscrits >= 0.5) add('stages', 'opportunite', '« ' + s.titre + ' » attire surtout des personnes extérieures (' + s.exterieurs + ' sur ' + s.inscrits + ') : leur présenter les cours de la semaine.');
    });
    var niv = r.profil.niveau.filter(function (x) { return x.cle !== '?'; }), deb = niv.filter(function (x) { return /butant/.test(x.cle); })[0];
    if (deb && deb.part >= 40 && deb.n >= 3) add('formation', 'opportunite', deb.part + ' % de débutants : un atelier « bases du Hatha » (postures, souffle) ou une formation courte serait utile.');
    var sat = r.communication.satisfaction;
    if (sat && sat.reponses >= 3 && sat.moyenne !== null) add(sat.moyenne >= 4 ? 'exercices' : 'exercices', sat.moyenne >= 4 ? 'info' : 'attention', 'Satisfaction moyenne : ' + String(sat.moyenne).replace('.', ',') + ' / 5 sur ' + sat.reponses + ' réponses' + (sat.moyenne < 4 ? ' : relire les commentaires (Statistiques › Satisfaction).' : '.'));
    var R = r.profil.renseigne;
    if (g >= 5 && (R.age < 60 || R.genre < 60)) add('donnees', 'info', 'Âge renseigné pour ' + R.age + ' % des fiches, genre pour ' + R.genre + ' % : compléter les fiches rendra ces conseils plus justes.');
    var ordre = {attention: 0, opportunite: 1, info: 2};
    return c.sort(function (a, b) { return ordre[a.niveau] - ordre[b.niveau]; });
  };
  /* Pour l'assistant IA : des chiffres seulement, jamais de nom */
  C.resumeStatsIA = function (r) {
    var x = JSON.parse(JSON.stringify(r)); x.fidelite.inactifs = x.fidelite.inactifs.length; delete x.communication.satisfaction;
    if (x.communication && r.communication.satisfaction) x.communication.satisfactionMoyenne = r.communication.satisfaction.moyenne;
    x.conseils = r.conseils.map(function (c) { return c.texte; });
    return x;
  };
  /* Classeur de statistiques (une feuille par thème) */
  C.classeurStats = function (r) {
    var L = function (liste, cols, f) { return [cols].concat(liste.map(f)); };
    return {fichier: 'Statistiques ' + r.periode.du + ' au ' + r.periode.au, feuilles: [
      {nom: 'Conseils', lignes: L(r.conseils, ['Domaine', 'Niveau', 'Conseil'], function (c) { return [C.DOMAINES_CONSEIL[c.domaine], {attention: 'À regarder', opportunite: 'Opportunité', info: 'À savoir'}[c.niveau], c.texte]; })},
      {nom: 'Profil', lignes: [['Thème', 'Valeur', 'Personnes', 'Part (%)']].concat([].concat.apply([], [['Âge', r.profil.age], ['Genre', r.profil.genre], ['Ville', r.profil.villes], ['Ancienneté', r.profil.anciennete], ['Niveau', r.profil.niveau], ['Arrivée par', r.profil.origine]].map(function (t) { return t[1].map(function (x) { return [t[0], x.libelle, x.n, x.part]; }); })))},
      {nom: 'Cours', lignes: L(r.frequentation.parCours, ['Cours', 'Jour', 'Heure', 'Lieu', 'Séances', 'Présences', 'Moyenne', 'Remplissage (%)', 'Absences (%)'], function (x) { return [x.cours, x.jour, x.heure, x.lieu, x.seances, x.presences, x.moyenne, x.remplissage === null ? '' : x.remplissage, x.tauxAbsence === null ? '' : x.tauxAbsence]; })},
      {nom: 'Mois', lignes: L(r.frequentation.parMois, ['Mois', 'Séances', 'Présences', 'Personnes', 'Moyenne par séance'], function (x) { return [x.mois, x.seances, x.presences, x.personnes, x.moyenne]; })},
      {nom: 'Croisements', lignes: [['Groupe', 'Valeur', 'Personnes', 'Pratiquants', 'Venues par mois', 'Créneau', 'Cours préféré', 'Contact préféré']].concat([].concat.apply([], [['Âge', r.croisements.age], ['Genre', r.croisements.genre], ['Ville', r.croisements.ville], ['Ancienneté', r.croisements.anciennete], ['Niveau', r.croisements.niveau]].map(function (t) { return t[1].map(function (x) { return [t[0], x.libelle, x.personnes, x.pratiquants, x.parMois, x.creneau, x.cours, x.contact]; }); })))},
      {nom: 'Argent', lignes: [['Recettes', r.argent.recettes], ['Dépenses', r.argent.depenses], ['Résultat', r.argent.resultat], ['Par payeur', r.argent.parPayeur], []].concat(L(r.argent.parMois, ['Mois', 'Recettes'], function (x) { return [x.mois, x.montant]; }))},
      {nom: 'Stages', lignes: L(r.stages, ['Stage', 'Début', 'Places', 'Inscrits', 'Remplissage (%)', 'Adhérents', 'Extérieurs', 'En attente', 'Bénéfice'], function (s) { return [s.titre, s.debut, s.places, s.inscrits, s.remplissage === null ? '' : s.remplissage, s.adherents, s.exterieurs, s.attente, s.benefice === null ? '' : s.benefice]; })}
    ]};
  };

  /* ================== Comment faire ? ================== */
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'contacter'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'contacter', q: 'Comment prévenir plusieurs personnes d’un coup (mail, SMS, WhatsApp, appel) ?', mots: 'contacter prevenir groupe mail sms whatsapp appel appeler envoi groupe liste', etapes: ['Rubrique « Contacter » › Envoi groupé.', 'Choisissez qui (un cours, une séance, des personnes cochées…) et le moyen.', 'Écrivez le message ou choisissez un modèle ({prénom} est remplacé tout seul).', 'Mail : envoi direct depuis Gmail (compte relié) ou par votre messagerie ; SMS : scannez le QR code avec votre téléphone ; appels : la liste à cocher.'], aller: {vue: 'contacter'}},
    {id: 'sondage', q: 'Comment faire un sondage « qui sera là ? » ?', mots: 'sondage qui sera la present absent whatsapp vote reponse', etapes: ['Rubrique « Contacter » › Sondages › Nouveau sondage, choisissez la séance.', 'Dans WhatsApp : touchez le trombone › Sondage, et collez la question puis chaque choix (boutons Copier).', 'Ou envoyez la version « répondez 1, 2 ou 3 » par SMS ou WhatsApp.', 'Notez les réponses : « je viens » réserve la place, « je ne viens pas » la libère.'], aller: {vue: 'contacter'}},
    {id: 'analyse', q: 'Quelles statistiques pour changer ma façon de faire ?', mots: 'statistiques analyse strategie age sexe genre ville anciennete frequence conseils', etapes: ['Statistiques › Analyse et stratégie.', 'Choisissez la période, et si besoin un lieu ou un cours.', 'Lisez d’abord les conseils, puis le profil, la fréquentation, les croisements et la fidélité.', 'Téléchargez le tout en Excel ou demandez son avis à l’assistant (chiffres seulement, aucun nom).'], aller: {vue: 'stats'}}
  );

  /* ================== Migration ================== */
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v114) {
    C.migrer = function (dd) {
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object') {
        ['contacts', 'sondages', 'appels'].forEach(function (k) { if (!Array.isArray(x[k])) x[k] = []; });
        x.contacts = x.contacts.filter(function (k) { return k && typeof k.adherentId === 'string' && typeof k.date === 'string' && C.MOYENS[k.moyen]; });
        x.sondages = x.sondages.filter(function (s) { return s && typeof s.question === 'string' && Array.isArray(s.choix) && s.choix.length >= 2; });
        x.sondages.forEach(function (s) { if (!s.reponses || typeof s.reponses !== 'object' || Array.isArray(s.reponses)) s.reponses = {}; if (!Array.isArray(s.envoyes)) s.envoyes = []; });
        x.appels = x.appels.filter(function (a) { return a && Array.isArray(a.lignes); });
        (x.adherents || []).forEach(function (a) { if (a && a.genre && !C.GENRES[a.genre]) a.genre = ''; if (a && a.contactPrefere && !C.MOYENS[a.contactPrefere]) a.contactPrefere = ''; });
        x.version = C.VERSION_DONNEES;
      }
      return r;
    };
    C.migrer.__v114 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
