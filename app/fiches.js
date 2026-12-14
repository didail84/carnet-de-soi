/*
 * Un chemin vers Soi — fiches de la bibliothèque (textes originaux)
 * ------------------------------------------------------------------
 * Rédigées pour l'association en décembre 2026, à relire et adapter par l'enseignante
 * avant de les distribuer. Pratiques douces et générales : jamais un avis médical.
 */
(function (racine) {
  'use strict';
  var PRECAUTION = 'Ces pratiques ne remplacent pas un avis médical. En cas de douleur, de grossesse, de problème cardiaque, de tension non suivie ou d’opération récente, demandez l’avis de votre médecin et prévenez l’enseignante.';
  racine.CDS_CATEGORIES_FICHES = {yoga: 'Hatha yoga : postures et séances', respiration: 'Pranayama (respiration yogique)', relaxation: 'Relaxation et méditation yoguiques', tradition: 'Tradition et philosophie du yoga'};
  /* Catégories retirées en 1.9 (massages, mode de vie) : une fiche personnelle qui les porte encore est rangée en « yoga ». */
  racine.CDS_CATEGORIES_RETIREES = {massage: 'yoga', vie: 'yoga'};
  racine.CDS_PRECAUTION = PRECAUTION;
  racine.CDS_FICHES = [
    {id: 'fi-hatha', poses: ['montagne', 'tailleur', 'savasana'], cat: 'tradition', titre: 'Le Hatha yoga en quelques mots', public: 'Tous', duree: 'Lecture 5 min',
      intro: 'Le Hatha yoga est la forme de yoga la plus pratiquée en Occident. Il associe des postures tenues avec attention, une respiration consciente et des temps de détente. Le mot « hatha » évoque l’union de deux énergies complémentaires, souvent décrites comme le soleil et la lune.',
      sections: [
        {t: 'Ce que l’on fait pendant un cours', l: ['Un temps d’arrivée pour poser la journée et sentir sa respiration.', 'Un réveil des articulations, en douceur.', 'Des postures debout, assises et allongées, adaptées à chacun.', 'Des exercices de respiration.', 'Une relaxation finale, allongé, pour laisser le corps intégrer la séance.']},
        {t: 'L’esprit de la pratique', l: ['On ne force pas : la posture s’adapte au corps, pas l’inverse.', 'On observe plutôt qu’on ne juge : chaque jour est différent.', 'Le souffle guide le mouvement : s’il devient court, on relâche.', 'Les supports (coussin, brique, sangle, couverture) sont des alliés, pas des aveux de faiblesse.']},
        {t: 'Venir au cours', l: ['Une tenue souple, des chaussettes pour la relaxation, un plaid si vous êtes frileux.', 'Éviter un repas copieux dans les deux heures qui précèdent.', 'Prévenir l’enseignante de toute douleur, grossesse ou opération récente.']}
      ]},
    {id: 'fi-salutation', poses: ['bras_leves', 'pince_debout', 'chat', 'vache', 'enfant'], cat: 'yoga', titre: 'Salutation au soleil, version douce', public: 'Tous niveaux', duree: '5 à 10 min',
      intro: 'Un enchaînement qui réveille tout le corps en quelques minutes. Cette version douce se fait en partie à genoux et peut être répétée deux à six fois, à votre rythme.',
      sections: [
        {t: 'L’enchaînement', o: true, l: ['Debout, pieds parallèles, mains jointes devant la poitrine. Inspirez et expirez calmement.', 'Inspirez : levez les bras au-dessus de la tête, sans cambrer le bas du dos.', 'Expirez : penchez-vous en avant, genoux fléchis, mains vers le sol ou sur les tibias.', 'Inspirez : allongez le dos à mi-hauteur, mains sur les cuisses.', 'Expirez : posez les mains au sol et les genoux sur le tapis, à quatre pattes.', 'Inspirez : creusez légèrement le dos, regard devant (la vache). Expirez : arrondissez le dos (le chat).', 'Expirez : asseyez-vous sur les talons, bras allongés devant (posture de l’enfant). Trois respirations.', 'Revenez à quatre pattes, rentrez les orteils et montez doucement en pince debout, genoux fléchis.', 'Inspirez : déroulez le dos vertèbre par vertèbre et levez les bras. Expirez : mains devant la poitrine.']},
        {t: 'Conseils', l: ['Le souffle donne le tempo : si vous êtes essoufflé, faites une pause dans la posture de l’enfant.', 'Gardez toujours les genoux souples en flexion avant.', 'Le matin, elle remplace très bien une tasse de café !']}
      ]},
    {id: 'fi-dos', poses: ['genoux_poitrine', 'pont', 'chat', 'enfant', 'sphinx', 'torsion_allongee'], cat: 'yoga', titre: 'Dix minutes pour le dos', public: 'Tous, en particulier les personnes assises toute la journée', duree: '10 min',
      intro: 'Une petite routine à faire chez soi, sur un tapis ou un tapis de sol épais, pour mobiliser la colonne en douceur et relâcher les tensions accumulées.',
      sections: [
        {t: 'La routine', o: true, l: ['Allongé sur le dos, genoux pliés : respirez dans le ventre pendant une minute.', 'Ramenez les genoux vers la poitrine et faites de petits cercles avec le bassin (1 min).', 'Pieds au sol, basculez doucement les genoux à droite puis à gauche, comme un essuie-glace (1 min).', 'Demi-pont : à l’inspiration, montez le bassin ; à l’expiration, redescendez vertèbre par vertèbre (6 fois).', 'À quatre pattes : chat-vache au rythme du souffle (8 fois).', 'Posture de l’enfant, front sur un coussin (1 min).', 'Allongé sur le ventre, avant-bras au sol : le sphinx, épaules basses (5 respirations).', 'Retour sur le dos, torsion allongée de chaque côté (1 min par côté).', 'Une minute de repos, les jambes posées sur une chaise.']},
        {t: 'À retenir', l: ['Aucun mouvement ne doit réveiller une douleur vive : diminuez l’amplitude.', 'La régularité compte plus que la durée : dix minutes chaque jour valent mieux qu’une heure par mois.']}
      ]},
    {id: 'fi-chaise', poses: ['chaise_assis'], cat: 'yoga', titre: 'Yoga sur chaise', public: 'Seniors, personnes à mobilité réduite, pause au bureau', duree: '15 min',
      intro: 'Tout le monde peut pratiquer le yoga, même sans se mettre au sol. Prenez une chaise stable, sans roulettes, et asseyez-vous au bord, pieds bien à plat.',
      sections: [
        {t: 'Les exercices', o: true, l: ['Assis droit : trois respirations lentes, une main sur le ventre.', 'Épaules : montez-les vers les oreilles à l’inspiration, relâchez-les à l’expiration (5 fois).', 'Nuque : inclinez doucement l’oreille vers l’épaule, de chaque côté, sans forcer.', 'Chat-vache assis : mains sur les genoux, arrondissez puis ouvrez le dos (6 fois).', 'Torsion : main droite sur le genou gauche, tournez doucement vers la gauche, puis de l’autre côté.', 'Flexion latérale : un bras au-dessus de la tête, penchez-vous sur le côté (3 respirations par côté).', 'Chevilles : faites des cercles avec chaque pied.', 'Étirement des jambes : jambe tendue devant, talon au sol, buste allongé vers l’avant.', 'Fin : les yeux fermés, mains sur les cuisses, une minute de calme.']},
        {t: 'Sécurité', l: ['Chaise contre un mur si besoin.', 'Se relever lentement en fin de séance.']}
      ]},
    {id: 'fi-enfants', poses: ['arbre', 'chat', 'chien', 'enfant'], cat: 'yoga', titre: 'Le yoga des enfants', public: 'Enfants de 4 à 10 ans, avec un adulte', duree: '15 à 20 min',
      intro: 'Pour les enfants, le yoga est un jeu : on imite les animaux, on raconte une histoire et on apprend à se poser. Pas de performance, juste du plaisir et de l’attention.',
      sections: [
        {t: 'Une petite histoire à mimer', o: true, l: ['Le matin, la montagne se réveille : debout, bien droit, les bras le long du corps.', 'Le soleil se lève : on monte les bras très haut en respirant.', 'Le chat s’étire : à quatre pattes, on fait le dos rond puis le dos creux en miaulant.', 'Le chien s’étire à son tour : les fesses vers le ciel (chien tête en bas, genoux pliés).', 'Le serpent sort au soleil : allongé sur le ventre, on se redresse en soufflant « sssss ».', 'L’arbre pousse dans la forêt : en équilibre sur un pied, l’autre pied contre la cheville ou le mollet.', 'Le papillon bat des ailes : assis, plantes des pieds jointes, on bat des genoux.', 'La nuit tombe : allongé, une peluche sur le ventre qui monte et descend avec la respiration.']},
        {t: 'Conseils pour les parents', l: ['Séances courtes, avant que l’attention ne retombe.', 'Laisser l’enfant inventer ses propres animaux.', 'Ne jamais forcer une posture.']}
      ]},
    {id: 'fi-abdo', poses: ['savasana', 'respiration'], cat: 'respiration', titre: 'La respiration abdominale', public: 'Tous', duree: '5 min',
      intro: 'C’est la base de toute la pratique : une respiration lente, qui part du ventre et laisse les épaules tranquilles. Elle aide beaucoup de personnes à se sentir plus calmes.',
      sections: [
        {t: 'Pas à pas', o: true, l: ['Allongez-vous sur le dos, genoux pliés, ou asseyez-vous confortablement.', 'Posez une main sur le ventre, l’autre sur la poitrine.', 'Inspirez par le nez : laissez le ventre se gonfler doucement sous la main, la poitrine bouge peu.', 'Expirez par le nez ou la bouche entrouverte : le ventre redescend.', 'Allongez petit à petit l’expiration, sans forcer.', 'Continuez cinq minutes, en observant simplement le mouvement.']},
        {t: 'Astuce', l: ['Un livre posé sur le ventre aide les débutants à sentir le mouvement.', 'Si la tête tourne, reprenez une respiration naturelle.']}
      ]},
    {id: 'fi-carree', poses: ['respiration'], cat: 'respiration', titre: 'Respiration carrée et cohérence cardiaque', public: 'Adultes et adolescents', duree: '3 à 5 min',
      intro: 'Deux exercices simples, utilisés par de nombreuses personnes pour retrouver le calme avant un moment stressant : un examen, une réunion, le coucher.',
      sections: [
        {t: 'La respiration carrée', o: true, l: ['Inspirez en comptant jusqu’à 4.', 'Gardez l’air en comptant jusqu’à 4, sans crispation.', 'Expirez en comptant jusqu’à 4.', 'Restez poumons vides en comptant jusqu’à 4.', 'Recommencez 5 à 8 fois. Si la rétention est inconfortable, réduisez à 3 temps.']},
        {t: 'La cohérence cardiaque', o: true, l: ['Asseyez-vous, dos droit, pieds au sol.', 'Inspirez pendant 5 secondes, expirez pendant 5 secondes : six respirations par minute.', 'Continuez pendant 5 minutes, idéalement trois fois par jour (matin, midi, fin d’après-midi).', 'Une application ou une vidéo avec une bulle qui monte et descend peut servir de guide.']},
        {t: 'Prudence', l: ['Pas de rétention du souffle en cas de grossesse, de tension élevée ou de problème cardiaque.']}
      ]},
    {id: 'fi-alternee', poses: ['tailleur'], cat: 'respiration', titre: 'La respiration alternée (Nadi Shodhana)', public: 'Pratiquants réguliers', duree: '5 min',
      intro: 'Un exercice classique du yoga : on respire par une narine puis par l’autre. Il est souvent pratiqué avant la méditation pour son effet apaisant et équilibrant.',
      sections: [
        {t: 'Pas à pas', o: true, l: ['Asseyez-vous, dos droit, épaules détendues.', 'Main droite : pliez l’index et le majeur ; le pouce fermera la narine droite, l’annulaire la narine gauche.', 'Fermez la narine droite, inspirez par la gauche.', 'Fermez la gauche, ouvrez la droite, expirez par la droite.', 'Inspirez par la droite, fermez-la, expirez par la gauche. C’est un cycle.', 'Faites 6 à 10 cycles, lentement, sans retenir le souffle.', 'Terminez par quelques respirations naturelles, les yeux fermés.']},
        {t: 'À éviter', l: ['Ne pas pratiquer avec le nez bouché : préférez la respiration abdominale.']}
      ]},
    {id: 'fi-bodyscan', poses: ['savasana'], cat: 'relaxation', titre: 'Relaxation guidée : le voyage dans le corps', public: 'Tous', duree: '15 à 20 min',
      intro: 'Un texte à lire lentement, à voix douce, pour guider une relaxation allongée. Laissez de longues pauses entre les phrases.',
      sections: [
        {t: 'Le texte', l: ['Installez-vous sur le dos, les bras le long du corps, les paumes vers le ciel. Couvrez-vous si besoin. Fermez les yeux.', 'Sentez le poids du corps qui se dépose sur le sol… Le sol vous porte entièrement.', 'Portez votre attention sur les pieds… les orteils… la plante des pieds… les talons. Laissez-les devenir lourds.', 'Remontez dans les chevilles, les mollets, les genoux… Les jambes se relâchent.', 'Les cuisses, le bassin… Le bas du dos s’étale sur le sol.', 'Le ventre se soulève et redescend tout seul, au rythme de la respiration.', 'La poitrine, les épaules qui s’éloignent des oreilles… les bras, les mains, chaque doigt.', 'La nuque, la mâchoire qui se desserre, la langue qui se pose, les joues, les paupières, le front qui s’élargit.', 'Tout le corps est là, détendu, posé… Restez quelques minutes dans ce calme.', 'Pour revenir : respirez plus profondément, bougez les doigts et les pieds, étirez-vous, roulez sur le côté et prenez le temps avant de vous asseoir.']},
        {t: 'Conseils', l: ['Un coussin sous les genoux soulage le bas du dos.', 'S’endormir n’est pas un échec : c’est que le corps en avait besoin.']}
      ]},
    {id: 'fi-nidra', poses: ['savasana'], cat: 'relaxation', titre: 'Découvrir le yoga nidra', public: 'Adultes', duree: '20 à 30 min',
      intro: 'Le yoga nidra, parfois appelé « sommeil yogique », est une relaxation profonde guidée par la voix, pratiquée allongé. On reste à la frontière entre la veille et le sommeil.',
      sections: [
        {t: 'Le déroulement habituel', o: true, l: ['Installation confortable et prise de conscience du corps posé.', 'Choix d’une intention simple, formulée au présent (par exemple : « je suis calme »).', 'Rotation de la conscience : la voix nomme rapidement les parties du corps, l’attention les suit.', 'Observation du souffle, parfois en comptant les respirations à rebours.', 'Sensations contrastées : lourd et léger, chaud et frais.', 'Visualisations paisibles (un paysage, une lumière).', 'Retour de l’intention, puis retour progressif au mouvement.']},
        {t: 'Pour qui ?', l: ['Les personnes fatiguées, stressées, ou qui ont du mal à « décrocher ».', 'Il se pratique sans aucune souplesse particulière.']}
      ]},
    {id: 'fi-meditation', poses: ['tailleur'], cat: 'relaxation', titre: 'Méditer cinq minutes par jour', public: 'Débutants', duree: '5 min',
      intro: 'Méditer, ce n’est pas faire le vide : c’est remarquer où va l’attention et la ramener, encore et encore, sans s’en vouloir.',
      sections: [
        {t: 'Pas à pas', o: true, l: ['Choisissez un moment fixe (après le café, avant le coucher) et réglez un minuteur sur 5 minutes.', 'Asseyez-vous sur une chaise ou un coussin, dos droit mais pas raide.', 'Fermez les yeux ou baissez le regard.', 'Sentez l’air qui entre et sort par les narines.', 'Quand une pensée arrive, notez simplement « pensée » et revenez au souffle.', 'À la sonnerie, ouvrez les yeux et prenez un instant avant de vous lever.']},
        {t: 'Encouragements', l: ['Un esprit agité est normal : chaque retour au souffle est un exercice réussi.', 'Augmentez de 2 minutes quand 5 minutes deviennent faciles.']}
      ]},
    {id: 'fi-matin', poses: ['soleil', 'bras_leves', 'flexion_laterale'], cat: 'yoga', titre: 'Une routine de yoga du matin', public: 'Tous', duree: '10 à 15 min',
      intro: 'Commencer la journée par quelques minutes pour soi change souvent tout le reste. Pas besoin de se lever beaucoup plus tôt.',
      sections: [
        {t: 'La routine', o: true, l: ['Au réveil, encore allongé : étirez-vous comme un chat, dans toutes les directions.', 'Buvez un grand verre d’eau.', 'Trois minutes de mobilisation : cercles des épaules, du bassin, des chevilles.', 'Une à trois salutations au soleil, version douce.', 'Trois minutes de respiration ou de méditation assise.', 'Choisissez une intention pour la journée, en une phrase.']},
        {t: 'Astuce', l: ['Préparer son tapis la veille, déroulé dans un coin, aide à s’y mettre.']}
      ]},
    {id: 'fi-ecrans', poses: ['chaise_assis'], cat: 'yoga', titre: 'Pause yoga sur sa chaise, au travail', public: 'Adultes', duree: '3 min',
      intro: 'Trois minutes, sans quitter sa chaise, pour relâcher les tensions d’une longue journée devant un écran.',
      sections: [
        {t: 'La pause', o: true, l: ['Regardez au loin par la fenêtre pendant 20 secondes : les yeux se reposent.', 'Frottez vos mains, posez-les sur les yeux fermés, trois respirations.', 'Haussez les épaules vers les oreilles puis relâchez d’un coup (3 fois).', 'Doigts entrelacés, paumes vers le plafond : étirez-vous vers le haut.', 'Torsion assise de chaque côté.', 'Cinq respirations lentes, l’expiration plus longue que l’inspiration.']},
        {t: 'À glisser dans sa journée', l: ['Une pause toutes les heures, même courte.', 'Marcher pendant les appels téléphoniques quand c’est possible.']}
      ]},
    {id: 'fi-lexique', poses: ['tailleur'], cat: 'tradition', titre: 'Petit lexique du yoga', public: 'Tous', duree: 'Lecture 5 min',
      intro: 'Quelques mots que l’on entend en cours, souvent venus du sanskrit, la langue ancienne de l’Inde.',
      sections: [
        {t: 'Les mots', l: ['Asana : posture.', 'Pranayama : exercices de respiration ; « prana » désigne le souffle, l’énergie vitale.', 'Savasana : la posture allongée de relaxation finale.', 'Namasté : salutation, souvent mains jointes devant la poitrine, que l’on peut traduire par « je vous salue ».', 'Om : son récité au début ou à la fin de certains cours.', 'Mudra : geste des mains, comme le pouce et l’index qui se touchent.', 'Sankalpa : intention, résolution personnelle (utilisée en yoga nidra).', 'Drishti : point où se pose le regard pendant une posture.', 'Bandha : contraction légère et volontaire qui soutient une posture.', 'Chakra : centre d’énergie, selon la tradition du yoga.']}
      ]},
    /* ---------- 1.3 : nouvelles fiches (textes originaux) ---------- */
    {id: 'fi-debout', cat: 'yoga', titre: 'Les postures debout de base', public: 'Tous niveaux', duree: '15 min', poses: ['montagne', 'arbre', 'guerrier2', 'triangle', 'flexion_laterale'],
      intro: 'Les postures debout construisent l’ancrage : des pieds bien posés, des jambes actives, un buste qui s’allonge. On les tient trois à cinq respirations, puis on revient à la montagne pour sentir l’effet.',
      sections: [
        {t: 'L’enchaînement', o: true, l: ['La montagne : pieds parallèles écartés de la largeur du bassin, poids réparti sur tout le pied, sommet du crâne qui s’élève. Cinq respirations.', 'Flexion latérale : bras droit au-dessus de la tête, glissez la main gauche le long de la cuisse et penchez-vous à gauche sans tourner le buste. Trois respirations, puis l’autre côté.', 'Le guerrier II : grand écart des pieds, pied droit tourné vers l’extérieur, genou droit fléchi au-dessus de la cheville, bras ouverts à l’horizontale, regard au-dessus de la main droite.', 'Le triangle : depuis la même position, jambe droite tendue sans bloquer le genou, allongez le buste vers la droite puis posez la main droite sur le tibia ; le bras gauche monte vers le plafond.', 'Changez de côté pour le guerrier et le triangle.', 'L’arbre : en appui sur un pied, posez l’autre plante de pied sur la cheville, le mollet ou la cuisse (jamais sur le genou). Mains jointes devant la poitrine ou bras levés.', 'Retour à la montagne, yeux fermés : observez les sensations.']},
        {t: 'Repères', l: ['Le genou fléchi reste dans l’axe du deuxième orteil.', 'Dans l’arbre, un mur à portée de main rassure : l’équilibre vient avec la pratique.', 'Si le souffle se bloque, la posture est trop intense : diminuez l’écart ou la durée.']}
      ]},
    {id: 'fi-stabilite', cat: 'yoga', titre: 'Rester stable sur ses pieds', public: 'Seniors, reprise d’activité', duree: '10 min', poses: ['chaise_assis', 'montagne', 'arbre', 'marche'],
      intro: 'Quelques exercices simples, une chaise stable à portée de main, pour travailler l’équilibre et la confiance dans ses appuis. À faire chez soi, sans rien forcer.',
      sections: [
        {t: 'Les exercices', o: true, l: ['Debout derrière une chaise, mains posées sur le dossier : transférez doucement le poids d’un pied sur l’autre (10 fois).', 'Montez sur la pointe des pieds puis redescendez lentement sur les talons (8 fois).', 'Levez un genou devant vous, tenez trois secondes, reposez le pied. Alternez (5 fois de chaque côté).', 'Toujours en tenant la chaise : un pied devant l’autre, comme sur une ligne, tenez trois respirations.', 'Si vous vous sentez à l’aise : lâchez une main, puis l’autre, quelques secondes seulement.', 'Pour finir, asseyez-vous et respirez calmement une minute.']},
        {t: 'Sécurité', l: ['Chaussures fermées ou pieds nus sur un sol non glissant.', 'Toujours une prise à portée de main.', 'En cas de vertige, asseyez-vous et parlez-en à votre médecin.']}
      ]},
    {id: 'fi-hanches', cat: 'yoga', titre: 'Assouplir les hanches en douceur', public: 'Tous niveaux', duree: '15 min', poses: ['papillon', 'fente', 'genoux_poitrine', 'torsion_allongee'],
      intro: 'Les hanches se raidissent vite quand on reste beaucoup assis. Cette petite séance les mobilise dans plusieurs directions, sans chercher l’amplitude.',
      sections: [
        {t: 'La séance', o: true, l: ['Allongé, genoux à la poitrine : petits cercles avec les genoux, dans un sens puis dans l’autre (1 min).', 'Le papillon assis : plantes de pied jointes, genoux qui s’ouvrent sur les côtés, dos long. Un coussin sous les fesses aide. Huit respirations.', 'La fente basse : un pied devant, genou arrière posé sur un coussin, mains sur la cuisse avant. Avancez doucement le bassin. Cinq respirations par côté.', 'À quatre pattes : dessinez de grands cercles avec le bassin (5 dans chaque sens).', 'Allongé sur le dos : torsion douce, les deux genoux qui tombent d’un côté puis de l’autre.', 'Relaxation sur le dos, deux minutes.']},
        {t: 'À savoir', l: ['On sent un étirement, jamais une douleur dans l’aine ou le genou.', 'Après une prothèse de hanche, demandez les mouvements autorisés à votre chirurgien ou à votre kinésithérapeute.']}
      ]},
    {id: 'fi-epaules', cat: 'yoga', titre: 'Nuque et épaules détendues', public: 'Tous, idéal au bureau', duree: '8 min', poses: ['chaise_assis', 'tailleur', 'bras_leves'],
      intro: 'Les tensions s’installent souvent entre les omoplates et à la base de la nuque. Ces mouvements lents se font assis, au sol ou sur une chaise.',
      sections: [
        {t: 'Les mouvements', o: true, l: ['Assis, dos droit : laissez les épaules descendre à chaque expiration (5 respirations).', 'Cercles d’épaules : vers l’arrière 5 fois, vers l’avant 5 fois, lentement.', 'Oreille vers l’épaule droite, sans monter l’épaule ; trois respirations, puis à gauche.', 'Menton vers la poitrine, puis petit demi-cercle d’une épaule à l’autre (jamais la tête en arrière).', 'Mains entrelacées derrière le dos (ou une sangle) : ouvrez la poitrine en douceur.', 'Bras levés, doigts entrelacés paumes vers le plafond : étirez-vous vers le haut, puis relâchez.']},
        {t: 'Conseils', l: ['Les mouvements de la nuque restent petits et lents.', 'Arrêtez en cas de vertige, de fourmillements ou de douleur qui descend dans le bras.']}
      ]},
    {id: 'fi-soir', cat: 'yoga', titre: 'Une séance douce du soir', public: 'Adultes', duree: '15 min', poses: ['enfant', 'pince_assise', 'torsion_allongee', 'jambes_mur', 'savasana'],
      intro: 'Des postures au sol, lentes et soutenues, pour passer de l’agitation de la journée au calme de la nuit. Lumière tamisée conseillée.',
      sections: [
        {t: 'La séance', o: true, l: ['Posture de l’enfant, front sur un coussin, bras le long du corps : dix respirations.', 'Assis, jambes allongées : flexion avant douce, genoux fléchis, mains là où elles arrivent. Laissez le dos s’arrondir. Une minute.', 'Allongé : torsion d’un côté puis de l’autre, une minute chacune.', 'Jambes au mur, fesses près du mur, bras ouverts : trois à cinq minutes.', 'Relaxation allongée, une couverture sur vous, en allongeant l’expiration.']},
        {t: 'Pour bien en profiter', l: ['Pas d’écran juste après : un verre d’eau ou une tisane, et au lit.', 'Jambes au mur est déconseillé en cas de glaucome ou de tension non suivie : restez alors jambes pliées sur une chaise.']}
      ]},
    {id: 'fi-gainage', cat: 'yoga', titre: 'Renforcer le dos et le ventre en douceur', public: 'Pratiquants réguliers', duree: '12 min', poses: ['chat', 'planche', 'pont', 'chien'],
      intro: 'Un dos solide est un dos soutenu par des muscles profonds. Ces exercices les sollicitent sans pression sur le ventre, en expirant pendant l’effort.',
      sections: [
        {t: 'Le programme', o: true, l: ['Chat-vache : huit fois, pour préparer la colonne.', 'À quatre pattes : tendez un bras devant et la jambe opposée derrière, bassin stable. Trois respirations, puis changez (4 fois par côté).', 'Planche sur les genoux : mains sous les épaules, corps aligné des genoux à la tête. Trois à cinq respirations, deux fois.', 'Demi-pont : montez le bassin à l’inspiration, redescendez vertèbre par vertèbre à l’expiration (8 fois).', 'Chien tête en bas, genoux fléchis, talons décollés : cinq respirations.', 'Posture de l’enfant pour récupérer.']},
        {t: 'Repères', l: ['Expirez pendant l’effort, comme si vous souffliez doucement une bougie : le ventre rentre, il ne pousse jamais vers l’avant.', 'Après une grossesse ou en cas de fragilité du périnée, demandez conseil avant le gainage.']}
      ]},
    {id: 'fi-chien', cat: 'yoga', titre: 'Le chien tête en bas, pas à pas', public: 'Tous niveaux', duree: '5 min', poses: ['enfant', 'planche', 'chien'],
      intro: 'Posture emblématique, le chien tête en bas allonge tout l’arrière du corps. Il s’apprend par étapes : on peut garder les genoux fléchis toute sa vie !',
      sections: [
        {t: 'Les étapes', o: true, l: ['À quatre pattes, mains un peu en avant des épaules, doigts écartés.', 'Rentrez les orteils et, à l’expiration, décollez les genoux en gardant les genoux fléchis.', 'Poussez le sol avec les mains, emmenez les fesses vers le haut et l’arrière : le dos s’allonge.', 'Si le dos s’arrondit, fléchissez davantage les genoux et décollez les talons.', 'Tenez trois à cinq respirations, puis reposez les genoux et venez dans la posture de l’enfant.']},
        {t: 'Précautions', l: ['Tête en bas : à éviter en cas de glaucome ou de tension non suivie, et en fin de grossesse.', 'Poignets sensibles : posez les avant-bras au sol (le dauphin).']}
      ]},
    {id: 'fi-complete', cat: 'respiration', titre: 'La respiration complète en trois temps', public: 'Tous', duree: '5 à 10 min', poses: ['savasana', 'respiration'],
      intro: 'On apprend à remplir les poumons de bas en haut — ventre, côtes, haut de la poitrine — puis à les vider tranquillement. Un exercice de base du pranayama.',
      sections: [
        {t: 'Pas à pas', o: true, l: ['Allongé, genoux fléchis, une main sur le ventre, l’autre sur les côtes.', 'Inspirez par le nez en laissant d’abord le ventre se soulever.', 'Continuez à inspirer : les côtes s’écartent sous la main.', 'Finissez l’inspiration en sentant le haut de la poitrine se remplir légèrement, sans forcer.', 'Expirez lentement par le nez, dans l’ordre que vous voulez : sans effort.', 'Faites cinq à dix respirations, puis revenez à une respiration naturelle.']},
        {t: 'Conseils', l: ['Pas de recherche de volume : la douceur compte plus que la quantité d’air.', 'Si la tête tourne, reprenez une respiration normale.']}
      ]},
    {id: 'fi-ujjayi', cat: 'respiration', titre: 'Le souffle océan (Ujjayi)', public: 'Pratiquants réguliers', duree: '5 min', poses: ['tailleur', 'respiration'],
      intro: 'En resserrant légèrement le fond de la gorge, le souffle devient audible, comme le bruit lointain des vagues. Ce son aide à rester concentré et à ralentir.',
      sections: [
        {t: 'Pour le trouver', o: true, l: ['Assis confortablement, bouche ouverte : expirez comme pour faire de la buée sur une vitre (« haaa »).', 'Gardez la même sensation au fond de la gorge et fermez la bouche : l’expiration par le nez devient sonore.', 'Essayez la même chose à l’inspiration.', 'Respirez ainsi, lentement, pendant deux à cinq minutes.', 'Revenez à une respiration naturelle et observez.']},
        {t: 'À retenir', l: ['Le son reste doux : on doit l’entendre soi-même, pas la salle entière.', 'On peut le garder pendant les postures pour en suivre le rythme.']}
      ]},
    {id: 'fi-expiration', cat: 'respiration', titre: 'Allonger l’expiration pour s’apaiser', public: 'Tous', duree: '3 min', poses: ['respiration', 'chaise_assis'],
      intro: 'Quand l’expiration devient plus longue que l’inspiration, beaucoup de personnes se sentent plus calmes. Un outil discret, utilisable partout : file d’attente, avant un rendez-vous, au coucher.',
      sections: [
        {t: 'L’exercice', o: true, l: ['Inspirez par le nez en comptant jusqu’à 4.', 'Expirez par le nez ou par la bouche entrouverte en comptant jusqu’à 6.', 'Si c’est facile, allongez l’expiration jusqu’à 8, sans forcer.', 'Continuez pendant deux à trois minutes.']},
        {t: 'Variantes', l: ['Expirer en soufflant doucement, comme dans une paille.', 'Fredonner un « mmm » pendant l’expiration.']}
      ]},
    /* ---------- 1.9 : le Hatha yoga au centre (textes originaux) ---------- */
    {id: 'fi-seance-hatha', cat: 'yoga', titre: 'Construire une séance de Hatha yoga', public: 'Enseignante, pratiquants réguliers', duree: '60 à 90 min', poses: ['tailleur', 'chat', 'guerrier2', 'pince_assise', 'savasana'],
      intro: 'Une séance de Hatha yoga suit un fil : on arrive, on réveille le corps, on tient des postures avec attention, on travaille le souffle, puis on laisse tout se déposer. Voici une trame classique, à adapter au groupe.',
      sections: [
        {t: 'La trame', o: true, l: ['Arrivée assise : poser la journée, observer le souffle naturel (5 min).', 'Échauffement articulaire : nuque, épaules, poignets, hanches, chevilles (10 min).', 'Salutation au soleil, version douce ou complète selon le groupe (5 à 10 min).', 'Postures debout : équilibre et ancrage (10 à 15 min).', 'Postures au sol : flexions avant, extensions, torsions, postures inversées douces (15 à 20 min).', 'Pranayama : une technique, bien expliquée (5 à 10 min).', 'Relaxation finale en savasana ou yoga nidra court (10 à 15 min).', 'Retour assis, un temps de silence ou un son Om.']},
        {t: 'Les règles d’équilibre', l: ['Après une flexion avant, une extension ; après une torsion d’un côté, l’autre côté.', 'Tenir une posture le temps de quelques respirations calmes, plutôt que de la répéter vite.', 'Toujours une contre-posture douce après une posture intense.', 'Le souffle reste libre et silencieux : s’il se bloque, on revient en arrière.']},
        {t: 'Adapter', l: ['Débutants : moins de postures, plus de temps pour chacune.', 'Seniors : appuis sur chaise ou au mur, pas de passage brusque du sol à debout.', 'Groupe fatigué en fin de journée : plus de postures au sol et une relaxation plus longue.']}
      ]},
    {id: 'fi-huit-membres', cat: 'tradition', titre: 'Les huit membres du yoga (Patanjali)', public: 'Tous', duree: 'Lecture 5 min', poses: ['tailleur'],
      intro: 'Les Yoga Sutras attribués à Patanjali décrivent le yoga en huit « membres » (ashtanga). Le Hatha yoga en a repris le cadre : les postures et le souffle y sont des portes vers la concentration et la méditation.',
      sections: [
        {t: 'Les huit membres', o: true, l: ['Yama : la manière d’être avec les autres (non-violence, vérité, ne pas prendre, modération, non-possessivité).', 'Niyama : la manière d’être avec soi (propreté, contentement, effort juste, étude de soi, lâcher-prise).', 'Asana : la posture, « stable et confortable ».', 'Pranayama : la maîtrise du souffle.', 'Pratyahara : le retrait des sens, l’attention ramenée vers l’intérieur.', 'Dharana : la concentration sur un seul point.', 'Dhyana : la méditation, une attention qui s’écoule sans effort.', 'Samadhi : l’absorption, le calme complet de l’esprit.']},
        {t: 'Dans un cours', l: ['Les quatre premiers membres se travaillent directement : attitude, postures, souffle.', 'Les quatre derniers se cultivent plutôt qu’ils ne s’enseignent : la relaxation et les temps de silence les préparent.']}
      ]},
    {id: 'fi-yamas', cat: 'tradition', titre: 'Yamas et niyamas : l’éthique du yoga', public: 'Tous', duree: 'Lecture 5 min', poses: ['tailleur', 'montagne'],
      intro: 'Avant la posture, le yoga propose une façon de vivre. Ces dix attitudes ne sont pas des règles imposées, mais des pistes à explorer, sur le tapis et en dehors.',
      sections: [
        {t: 'Les yamas (envers les autres)', o: true, l: ['Ahimsa : la non-violence, envers les autres et envers son propre corps (ne pas forcer).', 'Satya : la vérité, l’honnêteté envers soi.', 'Asteya : ne pas prendre ce qui n’est pas donné, ni le temps ni l’énergie des autres.', 'Brahmacharya : la modération, l’énergie bien employée.', 'Aparigraha : la non-possessivité, ne pas s’accrocher.']},
        {t: 'Les niyamas (envers soi)', l: ['Saucha : la propreté du corps, du lieu, de l’esprit.', 'Santosha : le contentement, accueillir ce qui est.', 'Tapas : l’effort juste, la régularité.', 'Svadhyaya : l’étude de soi et des textes.', 'Ishvara pranidhana : le lâcher-prise, s’en remettre à plus grand que soi.']},
        {t: 'Sur le tapis', l: ['Ahimsa : respecter ses limites du jour.', 'Santosha : ne pas comparer sa posture à celle du voisin.', 'Tapas : revenir au tapis régulièrement, même dix minutes.']}
      ]},
    {id: 'fi-textes-hatha', cat: 'tradition', titre: 'Les textes du Hatha yoga', public: 'Tous', duree: 'Lecture 5 min', poses: ['tailleur', 'soleil', 'lune'],
      intro: 'Le Hatha yoga s’est formé en Inde entre le XIᵉ et le XVᵉ siècle, dans des milieux ascétiques, notamment la lignée des Nathas. Quelques textes en gardent la trace.',
      sections: [
        {t: 'Les grands repères', o: true, l: ['Amṛtasiddhi (vers le XIᵉ siècle) : un des premiers textes à décrire des techniques de hatha.', 'Dattātreyayogaśāstra (vers le XIIIᵉ siècle) : un des premiers à présenter le hatha yoga sous ce nom, de façon organisée.', 'Hatha Yoga Pradipika (XVᵉ siècle), de Svatmarama : le manuel le plus connu (postures, purifications, pranayama, mudras, méditation).', 'Gheranda Samhita et Shiva Samhita (XVIIᵉ siècle environ) : les deux autres grands textes classiques.']},
        {t: 'Le sens du mot', l: ['« Haṭha » signifie d’abord « force » ou « effort » : un yoga qui passe par le corps.', 'Une lecture plus tardive y voit « ha », le soleil, et « tha », la lune : l’union des deux énergies.']},
        {t: 'Et aujourd’hui', l: ['Le Hatha yoga moderne, très postural, s’est développé au XXᵉ siècle, notamment à partir de l’enseignement de T. Krishnamacharya à Mysore.', 'Le mot « Hatha yoga » désigne aujourd’hui le plus souvent un yoga doux et équilibré : postures tenues, souffle, relaxation.']}
      ]},
    {id: 'fi-bandhas', cat: 'yoga', titre: 'Les bandhas, verrous énergétiques', public: 'Pratiquants réguliers, avec l’enseignante', duree: '10 min', poses: ['tailleur', 'respiration'],
      intro: 'Dans le Hatha yoga, les bandhas sont des contractions douces et précises qui « ferment » une zone du corps pour contenir et diriger l’énergie. Ils s’apprennent lentement, en cours.',
      sections: [
        {t: 'Les trois bandhas', o: true, l: ['Mula bandha : léger engagement du périnée, vers le haut.', 'Uddiyana bandha : le ventre rentré et remonté sous les côtes, poumons vides, à jeun.', 'Jalandhara bandha : le menton rapproché du sternum, la nuque longue.', 'Maha bandha : les trois ensemble, réservé aux pratiquants avancés.']},
        {t: 'Pour commencer', l: ['Apprendre d’abord mula bandha, très doucement, sans bloquer le souffle.', 'Relâcher complètement entre deux essais.']},
        {t: 'Précautions', l: ['Pas d’uddiyana bandha ni de rétention du souffle pendant la grossesse, en cas de tension élevée, de problème cardiaque, de hernie ou d’opération récente du ventre.', 'Toujours à jeun, jamais dans la douleur.', PRECAUTION]}
      ]},
    {id: 'fi-mudras', cat: 'tradition', titre: 'Quelques mudras de base', public: 'Tous', duree: '5 min', poses: ['mains', 'tailleur'],
      intro: 'Les mudras sont des gestes, souvent des mains, utilisés pendant la méditation ou le pranayama. Ils aident à fixer l’attention et donnent une intention à la pratique.',
      sections: [
        {t: 'Les gestes', o: true, l: ['Chin mudra : le pouce et l’index se touchent, paumes vers le bas, posées sur les cuisses.', 'Jnana mudra : le même geste, paumes vers le ciel.', 'Anjali mudra : les mains jointes devant le cœur, pour saluer.', 'Dhyana mudra : les mains l’une dans l’autre, posées dans le giron, les pouces se touchent.', 'Nasagra mudra : l’index et le majeur repliés, pour la respiration alternée.']},
        {t: 'Comment faire', l: ['Assis confortablement, le dos droit.', 'Le geste reste léger, sans tension dans les doigts.', 'Rester quelques minutes, attentif au contact des doigts et au souffle.']}
      ]},
    {id: 'fi-bhramari', cat: 'respiration', titre: 'Bhramari, le souffle de l’abeille', public: 'Tous, enfants compris', duree: '3 à 5 min', poses: ['tailleur', 'respiration'],
      intro: 'Un pranayama du Hatha yoga très simple : on expire en faisant un bourdonnement doux, comme une abeille. La vibration apaise et recentre.',
      sections: [
        {t: 'La pratique', o: true, l: ['Assis, les yeux fermés, les épaules relâchées.', 'Inspirez calmement par le nez.', 'Expirez lentement en faisant « mmmm », la bouche fermée, les dents légèrement desserrées.', 'Sentez la vibration dans le visage et la tête.', 'Recommencez 5 à 10 fois, puis restez quelques instants en silence.']},
        {t: 'Variante', l: ['Boucher doucement les oreilles avec les pouces (shanmukhi mudra) rend la vibration plus présente.']},
        {t: 'Précautions', l: ['Pas en position allongée.', 'Arrêter en cas d’infection de l’oreille ou de vertige.']}
      ]},
    {id: 'fi-kapalabhati', cat: 'respiration', titre: 'Kapalabhati, le souffle qui purifie', public: 'Pratiquants réguliers, avec l’enseignante', duree: '5 min', poses: ['tailleur', 'respiration'],
      intro: 'Kapalabhati fait partie des purifications (shatkarma) du Hatha yoga : des expirations courtes et actives par le nez, l’inspiration se faisant toute seule. C’est un exercice tonique, qui demande d’être appris en cours.',
      sections: [
        {t: 'La pratique', o: true, l: ['Assis, le dos droit, les mains sur les genoux.', 'Expirez brièvement par le nez en rentrant le ventre ; laissez l’inspiration revenir d’elle-même.', 'Commencez lentement : une série de 10 à 20 expirations.', 'Revenez au souffle naturel et observez quelques respirations.', 'Deux ou trois séries au plus pour débuter.']},
        {t: 'Précautions', l: ['À éviter pendant la grossesse et les règles, en cas de tension élevée, de problème cardiaque, d’épilepsie, de hernie, d’opération récente du ventre ou de reflux.', 'S’arrêter dès le moindre vertige.', 'Toujours à jeun.', PRECAUTION]}
      ]},
    {id: 'fi-sitali', cat: 'respiration', titre: 'Sitali, le souffle qui rafraîchit', public: 'Tous', duree: '3 min', poses: ['tailleur', 'respiration'],
      intro: 'Un pranayama rafraîchissant décrit dans la Hatha Yoga Pradipika : on inspire par la langue roulée en tube. Agréable les jours de chaleur ou après une séance active.',
      sections: [
        {t: 'La pratique', o: true, l: ['Assis, roulez la langue en tube et sortez-la légèrement.', 'Inspirez lentement par ce tube : l’air paraît frais.', 'Rentrez la langue, fermez la bouche, expirez par le nez.', 'Recommencez 5 à 10 fois.']},
        {t: 'Si la langue ne se roule pas', l: ['Sitkari : inspirez entre les dents serrées, les lèvres entrouvertes, puis expirez par le nez.']},
        {t: 'Précautions', l: ['À éviter par temps très froid, en cas de rhume ou de tension basse.']}
      ]},
    {id: 'fi-trataka', cat: 'relaxation', titre: 'Trataka, le regard sur la flamme', public: 'Adultes', duree: '5 à 10 min', poses: ['tailleur'],
      intro: 'Trataka est une purification du regard et un exercice de concentration du Hatha yoga : on fixe la flamme d’une bougie, puis on garde son image les yeux fermés.',
      sections: [
        {t: 'La pratique', o: true, l: ['Dans une pièce calme et sans courant d’air, posez une bougie à hauteur des yeux, à un bras de distance.', 'Regardez la flamme sans cligner, aussi longtemps que c’est confortable (une minute pour commencer).', 'Fermez les yeux et observez l’image de la flamme à l’intérieur.', 'Quand elle s’efface, rouvrez les yeux et recommencez deux ou trois fois.']},
        {t: 'Précautions', l: ['Arrêter si les yeux piquent ou pleurent trop.', 'À éviter en cas d’épilepsie, de problème des yeux ou de migraine.', 'Ne jamais laisser la bougie sans surveillance.']}
      ]}
  ];
})(typeof window !== 'undefined' ? window : globalThis);
