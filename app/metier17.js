/*
 * Un chemin vers Soi — règles de la version 1.7 : calendrier unique (sans interface, testées sous Node)
 * ------------------------------------------------------------------
 * Tous les rendez-vous réunis (cours, accompagnements, stages, formations), chevauchements avec temps
 * de trajet, déplacement d'un rendez-vous et message prêt, créneaux libres (disponibilités),
 * formations données et suivies (participants, présences, heures, attestations),
 * et préparation de la liaison avec Google Agenda ou Outlook (ce qui est envoyé, différences, format).
 */
(function (racine) {
  'use strict';
  var C = racine.CDS; if (!C) return;
  var parId = C.parId;
  var MAX_JOURS = 400;
  var HEURES_JOURNEE = 7;   // une journée de stage ou de formation sans horaires compte 7 h

  /* ================== Petits outils d'heures ================== */
  /* 'HH:MM' → minutes depuis minuit (null si impossible) */
  C.hm = function (t) {
    var m = /^(\d{1,2})[:hH](\d{2})?$/.exec(String(t == null ? '' : t).trim());
    if (!m) return null;
    var h = +m[1], mi = +(m[2] || 0);
    if (h > 24 || mi > 59 || (h === 24 && mi > 0)) return null;
    return h * 60 + mi;
  };
  function deux(n) { return (n < 10 ? '0' : '') + n; }
  /* minutes → 'HH:MM' (borné à la journée) */
  C.mh = function (m) { m = Math.max(0, Math.min(1440, Math.round(+m || 0))); return deux(Math.floor(m / 60)) + ':' + deux(m % 60); };
  /* minutes → '9h', '9h30' */
  C.heureFR = function (m) { m = Math.max(0, Math.min(1440, Math.round(+m || 0))); var h = Math.floor(m / 60), mi = m % 60; return h + 'h' + (mi ? deux(mi) : ''); };
  function dateOK(iso) { return typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso) && C.dateISO(iso + 'T12:00:00') === iso; }
  C.dateValide = dateOK;
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  C.MOIS = MOIS;
  /* 'mardi 15 décembre' */
  C.jourLong = function (iso) { if (!dateOK(iso)) return ''; return C.JOURS[C.jourSemaine(iso)] + ' ' + (+iso.slice(8, 10) === 1 ? '1er' : +iso.slice(8, 10)) + ' ' + MOIS[+iso.slice(5, 7) - 1]; };
  function nomCourt(a) { if (!a) return ''; return ((a.prenom || '') + (a.nom ? ' ' + a.nom.charAt(0) + '.' : '')).trim() || 'Sans nom'; }
  C.nomCourt = nomCourt;

  /* ================== Réglages ajoutés ================== */
  C.ELEMENTS_AGENDA = {cours: 'Cours collectifs', individuels: 'Accompagnements', stages: 'Stages et ateliers', formations: 'Formations que je donne', formationsSuivies: 'Formations que je suis'};
  if (C.REGLAGES_DEFAUT && !C.REGLAGES_DEFAUT.calendrier) {
    C.REGLAGES_DEFAUT.calendrier = {vue: 'semaine', heureDebut: 7, heureFin: 21, weekend: true, vitesse: 50, margeLieux: 15, dureeCreneau: 60,
      couleurCours: '#4A7C6F', couleurIndividuel: '#B5654A', couleurStage: '#6E5E9A', couleurFormation: '#3F7CA6', couleurSuivie: '#8A7A2E'};
    C.REGLAGES_DEFAUT.agenda = {fournisseur: 'aucun', elements: Object.keys(C.ELEMENTS_AGENDA), noms: false, auto: true, lireOccupe: true, jours: 120};
    C.CHOIX_REGLAGES['calendrier.vue'] = {jour: 'Jour', semaine: 'Semaine', mois: 'Mois'};
    C.CHOIX_REGLAGES['agenda.fournisseur'] = {aucun: 'Aucun (pas de liaison)', google: 'Google Agenda', outlook: 'Outlook (Microsoft)'};
    C.BORNES_REGLAGES['calendrier.heureDebut'] = [0, 12, 1];
    C.BORNES_REGLAGES['calendrier.heureFin'] = [13, 24, 1];
    C.BORNES_REGLAGES['calendrier.vitesse'] = [20, 110, 1];
    C.BORNES_REGLAGES['calendrier.margeLieux'] = [0, 120, 5];
    C.BORNES_REGLAGES['calendrier.dureeCreneau'] = [15, 240, 15];
    C.BORNES_REGLAGES['agenda.jours'] = [14, 365, 1];
    var verif = C.verifierReglage;
    C.verifierReglage = function (chemin, v) {
      if (chemin === 'agenda.elements') {
        if (!Array.isArray(v)) throw new Error('Liste attendue');
        return v.filter(function (x, i) { return Object.prototype.hasOwnProperty.call(C.ELEMENTS_AGENDA, x) && v.indexOf(x) === i; });
      }
      var r = verif(chemin, v);
      if (/^calendrier\.couleur/.test(chemin) && !/^#[0-9a-f]{6}$/i.test(r)) throw new Error('Couleur au format #RRVVBB attendue');
      return r;
    };
  }

  /* ================== Types et couleurs ================== */
  C.TYPES_AGENDA = {
    cours: {nom: 'Cours collectif', reglage: 'couleurCours'},
    individuel: {nom: 'Accompagnement', reglage: 'couleurIndividuel'},
    stage: {nom: 'Stage ou atelier', reglage: 'couleurStage'},
    formation: {nom: 'Formation que je donne', reglage: 'couleurFormation'},
    formationSuivie: {nom: 'Formation que je suis', reglage: 'couleurSuivie'},
    occupe: {nom: 'Occupé (agenda personnel)', reglage: ''}
  };
  C.couleurType = function (d, type) {
    var t = C.TYPES_AGENDA[type]; if (!t || !t.reglage) return '#9AA0A6';
    var R = C.reglages ? C.reglages(d).calendrier : null;
    return (R && R[t.reglage]) || '#9AA0A6';
  };
  function reglCal(d) { return C.reglages ? C.reglages(d).calendrier : {vitesse: 50, margeLieux: 15, dureeCreneau: 60}; }

  /* ================== Temps de trajet ================== */
  /* Accompagnement à domicile : km aller-retour → minutes pour un aller, arrondies aux 5 minutes supérieures */
  C.minutesTrajet = function (km, vitesse) {
    var k = C.nombre(km, 2000); if (!k) return 0;
    var v = +vitesse > 0 ? +vitesse : 50;
    return Math.ceil((k / 2) / v * 60 / 5 - 1e-9) * 5;
  };

  /* ================== Tous les rendez-vous ================== */
  function lieuCours(d, c) { var l = parId(d.lieux, c.lieuId); return l ? l.nom : ''; }
  function personnesCours(d, c, s) {
    var ids = [];
    (s && s.reserves || []).forEach(function (x) { if (ids.indexOf(x) < 0) ids.push(x); });
    d.adherents.forEach(function (a) { if (a.statut !== 'ancien' && a.lieuHabituel && a.lieuHabituel === c.lieuId && ids.indexOf(a.id) < 0) ids.push(a.id); });
    return ids;
  }
  /* Liste unique des rendez-vous entre deux dates incluses, triés. Chaque élément :
     {cle, type, titre, date, debut, fin (minutes), journee, lieu, lieuCle, annule, trajetAvant, trajetApres, ref, personnes} */
  C.evenements = function (d, du, au) {
    var out = [];
    if (!dateOK(du) || !dateOK(au) || au < du || C.ecartJours(du, au) > MAX_JOURS) return out;
    var R = reglCal(d);
    /* Cours collectifs : séances existantes (éventuellement déplacées) */
    var pris = {};
    d.seances.forEach(function (s) {
      var c = parId(d.cours, s.coursId); if (!c) return;
      var orig = s.dateOrigine || s.date;
      pris[c.id + '|' + orig] = true;
      if (s.date < du || s.date > au) return;
      var deb = C.hm(s.heure || c.debut); if (deb == null) deb = 18 * 60;
      out.push({cle: 'cours:' + c.id + ':' + orig, type: 'cours', titre: c.nom || 'Cours de yoga', date: s.date, debut: deb, fin: Math.min(1440, deb + (+c.duree || 60)), journee: false,
        lieu: lieuCours(d, c), lieuCle: 'l:' + (c.lieuId || ''), annule: !!s.annulee, deplace: !!s.dateOrigine && s.dateOrigine !== s.date, trajetAvant: 0, trajetApres: 0,
        ref: {type: 'cours', id: c.id, date: orig, seanceId: s.id}, personnes: personnesCours(d, c, s)});
    });
    /* … et séances à venir pas encore créées */
    for (var j = du; j <= au; j = C.ajouterJours(j, 1)) {
      var js = C.jourSemaine(j);
      d.cours.forEach(function (c) {
        if (c.actif === false || +c.jour !== js || pris[c.id + '|' + j]) return;
        if (c.debutPeriode && j < c.debutPeriode) return;
        if (c.finPeriode && j > c.finPeriode) return;
        if (c.pauseVacances && C.enVacances(d, j)) return;
        var deb = C.hm(c.debut); if (deb == null) deb = 18 * 60;
        out.push({cle: 'cours:' + c.id + ':' + j, type: 'cours', titre: c.nom || 'Cours de yoga', date: j, debut: deb, fin: Math.min(1440, deb + (+c.duree || 60)), journee: false,
          lieu: lieuCours(d, c), lieuCle: 'l:' + (c.lieuId || ''), annule: false, deplace: false, trajetAvant: 0, trajetApres: 0, ref: {type: 'cours', id: c.id, date: j, seanceId: ''}, personnes: personnesCours(d, c, null)});
      });
    }
    /* Accompagnements */
    d.individuels.forEach(function (x) {
      if (!x.date || x.date < du || x.date > au) return;
      var a = parId(d.adherents, x.adherentId);
      var deb = C.hm(x.heure); if (deb == null) deb = 10 * 60;
      var duree = C.nombre(x.duree, 600) || 60;
      var t = x.lieu === 'domicile' ? C.minutesTrajet(x.km, R.vitesse) : 0;
      out.push({cle: 'ind:' + x.id, type: 'individuel', titre: 'Accompagnement' + (a ? ' — ' + nomCourt(a) : ''), date: x.date, debut: deb, fin: Math.min(1440, deb + duree), journee: false,
        lieu: {domicile: 'À domicile', visio: 'En visio', salle: 'En salle'}[x.lieu] || '', lieuCle: x.lieu === 'domicile' ? 'dom:' + x.id : x.lieu === 'visio' ? '' : 'salle', annule: !!x.annule, deplace: false,
        trajetAvant: t, trajetApres: t, ref: {type: 'individuel', id: x.id}, personnes: x.adherentId ? [x.adherentId] : []});
    });
    /* Stages et ateliers : un élément par jour */
    d.stages.forEach(function (st) {
      if (!dateOK(st.debut)) return;
      var fin = dateOK(st.fin) && st.fin >= st.debut ? st.fin : st.debut;
      if (fin < du || st.debut > au || C.ecartJours(st.debut, fin) > 60) return;
      var hd = C.hm(st.heureDebut), hf = C.hm(st.heureFin), avecH = hd != null && hf != null && hf > hd;
      var gens = (st.inscrits || []).filter(function (i) { return !i.attente && i.adherentId; }).map(function (i) { return i.adherentId; });
      for (var k = st.debut; k <= fin; k = C.ajouterJours(k, 1)) {
        if (k < du || k > au) continue;
        out.push({cle: 'stage:' + st.id + ':' + k, type: 'stage', titre: st.titre || 'Stage', date: k, debut: avecH ? hd : 0, fin: avecH ? hf : 1440, journee: !avecH,
          lieu: st.lieu || '', lieuCle: st.lieu ? 'st:' + st.lieu.toLowerCase() : '', annule: !!st.annule, deplace: false, trajetAvant: 0, trajetApres: 0, ref: {type: 'stage', id: st.id, date: k}, personnes: gens});
      }
    });
    /* Formations données et suivies : un élément par session */
    (d.formations || []).forEach(function (f) {
      (f.sessions || []).forEach(function (se) {
        if (!dateOK(se.date) || se.date < du || se.date > au) return;
        var hd = C.hm(se.debut), hf = C.hm(se.fin), avecH = hd != null && hf != null && hf > hd;
        var suivie = f.sens === 'suivie';
        out.push({cle: 'form:' + f.id + ':' + se.id, type: suivie ? 'formationSuivie' : 'formation', titre: f.titre || 'Formation', date: se.date, debut: avecH ? hd : 0, fin: avecH ? hf : 1440, journee: !avecH,
          lieu: f.lieu || '', lieuCle: f.lieu ? 'f:' + f.lieu.toLowerCase() : '', annule: f.statut === 'annulee', deplace: false, trajetAvant: 0, trajetApres: 0, ref: {type: 'formation', id: f.id, sid: se.id},
          personnes: suivie ? [] : (f.participants || []).filter(function (p) { return p.adherentId; }).map(function (p) { return p.adherentId; })});
      });
    });
    out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (b.journee - a.journee) || (a.debut - b.debut) || (a.cle < b.cle ? -1 : 1); });
    return out;
  };
  C.evenement = function (d, cle) {
    var p = String(cle || '').split(':'), date = null;
    if (p[0] === 'cours' || p[0] === 'stage') date = p[2];
    if (p[0] === 'ind') { var x = parId(d.individuels, p[1]); date = x && x.date; }
    if (p[0] === 'form') { var f = parId(d.formations || [], p[1]); var se = f && parId(f.sessions || [], p[2]); date = se && se.date; }
    if (p[0] === 'cours') { var s = null; d.seances.forEach(function (z) { if (z.coursId === p[1] && (z.dateOrigine || z.date) === p[2]) s = z; }); if (s) date = s.date; }
    if (!dateOK(date)) return null;
    var l = C.evenements(d, date, date); for (var i = 0; i < l.length; i++) if (l[i].cle === cle) return l[i];
    return null;
  };

  /* Les séances déplacées restent liées à leur date d'origine (pas de doublon à la création des séances) */
  /* (C.seanceDu, dans metier.js, reconnaît aussi la date d'origine d'une séance déplacée) */

  /* ================== Occupé dans l'agenda personnel (Google / Outlook) ================== */
  /* Morceaux du jour : [{debut, fin}] en minutes, depuis d.agendaSync.occupes = [{debut:'AAAA-MM-JJTHH:MM', fin}] (heure de Paris) */
  C.occupesDuJour = function (d, date) {
    var out = [], L = (d.agendaSync && d.agendaSync.occupes) || [];
    L.forEach(function (o) {
      if (!o || typeof o.debut !== 'string' || typeof o.fin !== 'string') return;
      var dd = o.debut.slice(0, 10), df = o.fin.slice(0, 10);
      if (!dateOK(dd) || !dateOK(df) || df < date || dd > date) return;
      var a = dd < date ? 0 : C.hm(o.debut.slice(11, 16)), b = df > date ? 1440 : C.hm(o.fin.slice(11, 16));
      if (a == null || b == null || b <= a) return;
      out.push({debut: a, fin: b});
    });
    return out;
  };

  /* ================== Chevauchements ================== */
  /* Écart minimal entre A (qui finit) et B (qui commence) : trajets des accompagnements, ou marge si les lieux diffèrent */
  function ecartRequis(A, B, marge) {
    var e = Math.max(A.trajetApres || 0, B.trajetAvant || 0);
    if (A.lieuCle && B.lieuCle && A.lieuCle !== B.lieuCle) e = Math.max(e, marge);
    return e;
  }
  /* Renvoie [{a, b, date, genre: 'chevauchement'|'trajet'|'occupe', manque}] */
  C.chevauchements = function (d, evts, opts) {
    opts = opts || {};
    var marge = opts.marge != null ? +opts.marge : (+reglCal(d).margeLieux || 0);
    var parJour = {}, out = [];
    evts.forEach(function (e) { if (!e.annule) (parJour[e.date] = parJour[e.date] || []).push(e); });
    Object.keys(parJour).sort().forEach(function (date) {
      var L = parJour[date];
      L.forEach(function (A0, i) { L.slice(i + 1).forEach(function (B0) {
        var A = A0, B = B0;
        if (A.debut > B.debut || (A.debut === B.debut && A.fin > B.fin)) { var t = A; A = B; B = t; }
        if (B.debut < A.fin) out.push({a: A.cle, b: B.cle, date: date, genre: 'chevauchement', manque: Math.min(A.fin, B.fin) - B.debut});
        else if (!A.journee && !B.journee) {
          var req = ecartRequis(A, B, marge), ecart = B.debut - A.fin;
          if (ecart < req) out.push({a: A.cle, b: B.cle, date: date, genre: 'trajet', manque: req - ecart});
        }
      }); });
      if (opts.occupes !== false) C.occupesDuJour(d, date).forEach(function (o) {
        L.forEach(function (e) {
          var a = e.debut - (e.trajetAvant || 0), b = e.fin + (e.trajetApres || 0);
          if (o.debut < b && a < o.fin) out.push({a: e.cle, b: 'occupe', date: date, genre: 'occupe', manque: Math.min(b, o.fin) - Math.max(a, o.debut)});
        });
      });
    });
    return out;
  };
  /* Conflits d'un rendez-vous projeté {date, debut, fin, lieuCle, trajetAvant, trajetApres, cle?} avec ce qui existe déjà */
  C.conflitsPour = function (d, cand) {
    if (!cand || !dateOK(cand.date)) return [];
    var e = Object.assign({cle: '__nouveau', type: 'nouveau', annule: false, journee: false, trajetAvant: 0, trajetApres: 0, lieuCle: ''}, cand);
    if (!e.cle) e.cle = '__nouveau';
    var L = C.evenements(d, e.date, e.date).filter(function (x) { return x.cle !== e.cle; });
    L.push(e);
    return C.chevauchements(d, L).filter(function (c) { return c.a === e.cle || c.b === e.cle; });
  };
  /* Phrase claire pour un conflit */
  C.texteConflit = function (d, c, evts) {
    var parCle = {}; (evts || C.evenements(d, c.date, c.date)).forEach(function (e) { parCle[e.cle] = e; });
    var nom = function (k) { if (k === 'occupe') return 'un rendez-vous de votre agenda personnel'; if (k === '__nouveau') return 'ce nouveau rendez-vous'; var e = parCle[k]; return e ? '« ' + e.titre + ' » (' + C.heureFR(e.debut) + ')' : 'un rendez-vous'; };
    if (c.genre === 'trajet') return 'Pas assez de temps pour la route entre ' + nom(c.a) + ' et ' + nom(c.b) + ' : il manque ' + c.manque + ' min.';
    if (c.genre === 'occupe') return nom(c.a) + ' tombe pendant un moment marqué occupé dans votre agenda personnel.';
    return nom(c.a) + ' et ' + nom(c.b) + ' se chevauchent (' + c.manque + ' min).';
  };

  /* ================== Disponibilités pour les cours particuliers ================== */
  /* d.disponibilites = [{id, jour 1-7, debut 'HH:MM', fin 'HH:MM'}] */
  C.ajouterDisponibilite = function (d, x) {
    x = x || {};
    var j = +x.jour, a = C.hm(x.debut), b = C.hm(x.fin);
    if (!(j >= 1 && j <= 7 && Math.floor(j) === j)) throw new Error('Choisissez un jour de la semaine');
    if (a == null || b == null) throw new Error('Heures au format 9:00 attendues');
    if (b <= a) throw new Error('L’heure de fin doit être après l’heure de début');
    if (b - a < 15) throw new Error('Un créneau dure au moins 15 minutes');
    d.disponibilites = d.disponibilites || [];
    var chev = d.disponibilites.filter(function (z) { return +z.jour === j && C.hm(z.debut) < b && a < C.hm(z.fin); });
    if (chev.length) throw new Error('Ce créneau recouvre un créneau déjà noté le ' + C.JOURS[j]);
    var o = {id: C.id('dsp'), jour: j, debut: C.mh(a), fin: C.mh(b)};
    d.disponibilites.push(o);
    d.disponibilites.sort(function (p, q) { return (p.jour - q.jour) || (C.hm(p.debut) - C.hm(q.debut)); });
    return o;
  };
  /* Retire des intervalles occupés d'un intervalle libre */
  C.soustraireIntervalles = soustraire;
  function soustraire(libres, occ) {
    var res = libres;
    occ.forEach(function (o) {
      var n = [];
      res.forEach(function (l) {
        /* ce qui reste avant et après le moment occupé (les morceaux vides disparaissent) */
        [{debut: l.debut, fin: Math.min(o.debut, l.fin)}, {debut: Math.max(o.fin, l.debut), fin: l.fin}].forEach(function (p) { if (p.fin > p.debut) n.push(p); });
      });
      res = n;
    });
    return res;
  }
  /* Créneaux vraiment libres, date par date : [{date, debut, fin}] (minutes). opts : duree (min), maintenant ('AAAA-MM-JJTHH:MM') */
  C.creneauxLibres = function (d, du, au, opts) {
    opts = opts || {};
    var out = [];
    if (!dateOK(du) || !dateOK(au) || au < du || C.ecartJours(du, au) > 92) return out;
    var duree = C.nombre(opts.duree, 600) || +reglCal(d).dureeCreneau || 60;
    var marge = +reglCal(d).margeLieux || 0;
    var evts = C.evenements(d, du, au).filter(function (e) { return !e.annule; });
    for (var j = du; j <= au; j = C.ajouterJours(j, 1)) {
      var js = C.jourSemaine(j);
      var libres = (d.disponibilites || []).filter(function (z) { return +z.jour === js; }).map(function (z) { return {debut: C.hm(z.debut), fin: C.hm(z.fin)}; }).filter(function (z) { return z.debut != null && z.fin != null; });
      if (!libres.length) continue;
      var occ = evts.filter(function (e) { return e.date === j; }).map(function (e) {
        if (e.journee) return {debut: 0, fin: 1440};
        var avant = Math.max(e.trajetAvant || 0, e.lieuCle ? marge : 0), apres = Math.max(e.trajetApres || 0, e.lieuCle ? marge : 0);
        return {debut: e.debut - avant, fin: e.fin + apres};
      });
      if (opts.occupes !== false) occ = occ.concat(C.occupesDuJour(d, j));
      if (opts.maintenant && opts.maintenant.slice(0, 10) === j) { var m = C.hm(opts.maintenant.slice(11, 16)); if (m != null) occ.push({debut: 0, fin: m}); }
      if (opts.maintenant && opts.maintenant.slice(0, 10) > j) continue;
      soustraire(libres, occ).forEach(function (l) { if (l.fin - l.debut >= duree) out.push({date: j, debut: l.debut, fin: l.fin}); });
    }
    return out;
  };
  /* Message prêt à copier (pour un adhérent) */
  C.texteDisponibilites = function (d, creneaux, opts) {
    opts = opts || {};
    var L = [opts.bonjour || 'Bonjour,', '', 'Voici mes prochaines disponibilités pour un cours particulier' + (opts.duree ? ' (' + opts.duree + ' min)' : '') + ' :'];
    var parJour = {};
    creneaux.forEach(function (c) { (parJour[c.date] = parJour[c.date] || []).push(C.heureFR(c.debut) + ' – ' + C.heureFR(c.fin)); });
    var jours = Object.keys(parJour).sort();
    if (!jours.length) L.push('— aucun créneau libre sur cette période, n’hésitez pas à me proposer un moment.');
    jours.forEach(function (j) { L.push('• ' + C.jourLong(j).replace(/^./, function (x) { return x.toUpperCase(); }) + ' : ' + parJour[j].join(', ')); });
    L.push('', 'Dites-moi ce qui vous convient, je vous le réserve.', '', [(d.asso && d.asso.responsable) || '', (d.asso && d.asso.nom) || ''].filter(Boolean).join(' — '));
    if (d.asso && d.asso.tel) L.push(d.asso.tel);
    return L.join('\n');
  };
  /* Texte pour le site : les créneaux habituels de la semaine, sans aucun nom */
  C.texteDisposSemaine = function (d) {
    var parJour = {};
    (d.disponibilites || []).forEach(function (z) { var a = C.hm(z.debut), b = C.hm(z.fin); if (a == null || b == null) return; (parJour[z.jour] = parJour[z.jour] || []).push(C.heureFR(a) + ' – ' + C.heureFR(b)); });
    var L = ['Cours particuliers et accompagnements — créneaux habituels :'];
    for (var j = 1; j <= 7; j++) if (parJour[j]) L.push('• ' + C.JOURS[j].replace(/^./, function (x) { return x.toUpperCase(); }) + ' : ' + parJour[j].join(', '));
    if (L.length === 1) L.push('• sur rendez-vous');
    L.push('Sur rendez-vous' + (d.asso && d.asso.tel ? ' au ' + d.asso.tel : '') + '.');
    return L.join('\n');
  };

  /* ================== Déplacer un rendez-vous ================== */
  /* nouvelle date et heure ('HH:MM', facultative : garde l'heure). Renvoie {cle, titre, avant, apres, personnes, conflits} */
  C.deplacer = function (d, cle, date, heure) {
    if (!dateOK(date)) throw new Error('Date impossible');
    var ev = C.evenement(d, cle); if (!ev) throw new Error('Rendez-vous introuvable');
    if (ev.annule) throw new Error('Ce rendez-vous est annulé : rétablissez-le avant de le déplacer');
    var h = heure == null || heure === '' ? ev.debut : C.hm(heure);
    if (h == null) throw new Error('Heure impossible');
    var duree = ev.fin - ev.debut;
    if (!ev.journee && h + duree > 1440) throw new Error('Le rendez-vous finirait après minuit');
    var avant = {date: ev.date, debut: ev.debut, journee: ev.journee};
    var p = cle.split(':');
    if (ev.type === 'cours') {
      var c = parId(d.cours, p[1]), orig = p[2];
      var s = null; d.seances.forEach(function (z) { if (z.coursId === c.id && (z.dateOrigine || z.date) === orig) s = z; });
      var autre = d.seances.filter(function (z) { return z !== s && z.coursId === c.id && (z.date === date || z.dateOrigine === date); })[0];
      if (autre || (date !== orig && C.evenements(d, date, date).some(function (e) { return e.ref.type === 'cours' && e.ref.id === c.id && e.cle !== cle; }))) throw new Error('Ce cours a déjà une séance ce jour-là');
      if (!s) { s = {id: C.id('s'), coursId: c.id, date: orig, annulee: false, motif: '', presents: [], essais: [], note: '', reserves: [], attente: [], desistements: []}; d.seances.push(s); }
      s.date = date;
      if (date !== orig) s.dateOrigine = orig; else delete s.dateOrigine;
      if (h !== C.hm(c.debut)) s.heure = C.mh(h); else delete s.heure;
    } else if (ev.type === 'individuel') {
      var x = parId(d.individuels, p[1]); x.date = date; x.heure = C.mh(h);
    } else if (ev.type === 'stage') {
      var st = parId(d.stages, p[1]), decal = C.ecartJours(p[2], date);
      st.debut = C.ajouterJours(st.debut, decal); if (dateOK(st.fin)) st.fin = C.ajouterJours(st.fin, decal);
      if (!ev.journee && heure) { var dh = C.hm(st.heureFin) - C.hm(st.heureDebut); st.heureDebut = C.mh(h); st.heureFin = C.mh(Math.min(1440, h + dh)); }
      cle = 'stage:' + st.id + ':' + date;
    } else if (ev.type === 'formation' || ev.type === 'formationSuivie') {
      var f = parId(d.formations, p[1]), se = parId(f.sessions, p[2]);
      se.date = date;
      if (!ev.journee) { se.debut = C.mh(h); se.fin = C.mh(h + duree); }
    }
    var apres = C.evenement(d, cle) || {date: date, debut: h};
    return {cle: cle, type: ev.type, titre: ev.titre, lieu: ev.lieu, avant: avant, apres: {date: apres.date, debut: apres.debut, journee: ev.journee}, personnes: ev.personnes.slice(), conflits: C.conflitsPour(d, apres)};
  };
  /* Message prêt pour prévenir les personnes concernées */
  C.messageDeplacement = function (d, r) {
    var gens = (r.personnes || []).map(function (id) { return parId(d.adherents, id); }).filter(Boolean);
    var quand = function (x) { return C.jourLong(x.date) + (x.journee ? '' : ' à ' + C.heureFR(x.debut)); };
    var titre = r.type === 'individuel' ? 'notre séance' : r.type === 'cours' ? 'le cours « ' + r.titre + ' »' : r.type === 'stage' ? 'le stage « ' + r.titre + ' »' : 'la formation « ' + r.titre + ' »';
    var bonjour = gens.length === 1 && gens[0].prenom ? 'Bonjour ' + gens[0].prenom + ',' : gens.length === 1 ? 'Bonjour,' : 'Bonjour à toutes et à tous,';
    var lignes = [bonjour, '', 'Petit changement : ' + titre + ' du ' + quand(r.avant) + ' passe au ' + quand(r.apres) + '.'];
    if (r.lieu) lignes.push('Le lieu ne change pas : ' + r.lieu + '.');
    lignes.push('Merci de me dire si ce nouveau moment vous convient.', '', [(d.asso && d.asso.responsable) || '', (d.asso && d.asso.nom) || ''].filter(Boolean).join(' — '));
    var texte = lignes.join('\n');
    return {texte: texte, destinataires: gens.map(function (a) { return {id: a.id, nom: C.nomComplet(a), mail: a.mail || '', tel: a.tel || ''}; })};
  };

  /* ================== Formations ================== */
  C.SENS_FORMATION = {donnee: 'Que je donne', suivie: 'Que je suis'};
  C.STATUTS_FORMATION = {prevue: 'Prévue', faite: 'Faite', annulee: 'Annulée'};
  C.FINANCEMENTS = {perso: 'Sur mes fonds', asso: 'Par l’association', opco: 'OPCO / fonds de formation', cpf: 'CPF', autre: 'Autre'};
  function verifierSession(se) {
    if (!dateOK(se.date)) throw new Error('Date de session impossible');
    var a = se.debut ? C.hm(se.debut) : null, b = se.fin ? C.hm(se.fin) : null;
    if ((se.debut && a == null) || (se.fin && b == null)) throw new Error('Heures au format 9:00 attendues');
    if ((a == null) !== (b == null)) throw new Error('Donnez l’heure de début et l’heure de fin (ou aucune pour une journée entière)');
    if (a != null && b <= a) throw new Error('L’heure de fin doit être après l’heure de début');
    var pause = se.pause === '' || se.pause == null ? 0 : C.nombre(se.pause, 600);
    if (pause == null) throw new Error('Pause impossible');
    if (a != null && pause >= b - a) throw new Error('La pause est plus longue que la session');
    return {id: se.id || C.id('ses'), date: se.date, debut: a == null ? '' : C.mh(a), fin: b == null ? '' : C.mh(b), pause: pause};
  }
  C.verifierSession = verifierSession;
  /* Heures d'une session (journée sans horaires = 7 h), au quart d'heure */
  C.heuresSession = function (se) {
    var a = C.hm(se.debut), b = C.hm(se.fin);
    if (a == null || b == null || b <= a) return HEURES_JOURNEE;
    return Math.round(Math.max(0, b - a - (+se.pause || 0)) / 15) / 4;
  };
  C.heuresFormation = function (f) {
    if (f.sens === 'suivie' && f.heuresDeclarees !== '' && f.heuresDeclarees != null && isFinite(+f.heuresDeclarees) && +f.heuresDeclarees >= 0) return +f.heuresDeclarees;
    return (f.sessions || []).reduce(function (m, se) { return m + C.heuresSession(se); }, 0);
  };
  C.creerFormation = function (d, x) {
    x = x || {};
    var titre = String(x.titre || '').trim();
    if (!titre) throw new Error('Donnez un titre à la formation');
    var sens = C.SENS_FORMATION[x.sens] ? x.sens : 'donnee';
    var sessions = (x.sessions || []).map(verifierSession);
    if (!sessions.length) throw new Error('Ajoutez au moins une date');
    var places = x.places === '' || x.places == null ? 0 : C.nombre(x.places, 500);
    if (places == null) throw new Error('Nombre de places entre 0 et 500');
    var prix = x.prix === '' || x.prix == null ? 0 : C.montant(x.prix), cout = x.cout === '' || x.cout == null ? 0 : C.montant(x.cout);
    if (prix == null || cout == null) throw new Error('Montant impossible (0 à 100 000 €)');
    var hd = x.heuresDeclarees === '' || x.heuresDeclarees == null ? '' : C.nombre(x.heuresDeclarees, 2000);
    if (hd == null) throw new Error('Nombre d’heures impossible');
    sessions.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (C.hm(a.debut) || 0) - (C.hm(b.debut) || 0); });
    var f = {id: x.id || C.id('fo'), sens: sens, titre: titre.slice(0, 200), organisme: String(x.organisme || '').slice(0, 200), formateur: String(x.formateur || '').slice(0, 200), lieu: String(x.lieu || '').slice(0, 200),
      sessions: sessions, places: places, prix: prix, cout: cout, financement: C.FINANCEMENTS[x.financement] ? x.financement : 'perso', heuresDeclarees: hd,
      programme: String(x.programme || '').slice(0, 20000), objectifs: String(x.objectifs || '').slice(0, 5000), prerequis: String(x.prerequis || '').slice(0, 2000),
      statut: C.STATUTS_FORMATION[x.statut] ? x.statut : 'prevue', participants: x.participants || [], certificatId: x.certificatId || '', notes: String(x.notes || '').slice(0, 5000)};
    if (f.places && f.participants.length > f.places) throw new Error('Il y a déjà ' + f.participants.length + ' participants : gardez au moins ' + f.participants.length + ' places');
    d.formations = d.formations || [];
    var ex = parId(d.formations, f.id);
    if (ex) {
      var ids = f.sessions.map(function (s) { return s.id; });
      f.participants.forEach(function (p) { Object.keys(p.presences || {}).forEach(function (sid) { if (ids.indexOf(sid) < 0) delete p.presences[sid]; }); });
      Object.assign(ex, f); return ex;
    }
    d.formations.push(f); return f;
  };
  C.inscrireFormation = function (d, f, personne) {
    personne = personne || {};
    if (f.sens === 'suivie') throw new Error('On n’inscrit des participants qu’aux formations que vous donnez');
    var a = personne.adherentId ? parId(d.adherents, personne.adherentId) : null;
    var nom = a ? C.nomComplet(a) : String(personne.nom || '').trim();
    if (!nom) throw new Error('Choisissez un adhérent ou écrivez un nom');
    if (personne.mail && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(String(personne.mail).trim())) throw new Error('Adresse e-mail impossible');
    if (a && f.participants.some(function (p) { return p.adherentId === a.id; })) throw new Error(nom + ' est déjà inscrit(e)');
    if (!a && f.participants.some(function (p) { return !p.adherentId && p.nom.toLowerCase() === nom.toLowerCase(); })) throw new Error(nom + ' est déjà inscrit(e)');
    if (f.places && f.participants.length >= f.places) throw new Error('Formation complète (' + f.places + ' places)');
    var p = {id: C.id('fp'), adherentId: a ? a.id : '', nom: a ? '' : nom.slice(0, 120), mail: a ? '' : String(personne.mail || '').trim(), tel: a ? '' : String(personne.tel || '').slice(0, 30), structure: String(personne.structure || '').slice(0, 120), paye: false, paiementId: '', presences: {}};
    f.participants.push(p); return p;
  };
  C.nomParticipant = function (d, p) { if (!p) return ''; var a = p.adherentId ? parId(d.adherents, p.adherentId) : null; return a ? C.nomComplet(a) : (p.nom || 'Sans nom'); };
  C.pointerFormation = function (f, pid, sid, present) {
    var p = parId(f.participants, pid), se = parId(f.sessions, sid);
    if (!p || !se) return null;
    p.presences = p.presences || {};
    if (present) p.presences[sid] = true; else delete p.presences[sid];
    return p;
  };
  C.heuresParticipant = function (f, p) {
    return (f.sessions || []).reduce(function (m, se) { return m + (p.presences && p.presences[se.id] ? C.heuresSession(se) : 0); }, 0);
  };
  C.budgetFormation = function (d, f) {
    var n = (f.participants || []).length, prix = +f.prix || 0;
    var encaisse = 0; d.paiements.forEach(function (p) { if (p.formationId === f.id) encaisse += +p.montant || 0; });
    return {participants: n, placesRestantes: f.places ? Math.max(0, f.places - n) : null, recettesPrevues: C.arrondi(n * prix), encaisse: C.arrondi(encaisse), reste: C.arrondi(n * prix - encaisse), heures: C.heuresFormation(f)};
  };
  /* Encaisser la participation d'un participant (crée le paiement, lié à la formation) */
  C.payerFormation = function (d, f, pid, mode, date, ref) {
    var p = parId(f.participants, pid); if (!p || p.paye) return p;
    if (!(+f.prix > 0)) { p.paye = true; return p; }
    if (!C.MODES[mode]) throw new Error('Mode de paiement à choisir');
    var pa = C.ajouterPaiement(d, {date: date || C.dateISO(new Date()), montant: f.prix, mode: mode, objet: 'autre', adherentId: p.adherentId || '', libelle: 'Formation « ' + f.titre + ' » — ' + C.nomParticipant(d, p), ref: ref});
    pa.formationId = f.id; p.paye = true; p.paiementId = pa.id;
    return p;
  };
  function periode(f) {
    var ds = (f.sessions || []).map(function (s) { return s.date; }).filter(dateOK).sort();
    return {du: ds[0] || '', au: ds[ds.length - 1] || ''};
  }
  C.periodeFormation = periode;
  /* Contenu d'une attestation de fin de formation */
  C.attestation = function (d, f, p) {
    var per = periode(f), prev = C.heuresFormation(f), suivi = C.heuresParticipant(f, p);
    var nom = C.nomParticipant(d, p), resp = (d.asso && d.asso.responsable) || '', asso = (d.asso && d.asso.nom) || '';
    var dates = per.du === per.au ? 'le ' + C.dateFR(per.du) : 'du ' + C.dateFR(per.du) + ' au ' + C.dateFR(per.au);
    var hf = function (h) { return String(h).replace('.', ',') + ' h'; };
    return {stagiaire: nom, titre: f.titre, organisme: asso, formateur: f.formateur || resp, lieu: f.lieu || '', du: per.du, au: per.au, heuresPrevues: prev, heuresSuivies: suivi,
      assiduite: prev ? Math.round(suivi / prev * 100) : 0, objectifs: f.objectifs || '',
      texte: 'Je soussignée, ' + (resp || '…') + ', pour ' + (asso || 'l’association') + ', atteste que ' + nom + ' a suivi la formation « ' + f.titre + ' » ' + dates + (f.lieu ? ' (lieu : ' + f.lieu + ')' : '') + ', soit ' + hf(suivi) + ' de formation sur ' + hf(prev) + ' prévues.'};
  };
  /* Feuille d'émargement : lignes participant × sessions */
  C.emargement = function (d, f) {
    return (f.participants || []).map(function (p) { return {nom: C.nomParticipant(d, p), presences: (f.sessions || []).map(function (se) { return !!(p.presences && p.presences[se.id]); })}; });
  };
  /* Bilan des formations suivies (formation continue) sur une période */
  C.bilanFormationsSuivies = function (d, du, au) {
    var L = (d.formations || []).filter(function (f) { var p = periode(f); return f.sens === 'suivie' && f.statut !== 'annulee' && p.du && p.du <= au && p.au >= du; });
    var heures = 0, cout = 0, parFinancement = {};
    L.forEach(function (f) { var h = C.heuresFormation(f); heures += h; cout += +f.cout || 0; parFinancement[f.financement] = C.arrondi((parFinancement[f.financement] || 0) + (+f.cout || 0)); });
    return {nombre: L.length, heures: Math.round(heures * 100) / 100, cout: C.arrondi(cout), parFinancement: parFinancement, liste: L};
  };

  /* ================== Grilles d'affichage ================== */
  C.semaineDe = function (iso) { var l = C.lundiDe(iso), out = []; for (var i = 0; i < 7; i++) out.push(C.ajouterJours(l, i)); return out; };
  /* Semaines (lundi → dimanche) qui couvrent un mois */
  C.grilleMois = function (annee, mois) {
    var premier = annee + '-' + deux(mois) + '-01';
    if (!dateOK(premier)) return [];
    var dernier = C.ajouterJours(mois === 12 ? (annee + 1) + '-01-01' : annee + '-' + deux(mois + 1) + '-01', -1);
    var out = [], j = C.lundiDe(premier);
    while (j <= dernier) { var s = []; for (var i = 0; i < 7; i++) { s.push(j); j = C.ajouterJours(j, 1); } out.push(s); }
    return out;
  };
  /* Place côte à côte les rendez-vous d'une même journée qui se recouvrent : ajoute col et nbCol */
  C.disposerJour = function (evts) {
    var L = evts.filter(function (e) { return !e.journee; }).slice().sort(function (a, b) { return (a.debut - b.debut) || (b.fin - a.fin); });
    var groupe = [], finGroupe = -1, cols = [];
    function clore() { var n = cols.length || 1; groupe.forEach(function (e) { e.nbCol = n; }); groupe = []; cols = []; }
    L.forEach(function (e) {
      if (e.debut >= finGroupe) { clore(); finGroupe = -1; }
      var c = 0; while (c < cols.length && cols[c] > e.debut) c++;
      cols[c] = e.fin; e.col = c; groupe.push(e); finGroupe = Math.max(finGroupe, e.fin);
    });
    clore();
    return L;
  };

  /* ================== Liaison avec Google Agenda / Outlook ================== */
  C.NOM_AGENDA = 'Yoga — Un chemin vers Soi';
  var NOTE = 'Ajouté par Un chemin vers Soi. Modifiez ce rendez-vous dans le logiciel : un changement fait ici serait remplacé.';
  function ajoutMin(date, m) { var j = Math.floor(m / 1440); return {date: C.ajouterJours(date, j), h: C.mh(m - j * 1440)}; }
  /* Ce qui sera envoyé : {cle: {titre, date, debut, fin, journee, finDate, lieu, description}} */
  C.evenementsAgenda = function (d, du, au, R) {
    R = R || (C.reglages ? C.reglages(d).agenda : {elements: Object.keys(C.ELEMENTS_AGENDA), noms: false});
    var el = R.elements || [], out = {};
    var vers = {cours: 'cours', individuel: 'individuels', stage: 'stages', formation: 'formations', formationSuivie: 'formationsSuivies'};
    C.evenements(d, du, au).forEach(function (e) {
      if (e.annule || el.indexOf(vers[e.type]) < 0) return;
      var titre = e.titre, lieu = e.lieu;
      if (e.type === 'individuel') {
        var x = parId(d.individuels, e.ref.id), a = x && parId(d.adherents, x.adherentId);
        titre = R.noms && a ? 'Séance individuelle — ' + nomCourt(a) : 'Séance individuelle';
        lieu = e.lieu;
      }
      if (e.type === 'cours') { var c = parId(d.cours, e.ref.id), l = c && parId(d.lieux, c.lieuId); lieu = l ? [l.nom, l.adresse].filter(Boolean).join(', ') : ''; }
      if (e.type === 'formation') titre = e.titre + ' (formation)';
      if (e.type === 'formationSuivie') titre = e.titre + ' (je me forme)';
      var o = {titre: titre, date: e.date, journee: e.journee, lieu: lieu || '', description: NOTE};
      if (e.journee) { o.debut = ''; o.fin = ''; o.finDate = C.ajouterJours(e.date, 1); }
      else { var f = ajoutMin(e.date, e.fin); o.debut = C.mh(e.debut); o.fin = f.h; o.finDate = f.date; }
      out[e.cle] = o;
    });
    return out;
  };
  /* Empreinte courte d'un rendez-vous (pour savoir s'il a changé) */
  C.empreinte = function (o) {
    var s = JSON.stringify([o.titre, o.date, o.debut, o.fin, o.finDate, o.journee, o.lieu, o.description]), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  };
  /* Différences entre ce qui est déjà dans l'agenda (liens) et ce qu'il faut (voulus), dans la fenêtre [du, au] */
  C.diffAgenda = function (liens, voulus, du, au) {
    liens = liens || {};
    var r = {creer: [], modifier: [], supprimer: [], inchanges: 0};
    Object.keys(voulus).sort().forEach(function (k) {
      var l = liens[k], e = C.empreinte(voulus[k]);
      if (!l || !l.id) r.creer.push(k); else if (l.empreinte !== e) r.modifier.push(k); else r.inchanges++;
    });
    Object.keys(liens).sort().forEach(function (k) {
      if (voulus[k]) return;
      var dt = liens[k] && liens[k].date;
      if (du && au && dateOK(dt) && (dt < du || dt > au)) return;   // hors de la fenêtre : on n'y touche pas
      r.supprimer.push(k);
    });
    return r;
  };
  /* Format Google Agenda (API Calendar v3) */
  C.versGoogle = function (cle, o) {
    var g = {summary: o.titre, location: o.lieu || undefined, description: o.description, extendedProperties: {private: {carnetCle: cle}}, reminders: {useDefault: true}, transparency: 'opaque'};
    if (o.journee) { g.start = {date: o.date}; g.end = {date: o.finDate}; }
    else { g.start = {dateTime: o.date + 'T' + o.debut + ':00', timeZone: 'Europe/Paris'}; g.end = {dateTime: o.finDate + 'T' + o.fin + ':00', timeZone: 'Europe/Paris'}; }
    if (!g.location) delete g.location;
    return g;
  };
  /* Format Outlook (Microsoft Graph) */
  C.versOutlook = function (cle, o) {
    var tz = 'Romance Standard Time';
    var m = {subject: o.titre, body: {contentType: 'text', content: o.description}, showAs: 'busy', isReminderOn: true, categories: ['Un chemin vers Soi'],
      singleValueExtendedProperties: [{id: 'String {66f5a359-4659-4830-9070-00047ec6ac6e} Name carnetCle', value: cle}]};
    if (o.lieu) m.location = {displayName: o.lieu};
    if (o.journee) { m.isAllDay = true; m.start = {dateTime: o.date + 'T00:00:00', timeZone: tz}; m.end = {dateTime: o.finDate + 'T00:00:00', timeZone: tz}; }
    else { m.isAllDay = false; m.start = {dateTime: o.date + 'T' + o.debut + ':00', timeZone: tz}; m.end = {dateTime: o.finDate + 'T' + o.fin + ':00', timeZone: tz}; }
    return m;
  };
  /* Heure de Paris 'AAAA-MM-JJTHH:MM' d'un instant (texte RFC 3339 avec Z ou décalage) */
  C.heureParis = function (txt, tz) {
    if (typeof txt !== 'string') return null;
    var simple = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(:\d{2}(\.\d+)?)?$/.exec(txt);
    if (simple && tz && !/^(UTC|Etc\/UTC|GMT)$/i.test(tz)) return simple[1] + 'T' + simple[2];   // déjà à l'heure locale demandée (Outlook)
    var t = Date.parse(simple ? txt + 'Z' : txt);
    if (!isFinite(t)) return null;
    var parts = {};
    new Intl.DateTimeFormat('fr-FR', {timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).formatToParts(new Date(t)).forEach(function (p) { parts[p.type] = p.value; });
    return parts.year + '-' + parts.month + '-' + parts.day + 'T' + parts.hour + ':' + parts.minute;
  };
  /* Lit les moments occupés renvoyés par Google (freeBusy) ou Outlook (calendarView) */
  C.lireOccupes = function (fournisseur, rep, calendrierCarnet) {
    var out = [];
    if (fournisseur === 'google') {
      var cals = (rep && rep.calendars) || {};
      Object.keys(cals).forEach(function (k) { if (k === calendrierCarnet) return; (cals[k].busy || []).forEach(function (b) { var a = C.heureParis(b.start), z = C.heureParis(b.end); if (a && z && z > a) out.push({debut: a, fin: z}); }); });
    } else if (fournisseur === 'outlook') {
      ((rep && rep.value) || []).forEach(function (e) {
        if (!e || e.showAs === 'free' || e.isCancelled) return;
        if (e.categories && (e.categories.indexOf('Un chemin vers Soi') >= 0 || e.categories.indexOf('Carnet de Soi') >= 0)) return; /* 1.22 : l’ancien nom reste reconnu */
        var a = e.start && C.heureParis(e.start.dateTime, e.start.timeZone), z = e.end && C.heureParis(e.end.dateTime, e.end.timeZone);
        if (a && z && z > a) out.push({debut: a, fin: z});
      });
    }
    out.sort(function (p, q) { return p.debut < q.debut ? -1 : 1; });
    return out.slice(0, 2000);
  };
  /* Opérations à partir de ce que contient vraiment le calendrier dédié (distants = [{id, cle}]) :
     rien n'est jamais créé deux fois, même après une restauration ou un « Annuler » */
  C.operationsSynchro = function (liens, voulus, distants) {
    liens = liens || {};
    var parCle = {}, ops = [], base = {};
    (distants || []).forEach(function (e) { if (e && e.id && e.cle) (parCle[e.cle] = parCle[e.cle] || []).push(e.id); });
    Object.keys(voulus).sort().forEach(function (k) {
      var ids = parCle[k] || [], l = liens[k];
      ids.slice(1).forEach(function (id) { ops.push({op: 'supprimer', cle: k, id: id, doublon: true}); });
      if (!ids.length) { ops.push({op: 'creer', cle: k}); return; }
      if (l && l.id === ids[0] && l.empreinte === C.empreinte(voulus[k])) { base[k] = l; return; }
      base[k] = {id: ids[0], empreinte: '', date: voulus[k].date};
      ops.push({op: 'modifier', cle: k, id: ids[0]});
    });
    Object.keys(parCle).sort().forEach(function (k) { if (!voulus[k]) parCle[k].forEach(function (id) { ops.push({op: 'supprimer', cle: k, id: id}); }); });
    return {ops: ops, liens: base};
  };
  /* Prépare une synchronisation : fenêtre, rendez-vous voulus et opérations à faire */
  C.planSynchro = function (d, aujourdhui, R) {
    R = R || (C.reglages ? C.reglages(d).agenda : {jours: 120});
    var du = C.ajouterJours(aujourdhui, -7), au = C.ajouterJours(aujourdhui, Math.max(14, Math.min(365, +R.jours || 120)));
    var voulus = C.evenementsAgenda(d, du, au, R);
    var liens = (d.agendaSync && d.agendaSync.liens) || {};
    return {du: du, au: au, voulus: voulus, diff: C.diffAgenda(liens, voulus, du, au)};
  };
  /* Enregistre ce que l'agenda a répondu : resultats = [{op, cle, id?, ok, erreur?}] */
  C.noterSynchro = function (d, plan, resultats, quand) {
    var S = d.agendaSync = d.agendaSync || {};
    S.liens = S.liens || {};
    var n = {crees: 0, modifies: 0, supprimes: 0, erreurs: 0};
    (resultats || []).forEach(function (r) {
      if (!r.ok) { n.erreurs++; if (r.op === 'supprimer' && r.introuvable) delete S.liens[r.cle]; return; }
      var o = plan.voulus[r.cle];
      if (r.op === 'creer') { S.liens[r.cle] = {id: r.id, empreinte: C.empreinte(o), date: o.date}; n.crees++; }
      if (r.op === 'modifier') { S.liens[r.cle] = {id: r.id || (S.liens[r.cle] || {}).id, empreinte: C.empreinte(o), date: o.date}; n.modifies++; }
      if (r.op === 'supprimer') { if (!r.doublon) delete S.liens[r.cle]; n.supprimes++; }
    });
    S.derniere = quand || new Date().toISOString();
    S.journal = (S.journal || []).concat([{quand: S.derniere, crees: n.crees, modifies: n.modifies, supprimes: n.supprimes, erreurs: n.erreurs}]).slice(-20);
    return n;
  };
  /* Oublie la liaison (après déconnexion) sans toucher aux données de Sarah */
  C.oublierLiaison = function (d) { d.agendaSync = {fournisseur: '', calendrierId: '', liens: {}, derniere: '', occupes: [], journal: []}; };

  /* ================== Exemple (entraînement, page Claude) ================== */
  var exemple0 = C.exemple;
  if (exemple0 && !exemple0.__v17) {
    C.exemple = function (aujourdHui) {
      var d = exemple0.apply(this, arguments);
      var auj = aujourdHui || '2026-12-09';
      d.disponibilites = [{id: 'dsp-1', jour: 2, debut: '14:00', fin: '17:00'}, {id: 'dsp-2', jour: 4, debut: '09:00', fin: '12:00'}, {id: 'dsp-3', jour: 5, debut: '09:00', fin: '12:00'}];
      var a = d.adherents.slice(0, 2);
      if (a[1]) { var ind = {id: 'ind-2', adherentId: a[1].id, date: C.ajouterJours(auj, 6), heure: '15:00', duree: 60, lieu: 'domicile', km: 24, tarif: 'adulte', presentation: false, fait: false, objectifs: 'Détente du dos', notes: ''}; ind.prix = C.prixIndividuel(d.asso.tarifs, ind); d.individuels.push(ind); }
      d.formations = [
        {id: 'fo-1', sens: 'donnee', titre: 'Yoga sur chaise pour aides à domicile', organisme: '', formateur: 'Sarah Paquet', lieu: 'Salle de Noyers-sur-Jabron',
          sessions: [{id: 'ses-1', date: C.ajouterJours(auj, 35), debut: '09:00', fin: '12:30', pause: 0}, {id: 'ses-2', date: C.ajouterJours(auj, 42), debut: '09:00', fin: '12:30', pause: 0}],
          places: 8, prix: 90, cout: 0, financement: 'perso', heuresDeclarees: '', programme: 'Matin 1 : postures assises, respiration, détente.\nMatin 2 : enchaînements simples à proposer aux personnes âgées.', objectifs: 'Savoir proposer 15 minutes de yoga sur chaise en toute sécurité.', prerequis: '', statut: 'prevue',
          participants: a.map(function (x, i) { return {id: 'fp-' + (i + 1), adherentId: x.id, nom: '', mail: '', tel: '', structure: '', paye: i === 0, paiementId: '', presences: {}}; }).concat([{id: 'fp-3', adherentId: '', nom: 'Martine Roux', mail: 'martine.roux@exemple.fr', tel: '', structure: 'ADMR Sisteron', paye: false, paiementId: '', presences: {}}]), certificatId: '', notes: ''},
        {id: 'fo-2', sens: 'suivie', titre: 'Yoga-thérapie du dos (module 2)', organisme: 'Institut de formation (exemple)', formateur: '', lieu: 'Aix-en-Provence',
          sessions: [{id: 'ses-3', date: C.ajouterJours(auj, 51), debut: '', fin: '', pause: 0}, {id: 'ses-4', date: C.ajouterJours(auj, 52), debut: '', fin: '', pause: 0}, {id: 'ses-5', date: C.ajouterJours(auj, 53), debut: '', fin: '', pause: 0}],
          places: 0, prix: 0, cout: 450, financement: 'perso', heuresDeclarees: 21, programme: '', objectifs: '', prerequis: '', statut: 'prevue', participants: [], certificatId: '', notes: ''}
      ];
      return d;
    };
    C.exemple.__v17 = true;
  }

  /* ================== Migration v7 ================== */
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v17) {
    C.migrer = function (d) {
      var r = migrerBase.apply(this, arguments); var x = r || d;
      if (x && typeof x === 'object') {
        if (!Array.isArray(x.formations)) x.formations = [];
        if (!Array.isArray(x.disponibilites)) x.disponibilites = [];
        var S = x.agendaSync && typeof x.agendaSync === 'object' && !Array.isArray(x.agendaSync) ? x.agendaSync : {};
        x.agendaSync = {fournisseur: S.fournisseur || '', calendrierId: S.calendrierId || '', liens: S.liens && typeof S.liens === 'object' ? S.liens : {}, derniere: S.derniere || '', occupes: Array.isArray(S.occupes) ? S.occupes : [], journal: Array.isArray(S.journal) ? S.journal : []};
        x.formations.forEach(function (f) {
          f.sessions = Array.isArray(f.sessions) ? f.sessions : []; f.participants = Array.isArray(f.participants) ? f.participants : [];
          f.sessions.forEach(function (s) { if (!s.id) s.id = C.id('ses'); });
          f.participants.forEach(function (p) { if (!p.id) p.id = C.id('fp'); if (!p.presences || typeof p.presences !== 'object') p.presences = {}; });
          if (!f.sens) f.sens = 'donnee'; if (!f.statut) f.statut = 'prevue';
        });
        x.version = C.VERSION_DONNEES;
      }
      return r;
    };
    C.migrer.__v17 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
