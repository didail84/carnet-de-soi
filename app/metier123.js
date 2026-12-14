/*
 * Un chemin vers Soi — 1.23.0 : photos et vidéos (sans interface, testé sous Node)
 *  1. photo d'identité de l'adhérent (petite image dans la fiche, avec son accord) ;
 *  2. photothèque de l'adhérent (photos rangées par date, envoi seulement à lui-même ou avec le droit à l'image) ;
 *  3. vidéothèque des exercices (fichiers rangés sur le PC, fiches liées, recherche) ;
 *  4. vidéo créée à partir d'une fiche (déroulé : titre, postures minutées, respiration, fin) ;
 *  5. vidéos envoyées à chaque adhérent ; 6. droits avant de diffuser ; 7. place sur le disque.
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT) return;
  var parId = C.parId, ISO = /^\d{4}-\d{2}-\d{2}$/;
  function txt(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n || 200); }
  function dateOK(s) { return typeof s === 'string' && ISO.test(s) && (!C.dateValide || C.dateValide(s)); }
  function adh(d, id) { return parId(d.adherents || [], id); }

  /* ================== 1. Photo d'identité ================== */
  var MINI = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{100,60000}$/;
  C.TAILLE_MINI = 160;
  C.photoIdentite = function (d, id, x, auj) {
    var a = adh(d, id); if (!a) throw new Error('Adhérent introuvable');
    x = x || {};
    if (!x.accord) throw new Error('Cochez l’accord de la personne pour garder sa photo dans le fichier');
    if (!MINI.test(String(x.mini || ''))) throw new Error('Photo illisible');
    a.photo = {mini: x.mini, date: auj || C.dateISO(new Date()), accord: true};
    return a.photo;
  };
  C.retirerPhotoIdentite = function (d, id) { var a = adh(d, id); if (!a) throw new Error('Adhérent introuvable'); var e = !!a.photo; delete a.photo; return e; };
  /* Recadrage carré au centre, avec un zoom (1 = toute la largeur ou la hauteur la plus petite) et un décalage (-1 à 1) */
  C.cadrageCarre = function (w, h, zoom, dx, dy) {
    w = +w; h = +h; if (!(w > 0 && h > 0)) throw new Error('Image vide');
    zoom = Math.min(4, Math.max(1, +zoom || 1)); dx = Math.min(1, Math.max(-1, +dx || 0)); dy = Math.min(1, Math.max(-1, +dy || 0));
    var c = Math.min(w, h) / zoom, mx = (w - c) / 2, my = (h - c) / 2;
    return {x: Math.round(mx + dx * mx), y: Math.round(my + dy * my), cote: Math.round(c)};
  };

  /* ================== 2. Photothèque de l'adhérent ================== */
  C.TYPES_PHOTO = {posture: 'Posture', progres: 'Progrès', stage: 'Stage ou atelier', document: 'Document photographié', autre: 'Autre'};
  C.ajouterPhotoAdherent = function (d, id, x, auj) {
    var a = adh(d, id); if (!a) throw new Error('Adhérent introuvable');
    x = x || {};
    if (!x.id || !/^[\w-]{1,60}$/.test(x.id)) throw new Error('Photo non enregistrée');
    if (!Array.isArray(a.photos)) a.photos = [];
    if (a.photos.length >= 200) throw new Error('200 photos au plus par personne');
    var date = x.date || auj || C.dateISO(new Date()); if (!dateOK(date)) throw new Error('Date impossible : ' + date);
    var p = {id: x.id, date: date, legende: txt(x.legende, 200), type: C.TYPES_PHOTO[x.type] ? x.type : 'posture'};
    a.photos.push(p); return p;
  };
  C.modifierPhotoAdherent = function (d, id, pid, x) {
    var a = adh(d, id), p = a && (a.photos || []).filter(function (y) { return y.id === pid; })[0]; if (!p) throw new Error('Photo introuvable');
    if (x.date !== undefined) { if (!dateOK(x.date)) throw new Error('Date impossible : ' + x.date); p.date = x.date; }
    if (x.legende !== undefined) p.legende = txt(x.legende, 200);
    if (x.type !== undefined && C.TYPES_PHOTO[x.type]) p.type = x.type;
    return p;
  };
  C.retirerPhotoAdherent = function (d, id, pid) {
    var a = adh(d, id); if (!a) throw new Error('Adhérent introuvable');
    var n = (a.photos || []).length; a.photos = (a.photos || []).filter(function (y) { return y.id !== pid; }); return a.photos.length < n;
  };
  /* Plus récentes d'abord, par type si demandé */
  C.photosAdherent = function (d, id, type) {
    var a = adh(d, id); if (!a) return [];
    return (a.photos || []).filter(function (p) { return !type || p.type === type; }).slice().sort(function (x, y) { return x.date < y.date ? 1 : x.date > y.date ? -1 : 0; });
  };
  /* Envoyer une photo : à la personne elle-même, ou à d'autres si elle a donné son droit à l'image */
  C.droitsPhotoAdherent = function (d, id, destinataires) {
    var a = adh(d, id); if (!a) return {ok: false, message: 'Adhérent introuvable'};
    var autres = (destinataires || []).filter(function (x) { return x !== id; });
    if (!autres.length) return {ok: true};
    if (a.image) return {ok: true};
    return {ok: false, message: C.nomComplet(a) + ' n’a pas donné son droit à l’image : la photo ne peut être envoyée qu’à elle-même.'};
  };

  /* ================== 3. Vidéothèque ================== */
  C.NOM_VIDEO = /^v-[a-z0-9]{6,40}\.(mp4|m4v|mov|webm)$/;
  C.NIVEAUX_VIDEO = {tous: 'Tous niveaux', debutant: 'Débutant', intermediaire: 'Intermédiaire', avance: 'Avancé'};
  C.SOURCES_VIDEO = {import: 'Importée', webcam: 'Filmée avec la webcam', fiche: 'Créée à partir d’une fiche', retouche: 'Retouchée'};
  function nettoyerVideo(d, x, base) {
    x = x || {}; base = base || {};
    var g = function (k) { return x[k] !== undefined ? x[k] : base[k]; };
    var titre = txt(g('titre'), 120); if (!titre) throw new Error('Donnez un titre à la vidéo');
    var duree = g('duree'); duree = duree === '' || duree == null ? 0 : +duree;
    if (!isFinite(duree) || duree < 0 || duree > 36000) throw new Error('Durée impossible');
    var connues = racine.PICTOS && racine.PICTOS.cles ? racine.PICTOS.cles() : null;
    var poses = (Array.isArray(g('poses')) ? g('poses') : []).filter(function (k, i, t) { return typeof k === 'string' && (!connues || connues.indexOf(k) >= 0) && t.indexOf(k) === i; }).slice(0, 20);
    var personnes = (Array.isArray(g('personnes')) ? g('personnes') : []).filter(function (p, i, t) { return typeof p === 'string' && t.indexOf(p) === i; }).slice(0, 100);
    var fiche = txt(g('ficheId'), 60);
    return {titre: titre, cat: (racine.CDS_CATEGORIES_FICHES || {})[g('cat')] ? g('cat') : 'yoga', niveau: C.NIVEAUX_VIDEO[g('niveau')] ? g('niveau') : 'tous', poses: poses,
      mots: C.lireMots ? C.lireMots(g('mots')) : [], notes: txt(g('notes'), 2000), duree: Math.round(duree * 10) / 10, personnes: personnes, ficheId: fiche};
  }
  C.ajouterVideo = function (d, x, auj) {
    if (!Array.isArray(d.videos)) d.videos = [];
    x = x || {};
    if (!C.NOM_VIDEO.test(String(x.fichier || ''))) throw new Error('Fichier vidéo incorrect');
    if (d.videos.some(function (v) { return v.fichier === x.fichier; })) throw new Error('Vidéo déjà rangée');
    if (d.videos.length >= 2000) throw new Error('2 000 vidéos au plus');
    var v = nettoyerVideo(d, x);
    v.id = C.id('vi'); v.fichier = x.fichier; v.taille = Math.max(0, Math.round(+x.taille || 0)); v.cree = auj || C.dateISO(new Date());
    v.source = C.SOURCES_VIDEO[x.source] ? x.source : 'import'; v.origine = txt(x.origine, 120); v.vignette = txt(x.vignette, 60);
    v.liens = {}; v.envois = [];
    d.videos.push(v); return v;
  };
  C.modifierVideo = function (d, id, x) {
    var v = parId(d.videos || [], id); if (!v) throw new Error('Vidéo introuvable');
    Object.assign(v, nettoyerVideo(d, x, v));
    if (x.vignette !== undefined) v.vignette = txt(x.vignette, 60);
    if (x.duree !== undefined && x.titre === undefined) v.duree = nettoyerVideo(d, {titre: v.titre, duree: x.duree}).duree;
    return v;
  };
  C.supprimerVideo = function (d, id) {
    var v = parId(d.videos || [], id); if (!v) return null;
    d.videos = d.videos.filter(function (x) { return x.id !== id; });
    (d.fiches || []).forEach(function (f) { (f.blocs || []).forEach(function (b) { if (b.type === 'video' && b.videoId === id) { b.videoId = ''; } }); });
    if (Array.isArray(d.fichesFavorites)) d.fichesFavorites = d.fichesFavorites.filter(function (x) { return x !== id; });
    return {fichier: v.fichier, vignette: v.vignette};
  };
  /* Adhérent supprimé : il disparaît des vidéos (personnes visibles et envois) */
  C.retirerDesVideos = function (d, id) {
    var n = 0;
    (d.videos || []).forEach(function (v) {
      var avant = (v.personnes || []).length; v.personnes = (v.personnes || []).filter(function (p) { return p !== id; }); n += avant - v.personnes.length;
      v.envois = (v.envois || []).map(function (e) { var l = e.ids.filter(function (x) { return x !== id; }); n += e.ids.length - l.length; e.ids = l; return e; }).filter(function (e) { return e.ids.length; });
    });
    return n;
  };
  C.lienVideo = function (v) { var l = (v && v.liens) || {}; return l.drive || l.site || l.youtube || ''; };
  C.enregistrerLien = function (d, id, ou, lien) {
    var v = parId(d.videos || [], id); if (!v) throw new Error('Vidéo introuvable');
    if (['drive', 'site', 'youtube'].indexOf(ou) < 0) throw new Error('Endroit inconnu');
    lien = txt(lien, 400);
    if (lien && !/^https:\/\/[^\s]+$/.test(lien)) throw new Error('Lien incorrect : il doit commencer par https://');
    if (ou === 'youtube' && lien && !/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(lien)) throw new Error('Ce n’est pas un lien YouTube');
    if (!v.liens) v.liens = {};
    if (lien) v.liens[ou] = lien; else delete v.liens[ou];
    return v;
  };
  /* Diffusion : toute personne visible dans la vidéo doit avoir donné son droit à l'image */
  C.droitsVideo = function (d, v) {
    if (!v) return {ok: false, message: 'Vidéo introuvable', bloquants: []};
    var bl = (v.personnes || []).map(function (p) { var a = adh(d, p); return a && a.image ? null : (a ? C.nomComplet(a) : 'une personne supprimée du fichier'); }).filter(Boolean);
    if (bl.length) return {ok: false, bloquants: bl, message: 'Diffusion impossible : ' + bl.join(', ') + (bl.length > 1 ? ' n’ont' : ' n’a') + ' pas donné son droit à l’image. Retirez la personne de la vidéo (ou faites-la signer), puis réessayez.'};
    return {ok: true, bloquants: []};
  };
  C.noterEnvoiVideo = function (d, id, ids, moyen, lien, auj) {
    var v = parId(d.videos || [], id); if (!v) throw new Error('Vidéo introuvable');
    var dr = C.droitsVideo(d, v); if (!dr.ok) throw new Error(dr.message);
    ids = (ids || []).filter(function (x, i, t) { return adh(d, x) && t.indexOf(x) === i; });
    if (!ids.length) throw new Error('Aucun destinataire');
    if (!Array.isArray(v.envois)) v.envois = [];
    v.envois.push({date: auj || C.dateISO(new Date()), ids: ids, moyen: ['whatsapp', 'mail', 'sms', 'main', 'qr'].indexOf(moyen) >= 0 ? moyen : 'mail', lien: txt(lien, 400)});
    if (v.envois.length > 200) v.envois = v.envois.slice(-200);
    return v.envois[v.envois.length - 1];
  };
  /* Pour la fiche de l'adhérent : vidéos reçues (plus récentes d'abord) et vidéos où il apparaît */
  C.videosAdherent = function (d, id) {
    var envoyees = [];
    (d.videos || []).forEach(function (v) { (v.envois || []).forEach(function (e) { if (e.ids.indexOf(id) >= 0) envoyees.push({video: v, date: e.date, moyen: e.moyen}); }); });
    envoyees.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    return {envoyees: envoyees, apparait: (d.videos || []).filter(function (v) { return (v.personnes || []).indexOf(id) >= 0; })};
  };
  function norm(s) { return C.sansAccents ? C.sansAccents(s) : String(s || '').toLowerCase(); }
  C.filtrerVideos = function (d, o) {
    o = o || {};
    return (d.videos || []).filter(function (v) {
      if (o.cat && v.cat !== o.cat) return false;
      if (o.niveau && v.niveau !== o.niveau) return false;
      if (o.source && v.source !== o.source) return false;
      if (o.pose && (v.poses || []).indexOf(o.pose) < 0) return false;
      if (o.fav && !(C.estFavori && C.estFavori(d, v.id))) return false;
      if (o.q) { var t = [v.titre, v.notes, (v.mots || []).join(' '), (v.poses || []).map(function (k) { return racine.PICTOS && racine.PICTOS.liste[k] ? racine.PICTOS.liste[k].nom : k; }).join(' ')].join(' '); if (C.chercherTexte ? !C.chercherTexte(t, o.q).ok : norm(t).indexOf(norm(o.q)) < 0) return false; }
      return true;
    }).sort(function (a, b) { return a.cree < b.cree ? 1 : a.cree > b.cree ? -1 : a.titre.localeCompare(b.titre, 'fr'); });
  };

  /* ================== 4. Vidéo créée à partir d'une fiche ================== */
  C.REGLAGES_DEFAUT.videos = {secondesPose: 20, titre: 4, fin: 4};
  C.BORNES_REGLAGES['videos.secondesPose'] = [5, 120, 1];
  /* Déroulé : titre, chaque posture (minutée), chaque respiration (cycles complets, 5 min au plus), fin */
  C.planVideoFiche = function (f, o) {
    o = o || {};
    var sp = Math.min(120, Math.max(5, Math.round(+o.secondesPose || 20))), tt = Math.min(15, Math.max(2, +o.titre || 4)), tf = Math.min(15, Math.max(2, +o.fin || 4));
    var seg = [{type: 'titre', duree: tt, texte: f.titre || 'Exercice', sous: [f.public, f.duree].filter(Boolean).join(' · ')}];
    (f.blocs || []).forEach(function (b) {
      if (b.type === 'postures') b.poses.forEach(function (k, i) { seg.push({type: 'pose', duree: sp, k: k, nom: racine.PICTOS && racine.PICTOS.liste[k] ? racine.PICTOS.liste[k].nom : k, consigne: (b.legendes || [])[i] || '', rang: i + 1, total: b.poses.length}); });
      if (b.type === 'respiration' && b.inspire && b.expire) {
        var cyc = (b.inspire + (b.retenue || 0) + b.expire), n = Math.max(1, Math.min(b.cycles || 5, Math.floor(300 / cyc)));
        seg.push({type: 'respiration', duree: n * cyc, inspire: b.inspire, retenue: b.retenue || 0, expire: b.expire, cycles: n, consigne: b.texte || ''});
      }
    });
    if (seg.length === 1) throw new Error('La fiche n’a ni postures ni respiration : ajoutez un bloc « Postures dessinées » ou « Respiration »');
    seg.push({type: 'fin', duree: tf, texte: 'Belle pratique !'});
    var t = 0; seg.forEach(function (s) { s.debut = t; t += s.duree; });
    return {segments: seg, total: t};
  };
  /* Où en est-on à l'instant t (secondes depuis le début) ? */
  C.segmentA = function (plan, t) {
    for (var i = 0; i < plan.segments.length; i++) { var s = plan.segments[i]; if (t < s.debut + s.duree) return {i: i, s: s, dans: Math.max(0, t - s.debut), reste: s.debut + s.duree - t}; }
    return null;
  };
  /* Respiration : phase (inspirez, retenez, expirez), secondes restantes, numéro du cycle */
  C.phaseSouffle = function (s, t) {
    var cyc = s.inspire + (s.retenue || 0) + s.expire;
    t = Math.max(0, t); var n = Math.floor(t / cyc), r = t - n * cyc;
    if (n >= s.cycles) return {phase: 'fin', reste: 0, cycle: s.cycles};
    if (r < s.inspire) return {phase: 'inspire', reste: s.inspire - r, cycle: n + 1, part: r / s.inspire};
    if (r < s.inspire + (s.retenue || 0)) return {phase: 'retiens', reste: s.inspire + s.retenue - r, cycle: n + 1, part: 1};
    return {phase: 'expire', reste: cyc - r, cycle: n + 1, part: 1 - (r - s.inspire - (s.retenue || 0)) / s.expire};
  };
  C.MOTS_SOUFFLE = {inspire: 'Inspirez', retiens: 'Retenez', expire: 'Expirez', fin: ''};

  /* Couper le début et la fin d'une vidéo */
  C.verifierCoupe = function (duree, debut, fin) {
    duree = +duree; debut = +debut; fin = +fin;
    if (!isFinite(debut) || !isFinite(fin) || !isFinite(duree)) throw new Error('Temps impossible');
    if (debut < 0) throw new Error('Le début ne peut pas être avant 0');
    if (fin > duree + 0.05) throw new Error('La fin dépasse la durée de la vidéo');
    if (fin - debut < 1) throw new Error('Il doit rester au moins 1 seconde');
    return {debut: Math.round(debut * 10) / 10, fin: Math.round(Math.min(fin, duree) * 10) / 10, duree: Math.round((Math.min(fin, duree) - debut) * 10) / 10};
  };
  /* « 1:05 » ou « 1:02:05 » ; et lecture d'une saisie « 1:05 », « 65 », « 1,5 » */
  C.formatDuree = function (s) {
    s = Math.max(0, Math.round(+s || 0)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (r < 10 ? '0' : '') + r;
  };
  C.lireDuree = function (t) {
    t = String(t == null ? '' : t).trim().replace(',', '.'); if (!t) return null;
    var p = t.split(':'); if (p.length > 3 || p.some(function (x) { return !/^\d+(\.\d+)?$/.test(x); })) throw new Error('Temps à écrire comme 1:05 ou 65');
    return p.reduce(function (acc, x) { return acc * 60 + +x; }, 0);
  };
  C.formatTaille = function (o) {
    o = Math.max(0, +o || 0);
    var u = o >= 1073741824 ? [o / 1073741824, 'Go'] : o >= 1048576 ? [o / 1048576, 'Mo'] : [o / 1024, 'Ko'];
    return (u[0] >= 100 || u[1] === 'Ko' ? Math.round(u[0]) : Math.round(u[0] * 10) / 10).toString().replace('.', ',') + ' ' + u[1];
  };
  C.SEUIL_DISQUE = 5 * 1073741824;
  C.alerteDisque = function (libre) { return libre != null && libre < C.SEUIL_DISQUE; };
  C.placeVideos = function (d) { return (d.videos || []).reduce(function (t, v) { return t + (v.taille || 0); }, 0); };
  /* Texte préparé pour YouTube (titre ≤ 100 caractères, vidéo « non répertoriée ») */
  C.texteYouTube = function (d, v) {
    var a = d.asso || {}, P = racine.PICTOS;
    var poses = (v.poses || []).map(function (k) { return P && P.liste[k] ? P.liste[k].nom : k; });
    return {titre: (v.titre + ' — ' + (a.nom || 'Un chemin vers Soi')).slice(0, 100), visibilite: 'Non répertoriée',
      description: [v.notes, poses.length ? 'Postures : ' + poses.join(', ') + '.' : '', 'Niveau : ' + C.NIVEAUX_VIDEO[v.niveau || 'tous'] + '.', 'À pratiquer sans douleur, à votre rythme. En cas de doute (grossesse, problème de santé), demandez l’avis de votre médecin.', '', a.nom ? a.nom + (a.site ? ' — ' + a.site : '') : ''].filter(function (x, i) { return x || i === 4; }).join('\n').trim()};
  };

  /* ================== Bloc « Vidéo » dans le créateur de fiches (code QR) ================== */
  if (C.TYPES_BLOCS && !C.TYPES_BLOCS.video) {
    C.TYPES_BLOCS.video = {nom: 'Vidéo (code QR)', ico: '🎬', titre: 'La vidéo de l’exercice'};
    var nbBase = C.nettoyerBloc;
    C.nettoyerBloc = function (b) {
      if (b && b.type === 'video') {
        var lien = txt(b.lien, 400);
        return {id: typeof b.id === 'string' && /^[\w-]{1,40}$/.test(b.id) ? b.id : C.id('bl'), type: 'video', titre: txt(b.titre != null ? b.titre : C.TYPES_BLOCS.video.titre, 80), videoId: txt(b.videoId, 60), lien: /^https:\/\/\S+$/.test(lien) ? lien : '', texte: txt(b.texte, 300)};
      }
      return nbBase.apply(this, arguments);
    };
    var bvsBase = C.blocsVersSections;
    C.blocsVersSections = function (f) {
      var r = bvsBase.apply(this, arguments);
      (f.blocs || []).forEach(function (b) { if (b.type === 'video' && b.lien) r.sections.push({t: b.titre || 'Vidéo', l: [b.texte || 'À regarder', b.lien]}); });
      return r;
    };
  }

  /* ================== Excel, guides, exemple, migration ================== */
  if (C.TABLEAUX_EXCEL) C.TABLEAUX_EXCEL.videos = 'Vidéothèque';
  var excelBase = C.tableauExcel;
  if (excelBase && !excelBase.__v123) {
    C.tableauExcel = function (d, type) {
      if (type === 'videos') return {fichier: 'Videotheque', feuilles: [{nom: 'Vidéos', lignes: [['Titre', 'Catégorie', 'Niveau', 'Durée', 'Taille', 'Créée le', 'Origine', 'Postures', 'Mots-clés', 'Lien', 'Envois']].concat((d.videos || []).map(function (v) { return [v.titre, (racine.CDS_CATEGORIES_FICHES || {})[v.cat] || v.cat, C.NIVEAUX_VIDEO[v.niveau], C.formatDuree(v.duree), C.formatTaille(v.taille), v.cree, C.SOURCES_VIDEO[v.source], (v.poses || []).join(', '), (v.mots || []).join(', '), C.lienVideo(v), (v.envois || []).length]; }))}]};
      return excelBase.apply(this, arguments);
    };
    C.tableauExcel.__v123 = true;
  }
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'video-creer'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'photo-identite', q: 'Comment mettre la photo d’un adhérent ?', mots: 'photo identite portrait adherent webcam visage trombinoscope', etapes: ['Ouvrez la fiche de l’adhérent.', 'Partie « Photo et vidéos » : « Ajouter la photo » (fichier) ou « Webcam ».', 'Recadrez, cochez l’accord de la personne, puis « Garder ».', 'La photo remplace les initiales dans les listes et le pointage.'], aller: {vue: 'adherents'}},
    {id: 'video-creer', q: 'Comment faire une vidéo d’exercice ?', mots: 'video videotheque filmer webcam creer exercice montage couper diffuser youtube drive qr', etapes: ['Ouvrez « Fiches et séances », onglet « Vidéothèque ».', '« Importer » une vidéo du téléphone, « Filmer » avec la webcam, ou « À partir d’une fiche » pour une vidéo animée des postures.', 'Retouchez (couper, titre, texte, logo) si besoin.', 'Diffusez : lien Google Drive, site, YouTube, ou code QR sur la fiche.'], aller: {vue: 'bibliotheque', sous: 'videos'}});
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v123) {
    C.migrer = function (dd) {
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object') {
        if (!Array.isArray(x.videos)) x.videos = [];
        x.videos = x.videos.filter(function (v) { return v && typeof v === 'object' && C.NOM_VIDEO.test(String(v.fichier || '')); }).map(function (v) {
          try { var n = nettoyerVideo(x, v); Object.assign(v, n); } catch (e) { v.titre = 'Vidéo'; }
          if (!v.id) v.id = C.id('vi'); if (!v.liens || typeof v.liens !== 'object') v.liens = {}; if (!Array.isArray(v.envois)) v.envois = [];
          v.envois = v.envois.filter(function (e) { return e && Array.isArray(e.ids) && dateOK(e.date); });
          return v;
        });
        (x.adherents || []).forEach(function (a) {
          if (!a) return;
          if (a.photo && !(a.photo.accord && MINI.test(String(a.photo.mini || '')))) delete a.photo;
          if (a.photos !== undefined) a.photos = (Array.isArray(a.photos) ? a.photos : []).filter(function (p) { return p && /^[\w-]{1,60}$/.test(p.id) && dateOK(p.date); }).slice(0, 200);
        });
      }
      return r;
    };
    C.migrer.__v123 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
