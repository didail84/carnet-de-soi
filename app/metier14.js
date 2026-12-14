/*
 * Un chemin vers Soi — règles de la version 1.4 (sans interface, testées sous Node)
 * ------------------------------------------------------------------
 * Liste d'attente et désistements des cours, rappels à envoyer, import HelloAsso (CSV),
 * relevé personnel, rapprochement avec le relevé bancaire, défis de 21 jours, questionnaire de satisfaction.
 */
(function (racine) {
  'use strict';
  var C = racine.CDS; if (!C) return;
  var parId = C.parId;

  /* ================== Réservations, liste d'attente, désistements ================== */
  function prep(s) { s.reserves = s.reserves || []; s.attente = s.attente || []; s.desistements = s.desistements || []; return s; }
  function capacite(d, s) { var c = parId(d.cours, s.coursId); return c ? +c.capacite || 0 : 0; }
  /* Places prises = réservations (ou présences pointées si plus nombreuses) */
  C.placesPrises = function (d, s) { prep(s); return Math.max(s.reserves.length, C.inscritsSeance(s)); };
  C.reserver = function (d, seanceId, adherentId) {
    var s = parId(d.seances, seanceId); if (!s) throw new Error('Séance introuvable'); prep(s);
    if (s.annulee) throw new Error('Ce cours est annulé');
    if (s.reserves.indexOf(adherentId) >= 0) return {etat: 'reserve'};
    var i = s.attente.indexOf(adherentId); if (i >= 0) return {etat: 'attente', rang: i + 1};
    var cap = capacite(d, s);
    if (!cap || C.placesPrises(d, s) < cap) { s.reserves.push(adherentId); return {etat: 'reserve'}; }
    s.attente.push(adherentId); return {etat: 'attente', rang: s.attente.length};
  };
  /* Début du cours (date + heure) en millisecondes, heure locale */
  C.debutSeance = function (d, s) {
    var h = String(C.heureSeance(d, s) || '00:00').split(/[:h]/);
    var t = s.date.split('-');
    return new Date(+t[0], +t[1] - 1, +t[2], +h[0] || 0, +h[1] || 0).getTime();
  };
  /* Désistement : tardif si moins de « delaiHeures » avant le début. Le premier de la liste d'attente prend la place. */
  C.desister = function (d, seanceId, adherentId, quandMs) {
    var s = parId(d.seances, seanceId); if (!s) throw new Error('Séance introuvable'); prep(s);
    var i = s.attente.indexOf(adherentId);
    if (i >= 0) { s.attente.splice(i, 1); return {etat: 'retire-attente', tardif: false, suivant: null}; }
    var j = s.reserves.indexOf(adherentId); if (j < 0) return {etat: 'aucune', tardif: false, suivant: null};
    s.reserves.splice(j, 1);
    var regle = (d.asso && d.asso.annulation) || {delaiHeures: 24, decompte: true};
    var avant = (C.debutSeance(d, s) - quandMs) / 3600000;
    var tardif = avant < (+regle.delaiHeures || 0);
    s.desistements.push({adherentId: adherentId, quand: new Date(quandMs).toISOString(), tardif: tardif, decompte: !!(tardif && regle.decompte)});
    var suivant = null, cap = capacite(d, s);
    if (s.attente.length && (!cap || C.placesPrises(d, s) < cap)) { suivant = s.attente.shift(); s.reserves.push(suivant); (s.promus = s.promus || []).push(suivant); }
    return {etat: 'desiste', tardif: tardif, decompte: !!(tardif && regle.decompte), heuresAvant: Math.round(avant * 10) / 10, suivant: suivant};
  };
  /* Annuler le décompte d'un désistement tardif (geste commercial) */
  C.pardonnerDesistement = function (d, seanceId, adherentId) {
    var s = parId(d.seances, seanceId); if (!s) return false;
    var x = (s.desistements || []).filter(function (z) { return z.adherentId === adherentId && z.decompte; }).pop();
    if (!x) return false; x.decompte = false; return true;
  };
  C.messagePlaceLiberee = function (d, s, adherentId) {
    var a = parId(d.adherents, adherentId), c = parId(d.cours, s.coursId), l = c ? parId(d.lieux, c.lieuId) : null;
    return 'Bonjour ' + ((a && a.prenom) || '') + ',\n\nUne place s’est libérée pour le cours du ' + C.dateFR(s.date) + (C.heureSeance(d, s) ? ' à ' + C.heureSeance(d, s) : '') + (l ? ' (' + l.nom + ')' : '') + ' : elle est pour vous ! Si vous ne pouvez finalement pas venir, merci de me prévenir pour que je la propose à quelqu’un d’autre.\n\nÀ bientôt,\n' + ((d.asso && d.asso.responsable) || '');
  };

  /* ================== Rappels à envoyer ================== */
  C.TYPES_RAPPELS = {stage: 'Stage demain', carte: 'Carte presque terminée', adhesion: 'Adhésion à renouveler', essai: 'Relance après une séance d’essai', attente: 'Place libérée'};
  C.rappels = function (d, aujourdHui) {
    var auj = aujourdHui || C.dateISO(new Date()), demain = C.ajouterJours(auj, 1), sa = C.saison(auj), saPrec = C.saison(C.ajouterJours(C.bornesSaison(sa).debut, -1));
    var r = [], fait = d.rappelsFaits || {}, resp = (d.asso && d.asso.responsable) || '', pren = function (a) { return (a && a.prenom) || ''; };
    function ajouter(o) { if (!fait[o.cle]) r.push(o); }
    d.stages.forEach(function (st) {
      if (st.debut !== demain) return;
      (st.inscrits || []).forEach(function (i) {
        if (i.attente) return; var a = i.adherentId ? parId(d.adherents, i.adherentId) : null;
        ajouter({cle: 'stage:' + st.id + ':' + i.id, type: 'stage', adherentId: i.adherentId || '', nom: a ? C.nomComplet(a) : i.nom, mail: a ? a.mail : i.mail, tel: a ? a.tel : i.tel,
          sujet: 'Rappel : ' + st.titre + ' demain',
          texte: 'Bonjour ' + (a ? pren(a) : (i.nom || '')) + ',\n\nPetit rappel : « ' + st.titre + ' » commence demain' + (st.lieu ? ' à ' + st.lieu : '') + '. Pensez à votre tapis, un coussin, un plaid et une tenue souple.\n\nÀ demain,\n' + resp});
      });
    });
    d.adherents.forEach(function (a) {
      if (a.statut === 'ancien') return;
      var so = C.soldeSeances(d, a.id);
      if (so.achetees > 0 && so.solde >= 0 && so.solde <= 1) {
        var der = d.cartes.filter(function (c) { return c.adherentId === a.id; }).sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); })[0];
        ajouter({cle: 'carte:' + a.id + ':' + (der ? der.id : '') + ':' + so.solde, type: 'carte', adherentId: a.id, nom: C.nomComplet(a), mail: a.mail, tel: a.tel, sujet: 'Votre carte de séances',
          texte: 'Bonjour ' + pren(a) + ',\n\n' + (so.solde === 1 ? 'Il vous reste une séance sur votre carte.' : 'Votre carte de séances est terminée.') + ' Vous pourrez en reprendre une au prochain cours (5 séances : ' + C.euros(d.asso.tarifs.carte5) + ', 10 séances : ' + C.euros(d.asso.tarifs.carte10) + ').\n\nBelle journée,\n' + resp});
      }
      if (a.statut === 'actif' && !C.adhesionAJour(d, a.id, sa) && C.adhesionAJour(d, a.id, saPrec))
        ajouter({cle: 'adhesion:' + a.id + ':' + sa, type: 'adhesion', adherentId: a.id, nom: C.nomComplet(a), mail: a.mail, tel: a.tel, sujet: 'Adhésion ' + sa,
          texte: 'Bonjour ' + pren(a) + ',\n\nLa nouvelle saison a commencé : l’adhésion ' + sa + ' est de ' + C.euros(d.asso.tarifs.adhesion) + '. Vous pouvez la régler au prochain cours.\n\nAu plaisir de vous retrouver sur le tapis,\n' + resp});
      if (a.statut === 'essai' && a.dateEssai) {
        var j = C.ecartJours(a.dateEssai, auj);
        if (j >= 3 && j < 14) ajouter({cle: 'essai:' + a.id + ':' + a.dateEssai, type: 'essai', adherentId: a.id, nom: C.nomComplet(a), mail: a.mail, tel: a.tel, sujet: 'Votre séance d’essai',
          texte: 'Bonjour ' + pren(a) + ',\n\nMerci d’être venu(e) découvrir le yoga avec nous le ' + C.dateFR(a.dateEssai) + '. J’espère que la séance vous a plu ! Vous êtes le bienvenu(e) pour continuer : n’hésitez pas si vous avez des questions.\n\nÀ bientôt,\n' + resp});
      }
    });
    /* Places libérées (venues de la liste d'attente) pas encore annoncées */
    d.seances.forEach(function (s) {
      if (s.annulee || s.date < auj) return;
      (s.reserves || []).forEach(function (id) {
        if (!(s.promus && s.promus.indexOf(id) >= 0)) return;
        var a = parId(d.adherents, id);
        ajouter({cle: 'attente:' + s.id + ':' + id, type: 'attente', adherentId: id, nom: C.nomComplet(a), mail: a && a.mail, tel: a && a.tel, sujet: 'Une place s’est libérée', texte: C.messagePlaceLiberee(d, s, id)});
      });
    });
    return r;
  };

  /* ================== Lecture d'un fichier CSV (export HelloAsso, relevé bancaire) ================== */
  C.lireCSV = function (texte) {
    var t = String(texte || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n'), premiere = t.split(/\r?\n/)[0] || '';
    var sep = [';', ',', '\t'].sort(function (a, b) { return premiere.split(b).length - premiere.split(a).length; })[0];
    var lignes = [], champ = '', ligne = [], guill = false;
    for (var i = 0; i < t.length; i++) {
      var ch = t[i];
      if (guill) { if (ch === '"') { if (t[i + 1] === '"') { champ += '"'; i++; } else guill = false; } else champ += ch; continue; }
      if (ch === '"') guill = true;
      else if (ch === sep) { ligne.push(champ); champ = ''; }
      else if (ch === '\n') { ligne.push(champ); champ = ''; if (ligne.some(function (x) { return x.trim(); })) lignes.push(ligne); ligne = []; }
      else champ += ch;
    }
    ligne.push(champ); if (ligne.some(function (x) { return x.trim(); })) lignes.push(ligne);
    if (!lignes.length) return {entetes: [], lignes: []};
    return {entetes: lignes[0].map(function (x) { return x.trim(); }), lignes: lignes.slice(1).map(function (l) { return l.map(function (x) { return x.trim(); }); })};
  };
  function sansAccents(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  /* Devine quelle colonne contient quoi, d'après les titres */
  C.devinerColonnes = function (entetes) {
    var regles = {
      prenom: /prenom|first.?name/, nom: /^nom\b|nom de famille|nom du (payeur|participant|beneficiaire|adherent)|last.?name|^nom$/, email: /mail/, tel: /telephone|tel\b|portable|mobile/,
      montant: /montant|prix|total|amount/, date: /date/, tarif: /tarif|formule|offre|billet/, ref: /reference|numero|n°|commande|order/, statut: /statut|status|etat/
    };
    var m = {};
    entetes.forEach(function (e, i) {
      var x = sansAccents(e);
      Object.keys(regles).forEach(function (k) {
        if (m[k] !== undefined) return;
        if (k === 'nom' && /prenom/.test(x)) return;
        if (k === 'date' && /naissance/.test(x)) return;
        if (k === 'montant' && /tarif/.test(x) && m.tarif === undefined && !/montant/.test(x)) return;
        if (regles[k].test(x)) m[k] = i;
      });
    });
    return m;
  };
  /* Date française ou ISO → AAAA-MM-JJ */
  C.lireDate = function (v) {
    var s = String(v || '').trim(), x;
    if ((x = /^(\d{4})-(\d{2})-(\d{2})/.exec(s))) return x[1] + '-' + x[2] + '-' + x[3];
    if ((x = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(s))) { var y = x[3].length === 2 ? '20' + x[3] : x[3]; return y + '-' + ('0' + x[2]).slice(-2) + '-' + ('0' + x[1]).slice(-2); }
    return '';
  };
  /* Montant « 1 234,50 € » ou « -15.00 » → nombre */
  C.lireMontant = function (v) {
    var s = String(v == null ? '' : v).replace(/[€\s  ]/g, '');
    if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, '');
    var n = parseFloat(s); return isFinite(n) ? C.arrondi(n) : null;
  };
  /* Import HelloAsso : une ligne = une personne qui a payé. opts.objet : adhesion | stage | carte | don | autre */
  C.importerHelloAsso = function (d, csv, carte, opts) {
    opts = opts || {}; var r = {adherentsCrees: 0, adherentsTrouves: 0, paiements: 0, doublons: 0, ignores: 0, erreurs: []};
    var val = function (l, k) { return carte[k] === undefined || carte[k] === '' ? '' : (l[+carte[k]] || ''); };
    csv.lignes.forEach(function (l, n) {
      var statut = sansAccents(val(l, 'statut'));
      if (statut && /(annul|rembours|refus|echou|cancel|refund)/.test(statut)) { r.ignores++; return; }
      var nom = val(l, 'nom'), prenom = val(l, 'prenom'), mail = val(l, 'email').toLowerCase(), montant = C.lireMontant(val(l, 'montant'));
      if (!nom && !mail) { r.ignores++; return; }
      if (montant == null || montant < 0 || montant > 100000) { r.erreurs.push('Ligne ' + (n + 2) + ' : montant illisible'); return; }
      var ref = 'helloasso:' + (val(l, 'ref') || [nom, prenom, val(l, 'date'), montant].join('|'));
      if (d.paiements.some(function (p) { return p.ref === ref; })) { r.doublons++; return; }
      var a = d.adherents.filter(function (x) { return (mail && x.mail && x.mail.toLowerCase() === mail) || (sansAccents(x.nom) === sansAccents(nom) && sansAccents(x.prenom) === sansAccents(prenom) && nom); })[0];
      if (a) r.adherentsTrouves++;
      else { a = {id: C.id('a'), nom: nom, prenom: prenom, mail: mail, tel: val(l, 'tel'), statut: 'actif', connu: 'site', notes: 'Importé de HelloAsso le ' + C.dateFR(C.dateISO(new Date()))}; d.adherents.push(a); r.adherentsCrees++; }
      var date = C.lireDate(val(l, 'date')) || C.dateISO(new Date()), objet = opts.objet || 'adhesion';
      if (objet === 'adhesion') {
        var h = C.enregistrerAdhesion(d, a.id, {date: date, montant: montant, mode: 'enligne', ref: ref, saison: opts.saison});
        if (!h.paiementId) { r.doublons++; return; }
      } else if (objet === 'stage' && opts.stageId) {
        var st = parId(d.stages, opts.stageId); if (!st) throw new Error('Stage introuvable');
        var deja = (st.inscrits || []).filter(function (i) { return i.adherentId === a.id; })[0];
        var ins = deja || C.inscrireStage(d, st, {adherentId: a.id, nom: C.nomComplet(a), mail: a.mail, tel: a.tel});
        C.encaisserStage(d, st, ins.id, montant, 'enligne', date, ref);
      } else C.ajouterPaiement(d, {date: date, montant: montant, mode: 'enligne', objet: objet === 'stage' ? 'stage' : objet, adherentId: a.id, libelle: (val(l, 'tarif') || 'HelloAsso') + ' — ' + C.nomComplet(a), ref: ref});
      r.paiements++;
    });
    (d.imports = d.imports || []).push({date: C.dateISO(new Date()), source: 'HelloAsso', objet: opts.objet || 'adhesion', paiements: r.paiements, crees: r.adherentsCrees});
    return r;
  };

  /* ================== Relevé personnel d'un adhérent ================== */
  C.releve = function (d, adherentId, saison) {
    var a = parId(d.adherents, adherentId); if (!a) return null;
    saison = saison || C.saison();
    var pres = [], tard = [];
    d.seances.forEach(function (s) {
      if (!C.dansSaison(s.date, saison)) return;
      var c = parId(d.cours, s.coursId), l = c ? parId(d.lieux, c.lieuId) : null, lib = (c ? (c.nom || 'Cours') + (C.heureSeance(d, s) ? ' ' + C.heureSeance(d, s) : '') : 'Cours') + (l ? ' — ' + l.nom : '');
      if (!s.annulee && (s.presents.indexOf(adherentId) >= 0 || s.essais.indexOf(adherentId) >= 0)) pres.push({date: s.date, cours: lib, essai: s.essais.indexOf(adherentId) >= 0});
      (s.desistements || []).forEach(function (x) { if (x.adherentId === adherentId && x.tardif && x.decompte && !s.annulee) tard.push({date: s.date, cours: lib}); });
    });
    pres.sort(function (x, y) { return String(x.date).localeCompare(String(y.date)); });
    var cartes = d.cartes.filter(function (c) { return c.adherentId === adherentId && C.dansSaison(c.date, saison); });
    var paiements = d.paiements.filter(function (p) { return p.adherentId === adherentId && C.dansSaison(p.date, saison); }).sort(function (x, y) { return String(x.date).localeCompare(String(y.date)); });
    return {adherent: a, saison: saison, adhesion: C.adhesionDe(d, adherentId, saison), presences: pres, tardifs: tard, cartes: cartes, paiements: paiements,
      totalPaye: C.arrondi(paiements.reduce(function (m, p) { return m + p.montant; }, 0)), solde: C.soldeSeances(d, adherentId)};
  };

  /* ================== Rapprochement avec le relevé bancaire ================== */
  /* operations : [{date, libelle, montant}] (crédits positifs). Propose, pour chaque crédit, la remise de chèques ou le virement correspondant. */
  C.operationsBanque = function (csv, carte) {
    var v = function (l, k) { return carte[k] === undefined || carte[k] === '' ? '' : (l[+carte[k]] || ''); };
    return csv.lignes.map(function (l) {
      var m = carte.credit !== undefined && carte.credit !== '' ? (C.lireMontant(v(l, 'credit')) || 0) - Math.abs(C.lireMontant(v(l, 'debit')) || 0) : C.lireMontant(v(l, 'montant'));
      return {date: C.lireDate(v(l, 'date')), libelle: v(l, 'libelle'), montant: m};
    }).filter(function (o) { return o.date && o.montant != null; });
  };
  C.cleOperation = function (o) { return o.date + '|' + o.montant + '|' + String(o.libelle).slice(0, 40); };
  C.rapprocher = function (d, ops, opts) {
    opts = opts || {}; var tol = opts.joursMax || 15, pris = {};
    (d.pointages || []).forEach(function (p) { pris[p.cible] = true; });
    var dejaOps = {}; (d.pointages || []).forEach(function (p) { dejaOps[p.op] = p; });
    return ops.filter(function (o) { return o.montant > 0; }).map(function (o) {
      var cle = C.cleOperation(o);
      if (dejaOps[cle]) return {op: o, cle: cle, etat: 'pointe', cible: dejaOps[cle].cible, propositions: []};
      var prop = [];
      (d.remises || []).forEach(function (r) {
        if (pris['remise:' + r.id]) return;
        var e = C.ecartJours(r.date, o.date);
        if (Math.abs(r.total - o.montant) < 0.005 && e >= 0 && e <= tol) prop.push({cible: 'remise:' + r.id, libelle: 'Remise de chèques du ' + C.dateFR(r.date) + ' (' + r.paiementIds.length + ' chèque(s))', ecart: e});
      });
      d.paiements.forEach(function (p) {
        if (pris['paiement:' + p.id] || (p.mode !== 'virement' && p.mode !== 'enligne')) return;
        var e = C.ecartJours(p.date, o.date);
        if (Math.abs(p.montant - o.montant) < 0.005 && e >= -3 && e <= tol) prop.push({cible: 'paiement:' + p.id, libelle: (C.MODES[p.mode] || p.mode) + ' — ' + (p.libelle || '') + ' (' + C.dateFR(p.date) + ')', ecart: Math.abs(e)});
      });
      prop.sort(function (x, y) { return x.ecart - y.ecart; });
      return {op: o, cle: cle, etat: prop.length ? 'propose' : 'inconnu', propositions: prop};
    });
  };
  C.pointer2 = function (d, cle, cible) {
    d.pointages = d.pointages || [];
    if (d.pointages.some(function (p) { return p.op === cle || p.cible === cible; })) return false;
    d.pointages.push({op: cle, cible: cible, date: C.dateISO(new Date())}); return true;
  };

  /* ================== Défis de 21 jours ================== */
  C.DEFIS = {
    bouger: {titre: '21 jours pour bouger un peu plus', intro: 'Chaque jour, une petite action. Cochez la case quand c’est fait : la régularité compte plus que l’intensité.', jours: [
      'Marcher 10 minutes après un repas', 'Prendre les escaliers à chaque occasion', '5 minutes d’étirements au réveil', 'Se lever toutes les heures pendant le travail', 'Une salutation au soleil douce', 'Marcher pendant un appel téléphonique', 'Jardiner, bricoler ou ranger 20 minutes',
      'Descendre du bus un arrêt plus tôt ou se garer plus loin', '10 minutes de yoga sur chaise', 'Danser sur une chanson que vous aimez', 'Une promenade de 20 minutes dehors', 'Rester en équilibre sur un pied en se brossant les dents', 'Le chat-vache : 8 fois', 'Une marche consciente de 10 minutes',
      'Faire ses courses à pied ou à vélo', '5 minutes pour la nuque et les épaules', 'Une balade en famille ou entre amis', 'Monter et descendre 10 fois une marche', 'La séance « Dix minutes pour le dos »', '30 minutes de marche, même en plusieurs fois', 'Choisir l’activité préférée du défi et la garder']},
    hydrater: {titre: '21 jours pour bien s’hydrater', intro: 'Un geste par jour pour prendre l’habitude de boire régulièrement, de l’eau avant tout.', jours: [
      'Un grand verre d’eau au réveil', 'Remplir une gourde le matin', 'Un verre d’eau à chaque repas', 'Remplacer un soda ou un jus par de l’eau', 'Une tisane le soir', 'Boire un verre avant d’avoir soif, vers 10 h', 'Aromatiser l’eau avec du citron ou de la menthe',
      'Une carafe d’eau sur la table du repas', 'Un verre d’eau après la séance de yoga', 'Noter combien de verres on a bu aujourd’hui', 'Une soupe ou un bouillon', 'Un verre d’eau à 16 h', 'Une journée sans boisson sucrée', 'Boire l’eau du robinet, bien fraîche',
      'Un verre d’eau en rentrant à la maison', 'Garder la gourde à portée de main au travail', 'Manger un fruit riche en eau (melon, orange, concombre…)', 'Un thé ou une infusion sans sucre l’après-midi', 'Proposer de l’eau à ses invités', 'Une journée « gourde vide au coucher »', 'Garder les trois habitudes les plus faciles']},
    respirer: {titre: '21 jours pour respirer en conscience', intro: 'Quelques minutes de souffle chaque jour, à n’importe quel moment de la journée.', jours: [
      '3 respirations lentes au réveil', 'Une main sur le ventre : 2 minutes de respiration abdominale', 'Allonger l’expiration : 4 temps pour inspirer, 6 pour expirer', '5 minutes de cohérence cardiaque', 'Respirer en marchant : 4 pas à l’inspiration, 4 à l’expiration', 'La respiration complète en trois temps', 'Une pause respiration avant de répondre au téléphone',
      'Respiration carrée : 4 - 4 - 4 - 4', '3 soupirs de soulagement', 'Le souffle océan pendant 2 minutes', 'Respirer dehors, en sentant l’air frais', '5 respirations avant chaque repas', 'Relaxation allongée de 10 minutes', 'Respiration alternée, 5 cycles',
      'Compter 10 respirations sans les modifier', 'Fredonner « mmm » en expirant', 'Respirer en regardant le ciel', 'Cohérence cardiaque avant de dormir', 'Une méditation de 5 minutes', '3 respirations avant une situation stressante', 'Choisir sa respiration préférée pour la suite']}
  };

  /* ================== Questionnaire de satisfaction ================== */
  C.QUESTIONS_SATISFACTION = [
    {id: 'q1', texte: 'Les cours correspondent à mes attentes'}, {id: 'q2', texte: 'Le rythme et le niveau me conviennent'}, {id: 'q3', texte: 'Les consignes sont claires'},
    {id: 'q4', texte: 'Je me sens bien accueilli(e)'}, {id: 'q5', texte: 'Les horaires et les lieux me conviennent'}, {id: 'q6', texte: 'Les tarifs me paraissent justes'},
    {id: 'q7', texte: 'Je ressens des bienfaits dans ma vie quotidienne'}, {id: 'q8', texte: 'Je recommanderais l’association à un proche'}
  ];
  C.ajouterReponse = function (d, rep) {
    var notes = {};
    C.QUESTIONS_SATISFACTION.forEach(function (q) {
      var v = rep.notes ? rep.notes[q.id] : null;
      if (v === '' || v == null) return;
      v = +v; if (!(v >= 1 && v <= 5 && v === Math.floor(v))) throw new Error('Note de 1 à 5 attendue pour « ' + q.texte + ' »');
      notes[q.id] = v;
    });
    if (!Object.keys(notes).length && !rep.commentaire) throw new Error('Réponse vide');
    var x = {id: C.id('sat'), date: rep.date || C.dateISO(new Date()), notes: notes, commentaire: String(rep.commentaire || '').slice(0, 2000), souhaits: String(rep.souhaits || '').slice(0, 2000)};
    (d.satisfaction = d.satisfaction || []).push(x); return x;
  };
  C.statsSatisfaction = function (d, saison) {
    var l = (d.satisfaction || []).filter(function (r) { return !saison || C.dansSaison(r.date, saison); });
    var par = {};
    C.QUESTIONS_SATISFACTION.forEach(function (q) {
      var v = l.map(function (r) { return r.notes[q.id]; }).filter(function (x) { return x >= 1; });
      par[q.id] = {question: q.texte, n: v.length, moyenne: v.length ? Math.round(v.reduce(function (m, x) { return m + x; }, 0) / v.length * 10) / 10 : null};
    });
    var toutes = []; l.forEach(function (r) { Object.keys(r.notes).forEach(function (k) { toutes.push(r.notes[k]); }); });
    return {reponses: l.length, parQuestion: par, moyenne: toutes.length ? Math.round(toutes.reduce(function (m, x) { return m + x; }, 0) / toutes.length * 10) / 10 : null,
      commentaires: l.filter(function (r) { return r.commentaire || r.souhaits; }).map(function (r) { return {date: r.date, commentaire: r.commentaire, souhaits: r.souhaits}; })};
  };
})(typeof window !== 'undefined' ? window : globalThis);
