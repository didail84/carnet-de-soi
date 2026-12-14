/*
 * Un chemin vers Soi — règles de la version 1.5 (sans interface, testées sous Node)
 * ------------------------------------------------------------------
 * Réglages (valeurs par défaut, bornes, choix possibles, export/import), page d'accueil,
 * phrase du jour, export du planning vers un agenda (.ics), anniversaires,
 * redressement d'une photo de document (homographie).
 */
(function (racine) {
  'use strict';
  var C = racine.CDS; if (!C) return;
  var parId = C.parId;
  function copie(o) { return JSON.parse(JSON.stringify(o)); }

  /* ================== Réglages ================== */
  C.PHRASES_DEFAUT = [
    'Pratiquer, c’est être.',
    'Un souffle à la fois.',
    'Prendre le temps, c’est déjà prendre soin de soi.',
    'Le corps se souvient de chaque geste fait avec douceur.',
    'Ici et maintenant suffit.',
    'Ralentir pour mieux sentir.',
    'Chaque séance commence par un pas sur le tapis.',
    'L’équilibre se cherche, il ne se force pas.',
    'Écouter son corps, c’est l’écouter dire merci.',
    'La régularité compte plus que l’intensité.',
    'Inspirer l’élan, expirer la tension.',
    'Le calme est une habitude qui se cultive.',
    'Ce qui pousse lentement pousse profondément.',
    'S’asseoir, respirer, revenir à soi.',
    'Une posture tenue avec le sourire en vaut deux.',
    'La vallée est calme : laissons-la nous apprendre.',
    'Tout est mouvement, même l’immobilité.',
    'Un dos souple, un esprit ouvert.',
    'Prendre soin, transmettre, partager.',
    'Le chemin vers soi passe par le souffle.'
  ];
  C.CARTES_ACCUEIL = {collectifs: 'Séances collectives', individuels: 'Accompagnements', stages: 'Ateliers et stages', afaire: 'À faire aujourd’hui', rappels: 'Rappels à envoyer', anniversaires: 'Anniversaires', saison: 'La saison en chiffres', raccourcis: 'Raccourcis'};
  C.COULEURS = {
    sauge: {nom: 'Sauge', accent: '#4A7C6F', fonce: '#3A6358', clair: '#E4EFEB'},
    terre: {nom: 'Terre', accent: '#8A5A3B', fonce: '#6E4529', clair: '#F2E7DC'},
    lavande: {nom: 'Lavande', accent: '#6E5E9A', fonce: '#564979', clair: '#ECE8F5'},
    ciel: {nom: 'Bleu ciel', accent: '#3F7CA6', fonce: '#2F6186', clair: '#E3EEF6'},
    olive: {nom: 'Olive', accent: '#6B7A3A', fonce: '#55612C', clair: '#EDF0DF'},
    rose: {nom: 'Rose ancien', accent: '#A35D6A', fonce: '#844753', clair: '#F5E6E9'}
  };
  C.FLECHES = {lotus: 'Lotus', feuille: 'Feuille', petales: 'Fleur à pétales', pousse: 'Pousse', classique: 'Flèche simple'};
  C.REGLAGES_DEFAUT = {
    apparence: {theme: 'auto', couleur: 'sauge', texte: 100, police: 'inter', titres: 'serif', densite: 'confort', flecheGrande: 'lotus', flechePetite: 'feuille', replier: true, animations: true, contraste: false, defilement: 'fines', defilementToujours: false},
    accueil: {demarrage: 'accueil', cartes: ['collectifs', 'individuels', 'stages', 'afaire', 'rappels', 'anniversaires', 'saison', 'raccourcis'], cachees: [], photoId: '', phrases: C.PHRASES_DEFAUT.slice()},
    impression: {imprimante: '', format: 'A4', orientation: 'portrait', marges: 12, entete: true, pied: true, couleur: true, copies: 1},
    scan: {type: 'couleur', qualite: 200, rangement: 'demander', ameliorer: 'auto'},
    cours: {duree: 75, places: 12, moisSaison: 9},
    rappels: {stage: true, stageJours: 1, carte: true, carteSeuil: 1, adhesion: true, essai: true, essaiMin: 3, essaiMax: 14, attente: true, anniversaire: false, signature: ''},
    documents: {couleur: '#4A7C6F', police: 'helvetica', mentions: '', logoId: ''},
    enCours: {voix: '', vitesse: 0.82, gong: 'bol', volume: 0.7, inspire: 5, expire: 5, coherenceMin: 5},
    sauvegarde: {frequence: 30},
    raccourcis: {},
    dispositions: {detail: 460, editeur: 300}
  };
  C.CHOIX_REGLAGES = {
    'apparence.theme': {auto: 'Comme l’ordinateur', clair: 'Clair', sombre: 'Sombre'},
    'apparence.couleur': Object.keys(C.COULEURS).reduce(function (m, k) { m[k] = C.COULEURS[k].nom; return m; }, {}),
    'apparence.police': {inter: 'Inter (par défaut)', lato: 'Lato', nunito: 'Nunito', quicksand: 'Quicksand', worksans: 'Work Sans', systeme: 'Police de Windows'},
    'apparence.titres': {serif: 'À empattements (comme le site)', sans: 'Sans empattements'},
    'apparence.densite': {confort: 'Confort', compact: 'Compacte'},
    'apparence.flecheGrande': C.FLECHES, 'apparence.flechePetite': C.FLECHES,
    'apparence.defilement': {fines: 'Fines', larges: 'Larges', systeme: 'Celles de Windows'},
    'accueil.demarrage': {accueil: 'Accueil', tableau: 'Tableau de bord', planning: 'Planning et présences', adherents: 'Adhérents'},
    'impression.format': {A4: 'A4', A5: 'A5'},
    'impression.orientation': {portrait: 'Portrait (en hauteur)', paysage: 'Paysage (en largeur)'},
    'scan.type': {couleur: 'Couleur', gris: 'Niveaux de gris', texte: 'Noir et blanc (texte)'},
    'scan.rangement': {demander: 'Demander à chaque fois', association: 'Documents de l’association', adherent: 'Dernier adhérent ouvert'},
    'scan.ameliorer': {auto: 'Éclaircir le fond (conseillé)', aucun: 'Garder tel quel', nb: 'Noir et blanc net'},
    'documents.police': {helvetica: 'Helvetica (moderne)', times: 'Times (classique)', courier: 'Courier (machine à écrire)'},
    'enCours.gong': {bol: 'Bol chantant', cloche: 'Cloche', carillon: 'Carillon doux', aucun: 'Aucun son'}
  };
  C.BORNES_REGLAGES = {
    'apparence.texte': [80, 150, 1], 'impression.marges': [0, 30, 1], 'impression.copies': [1, 50, 1], 'scan.qualite': [100, 600, 1],
    'cours.duree': [15, 300, 1], 'cours.places': [1, 200, 1], 'cours.moisSaison': [1, 12, 1],
    'rappels.stageJours': [0, 14, 1], 'rappels.carteSeuil': [0, 5, 1], 'rappels.essaiMin': [0, 60, 1], 'rappels.essaiMax': [1, 120, 1],
    'enCours.vitesse': [0.5, 1.5, 0.01], 'enCours.volume': [0, 1, 0.01], 'enCours.inspire': [2, 10, 1], 'enCours.expire': [2, 10, 1], 'enCours.coherenceMin': [1, 30, 1],
    'sauvegarde.frequence': [5, 30, 1], 'dispositions.detail': [320, 900, 1], 'dispositions.editeur': [220, 520, 1]
  };
  function fusion(def, val) {
    if (Array.isArray(def)) return Array.isArray(val) ? val.slice() : def.slice();
    if (def && typeof def === 'object') {
      var o = {}; Object.keys(def).forEach(function (k) { o[k] = fusion(def[k], val && typeof val === 'object' ? val[k] : undefined); });
      if (val && typeof val === 'object' && (Object.keys(def).length === 0)) Object.keys(val).forEach(function (k) { o[k] = val[k]; });
      return o;
    }
    return val === undefined || val === null ? def : val;
  }
  C.reglagesDefaut = function () { return copie(C.REGLAGES_DEFAUT); };
  C.reglages = function (d) { return fusion(C.REGLAGES_DEFAUT, d && d.reglages); };
  C.reglage = function (d, chemin) { var p = chemin.split('.'), r = C.reglages(d); return r[p[0]] ? r[p[0]][p[1]] : undefined; };
  /* Contrôle une valeur avant de l'enregistrer ; renvoie la valeur propre ou lève une erreur en français */
  C.verifierReglage = function (chemin, v) {
    var p = chemin.split('.'), def = C.REGLAGES_DEFAUT[p[0]];
    if (!def || p.length !== 2 || !(p[1] in def)) throw new Error('Réglage inconnu : ' + chemin);
    var d0 = def[p[1]];
    if (C.CHOIX_REGLAGES[chemin]) { if (!Object.prototype.hasOwnProperty.call(C.CHOIX_REGLAGES[chemin], v)) throw new Error('Choix impossible pour ce réglage'); return v; }
    if (typeof d0 === 'boolean') return v === true || v === 'true' || v === 1;
    if (typeof d0 === 'number') {
      var n = typeof v === 'string' ? +v.replace(',', '.') : +v, b = C.BORNES_REGLAGES[chemin];
      if (!isFinite(n)) throw new Error('Nombre attendu');
      if (b) { if (n < b[0] || n > b[1]) throw new Error('Valeur entre ' + String(b[0]).replace('.', ',') + ' et ' + String(b[1]).replace('.', ',') + ' attendue'); n = Math.round(n / b[2]) * b[2]; n = Math.round(n * 100) / 100; }
      return n;
    }
    if (Array.isArray(d0)) {
      if (!Array.isArray(v)) throw new Error('Liste attendue');
      if (chemin === 'accueil.cartes' || chemin === 'accueil.cachees') { v = v.filter(function (x, i) { return C.CARTES_ACCUEIL[x] && v.indexOf(x) === i; }); if (chemin === 'accueil.cartes') Object.keys(C.CARTES_ACCUEIL).forEach(function (k) { if (v.indexOf(k) < 0) v.push(k); }); }
      if (chemin === 'accueil.phrases') { v = v.map(function (x) { return String(x).trim().slice(0, 200); }).filter(Boolean).slice(0, 365); if (!v.length) throw new Error('Gardez au moins une phrase'); }
      return v;
    }
    if (typeof d0 === 'string') {
      v = String(v == null ? '' : v).slice(0, 2000);
      if (chemin === 'documents.couleur' && !/^#[0-9a-f]{6}$/i.test(v)) throw new Error('Couleur au format #RRVVBB attendue');
      return v;
    }
    if (d0 && typeof d0 === 'object') { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Valeur attendue'); return copie(v); }
    return v;
  };
  C.regler = function (d, chemin, v) {
    var p = chemin.split('.'), val = C.verifierReglage(chemin, v);
    var r = C.reglages(d);
    if (chemin === 'rappels.essaiMin' && val >= r.rappels.essaiMax) throw new Error('La relance doit commencer avant la fin de la période');
    if (chemin === 'rappels.essaiMax' && val <= r.rappels.essaiMin) throw new Error('La fin de la période doit venir après son début');
    d.reglages = d.reglages || {}; d.reglages[p[0]] = d.reglages[p[0]] || {}; d.reglages[p[0]][p[1]] = val;
    if (chemin === 'cours.moisSaison') C.appliquerReglages(d);
    return val;
  };
  C.reinitialiserReglages = function (d, section) {
    if (!d.reglages) return;
    if (section) delete d.reglages[section]; else d.reglages = {};
    C.appliquerReglages(d);
  };
  C.exporterReglages = function (d) { return JSON.stringify({logiciel: 'Un chemin vers Soi', contenu: 'réglages', reglages: C.reglages(d)}, null, 2); };
  C.importerReglages = function (d, texte) {
    var o; try { o = JSON.parse(texte); } catch (e) { throw new Error('Fichier de réglages illisible'); }
    if (!o || o.contenu !== 'réglages' || !o.reglages) throw new Error('Ce fichier ne contient pas de réglages du logiciel Un chemin vers Soi');
    var n = 0, refus = 0, essai = JSON.parse(JSON.stringify(d.reglages || {}));
    var tmp = {reglages: {}};
    Object.keys(C.REGLAGES_DEFAUT).forEach(function (s) {
      var src = o.reglages[s]; if (!src || typeof src !== 'object') return;
      Object.keys(C.REGLAGES_DEFAUT[s]).forEach(function (k) {
        if (!(k in src)) return;
        try { tmp.reglages[s] = tmp.reglages[s] || {}; tmp.reglages[s][k] = C.verifierReglage(s + '.' + k, src[k]); n++; } catch (e) { refus++; }
      });
    });
    if (o.reglages.raccourcis && typeof o.reglages.raccourcis === 'object') {
      Object.keys(o.reglages.raccourcis).forEach(function (k) { var v = o.reglages.raccourcis[k]; if (typeof v === 'string' && v.length < 30 && k.length < 80) { tmp.reglages.raccourcis = tmp.reglages.raccourcis || {}; tmp.reglages.raccourcis[k] = v; n++; } else refus++; });
    }
    var r = fusion(C.REGLAGES_DEFAUT, tmp.reglages);
    if (r.rappels.essaiMin >= r.rappels.essaiMax) { delete tmp.reglages.rappels.essaiMin; delete tmp.reglages.rappels.essaiMax; refus += 2; n -= 2; }
    d.reglages = tmp.reglages; C.appliquerReglages(d);
    void essai;
    return {appliques: n, refuses: refus};
  };
  /* Réglages qui changent les règles métier (début de saison) */
  C.appliquerReglages = function (d) { C.moisSaison(C.reglage(d, 'cours.moisSaison')); };

  /* ---------- Début de saison réglable (septembre par défaut) ---------- */
  var MOIS = 9;
  C.moisSaison = function (m) { if (m !== undefined) { m = Math.round(+m); if (m >= 1 && m <= 12) MOIS = m; } return MOIS; };
  C.saison = function (iso) {
    iso = iso || C.dateISO(new Date());
    var a = +iso.slice(0, 4), m = +iso.slice(5, 7);
    return m >= MOIS ? a + '-' + (a + 1) : (a - 1) + '-' + a;
  };
  C.bornesSaison = function (saison) {
    var a = +saison.slice(0, 4), mm = ('0' + MOIS).slice(-2);
    var debut = a + '-' + mm + '-01', suivant = (a + 1) + '-' + mm + '-01';
    return {debut: debut, fin: C.ajouterJours(suivant, -1)};
  };

  /* ================== Phrase du jour ================== */
  C.numeroJour = function (iso) { return Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000); };
  C.phraseDuJour = function (d, auj) {
    var l = C.reglage(d, 'accueil.phrases'); if (!l || !l.length) l = C.PHRASES_DEFAUT;
    var n = C.numeroJour(auj || C.dateISO(new Date())); return l[((n % l.length) + l.length) % l.length];
  };

  /* ================== Anniversaires ================== */
  function bissextile(a) { return (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0; }
  /* Date d'anniversaire de l'année donnée (29 février → 28 février les autres années) */
  C.anniversaireEn = function (naissance, annee) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(naissance || '')) return '';
    var md = naissance.slice(5, 10); if (md === '02-29' && !bissextile(annee)) md = '02-28';
    return annee + '-' + md;
  };
  C.anniversaires = function (d, auj, jours) {
    auj = auj || C.dateISO(new Date()); jours = jours == null ? 7 : jours;
    var fin = C.ajouterJours(auj, jours), a0 = +auj.slice(0, 4), l = [];
    d.adherents.forEach(function (a) {
      if (a.statut === 'ancien' || !a.naissance) return;
      [a0, a0 + 1].forEach(function (an) { var x = C.anniversaireEn(a.naissance, an); if (x && x >= auj && x <= fin) l.push({adherentId: a.id, nom: C.nomComplet(a), date: x, dans: C.ecartJours(auj, x)}); });
    });
    return l.sort(function (x, y) { return String(x.date).localeCompare(String(y.date)) || x.nom.localeCompare(y.nom, 'fr'); });
  };

  /* ================== Rappels : réglables + anniversaire ================== */
  var rappelsBase = C.rappels;
  C.TYPES_RAPPELS.anniversaire = 'Anniversaire';
  C.rappels = function (d, aujourdHui) {
    var auj = aujourdHui || C.dateISO(new Date()), R = C.reglages(d).rappels;
    var resp = R.signature || (d.asso && d.asso.responsable) || '', fait = d.rappelsFaits || {};
    var l = rappelsBase(d, auj).filter(function (x) {
      if (R[x.type] === false) return false;
      if (x.type === 'stage' && R.stageJours !== 1) return false;
      if (x.type === 'carte') { var so = C.soldeSeances(d, x.adherentId); if (so.solde > R.carteSeuil) return false; }
      if (x.type === 'essai') { var a = parId(d.adherents, x.adherentId), j = a ? C.ecartJours(a.dateEssai, auj) : -1; if (j < R.essaiMin || j >= R.essaiMax) return false; }
      return true;
    });
    function ajouter(o) { if (!fait[o.cle] && !l.some(function (y) { return y.cle === o.cle; })) l.push(o); }
    var pren = function (a) { return (a && a.prenom) || ''; };
    /* stage à J-n (n réglé ≠ 1) */
    if (R.stage && R.stageJours !== 1) {
      var cible = C.ajouterJours(auj, R.stageJours);
      d.stages.forEach(function (st) {
        if (st.debut !== cible) return;
        (st.inscrits || []).forEach(function (i) {
          if (i.attente) return; var a = i.adherentId ? parId(d.adherents, i.adherentId) : null;
          var quand = R.stageJours === 0 ? 'aujourd’hui' : 'dans ' + R.stageJours + ' jours (' + C.dateFR(st.debut) + ')';
          ajouter({cle: 'stage:' + st.id + ':' + i.id, type: 'stage', adherentId: i.adherentId || '', nom: a ? C.nomComplet(a) : i.nom, mail: a ? a.mail : i.mail, tel: a ? a.tel : i.tel, sujet: 'Rappel : ' + st.titre,
            texte: 'Bonjour ' + (a ? pren(a) : (i.nom || '')) + ',\n\nPetit rappel : « ' + st.titre + ' » commence ' + quand + (st.lieu ? ' à ' + st.lieu : '') + '. Pensez à votre tapis, un coussin, un plaid et une tenue souple.\n\nÀ bientôt,\n' + resp});
        });
      });
    }
    /* carte : seuil réglable au-delà de 1 */
    if (R.carte) d.adherents.forEach(function (a) {
      if (a.statut === 'ancien') return; var so = C.soldeSeances(d, a.id);
      if (so.achetees > 0 && so.solde > 1 && so.solde <= R.carteSeuil) {
        var der = d.cartes.filter(function (c) { return c.adherentId === a.id; }).sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); })[0];
        ajouter({cle: 'carte:' + a.id + ':' + (der ? der.id : '') + ':' + so.solde, type: 'carte', adherentId: a.id, nom: C.nomComplet(a), mail: a.mail, tel: a.tel, sujet: 'Votre carte de séances',
          texte: 'Bonjour ' + pren(a) + ',\n\nIl vous reste ' + so.solde + ' séances sur votre carte. Vous pourrez en reprendre une au prochain cours.\n\nBelle journée,\n' + resp});
      }
    });
    /* essai : période réglable (la base couvre 3 à 13 jours) */
    if (R.essai) d.adherents.forEach(function (a) {
      if (a.statut !== 'essai' || !a.dateEssai) return; var j = C.ecartJours(a.dateEssai, auj);
      if (j >= R.essaiMin && j < R.essaiMax) ajouter({cle: 'essai:' + a.id + ':' + a.dateEssai, type: 'essai', adherentId: a.id, nom: C.nomComplet(a), mail: a.mail, tel: a.tel, sujet: 'Votre séance d’essai',
        texte: 'Bonjour ' + pren(a) + ',\n\nMerci d’être venu(e) découvrir le yoga avec nous le ' + C.dateFR(a.dateEssai) + '. J’espère que la séance vous a plu ! Vous êtes le bienvenu(e) pour continuer : n’hésitez pas si vous avez des questions.\n\nÀ bientôt,\n' + resp});
    });
    if (R.anniversaire) C.anniversaires(d, auj, 0).forEach(function (x) {
      var a = parId(d.adherents, x.adherentId);
      ajouter({cle: 'anniversaire:' + a.id + ':' + x.date, type: 'anniversaire', adherentId: a.id, nom: x.nom, mail: a.mail, tel: a.tel, sujet: 'Joyeux anniversaire',
        texte: 'Bonjour ' + pren(a) + ',\n\nToute l’association vous souhaite un très joyeux anniversaire ! Belle journée à vous, et au plaisir de vous retrouver sur le tapis.\n\n' + resp});
    });
    /* signature réglable */
    if (R.signature && d.asso && d.asso.responsable && R.signature !== d.asso.responsable) l.forEach(function (x) { if (x.texte.slice(-d.asso.responsable.length) === d.asso.responsable) x.texte = x.texte.slice(0, -d.asso.responsable.length) + R.signature; });
    var ordre = Object.keys(C.TYPES_RAPPELS);
    return l.sort(function (x, y) { return ordre.indexOf(x.type) - ordre.indexOf(y.type) || x.nom.localeCompare(y.nom, 'fr'); });
  };

  /* ================== Page d'accueil ================== */
  function heureDe(d, s) { return C.heureSeance(d, s) || '00:00'; }
  C.lundiDe = function (iso) { var j = C.jourSemaine(iso); return C.ajouterJours(iso, 1 - j); };
  C.accueil = function (d, auj) {
    auj = auj || C.dateISO(new Date());
    var lun = C.lundiDe(auj), dim = C.ajouterJours(lun, 6);
    var avenir = d.seances.filter(function (s) { return !s.annulee && s.date >= auj; }).sort(function (x, y) { return (x.date + heureDe(d, x)).localeCompare(y.date + heureDe(d, y)); });
    var p = avenir[0], pc = p ? parId(d.cours, p.coursId) : null;
    var prochain = p ? {seanceId: p.id, date: p.date, heure: pc && C.heureSeance(d, p), nom: pc && pc.nom, lieu: pc ? ((parId(d.lieux, pc.lieuId) || {}).nom || '') : '', reserves: (p.reserves || []).length, attente: (p.attente || []).length, capacite: pc ? (+pc.capacite || 0) : 0} : null;
    var semaine = d.seances.filter(function (s) { return !s.annulee && s.date >= lun && s.date <= dim; }).length;
    var ind = d.individuels.filter(function (x) { return x.date >= auj && x.date <= C.ajouterJours(auj, 6); }).sort(function (x, y) { return (x.date + (x.heure || '')).localeCompare(y.date + (y.heure || '')); });
    var st = d.stages.filter(function (s) { return (s.fin || s.debut) >= auj; }).sort(function (x, y) { return x.debut < y.debut ? -1 : 1; })[0];
    var b = st ? C.budgetStage(d, st) : null;
    var R = C.reglages(d).rappels;
    var aFaire = [];
    function f(cle, n, libelle, vue, sous) { if (n > 0) aFaire.push({cle: cle, n: n, libelle: libelle, vue: vue, sous: sous || ''}); }
    var aPointer = d.seances.filter(function (s) { return !s.annulee && s.date <= auj && s.date >= C.ajouterJours(auj, -7) && !s.presents.length && !s.essais.length; }).length;
    f('pointage', aPointer, aPointer > 1 ? 'séances à pointer' : 'séance à pointer', 'planning');
    var nr = C.rappels(d, auj).length; f('rappels', nr, nr > 1 ? 'rappels à envoyer' : 'rappel à envoyer', 'communication', 'rappels');
    var ch = C.chequesARemettre(d).length; f('cheques', ch, ch > 1 ? 'chèques à déposer' : 'chèque à déposer', 'paiements', 'cheques');
    var cartes = d.adherents.filter(function (a) { if (a.statut === 'ancien') return false; var so = C.soldeSeances(d, a.id); return so.achetees > 0 && so.solde <= R.carteSeuil; }).length;
    f('cartes', cartes, cartes > 1 ? 'cartes presque finies' : 'carte presque finie', 'paiements', 'cartes');
    var sa = C.saison(auj);
    var adh = d.adherents.filter(function (a) { return a.statut === 'actif' && !C.adhesionAJour(d, a.id, sa); }).length;
    f('adhesions', adh, adh > 1 ? 'adhésions à régler' : 'adhésion à régler', 'adherents');
    var entree = d.adherents.filter(function (a) { return a.statut === 'actif' && !a.ficheEntree; }).length;
    f('entree', entree, entree > 1 ? 'fiches d’entrée à recevoir' : 'fiche d’entrée à recevoir', 'adherents');
    return {
      auj: auj, saison: sa, prochainCours: prochain, seancesSemaine: semaine,
      individuels: ind.map(function (x) { var a = parId(d.adherents, x.adherentId); return {id: x.id, date: x.date, heure: x.heure || '', nom: a ? C.nomComplet(a) : '', lieu: x.lieu || ''}; }),
      prochainStage: st ? {id: st.id, titre: st.titre, debut: st.debut, lieu: st.lieu || '', inscrits: b.inscrits, places: +st.places || 0, reste: b.resteAEncaisser} : null,
      aFaire: aFaire, anniversaires: C.anniversaires(d, auj, 7),
      adherentsAJour: d.adherents.filter(function (a) { return C.adhesionAJour(d, a.id, sa); }).length,
      recettes: C.compta(d, sa).totalRecettes
    };
  };

  /* ================== Export agenda (.ics, RFC 5545) ================== */
  function deuxChiffres(n) { return ('0' + n).slice(-2); }
  C.icsTexte = function (s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); };
  /* Coupe les lignes à 75 octets (UTF-8) sans couper un caractère */
  C.icsPlier = function (ligne) {
    var out = [], cur = '', oct = 0, max = 75;
    for (var i = 0; i < ligne.length; i++) {
      var ch = ligne[i], code = ligne.charCodeAt(i);
      if (code >= 0xD800 && code <= 0xDBFF && i + 1 < ligne.length) { ch += ligne[++i]; }
      var n = ch.length === 2 ? 4 : code < 0x80 ? 1 : code < 0x800 ? 2 : 3; /* un caractère incomplet compte comme le caractère de remplacement (3 octets) */
      if (oct + n > max) { out.push(cur); cur = ' '; oct = 1; }
      cur += ch; oct += n;
    }
    out.push(cur); return out.join('\r\n');
  };
  function dt(date, heure) { return date.replace(/-/g, '') + 'T' + (heure || '00:00').replace(':', '') + '00'; }
  function fin(date, heure, minutes) {
    var h = (heure || '00:00').split(':'), t = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), +h[0], +h[1]) + (+minutes || 60) * 60000, x = new Date(t);
    return x.getUTCFullYear() + deuxChiffres(x.getUTCMonth() + 1) + deuxChiffres(x.getUTCDate()) + 'T' + deuxChiffres(x.getUTCHours()) + deuxChiffres(x.getUTCMinutes()) + '00';
  }
  C.ics = function (d, opts) {
    opts = opts || {};
    var debut = opts.debut || C.dateISO(new Date()), finP = opts.fin || C.ajouterJours(debut, 120);
    var stamp = (opts.maintenant || new Date().toISOString()).replace(/[-:]/g, '').replace(/\.\d+/, '').slice(0, 15) + 'Z';
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Un chemin vers Soi//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + C.icsTexte((d.asso && d.asso.nom) || 'Yoga'), 'X-WR-TIMEZONE:Europe/Paris',
      'BEGIN:VTIMEZONE', 'TZID:Europe/Paris', 'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
      'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'END:VTIMEZONE'];
    var n = 0;
    function ev(uid, debutL, finL, titre, lieu, desc) {
      L.push('BEGIN:VEVENT', 'UID:' + uid + '@carnet-de-soi', 'DTSTAMP:' + stamp, debutL, finL, 'SUMMARY:' + C.icsTexte(titre));
      if (lieu) L.push('LOCATION:' + C.icsTexte(lieu)); if (desc) L.push('DESCRIPTION:' + C.icsTexte(desc)); L.push('END:VEVENT'); n++;
    }
    d.seances.forEach(function (s) {
      if (s.annulee || s.date < debut || s.date > finP) return;
      var c = parId(d.cours, s.coursId); if (!c) return; var l = parId(d.lieux, c.lieuId);
      ev(s.id, 'DTSTART;TZID=Europe/Paris:' + dt(s.date, s.heure || c.debut), 'DTEND;TZID=Europe/Paris:' + fin(s.date, s.heure || c.debut, c.duree), c.nom || 'Cours de yoga', l ? [l.nom, l.adresse].filter(Boolean).join(', ') : '', (s.reserves || []).length ? (s.reserves.length + ' réservation(s)') : '');
    });
    if (opts.stages !== false) d.stages.forEach(function (st) {
      if (!st.debut || (st.fin || st.debut) < debut || st.debut > finP) return;
      ev(st.id, 'DTSTART;VALUE=DATE:' + st.debut.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + C.ajouterJours(st.fin || st.debut, 1).replace(/-/g, ''), st.titre, st.lieu, st.description || '');
    });
    if (opts.individuels !== false) d.individuels.forEach(function (x) {
      if (!x.date || x.date < debut || x.date > finP) return;
      var a = parId(d.adherents, x.adherentId);
      ev(x.id, 'DTSTART;TZID=Europe/Paris:' + dt(x.date, x.heure || '09:00'), 'DTEND;TZID=Europe/Paris:' + fin(x.date, x.heure || '09:00', x.duree || 60), 'Accompagnement' + (a ? ' — ' + C.nomComplet(a) : ''), x.lieu === 'domicile' ? 'À domicile' : (x.lieu || ''), x.objectifs || '');
    });
    if (opts.formations !== false) (d.formations || []).forEach(function (f) {
      if (f.statut === 'annulee') return;
      (f.sessions || []).forEach(function (se) {
        if (!se.date || se.date < debut || se.date > finP) return;
        var t = (f.titre || 'Formation') + (f.sens === 'suivie' ? ' (formation suivie)' : ' (formation)');
        if (se.debut && se.fin) ev(f.id + '-' + se.id, 'DTSTART;TZID=Europe/Paris:' + dt(se.date, se.debut), 'DTEND;TZID=Europe/Paris:' + dt(se.date, se.fin), t, f.lieu || '', '');
        else ev(f.id + '-' + se.id, 'DTSTART;VALUE=DATE:' + se.date.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + C.ajouterJours(se.date, 1).replace(/-/g, ''), t, f.lieu || '', '');
      });
    });
    L.push('END:VCALENDAR');
    return {texte: L.map(C.icsPlier).join('\r\n') + '\r\n', evenements: n};
  };

  /* ================== Redressement d'une photo de document ================== */
  /* Homographie qui envoie les 4 points src sur les 4 points dst : [h0..h7] (h8 = 1) */
  C.homographie = function (src, dst) {
    var A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var x = src[i][0], y = src[i][1], u = dst[i][0], v = dst[i][1];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    /* Gauss avec pivot partiel */
    for (var c = 0; c < 8; c++) {
      var p = c; for (var r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      if (Math.abs(A[p][c]) < 1e-12) throw new Error('Coins mal placés : ils ne doivent pas être alignés');
      var t = A[c]; A[c] = A[p]; A[p] = t; t = b[c]; b[c] = b[p]; b[p] = t;
      for (r = c + 1; r < 8; r++) { var k = A[r][c] / A[c][c]; for (var j = c; j < 8; j++) A[r][j] -= k * A[c][j]; b[r] -= k * b[c]; }
    }
    var h = new Array(8);
    for (var i2 = 7; i2 >= 0; i2--) { var s = b[i2]; for (var j2 = i2 + 1; j2 < 8; j2++) s -= A[i2][j2] * h[j2]; h[i2] = s / A[i2][i2]; }
    return h.concat([1]);
  };
  C.appliquerH = function (h, x, y) { var w = h[6] * x + h[7] * y + h[8]; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
  /* Taille de sortie : largeur et hauteur moyennes des côtés du quadrilatère (proportions du vrai document) */
  C.tailleRedressee = function (q, maxPx) {
    var dist = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    var w = (dist(q[0], q[1]) + dist(q[3], q[2])) / 2, h = (dist(q[0], q[3]) + dist(q[1], q[2])) / 2;
    var k = Math.min(1, (maxPx || 2400) / Math.max(w, h, 1));
    return {l: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k))};
  };
  /* Le quadrilatère doit être convexe, dans le sens haut-gauche → haut-droit → bas-droit → bas-gauche */
  C.quadValide = function (q) {
    var s = 0; for (var i = 0; i < 4; i++) { var a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4]; var z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(z) < 1e-9) return false; if (!s) s = Math.sign(z); else if (Math.sign(z) !== s) return false; }
    return s > 0;
  };

  /* ================== Migration v6 ================== */
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v15) {
    C.migrer = function (d) { var r = migrerBase.apply(this, arguments); var x = r || d; if (x && typeof x === 'object') { x.reglages = x.reglages || {}; (x.adherents || []).forEach(function (a) { a.documents = a.documents || []; }); C.appliquerReglages(x); } return r; };
    C.migrer.__v15 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
