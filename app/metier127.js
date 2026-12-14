/*
 * Un chemin vers Soi — 1.27.0 : la visite parlée (contenu et règles, sans interface, testé sous Node)
 *   Une présentation d'une minute, puis un chapitre par grande partie du logiciel.
 *   Chaque étape : la rubrique à ouvrir (vue, onglet), ce qu'il faut entourer (cible), le texte lu à voix haute.
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT) return;

  /* Réglages : au démarrage (la première fois seulement par défaut), vitesse de la voix, son, nouveautés */
  C.REGLAGES_DEFAUT.visite = {auDemarrage: false, vitesse: 1, son: true, nouveautes: true};
  if (C.BORNES_REGLAGES) C.BORNES_REGLAGES['visite.vitesse'] = [0.6, 1.6, 0.1];

  var N = 'nav'; /* cible spéciale : le bouton de la rubrique dans le menu de gauche */
  C.VISITE_CHAPITRES = [
    {id: 'presentation', titre: 'À quoi sert le logiciel', resume: 'La présentation en une minute', etapes: [
      {vue: 'tableau', texte: 'Bonjour ! Un chemin vers Soi est le carnet de bord de l’association de yoga. Tout est rangé ici, sur cet ordinateur, et tout marche même sans Internet.'},
      {vue: 'adherents', cible: N, texte: 'Les adhérents : leurs coordonnées, leur adhésion de la saison et leurs cartes de séances, qui se décomptent toutes seules.'},
      {vue: 'calendrier', cible: N, texte: 'Le calendrier : les cours de la semaine, les accompagnements, les stages et les formations, au même endroit.'},
      {vue: 'paiements', cible: N, texte: 'L’argent : les paiements, les chèques à déposer, les factures, la comptabilité, et même la voiture.'},
      {vue: 'communication', cible: N, texte: 'Prévenir les gens : un message à tout le groupe, les rappels, la lettre du mois.'},
      {vue: 'yoga', cible: N, texte: 'Le yoga : les styles, les postures, les respirations, et les fiches à imprimer pour les élèves.'},
      {vue: 'tableau', cible: '#btn-nouveau', texte: 'Le bouton Nouveau ajoute un adhérent, un paiement ou un stage. Et Rechercher partout retrouve n’importe quoi en tapant quelques lettres.'},
      {vue: 'tableau', texte: 'Le logiciel se sauvegarde tout seul. Pour en savoir plus, choisissez un chapitre de la visite, ou revenez-y plus tard par le menu Aide. Bonne découverte !'}
    ]},
    {id: 'accueil', titre: 'L’accueil', resume: 'La journée en un coup d’œil', etapes: [
      {vue: 'tableau', cible: N, texte: 'L’accueil s’ouvre au démarrage. Il montre la journée : les cours et les rendez-vous du jour.'},
      {vue: 'tableau', cible: '#vue .grille', texte: 'Les chiffres clés : adhérents à jour, séances de la semaine, argent de la saison.'},
      {vue: 'tableau', texte: 'Les rappels arrivent ici aussi : une carte presque vide, une adhésion à renouveler, une assurance, une facture à payer, le contrôle technique de la voiture.'},
      {vue: 'tableau', cible: '#btn-recherche', texte: 'Rechercher partout, ou Contrôle et K : tapez un nom, un stage, une ville, le logiciel trouve.'}
    ]},
    {id: 'adherents', titre: 'Les adhérents', resume: 'Fiches, adhésions, cartes, prestataires', etapes: [
      {vue: 'adherents', sous: ['adherents', 'liste'], cible: N, texte: 'Voici la liste des adhérents. On peut la trier, filtrer par lieu, ou passer en cartes avec les photos.'},
      {vue: 'adherents', sous: ['adherents', 'liste'], cible: '[data-act="nouvel-adherent"]', texte: 'Nouvel adhérent ouvre un formulaire simple : le nom, le téléphone, le mail. L’adhésion et la carte peuvent se payer tout de suite.'},
      {vue: 'adherents', sous: ['adherents', 'liste'], ouvrir: 'adherent', texte: 'Un clic sur une personne ouvre sa fiche à droite : ses présences, ce qu’il reste sur sa carte, ses paiements, et un bouton WhatsApp.'},
      {vue: 'adherents', sous: ['adherents', 'prestataires'], cible: '#vue .onglets', texte: 'À côté, l’onglet Intervenants et prestataires : les remplaçants, le traiteur, le gîte, le garage, avec leurs tarifs et leurs factures.'}
    ]},
    {id: 'calendrier', titre: 'Le calendrier et les présences', resume: 'Cours, séances, présences', etapes: [
      {vue: 'calendrier', cible: N, texte: 'Le calendrier montre la semaine ou le mois. Un clic sur un moment libre crée un cours particulier, un stage ou une formation.'},
      {vue: 'planning', texte: 'Le planning donne les séances des cours. Un clic sur une séance ouvre la liste des inscrits : on coche les présents.'},
      {vue: 'planning', texte: 'Chaque présence cochée retire une séance de la carte. Une séance annulée ne décompte rien, et le message pour prévenir est prêt.'},
      {vue: 'stages', texte: 'Les stages ont leur rubrique : inscriptions, liste d’attente, repas, couchage, budget et prix par personne.'}
    ]},
    {id: 'argent', titre: 'L’argent', resume: 'Paiements, factures, compta, voiture', etapes: [
      {vue: 'paiements', sous: ['paiements', 'encaissements'], cible: N, texte: 'Tous les paiements de la saison : espèces, chèques, virements, en ligne, Chèques-Vacances.'},
      {vue: 'paiements', sous: ['paiements', 'cheques'], cible: '#vue .onglets', texte: 'Chèques à déposer prépare le bordereau pour la banque, en un clic.'},
      {vue: 'paiements', sous: ['paiements', 'factures'], cible: '#vue .onglets', texte: 'Factures et devis : pour une mairie, une maison de retraite ou un accompagnement. Les numéros se suivent tout seuls et le PDF est prêt.'},
      {vue: 'association', sous: ['association', 'compta'], texte: 'La comptabilité : recettes, dépenses, résultat de la saison, et le dossier pour l’assemblée générale.'},
      {vue: 'association', sous: ['association', 'voiture'], cible: '#vue .onglets', texte: 'Et la voiture : les trajets pour l’association sont proposés tout seuls, avec les indemnités kilométriques et les rappels d’entretien.'}
    ]},
    {id: 'prevenir', titre: 'Prévenir les gens', resume: 'Messages, rappels, lettre du mois', etapes: [
      {vue: 'communication', sous: ['communication', 'messages'], cible: N, texte: 'Pour écrire à tout le groupe, ou seulement à ceux dont la carte est presque vide : on choisit, le message est prêt.'},
      {vue: 'communication', sous: ['communication', 'rappels'], cible: '#vue .onglets', texte: 'Les rappels à envoyer sont rassemblés ici : adhésions, cartes, stages.'},
      {vue: 'communication', sous: ['communication', 'lettreinfo'], cible: '#vue .onglets', texte: 'La lettre du mois se prépare toute seule avec les stages à venir et la fiche du mois.'},
      {vue: 'contacter', texte: 'Contacter envoie par mail, par SMS ou par WhatsApp, avec les noms déjà remplis.'}
    ]},
    {id: 'yoga', titre: 'Le yoga et les fiches', resume: 'Styles, postures, fiches à imprimer', etapes: [
      {vue: 'yoga', cible: N, texte: 'Le yoga : les styles, le Hatha yoga, les respirations et les postures, pour préparer les cours et répondre aux questions.'},
      {vue: 'bibliotheque', sous: ['bibliotheque', 'fiches'], texte: 'La bibliothèque : des fiches prêtes à imprimer ou à envoyer, et l’atelier pour créer les vôtres avec les dessins des postures.'},
      {vue: 'bibliotheque', sous: ['bibliotheque', 'videos'], cible: '#vue .onglets', texte: 'La vidéothèque garde les vidéos de postures, filmées avec la webcam ou le téléphone.'}
    ]},
    {id: 'sauvegarde', titre: 'Les sauvegardes', resume: 'Rien ne se perd', etapes: [
      {vue: 'sauvegarde', texte: 'Le logiciel se sauvegarde tout seul, plusieurs fois par jour. On peut revenir à une sauvegarde d’avant en cas d’erreur.'},
      {vue: 'reglages', sous: ['reglages', 'sauvegarde'], cible: '#v126-dossier', texte: 'Ici, on choisit le dossier des sauvegardes : une clé USB laissée branchée, un disque externe ou Google Drive. Une deuxième copie est possible.'},
      {vue: 'sauvegarde', texte: 'Pour changer d’ordinateur : une copie de sécurité sur clé USB, puis Reprendre une copie sur le nouvel ordinateur.'}
    ]},
    {id: 'aide', titre: 'Réglages et aide', resume: 'Régler, se faire aider', etapes: [
      {vue: 'reglages', sous: ['reglages', 'general'], texte: 'Les réglages : les coordonnées et les tarifs de l’association, l’apparence, les rappels. La recherche en haut trouve un réglage par son nom.'},
      {vue: 'aide', cible: '#btn-besoin-aide', texte: 'Besoin d’aide ? Le bouton en bas à gauche envoie un message à Didier. Et Comment faire répond aux questions courantes.'},
      {vue: 'aide', cible: '#v127-carte-aide', texte: 'Cette visite reste ici, dans l’Aide : on peut la revoir en entier ou un seul chapitre, quand on veut.'}
    ]}
  ];
  C.chapitreVisite = function (id) { return C.VISITE_CHAPITRES.filter(function (c) { return c.id === id; })[0] || null; };

  /* Durée d'affichage d'une étape quand on n'entend pas la voix (lecture : environ 15 caractères par seconde) */
  C.dureeEtapeVisite = function (texte, vitesse) {
    var v = +vitesse; if (!isFinite(v) || v <= 0) v = 1;
    v = Math.max(0.6, Math.min(1.6, v));
    return Math.max(3000, Math.round(String(texte || '').length * 65 / v));
  };
  /* Durée totale annoncée d'un chapitre, en secondes arrondies */
  C.dureeChapitreVisite = function (ch, vitesse) {
    return Math.round((ch && ch.etapes || []).reduce(function (s, e) { return s + C.dureeEtapeVisite(e.texte, vitesse) + 700; }, 0) / 1000);
  };
  /* Que proposer au démarrage ?
     - jamais vue : la visite (premier démarrage) ;
     - case « à chaque démarrage » cochée : la visite ;
     - sinon, après une mise à jour : les nouveautés de la version (si le réglage le permet) ;
     - sinon rien. */
  C.decisionVisite = function (o) {
    o = o || {};
    if (!o.dejaVue) return 'visite';
    if (o.auDemarrage) return 'visite';
    if (o.nouveautes !== false && o.version && o.versionVue && o.versionVue !== o.version) return 'nouveautes';
    return '';
  };
  /* Nouveautés de la version : une étape par ligne du journal, la première phrase seulement (lue en 30 secondes environ) */
  C.etapesNouveautes = function (journal, version) {
    var e = (journal || []).filter(function (x) { return x && x.version === version; })[0];
    if (!e) return [];
    var l = (e.lignes || []).slice(0, 6).map(function (t) {
      var p = String(t).split(/(?<=[.!?])\s/)[0].replace(/\s*:\s*$/, '');
      return {vue: '', texte: p.length > 220 ? p.slice(0, 217).replace(/\s+\S*$/, '') + '…' : p};
    });
    return [{vue: 'tableau', texte: 'Le logiciel vient d’être mis à jour : version ' + version + '. Voici les nouveautés.'}].concat(l);
  };
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'visite-parlee'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'visite-parlee', q: 'Comment revoir la visite parlée ?', mots: 'visite parlee voix presentation decouvrir tutoriel apprendre demarrage', etapes: ['Aide › carte « Visite parlée » : « La présentation » ou « Choisir un chapitre ».', 'Cochez « Proposer la visite à chaque démarrage » pour la retrouver à chaque ouverture.'], aller: {vue: 'aide'}});
})(typeof window !== 'undefined' ? window : globalThis);
