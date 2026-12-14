/*
 * Un chemin vers Soi — 1.11.0 : organiser un stage ou un séminaire
 * ------------------------------------------------------------------
 * Chaque stage peut recevoir une organisation (st.orga) : lieux (prêt ou location),
 * repas, couchage, programme, intervenants, tâches. Tout ce qui se paie entre dans le
 * prix conseillé : les frais fixes (salle, honoraires, défraiements, autres dépenses)
 * sont répartis sur tous les participants, les repas comptent par personne, le
 * couchage devient un supplément « avec hébergement ».
 */
(function (racine) {
  'use strict';
  var C = racine.CDS, Y = racine.CDS_YOGA;
  if (!C) return;
  var MAX = {jours: 60, places: 1000};

  C.FORMATS_STAGE = {atelier: 'Atelier (quelques heures)', jour: 'Stage d’une journée', plusieurs: 'Stage de plusieurs jours', seminaire: 'Séminaire'};
  C.MODES_SALLE = {location: 'Location', pret: 'Prêt (gratuit)'};
  C.STATUTS_LIEU = {repere: 'Repéré', demande: 'Demandé', reserve: 'Réservé', signe: 'Contrat signé', paye: 'Payé'};
  C.TYPES_CHAMBRE = {individuelle: 'Individuelle', double: 'Double', triple: 'Triple', dortoir: 'Dortoir'};
  C.FORMULES_REPAS = {lieu: 'Préparés par le lieu', traiteur: 'Traiteur', partage: 'Auberge espagnole', surplace: 'Faits sur place', aucun: 'Pas de repas'};
  C.TYPES_PROGRAMME = {pratique: 'Pratique', pranayama: 'Pranayama', meditation: 'Méditation', nidra: 'Yoga nidra', theorie: 'Théorie', repas: 'Repas', libre: 'Temps libre', balade: 'Balade', accueil: 'Accueil'};
  C.UNITES_HONORAIRES = {forfait: 'Forfait', jour: 'Par jour', heure: 'Par heure'};
  C.TACHES_STAGE = [
    ['Réserver la salle (contrat, arrhes)', 90], ['Réserver le couchage', 75], ['Fixer le programme et les intervenants', 60],
    ['Calculer le prix et faire le flyer', 60], ['Annoncer le stage (site, réseaux, WhatsApp)', 45], ['Relancer les inscriptions', 21],
    ['Confirmer le nombre de repas et les régimes', 10], ['Envoyer les infos pratiques aux participants', 7], ['Répartir les chambres', 5],
    ['Préparer le matériel à emporter', 2], ['Encaisser les soldes', 0], ['Faire le bilan et remercier les participants', -7]
  ];

  /* ---------- Champs modifiables et leur contrôle ---------- */
  var SCHEMAS = {
    orga: {format: Object.keys(C.FORMATS_STAGE), nuits: 'i0-60', base: ['places', 'inscrits', 'nombre'], nombre: 'i1-1000', marge: 'n0-100', arrondi: ['1', '5', '10'],
      repasFormule: Object.keys(C.FORMULES_REPAS), hebergesPrevus: 'i0-1000', lieuChoisi: 't', notes: 'T', bilanNotes: 'T', infos: 'T'},
    lieux: {nom: 't', contact: 't', adresse: 't', capacite: 'i0-1000', fournit: 't', mode: Object.keys(C.MODES_SALLE), prix: 'm', unite: ['jour', 'forfait'], contrepartie: 'm',
      arrhes: 'm', caution: 'm', dateLimite: 'd', statut: Object.keys(C.STATUTS_LIEU), couchage: 'b', repas: 'b', distanceKm: 'n0-2000', note: 'T'},
    repas: {libelle: 't', quantite: 'i0-200', prix: 'm'},
    chambres: {nom: 't', type: Object.keys(C.TYPES_CHAMBRE), lits: 'i0-60', prixNuit: 'm', linge: 'b'},
    programme: {jour: 'i1-60', debut: 'h', fin: 'h', titre: 't', type: Object.keys(C.TYPES_PROGRAMME)},
    intervenants: {nom: 't', role: 't', honoraires: 'm', unite: Object.keys(C.UNITES_HONORAIRES), heures: 'n0-2000', defraiement: 'm', transport: 'm', nourri: 'b', loge: 'b'},
    taches: {libelle: 't', avant: 'i-365-365', fait: 'b'},
    inscrits: {hebergement: 'b', regime: 't', chambreId: 't'}
  };
  C.SCHEMAS_ORGA = SCHEMAS;
  function lire(regle, v, nom) {
    if (Array.isArray(regle)) { v = String(v); if (regle.indexOf(v) < 0) throw new Error('Valeur impossible pour « ' + nom + ' » : ' + v); return v; }
    if (regle === 'b') return v === true || v === 'true' || v === 'on' || v === 1 || v === '1';
    if (regle === 't') return String(v == null ? '' : v).trim().slice(0, 200);
    if (regle === 'T') return String(v == null ? '' : v).slice(0, 4000);
    if (regle === 'm') { if (v === '' || v == null) return 0; var m = C.montant(v); if (m == null) throw new Error('Montant impossible : ' + v); return m; }
    if (regle === 'd') { if (!v) return ''; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error('Date impossible : ' + v); return v; }
    if (regle === 'h') { if (!v) return ''; if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw new Error('Heure impossible : ' + v); return v; }
    var r = /^([in])(-?\d+)-(\d+)$/.exec(regle);
    if (r) {
      var s = String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.');
      var n = s === '' ? 0 : Number(s), lo = +r[2], hi = +r[3];
      if (!isFinite(n) || n < lo || n > hi || (r[1] === 'i' && Math.floor(n) !== n)) throw new Error('Nombre impossible pour « ' + nom + ' » : ' + v + ' (de ' + lo + ' à ' + hi + (r[1] === 'i' ? ', entier' : '') + ')');
      return n;
    }
    throw new Error('Champ inconnu : ' + nom);
  }

  function nbJours(st) {
    var iso = /^\d{4}-\d{2}-\d{2}$/;
    if (!st.debut || !iso.test(st.debut)) return 1;
    var e = st.fin && iso.test(st.fin) ? C.ecartJours(st.debut, st.fin) : 0;
    return Math.min(MAX.jours, Math.max(0, e) + 1);
  }
  C.joursStage = nbJours;

  /* Crée (ou complète) l'organisation d'un stage */
  C.orgaStage = function (st) {
    if (!st) throw new Error('Stage introuvable');
    var j = nbJours(st), o = st.orga && typeof st.orga === 'object' && !Array.isArray(st.orga) ? st.orga : null;
    if (!o) {
      o = st.orga = {format: j > 1 ? 'plusieurs' : 'jour', nuits: Math.max(0, j - 1), base: 'places', nombre: Math.max(1, +st.places || 10), marge: 0, arrondi: '1',
        repasFormule: j > 1 ? 'lieu' : 'aucun', hebergesPrevus: 0, lieuChoisi: '', notes: '', bilanNotes: '', infos: '',
        lieux: [], repas: [], chambres: [], programme: [], intervenants: [], taches: []};
      o.taches = C.TACHES_STAGE.map(function (t) { return {id: C.id('tch'), libelle: t[0], avant: t[1], fait: false}; });
    }
    var DEF = {format: 'jour', nuits: 0, base: 'places', nombre: 10, marge: 0, arrondi: '1', repasFormule: 'aucun', hebergesPrevus: 0};
    Object.keys(SCHEMAS.orga).forEach(function (k) { if (o[k] === undefined || o[k] === null) o[k] = DEF[k] !== undefined ? DEF[k] : ''; });
    ['lieux', 'repas', 'chambres', 'programme', 'intervenants', 'taches'].forEach(function (k) { if (!Array.isArray(o[k])) o[k] = []; o[k] = o[k].filter(function (x) { return x && typeof x === 'object'; }); o[k].forEach(function (x) { if (!x.id) x.id = C.id(k.slice(0, 3)); }); });
    o.chambres.forEach(function (c) { if (!Array.isArray(c.occupants)) c.occupants = []; });
    (st.inscrits || []).forEach(function (i) { if (i.hebergement === undefined) i.hebergement = false; });
    return o;
  };

  var DEFAUTS = {
    lieux: function () { return {nom: 'Nouveau lieu', contact: '', adresse: '', capacite: 0, fournit: '', mode: 'location', prix: 0, unite: 'jour', contrepartie: 0, arrhes: 0, caution: 0, dateLimite: '', statut: 'repere', couchage: false, repas: false, distanceKm: 0, note: ''}; },
    repas: function () { return {libelle: 'Déjeuner', quantite: 1, prix: 0}; },
    chambres: function () { return {nom: 'Chambre', type: 'double', lits: 2, prixNuit: 0, linge: true, occupants: []}; },
    programme: function () { return {jour: 1, debut: '09:00', fin: '10:30', titre: 'Hatha yoga', type: 'pratique'}; },
    intervenants: function () { return {nom: '', role: 'Enseignante', honoraires: 0, unite: 'jour', heures: 0, defraiement: 0, transport: 0, nourri: true, loge: false}; },
    taches: function () { return {libelle: 'Nouvelle tâche', avant: 7, fait: false}; }
  };
  function stage(d, stId) { var st = C.parId(d.stages, stId); if (!st) throw new Error('Stage introuvable'); C.orgaStage(st); return st; }
  function controler(liste, x) {
    var S = SCHEMAS[liste], out = {};
    Object.keys(x || {}).forEach(function (k) { if (k === 'id' || k === 'occupants') return; if (!S[k]) throw new Error('Champ inconnu : ' + k); out[k] = lire(S[k], x[k], k); });
    if (liste === 'programme' && out.debut && out.fin && out.fin <= out.debut) throw new Error('La fin doit venir après le début');
    return out;
  }
  C.ajouterOrga = function (d, stId, liste, x) {
    var st = stage(d, stId); if (!DEFAUTS[liste]) throw new Error('Liste inconnue : ' + liste);
    var e = Object.assign({id: C.id(liste.slice(0, 3))}, DEFAUTS[liste](), controler(liste, x));
    if (liste === 'programme' && e.jour > nbJours(st)) throw new Error('Le stage ne dure que ' + nbJours(st) + ' jour(s)');
    st.orga[liste].push(e);
    if (liste === 'lieux' && !st.orga.lieuChoisi) st.orga.lieuChoisi = e.id;
    return e;
  };
  /* Modifie un champ : liste 'orga' (réglages du stage), 'inscrits' ou une des listes */
  C.majOrga = function (d, stId, liste, id, champ, valeur) {
    var st = stage(d, stId), o = st.orga, S = SCHEMAS[liste];
    if (!S || !S[champ]) throw new Error('Champ inconnu : ' + champ);
    var v = lire(S[champ], valeur, champ);
    if (liste === 'orga') { if (champ === 'lieuChoisi' && v && !C.parId(o.lieux, v)) throw new Error('Lieu introuvable'); o[champ] = v; return o; }
    var cible = C.parId(liste === 'inscrits' ? st.inscrits : o[liste], id); if (!cible) throw new Error('Élément introuvable');
    if (liste === 'programme') {
      var essai = Object.assign({}, cible); essai[champ] = v;
      if (essai.debut && essai.fin && essai.fin <= essai.debut) throw new Error('La fin doit venir après le début');
      if (champ === 'jour' && v > nbJours(st)) throw new Error('Le stage ne dure que ' + nbJours(st) + ' jour(s)');
    }
    if (liste === 'inscrits' && champ === 'chambreId') return C.placerDansChambre(d, stId, id, v);
    cible[champ] = v;
    if (liste === 'inscrits' && champ === 'hebergement' && !v) { o.chambres.forEach(function (c) { c.occupants = c.occupants.filter(function (x) { return x !== id; }); }); cible.chambreId = ''; }
    return cible;
  };
  C.retirerOrga = function (d, stId, liste, id) {
    var st = stage(d, stId), l = st.orga[liste]; if (!Array.isArray(l)) throw new Error('Liste inconnue : ' + liste);
    var n = l.length; st.orga[liste] = l.filter(function (x) { return x.id !== id; });
    if (liste === 'lieux' && st.orga.lieuChoisi === id) st.orga.lieuChoisi = st.orga.lieux[0] ? st.orga.lieux[0].id : '';
    if (liste === 'chambres') (st.inscrits || []).forEach(function (i) { if (i.chambreId === id) i.chambreId = ''; });
    return st.orga[liste].length < n;
  };
  /* Chambres : un inscrit dans une chambre (dans la limite des lits) */
  C.placerDansChambre = function (d, stId, inscritId, chambreId) {
    var st = stage(d, stId), ins = C.parId(st.inscrits, inscritId); if (!ins) throw new Error('Inscrit introuvable');
    st.orga.chambres.forEach(function (c) { c.occupants = c.occupants.filter(function (x) { return x !== inscritId; }); });
    ins.chambreId = '';
    if (!chambreId) return ins;
    var ch = C.parId(st.orga.chambres, chambreId); if (!ch) throw new Error('Chambre introuvable');
    if (ch.occupants.length >= (+ch.lits || 0)) throw new Error('La chambre « ' + ch.nom + ' » est pleine (' + ch.lits + ' lit(s))');
    ch.occupants.push(inscritId); ins.chambreId = chambreId; ins.hebergement = true;
    return ins;
  };

  /* Repas types selon la durée : déjeuner chaque jour, dîner et petit-déjeuner chaque nuit, collation */
  C.repasTypes = function (d, stId, prix) {
    var st = stage(d, stId), j = nbJours(st), n = st.orga.nuits; prix = prix || {};
    st.orga.repas = [['Petit-déjeuner', n, prix.petitdej || 0], ['Déjeuner', j, prix.dejeuner || 0], ['Dîner', n, prix.diner || 0], ['Collations et tisanes', j, prix.collation || 0]]
      .filter(function (r) { return r[1] > 0; }).map(function (r) { return {id: C.id('rep'), libelle: r[0], quantite: r[1], prix: C.montant(r[2]) || 0}; });
    return st.orga.repas;
  };
  /* Programme type d'une journée de Hatha yoga, pour chaque jour */
  C.programmeType = function (d, stId) {
    var st = stage(d, stId), j = nbJours(st), out = [];
    for (var k = 1; k <= j; k++) {
      var b = k === 1 ? [['09:30', '10:00', 'Accueil, thé', 'accueil']] : [['07:30', '08:15', 'Pranayama et méditation', 'pranayama'], ['08:15', '09:00', 'Petit-déjeuner', 'repas']];
      b = b.concat([['10:00', '12:00', 'Hatha yoga', 'pratique'], ['12:30', '14:00', 'Déjeuner', 'repas'], ['14:00', '15:30', 'Temps libre ou balade', 'libre'], ['15:30', '17:00', 'Atelier : postures et souffle', 'theorie'], ['17:15', '18:00', 'Yoga nidra', 'nidra']]);
      if (k < j && st.orga.nuits) b.push(['19:30', '21:00', 'Dîner', 'repas']);
      b.forEach(function (x) { out.push({id: C.id('pro'), jour: k, debut: x[0], fin: x[1], titre: x[2], type: x[3]}); });
    }
    st.orga.programme = out; return out;
  };

  /* ---------- Le prix : tout ce qui se paie ---------- */
  function lieuChoisi(o, lieuId) { return C.parId(o.lieux, lieuId || o.lieuChoisi) || o.lieux[0] || null; }
  function coutSalle(l, jours) { if (!l) return 0; if (l.mode === 'pret') return +l.contrepartie || 0; return C.arrondi((+l.prix || 0) * (l.unite === 'forfait' ? 1 : jours)); }
  function coutIntervenant(x, jours) { var n = x.unite === 'forfait' ? 1 : x.unite === 'heure' ? (+x.heures || 0) : jours; return C.arrondi((+x.honoraires || 0) * n + (+x.defraiement || 0) + (+x.transport || 0)); }
  function arrondirHaut(v, pas) { pas = +pas || 1; return C.arrondi(Math.ceil(C.arrondi(v) / pas - 1e-9) * pas); }
  C.coutSalle = coutSalle; C.coutIntervenant = coutIntervenant;

  C.inscritsActifs = function (st) { return (st.inscrits || []).filter(function (i) { return !i.attente; }); };
  /* Nombre de participants sur lequel on répartit les frais */
  C.baseRepartition = function (st) {
    var o = st.orga || {}, n = o.base === 'inscrits' ? C.inscritsActifs(st).length : o.base === 'nombre' ? +o.nombre || 0 : +st.places || 0;
    return Math.max(1, n);
  };
  C.prixStage = function (d, st, opts) {
    opts = opts || {}; var o = C.orgaStage(st), jours = nbJours(st), nuits = Math.min(+o.nuits || 0, MAX.jours);
    var lieu = lieuChoisi(o, opts.lieuId), N = opts.n ? Math.max(1, +opts.n) : C.baseRepartition(st);
    var salle = coutSalle(lieu, jours);
    var repas = C.arrondi(o.repasFormule === 'aucun' ? 0 : o.repas.reduce(function (s, r) { return s + (+r.quantite || 0) * (+r.prix || 0); }, 0));
    var lits = o.chambres.reduce(function (s, c) { return s + (+c.lits || 0); }, 0);
    var couchageTotal = C.arrondi(o.chambres.reduce(function (s, c) { return s + (+c.prixNuit || 0); }, 0) * nuits);
    var heberges = Math.max(1, +o.hebergesPrevus || lits || 1);
    var parLit = couchageTotal ? C.arrondi(couchageTotal / heberges) : 0;
    var honoraires = 0, repasIntervenants = 0, logeIntervenants = 0;
    o.intervenants.forEach(function (x) { honoraires += coutIntervenant(x, jours); if (x.nourri) repasIntervenants += repas; if (x.loge) logeIntervenants += parLit; });
    honoraires = C.arrondi(honoraires); repasIntervenants = C.arrondi(repasIntervenants); logeIntervenants = C.arrondi(logeIntervenants);
    var extrasIntervenants = C.arrondi(repasIntervenants + logeIntervenants);
    var autres = C.arrondi((st.depensesPrevues || []).reduce(function (s, x) { return s + (+x.montant || 0); }, 0));
    var fixes = C.arrondi(salle + honoraires + extrasIntervenants + autres);
    var k = 1 + (+o.marge || 0) / 100;
    var prixBrut = (fixes / N + repas) * k;
    var prix = arrondirHaut(prixBrut, o.arrondi);
    var supplement = arrondirHaut(parLit * k, o.arrondi);
    var marge = prix - repas;
    return {
      jours: jours, nuits: nuits, participants: N, lieu: lieu ? lieu.nom : '', modeSalle: lieu ? lieu.mode : '',
      salle: salle, honoraires: honoraires, extrasIntervenants: extrasIntervenants, repasIntervenants: repasIntervenants, logeIntervenants: logeIntervenants, autres: autres, fixes: fixes,
      parPersonne: {salle: C.arrondi(salle / N), honoraires: C.arrondi((honoraires + extrasIntervenants) / N), autres: C.arrondi(autres / N), repas: repas, hebergement: parLit},
      repasParPersonne: repas, couchage: {total: couchageTotal, lits: lits, heberges: heberges, parPersonne: parLit},
      prixConseille: prix, supplementHebergement: supplement, prixAvecHebergement: C.arrondi(prix + supplement),
      seuil: marge > 0 ? Math.ceil(fixes / marge - 1e-9) : null,
      capaciteDepassee: !!(lieu && lieu.capacite && N > lieu.capacite)
    };
  };
  C.appliquerPrixStage = function (d, stId) {
    var st = stage(d, stId), r = C.prixStage(d, st);
    st.prix = r.prixConseille; st.prixHebergement = r.couchage.total ? r.supplementHebergement : 0;
    return r;
  };
  C.prixInscrit = function (st, ins) { return C.arrondi((+st.prix || 0) + (ins && ins.hebergement ? (+st.prixHebergement || 0) : 0)); };
  /* Comparer les lieux : prix conseillé si on choisissait chacun d'eux */
  C.comparerLieux = function (d, stId) {
    var st = stage(d, stId);
    return st.orga.lieux.map(function (l) { var r = C.prixStage(d, st, {lieuId: l.id}); return {id: l.id, nom: l.nom, mode: l.mode, salle: r.salle, capacite: l.capacite, couchage: l.couchage, repas: l.repas, distanceKm: l.distanceKm, statut: l.statut, prixConseille: r.prixConseille, choisi: (st.orga.lieuChoisi || (st.orga.lieux[0] || {}).id) === l.id}; });
  };

  /* Budget réel du stage : dépenses selon les inscrits réels, recettes avec les suppléments */
  var budgetBase = C.budgetStage;
  if (budgetBase && !budgetBase.__v111) {
    C.budgetStage = function (d, st) {
      var b = budgetBase.apply(this, arguments);
      if (!st || !st.orga) return b;
      var actifs = C.inscritsActifs(st), r = C.prixStage(d, st, {n: Math.max(1, actifs.length)});
      /* le lit des intervenants est déjà dans le couchage total : on ne le compte pas deux fois */
      var mangeurs = actifs.length, dep = C.arrondi(r.fixes - r.logeIntervenants + r.repasParPersonne * mangeurs + r.couchage.total);
      var recettes = C.arrondi(actifs.reduce(function (s, i) { return s + C.prixInscrit(st, i); }, 0));
      b.depenses = dep; b.recettesPrevues = recettes; b.resteAEncaisser = C.arrondi(recettes - b.encaisse); b.benefice = C.arrondi(recettes - dep);
      /* seuil : nombre de participants pour couvrir les frais fixes (le couchage est payé par les suppléments) */
      var m = (+st.prix || 0) - r.repasParPersonne;
      b.seuil = m > 0 ? Math.ceil(r.fixes / m - 1e-9) : null;
      b.coutParPersonne = actifs.length ? C.arrondi(dep / actifs.length) : null;
      b.heberges = actifs.filter(function (i) { return i.hebergement; }).length;
      return b;
    };
    C.budgetStage.__v111 = true;
  }
  /* Bilan : prévu (sur la base de répartition) et réel (dépenses enregistrées pour ce stage) */
  C.bilanStage = function (d, st) {
    var b = C.budgetStage(d, st), prevu = st.orga ? C.prixStage(d, st) : null;
    var reelles = C.arrondi(d.depenses.filter(function (x) { return x.stageId === st.id; }).reduce(function (s, x) { return s + x.montant; }, 0));
    return {budget: b, prevu: prevu, depensesEnregistrees: reelles, resultatReel: C.arrondi(b.encaisse - reelles)};
  };

  /* ---------- Tâches ---------- */
  C.tachesStage = function (st, auj) {
    auj = auj || C.dateISO(new Date()); var o = C.orgaStage(st);
    return o.taches.map(function (t) {
      var e = st.debut ? C.ajouterJours(st.debut, -(+t.avant || 0)) : '';
      return Object.assign({}, t, {echeance: e, retard: !t.fait && e && e < auj, bientot: !t.fait && e && e >= auj && e <= C.ajouterJours(auj, 7)});
    }).sort(function (a, b) { return a.echeance < b.echeance ? -1 : a.echeance > b.echeance ? 1 : 0; });
  };
  var alertesBase = C.alertes;
  if (alertesBase && !alertesBase.__v111) {
    C.alertes = function (d, aujourdHui) {
      var t = alertesBase.apply(this, arguments) || [], auj = aujourdHui || C.dateISO(new Date());
      d.stages.forEach(function (st) {
        if (!st.orga || !st.debut || C.ajouterJours(st.fin || st.debut, 7) < auj) return;
        var l = C.tachesStage(st, auj), r = l.filter(function (x) { return x.retard; }), b = l.filter(function (x) { return x.bientot; });
        if (r.length) t.push({type: 'orga', stageId: st.id, niveau: 'warn', texte: st.titre + ' : ' + r.length + ' tâche(s) d’organisation en retard (' + r[0].libelle + ')'});
        else if (b.length) t.push({type: 'orga', stageId: st.id, niveau: 'info', texte: st.titre + ' : à faire avant le ' + b[0].echeance.split('-').reverse().join('/') + ' — ' + b[0].libelle});
        var lieu = lieuChoisi(st.orga);
        if (lieu && lieu.dateLimite && ['repere', 'demande'].indexOf(lieu.statut) >= 0 && lieu.dateLimite >= auj && lieu.dateLimite <= C.ajouterJours(auj, 14)) t.push({type: 'orga', stageId: st.id, niveau: 'warn', texte: st.titre + ' : confirmer « ' + lieu.nom + ' » avant le ' + lieu.dateLimite.split('-').reverse().join('/')});
      });
      return t;
    };
    C.alertes.__v111 = true;
  }

  /* « À faire aujourd'hui » de l'accueil : tâches d'organisation et matériel à changer */
  var accueilBase = C.accueil;
  if (accueilBase && !accueilBase.__v111) {
    C.accueil = function (d, auj) {
      var r = accueilBase.apply(this, arguments); if (!r || !Array.isArray(r.aFaire)) return r;
      auj = auj || C.dateISO(new Date());
      var n = 0; d.stages.forEach(function (st) { if (st.orga && st.debut && C.ajouterJours(st.fin || st.debut, 7) >= auj) n += C.tachesStage(st, auj).filter(function (x) { return x.retard || x.bientot; }).length; });
      if (n) r.aFaire.push({cle: 'orga', n: n, libelle: n > 1 ? 'tâches d’organisation de stage' : 'tâche d’organisation de stage', vue: 'orga', sous: 'taches'});
      if (C.finsDeVie) { var m = C.finsDeVie(d, auj).changer; if (m) r.aFaire.push({cle: 'materiel', n: m, libelle: m > 1 ? 'pièces de matériel à changer' : 'pièce de matériel à changer', vue: 'yoga', sous: 'materiel'}); }
      return r;
    };
    C.accueil.__v111 = true;
  }

  /* ---------- Régimes : gardés seulement le temps du stage ---------- */
  C.purgerRegimes = function (d, auj) {
    auj = auj || C.dateISO(new Date()); var n = 0;
    (d.stages || []).forEach(function (st) {
      var fin = st.fin || st.debut; if (!fin || fin >= auj) return;
      (st.inscrits || []).forEach(function (i) { if (i.regime) { delete i.regime; n++; } });
    });
    return n;
  };
  C.regimesStage = function (st) {
    var g = {};
    C.inscritsActifs(st).forEach(function (i) { var r = String(i.regime || '').trim(); if (r) g[r.toLowerCase()] = (g[r.toLowerCase()] || 0) + 1; });
    return Object.keys(g).sort().map(function (k) { return {regime: k, nombre: g[k]}; });
  };

  /* ---------- Matériel à emporter (inventaire de l'onglet « Matériel ») ---------- */
  C.materielStage = function (d, st) {
    var n = Math.max(C.inscritsActifs(st).length, st.orga && st.orga.base === 'nombre' ? +st.orga.nombre : 0) || +st.places || 1;
    var l = st.orga ? (st.orga.lieux.length ? lieuChoisi(st.orga) : null) : null;
    var b = C.besoinsMateriel ? C.besoinsMateriel(d, Math.min(n, 500), {gamme: 'eco', options: true, avecProf: true}) : null;
    return {participants: n, lieuFournit: l ? l.fournit : '', besoins: b, emporter: ['Enceinte ou bol chantant', 'Bougie (trataka)', 'Fiches imprimées et programme', 'Liste des inscrits et des chambres', 'Trousse de premiers secours', 'Bouilloire, tisanes, gobelets', 'Spray nettoyant pour les tapis']};
  };

  /* ---------- Textes pour les participants ---------- */
  C.infosPratiques = function (d, st) {
    var o = C.orgaStage(st), l = lieuChoisi(o), j = nbJours(st), dates = C.periodeTexte ? C.periodeTexte(st.debut, st.fin) : st.debut;
    var prog = o.programme.length ? '\n\nProgramme :\n' + o.programme.slice().sort(function (a, b) { return a.jour - b.jour || (a.debut < b.debut ? -1 : 1); }).map(function (p) { return (j > 1 ? 'Jour ' + p.jour + ' · ' : '') + p.debut + (p.fin ? '–' + p.fin : '') + ' ' + p.titre; }).join('\n') : '';
    return 'Bonjour,\n\nVoici les informations pratiques pour « ' + st.titre + ' » (' + dates + ').' +
      '\n\nLieu : ' + (l ? l.nom + (l.adresse ? ', ' + l.adresse : '') : (st.lieu || 'à préciser')) +
      (o.repasFormule !== 'aucun' ? '\nRepas : ' + C.FORMULES_REPAS[o.repasFormule].toLowerCase() + '. Signalez-moi votre régime alimentaire si besoin.' : '') +
      (o.chambres.length ? '\nCouchage : ' + (o.chambres.some(function (c) { return !c.linge; }) ? 'pensez à apporter draps et serviette.' : 'linge fourni.') : '') +
      '\n\nÀ apporter : tapis si vous en avez un, plaid, coussin, tenue souple et chaude, gourde.' +
      (o.infos ? '\n\n' + o.infos : '') + prog + '\n\nAu plaisir de partager ce moment avec vous,\n' + (d.asso.responsable || '');
  };
  C.confirmationInscription = function (d, st, ins) {
    var a = ins.adherentId ? C.parId(d.adherents, ins.adherentId) : null, nom = a ? a.prenom : (ins.nom || '');
    var verse = C.verseParInscrit ? C.verseParInscrit(d, st, ins.id) : 0, du = C.prixInscrit(st, ins);
    return 'Bonjour ' + nom + ',\n\nVotre inscription à « ' + st.titre + ' » est confirmée' + (ins.hebergement ? ', avec hébergement' : '') + '.\nPrix : ' + C.euros(du) + (verse ? ' — déjà réglé : ' + C.euros(verse) + ', reste : ' + C.euros(C.arrondi(du - verse)) : '') + '.\n\n' + C.infosPratiques(d, st).replace(/^Bonjour,\n\n/, '');
  };

  /* ---------- Dupliquer un stage pour une nouvelle édition ---------- */
  C.dupliquerStage = function (d, stId, decalage) {
    var st = C.parId(d.stages, stId); if (!st) throw new Error('Stage introuvable');
    var j = decalage == null ? 364 : +decalage, cp = JSON.parse(JSON.stringify(st));
    cp.id = C.id('stg'); cp.titre = st.titre + ' (nouvelle édition)'; cp.inscrits = [];
    if (cp.debut) cp.debut = C.ajouterJours(cp.debut, j); if (cp.fin) cp.fin = C.ajouterJours(cp.fin, j);
    if (cp.orga) {
      cp.orga.lieux.forEach(function (l) { l.statut = 'repere'; l.dateLimite = ''; l.id = C.id('lie'); });
      var ancien = st.orga.lieux.map(function (l) { return l.id; }), idx = ancien.indexOf(st.orga.lieuChoisi);
      cp.orga.lieuChoisi = idx >= 0 ? cp.orga.lieux[idx].id : (cp.orga.lieux[0] ? cp.orga.lieux[0].id : '');
      cp.orga.chambres.forEach(function (c) { c.occupants = []; c.id = C.id('cha'); });
      cp.orga.taches.forEach(function (t) { t.fait = false; t.id = C.id('tch'); });
      ['repas', 'programme', 'intervenants'].forEach(function (k) { cp.orga[k].forEach(function (x) { x.id = C.id(k.slice(0, 3)); }); });
      cp.orga.bilanNotes = '';
    }
    d.stages.push(cp); return cp;
  };

  /* ================== Migration v9 ================== */
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v111) {
    C.migrer = function (dd) {
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object' && Array.isArray(x.stages)) {
        x.stages.forEach(function (st) {
          if (st.orga !== undefined && (st.orga === null || typeof st.orga !== 'object' || Array.isArray(st.orga))) delete st.orga;
          if (st.orga) C.orgaStage(st);
          if (st.prixHebergement != null && C.montant(st.prixHebergement) == null) st.prixHebergement = 0;
        });
        C.purgerRegimes(x);
        x.version = C.VERSION_DONNEES;
      }
      return r;
    };
    C.migrer.__v111 = true;
  }

  /* Exemple : un séminaire d'été organisé (gîte, repas, chambres, Sarah comme enseignante) */
  var exempleBase = C.exemple;
  if (exempleBase && !exempleBase.__v111) {
    C.exemple = function () {
      var d = exempleBase.apply(this, arguments);
      if (d && Array.isArray(d.stages) && !C.parId(d.stages, 'stg-2')) {
        var st = {id: 'stg-2', titre: 'Séminaire d’été — Hatha yoga en immersion', type: 'stage', lieu: 'Gîte de Chaloux, Simiane-la-Rotonde', debut: '2027-07-09', fin: '2027-07-11', places: 12, prix: 0, acompte: 80,
          description: 'Trois jours d’immersion : Hatha yoga, pranayama, yoga nidra et balades.', depensesPrevues: [{libelle: 'Communication (affiches)', montant: 30}, {libelle: 'Assurance du séminaire', montant: 40}], inscrits: []};
        d.stages.push(st); C.orgaStage(st); st.orga.format = 'seminaire';
        var g = C.ajouterOrga(d, st.id, 'lieux', {nom: 'Gîte de Chaloux', adresse: 'Simiane-la-Rotonde', capacite: 14, mode: 'location', prix: 150, unite: 'jour', arrhes: 135, caution: 300, statut: 'reserve', couchage: true, repas: true, distanceKm: 32, fournit: 'Salle de 60 m², chaises, cuisine'});
        C.ajouterOrga(d, st.id, 'lieux', {nom: 'Salle des fêtes de Noyers', adresse: 'Noyers-sur-Jabron', capacite: 30, mode: 'pret', statut: 'repere', fournit: 'Grande salle, chaises, tables'});
        st.orga.lieuChoisi = g.id; st.orga.repasFormule = 'lieu';
        C.repasTypes(d, st.id, {petitdej: 7, dejeuner: 16, diner: 18, collation: 3});
        C.ajouterOrga(d, st.id, 'chambres', {nom: 'Chambre Lavande', type: 'double', lits: 2, prixNuit: 50});
        C.ajouterOrga(d, st.id, 'chambres', {nom: 'Chambre Thym', type: 'double', lits: 2, prixNuit: 50});
        C.ajouterOrga(d, st.id, 'chambres', {nom: 'Dortoir', type: 'dortoir', lits: 6, prixNuit: 120, linge: false});
        C.ajouterOrga(d, st.id, 'intervenants', {nom: d.asso.responsable || 'Sarah', role: 'Enseignante', honoraires: 150, unite: 'jour', nourri: true, loge: true});
        C.programmeType(d, st.id);
        C.appliquerPrixStage(d, st.id);
        var actifs = (d.adherents || []).filter(function (a) { return a.statut !== 'ancien'; }).slice(0, 2);
        actifs.forEach(function (a) { var i = C.inscrireStage(d, st, {adherentId: a.id}); i.hebergement = true; });
        C.inscrireStage(d, st, {nom: 'Claire (extérieure)', tel: ''});
        if (st.inscrits[0]) C.placerDansChambre(d, st.id, st.inscrits[0].id, st.orga.chambres[0].id);
      }
      return d;
    };
    C.exemple.__v111 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
