/*
 * Un chemin vers Soi — 1.21.0 : créateur de fiches d'exercice et récupération sur Internet (sans interface, testé sous Node)
 *  1. fiche en blocs (objectif, matériel, étapes, postures dessinées, respiration, durée, précautions, variantes, à retenir, photo, texte) ;
 *  2. six modèles de départ ; 3. lecture d'une page ou d'un PDF récupéré, et fiche réécrite par l'assistant ;
 *  4. images libres de Wikimedia Commons avec la mention de l'auteur ; 5. droits avant de distribuer ; 6. favorites, mots-clés, recherche.
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT) return;
  var parId = C.parId;
  function txt(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n || 300); }
  function nombre(v, min, max, nom) {
    if (v === '' || v == null) return null;
    var n = typeof v === 'string' ? +v.replace(',', '.') : +v;
    if (!isFinite(n) || n < min || n > max) throw new Error(nom + ' : de ' + min + ' à ' + max);
    return Math.round(n * 10) / 10;
  }

  /* ================== 1. Les blocs ================== */
  C.TYPES_BLOCS = {
    objectif: {nom: 'Objectif', ico: '🎯', titre: 'Objectif'},
    materiel: {nom: 'Matériel', ico: '🧺', titre: 'Matériel'},
    etapes: {nom: 'Étapes numérotées', ico: '🔢', titre: 'Pas à pas'},
    postures: {nom: 'Postures dessinées', ico: '🧘', titre: 'Les postures'},
    respiration: {nom: 'Respiration', ico: '🌬️', titre: 'Respiration'},
    duree: {nom: 'Durée ou répétitions', ico: '⏱️', titre: 'Durée'},
    precautions: {nom: 'Précautions', ico: '⚠️', titre: 'Précautions'},
    variantes: {nom: 'Variantes facile / plus difficile', ico: '↕️', titre: 'Variantes'},
    retenir: {nom: 'Encadré « À retenir »', ico: '💡', titre: 'À retenir'},
    photo: {nom: 'Photo', ico: '📷', titre: ''},
    texte: {nom: 'Texte libre', ico: '📝', titre: ''}
  };
  C.FORMATS_FICHE = {A4: 'A4 (page entière)', A5: 'A5 (demi-page, à plier ou à donner)'};
  var MAX_BLOCS = 40, MAX_LIGNES = 30;
  function posesConnues() { var P = racine.PICTOS; return P && P.cles ? P.cles() : null; }
  function lignes(v) { return (Array.isArray(v) ? v : String(v || '').split('\n')).map(function (x) { return txt(x, 400).replace(/^(\d+[.)]|[-•*])\s+/, ''); }).filter(Boolean).slice(0, MAX_LIGNES); }
  /* Un bloc propre : seuls les champs utiles à son type sont gardés */
  C.nettoyerBloc = function (b) {
    b = b || {};
    var t = C.TYPES_BLOCS[b.type] ? b.type : null; if (!t) throw new Error('Type de bloc inconnu : ' + txt(b.type, 30));
    var r = {id: typeof b.id === 'string' && /^[\w-]{1,40}$/.test(b.id) ? b.id : C.id('bl'), type: t, titre: txt(b.titre != null ? b.titre : C.TYPES_BLOCS[t].titre, 80)};
    if (t === 'objectif' || t === 'retenir' || t === 'texte') r.texte = txt(b.texte, 2000);
    if (t === 'materiel' || t === 'etapes' || t === 'precautions') r.lignes = lignes(b.lignes);
    if (t === 'postures') {
      var connues = posesConnues();
      r.poses = (Array.isArray(b.poses) ? b.poses : []).filter(function (k) { return typeof k === 'string' && (!connues || connues.indexOf(k) >= 0); }).slice(0, 12);
      r.legendes = (Array.isArray(b.legendes) ? b.legendes : []).slice(0, r.poses.length).map(function (x) { return txt(x, 120); });
    }
    if (t === 'respiration') {
      r.inspire = nombre(b.inspire, 1, 20, 'Inspiration (s)'); r.retenue = nombre(b.retenue, 0, 30, 'Rétention (s)') || 0;
      r.expire = nombre(b.expire, 1, 30, 'Expiration (s)'); r.cycles = nombre(b.cycles, 1, 200, 'Nombre de cycles');
      if (r.cycles != null && Math.floor(r.cycles) !== r.cycles) throw new Error('Nombre de cycles : un nombre entier');
      r.texte = txt(b.texte, 1000);
    }
    if (t === 'duree') {
      r.minutes = nombre(b.minutes, 0, 600, 'Durée (min)'); r.repetitions = nombre(b.repetitions, 0, 500, 'Répétitions'); r.series = nombre(b.series, 0, 50, 'Séries');
      r.texte = txt(b.texte, 300);
    }
    if (t === 'variantes') { r.facile = txt(b.facile, 1000); r.difficile = txt(b.difficile, 1000); }
    if (t === 'photo') { r.photoId = txt(b.photoId, 60); r.legende = txt(b.legende, 200); r.credit = txt(b.credit, 300); }
    return r;
  };
  /* Respiration : « 4 s – 2 s – 6 s » ; durée = cycles × (inspiration + rétention + expiration) */
  C.dureeRespiration = function (b) {
    if (!b || !b.inspire || !b.expire || !b.cycles) return null;
    return b.cycles * (b.inspire + (b.retenue || 0) + b.expire);
  };
  function mmss(s) { s = Math.round(s); var m = Math.floor(s / 60), r = s % 60; return m ? m + ' min' + (r ? ' ' + (r < 10 ? '0' : '') + r + ' s' : '') : r + ' s'; }
  C.mmss = mmss;
  function virg(n) { return String(n).replace('.', ','); }
  C.texteRespiration = function (b) {
    var p = [];
    if (b.inspire && b.expire) p.push('Inspirez ' + virg(b.inspire) + ' s' + (b.retenue ? ', retenez ' + virg(b.retenue) + ' s' : '') + ', expirez ' + virg(b.expire) + ' s');
    if (b.cycles) p.push(b.cycles + ' cycle' + (b.cycles > 1 ? 's' : ''));
    var d = C.dureeRespiration(b); if (d) p.push('environ ' + mmss(d));
    return p.join(' · ');
  };
  C.texteDuree = function (b) {
    var p = [];
    if (b.minutes) p.push(virg(b.minutes) + ' min');
    if (b.repetitions) p.push((b.series ? b.series + ' × ' : '') + b.repetitions + ' répétition' + (b.repetitions > 1 ? 's' : ''));
    else if (b.series) p.push(b.series + ' série' + (b.series > 1 ? 's' : ''));
    if (b.texte) p.push(b.texte);
    return p.join(' · ');
  };
  /* Les blocs en parties simples : sert à la lecture, au livret, au texte copié et aux autres écrans */
  C.blocsVersSections = function (f) {
    var sections = [], poses = [], intro = f.intro || '';
    (f.blocs || []).forEach(function (b) {
      var T = b.titre || C.TYPES_BLOCS[b.type].nom;
      if (b.type === 'objectif') { if (b.texte) sections.push({t: T, l: [b.texte]}); }
      else if (b.type === 'materiel' || b.type === 'precautions') { if (b.lignes.length) sections.push({t: T, l: b.lignes.slice()}); }
      else if (b.type === 'etapes') { if (b.lignes.length) sections.push({t: T, l: b.lignes.slice(), o: true}); }
      else if (b.type === 'postures') { var PI = racine.PICTOS; b.poses.forEach(function (k, i) { if (poses.indexOf(k) < 0) poses.push(k); }); if (b.poses.length) sections.push({t: T, l: b.poses.map(function (k, i) { var n = PI && PI.liste[k] ? PI.liste[k].nom : k; return n + (b.legendes[i] ? ' : ' + b.legendes[i] : ''); }), o: true}); }
      else if (b.type === 'respiration') { var l = [C.texteRespiration(b)].filter(Boolean); if (b.texte) l.push(b.texte); if (l.length) sections.push({t: T, l: l}); }
      else if (b.type === 'duree') { var x = C.texteDuree(b); if (x) sections.push({t: T, l: [x]}); }
      else if (b.type === 'variantes') { var v = []; if (b.facile) v.push('Plus facile : ' + b.facile); if (b.difficile) v.push('Plus difficile : ' + b.difficile); if (v.length) sections.push({t: T, l: v}); }
      else if (b.type === 'retenir' || b.type === 'texte') { if (b.texte) sections.push({t: T || 'À retenir', l: b.texte.split('\n').filter(Boolean)}); }
      else if (b.type === 'photo') { if (b.legende || b.credit) sections.push({t: 'Photo', l: [b.legende, b.credit].filter(Boolean)}); }
    });
    return {intro: intro, sections: sections, poses: poses.slice(0, 12)};
  };
  C.MOTS_MAX = 10;
  C.lireMots = function (v) {
    var l = (Array.isArray(v) ? v : String(v || '').split(/[,;\n]/)).map(function (x) { return txt(x, 30).toLowerCase(); }).filter(Boolean);
    return l.filter(function (x, i) { return l.indexOf(x) === i; }).slice(0, C.MOTS_MAX);
  };
  /* Une fiche en blocs prête à enregistrer (avec ses parties calculées) */
  C.nettoyerFicheBlocs = function (f) {
    f = f || {};
    var titre = txt(f.titre, 120); if (!titre) throw new Error('Donnez un titre à la fiche');
    var blocs = (Array.isArray(f.blocs) ? f.blocs : []); if (blocs.length > MAX_BLOCS) throw new Error(MAX_BLOCS + ' blocs au plus');
    var r = {titre: titre, cat: (racine.CDS_CATEGORIES_FICHES || {})[f.cat] ? f.cat : 'yoga', public: txt(f.public, 120), duree: txt(f.duree, 60), intro: txt(f.intro, 1500),
      format: C.FORMATS_FICHE[f.format] ? f.format : 'A4', blocs: blocs.map(C.nettoyerBloc), mots: C.lireMots(f.mots), modele: txt(f.modele, 30)};
    if (f.source && typeof f.source === 'object') r.source = txt([f.source.titre, f.source.url].filter(Boolean).join(' — '), 400);
    else if (f.source) r.source = txt(f.source, 400);
    if (f.inspiree) r.inspiree = {url: txt(f.inspiree.url, 400), titre: txt(f.inspiree.titre, 200), date: txt(f.inspiree.date, 10)};
    var s = C.blocsVersSections(r); r.sections = s.sections; r.poses = s.poses;
    return r;
  };
  C.enregistrerFicheBlocs = function (d, f, id) {
    if (!Array.isArray(d.fiches)) d.fiches = [];
    var n = C.nettoyerFicheBlocs(f), x = id ? parId(d.fiches, id) : null;
    if (id && !x) throw new Error('Fiche introuvable');
    if (x) { Object.keys(x).forEach(function (k) { if (k !== 'id' && k !== 'remplace') delete x[k]; }); Object.assign(x, n); return x; }
    if (d.fiches.length >= 500) throw new Error('500 fiches personnelles au plus');
    n.id = C.id('fi'); n.cree = C.dateISO(new Date()); d.fiches.push(n); return n;
  };
  C.dupliquerFiche = function (d, f) {
    var c = JSON.parse(JSON.stringify(f)); delete c.id; delete c.remplace; delete c.perso; c.titre = txt(c.titre + ' (copie)', 120);
    if (!c.blocs) c.blocs = C.sectionsVersBlocs(c.sections || [], c.poses || []);
    (c.blocs || []).forEach(function (b) { delete b.id; });
    return C.enregistrerFicheBlocs(d, c);
  };
  /* Parties simples → blocs (fiche de départ à transformer, ou texte rendu par l'assistant) */
  C.sectionsVersBlocs = function (sections, poses) {
    var b = [];
    if (poses && poses.length) b.push({type: 'postures', titre: 'Les postures', poses: poses.slice(0, 12), legendes: []});
    (sections || []).forEach(function (s) {
      var t = C.sansAccents ? C.sansAccents(s.t || '') : String(s.t || '').toLowerCase(), l = (s.l || []).slice(0, MAX_LIGNES);
      if (/precaution|attention|contre.?indication|prudence/.test(t)) b.push({type: 'precautions', titre: s.t, lignes: l});
      else if (/materiel|accessoire/.test(t)) b.push({type: 'materiel', titre: s.t, lignes: l});
      else if (/retenir|essentiel|conseil/.test(t)) b.push({type: 'retenir', titre: s.t, texte: l.join('\n')});
      else if (/objectif|bienfait|pourquoi/.test(t)) b.push({type: 'objectif', titre: s.t, texte: l.join(' ')});
      else if (s.o || /etape|pas a pas|deroule|enchainement|pratique/.test(t)) b.push({type: 'etapes', titre: s.t, lignes: l});
      else b.push({type: 'texte', titre: s.t, texte: l.join('\n')});
    });
    return b.slice(0, MAX_BLOCS);
  };

  /* ================== 2. Modèles de départ (textes originaux, à relire) ================== */
  C.MODELES_FICHE = [
    {id: 'exercice', nom: 'Fiche d’exercice', f: {titre: 'Nouvel exercice', cat: 'yoga', public: 'Tous niveaux', duree: '5 min', blocs: [
      {type: 'objectif', texte: 'Ce que l’exercice apporte, en une ou deux phrases.'},
      {type: 'materiel', lignes: ['Un tapis', 'Une couverture pliée']},
      {type: 'etapes', lignes: ['Installez-vous.', 'Faites le mouvement sur l’expiration.', 'Revenez doucement.']},
      {type: 'duree', minutes: 5},
      {type: 'precautions', lignes: ['Sans douleur : la sensation d’étirement suffit.']},
      {type: 'retenir', texte: 'Le souffle reste calme du début à la fin.'}]}},
    {id: 'enchainement', nom: 'Enchaînement de postures', f: {titre: 'Petit enchaînement debout', cat: 'yoga', public: 'Tous niveaux', duree: '10 min', blocs: [
      {type: 'objectif', texte: 'Réveiller le corps et ancrer les appuis, en suivant le rythme du souffle.'},
      {type: 'postures', poses: ['montagne', 'bras_leves', 'flexion_laterale', 'arbre'], legendes: ['Trouver l’aplomb, 5 respirations', 'Inspirez en levant les bras', 'De chaque côté, sur l’expiration', 'Un pied après l’autre, regard fixe']},
      {type: 'duree', series: 3, texte: 'en enchaînant sans pause'},
      {type: 'variantes', facile: 'Arbre : gardez la pointe du pied au sol, contre la cheville.', difficile: 'Restez 8 respirations dans chaque posture.'},
      {type: 'precautions', lignes: ['Vertiges : gardez les bras plus bas et les yeux ouverts.']}]}},
    {id: 'respiration', nom: 'Exercice de respiration', f: {titre: 'Respiration carrée', cat: 'respiration', public: 'Tous', duree: '5 min', blocs: [
      {type: 'objectif', texte: 'Ralentir le souffle pour apaiser le mental avant de dormir ou après une journée chargée.'},
      {type: 'postures', poses: ['tailleur'], legendes: ['Assis, dos droit, épaules relâchées']},
      {type: 'respiration', inspire: 4, retenue: 4, expire: 4, cycles: 15, texte: 'Comptez dans la tête, sans forcer. Si la rétention gêne, raccourcissez-la.'},
      {type: 'precautions', lignes: ['Grossesse, tension non suivie, problème cardiaque : supprimez la rétention.']},
      {type: 'retenir', texte: 'Un souffle régulier vaut mieux qu’un souffle long.'}]}},
    {id: 'routine', nom: 'Routine à faire chez soi', f: {titre: 'Ma routine du matin', cat: 'yoga', public: 'Pour les adhérents, entre deux cours', duree: '10 min', blocs: [
      {type: 'texte', titre: 'Avant de commencer', texte: 'Un endroit calme, un tapis, dix minutes pour vous. Pas de performance : juste un rendez-vous avec votre corps.'},
      {type: 'postures', poses: ['chat', 'vache', 'enfant', 'pont', 'savasana'], legendes: ['5 fois, en suivant le souffle', 'En alternance avec le chat', '5 respirations', '3 montées lentes', '2 minutes de détente']},
      {type: 'duree', minutes: 10},
      {type: 'retenir', texte: 'Mieux vaut 10 minutes chaque jour qu’une heure une fois par mois.'}]}},
    {id: 'dos', nom: 'Fiche « dos »', f: {titre: 'Soulager le bas du dos', cat: 'yoga', public: 'Personnes souvent assises', duree: '10 min', blocs: [
      {type: 'objectif', texte: 'Mobiliser la colonne en douceur et relâcher les tensions du bas du dos.'},
      {type: 'materiel', lignes: ['Un tapis épais', 'Un coussin sous la tête si besoin']},
      {type: 'postures', poses: ['genoux_poitrine', 'chat', 'sphinx', 'torsion_allongee', 'enfant'], legendes: ['Bercez-vous doucement', '6 à 8 fois', 'Coudes sous les épaules', 'De chaque côté, épaules au sol', 'Pour finir']},
      {type: 'precautions', lignes: ['Douleur qui descend dans la jambe, hernie, opération récente : demandez l’avis de votre médecin.', 'Arrêtez si la douleur augmente.']},
      {type: 'variantes', facile: 'Sphinx : glissez un coussin sous le ventre.', difficile: 'Ajoutez le pont, 5 montées lentes.'}]}},
    {id: 'sommeil', nom: 'Fiche « sommeil »', f: {titre: 'Se préparer au sommeil', cat: 'relaxation', public: 'Tous', duree: '15 min', blocs: [
      {type: 'objectif', texte: 'Un petit rituel du soir pour laisser retomber la journée.'},
      {type: 'postures', poses: ['enfant', 'jambes_mur', 'savasana'], legendes: ['1 minute', '3 à 5 minutes, jambes contre le mur', 'Dans le lit ou sur le tapis']},
      {type: 'respiration', inspire: 4, expire: 8, cycles: 10, texte: 'Une expiration deux fois plus longue que l’inspiration.'},
      {type: 'retenir', texte: 'Écrans éteints une demi-heure avant, lumière douce, chambre fraîche.'}]}}
  ];
  C.nouvelleFicheDepuisModele = function (id) {
    var m = C.MODELES_FICHE.filter(function (x) { return x.id === id; })[0]; if (!m) throw new Error('Modèle inconnu');
    var f = JSON.parse(JSON.stringify(m.f)); f.modele = id; return C.nettoyerFicheBlocs(f);
  };

  /* ================== 3. Récupérer une page ou un PDF ================== */
  /* L'adresse doit être une page publique : pas d'adresse locale ni de réseau privé (box, NAS, imprimante…) */
  C.analyserAdresse = function (u) {
    u = String(u || '').trim(); if (!u) throw new Error('Collez l’adresse de la page');
    if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
    var x; try { x = new URL(u); } catch (e) { throw new Error('Adresse illisible'); }
    if (x.protocol !== 'https:' && x.protocol !== 'http:') throw new Error('Seules les adresses http et https sont acceptées');
    if (x.username || x.password) throw new Error('Adresse avec mot de passe refusée');
    var h = x.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (!h || h === 'localhost' || /\.(local|localhost|internal|lan|home|intranet)$/.test(h) || !/\./.test(h) && !/:/.test(h)) throw new Error('Adresse locale refusée');
    var ip = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ip) { var a = +ip[1], b = +ip[2]; if (a === 10 || a === 127 || a === 0 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)) throw new Error('Adresse d’un réseau privé refusée'); }
    if (/:/.test(h)) { if (h === '::1' || /^f[cd]/.test(h) || /^fe[89ab]/.test(h) || /^::ffff:/.test(h) || h === '::') throw new Error('Adresse d’un réseau privé refusée'); }
    x.hash = '';
    return x.toString();
  };
  var ENT = {amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', ucirc: 'û', ugrave: 'ù', icirc: 'î', iuml: 'ï', euml: 'ë', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', ndash: '–', mdash: '—', oelig: 'œ', Eacute: 'É', copy: '©', deg: '°', middot: '·', bull: '•', rdquo: '”', ldquo: '“'};
  C.decoderEntites = function (s) {
    return String(s || '').replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, function (m, e) {
      if (e[0] === '#') { var n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 && !(n >= 0xD800 && n <= 0xDFFF) ? String.fromCodePoint(n) : ''; }
      return ENT[e] !== undefined ? ENT[e] : m;
    });
  };
  function attr(tag, nom) { var m = tag.match(new RegExp('\\b' + nom + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i')); return m ? C.decoderEntites(m[2] != null ? m[2] : m[3] != null ? m[3] : m[4]) : ''; }
  function absolu(href, base) { try { var u = new URL(href, base); return /^https?:$/.test(u.protocol) ? u.toString() : ''; } catch (e) { return ''; } }
  C.LICENCES_LIBRES = /creativecommons\.org\/(licenses\/(by|by-sa)\/|publicdomain\/)|\bCC[ -]?(BY|0)\b|domaine public|public domain|licence ouverte|open licen[cs]e/i;
  /* Une page web → titre, texte lisible, PDF liés, auteur, licence (sans jamais afficher le HTML) */
  C.lireHTML = function (html, url) {
    html = String(html || '').slice(0, 3000000);
    var meta = function (p) { var re = new RegExp('<meta[^>]+(?:property|name)\\s*=\\s*["\']' + p + '["\'][^>]*>', 'i'), m = html.match(re); return m ? txt(attr(m[0], 'content'), 300) : ''; };
    var titre = meta('og:title') || txt(C.decoderEntites(((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/<[^>]+>/g, '')), 200);
    var h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]; if (!titre && h1) titre = txt(C.decoderEntites(h1.replace(/<[^>]+>/g, '')), 200);
    var lic = '', mlic = html.match(/<(?:a|link)[^>]+rel\s*=\s*["']?license["']?[^>]*>/i); if (mlic) lic = attr(mlic[0], 'href');
    var corps = (html.match(/<(article|main)\b[^>]*>([\s\S]*?)<\/\1>/i) || [])[2] || (html.match(/<body\b[^>]*>([\s\S]*)<\/body>/i) || [])[1] || html;
    var pdfs = [], vu = {};
    html.replace(/<a\b[^>]*href\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)[^>]*>([\s\S]*?)<\/a>/gi, function (m, h, t) {
      var href = absolu(C.decoderEntites(h.replace(/^["']|["']$/g, '')), url);
      if (href && /\.pdf(\?|#|$)/i.test(href) && !vu[href] && pdfs.length < 30) { vu[href] = 1; pdfs.push({url: href, titre: txt(C.decoderEntites(t.replace(/<[^>]+>/g, ' ')), 120) || href.split('/').pop()}); }
      return '';
    });
    var t = corps.replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<(script|style|noscript|svg|iframe|form|nav|header|footer|aside|button|select)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<li\b[^>]*>/gi, '\n• ').replace(/<h[1-6]\b[^>]*>/gi, '\n\n## ').replace(/<\/h[1-6]>/gi, '\n')
      .replace(/<(br|\/p|\/div|\/li|\/tr|\/section|\/article|\/blockquote|\/ul|\/ol|p|div|tr)\b[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, ' ');
    t = C.decoderEntites(t).replace(/[ \t\u00a0]+/g, ' ').split('\n').map(function (l) { return l.trim(); }).filter(function (l, i, a) { return l && !(l === '•' || l === '##'); }).join('\n').replace(/\n{3,}/g, '\n\n');
    var licTexte = (corps.replace(/<[^>]+>/g, ' ').match(C.LICENCES_LIBRES) || [])[0] || '';
    return {titre: titre || '', texte: t.slice(0, 60000), mots: t ? t.split(/\s+/).length : 0, auteur: meta('author') || meta('article:author'), site: meta('og:site_name') || (function () { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; } })(),
      licence: lic || licTexte, libre: !!(lic && C.LICENCES_LIBRES.test(lic)) || !!licTexte, pdfs: pdfs};
  };
  /* Texte d'un PDF récupéré (déjà extrait page par page par pdf.js) → texte propre pour la recherche */
  C.texteNettoye = function (s, n) { return String(s || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n || 60000); };
  C.TEXTE_DOC_MAX = 30000;
  /* Ranger un document récupéré dans « Mes documents » avec sa source */
  C.ajouterDocumentRecupere = function (d, x, auj) {
    if (!Array.isArray(d.documents)) d.documents = [];
    x = x || {};
    if (!x.id || !/^[\w-]{1,60}$/.test(x.id)) throw new Error('Fichier non enregistré');
    var url = C.analyserAdresse(x.url);
    var doc = {id: x.id, titre: txt(x.titre, 160) || url, cat: (racine.CDS_CATEGORIES_FICHES || {})[x.cat] ? x.cat : 'yoga', notes: txt(x.notes, 1000), taille: Math.max(0, +x.taille || 0), ajoute: x.ajoute || Date.now(),
      type: x.type === 'page' ? 'page' : 'pdf', texte: C.texteNettoye(x.texte, C.TEXTE_DOC_MAX), mots: C.lireMots(x.mots),
      source: {url: url, site: txt(x.site, 120), auteur: txt(x.auteur, 160), licence: txt(x.licence, 200), libre: !!x.libre, date: auj || C.dateISO(new Date())}};
    var deja = d.documents.filter(function (y) { return y.source && y.source.url === url; })[0];
    if (deja) throw new Error('Déjà récupéré : « ' + deja.titre + ' »');
    if (d.documents.length >= 1000) throw new Error('1 000 documents au plus');
    d.documents.push(doc); return doc;
  };
  /* Droits avant de distribuer : une fiche écrite ici ou réécrite, ou un document sous licence libre, se distribue ; un document récupéré sans licence libre reste personnel */
  C.droitsDistribution = function (x) {
    if (!x) return {ok: false, message: 'Introuvable'};
    if (x.blocs || x.sections) {
      if (x.inspiree) return {ok: true, rappel: 'Fiche réécrite à partir de « ' + (x.inspiree.titre || x.inspiree.url) + ' » : relisez-la, gardez vos propres mots et ne recopiez pas les dessins ou photos de la page d’origine.'};
      return {ok: true};
    }
    if (x.source && x.source.url) {
      if (x.source.libre) return {ok: true, mention: C.mentionSource(x), rappel: 'Document sous licence libre : la mention de l’auteur et de la licence est ajoutée au message.'};
      return {ok: false, message: 'Ce document vient de « ' + (x.source.site || x.source.url) + ' » et n’indique pas de licence libre : il est pour votre usage personnel. Pour le partager, demandez l’accord du site, ou créez votre propre fiche « inspirée » (onglet Récupérer sur Internet).'};
    }
    return {ok: true};
  };
  C.mentionSource = function (x) {
    var s = x.source || {}; return [x.titre, s.auteur ? 'par ' + s.auteur : '', s.site, s.licence ? 'licence ' + s.licence.replace(/^https?:\/\//, '') : '', s.url].filter(Boolean).join(' — ');
  };
  /* Consigne pour l'assistant : réécrire avec ses propres mots (rien ne part sur les adhérents) */
  C.promptFicheInspiree = function (src, consigne) {
    var t = C.texteNettoye(src.texte, 6000);
    return 'Tu aides une professeure de Hatha yoga. À partir du texte ci-dessous (source : ' + txt(src.titre, 120) + ', ' + txt(src.site || src.url, 120) + '), rédige une fiche d’exercice ORIGINALE, entièrement avec tes propres mots : ne recopie aucune phrase, garde seulement les idées pratiques et sûres. ' +
      'Ton simple et bienveillant, en français, pour des adultes ; ajoute des précautions de bon sens ; jamais d’avis médical. ' + (consigne ? 'Consigne : ' + txt(consigne, 300) + '. ' : '') +
      'Réponds uniquement dans ce format : une première ligne « # Titre », une ligne de présentation, puis des parties « ## Objectif », « ## Matériel », « ## Pas à pas » (lignes numérotées « 1. »), « ## Précautions », « ## À retenir », un point par ligne.\n\n--- TEXTE ---\n' + t;
  };
  /* Réponse de l'assistant → fiche en blocs (titre, présentation, parties) */
  C.lireReponseFiche = function (rep, src) {
    var l = String(rep || '').replace(/\r/g, '').split('\n'), titre = '', intro = [], reste = [], dansParties = false;
    l.forEach(function (x) {
      var s = x.trim(); if (!s) return;
      if (!titre && /^#\s+/.test(s)) { titre = s.replace(/^#\s+/, ''); return; }
      if (/^##\s*/.test(s)) dansParties = true;
      if (dansParties) reste.push(s); else intro.push(s.replace(/^\*\*|\*\*$/g, ''));
    });
    var sec = (racine.CarnetBiblio && racine.CarnetBiblio.texteVersSections ? racine.CarnetBiblio.texteVersSections : C.texteVersSections)(reste.join('\n'));
    if (!sec.length && !intro.length) throw new Error('Réponse vide de l’assistant');
    var f = {titre: titre || ('Fiche inspirée de ' + (src.titre || 'la page')).slice(0, 120), cat: 'yoga', intro: intro.join(' '), blocs: C.sectionsVersBlocs(sec.map(function (s) { s.l = s.l.map(function (x) { return x.replace(/\*\*/g, ''); }); return s; }), []),
      inspiree: {url: src.url || '', titre: src.titre || '', date: C.dateISO(new Date())}};
    return C.nettoyerFicheBlocs(f);
  };
  C.texteVersSections = function (t) {
    var r = [], cur = null;
    String(t || '').split('\n').forEach(function (l) {
      l = l.trim(); if (!l) return;
      if (/^#+\s*/.test(l)) { cur = {t: l.replace(/^#+\s*/, ''), l: [], o: false}; r.push(cur); return; }
      if (!cur) { cur = {t: 'À retenir', l: [], o: false}; r.push(cur); }
      if (/^\d+[.)]\s+/.test(l)) cur.o = true;
      cur.l.push(l.replace(/^(\d+[.)]|[-•*])\s+/, ''));
    });
    return r;
  };

  /* ================== 4. Images libres (Wikimedia Commons) ================== */
  C.adresseCommons = function (q, n) {
    q = txt(q, 100); if (!q) throw new Error('Que cherchez-vous ? (ex. « yoga posture »)');
    return 'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=' + Math.min(30, Math.max(1, n || 20)) + '&gsrsearch=' + encodeURIComponent(q + ' filetype:bitmap') + '&prop=imageinfo&iiprop=url%7Cextmetadata%7Csize&iiurlwidth=800';
  };
  function sansBalises(s) { return txt(C.decoderEntites(String(s || '').replace(/<[^>]+>/g, ' ')), 200); }
  C.LICENCES_IMAGES = /^(cc0|cc[ -]by( |-)?(sa)?( |-)?[0-9.]*|public domain|pd|domaine public)/i;
  /* Réponse de Commons → images sous licence libre seulement, avec auteur et licence */
  C.lireCommons = function (json) {
    var p = ((json || {}).query || {}).pages || {};
    return Object.keys(p).map(function (k) { return p[k]; }).filter(function (x) { return x && x.imageinfo && x.imageinfo[0]; }).map(function (x) {
      var ii = x.imageinfo[0], m = ii.extmetadata || {}, lic = sansBalises((m.LicenseShortName || {}).value), auteur = sansBalises((m.Artist || {}).value) || 'Auteur inconnu';
      var url = ii.thumburl || ii.url || '';
      return {titre: txt(String(x.title || '').replace(/^File:|^Fichier:/, '').replace(/\.[a-z]{3,4}$/i, ''), 120), url: /^https:\/\/upload\.wikimedia\.org\//.test(url) ? url : '', page: /^https:\/\/commons\.wikimedia\.org\//.test(ii.descriptionurl || '') ? ii.descriptionurl : '',
        auteur: auteur, licence: lic, libre: C.LICENCES_IMAGES.test(lic) && !/\bnc\b|\bnd\b/i.test(lic), largeur: +ii.thumbwidth || +ii.width || 0, hauteur: +ii.thumbheight || +ii.height || 0, ordre: +x.index || 0};
    }).filter(function (x) { return x.url && x.libre; }).sort(function (a, b) { return a.ordre - b.ordre; });
  };
  C.mentionCredit = function (img) { return 'Photo : ' + img.auteur + ', ' + img.licence + ', via Wikimedia Commons'; };
  C.SOURCES_LIBRES = [
    {nom: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/', quoi: 'Photos et dessins sous licence libre (recherche intégrée ci-dessus) : citer l’auteur et la licence.'},
    {nom: 'Wikipédia', url: 'https://fr.wikipedia.org/wiki/Hatha_yoga', quoi: 'Textes sous licence CC BY-SA : on peut les reprendre en citant Wikipédia et en gardant la même licence.'},
    {nom: 'Openverse', url: 'https://openverse.org/fr', quoi: 'Moteur de recherche d’images et de sons sous licence Creative Commons (vérifier « CC BY » ou « CC0 », éviter « NC » pour un usage associatif payant).'}
  ];

  /* ================== 6. Favorites, mots-clés, recherche ================== */
  C.basculerFavori = function (d, id) {
    if (!Array.isArray(d.fichesFavorites)) d.fichesFavorites = [];
    var i = d.fichesFavorites.indexOf(id);
    if (i >= 0) { d.fichesFavorites.splice(i, 1); return false; }
    if (d.fichesFavorites.length >= 500) throw new Error('500 favorites au plus');
    d.fichesFavorites.push(String(id).slice(0, 60)); return true;
  };
  C.estFavori = function (d, id) { return Array.isArray(d.fichesFavorites) && d.fichesFavorites.indexOf(id) >= 0; };
  function norm(s) { return C.sansAccents ? C.sansAccents(s) : String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  if (!C.sansAccents) C.sansAccents = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  C.texteDeFiche = function (f) {
    return [f.titre, f.public, f.duree, f.intro, (f.mots || []).join(' ')].concat((f.sections || []).map(function (s) { return s.t + ' ' + (s.l || []).join(' '); })).join(' ');
  };
  /* Recherche dans le texte (tous les mots demandés, sans accents) ; extrait autour du premier mot trouvé */
  C.chercherTexte = function (texte, q) {
    var mots = norm(q).split(/\s+/).filter(function (m) { return m.length > 1; });
    if (!mots.length) return {ok: true, extrait: ''};
    var t = norm(texte);
    if (!mots.every(function (m) { return t.indexOf(m) >= 0; })) return {ok: false};
    var i = t.indexOf(mots[0]), brut = String(texte || '');
    var a = Math.max(0, i - 50), b = Math.min(brut.length, i + mots[0].length + 70);
    return {ok: true, extrait: (a ? '…' : '') + brut.slice(a, b).replace(/\s+/g, ' ').trim() + (b < brut.length ? '…' : '')};
  };
  C.filtrerFiches = function (d, liste, o) {
    o = o || {};
    return liste.filter(function (f) {
      if (o.cat && f.cat !== o.cat) return false;
      if (o.fav && !C.estFavori(d, f.id)) return false;
      if (o.q && !C.chercherTexte(C.texteDeFiche(f), o.q).ok) return false;
      return true;
    });
  };
  C.filtrerDocuments = function (d, o) {
    o = o || {};
    return (d.documents || []).filter(function (x) {
      if (o.cat && x.cat !== o.cat) return false;
      if (o.fav && !C.estFavori(d, x.id)) return false;
      if (o.q && !C.chercherTexte([x.titre, x.notes, (x.mots || []).join(' '), x.texte, x.source ? x.source.site : ''].join(' '), o.q).ok) return false;
      return true;
    });
  };
  C.majDocument = function (d, id, x) {
    var doc = parId(d.documents || [], id); if (!doc) throw new Error('Document introuvable');
    if (x.titre !== undefined) { var t = txt(x.titre, 160); if (!t) throw new Error('Titre vide'); doc.titre = t; }
    if (x.cat !== undefined && (racine.CDS_CATEGORIES_FICHES || {})[x.cat]) doc.cat = x.cat;
    if (x.notes !== undefined) doc.notes = txt(x.notes, 1000);
    if (x.mots !== undefined) doc.mots = C.lireMots(x.mots);
    if (x.texte !== undefined) doc.texte = C.texteNettoye(x.texte, C.TEXTE_DOC_MAX);
    return doc;
  };

  /* ================== Guide, exemple, migration ================== */
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'fiche-creer'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'fiche-creer', q: 'Comment créer une fiche d’exercice ?', mots: 'fiche exercice creer createur bloc posture dessin routine respiration pdf a5', etapes: ['Ouvrez « Fiches et séances », onglet « Créer une fiche ».', 'Partez d’un modèle (exercice, enchaînement, respiration, routine, dos, sommeil) ou d’une page blanche.', 'Ajoutez, déplacez ou supprimez des blocs ; l’aperçu se met à jour.', 'Enregistrer, puis PDF A4 ou A5, ou « Envoyer » aux adhérents.'], aller: {vue: 'bibliotheque', sous: 'createur'}},
    {id: 'fiche-recuperer', q: 'Comment récupérer une fiche trouvée sur Internet ?', mots: 'internet recuperer telecharger page site pdf lien adresse fiche inspiree wikimedia image libre', etapes: ['Ouvrez « Fiches et séances », onglet « Récupérer sur Internet » (dans l’application).', 'Collez l’adresse de la page ou du PDF, puis « Récupérer ».', '« Garder pour moi » la range dans Mes documents avec sa source ; « M’en inspirer » demande à l’assistant une fiche réécrite avec ses propres mots.', 'Les documents d’autres sites restent personnels : seuls ceux sous licence libre se partagent.'], aller: {vue: 'bibliotheque', sous: 'recuperer'}});
  var exempleBase = C.exemple;
  if (exempleBase && !exempleBase.__v121) {
    C.exemple = function () {
      var d = exempleBase.apply(this, arguments);
      if (d && !(d.fiches || []).some(function (f) { return f.blocs; })) {
        var f = C.nouvelleFicheDepuisModele('dos'); f.titre = 'Soulager le bas du dos (exemple)'; f.mots = ['dos', 'maison']; f.id = C.id('fi'); f.cree = '2026-11-20';
        if (!Array.isArray(d.fiches)) d.fiches = []; d.fiches.push(f);
        d.fichesFavorites = [f.id, 'fi-salutation'];
      }
      return d;
    };
    C.exemple.__v121 = true;
  }
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v121) {
    C.migrer = function (dd) {
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object') {
        if (!Array.isArray(x.fichesFavorites)) x.fichesFavorites = [];
        x.fichesFavorites = x.fichesFavorites.filter(function (i) { return typeof i === 'string'; }).slice(0, 500);
        (x.fiches || []).forEach(function (f, i) {
          if (!f || !Array.isArray(f.blocs)) return;
          try { var n = C.nettoyerFicheBlocs(f); n.id = f.id; if (f.remplace) n.remplace = f.remplace; if (f.cree) n.cree = f.cree; x.fiches[i] = n; }
          catch (e) { delete f.blocs; }
        });
        (x.documents || []).forEach(function (doc) { if (doc && doc.mots) doc.mots = C.lireMots(doc.mots); if (doc && doc.texte) doc.texte = C.texteNettoye(doc.texte, C.TEXTE_DOC_MAX); });
      }
      return r;
    };
    C.migrer.__v121 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
