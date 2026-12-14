/*
 * Un chemin vers Soi — 1.12.0 : options à cocher
 *  - Paiement en ligne HelloAsso (liens, synchronisation des commandes, paiement immédiat) ;
 *  - Suivi en yoga thérapie (fiche, séances, programme maison, bilan) — données chiffrées par un code à part ;
 *  - Mon assistant (aide à rédiger, préparer, répondre) — ne reçoit jamais de données de santé ni de noms d'adhérents.
 * Une option décochée cache la fonction sans rien effacer.
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT) return;

  /* ================== Options ================== */
  C.OPTIONS = {
    helloasso: {titre: 'Paiement en ligne HelloAsso', aide: 'Liens de paiement dans les messages et les flyers, récupération des paiements reçus sur HelloAsso, paiement immédiat sur place.'},
    therapie: {titre: 'Suivi en yoga thérapie', aide: 'Fiche de suivi, notes de séance, programme à la maison et bilan pour les accompagnements personnalisés. Données chiffrées, protégées par un code à part.'},
    assistant: {titre: 'Mon assistant', aide: 'Aide à rédiger les annonces, les messages, les textes du site, à préparer une séance ou à répondre à une question. Il ne reçoit jamais les noms des adhérents ni les données de santé.'}
  };
  if (!C.REGLAGES_DEFAUT.options) C.REGLAGES_DEFAUT.options = {helloasso: false, therapie: false, assistant: false};
  if (!C.REGLAGES_DEFAUT.helloasso) C.REGLAGES_DEFAUT.helloasso = {lienAdhesion: '', lienCartes: '', lienDons: '', organisation: '', essai: false, auto: true};
  if (!C.REGLAGES_DEFAUT.therapie) C.REGLAGES_DEFAUT.therapie = {verrouMinutes: 10};
  if (C.BORNES_REGLAGES) C.BORNES_REGLAGES['therapie.verrouMinutes'] = [1, 120, 1];
  C.optionActive = function (d, k) { return !!(C.reglages(d).options || {})[k]; };

  /* Les liens HelloAsso : https sur helloasso.com (ou le bac à sable) seulement */
  C.lienHelloAssoValide = function (u) {
    if (!u) return true;
    try { var x = new URL(String(u)); return x.protocol === 'https:' && /(^|\.)helloasso(-sandbox)?\.com$/.test(x.hostname); } catch (e) { return false; }
  };
  var verifBase = C.verifierReglage;
  C.verifierReglage = function (chemin, v) {
    var r = verifBase.apply(this, arguments);
    if (/^helloasso\.lien/.test(chemin)) { r = String(r).trim(); if (!C.lienHelloAssoValide(r)) throw new Error('Lien HelloAsso attendu (https://www.helloasso.com/associations/…)'); }
    if (chemin === 'helloasso.organisation') { r = String(r).trim().toLowerCase(); if (r && !/^[a-z0-9][a-z0-9-]{1,120}$/.test(r)) throw new Error('Nom court de l’association attendu, tel qu’il apparaît dans l’adresse HelloAsso (ex. : un-chemin-vers-soi)'); }
    return r;
  };

  /* ================== A. HelloAsso ================== */
  C.HELLOASSO = {
    prod: {api: 'https://api.helloasso.com/v5', jeton: 'https://api.helloasso.com/oauth2/token', site: 'https://www.helloasso.com'},
    essai: {api: 'https://api.helloasso-sandbox.com/v5', jeton: 'https://api.helloasso-sandbox.com/oauth2/token', site: 'https://www.helloasso-sandbox.com'}
  };
  /* Liens à proposer selon ce qu'on paie */
  C.liensPaiement = function (d, quoi, st) {
    if (!C.optionActive(d, 'helloasso')) return [];
    var r = C.reglages(d).helloasso, l = [];
    if (quoi === 'stage' && st && st.helloassoLien) l.push({libelle: 'Inscription et paiement en ligne', url: st.helloassoLien});
    if ((quoi === 'adhesion' || quoi === 'tout') && r.lienAdhesion) l.push({libelle: 'Adhésion en ligne', url: r.lienAdhesion});
    if ((quoi === 'carte' || quoi === 'tout') && r.lienCartes) l.push({libelle: 'Cartes de séances en ligne', url: r.lienCartes});
    if ((quoi === 'don' || quoi === 'tout') && r.lienDons) l.push({libelle: 'Faire un don', url: r.lienDons});
    return l;
  };
  C.texteLiensPaiement = function (d, quoi, st) {
    var l = C.liensPaiement(d, quoi, st);
    return l.length ? '\n\n' + l.map(function (x) { return x.libelle + ' : ' + x.url; }).join('\n') + '\n(paiement sécurisé par HelloAsso, sans frais pour l’association)' : '';
  };
  C.lienStageHelloAsso = function (d, stId, url) {
    var st = C.parId(d.stages, stId); if (!st) throw new Error('Stage introuvable');
    url = String(url || '').trim(); if (!C.lienHelloAssoValide(url)) throw new Error('Lien HelloAsso attendu (https://www.helloasso.com/associations/…)');
    st.helloassoLien = url; return st;
  };
  /* Les messages et les documents existants reçoivent le lien quand l'option est cochée */
  ['infosPratiques', 'confirmationInscription'].forEach(function (nom) {
    var base = C[nom]; if (!base || base.__v112) return;
    C[nom] = function (d, st) {
      var t = base.apply(this, arguments), liens = C.texteLiensPaiement(d, 'stage', st);
      if (!liens) return t;
      var i = t.lastIndexOf('\n\nAu plaisir'); return i > 0 ? t.slice(0, i) + liens + t.slice(i) : t + liens;
    };
    C[nom].__v112 = true;
  });
  var flyerBase = C.nouveauFlyer;
  if (flyerBase && !flyerBase.__v112) {
    C.nouveauFlyer = function (d, modele, opts) {
      var f = flyerBase.apply(this, arguments);
      if (!C.optionActive(d, 'helloasso')) return f;
      var st = opts && opts.stageId ? C.parId(d.stages, opts.stageId) : null, r = C.reglages(d).helloasso;
      var cible = st && st.helloassoLien ? st.helloassoLien : (modele === 'adhesion' || modele === 'rentree') && r.lienAdhesion ? r.lienAdhesion : '';
      if (cible) [f.recto, f.verso].forEach(function (p) { (p && p.blocs || []).forEach(function (b) { if (b.type === 'qr') b.cible = cible; }); });
      return f;
    };
    C.nouveauFlyer.__v112 = true;
  }

  /* Commandes lues par l'API → même forme qu'un export CSV, pour réutiliser l'import (sans doublon) */
  C.ENTETES_HA = ['Référence', 'Date', 'Nom', 'Prénom', 'Email', 'Montant', 'Tarif', 'Statut', 'Formulaire', 'Type'];
  function etatsPaiement(o) { return (o.payments || []).map(function (p) { return String(p.state || ''); }); }
  C.commandesVersCSV = function (commandes) {
    var lignes = [];
    (commandes || []).forEach(function (o) {
      if (!o || typeof o !== 'object') return;
      var payeur = o.payer || {}, etats = etatsPaiement(o);
      var cts = o.amount && isFinite(+o.amount.total) ? +o.amount.total : (o.payments || []).reduce(function (s, p) { return s + (+p.amount || 0); }, 0);
      var statut = etats.some(function (s) { return /refund|refus|cancel|abandon/i.test(s); }) && !etats.some(function (s) { return /authori[sz]ed|registered|processed/i.test(s); }) ? 'Remboursé ou annulé' : 'Payé';
      var tarif = (o.items || []).map(function (i) { return i.name; }).filter(Boolean).join(' + ');
      lignes.push([String(o.id || ''), String(o.date || '').slice(0, 10), payeur.lastName || '', payeur.firstName || '', String(payeur.email || '').toLowerCase(), (cts / 100).toFixed(2).replace('.', ','), tarif, statut, o.formSlug || '', o.formType || '']);
    });
    return {entetes: C.ENTETES_HA.slice(), lignes: lignes};
  };
  C.CARTE_HA = {ref: 0, date: 1, nom: 2, prenom: 3, email: 4, montant: 5, tarif: 6, statut: 7};
  C.OBJET_FORMULAIRE = {Membership: 'adhesion', Event: 'stage', Donation: 'don', Shop: 'carte', PaymentForm: 'autre', Checkout: 'autre', CrowdFunding: 'don'};
  /* Sépare les commandes par formulaire, avec l'objet deviné et le stage relié (lien du stage contenant le nom court du formulaire) */
  C.formulairesHelloAsso = function (d, csv) {
    var g = {};
    csv.lignes.forEach(function (l) { var k = l[8] || '(sans formulaire)'; (g[k] = g[k] || {formulaire: k, type: l[9], lignes: []}).lignes.push(l); });
    return Object.keys(g).map(function (k) {
      var x = g[k], st = (d.stages || []).filter(function (s) { return s.helloassoLien && x.formulaire && s.helloassoLien.indexOf('/' + x.formulaire) >= 0; })[0];
      x.objet = st ? 'stage' : (C.OBJET_FORMULAIRE[x.type] || 'autre'); x.stageId = st ? st.id : ''; x.total = C.arrondi(x.lignes.reduce(function (s, l) { return s + (C.lireMontant(l[5]) || 0); }, 0));
      x.nouvelles = x.lignes.filter(function (l) { return !d.paiements.some(function (p) { return p.ref === 'helloasso:' + l[0]; }); }).length;
      return x;
    });
  };
  C.synchroniserHelloAsso = function (d, commandes, choix) {
    var csv = C.commandesVersCSV(commandes), groupes = C.formulairesHelloAsso(d, csv), tot = {paiements: 0, doublons: 0, ignores: 0, adherentsCrees: 0, erreurs: []};
    groupes.forEach(function (gr) {
      var c = (choix || {})[gr.formulaire] || {}, objet = c.objet || gr.objet, stageId = c.stageId || gr.stageId;
      if (objet === 'ignorer' || (objet === 'stage' && !stageId)) { tot.ignores += gr.lignes.length; return; }
      var r = C.importerHelloAsso(d, {entetes: csv.entetes, lignes: gr.lignes}, C.CARTE_HA, {objet: objet, stageId: stageId});
      ['paiements', 'doublons', 'ignores', 'adherentsCrees'].forEach(function (k) { tot[k] += r[k] || 0; }); tot.erreurs = tot.erreurs.concat(r.erreurs || []);
    });
    d.helloasso = d.helloasso || {}; d.helloasso.derniere = C.dateISO(new Date());
    return tot;
  };
  /* Corps d'une demande de paiement immédiat (lien valable 15 minutes chez HelloAsso) */
  C.corpsCheckout = function (d, x) {
    var m = C.montant(x.montant); if (m == null || m <= 0) throw new Error('Montant impossible : ' + x.montant);
    if (m > 10000) throw new Error('Montant trop élevé pour un paiement immédiat (10 000 € au plus)');
    var cents = Math.round(m * 100), libelle = String(x.libelle || '').trim().slice(0, 250); if (!libelle) throw new Error('Indiquez ce que la personne paie');
    var site = (d.asso && /^https:\/\//.test(d.asso.site || '')) ? d.asso.site.replace(/\/+$/, '') : 'https://www.helloasso.com';
    var corps = {totalAmount: cents, initialAmount: cents, itemName: libelle, backUrl: site + '/', errorUrl: site + '/?paiement=erreur', returnUrl: site + '/?paiement=merci', containsDonation: false, metadata: {carnet: String(x.ref || '').slice(0, 200)}};
    var p = x.payeur || {};
    if (p.prenom || p.nom || p.email) {
      if (p.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email)) throw new Error('E-mail impossible : ' + p.email);
      corps.payer = {firstName: String(p.prenom || '').slice(0, 60), lastName: String(p.nom || '').slice(0, 60), email: String(p.email || '').slice(0, 120)};
    }
    return corps;
  };
  /* Paiement immédiat confirmé → enregistré une seule fois */
  C.enregistrerCheckout = function (d, x) {
    var ref = 'helloasso:checkout:' + x.id;
    if (d.paiements.some(function (p) { return p.ref === ref; })) return null;
    if (x.stageId) { var st = C.parId(d.stages, x.stageId); if (st && x.inscritId) return C.encaisserStage(d, st, x.inscritId, x.montant, 'enligne', x.date, ref); }
    if (x.objet === 'adhesion' && x.adherentId) { var h = C.enregistrerAdhesion(d, x.adherentId, {date: x.date, montant: x.montant, mode: 'enligne', ref: ref}); return h; }
    return C.ajouterPaiement(d, {date: x.date, montant: x.montant, mode: 'enligne', objet: x.objet || 'autre', adherentId: x.adherentId || '', libelle: x.libelle || 'Paiement HelloAsso', ref: ref});
  };

  /* ================== B. Suivi en yoga thérapie ================== */
  /* T (en clair seulement en mémoire) : {version, suivis: [...]} — stocké chiffré dans d.therapie */
  C.therapieVide = function () { return {version: 1, suivis: []}; };
  function txt(v, n) { return String(v == null ? '' : v).slice(0, n || 2000); }
  function note010(v, nom) { if (v === '' || v == null) return null; var n = Number(String(v).replace(',', '.')); if (!isFinite(n) || n < 0 || n > 10 || Math.floor(n) !== n) throw new Error(nom + ' : un nombre entier de 0 à 10'); return n; }
  function dateOK(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')); }
  function suivi(T, id) { var s = (T.suivis || []).filter(function (x) { return x.id === id; })[0]; if (!s) throw new Error('Suivi introuvable'); return s; }
  C.nouveauSuivi = function (T, x) {
    x = x || {};
    var nom = txt(x.nom, 120).trim(); if (!nom && !x.adherentId) throw new Error('Pour qui est ce suivi ?');
    var s = {id: C.id('ts'), adherentId: x.adherentId || '', nom: nom, debut: dateOK(x.debut) ? x.debut : C.dateISO(new Date()), motif: txt(x.motif), objectifs: txt(x.objectifs),
      contreIndications: txt(x.contreIndications), accord: !!x.accord, accordDate: x.accord ? (dateOK(x.accordDate) ? x.accordDate : C.dateISO(new Date())) : '', seances: [], programme: {items: [], frequence: '', conseils: ''}, clos: false, fin: ''};
    T.suivis.push(s); return s;
  };
  C.majSuivi = function (T, id, x) {
    var s = suivi(T, id);
    ['nom', 'motif', 'objectifs', 'contreIndications'].forEach(function (k) { if (x[k] !== undefined) s[k] = txt(x[k], k === 'nom' ? 120 : 2000); });
    if (x.accord !== undefined) { s.accord = !!x.accord; s.accordDate = s.accord ? (s.accordDate || C.dateISO(new Date())) : ''; }
    if (x.debut !== undefined) { if (!dateOK(x.debut)) throw new Error('Date impossible : ' + x.debut); s.debut = x.debut; }
    if (x.clos !== undefined) { s.clos = !!x.clos; s.fin = s.clos ? C.dateISO(new Date()) : ''; }
    return s;
  };
  C.ajouterSeanceTherapie = function (T, id, x) {
    var s = suivi(T, id); x = x || {};
    if (!dateOK(x.date)) throw new Error('Date de la séance impossible : ' + x.date);
    var duree = x.duree === '' || x.duree == null ? 60 : Number(String(x.duree).replace(',', '.'));
    if (!isFinite(duree) || duree < 5 || duree > 480) throw new Error('Durée impossible (de 5 à 480 minutes)');
    var se = {id: C.id('tse'), date: x.date, duree: Math.round(duree), travail: txt(x.travail), avant: note010(x.avant, 'Ressenti avant'), apres: note010(x.apres, 'Ressenti après'), remarques: txt(x.remarques), aPreparer: txt(x.aPreparer)};
    s.seances.push(se); s.seances.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return se;
  };
  C.retirerSeanceTherapie = function (T, id, seanceId) { var s = suivi(T, id), n = s.seances.length; s.seances = s.seances.filter(function (x) { return x.id !== seanceId; }); return s.seances.length < n; };
  C.effacerSuivi = function (T, id) { var n = T.suivis.length; T.suivis = T.suivis.filter(function (x) { return x.id !== id; }); if (T.suivis.length === n) throw new Error('Suivi introuvable'); return true; };
  /* Programme à la maison : postures, souffles, fiches, consignes libres */
  C.TYPES_PROGRAMME_MAISON = {asana: 'Posture', pranayama: 'Souffle', fiche: 'Fiche', libre: 'Consigne'};
  C.ajouterAuProgramme = function (T, id, x) {
    var s = suivi(T, id); if (!C.TYPES_PROGRAMME_MAISON[x.type]) throw new Error('Type inconnu');
    var titre = txt(x.titre, 200).trim(); if (!titre) throw new Error('Que faut-il pratiquer ?');
    var minutes = x.minutes === '' || x.minutes == null ? 0 : Number(String(x.minutes).replace(',', '.'));
    if (!isFinite(minutes) || minutes < 0 || minutes > 120) throw new Error('Durée impossible (de 0 à 120 minutes)');
    var it = {id: C.id('tp'), type: x.type, ref: txt(x.ref, 80), titre: titre, consigne: txt(x.consigne, 600), minutes: minutes};
    s.programme.items.push(it); return it;
  };
  C.retirerDuProgramme = function (T, id, itemId) { var s = suivi(T, id), n = s.programme.items.length; s.programme.items = s.programme.items.filter(function (x) { return x.id !== itemId; }); return s.programme.items.length < n; };
  C.reglerProgramme = function (T, id, x) { var s = suivi(T, id); if (x.frequence !== undefined) s.programme.frequence = txt(x.frequence, 200); if (x.conseils !== undefined) s.programme.conseils = txt(x.conseils, 2000); return s.programme; };
  C.dureeProgramme = function (s) { return s.programme.items.reduce(function (t, x) { return t + (+x.minutes || 0); }, 0); };
  C.texteProgramme = function (s, prenom) {
    var p = s.programme;
    return 'Bonjour' + (prenom ? ' ' + prenom : '') + ',\n\nVoici votre pratique à la maison' + (p.frequence ? ' (' + p.frequence + ')' : '') + ' — environ ' + C.dureeProgramme(s) + ' minutes :\n\n' +
      p.items.map(function (x, i) { return (i + 1) + '. ' + x.titre + (x.minutes ? ' — ' + x.minutes + ' min' : '') + (x.consigne ? '\n   ' + x.consigne : ''); }).join('\n') +
      (p.conseils ? '\n\n' + p.conseils : '') + '\n\nÉcoutez vos sensations : si une posture provoque une douleur, arrêtez-la et parlons-en à la prochaine séance.';
  };
  /* Évolution du ressenti (0 à 10) */
  C.evolutionSuivi = function (s) {
    var pts = s.seances.filter(function (x) { return x.avant != null || x.apres != null; }).map(function (x) { return {date: x.date, avant: x.avant, apres: x.apres, gain: x.avant != null && x.apres != null ? x.apres - x.avant : null}; });
    var moy = function (l) { return l.length ? Math.round(l.reduce(function (a, b) { return a + b; }, 0) / l.length * 10) / 10 : null; };
    var av = pts.filter(function (p) { return p.avant != null; }).map(function (p) { return p.avant; });
    var gains = pts.filter(function (p) { return p.gain != null; }).map(function (p) { return p.gain; });
    var k = Math.min(3, Math.floor(av.length / 2)), debut = av.slice(0, k), fin = av.slice(av.length - k);  /* premières et dernières séances, sans recouvrement */
    return {points: pts, seances: s.seances.length, moyenneAvant: moy(av), gainMoyen: moy(gains), tendance: av.length >= 4 ? C.arrondi(moy(fin) - moy(debut)) : null};
  };
  C.statsTherapie = function (T) {
    var actifs = T.suivis.filter(function (s) { return !s.clos; });
    return {suivis: T.suivis.length, actifs: actifs.length, seances: T.suivis.reduce(function (t, s) { return t + s.seances.length; }, 0), sansAccord: actifs.filter(function (s) { return !s.accord; }).length};
  };
  C.verifierTherapie = function (T) {
    if (!T || typeof T !== 'object' || !Array.isArray(T.suivis)) return C.therapieVide();
    T.suivis = T.suivis.filter(function (s) { return s && typeof s === 'object' && s.id; });
    T.suivis.forEach(function (s) { if (!Array.isArray(s.seances)) s.seances = []; if (!s.programme || typeof s.programme !== 'object') s.programme = {items: [], frequence: '', conseils: ''}; if (!Array.isArray(s.programme.items)) s.programme.items = []; });
    return T;
  };

  /* Chiffrement (AES-GCM 256, clé tirée du code par PBKDF2-SHA-256) */
  var ITER = 210000;
  function sub() { var c = racine.crypto || (typeof globalThis !== 'undefined' && globalThis.crypto); if (!c || !c.subtle) throw new Error('Chiffrement indisponible sur cet ordinateur'); return c; }
  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return (racine.btoa || globalThis.btoa)(s); }
  function deb64(t) { var s = (racine.atob || globalThis.atob)(t), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  C.verifierCodeTherapie = function (code) { code = String(code || ''); if (code.length < 6) throw new Error('Choisissez un code d’au moins 6 caractères'); if (code.length > 64) throw new Error('Code trop long (64 caractères au plus)'); return code; };
  C.cleTherapie = async function (code, sel, iter) {
    var c = sub(), base = await c.subtle.importKey('raw', new TextEncoder().encode(String(code)), 'PBKDF2', false, ['deriveKey']);
    return c.subtle.deriveKey({name: 'PBKDF2', salt: sel, iterations: iter || ITER, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
  };
  C.nouveauSel = function () { var s = new Uint8Array(16); sub().getRandomValues(s); return s; };
  C.chiffrerTherapie = async function (T, cle, sel, iter) {
    var c = sub(), iv = new Uint8Array(12); c.getRandomValues(iv);
    var ch = await c.subtle.encrypt({name: 'AES-GCM', iv: iv}, cle, new TextEncoder().encode(JSON.stringify(T)));
    return {v: 1, algo: 'AES-GCM/PBKDF2-SHA256', iter: iter || ITER, sel: b64(sel), iv: b64(iv), donnees: b64(ch), maj: C.dateISO(new Date())};
  };
  C.ouvrirTherapie = async function (conteneur, code) {
    if (!conteneur || !conteneur.donnees) throw new Error('Aucun suivi enregistré');
    var sel = deb64(conteneur.sel), cle = await C.cleTherapie(code, sel, conteneur.iter);
    var clair;
    try { clair = await sub().subtle.decrypt({name: 'AES-GCM', iv: deb64(conteneur.iv)}, cle, deb64(conteneur.donnees)); } catch (e) { throw new Error('Code incorrect'); }
    return {T: C.verifierTherapie(JSON.parse(new TextDecoder().decode(clair))), cle: cle, sel: sel, iter: conteneur.iter};
  };

  /* ================== C. Mon assistant ================== */
  /* Contexte envoyé à l'IA : l'association, les cours et les stages — jamais de noms d'adhérents ni de santé */
  C.contexteIA = function (d) {
    var auj = C.dateISO(new Date());
    return {
      association: d.asso.nom, sousTitre: d.asso.sousTitre || '', enseignante: d.asso.responsable || '', site: d.asso.site || '', pratique: 'Hatha yoga, yoga thérapie (accompagnements personnalisés), ateliers, stages en immersion',
      tarifs: d.asso.tarifs ? {adhesion: d.asso.tarifs.adhesion, seance: d.asso.tarifs.unite, carte5: d.asso.tarifs.carte5, carte10: d.asso.tarifs.carte10, accompagnement: d.asso.tarifs.indivAdulte} : {},
      cours: (d.cours || []).filter(function (c) { return c.actif !== false; }).map(function (c) { var l = C.parId(d.lieux || [], c.lieuId); return {nom: c.nom, jour: C.JOURS ? C.JOURS[c.jour] : c.jour, heure: c.debut, duree: c.duree, lieu: l ? (l.nom + (l.ville ? ', ' + l.ville : '')) : ''}; }),
      stagesAVenir: (d.stages || []).filter(function (s) { return (s.fin || s.debut || '') >= auj; }).map(function (s) { var b = C.budgetStage(d, s); return {titre: s.titre, du: s.debut, au: s.fin || s.debut, lieu: s.lieu || '', prix: s.prix, prixAvecHebergement: s.prixHebergement ? C.arrondi(s.prix + s.prixHebergement) : null, placesRestantes: b.placesRestantes, description: s.description || ''}; })
    };
  };
  var STYLE_IA = 'Tu aides {enseignante}, professeure de Hatha yoga et de yoga thérapie, pour l’association « {asso} ». Écris en français, avec un ton chaleureux, simple et sincère, sans jargon ni promesse. ' +
    'Ne donne jamais d’avis médical ni de promesse de guérison : pour toute question de santé, conseille d’en parler à son médecin. N’invente ni date, ni prix, ni lieu : utilise ceux du contexte ou laisse [à compléter]. ';
  function stageParTitre(d, id) { return C.parId(d.stages || [], id); }
  function lignesStage(st) { return st ? '« ' + st.titre + ' » du ' + C.dateFR(st.debut) + (st.fin && st.fin !== st.debut ? ' au ' + C.dateFR(st.fin) : '') + (st.lieu ? ', ' + st.lieu : '') + (st.prix ? ', ' + C.euros(st.prix) + (st.prixHebergement ? ' (' + C.euros(C.arrondi(st.prix + st.prixHebergement)) + ' avec hébergement)' : '') : '') : ''; }
  C.TACHES_IA = [
    {id: 'annonce', titre: 'Annoncer un stage ou un atelier', aide: 'Un texte d’annonce pour le site, les réseaux ou WhatsApp.', champs: ['stage', 'canal', 'longueur'],
      prompt: function (d, v) { var st = stageParTitre(d, v.stage); return 'Rédige une annonce ' + canal(v.canal) + ' pour ' + (st ? 'le stage ' + lignesStage(st) + '. Description : ' + (st.description || '') : 'un stage de yoga') + '. ' + longueur(v.longueur) + ' Termine par la façon de s’inscrire.'; },
      modele: function (d, v) { var st = stageParTitre(d, v.stage); return '🌿 ' + (st ? st.titre : '[titre du stage]') + '\n\n' + (st ? lignesStage(st).replace(/^« [^»]+ » /, '') : '[dates, lieu, prix]') + '.\n' + (st && st.description ? st.description + '\n' : '') + '\nHatha yoga, souffle et relaxation, ouvert à tous les niveaux.\nPlaces limitées : inscription auprès de ' + (d.asso.responsable || '[nom]') + (d.asso.tel ? ' au ' + d.asso.tel : '') + '.' + C.texteLiensPaiement(d, 'stage', st); }},
    {id: 'message', titre: 'Écrire aux adhérents', aide: 'Annulation, vacances, rentrée, changement de salle…', champs: ['sujet', 'canal', 'longueur'],
      prompt: function (d, v) { return 'Rédige un message ' + canal(v.canal) + ' adressé à tous les adhérents à propos de : ' + (v.sujet || '[sujet]') + '. Commence par « Bonjour à toutes et à tous ». ' + longueur(v.longueur) + ' Signe ' + (d.asso.responsable || '') + '.'; },
      modele: function (d, v) { return 'Bonjour à toutes et à tous,\n\n' + (v.sujet || '[votre message]') + '\n\nBelle journée à chacun,\n' + (d.asso.responsable || ''); }},
    {id: 'relance', titre: 'Relancer un paiement, avec tact', aide: 'Un rappel aimable, sans nom (vous l’ajouterez).', champs: ['sujet'],
      prompt: function (d, v) { return 'Rédige un court message aimable et sans gêne pour rappeler un règlement en attente (' + (v.sujet || 'cotisation ou carte de séances') + '). Le prénom sera ajouté : écris « Bonjour [prénom] ». Propose les moyens de paiement : espèces, chèque' + (C.liensPaiement(d, 'tout').length ? ', ou en ligne' : '') + '.'; },
      modele: function (d, v) { return 'Bonjour [prénom],\n\nPetit rappel tout en douceur : il reste ' + (v.sujet || '[le règlement]') + ' à régler. Vous pouvez le faire au prochain cours, en espèces ou par chèque' + (C.liensPaiement(d, 'tout').length ? ', ou en ligne' : '') + '.' + C.texteLiensPaiement(d, 'tout') + '\n\nMerci beaucoup, et à bientôt sur le tapis,\n' + (d.asso.responsable || ''); }},
    {id: 'site', titre: 'Écrire un texte pour le site', aide: 'Présentation d’un cours, d’un atelier, du yoga thérapie…', champs: ['sujet', 'longueur'],
      prompt: function (d, v) { return 'Rédige un texte pour le site internet de l’association sur : ' + (v.sujet || 'les cours de Hatha yoga') + '. Structure : un titre, une courte introduction, ce qu’on y vit, pour qui, infos pratiques. ' + longueur(v.longueur); },
      modele: function (d, v) { return (v.sujet || 'Les cours de Hatha yoga') + '\n\nUne pratique douce et progressive : postures tenues, souffle conscient, relaxation.\n\nPour qui ? Pour tous, débutants bienvenus.\n\nInfos pratiques : ' + ((d.cours || []).map(function (c) { return c.nom + ' le ' + (C.JOURS ? C.JOURS[c.jour] : '') + ' à ' + c.debut; }).join(' ; ') || '[jours et horaires]') + '.'; }},
    {id: 'reseaux', titre: 'Publier sur les réseaux', aide: 'Facebook ou Instagram, avec quelques mots-dièse.', champs: ['sujet'],
      prompt: function (d, v) { return 'Rédige une publication pour Facebook et Instagram sur : ' + (v.sujet || 'les cours de la semaine') + '. 4 à 6 phrases courtes, une ou deux émoticônes discrètes, puis 5 mots-dièse adaptés (#hathayoga, #yogatherapie…).'; },
      modele: function (d, v) { return '🌿 ' + (v.sujet || 'Les cours reprennent cette semaine') + '\n\nVenez respirer, bouger et vous poser le temps d’une séance.\n\n#hathayoga #yoga #yogatherapie #respiration #pranayama'; }},
    {id: 'seance', titre: 'Imaginer une séance de Hatha yoga', aide: 'Un déroulé sur un thème, pour un public et une durée.', champs: ['theme', 'duree', 'public'],
      prompt: function (d, v) { return 'Propose le déroulé d’une séance de Hatha yoga de ' + (v.duree || 75) + ' minutes sur le thème « ' + (v.theme || 'ancrage') + ' », pour ' + (v.public || 'un groupe mixte') + '. Donne : arrivée, échauffement, postures (nom français et sanskrit, temps de tenue, variantes plus douces), pranayama, relaxation. Ajoute les précautions courantes.'; },
      modele: function (d, v) { var dur = +v.duree || 75; return 'Séance « ' + (v.theme || 'ancrage') + ' » — ' + dur + ' min (' + (v.public || 'groupe mixte') + ')\n\n1. Arrivée assise, souffle naturel (5 min)\n2. Échauffement articulaire (10 min)\n3. Salutation au soleil douce (' + Math.round(dur * 0.1) + ' min)\n4. Postures debout : montagne, arbre, guerrier II (' + Math.round(dur * 0.2) + ' min)\n5. Postures au sol : chat-vache, sphinx, pince assise, torsion (' + Math.round(dur * 0.2) + ' min)\n6. Pranayama : respiration alternée (5 min)\n7. Relaxation en savasana (10 min)\n\nPrécautions : adapter les flexions et les inversions aux dos fragiles et aux tensions élevées.'; }},
    {id: 'programme', titre: 'Rédiger le programme d’un stage', aide: 'À partir du stage et de son organisation.', champs: ['stage'],
      prompt: function (d, v) { var st = stageParTitre(d, v.stage); var p = st && st.orga ? st.orga.programme.map(function (x) { return 'jour ' + x.jour + ' ' + x.debut + '-' + x.fin + ' ' + x.titre; }).join(' ; ') : ''; return 'Rédige le programme présenté aux participants pour ' + (st ? lignesStage(st) : 'le stage') + '. ' + (p ? 'Horaires prévus : ' + p + '. ' : '') + 'Décris en une phrase l’intention de chaque moment.'; },
      modele: function (d, v) { var st = stageParTitre(d, v.stage); return (st ? st.titre : '[stage]') + '\n\n' + (st && st.orga && st.orga.programme.length ? st.orga.programme.map(function (x) { return 'Jour ' + x.jour + ' · ' + x.debut + '–' + x.fin + ' : ' + x.titre; }).join('\n') : '[programme à compléter dans « Organiser un stage »]'); }},
    {id: 'question', titre: 'Répondre à une question d’élève', aide: 'Sur la pratique, un style, un mot sanskrit… (sans avis médical).', champs: ['question'],
      prompt: function (d, v) { return 'Un élève demande : « ' + (v.question || '') + ' ». Réponds simplement, en 6 phrases au plus, comme une professeure de Hatha yoga. Si la question touche à la santé, conseille d’en parler à son médecin avant de pratiquer.'; },
      modele: function (d, v) {
        var Y = racine.CDS_YOGA; if (!Y) return '';
        var q = ' ' + Y.sansAccents(v.question).replace(/[^a-z0-9]+/g, ' ') + ' ';
        var st = Y.STYLES.filter(function (s) { var n = Y.sansAccents(s.nom).replace(/[^a-z0-9]+/g, ' ').replace(/ yoga$|^yoga /g, '').trim(); return n.length > 2 && q.indexOf(' ' + n + ' ') >= 0; })[0];
        if (st) return st.nom + ' : ' + st.enBref + '\n\nCe qui le distingue : ' + st.difference + '\n\nPrécautions : ' + st.precautions;
        var m = Y.MOTS.filter(function (x) { return q.indexOf(' ' + Y.sansAccents(x.mot).replace(/[^a-z0-9]+/g, ' ').trim() + ' ') >= 0 && x.mot !== 'Yoga'; })[0];
        if (m) return m.mot + ' : ' + m.sens;
        return 'Pas de réponse toute prête hors ligne : regardez la rubrique « Le yoga » (styles, Hatha yoga, mots du yoga).';
      }},
    {id: 'courrier', titre: 'Écrire à une mairie, une salle, un partenaire', aide: 'Demande de salle, de subvention, remerciement…', champs: ['sujet', 'destinataire'],
      prompt: function (d, v) { return 'Rédige un courrier poli et formel de l’association à ' + (v.destinataire || '[destinataire]') + ' à propos de : ' + (v.sujet || '[objet]') + '. Inclue un objet, une formule d’appel, trois paragraphes courts et une formule de politesse. Signe ' + (d.asso.responsable || '') + ', pour l’association ' + d.asso.nom + '.'; },
      modele: function (d, v) { return 'Objet : ' + (v.sujet || '[objet]') + '\n\nMadame, Monsieur,\n\n[Présentez la demande.]\n\nJe vous remercie par avance de l’attention que vous porterez à cette demande et reste à votre disposition.\n\nVeuillez agréer, Madame, Monsieur, mes salutations distinguées.\n\n' + (d.asso.responsable || '') + ', pour l’association ' + d.asso.nom; }},
    {id: 'bienvenue', titre: 'Souhaiter la bienvenue', aide: 'À une nouvelle personne, avec les infos utiles.', champs: [],
      prompt: function (d) { return 'Rédige un message de bienvenue chaleureux pour une nouvelle personne qui rejoint les cours (« Bonjour [prénom] »). Rappelle ce qu’il faut apporter (tenue souple, tapis si possible, plaid), d’arriver 5 minutes avant, et de signaler tout souci de santé à l’enseignante.'; },
      modele: function (d) { return 'Bonjour [prénom],\n\nBienvenue dans l’association ' + d.asso.nom + ' ! Pensez à une tenue souple, un plaid et, si vous en avez un, votre tapis. Arrivez cinq minutes avant le cours, et dites-moi s’il y a quelque chose à savoir pour votre santé.\n\nAu plaisir,\n' + (d.asso.responsable || ''); }},
    {id: 'ag', titre: 'Préparer l’assemblée générale', aide: 'Ordre du jour, mot de la présidente, rapport moral.', champs: ['sujet'],
      prompt: function (d, v) { return 'Aide à préparer l’assemblée générale de l’association : ' + (v.sujet || 'ordre du jour et rapport moral') + '. Utilise les cours et les stages du contexte. Reste factuel.'; },
      modele: function () { return 'Ordre du jour\n1. Accueil et émargement\n2. Rapport moral\n3. Rapport d’activité\n4. Rapport financier et vote\n5. Projets de la saison prochaine\n6. Montant de l’adhésion\n7. Élection du bureau\n8. Questions diverses'; }},
    {id: 'ameliorer', titre: 'Améliorer mon texte', aide: 'Corriger, raccourcir, rendre plus chaleureux ou plus formel.', champs: ['texte', 'consigne'],
      prompt: function (d, v) { return 'Voici un texte : « ' + (v.texte || '') + ' ». ' + ({corriger: 'Corrige seulement l’orthographe et la ponctuation, sans changer le style.', raccourcir: 'Raccourcis-le de moitié en gardant l’essentiel.', chaleureux: 'Rends-le plus chaleureux.', formel: 'Rends-le plus formel.', clair: 'Rends-le plus clair et plus simple.'}[v.consigne] || 'Améliore-le.') + ' Rends uniquement le texte modifié.'; },
      modele: function (d, v) {
        /* Typographie française, sans toucher aux adresses internet */
        return String(v.texte || '').split(/(https?:\/\/\S+|www\.\S+|\S+@\S+)/).map(function (m, i) {
          return i % 2 ? m : m.replace(/[ \t]+([,.])/g, '$1').replace(/,(?=[^\s\d])/g, ', ').replace(/[ \t]*([!?;:])(?=[^\s])/g, ' $1 ').replace(/[ \t]*([!?;:])/g, ' $1');
        }).join('').replace(/[ \t]+/g, ' ').trim();
      }}
  ];
  function canal(c) { return {site: 'pour le site internet', whatsapp: 'pour WhatsApp (court, direct)', mail: 'pour un e-mail', reseaux: 'pour Facebook et Instagram'}[c] || ''; }
  function longueur(l) { return {court: 'Fais court : 4 phrases au plus.', moyen: 'Longueur moyenne : 8 à 10 phrases.', long: 'Développe : 3 ou 4 paragraphes.'}[l] || ''; }
  C.tacheIA = function (id) { return C.TACHES_IA.filter(function (t) { return t.id === id; })[0] || null; };
  C.promptIA = function (d, id, v) {
    var t = C.tacheIA(id); if (!t) throw new Error('Tâche inconnue');
    v = v || {};
    if (id === 'ameliorer' && !String(v.texte || '').trim()) throw new Error('Collez le texte à améliorer');
    if (id === 'question' && !String(v.question || '').trim()) throw new Error('Écrivez la question');
    return STYLE_IA.replace('{enseignante}', d.asso.responsable || 'l’enseignante').replace('{asso}', d.asso.nom) + '\nContexte : ' + JSON.stringify(C.contexteIA(d), function (k, v) { return v === null || v === '' ? undefined : v; }) + '\nDemande : ' + t.prompt(d, v);
  };
  C.modeleIA = function (d, id, v) { var t = C.tacheIA(id); if (!t) throw new Error('Tâche inconnue'); return t.modele(d, v || {}); };

  /* ================== Migration v10 ================== */
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v112) {
    C.migrer = function (dd) {
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object') {
        if (!x.helloasso || typeof x.helloasso !== 'object' || Array.isArray(x.helloasso)) x.helloasso = {derniere: ''};
        if (x.therapie !== undefined && x.therapie !== null && (typeof x.therapie !== 'object' || !x.therapie.donnees || !x.therapie.sel || !x.therapie.iv)) x.therapie = null;
        if (x.therapie === undefined) x.therapie = null;
        (x.stages || []).forEach(function (s) { if (s.helloassoLien && !C.lienHelloAssoValide(s.helloassoLien)) s.helloassoLien = ''; });
        x.version = C.VERSION_DONNEES;
      }
      return r;
    };
    C.migrer.__v112 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
