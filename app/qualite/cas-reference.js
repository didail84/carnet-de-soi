/*
 * Un chemin vers Soi — cas de référence du contrôle qualité
 * ------------------------------------------------------------------
 *  A. Valeurs de référence recopiées À LA MAIN : tarifs du site de l'association
 *     (page Tarifs, relevée le 09/12/2026) et calendrier scolaire officiel zone B 2026-2027.
 *  B. Double calcul : soldes de cartes, comptabilité, budget de stage et remise de chèques
 *     refaits ici par une autre méthode, écrite à part.
 *  C. Cohérence et non-régression : le jeu d'exemple fictif donne toujours les mêmes chiffres
 *     (calculés à la main ci-dessous), saisies impossibles refusées, migration des anciennes sauvegardes.
 *  D. Cas réels (cas-reels.js) : à compléter avec les erreurs signalées par Sarah.
 *
 * Les mêmes garde-fous surveillent aussi les calculs pendant l'utilisation.
 */
(function () {
  'use strict';
  var Q = window.Qualite, C = window.CDS;
  if (!Q || !C) return;

  Q.config({
    logiciel: 'Un chemin vers Soi',
    version: (window.QUALITE_JOURNAL && window.QUALITE_JOURNAL[0] && window.QUALITE_JOURNAL[0].version) || '1.0.0',
    depot: 'didail84/carnet-de-soi',
    couleur: '#4A7C6F',
    sources: [
      {nom: 'Tarifs de l’association (séances, cartes, adhésion, accompagnements)', type: 'verifie', origine: 'yoga-therapie-04.fr › Tarifs', verifieLe: '2026-12-09', revoirApres: 365},
      {nom: 'Vacances scolaires 2026-2027 zone B', type: 'source', origine: 'Arrêté du 22 octobre 2025 (service-public.gouv.fr) — printemps zone B à revérifier', verifieLe: '2026-12-09', revoirApres: 300},
      {nom: 'Supplément de déplacement à domicile', type: 'a-confirmer', origine: '« Sur demande » sur le site : 0,40 €/km au-delà de 10 km par défaut, à régler par Sarah', verifieLe: '2026-12-09', revoirApres: 90},
      {nom: 'Postures et séances types de départ', type: 'a-confirmer', origine: 'Liste générale de Hatha yoga, à relire et adapter par l’enseignante', verifieLe: '2026-12-09', revoirApres: 365},
      {nom: 'Propositions de l’assistant', type: 'ia', origine: 'Gemini ou Claude — idées à adapter, jamais un avis médical', verifieLe: '2026-12-09', revoirApres: 3650}
    ],
    journal: window.QUALITE_JOURNAL || [],
    exempleErreur: 'Ex. : Claire a une carte de 10 et 7 présences, le logiciel affiche 2 séances restantes au lieu de 3…'
  });

  /* ================================================================
     A. VALEURS DE RÉFÉRENCE (saisies à la main, indépendamment du logiciel)
     ================================================================ */
  var TARIFS_SITE = {unite: 15, carte5: 60, carte10: 100, adhesion: 20, indivAdulte: 40, indivReduit: 25};
  Q.cas('Tarifs du site de l’association', function (t) {
    Object.keys(TARIFS_SITE).forEach(function (k) { t.egal(C.TARIFS_DEFAUT[k], TARIFS_SITE[k], 'tarif ' + k); });
    t.egal(C.CARTES.carte5.nb, 5, 'séances dans la carte 5'); t.egal(C.CARTES.carte10.nb, 10, 'séances dans la carte 10');
    // « soit 12 € par séance » et « soit 10 € par séance » (page Tarifs)
    t.proche(C.prixParSeance('carte5', C.TARIFS_DEFAUT), 12, 0, 'prix par séance, carte 5');
    t.proche(C.prixParSeance('carte10', C.TARIFS_DEFAUT), 10, 0, 'prix par séance, carte 10');
  }, {groupe: 'A. Références'});

  Q.cas('Vacances scolaires 2026-2027 zone B', function (t) {
    var ref = [['2026-10-17', '2026-11-02'], ['2026-12-19', '2027-01-04'], ['2027-02-20', '2027-03-08']];
    ref.forEach(function (r) { t.vrai(C.VACANCES_DEFAUT.some(function (v) { return v.debut === r[0] && v.fin === r[1]; }), 'période ' + r[0] + ' → ' + r[1] + ' absente'); });
    var d = C.vide();
    t.vrai(!!C.enVacances(d, '2026-12-19'), '19/12/2026 est en vacances');
    t.vrai(!!C.enVacances(d, '2027-01-03'), '03/01/2027 est en vacances');
    t.vrai(!C.enVacances(d, '2027-01-04'), '04/01/2027 (reprise) n’est pas en vacances');
    t.vrai(!C.enVacances(d, '2026-12-18'), '18/12/2026 n’est pas en vacances');
  }, {groupe: 'A. Références'});

  Q.cas('Saisons du 1er septembre au 31 août', function (t) {
    t.egal(C.saison('2026-09-01'), '2026-2027', '1er septembre 2026');
    t.egal(C.saison('2026-08-31'), '2025-2026', '31 août 2026');
    t.egal(C.saison('2027-06-30'), '2026-2027', '30 juin 2027');
    t.egal(C.bornesSaison('2026-2027'), {debut: '2026-09-01', fin: '2027-08-31'}, 'bornes');
  }, {groupe: 'A. Références'});

  Q.cas('Jours de la semaine (calendrier)', function (t) {
    t.egal(C.jourSemaine('2026-12-07'), 1, '07/12/2026 = lundi');
    t.egal(C.jourSemaine('2026-12-13'), 7, '13/12/2026 = dimanche');
    t.egal(C.jourSemaine('2027-01-01'), 5, '01/01/2027 = vendredi');
    t.egal(C.ecartJours('2026-12-31', '2027-01-01'), 1, 'écart d’un jour en fin d’année');
    t.egal(C.ecartJours('2027-03-27', '2027-03-29'), 2, 'écart au passage à l’heure d’été');
  }, {groupe: 'A. Références'});

  Q.cas('Prix des accompagnements (calculés à la main)', function (t) {
    var T = C.TARIFS_DEFAUT; // 40 €, 25 €, 0,40 €/km au-delà de 10 km
    t.proche(C.prixIndividuel(T, {tarif: 'adulte', duree: 60, lieu: 'visio'}), 40, 0, 'adulte 1 h visio');
    t.proche(C.prixIndividuel(T, {tarif: 'reduit', duree: 60, lieu: 'visio'}), 25, 0, 'étudiant 1 h visio');
    t.proche(C.prixIndividuel(T, {tarif: 'adulte', duree: 60, lieu: 'domicile', km: 30}), 48, 0, 'adulte domicile 30 km : 40 + 20 × 0,40');
    t.proche(C.prixIndividuel(T, {tarif: 'adulte', duree: 90, lieu: 'domicile', km: 8}), 60, 0, 'adulte 1 h 30 domicile 8 km : 60, déplacement offert');
    t.proche(C.prixIndividuel(T, {tarif: 'adulte', duree: 60, lieu: 'domicile', km: 30, presentation: true}), 0, 0, 'séance de présentation offerte', 1e-9);
  }, {groupe: 'A. Références'});

  /* ================================================================
     B. DOUBLE CALCUL (méthodes écrites à part)
     ================================================================ */
  function exemple() { return C.exemple('2026-12-09'); }

  Q.cas('Soldes des cartes : décompte séance par séance', function (t) {
    var d = exemple();
    d.adherents.forEach(function (a) {
      // Autre méthode : on rejoue l'année dans l'ordre, carte par carte
      var restant = 0;
      var evts = [];
      d.cartes.forEach(function (c) { if (c.adherentId === a.id) evts.push({date: c.date, n: c.type === 'unite' ? 1 : c.type === 'carte5' ? 5 : 10}); });
      d.seances.forEach(function (s) { if (!s.annulee) for (var i = 0; i < s.presents.length; i++) if (s.presents[i] === a.id) evts.push({date: s.date, n: -1}); });
      evts.forEach(function (e) { restant += e.n; });
      t.egal(C.soldeSeances(d, a.id).solde, restant, 'solde de ' + C.nomComplet(a));
    });
  }, {groupe: 'B. Double calcul'});

  Q.cas('Comptabilité : totaux refaits ligne à ligne', function (t) {
    var d = exemple(), r = C.compta(d, '2026-2027');
    var rec = 0, dep = 0;
    for (var i = 0; i < d.paiements.length; i++) if (d.paiements[i].date >= '2026-09-01' && d.paiements[i].date <= '2027-08-31') rec += Math.round(d.paiements[i].montant * 100);
    for (var j = 0; j < d.depenses.length; j++) if (d.depenses[j].date >= '2026-09-01' && d.depenses[j].date <= '2027-08-31') dep += Math.round(d.depenses[j].montant * 100);
    t.proche(r.totalRecettes, rec / 100, 0, 'recettes');
    t.proche(r.totalDepenses, dep / 100, 0, 'dépenses');
    t.proche(r.resultat, (rec - dep) / 100, 0, 'résultat');
    var somme = 0; Object.keys(r.recettes).forEach(function (k) { somme += r.recettes[k]; });
    t.proche(somme, r.totalRecettes, 0, 'somme des recettes par objet');
    var parMode = 0; Object.keys(r.parMode).forEach(function (k) { parMode += r.parMode[k]; });
    t.proche(parMode, r.totalRecettes, 0, 'somme des recettes par mode');
  }, {groupe: 'B. Double calcul'});

  Q.cas('Budget de stage : seuil de rentabilité', function (t) {
    var d = exemple(), st = d.stages[0], b = C.budgetStage(d, st);
    // Autre méthode : on ajoute des inscrits un par un jusqu'à couvrir les frais
    var n = 0; while (n * st.prix < b.depenses) n++;
    t.egal(b.seuil, n, 'seuil');
    t.proche(b.benefice, b.inscrits * st.prix - b.depenses, 0, 'résultat prévu');
    var cas = {prix: 50, depensesPrevues: [{libelle: 'a', montant: 100}], inscrits: []};
    t.egal(C.budgetStage(C.vide(), cas).seuil, 2, 'frais 100 € / 50 € : seuil exactement 2');
  }, {groupe: 'B. Double calcul'});

  Q.cas('Remise de chèques : total du bordereau', function (t) {
    var d = exemple(), ch = C.chequesARemettre(d), attendu = 0;
    ch.forEach(function (p) { attendu += Math.round(p.montant * 100); });
    var r = C.creerRemise(d, ch.map(function (p) { return p.id; }), '2026-12-10', 'Banque test');
    t.proche(r.total, attendu / 100, 0, 'total');
    t.egal(C.chequesARemettre(d).length, 0, 'plus aucun chèque à déposer');
  }, {groupe: 'B. Double calcul'});

  /* ================================================================
     C. COHÉRENCE ET NON-RÉGRESSION (exemple fictif, chiffres vérifiés à la main)
     ================================================================ */
  Q.cas('Exemple fictif : soldes attendus', function (t) {
    var d = exemple();
    // Claire : carte 10, 7 lundis → 3 ; Marc : carte 5, 4 mardis → 1 ; Odile : carte 10, 5 jeudis (1 annulé) → 5 ;
    // Jeanne : carte 5, 2 lundis → 3 ; Léa : carte 5, 5 mardis → 0
    var att = {'a-01': 3, 'a-02': 1, 'a-03': 5, 'a-04': 3, 'a-06': 0};
    Object.keys(att).forEach(function (id) { t.egal(C.soldeSeances(d, id).solde, att[id], 'solde ' + id); });
    t.egal(C.soldeSeances(d, 'a-05').achetees, 0, 'personne à l’essai : aucune carte');
  }, {groupe: 'C. Cohérence'});

  Q.cas('Exemple fictif : comptabilité 2026-2027', function (t) {
    var r = C.compta(exemple(), '2026-2027');
    // Adhésions 4 × 20 = 80 ; cartes payées 100 + 60 + 100 + 60 = 320 ; acompte stage 30 → 430
    t.proche(r.recettes.adhesion, 80, 0, 'adhésions');
    t.proche(r.recettes.carte, 320, 0, 'cartes');
    t.proche(r.recettes.stage, 30, 0, 'stage');
    t.proche(r.totalRecettes, 430, 0, 'recettes');
    // Dépenses : 145 + 90 + 48,50 = 283,50
    t.proche(r.totalDepenses, 283.5, 0, 'dépenses');
    t.proche(r.resultat, 146.5, 0, 'résultat');
  }, {groupe: 'C. Cohérence'});

  Q.cas('Exemple fictif : stage et accompagnement', function (t) {
    var d = exemple(), b = C.budgetStage(d, d.stages[0]);
    // Dépenses 300 + 60 + 30 = 390 € ; 90 €/pers. → seuil 5 ; 3 inscrits → 270 € ; résultat −120 €
    t.proche(b.depenses, 390, 0, 'dépenses'); t.egal(b.seuil, 5, 'seuil'); t.egal(b.inscrits, 3, 'inscrits');
    t.proche(b.recettesPrevues, 270, 0, 'recettes prévues'); t.proche(b.benefice, -120, 0, 'résultat');
    t.proche(b.encaisse, 30, 0, 'acompte encaissé');
    t.proche(d.individuels[0].prix, 48, 0, 'accompagnement à domicile 30 km');
  }, {groupe: 'C. Cohérence'});

  Q.cas('Planning : séances, vacances et doublons', function (t) {
    var d = C.vide();
    d.cours.push({id: 'c1', nom: 'Test', lieuId: '', jour: 1, debut: '18:30', duree: 75, capacite: 10, actif: true, pauseVacances: true});
    // Lundis du 14/12/2026 au 10/01/2027 : 14/12 oui, 21/12 et 28/12 vacances, 04/01 reprise oui → 2
    t.egal(C.genererSeances(d, '2026-12-14', '2027-01-10').length, 2, 'séances avec pause');
    t.egal(C.genererSeances(d, '2026-12-14', '2027-01-10').length, 0, 'pas de doublon au 2e passage');
    d.cours[0].pauseVacances = false; d.seances = [];
    t.egal(C.genererSeances(d, '2026-12-14', '2027-01-10').length, 4, 'séances sans pause');
    t.egal(C.genererSeances(d, '2027-01-10', '2026-12-14').length, 0, 'période à l’envers : rien');
    t.egal(C.genererSeances(d, '2026-01-01', '2030-01-01').length, 0, 'période démesurée refusée');
  }, {groupe: 'C. Cohérence'});

  Q.cas('Présences : essai gratuit et cours annulé', function (t) {
    var d = exemple(), s = d.seances.filter(function (x) { return !x.annulee; })[20];
    var avant = C.soldeSeances(d, 'a-01').solde;
    C.pointer(d, s.id, 'a-05', true);
    t.egal(s.essais.indexOf('a-05') >= 0 && s.presents.indexOf('a-05') < 0, true, 'personne à l’essai rangée à part');
    C.pointer(d, s.id, 'a-01', true); t.egal(C.soldeSeances(d, 'a-01').solde, avant - 1, 'présence décomptée');
    C.pointer(d, s.id, 'a-01', true); t.egal(C.soldeSeances(d, 'a-01').solde, avant - 1, 'double coche sans effet');
    s.annulee = true; t.egal(C.soldeSeances(d, 'a-01').solde, avant, 'cours annulé : rien de décompté');
  }, {groupe: 'C. Cohérence'});

  Q.cas('Liste d’attente des stages', function (t) {
    var d = C.vide(), st = {id: 's', titre: 'T', prix: 10, places: 2, depensesPrevues: [], inscrits: []};
    var a = C.inscrireStage(d, st, {nom: 'A'}), b = C.inscrireStage(d, st, {nom: 'B'}), c = C.inscrireStage(d, st, {nom: 'C'});
    t.egal([a.attente, b.attente, c.attente], [false, false, true], 'le 3e est en attente');
    var promu = C.desinscrireStage(d, st, a.id);
    t.egal(promu && promu.nom, 'C', 'le premier en attente prend la place');
    t.egal(C.budgetStage(d, st).attente, 0, 'plus personne en attente');
  }, {groupe: 'C. Cohérence'});

  Q.cas('Saisies impossibles refusées', function (t) {
    ['', 'abc', '-5', 'Infinity', '1e400', '999999999', NaN].forEach(function (v) { t.egal(C.montant(v), null, 'montant « ' + v + ' »'); });
    t.egal(C.montant('12,5'), 12.5, 'virgule décimale');
    t.egal(C.montant(' 1 200 '), 1200, 'espaces');
    var d = C.vide(), err = 0;
    try { C.ajouterPaiement(d, {montant: 'abc', mode: 'cheque'}); } catch (e) { err++; }
    try { C.ajouterPaiement(d, {montant: 10, mode: 'bitcoin'}); } catch (e) { err++; }
    try { C.ajouterDepense(d, {montant: -3}); } catch (e) { err++; }
    t.egal(err, 3, 'trois enregistrements impossibles refusés');
    t.egal(d.paiements.length + d.depenses.length, 0, 'rien enregistré');
    t.proche(C.prixIndividuel(C.TARIFS_DEFAUT, {tarif: 'adulte', duree: 'abc', lieu: 'domicile', km: 'Infinity'}), 40, 0, 'durée et km impossibles → prix de base');
  }, {groupe: 'C. Cohérence'});

  Q.cas('Ancienne sauvegarde relue sans perte', function (t) {
    // Sauvegarde minimale « d'avant » : il manque des listes et des tarifs
    var vieille = {adherents: [{id: 'x1', prenom: 'Ancien', nom: 'Format'}], cartes: [{id: 'k', adherentId: 'x1', type: 'carte10', nb: 10, prix: 100, date: '2026-09-02'}], seances: [{id: 's', coursId: 'c', date: '2026-09-07', presents: ['x1']}], asso: {nom: 'Asso', tarifs: {unite: 16}}};
    var d = C.migrer(JSON.parse(JSON.stringify(vieille)));
    t.egal(d.version, C.VERSION_DONNEES, 'version mise à jour');
    t.egal(d.adherents[0].prenom, 'Ancien', 'adhérent conservé'); t.egal(d.adherents[0].statut, 'actif', 'statut complété');
    t.egal(d.asso.tarifs.unite, 16, 'tarif personnalisé conservé'); t.egal(d.asso.tarifs.carte10, 100, 'tarif manquant complété');
    t.egal(C.soldeSeances(d, 'x1').solde, 9, 'solde recalculé');
    t.vrai(Array.isArray(d.stages) && Array.isArray(d.depenses) && d.postures.length > 10, 'listes manquantes ajoutées');
    var dd = C.migrer(JSON.parse(JSON.stringify(C.exemple('2026-12-09'))));
    t.egal(JSON.stringify(C.compta(dd, '2026-2027')), JSON.stringify(C.compta(C.exemple('2026-12-09'), '2026-2027')), 'exemple intact après migration');
  }, {groupe: 'C. Cohérence', etat: true});

  Q.cas('Alertes du jour sur l’exemple', function (t) {
    var al = C.alertes(exemple(), '2026-12-09'), types = {};
    al.forEach(function (a) { types[a.type] = (types[a.type] || 0) + 1; });
    t.egal(types.adhesion, 1, 'une adhésion à régler (Jeanne)');
    t.egal(types.essai, 1, 'un essai à relancer (Paul)');
    t.egal(types.cheques, 1, 'chèques à déposer');
    t.egal(types.impaye, 2, 'carte de Jeanne + accompagnement à encaisser');
    t.vrai(al.every(function (a) { return !/NaN|undefined/.test(a.texte); }), 'aucun texte cassé');
  }, {groupe: 'C. Cohérence'});


  /* ================================================================
     C bis. CAS LIMITES (ajoutés après le « test du test »)
     ================================================================ */
  Q.cas('Limites de saison (1er septembre et 31 août inclus)', function (t) {
    t.vrai(C.dansSaison('2026-09-01', '2026-2027'), '1er septembre inclus');
    t.vrai(C.dansSaison('2027-08-31', '2026-2027'), '31 août inclus');
    t.vrai(!C.dansSaison('2026-08-31', '2026-2027'), 'veille exclue');
    t.vrai(!C.dansSaison('2027-09-01', '2026-2027'), 'lendemain exclu');
    var d = C.vide();
    C.ajouterPaiement(d, {date: '2026-09-01', montant: 10, mode: 'especes', objet: 'don'});
    C.ajouterPaiement(d, {date: '2027-08-31', montant: 5, mode: 'especes', objet: 'don'});
    C.ajouterDepense(d, {date: '2027-08-31', montant: 7, categorie: 'salle'});
    var r = C.compta(d, '2026-2027');
    t.proche(r.totalRecettes, 15, 0, 'recettes aux bornes'); t.proche(r.depenses.salle, 7, 0, 'dépense du 31 août');
  }, {groupe: 'C. Cas limites'});

  Q.cas('Recherche par identifiant', function (t) {
    t.egal(C.parId([{id: 'a'}, {id: 'b'}], 'zz'), null, 'absent');
    t.egal(C.parId([{id: 'a'}, {id: 'b'}], 'b').id, 'b', 'dernier élément');
    t.egal(C.parId([], 'a'), null, 'liste vide');
  }, {groupe: 'C. Cas limites'});

  Q.cas('Préparation des séances : bornes incluses', function (t) {
    var d = C.vide();
    d.cours.push({id: 'c', nom: 'T', jour: 1, debut: '10:00', capacite: 5, actif: true, pauseVacances: false, debutPeriode: '2027-05-03', finPeriode: '2027-05-17'});
    t.egal(C.genererSeances(d, '2027-05-03', '2027-05-03').length, 1, 'un seul jour (lundi 03/05)');
    t.egal(C.genererSeances(d, '2027-04-26', '2027-05-24').length, 2, 'période du cours : 10/05 et 17/05 en plus');
    t.vrai(!!C.seanceDu(d, 'c', '2027-05-17'), 'dernier jour de période inclus');
    t.vrai(!C.seanceDu(d, 'c', '2027-04-26') && !C.seanceDu(d, 'c', '2027-05-24'), 'hors période exclus');
    var e = C.vide(); e.cours.push({id: 'c', jour: 1, debut: '10:00', actif: true});
    t.vrai(C.genererSeances(e, '2027-01-04', '2028-02-08').length > 0, '400 jours acceptés');
    t.egal(C.genererSeances(C.vide(), '2027-01-04', '2028-02-09').length, 0, '401 jours refusés');
    var f = C.vide(); f.cours.push({id: 'c', jour: 1, debut: '10:00', actif: true});
    t.egal(C.genererSeances(f, '2027-01-04', '2028-02-09').length, 0, '401 jours refusés même avec un cours');
  }, {groupe: 'C. Cas limites'});

  Q.cas('Pointage : places, cocher et décocher', function (t) {
    var d = C.vide();
    d.cours.push({id: 'c', jour: 1, debut: '10:00', capacite: 3, actif: true});
    d.adherents.push({id: 'a', statut: 'actif'}, {id: 'b', statut: 'actif'}, {id: 'e', statut: 'essai'});
    var s = C.genererSeances(d, '2027-05-03', '2027-05-03')[0];
    C.pointer(d, s.id, 'a', true); C.pointer(d, s.id, 'a', true);
    t.egal(s.presents.length, 1, 'double coche du 1er : une seule présence');
    C.pointer(d, s.id, 'b', true); C.pointer(d, s.id, 'e', true);
    t.egal(C.inscritsSeance(s), 3, 'présents + essai'); t.egal(C.placesRestantes(d, s), 0, 'complet');
    C.pointer(d, s.id, 'a', false);
    t.egal(s.presents, ['b'], 'décocher le 1er de la liste');
    t.egal(C.placesRestantes(d, s), 1, 'une place libérée');
  }, {groupe: 'C. Cas limites'});

  Q.cas('Stage : prix nul et coût par personne', function (t) {
    var d = C.vide();
    var st = {prix: 0, places: 0, depensesPrevues: [{montant: 120}], inscrits: [{id: '1'}, {id: '2'}, {id: '3'}]};
    var b = C.budgetStage(d, st);
    t.vrai(b.seuil === null, 'atelier gratuit : pas de seuil (obtenu ' + b.seuil + ')');
    t.proche(b.coutParPersonne, 40, 0, '120 € / 3 inscrits');
    t.egal(b.placesRestantes, null, 'places illimitées');
  }, {groupe: 'C. Cas limites'});

  Q.cas('Comptabilité par catégorie de dépense', function (t) {
    var r = C.compta(exemple(), '2026-2027');
    t.proche(r.depenses.salle, 90, 0, 'salles'); t.proche(r.depenses.assurance, 145, 0, 'assurance'); t.proche(r.depenses.materiel, 48.5, 0, 'matériel');
    t.proche(r.parMois['2026-10'].depenses, 138.5, 0, 'dépenses d’octobre');
  }, {groupe: 'C. Cas limites'});

  Q.cas('Séances payées d’avance (valeur)', function (t) {
    // Claire 3 × 10 + Marc 1 × 12 + Odile 5 × 10 + Jeanne 3 × 12 = 128 €, 12 séances
    var x = C.seancesDues(exemple());
    t.egal(x.seances, 12, 'séances'); t.proche(x.valeur, 128, 0, 'valeur');
    var d = C.vide(); d.adherents.push({id: 'z', statut: 'actif'});
    C.vendreCarte(d, 'z', 'carte5', {date: '2026-09-01'}); C.vendreCarte(d, 'z', 'carte10', {date: '2026-10-01'});
    t.proche(C.seancesDues(d).valeur, 150, 0, '15 séances au prix de la dernière carte (10 €)');
  }, {groupe: 'C. Cas limites'});


  Q.cas('Statistiques de fréquentation (comptées à la main)', function (t) {
    var ex = exemple(); C.genererSeances(ex, '2026-12-10', '2027-01-31');
    var st = C.stats(ex, '2026-2027', '2026-12-09');
    // Les séances préparées à l’avance (après le 09/12) ne comptent pas.
    // Lundis du 07/09 au 07/12 hors Toussaint : 12 séances ; présences 7 (Claire) + 2 (Jeanne) + 1 essai (Paul) = 10
    var l = st.parCours['c-lun'];
    t.egal(l.seances, 12, 'séances du lundi'); t.egal(l.presences, 10, 'présences du lundi');
    t.proche(l.moyenne, 0.8, 0, 'moyenne 10 / 12 arrondie'); t.egal(l.remplissage, 6, 'remplissage 10 / (12 × 14)');
    // Jeudis : 11 séances dont 1 annulée → 10 ; Odile 5 présences → 0,5 ; 5 / 120 = 4 %
    var j = st.parCours['c-jeu'];
    t.egal(j.seances, 10, 'séances du jeudi'); t.proche(j.moyenne, 0.5, 0, 'moyenne du jeudi'); t.egal(j.remplissage, 4, 'remplissage du jeudi');
    var parMois = 0; Object.keys(st.parMois).forEach(function (k) { parMois += st.parMois[k]; });
    var tot = 0; Object.keys(st.parCours).forEach(function (k) { tot += st.parCours[k].presences; });
    t.egal(parMois, tot, 'présences par mois = présences par cours'); t.egal(tot, 24, 'lundi 10 + mardi 9 (Marc 4, Léa 5) + jeudi 5');
    t.egal(st.essais, 1, 'une séance d’essai'); t.egal(st.conversion, 0, 'pas encore d’adhésion après l’essai');
    t.egal(st.adherents, 4, 'adhérents à jour');
    var d = exemple(); d.adherents.push({id: 'e2', prenom: 'E', statut: 'actif', dateEssai: '2026-10-05'}); C.enregistrerAdhesion(d, 'e2', {date: '2026-10-06'});
    t.egal(C.stats(d, '2026-2027', '2026-12-09').conversion, 50, '1 essai sur 2 a adhéré');
  }, {groupe: 'C. Cas limites'});

  Q.cas('Alertes : seuils de date', function (t) {
    var d = C.vide();
    d.adherents.push({id: 'a', prenom: 'A', statut: 'actif'}, {id: 'e', prenom: 'E', statut: 'essai', dateEssai: '2026-11-01'});
    var types = function (auj) { return C.alertes(d, auj).map(function (x) { return x.type; }); };
    t.vrai(types('2026-09-01').indexOf('adhesion') >= 0, 'adhésion rappelée dès le 1er septembre');
    t.vrai(types('2027-07-15').indexOf('adhesion') < 0, 'pas de rappel en juillet');
    t.vrai(types('2026-11-15').indexOf('essai') >= 0, 'essai relancé à 14 jours pile');
    t.vrai(types('2026-11-14').indexOf('essai') < 0, 'pas avant 14 jours');
    d.stages.push({id: 's', titre: 'S', debut: '2026-11-20', prix: 10, depensesPrevues: [{montant: 50}], inscrits: []});
    t.vrai(types('2026-11-20').indexOf('stage') >= 0, 'stage du jour pas assez rempli');
    C.ajouterPaiement(d, {date: '2026-11-01', montant: 12.5, mode: 'cheque'}); C.ajouterPaiement(d, {date: '2026-11-02', montant: 7.5, mode: 'cheque'});
    var ch = C.alertes(d, '2026-11-20').filter(function (x) { return x.type === 'cheques'; })[0];
    t.vrai(ch && /\(20,00/.test(ch.texte), 'total des chèques dans l’alerte : ' + (ch && ch.texte));
  }, {groupe: 'C. Cas limites'});


  /* ================================================================
     1.1.0 — FLYERS, DISTRIBUTION, BIBLIOTHÈQUE
     ================================================================ */
  Q.cas('Formats d’impression (valeurs normalisées)', function (t) {
    // ISO 216 : A4 210 × 297, A5 148 × 210, A6 105 × 148 mm
    t.egal([C.FORMATS.A4.l, C.FORMATS.A4.h], [210, 297], 'A4'); t.egal([C.FORMATS.A5.l, C.FORMATS.A5.h], [148, 210], 'A5'); t.egal([C.FORMATS.A6.l, C.FORMATS.A6.h], [105, 148], 'A6');
    // 300 points par pouce : 148 mm / 25,4 × 300 = 1748 ; 210 → 2480 ; A4 → 2480 × 3508
    t.egal(C.pixelsExport('A5'), {l: 1748, h: 2480}, 'A5 à 300 ppp'); t.egal(C.pixelsExport('A4'), {l: 2480, h: 3508}, 'A4 à 300 ppp');
    // Fond perdu 3 mm de chaque côté : 154 × 216 mm → 1819 × 2551
    t.egal(C.FOND_PERDU, 3, 'fond perdu'); t.egal(C.pixelsExport('A5', 300, true), {l: 1819, h: 2551}, 'A5 avec fond perdu');
    t.egal(C.pixelsExport('carre'), {l: 1080, h: 1080}, 'carré réseaux sociaux'); t.egal(C.pixelsExport('inconnu'), null, 'format inconnu');
  }, {groupe: 'A. Références'});

  Q.cas('Planches A4 à découper : tout tient dans la feuille', function (t) {
    ['A5', 'A6'].forEach(function (f) {
      var p = C.planche(f), F = C.FORMATS[f];
      t.egal(p.cases.length, f === 'A5' ? 2 : 4, 'nombre par feuille ' + f);
      p.cases.forEach(function (c, i) {
        t.vrai(c.x >= 5.99 && c.y >= 5.99 && c.x + c.l <= p.page.l - 5.99 && c.y + c.h <= p.page.h - 5.99, f + ' case ' + i + ' dans les marges de 6 mm');
        t.proche(c.l / c.h, F.l / F.h, 1e-9, f + ' proportions gardées');
      });
      for (var i = 0; i < p.cases.length; i++) for (var j = i + 1; j < p.cases.length; j++) {
        var a = p.cases[i], b = p.cases[j];
        t.vrai(a.x + a.l <= b.x || b.x + b.l <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, f + ' cases ' + i + '/' + j + ' sans chevauchement');
      }
    });
    t.egal(C.planche('A4'), null, 'A4 : pas de planche'); t.egal(C.planche('carre'), null, 'réseaux : pas de planche');
    t.proche(C.planche('A5', 0).echelle, 1, 0.01, 'sans marge, A5 presque à 100 %');
    // A5 sur A4 paysage, marges 6 mm : (148,5 − 12) / 148 = 0,9223 (la hauteur laisse plus de place : 198 / 210 = 0,943)
    t.proche(C.planche('A5').echelle, 0.9223, 0.0001, 'réduction A5'); t.proche(C.planche('A6').echelle, 0.8857, 0.0001, 'réduction A6 : (105 − 12) / 105');
  }, {groupe: 'C. Cohérence'});

  Q.cas('Flyers : textes automatiques et modèle « stage »', function (t) {
    var d = exemple();
    t.egal(C.texteAuto(d, 'planning').split('\n').length, 3, 'trois cours au planning');
    t.vrai(/^Lundi 18h30/.test(C.texteAuto(d, 'planning')), 'planning trié et lisible');
    var d2 = C.vide(); d2.cours.push({id: 'a', jour: 4, debut: '18:00', actif: true}, {id: 'b', jour: 1, debut: '19:00', actif: true}, {id: 'c', jour: 1, debut: '09:30', actif: true}, {id: 'z', jour: 2, debut: '10:00', actif: false});
    t.egal(C.texteAuto(d2, 'planning').split('\n').map(function (l) { return l.split(' ·')[0]; }), ['Lundi 09h30', 'Lundi 19h00', 'Jeudi 18h00'], 'tri par jour puis heure, cours arrêtés exclus');
    t.vrai(/Séance 15,00\s€/.test(C.texteAuto(d, 'tarifs')) && /10 séances 100,00\s€/.test(C.texteAuto(d, 'tarifs')), 'tarifs du site');
    t.vrai(C.texteAuto(d, 'contact').indexOf('yoga-therapie-04.fr') >= 0 && C.texteAuto(d, 'contact').indexOf('https') < 0, 'site sans « https »');
    t.egal(C.periodeTexte('2027-03-20', '2027-03-21'), 'Samedi 20 mars et dimanche 21 mars 2027', 'week-end');
    t.egal(C.periodeTexte('2027-05-01'), 'Samedi 1er mai 2027', 'un jour, « 1er »');
    t.egal(C.periodeTexte('2026-12-31', '2027-01-01'), 'Jeudi 31 décembre 2026 et vendredi 1er janvier 2027', 'à cheval sur deux années');
    var f = C.nouveauFlyer(d, 'stage', {stageId: 'stg-1', format: 'A5'}), txt = f.recto.blocs.map(function (b) { return b.texte; }).join('|');
    t.egal(f.titre, 'Stage de printemps — respiration et détente', 'titre du flyer');
    t.vrai(txt.indexOf('Gîte de Chaloux') >= 0 && /90,00\s€/.test(txt) && /acompte 30,00\s€/.test(txt) && txt.indexOf('12 places') >= 0, 'lieu, prix, acompte, places');
    t.vrai(!!f.verso, 'verso ajouté pour un A5');
    t.vrai(!C.nouveauFlyer(d, 'decouverte', {format: 'carre'}).verso, 'pas de verso pour un format réseaux sociaux');
    var ok = true;
    Object.keys(C.MODELES_FLYER).forEach(function (m) { var x = C.nouveauFlyer(d, m, {}); [x.recto, x.verso].forEach(function (fa) { if (fa) fa.blocs.forEach(function (b) { if (!(b.w > 0 && b.h > 0 && b.x >= 0 && b.y >= 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001)) ok = false; }); }); });
    t.vrai(ok, 'tous les blocs des modèles tiennent dans la page');
  }, {groupe: 'C. Cohérence'});

  Q.cas('Distribution des flyers et origine des adhérents', function (t) {
    var d = exemple(), s = C.statsDistribution(d);
    // 20 (Noyers) + 40 (Sisteron) + 15 (Séderon) = 75 ; flyer « découverte » : 60
    t.egal(s.total, 75, 'flyers déposés'); t.egal(s.parFlyer['fly-2'], 60, 'flyer découverte'); t.egal(s.parVillage.Sisteron, 40, 'Sisteron');
    t.egal(C.depotsARepasser(d, '2026-12-09').length, 1, 'un dépôt à repasser (01/12)');
    t.egal(C.depotsARepasser(d, '2027-01-05').length, 2, 'le jour J compte');
    t.vrai(C.alertes(d, '2026-12-09').some(function (a) { return a.type === 'depot'; }), 'rappel au tableau de bord');
    var o = C.origines(d);
    t.egal(o.total, 4, 'origines renseignées'); t.egal(o.parOrigine.flyer, 2, 'venus par un flyer'); t.egal(o.parFlyer['fly-2'], 2, 'grâce au flyer découverte');
    var err = 0; ['abc', -3, 2.5, '1e9'].forEach(function (n) { try { C.ajouterDepot(d, {nombre: n}); } catch (e) { err++; } });
    t.egal(err, 4, 'nombres de flyers impossibles refusés');
  }, {groupe: 'C. Cohérence'});

  Q.cas('Sauvegarde 1.0.0 relue par la 1.1.0', function (t) {
    var v1 = JSON.parse(JSON.stringify(C.exemple('2026-12-09')));
    ['flyers', 'depots', 'documents', 'fiches'].forEach(function (k) { delete v1[k]; }); v1.version = 1;
    var d = C.migrer(v1);
    t.egal(d.version, C.VERSION_DONNEES, 'version à jour'); t.vrai(Array.isArray(d.flyers) && Array.isArray(d.depots) && Array.isArray(d.documents) && Array.isArray(d.fiches), 'nouvelles listes créées');
    t.proche(C.compta(d, '2026-2027').totalRecettes, 430, 0, 'comptes intacts'); t.egal(d.adherents.length, 6, 'adhérents intacts');
  }, {groupe: 'C. Cohérence', etat: true});

  Q.cas('Fiches de la bibliothèque complètes', function (t) {
    var F = (typeof window !== 'undefined' ? window : globalThis).CDS_FICHES || [], CAT = (typeof window !== 'undefined' ? window : globalThis).CDS_CATEGORIES_FICHES || {};
    t.vrai(F.length >= 30, F.length + ' fiches');
    var ids = {};
    F.forEach(function (f) {
      t.vrai(!ids[f.id], 'identifiant unique ' + f.id); ids[f.id] = 1;
      t.vrai(!!CAT[f.cat], 'catégorie connue pour ' + f.id);
      t.vrai(f.titre && f.intro && f.sections && f.sections.length && f.sections.every(function (s) { return s.t && s.l && s.l.length; }), 'contenu complet ' + f.id);
    });
    ['yoga', 'respiration', 'relaxation', 'tradition'].forEach(function (c) { t.vrai(F.some(function (f) { return f.cat === c; }), 'au moins une fiche ' + c); });
    t.egal(Object.keys(CAT).join(','), 'yoga,respiration,relaxation,tradition', '1.9 : seulement des catégories de yoga');
  }, {groupe: 'C. Cohérence'});

  /* ================================================================
     1.2 — Éditeur enrichi, Studio PDF, Publier
     ================================================================ */
  var G = typeof window !== 'undefined' ? window : globalThis;
  Q.cas('Texte enrichi : gras, italique, taille, couleur (balises)', function (t) {
    var p = C.texteRiche('Bonjour **toi** [+]grand[/]\n*doux* [#c0ffee]vert[/]');
    t.egal(p.length, 2, 'deux paragraphes');
    t.egal(p[0].map(function (m) { return m.t; }).join('|'), 'Bonjour |toi| |grand', 'morceaux du 1er paragraphe');
    t.vrai(p[0][1].gras && !p[0][0].gras, 'seul « toi » est en gras');
    t.proche(p[0][3].echelle, 1.3, 1e-9, '[+] agrandit de 30 %');
    t.vrai(p[1][0].italique, '*doux* en italique'); t.egal(p[1][2].couleur, '#c0ffee', 'couleur');
    t.egal(C.texteBrut('**a** [#123456]b[/] [-]c[/]'), 'a b c', 'texte sans balises');
    t.proche(C.texteRiche('[-]x[/]')[0][0].echelle, 0.77, 1e-9, '[-] réduit');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Instagram : rapport largeur/hauteur ramené entre 4:5 et 1,91:1', function (t) {
    var P = G.PUB; t.vrai(!!P, 'module de publication chargé');
    /* calculé à la main : 1000×2000 → largeur 2000 × 0,8 = 1600, bande de (1600−1000)/2 = 300 de chaque côté */
    var a = P.formatInstagram(1000, 2000); t.egal(a.l, 1600, 'largeur'); t.egal(a.h, 2000, 'hauteur'); t.egal(a.x, 300, 'décalage');
    /* 3000×1000 → hauteur 3000 / 1,91 = 1570,7 → 1571, décalage (1571−1000)/2 = 285,5 → 286 */
    var b = P.formatInstagram(3000, 1000); t.egal(b.h, 1571, 'hauteur'); t.egal(b.y, 286, 'décalage');
    var c = P.formatInstagram(1080, 1350); t.egal(c.l + 'x' + c.h + '+' + c.x + '+' + c.y, '1080x1350+0+0', '4:5 inchangé');
    /* double calcul : le rapport final est toujours dans les limites */
    [[500, 3000], [4000, 500], [1200, 1200], [1, 1]].forEach(function (d) { var f = P.formatInstagram(d[0], d[1]), r = f.l / f.h; t.vrai(r >= 0.799 && r <= 1.911 && f.l >= d[0] && f.h >= d[1], d.join('×') + ' → ' + f.l + '×' + f.h); });
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Publication : versions par réseau et contrôles', function (t) {
    var P = G.PUB;
    var v = P.versions({titre: 'T', texte: 'Bonjour **à tous**', hashtags: '', lien: ''}, {nom: 'Un chemin vers Soi', site: 'https://yoga-therapie-04.fr/'});
    t.egal(v.site.html, '<p>Bonjour <strong>à tous</strong></p>\n<p><em>— Un chemin vers Soi</em></p>', 'article du site en HTML');
    t.egal(v.facebook.texte, 'T\n\nBonjour à tous\n\n👉 yoga-therapie-04.fr\n\n— Un chemin vers Soi', 'texte Facebook');
    t.egal(P.compterHashtags(v.instagram.texte), 10, 'hashtags de base sur Instagram');
    t.vrai(v.instagram.texte.length <= P.MAX_INSTAGRAM, 'légende dans la limite');
    var long = P.versions({titre: 'Titre', texte: new Array(800).join('mot '), hashtags: '#a #b'}, {});
    t.vrai(long.instagram.texte.length <= 2200, 'texte très long coupé pour Instagram (' + long.instagram.texte.length + ')');
    t.egal(P.compterHashtags('a #b #c d#e'), 2, 'un # collé à un mot n’est pas un hashtag');
    t.egal(P.hashtags('yoga #Zen, #zen').slice(0, 2).join(' '), '#yoga #Zen', 'hashtags saisis, sans doublon');
    t.egal(P.verifier('instagram', {texte: 'x'}, {images: 0})[0], 'Instagram demande au moins une photo.', 'Instagram sans photo');
    t.egal(P.verifier('instagram', {texte: 'x'}, {images: 11}).length, 1, '11 photos refusées');
    var m = 1e12;
    t.egal(P.verifier('facebook', {texte: 'x'}, {maintenant: m, quand: m + 5 * 60000}).length, 1, 'programmé dans 5 min : trop tôt');
    t.egal(P.verifier('facebook', {texte: 'x'}, {maintenant: m, quand: m + 3600000}).length, 0, 'programmé dans 1 h : accepté');
    t.egal(P.verifier('facebook', {texte: 'x'}, {maintenant: m, quand: m + 31 * 86400000}).length, 1, 'programmé dans 31 jours : refusé');
    t.egal(P.verifier('site', {titre: '', html: ''}, {}).length, 2, 'article vide');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Publication : requêtes WordPress et Meta', function (t) {
    var P = G.PUB;
    t.egal(P.authWP({utilisateur: 'sarah', motDePasse: 'abcd efgh'}), 'Basic c2FyYWg6YWJjZGVmZ2g=', 'identification (espaces du mot de passe retirés)');
    t.egal(P.urlSite('yoga-therapie-04.fr/'), 'https://yoga-therapie-04.fr', 'adresse du site');
    var a = P.requeteWPArticle({site: 'https://x.fr', utilisateur: 'u', motDePasse: 'p'}, {titre: 'T', html: 'h', quand: new Date(2027, 2, 20, 9, 5).getTime(), categories: [4], mediaId: 7});
    var c = JSON.parse(a.corps);
    t.egal(a.url, 'https://x.fr/wp-json/wp/v2/posts', 'adresse de l’article'); t.egal(c.status, 'future', 'programmé');
    t.egal(c.date, '2027-03-20T09:05:00', 'date locale'); t.egal(c.featured_media, 7, 'image à la une'); t.egal(c.categories[0], 4, 'catégorie');
    var f = P.requeteFBPost('123', 'J', {message: 'm', photos: ['9'], quand: 1800000000000});
    t.egal(f.url, 'https://graph.facebook.com/' + P.VERSION_GRAPH + '/123/feed', 'adresse Facebook');
    t.egal(f.corps, 'message=m&access_token=J&attached_media%5B0%5D=%7B%22media_fbid%22%3A%229%22%7D&published=false&scheduled_publish_time=1800000000', 'contenu Facebook (heure en secondes)');
    t.egal(P.requeteFBPhoto('1', 'J', {cachee: true}).corps, 'access_token=J&published=false', 'photo cachée pour un post à plusieurs photos');
    t.egal(P.requeteIGCarrousel('5', 'J', ['a', 'b'], 'L').corps, 'media_type=CAROUSEL&children=a%2Cb&caption=L&access_token=J', 'carrousel Instagram');
    t.vrai(/Reconnectez|reconnectez/.test(P.erreurLisible(400, JSON.stringify({error: {code: 190, message: 'expired'}}))), 'jeton expiré expliqué');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Publication : état global et file d’attente Instagram', function (t) {
    var P = G.PUB;
    t.egal(P.etatGlobal({reseaux: {site: true, facebook: true}, rapport: {site: {etat: 'ok'}, facebook: {etat: 'ok'}}}), 'envoyee', 'tout publié');
    t.egal(P.etatGlobal({reseaux: {site: true, facebook: true}, rapport: {site: {etat: 'ok'}, facebook: {etat: 'erreur'}}}), 'partielle', 'en partie');
    t.egal(P.etatGlobal({reseaux: {site: true}, rapport: {site: {etat: 'erreur'}}}), 'erreur', 'erreur');
    t.egal(P.etatGlobal({reseaux: {instagram: true, site: true}, rapport: {site: {etat: 'programme'}, instagram: {etat: 'attente'}}}), 'programmee', 'programmée');
    t.egal(P.etatGlobal({reseaux: {}, rapport: {}}), 'brouillon', 'aucun réseau');
    var l = [{id: 1, quand: 100, reseaux: {instagram: true}, rapport: {instagram: {etat: 'attente'}}}, {id: 2, quand: 500, reseaux: {instagram: true}, rapport: {instagram: {etat: 'attente'}}},
      {id: 3, quand: 100, reseaux: {instagram: true}, rapport: {instagram: {etat: 'ok'}}}, {id: 4, quand: 100, reseaux: {facebook: true}, rapport: {}}];
    t.egal(P.aEnvoyer(l, 200).map(function (p) { return p.id; }).join(','), '1', 'seule la publication dont l’heure est venue part');
  }, {groupe: 'C. Cohérence'});
  Q.cas('Stage : reste à encaisser (calcul à la main)', function (t) {
    var d = C.exemple(), st = d.stages[0];
    /* 3 inscrits × 90 € = 270 € prévus ; 30 € d'acompte déjà reçus → 240 € à encaisser */
    var b = C.budgetStage(d, st);
    t.egal(b.recettesPrevues, 270, 'recettes prévues'); t.egal(b.encaisse, 30, 'déjà encaissé'); t.egal(b.resteAEncaisser, 240, 'reste à encaisser');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Planche A6 : 4 par feuille, réduction pour les marges', function (t) {
    /* A6 105 × 148 mm sur A4 portrait 2 × 2 : case 105 × 148,5 ; marge 6 mm → min(93/105, 136,5/148) = 0,885714 */
    var p = C.planche('A6'); t.proche(p.echelle, 93 / 105, 1e-9, 'échelle'); t.egal(p.cases.length, 4, '4 cases');
    t.proche(p.cases[3].x, 105 + (105 - 105 * 93 / 105) / 2, 1e-9, 'case en bas à droite centrée');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Statistiques : la séance du jour compte', function (t) {
    var d = C.exemple(), s = d.seances.filter(function (x) { return !x.annulee; })[3], sa = C.saison(s.date);
    var tot = function (r) { return Object.keys(r.parCours).reduce(function (m, k) { return m + r.parCours[k].seances; }, 0); };
    var memeJour = d.seances.filter(function (x) { return !x.annulee && x.date === s.date; }).length;
    t.egal(tot(C.stats(d, sa, s.date)) - tot(C.stats(d, sa, C.ajouterJours(s.date, -1))), memeJour, 'séances du ' + s.date + ' comptées le jour même');
  }, {groupe: 'C. Cohérence'});
  Q.cas('ISBN : clé de contrôle (calcul à la main)', function (t) {
    var v = G.CDS_ISBN_VALIDE; t.vrai(typeof v === 'function', 'contrôle chargé');
    /* 9782290017388 : 9+7×3+8+2×3+2+9×3+0+0×3+1+7×3+3+8×3+8 = 9+21+8+6+2+27+0+0+1+21+3+24+8 = 130 → multiple de 10 */
    t.vrai(v('978-2-290-01738-8'), 'ISBN-13 juste (avec tirets)'); t.vrai(!v('9782290017389'), 'dernier chiffre faux refusé');
    /* ISBN-10 2290017388 : 2×10+2×9+9×8+0×7+0×6+1×5+7×4+3×3+8×2+8×1 = 20+18+72+0+0+5+28+9+16+8 = 176 = 16×11 */
    t.vrai(v('2290017388'), 'ISBN-10 juste'); t.vrai(!v('2290017381'), 'ISBN-10 faux refusé'); t.vrai(!v('12345'), 'trop court refusé');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Bibliothèque : livres et ressources', function (t) {
    var L = G.CDS_LIVRES || [], R = G.CDS_RESSOURCES || [], CL = G.CDS_CATEGORIES_LIVRES || {}, CR = G.CDS_CATEGORIES_RESSOURCES || {};
    t.vrai(L.length >= 20, L.length + ' livres'); t.vrai(R.length >= 7, R.length + ' ressources');
    var ids = {};
    L.forEach(function (l) {
      t.vrai(!ids[l.id], 'identifiant unique ' + l.id); ids[l.id] = 1;
      t.vrai(!!CL[l.cat] && !!l.titre && !!l.auteur && (l.resume || '').length > 30, 'notice complète ' + l.id);
      if (l.gratuit) t.vrai(/^https:\/\//.test(l.lire || ''), 'lien de lecture ' + l.id);
      else t.vrai(G.CDS_ISBN_VALIDE(l.isbn), 'ISBN valide ' + l.id);
      var li = G.CDS_LIENS_LIVRE(l);
      if (l.isbn) t.egal(li.fiche, 'https://openlibrary.org/isbn/' + l.isbn, 'lien Open Library ' + l.id);
    });
    R.forEach(function (r) { t.vrai(!!CR[r.cat] && /^https:\/\//.test(r.url) && !!r.source, 'ressource ' + r.id); });
    t.egal(Object.keys(CL).join(','), 'yoga,respiration,meditation,textes', '1.9 : livres de yoga seulement');
    t.egal(Object.keys(CR).join(','), 'yoga,textes', '1.9 : ressources de yoga seulement');
  }, {groupe: 'C. Cohérence'});
  Q.cas('Pictogrammes des fiches', function (t) {
    var P = G.PICTOS; t.vrai(!!P, 'module chargé');
    t.egal(P.verifier().join(' ; '), '', 'tous les dessins restent dans leur cadre');
    var F = G.CDS_FICHES || [], sans = F.filter(function (f) { return !(f.poses && f.poses.length); });
    t.egal(sans.length, 0, 'chaque fiche a au moins un dessin');
    F.forEach(function (f) { (f.poses || []).forEach(function (k) { t.vrai(!!P.liste[k], f.id + ' : dessin « ' + k + ' » connu'); }); });
    t.vrai(/<svg[^>]+viewBox="0 0 100 100"/.test(P.svg('arbre', 40)), 'dessin SVG pour l’écran');
    /* PDF : on compte les traits (arbre : 5 traits de 2, 3, 3, 3 et 3 points → 1+2+2+2+2 = 9 segments, + la ligne de sol = 10) */
    var n = 0, faux = {setDrawColor: function () {}, setFillColor: function () {}, setLineCap: function () {}, setLineJoin: function () {}, setLineWidth: function () {}, circle: function () {}, line: function () { n++; }};
    P.pdf(faux, 'arbre', 0, 0, 20); t.egal(n, 10, 'traits du PDF');
  }, {groupe: 'C. Cohérence'});
  Q.cas('Studio PDF : modèles de documents', function (t) {
    var d = C.exemple(), st = d.stages[0];
    t.egal(Object.keys(C.MODELES_DOC).length, 11, '11 modèles (dont fiche d’entrée et satisfaction)');
    Object.keys(C.MODELES_DOC).forEach(function (m) {
      var o = C.nouveauDocument(d, m, {stageId: st.id});
      t.vrai(o.pages.length >= 1 && o.pages.every(function (p) { return Array.isArray(p.blocs); }), m + ' : pages');
      t.vrai(o.pages.every(function (p) { return p.blocs.every(function (b) { return b.x > -0.6 && b.x < 1.3 && b.w > 0 && b.h > 0 && b.y > -0.6 && b.y < 1.3; }); }), m + ' : blocs dans la page');
      var noms = C.champsDocument(o).map(function (b) { return b.nom; });
      t.egal(noms.length, noms.filter(function (n, i) { return noms.indexOf(n) === i; }).length, m + ' : noms de champs uniques');
    });
    var b = C.nouveauDocument(d, 'bulletin', {});
    t.egal(b.pages.length, 2, 'bulletin : 2 pages'); t.vrai(C.champsDocument(b).length >= 10, 'bulletin : champs à remplir');
    t.vrai(C.nouveauDocument(d, 'programme', {stageId: st.id}).titre.indexOf(st.titre) >= 0, 'programme : titre du stage');
    t.egal(C.nouveauDocument(d, 'cadeau', {}).format, 'A5', 'bon cadeau en A5');
  }, {groupe: 'C. Cohérence'});

  /* ================================================================
     1.4 : réservations, imports, satisfaction, séances composées
     ================================================================ */
  function jeu14() {
    var d = C.vide(); d.lieux.push({id: 'l1', nom: 'Salle'});
    d.cours.push({id: 'c1', nom: 'Yoga', jour: 2, debut: '18:30', duree: 75, capacite: 2, lieuId: 'l1'});
    ['a1', 'a2', 'a3'].forEach(function (id, i) { d.adherents.push({id: id, nom: 'Nom' + i, prenom: 'Pre' + i, statut: 'actif', mail: id + '@x.fr'}); });
    d.seances.push({id: 's1', coursId: 'c1', date: '2026-12-15', annulee: false, presents: [], essais: [], reserves: [], attente: [], desistements: []});
    d.cartes.push({id: 'k1', adherentId: 'a1', type: 'carte5', nb: 5, date: '2026-12-01', prix: 60});
    return d;
  }
  Q.cas('Réservations, liste d’attente et désistement tardif (à la main)', function (t) {
    var d = jeu14(), s = d.seances[0], debut = C.debutSeance(d, s);
    /* 15/12/2026 18:30 heure locale */
    var attendu = new Date(2026, 11, 15, 18, 30).getTime(); t.egal(debut, attendu, 'début du cours = jour + heure');
    t.egal(C.reserver(d, 's1', 'a1').etat, 'reserve', '1re place'); t.egal(C.reserver(d, 's1', 'a2').etat, 'reserve', '2e place (capacité 2)');
    var r = C.reserver(d, 's1', 'a3'); t.egal(r.etat, 'attente', 'cours complet → attente'); t.egal(r.rang, 1, 'rang 1');
    /* désistement 10 h avant, délai 24 h → tardif, décompté, la 1re en attente monte */
    r = C.desister(d, 's1', 'a1', debut - 10 * 3600000);
    t.vrai(r.tardif && r.decompte, 'tardif et décompté'); t.egal(r.heuresAvant, 10, '10 h avant'); t.egal(r.suivant, 'a3', 'la personne en attente récupère la place');
    t.egal(s.reserves.join(','), 'a2,a3', 'réservations après promotion'); t.egal(s.attente.length, 0, 'liste d’attente vide');
    /* carte de 5, 0 présence + 1 tardif décompté → 4 */
    var so = C.soldeSeances(d, 'a1'); t.egal(so.consommees, 1, '1 séance consommée'); t.egal(so.solde, 4, 'solde 5 − 1 = 4');
    C.pardonnerDesistement(d, 's1', 'a1'); t.egal(C.soldeSeances(d, 'a1').solde, 5, 'pardon : solde revient à 5');
    t.vrai(!C.desister(d, 's1', 'a2', debut - 48 * 3600000).tardif, '48 h avant : pas tardif');
    d.asso.annulation = {delaiHeures: 24, decompte: false};
    C.reserver(d, 's1', 'a1'); r = C.desister(d, 's1', 'a1', debut - 3600000); t.vrai(r.tardif && !r.decompte, 'règle « ne pas décompter » respectée');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Lecture des fichiers CSV (HelloAsso, banque)', function (t) {
    t.egal(C.lireMontant('1 234,50 €'), 1234.5, '« 1 234,50 € »'); t.egal(C.lireMontant('-15.00'), -15, '« -15.00 »'); t.egal(C.lireMontant('1,234.50'), 1234.5, 'format anglais');
    t.egal(C.lireMontant('abc'), null, 'illisible → rien');
    t.egal(C.lireDate('05/03/2026'), '2026-03-05', 'date française'); t.egal(C.lireDate('5/3/26'), '2026-03-05', 'date courte'); t.egal(C.lireDate('2026-03-05T10:00'), '2026-03-05', 'date ISO');
    var csv = C.lireCSV('﻿Nom;Prénom;"Adresse email";Montant;Date;Statut\n"Dupont; Anne";Anne;a@x.fr;"20,00 €";12/09/2026;Validé\n');
    t.egal(csv.entetes.length, 6, '6 colonnes (séparateur ;)'); t.egal(csv.lignes[0][0], 'Dupont; Anne', 'guillemets respectés');
    var m = C.devinerColonnes(csv.entetes); t.egal(m.nom, 0, 'colonne nom'); t.egal(m.prenom, 1, 'colonne prénom'); t.egal(m.email, 2, 'colonne e-mail'); t.egal(m.montant, 3, 'colonne montant');
    t.egal(C.lireCSV('a,b\n1,2\n').entetes.length, 2, 'séparateur virgule');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Import HelloAsso sans doublon', function (t) {
    var d = jeu14(), csv = C.lireCSV('Nom;Prénom;Email;Montant;Date;Statut;Référence\nNom0;Pre0;autre@x.fr;"25,00";12/09/2026;Validé;H1\nMartin;Luc;l@x.fr;25;13/09/2026;Remboursé;H2\nNeuf;Paul;p@x.fr;25;14/09/2026;Validé;H3\n');
    var carte = C.devinerColonnes(csv.entetes), r = C.importerHelloAsso(d, csv, carte, {objet: 'adhesion', saison: '2026-2027'});
    t.egal(r.paiements, 2, '2 paiements'); t.egal(r.ignores, 1, 'remboursé ignoré'); t.egal(r.adherentsTrouves, 1, 'Nom0 Pre0 reconnu par son nom'); t.egal(r.adherentsCrees, 1, 'Paul Neuf créé');
    t.vrai(C.adhesionAJour(d, 'a1', '2026-2027'), 'adhésion enregistrée'); t.egal(d.paiements.filter(function (p) { return p.mode === 'enligne'; }).length, 2, 'mode « en ligne »');
    r = C.importerHelloAsso(d, csv, carte, {objet: 'adhesion', saison: '2026-2027'}); t.egal(r.paiements, 0, '2e import : rien de nouveau'); t.egal(r.doublons, 2, '2 doublons reconnus');
  }, {groupe: 'C. Cohérence'});
  Q.cas('Rapprochement bancaire (à la main)', function (t) {
    var d = jeu14(); d.remises.push({id: 'rm1', date: '2026-12-18', paiementIds: ['x', 'y'], total: 120});
    C.ajouterPaiement(d, {date: '2026-12-19', montant: 45, mode: 'virement', objet: 'individuel', adherentId: 'a2', libelle: 'Séance'});
    var ops = C.operationsBanque(C.lireCSV('Date;Libellé;Crédit;Débit\n20/12/2026;REMISE CHQ;120,00;\n21/12/2026;VIR MME;45,00;\n22/12/2026;FRAIS;;3,00\n23/12/2026;INCONNU;7,00;\n'), {date: 0, libelle: 1, credit: 2, debit: 3});
    t.egal(ops.length, 4, '4 opérations'); t.egal(ops[2].montant, -3, 'débit négatif');
    var r = C.rapprocher(d, ops); t.egal(r.length, 3, '3 crédits');
    t.egal(r[0].propositions[0].cible, 'remise:rm1', '120 € = remise du 18/12 (2 jours)'); t.egal(r[1].propositions[0].cible.indexOf('paiement:'), 0, '45 € = virement'); t.egal(r[2].etat, 'inconnu', '7 € sans correspondance');
    C.pointer2(d, r[0].cle, r[0].propositions[0].cible); t.egal(C.rapprocher(d, ops)[0].etat, 'pointe', 'pointage retenu');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Rappels à envoyer', function (t) {
    var d = jeu14(); d.stages.push({id: 'st1', titre: 'Stage', debut: '2026-12-11', inscrits: [{id: 'i1', adherentId: 'a2'}]});
    d.adherents.push({id: 'e1', nom: 'Essai', prenom: 'Eva', statut: 'essai', dateEssai: '2026-12-05'});
    d.seances[0].presents = ['a1', 'a1b']; d.cartes[0].nb = 1; d.cartes[0].type = 'unite';
    var l = C.rappels(d, '2026-12-10'), types = l.map(function (x) { return x.type; });
    t.vrai(types.indexOf('stage') >= 0, 'stage demain'); t.vrai(types.indexOf('essai') >= 0, 'relance essai (5 jours après)');
    t.vrai(l.every(function (x) { return x.cle && x.texte && x.sujet; }), 'chaque rappel a un message');
    d.rappelsFaits[l[0].cle] = '2026-12-10'; t.egal(C.rappels(d, '2026-12-10').length, l.length - 1, 'rappel fait = retiré');
    t.egal(C.rappels(d, '2026-12-20').filter(function (x) { return x.type === 'essai'; }).length, 0, 'plus de relance après 14 jours');
  }, {groupe: 'C. Cohérence'});
  Q.cas('Satisfaction : moyennes (à la main)', function (t) {
    var d = jeu14();
    C.ajouterReponse(d, {notes: {q1: 5, q2: 4}, date: '2026-12-01'}); C.ajouterReponse(d, {notes: {q1: 4, q2: 4, q3: 3}, commentaire: 'Merci', date: '2026-12-02'});
    var s = C.statsSatisfaction(d, '2026-2027');
    /* q1 (5+4)/2 = 4,5 ; q2 4 ; q3 3 ; toutes : (5+4+4+4+3)/5 = 4 */
    t.egal(s.reponses, 2, '2 réponses'); t.egal(s.parQuestion.q1.moyenne, 4.5, 'q1 = 4,5'); t.egal(s.parQuestion.q3.moyenne, 3, 'q3 = 3'); t.egal(s.moyenne, 4, 'moyenne générale 4');
    t.egal(s.commentaires.length, 1, '1 commentaire');
    var refus = 0; [6, 0, 2.5, 'x'].forEach(function (n) { try { C.ajouterReponse(d, {notes: {q1: n}}); } catch (e) { refus++; } }); t.egal(refus, 4, 'notes hors 1-5 refusées');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Créer une séance : durée exacte et précautions', function (t) {
    var S = G.SEQUENCES; t.vrai(!!S, 'générateur chargé'); if (!S) return;
    var nok = 0, nexcl = 0;
    [20, 30, 45, 60, 75, 90, 120].forEach(function (du) { ['d', 't', 'y'].forEach(function (nv) { Object.keys(S.zones).forEach(function (z) {
      var g = S.generer({duree: du, niveau: nv, zone: z, sans: ['tete-en-bas', 'poignets'], graine: du + z.length});
      if (g.etapes.reduce(function (m, e) { return m + e.minutes; }, 0) !== du) nok++;
      g.etapes.forEach(function (e) { var p = S.postures.filter(function (x) { return x.cle === e.cle; })[0]; if (p && (p.p || []).some(function (x) { return x === 'tete-en-bas' || x === 'poignets'; })) nexcl++; });
    }); }); });
    t.egal(nok, 0, 'total = durée demandée, partout'); t.egal(nexcl, 0, 'aucune posture à éviter');
    var g = S.generer({duree: 60, niveau: 't', zone: 'tous', graine: 1}), der = g.etapes[g.etapes.length - 1];
    t.egal(der.phase, 'relaxation', 'finit par la relaxation'); t.vrai(der.minutes >= 9, 'relaxation ≥ 15 % de 60 min');
    t.egal(JSON.stringify(S.generer({duree: 60, niveau: 't', zone: 'tous', graine: 1})), JSON.stringify(g), 'même graine = même séance');
    t.vrai(S.postures.every(function (p) { return !G.PICTOS || G.PICTOS.cles().indexOf(p.picto) >= 0; }), 'chaque posture a son dessin');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.4 : cas limites (réservations, rappels, relevé, banque)', function (t) {
    var d = jeu14(), s = d.seances[0], debut = C.debutSeance(d, s);
    C.reserver(d, 's1', 'a1'); t.egal(C.reserver(d, 's1', 'a1').etat, 'reserve', 'réserver deux fois : déjà réservé'); t.egal(s.reserves.length, 1, 'pas de double réservation');
    C.reserver(d, 's1', 'a2'); C.reserver(d, 's1', 'a3'); d.adherents.push({id: 'a4', nom: 'N4', prenom: 'P4', statut: 'actif'}); C.reserver(d, 's1', 'a4');
    t.egal(C.reserver(d, 's1', 'a3').rang, 1, 'déjà 1re en attente'); t.egal(C.reserver(d, 's1', 'a4').rang, 2, 'déjà 2e en attente'); t.egal(s.attente.length, 2, 'pas de doublon en attente');
    t.egal(C.desister(d, 's1', 'a3', debut - 3600000).etat, 'retire-attente', 'quitter la liste d’attente'); t.egal(s.attente.join(','), 'a4', 'a4 reste seule en attente');
    t.vrai(!C.desister(d, 's1', 'a2', debut - 24 * 3600000).tardif, 'exactement 24 h avant : pas tardif');
    /* capacité baissée après coup : 2 réservés pour 1 place → un désistement ne fait monter personne */
    var d2 = jeu14(), s2 = d2.seances[0]; C.reserver(d2, 's1', 'a1'); C.reserver(d2, 's1', 'a2'); C.reserver(d2, 's1', 'a3'); d2.cours[0].capacite = 3; C.reserver(d2, 's1', 'a3');
    s2.reserves = ['a1', 'a2', 'a3']; s2.attente = ['x']; d2.cours[0].capacite = 2; var r = C.desister(d2, 's1', 'a1', C.debutSeance(d2, s2) - 72 * 3600000);
    t.egal(r.suivant, null, 'encore complet : personne ne monte'); t.egal(s2.attente.length, 1, 'attente intacte');
    /* rappels de carte : solde 1 et 0 oui, 2 et −1 non, sans carte non */
    function rappelCarte(nb, presences) { var x = jeu14(); x.cartes[0].nb = nb; for (var i = 0; i < presences; i++) x.seances.push({id: 'p' + i, coursId: 'c1', date: '2026-11-0' + (i + 1), annulee: false, presents: ['a1'], essais: []}); if (nb === 0) x.cartes = []; return C.rappels(x, '2026-12-10').filter(function (y) { return y.type === 'carte'; }).length; }
    t.egal(rappelCarte(5, 4), 1, 'solde 1 → rappel'); t.egal(rappelCarte(5, 5), 1, 'solde 0 → rappel'); t.egal(rappelCarte(5, 3), 0, 'solde 2 → rien'); t.egal(rappelCarte(5, 6), 0, 'solde −1 → rien (déjà signalé ailleurs)'); t.egal(rappelCarte(0, 0), 0, 'pas de carte → rien');
    /* place libérée annoncée le jour même, pas la veille */
    var d3 = jeu14(); d3.seances[0].reserves = ['a2']; d3.seances[0].promus = ['a2'];
    t.egal(C.rappels(d3, '2026-12-15').filter(function (y) { return y.type === 'attente'; }).length, 1, 'cours du jour : place libérée annoncée');
    t.egal(C.rappels(d3, '2026-12-16').filter(function (y) { return y.type === 'attente'; }).length, 0, 'cours passé : plus d’annonce');
    /* CSV : sans retour à la ligne final, fins de ligne Windows */
    var c1 = C.lireCSV('a;b\n1;2'); t.egal(c1.lignes.length, 1, 'dernière ligne sans retour'); t.egal(c1.lignes[0][1], '2', 'dernière valeur intacte');
    var c2 = C.lireCSV('a;b\r\n1;2\r\n3;4\r\n'); t.egal(c2.lignes.length, 2, 'fins de ligne Windows'); t.egal(c2.lignes[1].join('|'), '3|4', 'pas de ligne vide parasite');
    /* relevé : présences triées, essai compté, paiements de la personne seulement, total */
    var d4 = jeu14(); d4.seances = [{id: 'x2', coursId: 'c1', date: '2026-11-20', annulee: false, presents: ['a1'], essais: []}, {id: 'x1', coursId: 'c1', date: '2026-10-02', annulee: false, presents: [], essais: ['a1']}, {id: 'x3', coursId: 'c1', date: '2026-10-09', annulee: false, presents: ['a2'], essais: []}, {id: 'x4', coursId: 'c1', date: '2026-10-16', annulee: true, presents: ['a1'], essais: []}];
    C.ajouterPaiement(d4, {date: '2026-10-02', montant: 30, mode: 'cheque', objet: 'adhesion', adherentId: 'a1'}); C.ajouterPaiement(d4, {date: '2026-10-05', montant: 60, mode: 'especes', objet: 'carte', adherentId: 'a1'}); C.ajouterPaiement(d4, {date: '2026-10-05', montant: 99, mode: 'especes', objet: 'carte', adherentId: 'a2'});
    var rl = C.releve(d4, 'a1', '2026-2027');
    t.egal(rl.presences.map(function (x) { return x.date; }).join(','), '2026-10-02,2026-11-20', 'présences dans l’ordre, cours annulé exclu'); t.vrai(rl.presences[0].essai, 'séance d’essai repérée');
    t.egal(rl.paiements.length, 2, 'seulement ses paiements'); t.egal(rl.totalPaye, 90, 'total 30 + 60 = 90');
    /* banque : montant nul ignoré, la remise la plus proche en premier */
    var d5 = jeu14(); d5.remises.push({id: 'loin', date: '2026-12-01', paiementIds: [], total: 50}, {id: 'pres', date: '2026-12-09', paiementIds: [], total: 50});
    var rb = C.rapprocher(d5, [{date: '2026-12-10', libelle: 'REM', montant: 50}, {date: '2026-12-10', libelle: 'ZERO', montant: 0}]);
    t.egal(rb.length, 1, 'opération à 0 € ignorée'); t.egal(rb[0].propositions[0].cible, 'remise:pres', 'remise la plus proche proposée d’abord');
  }, {groupe: 'C. Cohérence'});
  Q.cas('Défis 21 jours et fiche d’entrée', function (t) {
    ['bouger', 'hydrater', 'respirer'].forEach(function (k) { t.egal(C.DEFIS[k].jours.length, 21, k + ' : 21 jours'); });
    var d = jeu14(), o = C.nouveauDocument(d, 'entree', {adherentId: 'a1'}), ch = C.champsDocument(o);
    t.vrai(ch.length >= 12, 'fiche d’entrée : champs à remplir'); t.vrai(ch.some(function (b) { return /signature/i.test(b.nom); }), 'zone de signature');
    t.egal(d.adherents[0].sante, undefined, 'aucune réponse de santé stockée');
  }, {groupe: 'C. Cohérence'});

  /* ================================================================
     1.5 : réglages, accueil, agenda, anniversaires, redressement
     ================================================================ */
  Q.cas('Réglages : valeurs par défaut, bornes et choix', function (t) {
    var m0 = C.moisSaison(); try {
    var d = C.vide();
    t.egal(C.reglage(d, 'apparence.texte'), 100, 'texte 100 % par défaut'); t.egal(C.reglage(d, 'cours.moisSaison'), 9, 'saison en septembre par défaut');
    t.egal(C.regler(d, 'apparence.texte', '120'), 120, 'texte « 120 » → 120'); t.egal(C.regler(d, 'enCours.vitesse', '0,9'), 0.9, 'virgule acceptée');
    t.egal(C.regler(d, 'apparence.texte', 80), 80, 'borne basse 80 acceptée'); t.egal(C.regler(d, 'apparence.texte', 150), 150, 'borne haute 150 acceptée');
    var refus = 0; [['apparence.texte', 79], ['apparence.texte', 151], ['apparence.texte', 'Infinity'], ['apparence.texte', 'abc'], ['apparence.couleur', 'rouge'], ['impression.copies', 0], ['impression.copies', 1e9], ['documents.couleur', 'vert'], ['inconnu.x', 1], ['apparence.inconnu', 1], ['accueil.phrases', ['', ' ']]].forEach(function (x) { try { C.regler(d, x[0], x[1]); } catch (e) { refus++; } });
    t.egal(refus, 11, 'valeurs impossibles refusées (11/11)');
    t.egal(C.regler(d, 'apparence.replier', 'true'), true, 'case à cocher');
    C.regler(d, 'rappels.essaiMin', 5); var e = 0; try { C.regler(d, 'rappels.essaiMax', 5); } catch (x) { e++; } try { C.regler(d, 'rappels.essaiMin', 14); } catch (x) { e++; } t.egal(e, 2, 'début de relance avant la fin');
    t.egal(C.regler(d, 'accueil.cartes', ['stages', 'faux', 'stages']).join(','), (C.CARTES_ACCUEIL.actions ? 'stages,actions,' : 'stages,') + 'collectifs,individuels,afaire,rappels,anniversaires,saison,raccourcis', 'ordre des cartes : inconnues et doublons retirés, oubliées ajoutées');
    var ex = C.exporterReglages(d); C.reinitialiserReglages(d); t.egal(C.reglage(d, 'apparence.texte'), 100, 'remise à zéro');
    var r = C.importerReglages(d, ex); t.egal(C.reglage(d, 'apparence.texte'), 150, 'réimport'); t.egal(r.refuses, 0, 'rien de refusé');
    var faux = JSON.parse(ex); faux.reglages.apparence.texte = 999; faux.reglages.apparence.couleur = 'fuchsia'; r = C.importerReglages(d, JSON.stringify(faux)); t.egal(r.refuses, 2, 'import : 2 valeurs fausses ignorées'); t.egal(C.reglage(d, 'apparence.texte'), 100, 'valeur fausse → défaut');
    var ko = 0; ['{', '{"contenu":"autre"}'].forEach(function (s) { try { C.importerReglages(d, s); } catch (x) { ko++; } }); t.egal(ko, 2, 'fichiers étrangers refusés');
    } finally { C.moisSaison(m0); }
  }, {groupe: 'C. Cohérence'});
  Q.cas('Début de saison réglable (à la main)', function (t) {
    var m0 = C.moisSaison(); try {
    var d = C.vide(); C.moisSaison(9);
    t.egal(C.saison('2026-08-31'), '2025-2026', '31 août → saison précédente'); t.egal(C.saison('2026-09-01'), '2026-2027', '1er septembre → nouvelle saison');
    var b = C.bornesSaison('2026-2027'); t.egal(b.debut + ' ' + b.fin, '2026-09-01 2027-08-31', 'bornes septembre-août');
    C.regler(d, 'cours.moisSaison', 1);
    t.egal(C.saison('2026-12-31'), '2026-2027', 'saison en janvier : 31/12/2026 → 2026-2027'); t.egal(C.saison('2027-01-01'), '2027-2028', '1/1/2027 → 2027-2028');
    t.egal(C.bornesSaison('2027-2028').fin, '2027-12-31', 'fin = 31 décembre');
    C.regler(d, 'cours.moisSaison', 3); t.egal(C.bornesSaison('2027-2028').fin, '2028-02-29', 'saison de mars : fin au 29 février 2028 (bissextile)');
    C.moisSaison(12); t.egal(C.saison('2026-12-01'), '2026-2027', 'saison en décembre : 1/12/2026 → 2026-2027'); t.egal(C.saison('2026-11-30'), '2025-2026', '30/11/2026 → 2025-2026');
    C.moisSaison(13); t.egal(C.moisSaison(), 12, 'mois 13 ignoré'); C.moisSaison(0); t.egal(C.moisSaison(), 12, 'mois 0 ignoré');
    C.reinitialiserReglages(d); t.egal(C.saison('2026-08-31'), '2025-2026', 'retour à septembre');
    } finally { C.moisSaison(m0); }
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Anniversaires et phrase du jour (à la main)', function (t) {
    t.egal(C.anniversaireEn('2000-02-29', 2027), '2027-02-28', '29 février → 28 février les années non bissextiles'); t.egal(C.anniversaireEn('2000-02-29', 2028), '2028-02-29', '29 février gardé en 2028');
    t.egal(C.anniversaireEn('', 2027), '', 'pas de date → rien');
    var d = C.vide(); d.adherents.push({id: 'a1', nom: 'A', prenom: 'Anne', statut: 'actif', naissance: '1980-01-02'}, {id: 'a2', nom: 'B', prenom: 'Bea', statut: 'ancien', naissance: '1980-12-31'}, {id: 'a3', nom: 'C', prenom: 'Cora', statut: 'actif', naissance: '1990-12-31'});
    var l = C.anniversaires(d, '2026-12-28', 7);
    t.egal(l.map(function (x) { return x.adherentId + ':' + x.dans; }).join(','), 'a3:3,a1:5', 'passage d’année : 31/12 dans 3 j, 2/1 dans 5 j, ancien exclu');
    C.regler(d, 'rappels.anniversaire', true);
    t.egal(C.rappels(d, '2026-12-31').filter(function (x) { return x.type === 'anniversaire'; }).length, 1, 'rappel le jour J');
    t.egal(C.rappels(d, '2026-12-30').filter(function (x) { return x.type === 'anniversaire'; }).length, 0, 'pas la veille');
    C.regler(d, 'rappels.anniversaire', false); t.egal(C.rappels(d, '2026-12-31').filter(function (x) { return x.type === 'anniversaire'; }).length, 0, 'coupé dans les réglages');
    /* 10/12/2026 = jour 20797 depuis le 1/1/1970 ; 20 phrases → 20797 mod 20 = 17 */
    t.egal(C.numeroJour('2026-12-10'), 20797, 'numéro du jour'); t.egal(C.phraseDuJour(d, '2026-12-10'), C.PHRASES_DEFAUT[17], 'phrase n° 17');
    C.regler(d, 'accueil.phrases', ['Une', 'Deux', 'Trois']); t.egal(C.phraseDuJour(d, '2026-12-10'), 'Deux', '3 phrases : 20797 mod 3 = 1 → « Deux »');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Accueil : prochain cours, stage et choses à faire', function (t) {
    var d = C.vide(); d.lieux.push({id: 'l1', nom: 'Salle'});
    d.cours.push({id: 'c1', nom: 'Yoga', jour: 4, debut: '18:30', duree: 75, capacite: 10, lieuId: 'l1'});
    d.adherents.push({id: 'a1', nom: 'A', prenom: 'Anne', statut: 'actif'}, {id: 'a2', nom: 'B', prenom: 'Bea', statut: 'actif', ficheEntree: '2026-09-10'});
    d.seances.push({id: 's0', coursId: 'c1', date: '2026-12-03', annulee: false, presents: [], essais: []}, {id: 's1', coursId: 'c1', date: '2026-12-10', annulee: false, presents: [], essais: [], reserves: ['a1'], attente: []}, {id: 's2', coursId: 'c1', date: '2026-12-17', annulee: false, presents: [], essais: []});
    d.stages.push({id: 'st1', titre: 'Stage', debut: '2027-03-20', fin: '2027-03-21', places: 12, prix: 90, inscrits: [{id: 'i1', adherentId: 'a1'}]});
    var a = C.accueil(d, '2026-12-10');
    t.egal(a.prochainCours.seanceId, 's1', 'prochain cours = celui du jour'); t.egal(a.prochainCours.reserves, 1, '1 réservation'); t.egal(a.prochainCours.capacite, 10, '10 places');
    t.egal(a.seancesSemaine, 1, 'semaine du 7 au 13 décembre : 1 cours'); t.egal(a.prochainStage.reste, 90, 'stage : 90 € à encaisser (1 × 90)');
    var f = {}; a.aFaire.forEach(function (x) { f[x.cle] = x.n; });
    t.egal(f.pointage, 2, '2 séances à pointer (3 et 10 décembre)'); t.egal(f.adhesions, 2, '2 adhésions à régler'); t.egal(f.entree, 1, '1 fiche d’entrée à recevoir'); t.egal(f.cheques, undefined, 'pas de chèque → pas de ligne');
  }, {groupe: 'C. Cohérence'});
  Q.cas('Export agenda .ics (RFC 5545, à la main)', function (t) {
    var d = C.vide(); d.asso.nom = 'Un chemin vers Soi'; d.lieux.push({id: 'l1', nom: 'Salle, Séderon', adresse: '26560'});
    d.cours.push({id: 'c1', nom: 'Hatha; doux', jour: 4, debut: '18:30', duree: 75, capacite: 10, lieuId: 'l1'});
    d.seances.push({id: 's1', coursId: 'c1', date: '2026-12-10', annulee: false, presents: [], essais: []}, {id: 's2', coursId: 'c1', date: '2026-12-17', annulee: true, presents: [], essais: []}, {id: 's3', coursId: 'c1', date: '2026-12-31', annulee: false, presents: [], essais: [], duree: 0});
    d.cours[0].duree = 75; d.cours.push({id: 'c2', nom: 'Tard', jour: 4, debut: '23:30', duree: 60, lieuId: 'l1'}); d.seances.push({id: 's4', coursId: 'c2', date: '2026-12-31', annulee: false, presents: [], essais: []});
    d.stages.push({id: 'st1', titre: 'Stage', debut: '2027-03-20', fin: '2027-03-21'});
    var r = C.ics(d, {debut: '2026-12-01', fin: '2027-06-30', individuels: false, maintenant: '2026-12-10T07:05:09.123Z'}), L = r.texte.split('\r\n');
    t.egal(r.evenements, 4, '3 cours (annulé exclu) + 1 stage'); t.egal(L[0], 'BEGIN:VCALENDAR', 'début'); t.vrai(/\r\n$/.test(r.texte), 'fin de ligne CRLF');
    t.vrai(L.indexOf('DTSTART;TZID=Europe/Paris:20261210T183000') >= 0, 'début 10/12 18 h 30'); t.vrai(L.indexOf('DTEND;TZID=Europe/Paris:20261210T194500') >= 0, 'fin 18 h 30 + 75 min = 19 h 45');
    t.vrai(L.indexOf('DTEND;TZID=Europe/Paris:20270101T003000') >= 0, '31/12 23 h 30 + 60 min = 1er janvier 0 h 30');
    t.vrai(L.indexOf('SUMMARY:Hatha\\; doux') >= 0, 'point-virgule échappé'); t.vrai(L.indexOf('LOCATION:Salle\\, Séderon\\, 26560') >= 0, 'virgules échappées');
    t.vrai(L.indexOf('DTSTART;VALUE=DATE:20270320') >= 0 && L.indexOf('DTEND;VALUE=DATE:20270322') >= 0, 'stage du 20 au 21 : fin exclusive le 22');
    t.vrai(L.indexOf('DTSTAMP:20261210T070509Z') >= 0, 'horodatage UTC');
    t.egal(L.filter(function (l) { return /^UID:/.test(l); }).length, 4, 'un identifiant par rendez-vous (pas de doublon au réimport)');
    t.egal(C.icsTexte('a\\b\nc'), 'a\\\\b\\nc', 'barre oblique et retour à la ligne échappés');
    var pl = C.icsPlier('DESCRIPTION:' + 'é'.repeat(40));
    t.vrai(pl.split('\r\n').every(function (l) { return unescape(encodeURIComponent(l)).length <= 75; }), 'lignes ≤ 75 octets'); t.egal(pl.replace(/\r\n /g, ''), 'DESCRIPTION:' + 'é'.repeat(40), 'dépliage = texte d’origine');
    t.egal(C.icsPlier('X'.repeat(74) + 'é'), 'X'.repeat(74) + '\r\n é', 'caractère accentué jamais coupé en deux');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('Redressement d’une photo (homographie, à la main)', function (t) {
    var h = C.homographie([[0, 0], [100, 0], [100, 50], [0, 50]], [[0, 0], [200, 0], [200, 100], [0, 100]]);
    var p = C.appliquerH(h, 50, 25); t.proche(p[0], 100, 1e-9, 'agrandissement × 2 : x'); t.proche(p[1], 50, 1e-9, 'agrandissement × 2 : y');
    var q = [[10, 20], [110, 25], [105, 180], [5, 170]], h2 = C.homographie([[0, 0], [100, 0], [100, 150], [0, 150]], q);
    q.forEach(function (c, i) { var r = C.appliquerH(h2, [[0, 0], [100, 0], [100, 150], [0, 150]][i][0], [[0, 0], [100, 0], [100, 150], [0, 150]][i][1]); t.proche(r[0], c[0], 1e-6, 'coin ' + (i + 1) + ' x'); t.proche(r[1], c[1], 1e-6, 'coin ' + (i + 1) + ' y'); });
    /* une droite reste une droite : le milieu du côté haut va au milieu du côté haut */
    var m = C.appliquerH(h2, 50, 0); t.proche((m[1] - 20) / (m[0] - 10), (25 - 20) / (110 - 10), 1e-9, 'alignement conservé');
    var tl = C.tailleRedressee([[0, 0], [300, 0], [300, 400], [0, 400]], 10000); t.egal(tl.l + '×' + tl.h, '300×400', 'taille : côtés moyens');
    tl = C.tailleRedressee([[0, 0], [3000, 0], [3000, 4000], [0, 4000]], 2000); t.egal(tl.l + '×' + tl.h, '1500×2000', 'taille bornée à 2000 px');
    t.vrai(C.quadValide([[0, 0], [10, 0], [10, 10], [0, 10]]), 'carré valide'); t.vrai(!C.quadValide([[0, 0], [10, 10], [10, 0], [0, 10]]), 'coins croisés refusés'); t.vrai(!C.quadValide([[0, 0], [0, 10], [10, 10], [10, 0]]), 'sens inverse refusé');
    var e = 0; try { C.homographie([[0, 0], [1, 1], [2, 2], [3, 3]], [[0, 0], [1, 0], [1, 1], [0, 1]]); } catch (x) { e++; } t.egal(e, 1, 'coins alignés refusés');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.5 : chaque réglage, sa valeur d’origine et ses limites exactes', function (t) {
    var m0 = C.moisSaison(); try {
    var d = C.vide(), r = C.reglages(d);
    var attendus = {'enCours.vitesse': 0.82, 'enCours.volume': 0.7, 'enCours.inspire': 5, 'enCours.expire': 5, 'enCours.coherenceMin': 5, 'impression.marges': 12, 'impression.copies': 1, 'scan.qualite': 200, 'cours.duree': 75, 'cours.places': 12, 'rappels.stageJours': 1, 'rappels.carteSeuil': 1, 'rappels.essaiMin': 3, 'rappels.essaiMax': 14, 'sauvegarde.frequence': 30, 'dispositions.detail': 460, 'dispositions.editeur': 300, 'apparence.couleur': 'sauge', 'apparence.flecheGrande': 'lotus', 'apparence.flechePetite': 'feuille', 'accueil.demarrage': 'accueil', 'impression.format': 'A4'};
    Object.keys(attendus).forEach(function (k) { var p = k.split('.'); t.egal(r[p[0]][p[1]], attendus[k], 'origine ' + k); });
    var bornes = {'enCours.vitesse': [0.5, 1.5, 0.01], 'enCours.volume': [0, 1, 0.01], 'enCours.inspire': [2, 10, 1], 'enCours.expire': [2, 10, 1], 'enCours.coherenceMin': [1, 30, 1], 'sauvegarde.frequence': [5, 30, 1], 'dispositions.detail': [320, 900, 1], 'dispositions.editeur': [220, 520, 1], 'rappels.carteSeuil': [0, 5, 1], 'rappels.stageJours': [0, 14, 1], 'scan.qualite': [100, 600, 1], 'impression.marges': [0, 30, 1], 'impression.copies': [1, 50, 1], 'cours.duree': [15, 300, 1], 'cours.places': [1, 200, 1], 'cours.moisSaison': [1, 12, 1], 'apparence.texte': [80, 150, 1]};
    Object.keys(bornes).forEach(function (k) {
      var b = bornes[k], pas = b[2], x = C.vide(), ref = 0;
      t.egal(C.regler(x, k, b[0]), b[0], k + ' : ' + b[0] + ' accepté'); t.egal(C.regler(x, k, b[1]), b[1], k + ' : ' + b[1] + ' accepté');
      try { C.regler(x, k, Math.round((b[0] - pas) * 100) / 100); } catch (e) { ref++; } try { C.regler(x, k, Math.round((b[1] + pas) * 100) / 100); } catch (e) { ref++; }
      t.egal(ref, 2, k + ' : juste en dehors refusé');
    });
    t.egal(C.regler(C.vide(), 'enCours.vitesse', 0.834), 0.83, 'vitesse arrondie au centième');
    var imp = C.vide(), r2 = C.importerReglages(imp, JSON.stringify({contenu: 'réglages', reglages: {raccourcis: {Imprimer: 'C'.repeat(29), Autre: 'C'.repeat(30)}}}));
    t.egal(C.reglages(imp).raccourcis.Imprimer, 'C'.repeat(29), 'raccourci de 29 caractères gardé'); t.egal(C.reglages(imp).raccourcis.Autre, undefined, 'raccourci de 30 caractères refusé'); t.egal(r2.refuses, 1, '1 refus');
    } finally { C.moisSaison(m0); }
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.5 : seuil de carte, signature, semaine et accompagnements (cas limites)', function (t) {
    function avecSolde(seuil, solde) {
      var d = C.vide(); d.adherents.push({id: 'a1', nom: 'A', prenom: 'Anne', statut: 'actif'}); d.cartes.push({id: 'k', adherentId: 'a1', type: 'carte10', nb: 10, date: '2026-10-01'});
      d.cours.push({id: 'c', jour: 1, debut: '18:00', duree: 60}); for (var i = 0; i < 10 - solde; i++) d.seances.push({id: 's' + i, coursId: 'c', date: '2026-10-' + ('0' + (i + 2)).slice(-2), annulee: false, presents: ['a1'], essais: []});
      C.regler(d, 'rappels.carteSeuil', seuil); return C.rappels(d, '2026-12-10').filter(function (x) { return x.type === 'carte'; }).length;
    }
    t.egal(avecSolde(2, 2), 1, 'seuil 2, solde 2 → rappel'); t.egal(avecSolde(3, 3), 1, 'seuil 3, solde 3 → rappel'); t.egal(avecSolde(3, 4), 0, 'seuil 3, solde 4 → rien'); t.egal(avecSolde(1, 2), 0, 'seuil 1, solde 2 → rien'); t.egal(avecSolde(0, 1), 0, 'seuil 0, solde 1 → rien'); t.egal(avecSolde(0, 0), 1, 'seuil 0, solde 0 → rappel');
    var d = C.vide(); d.asso.responsable = 'Sarah Paquet'; d.adherents.push({id: 'e', nom: 'E', prenom: 'Eva', statut: 'essai', dateEssai: '2026-12-05'});
    t.vrai(/Sarah Paquet$/.test(C.rappels(d, '2026-12-10')[0].texte), 'signature par défaut');
    C.regler(d, 'rappels.signature', 'Sarah, votre professeure'); var tx = C.rappels(d, '2026-12-10')[0].texte;
    t.vrai(/\nSarah, votre professeure$/.test(tx) && tx.indexOf('Sarah Paquet') < 0, 'signature remplacée en fin de message');
    var a = C.vide(); a.cours.push({id: 'c', nom: 'Y', jour: 7, debut: '10:00', duree: 60, lieuId: ''});
    a.seances.push({id: 'dim', coursId: 'c', date: '2026-12-13', annulee: false, presents: [], essais: []}, {id: 'lun2', coursId: 'c', date: '2026-12-14', annulee: false, presents: [], essais: []}, {id: 'lun', coursId: 'c', date: '2026-12-07', annulee: false, presents: [], essais: []});
    a.individuels.push({id: 'i6', adherentId: '', date: '2026-12-16', heure: '10:00'}, {id: 'i7', adherentId: '', date: '2026-12-17', heure: '10:00'}, {id: 'i0', adherentId: '', date: '2026-12-10', heure: '09:00'});
    var ac = C.accueil(a, '2026-12-10');
    t.egal(ac.seancesSemaine, 2, 'semaine du lundi 7 au dimanche 13 : lundi et dimanche comptés, lundi 14 exclu');
    t.egal(ac.individuels.map(function (x) { return x.id; }).join(','), 'i0,i6', 'rendez-vous du jour et de J+6, pas J+7');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.5 : libellés, tri par heure et caractères spéciaux (cas limites)', function (t) {
    var d = C.vide(); d.asso.responsable = 'S';
    d.adherents.push({id: 'a1', nom: 'A', prenom: 'Anne', statut: 'actif', ficheEntree: '2026-09-01'}, {id: 'e1', nom: 'E', prenom: 'Eva', statut: 'essai', dateEssai: '2026-12-05'});
    d.cartes.push({id: 'k', adherentId: 'a1', type: 'carte5', nb: 1, date: '2026-10-01'});
    d.individuels.push({id: 'tard', adherentId: '', date: '2026-12-10', heure: '17:00'}, {id: 'tot', adherentId: '', date: '2026-12-10', heure: '08:00'});
    var a = C.accueil(d, '2026-12-10'), f = {}; a.aFaire.forEach(function (x) { f[x.cle] = x; });
    t.egal(f.cartes.n, 1, 'solde égal au seuil (1) → compté'); t.egal(f.cartes.libelle, 'carte presque finie', 'singulier');
    t.egal(f.rappels.n, 2, '2 rappels (carte et essai)'); t.egal(f.rappels.libelle, 'rappels à envoyer', 'pluriel');
    t.egal(a.individuels.map(function (x) { return x.id; }).join(','), 'tot,tard', 'même jour : 8 h avant 17 h');
    d.adherents[0].ficheEntree = ''; d.adherents.push({id: 'a2', nom: 'B', prenom: 'Bea', statut: 'actif'});
    a = C.accueil(d, '2026-12-10'); a.aFaire.forEach(function (x) { f[x.cle] = x; });
    t.egal(f.entree.libelle, 'fiches d’entrée à recevoir', '2 fiches : pluriel');
    d.adherents.pop(); a = C.accueil(d, '2026-12-10'); a.aFaire.forEach(function (x) { f[x.cle] = x; }); t.egal(f.entree.libelle, 'fiche d’entrée à recevoir', '1 fiche : singulier');
    t.egal(C.icsPlier('a\uD83D'), 'a\uD83D', 'caractère incomplet en fin de ligne gardé tel quel');
    t.egal(C.icsPlier('X'.repeat(73) + '😀'), 'X'.repeat(73) + '\r\n 😀', 'émoji (4 octets) jamais coupé');
    var x = C.vide(), r = C.importerReglages(x, JSON.stringify({contenu: 'réglages', reglages: {raccourcis: {}}}));
    var cle79 = 'L'.repeat(79), cle80 = 'L'.repeat(80), o = {}; o[cle79] = 'Ctrl+1'; o[cle80] = 'Ctrl+2';
    C.importerReglages(x, JSON.stringify({contenu: 'réglages', reglages: {raccourcis: o}})); var rc = C.reglages(x).raccourcis;
    t.egal(rc[cle79], 'Ctrl+1', 'nom de 79 caractères gardé'); t.egal(rc[cle80], undefined, 'nom de 80 caractères refusé'); void r;
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.5 : bornes exactes (ordre des rappels, stage du jour, .ics)', function (t) {
    var d = C.vide(); d.asso.responsable = 'S';
    d.adherents.push({id: 'z', nom: 'Zed', prenom: 'Zoé', statut: 'essai', dateEssai: '2026-12-05'}, {id: 'a', nom: 'Abel', prenom: 'Ana', statut: 'actif'});
    d.cartes.push({id: 'k', adherentId: 'a', type: 'unite', nb: 1, date: '2026-10-01'});
    d.stages.push({id: 'st', titre: 'Stage', debut: '2026-12-11', fin: '2026-12-11', inscrits: [{id: 'i', adherentId: 'a'}]});
    var types = C.rappels(d, '2026-12-10').map(function (x) { return x.type; });
    t.egal(types.join(','), 'stage,carte,essai', 'rappels rangés par type (stage, carte, essai)');
    var s2 = C.vide(); s2.stages.push({id: 'fini', titre: 'Fini hier', debut: '2026-12-08', fin: '2026-12-09'}, {id: 'jour', titre: 'Finit aujourd’hui', debut: '2026-12-09', fin: '2026-12-10'});
    t.egal(C.accueil(s2, '2026-12-10').prochainStage.id, 'jour', 'stage qui finit aujourd’hui encore affiché');
    s2.paiements.push({id: 'p1', date: '2026-12-01', montant: 15, mode: 'cheque', objet: 'carte'});
    var f = {}; C.accueil(s2, '2026-12-10').aFaire.forEach(function (x) { f[x.cle] = x; });
    t.egal(f.cheques && f.cheques.libelle, 'chèque à déposer', '1 chèque : singulier');
    t.egal(C.icsPlier('X'.repeat(75)), 'X'.repeat(75), '75 octets tout juste : pas de coupure');
    t.egal(C.icsPlier('X'.repeat(74) + '\u007F'), 'X'.repeat(74) + '\u007F', 'U+007F = 1 octet');
    t.egal(C.icsPlier('X'.repeat(74) + '\u0080'), 'X'.repeat(74) + '\r\n \u0080', 'U+0080 = 2 octets : coupé');
    t.egal(C.icsPlier('X'.repeat(73) + '߿'), 'X'.repeat(73) + '߿', 'U+07FF = 2 octets : 75 tout juste');
    t.egal(C.icsPlier('X'.repeat(73) + 'ࠀ'), 'X'.repeat(73) + '\r\n ࠀ', 'U+0800 = 3 octets : coupé');
    var g = C.vide(); g.stages.push({id: 'sf', titre: 'S', debut: '2026-11-28', fin: '2026-12-01'}); g.individuels.push({id: 'iz', adherentId: '', date: '2026-12-31', heure: '10:00'}, {id: 'iy', adherentId: '', date: '2027-01-01', heure: '10:00'});
    var r = C.ics(g, {debut: '2026-12-01', fin: '2026-12-31', maintenant: '2026-12-10T00:00:00Z'});
    t.egal(r.evenements, 2, 'stage finissant le 1er jour et rendez-vous du dernier jour inclus, le lendemain exclu');
  }, {groupe: 'C. Cohérence'});
  /* ================================================================
     1.6 : simple pour les débutants
     ================================================================ */
  Q.cas('1.6 : menu simple, guides et lexique', function (t) {
    t.egal(C.MENU_SIMPLE.length, 7, '7 rubriques en mode simple (1.9 : « Le yoga »)');
    var vues = ['accueil', 'tableau', 'adherents', 'planning', 'paiements', 'individuels', 'stages', 'association', 'flyers', 'studio', 'publier', 'communication', 'bibliotheque', 'stats', 'outils', 'yoga'];
    var attendu = {accueil: 'accueil', tableau: 'accueil', adherents: 'adherents', planning: 'planning', paiements: 'paiements', association: 'paiements', communication: 'communication', publier: 'communication', stages: 'outils', flyers: 'outils', studio: 'outils', individuels: 'outils', bibliotheque: 'yoga', stats: 'outils', outils: 'outils', yoga: 'yoga'};
    vues.forEach(function (v) { t.egal(C.rubriqueSimple(v), attendu[v], v + ' → ' + attendu[v]); });
    t.egal(C.rubriqueSimple('reglages'), 'reglages', 'réglages à part');
    var ids = {}, assistants = {adherent: 1, encaisser: 1, stage: 1, rentree: 1}, actes = {'v17-dispos': 1, 'v16-pointer-jour': 1, 'v15-imprimer': 1, 'v15-numeriser': 1, 'v15-ics': 1, 'v16-mode': 1, 'v16-entrainement': 1, 'v16-besoin-aide': 1}, okG = 0;
    C.GUIDES.forEach(function (g) { var a = g.aller || {}; if (!ids[g.id] && g.etapes.length >= 2 && /\?$/.test(g.q) && (assistants[a.assistant] || actes[a.act] || vues.concat(['reglages', 'sauvegarde', 'calendrier', 'formations', 'gsheet', 'contacter', 'echeances', 'stats', 'lettres', 'aide', 'versions']).indexOf(a.vue) >= 0)) okG++; ids[g.id] = 1; });
    t.egal(okG, C.GUIDES.length, 'chaque guide : question, au moins 2 étapes, un « Y aller » qui existe');
    t.vrai(C.GUIDES.length >= 25, 'au moins 25 questions');
    [['encaisser un chèque', 'encaisser'], ['ENCAISSER UN CHEQUE', 'encaisser'], ['inscrire une nouvelle adhérente', 'inscrire'], ['déposer les chèques à la banque', 'cheques'], ['annuler le cours, je suis malade', 'annuler-cours'], ['agrandir le texte', 'texte'], ['carte de 10 séances', 'carte'], ['agenda du téléphone', 'agenda'], ['copie sur clé usb', 'copie'], ['j’ai effacé une fiche', 'retrouver'], ['préparer la rentrée', 'rentree'], ['flyer', 'flyer'], ['je suis bloquée', 'aide']].forEach(function (x) { var r = C.chercherGuides(x[0], 3); t.egal(r[0] && r[0].id, x[1], '« ' + x[0] + ' » → ' + x[1]); });
    t.egal(C.chercherGuides('').length, 0, 'question vide → rien'); t.egal(C.chercherGuides('comment faire le').length, 0, 'mots vides seuls → rien'); t.egal(C.chercherGuides('zzzz').length, 0, 'mot inconnu → rien');
    t.vrai(C.chercherGuides('chèque', 99).length <= 6, 'au plus 6 réponses par défaut… ou le nombre demandé');
    t.vrai(C.LEXIQUE.length >= 20, 'lexique : 20 mots au moins'); t.egal(C.MISSIONS.length, 10, '10 missions d’essai');
    t.vrai(C.JARGON.test('Exporter JSON') && C.JARGON.test('fichier .ics') && !C.JARGON.test('Mettre dans mon agenda'), 'détecteur de jargon');
    var d = C.vide(); t.egal(C.reglage(d, 'apparence.mode'), 'simple', 'mode simple par défaut');
    var e = 0; try { C.regler(d, 'aide.contact', 'didier'); } catch (x) { e++; } try { C.regler(d, 'apparence.mode', 'expert'); } catch (x) { e++; } t.egal(e, 2, 'e-mail et mode impossibles refusés');
    t.egal(C.regler(d, 'aide.contact', ' aide@exemple.fr '), 'aide@exemple.fr', 'e-mail nettoyé'); t.egal(C.regler(d, 'aide.contact', ''), '', 'e-mail vidé');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.6 : assistant « Inscrire une personne » (à la main)', function (t) {
    var d = C.vide(); d.asso.tarifs = {unite: 15, carte5: 60, carte10: 100, adhesion: 20, indivAdulte: 40, indivReduit: 25, kmTarif: 0.4, kmGratuits: 10};
    var r = C.creerAdherentAssistant(d, {prenom: ' Claire ', nom: 'Martin', tel: '06 12 34 56 78', adhesion: true, modeAdhesion: 'especes', carte: 'carte5', modeCarte: 'cheque', date: '2026-12-10', rgpd: true});
    t.egal(r.total, 80, 'adhésion 20 + carte 60 = 80'); t.egal(r.paiements, 2, '2 paiements'); t.egal(r.adherent.prenom, 'Claire', 'espaces retirés');
    t.egal(C.soldeSeances(d, r.adherent.id).solde, 5, '5 séances'); t.vrai(!!C.adhesionDe(d, r.adherent.id, '2026-2027'), 'adhésion 2026-2027'); t.egal(r.adherent.statut, 'actif', 'actif');
    var e = 0; try { C.creerAdherentAssistant(d, {prenom: 'claire', nom: 'MARTIN'}); } catch (x) { e++; t.vrai(/existe déjà/.test(x.message), 'doublon : message clair'); } t.egal(e, 1, 'doublon refusé');
    t.egal(C.creerAdherentAssistant(d, {prenom: 'Claire', nom: 'Martin', memeNom: true}).adherent.nom, 'Martin', 'homonyme accepté si on le confirme');
    var es = C.creerAdherentAssistant(d, {prenom: 'Eva', nom: 'Essai', essai: true}); t.egal(es.adherent.statut, 'essai', 'séance d’essai'); t.egal(es.paiements, 0, 'rien à payer');
    t.egal(Object.keys(C.verifierEtapeAdherent('identite', {prenom: '', nom: ' '})).join(','), 'prenom,nom', 'prénom et nom obligatoires');
    t.vrai(!!C.verifierEtapeAdherent('contact', {tel: '06 12 34'}).tel, 'téléphone de 6 chiffres refusé'); t.vrai(!C.verifierEtapeAdherent('contact', {tel: '+33 6 12 34 56 78'}).tel, '+33 accepté');
    t.vrai(!!C.verifierEtapeAdherent('contact', {mail: 'claire@'}).mail, 'e-mail incomplet refusé'); t.vrai(!Object.keys(C.verifierEtapeAdherent('contact', {})).length, 'contact facultatif');
    t.vrai(!!C.verifierEtapeAdherent('paiement', {adhesion: true}).modeAdhesion, 'mode d’adhésion demandé'); t.vrai(!!C.verifierEtapeAdherent('paiement', {carte: 'carte5'}).modeCarte, 'mode de la carte demandé');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.6 : assistants « Encaisser » et « Nouveau stage » (à la main)', function (t) {
    var d = C.vide(); d.asso.tarifs.carte10 = 100; d.asso.tarifs.adhesion = 20; d.adherents.push({id: 'a', nom: 'M', prenom: 'C', statut: 'actif'});
    t.egal(C.montantPropose(d, 'carte10'), 100, 'prix de la carte 10'); t.egal(C.montantPropose(d, 'don'), null, 'don : pas de prix proposé');
    t.egal(C.encaisserAssistant(d, {adherentId: 'a', quoi: 'carte10', mode: 'cheque', date: '2026-12-10', ref: '123'}).montant, 100, 'carte 10 : 100 €');
    t.egal(C.soldeSeances(d, 'a').achetees, 10, '10 séances'); t.egal(C.chequesARemettre(d).length, 1, 'chèque à déposer');
    t.egal(C.encaisserAssistant(d, {adherentId: 'a', quoi: 'adhesion', montant: '20,00', mode: 'especes', date: '2026-12-10'}).montant, 20, 'adhésion « 20,00 »');
    var refus = 0;
    [{adherentId: 'a', quoi: 'adhesion', mode: 'especes', date: '2026-12-11'}, {adherentId: 'a', quoi: 'carte5', mode: 'especes', montant: 0}, {adherentId: 'a', quoi: 'carte5', mode: 'especes', montant: -5}, {adherentId: 'a', quoi: 'carte5', mode: 'especes', montant: 'abc'}, {adherentId: 'a', quoi: 'carte5', mode: 'especes', montant: 100001}, {adherentId: 'a', quoi: 'cadeau', mode: 'especes'}, {adherentId: 'a', quoi: 'carte5', mode: 'carte bleue'}, {adherentId: 'x', quoi: 'carte5', mode: 'especes'}].forEach(function (v) { try { C.encaisserAssistant(d, v); } catch (x) { refus++; } });
    t.egal(refus, 8, '8 saisies impossibles refusées (adhésion en double, 0, négatif, texte, démesuré, objet ou mode inconnus, personne inconnue)');
    t.egal(C.encaisserAssistant(d, {quoi: 'don', montant: 15, mode: 'especes'}).type, 'don', 'don sans adhérent');
    var s = C.creerStageAssistant(d, {titre: ' Stage ', debut: '2027-03-20'}); t.egal(s.places + '|' + s.fin + '|' + s.prix + '|' + s.titre, '12|2027-03-20|0|Stage', 'valeurs par défaut : 12 places, un jour, gratuit');
    var r2 = 0; [{titre: '', debut: '2027-03-20'}, {titre: 'S', debut: ''}, {titre: 'S', debut: '2027-03-20', fin: '2027-03-19'}, {titre: 'S', debut: '2027-03-20', places: 0}, {titre: 'S', debut: '2027-03-20', places: 501}, {titre: 'S', debut: '2027-03-20', prix: 'abc'}].forEach(function (v) { try { C.creerStageAssistant(d, v); } catch (x) { r2++; } });
    t.egal(r2, 6, 'stage : 6 saisies impossibles refusées'); t.egal(C.creerStageAssistant(d, {titre: 'S', debut: '2027-03-20', places: 500}).places, 500, '500 places tout juste');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.6 : mise en route et rentrée (à la main, puis double calcul)', function (t) {
    var d = C.vide(), r = C.miseEnRoute(d, {asso: {nom: ' Un chemin vers Soi ', responsable: 'Sarah'}, lieux: ['Séderon', ' ', 'Sisteron'], cours: [{nom: 'Hatha', jour: 2, debut: '9:30', duree: 1000, lieu: 1, capacite: 0}, {nom: '', jour: 2, debut: '10:00'}, {nom: 'X', jour: 8, debut: '10:00'}, {nom: 'Y', jour: 3, debut: 'midi'}], tarifs: {adhesion: '25', carte5: 'abc', unite: -3}});
    t.egal(r.lieux, 2, '2 lieux (vide ignoré)'); t.egal(r.cours, 1, '1 cours valable sur 4'); t.egal(d.asso.nom, 'Un chemin vers Soi', 'nom nettoyé');
    var c = d.cours[0]; t.egal(c.debut + '|' + c.duree + '|' + c.capacite + '|' + (c.lieuId === d.lieux[1].id), '09:30|300|12|true', 'heure complétée, durée bornée, 0 place → 12 par défaut, 2e lieu');
    t.egal(d.asso.tarifs.adhesion, 25, 'adhésion 25 €'); t.egal(d.asso.tarifs.carte5, 60, 'tarif illisible ignoré'); t.egal(d.asso.tarifs.unite, 15, 'tarif négatif ignoré');
    var e = 0; try { C.miseEnRoute(C.vide(), {asso: {nom: ''}}); } catch (x) { e++; } t.egal(e, 1, 'nom de l’association obligatoire');
    /* Rentrée sans vacances : du mardi 1/9/2026 au mardi 31/8/2027 = 365 jours = 52 semaines + 1 jour → 53 mardis */
    var m0 = C.moisSaison(); try { C.moisSaison(9);
      var v = C.vide(); v.vacances = []; v.cours.push({id: 'c', nom: 'Y', jour: 2, debut: '18:30', duree: 60, actif: true, pauseVacances: true});
      t.egal(C.preparerRentree(v, '2026-2027').creees, 53, '53 mardis'); t.egal(C.preparerRentree(v, '2026-2027').creees, 0, 'deuxième fois : aucun doublon');
      /* Avec les vacances : recompte indépendant (dates UTC, vacances lues directement) */
      var w = C.vide(); w.cours.push({id: 'c', nom: 'Y', jour: 2, debut: '18:30', duree: 60, actif: true, pauseVacances: true});
      var n = 0; for (var x = Date.UTC(2026, 8, 1); x <= Date.UTC(2027, 7, 31); x += 86400000) { var dt = new Date(x); if (dt.getUTCDay() !== 2) continue; var iso = dt.toISOString().slice(0, 10); if (!w.vacances.some(function (p) { return iso >= p.debut && iso < p.fin; })) n++; }
      t.egal(C.preparerRentree(w, '2026-2027').creees, n, 'avec les vacances : ' + n + ' séances (recompte indépendant)');
      var sans = 0; try { C.preparerRentree(C.vide(), '2026-2027'); } catch (x) { sans++; } t.egal(sans, 1, 'pas de cours → message clair');
    } finally { C.moisSaison(m0); }
  }, {groupe: 'B. Double calcul'});
  Q.cas('1.6 : limites exactes des assistants et de la recherche', function (t) {
    var d = C.vide(); d.adherents.push({id: 'a', nom: 'M', prenom: 'C', statut: 'actif'});
    t.egal(C.encaisserAssistant(d, {adherentId: 'a', quoi: 'carte5', mode: 'especes', montant: 100000}).montant, 100000, '100 000 € tout juste accepté');
    var s = C.creerStageAssistant(d, {titre: 'S', debut: '2027-03-20', fin: '2027-03-20', places: 1, prix: 10000});
    t.egal(s.places + '|' + s.prix + '|' + s.fin, '1|10000|2027-03-20', '1 place, 10 000 €, fin le jour même : acceptés');
    var e = 0; try { C.creerStageAssistant(d, {titre: 'S', debut: '2027-03-20', prix: 10000.01}); } catch (x) { e++; } t.egal(e, 1, '10 000,01 € refusé');
    var m = C.vide(); C.miseEnRoute(m, {asso: {nom: 'A'}, lieux: ['L'], cours: [{nom: 'Lun', jour: 1, debut: '09:00'}, {nom: 'Dim', jour: 7, debut: '10:00'}, {nom: 'Zéro', jour: 0, debut: '10:00'}], tarifs: {unite: 0, adhesion: 10000, carte5: 10000.5}});
    t.egal(m.cours.map(function (c) { return c.nom; }).join(','), 'Lun,Dim', 'lundi (1) et dimanche (7) acceptés, jour 0 refusé');
    t.egal(m.asso.tarifs.unite + '|' + m.asso.tarifs.adhesion + '|' + m.asso.tarifs.carte5, '0|10000|60', 'tarif à 0 € et à 10 000 € gardés, au-delà ignoré');
    var r = C.chercherGuides('stage', 6);
    t.egal(r[0].id + ',' + r[1].id, 'stage,inscrire-stage', 'même score : ordre de la liste des guides');
    t.vrai(C.chercherGuides('écrans').length >= 1, 'un mot qui ne ressemble qu’au titre suffit (score 2)');
    t.egal(C.chercherGuides('lire', 6).map(function (g) { return g.id; })[0], 'texte', '« lire » → agrandir le texte');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.6 : derniers cas limites (libellés, import, arrondis)', function (t) {
    var d = C.vide(); d.adherents.push({id: 'a', nom: 'A', prenom: 'A', statut: 'actif', ficheEntree: '2026-09-01'});
    var f = {}; C.accueil(d, '2026-12-10').aFaire.forEach(function (x) { f[x.cle] = x; }); t.egal(f.adhesions.libelle, 'adhésion à régler', '1 adhésion : singulier');
    d.adherents.push({id: 'b', nom: 'B', prenom: 'B', statut: 'actif', ficheEntree: '2026-09-01'}); f = {}; C.accueil(d, '2026-12-10').aFaire.forEach(function (x) { f[x.cle] = x; }); t.egal(f.adhesions.libelle, 'adhésions à régler', '2 adhésions : pluriel');
    var x = C.vide(), r = C.importerReglages(x, JSON.stringify({contenu: 'réglages', reglages: {rappels: {essaiMin: 7, essaiMax: 7}}}));
    t.egal(C.reglage(x, 'rappels.essaiMin') + '|' + C.reglage(x, 'rappels.essaiMax'), '3|14', 'début = fin à l’import : on garde 3 et 14'); t.egal(r.refuses, 2, '2 valeurs écartées');
    t.egal(C.regler(C.vide(), 'enCours.volume', 0.555), 0.56, 'volume arrondi au centième (0,555 → 0,56)');
    t.egal(C.icsPlier('X'.repeat(73) + '𐀀'), 'X'.repeat(73) + '\r\n 𐀀', 'premier caractère hors du plan de base (U+10000, 4 octets)');
    t.egal(C.icsPlier('X'.repeat(71) + '𐀀'), 'X'.repeat(71) + '𐀀', '71 + 4 = 75 octets : pas de coupure');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.6 : bornes de l’export agenda et du pointage', function (t) {
    var d = C.vide(); d.cours.push({id: 'c', nom: 'Y', jour: 2, debut: '18:30', duree: 60});
    d.seances.push({id: 's1', coursId: 'c', date: '2026-12-01', annulee: false, presents: [], essais: []}, {id: 's0', coursId: 'c', date: '2026-11-23', annulee: false, presents: [], essais: []});
    d.stages.push({id: 'st', titre: 'S', debut: '2026-12-31', fin: '2027-01-02'}, {id: 'st2', titre: 'Après', debut: '2027-01-01'});
    var r = C.ics(d, {debut: '2026-12-01', fin: '2026-12-31', individuels: false, maintenant: '2026-12-10T00:00:00Z'});
    t.egal(r.evenements, 2, 'cours du premier jour et stage du dernier jour inclus ; la veille et le lendemain exclus');
    var f = {}; C.accueil(d, '2026-12-01').aFaire.forEach(function (x) { f[x.cle] = x; });
    t.egal(f.pointage.n + ' ' + f.pointage.libelle, '1 séance à pointer', '1 séance : singulier (celle du jour ; celle d’il y a 8 jours ne compte plus)');
  }, {groupe: 'C. Cohérence'});
  /* ================================================================
     1.7 : calendrier unique, disponibilités, formations, liaison d'agenda
     ================================================================ */
  function leve17(t, fn, re, lib) { var ok = false, m = ''; try { fn(); } catch (e) { m = e.message; ok = re.test(m); } t.vrai(ok, lib + (m && !ok ? ' (message : ' + m + ')' : ok ? '' : ' (aucune erreur)')); }
  /* Petit jeu d'essai calculé à la main (semaine du lundi 11 janvier 2027, hors vacances) */
  function jeu17() {
    var d = C.vide();
    d.lieux.push({id: 'L1', nom: 'Salle A', adresse: 'Noyers'}, {id: 'L2', nom: 'Salle B', adresse: 'Séderon'});
    d.adherents.push({id: 'a1', prenom: 'Anne', nom: 'Blanc', statut: 'actif', lieuHabituel: 'L1', mail: 'anne@exemple.fr', tel: '0600000001'}, {id: 'a2', prenom: 'Paul', nom: 'Roy', statut: 'actif', lieuHabituel: 'L2'});
    d.cours.push({id: 'c1', nom: 'Hatha', lieuId: 'L1', jour: 2, debut: '10:00', duree: 75, capacite: 10, actif: true, pauseVacances: true});
    d.individuels.push({id: 'i1', adherentId: 'a1', date: '2027-01-12', heure: '08:45', duree: 60, lieu: 'domicile', km: 30});
    d.individuels.push({id: 'i2', adherentId: 'a2', date: '2027-01-14', heure: '18:00', duree: 45, lieu: 'visio'});
    d.stages.push({id: 's1', titre: 'Stage hiver', lieu: 'Gîte', debut: '2027-01-15', fin: '2027-01-16', inscrits: [{id: 'x', adherentId: 'a2', attente: false}]});
    d.formations.push({id: 'f1', sens: 'donnee', titre: 'Chaise', lieu: 'Salle X', statut: 'prevue', prix: 90, places: 2, sessions: [{id: 'z1', date: '2027-01-12', debut: '10:30', fin: '12:00', pause: 0}, {id: 'z2', date: '2027-01-19', debut: '09:00', fin: '17:00', pause: 60}], participants: [{id: 'p1', adherentId: 'a1', nom: '', presences: {}}, {id: 'p2', adherentId: '', nom: 'Zoé Martin', presences: {}}]});
    d.formations.push({id: 'f2', sens: 'suivie', titre: 'Dos', organisme: 'Institut', statut: 'prevue', cout: 450, financement: 'perso', heuresDeclarees: 21, sessions: [{id: 'z3', date: '2027-02-01', debut: '', fin: ''}], participants: []});
    d.agendaSync.occupes = [{debut: '2027-01-12T08:00', fin: '2027-01-12T08:30'}];
    return d;
  }
  Q.cas('1.7 : heures, temps de route et durées (calculés à la main)', function (t) {
    t.egal([C.hm('9:30'), C.hm('09h'), C.hm('24:00'), C.hm('24:30'), C.hm('9:60'), C.hm(''), C.hm(null)], [570, 540, 1440, null, null, null, null], 'lecture des heures');
    t.egal([C.mh(570), C.mh(0), C.mh(1440), C.mh(-5), C.mh(5000)], ['09:30', '00:00', '24:00', '00:00', '24:00'], 'écriture des heures (bornée)');
    t.egal([C.heureFR(540), C.heureFR(570), C.heureFR(605)], ['9h', '9h30', '10h05'], 'heures à la française');
    /* 30 km aller-retour à 50 km/h : 15 km = 18 min → 20 min ; 24 km → 12 km = 14,4 min → 15 ; 7 km → 4,2 → 5 ; 100 km à 60 → 50 */
    t.egal([C.minutesTrajet(30, 50), C.minutesTrajet(24, 50), C.minutesTrajet(7, 50), C.minutesTrajet(100, 60), C.minutesTrajet(20, 60), C.minutesTrajet(0, 50), C.minutesTrajet('abc', 50), C.minutesTrajet(30, 0)], [20, 15, 5, 50, 10, 0, 0, 20], 'temps de route (aller), au 5 min supérieur');
    t.egal([C.heuresSession({debut: '09:00', fin: '12:30'}), C.heuresSession({debut: '09:00', fin: '17:00', pause: 60}), C.heuresSession({debut: '', fin: ''}), C.heuresSession({debut: '09:00', fin: '12:00', pause: 45}), C.heuresSession({debut: '14:00', fin: '14:20'})], [3.5, 7, 7, 2.25, 0.25], 'heures des sessions (journée = 7 h, au quart d’heure)');
    t.egal([C.jourLong('2027-01-01'), C.jourLong('2026-12-15'), C.jourLong('2027-02-30')], ['vendredi 1er janvier', 'mardi 15 décembre', ''], 'jour en toutes lettres');
    t.egal(C.semaineDe('2026-12-10'), ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'], 'semaine du lundi au dimanche');
    var g = C.grilleMois(2026, 8);
    t.egal([g.length, g[0][0], g[5][0], C.grilleMois(2027, 2).length, C.grilleMois(2027, 2)[0][0], C.grilleMois(2026, 12).length, C.grilleMois(2026, 13).length], [6, '2026-07-27', '2026-08-31', 4, '2027-02-01', 5, 0], 'grilles des mois (août 2026 : 6 semaines, février 2027 : 4)');
    var dj = C.disposerJour([{cle: 'a', debut: 600, fin: 700}, {cle: 'b', debut: 650, fin: 720}, {cle: 'e', debut: 610, fin: 640}, {cle: 'c', debut: 720, fin: 800}, {cle: 'j', journee: true, debut: 0, fin: 1440}]);
    t.egal(dj.map(function (e) { return e.cle + e.col + '/' + e.nbCol; }).join(' '), 'a0/2 e1/2 b1/2 c0/1', 'rendez-vous côte à côte');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.7 : tous les rendez-vous d’une semaine et leurs chevauchements', function (t) {
    var d = jeu17(), ev = C.evenements(d, '2027-01-11', '2027-01-17');
    t.egal(ev.map(function (e) { return e.cle + '@' + C.mh(e.debut); }), ['ind:i1@08:45', 'cours:c1:2027-01-12@10:00', 'form:f1:z1@10:30', 'ind:i2@18:00', 'stage:s1:2027-01-15@00:00', 'stage:s1:2027-01-16@00:00'], 'liste triée (jour puis heure)');
    var i1 = ev[0];
    t.egal([i1.trajetAvant, i1.trajetApres, i1.fin, i1.titre, i1.personnes], [20, 20, 585, 'Accompagnement — Anne B.', ['a1']], 'accompagnement à domicile : 20 min de route');
    t.egal([ev[1].lieu, ev[1].fin, ev[1].personnes], ['Salle A', 675, ['a1']], 'cours : lieu, fin, habitués du lieu');
    t.egal([ev[4].journee, ev[4].personnes], [true, ['a2']], 'stage : journée entière, inscrits');
    t.egal(C.evenements(d, '2027-01-17', '2027-01-11').length + C.evenements(d, '2027-01-01', '2028-12-31').length, 0, 'période impossible ou trop longue → rien');
    var cf = C.chevauchements(d, ev);
    var txt = cf.map(function (c) { return c.genre + ':' + c.a + '/' + c.b + ':' + c.manque; });
    t.egal(txt, ['trajet:ind:i1/cours:c1:2027-01-12:5', 'chevauchement:cours:c1:2027-01-12/form:f1:z1:45', 'occupe:ind:i1/occupe:5'], 'route qui manque (5 min), chevauchement (45 min), agenda personnel (5 min)');
    t.egal(C.chevauchements(d, ev, {occupes: false}).length, 2, 'sans l’agenda personnel');
    t.egal(C.chevauchements(d, ev, {marge: 30}).filter(function (c) { return c.genre === 'trajet'; })[0].manque, 15, 'marge entre lieux de 30 min : il manque 15 min');
    var nv = C.conflitsPour(d, {date: '2027-01-12', debut: 720, fin: 780, lieuCle: 'salle'});
    t.egal(nv.map(function (c) { return c.genre + ':' + c.manque; }), ['trajet:15'], 'nouveau rendez-vous juste après la formation dans un autre lieu : 15 min manquent');
    t.egal(C.conflitsPour(d, {date: '2027-01-13', debut: 720, fin: 780}).length, 0, 'jour libre : aucun conflit');
    t.vrai(/il manque 5 min/.test(C.texteConflit(d, cf[0])) && /se chevauchent \(45 min\)/.test(C.texteConflit(d, cf[1])) && /agenda personnel/.test(C.texteConflit(d, cf[2])), 'phrases claires');
    d.formations[0].statut = 'annulee';
    t.egal(C.chevauchements(d, C.evenements(d, '2027-01-12', '2027-01-12'), {occupes: false}).length, 1, 'formation annulée : plus de chevauchement');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.7 : créneaux libres (double calcul minute par minute)', function (t) {
    var d = jeu17();
    C.ajouterDisponibilite(d, {jour: 2, debut: '8:00', fin: '19:00'});
    C.ajouterDisponibilite(d, {jour: 4, debut: '17:00', fin: '20:00'});
    var l = C.creneauxLibres(d, '2027-01-11', '2027-01-17', {duree: 60});
    /* À la main : mardi 12 pris de 8h à 12h15 (agenda 8h-8h30, route + accompagnement 8h25-10h05, cours 9h45-11h30, formation 10h15-12h15) ; jeudi 14 : visio 18h-18h45 */
    t.egal(l.map(function (c) { return c.date + ' ' + C.mh(c.debut) + '-' + C.mh(c.fin); }), ['2027-01-12 12:15-19:00', '2027-01-14 17:00-18:00', '2027-01-14 18:45-20:00'], 'créneaux libres de la semaine');
    /* Double calcul : tableau de 1440 minutes par jour */
    var marge = 15;
    function libresMinutes(date) {
      var m = []; for (var i = 0; i < 1440; i++) m.push(false);
      d.disponibilites.forEach(function (z) { if (+z.jour === C.jourSemaine(date)) for (var i = C.hm(z.debut); i < C.hm(z.fin); i++) m[i] = true; });
      C.evenements(d, date, date).forEach(function (e) { if (e.annule) return; var a = e.journee ? 0 : e.debut - Math.max(e.trajetAvant, e.lieuCle ? marge : 0), b = e.journee ? 1440 : e.fin + Math.max(e.trajetApres, e.lieuCle ? marge : 0); for (var i = Math.max(0, a); i < Math.min(1440, b); i++) m[i] = false; });
      C.occupesDuJour(d, date).forEach(function (o) { for (var i = o.debut; i < o.fin; i++) m[i] = false; });
      var out = [], deb = -1; for (i = 0; i <= 1440; i++) { if (i < 1440 && m[i]) { if (deb < 0) deb = i; } else if (deb >= 0) { if (i - deb >= 60) out.push(date + ' ' + C.mh(deb) + '-' + C.mh(i)); deb = -1; } }
      return out;
    }
    var dc = []; for (var j = '2027-01-11'; j <= '2027-01-17'; j = C.ajouterJours(j, 1)) dc = dc.concat(libresMinutes(j));
    t.egal(l.map(function (c) { return c.date + ' ' + C.mh(c.debut) + '-' + C.mh(c.fin); }), dc, 'même résultat par les deux méthodes');
    t.egal(C.creneauxLibres(d, '2027-01-11', '2027-01-17', {duree: 90}).length, 1, 'pour 1 h 30 : un seul créneau');
    t.egal(C.creneauxLibres(d, '2027-01-12', '2027-01-12', {duree: 60, maintenant: '2027-01-12T15:20'}).map(function (c) { return C.mh(c.debut); }), ['15:20'], 'aujourd’hui : seulement après l’heure actuelle');
    t.egal(C.creneauxLibres(d, '2027-01-12', '2027-01-12', {duree: 60, maintenant: '2027-01-13T09:00'}).length, 0, 'jour passé : rien');
    leve17(t, function () { C.ajouterDisponibilite(d, {jour: 2, debut: '18:30', fin: '20:00'}); }, /recouvre/, 'créneau qui en recouvre un autre refusé');
    leve17(t, function () { C.ajouterDisponibilite(d, {jour: 8, debut: '9:00', fin: '10:00'}); }, /jour/, 'jour impossible refusé');
    leve17(t, function () { C.ajouterDisponibilite(d, {jour: 3, debut: '11:00', fin: '10:00'}); }, /après/, 'fin avant début refusée');
    leve17(t, function () { C.ajouterDisponibilite(d, {jour: 3, debut: '10:00', fin: '10:10'}); }, /15 minutes/, 'créneau de 10 min refusé');
    leve17(t, function () { C.ajouterDisponibilite(d, {jour: 3, debut: 'midi', fin: '14:00'}); }, /format/, 'heure illisible refusée');
    t.egal(d.disponibilites.map(function (z) { return z.jour + ' ' + z.debut; }), ['2 08:00', '4 17:00'], 'créneaux rangés, heures normalisées');
    var m = C.texteDisponibilites(d, l, {duree: 60});
    t.vrai(/Mardi 12 janvier : 12h15 – 19h/.test(m) && /Jeudi 14 janvier : 17h – 18h, 18h45 – 20h/.test(m), 'message prêt à envoyer');
    t.vrai(/aucun créneau libre/.test(C.texteDisponibilites(d, [])), 'message quand rien n’est libre');
    var s = C.texteDisposSemaine(d);
    t.vrai(/Mardi : 8h – 19h/.test(s) && /Jeudi : 17h – 20h/.test(s) && !/Anne|Paul/.test(s), 'texte pour le site, sans aucun nom');
  }, {groupe: 'B. Double calcul'});
  Q.cas('1.7 : déplacer un rendez-vous et prévenir', function (t) {
    var d = jeu17();
    var r = C.deplacer(d, 'cours:c1:2027-01-12', '2027-01-13', '11:00');
    var s = d.seances.filter(function (x) { return x.coursId === 'c1'; })[0];
    t.egal([s.date, s.dateOrigine, s.heure, r.apres.date, r.apres.debut, r.cle], ['2027-01-13', '2027-01-12', '11:00', '2027-01-13', 660, 'cours:c1:2027-01-12'], 'une seule séance déplacée, repère inchangé');
    t.egal([C.heureSeance(d, s), new Date(C.debutSeance(d, s)).getHours(), C.accueil(d, '2027-01-13').prochainCours.heure, C.heureSeance(d, {coursId: 'c1'}), C.heureSeance(d, null)], ['11:00', 11, '11:00', '10:00', ''], 'la nouvelle heure sert partout (annulation tardive, accueil)');
    C.genererSeances(d, '2027-01-11', '2027-01-26');
    t.egal(d.seances.filter(function (x) { return x.coursId === 'c1'; }).map(function (x) { return x.date; }).sort(), ['2027-01-13', '2027-01-19', '2027-01-26'], 'pas de doublon à la date d’origine en créant les séances');
    t.egal(C.evenements(d, '2027-01-12', '2027-01-12').filter(function (e) { return e.type === 'cours'; }).length, 0, 'plus de cours le mardi');
    t.vrai(C.evenement(d, 'cours:c1:2027-01-12').deplace, 'marqué « déplacé »');
    var m = C.messageDeplacement(d, r);
    t.vrai(/^Bonjour Anne,/.test(m.texte) && /le cours « Hatha » du mardi 12 janvier à 10h passe au mercredi 13 janvier à 11h\./.test(m.texte) && /Salle A/.test(m.texte), 'message prêt');
    t.egal(m.destinataires.map(function (x) { return x.mail; }), ['anne@exemple.fr'], 'destinataires');
    leve17(t, function () { C.deplacer(d, 'cours:c1:2027-01-12', '2027-01-19'); }, /déjà une séance/, 'jamais deux séances du même cours le même jour');
    C.deplacer(d, 'cours:c1:2027-01-12', '2027-01-12', '10:00');
    t.egal([s.date, s.dateOrigine, s.heure], ['2027-01-12', undefined, undefined], 'remis à sa place : plus de trace');
    r = C.deplacer(d, 'stage:s1:2027-01-15', '2027-01-22');
    t.egal([d.stages[0].debut, d.stages[0].fin, r.cle], ['2027-01-22', '2027-01-23', 'stage:s1:2027-01-22'], 'stage entier décalé d’une semaine');
    r = C.deplacer(d, 'form:f1:z1', '2027-01-14', '14:00');
    t.egal([d.formations[0].sessions[0].date, d.formations[0].sessions[0].debut, d.formations[0].sessions[0].fin], ['2027-01-14', '14:00', '15:30'], 'session de formation : même durée');
    r = C.deplacer(d, 'ind:i2', '2027-01-15');
    t.egal([d.individuels[1].date, d.individuels[1].heure], ['2027-01-15', '18:00'], 'sans heure : l’heure est gardée');
    t.vrai(/^Bonjour Paul,/.test(C.messageDeplacement(d, r).texte) && /notre séance/.test(C.messageDeplacement(d, r).texte), 'message à une personne');
    leve17(t, function () { C.deplacer(d, 'ind:i2', '2027-02-30'); }, /Date impossible/, 'date impossible');
    leve17(t, function () { C.deplacer(d, 'ind:i2', '2027-01-15', '25:00'); }, /Heure impossible/, 'heure impossible');
    leve17(t, function () { C.deplacer(d, 'ind:i2', '2027-01-15', '23:30'); }, /après minuit/, 'fin après minuit refusée');
    leve17(t, function () { C.deplacer(d, 'ind:zz', '2027-01-15'); }, /introuvable/, 'rendez-vous inconnu');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.7 : formations données et suivies', function (t) {
    var d = jeu17(), f = d.formations[0];
    /* Double calcul des heures : 10h30-12h = 1,5 h ; 9h-17h moins 1 h de pause = 7 h */
    t.egal(C.heuresFormation(f), 8.5, 'heures prévues');
    t.egal(C.heuresFormation(d.formations[1]), 21, 'formation suivie : heures de l’attestation');
    d.formations[1].heuresDeclarees = ''; t.egal(C.heuresFormation(d.formations[1]), 7, 'sans heures données : une journée = 7 h');
    leve17(t, function () { C.inscrireFormation(d, f, {nom: 'Léa'}); }, /complète/, 'formation complète (2 places)');
    f.places = 4;
    leve17(t, function () { C.inscrireFormation(d, f, {adherentId: 'a1'}); }, /déjà/, 'adhérent déjà inscrit');
    leve17(t, function () { C.inscrireFormation(d, f, {nom: 'zoé MARTIN'}); }, /déjà/, 'même nom déjà inscrit');
    leve17(t, function () { C.inscrireFormation(d, f, {nom: 'X', mail: 'pas-un-mail'}); }, /e-mail/, 'e-mail impossible');
    leve17(t, function () { C.inscrireFormation(d, f, {}); }, /Choisissez/, 'personne vide');
    leve17(t, function () { C.inscrireFormation(d, d.formations[1], {nom: 'X'}); }, /donnez/, 'pas de participants pour une formation suivie');
    var p3 = C.inscrireFormation(d, f, {adherentId: 'a2'});
    t.egal([f.participants.length, C.nomParticipant(d, p3), C.nomParticipant(d, f.participants[1])], [3, 'Paul Roy', 'Zoé Martin'], 'inscription et noms');
    C.pointerFormation(f, 'p1', 'z1', true); C.pointerFormation(f, 'p1', 'z2', true); C.pointerFormation(f, 'p2', 'z2', true); C.pointerFormation(f, 'p2', 'z2', false); C.pointerFormation(f, 'p2', 'z1', true);
    t.egal([C.heuresParticipant(f, f.participants[0]), C.heuresParticipant(f, f.participants[1]), C.heuresParticipant(f, p3)], [8.5, 1.5, 0], 'heures suivies par participant');
    t.egal(C.pointerFormation(f, 'zz', 'z1', true), null, 'participant inconnu');
    var a = C.attestation(d, f, f.participants[1]);
    t.egal([a.stagiaire, a.du, a.au, a.heuresPrevues, a.heuresSuivies, a.assiduite], ['Zoé Martin', '2027-01-12', '2027-01-19', 8.5, 1.5, 18], 'attestation : 1,5 h sur 8,5 h (18 %)');
    t.vrai(/atteste que Zoé Martin a suivi la formation « Chaise » du 12\/01\/2027 au 19\/01\/2027 \(lieu : Salle X\), soit 1,5 h de formation sur 8,5 h prévues\./.test(a.texte), 'texte de l’attestation');
    t.egal(C.emargement(d, f).map(function (x) { return x.presences.join(','); }), ['true,true', 'true,false', 'false,false'], 'feuille d’émargement');
    var b = C.budgetFormation(d, f);
    t.egal([b.participants, b.placesRestantes, b.recettesPrevues, b.encaisse, b.reste], [3, 1, 270, 0, 270], 'budget avant paiement');
    C.payerFormation(d, f, 'p2', 'cheque', '2027-01-10', '123');
    C.payerFormation(d, f, 'p2', 'cheque', '2027-01-10', '123');
    b = C.budgetFormation(d, f);
    t.egal([b.encaisse, b.reste, d.paiements.length, d.paiements[0].formationId, f.participants[1].paye], [90, 180, 1, 'f1', true], 'paiement encaissé une seule fois');
    leve17(t, function () { C.payerFormation(d, f, 'p1', 'troc'); }, /Mode/, 'mode de paiement obligatoire');
    leve17(t, function () { C.creerFormation(d, {titre: ' ', sessions: [{date: '2027-01-01'}]}); }, /titre/, 'titre obligatoire');
    leve17(t, function () { C.creerFormation(d, {titre: 'X', sessions: []}); }, /au moins une date/, 'au moins une date');
    leve17(t, function () { C.creerFormation(d, {titre: 'X', sessions: [{date: '2027-01-01', debut: '12:00', fin: '10:00'}]}); }, /après/, 'fin avant début');
    leve17(t, function () { C.creerFormation(d, {titre: 'X', sessions: [{date: '2027-01-01', debut: '10:00'}]}); }, /heure de fin/, 'heure de fin oubliée');
    leve17(t, function () { C.creerFormation(d, {titre: 'X', sessions: [{date: '2027-01-01', debut: '10:00', fin: '11:00', pause: 60}]}); }, /pause/, 'pause plus longue que la session');
    leve17(t, function () { C.creerFormation(d, {titre: 'X', places: 501, sessions: [{date: '2027-01-01'}]}); }, /places/, 'places démesurées');
    leve17(t, function () { C.creerFormation(d, {titre: 'X', prix: -5, sessions: [{date: '2027-01-01'}]}); }, /Montant/, 'prix négatif');
    leve17(t, function () { C.creerFormation(d, {id: 'f1', titre: 'Chaise', places: 2, participants: f.participants, sessions: f.sessions}); }, /gardez au moins 3/, 'pas moins de places que de participants');
    var n = C.creerFormation(d, {titre: 'Nouvelle', sens: 'bizarre', sessions: [{date: '2027-03-02', debut: '9:00', fin: '12:00'}, {date: '2027-03-01'}], prix: '45,5'});
    t.egal([n.sens, n.sessions[0].date, n.sessions[1].debut, n.prix, n.statut, n.financement], ['donnee', '2027-03-01', '09:00', 45.5, 'prevue', 'perso'], 'nouvelle formation : sens, dates rangées, heures et prix normalisés');
    var avant = d.formations.length;
    C.creerFormation(d, {id: 'f1', titre: 'Chaise (bis)', places: 4, participants: f.participants, sessions: [f.sessions[1]]});
    t.egal([d.formations.length, f.titre, Object.keys(f.participants[0].presences)], [avant, 'Chaise (bis)', ['z2']], 'modifier : même fiche, présences d’une date retirée effacées');
    var bi = C.bilanFormationsSuivies(d, '2026-09-01', '2027-08-31');
    t.egal([bi.nombre, bi.heures, bi.cout, bi.parFinancement.perso], [1, 7, 450, 450], 'bilan de la formation continue');
    d.formations[1].statut = 'annulee'; t.egal(C.bilanFormationsSuivies(d, '2026-09-01', '2027-08-31').nombre, 0, 'formation annulée hors bilan');
    d.formations[1].statut = 'prevue'; t.egal(C.bilanFormationsSuivies(d, '2027-09-01', '2028-08-31').nombre, 0, 'autre saison hors bilan');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.7 : ce qui part vers Google Agenda ou Outlook', function (t) {
    var d = jeu17(), R0 = {elements: Object.keys(C.ELEMENTS_AGENDA), noms: false};
    var v = C.evenementsAgenda(d, '2027-01-11', '2027-01-17', R0);
    t.egal(Object.keys(v), ['ind:i1', 'cours:c1:2027-01-12', 'form:f1:z1', 'ind:i2', 'stage:s1:2027-01-15', 'stage:s1:2027-01-16'], 'rendez-vous envoyés');
    t.egal([v['ind:i1'].titre, v['ind:i1'].lieu, v['cours:c1:2027-01-12'].lieu, v['form:f1:z1'].titre], ['Séance individuelle', 'À domicile', 'Salle A, Noyers', 'Chaise (formation)'], 'sans nom par défaut');
    t.vrai(JSON.stringify(v).indexOf('Anne') < 0 && JSON.stringify(v).indexOf('anne@') < 0, 'aucun nom ni e-mail envoyé');
    t.egal(C.evenementsAgenda(d, '2027-01-11', '2027-01-17', {elements: ['individuels'], noms: true})['ind:i1'].titre, 'Séance individuelle — Anne B.', 'avec les noms si demandé');
    t.egal(Object.keys(C.evenementsAgenda(d, '2027-01-11', '2027-01-17', {elements: ['stages'], noms: false})).length, 2, 'seulement ce qui est coché');
    t.egal([v['stage:s1:2027-01-15'].journee, v['stage:s1:2027-01-15'].finDate, v['ind:i1'].debut, v['ind:i1'].fin, v['ind:i1'].finDate], [true, '2027-01-16', '08:45', '09:45', '2027-01-12'], 'heures de début et de fin');
    var g = C.versGoogle('ind:i1', v['ind:i1']), gs = C.versGoogle('stage:s1:2027-01-15', v['stage:s1:2027-01-15']);
    t.egal([g.summary, g.start.dateTime, g.end.dateTime, g.start.timeZone, g.extendedProperties.private.carnetCle, gs.start.date, gs.end.date], ['Séance individuelle', '2027-01-12T08:45:00', '2027-01-12T09:45:00', 'Europe/Paris', 'ind:i1', '2027-01-15', '2027-01-16'], 'format Google');
    var o = C.versOutlook('ind:i1', v['ind:i1']), os = C.versOutlook('stage:s1:2027-01-15', v['stage:s1:2027-01-15']);
    t.egal([o.subject, o.start.dateTime, o.start.timeZone, o.isAllDay, o.location.displayName, os.isAllDay, os.start.dateTime, os.end.dateTime], ['Séance individuelle', '2027-01-12T08:45:00', 'Romance Standard Time', false, 'À domicile', true, '2027-01-15T00:00:00', '2027-01-16T00:00:00'], 'format Outlook');
    d.individuels[0].annule = true; t.vrai(!C.evenementsAgenda(d, '2027-01-11', '2027-01-17', R0)['ind:i1'], 'rendez-vous annulé : retiré de l’agenda'); d.individuels[0].annule = false;
    var e1 = C.empreinte(v['ind:i1']), e2 = C.empreinte(Object.assign({}, v['ind:i1'], {debut: '09:00'}));
    t.vrai(e1 !== e2 && e1 === C.empreinte(Object.assign({}, v['ind:i1'])), 'empreinte : change avec l’heure, stable sinon');
    var liens = {'ind:i1': {id: 'g1', empreinte: e1, date: '2027-01-12'}, 'cours:c1:2027-01-12': {id: 'g2', empreinte: 'vieux', date: '2027-01-12'}, 'ind:zz': {id: 'g3', empreinte: 'x', date: '2027-01-13'}, 'ind:loin': {id: 'g4', empreinte: 'x', date: '2026-06-01'}};
    var df = C.diffAgenda(liens, v, '2027-01-11', '2027-01-17');
    t.egal([df.creer.length, df.modifier, df.supprimer, df.inchanges], [4, ['cours:c1:2027-01-12'], ['ind:zz'], 1], 'différences (le passé lointain n’est jamais touché)');
    var op = C.operationsSynchro(liens, v, [{id: 'g1', cle: 'ind:i1'}, {id: 'g2', cle: 'cours:c1:2027-01-12'}, {id: 'g9', cle: 'cours:c1:2027-01-12'}, {id: 'g3', cle: 'ind:zz'}, {id: 'perso', cle: ''}]);
    t.egal(op.ops.map(function (x) { return x.op + ':' + x.cle + ':' + (x.id || '') + (x.doublon ? ':doublon' : ''); }), ['supprimer:cours:c1:2027-01-12:g9:doublon', 'modifier:cours:c1:2027-01-12:g2', 'creer:form:f1:z1:', 'creer:ind:i2:', 'creer:stage:s1:2027-01-15:', 'creer:stage:s1:2027-01-16:', 'supprimer:ind:zz:g3'], 'opérations d’après le contenu réel du calendrier (doublon retiré, ajout à la main respecté)');
    t.egal(Object.keys(op.liens).sort(), ['cours:c1:2027-01-12', 'ind:i1'], 'liens repris');
    var plan = {voulus: v};
    d.agendaSync.liens = op.liens;
    var n = C.noterSynchro(d, plan, [{op: 'supprimer', cle: 'cours:c1:2027-01-12', ok: true, doublon: true}, {op: 'modifier', cle: 'cours:c1:2027-01-12', id: 'g2', ok: true}, {op: 'creer', cle: 'form:f1:z1', id: 'g5', ok: true}, {op: 'creer', cle: 'ind:i2', ok: false, erreur: 'x'}, {op: 'supprimer', cle: 'ind:zz', ok: true}], '2027-01-10T10:00:00Z');
    t.egal([n.crees, n.modifies, n.supprimes, n.erreurs, Object.keys(d.agendaSync.liens).sort(), d.agendaSync.liens['cours:c1:2027-01-12'].empreinte === C.empreinte(v['cours:c1:2027-01-12'])], [1, 1, 2, 1, ['cours:c1:2027-01-12', 'form:f1:z1', 'ind:i1'], true], 'résultat noté (le doublon retiré ne fait pas oublier l’original)');
    var p = C.planSynchro(d, '2027-01-10', {elements: Object.keys(C.ELEMENTS_AGENDA), jours: 5});
    t.egal([p.du, p.au], ['2027-01-03', '2027-01-24'], 'fenêtre : 7 jours avant, au moins 14 jours après');
    t.egal(C.planSynchro(d, '2027-01-10', {elements: [], jours: 9999}).au, '2028-01-10', 'fenêtre : au plus un an');
    t.egal([C.heureParis('2026-12-15T09:00:00Z'), C.heureParis('2026-07-15T09:00:00Z'), C.heureParis('2026-03-29T00:30:00Z'), C.heureParis('2026-03-29T01:30:00Z'), C.heureParis('2026-12-15T10:00:00+01:00')], ['2026-12-15T10:00', '2026-07-15T11:00', '2026-03-29T01:30', '2026-03-29T03:30', '2026-12-15T10:00'], 'heure de Paris (hiver, été, nuit du changement d’heure)');
    t.egal([C.heureParis('2026-12-15T10:00:00.0000000', 'Europe/Paris'), C.heureParis('2026-12-15T09:00:00.0000000', 'UTC'), C.heureParis('n’importe quoi'), C.heureParis(null)], ['2026-12-15T10:00', '2026-12-15T10:00', null, null], 'heures d’Outlook');
    t.egal(C.lireOccupes('google', {calendars: {primary: {busy: [{start: '2026-12-15T12:00:00Z', end: '2026-12-15T13:00:00Z'}, {start: '2026-12-15T08:00:00Z', end: '2026-12-15T09:00:00Z'}, {start: 'x', end: 'y'}]}, moi: {busy: [{start: '2026-12-15T15:00:00Z', end: '2026-12-15T16:00:00Z'}]}}}, 'moi'), [{debut: '2026-12-15T09:00', fin: '2026-12-15T10:00'}, {debut: '2026-12-15T13:00', fin: '2026-12-15T14:00'}], 'occupé Google (rangé, sans notre calendrier)');
    t.egal(C.lireOccupes('outlook', {value: [{showAs: 'free', start: {dateTime: '2026-12-15T09:00:00', timeZone: 'Europe/Paris'}, end: {dateTime: '2026-12-15T10:00:00', timeZone: 'Europe/Paris'}}, {showAs: 'busy', categories: ['Un chemin vers Soi'], start: {dateTime: '2026-12-15T11:00:00', timeZone: 'Europe/Paris'}, end: {dateTime: '2026-12-15T12:00:00', timeZone: 'Europe/Paris'}}, {showAs: 'tentative', start: {dateTime: '2026-12-15T14:00:00', timeZone: 'Europe/Paris'}, end: {dateTime: '2026-12-15T15:00:00', timeZone: 'Europe/Paris'}}]}).length, 1, 'occupé Outlook (sans le « libre » ni nos propres rendez-vous)');
    t.egal(C.lireOccupes('outlook', {value: [{showAs: 'busy', categories: ['Carnet de Soi'], start: {dateTime: '2026-12-15T11:00:00', timeZone: 'Europe/Paris'}, end: {dateTime: '2026-12-15T12:00:00', timeZone: 'Europe/Paris'}}, {showAs: 'busy', categories: ['Perso'], start: {dateTime: '2026-12-15T14:00:00', timeZone: 'Europe/Paris'}, end: {dateTime: '2026-12-15T15:00:00', timeZone: 'Europe/Paris'}}]}).length, 1, '1.22 : rendez-vous de l’ancien nom (« Carnet de Soi ») reconnus comme les nôtres');
    d.agendaSync.occupes = [{debut: '2027-01-12T22:00', fin: '2027-01-13T02:00'}, {debut: 'bidon', fin: 3}];
    t.egal([C.occupesDuJour(d, '2027-01-12'), C.occupesDuJour(d, '2027-01-13')], [[{debut: 1320, fin: 1440}], [{debut: 0, fin: 120}]], 'occupé sur deux jours, entrée abîmée ignorée');
    C.oublierLiaison(d); t.egal([d.agendaSync.liens, d.agendaSync.occupes, d.agendaSync.calendrierId], [{}, [], ''], 'délier : tout est oublié');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.7 : réglages du calendrier et migration v7', function (t) {
    var d = C.vide(), r = C.reglages(d);
    t.egal([r.calendrier.vue, r.calendrier.heureDebut, r.calendrier.vitesse, r.calendrier.margeLieux, r.agenda.fournisseur, r.agenda.noms, r.agenda.elements.length], ['semaine', 7, 50, 15, 'aucun', false, 5], 'valeurs de départ (noms jamais envoyés par défaut)');
    t.egal(C.couleurType(d, 'cours'), '#4A7C6F', 'couleur des cours'); t.egal(C.couleurType(d, 'occupe'), '#9AA0A6', 'couleur de l’occupé'); t.egal(C.couleurType(d, 'bizarre'), '#9AA0A6', 'type inconnu');
    C.regler(d, 'calendrier.couleurCours', '#123456'); t.egal(C.couleurType(d, 'cours'), '#123456', 'couleur réglée');
    leve17(t, function () { C.verifierReglage('calendrier.couleurStage', 'rouge'); }, /Couleur/, 'couleur impossible');
    leve17(t, function () { C.verifierReglage('calendrier.vitesse', 19); }, /entre 20 et 110/, 'vitesse hors bornes');
    leve17(t, function () { C.verifierReglage('agenda.fournisseur', 'yahoo'); }, /Choix/, 'agenda inconnu');
    leve17(t, function () { C.verifierReglage('agenda.elements', 'cours'); }, /Liste/, 'liste attendue');
    t.egal(C.verifierReglage('agenda.elements', ['stages', 'x', 'stages', 'cours']), ['stages', 'cours'], 'éléments filtrés');
    t.egal(C.verifierReglage('calendrier.margeLieux', 17), 15, 'marge arrondie aux 5 min');
    var v = C.migrer({version: 6, adherents: [], agendaSync: 'abîmé', formations: [{titre: 'a', sessions: [{date: '2026-01-01'}], participants: [{nom: 'b'}]}], disponibilites: 'x'});
    t.egal([v.version, typeof v.agendaSync.liens, Array.isArray(v.agendaSync.occupes), Array.isArray(v.disponibilites), !!v.formations[0].sessions[0].id, !!v.formations[0].participants[0].id, v.formations[0].sens, v.formations[0].statut, typeof v.formations[0].participants[0].presences], [C.VERSION_DONNEES, 'object', true, true, true, true, 'donnee', 'prevue', 'object'], 'ancienne sauvegarde complétée');
    var w = C.migrer({version: 5}); t.egal([w.formations, w.disponibilites, w.agendaSync.fournisseur], [[], [], ''], 'sauvegarde 1.4 : listes vides');
  }, {groupe: 'C. Cohérence', etat: true});
  Q.cas('1.7 : cas limites du calendrier', function (t) {
    t.egal([C.hm('9:59'), C.hm('23:59'), C.hm('0:00')], [599, 1439, 0], 'minutes limites');
    var d = jeu17();
    /* Personne réservée ET habituée du lieu : comptée une fois */
    d.seances.push({id: 'sx', coursId: 'c1', date: '2027-01-12', annulee: false, presents: [], essais: [], reserves: ['a1'], attente: [], desistements: []});
    t.egal(C.evenement(d, 'cours:c1:2027-01-12').personnes, ['a1'], 'personne comptée une fois');
    t.egal(C.evenement(d, 'cours:c1:2027-01-13'), null, 'rendez-vous qui n’existe pas ce jour-là');
    /* Cours qui commence un jour donné : ce jour-là compte */
    d.cours.push({id: 'c2', nom: 'Doux', lieuId: 'L2', jour: 3, debut: '18:00', duree: 60, actif: true, debutPeriode: '2027-01-13', finPeriode: '2027-01-20'});
    t.egal(C.evenements(d, '2027-01-06', '2027-01-27').filter(function (e) { return e.ref.id === 'c2'; }).map(function (e) { return e.date; }), ['2027-01-13', '2027-01-20'], 'premier et dernier jour de la période du cours inclus');
    t.egal(C.evenements(d, '2027-01-16', '2027-01-16').map(function (e) { return e.cle; }), ['stage:s1:2027-01-16'], 'stage qui finit le premier jour affiché');
    /* Occupé qui commence pile à la fin de la route : pas de conflit */
    d.agendaSync.occupes = [{debut: '2027-01-12T12:00', fin: '2027-01-12T12:30'}, {debut: '2027-01-12T07:00', fin: '2027-01-12T08:25'}];
    t.egal(C.chevauchements(d, C.evenements(d, '2027-01-12', '2027-01-12')).filter(function (c) { return c.genre === 'occupe'; }).length, 0, 'occupé collé, sans recouvrement');
    t.egal(C.soustraireIntervalles([{debut: 0, fin: 100}], [{debut: 0, fin: 50}]), [{debut: 50, fin: 100}], 'retrait au début, sans morceau vide');
    t.egal(C.soustraireIntervalles([{debut: 0, fin: 100}], [{debut: 50, fin: 100}]), [{debut: 0, fin: 50}], 'retrait à la fin, sans morceau vide');
    t.egal(C.soustraireIntervalles([{debut: 0, fin: 100}], [{debut: 20, fin: 30}, {debut: 100, fin: 120}]), [{debut: 0, fin: 20}, {debut: 30, fin: 100}], 'retrait au milieu ; occupé collé ignoré');
    var e = C.vide();
    C.ajouterDisponibilite(e, {jour: 7, debut: '10:00', fin: '10:15'}); C.ajouterDisponibilite(e, {jour: 1, debut: '14:00', fin: '15:00'}); C.ajouterDisponibilite(e, {jour: 1, debut: '09:00', fin: '10:00'}); C.ajouterDisponibilite(e, {jour: 1, debut: '10:00', fin: '11:00'});
    t.egal(e.disponibilites.map(function (z) { return z.jour + ' ' + z.debut; }), ['1 09:00', '1 10:00', '1 14:00', '7 10:00'], 'lundi et dimanche, 15 min exactement, créneaux collés acceptés et rangés');
    /* Stage avec horaires : décalé en gardant sa durée */
    d.stages.push({id: 's2', titre: 'Atelier', debut: '2027-01-14', fin: '2027-01-14', heureDebut: '14:00', heureFin: '17:00', inscrits: []});
    C.deplacer(d, 'stage:s2:2027-01-14', '2027-01-21', '09:30');
    t.egal([d.stages[1].debut, d.stages[1].fin, d.stages[1].heureDebut, d.stages[1].heureFin], ['2027-01-21', '2027-01-21', '09:30', '12:30'], 'atelier déplacé avec ses 3 h');
    /* Deux sessions le même jour : rangées par heure */
    var f = C.creerFormation(d, {titre: 'Journée', sessions: [{date: '2027-02-02', debut: '14:00', fin: '17:00'}, {date: '2027-02-02', debut: '09:00', fin: '12:00'}]});
    t.egal(f.sessions.map(function (s) { return s.debut; }), ['09:00', '14:00'], 'matin puis après-midi');
    t.egal(C.bilanFormationsSuivies(d, '2027-02-01', '2027-02-01').nombre + C.bilanFormationsSuivies(d, '2027-01-25', '2027-02-01').nombre + C.bilanFormationsSuivies(d, '2027-02-02', '2027-03-01').nombre, 2, 'bilan : formation du premier ou du dernier jour comprise');
    var dj = C.disposerJour([{cle: 'a', debut: 600, fin: 700}, {cle: 'b', debut: 650, fin: 720}, {cle: 'e', debut: 610, fin: 640}, {cle: 'x', debut: 640, fin: 660}]);
    t.egal(dj.map(function (z) { return z.cle + z.col + '/' + z.nbCol; }).join(' '), 'a0/3 e1/3 x1/3 b2/3', 'place libérée réutilisée');
    /* Rendez-vous jusqu'à minuit */
    d.individuels.push({id: 'i9', adherentId: 'a2', date: '2027-01-13', heure: '23:00', duree: 60, lieu: 'visio'});
    var v = C.evenementsAgenda(d, '2027-01-13', '2027-01-13', {elements: ['individuels'], noms: false})['ind:i9'];
    t.egal([v.fin, v.finDate], ['00:00', '2027-01-14'], 'fin à minuit = le lendemain à 0 h');
    t.egal(C.empreinte({titre: 'A', date: '2027-01-01', debut: '09:00', fin: '10:00', finDate: '2027-01-01', journee: false, lieu: '', description: 'x'}), 'n9c5cz', 'empreinte figée (non-régression)');
    t.egal(C.lireOccupes('google', {calendars: {primary: {busy: [{start: '2026-12-15T12:00:00Z', end: '2026-12-15T12:00:00Z'}]}}}, ''), [], 'moment occupé de durée nulle ignoré');
    /* Limites supplémentaires (test du test) */
    var k = C.vide();
    k.stages.push({id: 'z', titre: 'Z', debut: '2027-03-03', fin: '2027-03-03', heureDebut: '10:00', heureFin: '10:00'});
    k.individuels.push({id: 'w', adherentId: '', date: '2027-03-03', heure: '09:00', duree: 60, lieu: 'visio'});
    t.egal(C.evenements(k, '2027-03-03', '2027-03-03').map(function (z) { return z.cle + (z.journee ? ':journée' : ''); }), ['stage:z:2027-03-03:journée', 'ind:w'], 'horaires vides (10h–10h) = journée, placée avant les heures');
    var X = {cle: 'a', date: '2027-03-04', debut: 600, fin: 630, journee: false, lieuCle: '', trajetAvant: 0, trajetApres: 0}, Y = {cle: 'b', date: '2027-03-04', debut: 600, fin: 660, journee: false, lieuCle: '', trajetAvant: 0, trajetApres: 0};
    t.egal(C.chevauchements(k, [X, Y], {occupes: false}).map(function (c) { return c.a + '/' + c.b + ':' + c.manque; }), ['a/b:30'], 'même heure de début : le plus court d’abord');
    var P = {cle: 'p', date: '2027-03-04', debut: 600, fin: 660, journee: false, lieuCle: 'l:1', trajetAvant: 0, trajetApres: 0}, Qx = {cle: 'q', date: '2027-03-04', debut: 675, fin: 700, journee: false, lieuCle: 'l:2', trajetAvant: 0, trajetApres: 0};
    t.egal(C.chevauchements(k, [P, Qx], {occupes: false, marge: 15}).length, 0, 'écart exactement suffisant : pas d’alerte');
    t.egal(C.chevauchements(k, [P, Qx], {occupes: false, marge: 16}).map(function (c) { return c.genre + ':' + c.manque; }), ['trajet:1'], 'il manque 1 minute');
    leve17(t, function () { C.creerFormation(k, {titre: 'X', sessions: [{date: '2027-01-01', debut: '10:00', fin: '10:00'}]}); }, /après/, 'début = fin refusé');
    t.egal(C.heuresFormation({sens: 'suivie', heuresDeclarees: 0, sessions: [{debut: '', fin: ''}]}), 0, '0 heure déclarée reste 0');
    t.egal(C.disposerJour([{cle: 'p', debut: 600, fin: 630}, {cle: 'q', debut: 600, fin: 700}]).map(function (z) { return z.cle + z.col; }).join(' '), 'q0 p1', 'même début : le plus long à gauche');
    C.ajouterDisponibilite(k, {jour: 3, debut: '08:00', fin: '12:00'});
    k.individuels.push({id: 'v', adherentId: '', date: '2027-03-03', heure: '11:00', duree: 60, lieu: 'domicile', km: 30});
    k.individuels = k.individuels.filter(function (x) { return x.id !== 'w'; }); k.stages = [];
    t.egal(C.creneauxLibres(k, '2027-03-03', '2027-03-03', {duree: 60}).map(function (c) { return C.mh(c.debut) + '-' + C.mh(c.fin); }), ['08:00-10:40'], 'libre jusqu’au départ (20 min de route avant 11h)');
    var a1 = C.vide(); a1.adherents.push({id: 'e3', prenom: 'A', nom: 'X', statut: 'essai', dateEssai: '2027-01-07'});
    var ff = {}; C.accueil(a1, '2027-01-10').aFaire.forEach(function (x) { ff[x.cle] = x; });
    t.egal(ff.rappels && ff.rappels.libelle, 'rappel à envoyer', 'un seul rappel : singulier');
    leve17(t, function () { C.ajouterDisponibilite(C.vide(), {jour: 3, debut: '10:00', fin: '10:00'}); }, /après/, 'créneau sans durée refusé');
    var z = C.vide(); z.lieux.push({id: 'L'}); z.cours.push({id: 'c', nom: 'C', lieuId: 'L', jour: 3, debut: '10:00', duree: 60, actif: true}); z.seances.push({id: 's', coursId: 'c', date: '2027-03-03', reserves: ['p', 'p'], presents: [], essais: []});
    t.egal(C.evenement(z, 'cours:c:2027-03-03').personnes, ['p'], 'réservation en double comptée une fois');
    z.formations = [{id: 'f', titre: 'F', sens: 'donnee', sessions: [{id: 'x', date: '2027-03-03', debut: '10:00', fin: '10:00'}], participants: []}];
    t.egal(C.evenement(z, 'form:f:x').journee, true, 'session sans durée = journée');
    t.egal(C.diffAgenda({'ind:x': {id: '1', empreinte: 'e', date: '2027-03-31'}, 'ind:y': {id: '2', empreinte: 'e', date: '2027-03-01'}}, {}, '2027-03-01', '2027-03-31').supprimer, ['ind:x', 'ind:y'], 'premier et dernier jour de la fenêtre : retirés de l’agenda');
    var zi = C.ics(z, {debut: '2027-02-01', fin: '2027-03-03', stages: false, individuels: false, maintenant: '2027-01-01T00:00:00Z'});
    t.egal(zi.evenements, 2, 'séance et formation du dernier jour incluses dans l’export agenda');
    t.vrai(/SUMMARY:F \(formation\)/.test(zi.texte), 'titre de la formation dans l’agenda');
    var ic = C.vide(); ic.individuels.push({id: 'u', adherentId: '', date: '2027-01-10', heure: '10:00', duree: 60}, {id: 'u2', adherentId: '', date: '2027-01-09', heure: '10:00', duree: 60});
    t.egal(C.ics(ic, {debut: '2027-01-10', fin: '2027-01-20', stages: false, formations: false, maintenant: '2027-01-01T00:00:00Z'}).evenements, 1, 'accompagnement du premier jour inclus, la veille exclue');
  }, {groupe: 'C. Cohérence'});
  Q.cas('Cas limites anciens (stage, rappels d’essai, CSV, export agenda)', function (t) {
    var d = C.vide();
    var st = {id: 's', inscrits: [{id: 'a', attente: false}, {id: 'b', attente: false}]};
    t.egal([C.desinscrireStage(d, st, 'a'), st.inscrits.length], [null, 1], 'désinscription sans liste d’attente');
    d.adherents.push({id: 'e3', prenom: 'A', nom: 'X', statut: 'essai', dateEssai: '2027-01-07'}, {id: 'e2', prenom: 'B', nom: 'Y', statut: 'essai', dateEssai: '2027-01-08'}, {id: 'e14', prenom: 'C', nom: 'Z', statut: 'essai', dateEssai: '2026-12-27'}, {id: 'e13', prenom: 'D', nom: 'W', statut: 'essai', dateEssai: '2026-12-28'});
    t.egal(C.rappels(d, '2027-01-10').filter(function (x) { return x.type === 'essai'; }).map(function (x) { return x.adherentId; }), ['e3', 'e13'], 'relance d’essai : de 3 jours inclus à 14 jours exclus');
    var c = C.lireCSV('nom;ville\r\nAnne;Apt\r\n\r\nPaul;"Sault\r\nnord"\rLéa;Gap');
    t.egal(c.lignes, [['Anne', 'Apt'], ['Paul', 'Sault\nnord'], ['Léa', 'Gap']], 'CSV avec fins de ligne Windows, Mac et ligne vide');
    d.formations = [{id: 'f', titre: 'T', sens: 'donnee', sessions: [{id: 'z', date: '2027-01-10', debut: '', fin: ''}, {id: 'y', date: '2027-01-20', debut: '09:00', fin: '10:00'}, {id: 'w', date: '2027-01-21', debut: '09:00', fin: '10:00'}]}];
    t.egal(C.ics(d, {debut: '2027-01-10', fin: '2027-01-20', stages: false, individuels: false, maintenant: '2027-01-01T00:00:00Z'}).evenements, 2, 'formations : premier et dernier jour inclus dans l’export agenda');
  }, {groupe: 'C. Cohérence'});
  /* ================================================================
     1.8 : WhatsApp
     ================================================================ */
  Q.cas('1.8 : numéros et liens WhatsApp (à la main)', function (t) {
    t.egal(['06 37 71 09 00', '06.37.71.09.00', '+33 6 37 71 09 00', '0033637710900', '+33 (0)6 37 71 09 00', '+41 79 123 45 67', '04 92 00 00 00', '0637', '06 37 71 09 00 00', 'abc', '', null].map(C.numeroWhatsApp),
      ['33637710900', '33637710900', '33637710900', '33637710900', '33637710900', '41791234567', '33492000000', '', '', '', '', ''], 'numéros convertis au format international');
    t.egal(C.lienWhatsApp('06 37 71 09 00', 'Bonjour Anne, à jeudi ?'), 'https://wa.me/33637710900?text=Bonjour%20Anne%2C%20%C3%A0%20jeudi%20%3F', 'lien vers une personne, texte encodé');
    t.egal([C.lienWhatsApp('', 'Cours annulé'), C.lienWhatsApp(null, ''), C.lienWhatsApp('12', 'x'), C.lienWhatsApp('06 37 71 09 00', '')], ['https://wa.me/?text=Cours%20annul%C3%A9', 'https://wa.me/', '', 'https://wa.me/33637710900'], 'sans numéro : choisir le groupe ; numéro impossible : rien');
    t.egal(decodeURIComponent(C.lienWhatsApp('', new Array(3101).join('a')).split('=')[1]).length, 3000, 'message coupé à 3 000 caractères');
    t.egal(C.joignablesWhatsApp([{tel: '06 37 71 09 00'}, {tel: ''}, {tel: '12'}, null, {tel: '+33 7 00 00 00 01'}]).length, 2, 'personnes joignables');
    var d = C.vide();
    t.egal(C.reglages(d).aide.whatsapp, '', 'pas de numéro par défaut (jamais dans le code)');
    C.regler(d, 'aide.whatsapp', ' 06 11 22 33 44 '); t.egal(C.reglages(d).aide.whatsapp, '06 11 22 33 44', 'numéro de la personne qui aide réglé');
    leve17(t, function () { C.regler(d, 'aide.whatsapp', '06 11'); }, /WhatsApp attendu/, 'numéro incomplet refusé');
    C.regler(d, 'aide.whatsapp', ''); t.egal(C.reglages(d).aide.whatsapp, '', 'numéro effacé');
    t.vrai(C.chercherGuides('envoyer un message whatsapp')[0].id === 'whatsapp', 'Comment faire : WhatsApp');
    t.egal(C.GUIDES[C.GUIDES.length - 1].id, 'aide', '« Je suis bloquée » reste la dernière question');
  }, {groupe: 'A. Valeurs de référence'});
  /* ================================================================
     1.9 — Recentrage sur le yoga et rubrique « Le yoga »
     ================================================================ */
  Q.cas('1.9 : plus de massages ni de « mode de vie »', function (t) {
    var F = G.CDS_FICHES || [], L = G.CDS_LIVRES || [], R = G.CDS_RESSOURCES || [];
    var txt = JSON.stringify([F.map(function (f) { return [f.titre, f.cat]; }), L.map(function (l) { return [l.titre, l.cat]; }), R.map(function (r) { return [r.titre, r.cat]; })]);
    t.vrai(!/massag|réflexo|reflexo|aliment|hydrat/i.test(txt), 'aucune fiche, aucun livre, aucune ressource de massage ou d’alimentation');
    t.vrai(!F.some(function (f) { return f.cat === 'massage' || f.cat === 'vie'; }), 'catégories massage et vie retirées');
    ['fi-seance-hatha', 'fi-huit-membres', 'fi-yamas', 'fi-textes-hatha', 'fi-bandhas', 'fi-mudras', 'fi-bhramari', 'fi-kapalabhati', 'fi-sitali', 'fi-trataka'].forEach(function (id) { t.vrai(F.some(function (f) { return f.id === id; }), 'nouvelle fiche ' + id); });
    t.egal(G.CDS_CATEGORIES_RETIREES.massage + ',' + G.CDS_CATEGORIES_RETIREES.vie, 'yoga,yoga', 'fiches personnelles des anciennes catégories rangées en yoga');
    t.vrai(!C.MODELES_FLYER.massage && C.MODELES_FLYER.hatha === 'Atelier Hatha yoga', 'modèle de flyer « Atelier Hatha yoga » à la place du massage');
    t.egal(C.MODELES_FLYER.meditation, 'Atelier pranayama et méditation', 'atelier méditation recentré');
    var d = C.exemple(), x = C.nouveauFlyer(d, 'massage', {}), y = C.nouveauFlyer(d, 'hatha', {});
    var tx = function (f) { return f.recto.blocs.map(function (b) { return b.texte || ''; }).join('|'); };
    t.egal(tx(x).replace(/b-[a-z0-9]+/g, ''), tx(y).replace(/b-[a-z0-9]+/g, ''), 'un ancien appel « massage » donne l’atelier Hatha yoga');
    t.vrai(/Atelier Hatha yoga/.test(tx(y)), 'titre de l’atelier');
    t.vrai(G.PUB.HASHTAGS_BASE.indexOf('#bienetre') < 0 && G.PUB.HASHTAGS_BASE.indexOf('#hathayoga') >= 0, 'mots-dièse recentrés sur le yoga');
    var KAP = F.filter(function (f) { return f.id === 'fi-kapalabhati'; })[0];
    t.vrai(/grossesse/.test(JSON.stringify(KAP.sections)) && /tension élevée/.test(JSON.stringify(KAP.sections)), 'kapalabhati : précautions grossesse et tension');
  }, {groupe: 'C. Cohérence'});

  Q.cas('1.9 : lexique des yogas — repères vérifiés', function (t) {
    var Y = G.CDS_YOGA, p = function (id) { return Y.parId(id); };
    t.vrai(Y.STYLES.length >= 28, Y.STYLES.length + ' styles');
    t.egal(Y.verifier().join(' ; '), '', 'contenu cohérent (origine, textes, bienfaits, échelles, styles proches)');
    /* Repères recopiés à la main depuis les sources (décembre 2026) */
    t.vrai(/XVᵉ/.test(JSON.stringify(Y.HATHA)) && /Svatmarama/.test(p('hatha').origine.textes), 'Hatha Yoga Pradipika : XVᵉ siècle, Svatmarama');
    t.vrai(/Amṛtasiddhi/.test(p('hatha').origine.textes) && /Dattātreyayogaśāstra/.test(p('hatha').origine.textes), 'premiers textes du hatha');
    t.vrai(/1957/.test(p('sivananda').origine.epoque) && /1959/.test(p('sivananda').origine.epoque) && /Montréal/.test(p('sivananda').origine.epoque), 'Sivananda : 1957, Montréal 1959');
    t.vrai(/1948/.test(p('ashtanga').origine.epoque) && /Pattabhi Jois/.test(p('ashtanga').origine.fondateur), 'Ashtanga : Pattabhi Jois, 1948');
    t.vrai(/Paulie Zink/.test(p('yin').origine.fondateur) && /Grilley/.test(p('yin').origine.fondateur), 'Yin : Paulie Zink, Paul Grilley');
    t.egal(p('jivamukti').origine.epoque, '1984', 'Jivamukti : 1984'); t.egal(p('anusara').origine.epoque, '1997', 'Anusara : 1997'); t.egal(p('rire').origine.epoque, '1995', 'Yoga du rire : 1995');
    t.vrai(/1963-1964/.test(p('satyananda').origine.epoque) && /Satyananda/.test(p('nidra').origine.fondateur), 'Bihar 1963-1964, yoga nidra de Satyananda');
    t.vrai(/Lasater/.test(p('restauratif').origine.fondateur) && /Iyengar/.test(p('restauratif').origine.fondateur), 'Restauratif : J. H. Lasater, élève d’Iyengar');
    t.vrai(/1966/.test(p('iyengar').origine.epoque) && /Desikachar/.test(p('viniyoga').origine.fondateur), 'Iyengar 1966, Viniyoga : Desikachar');
    t.vrai(p('bikram').chaleur && Y.STYLES.filter(function (s) { return s.chaleur; }).length === 1, 'seul le Bikram / hot yoga se pratique au chaud');
    t.vrai(p('hatha').vedette && p('therapie').vedette, 'Hatha yoga et yoga thérapie mis en avant');
    t.vrai(Y.PRANAYAMA.length >= 12 && Y.ASANAS.length >= 18 && Y.MOTS.length >= 45, 'pranayama, postures et mots');
    var F = {}; (G.CDS_FICHES || []).forEach(function (f) { F[f.id] = 1; });
    t.vrai(Y.STYLES.concat(Y.PRANAYAMA).every(function (s) { return !s.fiche || F[s.fiche]; }), 'chaque lien vers une fiche existe');
    t.vrai(Y.ASANAS.every(function (a) { return G.PICTOS && G.PICTOS.liste[a.picto]; }), 'chaque posture a son dessin');
    var ids = {}; t.vrai(Y.PRANAYAMA.concat(Y.ASANAS).every(function (x) { var ok = !ids[x.id]; ids[x.id] = 1; return ok && x.nom && x.precautions; }), 'identifiants uniques et précautions');
    t.vrai(C.chercherGuides('différents yogas')[0].id === 'yoga', 'Comment faire : expliquer les yogas');
    t.egal(C.GUIDES[C.GUIDES.length - 1].id, 'aide', '« Je suis bloquée » reste la dernière question');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.9 : recherche et filtres du lexique (double calcul)', function (t) {
    var Y = G.CDS_YOGA, S = Y.STYLES, ids = function (l) { return l.map(function (s) { return s.id; }).join(','); };
    /* Refait à part : filtres écrits à la main */
    var lents = S.filter(function (s) { return s.rythme <= 2; }), dyn = S.filter(function (s) { return s.rythme >= 4; });
    t.egal(ids(Y.chercher({rythme: 'lent'})), ids(lents), 'styles lents');
    t.egal(ids(Y.chercher({rythme: 'dynamique'})), ids(dyn), 'styles dynamiques');
    t.egal(ids(Y.chercher({doux: true, interieur: true})), ids(S.filter(function (s) { return s.intensite <= 2 && s.interieur >= 4; })), 'doux et très méditatifs');
    t.egal(ids(Y.chercher({famille: 'voie'})), 'hatha,raja,karma,bhakti,jnana,tantra', 'grandes voies');
    t.egal(Y.chercher({}).length, S.length, 'sans filtre : tous');
    t.egal(ids(Y.chercher({q: 'KRISHNAMACHARYA'})), 'iyengar,ashtanga,viniyoga,therapie', 'majuscules ignorées');
    t.egal(ids(Y.chercher({q: 'montreal'})), 'sivananda', 'accents ignorés (Montréal)');
    t.egal(ids(Y.chercher({q: 'chaleur salle'})), ids(Y.chercher({q: 'salle chaleur'})), 'ordre des mots indifférent');
    t.egal(Y.chercher({q: 'zzzz'}).length, 0, 'mot inconnu');
    t.egal(ids(Y.chercher({q: 'karma'})), 'karma', 'mot au tout début du texte');
    t.egal(ids(Y.chercher({q: 'chaise', famille: 'doux'})), 'chaise', 'mot + famille');
    t.egal(Y.chercher({rythme: 'lent', famille: 'dynamique'}).length, 0, 'filtres contradictoires → rien');
    t.egal(Y.barre(3), '●●●○○', 'échelle 3/5'); t.egal(Y.barre(0), '○○○○○', 'échelle 0'); t.egal(Y.barre(9), '●●●●●', 'échelle bornée à 5'); t.egal(Y.barre(-2), '○○○○○', 'échelle bornée à 0'); t.egal(Y.barre('x'), '○○○○○', 'valeur invalide'); t.egal(Y.barre(2.6), '●●●○○', 'arrondi');
    t.egal(ids(Y.comparer(['yin', 'inconnu', 'hatha'])), 'yin,hatha', 'comparaison : styles inconnus ignorés'); t.egal(Y.comparer().length, 0, 'comparaison vide');
    t.egal(Y.chercherMot('PRANA').map(function (m) { return m.mot; }).join(','), 'Prana,Pranayama', 'mot sanskrit (majuscules)');
    t.egal(Y.chercherMot('').length, Y.MOTS.length, 'tous les mots'); t.egal(Y.chercherMot('relaxation').length, 2, 'cherche aussi dans le sens');
    t.egal(Y.sansAccents('Énergie Ā'), 'energie a', 'accents retirés');
    t.egal(Y.parId('nexistepas'), null, 'style inconnu');
    /* verifier détecte un contenu abîmé */
    var s = S[0], sauve = s.rythme; s.rythme = 7; var pb = Y.verifier(); s.rythme = sauve; t.vrai(pb.length === 1 && /hors échelle/.test(pb[0]), 'échelle hors 1–5 détectée');
    var b = s.bienfaits; s.bienfaits = ['un seul']; pb = Y.verifier(); s.bienfaits = b; t.vrai(/bienfaits/.test(pb.join()), 'bienfaits trop courts détectés');
    var e = s.enBref; s.enBref = 'Ce yoga guérit tout.'; pb = Y.verifier(); s.enBref = e; t.vrai(/promesse médicale/.test(pb.join()), 'promesse médicale détectée');
    var pr = s.procheDe; s.procheDe = ['fantome']; pb = Y.verifier(); s.procheDe = pr; t.vrai(/proche inconnu/.test(pb.join()), 'lien vers un style inconnu détecté');
    var fa = s.famille; s.famille = 'zz'; pb = Y.verifier(); s.famille = fa; t.vrai(/famille inconnue/.test(pb.join()), 'famille inconnue détectée');
    S.push(S[1]); pb = Y.verifier(); S.pop(); t.vrai(/double/.test(pb.join()), 'identifiant en double détecté');
    t.egal(Y.verifier().length, 0, 'contenu remis en état');
  }, {groupe: 'B. Double calcul'});

  /* ================================================================
     1.10 — Matériel de yoga : catalogue, inventaire, besoins
     ================================================================ */
  Q.cas('1.10 : catalogue et prix relevés du matériel', function (t) {
    var Y = G.CDS_YOGA, M = Y.MATERIEL;
    t.egal(M.map(function (m) { return m.id; }).join(','), 'tapis,brique,sangle,couverture,bolster,zafu,banc,chaise,autre', 'liste du matériel');
    t.egal(Y.RELEVE_PRIX, '2026-12-11', 'date du relevé des prix');
    /* Prix recopiés à la main depuis les pages des vendeurs le 11/12/2026 */
    t.egal(Y.offre('tapis', 'eco').prix, 9.99, 'tapis Kimjaly 4 mm'); t.egal(Y.offre('tapis', 'haut').prix, 149.99, 'Manduka PROlite');
    t.egal(Y.offre('brique', 'eco').prix, 5.99, 'brique mousse'); t.egal(Y.offre('brique', 'milieu').prix, 10.99, 'brique liège'); t.egal(Y.offre('brique', 'haut').prix, 32.99, 'Manduka Lean Cork');
    t.egal(Y.offre('sangle', 'eco').prix, 7.99, 'sangle Kimjaly'); t.egal(Y.offre('bolster', 'eco').prix, 34.99, 'bolster Decathlon'); t.egal(Y.offre('zafu', 'eco').prix, 29.99, 'zafu Omm Yoga');
    t.egal(Y.offre('banc', 'haut').prix, 55.21, 'gamme absente → offre la moins chère'); t.egal(Y.offre('chaise', 'eco'), null, 'pas d’offre'); t.egal(Y.offre('inconnu', 'eco'), null, 'type inconnu');
    t.egal(JSON.stringify(Y.ecartPrix('brique')), '{"min":5.99,"max":32.99}', 'écart de prix des briques'); t.egal(Y.ecartPrix('chaise'), null, 'écart sans offre');
    t.vrai(M.every(function (m) { return m.offres.every(function (o) { return Y.GAMMES[o.gamme] && o.prix > 0 && /^https:\/\//.test(o.url) && o.produit && o.vendeur; }); }), 'offres complètes (gamme, prix, lien https)');
    t.vrai(M.every(function (m) { return m.nom && m.role && m.conseil && ['indispensable', 'conseille', 'option'].indexOf(m.besoin) >= 0 && m.parEleve >= 0; }), 'fiches du matériel complètes');
    t.egal(M.filter(function (m) { return m.besoin === 'indispensable'; }).map(function (m) { return m.id; }).join(), 'tapis', 'seul le tapis est indispensable');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.10 : inventaire et besoins d’un cours (double calcul)', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    var d = C.vide();
    t.vrai(Array.isArray(d.materiel) && d.version === C.VERSION_DONNEES && C.VERSION_DONNEES >= 8, 'données avec inventaire (version 8 et plus)');
    var a = C.ajouterMateriel(d, {type: 'tapis', quantite: '8', prix: '9,99', etat: 'bon'});
    t.egal(a.nom, 'Tapis de yoga', 'nom par défaut'); t.egal(a.quantite, 8, 'quantité lue'); t.egal(a.prix, 9.99, 'prix avec virgule');
    C.ajouterMateriel(d, {type: 'tapis', nom: 'Vieux', quantite: 2, etat: 'remplacer'});
    C.ajouterMateriel(d, {type: 'brique', quantite: 5, etat: 'use', prix: 10.99});
    var z = C.ajouterMateriel(d, {type: 'truc', nom: '  Enceinte ', quantite: '', etat: 'cassé'});
    t.egal(z.type + '|' + z.nom + '|' + z.quantite + '|' + z.etat + '|' + z.prix, 'autre|Enceinte|1|bon|null', 'valeurs par défaut sûres');
    t.egal(C.materielUtilisable(d, 'tapis'), 8, 'le matériel à remplacer ne compte pas'); t.egal(C.materielUtilisable(d, 'brique'), 5, 'l’usé compte encore');
    var v = C.valeurMateriel(d);
    t.egal(v.total, 134.87, 'valeur : 8 × 9,99 + 5 × 10,99 = 134,87'); t.egal(v.pieces, 16, 'pièces'); t.egal(v.aRemplacer, 2, 'à remplacer'); t.egal(v.sansPrix, 3, 'sans prix');
    /* Besoins pour 10 élèves + l'enseignante, petit budget — refait à la main :
       tapis 11 - 8 = 3 × 9,99 = 29,97 ; briques 22 - 5 = 17 × 5,99 = 101,83 ; sangles 11 × 7,99 = 87,89 ; couvertures 11, sans prix → 219,69 */
    var b = C.besoinsMateriel(d, 10, {gamme: 'eco', avecProf: true});
    t.egal(b.personnes, 11, 'personnes');
    t.egal(b.lignes.map(function (l) { return l.type + ':' + l.besoin + '/' + l.dispo + '/' + l.manque; }).join(' '), 'tapis:11/8/3 brique:22/5/17 sangle:11/0/11 couverture:11/0/11', 'besoins ligne par ligne');
    t.egal(b.total, C.arrondi(3 * 9.99 + 17 * 5.99 + 11 * 7.99), 'total estimé'); t.egal(b.total, 219.69, 'total à la main');
    t.egal(b.sansPrix.join(), 'Couverture', 'couvertures sans prix signalées');
    var dc = C.vide(); C.ajouterMateriel(dc, {type: 'couverture', quantite: 3}); t.egal(C.besoinsMateriel(dc, 3, {}).sansPrix.length, 0, 'couvertures suffisantes : rien à signaler');
    var bh = C.besoinsMateriel(d, '4', {gamme: 'haut', options: true});
    t.egal(bh.lignes.map(function (l) { return l.type; }).join(), 'tapis,brique,sangle,couverture,bolster,zafu', 'options ajoutées');
    t.egal(bh.lignes[0].manque, 0, 'assez de tapis'); t.egal(bh.lignes[1].manque, 3, '8 briques - 5'); t.egal(bh.lignes[1].cout, 98.97, '3 × 32,99');
    t.egal(bh.total, C.arrondi(3 * 32.99 + 4 * 22.99 + 4 * 139.99 + 4 * 47), 'total haut de gamme');
    t.egal(C.besoinsMateriel(d, 0, {}).total, 0, 'aucun élève : rien'); t.egal(C.besoinsMateriel(d, 3, {gamme: 'zz'}).gamme, 'eco', 'gamme inconnue → petit budget');
    ['abc', -2, 2.5, 501, Infinity, '1e9'].forEach(function (n) { leve(function () { C.besoinsMateriel(d, n, {}); }, 'élèves refusés : ' + n); });
    ['-1', '2,5', 'x', 10001, Infinity].forEach(function (q) { leve(function () { C.ajouterMateriel(d, {type: 'tapis', quantite: q}); }, 'quantité refusée : ' + q); });
    leve(function () { C.ajouterMateriel(d, {type: 'tapis', prix: '-3'}); }, 'prix négatif refusé'); leve(function () { C.ajouterMateriel(d, {type: 'tapis', prix: 'NaN'}); }, 'prix impossible refusé');
    t.egal(d.materiel.length, 4, 'les saisies refusées n’ajoutent rien');
    C.modifierMateriel(d, a.id, {quantite: 6, etat: 'use'}); t.egal(a.quantite + a.etat + a.prix, '6use9.99', 'modification partielle');
    leve(function () { C.modifierMateriel(d, 'zz', {}); }, 'modifier un inconnu');
    var dep = C.depenseMateriel(d, a.id, 'cheque');
    t.egal(dep.montant + '|' + dep.categorie + '|' + dep.mode, '59.94|materiel|cheque', 'dépense : 6 × 9,99');
    leve(function () { C.depenseMateriel(d, z.id); }, 'dépense sans prix refusée'); leve(function () { C.depenseMateriel(d, 'zz'); }, 'dépense d’un inconnu');
    t.vrai(C.supprimerMateriel(d, z.id) && !C.supprimerMateriel(d, z.id), 'suppression une seule fois'); t.egal(d.materiel.length, 3, 'reste 3 lignes');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.10 : migration de l’inventaire', function (t) {
    var d = C.migrer({version: 7, adherents: []});
    t.vrai(Array.isArray(d.materiel) && !d.materiel.length && d.version === C.VERSION_DONNEES, 'sauvegarde 1.9 : inventaire vide créé');
    d = C.migrer({version: 8, materiel: 'abîmé'}); t.vrai(Array.isArray(d.materiel) && !d.materiel.length, 'inventaire abîmé remplacé');
    d = C.migrer({version: 8, materiel: [null, 3, {type: 'zz', quantite: '-4', etat: 'x', prix: 'abc'}, {id: 'm1', type: 'sangle', nom: 'S', quantite: 2.7, etat: 'use', prix: 8}]});
    t.egal(d.materiel.length, 2, 'lignes invalides retirées');
    var m = d.materiel[0]; t.egal([m.type, m.quantite, m.etat, m.prix, m.nom, !!m.id].join('|'), 'autre|0|bon||Petit matériel|true', 'ligne réparée');
    t.egal(d.materiel[1].quantite + '|' + d.materiel[1].id, '2|m1', 'quantité arrondie, identifiant gardé');
    var e = C.exemple(); t.vrai(e.materiel.length === 7 && C.materielUtilisable(e, 'tapis') === 8, 'données d’exemple : inventaire');
  }, {groupe: 'C. Cohérence', etat: true});

  /* ================================================================
     1.11 — Durée de vie du matériel et organisation des stages
     ================================================================ */
  Q.cas('1.11 : durée de vie du matériel', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    t.egal(C.ajouterMois('2026-01-31', 1), '2026-02-28', 'fin de mois (février)'); t.egal(C.ajouterMois('2024-01-31', 1), '2024-02-29', 'année bissextile');
    t.egal(C.ajouterMois('2026-11-15', 3), '2027-02-15', 'changement d’année'); t.egal(C.ajouterMois('2026-03-10', -4), '2025-11-10', 'en arrière');
    t.egal(G.CDS_YOGA.materielParId('tapis').dureeMois, 18, 'tapis prêtés : 18 mois (source : 6 mois à 2 ans)');
    var d = C.vide(), auj = '2026-12-11';
    var a = C.ajouterMateriel(d, {type: 'tapis', quantite: 4, achat: '2025-06-01'});
    var b = C.ajouterMateriel(d, {type: 'tapis', quantite: 3, achat: '2025-08-01'});
    var c = C.ajouterMateriel(d, {type: 'brique', quantite: 10, achat: '2026-01-01'});
    var e = C.ajouterMateriel(d, {type: 'sangle', quantite: 2});
    var f = C.ajouterMateriel(d, {type: 'tapis', quantite: 1, achat: '2020-01-01', dureeMois: '600'});
    var g = C.ajouterMateriel(d, {type: 'zafu', quantite: 1, achat: '2026-12-01', etat: 'remplacer'});
    var v = function (m) { var x = C.vieMateriel(m, auj); return x.fin + ' ' + x.statut; };
    t.egal(v(a), '2026-12-01 changer', 'acheté le 01/06/2025 + 18 mois : à changer'); t.egal(v(b), '2027-02-01 surveiller', 'fin dans moins de 6 mois : à surveiller');
    t.egal(v(c), '2030-01-01 bon', 'brique : 48 mois'); t.egal(v(e), ' inconnu', 'sans date d’achat');
    t.egal(v(f), '2070-01-01 bon', 'durée réglée à la main (garanti à vie)'); t.egal(v(g).split(' ')[1], 'changer', '« à remplacer » : à changer');
    t.egal(C.vieMateriel(a, '2026-12-01').statut, 'changer', 'le jour même : à changer'); t.egal(C.vieMateriel(b, '2026-08-01').statut, 'surveiller', 'à 6 mois pile : à surveiller'); t.egal(C.vieMateriel(b, '2026-07-31').statut, 'bon', 'la veille des 6 mois : encore bon');
    var fv = C.finsDeVie(d, auj); t.egal(fv.changer + '/' + fv.surveiller, '5/3', 'pièces à changer et à surveiller');
    /* remplacements : 12 élèves, 8 tapis utilisables ; ceux qui finissent dans les 12 mois (a, b) sortent du compte */
    t.egal(C.besoinsMateriel(d, 12, {auj: auj}).lignes[0].dispo, 8, 'tapis utilisables'); t.egal(C.besoinsMateriel(d, 12, {auj: auj, remplacements: true}).lignes[0].dispo, 1, 'avec les remplacements : 8 − 4 − 3');
    t.egal(C.besoinsMateriel(d, 12, {auj: auj, remplacements: true}).lignes[0].manque, 11, 'tapis à prévoir');
    ['0', '-3', '2,5', '601', 'x'].forEach(function (x) { leve(function () { C.ajouterMateriel(d, {type: 'tapis', dureeMois: x}); }, 'durée refusée : ' + x); });
    C.modifierMateriel(d, a.id, {dureeMois: ''}); t.egal(a.dureeMois, null, 'durée effacée : retour à l’indicatif');
    t.vrai(C.alertes(d, auj).some(function (x) { return x.type === 'materiel' && /5 pièce/.test(x.texte); }), 'alerte « matériel à changer »');
    var m = C.migrer({version: 8, materiel: [{type: 'tapis', quantite: 2, dureeMois: 'abc'}, {type: 'tapis', quantite: 1, dureeMois: 30.7}]});
    t.egal(m.materiel[0].dureeMois + '|' + m.materiel[1].dureeMois, 'null|30', 'migration : durées réparées');
    t.vrai(G.CDS_YOGA.MATERIEL.every(function (x) { return x.id === 'autre' || (x.dureeMois > 0 && x.usure); }), 'chaque type a une durée et des signes d’usure');
    var d2 = C.vide(); C.ajouterMateriel(d2, {type: 'tapis', quantite: 2, achat: '2026-06-11'}); C.ajouterMateriel(d2, {type: 'tapis', quantite: 3, achat: '2026-06-12'});
    t.egal(C.besoinsMateriel(d2, 5, {auj: auj, remplacements: true}).lignes[0].dispo, 3, 'fin de vie pile dans 12 mois : comptée à remplacer, le lendemain non');
    t.egal(C.migrer({version: 8, materiel: [{type: 'tapis', quantite: 1, dureeMois: 1}, {type: 'tapis', quantite: 1, dureeMois: 0.5}]}).materiel.map(function (x) { return x.dureeMois; }).join(), '1,', 'durée d’un mois gardée, demi-mois refusé');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.11 : prix d’un stage — tout ce qui se paie (double calcul)', function (t) {
    var d = C.exemple('2026-12-11'), st = C.parId(d.stages, 'stg-2'), r = C.prixStage(d, st);
    /* À la main : salle 150 €/j × 3 = 450 ; Sarah 150 €/j × 3 = 450 ; repas par personne 2 × 7 + 3 × 16 + 2 × 18 + 3 × 3 = 107 ;
       couchage (50 + 50 + 120) × 2 nuits = 440 pour 10 lits → 44 par lit ; Sarah nourrie et logée : 107 + 44 = 151 ; autres 30 + 40 = 70.
       Frais fixes 450 + 450 + 151 + 70 = 1 121, sur 12 places = 93,42 ; + repas 107 = 200,42 → 201 € ; seuil 1 121 / (201 − 107) = 11,9 → 12 */
    t.egal([r.jours, r.nuits, r.salle, r.honoraires, r.repasParPersonne, r.couchage.total, r.couchage.parPersonne, r.extrasIntervenants, r.autres, r.fixes].join(), '3,2,450,450,107,440,44,151,70,1121', 'frais calculés');
    t.egal(r.prixConseille, 201, 'prix conseillé'); t.egal(r.supplementHebergement, 44, 'supplément hébergement'); t.egal(r.prixAvecHebergement, 245, 'avec hébergement'); t.egal(r.seuil, 12, 'seuil');
    t.egal(r.parPersonne.salle, 37.5, 'part de salle'); t.egal(r.parPersonne.honoraires, C.arrondi(601 / 12), 'part des honoraires et frais de l’enseignante');
    t.egal(st.prix + '|' + st.prixHebergement, '201|44', 'prix appliqué dans l’exemple');
    /* Salle prêtée : plus de location */
    var pret = C.comparerLieux(d, st.id).filter(function (x) { return x.mode === 'pret'; })[0];
    t.egal(pret.salle + '|' + pret.prixConseille, '0|163', 'salle prêtée : (671 / 12) + 107 = 162,92 → 163');
    C.majOrga(d, st.id, 'lieux', st.orga.lieux[1].id, 'contrepartie', '60'); t.egal(C.comparerLieux(d, st.id)[1].salle, 60, 'prêt avec contrepartie (don)');
    /* Forfait, honoraires à l'heure, marge, arrondi, autre base */
    C.majOrga(d, st.id, 'lieux', st.orga.lieux[0].id, 'unite', 'forfait'); t.egal(C.prixStage(d, st).salle, 150, 'location au forfait');
    C.majOrga(d, st.id, 'lieux', st.orga.lieux[0].id, 'unite', 'jour');
    var sar = st.orga.intervenants[0]; C.majOrga(d, st.id, 'intervenants', sar.id, 'unite', 'heure'); C.majOrga(d, st.id, 'intervenants', sar.id, 'heures', '12'); C.majOrga(d, st.id, 'intervenants', sar.id, 'defraiement', '20'); C.majOrga(d, st.id, 'intervenants', sar.id, 'transport', '15,5');
    t.egal(C.coutIntervenant(sar, 3), 1835.5, 'honoraires à l’heure : 150 × 12 + 20 + 15,50');
    C.majOrga(d, st.id, 'intervenants', sar.id, 'unite', 'jour'); C.majOrga(d, st.id, 'intervenants', sar.id, 'heures', '0'); C.majOrga(d, st.id, 'intervenants', sar.id, 'defraiement', '0'); C.majOrga(d, st.id, 'intervenants', sar.id, 'transport', '0');
    C.majOrga(d, st.id, 'orga', '', 'marge', '10'); t.egal(C.prixStage(d, st).prixConseille, 221, 'marge 10 % : 200,42 × 1,1 = 220,46 → 221');
    C.majOrga(d, st.id, 'orga', '', 'arrondi', '5'); t.egal(C.prixStage(d, st).prixConseille, 225, 'arrondi à 5 €'); t.egal(C.prixStage(d, st).supplementHebergement, 50, 'supplément 48,40 → 50');
    C.majOrga(d, st.id, 'orga', '', 'marge', '0'); C.majOrga(d, st.id, 'orga', '', 'arrondi', '1');
    C.majOrga(d, st.id, 'orga', '', 'base', 'nombre'); C.majOrga(d, st.id, 'orga', '', 'nombre', '8'); t.egal(C.prixStage(d, st).prixConseille, Math.ceil(1121 / 8 + 107), 'réparti sur 8 personnes');
    C.majOrga(d, st.id, 'orga', '', 'base', 'inscrits'); t.egal(C.prixStage(d, st).participants, 3, 'réparti sur les inscrits');
    C.majOrga(d, st.id, 'orga', '', 'base', 'places');
    C.majOrga(d, st.id, 'orga', '', 'hebergesPrevus', '8'); t.egal(C.prixStage(d, st).couchage.parPersonne, 55, 'couchage sur 8 logés : 440 / 8'); C.majOrga(d, st.id, 'orga', '', 'hebergesPrevus', '0');
    C.majOrga(d, st.id, 'orga', '', 'repasFormule', 'aucun'); t.egal(C.prixStage(d, st).repasParPersonne, 0, 'sans repas'); C.majOrga(d, st.id, 'orga', '', 'repasFormule', 'lieu');
    t.vrai(C.prixStage(d, st, {n: 20}).capaciteDepassee, 'capacité du gîte dépassée signalée');
    var lc = st.orga.lieux.filter(function (l) { return l.id === st.orga.lieuChoisi; })[0]; t.vrai(lc && lc.capacite > 0 && !C.prixStage(d, st, {n: lc.capacite}).capaciteDepassee, 'gîte juste plein : pas dépassé');
    /* Budget avec les 3 inscrits (2 logés) : 1 121 − 44 (lit de Sarah déjà dans le couchage) + 3 × 107 + 440 = 1 838 ; recettes 3 × 201 + 2 × 44 = 691 */
    var b = C.budgetStage(d, st);
    t.egal(b.depenses, 1838, 'dépenses sans compter deux fois le lit de l’enseignante'); t.egal(b.recettesPrevues, 691, 'recettes avec suppléments'); t.egal(b.heberges, 2, 'logés');
    t.egal(C.prixInscrit(st, st.inscrits[0]) + '|' + C.prixInscrit(st, st.inscrits[2]), '245|201', 'prix par inscrit');
    t.egal(C.budgetStage(d, C.parId(d.stages, 'stg-1')).depenses, 390, 'stage sans organisation : budget inchangé');
    C.encaisserStage(d, st, st.inscrits[0].id, 100, 'cheque', '2027-01-05'); t.egal(C.budgetStage(d, st).resteAEncaisser, 591, 'reste à encaisser : 691 − 100');
    var p0 = st.prix; st.prix = 1228; t.egal(C.budgetStage(d, st).seuil, 1, 'seuil pile entier : 1 121 / (1 228 − 107) = 1'); st.prix = p0;
    var un = {id: 's1j', titre: 'Atelier', debut: '2027-03-06', fin: '2027-03-06', places: 10, depensesPrevues: [], inscrits: []}; d.stages.push(un); C.orgaStage(un);
    t.egal(un.orga.format + '|' + un.orga.nuits + '|' + un.orga.repasFormule + '|' + C.joursStage(un), 'jour|0|aucun|1', 'stage d’un jour : sans nuit ni repas par défaut');
    t.egal(C.repasTypes(d, 's1j').map(function (r) { return r.libelle; }).join(), 'Déjeuner,Collations et tisanes', 'un jour : ni petit-déjeuner ni dîner');
    t.egal(C.joursStage({debut: '2027-03-06', fin: '2027-03-01'}), 1, 'fin avant le début : 1 jour'); t.egal(C.joursStage({debut: '2027-03-06', fin: 'n’importe'}), 1, 'fin illisible : 1 jour'); t.egal(C.joursStage({debut: '2027-01-01', fin: '2027-12-31'}), 60, 'durée bornée à 60 jours');
    var vide = {id: 'sv', titre: 'Vide', debut: '2027-01-10', places: 0, depensesPrevues: [], inscrits: []}; d.stages.push(vide);
    var rv = C.prixStage(d, vide); t.vrai([rv.prixConseille, rv.fixes, rv.supplementHebergement].every(function (x) { return x === 0; }) && rv.seuil === null && rv.participants === 1, 'stage vide : zéros, pas de NaN');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.11 : organisation — saisies, chambres, tâches, régimes, duplication', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    var d = C.exemple('2026-12-11'), st = C.parId(d.stages, 'stg-2'), o = st.orga;
    [['orga', '', 'marge', '120'], ['orga', '', 'marge', 'abc'], ['orga', '', 'base', 'tous'], ['orga', '', 'nuits', '2,5'], ['orga', '', 'nuits', '61'], ['lieux', o.lieux[0].id, 'prix', '-5'], ['lieux', o.lieux[0].id, 'mode', 'achat'], ['lieux', o.lieux[0].id, 'dateLimite', '31/12/2026'],
      ['chambres', o.chambres[0].id, 'lits', '1e9'], ['programme', o.programme[0].id, 'debut', '25:00'], ['programme', o.programme[0].id, 'jour', '4'], ['repas', o.repas[0].id, 'quantite', '-1'], ['lieux', 'zz', 'prix', '3'], ['orga', '', 'inconnu', '1'], ['orga', '', 'lieuChoisi', 'zz']]
      .forEach(function (x) { leve(function () { C.majOrga(d, st.id, x[0], x[1], x[2], x[3]); }, 'refusé : ' + x[2] + ' = ' + x[3]); });
    leve(function () { C.majOrga(d, st.id, 'programme', o.programme[1].id, 'fin', '07:00'); }, 'fin avant le début refusée');
    leve(function () { C.ajouterOrga(d, st.id, 'programme', {jour: 9}); }, 'jour hors du stage refusé'); leve(function () { C.ajouterOrga(d, st.id, 'bidon', {}); }, 'liste inconnue');
    leve(function () { C.majOrga(d, 'zz', 'orga', '', 'marge', '1'); }, 'stage inconnu');
    t.egal(o.marge, 0, 'les saisies refusées ne changent rien');
    /* Chambres */
    var ch = C.ajouterOrga(d, st.id, 'chambres', {nom: 'Petite', type: 'individuelle', lits: 1, prixNuit: 40});
    var i0 = st.inscrits[0], i1 = st.inscrits[1], i2 = st.inscrits[2];
    C.placerDansChambre(d, st.id, i2.id, ch.id); t.vrai(i2.hebergement && i2.chambreId === ch.id && ch.occupants[0] === i2.id, 'placé et compté comme logé');
    leve(function () { C.placerDansChambre(d, st.id, i1.id, ch.id); }, 'chambre pleine refusée');
    C.placerDansChambre(d, st.id, i2.id, o.chambres[2].id); t.vrai(!ch.occupants.length && o.chambres[2].occupants.indexOf(i2.id) >= 0, 'changement de chambre');
    C.majOrga(d, st.id, 'inscrits', i2.id, 'hebergement', false); t.vrai(!i2.chambreId && o.chambres[2].occupants.indexOf(i2.id) < 0, 'redevenu externe : chambre libérée');
    C.retirerOrga(d, st.id, 'chambres', o.chambres[0].id); t.egal(i0.chambreId, '', 'chambre retirée : inscrit libéré');
    t.egal(C.prixStage(d, st).couchage.lits, 9, 'lits restants : 2 + 6 + 1');
    /* Lieux */
    var l2 = o.lieux[1].id; C.majOrga(d, st.id, 'orga', '', 'lieuChoisi', l2); C.retirerOrga(d, st.id, 'lieux', l2); t.egal(o.lieuChoisi, o.lieux[0].id, 'lieu choisi retiré : on revient au premier');
    /* Tâches */
    var tl = C.tachesStage(st, '2027-04-08');
    t.egal(tl.length, 12, '12 tâches'); t.egal(tl[0].libelle + '|' + tl[0].echeance, 'Réserver la salle (contrat, arrhes)|2027-04-10', 'échéance J-90 (09/07/2027 − 90 j)');
    t.vrai(tl[0].bientot && !tl[0].retard, 'à faire cette semaine'); t.vrai(C.tachesStage(st, '2027-04-11')[0].retard, 'en retard le lendemain');
    t.egal(tl[tl.length - 1].echeance, '2027-07-16', 'le bilan : 7 jours après le début');
    t.vrai(C.alertes(d, '2027-04-11').some(function (x) { return x.type === 'orga' && /en retard/.test(x.texte); }), 'alerte de tâche en retard');
    t.vrai(C.accueil(d, '2027-04-11').aFaire.some(function (x) { return x.cle === 'orga' && x.vue === 'orga'; }), '« À faire » de l’accueil');
    o.taches.forEach(function (x) { x.fait = true; }); t.vrai(!C.alertes(d, '2027-04-11').some(function (x) { return x.type === 'orga' && /tâche/.test(x.texte); }), 'tout est fait : plus d’alerte');
    t.vrai(!C.alertes(d, '2027-08-01').some(function (x) { return x.type === 'orga'; }), 'stage passé : plus d’alerte');
    o.taches[0].fait = false;
    t.vrai(C.tachesStage(st, '2027-04-03').filter(function (x) { return x.id === o.taches[0].id; })[0].bientot, 'échéance dans 7 jours pile : cette semaine');
    t.vrai(C.alertes(d, '2027-07-18').some(function (x) { return x.type === 'orga'; }) && !C.alertes(d, '2027-07-19').some(function (x) { return x.type === 'orga'; }), 'alertes jusqu’à 7 jours après la fin');
    o.taches[0].fait = true;
    C.ajouterDepense(d, {date: '2027-07-09', libelle: 'Gîte', categorie: 'stage', montant: 450}).stageId = st.id; C.ajouterDepense(d, {date: '2027-07-09', libelle: 'Repas', categorie: 'stage', montant: 321.5}).stageId = st.id;
    t.egal(C.bilanStage(d, st).depensesEnregistrees, 771.5, 'bilan : dépenses enregistrées pour ce stage');
    var bs = C.bilanStage(d, st); t.egal(bs.resultatReel, C.arrondi(bs.budget.encaisse - 771.5), 'bilan : résultat réel = encaissé − dépenses');
    var dm = C.vide(); C.ajouterMateriel(dm, {type: 'tapis', quantite: 1, etat: 'remplacer'}); var af = C.accueil(dm, '2027-01-01').aFaire.filter(function (x) { return x.cle === 'materiel'; })[0];
    t.egal(af.n + ' ' + af.libelle, '1 pièce de matériel à changer', 'accueil : une pièce (singulier)');
    C.ajouterMateriel(dm, {type: 'tapis', quantite: 1, etat: 'remplacer'}); t.egal(C.accueil(dm, '2027-01-01').aFaire.filter(function (x) { return x.cle === 'materiel'; })[0].libelle, 'pièces de matériel à changer', 'accueil : pluriel');
    var gros = {id: 'gros', titre: 'Grand', debut: '2027-05-01', places: 900, depensesPrevues: [], inscrits: []}; d.stages.push(gros); t.egal(C.materielStage(d, gros).besoins.personnes, 501, 'matériel : participants bornés à 500 (+ l’enseignante)');
    /* Régimes : gardés le temps du stage */
    C.majOrga(d, st.id, 'inscrits', i0.id, 'regime', 'Végétarien'); C.majOrga(d, st.id, 'inscrits', i1.id, 'regime', ' végétarien'); C.majOrga(d, st.id, 'inscrits', i2.id, 'regime', 'Sans gluten');
    t.egal(JSON.stringify(C.regimesStage(st)), '[{"regime":"sans gluten","nombre":1},{"regime":"végétarien","nombre":2}]', 'régimes regroupés pour le traiteur');
    t.egal(C.purgerRegimes(d, '2027-07-11'), 0, 'dernier jour du stage : gardés'); t.egal(C.purgerRegimes(d, '2027-07-12'), 3, 'le lendemain : effacés');
    t.vrai(st.inscrits.every(function (i) { return i.regime === undefined; }), 'plus aucun régime gardé');
    /* Textes */
    var txt = C.infosPratiques(d, st); t.vrai(/Gîte de Chaloux, Simiane-la-Rotonde/.test(txt) && /préparés par le lieu/.test(txt) && /draps/.test(txt) && /Jour 3 · /.test(txt), 'infos pratiques : lieu, repas, linge, programme');
    t.vrai(/245,00/.test(C.confirmationInscription(d, st, i0).replace(/\s/g, ' ')) || /245/.test(C.confirmationInscription(d, st, i0)), 'confirmation avec le prix logé');
    /* Duplication */
    var cp = C.dupliquerStage(d, st.id);
    t.egal(cp.debut + '|' + cp.fin, '2028-07-07|2028-07-09', 'un an plus tard, même jour de la semaine'); t.egal(cp.inscrits.length, 0, 'sans inscrits');
    t.vrai(cp.orga.taches.every(function (x) { return !x.fait; }) && cp.orga.chambres.every(function (c) { return !c.occupants.length; }) && cp.orga.lieux.every(function (l) { return l.statut === 'repere'; }), 'tâches, chambres et réservations remises à zéro');
    t.vrai(cp.orga.lieuChoisi === cp.orga.lieux[0].id && cp.orga.lieux[0].id !== o.lieux[0].id, 'lieu choisi recopié avec un nouvel identifiant');
    t.egal(C.prixStage(d, cp).prixConseille, C.prixStage(d, st).prixConseille, 'même prix conseillé');
    t.vrai(o.taches.every(function (x) { return x.fait; }), 'l’original n’est pas modifié');
  }, {groupe: 'C. Cohérence'});

  Q.cas('1.11 : migration de l’organisation', function (t) {
    var m = C.migrer({version: 8, stages: [{id: 's1', titre: 'A', debut: '2020-01-01', orga: 'abîmé', inscrits: [{id: 'i', regime: 'végétarien'}]}, {id: 's2', titre: 'B', debut: '2030-05-01', fin: '2030-05-02', prixHebergement: 'x', orga: {lieux: [null, {nom: 'L'}], taches: 'x'}, inscrits: [{id: 'j', regime: 'sans sel'}]}]});
    t.egal(m.version, C.VERSION_DONNEES, 'version à jour'); t.vrai(m.stages[0].orga === undefined, 'organisation abîmée retirée');
    t.vrai(m.stages[0].inscrits[0].regime === undefined && m.stages[1].inscrits[0].regime === 'sans sel', 'régimes d’un stage passé effacés, futurs gardés');
    var o = m.stages[1].orga; t.vrai(o.lieux.length === 1 && !!o.lieux[0].id && Array.isArray(o.taches) && o.base === 'places' && o.marge === 0, 'organisation complétée');
    t.egal(m.stages[1].prixHebergement, 0, 'supplément abîmé remis à 0');
    var old = C.migrer({version: 7, stages: [{id: 'x', titre: 'Ancien', inscrits: []}]}); t.vrai(old.stages[0].orga === undefined && Array.isArray(old.materiel), 'sauvegarde 1.9 : stages intacts');
  }, {groupe: 'C. Cohérence', etat: true});

  /* ================================================================
     1.12 — Options : HelloAsso, suivi en yoga thérapie, assistant
     ================================================================ */
  Q.cas('1.12 : options et paiement en ligne HelloAsso', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    var d = C.exemple('2026-12-11'), st = C.parId(d.stages, 'stg-2');
    t.egal(['helloasso', 'therapie', 'assistant'].map(function (k) { return C.optionActive(d, k); }).join(), 'false,false,false', 'options décochées au départ');
    var lien = 'https://www.helloasso.com/associations/un-chemin-vers-soi/evenements/seminaire-ete-2027';
    C.lienStageHelloAsso(d, 'stg-2', lien); C.regler(d, 'helloasso.lienAdhesion', ' https://www.helloasso.com/associations/un-chemin-vers-soi/adhesions/a ');
    t.egal(C.liensPaiement(d, 'stage', st).length, 0, 'option décochée : aucun lien proposé');
    t.vrai(C.infosPratiques(d, st).indexOf('helloasso') < 0, 'option décochée : messages inchangés');
    C.regler(d, 'options.helloasso', true);
    t.egal(C.reglages(d).helloasso.lienAdhesion, 'https://www.helloasso.com/associations/un-chemin-vers-soi/adhesions/a', 'lien nettoyé');
    t.egal(C.liensPaiement(d, 'stage', st).map(function (x) { return x.url; }).join(), lien, 'lien du stage');
    t.egal(C.liensPaiement(d, 'tout').length, 1, 'liens de l’association (adhésion seule renseignée)');
    var ip = C.infosPratiques(d, st); t.vrai(ip.indexOf(lien) > 0 && ip.indexOf(lien) < ip.indexOf('Au plaisir'), 'lien dans les infos pratiques, avant la signature');
    t.vrai(C.confirmationInscription(d, st, st.inscrits[0]).indexOf(lien) > 0, 'lien dans la confirmation');
    t.vrai(C.nouveauFlyer(d, 'stage', {stageId: 'stg-2', format: 'A5'}).recto.blocs.some(function (b) { return b.type === 'qr' && b.cible === lien; }), 'QR code du flyer vers la billetterie');
    t.vrai(C.nouveauFlyer(d, 'stage', {stageId: 'stg-1', format: 'A5'}).recto.blocs.some(function (b) { return b.type === 'qr' && /yoga-therapie-04/.test(b.cible); }), 'stage sans lien : QR vers le site');
    ['http://www.helloasso.com/x', 'https://helloasso.com.pirate.fr/x', 'https://exemple.fr', 'javascript:alert(1)'].forEach(function (u) { leve(function () { C.lienStageHelloAsso(d, 'stg-2', u); }, 'lien refusé : ' + u); leve(function () { C.regler(d, 'helloasso.lienDons', u); }, 'réglage refusé : ' + u); });
    t.vrai(C.lienHelloAssoValide('https://www.helloasso-sandbox.com/associations/x') && C.lienHelloAssoValide(''), 'bac à sable et lien vide acceptés');
    leve(function () { C.regler(d, 'helloasso.organisation', 'Un Chemin'); }, 'nom court mal formé refusé');
    /* Commandes → lignes d'import (centimes → euros, remboursements) */
    var cmd = [{id: 1, date: '2026-12-01T10:00:00', formSlug: 'adh', formType: 'Membership', amount: {total: 2050}, payer: {firstName: 'Lucie', lastName: 'Martin', email: 'LUCIE@EX.FR'}, items: [{name: 'Adhésion'}], payments: [{state: 'Authorized'}]},
      {id: 2, date: '2026-12-02', formSlug: 'adh', formType: 'Membership', payer: {firstName: 'Anne', lastName: 'Rey'}, payments: [{amount: 1000, state: 'Refunded'}]},
      {id: 3, date: '2026-12-03', formSlug: 'seminaire-ete-2027', formType: 'Event', amount: {total: 20100}, payer: {lastName: 'Durand', firstName: 'Paul'}, payments: [{state: 'Authorized'}, {state: 'Refunded'}]}, null];
    var csv = C.commandesVersCSV(cmd);
    t.egal(csv.lignes.length, 3, 'commandes vides ignorées');
    t.egal(csv.lignes[0].join('|'), '1|2026-12-01|Martin|Lucie|lucie@ex.fr|20,50|Adhésion|Payé|adh|Membership', 'commande lue (20,50 €, e-mail en minuscules)');
    t.egal(csv.lignes[1][5] + '|' + csv.lignes[1][7], '10,00|Remboursé ou annulé', 'remboursé : total des paiements, statut');
    t.egal(csv.lignes[2][7], 'Payé', 'un paiement autorisé suffit');
    var gr = C.formulairesHelloAsso(d, csv);
    t.egal(gr.map(function (g) { return g.formulaire + ':' + g.objet + ':' + g.stageId + ':' + g.total + ':' + g.nouvelles; }).join(' '), 'adh:adhesion::30.5:2 seminaire-ete-2027:stage:stg-2:201:1', 'formulaires regroupés et reliés');
    var n0 = d.paiements.length, r = C.synchroniserHelloAsso(d, cmd, {adh: {objet: 'adhesion'}});
    t.egal(r.paiements + '/' + r.ignores, '2/1', 'synchronisation : 2 enregistrés, 1 remboursé ignoré'); t.egal(d.paiements.length, n0 + 2, 'paiements ajoutés');
    t.egal(C.synchroniserHelloAsso(d, cmd).doublons, 2, 'deuxième fois : doublons'); t.egal(d.paiements.length, n0 + 2, 'rien ajouté en double');
    t.egal(C.synchroniserHelloAsso(d, [{id: 4, formSlug: 'x', formType: 'Event', amount: {total: 100}, payer: {lastName: 'Z'}}], {}).ignores, 1, 'stage non relié : laissé de côté');
    t.egal(C.synchroniserHelloAsso(d, [{id: 5, formSlug: 'y', formType: 'Donation', amount: {total: 100}, payer: {lastName: 'Z'}}], {y: {objet: 'ignorer'}}).ignores, 1, '« ne pas enregistrer » respecté');
    t.vrai(!!d.helloasso.derniere, 'date de dernière récupération');
    /* Paiement immédiat */
    var c = C.corpsCheckout(d, {montant: '60', libelle: 'Carte de 5 séances', payeur: {prenom: 'Lucie', nom: 'Martin', email: 'l@ex.fr'}});
    t.egal([c.totalAmount, c.initialAmount, c.itemName, c.containsDonation, c.payer.firstName].join('|'), '6000|6000|Carte de 5 séances|false|Lucie', 'corps du paiement');
    t.vrai(['backUrl', 'errorUrl', 'returnUrl'].every(function (k) { return /^https:\/\/yoga-therapie-04\.fr\//.test(c[k]); }), 'retours vers le site de l’association');
    t.egal(C.corpsCheckout(d, {montant: '19,99', libelle: 'x'}).totalAmount, 1999, 'centimes sans erreur d’arrondi');
    t.egal(C.corpsCheckout(d, {montant: '5', libelle: new Array(300).join('a')}).itemName.length, 250, 'libellé coupé à 250 caractères');
    ['0', '-5', 'x', '10000,01', Infinity].forEach(function (m) { leve(function () { C.corpsCheckout(d, {montant: m, libelle: 'x'}); }, 'montant refusé : ' + m); });
    leve(function () { C.corpsCheckout(d, {montant: '5', libelle: '  '}); }, 'libellé vide refusé');
    var d2 = C.vide(); d2.asso.site = 'http://pas-sur.fr'; t.vrai(/^https:\/\/www\.helloasso\.com\//.test(C.corpsCheckout(d2, {montant: 5, libelle: 'x'}).returnUrl), 'site non https : retour vers HelloAsso');
    var a0 = d.adherents[0].id, n1 = d.paiements.length;
    t.vrai(!!C.enregistrerCheckout(d, {id: 77, montant: 60, date: '2026-12-11', objet: 'carte', adherentId: a0}), 'paiement immédiat enregistré');
    t.egal(C.enregistrerCheckout(d, {id: 77, montant: 60, date: '2026-12-11', objet: 'carte', adherentId: a0}), null, 'une seule fois');
    t.egal(d.paiements.length, n1 + 1, 'un seul paiement'); t.egal(d.paiements[d.paiements.length - 1].mode, 'enligne', 'mode « en ligne »');
    var stI = st.inscrits[1]; C.enregistrerCheckout(d, {id: 78, montant: 50, date: '2026-12-11', stageId: 'stg-2', inscritId: stI.id}); t.egal(C.verseParInscrit(d, st, stI.id), 50, 'paiement immédiat d’un stage : compté pour l’inscrit');
  }, {groupe: 'C. Cohérence'});

  Q.cas('1.12 : suivi en yoga thérapie (double calcul)', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    var T = C.therapieVide();
    leve(function () { C.nouveauSuivi(T, {}); }, 'suivi sans personne refusé');
    var s = C.nouveauSuivi(T, {nom: '  Claire  ', motif: 'Dos', accord: true, debut: '2026-09-01'});
    t.egal(s.nom + '|' + s.debut + '|' + s.accord + '|' + !!s.accordDate, 'Claire|2026-09-01|true|true', 'suivi créé');
    [['date', '01/10/2026'], ['avant', '11'], ['avant', '-1'], ['apres', '7,5'], ['avant', 'x'], ['duree', '3'], ['duree', '481']].forEach(function (x) {
      var v = {date: '2026-10-01'}; v[x[0]] = x[1]; leve(function () { C.ajouterSeanceTherapie(T, s.id, v); }, 'séance refusée : ' + x[0] + ' = ' + x[1]);
    });
    t.egal(s.seances.length, 0, 'saisies refusées : rien ajouté');
    /* Ressentis avant / après — refait à la main : avant 3, 4, 5, 6 ; après 5, 6, 7, 8 */
    [['2026-11-15', 6, 8], ['2026-10-01', 3, 5], ['2026-11-01', 5, 7], ['2026-10-15', 4, 6]].forEach(function (x) { C.ajouterSeanceTherapie(T, s.id, {date: x[0], avant: x[1], apres: String(x[2]), travail: 'bassin'}); });
    C.ajouterSeanceTherapie(T, s.id, {date: '2026-11-20', travail: 'sans note'});
    t.egal(s.seances.map(function (x) { return x.date.slice(5); }).join(), '10-01,10-15,11-01,11-15,11-20', 'séances rangées par date');
    var ev = C.evolutionSuivi(s);
    t.egal(ev.seances + '|' + ev.points.length, '5|4', 'séances et points notés');
    t.egal(ev.moyenneAvant, 4.5, 'moyenne avant : (3 + 4 + 5 + 6) / 4'); t.egal(ev.gainMoyen, 2, 'gain moyen : 2 à chaque séance');
    t.egal(ev.tendance, 2, 'tendance : (5 + 6) / 2 − (3 + 4) / 2');
    C.ajouterSeanceTherapie(T, s.id, {date: '2026-12-01', avant: 8, apres: 8}); C.ajouterSeanceTherapie(T, s.id, {date: '2026-12-15', avant: 9, apres: 9});
    ev = C.evolutionSuivi(s); t.egal(ev.tendance, Math.round(((6 + 8 + 9) / 3 - (3 + 4 + 5) / 3) * 10) / 10, 'tendance sur 6 séances : 3 dernières − 3 premières (au dixième)');
    t.egal(ev.gainMoyen, C.arrondi(Math.round(8 / 6 * 10) / 10), 'gain moyen arrondi au dixième');
    t.egal(C.evolutionSuivi({seances: []}).moyenneAvant, null, 'sans séance : rien');
    t.egal(C.evolutionSuivi({seances: [{date: '2026-01-01', avant: 2}, {date: '2026-01-02', avant: 3}, {date: '2026-01-03', avant: 4}]}).tendance, null, 'tendance à partir de 4 séances');
    t.vrai(C.retirerSeanceTherapie(T, s.id, s.seances[0].id) && s.seances.length === 6, 'séance retirée');
    /* Programme */
    leve(function () { C.ajouterAuProgramme(T, s.id, {type: 'asana', titre: ''}); }, 'programme : titre vide refusé');
    leve(function () { C.ajouterAuProgramme(T, s.id, {type: 'magie', titre: 'x'}); }, 'type inconnu refusé'); leve(function () { C.ajouterAuProgramme(T, s.id, {type: 'libre', titre: 'x', minutes: '121'}); }, 'durée trop longue refusée');
    C.ajouterAuProgramme(T, s.id, {type: 'asana', ref: 'as-marjaryasana', titre: 'Le chat et la vache', minutes: '5', consigne: '10 respirations'});
    var x2 = C.ajouterAuProgramme(T, s.id, {type: 'pranayama', ref: 'pr-abdo', titre: 'Respiration abdominale', minutes: 7.5});
    C.reglerProgramme(T, s.id, {frequence: '3 fois par semaine', conseils: 'Le matin'});
    t.egal(C.dureeProgramme(s), 12.5, 'durée du programme : 5 + 7,5');
    var txt = C.texteProgramme(s, 'Claire'); t.vrai(/^Bonjour Claire,/.test(txt) && /3 fois par semaine/.test(txt) && /1\. Le chat et la vache — 5 min\n   10 respirations/.test(txt) && /douleur/.test(txt), 'texte du programme');
    t.vrai(C.retirerDuProgramme(T, s.id, x2.id) && C.dureeProgramme(s) === 5, 'retiré du programme');
    C.majSuivi(T, s.id, {clos: true}); t.vrai(s.clos && !!s.fin, 'accompagnement terminé'); C.majSuivi(T, s.id, {accord: false}); t.vrai(!s.accord && !s.accordDate, 'accord retiré');
    leve(function () { C.majSuivi(T, s.id, {debut: '1er mai'}); }, 'date de début impossible refusée');
    var s2 = C.nouveauSuivi(T, {nom: 'Bob'}); var stt = C.statsTherapie(T); t.egal([stt.suivis, stt.actifs, stt.seances, stt.sansAccord].join(), '2,1,6,1', 'statistiques des suivis');
    C.effacerSuivi(T, s2.id); t.egal(T.suivis.length, 1, 'suivi effacé'); leve(function () { C.effacerSuivi(T, s2.id); }, 'effacer deux fois : erreur'); leve(function () { C.ajouterSeanceTherapie(T, 'zz', {date: '2026-01-01'}); }, 'suivi inconnu');
    var rep = C.verifierTherapie({suivis: [null, {id: 'a'}, {id: 'b', seances: 'x', programme: {items: 3}}]});
    t.egal(rep.suivis.length + '|' + Array.isArray(rep.suivis[1].seances) + '|' + Array.isArray(rep.suivis[1].programme.items), '2|true|true', 'suivis abîmés réparés'); t.egal(C.verifierTherapie('x').suivis.length, 0, 'contenu illisible : vide');
    ['12345', '', new Array(66).join('a')].forEach(function (c) { leve(function () { C.verifierCodeTherapie(c); }, 'code refusé : ' + c.length + ' caractères'); }); t.egal(C.verifierCodeTherapie('Lotus-2027'), 'Lotus-2027', 'code accepté');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.12 : assistant — rien de personnel envoyé à l’IA', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    var d = C.exemple('2026-12-11'); d.adherents[0].notes = 'hernie discale'; d.adherents[0].ficheEntree = '2026-09-01'; d.therapie = {v: 1, sel: 'x', iv: 'y', donnees: 'zzz'};
    var ctx = JSON.stringify(C.contexteIA(d));
    t.vrai(d.adherents.every(function (a) { return ctx.indexOf(a.nom) < 0 && (!a.mail || ctx.indexOf(a.mail) < 0) && (!a.tel || ctx.indexOf(a.tel) < 0); }), 'aucun nom, e-mail ni téléphone d’adhérent');
    t.vrai(!/hernie|zzz|ficheEntree|therapie"|regime/.test(ctx), 'ni santé, ni suivi, ni fiche d’entrée');
    t.vrai(/Séminaire d’été/.test(ctx) && /Gîte de Chaloux/.test(ctx) && /"seance":15/.test(ctx), 'contexte utile : stages, lieux, tarifs');
    t.vrai(C.TACHES_IA.length >= 12, C.TACHES_IA.length + ' tâches');
    var tous = C.TACHES_IA.map(function (x) { var v = {stage: 'stg-2', sujet: 'Fermeture à Noël', question: 'Le Hatha yoga vient d’où ?', texte: 'bonjour ,a tous', theme: 'dos', duree: '60', public: 'seniors', destinataire: 'la mairie'}; return [x.id, C.promptIA(d, x.id, v), C.modeleIA(d, x.id, v)]; });
    t.vrai(tous.every(function (x) { return x[1].length > 200 && x[2].length > 0 && !/undefined|null|NaN/.test(x[1] + x[2]); }), 'chaque tâche : demande et modèle sans trou');
    t.vrai(tous.every(function (x) { return /jamais d’avis médical/.test(x[1]) && /N’invente ni date/.test(x[1]); }), 'consignes de prudence dans chaque demande');
    t.vrai(tous.every(function (x) { return d.adherents.every(function (a) { return x[1].indexOf(a.nom) < 0; }); }), 'aucun nom d’adhérent dans les demandes');
    leve(function () { C.promptIA(d, 'ameliorer', {texte: '  '}); }, 'améliorer : texte vide refusé'); leve(function () { C.promptIA(d, 'question', {}); }, 'question vide refusée'); leve(function () { C.promptIA(d, 'zz', {}); }, 'tâche inconnue');
    t.egal(C.modeleIA(d, 'ameliorer', {texte: 'bonjour ,a tous  !Merci'}), 'bonjour, a tous ! Merci', 'correction hors ligne de la ponctuation');
    t.vrai(/^Yin yoga : /.test(C.modeleIA(d, 'question', {question: 'Quelle différence avec le yin yoga ?'})), 'réponse hors ligne : style reconnu');
    t.vrai(/^Pranayama : /.test(C.modeleIA(d, 'question', {question: 'C’est quoi le pranayama ?'})), 'réponse hors ligne : mot sanskrit');
    t.vrai(/Pas de réponse toute prête/.test(C.modeleIA(d, 'question', {question: 'Il fait beau ?'})), 'réponse hors ligne : sinon, renvoi vers « Le yoga »');
    t.vrai(/45 min|60 min/.test(C.modeleIA(d, 'seance', {theme: 'dos', duree: '60'})) && /Précautions/.test(C.modeleIA(d, 'seance', {})), 'séance hors ligne avec précautions');
    t.vrai(C.modeleIA(d, 'annonce', {stage: 'stg-2'}).indexOf('helloasso') < 0, 'annonce sans option HelloAsso : pas de lien');
    C.regler(d, 'options.helloasso', true); C.lienStageHelloAsso(d, 'stg-2', 'https://www.helloasso.com/associations/a/evenements/b');
    t.vrai(C.modeleIA(d, 'annonce', {stage: 'stg-2'}).indexOf('https://www.helloasso.com/associations/a/evenements/b') > 0, 'annonce avec le lien HelloAsso');
  }, {groupe: 'C. Cohérence'});

  Q.cas('1.12 : bornes exactes (stage, séances, tâches)', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    var d = C.exemple('2026-12-11'), st = C.parId(d.stages, 'stg-2'), r = C.prixStage(d, st);
    /* Répartition refaite à la main : salle et honoraires divisés par le nombre de participants */
    t.egal(r.parPersonne.salle, Math.round(r.salle / r.participants * 100) / 100, 'salle par personne = salle ÷ participants');
    t.egal(r.parPersonne.honoraires, Math.round((r.honoraires + r.extrasIntervenants) / r.participants * 100) / 100, 'honoraires par personne');
    var b = C.budgetStage(d, st), n = C.inscritsActifs(st).length;
    t.egal(b.coutParPersonne, Math.round(b.depenses / n * 100) / 100, 'coût par personne = dépenses ÷ inscrits');
    t.egal(b.seuil, Math.ceil(r.fixes / (st.prix - r.repasParPersonne) - 1e-9), 'seuil = frais fixes ÷ (prix − repas)');
    var vide = C.dupliquerStage(d, 'stg-2', '2028-07-07'); var bv = C.budgetStage(d, vide);
    t.vrai(isFinite(bv.depenses) && bv.depenses > 0 && bv.coutParPersonne === null, 'stage sans inscrit : budget calculé pour 1, sans coût par personne');
    /* Programme : la fin doit être strictement après le début */
    leve(function () { C.ajouterOrga(d, 'stg-2', 'programme', {jour: 1, debut: '10:00', fin: '10:00', titre: 'Pause', type: 'accueil'}); }, 'fin = début refusée');
    t.vrai(!!C.ajouterOrga(d, 'stg-2', 'programme', {jour: 1, debut: '10:00', fin: '10:01', titre: 'Pause', type: 'accueil'}), 'une minute suffit');
    /* Tâches : échéance aujourd'hui = bientôt, pas en retard */
    var tch = C.tachesStage(st, '2027-04-10')[0];
    t.egal(tch.echeance + '|' + tch.retard + '|' + tch.bientot, '2027-04-10|false|true', 'échéance le jour même');
    var tch2 = C.tachesStage(st, '2027-04-11')[0]; t.egal(tch2.retard, true, 'le lendemain : en retard');
    /* Séances de thérapie : 5 et 480 minutes acceptées */
    var T = C.therapieVide(), s = C.nouveauSuivi(T, {nom: 'X'});
    t.egal(C.ajouterSeanceTherapie(T, s.id, {date: '2026-01-01', duree: 5}).duree, 5, '5 minutes acceptées');
    t.egal(C.ajouterSeanceTherapie(T, s.id, {date: '2026-01-02', duree: 480}).duree, 480, '480 minutes acceptées');
    t.egal(C.ajouterSeanceTherapie(T, s.id, {date: '2026-01-03', avant: 0, apres: 10}).apres, 10, 'notes 0 et 10 acceptées');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.12 : migration (options, HelloAsso, suivi)', function (t) {
    var m = C.migrer({version: 9, stages: [{id: 's', titre: 'A', helloassoLien: 'http://pirate.fr', inscrits: []}, {id: 't', titre: 'B', helloassoLien: 'https://www.helloasso.com/associations/x', inscrits: []}], therapie: 'abîmé', helloasso: [1]});
    t.egal(m.version, C.VERSION_DONNEES, 'version à jour');
    t.vrai(m.therapie === null && !Array.isArray(m.helloasso) && typeof m.helloasso === 'object', 'suivi illisible retiré, HelloAsso réparé');
    t.egal(m.stages[0].helloassoLien + '|' + m.stages[1].helloassoLien, '|https://www.helloasso.com/associations/x', 'lien de stage suspect effacé, lien valable gardé');
    var ct = {v: 1, sel: 'a', iv: 'b', donnees: 'c'}; t.egal(C.migrer({version: 10, therapie: ct}).therapie, ct, 'suivi chiffré gardé tel quel');
    var o = C.migrer({version: 9}); t.vrai(o.therapie === null && !C.optionActive(o, 'therapie'), 'sauvegarde 1.11 : options décochées, pas de suivi');
  }, {groupe: 'C. Cohérence', etat: true});

  /* ================================================================
     1.13 — Inscriptions par Google Sheet
     ================================================================ */
  Q.cas('1.13 : lecture de la feuille (dates, heures, formats)', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    var auj = '2026-12-11', R0 = C.REGLAGES_DEFAUT.gsheet;
    /* Dates : valeurs recopiées à la main */
    [['14/12/2026', '2026-12-14'], ['14/12/26', '2026-12-14'], ['14-12-2026', '2026-12-14'], ['14.12.2026', '2026-12-14'], ['2026-12-14', '2026-12-14'], ['14/12', '2026-12-14'],
     ['Lundi 14/12 18h30 Hatha doux', '2026-12-14'], ['lundi 14 décembre', '2026-12-14'], ['14 déc. 2026', '2026-12-14'], ['1er janvier', '2027-01-01'], ['05/01', '2027-01-05'], ['20/11', '2026-11-20'],
     ['46370', '2026-12-14'], ['10/12/2026 20:14:00', '2026-12-10'], ['31/02/2026', ''], ['32/12', ''], ['14/13', ''], ['demain', ''], ['', ''], ['18h30', '']].forEach(function (x) {
      t.egal(C.lireDateFeuille(x[0], auj), x[1], 'date « ' + x[0] + ' »');
    });
    [['18h30', '18:30'], ['18h', '18:00'], ['9h', '09:00'], ['18:30', '18:30'], ['18 h 30', '18:30'], ['Lundi 14/12 18h30', '18:30'], ['10/12/2026 20:14:00', '20:14'], ['14/12', ''], ['25h', ''], ['', '']].forEach(function (x) {
      t.egal(C.lireHeureFeuille(x[0]), x[1], 'heure « ' + x[0] + ' »');
    });
    t.egal(C.heureCourte('18:30') + ' ' + C.heureCourte('10:00') + ' ' + C.heureCourte('09:15'), '18h30 10h 9h15', 'heures à la française');
    /* Liens */
    t.egal(C.idFeuille('https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/edit#gid=0'), '1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789', 'identifiant tiré du lien');
    t.egal(C.idFeuille('https://docs.google.com/spreadsheets/u/1/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789'), '1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789', 'lien avec compte (/u/1/)');
    ['http://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789', 'https://docs.google.com.pirate.fr/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789', 'https://docs.google.com/spreadsheets/d/court', 'javascript:alert(1)'].forEach(function (u) { t.egal(C.idFeuille(u), '', 'lien refusé : ' + u); });
    var d = C.exemple(auj);
    t.egal(C.regler(d, 'gsheet.lien', ' https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/edit?usp=sharing '), 'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/edit', 'lien nettoyé');
    leve(function () { C.regler(d, 'gsheet.lien', 'https://exemple.fr/feuille'); }, 'autre site refusé');
    t.vrai(!!C.regler(d, 'gsheet.lienEnvoi', 'https://forms.gle/AbCdEf12345'), 'lien de formulaire accepté');
    leve(function () { C.regler(d, 'gsheet.lienEnvoi', 'https://bit.ly/x'); }, 'lien raccourci inconnu refusé');
    leve(function () { C.regler(d, 'gsheet.onglet', 'a:b'); }, 'nom d’onglet dangereux refusé'); leve(function () { C.regler(d, 'gsheet.ongletPlaces', '  '); }, 'onglet des places vide refusé');
    leve(function () { C.regler(d, 'gsheet.minutes', 2); }, 'relecture trop fréquente refusée'); leve(function () { C.regler(d, 'gsheet.rappelJour', '8'); }, 'jour inconnu refusé');
    /* CSV et copier-coller */
    t.egal(JSON.stringify(C.lireTableau('﻿Nom;Séance\n"Martin; Anne";"14/12 ""Hatha"""\r\n\n')), '[["Nom","Séance"],["Martin; Anne","14/12 \\"Hatha\\""]]', 'CSV à points-virgules, guillemets, BOM');
    t.egal(JSON.stringify(C.lireTableau('a\tb, c\n1\t2')), '[["a","b, c"],["1","2"]]', 'copier-coller (tabulations)');
    t.egal(JSON.stringify(C.lireTableau('a,b\n"x\ny",z')), '[["a","b"],["x y","z"]]', 'retour à la ligne dans une case');
    t.egal(C.tableauPropre([[null, 3, Infinity, ' a  b ']]).join('|'), ',3,,a b', 'valeurs nettoyées');
    leve(function () { C.tableauPropre('x'); }, 'tableau attendu');
    /* Une ligne par inscription (formulaire Google) */
    var f1 = [['Horodateur', 'Nom et prénom', 'Adresse e-mail', 'Téléphone', 'Séance choisie'],
      ['10/12/2026 20:14:00', 'Claire Fictive', 'CLAIRE@exemple.fr', '', 'Lundi 14/12 18h30'],
      ['10/12/2026 21:00:00', 'Zoé Nouvelle', '', '06 12 34 56 78', 'Mardi 15/12 10h, Jeudi 17/12 18h'],
      ['', '', '', '', ''], ['10/12/2026 22:00:00', 'Claire Fictive', '', '', 'lundi 14/12 18h30'], ['11/12/2026 08:00:00', 'Sans Date', '', '', 'bientôt'], ['11/12/2026 09:00:00', '', '', '', '14/12']];
    var a = C.analyserFeuille(f1, R0, auj);
    t.egal(a.format, 'lignes', 'format : une ligne par inscription');
    t.egal(JSON.stringify(a.colonnes), '{"nom":-1,"prenom":-1,"mail":2,"tel":3,"date":4,"heure":-1,"cours":4,"annule":-1,"nomComplet":1}', 'colonnes reconnues par leur titre (horodateur écarté)');
    t.egal(a.inscriptions.map(function (i) { return i.nomComplet + ' ' + i.date + ' ' + i.heure; }).join(' | '), 'Claire Fictive 2026-12-14 18:30 | Zoé Nouvelle 2026-12-15 10:00 | Zoé Nouvelle 2026-12-17 18:00', 'cases à cocher multiples découpées, doublon écrit deux fois retiré');
    t.egal(a.inscriptions[0].mail, 'claire@exemple.fr', 'mail en minuscules');
    t.egal(a.ignorees.map(function (x) { return x.ligne + ':' + x.raison; }).join(' '), '6:date illisible 7:sans nom', 'lignes illisibles signalées avec leur numéro');
    /* Colonnes séparées et colonne choisie à la main (titre ou lettre) */
    var f2 = [['Date', 'Heure', 'Nom', 'Prénom', 'Absent ?', 'Commentaire'], ['14/12', '18:30', 'Fictive', 'Claire', '', ''], ['15/12', '10h', 'Exemple', 'Marc', 'oui', ''], ['17/12', '', 'Modèle', 'Jeanne', '', 'en retard']];
    var b = C.analyserFeuille(f2, R0, auj);
    t.egal(b.inscriptions.map(function (i) { return i.nomComplet + ' ' + i.date + ' ' + i.heure; }).join(' | '), 'Claire Fictive 2026-12-14 18:30 | Jeanne Modèle 2026-12-17 ', 'nom + prénom réunis, « absent : oui » écarté');
    var r2 = Object.assign({}, R0, {colDate: 'A', colNom: 'Prénom'});
    t.egal(C.analyserFeuille(f2, r2, auj).colonnes.nom, 3, 'colonne choisie par son titre');
    t.egal(C.indexColonne(['Date', 'B'], 'AA') + ' ' + C.indexColonne(['Date', 'B'], 'B') + ' ' + C.indexColonne(['x'], 'c') + ' ' + C.indexColonne(['x'], 'Inconnue'), '26 1 2 -1', 'lettres de colonnes (A=0, AA=26), titre prioritaire');
    t.vrai(/dates introuvable/.test(C.analyserFeuille([['Nom', 'Ville'], ['Claire', 'Sisteron']], R0, auj).erreur), 'sans colonne de dates : message clair');
    /* Grille : une colonne par séance */
    var g = C.analyserFeuille([['Inscriptions', 'Lun 14/12 18h30', 'Mar 15/12', 'Jeu 17/12 18h'], ['1', 'Claire Fictive', 'COMPLET', 'Marc'], ['2', 'Léa (06 00 00 00 06)', '', 'x']], R0, auj);
    t.egal(g.format, 'grille', 'format : grille par colonnes');
    t.egal(g.inscriptions.map(function (i) { return i.nomComplet + ' ' + i.date + ' ' + i.heure + ' ' + i.tel; }).join(' | '), 'Claire Fictive 2026-12-14 18:30  | Léa 2026-12-14 18:30 06 00 00 00 06 | Marc 2026-12-17 18:00 ', 'noms sous chaque date, numéros séparés, « COMPLET » et « x » écartés');
    /* Grille : une ligne par séance */
    var gl = C.analyserFeuille([['Séance', 'Inscrits'], ['14/12/2026 18h30', 'Claire Fictive', 'Marc Exemple'], ['15/12/2026', 'jeanne@exemple.fr']], R0, auj);
    t.egal(gl.format + ' ' + gl.inscriptions.length + ' ' + gl.inscriptions[2].mail, 'grilleLignes 3 jeanne@exemple.fr', 'format : une ligne par séance, mail seul accepté');
    t.egal(C.analyserFeuille(f2, Object.assign({}, R0, {format: 'grille'}), auj).inscriptions.length, 0, 'format forcé à la main respecté');
    t.egal(C.analyserFeuille([], R0, auj).format, 'vide', 'feuille vide');
    t.egal(C.cleInscription({nomComplet: 'Zoé  NOUVELLE', date: '2026-12-15', heure: '10:00'}), 'zoe nouvelle|2026-12-15|10:00', 'clé sans accents ni majuscules');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.13 : reconnaître les personnes et les séances', function (t) {
    var auj = '2026-12-11', d = C.exemple(auj), ins = function (o) { return Object.assign({nomComplet: '', mail: '', tel: '', date: '2026-12-14', heure: '', cours: '', texteSeance: ''}, o); };
    var p = function (o) { var r = C.rapprocherPersonne(d, ins(o)); return (r.sur ? 'sûr:' : 'non:') + (r.adherentId || r.candidats.join(',')) + ':' + r.raison; };
    t.egal(p({nomComplet: 'Inconnue', mail: 'claire@exemple.fr'}), 'sûr:a-01:mail', 'par le mail');
    t.egal(p({nomComplet: 'X', tel: '+33 6 00 00 00 02'}), 'sûr:a-02:téléphone', 'par le téléphone (+33 ou 06)');
    t.egal(p({nomComplet: 'FICTIVE claire'}), 'sûr:a-01:nom', 'nom et prénom inversés, majuscules');
    t.egal(p({nomComplet: 'Jeanne Modele'}), 'sûr:a-04:nom', 'sans accent');
    t.egal(p({nomComplet: 'Odile Essai Test'}), 'sûr:a-03:nom', 'nom composé avec tiret');
    t.egal(p({nomComplet: 'Fictive'}), 'non:a-01,a-06:à confirmer', 'nom de famille partagé : deux propositions, jamais de choix tout seul');
    t.egal(p({nomComplet: 'Claire F.'}), 'non:a-01:à confirmer', 'prénom + initiale : proposé');
    t.egal(p({nomComplet: 'Bernard Personne'}), 'non::inconnue', 'personne inconnue');
    d.gsheet.correspondances['claire f'] = 'a-01';
    t.egal(p({nomComplet: 'Claire F.'}), 'sûr:a-01:choix mémorisé', 'choix mémorisé');
    d.adherents.push({id: 'a-99', prenom: 'Claire', nom: 'Fictive', statut: 'actif', tel: '06 00 00 00 99', mail: ''});
    t.egal(p({nomComplet: 'Claire Fictive'}), 'non:a-01,a-99:homonymes', 'homonymes : à choisir');
    t.egal(p({nomComplet: 'Claire Fictive', tel: '0600000099'}), 'sûr:a-99:téléphone', 'homonymes départagés par le téléphone');
    d.adherents.pop();
    t.vrai(C.oublierCorrespondance(d, 'Claire F.') && !C.oublierCorrespondance(d, 'Claire F.'), 'choix oublié');
    /* Séances : lundi 18h30 Sisteron, mardi 10h Noyers, jeudi 18h Séderon */
    var s = function (o) { var r = C.rapprocherSeance(d, ins(o)), x = r.seanceId ? C.parId(d.seances, r.seanceId) : null; return (r.sur ? 'sûr:' : 'non:') + (x ? x.coursId : r.candidats.length) + ':' + r.raison; };
    t.egal(s({date: '2026-12-14'}), 'sûr:c-lun:date', 'un seul cours ce jour-là');
    t.egal(s({date: '2026-12-14', heure: '18:45'}), 'sûr:c-lun:date et heure', 'heure à 15 min près');
    t.egal(s({date: '2026-12-14', heure: '10:00'}), 'non:1:pas de cours à 10h00', 'mauvaise heure : à vérifier');
    t.egal(s({date: '2026-12-16'}), 'non:0:pas de cours ce jour-là', 'jour sans cours');
    t.egal(s({date: ''}), 'non:0:date illisible', 'sans date');
    d.cours.push({id: 'c-lun2', nom: 'Hatha dynamique', lieuId: 'l-noyers', jour: 1, debut: '10:00', duree: 75, capacite: 2, actif: true, pauseVacances: true});
    t.egal(s({date: '2026-12-14'}), 'non:2:plusieurs cours ce jour-là', 'deux cours le même jour : à choisir');
    t.egal(s({date: '2026-12-14', texteSeance: 'Lundi 14/12 Noyers-sur-Jabron'}), 'sûr:c-lun2:date', 'départagés par le lieu');
    t.egal(s({date: '2026-12-14', cours: 'hatha dynamique'}), 'sûr:c-lun2:date', 'départagés par le nom du cours');
    t.egal(s({date: '2026-12-14', heure: '10:00'}), 'sûr:c-lun2:date et heure', 'départagés par l’heure');
    var sl = C.seanceDu(d, 'c-lun', '2026-12-14'); sl.annulee = true;
    t.egal(s({date: '2026-12-14', heure: '18:30'}), 'non:c-lun:cours annulé', 'cours annulé : à vérifier');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.13 : réservations depuis la feuille (double calcul)', function (t) {
    var auj = '2026-12-11', d = C.exemple(auj), R0 = C.reglages(d).gsheet, quand = Date.parse('2026-12-11T10:00:00Z');
    d.cours.filter(function (c) { return c.id === 'c-mar'; })[0].capacite = 2;
    var feuille = [['Nom et prénom', 'Téléphone', 'Séance'], ['Claire Fictive', '', '15/12 10h'], ['Marc Exemple', '', '15/12 10h'], ['Odile Essai-Test', '', '15/12 10h'], ['Zoé Nouvelle', '07 11 22 33 44', '15/12 10h; 17/12 18h'], ['Fictive', '', '17/12'], ['Ancienne Ligne', '', '01/12']];
    var a = C.analyserFeuille(feuille, R0, auj), p = C.planFeuille(d, a, auj);
    t.egal([p.nouvelles.length, p.aVerifier.length, p.passees, p.deja.length].join(), '3,3,1,0', 'plan : 3 reconnues, 3 à vérifier, 1 passée');
    var zo = p.aVerifier.filter(function (x) { return x.ins.nomComplet === 'Zoé Nouvelle'; }), fi = p.aVerifier.filter(function (x) { return x.ins.nomComplet === 'Fictive'; })[0];
    var choix = {personnes: {}, seances: {}}; zo.forEach(function (x) { choix.personnes[x.cle] = 'nouveau'; }); choix.personnes[fi.cle] = 'ignorer';
    var r = C.appliquerFeuille(d, p, choix, quand, auj);
    /* refait à la main : mardi 2 places → Claire, Marc réservés ; Odile, Zoé en attente ; jeudi : Zoé réservée */
    var mar = C.seanceDu(d, 'c-mar', '2026-12-15'), jeu = C.seanceDu(d, 'c-jeu', '2026-12-17'), zoe = d.adherents.filter(function (x) { return x.prenom === 'Zoé'; });
    t.egal(zoe.length, 1, 'une seule fiche pour Zoé (deux séances)');
    t.egal(zoe[0].statut + ' ' + zoe[0].tel + ' ' + zoe[0].source, 'essai 07 11 22 33 44 Google Sheet', 'fiche créée : essai, téléphone, origine');
    t.egal(mar.reserves.join(), 'a-01,a-02', 'mardi : 2 places prises dans l’ordre de la feuille');
    t.egal(mar.attente.join(), 'a-03,' + zoe[0].id, 'mardi : liste d’attente');
    t.egal(jeu.reserves.indexOf(zoe[0].id) >= 0, true, 'jeudi : Zoé réservée');
    t.egal([r.reservees, r.attente, r.crees, r.ignorees, r.restent].join(), '3,2,1,1,0', 'compte rendu');
    t.egal(C.etatFeuille(d).correspondances['zoe nouvelle'], zoe[0].id, 'nouvelle personne retenue');
    /* relecture : rien en double */
    var p2 = C.planFeuille(d, a, auj);
    t.egal([p2.nouvelles.length, p2.aVerifier.length, p2.deja.length, p2.ignorees].join(), '0,0,5,1', 'relecture : tout est déjà enregistré');
    var r2 = C.appliquerFeuille(d, p2, {}, quand, auj); t.egal(r2.reservees + r2.attente, 0, 'aucune réservation en double');
    /* Marc efface sa ligne : annulation proposée, Odile prend la place */
    var a3 = C.analyserFeuille(feuille.filter(function (l) { return l[0] !== 'Marc Exemple'; }), R0, auj), p3 = C.planFeuille(d, a3, auj);
    t.egal(p3.disparues.map(function (x) { return x.nom + ' ' + x.date; }).join(), 'Marc Exemple 2026-12-15', 'ligne effacée repérée');
    C.appliquerFeuille(d, p3, {}, quand, auj);
    t.egal(mar.reserves.join(), 'a-01,a-02', 'sans accord : rien n’est annulé');
    var r4 = C.appliquerFeuille(d, p3, {annuler: [p3.disparues[0].cle]}, quand, auj);
    t.egal(r4.annulees + ' ' + mar.reserves.join() + ' ' + mar.attente.join(), '1 a-01,a-03 ' + zoe[0].id, 'avec accord : annulée, la liste d’attente avance');
    /* Déjà inscrit à la main : pas de double réservation */
    var d2 = C.exemple(auj), lun = (C.genererSeances(d2, '2026-12-14', '2026-12-14'), C.seanceDu(d2, 'c-lun', '2026-12-14')); C.reserver(d2, lun.id, 'a-01');
    var p5 = C.planFeuille(d2, C.analyserFeuille([['Nom', 'Date'], ['Claire Fictive', '14/12']], C.reglages(d2).gsheet, auj), auj);
    t.egal(p5.deja.length + ' ' + p5.nouvelles.length, '1 0', 'déjà réservée à la main : rien à faire');
    /* Choix incomplet : la ligne reste en attente */
    var p6 = C.planFeuille(d2, C.analyserFeuille([['Nom', 'Date'], ['Inconnu Total', '14/12']], C.reglages(d2).gsheet, auj), auj);
    t.egal(C.appliquerFeuille(d2, p6, {}, quand, auj).restent, 1, 'sans choix : la ligne attend');
    t.egal(C.appliquerFeuille(d2, p6, {personnes: {}}, quand, auj).restent + ' ' + C.planFeuille(d2, C.analyserFeuille([['Nom', 'Date'], ['Inconnu Total', '14/12']], C.reglages(d2).gsheet, auj), auj).aVerifier.length, '1 1', 'elle est reproposée');
    /* Places : refaites à la main */
    var pl = C.placesSeances(d, '2026-12-14', '2026-12-17');
    t.egal(pl.map(function (x) { return x.date.slice(8) + ':' + (x.restantes === null ? '-' : x.restantes) + ':' + x.etat; }).join(' '), '14:14:14 places 15:0:COMPLET (1 en attente) 17:11:11 places', 'places : 14, complet (2/2 + 1 en attente), 12 − 1');
    var tp = C.tableauPlaces(d, '2026-12-14', 1, new Date(2026, 11, 14, 9, 5).getTime());
    t.egal(tp[0].join('|'), 'Date|Jour|Heure|Cours|Lieu|Places restantes|État', 'titres du tableau des places');
    t.egal(tp[2].join('|'), '15/12/2026|Mardi|10h|Hatha doux|Salle de Noyers-sur-Jabron|0|COMPLET (1 en attente)', 'ligne du mardi');
    t.egal(tp[tp.length - 1][0], 'Mis à jour par Un chemin vers Soi le 14/12/2026 à 09h05', 'date de mise à jour');
    t.vrai(tp.every(function (l) { return l.length === 7; }), 'toutes les lignes ont 7 cases');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.13 : envoi de la feuille par WhatsApp', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    var auj = '2026-12-14', d = C.exemple(auj);
    leve(function () { C.messageFeuille(d, auj); }, 'sans lien : message clair');
    C.regler(d, 'gsheet.lien', 'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/edit');
    var m = C.messageFeuille(d, auj);
    t.vrai(m.indexOf('inscrivez-vous sur la feuille :\nhttps://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/edit') > 0, 'texte proposé et lien de la feuille');
    t.vrai(/• Lundi 14 déc\. 18h30 – Hatha doux \(Mas Amrita — Sisteron\) : 14 places\n• Mardi 15 déc\. 10h – Hatha doux/.test(m), 'séances des 7 jours avec places');
    t.vrai(/À bientôt sur le tapis,\nSarah$/.test(m), 'signature');
    t.vrai(C.messageFeuille(d, auj, {places: false}).indexOf('•') < 0, 'sans les places');
    C.regler(d, 'gsheet.lienEnvoi', 'https://forms.gle/AbCdEf12345'); C.regler(d, 'gsheet.message', 'Coucou !');
    m = C.messageFeuille(d, auj); t.vrai(/^Coucou !\nhttps:\/\/forms\.gle\/AbCdEf12345/.test(m), 'début personnalisé et lien du formulaire');
    t.vrai(C.messageFeuille(d, auj, {semaines: 4}).split('•').length > m.split('•').length, 'quatre semaines (vacances de Noël comprises) : plus de séances');
    t.vrai(C.messageFeuille(d, auj, {semaines: 99}).length <= 3000, 'message borné');
    var e = C.envoisFeuille(d, ['a-01', 'zz', 'a-02'], 'Bonjour & à bientôt');
    t.egal(e.length + ' ' + e[0].lien, '2 https://wa.me/33600000001?text=Bonjour%20%26%20%C3%A0%20bient%C3%B4t', 'un lien par personne, texte encodé');
    d.adherents[1].tel = ''; t.egal(C.envoisFeuille(d, ['a-02'], 'x')[0].possible, false, 'sans portable : impossible');
    t.egal(C.lienGroupeFeuille('Salut'), 'https://wa.me/?text=Salut', 'au groupe : choisir la discussion');
    /* Rappel hebdomadaire (lundi) */
    t.vrai(!C.rappelEnvoiFeuille(d, auj), 'option décochée : pas de rappel');
    C.regler(d, 'options.gsheet', true); t.vrai(!C.rappelEnvoiFeuille(d, auj), 'pas de jour choisi : pas de rappel');
    C.regler(d, 'gsheet.rappelJour', '1'); t.vrai(C.rappelEnvoiFeuille(d, auj) && !C.rappelEnvoiFeuille(d, '2026-12-15'), 'le lundi seulement');
    t.vrai(C.accueil(d, auj).aFaire.some(function (x) { return x.cle === 'gsheet' && x.vue === 'gsheet'; }), 'rappel dans « À faire »');
    C.noterEnvoiFeuille(d, auj); t.vrai(!C.rappelEnvoiFeuille(d, auj), 'envoyé : rappel retiré');
    t.vrai(C.rappelEnvoiFeuille(d, '2026-12-21'), 'lundi suivant : rappel de nouveau');
    C.regler(d, 'gsheet.rappelJour', '7'); t.vrai(C.rappelEnvoiFeuille(d, '2026-12-20'), 'dimanche = 7');
  }, {groupe: 'C. Cohérence'});

  Q.cas('1.13 : bornes exactes (feuille, séances, paiement, programme)', function (t) {
    var auj = '2026-12-11', R0 = C.REGLAGES_DEFAUT.gsheet, d = C.exemple(auj);
    /* exactement deux dates en titre : grille */
    var g2 = C.analyserFeuille([['', '14/12', '15/12'], ['', 'Claire Fictive', 'Marc Exemple']], R0, auj);
    t.egal(g2.format + ' ' + g2.inscriptions.map(function (i) { return i.ligne; }).join(','), 'grille 2,2', 'deux dates en titre suffisent ; numéros de ligne justes');
    /* colonnes en première position (A) */
    t.egal(C.analyserFeuille([['Date', 'Nom', 'Cours'], ['14/12', 'Claire Fictive', 'Hatha']], R0, auj).inscriptions[0].date, '2026-12-14', 'date en colonne A');
    var n0 = C.analyserFeuille([['Nom', 'Date'], ['Claire Fictive', '14/12']], R0, auj);
    t.egal(n0.inscriptions.length + ' ' + (n0.erreur || ''), '1 ', 'nom en colonne A');
    t.egal(C.analyserFeuille([['Prénom', 'Nom', 'Date'], ['Claire', 'Fictive', '14/12']], R0, auj).inscriptions[0].nomComplet, 'Claire Fictive', 'prénom en colonne A');
    /* personne : prénom en tête de trois mots */
    var r = C.rapprocherPersonne(d, {nomComplet: 'Claire Marie Fictive'});
    t.egal(r.sur + ' ' + r.candidats.join(), 'false a-01', 'prénom composé : proposé');
    /* séance : 20 minutes d'écart acceptées, 21 non */
    t.egal(C.rapprocherSeance(d, {date: '2026-12-14', heure: '18:50'}).sur + ' ' + C.rapprocherSeance(d, {date: '2026-12-14', heure: '18:51'}).sur, 'true false', 'heure à 20 minutes près');
    /* aujourd'hui n'est pas passé */
    var p = C.planFeuille(d, C.analyserFeuille([['Nom', 'Date'], ['Claire Fictive', '14/12']], R0, '2026-12-14'), '2026-12-14');
    t.egal(p.passees + ' ' + p.nouvelles.length, '0 1', 'séance du jour : encore enregistrable');
    /* nombre de semaines du tableau des places : 1, 2 */
    var t1 = C.tableauPlaces(d, '2027-01-04', 1, 0).length, t2 = C.tableauPlaces(d, '2027-01-04', 2, 0).length, t0 = C.tableauPlaces(d, '2027-01-04', 0, 0).length;
    t.egal((t1 - 3) + ' ' + (t2 - 3) + ' ' + (t0 - 3), '3 6 6', 'places : 3 séances par semaine (1 semaine, 2 semaines, 2 par défaut)');
    /* paiement immédiat : 10 000 € accepté ; programme : 0 et 120 minutes acceptées */
    t.egal(C.corpsCheckout(d, {montant: '10000', libelle: 'x'}).totalAmount, 1000000, '10 000 € accepté');
    var T = C.therapieVide(), s = C.nouveauSuivi(T, {nom: 'X'});
    t.egal(C.ajouterAuProgramme(T, s.id, {type: 'libre', titre: 'a', minutes: 0}).minutes + ' ' + C.ajouterAuProgramme(T, s.id, {type: 'libre', titre: 'b', minutes: 120}).minutes, '0 120', 'programme : 0 et 120 minutes acceptées');
    /* stage : autres frais répartis sur les participants */
    var st = C.parId(d.stages, 'stg-2'), pr = C.prixStage(d, st);
    t.egal(pr.parPersonne.autres, Math.round(pr.autres / pr.participants * 100) / 100, 'autres frais par personne = autres ÷ participants');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.13 : bornes exactes (suite)', function (t) {
    var auj = '2026-12-11', R0 = C.REGLAGES_DEFAUT.gsheet, d = C.exemple(auj);
    var g = C.analyserFeuille([['', '14/12', '15/12'], ['', 'Claire Fictive', ''], ['', 'Marc Exemple', 'Léa Fictive']], R0, auj);
    t.egal(g.inscriptions.map(function (i) { return i.nomComplet + ':' + i.ligne; }).join(), 'Claire Fictive:2,Marc Exemple:3,Léa Fictive:3', 'grille : numéro de ligne de chaque nom');
    var nc = C.analyserFeuille([['Nom et prénom', 'Date'], ['Claire Fictive', '14/12']], R0, auj);
    t.egal(nc.colonnes.nomComplet + ' ' + nc.colonnes.nom + ' ' + nc.inscriptions[0].nomComplet, '0 -1 Claire Fictive', '« Nom et prénom » en colonne A');
    t.egal(C.analyserFeuille([['Prénom', 'Date'], ['Claire', '14/12']], R0, auj).inscriptions.length, 1, 'prénom seul en colonne A');
    t.egal(C.analyserFeuille([['Adresse mail', 'Date'], ['claire@exemple.fr', '14/12']], R0, auj).inscriptions[0].mail, 'claire@exemple.fr', 'mail seul en colonne A');
    var d3 = C.exemple(auj), lu3 = (C.genererSeances(d3, '2026-12-14', '2026-12-14'), C.seanceDu(d3, 'c-lun', '2026-12-14')); lu3.presents = ['a-01'];
    var p3 = C.planFeuille(d3, C.analyserFeuille([['Nom', 'Date'], ['Claire Fictive', '14/12']], R0, auj), auj);
    t.egal(p3.deja.length + ' ' + p3.nouvelles.length, '1 0', 'déjà pointée présente : rien à faire');
    lu3.presents = []; lu3.attente = ['a-01'];
    t.egal(C.planFeuille(d3, C.analyserFeuille([['Nom', 'Date'], ['Claire Fictive', '14/12']], R0, auj), auj).deja.length, 1, 'déjà en liste d’attente : rien à faire');
    var r5 = C.rapprocherPersonne(d3, {nomComplet: 'Fictive Marie Claire'});
    t.egal(r5.sur + ' ' + r5.candidats.join(), 'false a-01', 'nom de famille en tête, deux prénoms : proposé');
    /* ligne effacée pour une séance d'aujourd'hui : encore proposée */
    var lun = (C.genererSeances(d, '2026-12-14', '2026-12-14'), C.seanceDu(d, 'c-lun', '2026-12-14'));
    var a = C.analyserFeuille([['Nom', 'Date'], ['Claire Fictive', '14/12']], R0, auj);
    C.appliquerFeuille(d, C.planFeuille(d, a, auj), {}, Date.parse('2026-12-11T10:00:00Z'), auj);
    var p = C.planFeuille(d, C.analyserFeuille([['Nom', 'Date']], R0, '2026-12-14'), '2026-12-14');
    t.egal(p.disparues.length + ' ' + (p.disparues[0] || {}).seanceId, '1 ' + lun.id, 'séance du jour : annulation encore proposée');
  }, {groupe: 'C. Cohérence'});

  Q.cas('1.13 : migration (inscriptions Google Sheet)', function (t) {
    var m = C.migrer({version: 10, gsheet: {inscriptions: {a: {seanceId: 's1', adherentId: 'a1'}, b: 'abîmé', c: {seanceId: 3}}, correspondances: {x: 'a1', y: 4}, ignorees: [1]}});
    t.egal(m.version, C.VERSION_DONNEES, 'version à jour');
    t.egal(Object.keys(m.gsheet.inscriptions).join() + ' ' + Object.keys(m.gsheet.correspondances).join() + ' ' + JSON.stringify(m.gsheet.ignorees), 'a x {}', 'entrées abîmées retirées');
    var o = C.migrer({version: 10}); t.vrai(o.gsheet && typeof o.gsheet.inscriptions === 'object' && o.gsheet.derniere === '' && !C.optionActive(o, 'gsheet'), 'sauvegarde 1.12 : option décochée, rien d’enregistré');
    t.egal(C.migrer({version: 10, gsheet: 'x'}).gsheet.dernierEnvoi, '', 'contenu illisible remplacé');
  }, {groupe: 'C. Cohérence', etat: true});

  /* ================================================================
     1.14 — Contacter, sonder, partager, analyser
     ================================================================ */
  Q.cas('1.14 : moyens de contact et liens', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    var d = C.exemple('2026-12-11'), a = C.parId(d.adherents, 'a-01');
    var m = C.moyensContact(a);
    t.egal([m.whatsapp, m.sms, m.appel, m.mail, m.prefere, m.refus].join(), 'true,true,true,true,whatsapp,false', 'par défaut : tout ce que les coordonnées permettent, WhatsApp préféré');
    C.reglerContact(d, 'a-01', {contactWhatsapp: false, contactPrefere: 'mail', genre: 'femme'});
    m = C.moyensContact(a); t.egal([m.whatsapp, m.prefere, a.genre].join(), 'false,mail,femme', 'cases réglées');
    C.reglerContact(d, 'a-01', {contactMail: false}); t.egal(C.moyensContact(a).prefere, 'sms', 'préféré décoché : le suivant (SMS)');
    C.reglerContact(d, 'a-01', {contactRefus: true}); m = C.moyensContact(a); t.egal([m.sms, m.appel, m.prefere, m.refus].join(), 'false,false,,true', 'refus : plus aucun moyen');
    leve(function () { C.reglerContact(d, 'a-01', {genre: 'x'}); }, 'genre inconnu refusé'); leve(function () { C.reglerContact(d, 'a-01', {contactPrefere: 'pigeon'}); }, 'moyen inconnu refusé');
    t.egal(C.moyensContact({tel: '12', mail: 'pas-un-mail'}).problemes.join(', '), 'téléphone illisible, mail illisible', 'coordonnées illisibles signalées');
    t.egal(C.moyensContact({}).problemes.join(), 'aucune coordonnée', 'sans coordonnée');
    [['claire@exemple.fr', true], ['a.b-c@x.co', true], ['claire@exemple', false], ['a b@x.fr', false], ['a@x.fr,b@y.fr', false], ['<a@x.fr>', false]].forEach(function (x) { t.egal(C.mailValide(x[0]), x[1], 'mail « ' + x[0] + ' »'); });
    /* Liens : recopiés à la main */
    t.egal(C.lienAppel('06 12 34 56 78'), 'tel:+33612345678', 'appel');
    t.egal(C.lienAppel('12'), '', 'numéro illisible : pas de lien');
    t.egal(C.lienSms('06 12 34 56 78', 'Salut & à demain'), 'sms:+33612345678?&body=Salut%20%26%20%C3%A0%20demain', 'SMS à une personne (Android et iPhone)');
    t.egal(C.lienSms(['0612345678', '+33 6 12 34 56 78', '0698765432'], 'x'), 'sms:+33612345678;+33698765432?&body=x', 'SMS groupé Android, doublon retiré');
    t.egal(C.lienSms(['0612345678', '0698765432'], 'x', 'iphone'), 'sms:/open?addresses=+33612345678,+33698765432&body=x', 'SMS groupé iPhone');
    t.egal(C.lienSms(['12', ''], 'x'), '', 'aucun numéro valable');
    var l = C.liensMailGroupe(['A@x.fr', 'a@x.fr', 'b@y.fr', 'faux'], 'Cours', 'Bonjour à tous');
    t.egal(JSON.stringify(l), '[{"nombre":2,"lien":"mailto:?bcc=a@x.fr,b@y.fr&subject=Cours&body=Bonjour%20%C3%A0%20tous"}]', 'mail groupé : copie cachée, sans doublon ni adresse fausse');
    var beaucoup = []; for (var i = 0; i < 95; i++) beaucoup.push('eleve' + i + '@exemple.fr');
    var lb = C.liensMailGroupe(beaucoup, 's', 't'); t.egal(lb.map(function (x) { return x.nombre; }).join('+'), '40+40+15', 'découpé par paquets de 40 au plus');
    t.vrai(lb.every(function (x) { return x.lien.length < 2000; }), 'chaque lien reste court');
    /* vCard */
    var v = C.vcard(d, ['a-02', 'zz']);
    t.egal(v, 'BEGIN:VCARD\r\nVERSION:3.0\r\nN:Exemple;Marc;;;\r\nFN:Marc Exemple\r\nORG:' + d.asso.nom + '\r\nCATEGORIES:Yoga ' + d.asso.nom + '\r\nTEL;TYPE=CELL:+33600000002\r\nEMAIL;TYPE=INTERNET:marc@exemple.fr\r\nEND:VCARD\r\n', 'fiche vCard 3.0');
    d.adherents.push({id: 'a-v', prenom: 'Jean; Paul', nom: 'Du,Pont', statut: 'actif'});
    t.vrai(C.vcard(d, ['a-v']).indexOf('N:Du\\,Pont;Jean\\; Paul;;;') > 0, 'caractères spéciaux protégés');
    /* Heures de tranquillité (dimanche réglable) */
    t.egal(C.momentCalme(d, new Date(2026, 11, 11, 19, 59)), '', '19h59 : rien');
    t.vrai(/20h00/.test(C.momentCalme(d, new Date(2026, 11, 11, 20, 0))) && !!C.momentCalme(d, new Date(2026, 11, 11, 7, 59)), '20h et 7h59 : tranquillité');
    t.egal(C.momentCalme(d, new Date(2026, 11, 11, 8, 0)), '', '8h : fini');
    t.vrai(/dimanche/.test(C.momentCalme(d, new Date(2026, 11, 13, 11, 0))), 'dimanche');
    C.regler(d, 'contact.calmeDimanche', false); t.egal(C.momentCalme(d, new Date(2026, 11, 13, 11, 0)), '', 'dimanche autorisé');
    C.regler(d, 'contact.calmeDebut', '12:00'); C.regler(d, 'contact.calmeFin', '14:00'); t.vrai(!!C.momentCalme(d, new Date(2026, 11, 11, 13, 0)) && !C.momentCalme(d, new Date(2026, 11, 11, 21, 0)), 'plage dans la journée');
    leve(function () { C.regler(d, 'contact.calmeDebut', '25:00'); }, 'heure impossible refusée');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.14 : envois groupés, modèles, journal, appels', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    var auj = '2026-12-11', d = C.exemple(auj);
    t.egal(C.personnesGroupe(d, {type: 'tous'}, auj).join(), 'a-01,a-02,a-03,a-04,a-06', 'tous les actifs (sans l’essai)');
    t.egal(C.personnesGroupe(d, {type: 'essais'}, auj).join(), 'a-05', 'les essais');
    t.egal(C.personnesGroupe(d, {type: 'lieu', id: 'l-sisteron'}, auj).join(), 'a-01,a-04,a-05', 'habitués d’un lieu (essais compris)');
    t.egal(C.personnesGroupe(d, {type: 'choix', ids: ['a-02', 'a-02', 'zz']}, auj).join(), 'a-02', 'choix : doublons et inconnus retirés');
    var lun = (C.genererSeances(d, '2026-12-14', '2026-12-14'), C.seanceDu(d, 'c-lun', '2026-12-14')); C.reserver(d, lun.id, 'a-03');
    t.egal(C.personnesGroupe(d, {type: 'seance', id: lun.id}, auj).join(), 'a-03', 'inscrits d’une séance');
    t.egal(C.personnesGroupe(d, {type: 'inactifs'}, auj).length, C.inactifs(d, auj, 30).length, 'inactifs');
    d.adherents[1].contactSms = false; d.adherents[2].mail = ''; d.adherents[3].contactRefus = true;
    var r = C.destinataires(d, ['a-01', 'a-02', 'a-03', 'a-04'], 'sms');
    t.egal(r.ok.map(function (x) { return x.id; }).join() + ' | ' + r.exclus.map(function (x) { return x.id + ':' + x.raison; }).join(' / '), 'a-01,a-03 | a-02:SMS non coché ou numéro illisible / a-04:ne veut pas être contacté(e)', 'SMS : qui et pourquoi pas');
    r = C.destinataires(d, ['a-01', 'a-03'], 'mail'); t.egal(r.exclus.map(function (x) { return x.raison; }).join(), 'pas de mail', 'mail : sans adresse exclu');
    d.adherents[1].contactPrefere = 'mail'; r = C.destinataires(d, ['a-01', 'a-02'], 'prefere');
    t.egal(r.ok.map(function (x) { return x.id + ':' + x.moyen; }).join(), 'a-01:whatsapp,a-02:mail', 'chacun par son moyen préféré');
    /* Modèles */
    var txt = C.remplirTrous(d, C.MODELES_CONTACT[0].texte, d.adherents[0], {seanceId: lun.id});
    t.egal(txt, 'Bonjour Claire,\n\nPetit rappel : séance de Hatha doux lundi 14 déc. à 18h30 (Mas Amrita — Sisteron).\n\nÀ bientôt sur le tapis,\nSarah', 'rappel rempli');
    t.egal(C.remplirTrous(d, 'Bonjour {prénom}, {places} places · {inconnu} · {association}', null, {seanceId: lun.id}), 'Bonjour, 13 places · {inconnu} · ' + d.asso.nom, 'sans personne : « Bonjour, » ; trou inconnu laissé');
    C.regler(d, 'contact.signature', 'Sarah P.'); t.egal(C.remplirTrous(d, '{signature}', null), 'Sarah P.', 'signature réglable');
    /* Journal */
    t.egal(C.noterContact(d, ['a-01', 'a-02'], 'sms', 'Rappel', '2026-12-11T10:00:00.000Z'), 2, 'contact noté pour 2 personnes');
    leve(function () { C.noterContact(d, ['a-01'], 'pigeon', 'x'); }, 'moyen inconnu refusé');
    C.noterContact(d, ['a-01'], 'mail', 'Lettre', '2026-12-12T10:00:00.000Z');
    t.egal(C.journalContact(d, 'a-01').map(function (k) { return k.moyen; }).join(), 'mail,sms', 'journal : du plus récent au plus ancien');
    for (var i = 0; i < 2600; i++) C.noterContact(d, ['a-01', 'a-02'], 'mail', 'x');
    t.egal(d.contacts.length, 5000, 'journal borné à 5 000 lignes');
    /* Liste d'appels */
    leve(function () { C.nouvelleListeAppels(d, ['a-04'], 'x'); }, 'personne joignable : liste refusée');
    var x = C.nouvelleListeAppels(d, ['a-01', 'a-02', 'a-04'], 'Relance', auj);
    t.egal(x.lignes.map(function (l) { return l.adherentId; }).join(), 'a-01,a-02', 'liste d’appels (refus écarté)');
    C.majAppel(d, x.id, 'a-01', {etat: 'repondu', note: 'Revient lundi'}, '2026-12-11T11:00:00.000Z'); C.majAppel(d, x.id, 'a-02', {etat: 'rappeler'});
    t.egal(JSON.stringify(C.bilanAppels(x)), '{"total":2,"afaire":0,"repondu":1,"message":0,"rappeler":1,"injoignable":0,"restants":1}', 'bilan des appels');
    t.vrai(C.journalContact(d, 'a-01').some(function (k) { return k.objet === 'Relance — Répondu' && k.moyen === 'appel'; }), 'appel noté au journal');
    leve(function () { C.majAppel(d, x.id, 'a-01', {etat: 'peut-etre'}); }, 'état inconnu refusé'); leve(function () { C.majAppel(d, x.id, 'a-06', {etat: 'repondu'}); }, 'personne hors liste');
  }, {groupe: 'C. Cohérence'});

  Q.cas('1.14 : sondages « qui sera là ? »', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    var auj = '2026-12-11', d = C.exemple(auj), q = Date.parse('2026-12-11T10:00:00Z');
    C.cours = C.cours; d.cours.filter(function (c) { return c.id === 'c-lun'; })[0].capacite = 2;
    var lun = (C.genererSeances(d, '2026-12-14', '2026-12-14'), C.seanceDu(d, 'c-lun', '2026-12-14'));
    var x = C.nouveauSondage(d, {seanceId: lun.id}, auj);
    t.egal(x.question, 'Hatha doux Lundi 14 déc. à 18h30 : serez-vous là ?', 'question remplie toute seule');
    t.egal(C.texteSondageWhatsApp(x).tout, x.question + '\n✅ Je viens\n❌ Je ne viens pas\n🤔 Peut-être', 'texte à coller dans WhatsApp');
    t.vrai(/\n1 → Je viens\n2 → Je ne viens pas\n3 → Peut-être\n/.test(C.texteSondageNumeros(d, x)), 'version par numéros (sans émoji)');
    leve(function () { C.nouveauSondage(d, {}); }, 'sans séance ni question : refusé'); leve(function () { C.nouveauSondage(d, {seanceId: 'zz'}); }, 'séance inconnue');
    var y = C.nouveauSondage(d, {question: 'Pique-nique le 20 ?', choix: ['Oui', ' ', 'Non']}, auj); t.egal(y.choix.join('|'), 'Oui|Non', 'choix libres, vides retirés');
    /* Réponses → réservations (2 places) — refait à la main */
    t.egal(C.repondreSondage(d, x.id, 'a-01', 0, q).etat, 'reserve', 'Claire vient : réservée');
    t.egal(C.repondreSondage(d, x.id, 'a-02', 0, q).etat, 'reserve', 'Marc vient : réservé');
    var r3 = C.repondreSondage(d, x.id, 'a-03', 0, q); t.egal(r3.etat + ' ' + r3.rang, 'attente 1', 'Odile : complet, liste d’attente');
    var r4 = C.repondreSondage(d, x.id, 'a-01', 1, q); t.egal(r4.etat + ' ' + r4.suivant, 'desiste a-03', 'Claire ne vient plus : Odile prend la place');
    t.egal(lun.reserves.join(), 'a-02,a-03', 'réservations à jour');
    t.egal(C.repondreSondage(d, x.id, 'a-04', 2, q).etat, 'note', '« peut-être » : noté sans réserver');
    leve(function () { C.repondreSondage(d, x.id, 'a-04', 3, q); }, 'choix impossible'); leve(function () { C.repondreSondage(d, x.id, 'zz', 0, q); }, 'personne inconnue');
    C.repondreSondage(d, x.id, 'a-04', null, q); t.vrai(!('a-04' in x.reponses), 'réponse effacée');
    x.envoyes = ['a-01', 'a-02', 'a-03', 'a-06'];
    var b = C.bilanSondage(d, x); t.egal(JSON.stringify([b.reponses, b.parChoix, b.envoyes, b.tauxReponse, b.sansReponse]), '[3,[2,1,0],4,75,["a-06"]]', 'bilan : 3 sur 4 (75 %), Léa sans réponse');
    /* Réponses collées */
    var lu = C.lireReponsesSondage(d, x, 'Léa Fictive : 1\n[14/12/2026 09:12:00] Jeanne Modèle: non\n13/12/2026, 21:04 - Paul Démonstration - peut-être\nInconnue Totale : 1\nbonjour à tous\nMarc Exemple 7');
    t.egal(lu.reconnues.map(function (z) { return z.adherentId + ':' + z.index; }).join(), 'a-06:0,a-04:1,a-05:2', 'réponses reconnues (formats WhatsApp)');
    t.egal(lu.inconnues.length, 3, 'inconnue, phrase et choix impossible écartés');
    /* Séance passée : les réponses ne touchent plus aux réservations */
    var z = C.nouveauSondage(d, {seanceId: C.seanceDu(d, 'c-lun', '2026-12-07') ? C.seanceDu(d, 'c-lun', '2026-12-07').id : lun.id}, auj);
    if (z.seanceId !== lun.id) t.egal(C.repondreSondage(d, z.id, 'a-06', 0, q).etat, 'note', 'séance passée : réponse seulement notée');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.14 : fichiers Excel tout prêts', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    var auj = '2026-12-11', d = C.exemple(auj);
    var p = C.tableauExcel(d, 'places', {semaines: 1}, auj);
    t.egal(p.feuilles[0].lignes[0].join('|'), 'Date|Jour|Heure|Cours|Lieu|Places|Réservées|Restantes|État', 'places : colonnes');
    t.egal(p.feuilles[0].lignes[1].join('|'), '14/12/2026|Lundi|18h30|Hatha doux|Mas Amrita — Sisteron|14|0|14|14 places', 'places : première ligne');
    var pl = C.tableauExcel(d, 'planning', {mois: '2026-11'}, auj);
    t.egal(pl.feuilles[0].lignes.length - 1, d.seances.filter(function (s) { return s.date.slice(0, 7) === '2026-11'; }).length, 'planning : toutes les séances du mois');
    var lun = (C.genererSeances(d, '2026-12-14', '2026-12-14'), C.seanceDu(d, 'c-lun', '2026-12-14')); C.reserver(d, lun.id, 'a-02'); lun.attente.push('a-03');
    var s = C.tableauExcel(d, 'seance', {seanceId: lun.id}, auj).feuilles[0].lignes;
    t.egal(s.map(function (l) { return l[0] + ':' + l[4]; }).join('|'), 'Nom:État|Exemple:Réservé(e)|Essai-Test:Liste d’attente n° 1', 'inscrits d’une séance');
    var st = C.tableauExcel(d, 'stage', {stageId: 'stg-2'}, auj).feuilles[0].lignes;
    t.egal(st[0].join('|'), 'Nom|Prénom|Téléphone|Mail|État|Hébergé(e)|Prix (€)|Versé (€)|Reste (€)', 'stage : colonnes');
    t.vrai(st.slice(1).every(function (l) { return Math.abs(l[6] - l[7] - l[8]) < 0.005; }), 'stage : reste = prix − versé sur chaque ligne');
    var rv = C.tableauExcel(d, 'releve', {adherentId: 'a-01'}, auj);
    t.egal(rv.feuilles.map(function (f) { return f.nom; }).join(), 'Séances,Paiements', 'relevé : deux feuilles');
    t.egal(rv.feuilles[1].lignes.slice(1).reduce(function (x, l) { return x + l[3]; }, 0), d.paiements.filter(function (z) { return z.adherentId === 'a-01'; }).reduce(function (x, z) { return x + z.montant; }, 0), 'relevé : total des paiements (double calcul)');
    var ct = C.tableauExcel(d, 'contacts', {}, auj).feuilles[0].lignes; t.egal(ct.length - 1, 6, 'contacts : les 6 fiches actives');
    var so = C.nouveauSondage(d, {seanceId: lun.id}, auj); so.envoyes = ['a-01', 'a-04']; C.repondreSondage(d, so.id, 'a-01', 0, Date.parse('2026-12-11T10:00:00Z'));
    var sx = C.tableauExcel(d, 'sondage', {sondageId: so.id}, auj);
    t.egal(sx.feuilles[0].lignes.slice(3).map(function (l) { return l[1] + ':' + l[2]; }).join('|'), 'Claire:✅ Je viens|Jeanne:Pas de réponse', 'sondage : réponses et sans réponse');
    t.egal(sx.feuilles[1].lignes[1].join('|') + ' / ' + sx.feuilles[1].lignes[4].join('|'), '✅ Je viens|1 / Sans réponse|1', 'sondage : bilan');
    t.vrai(C.EXCEL_PERSONNEL.seance && C.EXCEL_PERSONNEL.contacts && !C.EXCEL_PERSONNEL.places && !C.EXCEL_PERSONNEL.planning, 'listes avec des noms marquées (jamais par lien)');
    t.vrai(p.feuilles.concat(rv.feuilles, sx.feuilles).every(function (f) { return f.nom.length <= 31; }), 'noms de feuilles ≤ 31 caractères (Excel)');
    leve(function () { C.tableauExcel(d, 'seance', {}, auj); }, 'séance à choisir'); leve(function () { C.tableauExcel(d, 'inconnu', {}, auj); }, 'tableau inconnu');
  }, {groupe: 'C. Cohérence'});

  Q.cas('1.14 : statistiques pour décider (double calcul)', function (t) {
    var auj = '2026-12-11', d = C.exemple(auj);
    t.egal([C.ageAu('1960-12-11', auj), C.ageAu('1960-12-12', auj), C.ageAu('abc', auj), C.ageAu('2030-01-01', auj)].join(), '66,65,,', 'âge au jour près');
    t.egal([29, 30, 44, 45, 59, 60, 74, 75, null].map(C.trancheAge).join(), 'moins30,30-44,30-44,45-59,45-59,60-74,60-74,75plus,', 'tranches d’âge');
    t.egal(['08:00', '11:59', '12:00', '13:59', '14:00', '17:59', '18:00', '21:30', ''].map(C.creneau).join(), 'matin,matin,midi,midi,apres,apres,soir,soir,', 'créneaux');
    var b = C.bornesPeriode('3m', auj); t.egal(b.du + ' ' + b.au, '2026-09-11 2026-12-11', 'période 3 mois');
    t.egal(C.bornesPeriode('saison', auj).du, '2026-09-01', 'période saison');
    d.adherents[0].naissance = '1960-05-02'; d.adherents[0].genre = 'femme'; d.adherents[1].naissance = '1990-01-01'; d.adherents[1].genre = 'homme'; d.adherents[2].naissance = '1955-03-03'; d.adherents[2].genre = 'femme';
    var r = C.analyseStrategie(d, {periode: 'saison', auj: auj});
    /* Refait à la main, autrement : on parcourt les séances une à une */
    var pres = 0, n = 0, parId2 = {};
    d.seances.forEach(function (s) { if (s.annulee || s.date < '2026-09-01' || s.date > auj) return; n++; s.presents.concat(s.essais).forEach(function (id) { pres++; parId2[id] = (parId2[id] || 0) + 1; }); });
    t.egal(r.frequentation.seances + ' ' + r.frequentation.presences, n + ' ' + pres, 'séances et présences');
    t.egal(r.frequentation.moyenneParSeance, Math.round(pres / n * 10) / 10, 'moyenne par séance');
    t.egal(r.effectifs.pratiquants, Object.keys(parId2).length, 'personnes venues');
    var mois = C.ecartJours('2026-09-01', auj) / 30.44;
    t.egal(r.frequentation.parPersonneParMois, Math.round(pres / Object.keys(parId2).length / mois * 10) / 10, 'venues par personne et par mois');
    var occ = Object.keys(parId2).filter(function (id) { return parId2[id] / mois < 2; }).length;
    t.egal(r.frequentation.frequence.filter(function (x) { return x.cle === 'occasionnel'; })[0].n, occ, 'occasionnels (< 2 par mois)');
    t.egal(r.profil.age.map(function (x) { return x.cle + ':' + x.n; }).join(), '30-44:1,60-74:2,?:3', 'âges : 1 trentenaire, 2 de 60–74 ans, 3 non renseignés');
    t.egal(r.profil.ageMoyen, Math.round((66 + 36 + 71) / 3), 'âge moyen');
    t.egal(r.profil.genre.map(function (x) { return x.cle + ':' + x.n + ':' + x.part; }).join(), 'femme:2:33,homme:1:17,?:3:50', 'genre avec parts');
    t.egal(r.profil.renseigne.age, 50, 'âge renseigné à 50 %');
    var c = r.frequentation.parCours.filter(function (x) { return x.coursId === 'c-lun'; })[0], cl = d.seances.filter(function (s) { return s.coursId === 'c-lun' && !s.annulee && s.date >= '2026-09-01' && s.date <= auj; });
    var pl = cl.reduce(function (s, x) { return s + x.presents.length + x.essais.length; }, 0);
    t.egal(c.seances + ' ' + c.presences + ' ' + c.remplissage, cl.length + ' ' + pl + ' ' + Math.round(pl / (cl.length * 14) * 100), 'cours du lundi : remplissage = présences ÷ (séances × 14)');
    var g = r.croisements.genre.filter(function (x) { return x.cle === 'femme'; })[0];
    t.egal(g.personnes, 2, 'croisement : 2 femmes');
    t.egal(r.fidelite.inactifs.map(function (x) { return x.id; }).join(), C.inactifs(d, auj, 30).map(function (x) { return x.id; }).join(), 'inactifs');
    t.egal(r.argent.recettes, C.arrondi(d.paiements.filter(function (p) { return p.date >= '2026-09-01' && p.date <= auj; }).reduce(function (s, p) { return s + p.montant; }, 0)), 'recettes de la période');
    t.egal(r.argent.parObjet.reduce(function (s, x) { return s + x.montant; }, 0), r.argent.recettes, 'recettes par objet : la somme fait le total');
    var rl = C.analyseStrategie(d, {periode: 'saison', auj: auj, lieuId: 'l-sisteron'});
    t.vrai(rl.frequentation.parCours.every(function (x) { return x.lieu === 'Mas Amrita — Sisteron'; }) && rl.frequentation.presences < r.frequentation.presences, 'filtre par lieu');
    t.vrai(r.conseils.length >= 3 && r.conseils.every(function (x) { return C.DOMAINES_CONSEIL[x.domaine] && /[.!]$/.test(x.texte) && !/undefined|NaN|null/.test(x.texte); }), r.conseils.length + ' conseils, tous lisibles');
    t.vrai(r.conseils.some(function (x) { return /n’est rempli qu’à/.test(x.texte); }) && r.conseils.some(function (x) { return /plus venue?s? depuis plus de 30 jours/.test(x.texte); }), 'conseils : cours peu remplis, relance des inactifs');
    var ia = JSON.stringify(C.resumeStatsIA(r));
    t.vrai(d.adherents.every(function (a) { return ia.indexOf(a.nom) < 0 && ia.indexOf(a.prenom) < 0 && (!a.tel || ia.indexOf(a.tel) < 0); }), 'résumé pour l’IA : aucun nom ni téléphone');
    var cl2 = C.classeurStats(r); t.egal(cl2.feuilles.map(function (f) { return f.nom; }).join(), 'Conseils,Profil,Cours,Mois,Croisements,Argent,Stages', 'classeur : 7 feuilles');
    var vide = C.analyseStrategie(C.vide(), {periode: 'tout', auj: auj});
    t.egal([vide.frequentation.presences, vide.frequentation.moyenneParSeance, vide.profil.ageMoyen, vide.fidelite.conversion].join(), '0,0,,', 'sans données : zéros, rien de cassé');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.14 : statistiques, bornes exactes (jeu d’essai fait main)', function (t) {
    var d = C.vide(), auj = '2026-12-02';
    d.lieux = [{id: 'L', nom: 'Salle'}];
    d.cours = [{id: 'cs', nom: 'Soir', lieuId: 'L', jour: 1, debut: '18:30', capacite: 10, actif: true}, {id: 'cm', nom: 'Matin', lieuId: 'L', jour: 2, debut: '09:00', capacite: 10, actif: true}];
    var P = function (id, naissance, statut, extra) { d.adherents.push(Object.assign({id: id, prenom: id, nom: 'N' + id, statut: statut || 'actif', naissance: naissance, tel: '', mail: '', cree: '2026-09-01'}, extra || {})); };
    P('A', '1950-01-01'); P('B', '1960-06-01'); P('K', '1990-06-01'); P('F', '1955-06-01'); P('G', '1980-06-01'); P('E', '', 'essai', {dateEssai: '2026-11-02'});
    var S = function (id, c, date, presents, o) { d.seances.push(Object.assign({id: id, coursId: c, date: date, annulee: false, presents: presents, essais: [], reserves: [], attente: [], desistements: []}, o || {})); };
    S('s1', 'cs', '2026-11-02', ['A', 'B'], {reserves: ['A', 'B', 'K']});
    S('s2', 'cm', '2026-11-03', ['A', 'G']);
    S('s3', 'cs', '2026-11-09', ['K', 'A']);
    S('s4', 'cs', '2026-12-02', ['B'], {desistements: [{adherentId: 'K', tardif: true}]});
    S('s5', 'cs', '2026-12-03', ['A']);
    d.cartes.push({id: 'c1', adherentId: 'E', date: '2026-11-02', nb: 5});
    d.paiements.push({id: 'p1', date: '2026-12-02', montant: 50, objet: 'carte', adherentId: 'A'}, {id: 'p2', date: '2026-11-01', montant: 20, objet: 'carte', adherentId: 'B'});
    d.depenses.push({id: 'd1', date: '2026-12-02', montant: 10}, {id: 'd2', date: '2026-12-03', montant: 99});
    d.contacts = [{adherentId: 'K', date: '2026-11-02T08:00:00Z', moyen: 'sms', objet: 'Relance'}, {adherentId: 'B', date: '2026-12-02T08:00:00Z', moyen: 'sms', objet: 'Relance'}];
    var r = C.analyseStrategie(d, {du: '2026-11-02', au: auj, auj: auj});
    t.egal(r.frequentation.seances + ' ' + r.frequentation.presences, '4 7', 'séances du premier et du dernier jour comprises, pas celle d’après');
    t.egal(r.frequentation.parPersonneParMois, 1.8, 'venues par personne et par mois : 7 ÷ 4 ÷ 1 mois');
    t.egal(r.frequentation.parPersonneParSemaine, Math.round(7 / 4 / (31 / 7) * 10) / 10, 'par semaine : 7 ÷ 4 ÷ (31 jours ÷ 7)');
    t.egal(r.frequentation.frequence.map(function (x) { return x.cle + ':' + x.n; }).join(), 'occasionnel:2,regulier:2', 'fréquence : 2 par mois = régulier, 1 = occasionnel');
    t.egal(r.frequentation.tauxAbsence, 33, 'réservé(e)s non venu(e)s : 1 sur 3');
    t.egal(r.frequentation.desistements + ' ' + r.frequentation.desistementsTardifs, '1 1', 'désistement du dernier jour compté');
    t.egal(r.croisements.age.filter(function (x) { return x.cle === '75plus'; })[0].creneau, 'Soir', 'A : 2 fois le soir, 1 fois le matin → soir');
    t.egal(r.fidelite.conversion + ' ' + r.fidelite.convertis, '100 1', 'carte achetée le jour de l’essai : convertie');
    t.egal(r.argent.recettes + ' ' + r.argent.depenses + ' ' + r.argent.parSeance, '50 10 7.14', 'argent : paiement et dépense du dernier jour comptés, cartes ÷ présences');
    t.egal(r.communication.relances + ' ' + r.communication.revenusApresRelance + ' ' + r.communication.tauxRetour, '2 1 50', 'relances : revenu une semaine après oui, le jour même non');
    t.egal(C.inactifs(d, auj, 20).map(function (x) { return x.id + ':' + x.jours; }).join(), 'G:29,A:23,K:23', 'inactifs : jours depuis la dernière venue (séance future ignorée)');
    t.vrai(r.conseils.some(function (c) { return c.texte.indexOf('60 % ont 60 ans ou plus') === 0; }), '60 ans et plus : 3 sur 5 âges connus');
    t.egal(r.profil.age.map(function (x) { return x.cle + ':' + x.n; }).join(), '30-44:1,45-59:1,60-74:2,75plus:1,?:1', 'tranches d’âge du jeu d’essai');
    t.vrai(!r.conseils.some(function (c) { return /Peu de moins de 45 ans/.test(c.texte); }), 'moins de 45 ans : 20 % (au-dessus de 15 %), pas de conseil');
    t.egal(r.croisements.age.filter(function (x) { return x.cle === '75plus'; })[0].cours, 'Soir lundi 18h30', 'cours préféré de A');
    t.egal(JSON.stringify(r.fidelite.retention.un), '{"base":2,"restes":1,"taux":50}', 'encore là un mois après : B oui (venu aujourd’hui), A non');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.14 : migration (contacts, sondages, appels)', function (t) {
    var m = C.migrer({version: 11, adherents: [{id: 'a', genre: 'robot', contactPrefere: 'fax'}], contacts: [{adherentId: 'a', date: '2026-01-01', moyen: 'sms'}, {adherentId: 3}], sondages: [{question: 'q', choix: ['a', 'b'], reponses: [1]}, {question: 'x', choix: ['a']}], appels: 'x'});
    t.egal(m.version, C.VERSION_DONNEES, 'version à jour');
    t.egal([m.adherents[0].genre, m.adherents[0].contactPrefere, m.contacts.length, m.sondages.length, JSON.stringify(m.sondages[0].reponses), JSON.stringify(m.sondages[0].envoyes), JSON.stringify(m.appels)].join('|'), '||1|1|{}|[]|[]', 'valeurs abîmées réparées');
    var o = C.migrer({version: 11}); t.vrai(Array.isArray(o.contacts) && Array.isArray(o.sondages) && Array.isArray(o.appels), 'sauvegarde 1.13 : listes vides');
  }, {groupe: 'C. Cohérence', etat: true});

  /* ================================================================
     1.15 — Suivi des envois
     ================================================================ */
  Q.cas('1.15 : campagnes, réponses et effets (double calcul)', function (t) {
    var leve = function (fn, msg) { var ok = false; try { fn(); } catch (e) { ok = true; } t.vrai(ok, msg); };
    var auj = '2026-12-11', d = C.migrer(C.exemple(auj));
    leve(function () { C.nouvelleCampagne(d, {moyen: 'pigeon', ids: ['a-01']}); }, 'moyen inconnu refusé'); leve(function () { C.nouvelleCampagne(d, {moyen: 'sms', ids: ['zz']}); }, 'sans destinataire valable : refusé');
    var c = C.nouvelleCampagne(d, {moyen: 'sms', ids: ['a-01', 'a-02', 'a-02', 'a-03', 'a-04'], objet: 'Rappel', modele: 'rappel', texte: 'Bonjour'}, '2026-12-01T09:00:00.000Z');
    t.egal(c.destinataires.join(), 'a-01,a-02,a-03,a-04', 'campagne créée, doublon retiré');
    leve(function () { C.repondreCampagne(d, c.id, 'a-05', 'favorable'); }, 'réponse d’une personne non destinataire refusée'); leve(function () { C.repondreCampagne(d, c.id, 'a-01', 'peut-être'); }, 'réponse inconnue');
    C.repondreCampagne(d, c.id, 'a-01', 'favorable', '2026-12-01T11:00:00.000Z');
    C.repondreCampagne(d, c.id, 'a-02', 'defavorable', '2026-12-01T21:00:00.000Z');
    C.repondreCampagne(d, c.id, 'a-03', 'neutre', '2026-12-02T09:00:00.000Z');
    /* Effets refaits à la main : Claire vient le 3, Marc paie le 5 (hors délai si réglé à 3 jours), Odile s'inscrit au stage */
    d.stages.forEach(function (s) { (s.inscrits || []).forEach(function (i) { i.date = '2026-11-01'; }); }); d.paiements = d.paiements.filter(function (p) { return p.date < '2026-12-01'; });
    var lun = C.seanceDu(d, 'c-lun', '2026-12-07') || (C.genererSeances(d, '2026-12-07', '2026-12-07'), C.seanceDu(d, 'c-lun', '2026-12-07'));
    lun.presents = ['a-01']; lun.annulee = false;
    d.paiements.push({id: 'px', date: '2026-12-05', montant: 50, objet: 'carte', adherentId: 'a-02'});
    var st = C.parId(d.stages, 'stg-1'); st.inscrits.push({id: 'ix', adherentId: 'a-03', nom: '', date: '2026-12-02'});
    var b = C.bilanCampagne(d, c, auj);
    t.egal([b.envoyes, b.reponses, b.favorables, b.defavorables, b.neutres, b.tauxReponse, b.tauxFavorable].join(), '4,3,1,1,1,75,33', 'réponses : 3 sur 4, 1 favorable sur 3');
    t.egal(b.sansReponse.join(), 'a-04', 'Jeanne sans réponse');
    t.egal(b.delaiMoyenHeures, Math.round((2 + 12 + 24) / 3 * 10) / 10, 'délai moyen : (2 + 12 + 24) ÷ 3 heures');
    t.egal(JSON.stringify(b.effets) + ' ' + b.utiles + ' ' + b.tauxEffet, '{"venu":1,"reserve":0,"inscrit":1,"paye":1,"refus":0} 3 75', 'effets : venue, inscription, paiement → 3 sur 4');
    C.regler(d, 'contact.delaiEffet', 3);
    t.egal(C.bilanCampagne(d, c, auj).effets.paye + ' ' + C.bilanCampagne(d, c, auj).effets.venu, '0 0', 'délai réglé à 3 jours : paiement du 5 et venue du 7 hors délai');
    C.regler(d, 'contact.delaiEffet', 21);
    var c2 = C.nouvelleCampagne(d, {moyen: 'sms', ids: ['a-03'], cible: {type: 'stage', id: 'stg-2'}}, '2026-12-01T09:00:00.000Z');
    t.egal(C.bilanCampagne(d, c2, auj).effets.inscrit, 0, 'campagne pour un autre stage : inscription non comptée');
    C.reglerContact(d, 'a-04', {contactRefus: true}); t.vrai(!!C.parId(d.adherents, 'a-04').contactRefusDate, 'refus daté'); C.parId(d.adherents, 'a-04').contactRefusDate = '2026-12-30';
    t.egal(C.bilanCampagne(d, c, auj).effets.refus, 0, 'refus daté après le délai : pas compté');
    var a4 = C.parId(d.adherents, 'a-04'); a4.contactRefusDate = '2026-12-02';
    t.egal(C.bilanCampagne(d, c, auj).effets.refus, 1, 'refus dans le délai : compté');
    C.repondreCampagne(d, c.id, 'a-03', null); t.egal(C.bilanCampagne(d, c, auj).reponses, 2, 'réponse effacée');
    /* Sondage relié : ses réponses comptent */
    var x = C.nouveauSondage(d, {question: 'Pique-nique ?'}, auj); x.reponses = {'a-05': 0, 'a-06': 1};
    var c3 = C.nouvelleCampagne(d, {moyen: 'whatsapp', ids: ['a-05', 'a-06', 'a-01'], sondageId: x.id}, '2026-12-01T09:00:00.000Z');
    var b3 = C.bilanCampagne(d, c3, auj);
    t.egal([b3.reponses, b3.favorables, b3.defavorables, b3.delaiMoyenHeures === null].join(), '2,1,1,true', 'sondage : 1er choix favorable, 2e défavorable, pas de délai inventé');
    /* Liste d'appels : campagne « appel », « répondu » = réponse */
    var la = C.nouvelleListeAppels(d, ['a-01', 'a-02'], 'Relance', auj), ca = C.parId(d.campagnes, la.campagneId);
    t.egal(ca.moyen + ' ' + ca.destinataires.join(), 'appel a-01,a-02', 'liste d’appels → campagne');
    C.majAppel(d, la.id, 'a-01', {etat: 'repondu'}, '2026-12-11T10:00:00.000Z'); C.majAppel(d, la.id, 'a-02', {etat: 'message'});
    t.egal(Object.keys(ca.reponses).join() + ' ' + ca.reponses['a-01'].r, 'a-01 neutre', 'répondu au téléphone : réponse notée');
    C.majAppel(d, la.id, 'a-01', {etat: 'rappeler'}); t.egal(Object.keys(ca.reponses).length, 0, 'changé en « à rappeler » : réponse retirée');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.15 : réponses collées et réponses Gmail', function (t) {
    var d = C.migrer(C.exemple('2026-12-11')), c = C.nouvelleCampagne(d, {moyen: 'mail', ids: ['a-01', 'a-02', 'a-03', 'a-04', 'a-06']}, '2026-12-10T08:00:00.000Z');
    var l = C.lireReponsesCampagne(d, c, 'Marc Exemple : non merci\nOdile Essai-Test - à lundi !\n[12/12/2026 09:00] Claire Fictive: 👍\nJeanne Modèle : avec plaisir\nLéa Fictive : désolée, pas cette fois\nPaul Démonstration : oui\nbonjour');
    t.egal(l.reconnues.map(function (x) { return x.adherentId + ':' + x.r; }).join(), 'a-02:defavorable,a-03:neutre,a-01:favorable,a-04:favorable,a-06:defavorable', 'réponses reconnues (nom composé avec tiret, émoji, formules)');
    t.egal(l.inconnues.join(' | '), 'Paul Démonstration : oui | bonjour', 'non destinataire et phrase écartés');
    C.repondreCampagne(d, c.id, 'a-01', 'favorable', '2026-12-10T09:00:00.000Z');
    var n = C.noterReponsesMail(d, c.id, [{de: 'MARC@exemple.fr', date: '2026-12-10T10:00:00.000Z'}, {de: 'claire@exemple.fr', date: '2026-12-10T08:30:00.000Z'}, {de: 'inconnu@x.fr', date: ''}, {de: 'marc@exemple.fr', date: '2026-12-10T12:00:00.000Z'}]);
    t.egal(n, 1, 'Gmail : une nouvelle réponse (Marc)');
    t.egal(c.reponses['a-02'].r + ' ' + c.reponses['a-02'].source + ' ' + c.reponses['a-02'].date, 'neutre gmail 2026-12-10T10:00:00.000Z', 'Marc : « a répondu », première réponse gardée');
    t.egal(c.reponses['a-01'].r + ' ' + c.reponses['a-01'].dateMail, 'favorable 2026-12-10T08:30:00.000Z', 'Claire : le pointage reste, l’heure Gmail sert au délai');
    C.repondreCampagne(d, c.id, 'a-02', 'favorable', '2026-12-11T18:00:00.000Z', 'pointage');
    t.egal(c.reponses['a-02'].r + ' ' + c.reponses['a-02'].date, 'favorable 2026-12-10T10:00:00.000Z', 'pointé favorable ensuite : le délai reste celui du vrai mail');
    t.egal(C.bilanCampagne(d, c, '2026-12-11').delaiMoyenHeures, Math.round((0.5 + 2) / 2 * 10) / 10, 'délai moyen : 30 min et 2 h');
  }, {groupe: 'C. Cohérence'});

  Q.cas('1.15 : statistiques des envois (double calcul)', function (t) {
    var auj = '2026-12-11', d = C.vide();
    d.lieux = [{id: 'L', nom: 'Salle'}]; d.cours = [{id: 'cs', nom: 'Soir', lieuId: 'L', jour: 1, debut: '18:30', capacite: 10, actif: true}];
    ['A', 'B', 'K', 'F', 'G'].forEach(function (id, i) { d.adherents.push({id: id, prenom: id, nom: 'N' + id, statut: 'actif', naissance: ['1950-01-01', '1960-06-01', '1990-06-01', '1955-06-01', '1985-06-01'][i], genre: i % 2 ? 'homme' : 'femme', cree: '2026-01-01', ville: i < 3 ? 'Sisteron' : 'Séderon'}); });
    /* 6 envois : 3 par SMS le lundi soir, 3 par mail le mardi matin (heure locale) */
    var cps = [];
    [['sms', new Date(2026, 10, 2, 19, 0)], ['sms', new Date(2026, 10, 9, 19, 0)], ['sms', new Date(2026, 10, 16, 19, 0)], ['mail', new Date(2026, 10, 3, 9, 0)], ['mail', new Date(2026, 10, 10, 9, 0)], ['mail', new Date(2026, 10, 17, 9, 0)]].forEach(function (x, i) {
      cps.push(C.nouvelleCampagne(d, {moyen: x[0], ids: ['A', 'B', 'K', 'F', 'G'], modele: i < 3 ? 'rappel' : 'relance'}, x[1].toISOString()));
    });
    /* SMS : A, B, K répondent à chaque fois (favorables sauf K) ; mail : seul A répond */
    cps.slice(0, 3).forEach(function (c) { C.repondreCampagne(d, c.id, 'A', 'favorable', new Date(Date.parse(c.date) + 3600000).toISOString()); C.repondreCampagne(d, c.id, 'B', 'favorable', new Date(Date.parse(c.date) + 7200000).toISOString()); C.repondreCampagne(d, c.id, 'K', 'defavorable', new Date(Date.parse(c.date) + 10800000).toISOString()); });
    cps.slice(3).forEach(function (c) { C.repondreCampagne(d, c.id, 'A', 'neutre', new Date(Date.parse(c.date) + 86400000).toISOString()); });
    d.contacts = []; cps.forEach(function (c) { C.noterContact(d, c.destinataires, c.moyen, 'x', c.date); });
    for (var i = 0; i < 6; i++) C.noterContact(d, ['G'], 'whatsapp', 'y', new Date(2026, 10, 20 + i, 12).toISOString());
    var r = C.statsMessages(d, {du: '2026-11-01', au: '2026-11-30', auj: auj});
    t.egal(r.campagnes + ' ' + r.envois + ' ' + r.personnes, '6 30 5', '6 envois, 30 messages, 5 personnes');
    var m = {}; r.parMoyen.forEach(function (x) { m[x.cle] = x; });
    t.egal([m.sms.envois, m.sms.reponses, m.sms.tauxReponse, m.sms.tauxFavorable, m.sms.delaiMoyenHeures].join(), '15,9,60,67,2', 'SMS : 9 réponses sur 15 (60 %), 6 favorables sur 9, 2 h en moyenne');
    t.egal([m.mail.envois, m.mail.reponses, m.mail.tauxReponse, m.mail.tauxFavorable, m.mail.delaiMoyenHeures].join(), '15,3,20,0,24', 'mail : 3 sur 15 (20 %), aucune favorable, 24 h');
    t.egal(r.global.tauxReponse + ' ' + r.global.tauxFavorable, '40 50', 'global : 12 sur 30, 6 favorables sur 12');
    t.egal(r.parJour.map(function (x) { return x.cle + ':' + x.tauxReponse; }).join(), 'Lundi:60,Mardi:20', 'par jour d’envoi');
    t.egal(r.parCreneau.map(function (x) { return x.cle + ':' + x.envois; }).join(), 'matin:15,soir:15', 'par moment d’envoi');
    t.egal(r.parModele.map(function (x) { return x.cle + ':' + x.tauxReponse; }).join(), 'rappel:60,relance:20', 'par modèle');
    t.egal(r.parAge.map(function (x) { return x.cle + ':' + x.reponses; }).join(), '30-44:3,60-74:3,75plus:6', 'par âge (réponses) : K 3 + G 0 ; B 3 + F 0 ; A 6');
    t.egal(r.meilleurMoyenParAge.map(function (x) { return x.cle + ':' + x.moyen + ':' + x.taux; }).join(), '30-44:sms:50,60-74:sms:50,75plus:sms:100', 'meilleur moyen par âge');
    t.egal(r.jamais.map(function (x) { return x.id + ':' + x.recus; }).join(), 'F:6,G:6', 'ne répondent jamais : F et G');
    t.egal(r.toujours.map(function (x) { return x.id; }).join(), 'A', 'répond toujours : A');
    t.egal(r.saturation.trop.map(function (x) { return x.id + ':' + x.n; }).join(), 'G:12', 'saturation : G a reçu 12 messages en novembre (seuil 8)');
    t.egal(r.saturation.moyenneParMois, Math.round((6 * 4 + 12) / 5 * 10) / 10, 'messages par personne et par mois');
    t.vrai(r.conseils.some(function (c) { return /^Les messages par SMS obtiennent 60 % de réponses ou de venues, contre 20 % par Mail/.test(c.texte); }), 'conseil : privilégier le SMS');
    t.vrai(r.conseils.some(function (c) { return /^2 personnes n’ont répondu à aucun/.test(c.texte); }) && r.conseils.some(function (c) { return /plus de 8 messages en un mois/.test(c.texte); }), 'conseils : changer de moyen, espacer');
    /* 1.24 : bornes de la période comprises (premier et dernier envoi) */
    t.egal(C.statsMessages(d, {du: '2026-11-02', au: '2026-11-17', auj: auj}).campagnes, 6, 'envois du premier et du dernier jour de la période comptés');
    t.egal(C.statsMessages(d, {du: '2026-11-04', au: '2026-11-16', auj: auj}).campagnes, 3, 'envois hors période écartés');
    t.vrai(r.conseils.some(function (c) { return /Meilleur jour d’envoi : le lundi \(60 %/.test(c.texte); }), 'conseil : meilleur jour');
    var vide = C.statsMessages(C.vide(), {periode: 'tout', auj: auj});
    t.egal([vide.envois, vide.global.tauxReponse, vide.conseils.length].join(), '0,,0', 'sans envoi : rien de cassé');
    var cl = C.classeurStats(C.analyseStrategie(d, {periode: 'tout', auj: auj}), r);
    t.egal(cl.feuilles.slice(-2).map(function (f) { return f.nom; }).join(), 'Envois,Campagnes', 'Excel : feuilles des envois');
    var ex = C.tableauExcel(d, 'campagne', {campagneId: cps[0].id}, auj);
    t.egal(ex.feuilles[0].lignes[3].slice(0, 3).join('|') + ' / ' + ex.feuilles[1].lignes[2].join('|'), 'NA|A|Favorable / Taux de réponse (%)|60', 'Excel d’un envoi');
    var ia = JSON.stringify(C.resumeStatsIA(C.analyseStrategie(d, {periode: 'tout', auj: auj}), r));
    t.vrai(ia.indexOf('"envois"') > 0 && ia.indexOf('NA') < 0 && ia.indexOf('NG') < 0, 'résumé pour l’IA : chiffres des envois, aucun nom');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.15 : bornes exactes (effets, délais, jamais, tris)', function (t) {
    var auj = '2026-12-30', d = C.vide();
    d.lieux = [{id: 'L', nom: 'Salle'}]; d.cours = [{id: 'cs', nom: 'Soir', lieuId: 'L', jour: 1, debut: '18:30', capacite: 10, actif: true}];
    ['A', 'B', 'K', 'Z'].forEach(function (id) { d.adherents.push({id: id, prenom: id, nom: 'N' + id, statut: 'actif'}); });
    d.adherents[3].cree = '2027-06-01';   // fiche datée dans le futur : ancienneté inconnue, rien ne casse
    var c = C.nouvelleCampagne(d, {moyen: 'sms', ids: ['A', 'B', 'K', 'Z']}, '2026-12-01T09:00:00.000Z');
    d.seances.push({id: 's1', coursId: 'cs', date: '2026-12-01', annulee: false, presents: ['A'], essais: [], reserves: ['B'], attente: [], desistements: []});
    d.seances.push({id: 's2', coursId: 'cs', date: '2026-12-22', annulee: false, presents: ['K'], essais: [], reserves: [], attente: [], desistements: []});
    d.seances.push({id: 's3', coursId: 'cs', date: '2026-12-23', annulee: false, presents: ['Z'], essais: [], reserves: [], attente: [], desistements: []});
    d.paiements.push({id: 'p', date: '2026-12-01', montant: 10, objet: 'carte', adherentId: 'Z'});
    var e = C.effetsCampagne(d, c, auj);
    t.egal(JSON.stringify(e), '{"A":{"venu":true},"B":{"reserve":true},"K":{"venu":true},"Z":{"paye":true}}', 'effets le jour même et le 21e jour comptés, le 22e non');
    C.repondreCampagne(d, c.id, 'A', 'favorable', '2026-12-01T09:00:00.000Z'); C.repondreCampagne(d, c.id, 'B', 'favorable', '2026-12-01T13:00:00.000Z');
    t.egal(C.bilanCampagne(d, c, auj).delaiMoyenHeures, 2, 'réponse immédiate (0 h) comptée dans le délai : (0 + 4) ÷ 2');
    var r = C.statsMessages(d, {du: '2026-12-01', au: '2026-12-31', auj: auj});
    t.egal(r.parAnciennete.map(function (x) { return x.cle + ':' + x.envois; }).join(), '?:4', 'ancienneté inconnue sans erreur');
    t.egal(r.parCreneau[0].delaiMoyenHeures, 2, 'délai 0 compté dans les regroupements');
    /* Exactement 3 messages sans rien : « ne répond jamais » */
    var d2 = C.vide(); d2.adherents.push({id: 'X', prenom: 'X', nom: 'NX', statut: 'actif'}, {id: 'Y', prenom: 'Y', nom: 'NY', statut: 'actif'});
    [1, 2, 3].forEach(function (i) { C.nouvelleCampagne(d2, {moyen: 'mail', ids: ['X'].concat(i < 3 ? ['Y'] : [])}, '2026-11-0' + i + 'T09:00:00.000Z'); });
    t.egal(C.statsMessages(d2, {du: '2026-11-01', au: '2026-11-30', auj: auj}).jamais.map(function (x) { return x.id + ':' + x.recus; }).join(), 'X:3', 'X : 3 messages sans retour → jamais ; Y : 2 seulement');
    /* Le moins bon jour d'abord dans la semaine : le conseil désigne bien le meilleur */
    var d3 = C.vide(); ['P', 'Q', 'R', 'S', 'T'].forEach(function (id) { d3.adherents.push({id: id, prenom: id, nom: 'N' + id, statut: 'actif'}); });
    var lun = C.nouvelleCampagne(d3, {moyen: 'mail', modele: 'annulation', ids: ['P', 'Q', 'R', 'S', 'T']}, new Date(2026, 10, 2, 10, 0).toISOString());
    var mar = C.nouvelleCampagne(d3, {moyen: 'sms', modele: 'rappel', ids: ['P', 'Q', 'R', 'S', 'T']}, new Date(2026, 10, 3, 19, 0).toISOString());
    ['P', 'Q', 'R', 'S'].forEach(function (id) { C.repondreCampagne(d3, mar.id, id, 'favorable', new Date(2026, 10, 3, 20, 0).toISOString()); });
    var r3 = C.statsMessages(d3, {du: '2026-11-01', au: '2026-11-30', auj: auj});
    t.vrai(r3.conseils.some(function (x) { return x.texte.indexOf('Meilleur jour d’envoi : le mardi (80 % de retours), le moins bon : le lundi (0 %)') === 0; }), 'meilleur jour : le mardi, même s’il vient après le lundi');
    t.vrai(r3.conseils.some(function (x) { return x.texte.indexOf('Modèle le plus efficace : « Rappel de la séance » (80 %) ; le moins : « Cours annulé » (0 %)') === 0; }), 'meilleur modèle désigné quel que soit l’ordre');
    t.vrai(r3.conseils.some(function (x) { return x.texte.indexOf('Les messages par Mail n’ont eu aucun retour, contre 80 % par SMS') === 0; }), 'moyen sans aucun retour signalé');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.14–1.15 : bornes exactes (suite)', function (t) {
    var auj = '2026-12-02', d = C.vide();
    d.lieux = [{id: 'L', nom: 'Salle'}];
    d.cours = [{id: 'cs', nom: 'Soir', lieuId: 'L', jour: 1, debut: '18:30', capacite: 10, actif: true}, {id: 'cm', nom: 'Matin', lieuId: 'L', jour: 2, debut: '09:00', capacite: 10, actif: true}];
    d.adherents.push({id: 'A', prenom: 'A', nom: 'NA', statut: 'actif', naissance: '1950-01-01', ville: 'sisteron', cree: '2026-09-01'}, {id: 'B', prenom: 'B', nom: 'NB', statut: 'essai', naissance: '1990-01-01', ville: 'séderon', dateEssai: '2026-12-02', cree: '2026-12-02'});
    d.seances.push({id: 's1', coursId: 'cs', date: '2026-11-02', annulee: false, presents: ['A'], essais: [], reserves: [], attente: [], desistements: []});
    d.seances.push({id: 's2', coursId: 'cm', date: '2026-11-03', annulee: false, presents: [], essais: ['A'], reserves: [], attente: [], desistements: []});
    d.seances.push({id: 's3', coursId: 'cs', date: '2026-11-23', annulee: false, presents: ['A'], essais: [], reserves: [], attente: [], desistements: []});
    d.seances.push({id: 's4', coursId: 'cs', date: '2026-12-02', annulee: false, presents: [], essais: ['B'], reserves: [], attente: [], desistements: []});
    d.paiements.push({id: 'p1', date: '2026-11-02', montant: 30, objet: 'carte', adherentId: 'A'}, {id: 'p2', date: '2026-12-02', montant: 15, objet: 'carte', adherentId: 'B'});
    d.depenses.push({id: 'd1', date: '2026-11-02', montant: 5}); d.cartes.push({id: 'cb', adherentId: 'B', date: '2026-12-02', nb: 5});
    d.individuels.push({id: 'i1', adherentId: 'A', date: '2026-11-02', prix: 40}, {id: 'i2', adherentId: 'A', date: '2026-11-01', prix: 99});
    d.contacts = [{adherentId: 'A', date: '2026-11-02T08:00:00Z', moyen: 'sms', objet: 'Relance'}];
    var r = C.analyseStrategie(d, {du: '2026-11-02', au: auj, auj: auj});
    t.egal(r.profil.villes.map(function (x) { return x.libelle; }).join(), 'Sisteron,Séderon', 'villes écrites avec une majuscule');
    t.egal(r.frequentation.parCreneau.map(function (x) { return x.cle + ':' + x.n; }).join(), 'matin:1,soir:3', 'moments : 1 le matin (essai compté), 3 le soir');
    t.egal(r.croisements.age.map(function (x) { return x.cle + ':' + x.parMois; }).join(), '30-44:1,75plus:3', 'venues par mois et par âge (1 mois)');
    t.egal(r.fidelite.essais + ' ' + r.fidelite.convertis, '1 1', 'essai du dernier jour compté (carte le même jour)');
    t.egal(r.argent.recettes + ' ' + r.argent.depenses + ' ' + r.argent.resultat, '45 5 40', 'résultat = recettes − dépenses');
    t.egal(r.argent.payeurs + ' ' + r.argent.parPayeur, r.argent.payeurs + ' ' + C.arrondi(45 / r.argent.payeurs), 'recettes par payeur = recettes ÷ payeurs');
    t.egal(r.argent.parAge.map(function (x) { return x.cle + ':' + x.montant; }).join(), '30-44:15,75plus:30', 'recettes par âge');
    t.egal(r.argent.accompagnements.nombre + ' ' + r.argent.accompagnements.montant, '1 40', 'accompagnement du premier jour compté, celui de la veille non');
    t.egal(r.communication.revenusApresRelance, 1, 'revenu 21 jours après la relance : compté');
    t.egal(C.inactifs(d, auj, 9).map(function (x) { return x.id + ':' + x.jours; }).join(), 'A:9', 'inactif depuis exactement 9 jours : compté');
    t.egal(C.inactifs(d, auj, 10).length, 0, '10 jours : pas encore');
    /* Effets : essai en tête de liste, attente en tête de liste, séance le jour même de la vérification */
    var c = C.nouvelleCampagne(d, {moyen: 'sms', ids: ['A', 'B']}, '2026-11-25T09:00:00.000Z');
    d.seances.push({id: 's5', coursId: 'cm', date: '2026-11-30', annulee: false, presents: [], essais: [], reserves: [], attente: ['A'], desistements: []});
    var e = C.effetsCampagne(d, c, auj);
    t.egal(JSON.stringify(e), '{"A":{"reserve":true},"B":{"venu":true,"paye":true}}', 'essai le jour de la vérification, liste d’attente : comptés');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.15 : migration (historique → campagnes)', function (t) {
    var m = C.migrer({version: 12, contacts: [{adherentId: 'a', date: '2026-11-01T10:00:00Z', moyen: 'sms', objet: 'Rappel', groupe: 'g1'}, {adherentId: 'b', date: '2026-11-01T10:00:00Z', moyen: 'sms', objet: 'Rappel', groupe: 'g1'}, {adherentId: 'a', date: '2026-11-05T10:00:00Z', moyen: 'mail', objet: 'Lettre', groupe: 'g2'}]});
    t.egal(m.version, C.VERSION_DONNEES, 'version à jour');
    t.egal(m.campagnes.map(function (c) { return c.moyen + ':' + c.destinataires.join('+'); }).join(), 'mail:a,sms:a+b', 'le journal devient deux campagnes, la plus récente d’abord');
    var m2 = C.migrer({version: 13, campagnes: [{date: '2026-01-01', moyen: 'sms', destinataires: ['a'], reponses: {a: {r: 'bof'}, b: {r: 'favorable'}}}, {date: 3, moyen: 'sms', destinataires: []}]});
    t.egal(m2.campagnes.length + ' ' + Object.keys(m2.campagnes[0].reponses).join() + ' ' + JSON.stringify(m2.campagnes[0].threads), '1 b []', 'campagnes abîmées réparées');
  }, {groupe: 'C. Cohérence', etat: true});

  /* ---------------- 1.17 : échéances ---------------- */
  function leve(t, fn, msg) { var ok = false; try { fn(); } catch (e) { ok = !!(e && e.message); } t.vrai(ok, msg); }
  Q.cas('1.17 : péremption du matériel, niveaux d’alerte (30 j / 7 j)', function (t) {
    if (!C.echeances) return t.vrai(false, 'module 1.17 absent');
    var d = C.vide(), A = '2026-12-12';
    ['2026-12-15', '2027-01-11', '2027-01-12', '2026-12-10'].forEach(function (p, i) { C.ajouterMateriel(d, {type: 'autre', nom: 'P' + (i + 1), quantite: 1, peremption: p}); });
    var l = C.echeances(d, A).filter(function (e) { return e.type === 'peremption'; });
    t.egal(l.map(function (e) { return e.titre + ':' + e.jours + ':' + e.niveau; }).join(' '), 'P4:-2:bad P1:3:warn P2:30:info P3:31:ok', 'triées par date, 30 j = encore « bientôt », 31 j = à venir');
    t.egal(C.alertesEcheances(d, A).length, 3, '3 alertes (la 4e est à plus de 30 jours)');
    t.egal(C.echeances(d, '2026-12-08').filter(function (e) { return e.titre === 'P1'; })[0].niveau, 'warn', '7 jours pile : très bientôt');
    t.egal(C.echeances(d, '2026-12-07').filter(function (e) { return e.titre === 'P1'; })[0].niveau, 'info', '8 jours : bientôt');
    leve(t, function () { C.ajouterMateriel(d, {type: 'autre', nom: 'X', peremption: '2026-02-30'}); }, '30 février refusé');
    leve(t, function () { C.ajouterMateriel(d, {type: 'autre', nom: 'X', peremption: 'demain'}); }, 'texte refusé');
    var m = C.ajouterMateriel(d, {type: 'tapis', nom: 'T', quantite: 2}); C.modifierMateriel(d, m.id, {peremption: '2027-03-01'});
    t.egal(C.parId(d.materiel, m.id).peremption + '|' + C.parId(d.materiel, m.id).quantite, '2027-03-01|2', 'modifiée sans perdre le reste');
    C.modifierMateriel(d, m.id, {peremption: ''}); t.egal(C.peremption(C.parId(d.materiel, m.id), A), null, 'date effacée : plus d’alerte');
    d.reglages = {echeances: {peremption: false}}; t.egal(C.echeances(d, A).filter(function (e) { return e.type === 'peremption'; }).length, 0, 'type désactivé dans les réglages');
    d.reglages = {echeances: {jours1: 3, jours2: 1}}; t.egal(C.alertesEcheances(d, A).map(function (e) { return e.titre; }).join(), 'P4,P1', 'délais réglés à 3 j');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.17 : abonnements — reconduction, préavis, coût annuel', function (t) {
    if (!C.ajouterAbonnement) return t.vrai(false, 'module 1.17 absent');
    var d = C.vide(), A = '2026-12-12';
    var as = C.ajouterAbonnement(d, {nom: 'Assurance', categorie: 'assurance', montant: 145, rythme: 'annee', fin: '2027-09-15', tacite: true, preavisJours: 60});
    t.egal(C.dateResiliation(as, A), '2027-07-17', '15/09 − 60 jours = 17/07 (calculé à la main)');
    var tel = C.ajouterAbonnement(d, {nom: 'Téléphone', categorie: 'telephone', montant: 9.99, rythme: 'mois', fin: '2026-10-28', tacite: true});
    t.egal(C.prochaineFin(tel, A), '2026-12-28', 'mensuel reconduit : 28/10 → 28/11 → 28/12');
    var t31 = {fin: '2027-01-31', rythme: 'mois', tacite: true};
    t.egal(C.prochaineFin(t31, '2027-02-10') + ' ' + C.prochaineFin(t31, '2027-03-05'), '2027-02-28 2027-03-31', 'contrat du 31 : 28 février puis retour au 31 mars');
    t.egal(C.prochaineFin({fin: '2026-12-01', rythme: 'annee', tacite: false}, A), '2026-12-01', 'sans reconduction : la date passée reste');
    t.egal(C.dateResiliation({fin: '2027-09-15', rythme: 'annee', tacite: false, preavisJours: 60}, A), '', 'pas de résiliation sans reconduction');
    t.egal([C.coutAnnuelAbo({montant: 9.99, rythme: 'mois'}), C.coutAnnuelAbo({montant: 30, rythme: 'trimestre'}), C.coutAnnuelAbo({montant: 50, rythme: 'unique'}), C.coutAnnuelAbo({montant: 100, rythme: 'deuxans'}), C.coutAnnuelAbo({montant: 80, rythme: 'semestre'})].join(' '), '119.88 120 0 50 160', 'coût par an : ×12, ×4, 0, ÷2, ×2');
    var c = C.coutAbonnements(d); t.egal(c.total + ' ' + c.parMois, '264.88 22.07', 'total 145 + 119,88 ; par mois 264,88 ÷ 12');
    C.modifierAbonnement(d, tel.id, {actif: false}); t.egal(C.coutAbonnements(d).total, 145, 'un abonnement arrêté ne compte plus');
    leve(t, function () { C.ajouterAbonnement(d, {nom: '  '}); }, 'nom obligatoire');
    leve(t, function () { C.ajouterAbonnement(d, {nom: 'X', montant: -5}); }, 'montant négatif refusé');
    leve(t, function () { C.ajouterAbonnement(d, {nom: 'X', montant: Infinity}); }, 'montant infini refusé');
    leve(t, function () { C.ajouterAbonnement(d, {nom: 'X', preavisJours: 400}); }, 'préavis démesuré refusé');
    leve(t, function () { C.ajouterAbonnement(d, {nom: 'X', fin: '2027-13-01'}); }, 'mois 13 refusé');
    t.egal(C.ajouterAbonnement(d, {nom: 'S', lien: 'monsite.fr'}).lien + '|' + C.ajouterAbonnement(d, {nom: 'J', lien: 'javascript:alert(1)'}).lien, 'https://monsite.fr|', 'lien complété, lien dangereux retiré');
    t.egal(C.ajouterAbonnement(d, {nom: 'U', rythme: 'unique', tacite: true}).tacite, false, 'paiement unique : jamais de reconduction');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.17 : double calcul — date limite pour résilier', function (t) {
    if (!C.dateResiliation) return t.vrai(false, 'module 1.17 absent');
    var A = '2026-01-01';
    [['2027-03-01', 30], ['2027-01-15', 90], ['2028-02-29', 1], ['2027-12-31', 365]].forEach(function (x) {
      var dt = new Date(Date.UTC(+x[0].slice(0, 4), +x[0].slice(5, 7) - 1, +x[0].slice(8, 10)) - x[1] * 86400000);
      var attendu = dt.toISOString().slice(0, 10);
      t.egal(C.dateResiliation({fin: x[0], rythme: 'annee', tacite: true, preavisJours: x[1]}, A), attendu, x[0] + ' − ' + x[1] + ' j');
    });
    var tot = 0, l = [[12, 'mois'], [7.5, 'trimestre'], [200, 'annee'], [33, 'semestre']];
    l.forEach(function (x) { tot += x[0] * {mois: 12, trimestre: 4, annee: 1, semestre: 2}[x[1]]; });
    var d = C.vide(); l.forEach(function (x, i) { C.ajouterAbonnement(d, {nom: 'a' + i, montant: x[0], rythme: x[1]}); });
    t.proche(C.coutAbonnements(d).total, tot, 0.005, 'total refait à part (144 + 30 + 200 + 66)');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.17 : renouvellement (date, dépense, paiement unique)', function (t) {
    if (!C.renouvelerAbonnement) return t.vrai(false, 'module 1.17 absent');
    var d = C.vide(), A = '2026-12-12';
    var s = C.ajouterAbonnement(d, {nom: 'Site', categorie: 'site', montant: 72, rythme: 'annee', fin: '2026-12-01'});
    var r = C.renouvelerAbonnement(d, s.id, {depense: true}, A);
    t.egal(s.fin + '|' + r.depense.montant + '|' + r.depense.categorie + '|' + r.depense.libelle + '|' + r.depense.date, '2027-12-01|72|communication|Abonnement — Site|2026-12-12', 'avance d’un an, dépense « communication » datée du jour');
    t.egal(s.historique[0].avant + '>' + s.historique[0].apres, '2026-12-01>2027-12-01', 'historique gardé');
    var tel = C.ajouterAbonnement(d, {nom: 'Tel', montant: 9.99, rythme: 'mois', fin: '2026-10-28', tacite: true});
    C.renouvelerAbonnement(d, tel.id, {}, A); t.egal(tel.fin + ' ' + d.depenses.length, '2027-01-28 1', 'reconduit : après la prochaine échéance (28/12) ; pas de dépense sans le demander');
    var u = C.ajouterAbonnement(d, {nom: 'Formation', rythme: 'unique', fin: '2026-12-20'});
    C.renouvelerAbonnement(d, u.id, {depense: true, montant: 120, mode: 'cheque'}, A); t.egal(u.actif + ' ' + d.depenses[1].montant + ' ' + d.depenses[1].mode, 'false 120 cheque', 'paiement unique : arrêté, montant saisi');
    var x = C.ajouterAbonnement(d, {nom: 'Sans prix', rythme: 'annee', fin: '2026-12-20'});
    leve(t, function () { C.renouvelerAbonnement(d, x.id, {depense: true}, A); }, 'dépense sans montant refusée');
    t.egal(x.fin, '2026-12-20', 'rien changé après le refus');
    leve(t, function () { C.renouvelerAbonnement(d, 'zz', {}, A); }, 'abonnement introuvable');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.17 : alertes des abonnements et de la résiliation', function (t) {
    if (!C.echeances) return t.vrai(false, 'module 1.17 absent');
    var d = C.vide();
    C.ajouterAbonnement(d, {nom: 'Assurance', montant: 145, rythme: 'annee', fin: '2027-09-15', tacite: true, preavisJours: 60});
    C.ajouterAbonnement(d, {nom: 'Ancien', rythme: 'annee', fin: '2026-12-01'});
    var l = C.echeances(d, '2027-07-01').map(function (e) { return e.type + ':' + e.titre + ':' + e.jours + ':' + e.niveau; });
    t.egal(l.join(' '), 'abonnement:Ancien:-212:bad resiliation:Assurance:16:info abonnement:Assurance:76:ok', 'résilier dans 16 j (alerte), fin dans 76 j (pas encore)');
    t.egal(C.echeances(d, '2027-07-18').filter(function (e) { return e.type === 'resiliation'; }).length, 0, 'date limite passée : plus proposée');
    t.egal(C.echeances(d, '2027-09-10').filter(function (e) { return e.titre === 'Assurance'; })[0].detail.indexOf('Se renouvelle tout seul le 15/09/2027'), 0, 'texte du renouvellement automatique');
    C.modifierAbonnement(d, d.abonnements[1].id, {actif: false}); t.egal(C.echeances(d, '2027-07-01').filter(function (e) { return e.titre === 'Ancien'; }).length, 0, 'arrêté : plus d’alerte');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.17 : adhésions qui se terminent le 31 août', function (t) {
    if (!C.adhesionsAFinir) return t.vrai(false, 'module 1.17 absent');
    var d = C.vide();
    d.adherents.push({id: 'a1', prenom: 'Anne', nom: 'A', statut: 'actif'}, {id: 'a2', prenom: 'Bea', nom: 'B', statut: 'actif'}, {id: 'a3', prenom: 'Cle', nom: 'C', statut: 'essai'}, {id: 'a4', prenom: 'Dan', nom: 'D', statut: 'ancien'});
    C.enregistrerAdhesion(d, 'a1', {date: '2026-09-10'}); C.enregistrerAdhesion(d, 'a2', {date: '2026-09-10'}); C.enregistrerAdhesion(d, 'a2', {date: '2027-07-01', saison: '2027-2028'});
    var x = C.adhesionsAFinir(d, '2027-07-15');
    t.egal([x.saison, x.suivante, x.fin, x.debutAlerte, x.ids.join()].join(' '), '2026-2027 2027-2028 2027-08-31 2027-07-01 a1', 'Anne seule n’est pas réinscrite');
    var e = C.echeances(d, '2027-07-15').filter(function (z) { return z.type === 'adhesion'; })[0];
    t.egal(e.jours + ' ' + e.alerte + ' ' + e.titre, '47 true 1 adhésion 2026-2027 à renouveler', 'alerte en juillet (fenêtre de 61 jours)');
    t.egal(C.echeances(d, '2027-06-30').filter(function (z) { return z.type === 'adhesion'; })[0].alerte, false, 'fin juin : pas encore d’alerte');
    t.egal(C.adhesionsAFinir(d, '2027-09-02').ids.join(), 'a2', 'saison suivante : Béa, inscrite pour 2027-2028 seulement');
    t.vrai(C.MODELES_CONTACT.some(function (m) { return m.id === 'readhesion' && /\{prénom\}/.test(m.texte); }), 'modèle de relance');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.17 : vu, reporter, notification du jour, accueil', function (t) {
    if (!C.marquerEcheanceVue) return t.vrai(false, 'module 1.17 absent');
    var d = C.vide(), A = '2026-12-12';
    ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'].forEach(function (p, i) { C.ajouterMateriel(d, {type: 'autre', nom: 'P' + (i + 1), peremption: p}); });
    var l = C.alertesEcheances(d, A); t.egal(l.length, 5, '5 alertes');
    C.marquerEcheanceVue(d, l[0].cle, A); t.egal(C.alertesEcheances(d, A).length, 4, 'vue : retirée');
    var r = C.reporterEcheance(d, l[1].cle, 7, A); t.egal(r, '2026-12-19', 'reportée de 7 jours');
    t.egal(C.alertesEcheances(d, '2026-12-18').length, 3, 'reportée tant que la date n’est pas atteinte');
    t.egal(C.alertesEcheances(d, '2026-12-19').length, 4, 'revient le jour du report');
    leve(t, function () { C.reporterEcheance(d, l[2].cle, 0, A); }, 'report de 0 jour refusé');
    leve(t, function () { C.reporterEcheance(d, l[2].cle, 1e9, A); }, 'report démesuré refusé');
    C.retablirEcheance(d, l[0].cle); t.egal(C.alertesEcheances(d, A).length, 4, 'remise en alerte');
    C.modifierMateriel(d, d.materiel[1].id, {peremption: '2026-12-26'}); t.egal(C.alertesEcheances(d, A).length, 5, 'nouvelle date = nouvelle alerte');
    var n = C.notificationEcheances(d, A);
    t.egal(n.titre, '5 échéances à surveiller', 'titre de la notification');
    t.egal(n.texte, 'P1 : dans 8 j · P3 : dans 10 j · P4 : dans 11 j · et 2 autre(s)', 'les 3 plus proches');
    C.noterNotificationEcheances(d, A); t.egal(C.notificationEcheances(d, A), null, 'une seule fois par jour');
    t.vrai(!!C.notificationEcheances(d, '2026-12-13'), 'le lendemain, de nouveau');
    d.reglages = {echeances: {notifier: false}}; t.egal(C.notificationEcheances(d, '2026-12-14'), null, 'notification désactivée');
    d.reglages = {};
    var ac = C.accueil(d, A); var f = ac.aFaire.filter(function (x) { return x.cle === 'echeances'; })[0];
    t.egal(f && f.n + ' ' + f.vue, '5 echeances', 'dans « À faire aujourd’hui »');
    t.egal(C.alertesEcheances(C.vide(), A).length, 0, 'données vides : aucune alerte');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.17 : agenda, Excel, échéances de l’association', function (t) {
    if (!C.echeances) return t.vrai(false, 'module 1.17 absent');
    var d = C.vide();
    C.ajouterMateriel(d, {type: 'autre', nom: 'Trousse', peremption: '2027-01-05'});
    C.ajouterAbonnement(d, {nom: 'Assurance', montant: 145, rythme: 'annee', fin: '2027-09-15', tacite: true, preavisJours: 60});
    d.asso.echeances = [{libelle: 'Assemblée générale', date: '2027-01-08'}, {libelle: 'Sans date', date: ''}];
    var ev = C.evenementsAgenda(d, '2027-01-01', '2027-01-31', {elements: ['echeances']});
    var k = Object.keys(ev).filter(function (x) { return /^ech-/.test(x); }).sort();
    t.egal(k.length + ' ' + ev[k[0]].journee + ' ' + ev[k[0]].finDate, '2 true 2027-01-09', 'AG et trousse en journée entière (fin le lendemain)');
    t.vrai(Object.keys(ev).some(function (x) { return ev[x].titre === '⚠ Périme : Trousse'; }), 'titre de la péremption');
    t.egal(Object.keys(C.evenementsAgenda(d, '2027-01-01', '2027-01-31', {elements: ['cours']})).filter(function (x) { return /^ech-/.test(x); }).length, 0, 'pas envoyées si non cochées');
    var x = C.tableauExcel(d, 'abonnements', {}, '2026-12-12'), f = x.feuilles[0].lignes;
    t.egal(f[0].length + ' ' + f[1][0] + ' ' + f[1][5] + ' ' + f[1][9] + ' ' + f[f.length - 2][5], '13 Assurance 145 17/07/2027 145', 'Excel des abonnements');
    var y = C.tableauExcel(d, 'echeances', {}, '2026-12-12').feuilles[0].lignes;
    t.egal(y.slice(1).map(function (l) { return l[0] + ' ' + l[1]; }).join(' / '), '05/01/2027 Péremption / 08/01/2027 Échéance / 17/07/2027 Date limite pour résilier / 15/09/2027 Abonnement', 'Excel des échéances, dans l’ordre');
    t.vrai(C.EXCEL_PERSONNEL.echeances === true, 'contient des noms : jamais par lien public');
    t.egal(C.tableauExcel(d, 'places', {semaines: 1}, '2026-12-12').feuilles[0].nom, 'Places', 'les autres fichiers marchent toujours');
  }, {groupe: 'C. Cohérence'});

  Q.cas('1.17 : cas limites des échéances', function (t) {
    if (!C.echeances) return t.vrai(false, 'module 1.17 absent');
    var A = '2026-12-12', d = C.vide();
    t.egal(C.dateResiliation({fin: '2027-09-15', rythme: 'annee', tacite: true, preavisJours: 0}, A), '', 'préavis 0 : pas de date limite');
    t.egal(C.dateResiliation({fin: '2027-09-15', rythme: 'annee', tacite: true, preavisJours: 1}, A), '2027-09-14', 'préavis 1 jour');
    t.egal(C.prochaineFin({fin: A, rythme: 'mois', tacite: true}, A), A, 'échéance aujourd’hui : pas encore reconduite');
    t.egal(C.prochaineFin({fin: '2016-12-13', rythme: 'mois', tacite: true}, A), '2026-12-13', '10 ans de mensualités : bonne date');
    C.ajouterMateriel(d, {type: 'autre', nom: 'Aujourd’hui', peremption: A});
    var e = C.echeances(d, A)[0]; t.egal(e.jours + ' ' + e.niveau, '0 warn', 'le jour même : très bientôt, pas encore dépassé');
    var d2 = C.vide(); C.ajouterMateriel(d2, {type: 'autre', nom: 'M', peremption: '2027-01-02'}); C.ajouterAbonnement(d2, {nom: 'Z', rythme: 'annee', fin: '2027-01-02'});
    t.egal(C.echeances(d2, A).map(function (x) { return x.type; }).join(), 'abonnement,peremption', 'même jour : ordre stable');
    var d3 = C.vide(); for (var i = 0; i < 500; i++) d3.abonnements.push({id: 'x' + i, nom: 'x'});
    leve(t, function () { C.ajouterAbonnement(d3, {nom: 'un de trop'}); }, '500 abonnements au plus');
    d3.abonnements.length = 499; t.vrai(!!C.ajouterAbonnement(d3, {nom: 'le 500e'}), 'le 500e passe');
    var d4 = C.vide(), ab = C.ajouterAbonnement(d4, {nom: 'M', montant: 1, rythme: 'mois', fin: '2027-01-01'});
    for (var j = 0; j < 31; j++) C.renouvelerAbonnement(d4, ab.id, {}, A);
    t.egal(ab.historique.length + ' ' + ab.fin, '30 2029-08-01', '31 renouvellements : 30 gardés dans l’historique, +31 mois');
    var d5 = C.vide(); d5.echeancesEtat = {vieux: {vu: '2025-11-01'}, recent: {vu: '2026-01-01'}, abime: {vu: 'x'}};
    C.marquerEcheanceVue(d5, 'nouveau', A);
    t.egal(Object.keys(d5.echeancesEtat).sort().join(), 'nouveau,recent', 'marques de plus de 400 jours oubliées');
    var d6 = C.vide(); for (var k = 0; k < 502; k++) d6.echeancesEtat['k' + k] = {vu: C.ajouterJours('2026-01-01', k % 300)};
    d6.echeancesEtat.k0.vu = '2025-11-20'; d6.echeancesEtat.k1.vu = '2025-11-21';
    C.marquerEcheanceVue(d6, 'k502', A);
    var d7 = C.vide(); d7.echeancesEtat = {a: {vu: '2026-12-01'}, b: {reporte: '2026-12-20'}}; C.marquerEcheanceVue(d7, 'c', A);
    t.egal(Object.keys(d7.echeancesEtat).sort().join(), 'a,b,c', 'peu de marques : toutes gardées');
    t.egal(C.peremption({peremption: A}, A).depassee + ' ' + C.peremption({peremption: '2026-12-11'}, A).depassee, 'false true', 'périmé seulement le lendemain');
    var d8 = C.vide(), x8 = C.ajouterAbonnement(d8, {nom: 'X'}); t.egal(C.supprimerAbonnement(d8, 'inconnu') + ' ' + C.supprimerAbonnement(d8, x8.id) + ' ' + d8.abonnements.length, 'false true 0', 'suppression');
    t.egal(C.prochaineFin({fin: '2026-01-01', rythme: 'unique', tacite: true}, A), '2026-01-01', 'paiement unique : jamais avancé');
    t.egal(C.prochaineFin({fin: '2025-03-01', rythme: 'annee', tacite: true}, A) + ' ' + C.prochaineFin({fin: '2026-02-15', rythme: 'trimestre', tacite: true}, A), '2027-03-01 2027-02-15', 'annuel et trimestriel reconduits');
    var d9 = C.vide(); C.ajouterAbonnement(d9, {nom: 'petit', montant: 5, rythme: 'annee'}); C.ajouterAbonnement(d9, {nom: 'gros', montant: 50, rythme: 'mois'}); C.ajouterAbonnement(d9, {nom: 'moyen', montant: 100, rythme: 'annee'});
    t.egal(C.coutAbonnements(d9).lignes.map(function (l) { return l.nom; }).join(), 'gros,moyen,petit', 'du plus cher au moins cher par an');
    var d10 = C.vide(); d10.echeancesEtat = {pile: {vu: C.ajouterJours(A, -400)}, avant: {vu: C.ajouterJours(A, -401)}}; C.marquerEcheanceVue(d10, 'n', A);
    t.egal(Object.keys(d10.echeancesEtat).sort().join(), 'n,pile', 'marque d’il y a 400 jours pile : gardée');
    t.egal(Object.keys(d6.echeancesEtat).length + ' ' + ('k0' in d6.echeancesEtat) + ' ' + ('k1' in d6.echeancesEtat) + ' ' + ('k502' in d6.echeancesEtat), '500 false false true', '500 marques au plus, les plus anciennes partent');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.15 bornes : effets comptés jusqu’au dernier jour du délai', function (t) {
    if (!C.effetsCampagne) return t.vrai(false, 'module 1.15 absent');
    function essai(jourEffet) {
      var d = C.vide(); d.adherents.push({id: 'a', prenom: 'A', nom: 'A', statut: 'actif', contactRefus: true, contactRefusDate: jourEffet});
      d.cours.push({id: 'c1', nom: 'Hatha'}); d.seances.push({id: 'se', coursId: 'c1', date: jourEffet, reserves: ['a'], presents: []});
      d.stages.push({id: 'st', titre: 'S', debut: '2027-01-10', inscrits: [{id: 'i', adherentId: 'a', date: jourEffet}]});
      var c = C.nouvelleCampagne(d, {moyen: 'sms', ids: ['a']}, '2026-11-01T10:00:00Z');
      var e = C.effetsCampagne(d, c, '2026-12-31').a || {};
      return ['reserve', 'inscrit', 'refus'].filter(function (k) { return e[k]; }).join('+') || 'rien';
    }
    t.egal(essai('2026-11-22'), 'reserve+inscrit+refus', '21e jour (01/11 + 21) : encore compté');
    t.egal(essai('2026-11-23'), 'rien', '22e jour : plus compté');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.15 bornes : saturation (messages par mois)', function (t) {
    if (!C.statsMessages) return t.vrai(false, 'module 1.15 absent');
    function trop(n) {
      var d = C.vide(); d.adherents.push({id: 'a', prenom: 'A', nom: 'A', statut: 'actif'});
      d.reglages = {contact: {maxParMois: 3}};
      for (var i = 0; i < n; i++) d.contacts.push({adherentId: 'a', date: '2026-11-0' + (i + 1) + 'T10:00:00Z', moyen: 'sms', objet: 'x'});
      return C.statsMessages(d, {du: '2026-11-01', au: '2026-11-30', auj: '2026-12-01'}).saturation.trop.length;
    }
    t.egal(trop(3) + ' ' + trop(4), '0 1', '3 messages pour un maximum de 3 : pas trop ; 4 : trop');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.11 bornes : nuits, seuil exact, matériel à emporter, tâches après le stage', function (t) {
    var st = {id: 's1', titre: 'S', debut: '2027-03-05', fin: '2027-03-07', places: 0, inscrits: []};
    var o = C.orgaStage(st); t.egal(o.nuits + ' ' + o.nombre, '2 10', '3 jours = 2 nuits ; sans places : 10 par défaut');
    var st1 = {id: 's2', titre: 'S', debut: '2027-03-05', fin: '2027-03-05', places: 0.5, inscrits: []}; t.egal(C.orgaStage(st1).nombre, 1, 'au moins 1 participant');
    var d = C.vide(), s = {id: 's3', titre: 'Atelier', debut: '2027-03-06', fin: '2027-03-06', places: 10, inscrits: [], depensesPrevues: [{montant: 100}]};
    d.stages.push(s); C.orgaStage(s); s.orga.repasFormule = 'aucun'; s.orga.arrondi = '1';
    var r = C.prixStage(d, s, {n: 10}); t.egal(r.prixConseille + ' ' + r.seuil, '10 10', '100 € ÷ 10 = 10 € : seuil exactement 10 (pas 11)');
    s.inscrits = [{id: 'i1', adherentId: 'a'}, {id: 'i2', adherentId: 'b'}, {id: 'i3', adherentId: 'c'}]; s.orga.base = 'nombre'; s.orga.nombre = 12;
    t.egal(C.materielStage(d, s).participants, 12, 'matériel pour 12 prévus (3 inscrits)');
    s.orga.nombre = 2; t.egal(C.materielStage(d, s).participants, 3, 'plus d’inscrits que prévu : 3');
    var d2 = C.vide(), s2 = {id: 's4', titre: 'Passé', debut: '2026-12-05', fin: '2026-12-05', places: 10, inscrits: []}; d2.stages.push(s2); C.orgaStage(s2);
    var aF = function (a) { return C.accueil(d2, a).aFaire.some(function (x) { return x.cle === 'orga'; }); };
    t.egal(aF('2026-12-12') + ' ' + aF('2026-12-13'), 'true false', 'tâches suivies jusqu’à 7 jours après le stage');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.17 : migration (données 14)', function (t) {
    var m = C.migrer({version: 13, materiel: [{id: 'm1', type: 'autre', nom: 'X', quantite: 1, peremption: 'pas une date'}, {id: 'm2', type: 'autre', nom: 'Y', quantite: 1, peremption: '2027-01-01'}],
      abonnements: [{nom: ''}, {nom: 'Bon', montant: 10, rythme: 'mois', fin: '2027-01-01', id: 'ab1'}, {nom: 'Montant faux', montant: 'abc'}, null], echeancesEtat: [1], echeancesNotif: 3});
    t.egal(m.version, C.VERSION_DONNEES, 'version à jour');
    t.vrai(C.VERSION_DONNEES >= 14, 'données version 14 ou plus');
    t.egal(m.materiel.map(function (x) { return x.peremption || '-'; }).join(), '-,2027-01-01', 'date de péremption abîmée effacée');
    t.egal(m.abonnements.map(function (a) { return a.id + ':' + a.nom; }).join(), 'ab1:Bon', 'abonnements abîmés retirés');
    t.egal(JSON.stringify(m.echeancesEtat) + '|' + m.echeancesNotif, '{}|', 'états réparés');
    var v = C.migrer({version: 12}); t.vrai(Array.isArray(v.abonnements) && v.abonnements.length === 0, 'ancienne sauvegarde : liste vide');
    var e = C.exemple(); t.egal(e.abonnements.length + ' ' + e.materiel.filter(function (x) { return x.peremption; }).length, '3 2', 'exemple fictif');
  }, {groupe: 'C. Cohérence', etat: true});

  /* ---------------- 1.18 : statistiques du site ---------------- */
  function siteJours(d, du, n, v, p) { var s = C.etatSite(d); for (var i = 0; i < n; i++) s.jours[C.ajouterJours(du, i)] = {v: typeof v === 'function' ? v(i) : v, p: p == null ? 2 * (typeof v === 'function' ? v(i) : v) : p}; s.source = s.source || 'koko'; }
  Q.cas('1.18 : origine des visiteurs et types de pages', function (t) {
    if (!C.categorieSource) return t.vrai(false, 'module 1.18 absent');
    var l = ['https://www.google.fr/search?q=yoga', 'google', 'l.facebook.com', 'https://m.facebook.com/', 'l.instagram.com', 'duckduckgo.com', 'chatgpt.com', 'web.whatsapp.com', 'mail.google.com', 't.co', 'lemonde.fr', '', '(direct)'];
    t.egal(l.map(function (x) { return C.categorieSource(x); }).join(), 'google,google,facebook,facebook,instagram,moteurs,ia,messagerie,messagerie,autres,autres,direct,direct', 'classement des sites d’origine');
    t.egal(C.categorieSource('', 'Organic Search') + ' ' + C.categorieSource('(direct)', 'Direct') + ' ' + C.categorieSource('', 'Email'), 'moteurs direct messagerie', 'canaux de Google Analytics sans adresse');
    t.egal(C.hoteSource('HTTPS://WWW.Google.FR/search?q=x'), 'google.fr', 'adresse réduite au nom du site');
    var p = [['Accueil', '/'], ['Tarifs', '/tarifs/'], ['Stage d’hiver', '/stages/hiver/'], ['Contact', '/contact/'], ['Yoga thérapie', '/yoga-therapie/'], ['Les cours', '/cours/'], ['Mon article', '/2026/11/respirer/'], ['Mentions légales', '/mentions/'], ['Inscription au stage', '/x/'], ['Accueil', 'https://site.fr/']];
    t.egal(p.map(function (x) { return C.categoriePage(x[0], x[1]); }).join(), 'accueil,tarifs,stages,contact,accompagnement,cours,blog,autres,tarifs,accueil', 'classement des pages');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.18 : lecture des réponses Koko Analytics et Google Analytics', function (t) {
    if (!C.lireKokoJours) return t.vrai(false, 'module 1.18 absent');
    t.egal(JSON.stringify(C.lireKokoJours([{date: '2026-12-01', visitors: 5, pageviews: 9}, {date: '2026-13-01', visitors: 1, pageviews: 1}, {date: '2026-12-02 00:00:00', visitors: -3, pageviews: 1e12}, null])), '[{"date":"2026-12-01","v":5,"p":9},{"date":"2026-12-02","v":0,"p":10000000}]', 'jours : date fausse retirée, nombres bornés');
    t.egal(C.lireKokoJours('pas une liste').length + C.lireKokoPages({}).length + C.lireKokoSources(null).length, 0, 'réponse inattendue : rien');
    var pg = C.lireKokoPages([{path: '/a/', post_title: 'A', visitors: 2, pageviews: 3}, {post_permalink: 'https://site.fr/b/', label: 'B', visitors: 4, pageviews: 8}, {label: '<script>', visitors: 1, pageviews: 1}]);
    t.egal(pg.map(function (x) { return x.t + '@' + x.c + ':' + x.p; }).join(' '), 'B@/b/:8 A@/a/:3 <script>@/:1', 'pages triées, adresse réduite (le texte est échappé à l’affichage)');
    t.egal(C.lireKokoSources([{url: 'https://www.google.com', visitors: 8}, {url: '', visitors: 50}, {value: 'l.facebook.com', unique_hits: 3}]).map(function (x) { return x.nom + ':' + x.cat + ':' + x.v; }).join(), 'google.com:google:8,l.facebook.com:facebook:3', 'sources (ancienne et nouvelle forme)');
    t.egal([C.lireKokoDirect(4), C.lireKokoDirect({count: 3}), C.lireKokoDirect('x'), C.lireKokoDirect(-2)].join(), '4,3,0,0', 'visiteurs en ce moment');
    var j = C.lireGA('jours', {lignes: [{d: ['20261201'], m: [10, 25, 12, 84.6, 3]}, {d: ['2026xx01'], m: [1]}]});
    t.egal(JSON.stringify(j), '[{"date":"2026-12-01","v":10,"p":25,"s":12,"duree":85,"n":3}]', 'Google : jours');
    t.egal(C.lireGA('appareils', {lignes: [{d: ['mobile'], m: [3]}, {d: ['desktop'], m: [5]}, {d: ['(not set)'], m: [9]}]}).map(function (x) { return x.nom + ':' + x.v; }).join(), 'Ordinateur:5,Téléphone:3', 'Google : appareils en français, « (not set) » retiré');
    t.egal(C.lireGA('sources', {lignes: [{d: ['(direct)', 'Direct'], m: [7]}, {d: ['google', 'Organic Search'], m: [9]}]}).map(function (x) { return x.nom + ':' + x.cat; }).join(), 'google:google,direct:direct', 'Google : sources');
    t.egal(C.lireGA('inconnu', {lignes: [{d: ['x'], m: [1]}]}).length, 0, 'type inconnu : rien');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.18 : historique gardé, mois à relire, adresses demandées', function (t) {
    if (!C.integrerJoursSite) return t.vrai(false, 'module 1.18 absent');
    var d = C.vide(), l = []; for (var i = 0; i < 1105; i++) l.push({date: C.ajouterJours('2023-01-01', i), v: 1, p: 1});
    t.egal(C.integrerJoursSite(d, l, 'koko'), 1100, '1 100 jours gardés au plus');
    t.vrai(!d.siteStats.jours['2023-01-05'] && !!d.siteStats.jours['2023-01-06'], 'les plus anciens partent');
    for (var m = 0; m < 40; m++) C.integrerMoisSite(d, C.ajouterMois('2023-01-01', m).slice(0, 7), 'pages', [{t: 'x', c: '/', v: 1, p: 1}]);
    t.egal(Object.keys(d.siteStats.mois).length + ' ' + Object.keys(d.siteStats.mois).sort()[0], '36 2023-05', '36 mois gardés au plus');
    leve(t, function () { C.integrerMoisSite(d, '2026-13', 'pages', []); }, 'mois 13 refusé');
    leve(t, function () { C.integrerMoisSite(d, '2026-12', 'motsDePasse', []); }, 'rubrique inconnue refusée');
    var A = '2026-12-12', v = C.vide();
    t.egal(C.moisAMettreAJour(v, A).join(), '2026-01,2026-02,2026-03,2026-04,2026-05,2026-06,2026-07,2026-08,2026-09,2026-10,2026-11,2026-12', 'première fois : 12 mois');
    siteJours(v, '2026-10-01', 3, 4); v.siteStats.derniere = '2026-10-15T08:00:00Z';
    t.egal(C.moisAMettreAJour(v, A).join(), '2026-10,2026-11,2026-12', 'ensuite : depuis la dernière lecture');
    v.siteStats.derniere = '2024-01-01T08:00:00Z'; t.egal(C.moisAMettreAJour(v, A).length + ' ' + C.moisAMettreAJour(v, A)[0], '12 2026-01', 'lecture très ancienne : 12 mois au plus');
    v.siteStats.source = 'exemple'; t.egal(C.moisAMettreAJour(v, A).length, 12, 'après l’exemple : tout relire');
    var q = C.requetesKoko('https://yoga.fr/', ['2026-11', '2026-12'], A);
    t.egal(q.length + ' ' + q[0].url, '6 https://yoga.fr/wp-json/koko-analytics/v1/stats?start_date=2026-11-01&end_date=2026-12-12&monthly=0', 'requêtes Koko : jours, 2 × (pages, sources), en ce moment');
    t.egal(q[3].url, 'https://yoga.fr/wp-json/koko-analytics/v1/posts?start_date=2026-12-01&end_date=2026-12-12&offset=0&limit=50', 'mois en cours arrêté à aujourd’hui');
    t.egal(q[5].url.split('?')[1], 'since=-1%20hour', 'dernière heure');
    leve(t, function () { C.requetesKoko('http://yoga.fr', ['2026-12'], A); }, 'site sans https refusé');
    var g = C.requetesGA(['2026-11', '2026-12'], A); t.egal(g.length + ' ' + g[0].du + ' ' + g[6].type + ' ' + g[6].du + ' ' + g[6].au, '11 2026-11-01 pages 2026-12-01 2026-12-12', 'rapports Google : jours puis 5 par mois');
    t.egal(C.bornesMoisSite('2026-02', '2026-12-12').au + ' ' + C.bornesMoisSite('2028-02').au, '2026-02-28 2028-02-29', 'fin de mois (année bissextile)');
    t.vrai(/^L’extension Koko Analytics n’est pas installée/.test(C.erreurKoko(404, '{"code":"rest_no_route"}')) && /mot de passe/.test(C.erreurKoko(401, '')) && /administrateur/.test(C.erreurKoko(403, '')) && /^Pas de connexion/.test(C.erreurKoko(0, '')) && C.erreurKoko(500, '{"message":"oups"}') === 'Le site a répondu une erreur (500) : oups', 'messages d’erreur clairs');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.18 : périodes et chiffres d’une période', function (t) {
    if (!C.statsSite) return t.vrai(false, 'module 1.18 absent');
    var A = '2026-12-12', P = function (c) { var x = C.periodeSite(c, A); return x.du + '>' + x.au + ' ' + x.nbJours + ' ' + x.precedent.du + '>' + x.precedent.au; };
    t.egal(P('7j'), '2026-12-06>2026-12-12 7 2026-11-29>2026-12-05', '7 derniers jours et la semaine d’avant');
    t.egal(P('moisPrec'), '2026-11-01>2026-11-30 30 2026-10-02>2026-10-31', 'le mois dernier');
    t.egal(P('mois') + ' | ' + P('saison').slice(0, 10) + ' | ' + P('12m').slice(0, 25), '2026-12-01>2026-12-12 12 2026-11-19>2026-11-30 | 2026-09-01 | 2025-12-13>2026-12-12 365', 'ce mois, saison, 12 mois');
    t.egal(C.periodeSite('nimporte', A).code, '30j', 'période inconnue : 30 jours');
    var d = C.vide(); siteJours(d, '2026-11-24', 7, 5); siteJours(d, '2026-12-01', 7, function (i) { return i === 4 ? 24 : 10; });
    var r = C.statsSite(d, {du: '2026-12-01', au: '2026-12-08', auj: A});
    t.egal([r.visiteurs, r.pagesVues, r.pagesParVisiteur, r.joursConnus, r.moyenneJour, r.precedent.visiteurs, r.evolution].join(' '), '84 168 2 7 12 35 140', '84 visiteurs (6 × 10 + 24), 168 pages ; 35 la semaine d’avant : +140 %');
    t.egal(r.parJour.length + ' ' + r.parJour[7].connu + ' ' + r.meilleurJour.date, '8 false 2026-12-05', 'jour sans chiffre et meilleur jour');
    t.egal(r.joursSemaine.map(function (j) { return j.moyenne; }).join(), '10,10,10,10,10,24,10', 'samedi 5 décembre : 24 (le 1er décembre est un mardi)');
    t.egal(C.statsSite(d, {du: '2026-11-24', au: '2026-11-30', auj: A}).evolution, null, 'pas de période précédente connue : pas de comparaison');
    C.integrerMoisSite(d, '2026-12', 'sources', [{nom: 'google.com', cat: 'google', v: 20}, {nom: 'l.facebook.com', cat: 'facebook', v: 10}]);
    C.integrerMoisSite(d, '2026-12', 'pages', [{t: 'Tarifs', c: '/tarifs/', v: 10, p: 30}, {t: 'Accueil', c: '/', v: 30, p: 70}]);
    r = C.statsSite(d, {du: '2026-12-01', au: '2026-12-08', auj: A});
    t.egal(r.sources.map(function (z) { return z.cat + ' ' + z.part; }).join(), 'direct 64,google 24,facebook 12', 'accès direct = 84 visiteurs du mois − 30 venus d’ailleurs ; 20/84 = 24 %');
    t.egal(r.categoriesPages.map(function (z) { return z.cat + ' ' + z.part; }).join() + ' ' + r.pages[0].t, 'accueil 70,tarifs 30 Accueil', 'types de pages');
    d.siteStats.source = 'ga'; t.egal(C.statsSite(d, {du: '2026-12-01', au: '2026-12-08', auj: A}).sources.map(function (z) { return z.cat; }).join(), 'google,facebook', 'Google Analytics donne lui-même l’accès direct');
    t.egal(JSON.stringify(C.visitesSemaine(d, A)), '{"v":20,"evolution":-73}', '6-12 décembre : 20 visiteurs connus contre 74 la semaine d’avant');
    t.egal(C.visitesSemaine(d, '2027-03-01'), null, 'pas de chiffres sur les 7 derniers jours : rien sur l’accueil');
    t.egal(JSON.stringify(C.visitesSemaine(d, '2026-12-07')), '{"v":84,"evolution":140}', 'accueil au 7 décembre : 1er-7 décembre = 84, contre 35 : +140 %');
    var e = C.vide(); e.siteStats = {source: 'ga', jours: {'2026-12-01': {v: 10, p: 20, s: 10, duree: 60, n: 4}, '2026-12-02': {v: 10, p: 20, s: 30, duree: 120, n: 6}}, mois: {}};
    var g = C.statsSite(e, {du: '2026-12-01', au: '2026-12-02', auj: A}); t.egal(g.dureeMoyenne + ' ' + g.nouveaux + ' ' + g.sessions, '105 10 40', 'durée moyenne pondérée : (10 × 60 + 30 × 120) ÷ 40 = 105 s');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.18 : double calcul — évolution et moyenne', function (t) {
    if (!C.statsSite) return t.vrai(false, 'module 1.18 absent');
    var d = C.vide(), a = 0, b = 0, ja = 0;
    for (var i = 0; i < 28; i++) { var j = C.ajouterJours('2026-11-01', i), v = (i * 7) % 13 + 2; C.etatSite(d).jours[j] = {v: v, p: v * 3}; if (i >= 14) { a += v; ja++; } else b += v; }
    var r = C.statsSite(d, {du: '2026-11-15', au: '2026-11-28', auj: '2026-12-12'});
    t.egal(r.visiteurs, a, 'total refait à part'); t.egal(r.evolution, Math.round((a - b) / b * 100), 'évolution refaite à part');
    t.egal(r.moyenneJour, Math.round(a / ja * 10) / 10, 'moyenne refaite à part'); t.egal(r.pagesParVisiteur, 3, '3 pages par visiteur');
  }, {groupe: 'B. Double calcul'});

  Q.cas('1.18 : effet des publications et des envois', function (t) {
    if (!C.effetPublications) return t.vrai(false, 'module 1.18 absent');
    var A = '2026-11-25', d = C.vide();
    siteJours(d, '2026-11-01', 20, function (i) { return i >= 9 && i <= 11 ? 20 : 10; });
    d.publications = [
      {id: 'p1', titre: 'Stage d’hiver', rapport: {facebook: {etat: 'ok', quand: '2026-11-10T09:00:00'}, instagram: {etat: 'erreur'}}},
      {id: 'p2', titre: 'Article', rapport: {site: {etat: 'ok', quand: '2026-11-15T09:00:00'}}},
      {id: 'p3', titre: 'Trop récent', rapport: {site: {etat: 'ok', quand: '2026-11-19T09:00:00'}}},
      {id: 'p4', titre: 'Pas partie', rapport: {site: {etat: 'erreur'}}}];
    var e = C.effetPublications(d, {auj: A});
    t.egal(e.liste.map(function (x) { return x.id + ':' + x.reseaux.join('+') + ':' + x.avant + '>' + x.apres + ':' + x.hausse; }).join(' '), 'p2:site:14.3>10:-30 p1:facebook:10>20:100', 'Facebook : 10 → 20 visiteurs par jour (+100 %) ; article : 14,3 → 10 (−30 %) ; trop récent et raté ignorés');
    t.egal(e.parReseau.map(function (x) { return x.reseau + ' ' + x.hausseMoyenne; }).join(), 'facebook 100,site -30', 'par réseau');
    d.reglages = {site: {effetJours: 1}}; t.egal(C.effetPublications(d, {auj: A}).liste.map(function (x) { return x.hausse; }).join(), '-12,-30,100', 'effet sur 1 jour : la publication du 19 devient mesurable (10 contre 11,4 avant)');
    d.reglages = {};
    t.egal(C.datePublication({rapport: {site: {etat: 'programme'}}, quand: new Date('2026-11-12T10:00:00').getTime()}) + ' ' + C.datePublication({rapport: {}}), '2026-11-12 ', 'publication programmée : sa date prévue');
    d.adherents.push({id: 'a', prenom: 'A', nom: 'A', statut: 'actif'});
    d.campagnes = [{id: 'c1', date: '2026-11-10T08:00:00', moyen: 'sms', objet: 'Stage', destinataires: ['a'], reponses: {}}];
    var v = C.effetEnvois(d, {auj: A}); t.egal(v.liste.length + ' ' + v.liste[0].hausse + ' ' + v.parMoyen[0].moyen + ' ' + v.parMoyen[0].hausseMoyenne, '1 100 sms 100', 'effet d’un envoi de SMS');
    t.egal(C.effetPublications(d, {auj: A, du: '2026-11-12'}).liste.length, 1, 'filtré sur la période');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.18 : pages des stages, essais, conseils, Excel, assistant', function (t) {
    if (!C.stagesEtSite) return t.vrai(false, 'module 1.18 absent');
    var A = '2026-12-12', d = C.vide();
    d.stages.push({id: 's1', titre: 'Stage respiration et pranayama', debut: '2027-01-16', inscrits: [{id: 'i1', adherentId: 'x'}, {id: 'i2', adherentId: 'y'}, {id: 'i3', adherentId: 'z', annule: true}]}, {id: 's2', titre: 'Stage yoga', debut: '2027-02-01', inscrits: []});
    C.integrerMoisSite(d, '2026-11', 'pages', [{t: 'Atelier Respiration', c: '/atelier/', v: 25, p: 30}]); C.integrerMoisSite(d, '2026-12', 'pages', [{t: 'Atelier Respiration', c: '/atelier/', v: 15, p: 20}, {t: 'Accueil', c: '/', v: 99, p: 99}]);
    var st = C.stagesEtSite(d, {auj: A});
    t.egal(st.map(function (x) { return x.id + ':' + x.visiteurs + ':' + x.inscrits + ':' + x.taux; }).join(), 's1:40:2:5', '40 visiteurs pour 2 inscrits = 5 % ; stage aux mots trop généraux ignoré');
    t.egal(C.motsCles('Stage d’hiver à Forcalquier — Yoga'), ['hiver', 'forcalquier'], 'mots-clés d’un titre (sans « stage », « yoga », ni les petits mots)');
    d.adherents.push({id: 'a1', prenom: 'A', nom: 'A', statut: 'actif', dateEssai: '2026-11-05'}, {id: 'a2', prenom: 'B', nom: 'B', statut: 'essai', dateEssai: '2026-11-20'}, {id: 'a3', prenom: 'C', nom: 'C', statut: 'actif', dateEssai: '2026-10-01'});
    C.enregistrerAdhesion(d, 'a1', {date: '2026-11-10'}); C.enregistrerAdhesion(d, 'a3', {date: '2026-10-03'}); C.enregistrerAdhesion(d, 'a3', {date: '2026-12-01', saison: '2027-2028'});
    siteJours(d, '2026-11-01', 30, 4); siteJours(d, '2026-10-01', 31, 2);
    var ad = C.siteEtAdhesions(d, {auj: A}), nov = ad.mois.filter(function (m) { return m.mois === '2026-11'; })[0];
    t.egal([nov.visiteurs, nov.essais, nov.nouveaux, ad.visitesParEssai, ad.visitesParAdherent].join(' '), '120 2 1 61 91', 'novembre : 120 visiteurs, 2 essais, 1 nouvel adhérent ; (120 + 62) ÷ 3 essais = 61 ; 182 ÷ 2 = 91');
    var a = C.analyseSite(d, {du: '2026-11-01', au: '2026-11-30', auj: A});
    t.vrai(a.conseils.some(function (c) { return /61 visites du site pour une séance d’essai/.test(c); }), 'conseil : visites par essai');
    t.vrai(C.conseilsSite({aDonnees: false})[0].indexOf('Pas encore de chiffres') === 0, 'sans chiffres : conseil de liaison');
    var cs = C.conseilsSite({aDonnees: true, evolution: -25, joursSemaine: [{jour: 'lundi', moyenne: 5}, {jour: 'mardi', moyenne: 13}], categoriesPages: [{cat: 'tarifs', part: 12}, {cat: 'contact', part: 4}], sources: [{cat: 'google', part: 10}, {cat: 'facebook', part: 35}], appareils: [{nom: 'Téléphone', part: 70}]}, {publications: {parReseau: [{nom: 'Facebook', n: 3, hausseMoyenne: 90}, {nom: 'Instagram', n: 2, hausseMoyenne: 30}]}});
    t.egal(cs.length, 7, '7 conseils : baisse, réseau, jour, tarifs, Google, réseaux sociaux, téléphone');
    t.vrai(/baissent de 25 %/.test(cs[0]) && /« Facebook » amènent 3 fois plus/.test(cs[1]) && /le mardi/.test(cs[2]) && /16 %/.test(cs[3]) && /\(10 %\)/.test(cs[4]) && /35 %/.test(cs[5]) && /70 %/.test(cs[6]), 'textes des conseils');
    t.egal(C.conseilsSite({aDonnees: true, evolution: 5, joursSemaine: [], categoriesPages: [], sources: [], appareils: []}, {})[0], 'Rien de particulier à signaler : les visites sont régulières.', 'rien à dire');
    var x = C.tableauExcel(d, 'site', {periode: '30j'}, A);
    t.egal(x.feuilles.map(function (f) { return f.nom; }).join(), 'Résumé,Par jour,Pages,Origine,Publications,Mois', 'Excel : 6 feuilles (pays, villes, appareils seulement avec Google)');
    var ia = C.resumeSiteIA(C.analyseSite(d, {periode: '30j', auj: A}));
    t.vrai(/visiteurs/.test(ia) && !/\bA\b A|Respiration/.test(ia.replace('pages les plus vues', '')) === false || ia.indexOf('a1') < 0, 'assistant : chiffres seulement');
    t.vrai(ia.indexOf('a1') < 0 && ia.indexOf('dateEssai') < 0, 'aucun identifiant de personne envoyé à l’assistant');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.18 : bornes des périodes et des parts', function (t) {
    if (!C.effetPublications) return t.vrai(false, 'module 1.18 absent');
    var A = '2026-11-25', d = C.vide(); siteJours(d, '2026-11-01', 20, 10);
    d.publications = [{id: 'p', titre: 'X', rapport: {site: {etat: 'ok', quand: '2026-11-10T09:00:00'}}}];
    d.adherents.push({id: 'a', prenom: 'A', nom: 'A', statut: 'actif'}); d.campagnes = [{id: 'c', date: '2026-11-10T08:00:00', moyen: 'mail', objet: 'x', destinataires: ['a'], reponses: {}}];
    t.egal(C.effetPublications(d, {auj: A, du: '2026-11-10', au: '2026-11-10'}).liste.length + ' ' + C.effetEnvois(d, {auj: A, du: '2026-11-10', au: '2026-11-10'}).liste.length, '1 1', 'publication et envoi du premier et du dernier jour de la période comptés');
    t.egal(C.effetPublications(d, {auj: A, du: '2026-11-11'}).liste.length + ' ' + C.effetEnvois(d, {auj: A, au: '2026-11-09'}).liste.length, '0 0', 'hors période : non comptés');
    var e = C.vide(); e.siteStats = {source: 'ga', jours: {'2026-12-01': {v: 4, p: 4}}, mois: {'2026-12': {appareils: [{nom: 'Téléphone', v: 3}, {nom: 'Ordinateur', v: 1}], pays: [{nom: 'France', v: 9}, {nom: 'Suisse', v: 1}]}}};
    var r = C.statsSite(e, {du: '2026-12-01', au: '2026-12-01', auj: '2026-12-12'});
    t.egal(r.appareils.map(function (x) { return x.part; }).join() + ' ' + r.pays.map(function (x) { return x.part; }).join(), '75,25 90,10', 'parts : 3 sur 4 = 75 %, 9 sur 10 = 90 %');
    var s = C.vide(); s.stages.push({id: 'x', titre: 'Stage Méditation', debut: C.ajouterJours('2026-12-12', 180), inscrits: []}, {id: 'y', titre: 'Stage Méditation bis', debut: C.ajouterJours('2026-12-12', 181), inscrits: []}, {id: 'z', titre: 'Stage Méditation ancien', debut: C.ajouterJours('2026-12-12', -365), inscrits: []});
    C.integrerMoisSite(s, '2026-12', 'pages', [{t: 'Méditation', c: '/meditation/', v: 3, p: 3}]);
    t.egal(C.stagesEtSite(s, {auj: '2026-12-12'}).map(function (x) { return x.id; }).sort().join(), 'x,z', 'stages de −365 à +180 jours compris');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.12 / 1.14 / 1.15 / 1.17 bornes complémentaires', function (t) {
    var T = C.therapieVide(), su = C.nouveauSuivi(T, {nom: 'X'}), se = C.ajouterSeanceTherapie(T, su.id, {date: '2026-10-01'}), it = C.ajouterAuProgramme(T, su.id, {type: 'libre', titre: 'Respirer'});
    t.egal([C.retirerSeanceTherapie(T, su.id, 'inconnue'), C.retirerSeanceTherapie(T, su.id, se.id), C.retirerDuProgramme(T, su.id, 'inconnu'), C.retirerDuProgramme(T, su.id, it.id)].join(), 'false,true,false,true', 'retirer : vrai seulement si quelque chose est retiré');
    var d = C.vide(); d.adherents.push({id: 'a', prenom: 'A', nom: 'A', statut: 'actif'}, {id: 'b', prenom: 'B', nom: 'B', statut: 'actif'});
    d.stages.push({id: 's1', titre: 'S', debut: '2026-11-01', inscrits: []}, {id: 's0', titre: 'T', debut: '2026-10-31', inscrits: []});
    t.egal(C.analyseStrategie(d, {du: '2026-11-01', au: '2026-11-30', auj: '2026-12-01'}).stages.map(function (x) { return x.id || x.titre; }).join(), 's1', 'stage du premier jour de la période compté, la veille non');
    d.reglages = {contact: {maxParMois: 3}};
    ['b', 'b', 'b', 'b', 'a', 'a', 'a', 'a', 'a'].forEach(function (id, i) { d.contacts.push({adherentId: id, date: '2026-11-0' + (i + 1) + 'T10:00:00Z', moyen: 'sms', objet: 'x'}); });
    for (var i = 0; i < 3; i++) d.campagnes.push({id: 'c' + i, date: '2026-11-1' + i + 'T10:00:00Z', moyen: 'sms', objet: 'x', destinataires: ['a', 'b'], reponses: {a: {r: 'neutre', date: '2026-11-1' + i + 'T12:00:00Z'}}, threads: []});
    var r = C.statsMessages(d, {du: '2026-11-01', au: '2026-11-30', auj: '2026-12-01'});
    t.egal(r.saturation.trop.map(function (x) { return x.id + x.n; }).join(), 'a5,b4', 'trop de messages : le plus sollicité d’abord');
    t.egal(r.toujours.map(function (x) { return x.id; }).join() + ' ' + r.jamais.map(function (x) { return x.id; }).join(), 'a b', '3 messages, 3 réponses : répond toujours ; 3 sans réponse : jamais');
    var e = C.vide(); e.adherents.push({id: 'a', prenom: 'A', nom: 'A', statut: 'actif', contactRefus: true, contactRefusDate: '2026-11-01'});
    e.stages.push({id: 'st', titre: 'S', debut: '2027-01-10', inscrits: [{id: 'i', adherentId: 'a', date: '2026-11-01'}]});
    var c = C.nouvelleCampagne(e, {moyen: 'sms', ids: ['a']}, '2026-11-01T10:00:00Z'), ef = C.effetsCampagne(e, c, '2026-12-31').a;
    t.egal(!!ef.inscrit + ' ' + !!ef.refus, 'true true', 'inscription et refus le jour même de l’envoi comptés');
    var ab = C.vide(); C.ajouterAbonnement(ab, {nom: 'a', categorie: 'salle', montant: 10, rythme: 'mois'}); C.ajouterAbonnement(ab, {nom: 'b', categorie: 'salle', montant: 30, rythme: 'annee'}); C.ajouterAbonnement(ab, {nom: 'c', categorie: 'site', montant: 6, rythme: 'annee'});
    t.egal(JSON.stringify(C.coutAbonnements(ab).parCategorie), '{"salle":150,"site":6}', 'coût par catégorie : 120 + 30 = 150');
    var h = C.vide(); C.ajouterMateriel(h, {type: 'autre', nom: 'H', peremption: C.ajouterJours('2026-12-12', 365)}); C.ajouterMateriel(h, {type: 'autre', nom: 'I', peremption: C.ajouterJours('2026-12-12', 366)});
    t.egal(C.echeances(h, '2026-12-12').map(function (x) { return x.titre; }).join(), 'H', 'échéances jusqu’à 365 jours compris');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.18 : migration (données 15) et exemple', function (t) {
    if (!C.etatSite) return t.vrai(false, 'module 1.18 absent');
    var m = C.migrer({version: 14, siteStats: {source: 'piratage', propriete: 'properties/12;drop', jours: {'2026-12-01': {v: '5', p: -2}, 'pasunedate': {v: 1}, '2026-12-02': 'x'}, mois: {'2026-12': {pages: [{t: 'A', c: '/', v: 1, p: 2, mot: 'secret'}], motsDePasse: [1]}, '2026-13': {}}, enDirect: 'x'}});
    t.egal(m.version, C.VERSION_DONNEES, 'version à jour'); t.vrai(C.VERSION_DONNEES >= 15, 'données version 15 ou plus');
    var s = m.siteStats;
    t.egal([s.source, s.propriete, JSON.stringify(s.jours), Object.keys(s.mois).join(), Object.keys(s.mois['2026-12']).join(), JSON.stringify(s.mois['2026-12'].pages[0]), 'enDirect' in s].join(' | '), ' |  | {"2026-12-01":{"v":5,"p":0}} | 2026-12 | pages | {"v":1,"t":"A","c":"/","p":2} | false', 'données abîmées réparées');
    var v = C.migrer({version: 13}); t.vrai(v.siteStats && typeof v.siteStats.jours === 'object', 'ancienne sauvegarde : rien à afficher');
    var e = C.vide(); C.exempleSite(e, '2026-12-12');
    t.egal(Object.keys(e.siteStats.jours).length + ' ' + Object.keys(e.siteStats.mois).length + ' ' + e.siteStats.source + ' ' + e.siteStats.jours['2026-08-15'].v, '120 4 exemple 7', 'exemple fictif : 120 jours, 4 mois (15 août, un samedi : 7)');
  }, {groupe: 'C. Cohérence', etat: true});

  /* ---------------- 1.19 : lettres aux mairies ---------------- */
  Q.cas('1.19 : distances entre communes (calcul à la main et double calcul)', function (t) {
    if (!C.distanceKm) return t.vrai(false, 'module 1.19 absent');
    var S = {lon: 5.5602, lat: 44.1945}, M = {lon: 5.644, lat: 44.1722}, CM = {lon: 5.7142, lat: 44.1521}, N = {lon: 5.8078, lat: 44.1644};
    /* À la main (projection plane, 1° de latitude = 111,195 km) : Séderon → Châteauneuf-Miravail
       Δlat = 0,0424° → 4,715 km ; Δlon = 0,1540° × cos 44,173° (0,7173) = 0,1105° → 12,283 km ; √(4,715² + 12,283²) = 13,157 km */
    t.proche(C.distanceKm(S, CM), 13.157, 0.01, 'Séderon → Châteauneuf-Miravail ≈ 13,16 km');
    t.proche(C.distanceKm(S, M), 7.127, 0.01, 'Séderon → Montfroc ≈ 7,13 km');
    t.proche(C.distanceKm(CM, N), 7.591, 0.01, 'Châteauneuf-Miravail → Noyers-sur-Jabron ≈ 7,59 km');
    t.egal(C.distanceKm(S, S), 0, 'distance nulle');
    t.proche(C.distanceKm(M, S), C.distanceKm(S, M), 1e-9, 'symétrie');
    /* Double calcul : projection plane écrite ici, sur toutes les communes de la liste */
    var plan = function (a, b) { var k = 111.195, my = (a.lat + b.lat) / 2 * Math.PI / 180; return Math.sqrt(Math.pow((b.lat - a.lat) * k, 2) + Math.pow((b.lon - a.lon) * k * Math.cos(my), 2)); };
    var ecart = 0; C.COMMUNES_ZONE.forEach(function (c) { ecart = Math.max(ecart, Math.abs(C.distanceKm(c, S) - plan(c, S))); });
    t.vrai(ecart < 0.05, 'haversine = projection plane à 50 m près sur 202 communes (écart max ' + ecart.toFixed(4) + ' km)');
    /* Paris (Notre-Dame) → Marseille (Vieux-Port) : 660,5 km (référence géodésique ±1 km) */
    t.proche(C.distanceKm({lon: 2.3499, lat: 48.853}, {lon: 5.3743, lat: 43.2951}), 660.5, 1.5, 'Paris → Marseille ≈ 660 km');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.19 : communes à moins de 30 km de Châteauneuf-Miravail, Montfroc et Séderon', function (t) {
    if (!C.communesProches) return t.vrai(false, 'module 1.19 absent');
    var d = C.vide(), l = C.communesProches(d);
    t.egal(C.COMMUNES_ZONE.length + ' ' + new Set(C.COMMUNES_ZONE.map(function (c) { return c.insee; })).size, '202 202', 'liste fournie sans doublon');
    t.egal(l.length, 158, '158 communes à 30 km');
    t.egal(l.slice(0, 4).map(function (c) { return c.nom + ' ' + c.km; }).join(', '), 'Châteauneuf-Miravail 0, Montfroc 0, Séderon 0, Curel 2.3', 'triées par distance');
    var n = l.filter(function (c) { return c.nom === 'Noyers-sur-Jabron'; })[0];
    t.egal(n.km + ' ' + n.depuis + ' ' + n.cp + ' ' + n.departement, '7.6 Châteauneuf-Miravail 04200 Alpes-de-Haute-Provence', 'Noyers : plus près de Châteauneuf-Miravail');
    t.vrai(l.every(function (c, i) { return i === 0 || l[i - 1].km <= c.km; }), 'ordre croissant');
    /* Double calcul du filtre : chaque commune retenue est à ≤ 30 km d'un centre, chaque commune écartée à > 30 km de tous */
    var centres = ['04051', '26200', '26340'].map(function (i) { return C.communeParCode(d, i); }), pris = {};
    l.forEach(function (c) { pris[c.insee] = 1; });
    var faux = C.COMMUNES_ZONE.filter(function (c) { var m = Math.min.apply(null, centres.map(function (z) { return C.distanceKm(c, z); })); return (Math.round(m * 10) / 10 <= 30) !== !!pris[c.insee]; });
    t.egal(faux.length, 0, 'filtre vérifié commune par commune');
    var dep = {}; l.forEach(function (c) { dep[c.dep] = (dep[c.dep] || 0) + 1; });
    t.egal(Object.keys(dep).sort().map(function (k) { return k + ':' + dep[k]; }).join(' '), '04:63 05:31 26:48 84:16', 'par département (Villebois-les-Pins est drômoise, code postal 05)');
    t.egal(C.communesProches(d, {dep: '26'}).length, 48, 'filtre Drôme');
    t.egal(C.communesProches(d, {rayon: 10}).length, 23, 'rayon 10 km');
    t.egal(C.communesProches(d, {rayon: 0}).length, 3, 'rayon 0 : les trois centres');
    t.egal(C.communesProches(d, {recherche: 'SEDERON'}).map(function (c) { return c.nom; }).join(), 'Séderon', 'recherche sans accents');
    t.egal(C.communesProches(d, {recherche: '04200'}).length, C.communesProches(d).filter(function (c) { return c.cp === '04200'; }).length, 'recherche par code postal');
    C.choisirCentres(d, ['26340']); t.egal(C.communesProches(d, {rayon: 5}).map(function (c) { return c.nom; }).join(), 'Séderon,Barret-de-Lioure,Eygalayes,Vers-sur-Méouge,Villefranche-le-Château', 'un seul centre, 5 km (Villefranche à 5,0 km comprise)');
    leve(t, function () { C.choisirCentres(d, []); }, 'au moins une commune de départ');
    leve(t, function () { C.choisirCentres(d, ['99999']); }, 'commune inconnue refusée');
    leve(t, function () { C.choisirCentres(d, ['04001', '04012', '04013', '04018', '04021', '04027', '04034'].filter(function (i) { return C.communeParCode(d, i); }).concat(['04037'])); }, '6 communes de départ au plus');
    t.egal(C.reglages(C.vide()).lettres.rayon + ' ' + C.reglages(C.vide()).lettres.relanceJours + ' ' + JSON.stringify(C.BORNES_REGLAGES['lettres.rayon']), '30 15 [1,60,1]', 'réglages par défaut');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.19 : lettre type remplie (mairie, gîte, relance)', function (t) {
    if (!C.remplirLettre) return t.vrai(false, 'module 1.19 absent');
    var d = C.vide(); d.asso.ville = 'Noyers-sur-Jabron'; d.asso.cp = '04200'; d.asso.adresse = '1 place';
    var l = C.remplirLettre(d, 'cours', {type: 'mairie', insee: '26340'}, {jour: 'le jeudi', personnes: '10'}, '2027-03-01');
    t.egal(l.destinataire.join(' / '), 'Madame la Maire, Monsieur le Maire / Mairie de Séderon / 26560 SÉDERON', 'adresse sans nom de maire');
    t.egal(l.lieuDate, 'À Noyers-sur-Jabron, le 1er mars 2027', 'lieu et date (1er)');
    t.vrai(/votre commune le jeudi, de 18 h/.test(l.corps) && /environ 10 personnes/.test(l.corps) && l.corps.indexOf('{') < 0, 'trous remplis');
    t.egal(l.formule, 'Je vous prie d’agréer, Madame la Maire, Monsieur le Maire, l’expression de mes salutations distinguées.', 'formule de politesse');
    t.egal(l.manque.length, 0, 'rien ne manque');
    C.majMairie(d, '26340', {civilite: 'Monsieur', nomMaire: 'M. Jean Exemple', adresse: 'Place de la Mairie'});
    l = C.remplirLettre(d, 'cours', {type: 'mairie', insee: '26340'}, {}, '2027-03-12');
    t.egal(l.destinataire.join(' / ') + ' | ' + l.appel + ' | ' + l.lieuDate, 'Monsieur le Maire Jean Exemple / Mairie de Séderon / Place de la Mairie / 26560 SÉDERON | Monsieur le Maire, | À Noyers-sur-Jabron, le 12 mars 2027', 'maire connu');
    l = C.remplirLettre(d, 'stage', {type: 'mairie', insee: '26340'}, {budget: '150 €', dates: ''}, '2027-03-12');
    t.vrai(/Notre budget est de 150 €\./.test(l.corps), 'phrase du budget');
    t.egal(l.manque.join(), 'Dates', 'champ vide signalé');
    l = C.remplirLettre(d, 'cours', {type: 'mairie', insee: '26340'}, {budget: ''}, '2027-03-12');
    t.vrai(!/budget/.test(l.corps), 'pas de budget : pas de phrase');
    l = C.remplirLettre(d, 'relance', {type: 'mairie', insee: '26340'}, {dateDemande: '2027-02-15', objetDemande: 'Salle pour le stage de printemps'}, '2027-03-12');
    t.egal(l.objet, 'Relance : Salle pour le stage de printemps', 'objet de la relance');
    t.vrai(/demande du 15 février 2027, concernant salle pour le stage de printemps/.test(l.corps), 'relance : date et objet');
    var g = C.ajouterGite(d, {nom: 'Gîte des Pins', contact: 'Anne Hôte', civilite: 'Madame', cp: '26560', ville: 'Séderon', capacite: 12});
    l = C.remplirLettre(d, 'gitePrive', {type: 'gite', id: g.id}, {}, '2027-03-12');
    t.egal(l.destinataire.join(' / ') + ' | ' + l.appel, 'Madame Anne Hôte / Gîte des Pins / 26560 SÉDERON | Madame,', 'gîte privé');
    d.asso.ville = ''; t.egal(C.remplirLettre(d, 'cours', {type: 'mairie', insee: '26340'}, {}, '2027-03-12').lieuDate, 'Le 12 mars 2027', 'sans adresse d’association');
    leve(t, function () { C.remplirLettre(d, 'cours', {type: 'mairie', insee: '26340'}, {personnes: '1e9'}); }, 'nombre de personnes démesuré refusé');
    leve(t, function () { C.remplirLettre(d, 'cours', {type: 'mairie', insee: '26340'}, {personnes: '0'}); }, 'zéro personne refusé');
    leve(t, function () { C.remplirLettre(d, 'cours', {type: 'mairie', insee: '26340'}, {personnes: '2.5'}); }, 'personnes non entières refusées');
    t.vrai(!!C.remplirLettre(d, 'cours', {type: 'mairie', insee: '26340'}, {personnes: '500'}), '500 personnes acceptées');
    leve(t, function () { C.remplirLettre(d, 'inconnu', {type: 'mairie', insee: '26340'}); }, 'modèle inconnu');
    leve(t, function () { C.remplirLettre(d, 'cours', {type: 'mairie', insee: '00000'}); }, 'commune inconnue');
    leve(t, function () { C.remplirLettre(d, 'cours', {type: 'gite', id: 'x'}); }, 'gîte inconnu');
    C.enregistrerModeleLettre(d, 'cours', 'Objet perso {commune}', 'Bonjour de {association} à {commune}.');
    l = C.remplirLettre(d, 'cours', {type: 'mairie', insee: '26340'}, {}, '2027-03-12');
    t.egal(l.objet + ' | ' + l.corps, 'Objet perso Séderon | Bonjour de « Un chemin vers Soi » à Séderon.', 'modèle modifié');
    C.retablirModeleLettre(d, 'cours'); t.vrai(!C.modeleLettre(d, 'cours').modifie, 'retour au modèle d’origine');
    leve(t, function () { C.enregistrerModeleLettre(d, 'cours', 'x', '   '); }, 'texte vide refusé');
    leve(t, function () { C.enregistrerModeleLettre(d, 'zzz', 'x', 'y'); }, 'modèle à modifier inconnu');
    t.vrai(C.promptLettreIA(l, 'plus court').indexOf('Séderon') > 0 && !/Paquet|adhérent/i.test(C.promptLettreIA(C.remplirLettre(C.vide(), 'cours', {type: 'mairie', insee: '26340'}, {}, '2027-03-12'), '').replace(/Sarah Paquet/, 'X').split('Objet')[0]), 'assistant : la lettre seulement');
    t.egal(C.MODELES_LETTRE.length, 8, '8 lettres types');
  }, {groupe: 'B. Double calcul'});
  Q.cas('1.19 : coordonnées des mairies (annuaire officiel et saisie)', function (t) {
    if (!C.lireAnnuaireMairie) return t.vrai(false, 'module 1.19 absent');
    var rec = {nom: 'Mairie - Séderon', pivot: '[{"type_service_local":"mairie","code_insee_commune":["26340"]}]', adresse: '[{"adresse":"Place de la Mairie","code_postal":"26560","nom_commune":"Séderon"}]', telephone: '[{"valeur":"04 75 28 50 00"}]', adresse_courriel: '["mairie@exemple.fr"]', site_internet: '[{"valeur":"https://sederon.exemple.fr"}]', plage_ouverture: '[{"nom_jour_debut":"Lundi","nom_jour_fin":"Mardi","valeur_heure_debut_1":"09:00:00","valeur_heure_fin_1":"12:00:00","valeur_heure_debut_2":"14:00:00","valeur_heure_fin_2":"16:30:00"},{"nom_jour_debut":"Jeudi","nom_jour_fin":"Jeudi","valeur_heure_debut_1":"08:30:00","valeur_heure_fin_1":"12:00:00"}]'};
    var m = C.lireAnnuaireMairie(rec);
    t.egal([m.adresse, m.cp, m.ville, m.tel, m.mail, m.site, m.horaires].join(' | '), 'Place de la Mairie | 26560 | Séderon | 04 75 28 50 00 | mairie@exemple.fr | https://sederon.exemple.fr | Lundi–Mardi 9h00–12h00, 14h00–16h30 · Jeudi 8h30–12h00', 'fiche lue');
    var mal = C.lireAnnuaireMairie({adresse: 'pas du json', adresse_courriel: '["pas-un-mail"]', site_internet: '[{"valeur":"javascript:alert(1)"}]', plage_ouverture: '{', telephone: null});
    t.egal([mal.adresse, mal.mail, mal.site, mal.horaires].join('|'), '|||', 'fiche abîmée : rien de dangereux');
    t.egal(C.lireAnnuaireMairie(null), null, 'pas de fiche');
    var annexe = {nom: 'Mairie annexe - Séderon', pivot: rec.pivot, adresse_courriel: '["annexe@exemple.fr"]'}, autre = {nom: 'Agence postale', pivot: '[{"type_service_local":"la_poste"}]', adresse_courriel: '["poste@exemple.fr"]'};
    t.egal((C.choisirFicheMairie([autre, annexe, rec], '26340', 'Séderon') || {}).mail, 'mairie@exemple.fr', 'mairie principale choisie');
    t.egal((C.choisirFicheMairie([autre], '26340', 'Séderon')), null, 'pas de mairie dans la réponse');
    t.egal((C.choisirFicheMairie([annexe], '26340', 'Séderon') || {}).mail, 'annexe@exemple.fr', 'à défaut, la mairie annexe');
    var d = C.vide();
    C.majMairie(d, '26340', {mail: ' ', site: 'sederon.fr', cp: '26560'});
    t.egal(d.mairies['26340'].site + ' ' + d.mairies['26340'].mail + '.', 'https://sederon.fr .', 'site complété, mail vide accepté');
    leve(t, function () { C.majMairie(d, '26340', {mail: 'faux'}); }, 'mail incorrect refusé');
    leve(t, function () { C.majMairie(d, '26340', {cp: '2656'}); }, 'code postal incorrect refusé');
    leve(t, function () { C.majMairie(d, '00000', {}); }, 'commune inconnue');
    C.majMairie(d, '26340', {tel: '01', depuisAnnuaire: true}, '2026-12-12'); t.egal(d.mairies['26340'].maj + ' ' + d.mairies['26340'].site, '2026-12-12 https://sederon.fr', 'date de mise à jour, le reste gardé');
    t.egal(C.lireGeoCommunes([{code: '13001', nom: 'Aix', codesPostaux: ['13090'], centre: {coordinates: [5.4, 43.5]}}, {code: '13002'}, {code: 'x', centre: {coordinates: [1, 2]}}, {code: '13003', centre: {coordinates: [1, 200]}}]).map(function (c) { return c.insee + c.cp; }).join(), '1300113090', 'communes de geo.api lues (fiches abîmées écartées)');
    t.egal(C.ajouterCommunesAnnuaire(d, C.lireGeoCommunes([{code: '13001', nom: 'Aix', codesPostaux: ['13090'], centre: {coordinates: [5.4, 43.5]}}, {code: '26340', nom: 'Doublon', centre: {coordinates: [5, 44]}}])), 1, 'élargir sans doublon');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.19 : suivi des demandes, relances, création du lieu', function (t) {
    if (!C.nouvelleDemande) return t.vrai(false, 'module 1.19 absent');
    var d = C.vide();
    var a = C.nouvelleDemande(d, {cible: {type: 'mairie', insee: '26340'}, modele: 'cours', objet: 'Salle', moyen: 'mail'}, '2027-01-04');
    t.egal(a.date + ' ' + a.statut + ' ' + a.moyen, '2027-01-04 envoyee mail', 'demande notée');
    t.egal(C.dateRelance(d, a), '2027-01-19', 'relance 15 jours après (4 + 15 = 19 janvier)');
    t.egal(C.relancesAFaire(d, '2027-01-18').length + ' ' + C.relancesAFaire(d, '2027-01-19').length, '0 1', 'relance due le jour J');
    C.noterRelance(d, a.id, '2027-01-20'); t.egal(C.dateRelance(d, a), '2027-02-04', 'nouvelle relance 15 jours après la relance');
    d.reglages = d.reglages || {}; C.reglages(d); if (window.CarnetV15 === undefined) { var r = C.reglages(d); } 
    var e = C.echeances(d, '2027-02-04').filter(function (x) { return x.type === 'demande'; });
    t.egal(e.length + ' ' + (e[0] && e[0].alerte) + ' ' + (e[0] && e[0].titre) + ' ' + C.familleEcheance('demande'), '1 true Mairie de Séderon lieux', 'relance dans les échéances');
    t.egal(e[0].niveau + ' ' + C.echeances(d, '2027-02-05').filter(function (x) { return x.type === 'demande'; })[0].niveau + ' ' + C.echeances(d, '2027-02-03').filter(function (x) { return x.type === 'demande'; })[0].niveau, 'warn bad ok', 'relance : le jour même = à faire, le lendemain = en retard');
    C.majDemande(d, a.id, {statut: 'oui', reponse: '2027-01-25', proposition: {nom: 'Salle des fêtes', capacite: '20', prix: '15', unite: 'seance'}});
    t.egal(C.dateRelance(d, a) + '|' + C.relancesAFaire(d, '2027-03-01').length, '|0', 'réponse reçue : plus de relance');
    var b = C.bilanDemandes(d); t.egal(b.total + ' ' + b.tauxOui + ' ' + b.delaiMoyen + ' ' + b.communes, '1 100 21 1', 'bilan (21 jours de délai)');
    var r1 = C.creerLieuDepuisDemande(d, a.id, 'planning');
    t.egal([r1.ou, r1.lieu.nom, r1.lieu.capacite, r1.lieu.location, r1.lieu.adresse, a.lieuId === r1.lieu.id].join(' | '), 'planning | Salle des fêtes | 20 | 15 | Séderon (26) | true', 'lieu créé au planning (prix par séance)');
    t.vrai(C.parId(d.lieux, r1.lieu.id), 'lieu dans la liste des lieux');
    var st = {id: 'st1', titre: 'Stage', debut: '2027-03-20', fin: '2027-03-21', inscrits: []}; d.stages.push(st);
    var g = C.ajouterGite(d, {nom: 'Gîte', capacite: 14});
    var c = C.nouvelleDemande(d, {cible: {type: 'gite', id: g.id}, modele: 'gitePrive', moyen: 'telephone'}, '2027-01-05');
    leve(t, function () { C.creerLieuDepuisDemande(d, c.id, 'stage', 'st1'); }, 'pas de lieu sans réponse oui');
    C.majDemande(d, c.id, {statut: 'oui', proposition: {prix: '200', unite: 'jour', capacite: 14}});
    var r2 = C.creerLieuDepuisDemande(d, c.id, 'stage', 'st1');
    t.egal([r2.lieu.nom, r2.lieu.prix, r2.lieu.unite, r2.lieu.mode, r2.lieu.couchage, st.orga.lieux.length].join(' '), 'Gîte 200 jour location true 1', 'lieu ajouté à l’organisation du stage');
    leve(t, function () { C.creerLieuDepuisDemande(d, c.id, 'stage', 'inconnu'); }, 'stage inconnu');
    leve(t, function () { C.majDemande(d, a.id, {statut: 'peutetre'}); }, 'état inconnu refusé');
    leve(t, function () { C.majDemande(d, a.id, {reponse: '2027-02-30'}); }, 'date impossible refusée');
    leve(t, function () { C.majDemande(d, a.id, {proposition: {prix: '1e12'}}); }, 'prix démesuré refusé');
    leve(t, function () { C.majDemande(d, a.id, {proposition: {capacite: '-3'}}); }, 'places négatives refusées');
    leve(t, function () { C.nouvelleDemande(d, {cible: {type: 'mairie', insee: '26340'}, modele: 'zz'}); }, 'modèle inconnu');
    leve(t, function () { C.nouvelleDemande(d, {cible: {type: 'mairie', insee: '26340'}, modele: 'cours', date: '2027-13-01'}); }, 'date d’envoi impossible');
    leve(t, function () { C.ajouterGite(d, {nom: ' '}); }, 'gîte sans nom refusé');
    leve(t, function () { C.ajouterGite(d, {nom: 'X', capacite: 'Infinity'}); }, 'couchages infinis refusés');
    leve(t, function () { C.ajouterGite(d, {nom: 'X', mail: 'a@b'}); }, 'mail de gîte incorrect refusé');
    t.vrai(C.supprimerDemande(d, a.id) && !C.supprimerDemande(d, a.id), 'suppression');
    var x = C.tableauExcel(d, 'demandes', {}, '2027-02-01').feuilles[0].lignes;
    t.egal(x.length + ' ' + x[1][1] + ' ' + x[1][4] + ' ' + x[1][9], '2 Gîte Oui 200', 'Excel des demandes');
    var mx = C.tableauExcel(d, 'mairies', {rayon: 5}, '2027-02-01').feuilles[0].lignes;
    t.egal(mx.length + ' ' + mx[1][0] + ' ' + mx[1][3], '11 Châteauneuf-Miravail 0', 'Excel des mairies (10 communes à 5 km)');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.19 bornes : dernière demande, délai moyen, relances, coordonnées limites', function (t) {
    if (!C.nouvelleDemande) return t.vrai(false, 'module 1.19 absent');
    var d = C.vide(), A = '2027-01-10';
    var a = C.nouvelleDemande(d, {cible: {type: 'mairie', insee: '26340'}, modele: 'cours'}, '2027-01-01');
    var b = C.nouvelleDemande(d, {cible: {type: 'mairie', insee: '26340'}, modele: 'stage'}, '2027-01-01');
    t.egal(C.derniereDemande(d, 'mairie', '26340').id, b.id, 'même date : la dernière notée');
    C.nouvelleDemande(d, {cible: {type: 'mairie', insee: '26340'}, modele: 'gite'}, '2026-12-01');
    t.egal(C.derniereDemande(d, 'mairie', '26340').id, b.id, 'une plus ancienne ne passe pas devant');
    /* Délai moyen : 21 et 10 jours → (21 + 10) / 2 = 15,5 → 16 */
    C.majDemande(d, a.id, {statut: 'oui', reponse: '2027-01-22'}); C.majDemande(d, b.id, {statut: 'non', reponse: '2027-01-11'});
    t.egal(C.bilanDemandes(d).delaiMoyen, 16, 'délai moyen sur deux réponses');
    t.vrai(!C.supprimerGite(d, 'inconnu'), 'supprimer un gîte inconnu : rien');
    var lim = C.vide(); C.etatLettres(lim); for (var q = 0; q < 2000; q++) lim.demandesLieux.push({id: 'q' + q, cible: {type: 'mairie', insee: '26340'}, date: '2026-01-01', statut: 'sans', relances: []});
    C.nouvelleDemande(lim, {cible: {type: 'mairie', insee: '26340'}, modele: 'cours'}, '2027-01-01');
    t.egal(lim.demandesLieux.length + ' ' + lim.demandesLieux[0].id, '2000 q1', '2 000 demandes au plus : la plus ancienne part');
    /* Relance à exactement 365 jours : affichée ; à 366 : pas encore */
    var e = C.vide(), f1 = C.nouvelleDemande(e, {cible: {type: 'mairie', insee: '26340'}, modele: 'cours'}, C.ajouterJours(A, 350)), f2 = C.nouvelleDemande(e, {cible: {type: 'mairie', insee: '26200'}, modele: 'cours'}, C.ajouterJours(A, 351));
    var l = C.echeances(e, A).filter(function (x) { return x.type === 'demande'; });
    t.egal(l.length + ' ' + l[0].jours, '1 365', 'horizon de 365 jours compris');
    /* Report jusqu'à aujourd'hui : l'alerte revient aujourd'hui */
    var g = C.vide(), h = C.nouvelleDemande(g, {cible: {type: 'mairie', insee: '26340'}, modele: 'cours'}, '2026-12-01'), dr = C.dateRelance(g, h);
    var cle = 'dem-' + h.id + '-' + dr; g.echeancesEtat = {}; g.echeancesEtat[cle] = {reporte: A};
    var x = C.echeances(g, A).filter(function (y) { return y.type === 'demande'; })[0];
    t.egal(x.reporte + '|' + x.alerte + '|' + x.niveau, '|true|bad', 'report échu : de nouveau en alerte');
    g.echeancesEtat[cle] = {reporte: C.ajouterJours(A, 1)}; x = C.echeances(g, A).filter(function (y) { return y.type === 'demande'; })[0];
    t.egal(x.reporte + '|' + x.alerte, C.ajouterJours(A, 1) + '|false', 'report en cours');
    t.egal(C.lireGeoCommunes([{code: '97411', nom: 'Pôle', centre: {coordinates: [180, 90]}}, {code: '97412', centre: {coordinates: [-180, -90]}}, {code: '97413', centre: {coordinates: [180.5, 0]}}]).length, 2, 'coordonnées limites (±180°, ±90°) acceptées, au-delà refusées');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.19 bornes : égalités et limites (centres, liste élargie, champs, annuaire)', function (t) {
    if (!C.communesProches) return t.vrai(false, 'module 1.19 absent');
    var d = C.vide(), L = C.etatLettres(d);
    /* Trois points sur l'équateur : X (2°) est exactement à égale distance de A (1°) et de B (3°) */
    L.communesAjoutees = [{insee: '99001', nom: 'A', cp: '', lon: 1, lat: 0, dep: '99'}, {insee: '99002', nom: 'B', cp: '', lon: 3, lat: 0, dep: '99'}, {insee: '99003', nom: 'X', cp: '', lon: 2, lat: 0, dep: '99'}];
    C.choisirCentres(d, ['99001', '99002']);
    var x = C.communesProches(d, {rayon: 200}).filter(function (c) { return c.nom === 'X'; })[0];
    t.egal(x.depuis + ' ' + x.km, 'A 111.2', 'à égalité : le premier centre (1° d’équateur = 111,2 km)');
    C.choisirCentres(d, ['99002', '99001']); t.egal(C.communesProches(d, {rayon: 200}).filter(function (c) { return c.nom === 'X'; })[0].depuis, 'B', 'ordre des centres respecté');
    var six = ['04051', '26200', '26340', '04139', '04199', '26154'];
    t.egal(C.choisirCentres(d, six).length, 6, '6 communes de départ acceptées');
    L.communesAjoutees = []; for (var i = 0; i < 1999; i++) L.communesAjoutees.push({insee: String(70000 + i), nom: 'N' + i, cp: '', lon: 0, lat: 0, dep: '70'});
    t.egal(C.ajouterCommunesAnnuaire(d, [{insee: '72001', nom: 'Y', lon: 0, lat: 0}, {insee: '72002', nom: 'Z', lon: 0, lat: 0}]) + ' ' + L.communesAjoutees.length, '1 2000', 'liste élargie : 2 000 au plus');
    var l = C.remplirLettre(C.vide(), 'cours', {type: 'mairie', insee: '26340'}, {activite: ''}, '2027-01-01');
    t.vrai(l.manque.indexOf('Activité') >= 0, 'premier champ vide signalé');
    var r1 = {nom: 'Mairie - Séderon', pivot: '[{"type_service_local":"mairie"}]', adresse_courriel: '["un@exemple.fr"]'}, r2 = {nom: 'Mairie - Séderon', pivot: '[{"type_service_local":"mairie"}]', adresse_courriel: '["deux@exemple.fr"]'}, ann = {nom: 'Mairie annexe - Séderon', pivot: r1.pivot, adresse_courriel: '["annexe@exemple.fr"]'};
    t.egal([C.choisirFicheMairie([r1, r2], '26340', 'Séderon').mail, C.choisirFicheMairie([r2, r1], '26340', 'Séderon').mail, C.choisirFicheMairie([ann, r1], '26340', 'Séderon').mail, C.choisirFicheMairie([r1, ann], '26340', 'Séderon').mail].join(' '), 'un@exemple.fr deux@exemple.fr un@exemple.fr un@exemple.fr', 'fiches à égalité : la première ; l’annexe passe après');
    var e = C.vide(), dm = C.nouvelleDemande(e, {cible: {type: 'mairie', insee: '26340'}, modele: 'cours'}, '2027-01-01');
    t.egal(C.majDemande(e, dm.id, {proposition: {unite: 'semaine'}}).proposition.unite + ' ' + C.majDemande(e, dm.id, {proposition: {unite: 'mois'}}).proposition.unite, 'seance mois', 'unité inconnue → séance');
    if (C.prochaineFin) t.egal(C.prochaineFin({tacite: true, fin: '2027-01-10', rythme: 'mois'}, '2027-01-10'), '2027-01-10', '1.17 : abonnement qui finit aujourd’hui : pas encore reconduit');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.19 : ancienne sauvegarde ouverte en version 16', function (t) {
    if (!C.etatLettres) return t.vrai(false, 'module 1.19 absent');
    var v = C.migrer({version: 15});
    t.egal([v.version >= 16, JSON.stringify(v.lettres.centres), Object.keys(v.mairies).length, v.gitesPrives.length, v.demandesLieux.length].join(' '), 'true ["04051","26200","26340"] 0 0 0', 'version 15 → 16, communes de départ par défaut');
    var w = C.migrer({version: 16, lettres: {centres: ['99999', '26340'], textes: {cours: {objet: 'o', corps: 'c'}, zzz: {corps: 'x'}, stage: {corps: 3}}, communesAjoutees: [{insee: '13001', nom: 'Aix', cp: '13090', lon: 5.4, lat: 43.5}, {insee: 'x'}, 'texte']}, mairies: {'26340': {mail: 'faux', tel: '01'}, abc: {}, '26200': 'texte'}, gitesPrives: [{nom: 'Bon', capacite: 3}, {nom: ''}, null], demandesLieux: [{cible: {type: 'mairie', insee: '26340'}, date: '2027-01-01', statut: 'bizarre'}, {cible: null, date: '2027-01-01'}, {cible: {type: 'mairie', insee: '26340'}, date: 'hier'}]});
    t.egal([JSON.stringify(w.lettres.centres), Object.keys(w.lettres.textes).join(), w.lettres.communesAjoutees.length, Object.keys(w.mairies).join(), w.mairies['26340'].mail + '|' + w.mairies['26340'].tel, w.gitesPrives.length, w.demandesLieux.length, w.demandesLieux[0].statut].join(' / '), '["26340"] / cours / 1 / 26340 / |01 / 1 / 1 / envoyee', 'données abîmées réparées sans perte du reste');
    var e = C.exemple(); t.egal(e.demandesLieux.length + ' ' + e.gitesPrives.length + ' ' + e.demandesLieux.filter(function (x) { return x.statut === 'oui'; }).length, '3 1 1', 'exemple fictif : 3 demandes');
  }, {groupe: 'C. Cohérence', etat: true});

  /* ---------------- 1.20 : ouverture (taille de la fenêtre, bienvenue) ---------------- */
  Q.cas('1.20 : réglages de la fenêtre et de la bienvenue', function (t) {
    if (!C.bienvenue) return t.vrai(false, 'module 1.20 absent');
    var d = C.vide(), r = C.reglages(d);
    t.egal(r.fenetre.mode + ' ' + r.bienvenue.afficher + ' ' + r.bienvenue.fermeture + ' [' + r.bienvenue.prenom + ']', 'agrandie true 0 []', 'par défaut : agrandie, bienvenue affichée, sans fermeture automatique');
    t.egal(Object.keys(C.CHOIX_REGLAGES['fenetre.mode']).join(), 'agrandie,plein,reduite', 'trois tailles');
    C.regler(d, 'fenetre.mode', 'reduite'); t.egal(C.reglages(d).fenetre.mode, 'reduite', 'taille enregistrée');
    leve(t, function () { C.regler(d, 'fenetre.mode', 'geante'); }, 'taille inconnue refusée');
    C.regler(d, 'bienvenue.fermeture', 60); t.egal(C.reglages(d).bienvenue.fermeture, 60, '60 s accepté');
    C.regler(d, 'bienvenue.fermeture', 0); t.egal(C.reglages(d).bienvenue.fermeture, 0, '0 s accepté');
    leve(t, function () { C.regler(d, 'bienvenue.fermeture', 61); }, '61 s refusé');
    leve(t, function () { C.regler(d, 'bienvenue.fermeture', -1); }, 'négatif refusé');
    leve(t, function () { C.regler(d, 'bienvenue.fermeture', 'Infinity'); }, 'infini refusé');
    C.regler(d, 'bienvenue.afficher', false); t.egal(C.reglages(d).bienvenue.afficher, false, 'bienvenue coupée');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.20 : texte de la bienvenue (prénom, salutation, date, journée)', function (t) {
    if (!C.bienvenue) return t.vrai(false, 'module 1.20 absent');
    var d = C.vide();
    t.egal(C.prenomBienvenue(d), 'Sarah', 'prénom de la responsable (Sarah Paquet → Sarah)');
    C.regler(d, 'bienvenue.prenom', '  Sarah-Lou  '); t.egal(C.prenomBienvenue(d), 'Sarah-Lou', 'prénom choisi');
    C.regler(d, 'bienvenue.prenom', '<b>X</b>'); t.vrai(C.prenomBienvenue(d).indexOf('<') < 0, 'pas de balise');
    C.regler(d, 'bienvenue.prenom', ''); d.asso.responsable = ''; t.egal(C.bienvenue(d, '2026-12-14', 9).titre, 'Bienvenue', 'sans prénom : « Bienvenue »');
    t.egal([4, 5, 17, 18, 21, 22, 23].map(C.salutation).join(','), 'Bonne nuit,Bonjour,Bonjour,Bonsoir,Bonsoir,Bonne nuit,Bonne nuit', 'salutation selon l’heure (bornes 5 h, 18 h, 22 h)');
    /* Calendrier : le 14 décembre 2026 est un lundi ; le 1er janvier 2027 un vendredi ; le 29 février 2028 un mardi */
    t.egal(C.dateBienvenue('2026-12-14') + ' | ' + C.dateBienvenue('2027-01-01') + ' | ' + C.dateBienvenue('2028-02-29'), 'lundi 14 décembre 2026 | vendredi 1er janvier 2027 | mardi 29 février 2028', 'date en toutes lettres');
    t.egal(C.dateBienvenue('n’importe quoi'), '', 'date illisible');
    var e = C.exemple(), b = C.bienvenue(e, '2026-10-15', 19);
    t.egal(b.titre + ' | ' + b.sousTitre + ' | ' + b.salut, 'Bienvenue Sarah | sur ton application « Un chemin vers Soi » | Bonsoir Sarah, nous sommes jeudi 15 octobre 2026.', 'textes');
    t.egal(b.lignes[0], '1 séance aujourd’hui à 18 h (Hatha doux)', 'séance du jour (exemple)');
    /* Double calcul : nombre de séances non annulées de la date, compté ici à part */
    var jours = {}; e.seances.forEach(function (s) { if (!s.annulee) jours[s.date] = (jours[s.date] || 0) + 1; });
    var j2 = Object.keys(jours).filter(function (k) { return jours[k] >= 2; })[0];
    if (j2) t.vrai(C.bienvenue(e, j2, 9).lignes[0].indexOf(jours[j2] + ' séances aujourd’hui, la première à ') === 0, 'plusieurs séances : ' + C.bienvenue(e, j2, 9).lignes[0]);
    var s0 = e.seances.filter(function (s) { return s.date === '2026-10-15'; })[0]; s0.annulee = true;
    t.egal(C.bienvenue(e, '2026-10-15', 9).lignes[0], 'Pas de séance aujourd’hui', 'séance annulée non comptée');
    t.egal(C.bienvenue(e, '2026-10-15', 9).phrase, C.phraseDuJour(e, '2026-10-15'), 'phrase du jour de l’accueil');
    t.vrai(!/Paquet|@/.test(JSON.stringify(C.bienvenue(e, '2026-10-15', 9))), 'aucun nom de famille ni adresse');
    C.regler(e, 'bienvenue.fermeture', 8); t.egal(C.bienvenue(e, '2026-10-15', 9).fermeture, 8, 'durée transmise');
    var n = C.accueil(e, '2026-10-15').aFaire.reduce(function (t2, x) { return t2 + (+x.n || 0); }, 0);
    t.vrai(n > 1 && C.bienvenue(e, '2026-10-15', 9).lignes.indexOf(n + ' choses à faire') >= 0, 'choses à faire : total de l’accueil (' + n + ')');
    var v0 = C.vide(); t.egal(C.bienvenue(v0, '2026-10-15', 9).lignes.join(' | '), 'Pas de séance aujourd’hui', 'carnet vide : rien d’autre');
  }, {groupe: 'A. Valeurs de référence'});

  /* ---------------- 1.21 : créateur de fiches, récupération sur Internet ---------------- */
  Q.cas('1.21 : respiration et durée (calcul à la main et double calcul)', function (t) {
    if (!C.dureeRespiration) return t.vrai(false, 'module 1.21 absent');
    /* À la main : 4 + 4 + 4 = 12 s par cycle ; 15 cycles = 180 s = 3 min ; 4 + 8 = 12 s × 10 = 120 s ; 4 + 7 + 8 = 19 s × 4 = 76 s = 1 min 16 s */
    var b1 = C.nettoyerBloc({type: 'respiration', inspire: 4, retenue: 4, expire: 4, cycles: 15}), b2 = C.nettoyerBloc({type: 'respiration', inspire: 4, expire: 8, cycles: 10}), b3 = C.nettoyerBloc({type: 'respiration', inspire: '4', retenue: '7', expire: '8', cycles: '4'});
    t.egal(C.dureeRespiration(b1) + ' ' + C.dureeRespiration(b2) + ' ' + C.dureeRespiration(b3), '180 120 76', 'durées en secondes');
    t.egal(C.texteRespiration(b1), 'Inspirez 4 s, retenez 4 s, expirez 4 s · 15 cycles · environ 3 min', 'texte 4-4-4');
    t.egal(C.texteRespiration(b2), 'Inspirez 4 s, expirez 8 s · 10 cycles · environ 2 min', 'texte 4-8 sans rétention');
    t.egal(C.texteRespiration(b3), 'Inspirez 4 s, retenez 7 s, expirez 8 s · 4 cycles · environ 1 min 16 s', 'respiration 4-7-8');
    t.egal(C.texteRespiration(C.nettoyerBloc({type: 'respiration', inspire: '5,5', expire: 5.5, cycles: 1})), 'Inspirez 5,5 s, expirez 5,5 s · 1 cycle · environ 11 s', 'virgule décimale, 1 cycle');
    t.egal(C.dureeRespiration(C.nettoyerBloc({type: 'respiration', inspire: 4, expire: 4})), null, 'sans nombre de cycles : pas de durée');
    t.egal([0, 9, 59, 60, 61, 125, 3600].map(C.mmss).join('|'), '0 s|9 s|59 s|1 min|1 min 01 s|2 min 05 s|60 min', 'minutes et secondes');
    /* Double calcul sur une grille de valeurs : cycles × somme des temps */
    var ok = true; [1, 3, 6].forEach(function (i) { [0, 2].forEach(function (r) { [4, 9].forEach(function (e) { [1, 7, 200].forEach(function (c) { if (C.dureeRespiration(C.nettoyerBloc({type: 'respiration', inspire: i, retenue: r, expire: e, cycles: c})) !== c * (i + r + e)) ok = false; }); }); }); });
    t.vrai(ok, '36 combinaisons vérifiées');
    t.egal(C.texteDuree(C.nettoyerBloc({type: 'duree', minutes: 10})) + ' | ' + C.texteDuree(C.nettoyerBloc({type: 'duree', series: 3, repetitions: 8})) + ' | ' + C.texteDuree(C.nettoyerBloc({type: 'duree', repetitions: 1})) + ' | ' + C.texteDuree(C.nettoyerBloc({type: 'duree', series: 2, texte: 'sans pause'})), '10 min | 3 × 8 répétitions | 1 répétition | 2 séries · sans pause', 'durée et répétitions');
    leve(t, function () { C.nettoyerBloc({type: 'respiration', inspire: 0}); }, 'inspiration nulle refusée');
    leve(t, function () { C.nettoyerBloc({type: 'respiration', inspire: 21}); }, 'inspiration de 21 s refusée');
    t.egal(C.nettoyerBloc({type: 'respiration', inspire: 20, expire: 30, retenue: 30, cycles: 200}).cycles, 200, 'bornes hautes acceptées');
    leve(t, function () { C.nettoyerBloc({type: 'respiration', expire: 31}); }, 'expiration de 31 s refusée');
    leve(t, function () { C.nettoyerBloc({type: 'respiration', cycles: 201}); }, '201 cycles refusés');
    leve(t, function () { C.nettoyerBloc({type: 'respiration', cycles: 2.5}); }, 'cycles non entiers refusés');
    leve(t, function () { C.nettoyerBloc({type: 'respiration', retenue: -1}); }, 'rétention négative refusée');
    leve(t, function () { C.nettoyerBloc({type: 'duree', minutes: 'Infinity'}); }, 'durée infinie refusée');
    leve(t, function () { C.nettoyerBloc({type: 'duree', repetitions: 501}); }, '501 répétitions refusées');
    leve(t, function () { C.nettoyerBloc({type: 'piege'}); }, 'type de bloc inconnu');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.21 : fiche en blocs (modèles, postures, parties, enregistrement)', function (t) {
    if (!C.nettoyerFicheBlocs) return t.vrai(false, 'module 1.21 absent');
    t.egal(C.MODELES_FICHE.map(function (m) { return m.id; }).join(), 'exercice,enchainement,respiration,routine,dos,sommeil', '6 modèles');
    var toutes = true; C.MODELES_FICHE.forEach(function (m) { var f = C.nouvelleFicheDepuisModele(m.id); (f.blocs || []).forEach(function (b) { if (b.type === 'postures' && b.poses.length !== (m.f.blocs.filter(function (x) { return x.type === 'postures'; })[0].poses.length)) toutes = false; }); });
    t.vrai(toutes, 'toutes les postures des modèles existent dans les dessins');
    var f = C.nouvelleFicheDepuisModele('dos');
    t.egal(f.blocs.map(function (b) { return b.type; }).join(), 'objectif,materiel,postures,precautions,variantes', 'blocs du modèle « dos »');
    t.egal(f.poses.join(), 'genoux_poitrine,chat,sphinx,torsion_allongee,enfant', 'postures reprises pour la liste des fiches');
    t.egal(f.sections.map(function (x) { return x.t + (x.o ? '#' : '') + ':' + x.l.length; }).join('|'), 'Objectif:1|Matériel:2|Les postures#:5|Précautions:2|Variantes:2', 'parties pour la lecture et le livret');
    t.egal(f.sections[2].l[2], 'Sphinx / cobra : Coudes sous les épaules', 'posture nommée avec sa consigne');
    var p = C.nettoyerBloc({type: 'postures', poses: ['chat', 'inconnue', 'enfant', 3], legendes: ['a', 'b', 'c', 'd']});
    t.egal(p.poses.join() + ' ' + p.legendes.length, 'chat,enfant 2', 'postures inconnues écartées');
    var douze = []; for (var i = 0; i < 15; i++) douze.push('chat'); t.egal(C.nettoyerBloc({type: 'postures', poses: douze}).poses.length, 12, '12 postures au plus');
    var lg = []; for (var j = 0; j < 40; j++) lg.push('Ligne ' + j); t.egal(C.nettoyerBloc({type: 'etapes', lignes: lg.join('\n')}).lignes.length, 30, '30 lignes au plus');
    t.egal(C.nettoyerBloc({type: 'etapes', lignes: '1. Un\n\n- Deux\n• Trois'}).lignes.join('|'), 'Un|Deux|Trois', 'numéros et puces retirés, lignes vides ignorées');
    leve(t, function () { C.nettoyerFicheBlocs({titre: '  ', blocs: []}); }, 'titre obligatoire');
    var b41 = []; for (var k = 0; k < 41; k++) b41.push({type: 'texte', texte: 'x'}); leve(t, function () { C.nettoyerFicheBlocs({titre: 'X', blocs: b41}); }, '41 blocs refusés');
    var b40 = b41.slice(1); t.egal(C.nettoyerFicheBlocs({titre: 'X', blocs: b40}).blocs.length, 40, '40 blocs acceptés');
    var g = C.nettoyerFicheBlocs({titre: 'X', cat: 'piege', format: 'A3', blocs: [], mots: 'Dos, maison, dos, , ' + 'x'.repeat(50)});
    t.egal(g.cat + ' ' + g.format + ' ' + g.mots.join('|'), 'yoga A4 dos|maison|' + 'x'.repeat(30), 'catégorie et format par défaut, mots-clés propres');
    var onze = []; for (var m = 0; m < 12; m++) onze.push('m' + m); t.egal(C.lireMots(onze).length, 10, '10 mots-clés au plus');
    var d = C.vide(), e = C.enregistrerFicheBlocs(d, f);
    t.vrai(/^fi/.test(e.id) && d.fiches.length === 1, 'fiche enregistrée');
    var e2 = C.enregistrerFicheBlocs(d, Object.assign({}, f, {titre: 'Dos (v2)', blocs: [{type: 'texte', texte: 'Court'}]}), e.id);
    t.egal(d.fiches.length + ' ' + e2.id + ' ' + d.fiches[0].titre + ' ' + d.fiches[0].poses.length + ' ' + d.fiches[0].sections.length, '1 ' + e.id + ' Dos (v2) 0 1', 'modification : mêmes identifiant, anciennes postures retirées');
    leve(t, function () { C.enregistrerFicheBlocs(d, f, 'inconnu'); }, 'fiche à modifier introuvable');
    var cp = C.dupliquerFiche(d, d.fiches[0]); t.egal(d.fiches.length + ' ' + cp.titre + ' ' + (cp.id !== e.id), '2 Dos (v2) (copie) true', 'dupliquer');
    var dep = (window.CDS_FICHES || []).filter(function (x) { return x.id === 'fi-salutation'; })[0];
    var tr = C.dupliquerFiche(d, dep); t.vrai(tr.blocs.length >= 2 && tr.blocs[0].type === 'postures' && tr.poses.join() === dep.poses.join(), 'fiche de départ transformée en blocs, postures gardées');
    var sb = C.sectionsVersBlocs([{t: 'Précautions', l: ['a']}, {t: 'Matériel utile', l: ['b']}, {t: 'À retenir', l: ['c', 'd']}, {t: 'Les bienfaits', l: ['e']}, {t: 'Déroulé', l: ['f']}, {t: 'Autre', l: ['g'], o: true}, {t: 'Divers', l: ['h']}], []);
    t.egal(sb.map(function (b) { return b.type; }).join(), 'precautions,materiel,retenir,objectif,etapes,etapes,texte', 'parties reconnues');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.21 : adresse à récupérer (sites publics seulement)', function (t) {
    if (!C.analyserAdresse) return t.vrai(false, 'module 1.21 absent');
    t.egal(C.analyserAdresse('yoga-therapie-04.fr/fiches#haut'), 'https://yoga-therapie-04.fr/fiches', 'https ajouté, ancre retirée');
    t.egal(C.analyserAdresse('http://exemple.fr/a.pdf'), 'http://exemple.fr/a.pdf', 'http accepté');
    t.egal(C.analyserAdresse('https://8.8.8.8/x'), 'https://8.8.8.8/x', 'adresse IP publique acceptée');
    t.egal(C.analyserAdresse('https://172.32.0.1/'), 'https://172.32.0.1/', '172.32 n’est pas privé');
    t.egal(C.analyserAdresse('https://172.15.0.1/'), 'https://172.15.0.1/', '172.15 n’est pas privé');
    ['http://localhost:8080', 'https://127.0.0.1', 'http://10.0.0.1', 'http://172.16.0.1', 'http://172.31.255.1', 'http://192.168.1.254', 'http://169.254.169.254', 'http://100.64.0.1', 'http://0.0.0.0', 'https://224.0.0.1', 'https://[::1]/', 'https://[fd00::1]/', 'https://[fe80::1]/', 'https://[::ffff:127.0.0.1]/', 'https://nas/', 'https://box.lan/', 'https://imprimante.local/', 'ftp://exemple.fr', 'javascript:alert(1)', 'file:///c:/a.pdf', 'https://moi:secret@exemple.fr/', '', 'https://'].forEach(function (u) { leve(t, function () { C.analyserAdresse(u); }, 'refusée : ' + u); });
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.21 : lecture d’une page web (texte, PDF, licence)', function (t) {
    if (!C.lireHTML) return t.vrai(false, 'module 1.21 absent');
    var h = '<html><head><title>Ignoré</title><meta property="og:title" content="Le chat &amp; la vache"><meta name="author" content="Claire"></head><body><header>Menu</header><nav>Accueil</nav><main><h1>Titre</h1><p>Posez&nbsp;les mains&#8239;; respirez&#x2026;</p><ul><li>Un</li><li>Deux</li></ul><script>vol()</script><style>p{}</style><!-- note --><a href="/docs/fiche.pdf?v=2">La fiche</a><a href="https://autre.fr/b.PDF">B</a><a href="/docs/fiche.pdf?v=2">doublon</a><a href="javascript:alert(1)">x.pdf</a></main><footer>©</footer></body></html>';
    var r = C.lireHTML(h, 'https://site.fr/a/page');
    t.egal(r.titre, 'Le chat & la vache', 'titre (og:title, entités)');
    t.egal(r.texte, '## Titre\nPosez les mains\u202f; respirez…\n• Un\n• Deux\nLa fiche B doublon x.pdf', 'texte lisible sans menu, script, style ni commentaire');
    t.egal(r.pdfs.map(function (p) { return p.url; }).join(' '), 'https://site.fr/docs/fiche.pdf?v=2 https://autre.fr/b.PDF', 'PDF liés (adresses complètes, sans doublon ni javascript)');
    t.egal(r.auteur + ' ' + r.site + ' ' + r.libre, 'Claire site.fr false', 'auteur, site, pas de licence libre');
    t.vrai(C.lireHTML('<p>Contenu sous licence CC BY-SA 4.0</p>', 'https://a.fr').libre, 'licence citée dans le texte');
    t.vrai(C.lireHTML('<a rel="license" href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>', 'https://a.fr').libre, 'lien de licence (domaine public)');
    t.vrai(!C.lireHTML('<a rel="license" href="https://exemple.fr/conditions">Conditions</a>', 'https://a.fr').libre, 'lien « license » non libre');
    t.vrai(!C.lireHTML('<p>Tous droits réservés.</p>', 'https://a.fr').libre, 'tous droits réservés');
    t.egal(C.lireHTML('<title>Seul titre</title>', 'https://a.fr').titre, 'Seul titre', 'titre de la balise title');
    t.egal(C.decoderEntites('&eacute;&#233;&#xE9;&#0;&#xD800;&inconnu;'), 'ééé&inconnu;', 'entités décodées, codes impossibles ignorés');
    t.egal(C.lireHTML('', 'x').titre + C.lireHTML(null, 'x').texte, '', 'page vide');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.21 : documents récupérés, droits, images libres, recherche', function (t) {
    if (!C.ajouterDocumentRecupere) return t.vrai(false, 'module 1.21 absent');
    var d = C.vide();
    var x = C.ajouterDocumentRecupere(d, {id: 'm1', url: 'site.fr/fiche', titre: 'Fiche du chat', type: 'page', texte: 'Inspirez en creusant le dos', site: 'site.fr', mots: 'dos'}, '2026-12-14');
    t.egal(x.source.url + ' ' + x.source.date + ' ' + x.type + ' ' + x.source.libre, 'https://site.fr/fiche 2026-12-14 page false', 'document rangé avec sa source');
    leve(t, function () { C.ajouterDocumentRecupere(d, {id: 'm2', url: 'https://site.fr/fiche'}); }, 'déjà récupéré');
    leve(t, function () { C.ajouterDocumentRecupere(d, {id: 'm3', url: 'http://192.168.0.2/a'}); }, 'adresse privée refusée');
    leve(t, function () { C.ajouterDocumentRecupere(d, {url: 'https://a.fr'}); }, 'sans fichier enregistré');
    var long = C.ajouterDocumentRecupere(d, {id: 'm4', url: 'https://a.fr/l', texte: 'a'.repeat(40000), libre: true, licence: 'CC BY 4.0', auteur: 'Anne', site: 'a.fr', titre: 'Libre'});
    t.egal(long.texte.length, 30000, 'texte gardé : 30 000 caractères au plus');
    var dr = C.droitsDistribution(x); t.vrai(!dr.ok && /usage personnel/.test(dr.message), 'document sans licence libre : pas de partage');
    var dl = C.droitsDistribution(long); t.vrai(dl.ok && dl.mention === 'Libre — par Anne — a.fr — licence CC BY 4.0 — https://a.fr/l', 'document libre : partage avec mention (' + dl.mention + ')');
    t.vrai(C.droitsDistribution({titre: 'F', sections: []}).ok && !C.droitsDistribution({titre: 'F', sections: []}).rappel, 'fiche écrite ici : partage');
    t.vrai(/relisez-la/.test(C.droitsDistribution({titre: 'F', blocs: [], inspiree: {url: 'https://a.fr', titre: 'Page'}}).rappel), 'fiche inspirée : partage avec rappel');
    t.egal(C.droitsDistribution({titre: 'Doc perso', taille: 10}).ok, true, 'PDF ajouté depuis l’ordinateur : à vous');
    t.egal(C.droitsDistribution(null).ok, false, 'rien');
    var pr = C.promptFicheInspiree({texte: 'b'.repeat(9000), titre: 'Page', site: 'a.fr'}, 'pour débutants');
    t.vrai(/ORIGINALE/.test(pr) && /ne recopie aucune phrase/.test(pr) && /Consigne : pour débutants/.test(pr) && pr.split('--- TEXTE ---\n')[1].length === 6000, 'consigne à l’assistant (texte coupé à 6 000)');
    var f = C.lireReponseFiche('# Titre IA\n**Une phrase.**\n## Pas à pas\n1. **Un**\n2. Deux\n## Attention\n- Prudence', {url: 'https://a.fr', titre: 'Page'});
    t.egal(f.titre + ' | ' + f.intro + ' | ' + f.blocs.map(function (b) { return b.type; }).join() + ' | ' + f.blocs[0].lignes.join(',') + ' | ' + f.inspiree.url, 'Titre IA | Une phrase. | etapes,precautions | Un,Deux | https://a.fr', 'réponse de l’assistant → fiche inspirée');
    leve(t, function () { C.lireReponseFiche('   ', {}); }, 'réponse vide');
    t.egal(C.lireReponseFiche('Juste une phrase', {titre: 'Page X'}).titre, 'Fiche inspirée de Page X', 'sans titre : titre par défaut');
    var u = C.adresseCommons('yoga chat', 50); t.vrai(/^https:\/\/commons\.wikimedia\.org\/w\/api\.php\?/.test(u) && /gsrlimit=30&/.test(u) && /gsrsearch=yoga%20chat%20filetype%3Abitmap/.test(u), 'adresse de recherche Commons (30 au plus)');
    leve(t, function () { C.adresseCommons('  '); }, 'recherche vide');
    var j = {query: {pages: {a: {title: 'File:A.jpg', index: 2, imageinfo: [{thumburl: 'https://upload.wikimedia.org/a.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:A.jpg', extmetadata: {LicenseShortName: {value: 'CC BY-SA 4.0'}, Artist: {value: '<a href="x">Marie</a> &amp; Co'}}}]}, b: {title: 'File:B.png', index: 1, imageinfo: [{url: 'https://upload.wikimedia.org/b.png', extmetadata: {LicenseShortName: {value: 'CC0'}}}]}, c: {title: 'File:C.jpg', imageinfo: [{thumburl: 'https://upload.wikimedia.org/c.jpg', extmetadata: {LicenseShortName: {value: 'CC BY-NC 2.0'}}}]}, e: {title: 'File:E.jpg', imageinfo: [{thumburl: 'https://ailleurs.fr/e.jpg', extmetadata: {LicenseShortName: {value: 'CC0'}}}]}, f: {title: 'File:F.jpg', imageinfo: [{thumburl: 'https://upload.wikimedia.org/f.jpg', extmetadata: {LicenseShortName: {value: 'All rights reserved'}}}]}, g: {title: 'File:G.jpg'}}}};
    var im = C.lireCommons(j);
    t.egal(im.map(function (x) { return x.titre + ':' + x.auteur + ':' + x.licence; }).join(' | '), 'B:Auteur inconnu:CC0 | A:Marie & Co:CC BY-SA 4.0', 'images libres seulement (NC, droits réservés, autre site écartés), dans l’ordre');
    t.egal(C.mentionCredit(im[1]), 'Photo : Marie & Co, CC BY-SA 4.0, via Wikimedia Commons', 'crédit de l’auteur');
    t.egal(C.lireCommons(null).length + C.lireCommons({}).length, 0, 'réponse vide');
    t.vrai(C.basculerFavori(d, 'm1') && C.estFavori(d, 'm1') && !C.basculerFavori(d, 'm1') && !C.estFavori(d, 'm1'), 'favori ajouté puis retiré');
    C.basculerFavori(d, 'm4');
    t.egal(C.filtrerDocuments(d, {q: 'CREUSANT dos'}).map(function (x) { return x.id; }).join() + ' ' + C.filtrerDocuments(d, {fav: '1'}).map(function (x) { return x.id; }).join() + ' ' + C.filtrerDocuments(d, {q: 'creusant absent'}).length, 'm1 m4 0', 'recherche (tous les mots, sans accents ni majuscules) et favoris');
    t.egal(C.chercherTexte('Le Sphinx, coudes sous les épaules, regard loin devant', 'epaules').extrait, 'Le Sphinx, coudes sous les épaules, regard loin devant', 'extrait');
    t.egal(C.chercherTexte('x'.repeat(100) + ' cible ' + 'y'.repeat(100), 'cible').extrait.slice(0, 2), '…x', 'extrait coupé avec …');
    t.vrai(C.chercherTexte('abc', ' ').ok && C.chercherTexte('abc', 'z').ok && !C.chercherTexte('abc', 'zz').ok, 'mot d’une lettre ignoré, deux lettres cherchées');
    var ex = C.chercherTexte('x'.repeat(100) + ' cible ' + 'y'.repeat(100), 'cible').extrait;
    t.egal(ex, '…' + 'x'.repeat(49) + ' cible ' + 'y'.repeat(69) + '…', 'extrait : 50 caractères avant, le mot, 70 après');
    var gd = C.vide(); C.etatLettres(gd); for (var gq = 0; gq < 299; gq++) gd.gitesPrives.push({id: 'g' + gq, nom: 'G'});
    C.ajouterGite(gd, {nom: 'Le 300e'}); leve(t, function () { C.ajouterGite(gd, {nom: 'Le 301e'}); }, '1.19 : 300 gîtes au plus');
    var fd = C.vide(); for (var fq = 0; fq < 499; fq++) fd.fiches.push({id: 'f' + fq, titre: 'F'});
    C.enregistrerFicheBlocs(fd, {titre: 'La 500e', blocs: []}); leve(t, function () { C.enregistrerFicheBlocs(fd, {titre: 'La 501e', blocs: []}); }, '500 fiches personnelles au plus');
    t.egal(C.ajouterDocumentRecupere(C.vide(), {id: 'mt', url: 'https://a.fr/t', taille: 1234}).taille + ' ' + C.ajouterDocumentRecupere(C.vide(), {id: 'mu', url: 'https://a.fr/u', taille: -5}).taille, '1234 0', 'taille gardée, négative ramenée à 0');
    t.egal(C.decoderEntites('&#xDFFF;&#xE000;&#x10FFFF;&#x110000;').length, 3, 'entités : fin des codes réservés exclue, E000 et 10FFFF gardés');
    var fi = C.filtrerFiches(d, window.CDS_FICHES || [], {q: 'chaussettes'}); t.vrai(fi.length >= 1 && fi.every(function (z) { return /chaussettes/i.test(C.texteDeFiche(z)); }), 'recherche dans le contenu des fiches de départ');
    t.egal(C.majDocument(d, 'm1', {titre: 'Nouveau', mots: 'a, b', cat: 'piege'}).titre + ' ' + d.documents[0].mots.join('|') + ' ' + d.documents[0].cat, 'Nouveau a|b yoga', 'document modifié');
    leve(t, function () { C.majDocument(d, 'm1', {titre: ' '}); }, 'titre vide refusé');
    leve(t, function () { C.majDocument(d, 'zz', {}); }, 'document introuvable');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.21 : anciennes données et exemple', function (t) {
    if (!C.nettoyerFicheBlocs) return t.vrai(false, 'module 1.21 absent');
    var v = C.migrer({version: 16, fiches: [{id: 'a', titre: 'Ancienne', sections: [{t: 'X', l: ['y']}]}, {id: 'b', titre: 'Blocs', blocs: [{type: 'etapes', lignes: ['Un']}, {type: 'piege'}]}, {id: 'c', titre: 'Bonne', blocs: [{type: 'etapes', lignes: ['Un']}], remplace: 'fi-dos'}], fichesFavorites: ['a', 3, null], documents: [{id: 'd', titre: 'D', mots: 'a,b,a', texte: 'z'.repeat(40000)}]});
    t.egal([v.fiches[0].sections.length, v.fiches[1].blocs === undefined, v.fiches[2].sections[0].t + v.fiches[2].remplace, v.fichesFavorites.join(), v.documents[0].mots.join(), v.documents[0].texte.length].join(' / '), '1 / true / Pas à pasfi-dos / a / a,b / 30000', 'fiches anciennes gardées, bloc abîmé écarté sans perdre la fiche');
    var e = C.exemple(); var fb = e.fiches.filter(function (f) { return f.blocs; });
    t.egal(fb.length + ' ' + fb[0].titre + ' ' + e.fichesFavorites.length, '1 Soulager le bas du dos (exemple) 2', 'exemple : une fiche en blocs et deux favorites');
  }, {groupe: 'C. Cohérence', etat: true});

  /* ---------------- 1.23 : photos et vidéos ---------------- */
  function base123() {
    var d = C.migrer({version: 16, adherents: [{id: 'a1', prenom: 'Anne', nom: 'Libre', statut: 'actif', image: true}, {id: 'a2', prenom: 'Bea', nom: 'Privee', statut: 'actif', image: false}, {id: 'a3', prenom: 'Cle', nom: 'Trois', statut: 'actif', image: true}]});
    return d;
  }
  var MINI123 = 'data:image/jpeg;base64,' + new Array(41).join('AbCd');
  Q.cas('1.23 : vidéo à partir d’une fiche (durées à la main et double calcul)', function (t) {
    if (!C.planVideoFiche) return t.vrai(false, 'module 1.23 absent');
    /* À la main : titre 4 s + 3 postures × 20 s = 60 s + respiration 4-4-4 (12 s) × 15 = 180 s + fin 4 s = 248 s */
    var f = {titre: 'Dos', blocs: [C.nettoyerBloc({type: 'postures', poses: ['chat', 'enfant', 'savasana'], legendes: ['Dos rond', '', '']}), C.nettoyerBloc({type: 'respiration', inspire: 4, retenue: 4, expire: 4, cycles: 15})]};
    var p = C.planVideoFiche(f, {secondesPose: 20});
    t.egal(p.total, 248, 'durée totale 248 s');
    t.egal(p.segments.map(function (s) { return s.type + ':' + s.duree; }).join(' '), 'titre:4 pose:20 pose:20 pose:20 respiration:180 fin:4', 'déroulé');
    var double = 4 + f.blocs[0].poses.length * 20 + (4 + 4 + 4) * 15 + 4; t.egal(double, p.total, 'double calcul');
    t.egal(p.segments.map(function (s) { return s.debut; }).join(), '0,4,24,44,64,244', 'débuts cumulés');
    t.egal(p.segments[1].nom + ' / ' + p.segments[1].consigne + ' / ' + p.segments[1].rang + '/' + p.segments[1].total, 'Chat (dos rond) / Dos rond / 1/3', 'posture 1 avec sa consigne');
    /* Respiration 4-6 × 100 cycles = 1000 s, limitée à 5 min : 300 / 10 = 30 cycles */
    var f2 = {titre: 'R', blocs: [C.nettoyerBloc({type: 'respiration', inspire: 4, expire: 6, cycles: 100})]};
    var p2 = C.planVideoFiche(f2, {}); t.egal(p2.segments[1].cycles + ' ' + p2.segments[1].duree + ' ' + p2.total, '30 300 308', 'respiration plafonnée à 5 min');
    t.egal(C.planVideoFiche(f, {secondesPose: 2}).segments[1].duree + ' ' + C.planVideoFiche(f, {secondesPose: 500}).segments[1].duree + ' ' + C.planVideoFiche(f, {secondesPose: 'x'}).segments[1].duree, '5 120 20', 'secondes par posture bornées 5 à 120');
    var ok = false; try { C.planVideoFiche({titre: 'Vide', blocs: [C.nettoyerBloc({type: 'texte', texte: 'a'})]}); } catch (e) { ok = /postures/.test(e.message); } t.vrai(ok, 'fiche sans posture ni respiration refusée');
    t.egal([3.9, 4, 63.99, 64, 247.9].map(function (x) { var a = C.segmentA(p, x); return a.i; }).join(), '0,1,3,4,5', 'segment à l’instant t');
    t.vrai(C.segmentA(p, 248) === null, 'après la fin : rien');
    t.proche(C.segmentA(p, 30).reste, 14, 1e-9, 'temps restant sur la posture 2 (44 − 30)');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.23 : respiration animée (phases calculées à la main)', function (t) {
    if (!C.phaseSouffle) return t.vrai(false, 'module 1.23 absent');
    var s = {inspire: 4, retenue: 4, expire: 4, cycles: 15}, ph = function (x) { var r = C.phaseSouffle(s, x); return r.phase + ' ' + Math.round(r.reste * 100) / 100 + ' ' + r.cycle; };
    t.egal([0, 4, 8, 11, 12, 179.5, 180].map(ph).join(' | '), 'inspire 4 1 | retiens 4 1 | expire 4 1 | expire 1 1 | inspire 4 2 | expire 0.5 15 | fin 0 15', 'phases 4-4-4');
    var s2 = {inspire: 4, expire: 6, cycles: 3}, r = C.phaseSouffle(s2, 5);
    t.egal(r.phase + ' ' + r.reste + ' ' + r.cycle, 'expire 5 1', '4-6 sans rétention : à 5 s, on expire encore 5 s');
    t.proche(r.part, 1 - 1 / 6, 1e-9, 'cercle : 5/6 de sa taille');
    t.proche(C.phaseSouffle(s2, 2).part, 0.5, 1e-9, 'à mi-inspiration : moitié');
    t.egal(C.phaseSouffle(s2, -3).phase, 'inspire', 'temps négatif ramené à 0');
    /* Double calcul : la somme des temps passés dans chaque phase sur la durée totale = cycles × durée de chaque phase */
    var cpt = {inspire: 0, retiens: 0, expire: 0}; for (var x = 0.05; x < 180; x += 0.1) cpt[C.phaseSouffle(s, x).phase] += 0.1;
    t.egal([Math.round(cpt.inspire), Math.round(cpt.retiens), Math.round(cpt.expire)].join(), '60,60,60', '15 × 4 s par phase');
  }, {groupe: 'B. Double calcul'});
  Q.cas('1.23 : durées, tailles, place sur le disque, recadrage', function (t) {
    if (!C.formatDuree) return t.vrai(false, 'module 1.23 absent');
    t.egal([0, 59.4, 59.6, 65, 3600, 3725, -5, 'x'].map(C.formatDuree).join(' '), '0:00 0:59 1:00 1:05 1:00:00 1:02:05 0:00 0:00', 'durées affichées');
    t.egal([C.lireDuree('1:05'), C.lireDuree('1:02:05'), C.lireDuree('65'), C.lireDuree('1,5'), C.lireDuree('')].join(), '65,3725,65,1.5,', 'durées saisies');
    ['abc', '1:2:3:4', '-3', '1:'].forEach(function (x) { var ok = false; try { C.lireDuree(x); } catch (e) { ok = true; } t.vrai(ok, 'saisie refusée : ' + x); });
    /* 5 000 000 / 1 048 576 = 4,768 Mo ; 12,34 Go ; 512 o = 0,5 Ko → 1 Ko ; 150 Mo */
    t.egal([5000000, 12.34 * 1073741824, 512, 0, 150 * 1048576, 1023 * 1048576].map(C.formatTaille).join(' | '), '4,8 Mo | 12,3 Go | 1 Ko | 0 Ko | 150 Mo | 1023 Mo', 'tailles');
    t.egal([4.9 * 1073741824, 5 * 1073741824, null, 0].map(C.alerteDisque).join(), 'true,false,false,true', 'alerte sous 5 Go');
    var d = base123(); d.videos = [{taille: 100}, {taille: 250}, {}]; t.egal(C.placeVideos(d), 350, 'place des vidéos');
    t.egal(JSON.stringify(C.cadrageCarre(1600, 1200, 1, 0, 0)), '{"x":200,"y":0,"cote":1200}', 'carré centré 1600 × 1200');
    t.egal(JSON.stringify(C.cadrageCarre(1600, 1200, 2, 0, 0)), '{"x":500,"y":300,"cote":600}', 'zoom × 2 centré');
    t.egal(JSON.stringify(C.cadrageCarre(1600, 1200, 2, 1, -1)), '{"x":1000,"y":0,"cote":600}', 'zoom × 2 en haut à droite');
    t.egal(C.cadrageCarre(1600, 1200, 10, 0, 0).cote, 300, 'zoom limité à 4');
    var dedans = true; for (var i = 0; i < 200; i++) { var w = 50 + i * 37 % 3000, h = 50 + i * 53 % 2000, c = C.cadrageCarre(w, h, 1 + i % 7 / 2, (i % 9) / 4 - 1, (i % 5) / 2 - 1); if (c.x < 0 || c.y < 0 || c.x + c.cote > w + 1 || c.y + c.cote > h + 1 || c.cote < 1) dedans = false; } t.vrai(dedans, 'double contrôle : le carré reste toujours dans l’image');
    var ok = false; try { C.cadrageCarre(0, 100); } catch (e) { ok = true; } t.vrai(ok, 'image vide refusée');
    var c = C.verifierCoupe(60, 2, 50); t.egal(c.debut + ' ' + c.fin + ' ' + c.duree, '2 50 48', 'coupe 2 → 50 s');
    t.egal(C.verifierCoupe(60, 0, 60.04).fin, 60, 'fin ramenée à la durée');
    [[60, -1, 10], [60, 5, 70], [60, 10, 10.5], [60, NaN, 3], [60, 0, Infinity]].forEach(function (x) { var ok2 = false; try { C.verifierCoupe(x[0], x[1], x[2]); } catch (e) { ok2 = true; } t.vrai(ok2, 'coupe refusée ' + x.join('/')); });
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.23 : photo d’identité et photothèque', function (t) {
    if (!C.photoIdentite) return t.vrai(false, 'module 1.23 absent');
    var d = base123(), e = function (fn) { try { fn(); return ''; } catch (x) { return x.message; } };
    t.vrai(/accord/.test(e(function () { C.photoIdentite(d, 'a1', {mini: MINI123}); })), 'sans accord : refusée');
    t.vrai(/illisible/.test(e(function () { C.photoIdentite(d, 'a1', {mini: 'data:image/png;base64,AAAA', accord: true}); })), 'image non JPEG refusée');
    t.vrai(/illisible/.test(e(function () { C.photoIdentite(d, 'a1', {mini: 'javascript:alert(1)', accord: true}); })), 'adresse piégée refusée');
    t.vrai(/introuvable/.test(e(function () { C.photoIdentite(d, 'zz', {mini: MINI123, accord: true}); })), 'adhérent inconnu');
    C.photoIdentite(d, 'a1', {mini: MINI123, accord: true}, '2026-12-14');
    t.egal(d.adherents[0].photo.date + ' ' + d.adherents[0].photo.accord, '2026-12-14 true', 'photo gardée avec la date');
    t.egal(C.retirerPhotoIdentite(d, 'a1') + ' ' + (d.adherents[0].photo === undefined) + ' ' + C.retirerPhotoIdentite(d, 'a1'), 'true true false', 'photo retirée');
    C.ajouterPhotoAdherent(d, 'a1', {id: 'm1', date: '2026-10-01', type: 'progres', legende: '  Pince  '}, '2026-12-14');
    C.ajouterPhotoAdherent(d, 'a1', {id: 'm2', date: '2026-12-01'}, '2026-12-14');
    C.ajouterPhotoAdherent(d, 'a1', {id: 'm3', type: 'inconnu'}, '2026-12-14');
    t.egal(C.photosAdherent(d, 'a1').map(function (p) { return p.id + ':' + p.date + ':' + p.type; }).join(' '), 'm3:2026-12-14:posture m2:2026-12-01:posture m1:2026-10-01:progres', 'rangées de la plus récente à la plus ancienne');
    t.egal(C.photosAdherent(d, 'a1', 'progres').length + ' ' + d.adherents[0].photos[0].legende, '1 Pince', 'filtre par type, légende nettoyée');
    t.vrai(/impossible/.test(e(function () { C.ajouterPhotoAdherent(d, 'a1', {id: 'm4', date: '2026-02-30'}); })), '30 février refusé');
    t.vrai(/non enregistrée/.test(e(function () { C.ajouterPhotoAdherent(d, 'a1', {id: '../x'}); })), 'identifiant piégé refusé');
    C.modifierPhotoAdherent(d, 'a1', 'm2', {date: '2025-01-05', legende: 'Avant', type: 'stage'});
    t.egal(C.photosAdherent(d, 'a1').map(function (p) { return p.id; }).join(), 'm3,m1,m2', 'date modifiée : reclassée');
    t.egal(C.retirerPhotoAdherent(d, 'a1', 'm3') + ' ' + C.retirerPhotoAdherent(d, 'a1', 'm3') + ' ' + d.adherents[0].photos.length, 'true false 2', 'photo retirée');
    var g = base123(); g.adherents[2].photos = []; for (var i = 0; i < 200; i++) g.adherents[2].photos.push({id: 'p' + i, date: '2026-01-01', type: 'posture', legende: ''});
    t.vrai(/200/.test(e(function () { C.ajouterPhotoAdherent(g, 'a3', {id: 'trop'}); })), '200 photos au plus');
    t.egal([C.droitsPhotoAdherent(d, 'a2', ['a2']).ok, C.droitsPhotoAdherent(d, 'a2', ['a2', 'a1']).ok, C.droitsPhotoAdherent(d, 'a1', ['a1', 'a2']).ok, C.droitsPhotoAdherent(d, 'a2', []).ok].join(), 'true,false,true,true', 'envoi d’une photo : à soi-même, ou à d’autres avec le droit à l’image');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.23 : vidéothèque, droits et diffusion', function (t) {
    if (!C.ajouterVideo) return t.vrai(false, 'module 1.23 absent');
    var d = base123(), e = function (fn) { try { fn(); return ''; } catch (x) { return x.message; } };
    ['x.mp4', 'v-abc.mp4', 'v-abcdefg.exe', '../v-abcdefg.mp4', 'v-ABCDEFG.mp4'].forEach(function (f) { t.vrai(/incorrect/.test(e(function () { C.ajouterVideo(d, {fichier: f, titre: 'T'}); })), 'fichier refusé : ' + f); });
    t.vrai(/titre/.test(e(function () { C.ajouterVideo(d, {fichier: 'v-abcdefg.mp4', titre: '   '}); })), 'titre obligatoire');
    [-1, Infinity, 40000, 'abc'].forEach(function (x) { t.vrai(/Durée/.test(e(function () { C.ajouterVideo(d, {fichier: 'v-abcdefg.mp4', titre: 'T', duree: x}); })), 'durée refusée : ' + x); });
    t.egal(C.ajouterVideo(base123(), {fichier: 'v-limite10h.mp4', titre: 'Dix heures', duree: 36000}).duree, 36000, 'durée de 10 h pile acceptée');
    var v = C.ajouterVideo(d, {fichier: 'v-abcdefg.mp4', titre: 'Le chat', duree: 65.44, taille: 1e6, poses: ['chat', 'inconnue', 'chat', 'enfant'], personnes: ['a1', 'a2', 'a1'], niveau: 'zz', source: 'webcam', mots: 'dos, souplesse'}, '2026-12-10');
    t.egal([v.duree, v.poses.join(), v.personnes.join(), v.niveau, v.source, v.cat, v.mots.length, v.cree].join(' | '), '65.4 | chat,enfant | a1,a2 | tous | webcam | yoga | 2 | 2026-12-10', 'vidéo nettoyée');
    t.vrai(/déjà/.test(e(function () { C.ajouterVideo(d, {fichier: 'v-abcdefg.mp4', titre: 'Bis'}); })), 'même fichier deux fois refusé');
    var dr = C.droitsVideo(d, v); t.egal(dr.ok + ' ' + dr.bloquants.join(), 'false Bea Privee', 'Bea sans droit à l’image bloque la diffusion');
    t.vrai(/droit à l’image/.test(e(function () { C.noterEnvoiVideo(d, v.id, ['a1'], 'mail', 'https://x', '2026-12-11'); })), 'envoi bloqué');
    C.modifierVideo(d, v.id, {personnes: ['a1']});
    t.egal(C.droitsVideo(d, v).ok + ' ' + v.titre + ' ' + v.duree, 'true Le chat 65.4', 'Bea retirée : diffusion possible, le reste inchangé');
    t.vrai(/destinataire/.test(e(function () { C.noterEnvoiVideo(d, v.id, ['zz'], 'mail', '', '2026-12-11'); })), 'aucun destinataire connu');
    C.noterEnvoiVideo(d, v.id, ['a2', 'a3', 'a2', 'zz'], 'pigeon', 'https://drive.google.com/x', '2026-12-11');
    C.noterEnvoiVideo(d, v.id, ['a2'], 'whatsapp', 'https://drive.google.com/x', '2026-12-12');
    t.egal(v.envois.map(function (x) { return x.ids.join('+') + ':' + x.moyen; }).join(' '), 'a2+a3:mail a2:whatsapp', 'envois notés (doublons et inconnus retirés)');
    var va = C.videosAdherent(d, 'a2'); t.egal(va.envoyees.map(function (x) { return x.date; }).join() + ' / ' + va.apparait.length + ' / ' + C.videosAdherent(d, 'a1').apparait.length, '2026-12-12,2026-12-11 / 0 / 1', 'vidéothèque de l’adhérent');
    t.egal(C.retirerDesVideos(d, 'a1') + ' ' + v.personnes.length, '1 0', 'adhérent supprimé : retiré de la vidéo');
    t.egal(C.retirerDesVideos(d, 'a3') + ' ' + v.envois.length + ' ' + C.retirerDesVideos(d, 'a2') + ' ' + v.envois.length, '1 2 2 0', 'envois vidés quand plus personne');
    t.vrai(/https/.test(e(function () { C.enregistrerLien(d, v.id, 'drive', 'http://x.fr'); })), 'lien non sécurisé refusé');
    t.vrai(/YouTube/.test(e(function () { C.enregistrerLien(d, v.id, 'youtube', 'https://vimeo.com/1'); })), 'faux lien YouTube refusé');
    t.vrai(/inconnu/.test(e(function () { C.enregistrerLien(d, v.id, 'ftp', 'https://x'); })), 'endroit inconnu');
    t.egal(C.lienVideo(v), '', 'pas encore de lien');
    C.enregistrerLien(d, v.id, 'youtube', 'https://youtu.be/abc'); C.enregistrerLien(d, v.id, 'drive', 'https://drive.google.com/file/d/1');
    t.egal(C.lienVideo(v), 'https://drive.google.com/file/d/1', 'Drive d’abord');
    C.enregistrerLien(d, v.id, 'drive', ''); t.egal(C.lienVideo(v), 'https://youtu.be/abc', 'lien effacé : YouTube');
    var v2 = C.ajouterVideo(d, {fichier: 'v-zzzzzz9.webm', titre: 'Respiration carrée', niveau: 'debutant', poses: ['savasana'], notes: 'Calme'}, '2026-12-12');
    t.egal(C.filtrerVideos(d, {}).map(function (x) { return x.titre; }).join(), 'Respiration carrée,Le chat', 'plus récentes d’abord');
    t.egal([C.filtrerVideos(d, {q: 'carree'}).length, C.filtrerVideos(d, {q: 'relaxation allongee'}).length, C.filtrerVideos(d, {pose: 'chat'}).length, C.filtrerVideos(d, {niveau: 'debutant'}).length, C.filtrerVideos(d, {source: 'webcam'}).length, C.filtrerVideos(d, {q: 'souplesse'}).length].join(), '1,1,1,1,1,1', 'recherche et filtres');
    C.basculerFavori(d, v2.id); t.egal(C.filtrerVideos(d, {fav: '1'}).length, 1, 'favorites');
    var y = C.texteYouTube(Object.assign(d, {asso: {nom: 'Un chemin vers Soi', site: 'https://yoga-therapie-04.fr'}}), C.ajouterVideo(d, {fichier: 'v-long0001.mp4', titre: new Array(130).join('a')}));
    t.vrai(y.titre.length <= 100 && y.visibilite === 'Non répertoriée' && /sans douleur/.test(y.description) && /yoga-therapie-04/.test(y.description), 'texte YouTube prêt (titre ≤ 100 caractères)');
    d.fiches = [{id: 'f1', titre: 'F', blocs: [{id: 'b1', type: 'video', videoId: v2.id, lien: 'https://x'}]}];
    var r = C.supprimerVideo(d, v2.id); t.egal(r.fichier + ' ' + d.fiches[0].blocs[0].videoId + '|' + C.estFavori(d, v2.id) + ' ' + C.supprimerVideo(d, 'zz'), 'v-zzzzzz9.webm |false null', 'suppression : fichier à effacer, bloc et favori nettoyés');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.23 : bloc « Vidéo » des fiches, Excel et anciennes données', function (t) {
    if (!C.retirerDesVideos) return t.vrai(false, 'module 1.23 absent');
    var b = C.nettoyerBloc({type: 'video', lien: 'https://youtu.be/x', texte: 'Scannez'}), b2 = C.nettoyerBloc({type: 'video', lien: 'javascript:alert(1)'});
    t.egal(b.lien + ' | ' + b2.lien + ' | ' + b.titre, 'https://youtu.be/x |  | La vidéo de l’exercice', 'lien vérifié');
    var sec = C.blocsVersSections(C.nettoyerFicheBlocs({titre: 'F', blocs: [b, b2]})).sections.filter(function (s) { return s.t === 'La vidéo de l’exercice'; });
    t.egal(sec.length + ' ' + sec[0].l.join(' '), '1 Scannez https://youtu.be/x', 'le lien passe dans la version texte de la fiche');
    var m = C.migrer({version: 16, adherents: [{id: 'a', prenom: 'A', nom: 'B', photo: {mini: MINI123}, photos: [{id: 'ok', date: '2026-01-01'}, {id: 'bad', date: 'demain'}, null]}, {id: 'b', prenom: 'C', nom: 'D', photo: {mini: MINI123, accord: true}}], videos: [{fichier: 'v-abcdefg.mp4', titre: 'Bon', envois: [{date: '2026-01-01', ids: ['a']}, {date: 'x', ids: []}]}, {fichier: '../piege.mp4', titre: 'Mauvais'}, null]});
    t.egal([m.adherents[0].photo === undefined, m.adherents[0].photos.length, !!m.adherents[1].photo, m.videos.length, m.videos[0].envois.length, typeof m.videos[0].liens, m.videos[0].id ? 'id' : ''].join(), 'true,1,true,1,1,object,id', 'photo sans accord retirée, vidéos piégées retirées');
    var vide = C.migrer({version: 16}); t.vrai(Array.isArray(vide.videos) && vide.videos.length === 0, 'anciennes données : vidéothèque vide');
    var dx = base123(); C.ajouterVideo(dx, {fichier: 'v-abcdefg.mp4', titre: 'Chat', duree: 75, taille: 2097152, poses: ['chat']}, '2026-12-01');
    var x = C.tableauExcel(dx, 'videos'); t.egal(x.feuilles[0].lignes[1].slice(0, 7).join(' | '), 'Chat | Hatha yoga : postures et séances | Tous niveaux | 1:15 | 2 Mo | 2026-12-01 | Importée', 'Excel de la vidéothèque');
  }, {groupe: 'C. Cohérence', etat: true});

  /* ---------------- 1.24 : visios ---------------- */
  function base124() {
    return C.migrer({version: 16, adherents: [{id: 'a1', prenom: 'Anne', nom: 'Un', statut: 'actif'}, {id: 'a2', prenom: 'Bea', nom: 'Deux', statut: 'actif'}, {id: 'a3', prenom: 'Cle', nom: 'Trois', statut: 'actif'}],
      cours: [{id: 'c1', nom: 'Hatha doux', jour: 1, debut: '18:30', duree: 75, actif: true}],
      individuels: [{id: 'i1', adherentId: 'a1', date: '2026-12-20', heure: '10:00', duree: 60, lieu: 'visio'}],
      stages: [{id: 's1', titre: 'Stage d’hiver', debut: '2027-01-09', fin: '2027-01-10', heureDebut: '09:30', heureFin: '12:30', inscrits: [{id: 'x', adherentId: 'a1'}, {id: 'y', adherentId: 'a2'}]}],
      asso: {nom: 'Un chemin vers Soi', responsable: 'Sarah Paquet'}});
  }
  var MEET = 'https://meet.google.com/abc-defg-hij';
  Q.cas('1.24 : liens de visio acceptés ou refusés', function (t) {
    if (!C.lienVisioValide) return t.vrai(false, 'module 1.24 absent');
    var f = function (u) { var r = C.lienVisioValide(u); return r.ok ? r.fournisseur : 'non'; };
    t.egal([MEET, 'https://us02web.zoom.us/j/123456?pwd=abc', 'https://meet.jit.si/YogaSarah', 'https://teams.microsoft.com/l/meetup-join/x', 'https://teams.live.com/meet/123', 'https://whereby.com/sarah', 'https://visio.exemple.fr/salle'].map(f).join(),
      'meet,zoom,jitsi,teams,teams,whereby,autre', 'services reconnus');
    t.egal(['http://meet.google.com/abc-defg-hij', 'javascript:alert(1)', 'https://localhost/x', 'https://192.168.1.2/x', 'https://meet google.com', '', 'https://meet.google.com/', 'https://meet.google.com/a', 'https://' + new Array(500).join('a') + '.fr', 'https://sansPoint/x'].map(f).join(),
      'non,non,non,non,non,non,non,non,non,non', 'liens refusés (non sécurisé, piégé, local, incomplet, trop long)');
    t.egal(C.lienVisioValide('  ' + MEET + '  ').lien, MEET, 'espaces autour retirés');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.24 : visio d’un accompagnement, d’un cours, d’un stage (heures à la main)', function (t) {
    if (!C.infoVisio) return t.vrai(false, 'module 1.24 absent');
    var d = base124(), i = C.infoVisio(d, 'ind:i1');
    /* 10:00 = 600 min, + 60 min = 660 */
    t.egal([i.type, i.date, i.debut, i.fin, i.duree, i.personnes.join(), i.groupe].join(' '), 'individuel 2026-12-20 600 660 60 a1 false', 'accompagnement');
    var s2 = C.infoVisio(d, 'stage:s1', '2027-01-10'), s1 = C.infoVisio(d, 'stage:s1', '2027-02-01');
    /* 9 h 30 = 570, 12 h 30 = 750 → 180 min */
    t.egal([s2.date, s2.debut, s2.fin, s2.duree, s2.agendaCle, s2.personnes.join(), s1.date].join(' '), '2027-01-10 570 750 180 stage:s1:2027-01-09 a1,a2 2027-01-09', 'stage, 2e jour (jour hors stage → 1er jour)');
    /* 21/12/2026 est un lundi : 18 h 30 = 1110, + 75 = 1185 */
    var c = C.infoVisio(d, 'cours:c1:2026-12-21');
    t.egal([c.type, c.date, c.debut, c.fin, c.duree].join(' '), 'cours 2026-12-21 1110 1185 75', 'séance de cours');
    t.egal(C.cleVisio('cours', 'c1', '2026-12-21') + ' ' + C.cleVisio('individuel', 'i1') + ' ' + C.cleVisio('stage', 's1') + ' ' + C.cleVisio('x', 'y'), 'cours:c1:2026-12-21 ind:i1 stage:s1 ', 'repères');
    t.egal(['ind:zz', 'stage:s1:2027-01-09', 'cours:c1', 'xx:1', 'cours:c1:2026-12-22', '', null].map(function (k) { return C.infoVisio(d, k) === null; }).join(), 'true,true,true,true,true,true,true', 'repères impossibles');
    t.egal([75, 180, 45, 60, 0].map(C.formatDureeMin).join(' | '), '1 h 15 | 3 h | 45 min | 1 h | 0 min', 'durées lisibles');
    var p = C.partiesVisio(180); t.egal(p.join() + ' = ' + p.reduce(function (a, b) { return a + b; }, 0), '55,55,55,15 = 180', 'parties de 55 min (double contrôle : somme = durée)');
    t.egal(C.partiesVisio(60).join() + ' ' + C.partiesVisio(-5).join(), '60 0', 'une seule partie jusqu’à 60 min');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.24 : limite des 60 minutes de Google Meet gratuit', function (t) {
    if (!C.alerteDureeVisio) return t.vrai(false, 'module 1.24 absent');
    var d = base124();
    C.definirVisio(d, 'ind:i1', {lien: MEET}); C.definirVisio(d, 'stage:s1', {lien: MEET}); C.definirVisio(d, 'cours:c1:2026-12-21', {lien: MEET});
    t.egal(C.alerteDureeVisio(d, 'ind:i1'), '', 'accompagnement à deux : pas de limite');
    t.vrai(/3 h/.test(C.alerteDureeVisio(d, 'stage:s1')), 'stage de 3 h à 3 personnes (2 inscrits + Sarah) : alerte');
    t.vrai(/1 h 15/.test(C.alerteDureeVisio(d, 'cours:c1:2026-12-21')), 'cours de 1 h 15 sans liste : compté comme un groupe');
    d.stages[0].inscrits.pop(); t.egal(C.alerteDureeVisio(d, 'stage:s1'), '', 'un seul inscrit + Sarah = 2 : pas de limite');
    C.definirVisio(d, 'cours:c1:2026-12-21', {lien: 'https://meet.jit.si/YogaSarah'}); t.egal(C.alerteDureeVisio(d, 'cours:c1:2026-12-21'), '', 'Jitsi : pas de limite');
    d.cours[0].duree = 60; C.definirVisio(d, 'cours:c1:2026-12-21', {lien: MEET}); t.egal(C.alerteDureeVisio(d, 'cours:c1:2026-12-21'), '', 'cours de 60 min pile : pas d’alerte');
    t.egal(C.alerteDureeVisio(d, 'cours:c1:2026-12-28'), '', 'sans visio : rien');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.24 : rappels et « Rejoindre » (heures à la main)', function (t) {
    if (!C.rappelsVisio) return t.vrai(false, 'module 1.24 absent');
    var d = base124(); C.definirVisio(d, 'ind:i1', {lien: MEET});
    var r = function (h, m) { return C.rappelsVisio(d, h, m).map(function (x) { return x.mode; }).join() || '-'; };
    /* Accompagnement le 20/12 à 10 h : la veille dès le 19 à 9 h jusqu'à minuit ; une heure avant : de 9 h à 10 h */
    t.egal(['2026-12-19T08:59', '2026-12-19T09:00', '2026-12-19T23:59', '2026-12-20T00:00'].map(function (h) { return r(h, 'veille'); }).join(' '), '- veille veille -', 'la veille');
    t.egal(['2026-12-20T08:59', '2026-12-20T09:00', '2026-12-20T09:59', '2026-12-20T10:00'].map(function (h) { return r(h, 'heure'); }).join(' '), '- heure heure -', 'une heure avant');
    t.egal(r('2026-12-19T20:00', 'les2') + ' ' + r('2026-12-20T09:30', 'les2') + ' ' + r('2026-12-20T09:30', 'aucun'), 'veille heure -', 'les deux / aucun');
    C.noterEnvoiVisio(d, 'ind:i1', ['a1'], 'whatsapp', '2026-12-19', 'veille');
    t.egal(r('2026-12-19T20:00', 'veille') + ' ' + d.visios['ind:i1'].rappels.veille, '- 2026-12-19', 'rappel envoyé : il ne revient plus');
    var e = base124(); C.definirVisio(e, 'ind:i1', {lien: MEET}); C.noterEnvoiVisio(e, 'ind:i1', ['a1'], 'mail', '2026-12-19');
    t.egal(C.rappelsVisio(e, '2026-12-19T20:00', 'les2').length + ' ' + C.rappelsVisio(e, '2026-12-20T09:15', 'les2').map(function (x) { return x.mode; }).join(), '0 heure', 'invitation envoyée la veille : pas de rappel « veille », mais celui d’une heure avant');
    var j = function (h, av) { var l = C.visiosDuJour(d, h, av); return l.length ? l[0].rejoindre + ':' + l[0].dans : 'aucune'; };
    t.egal([j('2026-12-20T09:49', 10), j('2026-12-20T09:50', 10), j('2026-12-20T11:00', 10), j('2026-12-20T11:01', 10), j('2026-12-21T10:00', 10), j('2026-12-20T09:59', 0)].join(' '), 'false:11 true:10 true:0 aucune aucune false:1', 'bouton « Rejoindre » de 9 h 50 à 11 h');
    C.definirVisio(d, 'stage:s1', {lien: MEET});
    var l = C.visiosDuJour(d, '2027-01-10T09:25', 10); t.egal(l.length + ' ' + l[0].info.date + ' ' + l[0].rejoindre, '1 2027-01-10 true', 'stage : même lien le 2e jour');
    var ok = false; try { C.rappelsVisio(d, 'demain'); } catch (x) { ok = true; } t.vrai(ok, 'heure impossible refusée');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.24 : messages, envois, changements de lien', function (t) {
    if (!C.messageVisio) return t.vrai(false, 'module 1.24 absent');
    var d = base124(), e = function (fn) { try { fn(); return ''; } catch (x) { return x.message; } };
    t.vrai(/introuvable/.test(e(function () { C.definirVisio(d, 'ind:zz', {lien: MEET}); })), 'accompagnement inconnu refusé');
    t.vrai(/https/.test(e(function () { C.definirVisio(d, 'ind:i1', {lien: 'http://x.fr'}); })), 'lien non sécurisé refusé');
    C.definirVisio(d, 'ind:i1', {lien: MEET}, '2026-12-14');
    var m = C.messageVisio(d, 'ind:i1');
    t.vrai(/le 20\/12\/2026 à 10 h 00/.test(m.texte) && m.texte.indexOf(MEET) > 0 && /Demander à participer/.test(m.texte) && /\{prénom\}/.test(m.texte) && /Sarah$/.test(m.texte), 'invitation complète');
    t.vrai(/demain, le 20\/12\/2026/.test(C.messageVisio(d, 'ind:i1', 'veille').texte) && /^Rappel : /.test(C.messageVisio(d, 'ind:i1', 'veille').sujet), 'rappel la veille');
    var h = C.messageVisio(d, 'ind:i1', 'heure').texte; t.vrai(/dans une heure \(10 h 00\)/.test(h) && !/Pour bien pratiquer/.test(h), 'rappel une heure avant, court');
    C.definirVisio(d, 'stage:s1', {lien: 'https://meet.jit.si/YogaSarah'});
    var st = C.messageVisio(d, 'stage:s1').texte; t.vrai(/jusqu’au 10\/01\/2027, même lien chaque jour/.test(st) && !/Demander à participer/.test(st), 'stage sur deux jours (Jitsi)');
    t.vrai(/personne concernée/.test(e(function () { C.noterEnvoiVisio(d, 'ind:i1', ['a1', 'a2'], 'mail', '2026-12-14'); })), 'accompagnement : envoi à une autre personne refusé');
    t.vrai(/destinataire/.test(e(function () { C.noterEnvoiVisio(d, 'ind:i1', ['zz'], 'mail', '2026-12-14'); })), 'aucun destinataire');
    C.noterEnvoiVisio(d, 'stage:s1', ['a1', 'a2', 'a1', 'zz'], 'pigeon', '2026-12-14');
    t.egal(JSON.stringify(d.visios['stage:s1'].envois), '[{"date":"2026-12-14","ids":["a1","a2"],"moyen":"mail","mode":"invitation"}]', 'envoi noté');
    C.noterEnvoiVisio(d, 'stage:s1', ['a2'], 'sms', '2027-01-08', 'veille');
    C.definirVisio(d, 'stage:s1', {lien: 'https://meet.jit.si/YogaSarah'});
    t.egal(d.visios['stage:s1'].envois.length + ' ' + d.visios['stage:s1'].rappels.veille, '2 2027-01-08', 'même lien : historique et rappels gardés');
    C.definirVisio(d, 'stage:s1', {lien: MEET});
    t.egal(d.visios['stage:s1'].envois.length + ' ' + JSON.stringify(d.visios['stage:s1'].rappels) + ' ' + d.visios['stage:s1'].fournisseur, '2 {} meet', 'nouveau lien : rappels à refaire');
    t.egal(C.retirerDesVisios(d, 'a2') + ' ' + d.visios['stage:s1'].envois.length, '2 1', 'adhérent supprimé : retiré des envois');
    t.egal(C.retirerVisio(d, 'stage:s1') + ' ' + C.retirerVisio(d, 'stage:s1') + ' ' + (C.visio(d, 'stage:s1') === null), 'true false true', 'visio retirée');
    t.vrai(/introuvable/.test(e(function () { C.messageVisio(d, 'stage:s1'); })), 'message sans visio');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.24 : le lien dans l’agenda, anciennes données', function (t) {
    if (!C.retirerDesVisios) return t.vrai(false, 'module 1.24 absent');
    var d = base124(), R = {elements: ['cours'], noms: false};
    var avant = Object.keys(C.evenementsAgenda(d, '2026-12-14', '2027-01-31', R)).sort().join();
    C.definirVisio(d, 'ind:i1', {lien: MEET}); C.definirVisio(d, 'stage:s1', {lien: 'https://meet.jit.si/YogaSarah'});
    var o = C.evenementsAgenda(d, '2026-12-14', '2027-01-31', R);
    t.vrai(o['ind:i1'] && /Visio \(Google Meet\) : https:\/\/meet\.google\.com\/abc-defg-hij/.test(o['ind:i1'].description) && o['ind:i1'].lieu === 'En visio', 'accompagnement non synchronisé d’habitude : ajouté avec son lien');
    t.vrai(o['stage:s1:2027-01-09'] && o['stage:s1:2027-01-10'] && /Jitsi/.test(o['stage:s1:2027-01-10'].description), 'stage : le lien sur chaque jour');
    t.egal(Object.keys(o).filter(function (k) { return !/^(ind:i1|stage:s1:)/.test(k); }).sort().join(), avant, 'les autres rendez-vous ne changent pas');
    t.vrai(/meet\.google\.com/.test(C.versGoogle('ind:i1', o['ind:i1']).description), 'format Google : lien dans la description');
    C.retirerVisio(d, 'ind:i1'); t.vrai(!C.evenementsAgenda(d, '2026-12-14', '2027-01-31', R)['ind:i1'], 'visio retirée : l’accompagnement ressort de l’agenda');
    var m = C.migrer({version: 16, visios: {'ind:a': {lien: MEET, envois: [{date: '2026-01-01', ids: ['x']}, {date: 'hier', ids: []}]}, 'ind:b': {lien: 'http://x'}, 'zz:c': {lien: MEET}, 'cours:d:2026-01-05': null}});
    t.egal(Object.keys(m.visios).join() + ' ' + m.visios['ind:a'].envois.length + ' ' + m.visios['ind:a'].fournisseur + ' ' + typeof m.visios['ind:a'].rappels, 'ind:a 1 meet object', 'visios abîmées retirées');
    t.egal(JSON.stringify(C.migrer({version: 16}).visios) + JSON.stringify(C.migrer({version: 16, visios: []}).visios), '{}{}', 'anciennes données : aucune visio');
  }, {groupe: 'C. Cohérence', etat: true});

  Q.cas('1.24 bornes complémentaires (égalités et limites d’anciennes fonctions)', function (t) {
    /* Conseil sur le meilleur moyen quand le mail marche mieux que le SMS (ordre des moyens indifférent) */
    var dm = C.vide(); ['A', 'B', 'K', 'F', 'G'].forEach(function (id) { dm.adherents.push({id: id, prenom: id, nom: 'N' + id, statut: 'actif'}); });
    var cm = [];
    [['mail', new Date(2026, 10, 2, 19, 0)], ['mail', new Date(2026, 10, 9, 19, 0)], ['mail', new Date(2026, 10, 16, 19, 0)], ['sms', new Date(2026, 10, 3, 9, 0)], ['sms', new Date(2026, 10, 10, 9, 0)], ['sms', new Date(2026, 10, 17, 9, 0)]].forEach(function (x) { cm.push(C.nouvelleCampagne(dm, {moyen: x[0], ids: ['A', 'B', 'K', 'F', 'G'], modele: 'rappel'}, x[1].toISOString())); });
    cm.slice(0, 3).forEach(function (c) { ['A', 'B', 'K'].forEach(function (id) { C.repondreCampagne(dm, c.id, id, 'favorable', new Date(Date.parse(c.date) + 3600000).toISOString()); }); });
    cm.slice(3).forEach(function (c) { C.repondreCampagne(dm, c.id, 'A', 'neutre', new Date(Date.parse(c.date) + 3600000).toISOString()); });
    var rm = C.statsMessages(dm, {du: '2026-11-01', au: '2026-11-30', auj: '2026-12-11'});
    t.vrai(rm.conseils.some(function (c) { return /^Les messages par Mail obtiennent 60 % de réponses ou de venues, contre 20 % par SMS/.test(c.texte); }), 'conseil : le mail en premier quand il marche mieux');
    t.egal(C.prochaineFin({fin: '2026-11-14', rythme: 'mois', tacite: true}, '2026-12-14') + ' ' + C.prochaineFin({fin: '2026-11-13', rythme: 'mois', tacite: true}, '2026-12-14'), '2026-12-14 2027-01-13', 'reconduction : l’échéance du jour même reste aujourd’hui');
    if (!C.infoVisio) return t.vrai(false, 'module 1.24 absent');
    var d = C.migrer(C.exemple('2026-12-14')), st = d.stages[0], r = C.prixStage(d, st);
    st.prix = r.repasParPersonne; t.vrai(C.budgetStage(d, st).seuil === null, 'prix = repas : marge nulle, pas de seuil (pas de division par zéro)');
    var tl = C.tachesStage(st, '2027-01-01'), ordre = st.orga.taches.map(function (x, i) { return {t: x, i: i}; }).sort(function (a, b) { return (+b.t.avant || 0) - (+a.t.avant || 0) || a.i - b.i; }).map(function (x) { return x.t.id; });
    t.egal(tl.map(function (x) { return x.id; }).join(), ordre.join(), 'tâches à la même échéance : ordre d’origine gardé (double calcul)');
    var pg = C.ajouterOrga(d, st.id, 'programme', {jour: 1, debut: '09:00', fin: '10:00', titre: 'x'}), ok = false;
    try { C.majOrga(d, st.id, 'programme', pg.id, 'fin', '09:00'); } catch (e) { ok = /après le début/.test(e.message); }
    t.vrai(ok, 'programme : fin = début refusée');
    var L = [{cle: 'a', debut: 600, fin: 660}, {cle: 'b', debut: 630, fin: 720}, {cle: 'c', debut: 660, fin: 690}]; C.disposerJour(L);
    t.egal(L.map(function (e) { return e.cle + e.col + '/' + e.nbCol; }).join(), 'a0/2,b1/2,c0/2', 'calendrier : un rendez-vous qui commence quand l’autre finit reprend sa colonne');
    var d2 = C.migrer({version: 16, stages: [{id: 'z', titre: 'Long', debut: '2027-01-01', fin: '2027-03-02'}]});
    t.egal(C.evenements(d2, '2027-01-01', '2027-01-02').length, 2, 'stage de 61 jours (écart de 60) encore affiché');
    t.egal(C.chercherGuides('photo adhérent')[0].id, 'photo-identite', 'Comment faire ? : la meilleure réponse en premier');
    t.egal(C.chercherGuides('visio cours')[0].id, 'visio', 'Comment faire ? : la visio');
    t.egal(C.chercherGuides('inscrire nouvelle personne').map(function (g) { return g.id; }).join() + ' / ' + C.chercherGuides('encaisser paiement chèque').map(function (g) { return g.id; }).join(), 'inscrire,inscrire-stage,gsheet-whatsapp,gsheet,essai,stage / encaisser,ancv,recu,cheques,facture', 'Comment faire ? : ordre complet (égalités dans l’ordre de la liste)');
    /* Statistiques : bornes de période comprises, moyenne de présence */
    var ds = C.exemple('2026-12-11'), du = ds.individuels[0].date, au = ds.individuels[1].date;
    ds.sondages = [{id: 'so', cree: du, envoyes: ['a-01'], reponses: {'a-01': {}}}];
    ds.seances.forEach(function (x) { if (x.date >= du && x.date <= au) { x.presents = ['a-01', 'a-02']; x.annulee = false; } });
    var rs = C.analyseStrategie(ds, {du: du, au: au, auj: au});
    t.egal(rs.argent.accompagnements.nombre + ' ' + rs.communication.sondages, '2 1', 'accompagnements du premier et du dernier jour, sondage du premier jour');
    t.vrai(rs.frequentation.parCours.length && rs.frequentation.parCours.every(function (x) { return x.moyenne === Math.round(x.presences / x.seances * 10) / 10 && x.moyenne <= 2; }), 'présence moyenne par cours = présences ÷ séances (double calcul)');
    var a1 = C.analyserFeuille([['Séance choisie', 'Nom et prénom'], ['Lundi 14/12 18h30', 'Claire Fictive']], C.REGLAGES_DEFAUT.gsheet, '2026-12-10');
    t.egal(a1.inscriptions.map(function (i) { return i.nomComplet + ' ' + i.date; }).join(), 'Claire Fictive 2026-12-14', 'feuille : séance en 1re colonne sert de date');
    var a2 = C.analyserFeuille([['Nom', 'Date'], ['Claire Fictive', '14/12']], C.REGLAGES_DEFAUT.gsheet, '2026-12-10');
    t.egal(a2.inscriptions.map(function (i) { return i.nomComplet + '|' + i.nom; }).join(), 'Claire Fictive|', 'feuille : nom seul en 1re colonne = nom complet');
    var T = {suivis: []}, su = C.nouveauSuivi ? C.nouveauSuivi(T, {adherentId: 'a1', motif: 'dos'}) : null;
    if (su) { var s1 = C.ajouterSeanceTherapie(T, su.id, {date: '2026-10-01'}), s2 = C.ajouterSeanceTherapie(T, su.id, {date: '2026-10-01'}); var l = (T.suivis.filter(function (x) { return x.id === su.id; })[0] || su).seances; t.egal(l.map(function (x) { return x.id; }).join(), [s1.id, s2.id].join(), 'deux séances le même jour : dans l’ordre de saisie'); }
  }, {groupe: 'C. Cohérence'});

  /* ---------------- 1.25 ---------------- */
  function base125() {
    return C.migrer({version: 16, asso: {nom: 'Un chemin vers Soi', responsable: 'Sarah Paquet'},
      adherents: [{id: 'a1', prenom: 'Anne', nom: 'Un', statut: 'actif', mail: 'a@x.fr', naissance: '1950-05-01', genre: 'femme', ville: 'Séderon', cree: '2026-09-02'}, {id: 'a2', prenom: 'Bea', nom: 'Deux', statut: 'actif', mail: 'b@x.fr', naissance: '1990-05-01', genre: 'femme', ville: 'Montfroc', cree: '2025-09-02'}, {id: 'a3', prenom: 'Cle', nom: 'Trois', statut: 'actif', genre: 'homme', ville: 'Séderon', cree: '2026-10-01'}, {id: 'a4', prenom: 'Dom', nom: 'Quatre', statut: 'ancien', mail: 'd@x.fr'}],
      lieux: [{id: 'L1', nom: 'Salle', pleinAir: false}, {id: 'L2', nom: 'Pré', pleinAir: true}],
      cours: [{id: 'c1', nom: 'Hatha', lieuId: 'L1', jour: 1, debut: '18:30', duree: 75, actif: true}, {id: 'c2', nom: 'Au pré', lieuId: 'L2', jour: 4, debut: '10:00', duree: 60, actif: true}],
      seances: [{id: 's1', coursId: 'c1', date: '2026-09-07', presents: ['a1', 'a2'], essais: [], annulee: false}, {id: 's2', coursId: 'c1', date: '2026-09-14', presents: ['a1', 'a3'], essais: ['x'], annulee: false}, {id: 's3', coursId: 'c1', date: '2026-09-21', presents: ['a1'], essais: [], annulee: true}, {id: 's4', coursId: 'c1', date: '2027-09-06', presents: ['a1'], essais: [], annulee: false}],
      stages: [{id: 'st1', titre: 'Printemps', debut: '2027-03-20', fin: '2027-03-21', places: 2, prix: 90, inscrits: [{id: 'i1', adherentId: 'a1', attente: false}, {id: 'i2', adherentId: 'a2', attente: false}, {id: 'i3', adherentId: 'a3', attente: true}]}, {id: 'st2', titre: 'Été', debut: '2027-05-10', fin: '2027-05-10', places: 10, prix: 40, inscrits: []}],
      vacances: [{id: 'v1', nom: 'Hiver', debut: '2027-02-20', fin: '2027-03-08'}],
      cartes: [{id: 'k1', adherentId: 'a1', type: 'carte5', nb: 5, prix: 60, date: '2026-09-07', paiementId: 'p1'}],
      paiements: [{id: 'p1', date: '2026-09-07', montant: 60, mode: 'cheque', objet: 'carte', adherentId: 'a1'}]});
  }
  Q.cas('1.25 : subvention — budget équilibré et lignes saisies (à la main)', function (t) {
    if (!C.budgetSubvention) return t.vrai(false, 'module 1.25 absent');
    var l = C.lireLignesBudget('Location de la salle ; 600\nTapis 12 x 25 €: 300,50 €\nIntervenante - 1 200\nAffiches 45 euros\n\n');
    t.egal(l.map(function (x) { return x.libelle + '=' + x.montant; }).join(' | '), 'Location de la salle=600 | Tapis 12 x 25 €=300.5 | Intervenante=1200 | Affiches=45', 'lignes lues (séparateurs ; : - et milliers)');
    ['Rien', 'Salle ; -5', 'Salle ; abc'].forEach(function (x) { var ok = false; try { C.lireLignesBudget(x); } catch (e) { ok = true; } t.vrai(ok, 'ligne refusée : ' + x); });
    var d = base125(), s = C.nouvelleSubvention(d, {nom: 'Mairie', budget: {depenses: l, recettes: [{libelle: 'Participations', montant: 400}]}}, '2026-12-14');
    /* 600 + 300,50 + 1 200 + 45 = 2 145,50 ; − 400 = 1 745,50 à demander ; part = 1 745,50 / 2 145,50 = 81,4 % */
    var b = C.budgetSubvention(s);
    t.egal([b.depenses, b.autresRecettes, b.propose, b.demande, b.totalRecettes, b.ecart, b.equilibre, b.part].join(), '2145.5,400,1745.5,1745.5,2145.5,0,true,81', 'budget calculé à la main');
    C.modifierSubvention(d, s.id, {demande: 1500}); b = C.budgetSubvention(s);
    t.egal([b.demande, b.totalRecettes, b.ecart, b.equilibre].join(), '1500,1900,-245.5,false', 'montant demandé à la main : déséquilibre signalé');
    t.vrai(C.dossierSubvention(d, s, '2026-12-14').alertes.some(function (a) { return /pas équilibré/.test(a); }), 'alerte de déséquilibre dans le dossier');
    C.modifierSubvention(d, s.id, {statut: 'accorde', demande: ''}); t.egal(s.accorde, null, 'accordé sans montant : rien inventé');
    C.modifierSubvention(d, s.id, {statut: 'accorde', demande: 900}); t.egal(s.accorde, 900, 'accordé : le montant demandé par défaut');
    C.modifierSubvention(d, s.id, {statut: 'refuse'}); t.egal(s.accorde, 0, 'refusé : 0 €');
    [{nom: ''}, {nom: 'x', demande: -3}, {nom: 'x', envoye: '2026-02-30'}, {nom: 'x', budget: {depenses: [{libelle: 'a', montant: 'abc'}]}}].forEach(function (x) { var ok = false; try { C.nouvelleSubvention(d, x); } catch (e) { ok = true; } t.vrai(ok, 'dossier refusé : ' + JSON.stringify(x).slice(0, 40)); });
    t.egal(C.saisonPrecedente('2026-2027') + ' ' + C.saisonPrecedente('x'), '2025-2026 x', 'saison précédente');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.25 : chiffres de l’association (comptés à la main)', function (t) {
    if (!C.chiffresAssociation) return t.vrai(false, 'module 1.25 absent');
    var d = base125(), c = C.chiffresAssociation(d, '2026-2027', '2027-06-30');
    /* séances non annulées de la saison : s1, s2 (s3 annulée, s4 saison suivante) ; présences 2 + 2 + 1 essai = 5 ; venus : a1, a2, a3 */
    t.egal([c.seances, c.presences, c.moyenne, c.adherents, c.nouveaux, c.femmes, c.hommes].join(), '2,5,2.5,3,2,2,1', 'séances, présences, venus, nouveaux (créés dans la saison)');
    t.egal(c.ages['75plus'] + ' ' + c.ages['30-44'] + ' ' + c.ages.inconnu, '1 1 1', 'âges au 1er septembre 2026 : 76 ans, 36 ans, inconnu');
    t.egal(c.communes.map(function (x) { return x.nom + ':' + x.n; }).join(), 'Séderon:2,Montfroc:1', 'communes, la plus représentée d’abord');
    t.egal(c.stages + ' ' + c.participantsStages + ' ' + c.recettes + ' ' + c.resultat, '2 2 60 60', 'stages (liste d’attente non comptée), recettes');
    var x = C.dossierSubvention(d, C.nouvelleSubvention(d, {nom: 'Mairie', saison: '2027-2028', budget: {depenses: [{libelle: 'Salle', montant: 100}]}}), '2027-09-30');
    t.vrai(/2026–2027 en chiffres/.test(x.sections[1].t) && !/en cours/.test(x.sections[1].t), 'projet 2027-2028 : chiffres de la saison terminée');
    t.vrai(!/Anne|Bea|Cle/.test(JSON.stringify(x)), 'aucun prénom d’adhérent dans le dossier');
    var y = C.dossierSubvention(d, C.nouvelleSubvention(d, {nom: 'Mairie', saison: '2026-2027', budget: {depenses: [{libelle: 'Salle', montant: 100}]}}), '2026-12-14');
    t.vrai(/2026–2027 \(en cours, au 14\/12\/2026\)/.test(y.sections[1].t), 'saison précédente vide : saison en cours, datée');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.25 : lettre du mois', function (t) {
    if (!C.contenuLettreInfo) return t.vrai(false, 'module 1.25 absent');
    var d = base125(), l = C.nouvelleLettreInfo(d, {mois: '2027-02', mot: 'Bonne année'}, '2027-01-20');
    var c = C.contenuLettreInfo(d, l);
    /* stages du 1er février au 4 avril (62 jours) : Printemps (complet) ; Été (10 mai) hors période ; vacances qui touchent février : Hiver */
    t.vrai(/Printemps — 20\/03\/2027 au 21\/03\/2027 — 90 € \(complet, liste d’attente\)/.test(c.texte) && !/Été/.test(c.texte), 'stages des deux mois, complet signalé');
    t.vrai(/Hiver : du 20\/02\/2027 au 07\/03\/2027/.test(c.texte), 'vacances (dernier jour = veille de la reprise)');
    t.vrai(/^Bonjour \{prénom\},/.test(c.texte) && /LE MOT DE SARAH\nBonne année/.test(c.texte) && /stop/.test(c.texte) && c.sujet === 'Un chemin vers Soi — Les nouvelles de février 2027', 'mot, désinscription, sujet');
    var ok = false; try { C.nouvelleLettreInfo(d, {mois: '2027-02'}); } catch (e) { ok = /existe déjà/.test(e.message); } t.vrai(ok, 'une seule lettre par mois');
    var l2 = C.nouvelleLettreInfo(d, {mois: '2027-12', stages: false, vacances: false}); t.egal(C.contenuLettreInfo(d, l2).alertes.join(), 'La lettre est vide : écrivez un mot, ou choisissez une fiche ou une vidéo.', 'lettre vide signalée');
    var v = C.ajouterVideo(d, {fichier: 'v-lettre01.mp4', titre: 'Chat', personnes: ['a2']});
    C.modifierLettreInfo(d, l2.id, {videoId: v.id}); t.vrai(/droit à l’image/.test(C.contenuLettreInfo(d, l2).alertes.join()), 'vidéo avec une personne sans droit à l’image : refusée');
    C.modifierVideo(d, v.id, {personnes: []}); t.vrai(/pas encore de lien/.test(C.contenuLettreInfo(d, l2).alertes.join()), 'vidéo sans lien : signalée');
    C.enregistrerLien(d, v.id, 'youtube', 'https://youtu.be/x'); t.vrai(/VIDÉO DU MOIS : CHAT\nhttps:\/\/youtu\.be\/x/.test(C.contenuLettreInfo(d, l2).texte), 'vidéo du mois avec son lien');
    t.egal(C.nomMois('2027-12') + ' / ' + C.nomMois('2027-01'), 'décembre 2027 / janvier 2027', 'noms des mois');
    d.adherents[1].pasDeLettre = true; t.egal(C.destinatairesLettre(d).join(), 'a1', 'destinataires : actuels, avec mail, sans désinscription');
    C.noterEnvoiLettre(d, l.id, ['a1', 'a1', 'zz'], '2027-02-01'); t.egal(JSON.stringify(l.envois), '[{"date":"2027-02-01","n":1}]', 'envoi noté');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.25 : parrainage (séance offerte, solde recalculé)', function (t) {
    if (!C.ajouterParrainage) return t.vrai(false, 'module 1.25 absent');
    var d = base125(), e = function (fn) { try { fn(); return ''; } catch (x) { return x.message; } };
    t.vrai(/soi-même/.test(e(function () { C.ajouterParrainage(d, 'a1', 'a1'); })), 'pas de parrainage de soi-même');
    var p = C.ajouterParrainage(d, 'a1', 'a3', '2026-10-01');
    t.vrai(/déjà/.test(e(function () { C.ajouterParrainage(d, 'a2', 'a3'); })), 'un seul parrain par personne');
    t.egal(C.etatParrainage(d, p), 'attente', 'filleul pas encore inscrit');
    t.vrai(/pas encore inscrit/.test(e(function () { C.offrirParrainage(d, p.id); })), 'séance pas encore offerte');
    C.ajouterPaiement(d, {date: '2026-09-30', montant: 20, mode: 'cheque', objet: 'adhesion', adherentId: 'a3'});
    t.egal(C.etatParrainage(d, p), 'attente', 'paiement d’avant le parrainage : ne compte pas');
    C.ajouterPaiement(d, {date: '2026-10-05', montant: 20, mode: 'cheque', objet: 'don', adherentId: 'a3'}); t.egal(C.etatParrainage(d, p), 'attente', 'un don ne compte pas');
    C.ajouterPaiement(d, {date: '2026-10-05', montant: 20, mode: 'cheque', objet: 'adhesion', adherentId: 'a3'}); t.egal(C.etatParrainage(d, p), 'acquis', 'adhésion payée : séance à offrir');
    var avant = C.soldeSeances(d, 'a1').solde; C.regler(d, 'parrainage.seances', 2);
    var k = C.offrirParrainage(d, p.id, '2026-10-06');
    t.egal([C.soldeSeances(d, 'a1').solde - avant, k.prix, k.offerte, C.etatParrainage(d, p), C.compta(d, '2026-2027').totalRecettes].join(), '2,0,true,offert,120', '2 séances ajoutées au parrain, sans recette (recettes : 60 + 3 × 20)');
    t.vrai(/déjà offerte/.test(e(function () { C.offrirParrainage(d, p.id); })), 'pas deux fois');
    t.egal(JSON.stringify(C.bilanParrainages(d)) + ' ' + C.parrainagesAdherent(d, 'a1').filleuls.length + ' ' + (C.parrainagesAdherent(d, 'a3').parrain.id === p.id), '{"total":1,"attente":0,"acquis":0,"offerts":1} 1 true', 'bilan et fiche');
    t.egal(C.retirerDesParrainages(d, 'a3') + ' ' + d.parrainages.length, '1 0', 'adhérent supprimé : parrainage retiré');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.25 : Chèques-Vacances, Coupons Sport, Pass’Sport (calculs à la main)', function (t) {
    if (!C.creerRemboursement) return t.vrai(false, 'module 1.25 absent');
    var d = base125(), e = function (fn) { try { fn(); return ''; } catch (x) { return x.message; } };
    t.egal([C.MODES.ancv, C.MODES.coupon, C.MODES.passsport].join(' | '), 'Chèques-Vacances (ANCV) | Coupons Sport (ANCV) | Pass’Sport', 'nouveaux moyens de paiement');
    var p1 = C.ajouterPaiement(d, {date: '2026-11-04', montant: 100, mode: 'ancv', objet: 'carte', adherentId: 'a2', nbCheques: 5});
    C.ajouterPaiement(d, {date: '2026-11-10', montant: 60, mode: 'coupon', objet: 'carte', adherentId: 'a3'});
    var ps = C.ajouterPaiement(d, {date: '2026-10-02', montant: 50, mode: 'passsport', objet: 'adhesion', adherentId: 'a1', ref: 'ab12-cd34'});
    t.egal(p1.nbCheques + ' ' + ps.code, '5 AB12-CD34', 'nombre de chèques et code gardés');
    t.vrai(/Code/.test(e(function () { C.ajouterPaiement(d, {montant: 50, mode: 'passsport', objet: 'adhesion', code: 'a b'}); })) && /chèques/.test(e(function () { C.ajouterPaiement(d, {montant: 50, mode: 'ancv', objet: 'carte', nbCheques: 2.5}); })), 'code et nombre de chèques vérifiés');
    t.egal(C.aRembourser(d, 'ancv').length + ' ' + C.aRembourser(d, 'passsport').length, '2 1', 'Coupons Sport rangés avec l’ANCV');
    /* commission 1 % de 160 € = 1,60 € → attendu 158,40 € */
    C.regler(d, 'ancv.commission', 1);
    var r = C.creerRemboursement(d, 'ancv', C.aRembourser(d, 'ancv').map(function (p) { return p.id; }), '2026-11-20');
    t.egal([r.montant, r.commission, r.attendu, r.paiementIds.length, C.aRembourser(d, 'ancv').length].join(), '160,1.6,158.4,2,0', 'demande ANCV : 160 € − 1,60 € = 158,40 €');
    t.vrai(/Aucun/.test(e(function () { C.creerRemboursement(d, 'ancv', [p1.id]); })), 'déjà demandé : pas deux fois');
    t.vrai(/avant la demande/.test(e(function () { C.noterRemboursement(d, r.id, '2026-11-01'); })), 'reçu avant la demande : refusé');
    t.vrai(/impossible/.test(e(function () { C.noterRemboursement(d, r.id, '2026-12-01', 500); })), 'montant reçu impossible');
    C.noterRemboursement(d, r.id, '2026-12-01', '158'); t.egal([r.statut, r.montantRecu, r.ecart].join(), 'rembourse,158,-0.4', 'reçu 158 € : écart de −0,40 €');
    var b = C.bilanRemboursements(d); t.egal(JSON.stringify(b), '{"ancv":{"aDemander":0,"montantADemander":0,"enAttente":0,"montantEnAttente":0},"passsport":{"aDemander":1,"montantADemander":50,"enAttente":0,"montantEnAttente":0}}', 'bilan');
    /* Pass'Sport payé le 2 octobre 2026 : à demander avant le 31 décembre 2026 (au 16 décembre : 15 jours → alerte) */
    var ech = function (j) { return C.echeances(d, j).filter(function (x) { return x.type === 'passsport'; })[0]; };
    t.egal([ech('2026-12-15').jours, ech('2026-12-15').alerte, ech('2026-12-16').alerte, ech('2027-01-02').niveau].join(), '16,false,true,bad', 'échéance Pass’Sport : alerte 15 jours avant, en retard après');
    C.creerRemboursement(d, 'passsport', [ps.id], '2026-12-16'); t.vrai(!ech('2026-12-20'), 'demandé : plus d’échéance');
    var d2 = base125(); C.regler(d2, 'ancv.delaiJours', 30); C.ajouterPaiement(d2, {date: '2026-11-04', montant: 20, mode: 'ancv', objet: 'carte'});
    var a2 = function (j) { return C.echeances(d2, j).filter(function (x) { return x.type === 'ancv'; })[0]; };
    t.egal(a2('2026-12-03').alerte + ' ' + a2('2026-12-04').alerte + ' ' + a2('2026-12-04').date, 'false true 2026-12-04', 'chèques ANCV gardés 30 jours : rappel le 4 décembre');
    t.vrai(/Type/.test(e(function () { C.creerRemboursement(d, 'cb', []); })), 'type inconnu');
    var s = C.nouvelleSubvention(d, {nom: 'Mairie', statut: 'envoye', envoye: '2026-10-01'});
    t.egal(C.echeances(d, '2026-11-30').filter(function (x) { return x.type === 'subvention'; })[0].jours + ' ' + C.familleEcheance('subvention'), '0 association', 'subvention sans réponse : relance 60 jours après');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.25 : plein air (météo à la main) et musique', function (t) {
    if (!C.previsionSeance) return t.vrai(false, 'module 1.25 absent');
    var m = {heures: ['2027-05-10T17:00', '2027-05-10T18:00', '2027-05-10T19:00', '2027-05-10T20:00', '2027-05-11T18:00'], pluie: [90, 10, 70, 20, 99], vent: [60, 5, 10, 50, 99], temp: [30, 18, 16, 14, -5]};
    /* cours 18 h 30 → 19 h 45 : heures 18 et 19 seulement */
    var p = C.previsionSeance(m, '2027-05-10', 18 * 60 + 30, 75);
    t.egal(JSON.stringify(p), '{"pluie":70,"vent":10,"tmin":16,"tmax":18,"heures":2}', 'prévision sur les heures du cours');
    t.egal(C.previsionSeance(m, '2027-05-10', 18 * 60, 60).heures + ' ' + C.previsionSeance(m, '2027-05-10', 18 * 60, 61).heures + ' ' + (C.previsionSeance(m, '2027-05-12', 600, 60) === null), '1 2 true', 'une heure pile = une heure ; jour sans prévision');
    var S = {pluie: 60, vent: 40, froid: 8, chaud: 32};
    t.egal(C.avisMeteo(p, S).niveau + ' ' + C.avisMeteo(p, S).raisons.join(), 'deplacer pluie probable (70 %)', 'pluie au-dessus du seuil');
    t.egal(['pluie', 'vent', 'tmin', 'tmax'].map(function (k) { var x = {pluie: 0, vent: 0, tmin: 20, tmax: 20}; x[k] = {pluie: 60, vent: 40, tmin: 8, tmax: 32}[k]; return C.avisMeteo(x, S).niveau; }).join(), 'deplacer,deplacer,deplacer,deplacer', 'seuils compris');
    t.egal([C.avisMeteo({pluie: 40, vent: 0, tmin: 20, tmax: 20}, S).niveau, C.avisMeteo({pluie: 39, vent: 29, tmin: 20, tmax: 20}, S).niveau, C.avisMeteo({pluie: 0, vent: 30, tmin: 20, tmax: 20}, S).niveau, C.avisMeteo(null, S).niveau].join(), 'surveiller,ok,surveiller,inconnu', 'à surveiller (20 % / 10 km/h sous le seuil)');
    var d = base125();
    t.vrai(C.positionValide(44.2, 5.5) && !C.positionValide(0, 0) && !C.positionValide('a', 2), 'position en France');
    C.reglerPleinAir(d, 'L2', {lat: 44.20612, lon: 5.53749, commune: 'Séderon', repliId: 'L1'});
    t.egal([d.lieux[1].lat, d.lieux[1].lon, d.lieux[1].repliId].join(), '44.2061,5.5375,L1', 'position arrondie, lieu de repli');
    ['L2', 'zz'].forEach(function (r) { var ok = false; try { C.reglerPleinAir(d, 'L2', {repliId: r}); } catch (e) { ok = true; } t.vrai(ok, 'repli impossible : ' + r); });
    /* jeudis du 13 au 26 mai 2027 au pré : 13 et 20 */
    var l = C.seancesPleinAir(d, '2027-05-13', '2027-05-26'); t.egal(l.map(function (x) { return x.date + ' ' + x.debut + ' ' + x.duree; }).join(), '2027-05-13 600 60,2027-05-20 600 60', 'séances en plein air');
    var s = C.deplacerEnSalle(d, 'c2', '2027-05-13', 'L1');
    t.egal([s.lieuId, /Déplacé en salle \(Salle\)/.test(s.note), C.seancesPleinAir(d, '2027-05-13', '2027-05-26').length, C.evenements(d, '2027-05-13', '2027-05-13').filter(function (e) { return e.ref.id === 'c2'; })[0].lieu].join(), 'L1,true,1,Salle', 'déplacé : n’est plus dehors, le calendrier montre la salle');
    C.deplacerEnSalle(d, 'c2', '2027-05-13', 'L1'); t.egal((s.note.match(/Déplacé/g) || []).length, 1, 'deux fois : une seule note');
    t.vrai(/aura lieu en salle : Salle, à la même heure \(pluie probable \(70 %\) annoncés\)/.test(C.messageMeteo(d, l[0], d.lieux[0], ['pluie probable (70 %)']).texte), 'message prêt');
    t.egal(['https://open.spotify.com/playlist/x', 'https://www.deezer.com/fr/playlist/1', 'https://youtu.be/x', 'https://music.apple.com/fr/x', 'https://soundcloud.com/x', 'https://exemple.fr/m'].map(function (u) { return C.lienMusiqueValide(u).service; }).join(), 'spotify,deezer,youtube,apple,soundcloud,autre', 'services de musique');
    t.vrai(!C.lienMusiqueValide('http://open.spotify.com/x').ok && !C.lienMusiqueValide('').ok, 'lien non sécurisé refusé');
    d.seancesTypes = [{id: 'ty', titre: 'Dos', musique: 'https://www.deezer.com/fr/playlist/1'}];
    var se = d.seances[0];
    t.egal(C.musiqueSeance(d, se), null, 'aucune musique');
    C.reglerMusique(d, 'cours', 'c1', 'https://open.spotify.com/playlist/x'); t.egal(C.musiqueSeance(d, se).source, 'cours', 'musique du cours');
    se.seanceType = 'ty'; t.egal(C.musiqueSeance(d, se).service, 'deezer', 'la séance type passe avant le cours');
    C.reglerMusique(d, 'seance', se.id, 'https://youtu.be/x'); t.egal(C.musiqueSeance(d, se).source, 'séance', 'la séance passe avant tout');
    C.reglerMusique(d, 'seance', se.id, ''); t.egal(C.musiqueSeance(d, se).service, 'deezer', 'musique de séance retirée');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.25 : soldes rapides pendant l’affichage = calcul direct (double calcul)', function (t) {
    var d = C.exemple('2026-12-11'), ids = d.adherents.map(function (a) { return a.id; });
    var direct = ids.map(function (id) { return JSON.stringify(C.soldeSeances(d, id)); });
    C.debutTour(); var tour = ids.map(function (id) { return JSON.stringify(C.soldeSeances(d, id)); });
    var sx = d.seances.filter(function (x) { return !x.annulee && x.presents.indexOf(ids[0]) < 0; })[0]; sx.presents.push(ids[0]); var pendant = JSON.stringify(C.soldeSeances(d, ids[0])); C.finTour();
    t.egal(tour.join(), direct.join(), 'mêmes soldes pour tous');
    t.egal(pendant, direct[0], 'pendant un même affichage, le calcul est fait une fois');
    t.vrai(JSON.stringify(C.soldeSeances(d, ids[0])) !== direct[0], 'après l’affichage : recalculé (rien de périmé)');
    C.debutTour(); C.debutTour(); C.finTour(); var x = JSON.stringify(C.soldeSeances(d, ids[0])); C.finTour();
    t.egal(x, JSON.stringify(C.soldeSeances(d, ids[0])), 'affichages imbriqués');
    C.finTour(); C.finTour(); t.egal(JSON.stringify(C.soldeSeances(d, ids[1])), direct[1], 'fin en trop sans effet');
  }, {groupe: 'B. Double calcul'});
  Q.cas('1.25 : anciennes données', function (t) {
    if (!C.lireLignesBudget) return t.vrai(false, 'module 1.25 absent');
    var m = C.migrer({version: 16, subventions: [{id: 's1', nom: 'Mairie', budget: {depenses: [{libelle: 'a', montant: 10}]}}, {id: 's2', nom: ''}, null], parrainages: [{id: 'p1', parrainId: 'a', filleulId: 'a'}, {id: 'p2', parrainId: 'a', filleulId: 'b'}], lettresInfo: [{id: 'l1', mois: '2027-01'}], remboursements: [{id: 'r1'}]});
    t.egal([m.subventions.length, m.subventions[0].id, m.parrainages.length, m.lettresInfo[0].envois.length, m.remboursements[0].paiementIds.length].join(), '1,s1,1,0,0', 'dossiers et parrainages abîmés retirés');
    var v = C.migrer({version: 16}); t.egal([v.subventions, v.lettresInfo, v.parrainages, v.remboursements].map(function (x) { return Array.isArray(x) && x.length; }).join(), '0,0,0,0', 'anciennes données : listes vides');
  }, {groupe: 'C. Cohérence', etat: true});

  Q.cas('1.25 : limites exactes (à la main)', function (t) {
    if (!C.nouvelleSubvention) return t.vrai(false, 'module 1.25 absent');
    var e = function (f) { try { f(); return ''; } catch (x) { return x.message; } };
    /* 300 dossiers au plus : le 300e passe, le 301e non */
    var d = base125(); d.subventions = []; for (var i = 0; i < 299; i++) d.subventions.push({id: 'z' + i});
    t.egal(e(function () { C.nouvelleSubvention(d, {nom: 'Mairie', financeur: 'commune'}, '2027-01-05'); }), '', '300e dossier accepté');
    t.vrai(/300/.test(e(function () { C.nouvelleSubvention(d, {nom: 'Mairie', financeur: 'commune'}, '2027-01-05'); })), '301e dossier refusé');
    /* La séance du jour même compte dans les chiffres */
    var c = base125(); c.seances = [{id: 'q1', coursId: 'c1', date: '2027-03-10', presents: ['a1'], essais: [], annulee: false}];
    t.egal(C.chiffresAssociation(c, '2026-2027', '2027-03-10').seances + ' ' + C.chiffresAssociation(c, '2026-2027', '2027-03-09').seances, '1 0', 'séance du jour comptée, pas celle du lendemain');
    /* Vacances qui commencent le dernier jour du mois : dans la lettre */
    var v = base125(); v.vacances = [{id: 'v9', nom: 'Hiver', debut: '2027-02-28', fin: '2027-03-15'}];
    var txtL = function (l) { return JSON.stringify(C.contenuLettreInfo(v, l)); };
    t.vrai(/Pas de cours/.test(txtL({mois: '2027-02', vacances: true, stages: false})), 'vacances du 28 février annoncées dans la lettre de février');
    t.vrai(!/Pas de cours/.test(txtL({mois: '2027-01', vacances: true, stages: false})), 'pas dans la lettre de janvier');
    /* Remboursement ANCV : jusqu'à 101 % accepté (100 € → 101 € oui, 101,02 € non) */
    var r = base125(); r.paiements.push({id: 'pa', date: '2027-01-05', montant: 100, mode: 'ancv', objet: 'carte', adherentId: 'a1'});
    var rb = C.creerRemboursement(r, 'ancv', ['pa'], '2027-01-10');
    t.vrai(/impossible/.test(e(function () { C.noterRemboursement(r, rb.id, '2027-02-01', '101,02'); })), '101,02 € refusé');
    t.egal(C.noterRemboursement(r, rb.id, '2027-02-01', '101').montantRecu, 101, '101 € accepté');
    /* France : bornes comprises */
    t.egal([C.positionValide(41, 5), C.positionValide(51.5, 10), C.positionValide(40.99, 5), C.positionValide(45, -5.5)].join(), 'true,true,false,true', 'position : bornes comprises');
    /* Visio de 110 min : 2 parties de 55 */
    t.egal(C.partiesVisio(110), [55, 55], '110 min → 55 + 55');
    /* Envoi par WhatsApp bien noté */
    var w = base124(); C.definirVisio(w, 'ind:i1', {lien: MEET}); C.noterEnvoiVisio(w, 'ind:i1', ['a1'], 'whatsapp', '2026-12-19');
    t.egal(w.visios['ind:i1'].envois[0].moyen, 'whatsapp', 'moyen WhatsApp gardé');
    /* 500 favorites au plus */
    var f = {fichesFavorites: []}; for (var k = 0; k < 499; k++) f.fichesFavorites.push('f' + k);
    t.egal(C.basculerFavori(f, 'neuve'), true, '500e favorite acceptée');
    t.vrai(/500/.test(e(function () { C.basculerFavori(f, 'encore'); })), '501e refusée');
    /* Recherche : mot au tout début du texte */
    t.egal(C.chercherTexte('Respiration lente', 'respiration').ok, true, 'mot en tête du texte trouvé');
    /* Coupe vidéo : 0,05 s de tolérance, pas plus */
    t.vrai(/dépasse/.test(e(function () { C.verifierCoupe(10, 0, 10.052); })), 'fin 10,052 s refusée');
    t.egal(e(function () { C.verifierCoupe(10, 0, 10.04); }), '', 'fin 10,04 s acceptée');
  }, {groupe: 'A. Valeurs de référence'});

  /* ================================================================
     1.26 : prestataires, factures, compta enrichie, voiture
     Barème : brochure fiscale 2026 (economie.gouv.fr, relevé le 14/12/2026), recopié à la main.
     ================================================================ */
  function base126() {
    var d = base125(); d.reglages = d.reglages || {};
    return d;
  }
  function err126(f) { try { f(); return ''; } catch (x) { return x.message; } }
  Q.cas('1.26 : barème kilométrique (valeurs officielles à la main)', function (t) {
    if (!C.indemniteKm) return t.vrai(false, 'module 1.26 absent');
    var ik = C.indemniteKm;
    t.egal(ik(3, 'thermique', 5000), 2645, '3 CV, 5 000 km : 5 000 × 0,529');
    t.egal(ik(3, 'thermique', 5001), 2645.32, '3 CV, 5 001 km : 5 001 × 0,316 + 1 065');
    t.egal(ik(4, 'thermique', 20000), 8130, '4 CV, 20 000 km : 20 000 × 0,340 + 1 330');
    t.egal(ik(4, 'thermique', 20001), 8140.41, '4 CV, 20 001 km : 20 001 × 0,407');
    t.egal(ik(5, 'thermique', 4000), 2544, '5 CV, 4 000 km : 4 000 × 0,636');
    t.egal(ik(5, 'thermique', 10000), 4965, '5 CV, 10 000 km : 10 000 × 0,357 + 1 395');
    t.egal(ik(6, 'thermique', 1000), 665, '6 CV, 1 000 km');
    t.egal(ik(7, 'thermique', 12000), 6243, '7 CV, 12 000 km : 12 000 × 0,394 + 1 515');
    t.egal(ik(9, 'thermique', 1000), 697, '9 CV compte comme 7 CV et plus');
    t.egal(ik(2, 'thermique', 1000), 529, '2 CV compte comme 3 CV et moins');
    t.egal(ik(6, 'electrique', 3000), 2394, 'électrique 6 CV, 3 000 km : 3 000 × 0,798');
    t.egal(ik(5, 'electrique', 10000), 5954, 'électrique 5 CV, 10 000 km : 10 000 × 0,428 + 1 674');
    t.egal(ik(5, 'electrique', 25000), 12800, 'électrique 5 CV, 25 000 km : 25 000 × 0,512');
    t.egal([ik(5, 'thermique', 0), ik(5, 'thermique', -3), ik(5, 'thermique', 'x')].join(), '0,0,0', 'distance nulle ou impossible : 0');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.26 : barème électrique = thermique + 20 % (double calcul)', function (t) {
    if (!C.BAREME_KM) return t.vrai(false, 'module 1.26 absent');
    var ok = 0, n = 0;
    [3, 4, 5, 6, 7].forEach(function (cv) { var th = C.BAREME_KM.thermique[cv], el = C.BAREME_KM.electrique[cv];
      [0, 1, 3].forEach(function (i) { n++; if (Math.abs(el[i] - Math.round(th[i] * 1.2 * 1000) / 1000) < 0.0006) ok++; });
      n++; if (Math.abs(el[2] - Math.round(th[2] * 1.2)) < 0.6) ok++; });
    t.egal(ok + '/' + n, '20/20', 'les 20 coefficients électriques = thermiques × 1,2');
    /* continuité du barème à 5 000 km (les deux formules donnent le même montant) */
    t.vrai([3, 4, 5, 6, 7].every(function (cv) { var b = C.BAREME_KM.thermique[cv]; return Math.abs(5000 * b[0] - (5000 * b[1] + b[2])) <= 2; }), 'barème continu à 5 000 km (à 2 € près : 6 CV 3 325 / 3 327)');
  }, {groupe: 'B. Double calcul'});
  Q.cas('1.26 : indemnités sur l’année civile (à la main et en deux fois)', function (t) {
    if (!C.calculIK) return t.vrai(false, 'module 1.26 absent');
    var d = base126(), v = C.nouveauVehicule(d, {nom: 'Clio', cv: 5, kmReleve: 40000, kmDate: '2027-01-01'});
    var a = C.ajouterTrajet(d, {vehiculeId: v.id, date: '2027-02-01', km: 2000, motif: 'Cumul'}), a2 = C.ajouterTrajet(d, {vehiculeId: v.id, date: '2027-02-02', km: 2000, motif: 'Cumul'}), a3 = C.ajouterTrajet(d, {vehiculeId: v.id, date: '2027-02-03', km: 900, motif: 'Cumul'}), b = C.ajouterTrajet(d, {vehiculeId: v.id, date: '2027-03-01', km: 200, motif: 'Suite'});
    var r1 = C.enregistrerIK(d, v.id, [a.id, a2.id, a3.id], '2027-02-28');
    t.egal(r1.depense.montant, 3116.4, '4 900 km : 4 900 × 0,636');
    var r2 = C.calculIK(d, v.id, [b.id]);
    t.egal([r2.km, r2.detail[0].deja, r2.montant].join(), '200,4900,99.3', '200 km après 4 900 : (5 100 × 0,357 + 1 395) − 3 116,40 = 99,30');
    t.egal(C.arrondi(r1.depense.montant + r2.montant), C.indemniteKm(5, 'thermique', 5100), 'deux fois = une fois sur 5 100 km');
    var c = C.ajouterTrajet(d, {vehiculeId: v.id, date: '2028-01-05', km: 100, motif: 'Nouvelle année'}), r3 = C.calculIK(d, v.id, [b.id, c.id]);
    t.egal(r3.detail.map(function (x) { return x.annee + ':' + x.montant; }).join(' '), '2027:99.3 2028:63.6', 'le compteur repart à zéro au 1er janvier');
    t.vrai(a.ikId === r1.depense.id && r1.depense.aPayer && /4 900|4900/.test(r1.depense.libelle), 'trajets marqués, dépense « à verser »');
    t.vrai(/déjà calculée/.test(err126(function () { C.supprimerTrajet(d, a.id); })), 'trajet indemnisé : suppression refusée');
    d.depenses = d.depenses.filter(function (x) { return x.id !== r1.depense.id; }); C.libererTrajetsIK(d);
    t.vrai(!a.ikId, 'dépense supprimée : le trajet redevient à indemniser');
    var w = C.nouveauVehicule(d, {nom: 'Kangoo de l’asso', cv: 6, proprietaire: 'asso'}), tw = C.ajouterTrajet(d, {vehiculeId: w.id, date: '2027-02-01', km: 10});
    t.vrai(/association/.test(err126(function () { C.enregistrerIK(d, w.id, [tw.id]); })), 'voiture de l’association : pas d’indemnités');
    t.vrai(/déjà noté/.test(err126(function () { C.ajouterTrajet(d, {vehiculeId: v.id, date: '2027-02-01', km: 3, ref: 'x1'}); C.ajouterTrajet(d, {vehiculeId: v.id, date: '2027-02-01', km: 3, ref: 'x1'}); })), 'même trajet deux fois : refusé');
    t.vrai(/impossible/.test(err126(function () { C.ajouterTrajet(d, {vehiculeId: v.id, date: '2027-02-01', km: 2001}); })) && /impossible/.test(err126(function () { C.ajouterTrajet(d, {vehiculeId: v.id, date: '2027-02-01', km: 0.05}); })), 'distance démesurée ou nulle refusée');
    t.egal(err126(function () { C.ajouterTrajet(d, {vehiculeId: v.id, date: '2027-02-02', km: 2000}); }), '', '2 000 km acceptés');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.26 : trajets proposés depuis le calendrier', function (t) {
    if (!C.trajetsAProposer) return t.vrai(false, 'module 1.26 absent');
    var d = base126(), v = C.nouveauVehicule(d, {nom: 'Clio', cv: 4});
    C.reglerKmLieu(d, 'L1', '12,5');
    d.seances = [{id: 'q1', coursId: 'c1', date: '2026-09-07', presents: [], essais: [], annulee: false}, {id: 'q2', coursId: 'c1', date: '2026-09-14', presents: [], essais: [], annulee: true}, {id: 'q3', coursId: 'c1', date: '2026-12-28', presents: [], essais: [], annulee: false}];
    d.cours = d.cours.filter(function (c) { return c.id === 'c1'; });
    d.individuels = [{id: 'i1', adherentId: 'a1', date: '2026-09-09', heure: '10:00', duree: 60, lieu: 'domicile', km: 7}, {id: 'i2', adherentId: 'a1', date: '2026-09-10', heure: '10:00', duree: 60, lieu: 'visio'}];
    var p = C.trajetsAProposer(d, v.id, '2026-09-01', '2026-09-30', '2026-12-14');
    var cours = p.filter(function (x) { return /^cours:/.test(x.ref); });
    t.vrai(cours.every(function (x) { return x.km === 25; }) && !cours.some(function (x) { return x.date === '2026-09-14'; }), 'cours : 12,5 km × 2 = 25 km, séance annulée oubliée');
    t.egal(p.filter(function (x) { return x.ref === 'ind:i1'; }).map(function (x) { return x.km; }), [14], 'accompagnement à domicile : 7 km × 2');
    t.vrai(!p.some(function (x) { return x.ref === 'ind:i2'; }), 'visio : pas de trajet');
    t.vrai(!C.trajetsAProposer(d, v.id, '2026-12-20', '2026-12-31', '2026-12-27').some(function (x) { return x.date > '2026-12-27'; }), 'rien dans le futur');
    var long = C.trajetsAProposer(d, v.id, '2026-09-01', '2027-01-08', '2027-01-08');
    t.vrai(long.some(function (x) { return x.date === '2026-12-28'; }) && long.some(function (x) { return x.date === '2026-09-07'; }), 'période de 4 mois : tout est vu (découpage en tranches)');
    var r = C.ajouterTrajetsProposes(d, v.id, p);
    t.egal(r.ajoutes + ' ' + C.trajetsAProposer(d, v.id, '2026-09-01', '2026-09-30', '2026-12-14').length, p.length + ' 0', 'trajets ajoutés : plus proposés');
    t.egal(C.trajetsAProposer(d, v.id, '2026-09-30', '2026-09-01', '2026-12-14'), [], 'période à l’envers : rien');
    C.reglerKmLieu(d, 'L1', ''); t.vrai(!C.parId(d.lieux, 'L1').kmAller, 'distance effacée');
    t.vrai(/impossible/.test(err126(function () { C.reglerKmLieu(d, 'L1', '1001'); })), 'distance démesurée refusée');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.26 : compteur, consommation, entretien et alertes (à la main)', function (t) {
    if (!C.kmActuel) return t.vrai(false, 'module 1.26 absent');
    var d = base126(), v = C.nouveauVehicule(d, {nom: 'Clio', cv: 4, kmReleve: 50000, kmDate: '2026-10-01', ct: '2027-01-13', assurance: '2027-01-14'});
    C.ajouterTrajet(d, {vehiculeId: v.id, date: '2026-09-30', km: 99}); C.ajouterTrajet(d, {vehiculeId: v.id, date: '2026-10-02', km: 40});
    t.egal(C.kmActuel(d, v.id), 50040, 'relevé 50 000 + 40 km après (pas ceux d’avant)');
    C.ajouterPlein(d, {vehiculeId: v.id, date: '2026-10-05', km: 50100, quantite: 40, montant: 70});
    C.ajouterPlein(d, {vehiculeId: v.id, date: '2026-10-20', km: 50600, quantite: 30, montant: 55});
    C.ajouterPlein(d, {vehiculeId: v.id, date: '2026-11-04', km: 51100, quantite: 32, montant: 60});
    var c = C.consommation(d, v.id);
    t.egal([c.km, c.quantite, c.parCent, c.coutKm].join(), '1000,62,6.2,0.115', '1 000 km : 62 L → 6,2 L/100, 115 € → 0,115 €/km');
    t.egal(C.kmActuel(d, v.id), 51100, 'dernier plein : nouveau compteur');
    t.vrai(C.consommation(d, 'zz') === null, 'pas de pleins : pas de consommation');
    t.egal(C.depenses ? 0 : (d.depenses || []).filter(function (x) { return x.vehiculeId === v.id; }).length, 0, 'voiture personnelle : les pleins ne sont pas des dépenses');
    var e = C.ajouterEntretien(d, {vehiculeId: v.id, date: '2026-11-05', type: 'vidange', km: 51100, montant: 90, prochainKm: 52100});
    t.egal(e.depenseId || '', '', 'entretien d’une voiture personnelle : pas de dépense');
    var al = function (auj, regl) { if (regl) d.reglages.voiture = regl; return C.alertesVehicules(d, auj).map(function (a) { return a.type; }).sort().join(); };
    t.egal(al('2026-12-14'), 'ct,entretien', 'ct dans 30 j : oui ; assurance dans 31 j : non ; vidange à 1 000 km : oui');
    d.trajets.push({id: 'tx', vehiculeId: v.id, date: '2026-12-01', km: 1}); t.egal(C.alertesVehicules(d, '2026-12-14').filter(function (a) { return a.type === 'entretien'; })[0].niveau, 'warn', 'reste 999 km : à prévoir');
    d.trajets.push({id: 'ty', vehiculeId: v.id, date: '2026-12-02', km: 1000}); t.egal(C.alertesVehicules(d, '2026-12-14').filter(function (a) { return a.type === 'entretien'; })[0].niveau, 'bad', 'dépassé de 1 km : en rouge');
    d.trajets = d.trajets.filter(function (x) { return x.id !== 'tx' && x.id !== 'ty'; });
    t.egal(al('2026-12-14', {alerteJours: 30, alerteKm: 999}), 'ct', 'seuil 999 km : reste 1 000 km, pas encore');
    t.egal(al('2026-12-13', {alerteJours: 30, alerteKm: 1000}), 'entretien', 'ct dans 31 j : pas encore');
    t.vrai(/plus grand/.test(err126(function () { C.ajouterEntretien(d, {vehiculeId: v.id, date: '2026-11-05', type: 'vidange', km: 51100, prochainKm: 51100}); })), 'prochain kilométrage ≤ compteur : refusé');
    t.vrai(/après/.test(err126(function () { C.ajouterEntretien(d, {vehiculeId: v.id, date: '2026-11-05', type: 'pneus', prochaineDate: '2026-11-05'}); })), 'prochaine date = date : refusée');
    C.ajouterEntretien(d, {vehiculeId: v.id, date: '2026-12-10', type: 'ct', prochaineDate: '2028-12-10'}); t.egal(v.ct, '2028-12-10', 'contrôle technique fait : nouvelle date');
    t.egal([C.suggestionProchain('vidange', '2027-01-31', 50000).date, C.suggestionProchain('vidange', '2027-01-31', 50000).km, C.suggestionProchain('ct', '2027-03-15', 0).date, C.suggestionProchain('pneus', '2027-03-15', 1).date].join(), '2028-01-31,65000,2029-03-15,', 'suggestions : vidange 1 an / 15 000 km, CT 2 ans, pneus rien');
    var w = C.nouveauVehicule(d, {nom: 'Kangoo', cv: 6, proprietaire: 'asso'});
    var e2 = C.ajouterEntretien(d, {vehiculeId: w.id, date: '2026-11-05', type: 'pneus', montant: 320}), p2 = C.ajouterPlein(d, {vehiculeId: w.id, date: '2026-11-06', montant: 80});
    var dep = d.depenses.filter(function (x) { return x.vehiculeId === w.id; });
    t.egal(dep.map(function (x) { return x.categorie + ':' + x.montant; }).sort().join(), 'deplacement:320,deplacement:80', 'voiture de l’association : entretien et plein en dépenses');
    C.supprimerEntretien(d, e2.id); C.supprimerPlein(d, p2.id);
    t.egal(d.depenses.filter(function (x) { return x.vehiculeId === w.id; }).length, 0, 'supprimés : dépenses retirées aussi');
    t.vrai(/CV/.test(err126(function () { C.nouveauVehicule(d, {nom: 'X'}); })) && /impossible/.test(err126(function () { C.nouveauVehicule(d, {nom: 'X', cv: 51}); })), 'puissance manquante ou démesurée refusée');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.26 : distance estimée (à vol d’oiseau × 1,3)', function (t) {
    if (!C.distanceEstimee) return t.vrai(false, 'module 1.26 absent');
    t.proche(C.distanceEstimee(48.8566, 2.3522, 45.764, 4.8357), 508.9, 0.15, 'Paris → Lyon : 391,5 km × 1,3');
    t.egal(C.distanceEstimee(44.2, 5.5, 44.2, 5.5), 0, 'même point : 0');
    t.vrai(C.distanceEstimee(44.2, null, 44, 5) === null && C.distanceEstimee('', 5, 44, 5) === null, 'position manquante : pas d’estimation');
    var d = base126(); C.reglerDomicile(d, {commune: 'Séderon', lat: 44.206, lon: 5.537});
    t.egal([d.trajetsConfig.commune, d.trajetsConfig.lat].join(), 'Séderon,44.206', 'point de départ gardé');
    t.vrai(/impossible/.test(err126(function () { C.reglerDomicile(d, {lat: 80, lon: 5}); })), 'position hors de France refusée');
  }, {groupe: 'B. Double calcul'});
  Q.cas('1.26 : factures et devis (numéros, totaux, états à la main)', function (t) {
    if (!C.nouvellePiece) return t.vrai(false, 'module 1.26 absent');
    var d = base126();
    var f1 = C.nouvellePiece(d, {type: 'facture', date: '2027-01-10', client: {nom: 'Mairie de Séderon', adresse: '1 place\n26560 Séderon', pro: true}, lignesTexte: 'Séance à l’EHPAD ; 4 ; 45\nDéplacement ; 2,5 ; 0,33', objet: 'autre'}, '2027-01-10');
    t.egal([f1.numero, C.totalPiece(f1), f1.echeance].join(), 'F2027-001,180.83,2027-02-09', '4 × 45 + 2,5 × 0,33 (0,825 → 0,83) = 180,83 ; échéance 30 jours');
    var f2 = C.nouvellePiece(d, {type: 'facture', date: '2027-03-01', client: {adherentId: 'a1'}, lignes: [{libelle: 'Accompagnement', quantite: 1, prix: 50}]}, '2027-03-01');
    var dv = C.nouvellePiece(d, {type: 'devis', date: '2027-03-02', client: {nom: 'CE Boulangerie'}, lignes: [{libelle: 'Atelier', quantite: 1, prix: 200}]}, '2027-03-02');
    var f3 = C.nouvellePiece(d, {type: 'facture', date: '2028-01-02', client: {nom: 'X'}, lignes: [{libelle: 'Cours', quantite: 1, prix: 10}]}, '2028-01-02');
    t.egal([f2.numero, dv.numero, f3.numero, f2.client.nom, f2.objet].join(), 'F2027-002,D2027-001,F2028-001,Anne Un,individuel', 'numéros par type et par année, client adhérent');
    t.egal(C.numeroSuivant({factures: [{numero: 'F2027-009'}, {numero: 'F2027-010'}, {numero: 'D2027-099'}]}, 'facture', '2027'), 'F2027-011', 'après 010 : 011');
    var e = function (f, a) { var x = C.etatFacture(d, f, a); return x.statut + (x.joursRetard ? '+' + x.joursRetard : ''); };
    t.egal([e(f1, '2027-02-09'), e(f1, '2027-02-10')].join(), 'attente,retard+1', 'le jour de l’échéance : pas encore en retard ; le lendemain : 1 jour');
    C.encaisserFacture(d, f1.id, {date: '2027-02-12', montant: '80,83', mode: 'cheque'});
    t.egal([e(f1, '2027-02-05'), C.etatFacture(d, f1, '2027-02-05').reste].join(), 'partielle,100', 'payée en partie : reste 100 €');
    t.vrai(/dépasse/.test(err126(function () { C.encaisserFacture(d, f1.id, {montant: '100,01'}); })), '1 centime de trop : refusé');
    var p = C.encaisserFacture(d, f1.id, {date: '2027-02-20', mode: 'virement'});
    t.egal([p.montant, p.objet, p.factureId === f1.id, e(f1, '2027-03-01')].join(), '100,autre,true,payee', 'reste encaissé par défaut, en recette « Autres », facture payée');
    t.vrai(/plus/.test(err126(function () { C.modifierPiece(d, f1.id, {note: 'x'}); })), 'facture payée : plus modifiable');
    t.vrai(/supprime pas/.test(err126(function () { C.supprimerPiece(d, f2.id); })), 'une facture ne se supprime pas');
    t.vrai(/en 2027/.test(err126(function () { C.modifierPiece(d, f2.id, {date: '2028-01-01'}); })), 'changer d’année : refusé (numéro)');
    C.noterEnvoiPiece(d, f2.id, 'mail', '2027-03-01'); t.vrai(C.factureVerrouillee(f2), 'envoyée : verrouillée');
    t.vrai(/pas en retard/.test(err126(function () { C.noterRelanceFacture(d, f2.id, '2027-03-31'); })), 'relance avant l’échéance : refusée');
    var niv = [1, 2, 3, 4].map(function (i) { var m = C.relanceFacture(d, f2, '2027-04-15'); C.noterRelanceFacture(d, f2.id, '2027-04-15'); return m.niveau; });
    t.egal(niv.join(), '1,2,3,3', 'relances : 1, 2, 3 puis toujours 3');
    t.vrai(/50 €/.test(C.relanceFacture(d, f2, '2027-04-15').texte) && /Dernière/.test(C.relanceFacture(d, f2, '2027-04-15').sujet), 'message : reste dû et dernière relance');
    var fa = C.devisVersFacture(d, dv.id, '2027-03-10');
    t.egal([dv.statut, dv.factureId === fa.id, fa.numero, C.totalPiece(fa), fa.devisId === dv.id].join(), 'accepte,true,F2027-003,200,true', 'devis accepté → facture F2027-003 de 200 €');
    t.vrai(/déjà/.test(err126(function () { C.devisVersFacture(d, dv.id); })), 'deux factures pour un devis : refusé');
    t.vrai(/encaissée/.test(err126(function () { C.annulerFacture(d, f1.id); })), 'facture encaissée : annulation refusée');
    C.annulerFacture(d, f3.id, 'erreur', '2028-01-03'); t.egal(e(f3, '2028-05-01'), 'annulee', 'annulée : jamais en retard');
    var b = C.bilanFactures(d, '2026-2027', '2027-04-15');
    t.egal([b.emises, b.total, b.paye, b.reste, b.retard, b.montantRetard].join(), '3,430.83,180.83,250,2,250', 'bilan : 3 factures, 430,83 €, reçu 180,83, reste 250, tout en retard (F2027-002 et F2027-003)');
    t.vrai(/montant/.test(err126(function () { C.nouvellePiece(d, {type: 'facture', client: {nom: 'X'}, lignesTexte: 'Cadeau ; 1 ; 0'}); })), 'facture à 0 € refusée');
    t.vrai(/Désignation/.test(err126(function () { C.nouvellePiece(d, {type: 'facture', client: {nom: 'X'}, lignes: [{libelle: '', prix: 5}]}); })), 'ligne sans désignation refusée');
    t.vrai(/impossible/.test(err126(function () { C.nouvellePiece(d, {type: 'facture', client: {nom: 'X'}, lignesTexte: 'A ; 10001 ; 1'}); })) && /impossible/.test(err126(function () { C.nouvellePiece(d, {type: 'facture', client: {nom: 'X'}, lignesTexte: 'A ; 1 ; 100001'}); })), 'quantité ou prix démesurés refusés');
    t.vrai(/avant/.test(err126(function () { C.nouvellePiece(d, {type: 'facture', date: '2027-05-02', echeance: '2027-05-01', client: {nom: 'X'}, lignesTexte: 'A ; 1 ; 1'}); })), 'échéance avant la date refusée');
    t.vrai(/qui/.test(err126(function () { C.nouvellePiece(d, {type: 'facture', client: {nom: ''}, lignesTexte: 'A ; 1 ; 1'}); })), 'client manquant refusé');
    t.egal(C.lireLignesPiece('Cours\nAtelier ; 30\n\nStage ; 2 ; 90').map(function (x) { return x.libelle + '/' + x.quantite + '/' + x.prix; }).join(' '), 'Cours/1/0 Atelier/1/30 Stage/2/90', 'lecture des lignes (1, 2 ou 3 parties)');
    t.egal(C.lireLignesPiece(C.texteLignesPiece(fa.lignes)), fa.lignes, 'lignes : aller-retour texte');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.26 : mentions obligatoires de la facture', function (t) {
    if (!C.contenuPiece) return t.vrai(false, 'module 1.26 absent');
    var d = base126(); d.asso.adresse = '2 rue du Moulin'; d.asso.cp = '26560'; d.asso.ville = 'Séderon'; d.asso.siret = '73282932000074';
    var f = C.nouvellePiece(d, {type: 'facture', date: '2027-01-10', client: {nom: 'Mairie', adresse: '1 place', pro: true}, lignesTexte: 'Cours ; 1 ; 40'}, '2027-01-10');
    var c = C.contenuPiece(d, f), m = c.mentions.join(' | ');
    t.vrai(/293 B/.test(m) && /40 €/.test(m) && /trois fois le taux/.test(m) && /09\/02\/2027/.test(m), 'TVA 293 B, pénalités et 40 € pour un client professionnel, échéance');
    t.vrai(c.emetteur.indexOf('SIRET 73282932000074') >= 0 && c.emetteur.indexOf('26560 Séderon') >= 0 && c.alertes.length === 0, 'association : SIRET et adresse ; aucune alerte');
    d.reglages.facture = {delaiJours: 0, mention: '261'};
    var g = C.nouvellePiece(d, {type: 'facture', date: '2027-01-11', client: {nom: 'Paul'}, lignesTexte: 'Cours ; 1 ; 40'}, '2027-01-11'), c2 = C.contenuPiece(d, g);
    t.vrai(/261-7-1°/.test(c2.mentions.join()) && !/40 €/.test(c2.mentions.join()) && g.echeance === '2027-01-11', 'particulier : pas de pénalités ; mention 261 ; paiement à réception');
    d.reglages.facture = {delaiJours: 30, mention: 'aucune'}; t.vrai(!/TVA/.test(C.contenuPiece(d, g).mentions.join()), 'aucune mention de TVA si choisi');
    d.asso.ville = ''; t.vrai(C.contenuPiece(d, g).alertes.length === 1, 'adresse de l’association manquante : alerte');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.26 : prestataires (SIRET, assurance, historique)', function (t) {
    if (!C.siretValide) return t.vrai(false, 'module 1.26 absent');
    t.egal(['73282932000074', '732 829 320 00074', '73282932000075', '7328293200007', '35600000049837', '35600000049838', ''].map(C.siretValide).join(), 'true,true,false,false,true,false,false', 'SIRET : clé de Luhn, La Poste, longueur');
    var d = base126();
    var p = C.nouveauPrestataire(d, {nom: 'Traiteur Bio', categorie: 'traiteur', tarif: '15', unite: 'repas', assuranceFin: '2027-01-13', siret: '732 829 320 00074'}, '2026-12-14');
    t.egal([p.siret, p.tarif, p.categorie, p.actif].join(), '73282932000074,15,traiteur,true', 'fiche propre (SIRET sans espaces)');
    t.vrai(/SIRET/.test(err126(function () { C.nouveauPrestataire(d, {nom: 'X', siret: '123'}); })) && /mail/.test(err126(function () { C.nouveauPrestataire(d, {nom: 'X', mail: 'pas-un-mail'}); })) && /Nom/.test(err126(function () { C.nouveauPrestataire(d, {nom: ' '}); })), 'SIRET faux, mail faux, nom vide : refusés');
    var al = function (a) { return C.alertesPrestataires(d, a).map(function (x) { return x.niveau + x.jours; }).join(); };
    t.egal([al('2026-12-13'), al('2026-12-14'), al('2027-01-13'), al('2027-01-14')].join(' '), ' bientot30 bientot0 expiree-1', 'assurance : 31 j rien, 30 j bientôt, le jour même bientôt, le lendemain terminée');
    C.ajouterDepense(d, {date: '2026-10-01', libelle: 'Repas stage', categorie: 'stage', montant: 300, prestataireId: p.id, stageId: 'st1'});
    C.ajouterDepense(d, {date: '2027-10-01', libelle: 'Repas', categorie: 'stage', montant: 120, prestataireId: p.id, aPayer: true, numeroFacture: 'T-9'});
    var h = C.historiquePrestataire(d, p.id);
    t.egal([h.total, h.aPayer, h.parSaison['2026-2027'], h.parSaison['2027-2028'], h.depenses[0].date, h.stages.map(function (s) { return s.id; }).join()].join(), '420,120,300,120,2027-10-01,st1', 'historique : total, à payer, par saison, le plus récent d’abord, stage');
    var x = C.ajouterIntervenantRepertoire(d, 'st1', p.id);
    t.egal([x.nom, x.honoraires, x.unite, x.prestataireId === p.id].join(), 'Traiteur Bio,15,forfait,true', 'ajouté au stage avec son tarif (repas → forfait)');
    t.vrai(/déjà/.test(err126(function () { C.ajouterIntervenantRepertoire(d, 'st1', p.id); })), 'deux fois dans le même stage : refusé');
    C.supprimerPrestataire(d, p.id);
    t.egal([d.depenses.filter(function (y) { return y.prestataireNom === 'Traiteur Bio' && !y.prestataireId; }).length, !!C.parId(d.stages, 'st1').orga.intervenants[0].prestataireId, C.compta(d, '2026-2027').parPrestataire[0].nom].join(), '2,false,Traiteur Bio', 'fiche supprimée : la compta garde le nom');
    var e = base126(); e.prestataires = []; for (var i = 0; i < 499; i++) e.prestataires.push({id: 'p' + i, nom: 'P'});
    t.egal(err126(function () { C.nouveauPrestataire(e, {nom: 'Dernier'}); }), '', '500e fiche acceptée'); t.vrai(/500/.test(err126(function () { C.nouveauPrestataire(e, {nom: 'Trop'}); })), '501e refusée');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.26 : dépenses à payer et compta par prestataire et voiture (double calcul)', function (t) {
    if (!C.depensesAPayer) return t.vrai(false, 'module 1.26 absent');
    var d = base126(), p = C.nouveauPrestataire(d, {nom: 'Gîte'}), q = C.nouveauPrestataire(d, {nom: 'Photo'}), v = C.nouveauVehicule(d, {nom: 'Clio', cv: 4});
    var a = C.ajouterDepense(d, {date: '2026-11-01', libelle: 'Gîte', montant: 400, prestataireId: p.id, aPayer: true});
    C.ajouterDepense(d, {date: '2026-11-02', libelle: 'Photos', montant: 90, prestataireId: q.id});
    C.ajouterDepense(d, {date: '2026-11-03', libelle: 'Gîte acompte', montant: 100, prestataireId: p.id, aPayer: true, echeance: '2026-11-10'});
    C.ajouterDepense(d, {date: '2026-11-04', libelle: 'Péage', montant: 12.4, vehiculeId: v.id});
    C.ajouterDepense(d, {date: '2026-11-05', libelle: 'Inconnu', montant: 5, prestataireId: 'zz', vehiculeId: 'zz'});
    t.egal([a.echeance, C.depensesAPayer(d).map(function (x) { return x.montant; }).join('+')].join(' '), '2026-12-01 100+400', 'échéance par défaut + 30 j ; à payer rangées par date');
    var c = C.compta(d, '2026-2027');
    t.egal(c.parPrestataire.map(function (x) { return x.nom + ':' + x.montant; }).join(' '), 'Gîte:500 Photo:90', 'par prestataire (le plus gros d’abord)');
    t.egal([c.parVehicule[0].montant, c.aPayer.n, c.aPayer.montant].join(), '12.4,2,500', 'par voiture ; à payer');
    var tot = c.parPrestataire.reduce(function (s, x) { return s + x.montant; }, 0) + c.parVehicule.reduce(function (s, x) { return s + x.montant; }, 0) + 5;
    t.egal(C.arrondi(tot), c.totalDepenses, 'double calcul : prestataires + voiture + reste = total des dépenses');
    C.payerDepense(d, a.id, '2026-11-20', 'cheque');
    t.egal([a.aPayer === undefined, a.payeLe, a.mode, C.compta(d, '2026-2027').aPayer.montant].join(), 'true,2026-11-20,cheque,100', 'payée : sortie des « à payer »');
    t.vrai(/déjà payée/.test(err126(function () { C.payerDepense(d, a.id); })), 'payer deux fois : refusé');
    C.modifierDepense(d, a.id, {montant: '410', aPayer: true, echeance: '2026-12-31', prestataireId: q.id, vehiculeId: ''});
    t.egal([a.montant, a.aPayer, a.echeance, a.prestataireId === q.id].join(), '410,true,2026-12-31,true', 'modifier : montant, à payer, autre prestataire');
    t.vrai(/impossible/.test(err126(function () { C.modifierDepense(d, a.id, {montant: '-1'}); })) && /impossible/.test(err126(function () { C.ajouterDepense(d, {montant: 1000001}); })), 'montants négatif ou démesuré refusés');
    var ech = C.echeances(d, '2026-12-28').filter(function (x) { return x.type === 'apayer'; });
    t.egal(ech.map(function (x) { return x.jours + (x.alerte ? '!' : ''); }).join(), '-48!,3!', 'échéances : en retard et dans 3 jours (alerte à 7 jours)');
    t.egal(C.familleEcheance('apayer') + C.familleEcheance('voiture'), 'associationassociation', 'rangées dans « association »');
  }, {groupe: 'B. Double calcul'});
  Q.cas('1.26 : anciennes données et données abîmées', function (t) {
    if (!C.nouvellePiece) return t.vrai(false, 'module 1.26 absent');
    var m = C.migrer({version: 16, vehicules: [{id: 'v1', nom: 'Clio', cv: 4}, {id: 'v2', nom: 'Sans CV'}, null], trajets: [{id: 't1', vehiculeId: 'v1', date: '2027-01-01', km: 10}, {id: 't2', vehiculeId: 'v2', date: '2027-01-01', km: 10}, {id: 't3', vehiculeId: 'v1', date: 'hier', km: 10}, {id: 't4', vehiculeId: 'v1', date: '2027-01-01', km: 5000}],
      prestataires: [{id: 'p1', nom: 'Gîte'}, {id: 'p2', nom: ''}, {id: 'p3', nom: 'X', siret: '1'}], factures: [{id: 'f1', type: 'facture', numero: 'F2027-001', date: '2027-01-01', client: {nom: 'A'}, lignes: []}, {id: 'f2', type: 'avoir', numero: 'A1', date: '2027-01-01', client: {}, lignes: []}]});
    t.egal([m.vehicules.length, m.trajets.map(function (x) { return x.id; }).join(), m.prestataires.length, m.factures.length, m.factures[0].relances.length, m.trajetsConfig.lat === null].join(), '1,t1,1,1,0,true', 'éléments abîmés retirés, le reste gardé');
    var v = C.migrer({version: 16}); t.egal(['prestataires', 'factures', 'vehicules', 'trajets', 'entretiens', 'pleins'].map(function (k) { return Array.isArray(v[k]) && v[k].length; }).join(), '0,0,0,0,0,0', 'anciennes données : listes vides');
  }, {groupe: 'C. Cohérence', etat: true});
  Q.cas('1.26 : Excel (barème, trajets, factures) et données personnelles', function (t) {
    if (!C.indemniteKm) return t.vrai(false, 'module 1.26 absent');
    var d = base126(), v = C.nouveauVehicule(d, {nom: 'Clio', cv: 4}); C.ajouterTrajet(d, {vehiculeId: v.id, date: '2027-01-01', km: 12.5, motif: 'Cours'});
    var x = C.tableauExcel(d, 'trajets', {}, '2027-01-02');
    t.egal([x.feuilles[0].lignes.length, x.feuilles[0].lignes[1][5], x.feuilles[1].lignes.length, x.feuilles[1].lignes[1][2]].join('|'), '2|12.5|12|d × 0.529', 'trajets + barème (10 lignes et la source)');
    t.vrai(C.EXCEL_PERSONNEL.prestataires && C.EXCEL_PERSONNEL.factures, 'répertoire et factures : données personnelles (envoi par mail seulement)');
    C.nouvellePiece(d, {type: 'facture', date: '2027-01-10', client: {nom: 'Mairie'}, lignesTexte: 'Cours ; 2 ; 40'}, '2027-01-10');
    t.egal(C.tableauExcel(d, 'factures', {}, '2027-01-10').feuilles[0].lignes[1].slice(1, 9).join('|'), 'F2027-001|2027-01-10|Mairie|Accompagnements|80|0|80|2027-02-09', 'ligne de facture');
  }, {groupe: 'C. Cohérence'});

  Q.cas('1.26 : limites exactes (à la main)', function (t) {
    if (!C.kmActuel) return t.vrai(false, 'module 1.26 absent');
    var d = base126(), v = C.nouveauVehicule(d, {nom: 'Clio', cv: 4, kmReleve: 50000, kmDate: '2027-01-10'});
    C.ajouterPlein(d, {vehiculeId: v.id, date: '2027-01-10', km: 50300, montant: 60});
    t.egal(C.kmActuel(d, v.id), 50300, 'relevé et plein le même jour : le plus grand compteur');
    C.ajouterEntretien(d, {vehiculeId: v.id, date: '2027-01-10', type: 'revision', prochaineDate: '2027-02-09'});
    t.egal([C.alertesVehicules(d, '2027-01-10').length, C.alertesVehicules(d, '2027-01-09').length].join(), '1,0', 'révision dans 30 jours pile : rappel ; 31 jours : pas encore');
    var f = C.nouvellePiece(d, {type: 'facture', date: '2027-01-10', client: {nom: 'X'}, lignesTexte: 'Cours ; 1 ; 40'}, '2027-01-10');
    t.vrai(/montant/.test(err126(function () { C.modifierPiece(d, f.id, {lignesTexte: 'Cours ; 1 ; 0'}); })), 'facture modifiée à 0 € : refusée');
    t.egal(err126(function () { C.modifierPiece(d, f.id, {lignesTexte: 'Cours ; 1 ; 0,01'}); }), '', '0,01 € accepté');
    var p = C.nouveauPrestataire(d, {nom: 'Claire'});
    d.stages.push({id: 'st9', titre: 'Automne', debut: '2026-10-10', fin: '2026-10-11', inscrits: []});
    C.ajouterDepense(d, {date: '2026-10-10', libelle: 'a', montant: 1, prestataireId: p.id, stageId: 'st9'}); C.ajouterDepense(d, {date: '2027-03-20', libelle: 'b', montant: 1, prestataireId: p.id, stageId: 'st1'});
    t.egal(C.historiquePrestataire(d, p.id).stages.map(function (x) { return x.id; }).join(), 'st1,st9', 'stages du plus récent au plus ancien');
    C.ajouterIntervenantRepertoire(d, 'st1', p.id);
    t.egal([C.retirerOrga(d, 'st1', 'intervenants', 'inconnu'), C.retirerOrga(d, 'st1', 'intervenants', C.parId(d.stages, 'st1').orga.intervenants[0].id)].join(), 'false,true', 'retirer un intervenant : faux si absent, vrai sinon');
    var e = base126(); e.cours[0].debut = ''; e.seances = [{id: 'z1', coursId: 'c1', date: '2026-09-07', presents: [], essais: [], annulee: false}];
    var ev = C.evenements(e, '2026-09-07', '2026-09-07').filter(function (x) { return x.type === 'cours' && x.ref.seanceId === 'z1'; })[0];
    t.egal(ev && ev.debut, 1080, 'cours sans heure : 18 h par défaut');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.27 : visite parlée (quand la proposer, durées, contenu)', function (t) {
    if (!C.decisionVisite) return t.vrai(false, 'module 1.27 absent');
    var dv = function (o) { return C.decisionVisite(o) || '-'; };
    t.egal([dv({}), dv({dejaVue: true}), dv({dejaVue: true, auDemarrage: true}), dv({dejaVue: true, version: '1.28.0', versionVue: '1.27.0'}), dv({dejaVue: true, version: '1.28.0', versionVue: '1.27.0', nouveautes: false}), dv({dejaVue: true, version: '1.27.0', versionVue: '1.27.0'}), dv({dejaVue: true, version: '1.27.0', versionVue: ''})].join(), 'visite,-,visite,nouveautes,-,-,-', 'premier démarrage : visite ; ensuite seulement si cochée ; nouveautés après une mise à jour');
    var x = new Array(101).join('a');
    t.egal([C.dureeEtapeVisite(x, 1), C.dureeEtapeVisite(x, 2), C.dureeEtapeVisite(x, 0.5), C.dureeEtapeVisite(x, 'x'), C.dureeEtapeVisite('Bonjour', 1), C.dureeEtapeVisite(new Array(47).join('a'), 1), C.dureeEtapeVisite(new Array(48).join('a'), 1)].join(), '6500,4063,10833,6500,3000,3000,3055', '100 caractères : 6,5 s ; vitesse bornée 0,6 à 1,6 ; 3 s au moins');
    t.egal(C.dureeChapitreVisite({etapes: [{texte: x}, {texte: 'ok'}]}, 1), 11, 'chapitre : 6,5 + 3 + 2 × 0,7 = 10,9 s → 11 s');
    var p = C.chapitreVisite('presentation');
    t.vrai(p && C.dureeChapitreVisite(p, 1) <= 80, 'la présentation dure environ une minute (' + (p && C.dureeChapitreVisite(p, 1)) + ' s)');
    var VUES = ['tableau', 'adherents', 'calendrier', 'planning', 'stages', 'paiements', 'association', 'communication', 'contacter', 'yoga', 'bibliotheque', 'sauvegarde', 'reglages', 'aide'], pb = [];
    C.VISITE_CHAPITRES.forEach(function (c) { if (!c.titre || !c.resume || c.etapes.length < 3) pb.push(c.id + ' incomplet'); c.etapes.forEach(function (e, k) { if (VUES.indexOf(e.vue) < 0) pb.push(c.id + ' ' + k + ' vue ' + e.vue); if (!e.texte || e.texte.length > 260) pb.push(c.id + ' ' + k + ' texte'); if (e.sous && e.sous[0] !== e.vue) pb.push(c.id + ' ' + k + ' onglet'); }); });
    t.egal(pb, [], 'chaque étape : une rubrique qui existe, un texte court, l’onglet de la bonne rubrique');
    t.egal(C.VISITE_CHAPITRES.map(function (c) { return c.id; }).join(), 'presentation,accueil,adherents,calendrier,argent,prevenir,yoga,sauvegarde,aide', '9 chapitres, la présentation d’abord');
    var j = [{version: '2.0.0', lignes: ['Première nouveauté : détails. Suite du texte.', 'Deuxième ! Et encore.', 'c', 'd', 'e', 'f', 'g sans être lu']}];
    var n = C.etapesNouveautes(j, '2.0.0');
    t.egal([n.length, n[1].texte, n[2].texte, /2\.0\.0/.test(n[0].texte)].join('|'), '7|Première nouveauté : détails.|Deuxième !|true', 'nouveautés : la première phrase de 6 lignes au plus, après une phrase d’annonce');
    t.egal(C.etapesNouveautes(j, '9.9.9'), [], 'version inconnue : rien');
    t.egal(C.etapesNouveautes([{version: '1', lignes: [new Array(300).join('mot ')]}], '1')[1].texte.length <= 218, true, 'ligne trop longue coupée');
    t.egal([C.reglages({}).visite.auDemarrage, C.reglages({}).visite.son, C.reglages({}).visite.vitesse].join(), 'false,true,1', 'par défaut : seulement au premier démarrage, avec la voix, vitesse normale');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.28 : le mot de Noël (dates, texte, une fois par hiver)', function (t) {
    if (!C.hiverFetes) return t.vrai(false, 'module 1.28 absent');
    t.egal(['2026-11-30', '2026-12-01', '2026-12-25', '2026-12-31', '2027-01-01', '2027-01-06', '2027-01-07', '2027-06-01', 'x'].map(C.hiverFetes).join(','), ',2026,2026,2026,2026,2026,,,', 'du 1er décembre au 6 janvier inclus');
    var d = C.migrer({version: 16, asso: {responsable: 'Sarah Paquet'}});
    t.egal([C.motFetesActif(d, '2026-12-14', ''), C.motFetesActif(d, '2026-12-14', '2026'), C.motFetesActif(d, '2027-12-02', '2026'), C.motFetesActif(d, '2027-01-07', '')].join('|'), '2026||2027|', 'une fois par hiver, de nouveau l’hiver suivant, rien hors période');
    d.reglages = {visite: {motFetes: false}}; t.egal(C.motFetesActif(d, '2026-12-14', ''), '', 'réglage décoché : pas de mot');
    var e = C.migrer({version: 16, asso: {responsable: 'Sarah Paquet'}}), ch = C.chapitreMotFetes(e), tx = ch.etapes.map(function (x) { return x.texte; }).join(' ');
    t.vrai(ch.etapes.length === 5 && /^Bonjour Sarah !/.test(tx) && /joyeux Noël/.test(tx) && /meilleurs vœux/.test(tx) && /nouvelle année/.test(tx) && !/\{prenom\}/.test(tx + ch.titre) && ch.titre === 'Un petit mot pour toi, Sarah', 'texte validé par Didier : Noël, vœux, prénom de Sarah');
    e.reglages = {bienvenue: {prenom: 'Sarah P.'}}; t.egal(C.prenomVisite(e), 'Sarah P.', 'prénom de la bienvenue s’il est réglé');
    t.egal(C.prenomVisite({}), 'Sarah', 'sans rien : Sarah');
    t.vrai(C.dureeChapitreVisite(ch, 1) <= 45, 'le mot dure moins de 45 s (' + C.dureeChapitreVisite(ch, 1) + ' s)');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.28 : voix plus naturelle (phrases, pauses, choix de la voix)', function (t) {
    if (!C.phrasesVoix) return t.vrai(false, 'module 1.28 absent');
    var p = C.phrasesVoix('Bonjour Sarah ! Prends une grande inspiration… et expire doucement. Un cadeau : un carnet');
    t.egal(p.map(function (x) { return x.texte + '/' + x.pause; }).join(' | '), 'Bonjour Sarah !/450 | Prends une grande inspiration…/900 | et expire doucement./450 | Un cadeau,/350 | un carnet/200', 'découpe en phrases ; respiration plus longue après « … »');
    t.egal(C.phrasesVoix('   '), [], 'texte vide : rien');
    var W = [{name: 'Microsoft Hortense - French (France)', lang: 'fr-FR'}, {name: 'Microsoft Paul - French (France)', lang: 'fr-FR'}, {name: 'Microsoft Julie - French (France)', lang: 'fr-FR'}, {name: 'Microsoft Zira - English', lang: 'en-US'}];
    t.egal(C.meilleureVoix(W).name, 'Microsoft Julie - French (France)', 'Windows 10 : Julie (la plus naturelle des voix installées)');
    t.egal(C.meilleureVoix(W.concat([{name: 'Microsoft Denise Online (Natural) - French (France)', lang: 'fr-FR'}])).name, 'Microsoft Denise Online (Natural) - French (France)', 'une voix « naturelle » passe devant');
    t.egal(C.meilleureVoix(W, 'Microsoft Paul - French (France)').name, 'Microsoft Paul - French (France)', 'la voix choisie par Sarah passe devant');
    t.egal(C.meilleureVoix(W, 'Voix disparue').name, 'Microsoft Julie - French (France)', 'voix choisie absente : la meilleure');
    t.egal(C.meilleureVoix([{name: 'Grandma (Français (France))', lang: 'fr-FR'}, {name: 'Thomas', lang: 'fr_FR'}, {name: 'Amélie', lang: 'fr-CA'}]).name, 'Thomas', 'Mac : Thomas, pas les voix fantaisie');
    t.vrai(C.meilleureVoix([{name: 'Zira', lang: 'en-US'}]) === null && C.scoreVoix({name: 'Zira', lang: 'en-US'}) === -1, 'pas de voix française : aucune');
    t.egal([C.scoreVoix({name: 'Google français', lang: 'fr-FR'}), C.scoreVoix({name: 'Amélie', lang: 'fr-CA'}), C.scoreVoix({name: 'Hortense', lang: 'fr-FR'})].join(), '50,49,40', 'scores : Google 40 + 10, Amélie 45 + 4, Hortense 30 + 10');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.29 : « Suivant » entre les parties et durées annoncées (à la main)', function (t) {
    if (!C.chapitreSuivantVisite) return t.vrai(false, 'module 1.29 absent');
    t.egal(['mot', 'presentation', 'accueil', 'sauvegarde', 'aide', 'nouveautes', 'inconnu'].map(function (x) { return C.chapitreSuivantVisite(x) || '-'; }).join(), 'presentation,accueil,adherents,aide,-,-,-', 'mot de Noël → présentation → chapitres dans l’ordre ; rien après le dernier');
    t.egal(C.dureeAnnonceeVisite({etapes: [{texte: 'Bonjour Sarah !'}]}, 1), 3, '15 caractères / 13,3 + respiration 0,45 s + 1 s d’écran = 2,58 → 3 s');
    t.egal(C.dureeAnnonceeVisite({etapes: [{texte: new Array(134).join('a')}]}, 1), 11, '133 caractères sans point : 10 s + 0,2 + 1 = 11,2 → 11 s');
    t.egal(C.dureeAnnonceeVisite({etapes: [{texte: new Array(134).join('a')}]}, 2), 7, 'vitesse bornée à 1,6 : 133 / 21,28 = 6,25 + 0,2 + 1 = 7,45 → 7 s');
    t.egal([0, 7, 22, 54, 55, 75, 89, 151].map(C.texteDureeVisite).join(' | '), '5 s | 5 s | 20 s | 55 s | 1 min | 1 min 30 | 1 min 30 | 2 min 30', 'durée écrite : par 5 s sous la minute, par 30 s au-delà');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.30 : rubriques affichées et « Passer » dans la visite', function (t) {
    if (!C.masquerRubrique) return t.vrai(false, 'module 1.30 absent');
    var e = function (f) { try { f(); return ''; } catch (x) { return x.message; } };
    var d = C.migrer({version: 16});
    t.egal(C.rubriquesMasquees(d), [], 'au départ : tout est affiché');
    C.masquerRubrique(d, 'stats', true); C.masquerRubrique(d, 'flyers', true); C.masquerRubrique(d, 'stats', true);
    t.egal(C.rubriquesMasquees(d).join(), 'stats,flyers', 'cacher deux rubriques (pas de doublon)');
    C.masquerRubrique(d, 'stats', false); t.egal(C.rubriquesMasquees(d).join(), 'flyers', 'recocher : de nouveau affichée');
    t.vrai(/toujours/.test(e(function () { C.masquerRubrique(d, 'reglages', true); })) && /toujours/.test(e(function () { C.masquerRubrique(d, 'tableau', true); })), 'Accueil et Réglages ne se cachent pas');
    t.vrai(/inconnue/.test(e(function () { C.masquerRubrique(d, '<script>', true); })), 'nom de rubrique impossible refusé');
    d.reglages.rubriques = {masquees: 'stats, aide, x, stats,<b>,flyers'}; t.egal(C.rubriquesMasquees(d).join(), 'stats,flyers', 'réglage abîmé : on garde seulement ce qui est valable');
    C.toutAfficher(d); t.egal(C.rubriquesMasquees(d), [], 'tout réafficher');
    C.masquerRubrique(d, 'yoga', true);
    t.egal([C.rubriqueSimpleVisible(d, 'yoga'), C.rubriqueSimpleVisible(d, 'accueil')].join(), 'true,true', 'mode simple : « Le yoga » reste tant qu’une de ses parties est affichée');
    C.masquerRubrique(d, 'bibliotheque', true); t.egal(C.rubriqueSimpleVisible(d, 'yoga'), false, 'toutes ses parties cachées : la grande rubrique disparaît');
    var y = C.chapitreVisite('yoga');
    t.egal([C.etapesVisibles(d, y).length, C.chapitreSuivantVisible(d, 'prevenir'), C.chapitreSuivantVisible(d, 'sauvegarde'), C.chapitreSuivantVisible(d, 'aide')].join(), '0,sauvegarde,aide,', 'visite : le chapitre du yoga caché est sauté');
    C.masquerRubrique(d, 'planning', true);
    t.egal(C.etapesVisibles(d, C.chapitreVisite('calendrier')).map(function (x) { return x.vue; }).join(), 'calendrier,stages', 'les étapes d’une rubrique cachée ne sont pas lues');
    t.egal(C.chapitreSuivantVisible(C.migrer({version: 16}), 'mot'), 'presentation', 'rien de caché : la suite normale');
  }, {groupe: 'A. Valeurs de référence'});

  Q.cas('1.31 : la page « Les versions »', function (t) {
    if (!C.listeVersions) return t.vrai(false, 'module 1.31 absent');
    var J = (typeof window !== 'undefined' && window.QUALITE_JOURNAL) || [];
    var l = C.listeVersions(J);
    t.vrai(l.length === J.length && l.length >= 34, 'une ligne par version du journal (' + l.length + ')');
    t.egal([l[l.length - 1].version, l[l.length - 1].titre].join(' '), '1.0.0 Première version', 'la plus ancienne en bas');
    var sans = J.filter(function (e) { return !C.RESUME_VERSIONS[e.version]; }).map(function (e) { return e.version; });
    t.egal(sans, [], 'chaque version a son résumé court');
    t.vrai(Object.keys(C.RESUME_VERSIONS).every(function (k) { var r = C.RESUME_VERSIONS[k]; return r[0] && r[0].length <= 40 && r[1] && r[1].length <= 190; }), 'résumés courts : titre ≤ 40 caractères, une ligne ≤ 190');
    var x = C.listeVersions([{version: '9.1.0', date: '2030-01-02', lignes: ['Nouvelle rubrique « Essai » : des choses. Et encore.']}, {version: '9.0.1', lignes: []}]);
    t.egal([x[0].titre, x[0].resume, x[0].majeure, x[1].majeure, x[1].titre].join('|'), 'Nouvelle rubrique « Essai »||true|false|Version 9.0.1', 'version sans résumé : début de la première ligne ; petite version repérée');
    t.egal(C.listeVersions(null), [], 'pas de journal : liste vide');
  }, {groupe: 'C. Cohérence'});

  Q.cas('1.33 : guide « icône sur le Bureau » et résumé de version', function (t) {
    var g = (C.GUIDES || []).filter(function (x) { return x.id === 'icone-bureau'; })[0];
    t.vrai(!!g && g.etapes.length === 3 && g.aller.vue === 'reglages', 'guide présent, 3 étapes, mène aux Réglages');
    t.vrai(!!(C.RESUME_VERSIONS && C.RESUME_VERSIONS['1.33.0']), 'résumé de la version 1.33.0 pour la page « Les versions »');
  }, {groupe: 'C. Cohérence'});
  /* ---------- 1.32 : jeu d'essai commun (valeurs calculées à la main) ---------- */
  function d132() {
    var d = C.vide(); d.asso.nom = 'Asso Test'; d.asso.adresse = '1 rue Haute'; d.asso.cp = '04200'; d.asso.ville = 'Sisteron'; d.asso.tel = '06 11 22 33 44'; d.asso.mail = 'asso@exemple.fr'; d.asso.responsable = 'Sarah P.'; d.asso.sousTitre = ''; d.asso.rna = 'W041000000';
    d.asso.tarifs = {unite: 15, carte5: 60, carte10: 100, adhesion: 20, indivAdulte: 40, indivReduit: 25, kmTarif: 0.4, kmGratuits: 10};
    [['a1', 'Anne', 'Martin'], ['a2', 'Anne', 'Morel'], ['a3', 'Bob', 'Durand'], ['a4', 'Chloé', 'Petit']].forEach(function (x) { d.adherents.push({id: x[0], prenom: x[1], nom: x[2], statut: 'actif', tel: '', mail: x[0] + '@exemple.fr'}); });
    d.cours.push({id: 'c1', nom: 'Hatha', lieuId: '', jour: 2, debut: '10:00', duree: 75, capacite: 12, actif: true});
    ['2026-12-01', '2026-12-08'].forEach(function (j, i) { d.seances.push({id: 's' + (i + 1), coursId: 'c1', date: j, annulee: false, motif: '', presents: [], essais: [], note: '', reserves: i ? [] : ['a3'], attente: [], desistements: []}); });
    return C.migrer(d) || d;
  }
  Q.cas('1.32 : en-tête des imprimés (coordonnées réglées, sinon celles de l’association)', function (t) {
    if (!C.coordonneesImprimes) return t.vrai(false, 'module 1.32 absent');
    var d = d132(), k = C.coordonneesImprimes(d);
    t.egal([k.nom, k.ligne2, k.adresse, k.contact, k.complet].join('|'), 'Asso Test|Sarah P.|1 rue Haute, 04200 Sisteron|Tél. 06 11 22 33 44 · asso@exemple.fr|true', 'cases vides : fiche de l’association');
    C.regler(d, 'documents.enteteTel', '07 00 00 00 01'); C.regler(d, 'documents.enteteMail', ' sarah@exemple.fr '); C.regler(d, 'documents.enteteLigne2', 'Sarah Paquet — Hatha yoga');
    k = C.coordonneesImprimes(d);
    t.egal([k.ligne2, k.contact].join('|'), 'Sarah Paquet — Hatha yoga|Tél. 07 00 00 00 01 · sarah@exemple.fr', 'réglages de l’en-tête prioritaires (espaces retirés)');
    C.regler(d, 'documents.enteteTel', ''); t.egal(C.coordonneesImprimes(d).tel, '06 11 22 33 44', 'case vidée : retour au numéro de l’association');
    var refus = 0; [['documents.enteteMail', 'sarah@'], ['documents.enteteTel', '12'], ['documents.enteteTel', '06 12 ab 56 78'], ['documents.enteteCp', '4200'], ['documents.enteteSite', 'pas un site']].forEach(function (x) { try { C.regler(d, x[0], x[1]); } catch (e) { refus++; } });
    t.egal(refus, 5, 'e-mail, téléphone, code postal et site impossibles refusés');
    t.egal(C.regler(d, 'documents.enteteSite', 'https://yoga-therapie-04.fr/'), 'https://yoga-therapie-04.fr/', 'site accepté'); t.egal(C.coordonneesImprimes(d).site, 'yoga-therapie-04.fr', 'site affiché sans https ni barre finale');
    C.regler(d, 'documents.enteteActif', false); t.egal(C.coordonneesImprimes(d).actif, false, 'en-tête désactivable');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.32 : facture — l’émetteur suit l’en-tête, numéros légaux gardés', function (t) {
    if (!C.coordonneesImprimes || !C.nouvellePiece) return t.vrai(false, 'modules absents');
    var d = d132(); d.asso.adresse = ''; d.asso.ville = '';
    var f = C.nouvellePiece(d, {type: 'facture', date: '2026-12-10', client: {nom: 'Mairie', adresse: '1 place', pro: true}, lignesTexte: 'Séance ; 2 ; 45'}, '2026-12-10');
    t.vrai(C.contenuPiece(d, f).alertes.some(function (a) { return /Adresse de l’association manquante/.test(a); }), 'sans adresse nulle part : alerte gardée');
    C.regler(d, 'documents.enteteAdresse', '12 chemin des Oliviers'); C.regler(d, 'documents.enteteVille', 'Noyers-sur-Jabron'); C.regler(d, 'documents.enteteCp', '04200');
    var c = C.contenuPiece(d, f);
    t.egal(c.emetteur.join(' / '), 'Asso Test / Sarah P. / 12 chemin des Oliviers / 04200 Noyers-sur-Jabron / Tél. 06 11 22 33 44 / asso@exemple.fr / Association loi 1901 / RNA W041000000', 'émetteur : en-tête puis mentions légales');
    t.vrai(!c.alertes.some(function (a) { return /Adresse de l’association/.test(a); }), 'adresse de l’en-tête : plus d’alerte');
    t.egal(c.total, 90, 'total inchangé (2 × 45)');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.32 : cartes d’adhérent (code anonyme, carte perdue, scan)', function (t) {
    if (!C.codeCarte) return t.vrai(false, 'module 1.32 absent');
    var d = d132(), c1 = C.codeCarte(d, 'a1');
    t.vrai(C.codeCarteValide(c1) && !/[IO01]/.test(c1), 'code de 8 caractères sans I, O, 0, 1');
    t.egal(C.codeCarte(d, 'a1'), c1, 'même code au deuxième appel');
    t.egal([C.lireCodeCarte(' ucvs-c:abcd-efgh '), C.lireCodeCarte('ABCDEFG1'), C.lireCodeCarte('ABCDEFGO'), C.lireCodeCarte(''), C.lireCodeCarte('ABCDEFGHJ')].join('|'), 'ABCDEFGH||||', 'lecture tolérante (minuscules, tiret) ; caractères interdits et longueur refusés');
    t.egal(C.texteQRCarte('ABCDEFGH'), 'UCVS-C:ABCDEFGH', 'texte du QR : préfixe + code, rien d’autre');
    var info = C.contenuCarteAdherent(d, 'a1', '2026-12-01'); t.egal([info.nom, info.saison, info.version, info.qr === 'UCVS-C:' + c1].join('|'), 'Anne Martin|2026–2027|1|true', 'contenu imprimé');
    t.vrai(JSON.stringify(info).indexOf('a1@exemple.fr') < 0, 'pas d’e-mail sur la carte');
    var c2 = C.codeCarte(d, 'a1', true);
    t.vrai(c2 !== c1 && d.cartesPerdues.indexOf(c1) >= 0, 'carte perdue : nouveau code, l’ancien noté');
    t.egal(C.adherentParCarte(d, c1), null, 'ancienne carte inconnue'); t.egal(C.adherentParCarte(d, c2).id, 'a1', 'nouvelle carte reconnue'); t.egal(C.parId(d.adherents, 'a1').carteVersion, 2, 'carte n° 2');
    t.vrai(/perdue/.test(C.scannerCarte(d, c1, {date: '2026-12-01', heure: '10:00'}).message), 'scan de l’ancienne : « carte déclarée perdue »');
    t.egal(C.scannerCarte(d, 'bonjour', {date: '2026-12-01', heure: '10:00'}).ok, false, 'texte quelconque refusé');
    var codes = {}; for (var i = 0; i < 40; i++) { d.adherents.push({id: 'z' + i, prenom: 'Z', nom: String(i), statut: 'actif'}); codes[C.codeCarte(d, 'z' + i)] = 1; } t.egal(Object.keys(codes).length, 40, '40 cartes : 40 codes différents');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.32 : séance en cours et scan à l’arrivée (bornes à la main)', function (t) {
    if (!C.seanceEnCours) return t.vrai(false, 'module 1.32 absent');
    var d = d132();
    /* cours de 10 h, 75 min : de 9 h 15 (45 min avant) à 11 h 15 (fin) */
    t.egal(['09:14', '09:15', '10:40', '11:15', '11:16'].map(function (h) { var s = C.seanceEnCours(d, '2026-12-01', h); return s ? s.id : '-'; }).join(' '), '- s1 s1 s1 -', 'fenêtre du cours en cours');
    t.egal(C.seanceEnCours(d, '2026-12-02', '10:00'), null, 'pas de cours ce jour-là');
    C.enregistrerAdhesion(d, 'a1', {date: '2026-09-05', mode: 'especes'}); C.vendreCarte(d, 'a1', 'carte10', {date: '2026-09-05', mode: 'especes'}); C.enregistrerAdhesion(d, 'a2', {date: '2026-09-05', mode: 'especes'});
    var r1 = C.scannerCarte(d, C.texteQRCarte(C.codeCarte(d, 'a1')), {date: '2026-12-01', heure: '10:05'});
    t.egal([r1.ok, r1.niveau, r1.solde, r1.message].join('|'), 'true|ok|9|Anne Martin : présent(e) — Hatha', 'carte 10 séances : présente, il en reste 9');
    var r1b = C.scannerCarte(d, C.codeCarte(d, 'a1'), {date: '2026-12-01', heure: '10:06'});
    t.egal([r1b.deja, r1b.solde, C.parId(d.seances, 's1').presents.length].join('|'), 'true|9|1', 'deuxième passage : déjà pointée, rien compté deux fois');
    var r2 = C.scannerCarte(d, C.codeCarte(d, 'a2'), {date: '2026-12-01', heure: '10:05'});
    t.egal([r2.niveau, r2.avertissements.join(' ; ')].join('|'), 'warn|carte de séances vide (-1)', 'sans carte : présente mais alerte (-1)');
    var r4 = C.scannerCarte(d, C.codeCarte(d, 'a4'), {date: '2026-12-01', heure: '10:05'});
    t.egal(r4.avertissements.join(' ; '), 'adhésion 2026–2027 non payée ; carte de séances vide (-1)', 'ni adhésion ni carte : deux alertes');
    var r0 = C.scannerCarte(d, C.codeCarte(d, 'a3'), {date: '2026-12-01', heure: '14:00'});
    t.egal([r0.ok, r0.niveau].join('|'), 'false|warn', 'hors des heures de cours : on demande la séance');
    t.egal(C.scannerCarte(d, C.codeCarte(d, 'a3'), {date: '2026-12-01', heure: '14:00', seanceId: 's2'}).seance.id, 's2', 'séance choisie à la main');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.32 : appel sur l’iPhone — paquet, retour, sans doublon', function (t) {
    if (!C.paquetAppel) return t.vrai(false, 'module 1.32 absent');
    var d = d132();
    var n = C.nomsCourts(d.adherents.concat([{id: 'a5', prenom: 'Li', nom: 'Wu'}]));
    t.egal([n.a1, n.a2, n.a3, n.a5].join('|'), 'Anne Ma.|Anne Mo.|Bob Du.|Li Wu', 'homonymes départagés : prénom + début du nom');
    var p = C.paquetAppel(d, {debut: '2026-12-01', jours: 7, maintenant: '2026-11-30T20:00'});
    t.egal([p.s.length, p.fin, p.g.length, p.g.map(function (g) { return g[0]; }).join(',')].join('|'), '1|2026-12-07|4|Anne Ma.,Anne Mo.,Bob Du.,Chloé Pe.', '7 jours : la séance du 8 n’y est pas');
    t.egal(JSON.stringify(p.s[0].slice(1)), '["Hatha","2026-12-01","10:00",[],[2]]', 'séance : nom, date, heure, présents, réservés (rang de Bob)');
    t.vrai(JSON.stringify(p).indexOf('Martin') < 0 && JSON.stringify(p).indexOf('@') < 0, 'ni nom de famille complet ni e-mail dans le paquet');
    t.egal(C.paquetAppel(d, {debut: '2026-12-01', jours: 8}).s.length, 2, '8 jours : les deux séances');
    var e = 0; try { C.paquetAppel(d, {debut: '2027-03-01', jours: 3}); } catch (x) { e++; } t.egal(e, 1, 'aucune séance : message clair');
    var r = C.appliquerRetourAppel(d, {v: 1, p: p.id, r: [['s1', [0, 1], ['Zoé Nouvelle'], []]]}, {maintenant: '2026-12-01T12:00'});
    t.egal([r.pointes, r.deja, r.seances, r.libres.length, r.libres[0].nom, C.parId(d.seances, 's1').presents.join(',')].join('|'), '2|0|1|1|Zoé Nouvelle|a1,a2', 'retour : 2 présences, 1 personne hors liste');
    var r2 = C.appliquerRetourAppel(d, {v: 1, p: p.id, r: [['s1', [0, 1], [], []]]});
    t.egal([r2.pointes, r2.deja, r2.dejaImporte, C.parId(d.seances, 's1').presents.length].join('|'), '0|2|true|2', 'même appel reçu deux fois : rien compté deux fois');
    var r3 = C.appliquerRetourAppel(d, {v: 1, p: p.id, r: [['s1', [1], [], [0, 1]], ['s2', [3], [], []], ['inconnue', [0], [], []]]}, {retirer: true});
    t.egal([r3.retires, r3.inconnus, C.parId(d.seances, 's1').presents.join(',')].join('|'), '1|2|a2', 'décochée sur l’iPhone : retirée ; séance hors envoi ignorée');
    var e2 = 0; try { C.appliquerRetourAppel(d, {v: 1, p: 'autre', r: []}); } catch (x) { e2++; } try { C.appliquerRetourAppel(d, {v: 2, r: []}); } catch (x) { e2++; } t.egal(e2, 2, 'envoi inconnu ou autre format refusé');
  }, {groupe: 'C. Cohérence'});
  Q.cas('1.32 : QR codes découpés puis recomposés dans le désordre', function (t) {
    if (!C.decouperQR) return t.vrai(false, 'module 1.32 absent');
    var txt = ''; for (var i = 0; i < 2001; i++) txt += String.fromCharCode(65 + i % 26);
    var m = C.decouperQR(txt, 900, 'ab|c');
    t.egal(m.map(function (x) { return x.length; }).join(','), '914,914,215', '2 001 caractères en 900 : 900 + 900 + 201, plus 14 caractères d’en-tête chacun');
    t.egal(m[0].slice(0, 14), 'UCVS1|1/3|abc|', 'en-tête : version, rang/total, identifiant sans « | »');
    var r = C.recomposerQR(m.slice().reverse()); t.vrai(r.complet && r.texte === txt, 'recomposé dans le désordre');
    var r2 = C.recomposerQR([m[0], m[2]]); t.egal([r2.complet, r2.manque.join(',')].join('|'), 'false|2', 'morceau manquant signalé');
    var e = 0; try { C.decouperQR(txt + txt + txt + txt + txt + txt, 200); } catch (x) { e++; } t.egal(e, 1, 'plus de 12 QR : refusé');
    if (typeof window !== 'undefined' && window.AppelCommun) { var col = AppelCommun.collecteur(); m.slice().reverse().forEach(function (x) { col.ajouter(x); }); t.vrai(col.complet() && col.texte() === txt, 'même format que la page de l’iPhone'); }
  }, {groupe: 'B. Double calcul'});
  Q.cas('1.32 : campagne de réinscription (dates et relances à la main)', function (t) {
    if (!C.campagneReinscription) return t.vrai(false, 'module 1.32 absent');
    var d = d132();
    ['a1', 'a2', 'a3'].forEach(function (id) { C.enregistrerAdhesion(d, id, {date: '2026-09-05', mode: 'especes'}); });
    C.enregistrerAdhesion(d, 'a3', {saison: '2027-2028', date: '2027-06-18', mode: 'cheque'});
    var c = C.campagneReinscription(d, '2027-06-10');
    t.egal([c.saison, c.suivante, c.debut, c.ouverte, c.compte.total, c.compte.aRelancer].join('|'), '2026-2027|2027-2028|2027-06-15|false|3|0', 'avant le 15 juin : campagne pas encore ouverte');
    c = C.campagneReinscription(d, '2027-06-20');
    t.egal([c.compte.reinscrits, c.compte.relancer, c.compte.aRelancer, c.taux].join('|'), '1|2|2|33', 'Bob réinscrit ; 2 à relancer ; 1 sur 3 = 33 %');
    t.egal(C.noterRelanceReinscription(d, ['a1', 'a2', 'a3'], '2027-06-20', 'mail', '2027-06-20'), 2, 'relance notée pour 2 (pas pour le réinscrit)');
    var l = function (dt) { return C.campagneReinscription(d, dt).lignes.filter(function (x) { return x.id === 'a1'; })[0]; };
    t.egal([l('2027-06-29').aRelancer, l('2027-06-30').aRelancer, l('2027-06-29').prochaine].join('|'), 'false|true|2027-06-30', 'deuxième relance 10 jours après (le 30 juin)');
    C.noterRelanceReinscription(d, ['a1'], '2027-06-30', 'mail', '2027-06-30'); C.noterRelanceReinscription(d, ['a1'], '2027-07-10', 'mail', '2027-07-10');
    t.egal(C.noterRelanceReinscription(d, ['a1'], '2027-07-20', 'mail', '2027-07-20'), 0, 'pas de quatrième relance');
    t.egal([l('2027-07-25').relances, l('2027-07-25').aRelancer, l('2027-07-25').prochaine].join('|'), '3|false|', 'trois relances : plus rien de proposé');
    var e = 0; try { C.marquerReinscription(d, 'a2', 'parti', 'malade', '2027-06-20'); } catch (x) { e++; } t.egal(e, 1, 'motif hors liste refusé (rien sur la santé)');
    C.marquerReinscription(d, 'a2', 'parti', 'tarif', '2027-06-20');
    var b = C.bilanReinscription(d, '2027-06-20');
    t.egal([b.membres, b.reinscrits, b.enAttente, b.partis, b.taux, JSON.stringify(b.motifs)].join('|'), '3|1|1|1|33|[{"motif":"Tarif","nombre":1}]', 'bilan d’AG');
    t.vrai(JSON.stringify(b).indexOf('Morel') < 0 && JSON.stringify(b).indexOf('Anne') < 0, 'bilan sans aucun nom');
    C.marquerReinscription(d, 'a2', 'relancer', '', '2027-06-20'); t.egal(C.campagneReinscription(d, '2027-06-20').compte.partis, 0, 'remise à relancer');
    C.marquerReinscription(d, 'a2', 'stop', '', '2027-06-20'); t.egal(l('2027-06-20') && C.campagneReinscription(d, '2027-06-30').lignes.filter(function (x) { return x.id === 'a2'; })[0].aRelancer, false, '« ne plus relancer » respecté');
    t.egal(C.tauxReinscription(d, '2025-2026'), null, 'saison sans adhérent : pas de taux');
    t.egal(C.tauxReinscription(d, '2026-2027'), 33, 'taux d’une saison (1 sur 3)');
    var m = C.messageReinscription(d, 2, '2027-06-20');
    t.egal(m.sujet, 'Petit rappel : réinscription pour la saison 2027–2028', 'sujet de la 2e relance');
    t.vrai(/\{prénom\}/.test(m.texte) && /adhésion 20 €/.test(m.texte) && /mardi 10:00 — Hatha/.test(m.texte), 'message : {prénom}, tarifs et planning');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.32 : budget prévisionnel, suivi et trésorerie (calcul à la main)', function (t) {
    if (!C.tresoreriePrevue) return t.vrai(false, 'module 1.32 absent');
    var d = d132(), sa = '2026-2027';
    ['a1', 'a2', 'a3'].forEach(function (id) { C.enregistrerAdhesion(d, id, {date: '2026-09-05', mode: 'especes'}); });   /* sept. : + 60 */
    C.vendreCarte(d, 'a1', 'carte10', {date: '2026-10-02', mode: 'cheque'}); C.vendreCarte(d, 'a2', 'carte5', {date: '2026-10-02', mode: 'cheque'});   /* oct. : + 160 */
    C.ajouterDepense(d, {date: '2026-09-10', libelle: 'Salle', montant: 123, categorie: 'salle'}); C.ajouterDepense(d, {date: '2026-10-03', libelle: 'Assurance', montant: 145, categorie: 'assurance'});
    C.ajouterDepense(d, {date: '2026-10-10', libelle: 'Salle trimestre', montant: 200, categorie: 'salle', aPayer: true, echeance: '2026-12-20'});
    t.egal(C.suiviBudget(d, sa, '2026-10-15'), null, 'pas de budget : rien');
    var e = 0; [{recettes: {adhesion: -5}}, {recettes: {adhesion: 'abc'}}, {depenses: {salle: 2e6}}].forEach(function (b) { try { C.enregistrerBudget(d, sa, b); } catch (x) { e++; } }); t.egal(e, 3, 'montant négatif, illisible ou démesuré refusé');
    t.egal(C.enregistrerBudget(d, sa, {recettes: {adhesion: '1 200,50'}}).recettes.adhesion, 1200.5, 'saisie « 1 200,50 » comprise');
    C.enregistrerBudget(d, sa, {recettes: {adhesion: 600, carte: 1200}, depenses: {salle: 600}, soldeDebut: 1000, seuil: 900});
    var s = C.suiviBudget(d, sa, '2026-10-15'), lr = function (l, k) { return l.filter(function (x) { return x.cle === k; })[0]; };
    t.egal([s.totalPrevuRecettes, s.totalPrevuDepenses, s.resultatPrevu, s.totalRealiseRecettes, s.totalRealiseDepenses, s.resultatRealise].join('|'), '1800|600|1200|220|468|-248', 'totaux prévus et réalisés (la facture à payer compte dans la saison)');
    t.egal([lr(s.recettes, 'adhesion').pct, lr(s.recettes, 'carte').pct, lr(s.depenses, 'salle').realise, lr(s.depenses, 'salle').pct, lr(s.depenses, 'assurance').pct].join('|'), '10|13|323|54|', 'pourcentages (60/600, 160/1200, 323/600) ; poste non prévu : pas de %');
    t.egal([s.parMois[0].prevuCumule, s.parMois[11].prevuCumule, s.parMois[0].realiseCumule, s.parMois[1].realiseCumule, s.parMois[2].realiseCumule].join('|'), '100|1200|-63|-248|', 'cumuls : prévu 100 €/mois, réel −63 puis −248, futur vide');
    var tr = C.tresoreriePrevue(d, sa, '2026-10-15');
    t.egal(tr.mois.map(function (m) { return m.solde; }).join(' '), '937 952 1096.8 1041.6 1186.4 1331.2 1476 1620.8 1765.6 1910.4 2055.2 2200', 'trésorerie : réel puis prévu (facture de 200 € en décembre)');
    t.egal([tr.soldeActuel, tr.soldeFin, tr.aPayer, tr.alerte].join('|'), '952|2200|200|', 'solde actuel, fin de saison = 1000 + 1800 − 600, pas d’alerte');
    C.enregistrerBudget(d, sa, {recettes: {adhesion: 600, carte: 1200}, depenses: {salle: 600}, soldeDebut: 1000, seuil: 1050});
    t.egal(JSON.stringify(C.tresoreriePrevue(d, sa, '2026-10-15').alerte), '{"mois":"2026-12","solde":1041.6,"seuil":1050}', 'seuil à 1 050 € : alerte en décembre');
    t.vrai(C.echeances(d, '2026-10-15').some(function (x) { return x.cle === 'treso-2026-12'; }), 'alerte reprise dans les échéances');
    C.payerDepense(d, d.depenses[2].id, '2026-10-14', 'virement');
    t.egal(C.tresoreriePrevue(d, sa, '2026-10-15').mois[1].solde, 752, 'facture payée le 14 octobre : sortie en octobre (952 − 200)');
    var p = C.propositionBudget(d, '2027-2028');
    t.egal([p.origine, p.recettes.adhesion, p.recettes.carte, p.depenses.salle, p.depenses.assurance].join('|'), 'saison 2026–2027|60|160|320|150', 'proposition : saison passée arrondie à 10 €');
    var p2 = C.propositionBudget(d132(), '2026-2027'); t.egal([p2.origine, p2.recettes.adhesion, p2.recettes.carte].join('|'), 'estimation|80|400', 'sans historique : 4 actifs × tarifs');
  }, {groupe: 'A. Valeurs de référence'});
  Q.cas('1.32 : simulation « Si je fais ce stage » (double calcul)', function (t) {
    if (!C.simulationStage) return t.vrai(false, 'module 1.32 absent');
    var r = C.simulationStage({prix: 80, participants: 10, salle: 300, intervenant: 200, parPersonne: 20});
    t.egal([r.recette, r.cout, r.resultat, r.equilibre, r.margeParPersonne].join('|'), '800|700|100|9|60', '10 × 80 − (500 + 10 × 20) ; équilibre 500 / 60 → 9');
    var b = 0; for (var n = 0; n <= 30; n++) { var x = C.simulationStage({prix: 45, participants: n, salle: 180, autresFixes: 20, parPersonne: 12}); if (x.resultat >= 0) { b = n; break; } }
    t.egal(C.simulationStage({prix: 45, participants: 1, salle: 180, autresFixes: 20, parPersonne: 12}).equilibre, b, 'équilibre = premier nombre de participants sans perte (recherche pas à pas)');
    t.egal(C.simulationStage({prix: 60, participants: 5, salle: 300, parPersonne: 60}).equilibre, null, 'prix ≤ frais par personne : jamais à l’équilibre');
    t.egal(C.simulationStage({prix: 50, participants: 4, salle: 200}).equilibre, 4, 'équilibre pile (4 × 50 = 200)');
    var e = 0; [{prix: -1}, {prix: 'abc'}, {participants: 1e9}, {salle: Infinity}].forEach(function (o) { try { C.simulationStage(o); } catch (x) { e++; } }); t.egal(e, 4, 'valeurs impossibles refusées');
  }, {groupe: 'B. Double calcul'});
  Q.cas('1.32 : limites — séances, saisons et migration', function (t) {
    if (!C.moisDeSaison) return t.vrai(false, 'module 1.32 absent');
    t.egal(C.moisDeSaison('2026-2027').join(','), '2026-09,2026-10,2026-11,2026-12,2027-01,2027-02,2027-03,2027-04,2027-05,2027-06,2027-07,2027-08', 'douze mois de septembre à août');
    t.egal(C.saisonSuivante('2026-2027'), '2027-2028', 'saison suivante');
    var d = d132(); d.appelsTel = 'x'; d.reinscription = []; d.budgets = null; d.adherents[0].carteCode = 'abc';
    C.migrer(d);
    t.egal([Array.isArray(d.appelsTel), typeof d.reinscription, typeof d.budgets, d.adherents[0].carteCode === undefined].join('|'), 'true|object|object|true', 'données abîmées réparées à l’ouverture');
    var d2 = d132(); C.regler(d2, 'reinscription.debut', '05-01'); t.egal(C.campagneReinscription(d2, '2027-05-01').ouverte, true, 'début réglable (1er mai, jour compris)');
    var e = 0; ['13-01', '6-15', '06-32', ''].forEach(function (v) { try { C.regler(d2, 'reinscription.debut', v); } catch (x) { e++; } }); t.egal(e, 4, 'date de début impossible refusée');
    e = 0; [2, 61].forEach(function (v) { try { C.regler(d2, 'reinscription.delaiRelance', v); } catch (x) { e++; } }); t.egal(e, 2, 'délai entre relances : 3 à 60 jours');
    t.egal(C.paquetAppel(d132(), {debut: '2026-12-01', jours: 99}).fin, '2026-12-14', 'au plus 14 jours emportés');
  }, {groupe: 'C. Cohérence'});

  /* ================================================================
     D. CAS RÉELS
     ================================================================ */
  (window.CDS_CAS_REELS || []).forEach(function (r) {
    Q.cas('Cas réel : ' + r.nom, function (t) { t.proche(r.faire(C), r.attendu, r.tolerance || 0, r.nom); }, {groupe: 'D. Cas réels'});
  });

  /* ================================================================
     Garde-fous pendant l'utilisation
     ================================================================ */
  function surveiller(nom, controle) {
    var f = C[nom]; if (typeof f !== 'function' || f.__qualite) return;
    var g = function () { var r = f.apply(this, arguments); try { controle(r, arguments); } catch (e) { /* jamais bloquant */ } return r; };
    g.__qualite = true; C[nom] = g;
  }
  surveiller('compta', function (r) {
    if (Math.abs(r.resultat - (r.totalRecettes - r.totalDepenses)) > 0.005) Q.alerte('Comptabilité incohérente : résultat ≠ recettes − dépenses.');
    Q.borne(r.totalRecettes, {min: 0, max: 1e6, libelle: 'Recettes de la saison', unite: '€'});
  });
  surveiller('prixIndividuel', function (p) { Q.borne(p, {min: 0, max: 2000, libelle: 'Prix d’un accompagnement', unite: '€'}); });
  surveiller('budgetStage', function (b) { if (!isFinite(b.depenses) || !isFinite(b.benefice)) Q.alerte('Budget de stage impossible à calculer.'); });
})();
