/*
 * Un chemin vers Soi — 1.27.0 : la visite parlée (contenu et règles, sans interface, testé sous Node)
 *   Une présentation courte, puis un chapitre par grande partie du logiciel.
 *   Chaque étape : la rubrique à ouvrir (vue, onglet), ce qu'il faut entourer (cible), le texte lu à voix haute.
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT) return;

  /* Réglages : au démarrage (la première fois seulement par défaut), vitesse de la voix, son, nouveautés */
  C.REGLAGES_DEFAUT.visite = {auDemarrage: false, vitesse: 1, son: true, nouveautes: true, voix: '', motFetes: true};
  if (C.BORNES_REGLAGES) C.BORNES_REGLAGES['visite.vitesse'] = [0.6, 1.6, 0.1];

  var N = 'nav'; /* cible spéciale : le bouton de la rubrique dans le menu de gauche */
  C.VISITE_CHAPITRES = [
    {id: 'presentation', titre: 'À quoi sert le logiciel', resume: 'Le logiciel en bref', etapes: [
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

  /* =================================================================== 1.28 : le mot de Noël et la voix la plus naturelle */
  /* Message de Didier, lu avant la présentation, du 1er décembre au 6 janvier, une seule fois par hiver */
  C.MOT_FETES = {
    titre: 'Un petit mot pour toi, {prenom}',
    signature: 'Didier',
    paragraphes: [
      'Bonjour {prenom} ! Avant de commencer, prends une grande inspiration… et expire doucement.',
      'Didier te souhaite un très joyeux Noël, plein de douceur, de sérénité et de belles rencontres.',
      'Il t’a préparé un petit cadeau : un carnet de bord pour l’association, qui se range tout seul et ne perd jamais rien. Il a été fait pour toi, pour que tu passes moins de temps sur les papiers et plus de temps sur ton tapis, avec tes élèves, un souffle à la fois.',
      'Et pour la fin de l’année, Didier t’adresse ses meilleurs vœux : que la nouvelle année t’apporte la santé, l’équilibre et beaucoup de joie.',
      'Maintenant, installe-toi confortablement : je te fais la visite.'
    ]
  };
  /* Hiver concerné (2026 pour décembre 2026 et janvier 2027), ou '' hors de la période */
  C.hiverFetes = function (auj) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(auj || ''))) return '';
    var a = +auj.slice(0, 4), md = auj.slice(5);
    if (md >= '12-01') return String(a);
    if (md <= '01-06') return String(a - 1);
    return '';
  };
  C.prenomVisite = function (d) {
    var r = C.reglages(d || {}), p = (r.bienvenue && r.bienvenue.prenom) || String(((d || {}).asso || {}).responsable || '').trim().split(/\s+/)[0];
    return p || 'Sarah';
  };
  C.motFetesActif = function (d, auj, dejaEntendu) {
    var h = C.hiverFetes(auj);
    if (!h || C.reglages(d || {}).visite.motFetes === false) return '';
    return dejaEntendu === h ? '' : h;
  };
  C.chapitreMotFetes = function (d) {
    var p = C.prenomVisite(d), r = function (t) { return t.replace(/\{prenom\}/g, p); };
    return {id: 'mot', titre: r(C.MOT_FETES.titre), resume: 'De la part de ' + C.MOT_FETES.signature, fete: true,
      etapes: C.MOT_FETES.paragraphes.map(function (t) { return {vue: 'tableau', texte: r(t), fete: true}; })};
  };
  /* Découpe un texte en phrases pour une lecture plus naturelle : une pause après chaque phrase, plus longue après « … » */
  C.phrasesVoix = function (texte) {
    var t = String(texte || '').replace(/\s+/g, ' ').trim(); if (!t) return [];
    var out = [], re = /[^.!?…:]+(?:\.\.\.|…|[.!?:]+)?/g, m;
    while ((m = re.exec(t))) { var x = m[0].trim(); if (!x) continue; var fin = /(…|\.\.\.)$/.test(x) ? 900 : /:$/.test(x) ? 350 : /[.!?]$/.test(x) ? 450 : 200; out.push({texte: x.replace(/\s*:$/, ','), pause: fin}); }
    return out;
  };
  /* Classement des voix : les voix « naturelles » (neuronales) d'abord, puis les meilleures voix françaises connues */
  var BONNES = [[/natural|neural|online|naturelle/i, 100], [/denise|eloise|vivienne|henri|remy|rémy|jérôme|josephine|brigitte/i, 70], [/am[ée]lie|aur[ée]lie|audrey|marie|thomas|jacques/i, 45], [/google/i, 40], [/julie/i, 35], [/hortense/i, 30], [/paul/i, 20]];
  C.scoreVoix = function (v) {
    if (!v || !/^fr/i.test(String(v.lang || '').replace('_', '-'))) return -1;
    var n = String(v.name || ''), s = 0;
    BONNES.forEach(function (b) { if (b[0].test(n)) s = Math.max(s, b[1]); });
    if (/^fr[-_]FR/i.test(v.lang)) s += 10; else if (/^fr[-_](CA|BE|CH)/i.test(v.lang)) s += 4;
    if (/compact|eloquence|grandma|grandpa|bad news|bells|bubbles|cellos|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|ralph|kathy|princess/i.test(n)) s -= 80;
    return s;
  };
  C.meilleureVoix = function (voix, choisie) {
    var l = (voix || []).filter(function (v) { return C.scoreVoix(v) >= 0; });
    if (choisie) { var c = l.filter(function (v) { return v.name === choisie; })[0]; if (c) return c; }
    return l.slice().sort(function (a, b) { return C.scoreVoix(b) - C.scoreVoix(a) || String(a.name).localeCompare(String(b.name)); })[0] || null;
  };
  /* =================================================================== 1.29 : un bouton « Suivant » entre les parties, durées annoncées */
  /* Ordre des parties : le mot de Noël (s'il y en a un), la présentation, puis les chapitres */
  C.chapitreSuivantVisite = function (id) {
    if (id === 'mot') return 'presentation';
    if (id === 'nouveautes') return null;
    var l = C.VISITE_CHAPITRES.map(function (c) { return c.id; }), k = l.indexOf(id);
    return k >= 0 && k < l.length - 1 ? l[k + 1] : null;
  };
  /* Durée annoncée à l'écran : environ 13,3 caractères par seconde (voix à 0,95), les respirations et 1 s par changement d'écran */
  C.dureeAnnonceeVisite = function (ch, vitesse) {
    var v = +vitesse; if (!isFinite(v) || v <= 0) v = 1; v = Math.max(0.6, Math.min(1.6, v));
    return Math.round((ch && ch.etapes || []).reduce(function (s, e) {
      return s + String(e.texte || '').length / (14 * 0.95 * v) + C.phrasesVoix(e.texte).reduce(function (a, p) { return a + p.pause; }, 0) / 1000 + 1;
    }, 0));
  };
  C.texteDureeVisite = function (sec) {
    sec = Math.max(0, Math.round(+sec || 0));
    if (sec < 55) return Math.max(5, Math.round(sec / 5) * 5) + ' s';
    var t = Math.round(sec / 30) * 30, m = Math.floor(t / 60), r = t % 60;
    return m + ' min' + (r ? ' ' + r : '');
  };
  /* =================================================================== 1.30 : rubriques affichées (cacher pour l'instant ce qu'on n'utilise pas) */
  C.REGLAGES_DEFAUT.rubriques = {masquees: ''};
  /* Toujours visibles, pour ne jamais se retrouver bloqué */
  C.RUBRIQUES_FIXES = ['tableau', 'accueil', 'reglages', 'aide', 'sauvegarde', 'outils'];
  C.rubriquesMasquees = function (d) {
    var t = String(((C.reglages(d || {}).rubriques) || {}).masquees || ''), vu = {};
    return t.split(',').map(function (x) { return x.trim(); }).filter(function (x) {
      if (!/^[a-z0-9]{2,30}$/.test(x) || C.RUBRIQUES_FIXES.indexOf(x) >= 0 || vu[x]) return false; vu[x] = 1; return true;
    });
  };
  C.rubriqueMasquee = function (d, vue) { return C.rubriquesMasquees(d).indexOf(vue) >= 0; };
  C.masquerRubrique = function (d, vue, masquer) {
    if (!/^[a-z0-9]{2,30}$/.test(String(vue || ''))) throw new Error('Rubrique inconnue');
    if (masquer && C.RUBRIQUES_FIXES.indexOf(vue) >= 0) throw new Error('Cette rubrique reste toujours affichée');
    var avant = C.rubriquesMasquees(d);
    if (masquer && avant.indexOf(vue) >= 0) return avant;
    var l = avant.filter(function (x) { return x !== vue; });
    if (masquer) { if (l.length >= 60) throw new Error('Trop de rubriques cachées'); l.push(vue); }
    C.regler(d, 'rubriques.masquees', l.join(','));
    return l;
  };
  C.toutAfficher = function (d) { C.regler(d, 'rubriques.masquees', ''); return []; };
  /* Mode simple : une grande rubrique disparaît seulement si toutes ses parties sont cachées */
  C.rubriqueSimpleVisible = function (d, cle) {
    var m = (C.MENU_SIMPLE || []).filter(function (x) { return x.cle === cle; })[0];
    if (!m || !m.vues.length || cle === 'accueil') return true;
    var mq = C.rubriquesMasquees(d);
    return m.vues.some(function (v) { return mq.indexOf(v) < 0; });
  };
  /* Visite parlée : on ne parle pas des rubriques cachées */
  C.etapesVisibles = function (d, ch) {
    var mq = C.rubriquesMasquees(d);
    return ((ch && ch.etapes) || []).filter(function (e) { return !e.vue || mq.indexOf(e.vue) < 0; });
  };
  C.chapitreSuivantVisible = function (d, id) {
    var n = C.chapitreSuivantVisite(id), garde = 0;
    while (n && garde++ < 20) { if (C.etapesVisibles(d, C.chapitreVisite(n)).length) return n; n = C.chapitreSuivantVisite(n); }
    return null;
  };
  /* =================================================================== 1.31 : la page « Les versions » (résumé court de chaque version) */
  C.RESUME_VERSIONS = {
    '1.33.0': ['Icône sur le Bureau', 'icône du logiciel sur le Bureau et dans le menu Démarrer, proposée au premier lancement'],
    '1.32.0': ['Appel sur l’iPhone et budget', 'en-tête avec logo et coordonnées, appel sur l’iPhone, cartes à QR code, réinscriptions, budget et trésorerie'],
    '1.31.0': ['Les versions', 'cette page : toutes les versions du logiciel, en bref'],
    '1.30.0': ['Visite à la carte', 'bouton « Passer » dans la visite, bouton « Visite » toujours en haut, rubriques à afficher ou cacher'],
    '1.29.0': ['Visite à son rythme', 'bouton « Suivant » entre les parties de la visite, durées justes'],
    '1.28.0': ['Le mot de Noël', 'message de Didier avant la visite, voix plus naturelle, choix de la voix'],
    '1.27.0': ['La visite parlée', 'une voix présente le logiciel en 9 chapitres, proposée au premier démarrage'],
    '1.26.0': ['Prestataires, factures et voiture', 'dossier des sauvegardes au choix, intervenants et prestataires, factures et devis, dépenses à payer, trajets et indemnités kilométriques'],
    '1.25.0': ['Subventions et grand contrôle', 'dossiers de subvention, lettre du mois, parrainage, Chèques-Vacances et Pass’Sport, météo des cours en plein air, musique des séances'],
    '1.24.0': ['Les visios', 'visios Google Meet ou par lien, envoi et rappels, essai de la caméra et du micro'],
    '1.23.0': ['Photos et vidéos', 'photo d’identité des adhérents, photothèque, vidéothèque et vidéos filmées à la webcam'],
    '1.22.0': ['Un nouveau nom', 'le logiciel s’appelle « Un chemin vers Soi » (avant : Le Carnet de Soi)'],
    '1.21.0': ['Créer ses fiches', 'créateur de fiches d’exercice, documents récupérés sur Internet, images libres, favoris'],
    '1.20.0': ['Bienvenue', 'fenêtre de bienvenue à l’ouverture, fenêtre agrandie, plein écran'],
    '1.19.0': ['Lettres aux mairies', 'demander une salle ou un gîte, 8 lettres types, suivi des demandes'],
    '1.18.0': ['Statistiques du site', 'visiteurs et pages vues du site internet, croisés avec les inscriptions'],
    '1.17.0': ['Les échéances', 'tout ce qui arrive à échéance au même endroit : matériel, abonnements, adhésions'],
    '1.16.0': ['Sauvegarde à la fermeture', 'sauvegarde automatique en fermant le logiciel ou une fiche'],
    '1.15.0': ['Suivi des envois', 'envois groupés et sondages suivis, réponses pointées, bilan des messages'],
    '1.14.0': ['Contacter', 'mail, SMS et WhatsApp depuis le logiciel, sondages, carnet d’adresses'],
    '1.13.0': ['Inscriptions par Google Sheet', 'les inscriptions d’une feuille Google lues toutes seules, places restantes'],
    '1.12.1': ['Le logo', 'le logo de l’association sur l’accueil et les PDF'],
    '1.12.0': ['Les options', 'paiement HelloAsso, yoga thérapie et assistant à cocher ou non'],
    '1.11.0': ['Organiser un stage', 'organisation des stages, prix conseillé, repas, usure du matériel'],
    '1.10.0': ['Le matériel', 'le matériel du Hatha yoga et l’inventaire de l’association'],
    '1.9.0': ['Recentré sur le yoga', 'rubrique « Le yoga », le Hatha yoga, nouvelles fiches'],
    '1.8.0': ['WhatsApp', 'bouton WhatsApp sur chaque fiche, messages prêts, « Besoin d’aide ? »'],
    '1.7.1': ['Calendrier peaufiné', 'séances déplacées, glisser-déposer, impression, agenda relié'],
    '1.7.0': ['Un seul calendrier', 'cours, accompagnements, stages et formations ensemble, Google Agenda ou Outlook'],
    '1.6.0': ['Le mode simple', 'grandes rubriques, assistants pas à pas, bouton Annuler, mode entraînement'],
    '1.5.0': ['Un nouvel accueil', 'accueil dans le style du site, impression et numérisation, réglages complets'],
    '1.4.0': ['Réservations', 'liste d’attente des cours, rappels, import HelloAsso, relevé bancaire, mode « en cours »'],
    '1.3.0': ['La bibliothèque', 'fiches illustrées, livres, ressources gratuites'],
    '1.2.0': ['Éditeur et publication', 'éditeur de flyers enrichi, Studio PDF, publication sur le site et les réseaux'],
    '1.1.0': ['Les flyers', 'modèles de flyers, impression, distribution'],
    '1.0.0': ['Première version', 'adhérents, planning, cartes et paiements, accompagnements, stages, association']
  };
  /* Liste des versions, de la plus récente à la plus ancienne : numéro, date, titre, résumé court, détail du journal */
  C.listeVersions = function (journal) {
    return (journal || []).filter(function (e) { return e && e.version; }).map(function (e) {
      var r = C.RESUME_VERSIONS[e.version];
      var premiere = String((e.lignes || [])[0] || '').split(/[.:(]/)[0].trim();
      return {version: e.version, date: e.date || '', titre: r ? r[0] : premiere || 'Version ' + e.version, resume: r ? r[1] : '', lignes: (e.lignes || []).slice(), majeure: /\.0$/.test(e.version)};
    });
  };
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'visite-parlee'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'versions', q: 'Qu’est-ce qui a changé dans le logiciel ?', mots: 'versions nouveautes historique mise a jour changements journal', etapes: ['Outils › « Les versions » (ou Plus d’outils › Les versions en mode simple) : chaque version en une ligne, la plus récente en haut.', '« Voir le détail » sous une version donne la liste complète de ce qui a changé.'], aller: {vue: 'versions'}},
    {id: 'visite-parlee', q: 'Comment revoir la visite parlée ?', mots: 'visite parlee voix presentation decouvrir tutoriel apprendre demarrage', etapes: ['Aide › carte « Visite parlée » : « La présentation » ou « Choisir un chapitre ».', 'Cochez « Proposer la visite à chaque démarrage » pour la retrouver à chaque ouverture.'], aller: {vue: 'aide'}});
})(typeof window !== 'undefined' ? window : globalThis);
