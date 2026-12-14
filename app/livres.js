/*
 * Un chemin vers Soi — livres et ressources gratuites de la bibliothèque
 * ------------------------------------------------------------------
 * Livres : chaque ISBN a été vérifié le 10 décembre 2026 sur une notice de libraire ou de bibliothèque.
 * Liens : fiche Open Library (couverture, résumé, éditions), Google Livres (aperçu quand l'éditeur le permet),
 * et texte intégral gratuit pour les livres du domaine public. Les résumés sont écrits pour le logiciel.
 * Ressources : fiches et documents gratuits d'autres organismes, à ouvrir sur leur site (droits d'auteur conservés).
 */
(function (racine) {
  'use strict';
  racine.CDS_CATEGORIES_LIVRES = {yoga: 'Yoga et Hatha yoga', respiration: 'Pranayama et respiration', meditation: 'Yoga nidra et méditation', textes: 'Textes anciens du yoga (gratuits)'};
  var L = [
    /* ---------- Gratuits (domaine public) ---------- */
    {id: 'l-science-souffle', titre: 'The Hindu-Yogi Science of Breath', auteur: 'Yogi Ramacharaka (W. W. Atkinson)', annee: 1904, cat: 'respiration', langue: 'en', gratuit: true,
      lire: 'https://www.gutenberg.org/ebooks/13402', resume: 'Un petit manuel ancien sur la respiration « complète » et les exercices de souffle tels qu’on les présentait en Occident au début du XXᵉ siècle. Intéressant pour l’histoire des pratiques.'},
    {id: 'l-hatha-atkinson', titre: 'Hatha Yoga, or the Yogi Philosophy of Physical Well-Being', auteur: 'Yogi Ramacharaka (W. W. Atkinson)', annee: 1904, cat: 'textes', langue: 'en', gratuit: true,
      lire: 'https://gallica.bnf.fr/ark:/12148/bpt6k69382c', resume: 'Hygiène de vie, respiration, relaxation et exercices : une vision du « hatha yoga » très marquée par son époque, numérisée par la Bibliothèque nationale de France.'},
    {id: 'l-raja-yoga', titre: 'A Series of Lessons in Raja Yoga', auteur: 'Yogi Ramacharaka (W. W. Atkinson)', annee: 1906, cat: 'textes', langue: 'en', gratuit: true,
      lire: 'https://www.gutenberg.org/ebooks/13656', resume: 'Leçons sur l’attention, la concentration et la connaissance de soi, dans l’esprit du raja yoga.'},
    {id: 'l-sutras', titre: 'The Yoga Sutras of Patanjali', auteur: 'Patañjali, traduction de Charles Johnston', annee: 1912, cat: 'textes', langue: 'en', gratuit: true,
      lire: 'https://www.gutenberg.org/ebooks/2526', resume: 'Le texte fondateur du yoga classique, en courts aphorismes, avec une interprétation de Charles Johnston.'},
    {id: 'l-hyp', titre: 'Hatha Yoga Pradipika', auteur: 'Svātmārāma, traduction de Pancham Sinh', annee: 1914, cat: 'textes', langue: 'en', gratuit: true,
      lire: 'https://sacred-texts.com/hin/hyp/', resume: 'L’un des plus anciens traités de hatha yoga (XVᵉ siècle) : postures, techniques de souffle et conseils de vie. À lire comme un texte historique.'},
    {id: 'l-mukerji', titre: 'The Doctrine and Practice of Yoga', auteur: 'A. P. Mukerji', annee: 1922, cat: 'textes', langue: 'en', gratuit: true,
      lire: 'https://www.gutenberg.org/ebooks/13300', resume: 'Une introduction ancienne à la théorie et à la pratique du yoga, écrite pour un public occidental.'},
    {id: 'l-jnana', titre: 'Jnâna Yoga, Part II : Seven Lectures', auteur: 'Swami Vivekananda', annee: 1907, cat: 'textes', langue: 'en', gratuit: true,
      lire: 'https://www.gutenberg.org/ebooks/72368', resume: 'Conférences du maître qui a fait connaître le yoga en Occident, sur la voie de la connaissance.'},
    {id: 'l-bosc', titre: 'Yoghisme et fakirisme hindous', auteur: 'Ernest Bosc', annee: 1913, cat: 'textes', langue: 'fr', gratuit: true,
      lire: 'https://gallica.bnf.fr/ark:/12148/bpt6k1177307f', resume: 'Un des premiers livres en français sur le yoga. À lire avec recul : il reflète les idées et les préjugés de son temps.'},
    {id: 'l-lumiere', titre: 'Lumière sur le yoga (Bible du yoga)', auteur: 'B. K. S. Iyengar', annee: 2009, editeur: 'J’ai lu', isbn: '9782290017388', cat: 'yoga', langue: 'fr',
      resume: 'L’ouvrage de référence de B. K. S. Iyengar : plus de 600 photos, la description détaillée des postures et du pranayama, et des programmes progressifs.'},
    {id: 'l-arbre', titre: 'L’arbre du yoga', auteur: 'B. K. S. Iyengar', annee: 2012, editeur: 'Buchet-Chastel', isbn: '9782283025765', cat: 'yoga', langue: 'fr',
      resume: 'Iyengar explique simplement sa vision du yoga, de la santé et de la vie quotidienne, sans entrer dans la technique des postures.'},
    {id: 'l-joyau', titre: 'Yoga, joyau de la femme', auteur: 'Geeta S. Iyengar', annee: 2012, editeur: 'Buchet-Chastel', isbn: '9782283025413', cat: 'yoga', langue: 'fr',
      resume: 'Une pratique du yoga pensée pour les femmes, avec des adaptations selon les âges et les moments de la vie.'},
    {id: 'l-japprends', titre: 'J’apprends le yoga', auteur: 'André Van Lysebeth', annee: 2004, editeur: 'J’ai lu', isbn: '9782290341735', cat: 'yoga', langue: 'fr',
      resume: 'Le grand classique en français pour débuter : postures expliquées pas à pas, respiration et conseils pour pratiquer chez soi.'},
    {id: 'l-encyclo', titre: 'Yoga : encyclopédie André Van Lysebeth', auteur: 'André Van Lysebeth', annee: 2016, editeur: 'Flammarion', isbn: '9782081376151', cat: 'yoga', langue: 'fr',
      resume: 'Les postures du hatha yoga présentées une à une avec illustrations : un bel outil pour préparer ses cours.'},
    {id: 'l-heart', titre: 'The Heart of Yoga', auteur: 'T. K. V. Desikachar', annee: 1999, editeur: 'Inner Traditions', isbn: '9780892817641', cat: 'yoga', langue: 'en',
      resume: 'Comment construire une pratique adaptée à chaque personne (âge, santé, mode de vie), avec les Yoga Sutras traduits et commentés.'},
    {id: 'l-anatomie', titre: 'Yoga : anatomie et mouvements (3ᵉ édition)', auteur: 'Leslie Kaminoff, Amy Matthews', annee: 2024, editeur: 'Vigot', isbn: '9782711426683', cat: 'yoga', langue: 'fr',
      resume: 'Ce qui se passe dans le corps pendant chaque posture : os, muscles et respiration, avec de nombreuses planches.'},
    {id: 'l-sans-degats', titre: 'Yoga sans dégâts !', auteur: 'Bernadette de Gasquet, Jean-Paul Bouteloup', annee: 2020, editeur: 'Marabout', isbn: '9782501149655', cat: 'yoga', langue: 'fr',
      resume: 'Placer son corps et sa respiration pour protéger le dos, le périnée et les articulations : un guide très utile pour enseigner à tous les publics.'},
    {id: 'l-senior', titre: 'Yoga senior', auteur: 'Bernadette de Gasquet', annee: 2019, editeur: 'Robert Laffont', isbn: '9782221241745', cat: 'yoga', langue: 'fr',
      resume: 'Des postures et enchaînements adaptés à l’avancée en âge, pour garder mobilité, équilibre et souffle.'},

    /* ---------- Respiration, méditation, relaxation ---------- */
    {id: 'l-respiration', titre: 'Respiration : anatomie, geste respiratoire', auteur: 'Blandine Calais-Germain', annee: 2005, editeur: 'Désiris', isbn: '9782907653985', cat: 'respiration', langue: 'fr',
      resume: 'Les mécanismes de la respiration expliqués et dessinés, avec de nombreux exercices pour sentir et varier son souffle.'},
    {id: 'l-nidra', titre: 'Yoga Nidra', auteur: 'Swami Satyananda Saraswati', annee: 2017, editeur: 'Yoga Publications Trust', isbn: '9788185787121', cat: 'meditation', langue: 'en',
      resume: 'Le livre de référence sur le yoga nidra tel que l’a structuré Satyananda, avec des textes de séances complètes.'},
    {id: 'l-nidra-bonnasse', titre: 'Yoga Nidra Meditation', auteur: 'Pierre Bonnasse', annee: 2017, editeur: 'Inner Traditions', isbn: '9781620556771', cat: 'meditation', langue: 'en',
      resume: 'Une approche du yoga nidra par un enseignant français, avec protocoles et séances à pratiquer.'},

    /* ---------- Massage ---------- */
  ];
  var R = [
    {id: 'r-mobilesport', titre: 'Yoga — brochure avec 6 séquences', source: 'mobilesport.ch (Office fédéral du sport, Suisse)', cat: 'yoga', type: 'PDF',
      url: 'https://www.mobilesport.ch/wp-content/uploads/2016/02/Yoga_f.pdf', note: 'Postures debout, renforcement, équilibres, étirements et détente, avec photos et conseils.'},
    {id: 'r-mobilesport-top10', titre: 'Yoga — fiches des 10 postures principales', source: 'mobilesport.ch', cat: 'yoga', type: 'PDF',
      url: 'https://www.mobilesport.ch/assets/lbwp-cdn/mobilesport/files/2016/02/Yoga_Fiches_Top_10.pdf', note: 'Une fiche illustrée par posture, avec les points d’attention.'},
    {id: 'r-mobilesport-affiche', titre: 'Yoga — affiche des 6 séquences (A3)', source: 'mobilesport.ch', cat: 'yoga', type: 'PDF',
      url: 'https://www.mobilesport.ch/wp-content/uploads/2016/02/Yoga_Affiche_6_sequences.pdf', note: 'Six enchaînements de 15 minutes sur une affiche à imprimer.'},
    {id: 'r-protocole', titre: 'Protocole commun de yoga (en français)', source: 'Gouvernement de l’Inde, Journée internationale du yoga', cat: 'yoga', type: 'PDF',
      url: 'https://mea.gov.in/images/yoga-protocol-French-16.pdf', note: 'Histoire, principes et un enchaînement complet décrit pas à pas.'},
    {id: 'r-nancy', titre: 'Yoga : une première séquence (lycée)', source: 'Académie de Nancy-Metz, EPS', cat: 'yoga', type: 'Page',
      url: 'https://sites.ac-nancy-metz.fr/eps/wp/?p=4281', note: 'Leçons, fiches de postures, fiches de relaxation et de respiration.'},
    {id: 'r-biblio-orleans', titre: 'Bibliographie pour se former au yoga', source: 'Académie d’Orléans-Tours', cat: 'yoga', type: 'PDF',
      url: 'https://pedagogie.ac-orleans-tours.fr/documents/pdf/13_bibliographie_formation_yoga_2022.pdf', note: 'Une liste de livres classés par thème (postures, respiration, méditation, anatomie).'},
    {id: 'r-joga', titre: 'Images de hatha yoga du Joga Pradīpikā (XIXᵉ s.)', source: 'The Public Domain Review', cat: 'textes', type: 'Page',
      url: 'https://publicdomainreview.org/collection/hatha-yoga-images-from-the-joga-pradipika/', note: 'Peintures anciennes de postures, dans le domaine public.'}
  ];
  racine.CDS_CATEGORIES_RESSOURCES = {yoga: 'Yoga', textes: 'Histoire du yoga'};
  racine.CDS_LIVRES = L;
  racine.CDS_RESSOURCES = R;
  /* Liens d'un livre */
  racine.CDS_LIENS_LIVRE = function (l) {
    var isbn = String(l.isbn || '').replace(/[^0-9X]/gi, '');
    return {
      couverture: isbn ? 'https://covers.openlibrary.org/b/isbn/' + isbn + '-M.jpg?default=false' : '',
      fiche: isbn ? 'https://openlibrary.org/isbn/' + isbn : (l.page || ''),
      google: isbn ? 'https://books.google.com/books?vid=ISBN' + isbn : '',
      lire: l.lire || ''
    };
  };
  /* ISBN-13 valide (clé de contrôle) */
  racine.CDS_ISBN_VALIDE = function (isbn) {
    var s = String(isbn || '').replace(/[^0-9X]/gi, '').toUpperCase();
    if (s.length === 13) { var t = 0; for (var i = 0; i < 13; i++) t += (+s[i]) * (i % 2 ? 3 : 1); return t % 10 === 0; }
    if (s.length === 10) { var u = 0; for (var j = 0; j < 10; j++) u += (s[j] === 'X' ? 10 : +s[j]) * (10 - j); return u % 11 === 0; }
    return false;
  };
})(typeof window !== 'undefined' ? window : globalThis);
