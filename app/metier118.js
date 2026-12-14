/*
 * Un chemin vers Soi — 1.18.0 : statistiques du site internet (sans interface, testé sous Node)
 *  1. liaison : Koko Analytics (extension WordPress, sans cookies) par le compte WordPress déjà relié ; option Google Analytics ;
 *  2. visiteurs et pages vues par jour, semaine, mois, saison, comparés à la période précédente ; visiteurs en ce moment ;
 *  3. pages les plus vues ; 4. d'où viennent les visiteurs ; 5. croisements (publications, envois, stages, adhésions), conseils ;
 *  6. historique gardé dans les données ; 7. accueil, Excel, résumé pour l'IA (chiffres seulement) ; 8. pays, villes, appareils (Google Analytics).
 * Aucune donnée sur une personne qui visite le site : seulement des totaux.
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT || !C.ajouterMois) return;
  var ISO = /^\d{4}-\d{2}-\d{2}$/, MAX_N = 1e7, MAX_JOURS_GARDES = 1100, MAX_MOIS_GARDES = 36;
  function dateOK(s) { return typeof s === 'string' && ISO.test(s) && (!C.dateValide || C.dateValide(s)); }
  function entier(x) { var n = Math.round(+x); return isFinite(n) && n >= 0 ? Math.min(n, MAX_N) : 0; }
  function txt(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 200); }
  function pct(a, b) { return b ? Math.round((a - b) / b * 100) : null; }
  function r1(x) { return Math.round((+x || 0) * 10) / 10; }
  function sansAccents(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  var JOURS_SEMAINE = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  function rangSemaine(iso) { return (new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7; }

  /* ================== Réglages ================== */
  C.REGLAGES_DEFAUT.site = {auto: true, effetJours: 3};
  C.BORNES_REGLAGES['site.effetJours'] = [1, 14, 1];
  C.SOURCES_SITE = {koko: 'Koko Analytics (extension du site)', ga: 'Google Analytics', exemple: 'Exemple fictif'};
  function etat(d) {
    var s = d.siteStats;
    if (!s || typeof s !== 'object' || Array.isArray(s)) s = d.siteStats = {};
    if (!C.SOURCES_SITE[s.source]) s.source = '';
    if (!s.jours || typeof s.jours !== 'object' || Array.isArray(s.jours)) s.jours = {};
    if (!s.mois || typeof s.mois !== 'object' || Array.isArray(s.mois)) s.mois = {};
    if (typeof s.derniere !== 'string') s.derniere = '';
    if (typeof s.propriete !== 'string' || (s.propriete && !/^properties\/\d{1,15}$/.test(s.propriete))) s.propriete = '';
    return s;
  }
  C.etatSite = etat;

  /* ================== Classement des sources et des pages ================== */
  C.CATS_SOURCE = {google: 'Google', facebook: 'Facebook', instagram: 'Instagram', moteurs: 'Autres moteurs de recherche', ia: 'Assistants IA (ChatGPT…)', messagerie: 'Messageries et mails', direct: 'Accès direct (adresse tapée, favori)', autres: 'Autres sites'};
  C.hoteSource = function (u) {
    var s = sansAccents(u).trim(); if (!s || /^\(?(direct|none|not set)\)?$/.test(s)) return '';
    return s.replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[\/?#:]/)[0].slice(0, 120);
  };
  C.categorieSource = function (u, canal) {
    var h = C.hoteSource(u), c = sansAccents(canal);
    if (!h) return c && !/direct/.test(c) && c !== '(none)' ? (/search/.test(c) ? 'moteurs' : /social/.test(c) ? 'autres' : /mail/.test(c) ? 'messagerie' : 'autres') : 'direct';
    if (/whatsapp|^wa\.me$|(^|\.)(mail|webmail)\.|gmail|outlook|telegram|messenger/.test(h)) return 'messagerie';
    if (/(^|\.)google(\.[a-z.]+)?$|^google$/.test(h)) return 'google';
    if (/(^|\.)(facebook\.com|fb\.me|fb\.com)$|^facebook$/.test(h)) return 'facebook';
    if (/(^|\.)instagram\.com$|^instagram$/.test(h)) return 'instagram';
    if (/(^|\.)(bing|duckduckgo|qwant|ecosia|yahoo|yandex|lilo|startpage|search\.brave)\.[a-z.]+$|^(bing|duckduckgo|qwant|ecosia|yahoo)$/.test(h)) return 'moteurs';
    if (/(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$|^(chatgpt|perplexity)/.test(h)) return 'ia';
    return 'autres';
  };
  C.CATS_PAGE = {accueil: 'Accueil', cours: 'Cours et planning', stages: 'Stages et ateliers', tarifs: 'Tarifs et inscription', accompagnement: 'Yoga thérapie et accompagnements', contact: 'Contact', blog: 'Articles et actualités', autres: 'Autres pages'};
  C.categoriePage = function (titre, chemin) {
    var c = String(chemin || '').replace(/^https?:\/\/[^\/]+/i, ''), t = sansAccents(titre + ' ' + c);
    if (c === '' || c === '/' || /^\/?(accueil|home)\/?$/.test(c) || /^accueil$/.test(sansAccents(titre))) return 'accueil';
    if (/contact/.test(t)) return 'contact';
    if (/tarif|prix|adhesion|inscri|bulletin/.test(t)) return 'tarifs';
    if (/stage|atelier|retraite|week-?end/.test(t)) return 'stages';
    if (/therapie|individuel|accompagnement|soin|massage/.test(t)) return 'accompagnement';
    if (/cours|planning|horaire|seance|agenda/.test(t)) return 'cours';
    if (/blog|actualite|article|\/20\d\d\//.test(t)) return 'blog';
    return 'autres';
  };

  /* ================== Lecture des réponses (Koko Analytics et Google Analytics) ================== */
  C.lireKokoJours = function (rep) {
    return (Array.isArray(rep) ? rep : []).map(function (x) { var dt = x && String(x.date || '').slice(0, 10); return dateOK(dt) ? {date: dt, v: entier(x.visitors), p: entier(x.pageviews)} : null; }).filter(Boolean);
  };
  C.lireKokoPages = function (rep) {
    return (Array.isArray(rep) ? rep : []).filter(function (x) { return x && typeof x === 'object'; }).map(function (x) {
      var c = txt(x.path || x.post_permalink || '', 300).replace(/^https?:\/\/[^\/]+/i, '') || '/';
      return {t: txt(x.post_title || x.label || c, 160), c: c, v: entier(x.visitors), p: entier(x.pageviews)};
    }).sort(function (a, b) { return b.p - a.p; }).slice(0, 50);
  };
  C.lireKokoSources = function (rep) {
    return (Array.isArray(rep) ? rep : []).filter(function (x) { return x && typeof x === 'object'; }).map(function (x) {
      var h = C.hoteSource(x.url || x.value || ''); return {nom: h || 'direct', cat: C.categorieSource(x.url || x.value || ''), v: entier(x.visitors != null ? x.visitors : x.unique_hits)};
    }).filter(function (x) { return x.nom !== 'direct'; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 50);
  };
  C.lireKokoDirect = function (rep) { var n = typeof rep === 'number' ? rep : rep && typeof rep === 'object' ? +(rep.count != null ? rep.count : rep.pageviews) : +rep; return entier(n); };
  /* Google Analytics : lignes {d: [dimensions], m: [mesures]} renvoyées par la partie « main » */
  C.lireGA = function (type, rep) {
    var l = rep && Array.isArray(rep.lignes) ? rep.lignes : [];
    var dd = function (x, i) { return txt((x.d || [])[i], 300); }, mm = function (x, i) { return entier((x.m || [])[i]); };
    switch (type) {
      case 'jours': return l.map(function (x) { var s = dd(x, 0), dt = s.length === 8 ? s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8) : s; if (!dateOK(dt)) return null; var duree = +((x.m || [])[3]); return {date: dt, v: mm(x, 0), p: mm(x, 1), s: mm(x, 2), duree: isFinite(duree) && duree >= 0 ? Math.min(Math.round(duree), 86400) : 0, n: mm(x, 4)}; }).filter(Boolean);
      case 'pages': return l.map(function (x) { var c = dd(x, 0) || '/'; return {t: dd(x, 1) || c, c: c, v: mm(x, 0), p: mm(x, 1)}; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 50);
      case 'sources': return l.map(function (x) { var h = C.hoteSource(dd(x, 0)); return {nom: h || 'direct', cat: C.categorieSource(dd(x, 0), dd(x, 1)), v: mm(x, 0)}; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 50);
      case 'pays': case 'villes': case 'appareils': return l.map(function (x) { var n = dd(x, 0); return n && n !== '(not set)' ? {nom: type === 'appareils' ? ({mobile: 'Téléphone', desktop: 'Ordinateur', tablet: 'Tablette'}[n.toLowerCase()] || n) : n, v: mm(x, 0)} : null; }).filter(Boolean).sort(function (a, b) { return b.v - a.v; }).slice(0, 30);
    }
    return [];
  };

  /* ================== Historique gardé dans les données ================== */
  C.integrerJoursSite = function (d, liste, source) {
    var s = etat(d); if (C.SOURCES_SITE[source]) s.source = source;
    (liste || []).forEach(function (x) { if (!x || !dateOK(x.date)) return; var o = {v: entier(x.v), p: entier(x.p)}; if (x.s != null) o.s = entier(x.s); if (x.duree != null) o.duree = entier(x.duree); if (x.n != null) o.n = entier(x.n); s.jours[x.date] = o; });
    var k = Object.keys(s.jours).sort(); k.slice(0, Math.max(0, k.length - MAX_JOURS_GARDES)).forEach(function (j) { delete s.jours[j]; });
    return Object.keys(s.jours).length;
  };
  var CLES_MOIS = ['pages', 'sources', 'pays', 'villes', 'appareils'];
  C.integrerMoisSite = function (d, mois, cle, liste) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mois) || CLES_MOIS.indexOf(cle) < 0) throw new Error('Mois ou rubrique inconnue');
    var s = etat(d); s.mois[mois] = s.mois[mois] || {}; s.mois[mois][cle] = (liste || []).slice(0, 50);
    var k = Object.keys(s.mois).sort(); k.slice(0, Math.max(0, k.length - MAX_MOIS_GARDES)).forEach(function (m) { delete s.mois[m]; });
  };
  /* Mois à relire : 12 mois la première fois, sinon depuis le mois de la dernière lecture (12 au plus) */
  C.moisAMettreAJour = function (d, auj) {
    var s = etat(d), courant = auj.slice(0, 7), depuis = s.derniere && s.source && s.source !== 'exemple' && Object.keys(s.jours).length ? s.derniere.slice(0, 7) : C.ajouterMois(courant + '-01', -11).slice(0, 7);
    var l = [], m = depuis < C.ajouterMois(courant + '-01', -11).slice(0, 7) ? C.ajouterMois(courant + '-01', -11).slice(0, 7) : depuis;
    while (m <= courant && l.length < 12) { l.push(m); m = C.ajouterMois(m + '-01', 1).slice(0, 7); }
    return l;
  };
  C.bornesMoisSite = function (mois, auj) {
    var du = mois + '-01', fin = C.ajouterJours(C.ajouterMois(du, 1), -1);
    return {du: du, au: auj && fin > auj ? auj : fin};
  };
  /* Adresses à demander au site (Koko Analytics) — la page les envoie par la partie « main » (seules les adresses /wp-json/ sont permises) */
  C.requetesKoko = function (site, mois, auj) {
    var base = String(site || '').replace(/\/+$/, '') + '/wp-json/koko-analytics/v1/';
    if (!/^https:\/\/[^\s\/]+/.test(base)) throw new Error('Adresse du site incorrecte');
    if (!mois || !mois.length) throw new Error('Aucun mois à lire');
    var q = [{cle: 'jours', url: base + 'stats?start_date=' + mois[0] + '-01&end_date=' + auj + '&monthly=0'}];
    mois.forEach(function (m) { var b = C.bornesMoisSite(m, auj), p = 'start_date=' + b.du + '&end_date=' + b.au + '&offset=0&limit=50'; q.push({cle: 'pages', mois: m, url: base + 'posts?' + p}, {cle: 'sources', mois: m, url: base + 'referrers?' + p}); });
    q.push({cle: 'direct', url: base + 'realtime?since=' + encodeURIComponent('-1 hour')});
    return q;
  };
  /* Rapports Google Analytics à demander : les jours d'un coup, le reste mois par mois */
  C.requetesGA = function (mois, auj) {
    if (!mois || !mois.length) throw new Error('Aucun mois à lire');
    var q = [{type: 'jours', du: mois[0] + '-01', au: auj}];
    mois.forEach(function (m) { var b = C.bornesMoisSite(m, auj); ['pages', 'sources', 'pays', 'villes', 'appareils'].forEach(function (t) { q.push({type: t, mois: m, du: b.du, au: b.au}); }); });
    return q;
  };
  C.erreurKoko = function (statut, texte) {
    var j = {}; try { j = JSON.parse(texte || '{}'); } catch (e) { j = {}; }
    if (statut === 404 && /rest_no_route/.test(j.code || texte)) return 'L’extension Koko Analytics n’est pas installée ou pas activée sur le site (Extensions › Ajouter › « Koko Analytics »).';
    if (statut === 401) return 'Le site refuse le mot de passe d’application : reliez de nouveau le site dans Publier › Comptes.';
    if (statut === 403) return 'Le site refuse l’accès aux statistiques : le compte relié dans Publier › Comptes doit être administrateur du site.';
    if (statut === 0) return 'Pas de connexion au site : vérifiez Internet.';
    return 'Le site a répondu une erreur (' + statut + ')' + (j.message ? ' : ' + txt(j.message, 120) : '');
  };

  /* ================== Périodes ================== */
  C.PERIODES_SITE = {'7j': '7 derniers jours', '30j': '30 derniers jours', mois: 'Ce mois-ci', moisPrec: 'Le mois dernier', saison: 'Cette saison', '12m': '12 derniers mois'};
  C.periodeSite = function (code, auj) {
    var du, au = auj;
    switch (code) {
      case '7j': du = C.ajouterJours(auj, -6); break;
      case 'mois': du = auj.slice(0, 7) + '-01'; break;
      case 'moisPrec': du = C.ajouterMois(auj.slice(0, 7) + '-01', -1); au = C.ajouterJours(auj.slice(0, 7) + '-01', -1); break;
      case 'saison': du = C.bornesSaison(C.saison(auj)).debut; break;
      case '12m': du = C.ajouterJours(C.ajouterMois(auj, -12), 1); break;
      default: code = '30j'; du = C.ajouterJours(auj, -29);
    }
    var n = C.ecartJours(du, au) + 1;
    return {code: code, du: du, au: au, nbJours: n, precedent: {du: C.ajouterJours(du, -n), au: C.ajouterJours(du, -1)}};
  };

  /* ================== 2-4. Les chiffres d'une période ================== */
  function somme(s, du, au) {
    var r = {v: 0, p: 0, s: 0, dureeTot: 0, dureeSessions: 0, n: 0, jours: 0};
    Object.keys(s.jours).forEach(function (j) { if (j < du || j > au) return; var x = s.jours[j]; r.v += x.v; r.p += x.p; r.jours++; if (x.s != null) { r.s += x.s; if (x.duree != null) { r.dureeTot += x.duree * x.s; r.dureeSessions += x.s; } } if (x.n != null) r.n += x.n; });
    return r;
  }
  function cumul(listes, cle) {
    var m = {}; listes.forEach(function (l) { (l || []).forEach(function (x) { var k = cle(x), o = m[k] = m[k] || Object.assign({}, x, {v: 0, p: 0}); o.v += x.v || 0; o.p += x.p || 0; }); });
    return Object.keys(m).map(function (k) { return m[k]; });
  }
  C.statsSite = function (d, opts) {
    opts = opts || {}; var auj = opts.auj || C.dateISO(new Date()), s = etat(d);
    var per = opts.du ? {du: opts.du, au: opts.au || auj, nbJours: C.ecartJours(opts.du, opts.au || auj) + 1} : C.periodeSite(opts.periode || '30j', auj);
    if (!per.precedent) per.precedent = {du: C.ajouterJours(per.du, -per.nbJours), au: C.ajouterJours(per.du, -1)};
    var a = somme(s, per.du, per.au), b = somme(s, per.precedent.du, per.precedent.au);
    var res = {source: s.source, derniere: s.derniere, du: per.du, au: per.au, nbJours: per.nbJours, aDonnees: a.jours > 0, joursConnus: a.jours,
      visiteurs: a.v, pagesVues: a.p, pagesParVisiteur: a.v ? r1(a.p / a.v) : 0, moyenneJour: a.jours ? r1(a.v / a.jours) : 0,
      precedent: {visiteurs: b.v, pagesVues: b.p, joursConnus: b.jours}, evolution: b.jours ? pct(a.v, b.v) : null, evolutionPages: b.jours ? pct(a.p, b.p) : null,
      sessions: a.s || null, dureeMoyenne: a.dureeSessions ? Math.round(a.dureeTot / a.dureeSessions) : null, nouveaux: a.s ? a.n : null, enDirect: s.enDirect && s.enDirect.quand ? s.enDirect : null};
    res.parJour = []; for (var j = per.du; j <= per.au; j = C.ajouterJours(j, 1)) { var x = s.jours[j]; res.parJour.push({date: j, v: x ? x.v : 0, p: x ? x.p : 0, connu: !!x}); if (res.parJour.length > 400) break; }
    var pm = {}; res.parJour.forEach(function (x) { var m = x.date.slice(0, 7); pm[m] = pm[m] || {mois: m, v: 0, p: 0}; pm[m].v += x.v; pm[m].p += x.p; });
    res.parMois = Object.keys(pm).sort().map(function (m) { return pm[m]; });
    var sem = JOURS_SEMAINE.map(function (n) { return {jour: n, total: 0, nb: 0}; });
    res.parJour.forEach(function (x) { if (!x.connu) return; var r = sem[rangSemaine(x.date)]; r.total += x.v; r.nb++; });
    res.joursSemaine = sem.map(function (x) { return {jour: x.jour, moyenne: x.nb ? r1(x.total / x.nb) : 0}; });
    var meilleur = res.parJour.filter(function (x) { return x.connu; }).sort(function (p, q) { return q.v - p.v || (p.date < q.date ? -1 : 1); })[0];
    res.meilleurJour = meilleur && meilleur.v ? {date: meilleur.date, v: meilleur.v} : null;
    /* Pages, sources, lieux : gardés par mois entier — on additionne les mois qui touchent la période */
    var mois = Object.keys(s.mois).filter(function (m) { return m >= per.du.slice(0, 7) && m <= per.au.slice(0, 7); }).sort();
    res.moisCouverts = mois;
    res.pages = cumul(mois.map(function (m) { return s.mois[m].pages; }), function (x) { return x.c; }).sort(function (p, q) { return q.p - p.p; }).slice(0, 20).map(function (x) { return {t: x.t, c: x.c, cat: C.categoriePage(x.t, x.c), v: x.v, p: x.p}; });
    var cp = {}; cumul(mois.map(function (m) { return s.mois[m].pages; }), function (x) { return x.c; }).forEach(function (x) { var c = C.categoriePage(x.t, x.c); cp[c] = (cp[c] || 0) + x.p; });
    var totPages = Object.keys(cp).reduce(function (t, k) { return t + cp[k]; }, 0);
    res.categoriesPages = Object.keys(cp).map(function (k) { return {cat: k, nom: C.CATS_PAGE[k], p: cp[k], part: totPages ? Math.round(cp[k] / totPages * 100) : 0}; }).sort(function (p, q) { return q.p - p.p; });
    var src = cumul(mois.map(function (m) { return s.mois[m].sources; }), function (x) { return x.nom; }).sort(function (p, q) { return q.v - p.v; });
    res.sourcesDetail = src.slice(0, 15).map(function (x) { return {nom: x.nom, cat: x.cat, v: x.v}; });
    /* La part « accès direct » : visiteurs du jour moins ceux venus d'un autre site (Koko ne compte que les sites d'origine) */
    var cs = {}; src.forEach(function (x) { cs[x.cat] = (cs[x.cat] || 0) + x.v; });
    var venus = Object.keys(cs).reduce(function (t, k) { return t + cs[k]; }, 0);
    var visMois = mois.reduce(function (t, m) { var b2 = C.bornesMoisSite(m, auj); return t + somme(s, b2.du, b2.au).v; }, 0);
    if (s.source !== 'ga' && visMois > venus) cs.direct = (cs.direct || 0) + visMois - venus;
    var totSrc = Object.keys(cs).reduce(function (t, k) { return t + cs[k]; }, 0);
    res.sources = Object.keys(cs).filter(function (k) { return cs[k] > 0; }).map(function (k) { return {cat: k, nom: C.CATS_SOURCE[k], v: cs[k], part: totSrc ? Math.round(cs[k] / totSrc * 100) : 0}; }).sort(function (p, q) { return q.v - p.v; });
    ['pays', 'villes', 'appareils'].forEach(function (k) {
      var l = cumul(mois.map(function (m) { return s.mois[m][k]; }), function (x) { return x.nom; }).sort(function (p, q) { return q.v - p.v; }), t = l.reduce(function (z, x) { return z + x.v; }, 0);
      res[k] = l.slice(0, 15).map(function (x) { return {nom: x.nom, v: x.v, part: t ? Math.round(x.v / t * 100) : 0}; });
    });
    return res;
  };
  C.visitesSemaine = function (d, auj) {
    auj = auj || C.dateISO(new Date());
    var r = C.statsSite(d, {periode: '7j', auj: auj});
    return r.aDonnees ? {v: r.visiteurs, evolution: r.evolution} : null;
  };

  /* ================== 5. Croisements ================== */
  /* Moyenne des visiteurs des N jours qui suivent (jour même compris) comparée aux 7 jours d'avant */
  function effet(s, jour, n, auj) {
    var apres = [], avant = [];
    for (var i = 0; i < n; i++) { var j = C.ajouterJours(jour, i); if (j > auj || !s.jours[j]) return null; apres.push(s.jours[j].v); }
    for (var k = 1; k <= 7; k++) { var j2 = C.ajouterJours(jour, -k); if (s.jours[j2]) avant.push(s.jours[j2].v); }
    if (avant.length < 3) return null;
    var ma = r1(apres.reduce(function (t, x) { return t + x; }, 0) / apres.length), mb = r1(avant.reduce(function (t, x) { return t + x; }, 0) / avant.length);
    return {avant: mb, apres: ma, hausse: mb ? Math.round((ma - mb) / mb * 100) : null};
  }
  function dateLocale(iso) { var t = new Date(iso); return isNaN(t) ? '' : C.dateISO(t); }
  C.datePublication = function (p) {
    var r = (p && p.rapport) || {}, l = Object.keys(r).filter(function (k) { return r[k] && /^ok/.test(r[k].etat || '') && r[k].quand; }).map(function (k) { return r[k].quand; }).sort();
    if (l.length) return dateLocale(l[0]);
    if (p && p.quand && r.site && r.site.etat === 'programme') return dateLocale(typeof p.quand === 'number' ? new Date(p.quand).toISOString() : p.quand);
    return '';
  };
  var NOMS_RESEAUX = {site: 'Article sur le site', facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok'};
  C.effetPublications = function (d, opts) {
    opts = opts || {}; var auj = opts.auj || C.dateISO(new Date()), s = etat(d), n = +C.reglages(d).site.effetJours || 3;
    var l = (d.publications || []).map(function (p) {
      var j = C.datePublication(p); if (!j || (opts.du && j < opts.du) || (opts.au && j > opts.au)) return null;
      var e = effet(s, j, n, auj); if (!e) return null;
      var rap = p.rapport || {}, res = Object.keys(NOMS_RESEAUX).filter(function (k) { return rap[k] && /^ok|^programme|^prepare/.test(rap[k].etat || ''); });
      return {id: p.id, date: j, titre: txt(p.titre || p.texte || 'Publication', 80), reseaux: res, avant: e.avant, apres: e.apres, hausse: e.hausse};
    }).filter(Boolean).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var g = {}; l.forEach(function (x) { x.reseaux.forEach(function (k) { var o = g[k] = g[k] || {reseau: k, nom: NOMS_RESEAUX[k], n: 0, total: 0, avecHausse: 0}; if (x.hausse != null) { o.n++; o.total += x.hausse; } }); });
    return {jours: n, liste: l, parReseau: Object.keys(g).map(function (k) { var o = g[k]; return {reseau: k, nom: o.nom, n: o.n, hausseMoyenne: o.n ? Math.round(o.total / o.n) : null}; }).sort(function (a, b) { return (b.hausseMoyenne || 0) - (a.hausseMoyenne || 0); })};
  };
  C.effetEnvois = function (d, opts) {
    opts = opts || {}; var auj = opts.auj || C.dateISO(new Date()), s = etat(d), n = +C.reglages(d).site.effetJours || 3;
    var l = (d.campagnes || []).map(function (c) {
      var j = dateLocale(c.date); if (!j || (opts.du && j < opts.du) || (opts.au && j > opts.au)) return null;
      var e = effet(s, j, n, auj); return e ? {id: c.id, date: j, objet: txt(c.objet, 80), moyen: c.moyen, personnes: (c.destinataires || []).length, avant: e.avant, apres: e.apres, hausse: e.hausse} : null;
    }).filter(Boolean).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var g = {}; l.forEach(function (x) { var o = g[x.moyen] = g[x.moyen] || {moyen: x.moyen, nom: (C.MOYENS || {})[x.moyen] || x.moyen, n: 0, total: 0}; if (x.hausse != null) { o.n++; o.total += x.hausse; } });
    return {jours: n, liste: l, parMoyen: Object.keys(g).map(function (k) { var o = g[k]; return {moyen: k, nom: o.nom, n: o.n, hausseMoyenne: o.n ? Math.round(o.total / o.n) : null}; }).sort(function (a, b) { return (b.hausseMoyenne || 0) - (a.hausseMoyenne || 0); })};
  };
  var MOTS_VIDES = ['stage', 'stages', 'atelier', 'ateliers', 'journee', 'week', 'weekend', 'yoga', 'hatha', 'avec', 'pour', 'dans', 'autour', 'decouverte', 'retraite'];
  C.motsCles = function (titre) { return sansAccents(titre).split(/[^a-z0-9]+/).filter(function (m) { return m.length >= 5 && MOTS_VIDES.indexOf(m) < 0; }); };
  C.stagesEtSite = function (d, opts) {
    opts = opts || {}; var auj = opts.auj || C.dateISO(new Date()), s = etat(d);
    var pages = cumul(Object.keys(s.mois).map(function (m) { return s.mois[m].pages; }), function (x) { return x.c; });
    return (d.stages || []).filter(function (st) { return st.debut && st.debut >= C.ajouterJours(auj, -365) && st.debut <= C.ajouterJours(auj, 180); }).map(function (st) {
      var mots = C.motsCles(st.titre); if (!mots.length) return null;
      var trouvees = pages.filter(function (p) { var t = sansAccents(p.t + ' ' + p.c); return mots.some(function (m) { return t.indexOf(m) >= 0; }); });
      if (!trouvees.length) return null;
      var vis = trouvees.reduce(function (t, p) { return t + p.v; }, 0), ins = (st.inscrits || []).filter(function (i) { return i && !i.annule && !i.attente; }).length;
      return {id: st.id, titre: st.titre, debut: st.debut, pages: trouvees.map(function (p) { return p.t; }).slice(0, 3), visiteurs: vis, inscrits: ins, taux: vis ? r1(ins / vis * 100) : null};
    }).filter(Boolean).sort(function (a, b) { return a.debut < b.debut ? 1 : -1; });
  };
  C.siteEtAdhesions = function (d, opts) {
    opts = opts || {}; var auj = opts.auj || C.dateISO(new Date()), s = etat(d), mois = [];
    for (var i = 11; i >= 0; i--) mois.push(C.ajouterMois(auj.slice(0, 7) + '-01', -i).slice(0, 7));
    var premiere = {}; (d.adhesions || []).forEach(function (h) { if (h.date) premiere[h.adherentId] = [premiere[h.adherentId] || h.date, h.date].sort()[0]; });
    var l = mois.map(function (m) {
      var b = C.bornesMoisSite(m, auj), v = somme(s, b.du, b.au);
      var essais = (d.adherents || []).filter(function (a) { return a.dateEssai && a.dateEssai.slice(0, 7) === m; }).length;
      var nouveaux = Object.keys(premiere).filter(function (id) { return premiere[id].slice(0, 7) === m; }).length;
      return {mois: m, visiteurs: v.v, connu: v.jours > 0, essais: essais, nouveaux: nouveaux};
    });
    var connus = l.filter(function (x) { return x.connu; }), tv = connus.reduce(function (t, x) { return t + x.visiteurs; }, 0), te = connus.reduce(function (t, x) { return t + x.essais; }, 0), tn = connus.reduce(function (t, x) { return t + x.nouveaux; }, 0);
    return {mois: l, visitesParEssai: te ? Math.round(tv / te) : null, visitesParAdherent: tn ? Math.round(tv / tn) : null};
  };
  C.conseilsSite = function (r, x) {
    x = x || {}; var c = [];
    if (!r || !r.aDonnees) return ['Pas encore de chiffres du site : reliez-le (onglet « Liaison »), puis attendez quelques jours de visites.'];
    if (r.evolution !== null && r.evolution <= -20) c.push('Les visites baissent de ' + (-r.evolution) + ' % par rapport à la période précédente : une publication ou un message aux adhérents relance souvent les visites.');
    if (r.evolution !== null && r.evolution >= 20) c.push('Les visites montent de ' + r.evolution + ' % : ce que vous avez fait récemment marche, continuez.');
    var pr = ((x.publications || {}).parReseau || []).filter(function (p) { return p.n >= 2 && p.hausseMoyenne !== null; });
    if (pr.length >= 2 && pr[0].hausseMoyenne > 0) {
      var der = pr[pr.length - 1];
      c.push(der.hausseMoyenne > 0 && pr[0].hausseMoyenne >= 2 * der.hausseMoyenne ? 'Vos publications « ' + pr[0].nom + ' » amènent ' + r1(pr[0].hausseMoyenne / der.hausseMoyenne).toString().replace('.', ',') + ' fois plus de visites que « ' + der.nom + ' ».' : 'Ce sont vos publications « ' + pr[0].nom + ' » qui amènent le plus de visites (+' + pr[0].hausseMoyenne + ' % les jours suivants).');
    }
    var js = (r.joursSemaine || []).slice().sort(function (a, b) { return b.moyenne - a.moyenne; });
    if (js.length && js[0].moyenne > 0 && js[0].moyenne >= 1.3 * (js[js.length - 1].moyenne || 0.0001)) c.push('Le site est le plus visité le ' + js[0].jour + ' : publiez la veille au soir ou ce jour-là au matin.');
    var tarifs = (r.categoriesPages || []).filter(function (p) { return p.cat === 'tarifs' || p.cat === 'contact'; }).reduce(function (t, p) { return t + p.part; }, 0);
    if (tarifs >= 15) c.push('Beaucoup de visiteurs regardent les tarifs ou la page contact (' + tarifs + ' % des pages vues) : vérifiez qu’elles sont claires, à jour, avec un bouton pour réserver une séance d’essai.');
    var g = (r.sources || []).filter(function (s) { return s.cat === 'google'; })[0], soc = (r.sources || []).filter(function (s) { return s.cat === 'facebook' || s.cat === 'instagram'; }).reduce(function (t, s) { return t + s.part; }, 0);
    if ((r.sources || []).length && (!g || g.part < 20)) c.push('Peu de visiteurs arrivent par Google' + (g ? ' (' + g.part + ' %)' : '') + ' : écrivez sur le site les mots que les gens cherchent (Hatha yoga, yoga thérapie, le nom de votre ville), et une fiche « Google Business » gratuite aide beaucoup.');
    if (soc >= 30) c.push('Facebook et Instagram amènent ' + soc + ' % des visiteurs : ils comptent beaucoup pour vous.');
    var mob = (r.appareils || []).filter(function (a) { return a.nom === 'Téléphone'; })[0];
    if (mob && mob.part >= 60) c.push(mob.part + ' % des visiteurs sont sur téléphone : regardez votre site sur un téléphone pour vérifier qu’il se lit bien.');
    var ad = x.adhesions || {};
    if (ad.visitesParEssai) c.push('Il faut en moyenne ' + ad.visitesParEssai + ' visites du site pour une séance d’essai.');
    var st = (x.stages || []).filter(function (s) { return s.visiteurs >= 30 && s.taux !== null && s.taux < 5; })[0];
    if (st) c.push('La page de « ' + st.titre + ' » a été vue ' + st.visiteurs + ' fois pour ' + st.inscrits + ' inscription(s) : le prix, les dates ou le bouton d’inscription sont peut-être à revoir.');
    if (!c.length) c.push('Rien de particulier à signaler : les visites sont régulières.');
    return c;
  };
  C.analyseSite = function (d, opts) {
    opts = opts || {}; var r = C.statsSite(d, opts), o = {du: r.du, au: r.au, auj: opts.auj};
    var x = {publications: C.effetPublications(d, o), envois: C.effetEnvois(d, o), stages: C.stagesEtSite(d, o), adhesions: C.siteEtAdhesions(d, o)};
    return {stats: r, croisements: x, conseils: C.conseilsSite(r, x)};
  };

  /* ================== 7. Excel et résumé pour l'IA ================== */
  if (C.TABLEAUX_EXCEL) C.TABLEAUX_EXCEL.site = 'Statistiques du site internet';
  var excelBase = C.tableauExcel;
  if (excelBase && !excelBase.__v118) {
    C.tableauExcel = function (d, type, o, auj) {
      if (type !== 'site') return excelBase.apply(this, arguments);
      auj = auj || C.dateISO(new Date()); o = o || {};
      var a = C.analyseSite(d, {periode: o.periode || '30j', auj: auj}), r = a.stats, x = a.croisements, dfr = function (s) { return s ? s.split('-').reverse().join('/') : ''; };
      var f = [{nom: 'Résumé', lignes: [['Période', dfr(r.du) + ' au ' + dfr(r.au)], ['Source', C.SOURCES_SITE[r.source] || '—'], ['Visiteurs', r.visiteurs], ['Pages vues', r.pagesVues], ['Pages par visiteur', r.pagesParVisiteur], ['Moyenne par jour', r.moyenneJour], ['Évolution (%)', r.evolution === null ? '' : r.evolution]].concat(r.dureeMoyenne !== null ? [['Durée moyenne (s)', r.dureeMoyenne]] : []).concat([[], ['Conseils']]).concat(a.conseils.map(function (c) { return [c]; }))},
        {nom: 'Par jour', lignes: [['Date', 'Visiteurs', 'Pages vues']].concat(r.parJour.filter(function (j) { return j.connu; }).map(function (j) { return [dfr(j.date), j.v, j.p]; }))},
        {nom: 'Pages', lignes: [['Page', 'Adresse', 'Type', 'Visiteurs', 'Pages vues']].concat(r.pages.map(function (p) { return [p.t, p.c, C.CATS_PAGE[p.cat], p.v, p.p]; }))},
        {nom: 'Origine', lignes: [['D’où', 'Visiteurs', 'Part (%)']].concat(r.sources.map(function (s) { return [s.nom, s.v, s.part]; })).concat([[], ['Site d’origine', 'Visiteurs']]).concat(r.sourcesDetail.map(function (s) { return [s.nom, s.v]; }))},
        {nom: 'Publications', lignes: [['Date', 'Publication', 'Où', 'Visiteurs/jour avant', 'Après', 'Hausse (%)']].concat(x.publications.liste.map(function (p) { return [dfr(p.date), p.titre, p.reseaux.join(', '), p.avant, p.apres, p.hausse === null ? '' : p.hausse]; }))},
        {nom: 'Mois', lignes: [['Mois', 'Visiteurs', 'Séances d’essai', 'Nouveaux adhérents']].concat(x.adhesions.mois.filter(function (m) { return m.connu; }).map(function (m) { return [m.mois, m.visiteurs, m.essais, m.nouveaux]; }))}];
      ['pays', 'villes', 'appareils'].forEach(function (k) { if (r[k].length) f.push({nom: {pays: 'Pays', villes: 'Villes', appareils: 'Appareils'}[k], lignes: [['Nom', 'Visiteurs', 'Part (%)']].concat(r[k].map(function (z) { return [z.nom, z.v, z.part]; }))}); });
      return {fichier: 'Site internet ' + dfr(auj).replace(/\//g, '-'), feuilles: f};
    };
    C.tableauExcel.__v118 = true;
  }
  /* Pour l'assistant : uniquement des totaux, rien sur une personne */
  C.resumeSiteIA = function (a) {
    var r = a.stats, x = a.croisements;
    return ['Statistiques du site internet de l’association (période du ' + r.du + ' au ' + r.au + ', source ' + (C.SOURCES_SITE[r.source] || '?') + ') :',
      '- visiteurs : ' + r.visiteurs + ' (' + (r.evolution === null ? 'pas de comparaison' : (r.evolution >= 0 ? '+' : '') + r.evolution + ' % par rapport à la période précédente') + '), pages vues : ' + r.pagesVues + ', moyenne ' + r.moyenneJour + ' visiteurs par jour',
      '- jours de la semaine (moyenne) : ' + r.joursSemaine.map(function (j) { return j.jour + ' ' + j.moyenne; }).join(', '),
      '- pages les plus vues : ' + r.pages.slice(0, 8).map(function (p) { return p.t + ' (' + p.p + ')'; }).join(', '),
      '- origine : ' + r.sources.map(function (s) { return s.nom + ' ' + s.part + ' %'; }).join(', '),
      r.appareils.length ? '- appareils : ' + r.appareils.map(function (z) { return z.nom + ' ' + z.part + ' %'; }).join(', ') : '',
      '- effet des publications (visiteurs par jour avant → après) : ' + (x.publications.parReseau.map(function (p) { return p.nom + ' ' + (p.hausseMoyenne === null ? '?' : (p.hausseMoyenne >= 0 ? '+' : '') + p.hausseMoyenne + ' %') + ' sur ' + p.n; }).join(', ') || 'pas encore mesuré'),
      '- visites par séance d’essai : ' + (x.adhesions.visitesParEssai || 'inconnu'),
      'Donne 5 conseils concrets et simples, en français, pour une professeure de Hatha yoga qui veut plus d’élèves grâce à son site.'].filter(Boolean).join('\n');
  };

  /* ================== Comment faire ? ================== */
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'site-stats'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'site-stats', q: 'Comment voir le nombre de visites de mon site ?', mots: 'site internet visites visiteurs statistiques pages vues koko analytics google analytics audience frequentation', etapes: ['Reliez d’abord le site dans Publier › Comptes (mot de passe d’application WordPress).', 'Dans l’administration du site : Extensions › Ajouter › cherchez « Koko Analytics » › Installer › Activer.', 'Statistiques › Site internet › Liaison › « Tester et lire les chiffres ».', 'Les chiffres se mettent à jour à l’ouverture puis toutes les heures.'], aller: {vue: 'stats'}});

  /* ================== Exemple fictif (pour découvrir) ================== */
  C.exempleSite = function (d, auj) {
    var s = etat(d); s.source = 'exemple'; s.jours = {}; s.mois = {};
    var debut = C.ajouterJours(auj, -119);
    for (var i = 0; i < 120; i++) {
      var j = C.ajouterJours(debut, i), r = rangSemaine(j), base = [14, 12, 16, 11, 10, 7, 9][r] + Math.round(i / 20);
      var v = base + (i % 5), pubBonus = (i % 17 === 3) ? 12 : (i % 17 === 4 ? 7 : 0);
      s.jours[j] = {v: v + pubBonus, p: Math.round((v + pubBonus) * 1.8)};
    }
    var pages = [['Accueil', '/'], ['Les cours de Hatha yoga', '/cours/'], ['Stages et ateliers', '/stages/'], ['Tarifs', '/tarifs/'], ['Yoga thérapie', '/yoga-therapie/'], ['Contact', '/contact/']];
    var srcs = [['google.com', 40], ['l.facebook.com', 18], ['l.instagram.com', 9], ['bing.com', 3], ['chatgpt.com', 2]];
    for (var m = 0; m < 4; m++) {
      var mois = C.ajouterMois(auj.slice(0, 7) + '-01', -m).slice(0, 7);
      s.mois[mois] = {pages: pages.map(function (p, k) { return {t: p[0], c: p[1], v: [60, 30, 22, 18, 12, 8][k] - m * 2, p: [90, 45, 30, 24, 15, 10][k] - m * 2}; }),
        sources: srcs.map(function (x) { return {nom: x[0], cat: C.categorieSource(x[0]), v: x[1] - m}; })};
    }
    s.derniere = new Date().toISOString(); s.enDirect = {n: 2, quand: s.derniere};
    return s;
  };

  var exempleBase = C.exemple;
  if (exempleBase && !exempleBase.__v118) {
    C.exemple = function () { var d = exempleBase.apply(this, arguments); if (d && !(d.siteStats && d.siteStats.source)) C.exempleSite(d, C.dateISO(new Date())); return d; };
    C.exemple.__v118 = true;
  }

  /* ================== Migration (données 15) ================== */
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v118) {
    C.migrer = function (dd) {
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object') {
        var s = etat(x);
        Object.keys(s.jours).forEach(function (j) { var o = s.jours[j]; if (!dateOK(j) || !o || typeof o !== 'object') { delete s.jours[j]; return; } o.v = entier(o.v); o.p = entier(o.p); });
        Object.keys(s.mois).forEach(function (m) {
          var o = s.mois[m]; if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m) || !o || typeof o !== 'object') { delete s.mois[m]; return; }
          Object.keys(o).forEach(function (k) { if (CLES_MOIS.indexOf(k) < 0 || !Array.isArray(o[k])) { delete o[k]; return; } o[k] = o[k].filter(function (z) { return z && typeof z === 'object'; }).slice(0, 50).map(function (z) { var n = {v: entier(z.v)}; if (k === 'pages') { n.t = txt(z.t, 160); n.c = txt(z.c, 300); n.p = entier(z.p); } else { n.nom = txt(z.nom, 120); if (k === 'sources') n.cat = C.CATS_SOURCE[z.cat] ? z.cat : 'autres'; } return n; }); });
        });
        if (s.enDirect && (typeof s.enDirect !== 'object' || typeof s.enDirect.quand !== 'string')) delete s.enDirect;
        if (typeof s.erreur !== 'string') s.erreur = '';
        x.version = C.VERSION_DONNEES;
      }
      return r;
    };
    C.migrer.__v118 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
