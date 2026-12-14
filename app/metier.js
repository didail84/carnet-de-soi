/*
 * Un chemin vers Soi — cœur métier (sans interface)
 * ------------------------------------------------------------------
 * Toutes les règles de gestion de l'association : saisons, adhésions,
 * cartes de séances, présences, accompagnements, stages, comptabilité,
 * alertes et statistiques. Aucune dépendance : marche dans l'appli,
 * la page Claude et sous Node (banc d'essai).
 */
(function (racine) {
  'use strict';

  var VERSION_DONNEES = 16;  // 16 : lettres aux mairies, demandes de salle (1.19.0) · 15 : statistiques du site internet (1.18.0) · 14 : échéances — péremption, abonnements, alertes (1.17.0) · 13 : suivi des envois (campagnes) (1.15.0) · 12 : contacts, sondages, listes d’appels, genre (1.14.0) · 11 : inscriptions par Google Sheet (1.13.0) · 10 : options, HelloAsso, suivi en yoga thérapie chiffré (1.12.0) · 9 : organisation des stages, durée de vie du matériel (1.11.0) · 8 : inventaire du matériel de yoga (1.10.0) · 7 : formations, disponibilités, liaison agenda Google/Outlook (1.7.0) · 6 : réglages, documents scannés par adhérent (1.5.0) · 2 : flyers, dépôts, documents, fiches (1.1.0) · 3 : créations PDF, publications, polices (1.2.0) · 4 : livres et suivi de lecture (1.3.0) · 5 : attente, rappels, imports, satisfaction, séances (1.4.0)
  var CDS = {VERSION_DONNEES: VERSION_DONNEES};

  /* ---------- Petits outils ---------- */
  var MAX_MONTANT = 100000;   // aucun montant d'une petite association ne dépasse 100 000 €
  var MAX_KM = 2000;
  CDS.arrondi = function (x) { return Math.round((Number(x) || 0) * 100) / 100; };
  CDS.id = function (prefixe) { return (prefixe || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  /* Lecture d'un nombre saisi : accepte la virgule ; renvoie null si vide, impossible, négatif ou démesuré */
  CDS.nombre = function (v, max) {
    if (v === null || v === undefined || v === '') return null;
    var n = typeof v === 'number' ? v : Number(String(v).replace(/\s/g, '').replace(',', '.'));
    if (!isFinite(n) || n < 0) return null;
    if (n > (max == null ? MAX_MONTANT : max)) return null;
    return n;
  };
  CDS.montant = function (v) { var n = CDS.nombre(v, MAX_MONTANT); return n == null ? null : CDS.arrondi(n); };
  CDS.euros = function (n) {
    n = Number(n); if (!isFinite(n)) n = 0;
    return n.toLocaleString('fr-FR', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + ' €';
  };
  CDS.dateISO = function (d) {
    d = d instanceof Date ? d : new Date(d);
    if (isNaN(d)) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  CDS.dateFR = function (iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return '';
    return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
  };
  function jourDe(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function ajouterJours(iso, n) { var d = jourDe(iso); d.setDate(d.getDate() + n); return CDS.dateISO(d); }
  CDS.ajouterJours = ajouterJours;
  CDS.ecartJours = function (a, b) { return Math.round((jourDe(b) - jourDe(a)) / 86400000); };
  CDS.JOURS = ['', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  /* 1 = lundi … 7 = dimanche */
  CDS.jourSemaine = function (iso) { var j = jourDe(iso).getDay(); return j === 0 ? 7 : j; };

  /* ---------- Saison : du 1er septembre au 31 août ---------- */
  CDS.saison = function (iso) {
    iso = iso || CDS.dateISO(new Date());
    var a = +iso.slice(0, 4), m = +iso.slice(5, 7);
    return m >= 9 ? a + '-' + (a + 1) : (a - 1) + '-' + a;
  };
  CDS.bornesSaison = function (saison) {
    var a = +saison.slice(0, 4);
    return {debut: a + '-09-01', fin: (a + 1) + '-08-31'};
  };
  CDS.dansSaison = function (iso, saison) { var b = CDS.bornesSaison(saison); return iso >= b.debut && iso <= b.fin; };

  /* ---------- Données de départ ---------- */
  CDS.TARIFS_DEFAUT = {
    unite: 15, carte5: 60, carte10: 100, adhesion: 20,
    indivAdulte: 40, indivReduit: 25,
    kmTarif: 0.40, kmGratuits: 10   // supplément de déplacement : à régler par Sarah (le site dit « sur demande »)
  };
  CDS.CARTES = {
    unite: {nom: 'Séance à l’unité', nb: 1},
    carte5: {nom: 'Carte 5 séances', nb: 5},
    carte10: {nom: 'Carte 10 séances', nb: 10}
  };
  CDS.MODES = {especes: 'Espèces', cheque: 'Chèque', virement: 'Virement', enligne: 'Paiement en ligne (HelloAsso)'};
  CDS.OBJETS = {adhesion: 'Adhésion', carte: 'Cartes et séances', individuel: 'Accompagnements', stage: 'Stages et ateliers', don: 'Dons', autre: 'Autres recettes'};
  CDS.CATEGORIES_DEPENSES = {salle: 'Location de salles', assurance: 'Assurance', materiel: 'Matériel', deplacement: 'Déplacements', communication: 'Communication / site', stage: 'Frais de stage', banque: 'Frais bancaires', formation: 'Formation', autre: 'Autre'};
  /* Vacances scolaires zone B (académie d'Aix-Marseille) — fin = jour de reprise (exclu) */
  CDS.VACANCES_DEFAUT = [
    {nom: 'Toussaint 2026', debut: '2026-10-17', fin: '2026-11-02'},
    {nom: 'Noël 2026', debut: '2026-12-19', fin: '2027-01-04'},
    {nom: 'Hiver 2027 (zone B)', debut: '2027-02-20', fin: '2027-03-08'},
    {nom: 'Printemps 2027 (zone B)', debut: '2027-04-17', fin: '2027-05-03'},
    {nom: 'Été 2027', debut: '2027-07-03', fin: '2027-09-01'}
  ];

  CDS.vide = function () {
    return {
      version: VERSION_DONNEES,
      asso: {
        nom: 'Un chemin vers Soi', sousTitre: 'Association de yoga — vallée du Jabron',
        responsable: 'Sarah Paquet', adresse: '', cp: '', ville: '', tel: '06 37 71 09 00', mail: 'unchemin04@gmail.com',
        site: 'https://yoga-therapie-04.fr', rna: '', siret: '', iban: '',
        tarifs: JSON.parse(JSON.stringify(CDS.TARIFS_DEFAUT)),
        bureau: [{role: 'Présidente', nom: ''}, {role: 'Trésorier(e)', nom: ''}, {role: 'Secrétaire', nom: ''}],
        echeances: [{libelle: 'Renouvellement de l’assurance', date: ''}],
        coffre: null,
        annulation: {delaiHeures: 24, decompte: true},
        lienSatisfaction: ''
      },
      lieux: [], cours: [], seances: [], vacances: JSON.parse(JSON.stringify(CDS.VACANCES_DEFAUT)),
      adherents: [], adhesions: [], cartes: [], paiements: [], remises: [],
      individuels: [], stages: [], depenses: [], ag: [],
      flyers: [], depots: [], documents: [], fiches: [],
      creations: [], publications: [], polices: [], comptesPub: {}, livres: [], suiviLivres: {},
      materiel: [], helloasso: {derniere: ''}, therapie: null, gsheet: {derniere: '', dernierEnvoi: '', correspondances: {}, inscriptions: {}, ignorees: {}}, contacts: [], sondages: [], appels: [], campagnes: [], abonnements: [], echeancesEtat: {}, echeancesNotif: '', siteStats: {}, lettres: {}, mairies: {}, gitesPrives: [], demandesLieux: [], formations: [], disponibilites: [], agendaSync: {fournisseur: '', calendrierId: '', liens: {}, derniere: '', occupes: [], journal: []},
      reglages: {}, rappelsFaits: {}, imports: [], pointages: [], satisfaction: [], seancesCreees: [], defis: [],
      postures: CDS.POSTURES.map(function (p) { return Object.assign({}, p); }),
      seancesTypes: CDS.SEANCES_TYPES.map(function (s) { return JSON.parse(JSON.stringify(s)); }),
      modeles: CDS.MODELES_MESSAGES.map(function (m) { return Object.assign({}, m); })
    };
  };

  /* Migration : toute ancienne sauvegarde est complétée sans rien perdre */
  CDS.migrer = function (d) {
    if (!d || typeof d !== 'object') return CDS.vide();
    var v = CDS.vide();
    Object.keys(v).forEach(function (k) {
      if (d[k] === undefined || d[k] === null) d[k] = v[k];
      else if (Array.isArray(v[k]) && !Array.isArray(d[k])) d[k] = v[k];
    });
    d.asso = Object.assign({}, v.asso, d.asso || {});
    d.asso.tarifs = Object.assign({}, CDS.TARIFS_DEFAUT, (d.asso && d.asso.tarifs) || {});
    d.adherents.forEach(function (a) { if (!a.statut) a.statut = 'actif'; if (!a.id) a.id = CDS.id('a'); });
    d.seances.forEach(function (s) { s.presents = s.presents || []; s.essais = s.essais || []; s.reserves = s.reserves || []; s.attente = s.attente || []; s.desistements = s.desistements || []; });
    d.asso.annulation = Object.assign({}, v.asso.annulation, d.asso.annulation || {});
    d.stages.forEach(function (s) { s.depensesPrevues = s.depensesPrevues || []; s.inscrits = s.inscrits || []; });
    d.version = VERSION_DONNEES;
    return d;
  };

  /* ---------- Recherche dans les listes ---------- */
  function parId(liste, id) { for (var i = 0; i < liste.length; i++) if (liste[i].id === id) return liste[i]; return null; }
  CDS.parId = parId;
  CDS.nomComplet = function (a) { return a ? ((a.prenom || '') + ' ' + (a.nom || '')).trim() || 'Sans nom' : '—'; };

  /* ---------- Adhésion ---------- */
  CDS.adhesionDe = function (d, adherentId, saison) {
    for (var i = 0; i < d.adhesions.length; i++) {
      var x = d.adhesions[i];
      if (x.adherentId === adherentId && x.saison === saison) return x;
    }
    return null;
  };
  CDS.adhesionAJour = function (d, adherentId, saison) { return !!CDS.adhesionDe(d, adherentId, saison || CDS.saison()); };

  /* ---------- Paiements (source unique des recettes) ---------- */
  CDS.ajouterPaiement = function (d, p) {
    var m = CDS.montant(p.montant);
    if (m == null) throw new Error('Montant impossible : ' + p.montant);
    if (!CDS.MODES[p.mode]) throw new Error('Mode de paiement inconnu');
    var x = {id: CDS.id('p'), date: p.date || CDS.dateISO(new Date()), montant: m, mode: p.mode, objet: CDS.OBJETS[p.objet] ? p.objet : 'autre',
      adherentId: p.adherentId || '', libelle: p.libelle || '', ref: p.ref || '', banque: p.banque || '', remiseId: ''};
    d.paiements.push(x);
    return x;
  };

  CDS.enregistrerAdhesion = function (d, adherentId, opts) {
    opts = opts || {};
    var saison = opts.saison || CDS.saison(opts.date);
    var deja = CDS.adhesionDe(d, adherentId, saison);
    if (deja) return deja;
    var montant = opts.montant != null ? CDS.montant(opts.montant) : d.asso.tarifs.adhesion;
    var a = parId(d.adherents, adherentId);
    var p = opts.mode ? CDS.ajouterPaiement(d, {date: opts.date, montant: montant, mode: opts.mode, objet: 'adhesion', adherentId: adherentId, libelle: 'Adhésion ' + saison + ' — ' + CDS.nomComplet(a), ref: opts.ref, banque: opts.banque}) : null;
    var x = {id: CDS.id('h'), adherentId: adherentId, saison: saison, date: opts.date || CDS.dateISO(new Date()), montant: montant, paiementId: p ? p.id : ''};
    d.adhesions.push(x);
    if (a && a.statut !== 'ancien') a.statut = 'actif';
    return x;
  };

  /* ---------- Cartes de séances ---------- */
  CDS.prixCarte = function (type, tarifs) { return CDS.arrondi(tarifs[type]); };
  CDS.prixParSeance = function (type, tarifs) { return CDS.arrondi(tarifs[type] / CDS.CARTES[type].nb); };

  CDS.vendreCarte = function (d, adherentId, type, opts) {
    opts = opts || {};
    if (!CDS.CARTES[type]) throw new Error('Type de carte inconnu');
    var prix = opts.prix != null ? CDS.montant(opts.prix) : CDS.prixCarte(type, d.asso.tarifs);
    if (prix == null) throw new Error('Prix impossible');
    var a = parId(d.adherents, adherentId);
    var p = opts.mode ? CDS.ajouterPaiement(d, {date: opts.date, montant: prix, mode: opts.mode, objet: 'carte', adherentId: adherentId, libelle: CDS.CARTES[type].nom + ' — ' + CDS.nomComplet(a), ref: opts.ref, banque: opts.banque}) : null;
    var c = {id: CDS.id('c'), adherentId: adherentId, type: type, nb: CDS.CARTES[type].nb, prix: prix, date: opts.date || CDS.dateISO(new Date()), paiementId: p ? p.id : ''};
    d.cartes.push(c);
    return c;
  };
  CDS.marquerCartePayee = function (d, carteId, mode, date, ref) {
    var c = parId(d.cartes, carteId); if (!c || c.paiementId) return c;
    var a = parId(d.adherents, c.adherentId);
    var p = CDS.ajouterPaiement(d, {date: date, montant: c.prix, mode: mode, objet: 'carte', adherentId: c.adherentId, libelle: CDS.CARTES[c.type].nom + ' — ' + CDS.nomComplet(a), ref: ref});
    c.paiementId = p.id;
    return c;
  };

  /* Séances consommées = présences aux cours collectifs (hors séance d'essai, hors cours annulé) */
  CDS.presencesDe = function (d, adherentId) {
    var n = 0;
    d.seances.forEach(function (s) { if (!s.annulee && s.presents.indexOf(adherentId) >= 0) n++; });
    return n;
  };
  CDS.soldeSeances = function (d, adherentId) {
    var achetees = 0;
    d.cartes.forEach(function (c) { if (c.adherentId === adherentId) achetees += c.nb; });
    var consommees = CDS.presencesDe(d, adherentId), tardives = 0;
    /* 1.4 : un désistement tardif peut être décompté de la carte (règle choisie au moment du désistement) */
    d.seances.forEach(function (s) { if (!s.annulee) (s.desistements || []).forEach(function (x) { if (x.adherentId === adherentId && x.tardif && x.decompte) tardives++; }); });
    consommees += tardives;
    return {achetees: achetees, consommees: consommees, solde: achetees - consommees, tardives: tardives};
  };
  /* 1.25 : pendant un affichage (« tour »), les soldes de tous les adhérents sont calculés en une seule lecture des séances.
     Hors d'un tour (calculs, banc d'essai), le calcul direct ci-dessus reste utilisé : jamais de résultat périmé. */
  (function () {
    var direct = CDS.soldeSeances, profondeur = 0, cache = null;
    function index(d) {
      var ach = {}, pres = {}, tard = {};
      d.cartes.forEach(function (c) { ach[c.adherentId] = (ach[c.adherentId] || 0) + c.nb; });
      d.seances.forEach(function (s) {
        if (s.annulee) return;
        var vu = {}; (s.presents || []).forEach(function (id) { if (!vu[id]) { vu[id] = 1; pres[id] = (pres[id] || 0) + 1; } });
        (s.desistements || []).forEach(function (x) { if (x.tardif && x.decompte) tard[x.adherentId] = (tard[x.adherentId] || 0) + 1; });
      });
      return {ach: ach, pres: pres, tard: tard};
    }
    CDS.debutTour = function () { if (profondeur++ === 0) cache = null; };
    CDS.finTour = function () { if (profondeur > 0 && --profondeur === 0) cache = null; };
    CDS.soldeSeances = function (d, adherentId) {
      if (!profondeur) return direct(d, adherentId);
      if (!cache || cache.d !== d) cache = {d: d, i: index(d)};
      var i = cache.i, achetees = i.ach[adherentId] || 0, tardives = i.tard[adherentId] || 0, consommees = (i.pres[adherentId] || 0) + tardives;
      return {achetees: achetees, consommees: consommees, solde: achetees - consommees, tardives: tardives};
    };
  })();
  CDS.cartesImpayees = function (d) { return d.cartes.filter(function (c) { return !c.paiementId; }); };

  /* ---------- Planning : séances datées à partir des cours de la semaine ---------- */
  CDS.enVacances = function (d, iso) {
    for (var i = 0; i < d.vacances.length; i++) { var v = d.vacances[i]; if (iso >= v.debut && iso < v.fin) return v; }
    return null;
  };
  CDS.seanceDu = function (d, coursId, iso) {
    /* une séance déplacée (1.7) reste liée à sa date d'origine : jamais de doublon à la création des séances */
    for (var i = 0; i < d.seances.length; i++) { var s = d.seances[i]; if (s.coursId === coursId && (s.date === iso || s.dateOrigine === iso)) return s; }
    return null;
  };
  /* Crée (sans doublon) les séances de chaque cours actif entre deux dates incluses. Renvoie celles créées. */
  CDS.genererSeances = function (d, du, au) {
    var cree = [];
    if (!du || !au || au < du || CDS.ecartJours(du, au) > 400) return cree;
    for (var j = du; j <= au; j = ajouterJours(j, 1)) {
      var js = CDS.jourSemaine(j);
      d.cours.forEach(function (c) {
        if (c.actif === false || +c.jour !== js) return;
        if (c.debutPeriode && j < c.debutPeriode) return;
        if (c.finPeriode && j > c.finPeriode) return;
        if (c.pauseVacances && CDS.enVacances(d, j)) return;
        if (CDS.seanceDu(d, c.id, j)) return;
        var s = {id: CDS.id('s'), coursId: c.id, date: j, annulee: false, motif: '', presents: [], essais: [], note: '', reserves: [], attente: [], desistements: []};
        d.seances.push(s); cree.push(s);
      });
    }
    return cree;
  };
  /* Heure d'une séance : celle du cours, sauf si cette séance a été déplacée à une autre heure (1.7) */
  CDS.heureSeance = function (d, s) { var c = s ? parId(d.cours, s.coursId) : null; return (s && s.heure) || (c && (c.debut || c.heure)) || ''; };
  CDS.inscritsSeance = function (s) { return s.presents.length + s.essais.length; };
  CDS.placesRestantes = function (d, s) {
    var c = parId(d.cours, s.coursId); var cap = c ? +c.capacite || 0 : 0;
    return cap ? cap - CDS.inscritsSeance(s) : Infinity;
  };
  CDS.pointer = function (d, seanceId, adherentId, present) {
    var s = parId(d.seances, seanceId); if (!s) return null;
    var a = parId(d.adherents, adherentId);
    var liste = a && a.statut === 'essai' ? s.essais : s.presents;
    var i = liste.indexOf(adherentId);
    if (present && i < 0) liste.push(adherentId);
    if (!present && i >= 0) liste.splice(i, 1);
    if (a && a.statut === 'essai' && present && !a.dateEssai) a.dateEssai = s.date;
    return s;
  };

  /* ---------- Accompagnements personnalisés ---------- */
  CDS.supplementDeplacement = function (tarifs, km) {
    var k = CDS.nombre(km, MAX_KM); if (k == null) return 0;
    return CDS.arrondi(Math.max(0, k - (+tarifs.kmGratuits || 0)) * (+tarifs.kmTarif || 0));
  };
  /* tarif : adulte | reduit ; duree en minutes (1 h = tarif de base) ; km aller-retour si à domicile */
  CDS.prixIndividuel = function (tarifs, o) {
    var base = o.tarif === 'reduit' ? +tarifs.indivReduit : +tarifs.indivAdulte;
    var duree = CDS.nombre(o.duree, 600); if (duree == null || duree === 0) duree = 60;
    var prix = base * duree / 60;
    if (o.lieu === 'domicile') prix += CDS.supplementDeplacement(tarifs, o.km);
    if (o.presentation) prix = 0;   // séance de présentation offerte
    return CDS.arrondi(prix);
  };
  CDS.payerIndividuel = function (d, indivId, mode, date, ref) {
    var x = parId(d.individuels, indivId); if (!x || x.paiementId) return x;
    if (!x.prix) { x.paiementId = 'offert'; return x; }
    var a = parId(d.adherents, x.adherentId);
    var p = CDS.ajouterPaiement(d, {date: date || x.date, montant: x.prix, mode: mode, objet: 'individuel', adherentId: x.adherentId, libelle: 'Accompagnement du ' + CDS.dateFR(x.date) + ' — ' + CDS.nomComplet(a), ref: ref});
    x.paiementId = p.id;
    return x;
  };

  /* ---------- Stages et ateliers ---------- */
  CDS.budgetStage = function (d, st) {
    var dep = 0; (st.depensesPrevues || []).forEach(function (x) { dep += +x.montant || 0; });
    var inscrits = (st.inscrits || []).filter(function (i) { return !i.attente; });
    var attente = (st.inscrits || []).filter(function (i) { return i.attente; });
    var prix = +st.prix || 0;
    var recettes = inscrits.length * prix;
    var encaisse = 0;
    d.paiements.forEach(function (p) { if (p.stageId === st.id) encaisse += p.montant; });
    var places = +st.places || 0;
    return {
      depenses: CDS.arrondi(dep), recettesPrevues: CDS.arrondi(recettes), encaisse: CDS.arrondi(encaisse),
      resteAEncaisser: CDS.arrondi(recettes - encaisse), benefice: CDS.arrondi(recettes - dep),
      seuil: prix > 0 ? Math.ceil(dep / prix - 1e-9) : null,
      inscrits: inscrits.length, attente: attente.length,
      placesRestantes: places ? Math.max(0, places - inscrits.length) : null,
      coutParPersonne: inscrits.length ? CDS.arrondi(dep / inscrits.length) : null
    };
  };
  CDS.inscrireStage = function (d, st, personne) {
    var b = CDS.budgetStage(d, st);
    var attente = b.placesRestantes === 0;
    var i = {id: CDS.id('i'), adherentId: personne.adherentId || '', nom: personne.nom || '', tel: personne.tel || '', attente: attente, date: personne.date || CDS.dateISO(new Date())};
    st.inscrits.push(i);
    return i;
  };
  /* Libère une place : le premier en liste d'attente passe inscrit */
  CDS.desinscrireStage = function (d, st, inscritId) {
    var idx = -1; st.inscrits.forEach(function (x, k) { if (x.id === inscritId) idx = k; });
    if (idx < 0) return null;
    var etait = st.inscrits[idx]; st.inscrits.splice(idx, 1);
    if (!etait.attente) { for (var k = 0; k < st.inscrits.length; k++) if (st.inscrits[k].attente) { st.inscrits[k].attente = false; return st.inscrits[k]; } }
    return null;
  };
  CDS.encaisserStage = function (d, st, inscritId, montant, mode, date, ref) {
    var ins = parId(st.inscrits, inscritId); if (!ins) throw new Error('Inscrit introuvable');
    var a = parId(d.adherents, ins.adherentId);
    var p = CDS.ajouterPaiement(d, {date: date, montant: montant, mode: mode, objet: 'stage', adherentId: ins.adherentId, libelle: st.titre + ' — ' + (a ? CDS.nomComplet(a) : ins.nom), ref: ref});
    p.stageId = st.id; p.inscritId = inscritId;
    return p;
  };
  CDS.verseParInscrit = function (d, st, inscritId) {
    var t = 0; d.paiements.forEach(function (p) { if (p.stageId === st.id && p.inscritId === inscritId) t += p.montant; });
    return CDS.arrondi(t);
  };

  /* ---------- Remise de chèques à la banque ---------- */
  CDS.chequesARemettre = function (d) { return d.paiements.filter(function (p) { return p.mode === 'cheque' && !p.remiseId; }); };
  CDS.creerRemise = function (d, ids, date, banque) {
    var liste = d.paiements.filter(function (p) { return ids.indexOf(p.id) >= 0 && p.mode === 'cheque' && !p.remiseId; });
    if (!liste.length) throw new Error('Aucun chèque à remettre');
    var r = {id: CDS.id('r'), date: date || CDS.dateISO(new Date()), banque: banque || '', paiementIds: liste.map(function (p) { return p.id; }), total: 0};
    liste.forEach(function (p) { p.remiseId = r.id; r.total += p.montant; });
    r.total = CDS.arrondi(r.total);
    d.remises.push(r);
    return r;
  };

  /* ---------- Comptabilité de la saison ---------- */
  CDS.ajouterDepense = function (d, x) {
    var m = CDS.montant(x.montant); if (m == null) throw new Error('Montant impossible : ' + x.montant);
    var dep = {id: CDS.id('d'), date: x.date || CDS.dateISO(new Date()), libelle: x.libelle || '', categorie: CDS.CATEGORIES_DEPENSES[x.categorie] ? x.categorie : 'autre', montant: m, mode: x.mode || 'virement', stageId: x.stageId || ''};
    d.depenses.push(dep);
    return dep;
  };
  CDS.compta = function (d, saison) {
    var r = {recettes: {}, depenses: {}, totalRecettes: 0, totalDepenses: 0, parMode: {}, parMois: {}};
    Object.keys(CDS.OBJETS).forEach(function (k) { r.recettes[k] = 0; });
    Object.keys(CDS.CATEGORIES_DEPENSES).forEach(function (k) { r.depenses[k] = 0; });
    d.paiements.forEach(function (p) {
      if (!CDS.dansSaison(p.date, saison)) return;
      r.recettes[p.objet] = (r.recettes[p.objet] || 0) + p.montant; r.totalRecettes += p.montant;
      r.parMode[p.mode] = (r.parMode[p.mode] || 0) + p.montant;
      var mo = p.date.slice(0, 7); r.parMois[mo] = r.parMois[mo] || {recettes: 0, depenses: 0}; r.parMois[mo].recettes += p.montant;
    });
    d.depenses.forEach(function (x) {
      if (!CDS.dansSaison(x.date, saison)) return;
      r.depenses[x.categorie] = (r.depenses[x.categorie] || 0) + x.montant; r.totalDepenses += x.montant;
      var mo = x.date.slice(0, 7); r.parMois[mo] = r.parMois[mo] || {recettes: 0, depenses: 0}; r.parMois[mo].depenses += x.montant;
    });
    Object.keys(r.recettes).forEach(function (k) { r.recettes[k] = CDS.arrondi(r.recettes[k]); });
    Object.keys(r.depenses).forEach(function (k) { r.depenses[k] = CDS.arrondi(r.depenses[k]); });
    r.totalRecettes = CDS.arrondi(r.totalRecettes); r.totalDepenses = CDS.arrondi(r.totalDepenses);
    r.resultat = CDS.arrondi(r.totalRecettes - r.totalDepenses);
    return r;
  };
  /* Séances payées d'avance mais pas encore faites : une dette de l'association envers les adhérents */
  CDS.seancesDues = function (d) {
    var n = 0, valeur = 0;
    d.adherents.forEach(function (a) {
      var s = CDS.soldeSeances(d, a.id).solde; if (s <= 0) return;
      n += s;
      /* valeur au prix de la dernière carte achetée */
      var cs = d.cartes.filter(function (c) { return c.adherentId === a.id; }).sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); });
      if (cs.length) valeur += s * cs[0].prix / cs[0].nb;
    });
    return {seances: n, valeur: CDS.arrondi(valeur)};
  };

  /* ---------- Alertes du jour ---------- */
  CDS.alertes = function (d, aujourdHui) {
    var auj = aujourdHui || CDS.dateISO(new Date());
    var saison = CDS.saison(auj), t = [];
    var mois = +auj.slice(5, 7);
    d.adherents.forEach(function (a) {
      if (a.statut === 'ancien') return;
      var nom = CDS.nomComplet(a);
      if (a.statut === 'actif' && !CDS.adhesionAJour(d, a.id, saison) && (mois - (CDS.moisSaison ? CDS.moisSaison() : 9) + 12) % 12 < 10)
        t.push({type: 'adhesion', niveau: 'warn', texte: nom + ' : adhésion ' + saison + ' pas encore réglée', adherentId: a.id});
      if (a.statut === 'actif') {
        var s = CDS.soldeSeances(d, a.id);
        if (s.achetees > 0 && s.solde === 1) t.push({type: 'carte', niveau: 'info', texte: nom + ' : plus qu’une séance sur sa carte', adherentId: a.id});
        if (s.solde < 0) t.push({type: 'carte', niveau: 'warn', texte: nom + ' : ' + (-s.solde) + ' séance(s) faite(s) sans carte', adherentId: a.id});
      }
      if (a.statut === 'essai' && a.dateEssai && CDS.ecartJours(a.dateEssai, auj) >= 14)
        t.push({type: 'essai', niveau: 'info', texte: nom + ' : séance d’essai il y a ' + CDS.ecartJours(a.dateEssai, auj) + ' jours, à relancer', adherentId: a.id});
    });
    var ch = CDS.chequesARemettre(d);
    if (ch.length) {
      var plusVieux = ch.map(function (p) { return p.date; }).sort()[0];
      var tot = ch.reduce(function (m, p) { return m + p.montant; }, 0);
      t.push({type: 'cheques', niveau: CDS.ecartJours(plusVieux, auj) > 30 ? 'warn' : 'info', texte: ch.length + ' chèque(s) à déposer à la banque (' + CDS.euros(tot) + ')'});
    }
    CDS.cartesImpayees(d).forEach(function (c) {
      var a = parId(d.adherents, c.adherentId);
      t.push({type: 'impaye', niveau: 'warn', texte: CDS.nomComplet(a) + ' : ' + CDS.CARTES[c.type].nom.toLowerCase() + ' pas encore payée', adherentId: c.adherentId});
    });
    d.individuels.forEach(function (x) {
      if (x.fait && !x.paiementId && x.prix > 0) { var a = parId(d.adherents, x.adherentId); t.push({type: 'impaye', niveau: 'warn', texte: CDS.nomComplet(a) + ' : accompagnement du ' + CDS.dateFR(x.date) + ' à encaisser', adherentId: x.adherentId}); }
    });
    d.stages.forEach(function (st) {
      if (!st.debut || st.debut < auj) return;
      var j = CDS.ecartJours(auj, st.debut), b = CDS.budgetStage(d, st);
      if (j <= 21 && b.seuil != null && b.inscrits < b.seuil) t.push({type: 'stage', niveau: 'warn', texte: st.titre + ' dans ' + j + ' j : ' + b.inscrits + ' inscrit(s), il en faut ' + b.seuil + ' pour couvrir les frais'});
    });
    CDS.depotsARepasser(d, auj).forEach(function (x) { t.push({type: 'depot', niveau: 'info', texte: 'Flyers à repasser : ' + (x.lieu || 'lieu') + (x.village ? ' (' + x.village + ')' : '')}); });
    (d.asso.echeances || []).forEach(function (e) {
      if (!e.date) return; var j = CDS.ecartJours(auj, e.date);
      if (j >= 0 && j <= 30) t.push({type: 'echeance', niveau: j <= 7 ? 'warn' : 'info', texte: e.libelle + ' : le ' + CDS.dateFR(e.date)});
    });
    return t;
  };

  /* ---------- Statistiques ---------- */
  /* Seules les séances déjà passées comptent (les séances préparées à l'avance sont ignorées) */
  CDS.stats = function (d, saison, aujourdHui) {
    var auj = aujourdHui || CDS.dateISO(new Date());
    var parCours = {}, parLieu = {}, parMois = {};
    d.seances.forEach(function (s) {
      if (s.annulee || !CDS.dansSaison(s.date, saison) || s.date > auj) return;
      var c = parId(d.cours, s.coursId); if (!c) return;
      var n = CDS.inscritsSeance(s);
      var pc = parCours[c.id] = parCours[c.id] || {cours: c, seances: 0, presences: 0, capacite: 0};
      pc.seances++; pc.presences += n; pc.capacite += (+c.capacite || 0);
      var l = parId(d.lieux, c.lieuId), ln = l ? l.nom : 'Sans lieu';
      var pl = parLieu[ln] = parLieu[ln] || {seances: 0, presences: 0};
      pl.seances++; pl.presences += n;
      var mo = s.date.slice(0, 7); parMois[mo] = (parMois[mo] || 0) + n;
    });
    Object.keys(parCours).forEach(function (k) {
      var x = parCours[k];
      x.moyenne = x.seances ? Math.round(x.presences / x.seances * 10) / 10 : 0;
      x.remplissage = x.capacite ? Math.round(x.presences / x.capacite * 100) : null;
    });
    var actifs = d.adherents.filter(function (a) { return CDS.adhesionAJour(d, a.id, saison); }).length;
    var essais = d.adherents.filter(function (a) { return a.dateEssai && CDS.dansSaison(a.dateEssai, saison); });
    var convertis = essais.filter(function (a) { return CDS.adhesionAJour(d, a.id, saison); }).length;
    return {parCours: parCours, parLieu: parLieu, parMois: parMois, adherents: actifs, essais: essais.length, conversion: essais.length ? Math.round(convertis / essais.length * 100) : null};
  };

  /* ---------- Flyers : formats, planches, textes automatiques ---------- */
  CDS.FORMATS = {
    A5: {nom: 'A5 — flyer classique', l: 148, h: 210, unite: 'mm', imprime: true},
    A4: {nom: 'A4 — affiche', l: 210, h: 297, unite: 'mm', imprime: true},
    A6: {nom: 'A6 — carte', l: 105, h: 148, unite: 'mm', imprime: true},
    carre: {nom: 'Carré — Facebook, Instagram', l: 1080, h: 1080, unite: 'px', imprime: false},
    story: {nom: 'Vertical — story, WhatsApp', l: 1080, h: 1920, unite: 'px', imprime: false}
  };
  CDS.FOND_PERDU = 3;   // mm ajoutés de chaque côté pour l'imprimeur
  /* Taille de l'image exportée, en pixels (300 points par pouce pour l'impression) */
  CDS.pixelsExport = function (format, dpi, fondPerdu) {
    var f = CDS.FORMATS[format]; if (!f) return null;
    if (f.unite === 'px') return {l: f.l, h: f.h};
    var p = dpi || 300, b = fondPerdu ? 2 * CDS.FOND_PERDU : 0;
    return {l: Math.round((f.l + b) / 25.4 * p), h: Math.round((f.h + b) / 25.4 * p)};
  };
  /* Planche A4 à imprimer chez soi puis découper : réduction légère pour les marges de l'imprimante */
  CDS.planche = function (format, marge) {
    var f = CDS.FORMATS[format]; if (!f || !f.imprime || format === 'A4') return null;
    var m = marge == null ? 6 : marge;
    var page = format === 'A5' ? {l: 297, h: 210, orientation: 'landscape', col: 2, lig: 1} : {l: 210, h: 297, orientation: 'portrait', col: 2, lig: 2};
    var cl = page.l / page.col, ch = page.h / page.lig;
    var ech = Math.min((cl - 2 * m) / f.l, (ch - 2 * m) / f.h, 1);
    var w = f.l * ech, h = f.h * ech, cases = [];
    for (var j = 0; j < page.lig; j++) for (var i = 0; i < page.col; i++) cases.push({x: i * cl + (cl - w) / 2, y: j * ch + (ch - h) / 2, l: w, h: h});
    return {page: page, echelle: ech, cases: cases};
  };
  CDS.texteAuto = function (d, auto) {
    var t = d.asso.tarifs;
    if (auto === 'planning') {
      var cs = d.cours.filter(function (c) { return c.actif !== false; }).slice().sort(function (a, b) { return a.jour - b.jour || String(a.debut).localeCompare(String(b.debut)); });
      if (!cs.length) return 'Planning à venir';
      return cs.map(function (c) { var l = parId(d.lieux, c.lieuId); return CDS.JOURS[c.jour].charAt(0).toUpperCase() + CDS.JOURS[c.jour].slice(1) + ' ' + String(c.debut).replace(':', 'h') + ' · ' + (l ? l.nom : '') + (c.finPeriode || c.debutPeriode ? ' (saison)' : ''); }).join('\n');
    }
    if (auto === 'tarifs') return 'Séance ' + CDS.euros(t.unite) + ' · 5 séances ' + CDS.euros(t.carte5) + ' · 10 séances ' + CDS.euros(t.carte10) + '\nAdhésion annuelle ' + CDS.euros(t.adhesion) + ' · Accompagnement individuel ' + CDS.euros(t.indivAdulte);
    if (auto === 'contact') return [d.asso.responsable, d.asso.tel, d.asso.mail, (d.asso.site || '').replace(/^https?:\/\//, '').replace(/\/$/, '')].filter(Boolean).join('\n');
    return '';
  };
  CDS.periodeTexte = function (debut, fin) {
    if (!debut) return '';
    var mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    var f = function (iso, an) { var j = +iso.slice(8, 10); return capital(CDS.JOURS[CDS.jourSemaine(iso)]) + ' ' + (j === 1 ? '1er' : j) + ' ' + mois[+iso.slice(5, 7) - 1] + (an ? ' ' + iso.slice(0, 4) : ''); };
    if (!fin || fin === debut) return f(debut, true);
    return f(debut, debut.slice(0, 4) !== fin.slice(0, 4)) + ' et ' + f(fin, true).charAt(0).toLowerCase() + f(fin, true).slice(1);
  };
  function capital(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }

  /* ---------- Texte riche des flyers et documents ----------
     **gras**  *italique*  [#c0ffee]couleur[/]  [+]plus grand[/]  [-]plus petit[/]  (imbriquables)
     Renvoie des paragraphes de morceaux : [[{t, gras, italique, couleur, echelle}, …], …] */
  CDS.texteRiche = function (txt) {
    var paras = [];
    String(txt == null ? '' : txt).split('\n').forEach(function (ligne) {
      var runs = [], pile = [], gras = false, ital = false, buf = '', i = 0;
      function style() {
        var c = null, e = 1;
        pile.forEach(function (p) { if (p.couleur) c = p.couleur; if (p.echelle) e *= p.echelle; });
        return {gras: gras, italique: ital, couleur: c, echelle: Math.round(e * 1000) / 1000};
      }
      function pousser() { if (buf) { var s = style(); s.t = buf; runs.push(s); buf = ''; } }
      while (i < ligne.length) {
        var reste = ligne.slice(i), m;
        if (reste.slice(0, 2) === '**') { pousser(); gras = !gras; i += 2; continue; }
        if (reste[0] === '*' ) { pousser(); ital = !ital; i += 1; continue; }
        if ((m = /^\[(#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?)\]/.exec(reste))) { pousser(); pile.push({couleur: m[1]}); i += m[0].length; continue; }
        if ((m = /^\[([+-]{1,3})\]/.exec(reste))) { pousser(); pile.push({echelle: Math.pow(m[1][0] === '+' ? 1.3 : 0.77, m[1].length)}); i += m[0].length; continue; }
        if (reste.slice(0, 3) === '[/]') { pousser(); pile.pop(); i += 3; continue; }
        buf += reste[0]; i++;
      }
      pousser();
      paras.push(runs);
    });
    return paras;
  };
  CDS.texteBrut = function (txt) { return CDS.texteRiche(txt).map(function (p) { return p.map(function (r) { return r.t; }).join(''); }).join('\n'); };

  /* ---------- Distribution des flyers et origine des adhérents ---------- */
  CDS.TYPES_DEPOT = {boulangerie: 'Boulangerie', mairie: 'Mairie', tourisme: 'Office de tourisme', pharmacie: 'Pharmacie', commerce: 'Commerce', marche: 'Marché / forum', sante: 'Cabinet de santé', ecole: 'École / médiathèque', autre: 'Autre'};
  CDS.ORIGINES = {flyer: 'Flyer', bouche: 'Bouche-à-oreille', site: 'Site internet', reseaux: 'Réseaux sociaux', forum: 'Forum des associations', tourisme: 'Office de tourisme', autre: 'Autre'};
  CDS.ajouterDepot = function (d, x) {
    var n = CDS.nombre(x.nombre, 100000);
    if (n == null || n !== Math.floor(n)) throw new Error('Nombre de flyers impossible : ' + x.nombre);
    var dep = {id: CDS.id('dp'), lieu: x.lieu || '', village: x.village || '', type: CDS.TYPES_DEPOT[x.type] ? x.type : 'autre', flyerId: x.flyerId || '', nombre: n, date: x.date || CDS.dateISO(new Date()), repasser: x.repasser || '', note: x.note || ''};
    d.depots.push(dep);
    return dep;
  };
  CDS.depotsARepasser = function (d, aujourdHui) {
    var auj = aujourdHui || CDS.dateISO(new Date());
    return d.depots.filter(function (x) { return x.repasser && x.repasser <= auj; });
  };
  CDS.statsDistribution = function (d) {
    var parVillage = {}, parFlyer = {}, total = 0;
    d.depots.forEach(function (x) {
      total += x.nombre;
      var v = x.village || 'Sans village'; parVillage[v] = (parVillage[v] || 0) + x.nombre;
      if (x.flyerId) parFlyer[x.flyerId] = (parFlyer[x.flyerId] || 0) + x.nombre;
    });
    return {total: total, parVillage: parVillage, parFlyer: parFlyer, lieux: d.depots.length};
  };
  CDS.origines = function (d, saison) {
    var r = {total: 0, parOrigine: {}, parFlyer: {}};
    d.adherents.forEach(function (a) {
      if (saison && !(a.cree && CDS.dansSaison(a.cree, saison)) && !(a.dateEssai && CDS.dansSaison(a.dateEssai, saison))) return;
      if (!a.connu) return;
      r.total++; r.parOrigine[a.connu] = (r.parOrigine[a.connu] || 0) + 1;
      if (a.connu === 'flyer' && a.connuFlyer) r.parFlyer[a.connuFlyer] = (r.parFlyer[a.connuFlyer] || 0) + 1;
    });
    return r;
  };

  /* Modèles de flyers : positions en fraction de la page (0 à 1), tailles de texte en millièmes de la largeur */
  function bloc(o) { return Object.assign({id: CDS.id('b'), type: 'texte', x: 0.08, y: 0.1, w: 0.84, h: 0.1, texte: '', police: 'Josefin Sans', taille: 40, couleur: '#ffffff', gras: false, italique: false, align: 'center', fond: '', fondOpacite: 0.85, rayon: 0.02, auto: ''}, o); }
  CDS.MODELES_FLYER = {
    stage: 'Stage ou atelier', rentree: 'Rentrée — reprise des cours', pleinair: 'Yoga en plein air',
    decouverte: 'Séance découverte gratuite', individuel: 'Accompagnement individuel', planning: 'Planning de la saison',
    affiche: 'Affiche des cours (A4)', voeux: 'Carte de vœux', cadeau: 'Bon cadeau', fidelite: 'Carte de fidélité', hatha: 'Atelier Hatha yoga', meditation: 'Atelier pranayama et méditation',
    enfants: 'Yoga des enfants', seniors: 'Yoga doux seniors', vierge: 'Page vierge'
  };
  CDS.nouveauFlyer = function (d, modele, opts) {
    opts = opts || {};
    if (modele === 'massage') modele = 'hatha'; /* modèle retiré en 1.9 */
    var st = opts.stageId ? parId(d.stages, opts.stageId) : null;
    var asso = d.asso.nom || 'Un chemin vers Soi';
    var face = function (o) { return Object.assign({couleurFond: '#4A7C6F', photoId: '', zoom: 1, px: 0, py: 0, filtres: {lum: 100, contraste: 100, nb: 0, sepia: 0, flou: 0}, voile: {couleur: '#1E2A27', opacite: 0.55, sens: 'bas'}, blocs: []}, o || {}); };
    var recto = face(), B = recto.blocs;
    var titreAsso = bloc({texte: asso, y: 0.05, h: 0.06, police: 'Josefin Sans', taille: 34, gras: false});
    var contact = bloc({texte: '', auto: 'contact', y: 0.83, h: 0.12, taille: 28, x: 0.08, w: 0.6, align: 'left'});
    var qr = {id: CDS.id('b'), type: 'qr', x: 0.74, y: 0.83, w: 0.18, h: 0.12, cible: d.asso.site || 'https://yoga-therapie-04.fr', couleur: '#1E2A27'};
    var lotus = {id: CDS.id('b'), type: 'icone', icone: 'lotus', x: 0.42, y: 0.12, w: 0.16, h: 0.08, couleur: '#ffffff', opacite: 0.95};
    var titre = function (t, y) { return bloc({texte: t, y: y || 0.22, h: 0.16, police: 'Cormorant Garamond', taille: 92, gras: true}); };
    var sous = function (t, y, h) { return bloc({texte: t, y: y, h: h || 0.1, taille: 42, police: 'Quicksand'}); };
    var encart = function (t, y, h) { return bloc({texte: t, y: y, h: h || 0.14, taille: 36, couleur: '#1E2A27', fond: '#ffffff', fondOpacite: 0.88, police: 'Quicksand', gras: true}); };
    if (modele === 'stage') {
      var t = st ? st.titre : 'Stage de yoga';
      B.push(titreAsso, lotus, titre(t, 0.21), sous(st ? CDS.periodeTexte(st.debut, st.fin) : 'Samedi et dimanche', 0.4),
        encart((st && st.lieu ? st.lieu + '\n' : '') + (st && st.prix ? CDS.euros(st.prix) + (st.acompte ? ' · acompte ' + CDS.euros(st.acompte) : '') : 'Tarif : nous contacter') + (st && st.places ? ' · ' + st.places + ' places' : ''), 0.53, 0.14),
        sous(st && st.description ? st.description : 'Pratique douce, respiration et relaxation, ouvert à tous.', 0.69, 0.12), contact, qr);
    } else if (modele === 'rentree') {
      B.push(titreAsso, lotus, titre('La rentrée du yoga', 0.21), sous('Hatha yoga doux · tous niveaux', 0.39, 0.07),
        bloc({texte: '', auto: 'planning', y: 0.48, h: 0.2, taille: 30, couleur: '#1E2A27', fond: '#ffffff', fondOpacite: 0.88, police: 'Quicksand', align: 'left'}),
        sous('Première séance offerte', 0.7, 0.08), contact, qr);
    } else if (modele === 'pleinair') {
      recto.voile = {couleur: '#2F5D3A', opacite: 0.5, sens: 'bas'};
      B.push(titreAsso, {id: CDS.id('b'), type: 'icone', icone: 'soleil', x: 0.42, y: 0.12, w: 0.16, h: 0.08, couleur: '#FFE9A8', opacite: 1}, titre('Yoga en plein air', 0.21),
        sous('Au bord du Jabron, de mai à septembre', 0.4), encart('Samedi matin · 9 h 30\nApportez votre tapis et une gourde', 0.52, 0.13), contact, qr);
    } else if (modele === 'decouverte') {
      B.push(titreAsso, lotus, titre('Venez essayer !', 0.21), sous('Votre première séance de yoga est offerte', 0.39),
        encart('Hatha yoga doux · respiration · relaxation\nAdapté à tous les âges et à tous les corps', 0.52, 0.14), sous('Sisteron · Noyers-sur-Jabron · Séderon', 0.69, 0.08), contact, qr);
    } else if (modele === 'individuel') {
      B.push(titreAsso, lotus, titre('Un temps pour vous', 0.21), sous('Accompagnement de yoga personnalisé, à domicile ou en visio', 0.39, 0.11),
        encart('Adulte ' + CDS.euros(d.asso.tarifs.indivAdulte) + ' · enfant, ado, étudiant ' + CDS.euros(d.asso.tarifs.indivReduit) + '\nSéance de présentation offerte', 0.53, 0.13), contact, qr);
    } else if (modele === 'planning') {
      recto.photoId = ''; recto.couleurFond = '#F6F4EF'; recto.voile = {couleur: '#4A7C6F', opacite: 0, sens: 'aucun'};
      B.push(bloc({texte: asso, y: 0.05, h: 0.06, couleur: '#4A7C6F', taille: 34}), bloc({texte: 'Cours de yoga ' + CDS.saison().replace('-', '–'), y: 0.12, h: 0.1, police: 'Cormorant Garamond', taille: 76, gras: true, couleur: '#24302D'}),
        bloc({texte: '', auto: 'planning', y: 0.26, h: 0.3, taille: 34, couleur: '#24302D', fond: '#E4EFEB', fondOpacite: 1, police: 'Quicksand', align: 'left'}),
        bloc({texte: '', auto: 'tarifs', y: 0.6, h: 0.13, taille: 30, couleur: '#24302D', police: 'Quicksand'}),
        Object.assign(contact, {couleur: '#24302D'}), Object.assign(qr, {couleur: '#24302D'}));
    } else if (modele === 'affiche') {
      recto.fond = {type: 'degrade', couleur2: '#E4EFEB', angle: 180};
      B.push(titreAsso, lotus, titre('Yoga pour tous', 0.2), sous('Hatha yoga doux · respiration · relaxation', 0.36, 0.06),
        bloc({texte: '', auto: 'planning', y: 0.45, h: 0.2, taille: 30, couleur: '#1E2A27', fond: '#ffffff', fondOpacite: 0.9, police: 'Quicksand', align: 'left'}),
        bloc({texte: '', auto: 'tarifs', y: 0.67, h: 0.1, taille: 26, police: 'Quicksand'}), contact, qr);
    } else if (modele === 'voeux') {
      recto.couleurFond = '#2C4A43'; recto.fond = {type: 'texture', texture: 'aquarelle', couleur2: '#4A7C6F', opaciteMotif: 0.5};
      B.push({id: CDS.id('b'), type: 'accessoire', accessoire: 'mandala-12', x: 0.25, y: 0.1, w: 0.5, h: 0.35, couleur: '#E9D9B5', opacite: 0.85},
        titre('Belle année ' + (new Date().getFullYear() + (new Date().getMonth() >= 10 ? 1 : 0)), 0.5), sous('Que cette année vous apporte douceur, souffle et sérénité.', 0.66, 0.1), bloc({texte: '— ' + asso, y: 0.82, h: 0.06, police: 'Dancing Script', taille: 48}));
    } else if (modele === 'cadeau') {
      recto.couleurFond = '#F6F4EF'; recto.fond = {type: 'motif', motif: 'points', couleur2: '#C9E0D8', opaciteMotif: 0.6, echelle: 1};
      B.push({id: CDS.id('b'), type: 'accessoire', accessoire: 'cadre-ornement', x: 0.04, y: 0.03, w: 0.92, h: 0.94, couleur: '#4A7C6F', opacite: 1},
        bloc({texte: 'Bon cadeau', y: 0.12, h: 0.14, police: 'Great Vibes', taille: 120, couleur: '#4A7C6F'}), bloc({texte: asso, y: 0.27, h: 0.05, couleur: '#24302D', taille: 34, police: 'Josefin Sans'}),
        bloc({texte: 'Offert à : ……………………………\nDe la part de : …………………………\n\n**[+]1 séance de yoga[/]**\nou un accompagnement individuel', y: 0.38, h: 0.3, couleur: '#24302D', taille: 36, police: 'Quicksand'}),
        bloc({texte: 'Valable un an à partir du ……/……/……… · n° ………', y: 0.74, h: 0.05, couleur: '#5F6B67', taille: 24, police: 'Quicksand'}), Object.assign(contact, {couleur: '#24302D', y: 0.81, h: 0.12}), Object.assign(qr, {y: 0.81}));
    } else if (modele === 'fidelite') {
      recto.couleurFond = '#4A7C6F';
      B.push(bloc({texte: 'Ma carte de séances', y: 0.06, h: 0.1, police: 'Cormorant Garamond', taille: 80, gras: true}), bloc({texte: 'Nom : …………………………………', y: 0.18, h: 0.06, taille: 34, police: 'Quicksand'}));
      for (var r = 0; r < 2; r++) for (var c = 0; c < 5; c++) B.push({id: CDS.id('b'), type: 'forme', forme: 'rond', x: 0.1 + c * 0.165, y: 0.32 + r * 0.17, w: 0.13, h: 0.09, couleur: '#ffffff', opacite: 0.9});
      B.push(bloc({texte: '10 séances · ' + CDS.euros(d.asso.tarifs.carte10) + ' · sans date limite', y: 0.68, h: 0.06, taille: 30, police: 'Quicksand'}), contact, qr);
    } else if (modele === 'hatha' || modele === 'meditation' || modele === 'enfants' || modele === 'seniors') {
      var T = {hatha: ['Atelier Hatha yoga', 'Postures tenues, souffle conscient, relaxation : l’art du Hatha yoga', 'soleil'], meditation: ['Atelier pranayama et méditation', 'Le souffle yogique et la présence, pour débuter en douceur', 'lune'], enfants: ['Le yoga des enfants', 'Postures-animaux, jeux de souffle et relaxation, de 4 à 10 ans', 'soleil'], seniors: ['Yoga doux seniors', 'Sur chaise ou au sol, à votre rythme', 'feuille']}[modele];
      if (modele === 'enfants') { recto.couleurFond = '#E9A27A'; recto.voile = {couleur: '#7A3E2B', opacite: 0.5, sens: 'bas'}; }
      B.push(titreAsso, Object.assign(lotus, {icone: T[2]}), titre(T[0], 0.21), sous(T[1], 0.39, 0.1),
        encart(st ? CDS.periodeTexte(st.debut, st.fin) + (st.lieu ? '\n' + st.lieu : '') : 'Date, heure et lieu\nTarif · places limitées', 0.53, 0.13), contact, qr);
      if (modele === 'enfants') B.push({id: CDS.id('b'), type: 'badge', texte: 'Dès 4 ans', x: 0.72, y: 0.3, w: 0.2, h: 0.14, couleur: '#ffffff', fond: '#2F7D4F', rot: 12});
    } else {
      B.push(Object.assign(titreAsso, {}), titre('Votre titre', 0.3));
    }
    /* Verso : planning, tarifs et contact (sauf page vierge et réseaux sociaux) */
    var verso = null;
    var format = opts.format || 'A5';
    if (['vierge', 'planning', 'voeux', 'cadeau', 'fidelite'].indexOf(modele) < 0 && CDS.FORMATS[format] && CDS.FORMATS[format].imprime) {
      verso = face({couleurFond: '#F6F4EF', voile: {couleur: '#4A7C6F', opacite: 0, sens: 'aucun'}});
      verso.blocs.push(bloc({texte: asso, y: 0.06, h: 0.08, police: 'Cormorant Garamond', taille: 64, gras: true, couleur: '#4A7C6F'}),
        bloc({texte: 'Cours collectifs', y: 0.17, h: 0.05, taille: 34, couleur: '#24302D', police: 'Quicksand', gras: true}),
        bloc({texte: '', auto: 'planning', y: 0.23, h: 0.27, taille: 32, couleur: '#24302D', fond: '#E4EFEB', fondOpacite: 1, police: 'Quicksand', align: 'left'}),
        bloc({texte: 'Tarifs', y: 0.53, h: 0.05, taille: 34, couleur: '#24302D', police: 'Quicksand', gras: true}),
        bloc({texte: '', auto: 'tarifs', y: 0.59, h: 0.13, taille: 30, couleur: '#24302D', police: 'Quicksand'}),
        bloc({texte: '', auto: 'contact', y: 0.78, h: 0.15, taille: 30, couleur: '#24302D', x: 0.08, w: 0.6, align: 'left', police: 'Quicksand'}),
        {id: CDS.id('b'), type: 'qr', x: 0.74, y: 0.8, w: 0.18, h: 0.13, cible: d.asso.site || 'https://yoga-therapie-04.fr', couleur: '#24302D'});
    }
    return {id: CDS.id('f'), titre: opts.titre || (st ? st.titre : (CDS.MODELES_FLYER[modele] || 'Flyer')), modele: modele, format: format,
      stageId: st ? st.id : '', recto: recto, verso: verso, cree: CDS.dateISO(new Date()), modifie: CDS.dateISO(new Date()), miniature: ''};
  };

  /* ---------- Studio PDF : documents de plusieurs pages ---------- */
  CDS.MODELES_DOC = {programme: 'Programme de stage', bulletin: 'Bulletin d’adhésion (à remplir)', inscription: 'Bulletin d’inscription à un stage (à remplir)', reglement: 'Règlement intérieur',
    lettre: 'Lettre d’information', cadeau: 'Bon cadeau (A5)', attestation: 'Attestation de pratique', planning: 'Affiche du planning', entree: 'Fiche d’entrée et décharge (à remplir)', satisfaction: 'Questionnaire de satisfaction', vierge: 'Document vierge'};
  CDS.nouveauDocument = function (d, modele, opts) {
    opts = opts || {};
    var a = d.asso, st = opts.stageId ? parId(d.stages, opts.stageId) : null, sa = CDS.saison();
    var noir = '#24302D', sauge = '#4A7C6F';
    var page = function () { return {couleurFond: '#ffffff', photoId: '', zoom: 1, px: 0, py: 0, filtres: {lum: 100, contraste: 100, nb: 0, sepia: 0, flou: 0}, voile: {couleur: sauge, opacite: 0, sens: 'aucun'}, fond: {type: 'uni'}, blocs: []}; };
    var T = function (o) { return bloc(Object.assign({police: 'Lato', couleur: noir, align: 'left', taille: 22, ombre: false, x: 0.08, w: 0.84}, o)); };
    var champ = function (lib, nom, x, y, w, h, o) { return Object.assign({id: CDS.id('b'), type: 'champ', libelle: lib, nom: nom, x: x, y: y, w: w, h: h || 0.035, couleur: noir, multiligne: false, coche: false}, o || {}); };
    var entete = function (p, titre) {
      p.blocs.push({id: CDS.id('b'), type: 'forme', forme: 'rect', x: 0, y: 0, w: 1, h: 0.085, couleur: sauge, opacite: 1, rayon: 0},
        {id: CDS.id('b'), type: 'accessoire', accessoire: 'lotus', x: 0.06, y: 0.017, w: 0.06, h: 0.05, couleur: '#ffffff', opacite: 1},
        T({texte: a.nom || 'Association', x: 0.14, y: 0.02, w: 0.5, h: 0.045, couleur: '#ffffff', taille: 26, police: 'Josefin Sans'}),
        T({texte: [a.tel, (a.site || '').replace(/^https?:\/\//, '').replace(/\/$/, '')].filter(Boolean).join(' · '), x: 0.55, y: 0.025, w: 0.4, h: 0.035, couleur: '#E4EFEB', taille: 16, align: 'right'}),
        T({texte: titre, y: 0.11, h: 0.06, police: 'Cormorant Garamond', taille: 52, gras: true, couleur: sauge}));
    };
    var pages = [], p = page(), format = 'A4';
    if (modele === 'programme') {
      entete(p, st ? st.titre : 'Programme du stage');
      p.blocs.push(T({texte: st ? '**' + CDS.periodeTexte(st.debut, st.fin) + '**' + (st.lieu ? '\n' + st.lieu : '') : '**Dates**\nLieu', y: 0.18, h: 0.06, taille: 22}),
        T({texte: st && st.description ? st.description : 'Présentation du stage : intention, public, ce que l’on va vivre ensemble.', y: 0.25, h: 0.08, taille: 20}),
        T({texte: '**[' + sauge + ']Samedi[/]**\n9 h 30 · Accueil, tisane\n10 h · Pratique de Hatha yoga doux\n12 h 30 · Repas partagé\n14 h 30 · Respiration et relaxation guidée\n16 h 30 · Cercle de parole, fin de journée\n\n**[' + sauge + ']Dimanche[/]**\n9 h 30 · Éveil du corps, salutations douces\n11 h · Méditation\n12 h 30 · Repas\n14 h 30 · Pratique et yoga nidra\n16 h · Clôture', y: 0.35, h: 0.38, taille: 20}),
        {id: CDS.id('b'), type: 'forme', forme: 'rect', x: 0.08, y: 0.76, w: 0.84, h: 0.15, couleur: '#E4EFEB', opacite: 1, rayon: 0.015},
        T({texte: '**Tarif** : ' + (st && st.prix ? CDS.euros(st.prix) + (st.acompte ? ' (acompte de ' + CDS.euros(st.acompte) + ' à l’inscription)' : '') : '…') + '\n**À apporter** : tapis, coussin, plaid, tenue souple\n**Inscription** : ' + [a.responsable, a.tel, a.mail].filter(Boolean).join(' · '), x: 0.11, y: 0.775, w: 0.78, h: 0.12, taille: 19}));
    } else if (modele === 'bulletin' || modele === 'inscription') {
      var ins = modele === 'inscription';
      entete(p, ins ? 'Bulletin d’inscription' + (st ? ' — ' + st.titre : '') : 'Bulletin d’adhésion ' + sa.replace('-', '–'));
      var y = 0.2;
      [['Nom', 'nom'], ['Prénom', 'prenom'], ['Date de naissance', 'naissance'], ['Adresse', 'adresse'], ['Code postal et ville', 'ville'], ['Téléphone', 'tel'], ['E-mail', 'mail'], ['Personne à prévenir (nom et téléphone)', 'urgence']].forEach(function (c) {
        p.blocs.push(champ(c[0], c[1], 0.08, y, 0.84)); y += 0.058;
      });
      p.blocs.push(champ('Informations utiles pour la pratique (douleurs, contre-indications…)', 'sante', 0.08, y + 0.005, 0.84, 0.07, {multiligne: true})); y += 0.1;
      p.blocs.push(T({texte: ins ? '**Tarif : ' + (st && st.prix ? CDS.euros(st.prix) : '……') + '**' + (st && st.acompte ? ' — acompte de ' + CDS.euros(st.acompte) + ' à joindre' : '') : '**Adhésion annuelle : ' + CDS.euros(a.tarifs.adhesion) + '** — séance ' + CDS.euros(a.tarifs.unite) + ', carte 5 séances ' + CDS.euros(a.tarifs.carte5) + ', carte 10 séances ' + CDS.euros(a.tarifs.carte10), y: y, h: 0.04, taille: 19}));
      y += 0.05;
      p.blocs.push(champ('J’accepte que mes données soient conservées par l’association pour sa gestion', 'rgpd', 0.08, y, 0.84, 0.03, {coche: true}), champ('J’autorise l’association à publier des photos où j’apparais', 'photos', 0.08, y + 0.04, 0.84, 0.03, {coche: true}),
        champ('Je reconnais pratiquer à mon rythme et avoir signalé toute contre-indication', 'engagement', 0.08, y + 0.08, 0.84, 0.03, {coche: true}));
      p.blocs.push(champ('Fait à', 'lieu', 0.08, 0.86, 0.38), champ('Le', 'date', 0.5, 0.86, 0.2), champ('Signature', 'signature', 0.74, 0.86, 0.18, 0.06));
      p.blocs.push(T({texte: 'Règlement à l’ordre de « ' + (a.nom || 'l’association') + ' » ' + (a.iban ? '· IBAN ' + a.iban : ''), y: 0.94, h: 0.03, taille: 15, couleur: '#5F6B67'}));
    } else if (modele === 'reglement') {
      entete(p, 'Règlement intérieur');
      p.blocs.push(T({texte: '**1. Adhésion** — La pratique aux cours suppose d’être à jour de l’adhésion annuelle (' + CDS.euros(a.tarifs.adhesion) + '), valable du 1er septembre au 31 août. Une séance d’essai est offerte.\n\n**2. Séances et cartes** — Les séances se règlent à l’unité ou par carte de 5 ou 10 séances, nominatives et sans date limite. Une séance annulée par l’association n’est pas décomptée.\n\n**3. Santé** — Chacun pratique à son rythme, sans forcer. Il est recommandé de demander l’avis de son médecin avant de commencer et de signaler à l’enseignante toute douleur, grossesse ou opération récente.\n\n**4. Ponctualité et calme** — Merci d’arriver quelques minutes avant le début du cours, de couper son téléphone et de respecter le silence de la relaxation.\n\n**5. Tenue et matériel** — Tenue souple, tapis personnel si possible, coussin et plaid conseillés. Le matériel prêté est à ranger après la séance.\n\n**6. Vacances et annulations** — Les cours suivent le calendrier de la saison. En cas d’annulation (météo, salle indisponible), les adhérents sont prévenus par message.\n\n**7. Données personnelles** — Les informations recueillies servent uniquement à la gestion de l’association. Chacun peut demander à les consulter, les corriger ou les supprimer.\n\n**8. Assurance** — L’association est assurée en responsabilité civile. Chaque adhérent est invité à vérifier sa propre assurance.', y: 0.19, h: 0.68, taille: 19}),
        T({texte: 'Adopté par le bureau le ……/……/………', y: 0.9, h: 0.03, taille: 16, couleur: '#5F6B67'}));
    } else if (modele === 'lettre') {
      entete(p, 'La lettre du ' + ['', 'mois de janvier', 'mois de février', 'mois de mars', 'mois d’avril', 'mois de mai', 'mois de juin', 'mois de juillet', 'mois d’août', 'mois de septembre', 'mois d’octobre', 'mois de novembre', 'mois de décembre'][new Date().getMonth() + 1]);
      var prochains = d.stages.filter(function (s) { return s.debut >= CDS.dateISO(new Date()); }).sort(function (x, z) { return x.debut < z.debut ? -1 : 1; }).slice(0, 3);
      p.blocs.push({id: CDS.id('b'), type: 'photo', photoId: '', x: 0.08, y: 0.19, w: 0.38, h: 0.2, masque: 'arche', zoom: 1, bordure: ''},
        T({texte: '**Le mot de ' + ((a.responsable || '').split(' ')[0] || 'l’enseignante') + '**\nÉcrivez ici quelques lignes pour vos adhérents : l’actualité de l’association, une pensée de saison, un conseil de pratique.', x: 0.5, y: 0.19, w: 0.42, h: 0.2, taille: 19}),
        T({texte: '**[' + sauge + ']À venir[/]**\n' + (prochains.length ? prochains.map(function (s) { return '• ' + s.titre + ' — ' + CDS.periodeTexte(s.debut, s.fin) + (s.lieu ? ', ' + s.lieu : ''); }).join('\n') : '• Prochains stages et ateliers'), y: 0.43, h: 0.15, taille: 19}),
        T({texte: '**[' + sauge + ']Les cours de la semaine[/]**', y: 0.6, h: 0.03, taille: 19}),
        bloc({texte: '', auto: 'planning', x: 0.08, y: 0.64, w: 0.84, h: 0.13, taille: 19, couleur: noir, fond: '#E4EFEB', fondOpacite: 1, police: 'Lato', align: 'left', ombre: false}),
        T({texte: '**[' + sauge + ']La fiche du mois[/]**\nRetrouvez en pièce jointe une fiche de pratique à faire chez vous.', y: 0.8, h: 0.08, taille: 19}),
        bloc({texte: '', auto: 'contact', x: 0.08, y: 0.9, w: 0.84, h: 0.07, taille: 15, couleur: '#5F6B67', police: 'Lato', align: 'center', ombre: false}));
    } else if (modele === 'cadeau') {
      format = 'A5';
      var f = CDS.nouveauFlyer(d, 'cadeau', {format: 'A5'}); p = f.recto; p.blocs.forEach(function (b) { b.id = CDS.id('b'); });
    } else if (modele === 'attestation') {
      entete(p, 'Attestation');
      p.blocs.push(T({texte: 'Je soussignée, ' + (a.responsable || '……………………') + ', ' + (a.responsable ? 'enseignante de yoga et responsable' : 'responsable') + ' de l’association « ' + (a.nom || '') + ' »' + (a.rna ? ' (RNA ' + a.rna + ')' : '') + ', atteste que :', y: 0.2, h: 0.07, taille: 21}),
        champ('Nom et prénom', 'nom', 0.08, 0.3, 0.84), champ('Pratique au sein de l’association depuis le', 'depuis', 0.08, 0.37, 0.5),
        champ('À raison de', 'frequence', 0.08, 0.44, 0.5), champ('Montant réglé pour la saison ' + sa, 'montant', 0.08, 0.51, 0.4),
        T({texte: 'Attestation faite pour servir et valoir ce que de droit (comité d’entreprise, mutuelle…).', y: 0.6, h: 0.05, taille: 20}),
        champ('Fait à', 'lieu', 0.08, 0.72, 0.38), champ('Le', 'date', 0.5, 0.72, 0.2), champ('Signature', 'signature', 0.6, 0.79, 0.32, 0.08));
    } else if (modele === 'planning') {
      var fp = CDS.nouveauFlyer(d, 'affiche', {format: 'A4'}); p = fp.recto; p.blocs.forEach(function (b) { b.id = CDS.id('b'); });
    } else if (modele === 'entree') {
      var ad = opts.adherentId ? parId(d.adherents, opts.adherentId) : null;
      entete(p, 'Fiche d’entrée ' + sa.replace('-', '–'));
      var ye = 0.19;
      [['Nom et prénom', 'nom', ad ? CDS.nomComplet(ad) : ''], ['Téléphone', 'tel'], ['Personne à prévenir en cas de besoin (nom et téléphone)', 'urgence']].forEach(function (c) { p.blocs.push(champ(c[0], c[1], 0.08, ye, 0.84)); ye += 0.058; });
      p.blocs.push(T({texte: '**Pour pratiquer en sécurité** — ces réponses restent sur cette feuille, entre vous et l’enseignante.', y: ye + 0.005, h: 0.035, taille: 18, couleur: sauge})); ye += 0.05;
      ['Avez-vous mal au dos, aux genoux, aux épaules ou à la nuque ?', 'Avez-vous été opéré(e) ou blessé(e) ces deux dernières années ?', 'Avez-vous une tension, un problème cardiaque ou respiratoire suivi ?', 'Êtes-vous enceinte ou avez-vous accouché depuis moins d’un an ?', 'Avez-vous des vertiges ou des problèmes d’équilibre ?'].forEach(function (q, i) {
        p.blocs.push(champ(q + ' (cochez si oui)', 'q' + (i + 1), 0.08, ye, 0.84, 0.03, {coche: true})); ye += 0.04;
      });
      p.blocs.push(champ('Précisions utiles', 'precisions', 0.08, ye + 0.005, 0.84, 0.08, {multiligne: true})); ye += 0.11;
      p.blocs.push(T({texte: 'En cas de réponse « oui », il est conseillé de demander l’avis de votre médecin avant de pratiquer et d’en parler à l’enseignante.', y: ye, h: 0.035, taille: 15, couleur: '#5F6B67'})); ye += 0.045;
      p.blocs.push(champ('J’ai lu le règlement intérieur et je l’accepte', 'reglement', 0.08, ye, 0.84, 0.03, {coche: true}),
        champ('Je pratique à mon rythme, sans forcer, et je signalerai tout changement de mon état de santé', 'engagement', 0.08, ye + 0.04, 0.84, 0.03, {coche: true}));
      p.blocs.push(champ('Fait à', 'lieu', 0.08, 0.87, 0.38), champ('Le', 'date', 0.5, 0.87, 0.2), champ('Signature', 'signature', 0.74, 0.87, 0.18, 0.06));
    } else if (modele === 'satisfaction') {
      entete(p, 'Votre avis compte');
      p.blocs.push(T({texte: 'Merci de prendre deux minutes pour nous dire ce que vous pensez de la saison ' + sa.replace('-', '–') + '. Entourez une note de 1 (pas du tout) à 5 (tout à fait). Ce questionnaire est anonyme.', y: 0.19, h: 0.06, taille: 19}));
      var yq = 0.27;
      CDS.QUESTIONS_SATISFACTION.forEach(function (q, i) {
        p.blocs.push(T({texte: (i + 1) + '. ' + q.texte, y: yq, w: 0.6, h: 0.035, taille: 18}), T({texte: '1    2    3    4    5', x: 0.7, y: yq, w: 0.22, h: 0.035, taille: 18, align: 'right'}));
        yq += 0.052;
      });
      p.blocs.push(champ('Ce que vous aimeriez voir l’an prochain', 'souhaits', 0.08, yq + 0.01, 0.84, 0.1, {multiligne: true}), champ('Un mot libre', 'commentaire', 0.08, yq + 0.13, 0.84, 0.08, {multiligne: true}));
      if (a.lienSatisfaction) p.blocs.push(T({texte: 'Vous préférez répondre en ligne ? Scannez le code.', y: 0.89, w: 0.6, h: 0.04, taille: 16, couleur: '#5F6B67'}), {id: CDS.id('b'), type: 'qr', x: 0.76, y: 0.83, w: 0.16, h: 0.11, cible: a.lienSatisfaction, couleur: noir});
    } else {
      entete(p, opts.titre || 'Titre du document');
      p.blocs.push(T({texte: 'Votre texte. Utilisez **gras**, *italique*, [#4A7C6F]couleur[/] et [+]plus grand[/].', y: 0.2, h: 0.1, taille: 20}));
    }
    pages.push(p);
    if (modele === 'bulletin' || modele === 'inscription') {
      var p2 = page(); entete(p2, 'Informations pratiques');
      p2.blocs.push(T({texte: 'Les cours de la semaine', y: 0.19, h: 0.04, taille: 24, gras: true, couleur: sauge}),
        bloc({texte: '', auto: 'planning', x: 0.08, y: 0.24, w: 0.84, h: 0.2, taille: 21, couleur: noir, fond: '#E4EFEB', fondOpacite: 1, police: 'Lato', align: 'left', ombre: false}),
        T({texte: 'Tarifs', y: 0.48, h: 0.04, taille: 24, gras: true, couleur: sauge}), bloc({texte: '', auto: 'tarifs', x: 0.08, y: 0.53, w: 0.84, h: 0.08, taille: 20, couleur: noir, police: 'Lato', align: 'left', ombre: false}),
        T({texte: 'Contact', y: 0.66, h: 0.04, taille: 24, gras: true, couleur: sauge}), bloc({texte: '', auto: 'contact', x: 0.08, y: 0.71, w: 0.6, h: 0.12, taille: 20, couleur: noir, police: 'Lato', align: 'left', ombre: false}),
        {id: CDS.id('b'), type: 'qr', x: 0.74, y: 0.7, w: 0.18, h: 0.13, cible: a.site || 'https://yoga-therapie-04.fr', couleur: noir});
      pages.push(p2);
    }
    return {id: CDS.id('doc'), type: 'document', titre: opts.titre || (CDS.MODELES_DOC[modele] || 'Document') + (st && (modele === 'programme' || modele === 'inscription') ? ' — ' + st.titre : ''), modele: modele, format: format, stageId: st ? st.id : '', pages: pages,
      cree: CDS.dateISO(new Date()), modifie: CDS.dateISO(new Date()), miniature: ''};
  };
  /* Liste des champs à remplir d'un document (pour le formulaire PDF) */
  CDS.champsDocument = function (doc) {
    var l = [], vus = {};
    (doc.pages || []).forEach(function (p, i) { (p.blocs || []).forEach(function (b) { if (b.type === 'champ') { var n = b.nom || 'champ', k = n, j = 2; while (vus[k]) k = n + '_' + j++; vus[k] = 1; l.push({page: i, nom: k, libelle: b.libelle, coche: !!b.coche, multiligne: !!b.multiligne}); } }); });
    return l;
  };

  /* ---------- Bibliothèque de départ (à relire et compléter par Sarah) ---------- */
  CDS.POSTURES = [
    {id: 'p-montagne', nom: 'Posture de la montagne', sanskrit: 'Tadasana', famille: 'Debout', bienfaits: 'Ancrage, alignement, conscience de la posture.', precautions: 'Aucune particulière.'},
    {id: 'p-arbre', nom: 'Posture de l’arbre', sanskrit: 'Vrksasana', famille: 'Équilibre', bienfaits: 'Équilibre, concentration, renforcement des chevilles.', precautions: 'Près d’un mur en cas de vertiges.'},
    {id: 'p-guerrier2', nom: 'Guerrier II', sanskrit: 'Virabhadrasana II', famille: 'Debout', bienfaits: 'Renforce les jambes, ouvre les hanches.', precautions: 'Genou au-dessus de la cheville ; réduire l’écart en cas de douleur au genou.'},
    {id: 'p-triangle', nom: 'Triangle', sanskrit: 'Trikonasana', famille: 'Debout', bienfaits: 'Étirement latéral, ouverture du thorax.', precautions: 'Main sur un bloc ou le tibia ; éviter de forcer la nuque.'},
    {id: 'p-chien', nom: 'Chien tête en bas', sanskrit: 'Adho Mukha Svanasana', famille: 'Inversion douce', bienfaits: 'Étire l’arrière des jambes et le dos.', precautions: 'Genoux fléchis si besoin ; éviter en cas d’hypertension non suivie ou de douleur aux poignets.'},
    {id: 'p-enfant', nom: 'Posture de l’enfant', sanskrit: 'Balasana', famille: 'Repos', bienfaits: 'Détente du dos, retour au calme.', precautions: 'Coussin sous les fesses ou le front si genoux sensibles.'},
    {id: 'p-chat-vache', nom: 'Chat-vache', sanskrit: 'Marjaryasana-Bitilasana', famille: 'Mobilité', bienfaits: 'Mobilise la colonne en douceur, idéal pour le dos.', precautions: 'Amplitude réduite en cas de douleur cervicale.'},
    {id: 'p-cobra', nom: 'Cobra', sanskrit: 'Bhujangasana', famille: 'Extension', bienfaits: 'Renforce le bas du dos, ouvre la poitrine.', precautions: 'Petite amplitude ; éviter en cas de lombalgie aiguë.'},
    {id: 'p-sphinx', nom: 'Sphinx', sanskrit: 'Salamba Bhujangasana', famille: 'Extension', bienfaits: 'Extension douce du dos, plus accessible que le cobra.', precautions: 'Éviter de tasser la nuque.'},
    {id: 'p-pont', nom: 'Demi-pont', sanskrit: 'Setu Bandhasana', famille: 'Extension', bienfaits: 'Renforce fessiers et dos, ouvre la poitrine.', precautions: 'Ne pas tourner la tête pendant la posture.'},
    {id: 'p-pince', nom: 'Pince assise', sanskrit: 'Paschimottanasana', famille: 'Flexion avant', bienfaits: 'Étire l’arrière du corps, apaise.', precautions: 'Genoux fléchis, dos long ; prudence en cas de hernie discale.'},
    {id: 'p-papillon', nom: 'Papillon', sanskrit: 'Baddha Konasana', famille: 'Assise', bienfaits: 'Ouvre les hanches.', precautions: 'Coussins sous les genoux si besoin.'},
    {id: 'p-torsion', nom: 'Torsion allongée', sanskrit: 'Supta Matsyendrasana', famille: 'Torsion', bienfaits: 'Détend le dos et la ceinture.', precautions: 'Sans forcer ; coussin entre les genoux.'},
    {id: 'p-jambes-mur', nom: 'Jambes au mur', sanskrit: 'Viparita Karani', famille: 'Repos', bienfaits: 'Repos des jambes, détente profonde.', precautions: 'Éviter en cas de glaucome ; prudence pendant les règles selon le ressenti.'},
    {id: 'p-savasana', nom: 'Relaxation finale', sanskrit: 'Savasana', famille: 'Repos', bienfaits: 'Intégration, détente complète.', precautions: 'Coussin sous les genoux pour le bas du dos.'},
    {id: 'p-chaise', nom: 'Chaise', sanskrit: 'Utkatasana', famille: 'Debout', bienfaits: 'Renforce cuisses et dos.', precautions: 'Petite flexion si genoux sensibles.'},
    {id: 'p-sauterelle', nom: 'Sauterelle', sanskrit: 'Salabhasana', famille: 'Extension', bienfaits: 'Renforce les muscles du dos.', precautions: 'Une jambe à la fois pour débuter.'},
    {id: 'p-genou-poitrine', nom: 'Genoux sur la poitrine', sanskrit: 'Apanasana', famille: 'Repos', bienfaits: 'Masse le bas du dos, détente.', precautions: 'Aucune particulière.'}
  ];
  CDS.SEANCES_TYPES = [
    {id: 'st-dos', titre: 'Prendre soin de son dos', theme: 'Dos', duree: 75, deroule: 'Accueil et respiration allongée (10 min)\nMobilisation : chat-vache, genoux sur la poitrine (15 min)\nRenforcement doux : sphinx, demi-pont, sauterelle une jambe (20 min)\nÉtirements : torsion allongée, pince assise genoux fléchis (15 min)\nRelaxation finale (15 min)', postures: ['p-chat-vache', 'p-genou-poitrine', 'p-sphinx', 'p-pont', 'p-sauterelle', 'p-torsion', 'p-pince', 'p-savasana']},
    {id: 'st-detente', titre: 'Détente et sommeil', theme: 'Stress', duree: 75, deroule: 'Respiration abdominale (10 min)\nMouvements lents assis (15 min)\nPostures au sol : papillon, enfant, torsion (20 min)\nJambes au mur (10 min)\nRelaxation guidée (20 min)', postures: ['p-papillon', 'p-enfant', 'p-torsion', 'p-jambes-mur', 'p-savasana']},
    {id: 'st-debutants', titre: 'Découverte (débutants)', theme: 'Débutants', duree: 60, deroule: 'Présentation, posture de la montagne (10 min)\nRespiration (10 min)\nPostures debout simples : arbre, guerrier II (15 min)\nAu sol : chat-vache, enfant (10 min)\nRelaxation (15 min)', postures: ['p-montagne', 'p-arbre', 'p-guerrier2', 'p-chat-vache', 'p-enfant', 'p-savasana']},
    {id: 'st-energie', titre: 'Énergie du matin', theme: 'Tonus', duree: 60, deroule: 'Réveil articulaire (10 min)\nEnchaînement debout : montagne, chaise, guerrier II, triangle (25 min)\nChien tête en bas, cobra (10 min)\nRelaxation courte (15 min)', postures: ['p-montagne', 'p-chaise', 'p-guerrier2', 'p-triangle', 'p-chien', 'p-cobra', 'p-savasana']}
  ];
  CDS.MODELES_MESSAGES = [
    {id: 'm-annulation', titre: 'Cours annulé', texte: 'Bonjour,\n\nLe cours de yoga du {date} à {lieu} est annulé ({motif}). Il ne sera pas décompté de votre carte.\n\nÀ très bientôt,\nSarah — Un chemin vers Soi'},
    {id: 'm-renouvellement', titre: 'Renouvellement de l’adhésion', texte: 'Bonjour {prenom},\n\nLa nouvelle saison {saison} commence ! L’adhésion annuelle à l’association ({adhesion}) est à renouveler pour continuer les séances.\n\nRèglement possible en espèces, par chèque à l’ordre de « Un chemin vers Soi » ou par virement.\n\nBelle rentrée,\nSarah'},
    {id: 'm-carte', titre: 'Carte bientôt terminée', texte: 'Bonjour {prenom},\n\nIl vous reste {solde} séance(s) sur votre carte. Pensez à prévoir la suivante (5 séances : {carte5} · 10 séances : {carte10}).\n\nBelle pratique,\nSarah'},
    {id: 'm-essai', titre: 'Après la séance d’essai', texte: 'Bonjour {prenom},\n\nMerci d’être venu(e) découvrir le yoga. J’espère que la séance vous a plu ! Si vous souhaitez continuer, je serai ravie de vous retrouver.\n\nSarah — Un chemin vers Soi'},
    {id: 'm-stage', titre: 'Annonce de stage', texte: 'Bonjour,\n\nJe vous propose un stage « {stage} » le {date} à {lieu}. Tarif : {prix}. Places limitées, inscription par retour de message.\n\nSarah'}
  ];

  /* Remplit un modèle de message avec les données ({prenom}, {date}…) */
  CDS.remplirModele = function (texte, valeurs) {
    return String(texte).replace(/\{(\w+)\}/g, function (m, k) { return valeurs[k] != null ? valeurs[k] : m; });
  };

  /* ---------- Exemple fictif (jeu d'essai, démonstration) ---------- */
  CDS.exemple = function (aujourdHui) {
    var auj = aujourdHui || '2026-12-09';
    var d = CDS.vide();
    var L = function (id, nom, adresse, capacite, pleinAir) { d.lieux.push({id: id, nom: nom, adresse: adresse, capacite: capacite, pleinAir: !!pleinAir, location: 0, note: ''}); };
    L('l-sisteron', 'Mas Amrita — Sisteron', 'Sisteron (04)', 14);
    L('l-noyers', 'Salle de Noyers-sur-Jabron', 'Noyers-sur-Jabron (04)', 10);
    L('l-sederon', 'Salle de Séderon', 'Séderon (26)', 12);
    L('l-pleinair', 'Plein air — bords du Jabron', 'Vallée du Jabron', 15, true);
    var C = function (id, nom, lieuId, jour, debut, duree, cap, pause) { d.cours.push({id: id, nom: nom, lieuId: lieuId, jour: jour, debut: debut, duree: duree, capacite: cap, niveau: 'Tous niveaux', actif: true, pauseVacances: pause, debutPeriode: '', finPeriode: ''}); };
    C('c-lun', 'Hatha doux', 'l-sisteron', 1, '18:30', 75, 14, true);
    C('c-mar', 'Hatha doux', 'l-noyers', 2, '10:00', 75, 10, true);
    C('c-jeu', 'Hatha doux', 'l-sederon', 4, '18:00', 75, 12, true);
    var A = function (id, prenom, nom, ville, statut, extra) { d.adherents.push(Object.assign({id: id, prenom: prenom, nom: nom, ville: ville, statut: statut, tel: '06 00 00 00 ' + id.slice(-2), mail: prenom.toLowerCase() + '@exemple.fr', lieuHabituel: '', niveau: 'Intermédiaire', rgpd: true, image: false, newsletter: true, cree: '2026-09-07'}, extra || {})); };
    A('a-01', 'Claire', 'Fictive', 'Sisteron', 'actif', {lieuHabituel: 'l-sisteron'});
    A('a-02', 'Marc', 'Exemple', 'Noyers-sur-Jabron', 'actif', {lieuHabituel: 'l-noyers'});
    A('a-03', 'Odile', 'Essai-Test', 'Séderon', 'actif', {lieuHabituel: 'l-sederon', niveau: 'Débutant'});
    A('a-04', 'Jeanne', 'Modèle', 'Sisteron', 'actif', {lieuHabituel: 'l-sisteron'});
    A('a-05', 'Paul', 'Démonstration', 'Sisteron', 'essai', {lieuHabituel: 'l-sisteron', niveau: 'Débutant'});
    A('a-06', 'Léa', 'Fictive', 'Saint-Vincent-sur-Jabron', 'actif', {lieuHabituel: 'l-noyers', tarifReduit: true});
    // Adhésions (septembre)
    CDS.enregistrerAdhesion(d, 'a-01', {date: '2026-09-07', mode: 'cheque', ref: '0001234'});
    CDS.enregistrerAdhesion(d, 'a-02', {date: '2026-09-08', mode: 'especes'});
    CDS.enregistrerAdhesion(d, 'a-03', {date: '2026-09-10', mode: 'virement'});
    CDS.enregistrerAdhesion(d, 'a-06', {date: '2026-09-08', mode: 'cheque', ref: '0005678'});
    // Cartes
    CDS.vendreCarte(d, 'a-01', 'carte10', {date: '2026-09-07', mode: 'cheque', ref: '0001235'});
    CDS.vendreCarte(d, 'a-02', 'carte5', {date: '2026-09-08', mode: 'especes'});
    CDS.vendreCarte(d, 'a-03', 'carte10', {date: '2026-09-10', mode: 'virement'});
    CDS.vendreCarte(d, 'a-04', 'carte5', {date: '2026-11-16'});   // pas encore payée
    CDS.vendreCarte(d, 'a-06', 'carte5', {date: '2026-09-08', mode: 'cheque', ref: '0005679'});
    // Séances de la saison jusqu'à aujourd'hui, avec présences
    CDS.genererSeances(d, '2026-09-07', auj);
    var lundis = d.seances.filter(function (s) { return s.coursId === 'c-lun'; });
    lundis.slice(0, 7).forEach(function (s) { s.presents.push('a-01'); });       // Claire : 7 présences → reste 3
    lundis.slice(0, 2).forEach(function (s) { s.presents.push('a-04'); });       // Jeanne : 2 → reste 3
    var mardis = d.seances.filter(function (s) { return s.coursId === 'c-mar'; });
    mardis.slice(0, 4).forEach(function (s) { s.presents.push('a-02'); });       // Marc : 4 → reste 1
    mardis.slice(0, 5).forEach(function (s) { s.presents.push('a-06'); });       // Léa : 5 → reste 0
    var jeudis = d.seances.filter(function (s) { return s.coursId === 'c-jeu'; });
    jeudis.slice(0, 6).forEach(function (s) { s.presents.push('a-03'); });       // Odile : 6 pointées, dont 1 cours annulé ensuite → reste 5
    if (lundis[8]) { lundis[8].essais.push('a-05'); d.adherents[4].dateEssai = lundis[8].date; }
    if (jeudis[3]) { jeudis[3].annulee = true; jeudis[3].motif = 'Salle indisponible'; jeudis[3].presents = []; }
    // Accompagnement personnalisé
    var ind = {id: 'ind-1', adherentId: 'a-04', date: '2026-11-20', heure: '14:00', duree: 60, lieu: 'domicile', km: 30, tarif: 'adulte', presentation: false, fait: true, objectifs: 'Mobilité des cervicales', notes: ''};
    ind.prix = CDS.prixIndividuel(d.asso.tarifs, ind); d.individuels.push(ind);
    // Stage au gîte de Chaloux
    var st = {id: 'stg-1', titre: 'Stage de printemps — respiration et détente', type: 'stage', lieu: 'Gîte de Chaloux, Simiane-la-Rotonde', debut: '2027-03-20', fin: '2027-03-21', places: 12, prix: 90, acompte: 30, description: 'Deux jours de pratique douce, respiration et relaxation.',
      depensesPrevues: [{libelle: 'Location du gîte (2 jours)', montant: 300}, {libelle: 'Collations et tisanes', montant: 60}, {libelle: 'Communication (affiches)', montant: 30}], inscrits: []};
    d.stages.push(st);
    ['a-01', 'a-03', 'a-06'].forEach(function (id) { CDS.inscrireStage(d, st, {adherentId: id, date: '2026-12-01'}); });
    CDS.encaisserStage(d, st, st.inscrits[0].id, 30, 'cheque', '2026-12-01', '0001240');
    // Dépenses
    CDS.ajouterDepense(d, {date: '2026-09-15', libelle: 'Assurance responsabilité civile association', categorie: 'assurance', montant: 145, mode: 'virement'});
    CDS.ajouterDepense(d, {date: '2026-10-01', libelle: 'Location salle Noyers — trimestre', categorie: 'salle', montant: 90, mode: 'cheque'});
    CDS.ajouterDepense(d, {date: '2026-10-05', libelle: 'Briques et sangles', categorie: 'materiel', montant: 48.5, mode: 'especes'});
    d.asso.echeances = [{libelle: 'Renouvellement de l’assurance', date: '2027-09-15'}, {libelle: 'Assemblée générale', date: '2027-01-08'}];
    d.asso.bureau = [{role: 'Présidente', nom: 'Exemple Présidente'}, {role: 'Trésorier(e)', nom: 'Exemple Trésorier'}, {role: 'Secrétaire', nom: 'Exemple Secrétaire'}];
    // Flyers, dépôts et origine des adhérents
    var fl = CDS.nouveauFlyer(d, 'stage', {stageId: 'stg-1', format: 'A5'}); fl.id = 'fly-1'; d.flyers.push(fl);
    var f2 = CDS.nouveauFlyer(d, 'decouverte', {format: 'A5'}); f2.id = 'fly-2'; f2.recto.couleurFond = '#8A7FB0'; d.flyers.push(f2);
    CDS.ajouterDepot(d, {lieu: 'Boulangerie de la place', village: 'Noyers-sur-Jabron', type: 'boulangerie', flyerId: 'fly-2', nombre: 20, date: '2026-09-02', repasser: '2026-12-01'});
    CDS.ajouterDepot(d, {lieu: 'Office de tourisme', village: 'Sisteron', type: 'tourisme', flyerId: 'fly-2', nombre: 40, date: '2026-09-03', repasser: '2027-01-05'});
    CDS.ajouterDepot(d, {lieu: 'Mairie', village: 'Séderon', type: 'mairie', flyerId: 'fly-1', nombre: 15, date: '2026-12-05', repasser: ''});
    d.adherents[1].connu = 'flyer'; d.adherents[1].connuFlyer = 'fly-2';
    d.adherents[2].connu = 'bouche'; d.adherents[4].connu = 'flyer'; d.adherents[4].connuFlyer = 'fly-2'; d.adherents[5].connu = 'site';
    d.exemple = true;
    return d;
  };

  racine.CDS = CDS;
  if (typeof module !== 'undefined' && module.exports) module.exports = CDS;
})(typeof window !== 'undefined' ? window : globalThis);
