/*
 * Un chemin vers Soi — branchement du socle (didail84/socle 3.1)
 * ------------------------------------------------------------------
 * Données suivies (sauvegarde, historique, Ctrl+Z, mode démo) : clés « carnetdesoi.* ».
 * Recherche Ctrl+K : adhérents, cours, stages, écrans, commandes.
 * Alertes du jour : celles du cœur métier (adhésions, cartes, chèques, stages, échéances).
 * Assistant (Ctrl+I) : connaît les chiffres de la saison ; règles hors ligne pour les questions courantes.
 */
(function () {
  'use strict';
  var S = window.Socle, U = window.CarnetUI;
  window.CDS_VERSION = (window.QUALITE_JOURNAL && window.QUALITE_JOURNAL[0] && window.QUALITE_JOURNAL[0].version) || '1.0.0';
  if (!S || !U) return;
  var D = function () { return U.donnees(); };

  S.init({
    logiciel: 'Un chemin vers Soi', dossier: 'Le Carnet de Soi', anciensNoms: ['Le Carnet de Soi'], version: window.CDS_VERSION, suite: 'famille', couleur: '#4A7C6F',
    prefixe: 'carnetdesoi.', depot: 'didail84/carnet-de-soi',
    entete: (D().asso.nom || 'Un chemin vers Soi') + (D().asso.sousTitre ? ' — ' + D().asso.sousTitre : ''),
    recharger: function () { try { U.recharger(); } catch (e) { location.reload(); } },
    demo: {noms: ['nom', 'prenom', 'urgencenom', 'responsable'], villes: ['adresse', 'ville', 'cp'], prix: []}
  });
  /* Une seule utilisatrice : le profil par défaut porte son nom */
  try {
    var pr = S.stock.lire('profils', null);
    if (!pr || (pr.length === 1 && pr[0].id === 'didier')) { S.stock.ecrire('profil-actif', 'sarah'); S.stock.ecrire('profils', [{id: 'sarah', nom: D().asso.responsable ? D().asso.responsable.split(' ')[0] : 'Sarah', role: 'admin', couleur: '#4A7C6F', avatar: '🧘'}]); }
  } catch (e) { /* profils indisponibles */ }

  /* Les astuces du jour du socle parlent surtout de chantier : coupées par défaut (réactivables dans Réglages) */
  try { if (S.stock.lire('astuces', null) === null) S.stock.ecrire('astuces', false); } catch (e) { /* rien */ }

  S.ui.installer({barre: true});

  /* ---------- Recherche universelle ---------- */
  S.recherche.source('Adhérents', function () {
    return D().adherents.map(function (a) {
      return {titre: CDS.nomComplet(a), sous: [a.ville, a.tel, a.statut === 'essai' ? 'à l’essai' : a.statut === 'ancien' ? 'ancien' : ''].filter(Boolean).join(' · '), type: 'adherent', id: a.id, mots: (a.mail || '') + ' ' + (a.tel || ''),
        ouvrir: function () { U.aller('adherents', true); U.ouvrirAdherent(a.id); }};
    });
  });
  S.recherche.source('Stages et ateliers', function () {
    return D().stages.map(function (s) { return {titre: s.titre, sous: CDS.dateFR(s.debut) + ' · ' + (s.lieu || ''), ouvrir: function () { U.aller('stages', true); U.ouvrirStage(s.id); }}; });
  });
  S.recherche.source('Cours', function () {
    return D().cours.map(function (c) { var l = CDS.parId(D().lieux, c.lieuId); return {titre: c.nom + ' — ' + CDS.JOURS[c.jour] + ' ' + c.debut, sous: l ? l.nom : '', ouvrir: function () { U.etat.sous.planning = 'cours'; U.aller('planning'); }}; });
  });
  var ECRANS = {accueil: 'Accueil', yoga: 'Le yoga', orga: 'Organiser un stage', enligne: 'Paiement en ligne', therapie: 'Suivi en yoga thérapie', assistant: 'Mon assistant', gsheet: 'Inscriptions Google Sheet', contacter: 'Contacter', echeances: 'Échéances', lettres: 'Lettres aux mairies', calendrier: 'Mon calendrier', formations: 'Formations', tableau: 'Tableau de bord', adherents: 'Adhérents', planning: 'Planning et présences', paiements: 'Cartes et paiements', individuels: 'Accompagnements', stages: 'Stages et ateliers', association: 'Association et compta', communication: 'Communication', bibliotheque: 'Bibliothèque de séances', stats: 'Statistiques', sauvegarde: 'Sauvegarde', reglages: 'Réglages', aide: 'Aide'};
  S.recherche.source('Écrans', function () { return Object.keys(ECRANS).map(function (k) { return {titre: ECRANS[k], sous: 'Aller à l’écran', mots: k, ouvrir: function () { U.aller(k); }}; }); });
  S.recherche.commande('Nouvel adhérent', function () { U.nouveau(); }, 'Ctrl+N');
  S.recherche.commande('Chèques à déposer', function () { U.etat.sous.paiements = 'cheques'; U.aller('paiements'); });
  S.recherche.commande('Enregistrer cet écran dans un fichier', function () { U.exporterVue(); });
  S.recherche.commande('Imprimer', function () { if (window.CarnetV15) CarnetV15.imprimer(); }, 'Ctrl+P');
  S.recherche.commande('Numériser un document (scanner, photo)', function () { if (window.CarnetV15) CarnetV15.numeriser(); });
  S.recherche.commande('Mettre le planning dans mon agenda', function () { if (window.CarnetV15) CarnetV15.exportICS(); });
  S.recherche.commande('Mes disponibilités (cours particuliers)', function () { if (U.actions['v17-dispos']) U.actions['v17-dispos']({dataset: {}}); });
  S.recherche.commande('Synchroniser avec Google Agenda ou Outlook', function () { if (window.CarnetV17) CarnetV17.synchroniser({montrer: true}); });
  S.recherche.commande('Nouvelle formation', function () { U.aller('formations'); if (window.CarnetV16) CarnetV16.ouvrirAssistant('formation'); });
  S.recherche.commande('Copier sur une clé USB', function () { U.etat.sous.reglages = 'sauvegarde'; U.aller('reglages'); });
  (window.CarnetV15 && CarnetV15.SPEC || []).forEach(function (s) { S.recherche.commande('Réglage : ' + s[2], function () { CarnetV15._recherche = s[2]; U.aller('reglages'); }); });

  /* ---------- Alertes du jour ---------- */
  S.alertes.source(function () {
    return CDS.alertes(D(), CDS.dateISO(new Date())).map(function (a) {
      return {texte: a.texte, niveau: a.niveau, ouvrir: function () { if (a.adherentId) { U.aller('adherents', true); U.ouvrirAdherent(a.adherentId); } else U.aller('tableau'); }};
    });
  });
  setTimeout(function () {
    var a = S.alertes.du_jour().filter(function (x) { return x.niveau === 'warn' || x.niveau === 'bad'; });
    if (a.length) S.notifications.ajouter(a.length + ' point(s) à voir aujourd’hui : ' + a[0].texte + (a.length > 1 ? '…' : ''), 'warn');
  }, 4000);

  /* ---------- Assistant ---------- */
  function majContexte() {
    try {
      var d = D(), sa = CDS.saison(), c = CDS.compta(d, sa);
      S.ia.contexte({type: 'association de yoga « Un chemin vers Soi »', nom: d.asso.nom, donnees: {saison: sa, adherents_a_jour: d.adherents.filter(function (a) { return CDS.adhesionAJour(d, a.id, sa); }).length, cours_par_semaine: d.cours.filter(function (x) { return x.actif !== false; }).length, recettes: c.totalRecettes, depenses: c.totalDepenses, tarifs: d.asso.tarifs}});
    } catch (e) { /* rien */ }
  }
  majContexte(); setInterval(majContexte, 10000);
  S.ia.regle(function (q) {
    var d = D(), sa = CDS.saison();
    if (/renouvel|adh[ée]sion.*(r[ée]gl|manqu|pas)|qui doit/i.test(q)) {
      var l = d.adherents.filter(function (a) { return a.statut === 'actif' && !CDS.adhesionAJour(d, a.id, sa); }).map(CDS.nomComplet);
      return l.length ? 'Adhésion ' + sa + ' pas encore réglée : ' + l.join(', ') + '.' : 'Toutes les adhésions ' + sa + ' sont réglées.';
    }
    if (/carte.*(vide|fin|bient[oô]t)|s[ée]ances? restantes/i.test(q)) {
      var c = d.adherents.filter(function (a) { var s = CDS.soldeSeances(d, a.id); return a.statut === 'actif' && s.achetees > 0 && s.solde <= 1; }).map(function (a) { return CDS.nomComplet(a) + ' (' + CDS.soldeSeances(d, a.id).solde + ')'; });
      return c.length ? 'Cartes presque vides : ' + c.join(', ') + '.' : 'Aucune carte presque vide.';
    }
    if (/combien.*adh[ée]rent/i.test(q)) return d.adherents.filter(function (a) { return CDS.adhesionAJour(d, a.id, sa); }).length + ' adhérent(s) à jour pour la saison ' + sa + '.';
    if (/ch[eè]que/i.test(q)) { var ch = CDS.chequesARemettre(d); return ch.length + ' chèque(s) à déposer, ' + CDS.euros(ch.reduce(function (m, p) { return m + p.montant; }, 0)) + ' (écran Cartes et paiements › Chèques à déposer).'; }
    if (/r[ée]sultat|b[ée]n[ée]fice|compte/i.test(q)) { var k = CDS.compta(d, sa); return 'Saison ' + sa + ' : recettes ' + CDS.euros(k.totalRecettes) + ', dépenses ' + CDS.euros(k.totalDepenses) + ', résultat ' + CDS.euros(k.resultat) + '.'; }
    return null;
  });

  /* ---------- Aide et visite guidée ---------- */
  S.aide.visite([
    {selecteur: '#nav [data-vue="adherents"]', texte: 'Les adhérents : fiche, adhésion de la saison, cartes de séances, notes privées chiffrées.'},
    {selecteur: '#nav [data-vue="planning"]', texte: 'Le planning : cliquez sur une séance pour cocher les présents. Les cartes se décomptent toutes seules.'},
    {selecteur: '#nav [data-vue="paiements"]', texte: 'Les encaissements, les cartes et le bordereau des chèques à déposer.'},
    {selecteur: '#btn-nouveau', texte: 'Ajouter un adhérent, un encaissement, un stage, une dépense…'},
    {selecteur: '#btn-recherche', texte: 'Ctrl+K cherche partout : adhérents, stages, cours, écrans.'},
    {selecteur: '.sc-b-reg', texte: 'Sauvegardes automatiques, mode sombre, code de verrouillage, clé de l’assistant IA.'}
  ]);
  S.aide.page({titre: 'Décompte des cartes', texte: 'Chaque présence cochée à un cours collectif retire une séance. Un cours annulé ne décompte rien. Une séance d’essai est gratuite et ne décompte rien.'});
  S.aide.page({titre: 'Notes privées', texte: 'Les notes corporelles et les notes de séance sont chiffrées avec un mot de passe que vous seule connaissez. Il est demandé une fois par ouverture du logiciel. S’il est perdu, les notes ne peuvent plus être lues.'});
  S.aide.page({titre: 'Retrouver une ancienne version des données', texte: 'Réglages (roue en bas) › Sauvegardes : une copie par jour, une toutes les 30 minutes en cas de modification. « Restaurer » remet les données (l’état actuel est sauvegardé avant).'});

  /* Corbeille : une fiche adhérent supprimée peut revenir */
  S.corbeille.quandRestaurer('adherent', function (a) { var d = D(); if (!CDS.parId(d.adherents, a.id)) { d.adherents.push(a); try { localStorage.setItem('carnetdesoi.donnees', JSON.stringify(d)); } catch (e) { /* plein */ } U.rendre(); } });
})();
