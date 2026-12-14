/*
 * Un chemin vers Soi — 1.24.0 : visios (sans interface, testé sous Node)
 *  Une visio est attachée à un accompagnement (ind:<id>), à une séance de cours (cours:<coursId>:<date d'origine>)
 *  ou à un stage / atelier (stage:<id>, un même lien pour tous les jours).
 *  d.visios[cle] = {lien, fournisseur, confId, cree, envois: [{date, ids, moyen, mode}], rappels: {veille, heure}}
 *  Le lien Google Meet est créé par l'application (agenda-main.js) ; ici : contrôles, messages, rappels, agenda.
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT || !C.evenements) return;
  var parId = C.parId;
  function deux(n) { return (n < 10 ? '0' : '') + n; }
  /* Minutes écoulées depuis 1970 pour une date (AAAA-MM-JJ) et une heure en minutes — heure de Paris lue comme heure « murale » */
  function minutes(date, min) { var p = String(date).split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 60000 + (+min || 0); }
  function lireMaintenant(t) {
    var m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(String(t || ''));
    if (!m) throw new Error('Heure impossible');
    return minutes(m[1], +m[2] * 60 + +m[3]);
  }
  C.lireMaintenant = lireMaintenant;

  /* ================== Liens acceptés ================== */
  C.FOURNISSEURS_VISIO = {meet: 'Google Meet', zoom: 'Zoom', jitsi: 'Jitsi Meet', teams: 'Microsoft Teams', whereby: 'Whereby', autre: 'Autre service'};
  C.lienVisioValide = function (lien) {
    var t = String(lien == null ? '' : lien).trim();
    if (!t) return {ok: false, message: 'Collez le lien de la visio'};
    if (t.length > 500 || /\s/.test(t)) return {ok: false, message: 'Lien trop long ou avec des espaces'};
    var m = /^https:\/\/([a-z0-9.-]+)(:\d+)?(\/[^\s]*)?$/i.exec(t);
    if (!m) return {ok: false, message: 'Le lien doit commencer par https://'};
    var h = m[1].toLowerCase();
    if (!/\./.test(h) || /^(localhost|\d+\.\d+\.\d+\.\d+)$/.test(h)) return {ok: false, message: 'Adresse de visio incorrecte'};
    var f = h === 'meet.google.com' ? 'meet' : /(^|\.)zoom\.(us|com)$/.test(h) ? 'zoom' : /(^|\.)jit\.si$|jitsi/.test(h) ? 'jitsi' : /(^|\.)teams\.(microsoft|live)\.com$/.test(h) ? 'teams' : /(^|\.)whereby\.com$/.test(h) ? 'whereby' : 'autre';
    if (f === 'meet' && !/^\/[a-z0-9-]{3,60}(\?.*)?$/i.test(m[3] || '')) return {ok: false, message: 'Lien Google Meet incomplet (il ressemble à https://meet.google.com/abc-defg-hij)'};
    return {ok: true, lien: t, fournisseur: f};
  };

  /* ================== Ce que concerne la visio ================== */
  C.cleVisio = function (type, id, date) {
    if (type === 'individuel' || type === 'ind') return 'ind:' + id;
    if (type === 'stage') return 'stage:' + id;
    if (type === 'cours') return 'cours:' + id + ':' + date;
    return '';
  };
  /* Infos d'une visio : titre, date, heures (minutes), personnes, groupe… ; jour = un jour précis d'un stage */
  C.infoVisio = function (d, cle, jour) {
    var m = /^(ind|cours|stage):([\w-]{1,60})(?::(\d{4}-\d{2}-\d{2}))?$/.exec(String(cle || ''));
    if (!m) return null;
    var type = m[1], id = m[2], date, agendaCle, objet, debutStage = '', finStage = '';
    if (type === 'ind') { objet = parId(d.individuels || [], id); if (!objet || !objet.date) return null; date = objet.date; agendaCle = cle; }
    else if (type === 'cours') {
      if (!m[3]) return null;
      objet = parId(d.cours || [], id); if (!objet) return null;
      var s = (d.seances || []).filter(function (x) { return x.coursId === id && (x.dateOrigine || x.date) === m[3]; })[0];
      date = s ? s.date : m[3]; agendaCle = cle;
    } else {
      if (m[3]) return null;
      objet = parId(d.stages || [], id); if (!objet || !objet.debut) return null;
      debutStage = objet.debut; finStage = objet.fin && objet.fin >= objet.debut ? objet.fin : objet.debut;
      date = jour && jour >= debutStage && jour <= finStage ? jour : debutStage;
      agendaCle = 'stage:' + id + ':' + debutStage;
    }
    var e = C.evenements(d, date, date).filter(function (x) { return x.cle === (type === 'stage' ? 'stage:' + id + ':' + date : agendaCle); })[0];
    if (!e) return null;
    return {cle: cle, type: type === 'ind' ? 'individuel' : type, titre: e.titre, date: date, debut: e.debut, fin: e.fin, duree: e.fin - e.debut, journee: !!e.journee, annule: !!e.annule,
      personnes: (e.personnes || []).slice(), groupe: type !== 'ind', agendaCle: agendaCle, debutStage: debutStage, finStage: finStage, lieu: e.lieu || ''};
  };

  /* ================== Enregistrer, retirer ================== */
  C.definirVisio = function (d, cle, x, auj) {
    var i = C.infoVisio(d, cle); if (!i) throw new Error('Séance, accompagnement ou stage introuvable');
    var v = C.lienVisioValide(x && x.lien); if (!v.ok) throw new Error(v.message);
    if (!d.visios || typeof d.visios !== 'object' || Array.isArray(d.visios)) d.visios = {};
    var ancien = d.visios[cle];
    d.visios[cle] = {lien: v.lien, fournisseur: v.fournisseur, confId: String((x && x.confId) || '').slice(0, 80), cree: auj || C.dateISO(new Date()),
      envois: ancien && Array.isArray(ancien.envois) ? ancien.envois : [], rappels: ancien && ancien.lien === v.lien ? (ancien.rappels || {}) : {}, auto: !!(x && x.auto)};
    return d.visios[cle];
  };
  C.retirerVisio = function (d, cle) { if (!d.visios || !d.visios[cle]) return false; delete d.visios[cle]; return true; };
  C.visio = function (d, cle) { return (d.visios && d.visios[cle]) || null; };
  /* Adhérent supprimé : il disparaît des envois */
  C.retirerDesVisios = function (d, id) {
    var n = 0;
    Object.keys(d.visios || {}).forEach(function (k) { var v = d.visios[k]; v.envois = (v.envois || []).map(function (e) { var l = e.ids.filter(function (x) { return x !== id; }); n += e.ids.length - l.length; e.ids = l; return e; }).filter(function (e) { return e.ids.length; }); });
    return n;
  };

  /* ================== Limite des 60 minutes de Google Meet gratuit ================== */
  C.alerteDureeVisio = function (d, cle) {
    var v = C.visio(d, cle), i = C.infoVisio(d, cle);
    if (!v || !i || v.fournisseur !== 'meet') return '';
    var nb = i.personnes.length + 1;    // + Sarah ; un cours sans liste d'inscrits compte comme un groupe
    if (i.type === 'individuel' || (i.personnes.length && nb < 3) || i.duree <= 60) return '';
    return 'Google Meet gratuit coupe les visios de 3 personnes ou plus au bout de 60 minutes (alerte à 50 minutes). ' + (i.journee ? 'Pour une journée entière' : 'Pour cette séance de ' + C.formatDureeMin(i.duree)) + ', prévoyez une pause : tout le monde se reconnecte avec le même lien.';
  };
  C.formatDureeMin = function (m) { m = Math.round(+m || 0); var h = Math.floor(m / 60), r = m % 60; return h ? h + ' h' + (r ? ' ' + deux(r) : '') : r + ' min'; };
  /* Moments de reconnexion conseillés (avant chaque heure pleine écoulée) */
  C.partiesVisio = function (duree) {
    duree = Math.max(0, Math.round(+duree || 0)); if (duree <= 60) return [duree];
    var l = [], reste = duree; while (reste > 0) { l.push(Math.min(55, reste)); reste -= 55; }
    return l;
  };

  /* ================== Messages ================== */
  function quoi(i) { return i.type === 'individuel' ? 'Votre accompagnement' : i.type === 'stage' ? 'Le stage « ' + i.titre + ' »' : 'Le cours « ' + i.titre + ' »'; }
  function quand(i) { return C.dateFR(i.date) + (i.journee ? '' : ' à ' + C.mh(i.debut).replace(':', ' h ')); }
  C.messageVisio = function (d, cle, mode) {
    var v = C.visio(d, cle), i = C.infoVisio(d, cle); if (!v || !i) throw new Error('Visio introuvable');
    var a = d.asso || {}, sig = (String(a.responsable || '').split(' ')[0] || a.nom || '');
    var t = mode === 'veille' ? 'Petit rappel : ' + quoi(i).charAt(0).toLowerCase() + quoi(i).slice(1) + ' a lieu en visio demain, le ' + quand(i) + '.'
      : mode === 'heure' ? 'Petit rappel : ' + quoi(i).charAt(0).toLowerCase() + quoi(i).slice(1) + ' commence en visio dans une heure (' + (i.journee ? 'aujourd’hui' : C.mh(i.debut).replace(':', ' h ')) + ').'
      : quoi(i) + ' aura lieu en visio le ' + quand(i) + (i.type === 'stage' && i.finStage && i.finStage !== i.debutStage ? ' (jusqu’au ' + C.dateFR(i.finStage) + ', même lien chaque jour)' : '') + '.';
    var p = ['Bonjour {prénom},', '', t, '', 'Pour rejoindre la visio : ' + v.lien];
    if (v.fournisseur === 'meet') p.push('Pas besoin de compte Google : touchez « Demander à participer », je vous ferai entrer.');
    if (mode !== 'heure') p.push('', 'Pour bien pratiquer : installez-vous au calme avec votre tapis, une couverture et un coussin, et placez l’écran pour qu’on vous voie en entier. Testez le son quelques minutes avant.');
    p.push('', 'À bientôt,', sig);
    return {sujet: (mode ? 'Rappel : ' : '') + quoi(i) + ' en visio — ' + C.dateFR(i.date), texte: p.join('\n').trim()};
  };
  C.noterEnvoiVisio = function (d, cle, ids, moyen, auj, mode) {
    var v = C.visio(d, cle); if (!v) throw new Error('Visio introuvable');
    ids = (ids || []).filter(function (x, k, t) { return parId(d.adherents, x) && t.indexOf(x) === k; });
    if (!ids.length) throw new Error('Aucun destinataire');
    var i = C.infoVisio(d, cle);
    if (i && i.type === 'individuel' && ids.some(function (x) { return i.personnes.indexOf(x) < 0; })) throw new Error('Le lien d’un accompagnement ne s’envoie qu’à la personne concernée');
    if (!Array.isArray(v.envois)) v.envois = [];
    v.envois.push({date: auj || C.dateISO(new Date()), ids: ids, moyen: ['whatsapp', 'mail', 'sms'].indexOf(moyen) >= 0 ? moyen : 'mail', mode: mode === 'veille' || mode === 'heure' ? mode : 'invitation'});
    if (v.envois.length > 100) v.envois = v.envois.slice(-100);
    if (mode === 'veille' || mode === 'heure') { v.rappels = v.rappels || {}; v.rappels[mode] = auj || C.dateISO(new Date()); }
    return v.envois[v.envois.length - 1];
  };

  /* ================== Rappels et « Rejoindre » ================== */
  C.REGLAGES_DEFAUT.visio = {rappel: 'veille', avance: 10};
  C.CHOIX_REGLAGES['visio.rappel'] = {veille: 'La veille', heure: 'Une heure avant', les2: 'La veille et une heure avant', aucun: 'Pas de rappel'};
  C.BORNES_REGLAGES['visio.avance'] = [0, 60, 1];
  /* Visios d'un jour, avec « rejoindre » à partir de N minutes avant le début et jusqu'à la fin */
  C.visiosDuJour = function (d, maintenant, avance) {
    var t = lireMaintenant(maintenant), jour = String(maintenant).slice(0, 10), av = avance == null ? (C.reglages ? C.reglages(d).visio.avance : 10) : +avance;
    var out = [];
    Object.keys(d.visios || {}).forEach(function (k) {
      var i = C.infoVisio(d, k, jour);
      if (!i || i.annule || i.date !== jour) return;
      var a = minutes(i.date, i.journee ? 0 : i.debut), z = minutes(i.date, i.journee ? 1440 : i.fin);
      if (t > z) return;
      out.push({cle: k, info: i, visio: d.visios[k], rejoindre: t >= a - av && t <= z, dans: Math.max(0, a - t)});
    });
    return out.sort(function (p, q) { return p.info.debut - q.info.debut; });
  };
  /* Rappels à envoyer maintenant : la veille (à partir de 9 h) et/ou une heure avant */
  C.rappelsVisio = function (d, maintenant, mode) {
    mode = mode || (C.reglages ? C.reglages(d).visio.rappel : 'veille');
    if (mode === 'aucun') return [];
    var t = lireMaintenant(maintenant), out = [];
    Object.keys(d.visios || {}).forEach(function (k) {
      var v = d.visios[k], i = C.infoVisio(d, k);
      if (!i || i.annule || !i.personnes.length) return;
      var debut = minutes(i.date, i.journee ? 9 * 60 : i.debut), r = v.rappels || {};
      var invitationRecente = (v.envois || []).some(function (e) { return e.mode === 'invitation' && e.date >= C.ajouterJours(i.date, -1); });
      if ((mode === 'veille' || mode === 'les2') && !r.veille && !invitationRecente && t >= minutes(C.ajouterJours(i.date, -1), 9 * 60) && t < minutes(i.date, 0)) out.push({cle: k, mode: 'veille', info: i});
      if ((mode === 'heure' || mode === 'les2') && !r.heure && !i.journee && t >= debut - 60 && t < debut) out.push({cle: k, mode: 'heure', info: i});
    });
    return out.sort(function (p, q) { return (p.info.date + deux(Math.floor(p.info.debut / 60))).localeCompare(q.info.date + deux(Math.floor(q.info.debut / 60))); });
  };

  /* ================== Agenda : le lien dans le rendez-vous, même si ce type n'est pas synchronisé ================== */
  var evaBase = C.evenementsAgenda;
  if (evaBase && !evaBase.__v124) {
    C.evenementsAgenda = function (d, du, au, R) {
      var out = evaBase.apply(this, arguments), cles = Object.keys(d.visios || {});
      if (!cles.length) return out;
      var tout = null;
      cles.forEach(function (k) {
        var v = d.visios[k], i = C.infoVisio(d, k); if (!i) return;
        var lesCles = [];
        if (i.type === 'stage') { for (var j = i.debutStage; j <= i.finStage && lesCles.length < 61; j = C.ajouterJours(j, 1)) lesCles.push('stage:' + k.slice(6) + ':' + j); }
        else lesCles.push(i.agendaCle);
        lesCles.forEach(function (ac) {
          if (!out[ac]) {
            if (!tout) tout = evaBase.call(this, d, du, au, Object.assign({}, R || (C.reglages ? C.reglages(d).agenda : {}), {elements: Object.keys(C.ELEMENTS_AGENDA)}));
            if (!tout[ac]) return;
            out[ac] = Object.assign({}, tout[ac]);
          } else out[ac] = Object.assign({}, out[ac]);
          out[ac].description = (out[ac].description || '') + '\n\nVisio (' + C.FOURNISSEURS_VISIO[v.fournisseur] + ') : ' + v.lien;
          if (!out[ac].lieu) out[ac].lieu = 'En visio';
        });
      });
      return out;
    };
    C.evenementsAgenda.__v124 = true;
  }

  /* ================== Guides, migration ================== */
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'visio'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'visio', q: 'Comment faire un cours ou un accompagnement en visio ?', mots: 'visio visioconference video meet google zoom jitsi distance en ligne lien teams webcam', etapes: ['Ouvrez l’accompagnement, la séance ou le stage.', 'Partie « Visio » : « Créer le lien Google Meet » (agenda Google relié) ou collez un lien Zoom, Jitsi, Teams…', '« Envoyer le lien » prépare le message dans Contacter ; les rappels arrivent sur l’accueil.', 'Le jour J, « Rejoindre la visio » apparaît sur l’accueil 10 minutes avant.'], aller: {vue: 'accueil'}});
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v124) {
    C.migrer = function (dd) {
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object') {
        if (!x.visios || typeof x.visios !== 'object' || Array.isArray(x.visios)) x.visios = {};
        Object.keys(x.visios).forEach(function (k) {
          var v = x.visios[k], ok = v && typeof v === 'object' && /^(ind|cours|stage):/.test(k) && C.lienVisioValide(v.lien).ok;
          if (!ok) { delete x.visios[k]; return; }
          v.fournisseur = C.lienVisioValide(v.lien).fournisseur;
          if (!Array.isArray(v.envois)) v.envois = [];
          v.envois = v.envois.filter(function (e) { return e && Array.isArray(e.ids) && C.dateValide(e.date); });
          if (!v.rappels || typeof v.rappels !== 'object') v.rappels = {};
        });
      }
      return r;
    };
    C.migrer.__v124 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
