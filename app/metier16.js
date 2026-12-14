/*
 * Un chemin vers Soi — règles de la version 1.6 : simple pour les débutants (sans interface, testées sous Node)
 * ------------------------------------------------------------------
 * Menu simple (6 rubriques), guides « Comment faire ? » et leur recherche, petit lexique, missions d'essai,
 * et le travail des assistants pas à pas : nouvel adhérent, encaisser, nouveau stage, rentrée, mise en route.
 */
(function (racine) {
  'use strict';
  var C = racine.CDS; if (!C) return;
  var parId = C.parId;

  /* ---------- Réglages ajoutés ---------- */
  if (C.REGLAGES_DEFAUT) {
    C.REGLAGES_DEFAUT.apparence.mode = 'simple';
    C.REGLAGES_DEFAUT.apparence.bulles = true;
    C.REGLAGES_DEFAUT.aide = {contact: ''};
    C.CHOIX_REGLAGES['apparence.mode'] = {simple: 'Simple (6 rubriques, gros boutons)', complet: 'Complet (toutes les rubriques)'};
    if (C.CARTES_ACCUEIL && !C.CARTES_ACCUEIL.actions) {
      var ca = {actions: 'Que voulez-vous faire ? (toujours en haut)'}; Object.keys(C.CARTES_ACCUEIL).forEach(function (k) { ca[k] = C.CARTES_ACCUEIL[k]; }); C.CARTES_ACCUEIL = ca;
      C.REGLAGES_DEFAUT.accueil.cartes = ['actions'].concat(C.REGLAGES_DEFAUT.accueil.cartes);
    }
    var verif = C.verifierReglage;
    C.verifierReglage = function (chemin, v) {
      var r = verif(chemin, v);
      if (chemin === 'aide.contact' && r && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(r.trim())) throw new Error('Adresse e-mail attendue (ex. : prenom.nom@exemple.fr)');
      return chemin === 'aide.contact' ? r.trim() : r;
    };
  }

  /* ---------- Menu simple : 6 rubriques ---------- */
  C.MENU_SIMPLE = [
    {cle: 'accueil', titre: 'Accueil', aide: 'Votre journée en un coup d’œil', vues: ['accueil', 'tableau', 'echeances']},
    {cle: 'planning', titre: 'Mon calendrier', aide: 'Cours, rendez-vous, stages, formations', vues: ['calendrier', 'planning', 'formations', 'gsheet']},
    {cle: 'adherents', titre: 'Mes adhérents', aide: 'Les fiches de chaque personne', vues: ['adherents', 'therapie']},
    {cle: 'paiements', titre: 'L’argent', aide: 'Cartes, paiements, chèques, comptes', vues: ['paiements', 'association', 'enligne']},
    {cle: 'communication', titre: 'Prévenir les gens', aide: 'Messages, rappels, réseaux', vues: ['communication', 'publier', 'contacter']},
    {cle: 'yoga', titre: 'Le yoga', aide: 'Les styles, le Hatha yoga, le souffle, les fiches', vues: ['yoga', 'bibliotheque']},
    {cle: 'outils', titre: 'Plus d’outils', aide: 'Stages, flyers, documents, statistiques…', vues: []}
  ];
  C.rubriqueSimple = function (vue) {
    for (var i = 0; i < C.MENU_SIMPLE.length; i++) if (C.MENU_SIMPLE[i].vues.indexOf(vue) >= 0) return C.MENU_SIMPLE[i].cle;
    return ['sauvegarde', 'reglages', 'aide'].indexOf(vue) >= 0 ? vue : 'outils';
  };
  C.OUTILS_SIMPLES = [
    ['individuels', 'Accompagnements', 'Les séances individuelles, à domicile ou en salle'],
    ['stages', 'Stages et ateliers', 'Inscriptions, budget, programme'],
    ['orga', 'Organiser un stage', 'Salle, repas, couchage, prix réparti, tâches'],
    ['assistant', 'Mon assistant', 'Rédiger une annonce, un message, préparer une séance'],
    ['enligne', 'Paiement en ligne', 'HelloAsso : liens, paiements reçus, paiement sur place'],
    ['echeances', 'Échéances', 'Péremption du matériel, fin des abonnements, adhésions'],
    ['lettres', 'Lettres aux mairies', 'Demander une salle ou un gîte : lettres types, suivi, relances'],
    ['contacter', 'Contacter', 'Mail, SMS, WhatsApp, appels groupés, sondages, fichiers Excel'],
    ['gsheet', 'Inscriptions Google Sheet', 'La feuille des élèves : réservations, places, envoi WhatsApp'],
    ['therapie', 'Suivi yoga thérapie', 'Fiche, séances, programme à la maison, bilan'],
    ['formations', 'Formations', 'Celles que je donne et celles que je suis'],
    ['planning', 'Présences des cours', 'Pointer, réservations, liste d’attente'],
    ['association', 'Association et comptes', 'Bureau, assemblée générale, dépenses'],
    ['yoga', 'Le yoga', 'Les styles de yoga, le Hatha yoga, le pranayama, les postures'],
    ['bibliotheque', 'Fiches et séances', 'Fiches à imprimer, livres, créer une séance'],
    ['flyers', 'Flyers', 'Affiches et prospectus à imprimer'],
    ['studio', 'Documents PDF', 'Bulletins, programmes, modifier un PDF'],
    ['publier', 'Site et réseaux', 'Publier sur le site, Facebook, Instagram'],
    ['stats', 'Statistiques', 'Fréquentation et satisfaction'],
    ['tableau', 'Tableau de bord', 'Les chiffres de la saison'],
    ['sauvegarde', 'Copies de sécurité', 'Retrouver ou copier vos données']
  ];

  /* ---------- Petit lexique ---------- */
  C.LEXIQUE = [
    ['Adhésion', 'Cotisation annuelle à l’association, une fois par saison.'],
    ['Saison', 'L’année des cours, de septembre à août (réglable).'],
    ['Calendrier', 'Tous vos rendez-vous au même endroit : cours, accompagnements, stages et formations, chacun de sa couleur.'],
    ['Créneau libre', 'Moment de la semaine où vous acceptez des cours particuliers ; le logiciel retire ce qui est déjà pris.'],
    ['Synchroniser', 'Recopier vos rendez-vous dans Google Agenda ou Outlook (et lire vos moments occupés).'],
    ['Carte de séances', 'Lot de 5 ou 10 séances payées d’avance ; une séance est décomptée à chaque présence.'],
    ['Pointer', 'Cocher les personnes présentes à un cours.'],
    ['Séance d’essai', 'Premier cours gratuit d’une nouvelle personne.'],
    ['Liste d’attente', 'Personnes qui attendent qu’une place se libère dans un cours complet.'],
    ['Désistement tardif', 'Annulation trop proche du cours (moins de 24 h par défaut).'],
    ['Remise de chèques', 'Dépôt des chèques à la banque, avec son bordereau.'],
    ['Pointer le relevé', 'Vérifier que chaque somme reçue à la banque correspond à un paiement noté ici.'],
    ['Copie de sécurité', 'Fichier qui contient toutes vos données ; à garder sur une clé USB.'],
    ['Fichier', 'Un document enregistré sur l’ordinateur (une lettre, une photo, un PDF…).'],
    ['PDF', 'Document prêt à imprimer ou à envoyer, qui s’ouvre partout pareil.'],
    ['Numériser', 'Transformer une feuille de papier en fichier, avec le scanner ou une photo.'],
    ['Imprimer', 'Sortir sur papier ce qui est à l’écran.'],
    ['Tableur', 'Logiciel de tableaux (Excel, LibreOffice) ; les fichiers « CSV » s’y ouvrent.'],
    ['HelloAsso', 'Site gratuit pour les associations : inscriptions et paiements en ligne.'],
    ['Agenda', 'Le calendrier du téléphone ou de l’ordinateur (Google Agenda, iPhone, Outlook).'],
    ['Panneau de détail', 'La partie à droite de l’écran qui montre la fiche choisie.'],
    ['Replier', 'Cacher une partie de l’écran en cliquant sur la petite fleur ; recliquer pour la revoir.'],
    ['Mode simple', 'Affichage réduit à l’essentiel, avec de gros boutons.'],
    ['Assistant', 'Fenêtre qui pose les questions une à une et fait le travail à votre place.']
  ];

  /* ---------- Guides « Comment faire ? » ---------- */
  /* aller : {vue, sous, assistant, act} — ce que fait le bouton « Y aller » */
  C.GUIDES = [
    {id: 'inscrire', q: 'Comment inscrire une nouvelle personne ?', mots: 'adherent nouveau nouvelle ajouter creer fiche inscription personne eleve', etapes: ['Sur l’accueil, touchez « Inscrire une personne ».', 'Répondez aux questions une à une : nom, téléphone, lieu, paiement.', 'Vérifiez le résumé, puis « Enregistrer ».'], aller: {assistant: 'adherent'}},
    {id: 'encaisser', q: 'Comment encaisser un paiement (chèque, espèces) ?', mots: 'payer paiement encaisser cheque especes virement argent regler reglement', etapes: ['Sur l’accueil, touchez « Encaisser un paiement ».', 'Choisissez la personne, puis ce qu’elle paie (adhésion, carte…).', 'Choisissez espèces, chèque ou virement, puis « Enregistrer ».'], aller: {assistant: 'encaisser'}},
    {id: 'carte', q: 'Comment vendre une carte de 5 ou 10 séances ?', mots: 'carte seances 5 10 vendre acheter recharger', etapes: ['Touchez « Encaisser un paiement ».', 'Choisissez la personne, puis « Carte 5 séances » ou « Carte 10 séances ».', 'Le nombre de séances restantes se met à jour tout seul.'], aller: {assistant: 'encaisser'}},
    {id: 'adhesion', q: 'Comment noter une adhésion payée ?', mots: 'adhesion cotisation annuelle renouveler', etapes: ['Touchez « Encaisser un paiement ».', 'Choisissez la personne, puis « Adhésion ».'], aller: {assistant: 'encaisser'}},
    {id: 'pointer', q: 'Comment pointer les présences d’un cours ?', mots: 'pointer presence presents cocher appel cours jour', etapes: ['Sur l’accueil, touchez « Pointer le cours du jour ».', 'Touchez le nom de chaque personne présente (il devient coloré).', 'C’est enregistré aussitôt ; fermez avec la croix.'], aller: {act: 'v16-pointer-jour'}},
    {id: 'essai', q: 'Comment noter une séance d’essai ?', mots: 'essai decouverte gratuite nouvelle premier cours', etapes: ['Ouvrez le cours (Mes cours, puis cliquez sur le cours).', 'En bas, « Personne à l’essai » : écrivez son prénom et son nom.', 'Elle est pointée et un rappel vous proposera de la relancer.'], aller: {vue: 'planning'}},
    {id: 'annuler-cours', q: 'Comment annuler un cours et prévenir les gens ?', mots: 'annuler cours annulation malade absent prevenir message', etapes: ['Mes cours : cliquez sur le cours concerné.', 'Touchez « Annuler ce cours » et indiquez la raison.', 'Touchez « Message d’annulation » : le texte est prêt à envoyer.'], aller: {vue: 'planning'}},
    {id: 'message', q: 'Comment envoyer un message à tous les adhérents ?', mots: 'message mail email sms prevenir tous groupe envoyer ecrire', etapes: ['Ouvrez « Prévenir les gens ».', 'Choisissez qui (tout le monde, un lieu, un stage) et un modèle de message.', 'Touchez « Ouvrir dans la messagerie » ou « Copier les numéros » pour un SMS.'], aller: {vue: 'communication', sous: 'messages'}},
    {id: 'rappels', q: 'Comment envoyer les rappels du jour ?', mots: 'rappel relance carte stage demain anniversaire', etapes: ['Ouvrez « Prévenir les gens », onglet « Rappels à envoyer ».', 'Pour chaque personne : « E-mail » ou « Copier » (pour un SMS).', 'Touchez « Fait » une fois envoyé.'], aller: {vue: 'communication', sous: 'rappels'}},
    {id: 'cheques', q: 'Comment déposer les chèques à la banque ?', mots: 'cheque banque depot remise bordereau deposer', etapes: ['Ouvrez « L’argent », onglet « Chèques à déposer ».', 'Cochez les chèques que vous déposez, puis « Préparer la remise ».', 'Imprimez le bordereau et joignez-le aux chèques.'], aller: {vue: 'paiements', sous: 'cheques'}},
    {id: 'stage', q: 'Comment créer un stage ou un atelier ?', mots: 'stage atelier week-end creer nouveau organiser', etapes: ['Sur l’accueil, touchez « Nouveau stage ».', 'Répondez aux questions : titre, dates, lieu, places, prix.', 'Ensuite, inscrivez les participants depuis la fiche du stage.'], aller: {assistant: 'stage'}},
    {id: 'inscrire-stage', q: 'Comment inscrire quelqu’un à un stage ?', mots: 'inscrire stage atelier participant inscription', etapes: ['Ouvrez « Plus d’outils », puis « Stages et ateliers ».', 'Cliquez sur le stage, puis « Inscrire ».', 'Encaissez l’acompte depuis la même fiche.'], aller: {vue: 'stages'}},
    {id: 'rentree', q: 'Comment préparer la rentrée de septembre ?', mots: 'rentree septembre nouvelle saison preparer seances annee', etapes: ['Sur l’accueil, touchez « Préparer la rentrée ».', 'Vérifiez les cours de la semaine, puis créez les séances de toute la saison.', 'Envoyez le message de renouvellement des adhésions.'], aller: {assistant: 'rentree'}},
    {id: 'imprimer', q: 'Comment imprimer ce qui est à l’écran ?', mots: 'imprimer impression imprimante papier feuille', etapes: ['Touchez « Imprimer » en haut (ou Ctrl+P).', 'Regardez l’aperçu, choisissez l’imprimante et le nombre de copies.', 'Touchez « Imprimer ».'], aller: {act: 'v15-imprimer'}},
    {id: 'scanner', q: 'Comment scanner une feuille (fiche signée, certificat) ?', mots: 'scanner numeriser scan photo feuille certificat fiche signee papier', etapes: ['Touchez « Scanner » en haut.', 'Choisissez « Scanner », « Fichier scanné » ou « Photo d’un document ».', 'Rangez-le dans la fiche de la personne.'], aller: {act: 'v15-numeriser'}},
    {id: 'fiche-entree', q: 'Comment faire signer la fiche d’entrée ?', mots: 'fiche entree sante decharge signer questionnaire', etapes: ['Ouvrez la fiche de la personne.', 'Touchez « Fiche d’entrée à signer (PDF) » et imprimez-la.', 'Une fois signée, scannez-la : elle est notée reçue.'], aller: {vue: 'adherents'}},
    {id: 'flyer', q: 'Comment faire un flyer ?', mots: 'flyer affiche prospectus tract annonce', etapes: ['Ouvrez « Plus d’outils », puis « Flyers ».', 'Choisissez un modèle et changez les textes et la photo.', 'Touchez « PDF pour l’imprimeur » ou « Image pour les réseaux ».'], aller: {vue: 'flyers'}},
    {id: 'publier', q: 'Comment publier sur Facebook ou le site ?', mots: 'facebook instagram site publier reseaux annonce poster', etapes: ['Ouvrez « Prévenir les gens », puis « Publier » (ou depuis un stage : « Annoncer ce stage »).', 'Écrivez le texte une fois, cochez les réseaux.', 'Touchez « Publier partout ».'], aller: {vue: 'publier'}},
    {id: 'agenda', q: 'Comment mettre mes cours dans l’agenda du téléphone ?', mots: 'agenda calendrier telephone google iphone outlook planning', etapes: ['Touchez « Mettre dans mon agenda » (accueil, Raccourcis).', 'Choisissez la période, puis créez le fichier.', 'Envoyez-vous ce fichier par e-mail et ouvrez-le sur le téléphone.'], aller: {act: 'v15-ics'}},
    {id: 'copie', q: 'Comment faire une copie de sécurité sur une clé USB ?', mots: 'sauvegarde copie securite cle usb sauvegarder perdre', etapes: ['Branchez la clé USB.', 'Réglages, onglet « Sauvegarde et sécurité », « Copier sur une clé USB ».', 'Choisissez la clé : la copie est faite puis vérifiée.'], aller: {vue: 'reglages', sous: 'sauvegarde'}},
    {id: 'retrouver', q: 'Comment retrouver une fiche effacée ou réparer une erreur ?', mots: 'erreur annuler perdu perdue efface effacee supprime supprimee disparu disparue fiche retrouver restaurer revenir trompe', etapes: ['Juste après une erreur : touchez « Annuler » (en haut) ou Ctrl+Z.', 'Une fiche supprimée reste 30 jours dans la corbeille (menu Édition).', 'Sinon : Copies de sécurité, choisir celle d’hier et « Restaurer ».'], aller: {vue: 'sauvegarde'}},
    {id: 'texte', q: 'Comment agrandir le texte de l’écran ?', mots: 'grand gros texte lire taille agrandir yeux lunettes police', etapes: ['Ctrl et + pour agrandir, Ctrl et − pour réduire.', 'Ou Réglages, onglet « Apparence », « Taille du texte ».'], aller: {vue: 'reglages', sous: 'apparence'}},
    {id: 'simple', q: 'Comment revenir au mode simple (ou passer au mode complet) ?', mots: 'mode simple complet menu rubriques cache disparu', etapes: ['En bas à gauche, touchez « Mode simple » ou « Mode complet ».', 'Rien n’est perdu : seul le menu change.'], aller: {act: 'v16-mode'}},
    {id: 'releve', q: 'Comment donner à quelqu’un le relevé de ses séances ?', mots: 'releve attestation recu facture seances payees', etapes: ['Ouvrez la fiche de la personne.', 'Touchez « Relevé personnel (PDF) ».', 'Imprimez-le ou envoyez-le par e-mail.'], aller: {vue: 'adherents'}},
    {id: 'recu', q: 'Comment faire un reçu ou une attestation de paiement ?', mots: 'recu attestation paiement justificatif ce ce comite entreprise', etapes: ['Ouvrez « Plus d’outils », « Documents PDF ».', 'Choisissez le modèle « Attestation », remplissez, puis enregistrez en PDF.'], aller: {vue: 'studio'}},
    {id: 'seance', q: 'Comment préparer le déroulé d’une séance ?', mots: 'seance deroule preparer postures composer cours idee', etapes: ['Ouvrez « Plus d’outils », « Fiches et séances », onglet « Créer une séance ».', 'Choisissez la durée, le niveau et le thème, puis « Composer ».', 'Imprimez la fiche ou lancez le « Mode en cours ».'], aller: {vue: 'bibliotheque', sous: 'creer'}},
    {id: 'calendrier', q: 'Où voir tous mes rendez-vous de la semaine ?', mots: 'calendrier agenda semaine mois jour rendez vous planning voir', etapes: ['Touchez « Mon calendrier » dans le menu.', 'Choisissez Jour, Semaine ou Mois en haut ; les flèches changent de période.', 'Chaque sorte de rendez-vous a sa couleur (cours, accompagnements, stages, formations).'], aller: {vue: 'calendrier'}},
    {id: 'rdv', q: 'Comment noter un cours particulier ou un rendez-vous ?', mots: 'cours particulier individuel rendez vous accompagnement noter ajouter creneau domicile', etapes: ['Dans « Mon calendrier », cliquez sur le jour et l’heure voulus.', 'Choisissez « Cours particulier » : la date et l’heure sont déjà remplies.', 'Choisissez la personne, puis « Enregistrer ». Un chevauchement est signalé tout de suite.'], aller: {vue: 'calendrier'}},
    {id: 'deplacer', q: 'Comment déplacer un cours ou un rendez-vous ?', mots: 'deplacer changer decaler reporter heure date cours rendez vous glisser', etapes: ['Dans « Mon calendrier », faites glisser le rendez-vous vers le nouveau moment (ou cliquez dessus puis « Déplacer… »).', 'Vérifiez le résumé, puis « Déplacer ».', 'Un message prêt à envoyer s’ouvre pour prévenir les personnes concernées.'], aller: {vue: 'calendrier'}},
    {id: 'dispos', q: 'Comment donner mes disponibilités à quelqu’un ?', mots: 'disponibilites disponible creneaux libres libre quand cours particulier proposer site', etapes: ['Dans « Mon calendrier », touchez « Mes disponibilités ».', 'Notez une fois vos créneaux habituels (ex. : mardi 14 h – 17 h).', 'Le logiciel retire ce qui est déjà pris : touchez « Copier le message » et collez-le dans un SMS ou un e-mail.'], aller: {act: 'v17-dispos'}},
    {id: 'formation', q: 'Comment organiser une formation ?', mots: 'formation former formatrice participants attestation emargement programme stagiaires', etapes: ['Ouvrez « Formations » (dans Plus d’outils), puis « + Nouvelle formation ».', 'Répondez aux questions : titre, dates, lieu, prix.', 'Dans la fiche : inscrivez les participants, cochez les présences, imprimez la feuille d’émargement et les attestations.'], aller: {vue: 'formations'}},
    {id: 'formation-suivie', q: 'Comment noter une formation que je suis ?', mots: 'formation suivre suivie continue heures cout certificat apprendre moi', etapes: ['Ouvrez « Formations », onglet « Que je suis ».', 'Touchez « + Nouvelle formation » : dates, organisme, coût, nombre d’heures.', 'L’onglet « Bilan » additionne vos heures de formation continue et ce qu’elles ont coûté.'], aller: {vue: 'formations', sous: 'suivies'}},
    {id: 'google', q: 'Comment voir mes cours dans Google Agenda ou Outlook (ou FamilyWall) ?', mots: 'google agenda outlook familywall telephone synchroniser synchro calendrier liaison relier', etapes: ['Réglages › Calendrier et agenda : choisissez Google ou Outlook, puis « Relier mon agenda ».', 'Acceptez dans le navigateur qui s’ouvre : un calendrier « Yoga — Un chemin vers Soi » est créé et tenu à jour tout seul.', 'FamilyWall : ajoutez-y ce compte Google ou Outlook (option FamilyWall Premium).'], aller: {vue: 'reglages', sous: 'calendrier'}},
    {id: 'ag', q: 'Comment préparer l’assemblée générale ?', mots: 'assemblee generale ag bilan rapport diaporama', etapes: ['Ouvrez « L’argent », puis Association et comptes, partie « Assemblée générale ».', 'Touchez « Dossier d’AG (PDF) » et « Diaporama d’AG ».'], aller: {vue: 'association'}},
    {id: 'entrainer', q: 'Comment m’entraîner sans risque ?', mots: 'entrainer essayer apprendre tester exemple risque', etapes: ['Aide, puis « M’entraîner sans risque ».', 'Faites ce que vous voulez avec les personnes fictives.', 'Touchez « Revenir à mes vraies données » : rien n’a changé.'], aller: {act: 'v16-entrainement'}},
    {id: 'aide', q: 'Je suis bloquée : comment demander de l’aide ?', mots: 'bloque aide probleme bug marche pas erreur demander didier', etapes: ['Touchez « Besoin d’aide ? » en bas à gauche.', 'Écrivez ce qui ne va pas en quelques mots.', 'Le message est prêt à envoyer, avec une image de l’écran.'], aller: {act: 'v16-besoin-aide'}}
  ];
  var VIDES = {comment: 1, faire: 1, je: 1, j: 1, le: 1, la: 1, les: 1, un: 1, une: 1, des: 1, de: 1, du: 1, d: 1, a: 1, au: 1, aux: 1, et: 1, ou: 1, en: 1, pour: 1, mon: 1, ma: 1, mes: 1, ce: 1, cet: 1, cette: 1, qui: 1, que: 1, quoi: 1, est: 1, il: 1, elle: 1, on: 1, l: 1, s: 1, se: 1, sur: 1, dans: 1, par: 1, avec: 1, veux: 1, voudrais: 1, peux: 1, faut: 1, quelqu: 1, ai: 1, avez: 1, suis: 1, me: 1, m: 1};
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').replace(/[^a-z0-9 ]+/g, ' '); }
  function mots(s) { return norm(s).split(/\s+/).filter(function (m) { return m && !VIDES[m]; }); }
  function racineMot(m) { return m.slice(0, 5); }
  C.chercherGuides = function (question, n) {
    var q = mots(question); if (!q.length) return [];
    return C.GUIDES.map(function (g) {
      var titre = mots(g.q), cles = mots(g.mots), texte = mots(g.etapes.join(' ')), s = 0;
      q.forEach(function (m) {
        var r = racineMot(m);
        if (titre.some(function (x) { return x === m; })) s += 3; else if (titre.some(function (x) { return racineMot(x) === r; })) s += 2;
        if (cles.some(function (x) { return x === m; })) s += 3; else if (cles.some(function (x) { return racineMot(x) === r; })) s += 2;
        if (texte.some(function (x) { return racineMot(x) === r; })) s += 0.5;
      });
      return {guide: g, score: s};
    }).filter(function (x) { return x.score >= 2; }).sort(function (a, b) { return b.score - a.score || C.GUIDES.indexOf(a.guide) - C.GUIDES.indexOf(b.guide); }).slice(0, n || 6).map(function (x) { return x.guide; });
  };

  /* ---------- Missions de la fiche d'essai ---------- */
  C.MISSIONS = [
    'Ouvrir le logiciel et trouver le prochain cours sur l’accueil.',
    'Inscrire une nouvelle personne (inventée) avec son téléphone.',
    'Noter qu’elle paie son adhésion en espèces.',
    'Lui vendre une carte de 5 séances payée par chèque.',
    'Pointer trois personnes au cours du jour.',
    'Trouver combien de séances il reste à Claire.',
    'Préparer le message pour annuler un cours.',
    'Imprimer la liste des adhérents.',
    'Scanner (ou photographier) une feuille et la ranger dans une fiche.',
    'Annuler la dernière chose faite, puis chercher « chèque » dans « Comment faire ? ».'
  ];

  /* ---------- Assistants : contrôles et travail ---------- */
  function texte(v) { return String(v == null ? '' : v).trim(); }
  C.verifierEtapeAdherent = function (etape, v) {
    var e = {};
    if (etape === 'identite') { if (!texte(v.prenom)) e.prenom = 'Écrivez le prénom'; if (!texte(v.nom)) e.nom = 'Écrivez le nom de famille'; }
    if (etape === 'contact') {
      if (texte(v.mail) && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(texte(v.mail))) e.mail = 'Cette adresse ne ressemble pas à un e-mail (ex. : claire@exemple.fr)';
      if (texte(v.tel) && texte(v.tel).replace(/[^\d+]/g, '').length < 10) e.tel = 'Il manque des chiffres (ex. : 06 12 34 56 78)';
    }
    if (etape === 'paiement') {
      if (v.adhesion && !C.MODES[v.modeAdhesion]) e.modeAdhesion = 'Choisissez comment l’adhésion est payée';
      if (v.carte && v.carte !== 'aucune' && !C.CARTES[v.carte]) e.carte = 'Carte inconnue';
      if (v.carte && v.carte !== 'aucune' && !C.MODES[v.modeCarte]) e.modeCarte = 'Choisissez comment la carte est payée';
    }
    return e;
  };
  /* v : {prenom, nom, tel, mail, lieuHabituel, essai, adhesion, modeAdhesion, carte, modeCarte, date, connu} */
  C.creerAdherentAssistant = function (d, v) {
    var err = {}; ['identite', 'contact', 'paiement'].forEach(function (k) { Object.assign(err, C.verifierEtapeAdherent(k, v)); });
    if (Object.keys(err).length) throw new Error(err[Object.keys(err)[0]]);
    var date = v.date || C.dateISO(new Date());
    var deja = d.adherents.filter(function (a) { return norm(a.nom) === norm(v.nom) && norm(a.prenom) === norm(v.prenom); })[0];
    if (deja && !v.memeNom) throw new Error(C.nomComplet(deja) + ' existe déjà : ouvrez sa fiche plutôt que d’en créer une deuxième');
    var a = {id: C.id('a'), cree: date, prenom: texte(v.prenom), nom: texte(v.nom), tel: texte(v.tel), mail: texte(v.mail), lieuHabituel: v.lieuHabituel || '', statut: v.essai ? 'essai' : 'actif', niveau: 'Débutant', connu: v.connu || '', rgpd: !!v.rgpd, image: false, newsletter: true};
    if (v.essai) a.dateEssai = '';
    d.adherents.push(a); if (d.exemple) d.exemple = false;
    var r = {adherent: a, paiements: 0, total: 0};
    if (v.adhesion) { var h = C.enregistrerAdhesion(d, a.id, {date: date, mode: v.modeAdhesion}); r.paiements++; r.total += h.montant; }
    if (v.carte && v.carte !== 'aucune') { var c = C.vendreCarte(d, a.id, v.carte, {date: date, mode: v.modeCarte, ref: v.refCarte || ''}); r.paiements++; r.total += c.prix; }
    r.total = C.arrondi(r.total);
    return r;
  };
  /* Encaisser : v = {adherentId, quoi: adhesion|carte5|carte10|unite|don|autre, montant, mode, date, ref, banque, libelle} */
  C.QUOI_ENCAISSER = {adhesion: 'Adhésion de la saison', carte5: 'Carte 5 séances', carte10: 'Carte 10 séances', unite: 'Une séance à l’unité', don: 'Un don', autre: 'Autre chose'};
  C.montantPropose = function (d, quoi) { var t = d.asso.tarifs; return quoi === 'adhesion' ? t.adhesion : quoi === 'carte5' ? t.carte5 : quoi === 'carte10' ? t.carte10 : quoi === 'unite' ? t.unite : null; };
  C.encaisserAssistant = function (d, v) {
    if (!C.QUOI_ENCAISSER[v.quoi]) throw new Error('Choisissez ce qui est payé');
    if (!C.MODES[v.mode]) throw new Error('Choisissez comment c’est payé (espèces, chèque…)');
    if ((v.quoi !== 'don' && v.quoi !== 'autre') && !parId(d.adherents, v.adherentId)) throw new Error('Choisissez la personne qui paie');
    var m = v.montant == null || v.montant === '' ? C.montantPropose(d, v.quoi) : C.montant(v.montant);
    if (m == null || !(m > 0) || m > 100000) throw new Error('Écrivez le montant en euros (ex. : 60)');
    var date = v.date || C.dateISO(new Date()), a = parId(d.adherents, v.adherentId);
    if (v.quoi === 'adhesion') {
      var sa = C.saison(date);
      if (C.adhesionDe(d, a.id, sa)) throw new Error('L’adhésion ' + sa + ' de ' + C.nomComplet(a) + ' est déjà notée');
      var h = C.enregistrerAdhesion(d, a.id, {date: date, montant: m, mode: v.mode, ref: v.ref, banque: v.banque}); return {type: 'adhesion', montant: h.montant};
    }
    if (v.quoi === 'carte5' || v.quoi === 'carte10' || v.quoi === 'unite') { var c = C.vendreCarte(d, a.id, v.quoi, {date: date, prix: m, mode: v.mode, ref: v.ref, banque: v.banque}); return {type: 'carte', montant: c.prix}; }
    var p = C.ajouterPaiement(d, {date: date, montant: m, mode: v.mode, objet: v.quoi === 'don' ? 'don' : 'autre', adherentId: v.adherentId || '', libelle: texte(v.libelle) || (v.quoi === 'don' ? 'Don' : 'Recette') + (a ? ' — ' + C.nomComplet(a) : ''), ref: v.ref, banque: v.banque});
    return {type: p.objet, montant: p.montant};
  };
  C.creerStageAssistant = function (d, v) {
    if (!texte(v.titre)) throw new Error('Donnez un titre au stage');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.debut || '')) throw new Error('Choisissez la date de début');
    if (v.fin && v.fin < v.debut) throw new Error('La fin ne peut pas être avant le début');
    var places = v.places === '' || v.places == null ? 12 : Math.round(+v.places), prix = v.prix === '' || v.prix == null ? 0 : C.montant(v.prix);
    if (!(places >= 1 && places <= 500)) throw new Error('Nombre de places entre 1 et 500');
    if (prix == null || prix < 0 || prix > 10000) throw new Error('Prix en euros (ex. : 90)');
    var s = {id: C.id('stg'), titre: texte(v.titre), type: v.type === 'atelier' ? 'atelier' : 'stage', lieu: texte(v.lieu), debut: v.debut, fin: v.fin || v.debut, places: places, prix: prix, acompte: v.acompte ? C.montant(v.acompte) : '', description: texte(v.description), depensesPrevues: [], inscrits: []};
    d.stages.push(s); return s;
  };
  /* Rentrée : crée les séances de la saison choisie (sans doublon) */
  C.preparerRentree = function (d, saison) {
    var b = C.bornesSaison(saison), debut = b.debut, auj = C.dateISO(new Date());
    if (!d.cours.length) throw new Error('Ajoutez d’abord les cours de la semaine');
    var cree = (C.genererSeances(d, debut, b.fin) || []).length; /* une saison = 365 ou 366 jours (moins que la limite de 400) */
    void auj;
    return {creees: cree, debut: b.debut, fin: b.fin};
  };
  /* Mise en route : v = {asso: {nom, responsable, tel, mail}, lieux: [noms], cours: [{nom, jour, debut, duree, lieu (index), capacite}], tarifs: {…}} */
  C.miseEnRoute = function (d, v) {
    if (!texte(v.asso && v.asso.nom)) throw new Error('Écrivez le nom de l’association');
    ['nom', 'responsable', 'tel', 'mail', 'site'].forEach(function (k) { if (v.asso[k] != null) d.asso[k] = texte(v.asso[k]); });
    var ids = (v.lieux || []).map(texte).filter(Boolean).map(function (n) { var l = {id: C.id('l'), nom: n, adresse: '', capacite: 14, pleinAir: false, location: 0, note: ''}; d.lieux.push(l); return l.id; });
    (v.cours || []).forEach(function (c) {
      if (!texte(c.nom) || !/^\d{1,2}:\d{2}$/.test(c.debut || '')) return;
      var j = Math.round(+c.jour); if (!(j >= 1 && j <= 7)) return;
      d.cours.push({id: C.id('c'), nom: texte(c.nom), lieuId: ids[+c.lieu || 0] || ids[0] || '', jour: j, debut: c.debut.length === 4 ? '0' + c.debut : c.debut, duree: Math.max(15, Math.min(300, Math.round(+c.duree || 75))), capacite: Math.max(1, Math.min(200, Math.round(+c.capacite || 12))), niveau: 'Tous niveaux', actif: true, pauseVacances: true, debutPeriode: '', finPeriode: ''});
    });
    if (v.tarifs) Object.keys(v.tarifs).forEach(function (k) { var m = C.montant(v.tarifs[k]); if (m != null && m >= 0 && m <= 10000 && k in d.asso.tarifs) d.asso.tarifs[k] = m; });
    if (d.exemple) d.exemple = false;
    return {lieux: ids.length, cours: d.cours.length};
  };
  /* Pour le « test débutant » : mots techniques à ne pas voir en mode simple */
  C.JARGON = /\bJSON\b|\bjson\b|\.ics\b|[Mm]édiathèque|\bAcroForm\b|\bcaviard|\blocalStorage\b|\bIndexedDB\b|\bundefined\b|\bNaN\b|\bnull\b/;
})(typeof window !== 'undefined' ? window : globalThis);
