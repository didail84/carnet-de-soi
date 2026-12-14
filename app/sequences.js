/*
 * Un chemin vers Soi — générateur de séances (sans interface, testé sous Node)
 * ------------------------------------------------------------------
 * Une séance suit toujours le même fil : arrivée et souffle → échauffement → postures debout → équilibre
 * → postures au sol → étirements et torsions → relaxation. Le générateur remplit chaque temps selon la durée,
 * le niveau et la zone choisis, en écartant les postures exclues. Même « graine » = même séance.
 */
(function (racine) {
  'use strict';
  var PHASES = [
    {cle: 'arrivee', nom: 'Arrivée et souffle', part: 0.1},
    {cle: 'echauffement', nom: 'Échauffement', part: 0.15},
    {cle: 'debout', nom: 'Postures debout', part: 0.2},
    {cle: 'equilibre', nom: 'Équilibre', part: 0.07},
    {cle: 'sol', nom: 'Au sol', part: 0.2},
    {cle: 'etirements', nom: 'Étirements et torsions', part: 0.13},
    {cle: 'relaxation', nom: 'Relaxation', part: 0.15}
  ];
  /* niv : niveaux où la posture est proposée (d = doux, t = tous niveaux, y = dynamique) ; z : zones travaillées ; p : précautions */
  var P = [
    {cle: 'assise', nom: 'Assise et respiration abdominale', picto: 'respiration', phase: 'arrivee', min: 4, niv: 'dty', z: ['detente', 'respiration'], c: 'Assis confortablement, une main sur le ventre : laisser le souffle ralentir.'},
    {cle: 'coherence', nom: 'Cohérence cardiaque', picto: 'respiration', phase: 'arrivee', min: 5, niv: 'dty', z: ['detente', 'respiration'], c: 'Inspirer 5 secondes, expirer 5 secondes, 5 minutes.'},
    {cle: 'complete', nom: 'Respiration complète', picto: 'savasana', phase: 'arrivee', min: 4, niv: 'dty', z: ['respiration'], c: 'Ventre, côtes, poitrine à l’inspiration ; expiration lente.'},
    {cle: 'ujjayi', nom: 'Souffle océan (Ujjayi)', picto: 'tailleur', phase: 'arrivee', min: 3, niv: 'ty', z: ['respiration'], c: 'Gorge légèrement resserrée, souffle audible et lent.'},
    {cle: 'nuque', nom: 'Mobilisation de la nuque et des épaules', picto: 'tailleur', phase: 'echauffement', min: 4, niv: 'dty', z: ['epaules'], c: 'Cercles d’épaules, oreille vers l’épaule, petits demi-cercles du menton.'},
    {cle: 'chat', nom: 'Chat-vache', picto: 'chat', phase: 'echauffement', min: 3, niv: 'dty', z: ['dos'], p: ['genoux'], c: 'À quatre pattes, arrondir puis creuser le dos au rythme du souffle.'},
    {cle: 'cercles-bassin', nom: 'Cercles du bassin à quatre pattes', picto: 'vache', phase: 'echauffement', min: 3, niv: 'dty', z: ['hanches', 'dos'], p: ['genoux'], c: 'Grands cercles lents dans un sens puis dans l’autre.'},
    {cle: 'genoux-poitrine', nom: 'Genoux à la poitrine', picto: 'genoux_poitrine', phase: 'echauffement', min: 3, niv: 'dty', z: ['dos', 'hanches'], c: 'Allongé, petits cercles avec les genoux, bas du dos massé par le sol.'},
    {cle: 'salutation', nom: 'Salutation au soleil douce', picto: 'bras_leves', phase: 'echauffement', min: 6, niv: 'ty', z: ['dos', 'tous'], p: ['poignets'], c: 'Deux à quatre tours, au rythme du souffle.'},
    {cle: 'chaise-assis', nom: 'Mobilisations sur chaise', picto: 'chaise_assis', phase: 'echauffement', min: 5, niv: 'd', z: ['epaules', 'dos'], c: 'Épaules, torsion et flexion latérale assis au bord de la chaise.'},
    {cle: 'montagne', nom: 'La montagne', picto: 'montagne', phase: 'debout', min: 2, niv: 'dty', z: ['equilibre', 'dos'], c: 'Pieds ancrés, sommet du crâne qui s’élève, 5 respirations.'},
    {cle: 'flexion-laterale', nom: 'Flexion latérale debout', picto: 'flexion_laterale', phase: 'debout', min: 3, niv: 'dty', z: ['dos', 'epaules'], c: 'Un bras au-dessus de la tête, s’incliner sans tourner le buste.'},
    {cle: 'guerrier2', nom: 'Guerrier II', picto: 'guerrier2', phase: 'debout', min: 4, niv: 'ty', z: ['hanches', 'jambes'], c: 'Genou fléchi au-dessus de la cheville, bras à l’horizontale, des deux côtés.'},
    {cle: 'triangle', nom: 'Triangle', picto: 'triangle', phase: 'debout', min: 4, niv: 'ty', z: ['hanches', 'dos'], c: 'Jambes tendues sans bloquer, buste allongé sur le côté.'},
    {cle: 'chaise', nom: 'La chaise', picto: 'chaise', phase: 'debout', min: 3, niv: 'y', z: ['jambes'], p: ['genoux'], c: 'Fléchir les genoux comme pour s’asseoir, bras levés, 5 respirations.'},
    {cle: 'fente', nom: 'Fente basse', picto: 'fente', phase: 'debout', min: 4, niv: 'ty', z: ['hanches'], p: ['genoux'], c: 'Genou arrière sur un coussin, bassin qui avance doucement.'},
    {cle: 'pince-debout', nom: 'Flexion avant debout, genoux souples', picto: 'pince_debout', phase: 'debout', min: 2, niv: 'ty', z: ['dos'], p: ['tete-en-bas'], c: 'Se pencher genoux fléchis, laisser pendre la tête et les bras.'},
    {cle: 'arbre', nom: 'L’arbre', picto: 'arbre', phase: 'equilibre', min: 3, niv: 'dty', z: ['equilibre'], c: 'Pied sur la cheville, le mollet ou la cuisse ; un mur à portée de main.'},
    {cle: 'equilibre-chaise', nom: 'Équilibre en tenant une chaise', picto: 'chaise_assis', phase: 'equilibre', min: 3, niv: 'd', z: ['equilibre'], c: 'Lever un genou, tenir 3 secondes, alterner.'},
    {cle: 'marche-ligne', nom: 'Marche sur une ligne', picto: 'marche', phase: 'equilibre', min: 2, niv: 'dt', z: ['equilibre'], c: 'Un pied devant l’autre, lentement, regard loin devant.'},
    {cle: 'planche', nom: 'Planche (sur les genoux si besoin)', picto: 'planche', phase: 'sol', min: 2, niv: 'ty', z: ['dos', 'ventre'], p: ['poignets'], c: 'Corps aligné, expirer pendant l’effort, 3 à 5 respirations.'},
    {cle: 'chien', nom: 'Chien tête en bas', picto: 'chien', phase: 'sol', min: 3, niv: 'ty', z: ['dos', 'epaules'], p: ['tete-en-bas', 'poignets'], c: 'Genoux fléchis, dos long, 5 respirations.'},
    {cle: 'sphinx', nom: 'Sphinx', picto: 'sphinx', phase: 'sol', min: 3, niv: 'dty', z: ['dos'], c: 'Sur le ventre, avant-bras au sol, épaules basses.'},
    {cle: 'pont', nom: 'Demi-pont', picto: 'pont', phase: 'sol', min: 3, niv: 'dty', z: ['dos', 'ventre'], c: 'Monter le bassin à l’inspiration, dérouler à l’expiration (6 fois).'},
    {cle: 'enfant', nom: 'Posture de l’enfant', picto: 'enfant', phase: 'sol', min: 2, niv: 'dty', z: ['dos', 'detente'], p: ['genoux'], c: 'Front sur un coussin, respiration dans le dos.'},
    {cle: 'papillon', nom: 'Papillon', picto: 'papillon', phase: 'sol', min: 3, niv: 'dty', z: ['hanches'], c: 'Plantes de pied jointes, genoux qui s’ouvrent, dos long.'},
    {cle: 'bras-jambe', nom: 'Bras et jambe opposés à quatre pattes', picto: 'chat', phase: 'sol', min: 3, niv: 'ty', z: ['dos', 'equilibre', 'ventre'], p: ['genoux'], c: 'Tendre un bras et la jambe opposée, bassin stable.'},
    {cle: 'pince-assise', nom: 'Flexion avant assise', picto: 'pince_assise', phase: 'etirements', min: 3, niv: 'dty', z: ['dos', 'jambes'], c: 'Genoux fléchis, dos qui s’arrondit sans forcer.'},
    {cle: 'torsion-assise', nom: 'Torsion assise', picto: 'torsion_assise', phase: 'etirements', min: 3, niv: 'dty', z: ['dos'], c: 'Grandir le dos à l’inspiration, tourner à l’expiration, des deux côtés.'},
    {cle: 'torsion-allongee', nom: 'Torsion allongée', picto: 'torsion_allongee', phase: 'etirements', min: 3, niv: 'dty', z: ['dos', 'hanches', 'detente'], c: 'Genoux qui tombent d’un côté puis de l’autre.'},
    {cle: 'etirement-epaules', nom: 'Ouverture des épaules', picto: 'bras_leves', phase: 'etirements', min: 2, niv: 'dty', z: ['epaules'], c: 'Mains entrelacées derrière le dos ou bras levés, doigts entrelacés.'},
    {cle: 'jambes-mur', nom: 'Jambes au mur', picto: 'jambes_mur', phase: 'etirements', min: 4, niv: 'dty', z: ['detente', 'jambes'], p: ['tete-en-bas'], c: 'Fesses près du mur, bras ouverts, respiration lente.'},
    {cle: 'savasana', nom: 'Relaxation allongée', picto: 'savasana', phase: 'relaxation', min: 6, niv: 'dty', z: ['detente', 'tous'], c: 'Allongé, couvert, laisser le corps se poser. Retour progressif.'},
    {cle: 'bodyscan', nom: 'Voyage dans le corps (relaxation guidée)', picto: 'savasana', phase: 'relaxation', min: 10, niv: 'dty', z: ['detente'], c: 'Attention posée sur chaque partie du corps, des pieds à la tête.'},
    {cle: 'meditation', nom: 'Méditation assise', picto: 'tailleur', phase: 'relaxation', min: 5, niv: 'ty', z: ['detente', 'respiration'], c: 'Assis, observer le souffle ; revenir doucement quand l’esprit s’échappe.'}
  ];
  var ZONES = {tous: 'Tout le corps', dos: 'Dos', hanches: 'Hanches', epaules: 'Nuque et épaules', equilibre: 'Équilibre', detente: 'Détente et sommeil', respiration: 'Respiration', jambes: 'Jambes'};
  var NIVEAUX = {d: 'Doux (seniors, reprise)', t: 'Tous niveaux', y: 'Plus dynamique'};
  var PRECAUTIONS = {'tete-en-bas': 'Sans tête en bas (tension, glaucome, grossesse)', genoux: 'Sans appui sur les genoux', poignets: 'Sans appui sur les poignets'};

  /* Petit générateur pseudo-aléatoire reproductible */
  function hasard(graine) { var x = (graine >>> 0) || 1; return function () { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

  function generer(o) {
    o = o || {};
    var duree = Math.max(20, Math.min(120, Math.round(+o.duree || 60))), niv = NIVEAUX[o.niveau] ? o.niveau : 't', zone = ZONES[o.zone] ? o.zone : 'tous';
    var exclure = o.exclure || [], sans = o.sans || [], alea = hasard(o.graine || 1);
    var ok = function (x) { return x.niv.indexOf(niv) >= 0 && exclure.indexOf(x.cle) < 0 && !(x.p || []).some(function (p) { return sans.indexOf(p) >= 0; }); };
    /* La relaxation a sa part réservée ; les autres temps ne dépassent jamais leur part (le reste non utilisé passe au temps suivant) */
    var relax = Math.max(5, Math.round(duree * 0.15)), dispo = duree - relax, etapes = [], report = 0, utilise = 0;
    var autres = PHASES.filter(function (ph) { return ph.cle !== 'relaxation'; }), parts = autres.reduce(function (m, ph) { return m + ph.part; }, 0);
    function candidats(ph) {
      return P.filter(function (x) { return x.phase === ph && ok(x); })
        .map(function (x) { return {x: x, poids: (x.z.indexOf(zone) >= 0 ? 2 : 0) + alea()}; }).sort(function (a, b) { return b.poids - a.poids; }).map(function (y) { return y.x; });
    }
    function ajouter(x, ph, m) { etapes.push({cle: x.cle, nom: x.nom, picto: x.picto, phase: ph.cle, phaseNom: ph.nom, minutes: m, consigne: x.c}); }
    autres.forEach(function (ph, n) {
      var budget = n === autres.length - 1 ? dispo - utilise : Math.round(dispo * ph.part / parts) + report;
      if (ph.cle === 'equilibre' && duree < 30) { report = budget; return; }
      var t = 0;
      candidats(ph.cle).forEach(function (x) { if (t + x.min <= budget) { ajouter(x, ph, x.min); t += x.min; } });
      report = budget - t; utilise += t;
    });
    var phR = PHASES[PHASES.length - 1], restant = duree - utilise;
    var rel = candidats('relaxation').filter(function (x) { return x.min <= restant; })[0] || P.filter(function (x) { return x.cle === 'savasana'; })[0];
    ajouter(rel, phR, restant);
    var total = etapes.reduce(function (s, e) { return s + e.minutes; }, 0);
    return {duree: duree, niveau: niv, zone: zone, total: total, etapes: etapes};
  }
  racine.SEQUENCES = {phases: PHASES, postures: P, zones: ZONES, niveaux: NIVEAUX, precautions: PRECAUTIONS, generer: generer};
  if (typeof module !== 'undefined' && module.exports) module.exports = racine.SEQUENCES;
})(typeof window !== 'undefined' ? window : globalThis);
