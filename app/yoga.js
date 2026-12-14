/*
 * Un chemin vers Soi — « Le yoga » (1.9.0)
 * ------------------------------------------------------------------
 * Contenu de référence, rédigé pour l'association « Un chemin vers Soi » :
 *   - STYLES : lexique des différents yogas (origine, différences, bienfaits, pour qui, précautions) ;
 *   - HATHA : le Hatha yoga, son histoire, ses textes, ses piliers ;
 *   - PRANAYAMA : les techniques de souffle du Hatha yoga ;
 *   - ASANAS : les postures de base, avec leur nom sanskrit ;
 *   - MOTS : petit dictionnaire sanskrit.
 * Les bienfaits sont formulés avec prudence (« peut aider », « souvent ressenti ») :
 * ce sont des repères généraux, jamais un avis médical. Dates et fondateurs vérifiés
 * en décembre 2026 (sources générales : encyclopédies, sites des écoles) ; les datations
 * des textes anciens restent débattues par les historiens.
 */
(function (racine) {
  'use strict';

  var FAMILLES = {
    voie: 'Les grandes voies traditionnelles',
    hatha: 'Écoles issues du Hatha yoga',
    dynamique: 'Yogas dynamiques',
    doux: 'Yogas doux et adaptés',
    moderne: 'Pratiques modernes dérivées'
  };
  /* Échelles de 1 à 5 : rythme (lent → rapide), intensite (physique), interieur (place du souffle et de la méditation) */
  var STYLES = [
    /* ---------------- Les grandes voies ---------------- */
    {id: 'hatha', nom: 'Hatha yoga', autres: 'Haṭha yoga', famille: 'voie', vedette: true,
      origine: {lieu: 'Inde du Nord', epoque: 'XIᵉ – XVᵉ siècle', fondateur: 'Milieux ascétiques, notamment la lignée des Nathas (Matsyendranath, Gorakshanath)', textes: 'Amṛtasiddhi, Dattātreyayogaśāstra, Hatha Yoga Pradipika (Svatmarama, XVᵉ s.), Gheranda Samhita, Shiva Samhita'},
      enBref: 'Le yoga qui passe par le corps : postures (asanas), souffle (pranayama), purifications, verrous (bandhas), gestes (mudras) et relaxation, pour préparer l’esprit à la concentration et à la méditation.',
      difference: 'C’est la souche de presque tous les yogas posturaux pratiqués aujourd’hui. En cours, « Hatha yoga » désigne en général une pratique équilibrée et sans précipitation : postures tenues quelques respirations, souffle conscient, relaxation finale.',
      rythme: 2, intensite: 2, interieur: 4, chaleur: false,
      bienfaits: ['Souplesse et tonus musculaire progressifs.', 'Meilleure conscience du corps et de la posture.', 'Respiration plus ample et plus calme.', 'Détente : beaucoup de pratiquants disent mieux gérer le stress et mieux dormir.', 'Équilibre et stabilité, utiles à tout âge.'],
      pourQui: 'Tout le monde, débutants compris : c’est la porte d’entrée idéale.',
      precautions: 'Adapter les postures inversées et les rétentions de souffle en cas de tension élevée, de glaucome, de grossesse ou de problème de cervicales.',
      procheDe: ['iyengar', 'viniyoga', 'sivananda', 'therapie'], fiche: 'fi-hatha'},
    {id: 'raja', nom: 'Raja yoga', autres: 'Yoga royal, yoga de Patanjali, yoga classique', famille: 'voie',
      origine: {lieu: 'Inde', epoque: 'Yoga Sutras rédigés entre le IIᵉ siècle av. J.-C. et le Vᵉ siècle (datation débattue)', fondateur: 'Patanjali (auteur ou compilateur des Yoga Sutras) ; le nom « Raja yoga » a été popularisé par Swami Vivekananda en 1896', textes: 'Yoga Sutras de Patanjali'},
      enBref: 'Le yoga de la maîtrise de l’esprit, décrit en huit membres (ashtanga) : éthique, posture, souffle, retrait des sens, concentration, méditation, absorption.',
      difference: 'Ici la posture n’est qu’une étape : l’essentiel est la méditation. Le Hatha yoga s’est souvent présenté comme une préparation au Raja yoga.',
      rythme: 1, intensite: 1, interieur: 5, chaleur: false,
      bienfaits: ['Concentration et clarté d’esprit.', 'Recul face aux émotions et aux pensées.', 'Un cadre éthique simple pour la vie quotidienne (yamas et niyamas).'],
      pourQui: 'Celles et ceux qui s’intéressent à la méditation et à la philosophie du yoga.',
      precautions: 'Peu de contre-indications physiques ; la méditation prolongée se pratique avec un enseignant si l’on traverse une période psychologique difficile.',
      procheDe: ['hatha', 'jnana', 'kriya'], fiche: 'fi-huit-membres'},
    {id: 'karma', nom: 'Karma yoga', autres: 'Yoga de l’action', famille: 'voie',
      origine: {lieu: 'Inde', epoque: 'Bhagavad Gita, rédigée vers le début de notre ère (datation débattue)', fondateur: 'Tradition ; enseignement de Krishna à Arjuna dans la Bhagavad Gita', textes: 'Bhagavad Gita'},
      enBref: 'Le yoga de l’action juste et désintéressée : agir pleinement, sans s’attacher au résultat.',
      difference: 'Il ne se pratique pas sur un tapis mais dans la vie : le service rendu, le travail bien fait, le bénévolat.',
      rythme: 3, intensite: 1, interieur: 3, chaleur: false,
      bienfaits: ['Sens donné à l’action quotidienne.', 'Moins d’anxiété liée au résultat.', 'Lien aux autres par le service.'],
      pourQui: 'Tous, et en particulier les personnes très actives.',
      precautions: 'Aucune contre-indication physique.',
      procheDe: ['bhakti', 'jnana']},
    {id: 'bhakti', nom: 'Bhakti yoga', autres: 'Yoga de la dévotion', famille: 'voie',
      origine: {lieu: 'Inde', epoque: 'Bhagavad Gita, puis grands mouvements dévotionnels (VIᵉ – XVIIᵉ siècle)', fondateur: 'Tradition ; poètes-saints dévotionnels de toute l’Inde', textes: 'Bhagavad Gita, Bhakti Sutras de Narada, chants dévotionnels'},
      enBref: 'Le yoga du cœur : chants (kirtan), mantras, prière, amour et gratitude.',
      difference: 'L’émotion et la dévotion remplacent l’effort physique. Le chant de mantras en fin de cours en est un écho.',
      rythme: 2, intensite: 1, interieur: 4, chaleur: false,
      bienfaits: ['Le chant en groupe est souvent vécu comme apaisant et joyeux.', 'Ouverture du cœur, sentiment d’appartenance.'],
      pourQui: 'Celles et ceux qui aiment chanter ou vivre une dimension spirituelle.',
      precautions: 'Aucune contre-indication physique ; respecter les convictions de chacun.',
      procheDe: ['karma', 'jivamukti', 'kundalini']},
    {id: 'jnana', nom: 'Jnana yoga', autres: 'Yoga de la connaissance', famille: 'voie',
      origine: {lieu: 'Inde', epoque: 'Upanishads (à partir du VIIIᵉ siècle av. J.-C. environ), puis Shankara (VIIIᵉ siècle)', fondateur: 'Tradition du Vedanta ; Adi Shankara', textes: 'Upanishads, Bhagavad Gita, textes de l’Advaita Vedanta'},
      enBref: 'Le yoga de la réflexion et de la connaissance de soi : étude, questionnement (« qui suis-je ? »), discernement.',
      difference: 'C’est une voie intellectuelle et contemplative, sans postures.',
      rythme: 1, intensite: 1, interieur: 5, chaleur: false,
      bienfaits: ['Recul et discernement.', 'Compréhension de la philosophie qui sous-tend le yoga.'],
      pourQui: 'Les esprits curieux, amateurs de lecture et de philosophie.',
      precautions: 'Aucune contre-indication physique.',
      procheDe: ['raja', 'karma']},
    {id: 'tantra', nom: 'Tantra yoga', autres: 'Yoga tantrique', famille: 'voie',
      origine: {lieu: 'Inde, Népal, Tibet', epoque: 'Textes tantriques à partir du Vᵉ – VIᵉ siècle environ', fondateur: 'Traditions tantriques hindoues (shivaïsme, shaktisme) et bouddhistes', textes: 'Tantras et Agamas, Vijnana Bhairava Tantra'},
      enBref: 'Un vaste ensemble de pratiques (mantras, visualisations, souffle, rituels) qui voit le corps comme un chemin vers l’éveil.',
      difference: 'Le Hatha yoga est né en grande partie de ces milieux tantriques : chakras, nadis, kundalini viennent de là. Le « tantra » vendu en Occident comme une pratique de couple n’en est qu’une réinterprétation moderne et très partielle.',
      rythme: 2, intensite: 2, interieur: 5, chaleur: false,
      bienfaits: ['Attention fine aux sensations et à l’énergie.', 'Pratiques de méditation et de visualisation variées.'],
      pourQui: 'Pratiquants qui veulent approfondir les racines du Hatha yoga.',
      precautions: 'Choisir un enseignement sérieux et transparent.',
      procheDe: ['hatha', 'kundalini', 'nidra']},
    /* ---------------- Écoles issues du Hatha yoga ---------------- */
    {id: 'iyengar', nom: 'Yoga Iyengar', famille: 'hatha',
      origine: {lieu: 'Pune, Inde', epoque: 'À partir des années 1930 ; livre « Lumière sur le yoga » en 1966', fondateur: 'B. K. S. Iyengar (1918 – 2014), élève de T. Krishnamacharya', textes: 'Light on Yoga (Lumière sur le yoga), Light on Pranayama'},
      enBref: 'Un Hatha yoga très précis, centré sur l’alignement : postures tenues longtemps, détaillées, avec beaucoup de supports (briques, sangles, chaises, cordes au mur).',
      difference: 'Plus de précision et d’explications que dans un cours de Hatha classique ; peu d’enchaînements. Les supports rendent les postures accessibles à presque tous.',
      rythme: 2, intensite: 3, interieur: 3, chaleur: false,
      bienfaits: ['Posture et alignement améliorés.', 'Force et souplesse construites pas à pas.', 'Les supports permettent de pratiquer malgré certaines limites physiques.'],
      pourQui: 'Les personnes qui aiment comprendre et travailler en détail, les débutants, les seniors.',
      precautions: 'Les postures inversées (chandelle, sur la tête) sont puissantes : à apprendre avec un enseignant formé.',
      procheDe: ['hatha', 'restauratif', 'anusara']},
    {id: 'ashtanga', nom: 'Ashtanga vinyasa yoga', autres: 'Ashtanga, style Mysore', famille: 'hatha',
      origine: {lieu: 'Mysore, Inde', epoque: 'Institut fondé en 1948', fondateur: 'K. Pattabhi Jois (1915 – 2009), élève de T. Krishnamacharya', textes: 'Yoga Mala (Pattabhi Jois)'},
      enBref: 'Des séries de postures toujours dans le même ordre, enchaînées sur le souffle (vinyasa), avec respiration ujjayi, verrous (bandhas) et point de regard (drishti).',
      difference: 'Beaucoup plus dynamique et sportif qu’un Hatha classique ; l’ordre est fixe. En « style Mysore », chacun pratique sa série à son rythme et l’enseignant ajuste individuellement.',
      rythme: 4, intensite: 5, interieur: 3, chaleur: false,
      bienfaits: ['Force, endurance et souplesse.', 'Concentration grâce à la répétition et au souffle.', 'Une discipline régulière.'],
      pourQui: 'Personnes en bonne forme qui aiment l’effort et la régularité.',
      precautions: 'Exigeant pour les poignets, les épaules et les genoux ; progresser lentement et ne pas forcer les postures avancées.',
      procheDe: ['vinyasa', 'power', 'jivamukti']},
    {id: 'viniyoga', nom: 'Viniyoga', autres: 'Yoga de Krishnamacharya et Desikachar', famille: 'hatha',
      origine: {lieu: 'Chennai (Madras), Inde', epoque: 'À partir des années 1960-1970', fondateur: 'T. K. V. Desikachar (1938 – 2016), fils et élève de T. Krishnamacharya (1888 – 1989)', textes: 'The Heart of Yoga (Desikachar)'},
      enBref: 'Un Hatha yoga adapté à chaque personne : postures souvent dynamiques puis tenues, liées au souffle, choisies selon l’âge, la santé et le but.',
      difference: 'Le cours s’adapte à l’élève, et non l’inverse ; très utilisé en cours individuel et en yoga thérapie. Très présent en France.',
      rythme: 2, intensite: 2, interieur: 4, chaleur: false,
      bienfaits: ['Pratique sur mesure, à tout âge.', 'Souffle long et régulier, souvent ressenti comme apaisant.', 'Bonne base pour un accompagnement en yoga thérapie.'],
      pourQui: 'Tout le monde, en particulier en cours individuel ou en reprise.',
      precautions: 'Peu de contre-indications, puisque la pratique est adaptée.',
      procheDe: ['hatha', 'therapie', 'iyengar'], livre: 'l-heart'},
    {id: 'sivananda', nom: 'Yoga Sivananda', famille: 'hatha',
      origine: {lieu: 'Rishikesh (Inde), puis Montréal', epoque: 'Swami Vishnudevananda envoyé en Occident en 1957 ; premier centre à Montréal en 1959', fondateur: 'Swami Vishnudevananda, au nom de son maître Swami Sivananda (1887 – 1963)', textes: 'Le livre complet illustré du yoga (Vishnudevananda)'},
      enBref: 'Une séance type : relaxation, respiration, salutation au soleil, puis douze postures de base dans un ordre fixe, et relaxation finale.',
      difference: 'Plus structuré et plus spirituel (chants, mantras) qu’un Hatha classique, avec cinq principes de vie : exercice, respiration, relaxation, alimentation végétarienne, pensée positive et méditation.',
      rythme: 2, intensite: 3, interieur: 4, chaleur: false,
      bienfaits: ['Une routine complète et facile à mémoriser.', 'Équilibre entre effort et relaxation.', 'Dimension méditative.'],
      pourQui: 'Débutants et pratiquants qui aiment un cadre fixe.',
      precautions: 'Les postures sur la tête et la chandelle se font avec un enseignant, et pas en cas de tension élevée ou de problème de cervicales.',
      procheDe: ['hatha', 'integral', 'satyananda']},
    {id: 'satyananda', nom: 'Yoga Satyananda (yoga du Bihar)', famille: 'hatha',
      origine: {lieu: 'Munger, Bihar (Inde)', epoque: 'École fondée en 1963-1964', fondateur: 'Swami Satyananda Saraswati (1923 – 2009), élève de Swami Sivananda', textes: 'Asana Pranayama Mudra Bandha (1969), Yoga Nidra'},
      enBref: 'Un Hatha yoga complet et traditionnel : postures, pranayama, mudras, bandhas, purifications, et surtout le yoga nidra, dont Satyananda a fixé la méthode moderne.',
      difference: 'Très riche en techniques de souffle, de concentration et de relaxation ; ses manuels servent de référence à beaucoup d’enseignants de Hatha.',
      rythme: 2, intensite: 2, interieur: 5, chaleur: false,
      bienfaits: ['Une pratique complète, corps et esprit.', 'Relaxation profonde grâce au yoga nidra.'],
      pourQui: 'Débutants comme pratiquants avancés.',
      precautions: 'Les purifications et rétentions de souffle avancées s’apprennent avec un enseignant.',
      procheDe: ['hatha', 'nidra', 'sivananda'], livre: 'l-nidra'},
    {id: 'integral', nom: 'Yoga intégral', famille: 'hatha',
      origine: {lieu: 'Pondichéry (Inde) et États-Unis', epoque: 'Sri Aurobindo dans la première moitié du XXᵉ siècle ; Swami Satchidananda aux États-Unis à partir de 1966', fondateur: 'Deux courants portent ce nom : celui de Sri Aurobindo (philosophique) et celui de Swami Satchidananda, élève de Sivananda (pratique)', textes: 'La Synthèse des yogas (Aurobindo)'},
      enBref: 'Un yoga qui veut tout réunir : postures, souffle, relaxation, méditation, chant, service et étude.',
      difference: 'Moins une technique qu’une synthèse des voies du yoga ; la séance ressemble à un Hatha doux suivi de méditation.',
      rythme: 2, intensite: 2, interieur: 4, chaleur: false,
      bienfaits: ['Équilibre entre corps, souffle et esprit.', 'Une approche douce et accueillante.'],
      pourQui: 'Tous.', precautions: 'Peu de contre-indications.',
      procheDe: ['sivananda', 'hatha', 'karma']},
    {id: 'kundalini', nom: 'Kundalini yoga', famille: 'hatha',
      origine: {lieu: 'Concept issu des traditions tantriques et du Hatha yoga ; style actuel développé aux États-Unis', epoque: 'Style moderne diffusé à partir de 1968-1969', fondateur: 'Yogi Bhajan (Harbhajan Singh Puri) pour le style « Kundalini yoga » le plus répandu', textes: 'Hatha Yoga Pradipika (pour la notion de kundalini)'},
      enBref: 'Des « kriyas » : enchaînements répétitifs de mouvements, souffles rapides, mantras chantés, mudras et méditation, pour éveiller l’énergie (kundalini) à la base de la colonne.',
      difference: 'Moins de postures tenues, beaucoup plus de répétitions, de souffle et de chant qu’un cours de Hatha. Tenue blanche souvent portée.',
      rythme: 3, intensite: 3, interieur: 5, chaleur: false,
      bienfaits: ['Énergie et vitalité ressenties.', 'Pratique très méditative.'],
      pourQui: 'Pratiquants attirés par le souffle, le chant et la méditation.',
      precautions: 'Les souffles rapides (souffle de feu) sont à éviter pendant la grossesse, en cas de tension élevée, de problème cardiaque, d’épilepsie ou de fragilité psychologique.',
      procheDe: ['tantra', 'kriya', 'bhakti']},
    {id: 'kriya', nom: 'Kriya yoga', famille: 'hatha',
      origine: {lieu: 'Inde, puis États-Unis', epoque: 'Lahiri Mahasaya à partir de 1861 ; Paramahansa Yogananda aux États-Unis à partir de 1920', fondateur: 'Lahiri Mahasaya, puis Paramahansa Yogananda (« Autobiographie d’un yogi », 1946). Les Yoga Sutras emploient déjà le mot kriya yoga (effort, étude de soi, lâcher-prise).', textes: 'Yoga Sutras (II, 1), Autobiographie d’un yogi'},
      enBref: 'Un yoga méditatif fondé sur des techniques de souffle et de concentration transmises par initiation.',
      difference: 'Presque pas de postures : l’accent est mis sur la méditation et le souffle.',
      rythme: 1, intensite: 1, interieur: 5, chaleur: false,
      bienfaits: ['Calme et concentration.', 'Pratique quotidienne structurée.'],
      pourQui: 'Personnes attirées par la méditation.', precautions: 'Peu de contre-indications physiques.',
      procheDe: ['raja', 'kundalini']},
    /* ---------------- Yogas dynamiques ---------------- */
    {id: 'vinyasa', nom: 'Vinyasa yoga', autres: 'Vinyasa flow, flow yoga', famille: 'dynamique',
      origine: {lieu: 'États-Unis', epoque: 'Années 1980-1990', fondateur: 'Enseignants occidentaux formés à l’Ashtanga, sans fondateur unique', textes: '—'},
      enBref: 'Des postures enchaînées de façon fluide sur le souffle, dans un ordre qui change à chaque cours.',
      difference: 'Comme l’Ashtanga, mais plus libre et créatif. Plus rapide et plus cardio qu’un Hatha où l’on tient les postures.',
      rythme: 4, intensite: 4, interieur: 3, chaleur: false,
      bienfaits: ['Tonus, endurance, souplesse.', 'Coordination entre mouvement et souffle.', 'Effet « danse » apprécié de beaucoup.'],
      pourQui: 'Personnes en forme qui aiment bouger.',
      precautions: 'Les nombreux passages par la planche et le chien tête en bas sollicitent poignets et épaules.',
      procheDe: ['ashtanga', 'power', 'jivamukti']},
    {id: 'power', nom: 'Power yoga', famille: 'dynamique',
      origine: {lieu: 'États-Unis', epoque: 'Années 1990', fondateur: 'Beryl Bender Birch (côte Est) et Bryan Kest (côte Ouest), issus de l’Ashtanga', textes: '—'},
      enBref: 'Un yoga sportif et intense, inspiré de l’Ashtanga, axé sur la force et le cardio.',
      difference: 'La dimension physique domine ; peu de méditation ou de philosophie.',
      rythme: 5, intensite: 5, interieur: 1, chaleur: false,
      bienfaits: ['Renforcement musculaire et cardio.', 'Dépense physique.'],
      pourQui: 'Sportifs, personnes en bonne condition.',
      precautions: 'Déconseillé en reprise, en cas de douleurs articulaires ou de problème cardiaque non suivi.',
      procheDe: ['ashtanga', 'vinyasa']},
    {id: 'bikram', nom: 'Bikram et hot yoga', autres: 'Yoga chaud', famille: 'dynamique',
      origine: {lieu: 'États-Unis', epoque: 'Années 1970', fondateur: 'Bikram Choudhury pour la méthode Bikram ; le fondateur est aujourd’hui très controversé et beaucoup de salles parlent plutôt de « hot yoga »', textes: '—'},
      enBref: 'Une série fixe de 26 postures et 2 respirations pendant 90 minutes, dans une salle chauffée à environ 40 °C (Bikram) ; le « hot yoga » désigne plus largement tout cours en salle chauffée.',
      difference: 'La chaleur est la grande différence : on transpire beaucoup et on se sent plus souple.',
      rythme: 3, intensite: 4, interieur: 2, chaleur: true,
      bienfaits: ['Sensation de souplesse accrue.', 'Effort cardio dû à la chaleur.'],
      pourQui: 'Adultes en bonne santé, habitués à l’effort.',
      precautions: 'À éviter pendant la grossesse, en cas de problème cardiaque, de tension, de malaise à la chaleur. Boire suffisamment ; la chaleur peut pousser à aller trop loin dans les étirements.',
      procheDe: ['power', 'hatha']},
    {id: 'jivamukti', nom: 'Jivamukti yoga', famille: 'dynamique',
      origine: {lieu: 'New York, États-Unis', epoque: '1984', fondateur: 'Sharon Gannon et David Life', textes: 'Jivamukti Yoga (2002)'},
      enBref: 'Un vinyasa dynamique mêlé de chants, de musique, de lectures de textes, de méditation, avec un fort engagement éthique (non-violence, alimentation végétalienne, écologie).',
      difference: 'Associe un cours physique intense à une forte dimension spirituelle et militante.',
      rythme: 4, intensite: 4, interieur: 4, chaleur: false,
      bienfaits: ['Pratique complète, physique et spirituelle.', 'Engagement et sens.'],
      pourQui: 'Pratiquants en forme, intéressés par la philosophie et l’éthique.',
      precautions: 'Celles du vinyasa (poignets, épaules).',
      procheDe: ['vinyasa', 'ashtanga', 'bhakti']},
    {id: 'anusara', nom: 'Anusara yoga', famille: 'dynamique',
      origine: {lieu: 'États-Unis', epoque: '1997', fondateur: 'John Friend, ancien enseignant Iyengar ; l’école a été réorganisée en 2012 sans lui', textes: '—'},
      enBref: 'Un Hatha yoga fluide qui associe des principes d’alignement inspirés de l’Iyengar et une philosophie tantrique positive (« ouvrir le cœur »).',
      difference: 'Plus fluide que l’Iyengar, plus précis que le vinyasa, avec beaucoup d’ouvertures de poitrine.',
      rythme: 3, intensite: 3, interieur: 3, chaleur: false,
      bienfaits: ['Alignement et ouverture du haut du corps.', 'Ambiance encourageante.'],
      pourQui: 'Pratiquants de niveau débutant à avancé.',
      precautions: 'Les extensions arrière se font progressivement, surtout en cas de lombaires fragiles.',
      procheDe: ['iyengar', 'vinyasa']},
    /* ---------------- Yogas doux et adaptés ---------------- */
    {id: 'yin', nom: 'Yin yoga', famille: 'doux',
      origine: {lieu: 'États-Unis', epoque: 'Fin des années 1970 (Paulie Zink, « yoga taoïste »), développé dans les années 1980-1990', fondateur: 'Paulie Zink ; Paul Grilley, son élève, l’a fait connaître ; Sarah Powers a contribué à lui donner le nom de Yin yoga', textes: '—'},
      enBref: 'Des postures surtout au sol, tenues passivement 3 à 5 minutes, muscles relâchés, pour étirer en douceur les tissus profonds (fascias, ligaments) autour des articulations.',
      difference: 'Le contraire d’un yoga dynamique : peu de postures, très longues, sans effort musculaire. Inspiré à la fois du yoga et de la médecine chinoise (méridiens).',
      rythme: 1, intensite: 1, interieur: 4, chaleur: false,
      bienfaits: ['Mobilité des hanches et du bas du dos.', 'Lâcher-prise et patience.', 'Bon complément d’une pratique dynamique ou d’un sport.'],
      pourQui: 'Tout le monde, en particulier les sportifs et les personnes stressées.',
      precautions: 'Ne jamais aller jusqu’à la douleur ; prudence en cas d’hyperlaxité, de grossesse ou d’articulation fragile.',
      procheDe: ['restauratif', 'hatha']},
    {id: 'restauratif', nom: 'Yoga restauratif', autres: 'Restorative yoga', famille: 'doux',
      origine: {lieu: 'États-Unis', epoque: 'Années 1970, livre « Relax and Renew » en 1995', fondateur: 'Judith Hanson Lasater, élève de B. K. S. Iyengar, qui l’a popularisé', textes: 'Relax and Renew (Lasater)'},
      enBref: 'Quelques postures très douces, entièrement soutenues par des coussins, couvertures et briques, tenues 5 à 20 minutes, pour se reposer profondément.',
      difference: 'Encore plus passif que le Yin : aucun étirement recherché, seulement le repos.',
      rythme: 1, intensite: 1, interieur: 4, chaleur: false,
      bienfaits: ['Détente profonde, souvent ressentie comme réparatrice.', 'Adapté aux périodes de fatigue ou de convalescence.'],
      pourQui: 'Personnes fatiguées, stressées, en convalescence, seniors.',
      precautions: 'Très peu ; prévoir assez de supports pour être vraiment confortable.',
      procheDe: ['yin', 'nidra', 'iyengar']},
    {id: 'nidra', nom: 'Yoga nidra', autres: 'Sommeil yogique', famille: 'doux',
      origine: {lieu: 'Munger, Bihar (Inde)', epoque: 'Méthode moderne fixée dans les années 1960-1970', fondateur: 'Swami Satyananda Saraswati, qui s’est inspiré de pratiques tantriques anciennes (nyasa)', textes: 'Yoga Nidra (Satyananda)'},
      enBref: 'Une relaxation guidée, allongé : intention (sankalpa), rotation de la conscience dans le corps, souffle, sensations, images, entre veille et sommeil.',
      difference: 'Aucune posture : tout se passe allongé en savasana, guidé par la voix. Souvent utilisé en fin de cours de Hatha.',
      rythme: 1, intensite: 1, interieur: 5, chaleur: false,
      bienfaits: ['Détente profonde.', 'Beaucoup de pratiquants disent mieux dormir.', 'Peut aider à prendre du recul face au stress.'],
      pourQui: 'Tout le monde, à partir de l’adolescence.',
      precautions: 'En cas de traumatisme ou de fragilité psychologique, en parler d’abord à l’enseignante : certaines images peuvent être difficiles.',
      procheDe: ['satyananda', 'restauratif', 'tantra'], fiche: 'fi-nidra'},
    {id: 'kripalu', nom: 'Yoga Kripalu', famille: 'doux',
      origine: {lieu: 'États-Unis (Pennsylvanie puis Massachusetts)', epoque: 'À partir des années 1960-1970', fondateur: 'Amrit Desai, qui l’a nommé d’après son maître Swami Kripalvananda', textes: '—'},
      enBref: 'Un Hatha yoga doux et bienveillant, où l’on écoute ses sensations, jusqu’à une « méditation en mouvement ».',
      difference: 'Moins technique que l’Iyengar ; l’accent est mis sur l’écoute de soi et la bienveillance.',
      rythme: 2, intensite: 2, interieur: 4, chaleur: false,
      bienfaits: ['Écoute de soi, confiance.', 'Accessible à tous les corps.'],
      pourQui: 'Débutants, personnes en reprise.', precautions: 'Peu de contre-indications.',
      procheDe: ['hatha', 'therapie']},
    {id: 'therapie', nom: 'Yoga thérapie', autres: 'Yogathérapie', famille: 'doux', vedette: true,
      origine: {lieu: 'Inde, puis monde entier', epoque: 'XXᵉ siècle : Kaivalyadhama (Swami Kuvalayananda, 1924), T. Krishnamacharya, puis T. K. V. Desikachar', fondateur: 'Plusieurs écoles ; en France, la pratique est souvent issue du courant Krishnamacharya – Desikachar', textes: '—'},
      enBref: 'Le yoga appliqué à une personne et à sa situation : postures, souffle, relaxation et méditation choisis sur mesure, le plus souvent en séances individuelles.',
      difference: 'Ce n’est pas un cours collectif mais un accompagnement personnalisé, construit après un échange approfondi. Il complète un suivi médical, il ne le remplace jamais.',
      rythme: 1, intensite: 1, interieur: 4, chaleur: false,
      bienfaits: ['Une pratique adaptée à ses limites et à ses objectifs.', 'Peut aider à mieux vivre avec des douleurs de dos, du stress ou des troubles du sommeil.', 'Autonomie : on repart avec une pratique à faire chez soi.'],
      pourQui: 'Toute personne qui a besoin d’un yoga adapté : douleurs, stress, reprise, convalescence, avancée en âge.',
      precautions: 'Informer l’enseignante de son état de santé ; continuer son suivi médical et ses traitements.',
      procheDe: ['viniyoga', 'hatha', 'restauratif']},
    {id: 'chaise', nom: 'Yoga sur chaise', famille: 'doux',
      origine: {lieu: 'États-Unis', epoque: 'Années 1980', fondateur: 'Lakshmi Voelker, entre autres', textes: '—'},
      enBref: 'Postures, souffle et relaxation adaptés pour être faits assis sur une chaise ou en s’appuyant dessus.',
      difference: 'Tout le Hatha yoga rendu possible sans descendre au sol.',
      rythme: 1, intensite: 1, interieur: 3, chaleur: false,
      bienfaits: ['Mobilité et équilibre, sans risque de chute.', 'Accessible au bureau, en maison de retraite, en reprise.'],
      pourQui: 'Seniors, personnes à mobilité réduite, pauses au travail.',
      precautions: 'Utiliser une chaise stable, sans roulettes.',
      procheDe: ['hatha', 'therapie'], fiche: 'fi-chaise'},
    {id: 'prenatal', nom: 'Yoga prénatal', famille: 'doux',
      origine: {lieu: 'Occident et Inde', epoque: 'Seconde moitié du XXᵉ siècle', fondateur: 'Pas de fondateur unique', textes: '—'},
      enBref: 'Un Hatha yoga adapté à la grossesse : postures douces, respiration, ancrage du bassin, relaxation, préparation à l’accouchement.',
      difference: 'Pas de torsions fermées, pas de compression du ventre, pas de rétention du souffle ni de chaleur.',
      rythme: 1, intensite: 1, interieur: 4, chaleur: false,
      bienfaits: ['Bien-être et détente pendant la grossesse.', 'Respiration utile pour l’accouchement.', 'Lien avec le bébé.'],
      pourQui: 'Femmes enceintes, avec l’accord de leur sage-femme ou médecin.',
      precautions: 'Avis médical préalable ; enseignante formée au prénatal.',
      procheDe: ['hatha', 'restauratif']},
    {id: 'enfants', nom: 'Yoga des enfants', famille: 'doux',
      origine: {lieu: 'Occident', epoque: 'À partir des années 1970', fondateur: 'Pas de fondateur unique', textes: '—'},
      enBref: 'Postures-animaux, jeux de souffle, histoires et relaxation, adaptés à l’âge.',
      difference: 'Ludique, court et imagé ; peu de tenue de posture.',
      rythme: 3, intensite: 2, interieur: 2, chaleur: false,
      bienfaits: ['Conscience du corps, équilibre.', 'Apprendre à se calmer par le souffle.', 'Concentration.'],
      pourQui: 'Enfants de 4 à 12 ans.', precautions: 'Jamais de posture forcée ; pas de rétention du souffle.',
      procheDe: ['hatha'], fiche: 'fi-enfants'},
    /* ---------------- Pratiques modernes dérivées ---------------- */
    {id: 'aerien', nom: 'Yoga aérien', autres: 'Aerial yoga', famille: 'moderne',
      origine: {lieu: 'New York, États-Unis', epoque: 'Années 2000', fondateur: 'Plusieurs créateurs, issus du cirque et de la danse aérienne', textes: '—'},
      enBref: 'Des postures réalisées dans un hamac de tissu suspendu, qui porte une partie du poids du corps.',
      difference: 'Un mélange de yoga, de cirque et de gym ; permet des inversions sans poids sur la tête.',
      rythme: 3, intensite: 3, interieur: 2, chaleur: false,
      bienfaits: ['Ludique, gainage.', 'Inversions sans compression des cervicales.'],
      pourQui: 'Adultes curieux et sans contre-indication aux inversions.',
      precautions: 'Pas en cas de tension élevée, de glaucome, de vertiges, de grossesse ou d’opération récente.',
      procheDe: ['acro']},
    {id: 'acro', nom: 'Acroyoga', famille: 'moderne',
      origine: {lieu: 'Canada et Californie', epoque: 'Fin des années 1990 – 2003', fondateur: 'Plusieurs groupes, dont Jason Nemer et Jenny Sauer-Klein à San Francisco', textes: '—'},
      enBref: 'Yoga à deux ou trois, mêlé d’acrobatie : un porteur, un voltigeur et un pareur.',
      difference: 'Pratique sociale et acrobatique, très différente d’un cours de Hatha.',
      rythme: 3, intensite: 4, interieur: 2, chaleur: false,
      bienfaits: ['Confiance, communication, force.', 'Plaisir du jeu.'],
      pourQui: 'Adultes en bonne forme, à l’aise avec le contact.', precautions: 'Toujours avec un pareur ; risque de chute.',
      procheDe: ['aerien']},
    {id: 'rire', nom: 'Yoga du rire', famille: 'moderne',
      origine: {lieu: 'Mumbai, Inde', epoque: '1995', fondateur: 'Dr Madan Kataria, médecin, et son épouse Madhuri', textes: 'Laugh for No Reason (2002)'},
      enBref: 'Des exercices de rire en groupe, d’abord provoqué puis souvent spontané, associés à des respirations inspirées du pranayama.',
      difference: 'Ce n’est pas un yoga postural : il n’en garde que l’idée du souffle et de la détente.',
      rythme: 3, intensite: 2, interieur: 1, chaleur: false,
      bienfaits: ['Bonne humeur, lien social.', 'Souvent ressenti comme libérateur.'],
      pourQui: 'Tous, en groupe.', precautions: 'Prudence après une opération du ventre, en cas de hernie ou d’incontinence.',
      procheDe: ['bhakti']}
  ];

  /* ---------------- Le Hatha yoga ---------------- */
  var HATHA = [
    {t: 'Le sens du mot', l: ['« Haṭha » signifie d’abord « force », « effort » ou « obstination » en sanskrit : un yoga qui agit par le corps, par opposition aux voies purement méditatives.', 'Une lecture plus tardive, très répandue, décompose le mot en « ha », le soleil, et « tha », la lune : le Hatha yoga équilibrerait deux énergies complémentaires (chaud et froid, action et repos, droite et gauche).', '« Yoga » vient de la racine « yuj », relier, atteler : relier le corps, le souffle et l’esprit.']},
    {t: 'Une histoire en quelques dates', o: true, l: ['Vers le XIᵉ siècle : l’Amṛtasiddhi, texte d’origine bouddhiste tantrique, décrit déjà des techniques de hatha.', 'Vers le XIIIᵉ siècle : le Dattātreyayogaśāstra présente le hatha yoga sous ce nom, de façon organisée.', 'XVᵉ siècle : Svatmarama rédige la Hatha Yoga Pradipika, le manuel classique, dans la lignée des Nathas (Matsyendranath, Gorakshanath).', 'XVIIᵉ siècle environ : Gheranda Samhita et Shiva Samhita complètent le corpus classique.', 'XXᵉ siècle : T. Krishnamacharya (1888 – 1989) renouvelle la pratique à Mysore ; ses élèves B. K. S. Iyengar, K. Pattabhi Jois, Indra Devi et son fils T. K. V. Desikachar la diffusent dans le monde.', 'Dans le monde francophone, André Van Lysebeth (« J’apprends le yoga ») a largement fait connaître le Hatha yoga.']},
    {t: 'Les piliers de la pratique', l: ['Asana : la posture, « stable et confortable » selon les Yoga Sutras ; la Hatha Yoga Pradipika en décrit une quinzaine, souvent assises.', 'Pranayama : la maîtrise du souffle, cœur du Hatha yoga traditionnel.', 'Shatkarma : six purifications (dhauti, basti, neti, trataka, nauli, kapalabhati), dont seules les plus simples (neti, trataka, kapalabhati) se pratiquent couramment en cours.', 'Bandhas : les verrous (mula, uddiyana, jalandhara) qui contiennent et dirigent l’énergie.', 'Mudras : les gestes et attitudes qui fixent l’attention.', 'Relaxation et méditation : la posture du cadavre (savasana), le yoga nidra, la concentration (dharana).']},
    {t: 'Le corps subtil (vocabulaire traditionnel)', l: ['Prana : le souffle, l’énergie vitale.', 'Nadis : les canaux où circule le prana ; les trois principaux sont ida (gauche, lunaire), pingala (droite, solaire) et sushumna (central).', 'Chakras : les centres d’énergie le long de la colonne, au nombre de six ou sept selon les textes.', 'Kundalini : l’énergie endormie à la base de la colonne, que le Hatha yoga cherche à éveiller.', 'Ces notions sont des images traditionnelles pour guider l’attention, pas des descriptions anatomiques.']},
    {t: 'L’esprit d’un cours de Hatha yoga aujourd’hui', l: ['On tient la posture quelques respirations, avec attention, plutôt que d’enchaîner vite.', 'Le souffle guide le mouvement ; s’il se bloque, on relâche.', 'Ahimsa, la non-violence, commence par son propre corps : on ne force pas.', 'Chaque séance finit par une relaxation, pour laisser le corps intégrer le travail.', 'Le Hatha yoga se prête à tous les âges : il s’adapte, avec des supports et des variantes.']},
    {t: 'Ce que l’association propose', l: ['Séances collectives de Hatha yoga.', 'Accompagnements personnalisés en yoga thérapie.', 'Ateliers associant le Hatha yoga à d’autres pratiques du yoga (pranayama, méditation, yoga nidra).', 'Stages en immersion.']}
  ];

  /* ---------------- Pranayama ---------------- */
  var PRANAYAMA = [
    {id: 'pr-naturel', nom: 'Observation du souffle naturel', sanskrit: '—', niveau: 'Débutant', effet: 'apaise', comment: 'Assis ou allongé, observer le souffle tel qu’il est, sans le modifier : le trajet de l’air, le mouvement du ventre et des côtes.', precautions: 'Aucune.', fiche: ''},
    {id: 'pr-complete', nom: 'Respiration complète', sanskrit: 'Dirgha pranayama, yogique en trois temps', niveau: 'Débutant', effet: 'apaise', comment: 'Inspirer en gonflant le ventre, puis les côtes, puis le haut de la poitrine ; expirer dans le même ordre ou de haut en bas.', precautions: 'Sans forcer l’amplitude.', fiche: 'fi-complete'},
    {id: 'pr-abdo', nom: 'Respiration abdominale', sanskrit: 'Respiration diaphragmatique', niveau: 'Débutant', effet: 'apaise', comment: 'Mains sur le ventre, le ventre se soulève à l’inspiration et redescend à l’expiration.', precautions: 'Aucune.', fiche: 'fi-abdo'},
    {id: 'pr-ujjayi', nom: 'Le souffle océan', sanskrit: 'Ujjayi', niveau: 'Intermédiaire', effet: 'concentre', comment: 'Légère fermeture de la gorge qui rend le souffle audible, comme le bruit de la mer ; utilisé pendant les postures ou assis.', precautions: 'Arrêter en cas de gêne dans la gorge ; sans rétention en cas de tension élevée.', fiche: 'fi-ujjayi'},
    {id: 'pr-nadi', nom: 'Respiration alternée', sanskrit: 'Nadi shodhana, anuloma viloma', niveau: 'Débutant', effet: 'équilibre', comment: 'Fermer une narine avec le pouce, inspirer par l’autre, changer, expirer ; puis repartir de ce côté. Sans rétention pour commencer.', precautions: 'Pas de rétention en cas de tension, de problème cardiaque ou de grossesse ; pas avec le nez bouché.', fiche: 'fi-alternee'},
    {id: 'pr-bhramari', nom: 'Le souffle de l’abeille', sanskrit: 'Bhramari', niveau: 'Débutant', effet: 'apaise', comment: 'Expirer en bourdonnant doucement, bouche fermée ; on peut boucher les oreilles avec les pouces.', precautions: 'Assis, pas allongé ; pas en cas d’otite.', fiche: 'fi-bhramari'},
    {id: 'pr-kapalabhati', nom: 'Le souffle qui purifie', sanskrit: 'Kapalabhati', niveau: 'Intermédiaire', effet: 'dynamise', comment: 'Expirations courtes et actives par le nez en rentrant le ventre, inspiration passive. Séries courtes.', precautions: 'Pas pendant la grossesse ni les règles, ni en cas de tension élevée, de problème cardiaque, d’épilepsie, de hernie, d’opération du ventre ; à jeun ; arrêter au moindre vertige.', fiche: 'fi-kapalabhati'},
    {id: 'pr-bhastrika', nom: 'Le soufflet de forge', sanskrit: 'Bhastrika', niveau: 'Avancé', effet: 'dynamise', comment: 'Inspirations et expirations actives et égales par le nez, comme un soufflet. À apprendre en cours.', precautions: 'Mêmes précautions que kapalabhati, en plus strict ; jamais seul au début.', fiche: ''},
    {id: 'pr-sitali', nom: 'Le souffle qui rafraîchit', sanskrit: 'Sitali (et sitkari)', niveau: 'Débutant', effet: 'rafraîchit', comment: 'Inspirer par la langue roulée en tube (ou entre les dents pour sitkari), expirer par le nez.', precautions: 'Pas par grand froid, ni en cas de rhume ou de tension basse.', fiche: 'fi-sitali'},
    {id: 'pr-surya', nom: 'Le souffle solaire', sanskrit: 'Surya bhedana', niveau: 'Intermédiaire', effet: 'dynamise', comment: 'Inspirer toujours par la narine droite, expirer par la gauche. Décrit dans la Hatha Yoga Pradipika.', precautions: 'Pas le soir ; pas en cas de tension élevée ou d’anxiété forte.', fiche: ''},
    {id: 'pr-chandra', nom: 'Le souffle lunaire', sanskrit: 'Chandra bhedana', niveau: 'Intermédiaire', effet: 'apaise', comment: 'Inspirer toujours par la narine gauche, expirer par la droite.', precautions: 'Pas en cas de tension basse ou de fatigue marquée.', fiche: ''},
    {id: 'pr-carree', nom: 'Respiration carrée', sanskrit: 'Sama vritti (variante)', niveau: 'Débutant', effet: 'équilibre', comment: 'Inspirer, retenir, expirer, retenir, sur des temps égaux et confortables (par exemple 4 temps).', precautions: 'Raccourcir ou supprimer les rétentions en cas de tension, de problème cardiaque ou de grossesse.', fiche: 'fi-carree'},
    {id: 'pr-expiration', nom: 'Allonger l’expiration', sanskrit: 'Vishama vritti (variante)', niveau: 'Débutant', effet: 'apaise', comment: 'Expirer deux fois plus longtemps que l’on inspire, sans forcer.', precautions: 'Aucune.', fiche: 'fi-expiration'}
  ];

  /* ---------------- Asanas de base (avec le dessin de la bibliothèque) ---------------- */
  var ASANAS = [
    {id: 'as-tadasana', nom: 'La montagne', sanskrit: 'Tadasana', famille: 'Debout', picto: 'montagne', effet: 'Ancrage, posture juste.', precautions: 'Aucune.'},
    {id: 'as-vrksasana', nom: 'L’arbre', sanskrit: 'Vrksasana', famille: 'Équilibre', picto: 'arbre', effet: 'Équilibre, concentration.', precautions: 'Près d’un mur si l’équilibre est incertain.'},
    {id: 'as-virabhadrasana2', nom: 'Le guerrier II', sanskrit: 'Virabhadrasana II', famille: 'Debout', picto: 'guerrier2', effet: 'Force des jambes, ouverture des hanches.', precautions: 'Genou au-dessus de la cheville.'},
    {id: 'as-trikonasana', nom: 'Le triangle', sanskrit: 'Trikonasana', famille: 'Debout', picto: 'triangle', effet: 'Étirement latéral, ouverture.', precautions: 'Main sur le tibia ou une brique, pas forcément au sol.'},
    {id: 'as-utkatasana', nom: 'La chaise', sanskrit: 'Utkatasana', famille: 'Debout', picto: 'chaise', effet: 'Force des cuisses, chaleur.', precautions: 'Moins de flexion en cas de genoux sensibles.'},
    {id: 'as-uttanasana', nom: 'La pince debout', sanskrit: 'Uttanasana', famille: 'Flexion avant', picto: 'pince_debout', effet: 'Étirement de l’arrière du corps, calme.', precautions: 'Genoux pliés ; remonter lentement en cas de tension basse.'},
    {id: 'as-adhomukha', nom: 'Le chien tête en bas', sanskrit: 'Adho mukha svanasana', famille: 'Inversion douce', picto: 'chien', effet: 'Étirement global, force des bras.', precautions: 'Genoux pliés ; à éviter en cas de tension élevée non suivie ou de glaucome.'},
    {id: 'as-balasana', nom: 'L’enfant', sanskrit: 'Balasana', famille: 'Repos', picto: 'enfant', effet: 'Repos, détente du dos.', precautions: 'Coussin sous les fesses si les genoux tirent.'},
    {id: 'as-marjaryasana', nom: 'Le chat et la vache', sanskrit: 'Marjaryasana – Bitilasana', famille: 'Mobilisation', picto: 'chat', effet: 'Mobilité de la colonne, synchronisation avec le souffle.', precautions: 'Couverture sous les genoux.'},
    {id: 'as-bhujangasana', nom: 'Le sphinx et le cobra', sanskrit: 'Salamba bhujangasana – Bhujangasana', famille: 'Extension', picto: 'sphinx', effet: 'Ouverture de la poitrine, tonus du dos.', precautions: 'Rester en sphinx si les lombaires sont sensibles.'},
    {id: 'as-setubandha', nom: 'Le pont', sanskrit: 'Setu bandha sarvangasana', famille: 'Extension', picto: 'pont', effet: 'Force des fessiers, ouverture du devant du corps.', precautions: 'Nuque libre, ne pas tourner la tête.'},
    {id: 'as-paschimottanasana', nom: 'La pince assise', sanskrit: 'Paschimottanasana', famille: 'Flexion avant', picto: 'pince_assise', effet: 'Étirement du dos et des jambes, introspection.', precautions: 'Dos long, genoux pliés si besoin ; prudence en cas de sciatique.'},
    {id: 'as-matsyendrasana', nom: 'La torsion assise', sanskrit: 'Ardha matsyendrasana', famille: 'Torsion', picto: 'torsion_assise', effet: 'Mobilité de la colonne.', precautions: 'Torsion douce pendant la grossesse ou en cas de hernie.'},
    {id: 'as-supta', nom: 'La torsion allongée', sanskrit: 'Jathara parivartanasana', famille: 'Torsion', picto: 'torsion_allongee', effet: 'Détente du bas du dos.', precautions: 'Coussin sous les genoux.'},
    {id: 'as-baddhakonasana', nom: 'Le papillon', sanskrit: 'Baddha konasana', famille: 'Assise', picto: 'papillon', effet: 'Ouverture des hanches.', precautions: 'Coussins sous les genoux.'},
    {id: 'as-sukhasana', nom: 'La posture facile (tailleur)', sanskrit: 'Sukhasana', famille: 'Assise', picto: 'tailleur', effet: 'Posture de méditation et de pranayama.', precautions: 'S’asseoir sur un coussin, ou sur une chaise.'},
    {id: 'as-viparitakarani', nom: 'Les jambes au mur', sanskrit: 'Viparita karani', famille: 'Inversion douce', picto: 'jambes_mur', effet: 'Repos des jambes, détente.', precautions: 'Pas pendant les règles selon la tradition ; prudence en cas de glaucome.'},
    {id: 'as-savasana', nom: 'Le cadavre (relaxation)', sanskrit: 'Savasana', famille: 'Relaxation', picto: 'savasana', effet: 'Relaxation profonde, intégration de la séance.', precautions: 'Coussin sous les genoux ; sur le côté gauche pendant la grossesse.'},
    {id: 'as-surya', nom: 'La salutation au soleil', sanskrit: 'Surya namaskar', famille: 'Enchaînement', picto: 'soleil', effet: 'Échauffement global, lien souffle-mouvement.', precautions: 'Version douce à genoux possible.'},
    {id: 'as-chandra', nom: 'La salutation à la lune', sanskrit: 'Chandra namaskar', famille: 'Enchaînement', picto: 'lune', effet: 'Enchaînement plus calme, souvent pratiqué le soir.', precautions: 'Comme la salutation au soleil.'}
  ];

  /* ---------------- Petit dictionnaire sanskrit ---------------- */
  var MOTS = [
    ['Ahimsa', 'Non-violence, envers les autres et envers soi.'], ['Ajna', 'Chakra du front, entre les sourcils.'], ['Anahata', 'Chakra du cœur.'],
    ['Asana', 'Posture ; littéralement « assise ».'], ['Ashtanga', 'Les « huit membres » du yoga de Patanjali (et nom d’une école moderne).'],
    ['Bandha', 'Verrou, contraction qui contient l’énergie.'], ['Bhakti', 'Dévotion.'], ['Chakra', 'Roue ; centre d’énergie le long de la colonne.'],
    ['Dharana', 'Concentration sur un seul point.'], ['Dhyana', 'Méditation.'], ['Drishti', 'Point de regard pendant une posture.'],
    ['Guru', 'Maître, celui qui guide.'], ['Hatha', 'Force, effort ; lu plus tard « soleil » (ha) et « lune » (tha).'], ['Ida', 'Canal d’énergie gauche, lunaire.'],
    ['Jnana', 'Connaissance.'], ['Karma', 'Action (et ses conséquences).'], ['Kriya', 'Action, technique ; aussi purification.'],
    ['Kumbhaka', 'Rétention du souffle.'], ['Kundalini', 'Énergie endormie à la base de la colonne.'], ['Mantra', 'Son ou formule répétée.'],
    ['Mudra', 'Geste, sceau ; souvent des mains.'], ['Muladhara', 'Chakra racine, à la base de la colonne.'], ['Nadi', 'Canal d’énergie.'],
    ['Namaste', 'Salutation : « je m’incline devant toi ».'], ['Niyama', 'Observances envers soi (propreté, contentement, effort, étude, lâcher-prise).'],
    ['Om', 'Syllabe sacrée, son primordial.'], ['Pingala', 'Canal d’énergie droit, solaire.'], ['Prana', 'Souffle, énergie vitale.'],
    ['Pranayama', 'Maîtrise ou expansion du souffle.'], ['Pratyahara', 'Retrait des sens vers l’intérieur.'], ['Puraka', 'Inspiration.'],
    ['Rechaka', 'Expiration.'], ['Samadhi', 'Absorption, calme complet de l’esprit.'], ['Sankalpa', 'Résolution, intention (en début de yoga nidra).'],
    ['Santosha', 'Contentement.'], ['Satya', 'Vérité.'], ['Savasana', 'Posture du cadavre, relaxation finale.'], ['Shanti', 'Paix.'],
    ['Shatkarma', 'Les six purifications du Hatha yoga.'], ['Sushumna', 'Canal d’énergie central.'], ['Sutra', 'Fil ; aphorisme court.'],
    ['Svadhyaya', 'Étude de soi et des textes.'], ['Tapas', 'Ardeur, effort juste, discipline.'], ['Ujjayi', 'Souffle « victorieux », dit souffle océan.'],
    ['Vinyasa', 'Enchaînement synchronisé avec le souffle.'], ['Yama', 'Règles de conduite envers les autres.'], ['Yoga', 'Union, de la racine « yuj », relier, atteler.'],
    ['Yoga nidra', 'Sommeil yogique, relaxation guidée profonde.']
  ].map(function (m) { return {mot: m[0], sens: m[1]}; });

  /* ---------------- Le matériel du Hatha yoga (1.10.0) ----------------
     Prix relevés en ligne le 11 décembre 2026 : ils changent souvent, à revérifier avant d'acheter.
     besoin : 'indispensable' | 'conseille' | 'option' ; parEleve : quantité par élève pour équiper un cours collectif. */
  var RELEVE_PRIX = '2026-12-11';
  var GAMMES = {eco: 'Petit budget', milieu: 'Milieu de gamme', haut: 'Haut de gamme'};
  var MATERIEL = [
    {id: 'tapis', dureeMois: 18, usure: 'Il glisse, s’amincit, garde la marque des mains et des genoux, s’effrite ou sent mauvais malgré le lavage.', sourceDuree: "Source : fabricants (Hugger Mugger) — la plupart des tapis durent de 6 mois à 2 ans selon la matière et l’usage ; 18 mois retenus pour des tapis prêtés en cours collectif.", nom: 'Tapis de yoga', besoin: 'indispensable', parEleve: 1,
      role: 'La base de toute la pratique : il isole du sol et évite de glisser.',
      conseil: 'Pour le Hatha yoga, préférer un tapis plutôt épais et confortable (5 à 8 mm) à un tapis très fin et très accrocheur. Pour les seniors et le yoga doux, 8 mm.',
      offres: [
        {gamme: 'eco', produit: 'Kimjaly tapis doux 4 mm', vendeur: 'Decathlon Pro', prix: 9.99, url: 'https://www.decathlonpro.fr/tapis-yoga-essentiel-172cm-x-58cm-x-4mm-vert-fonce-id-8506526.html', note: '9,49 € pièce dès 10'},
        {gamme: 'milieu', produit: 'Kimjaly tapis léger', vendeur: 'Decathlon (prix indicatif Que Choisir)', prix: 30, url: 'https://www.quechoisir.org/comparatif-tapis-de-yoga-n112510/kimjaly-decathlon-tapis-de-yoga-leger-rose-p265686/', note: ''},
        {gamme: 'haut', produit: 'Manduka PROlite 4,7 mm', vendeur: 'Decathlon (vendeur Yogowy)', prix: 149.99, url: 'https://www.decathlon.fr/brands/manduka', note: 'Manduka PRO 6 mm : 189,99 € (134 € sur yogashop.nl)'}
      ]},
    {id: 'brique', dureeMois: 48, usure: 'La mousse s’écrase ou se fend, le liège s’effrite aux angles, la brique n’est plus stable.', sourceDuree: "Estimation à confirmer : mousse 2 à 3 ans, liège nettement plus longtemps.", nom: 'Brique de yoga', besoin: 'conseille', parEleve: 2,
      role: 'Prolonge les bras quand le sol est trop loin, sert d’assise ou de soutien en relaxation.',
      conseil: 'Deux par personne. Le liège est le plus polyvalent et le plus stable ; la mousse est plus douce et moins chère.',
      offres: [
        {gamme: 'eco', produit: 'Kimjaly brique en mousse', vendeur: 'Decathlon', prix: 5.99, url: 'https://www.decathlon.be/fr/brands/kimjaly', note: ''},
        {gamme: 'milieu', produit: 'Kimjaly brique en liège', vendeur: 'Decathlon Pro', prix: 10.99, url: 'https://www.decathlonpro.fr/brique-yoga-en-liege-eco-concue-id-8577670.html', note: 'Lot de 20 briques en liège Pierre Sports : 189 € (9,45 € l’unité)'},
        {gamme: 'haut', produit: 'Manduka Lean Cork Block', vendeur: 'Decathlon (vendeur Yogowy)', prix: 32.99, url: 'https://www.decathlon.fr/brands/manduka', note: ''}
      ]},
    {id: 'sangle', dureeMois: 48, usure: 'Le tissu s’effiloche, la boucle glisse ou se déforme.', sourceDuree: "Estimation à confirmer.", nom: 'Sangle de yoga', besoin: 'conseille', parEleve: 1,
      role: 'Aide dans les flexions avant, les étirements des jambes et l’ouverture des épaules.',
      conseil: 'Une sangle de 2,5 m environ, avec boucle, convient à tout le monde.',
      offres: [
        {gamme: 'eco', produit: 'Kimjaly sangle 2,5 m', vendeur: 'Decathlon', prix: 7.99, url: 'https://www.decathlon.be/fr/brands/kimjaly', note: ''},
        {gamme: 'milieu', produit: 'Achamana sangle en coton', vendeur: 'Decathlon (vendeur Achamana)', prix: 19.9, url: 'https://www.decathlon.fr/tous-les-sports/yoga/tous-les-equipements-yoga', note: ''},
        {gamme: 'haut', produit: 'Manduka sangle en coton 182 cm', vendeur: 'Decathlon (vendeur Yogowy)', prix: 22.99, url: 'https://www.decathlon.fr/brands/manduka', note: 'Modèle 243 cm à partir de 18,99 € en promotion'}
      ]},
    {id: 'couverture', dureeMois: 60, usure: 'Tissu troué, bouloché ou qui ne se lave plus bien.', sourceDuree: "Estimation à confirmer.", nom: 'Couverture', besoin: 'conseille', parEleve: 1,
      role: 'Sous les genoux, sous la tête, pour surélever le bassin ou se couvrir pendant la relaxation.',
      conseil: 'Un plaid ou une couverture de la maison suffit ; demander aux élèves d’apporter la leur.',
      offres: []},
    {id: 'bolster', dureeMois: 60, usure: 'Le rembourrage se tasse et ne soutient plus ; la housse se déchire.', sourceDuree: "Estimation à confirmer : on peut souvent ne changer que le rembourrage ou la housse.", nom: 'Bolster (traversin)', besoin: 'option', parEleve: 1,
      role: 'Soutient le corps en relaxation, en yoga restauratif et en yoga prénatal.',
      conseil: 'Ferme et rempli d’épeautre ou de coton. Utile surtout pour les séances douces et les ateliers de relaxation.',
      offres: [
        {gamme: 'eco', produit: 'Kimjaly bolster', vendeur: 'Decathlon Pro', prix: 34.99, url: 'https://www.decathlonpro.fr/bolster-yin-restorative-yoga-gris-eco-concu-id-8649130.html', note: 'En rupture au moment du relevé'},
        {gamme: 'milieu', produit: 'Samarali bolster', vendeur: 'Decathlon (vendeur Samarali)', prix: 58.95, url: 'https://www.decathlon.fr/tous-les-sports/yoga/tous-les-equipements-yoga', note: ''},
        {gamme: 'haut', produit: 'Manduka coussin rond Equa', vendeur: 'Decathlon (vendeur Yogowy)', prix: 139.99, url: 'https://www.decathlon.fr/brands/manduka', note: ''}
      ]},
    {id: 'zafu', dureeMois: 36, usure: 'L’assise s’affaisse : le bassin n’est plus surélevé.', sourceDuree: "Estimation à confirmer : l’épeautre ou le sarrasin se renouvelle sans changer la housse.", nom: 'Coussin de méditation (zafu)', besoin: 'option', parEleve: 1,
      role: 'Surélève le bassin pour rester assis le dos droit pendant le pranayama et la méditation.',
      conseil: 'Rond, 15 cm de haut environ, rempli d’épeautre ou de sarrasin.',
      offres: [
        {gamme: 'eco', produit: 'Omm Yoga zafu', vendeur: 'Decathlon (vendeur Yogowy)', prix: 29.99, url: 'https://www.decathlon.fr/boutiques/relaxation', note: ''},
        {gamme: 'milieu', produit: 'Myga zafu', vendeur: 'Decathlon (vendeur Myga)', prix: 39.9, url: 'https://www.decathlon.be/fr/tous-les-sports/yoga/coussins-bolster-et-zafus-de-yoga', note: 'Bodhi zafu : 45 €'},
        {gamme: 'haut', produit: 'Samarali zafu', vendeur: 'Decathlon (vendeur Samarali)', prix: 47, url: 'https://www.decathlon.be/fr/tous-les-sports/yoga/coussins-bolster-et-zafus-de-yoga', note: ''}
      ]},
    {id: 'banc', dureeMois: 120, usure: 'Bois fendu, pieds instables.', sourceDuree: "Estimation à confirmer.", nom: 'Banc de méditation', besoin: 'option', parEleve: 0,
      role: 'Pour s’asseoir à genoux sans écraser les chevilles.',
      conseil: 'Une alternative au zafu pour celles et ceux qui préfèrent la position à genoux.',
      offres: [{gamme: 'milieu', produit: 'Lotuscrafts banc Dharma', vendeur: 'Yogalineshop', prix: 55.21, url: 'https://yogalineshop.com/meditation/cushions', note: 'Prix normal 64,95 €'}]},
    {id: 'chaise', dureeMois: 120, usure: 'Chaise bancale ou assise abîmée.', sourceDuree: 'Estimation à confirmer.', nom: 'Chaise stable', besoin: 'option', parEleve: 0,
      role: 'Pour le yoga sur chaise, les seniors et les équilibres.',
      conseil: 'Sans roulettes ni accoudoirs ; souvent fournie par la salle.',
      offres: []},
    {id: 'autre', dureeMois: null, usure: 'Selon l’objet.', sourceDuree: '', nom: 'Petit matériel', besoin: 'option', parEleve: 0,
      role: 'Coussin ou bandeau pour les yeux, bougie pour trataka, spray nettoyant, enceinte pour la musique ou le yoga nidra.',
      conseil: 'Nettoyer les tapis prêtés régulièrement à l’eau savonneuse.',
      offres: []}
  ];
  function materielParId(id) { for (var i = 0; i < MATERIEL.length; i++) if (MATERIEL[i].id === id) return MATERIEL[i]; return null; }
  /* Offre retenue pour une gamme ; à défaut, la moins chère */
  function offre(type, gamme) {
    var m = materielParId(type); if (!m || !m.offres.length) return null;
    for (var i = 0; i < m.offres.length; i++) if (m.offres[i].gamme === gamme) return m.offres[i];
    return m.offres.slice().sort(function (a, b) { return a.prix - b.prix; })[0];
  }
  function ecartPrix(type) {
    var m = materielParId(type); if (!m || !m.offres.length) return null;
    var p = m.offres.map(function (o) { return o.prix; });
    return {min: Math.min.apply(null, p), max: Math.max.apply(null, p)};
  }

  /* ---------------- Outils ---------------- */
  function sansAccents(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function parId(id) { for (var i = 0; i < STYLES.length; i++) if (STYLES[i].id === id) return STYLES[i]; return null; }
  function texteStyle(s) { return [s.nom, s.autres, s.enBref, s.difference, s.pourQui, s.precautions, s.origine.lieu, s.origine.epoque, s.origine.fondateur, s.origine.textes].concat(s.bienfaits).join(' '); }
  /* Filtres : q (texte), famille, rythme ('lent' ≤ 2, 'dynamique' ≥ 4), doux (intensité ≤ 2), interieur (≥ 4) */
  function chercher(f) {
    f = f || {};
    var mots = sansAccents(f.q).split(/\s+/).filter(Boolean);
    return STYLES.filter(function (s) {
      if (f.famille && s.famille !== f.famille) return false;
      if (f.rythme === 'lent' && s.rythme > 2) return false;
      if (f.rythme === 'dynamique' && s.rythme < 4) return false;
      if (f.doux && s.intensite > 2) return false;
      if (f.interieur && s.interieur < 4) return false;
      if (!mots.length) return true;
      var t = sansAccents(texteStyle(s));
      return mots.every(function (m) { return t.indexOf(m) >= 0; });
    });
  }
  function comparer(ids) { return (ids || []).map(parId).filter(Boolean); }
  function barre(n) { n = Math.max(0, Math.min(5, Math.round(+n || 0))); return '●●●●●'.slice(0, n) + '○○○○○'.slice(0, 5 - n); }
  function chercherMot(q) { var m = sansAccents(q); return MOTS.filter(function (x) { return !m || sansAccents(x.mot + ' ' + x.sens).indexOf(m) >= 0; }); }
  /* Contrôle de cohérence du contenu (utilisé par le banc d'essai) */
  function verifier() {
    var pb = [], ids = {};
    STYLES.forEach(function (s) {
      if (ids[s.id]) pb.push('identifiant en double ' + s.id); ids[s.id] = 1;
      if (!FAMILLES[s.famille]) pb.push(s.id + ' : famille inconnue');
      if (!s.origine || !s.origine.lieu || !s.origine.epoque || !s.origine.fondateur) pb.push(s.id + ' : origine incomplète');
      if (!s.enBref || !s.difference || !s.pourQui || !s.precautions) pb.push(s.id + ' : texte manquant');
      if (!s.bienfaits || s.bienfaits.length < 2) pb.push(s.id + ' : bienfaits insuffisants');
      ['rythme', 'intensite', 'interieur'].forEach(function (k) { if (!(s[k] >= 1 && s[k] <= 5)) pb.push(s.id + ' : ' + k + ' hors échelle'); });
      if (/guérit|guérir|soigne(?!r)|miracul/i.test(texteStyle(s))) pb.push(s.id + ' : promesse médicale');
    });
    STYLES.forEach(function (s) { (s.procheDe || []).forEach(function (p) { if (!ids[p]) pb.push(s.id + ' : style proche inconnu ' + p); }); });
    return pb;
  }

  /* « Comment faire ? » */
  var C = racine.CDS;
  if (C && C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'yoga'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'yoga', q: 'Comment expliquer les différents yogas ?', mots: 'yoga styles hatha iyengar ashtanga yin vinyasa kundalini nidra lexique difference origine bienfaits', etapes: ['Ouvrez « Le yoga », onglet « Les styles de yoga ».', 'Cherchez un style ou filtrez (doux, dynamiques, très méditatifs).', 'Cliquez sur un style : origine, différences, bienfaits, pour qui, précautions.', 'Cochez « comparer » sur 2 à 4 styles, puis « Comparer » ; « PDF du lexique » prépare un document à distribuer.'], aller: {vue: 'yoga', sous: 'styles'}});

  racine.CDS_YOGA = {
    MATERIEL: MATERIEL, GAMMES: GAMMES, RELEVE_PRIX: RELEVE_PRIX, materielParId: materielParId, offre: offre, ecartPrix: ecartPrix,
    FAMILLES: FAMILLES, STYLES: STYLES, HATHA: HATHA, PRANAYAMA: PRANAYAMA, ASANAS: ASANAS, MOTS: MOTS,
    parId: parId, chercher: chercher, comparer: comparer, barre: barre, chercherMot: chercherMot, sansAccents: sansAccents, verifier: verifier
  };
})(typeof window !== 'undefined' ? window : globalThis);
