/*
 * Un chemin vers Soi — 1.27.0 : la visite parlée (interface)
 *   Une voix (celle de l'ordinateur) présente le logiciel, l'écran change de rubrique et les boutons s'allument.
 *   Proposée au premier démarrage ; case « à chaque démarrage » ; nouveautés après une mise à jour ; Aide › Visite parlée.
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS, S = window.Socle;
  if (!U || !C || !C.VISITE_CHAPITRES) return;
  var O = U.outils, esc = O.esc, SY = window.speechSynthesis || null, F = window.carnetFenetre || null;
  var V = window.CarnetV127 = {};
  var E = {chapitres: [], ch: 0, i: 0, lecture: false, minuteur: null, garde: null, mode: ''};
  function R() { return C.reglages(U.donnees()).visite; }
  function stock(k, v) { if (!S || !S.stock) return v === undefined ? null : v; if (v === undefined) return S.stock.lire(k, null); S.stock.ecrire(k, v); return v; }
  function version() { return (S && S.conf && S.conf.version) || ''; }
  function motActif() { return !!C.motFetesActif(U.donnees(), O.auj(), stock('mot-fetes') || ''); }
  V.motActif = motActif;
  function testAutomatique() { return !!(navigator.webdriver || (F && F.banc) || window.__SERIE_BAVARD__ || window.__SERIE_MODE_COMPLET); }
  function simple() { return window.CarnetV16 && CarnetV16.simple ? CarnetV16.simple() : false; }

  /* ---------- Voix ---------- */
  function voixFr() {
    if (!SY) return null;
    return C.meilleureVoix(SY.getVoices() || [], R().voix || (C.reglages(U.donnees()).enCours || {}).voix || '');
  }
  if (SY && SY.addEventListener) SY.addEventListener('voiceschanged', function () { if (E.mode === 'menu' && document.getElementById('v127-lecteur')) dessiner(); });
  V.voixDisponible = function () { return !!(SY && voixFr()); };
  function taire() { E.jeton = (E.jeton || 0) + 1; clearTimeout(E.minuteur); clearTimeout(E.garde); if (SY) try { SY.cancel(); } catch (e) { /* rien */ } }
  function dire(texte, fin) {
    taire();
    var r = R(), duree = C.dureeEtapeVisite(texte, r.vitesse), fait = false;
    var suite = function () { if (fait) return; fait = true; clearTimeout(E.garde); E.minuteur = setTimeout(fin, 700); };
    var v = r.son !== false ? voixFr() : null;
    if (v) {
      /* phrase par phrase, avec un temps de respiration entre elles : la voix paraît plus humaine */
      var ph = C.phrasesVoix(texte), k = 0, jeton = E.jeton = (E.jeton || 0) + 1, vit = Math.max(0.6, Math.min(1.6, +r.vitesse || 1)) * 0.95;
      var phrase = function () {
        if (jeton !== E.jeton) return;
        if (k >= ph.length) return suite();
        var x = ph[k++], u = new SpeechSynthesisUtterance(x.texte);
        try { u.voice = v; } catch (e) { /* voix non reconnue : celle par défaut, en français */ }
        u.lang = v.lang || 'fr-FR'; u.rate = vit; u.pitch = 1;
        u.onend = function () { if (jeton === E.jeton) E.minuteur = setTimeout(phrase, x.pause); }; u.onerror = function () { if (jeton === E.jeton) suite(); };
        try { SY.speak(u); } catch (e) { suite(); }
      };
      phrase();
      E.garde = setTimeout(suite, Math.max(duree * 2.4, 12000)); /* si la voix ne prévient pas de sa fin */
    } else E.minuteur = setTimeout(suite, duree);
  }

  /* ---------- Écran : aller à la rubrique, entourer ---------- */
  function cibleNav(vue) {
    if (simple() && C.rubriqueSimple) return document.querySelector('#nav-simple [data-rub="' + C.rubriqueSimple(vue) + '"]');
    return document.querySelector('#nav [data-vue="' + vue + '"]');
  }
  function eteindre() { document.querySelectorAll('.v127-cible').forEach(function (x) { x.classList.remove('v127-cible'); }); }
  function visible(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function montrer(et) {
    eteindre();
    if (et.vue) {
      if (et.sous) U.etat.sous[et.sous[0]] = et.sous[1];
      if (U.etat.vue !== et.vue || et.sous) { O.fermerDetail(true); U.aller(et.vue); }
    }
    if (et.ouvrir === 'adherent') { var a = (U.donnees().adherents || []).filter(function (x) { return x.statut !== 'ancien'; })[0]; if (a && U.ouvrirAdherent) U.ouvrirAdherent(a.id); }
    setTimeout(function () {
      var el = et.cible === 'nav' ? cibleNav(et.vue) : et.cible ? document.querySelector(et.cible) : null;
      if (visible(el)) { el.classList.add('v127-cible'); try { el.scrollIntoView({block: 'nearest'}); } catch (e) { /* rien */ } }
    }, 250);
  }

  /* ---------- Le lecteur ---------- */
  function panneau() {
    var p = document.getElementById('v127-lecteur');
    if (!p) { p = document.createElement('div'); p.id = 'v127-lecteur'; p.setAttribute('role', 'region'); p.setAttribute('aria-label', 'Visite parlée'); document.body.appendChild(p); p.addEventListener('click', clic); p.addEventListener('change', changement); }
    p.classList.toggle('v127-grand', simple());
    return p;
  }
  function caseDemarrage() { return '<label class="v127-coche"><input type="checkbox" data-v127="demarrage"' + (R().auDemarrage ? ' checked' : '') + '> Proposer la visite à chaque démarrage</label>'; }
  function commandes(lecture) {
    var r = R();
    return '<div class="v127-cmd"><button class="btn petit" data-v127="prec" aria-label="Étape précédente">⏮</button><button class="btn petit prim" data-v127="pause" aria-label="' + (lecture ? 'Pause' : 'Lecture') + '">' + (lecture ? '⏸ Pause' : '▶ Lire') + '</button><button class="btn petit" data-v127="suiv" aria-label="Étape suivante">⏭</button><button class="btn petit" data-v127="passer-ch" title="Ne pas écouter la fin de cette partie">Passer la partie</button>' +
      '<button class="btn petit" data-v127="son" aria-label="Son">' + (r.son !== false ? '🔊' : '🔇') + '</button>' +
      '<select data-v127="vitesse" aria-label="Vitesse de la voix">' + [[0.8, 'Lente'], [1, 'Normale'], [1.2, 'Rapide']].map(function (x) { return '<option value="' + x[0] + '"' + (Math.abs((+r.vitesse || 1) - x[0]) < 0.05 ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' +
      '<select data-v127="chapitre" aria-label="Chapitre"><option value="">Chapitres…</option>' + C.VISITE_CHAPITRES.map(function (c) { return '<option value="' + c.id + '">' + esc(c.titre) + '</option>'; }).join('') + '</select></div>';
  }
  function dessiner() {
    var p = panneau(), ch = E.chapitres[E.ch];
    if (E.mode === 'invitation') {
      var vide = !(U.donnees().adherents || []).length;
      var mot = motActif(); p.classList.toggle('v127-fete', mot);
      p.innerHTML = '<button class="v127-x" data-v127="fermer" aria-label="Fermer">✕</button>' + (mot ? '<h3>🎄 Un petit mot pour toi, ' + esc(C.prenomVisite(U.donnees())) + '</h3><p>Un message de Didier, puis une voix présente <b>Un chemin vers Soi</b>. Après chaque partie, un bouton « Suivant » mène à la suite, à votre rythme.</p>' : '<h3>🔊 Découvrir le logiciel</h3><p>Une voix présente <b>Un chemin vers Soi</b>, puis chaque partie si vous le voulez : après chacune, un bouton « Suivant » mène à la suivante. L’écran change tout seul pendant qu’elle parle.</p>') +
        (vide ? '<label class="v127-coche"><input type="checkbox" data-v127="exemple" checked> Montrer avec l’exemple fictif (il s’efface ensuite en un clic)</label>' : '') +
        (SY ? (V.voixDisponible() ? '' : '<p class="compte">Pas de voix française sur cet ordinateur : le texte s’affichera, sans le son.</p>') : '<p class="compte">Pas de voix ici : le texte s’affichera, sans le son.</p>') +
        '<div class="btns"><button class="btn prim" data-v127="presentation">' + (mot ? '▶ Écouter le message de Noël (' + C.texteDureeVisite(C.dureeAnnonceeVisite(C.chapitreMotFetes(U.donnees()), R().vitesse)) + ')' : '▶ Écouter la présentation (' + C.texteDureeVisite(C.dureeAnnonceeVisite(C.chapitreVisite('presentation'), R().vitesse)) + ')') + '</button><button class="btn" data-v127="menu">Choisir un chapitre</button><button class="btn" data-v127="fermer">Plus tard</button></div>' + caseDemarrage() + '<p class="compte">La visite reste dans Aide › Visite parlée.</p>';
      return;
    }
    if (E.mode === 'transition') {
      var f = E.fini, n = E.suivant, vit = R().vitesse;
      p.classList.toggle('v127-fete', !!(f && f.fete));
      p.innerHTML = '<button class="v127-x" data-v127="fermer" aria-label="Fermer">✕</button><h3>' + (E.passe ? '⏭ Passé : ' + esc(E.passe.titre) : '✓ ' + esc(f ? f.titre : 'Fin')) + '</h3>' +
        (n ? '<p>Ensuite : <b>' + esc(n.titre) + '</b> — ' + esc(n.resume) + ' <span class="compte">(' + C.texteDureeVisite(C.dureeAnnonceeVisite(n, vit)) + ')</span></p>' : '<p>La visite est terminée. Elle reste dans Aide › Visite parlée.</p>') +
        '<div class="btns">' + (n ? '<button class="btn prim" data-v127="suite" data-id="' + n.id + '">▶ Suivant : ' + esc(n.titre) + '</button><button class="btn" data-v127="passer" data-id="' + n.id + '" title="Ne pas écouter « ' + esc(n.titre) + ' » et proposer la partie d’après">⏭ Passer</button>' : '<button class="btn prim" data-v127="suite" data-id="">Terminer</button>') + '<button class="btn" data-v127="menu">Choisir un chapitre</button>' + (n ? '<button class="btn" data-v127="fermer">Terminer</button>' : '') + '</div>' + caseDemarrage();
      setTimeout(function () { var b = p.querySelector('[data-v127="suite"]'); if (b) try { b.focus(); } catch (e) { /* rien */ } }, 50);
      return;
    }
    if (E.mode === 'menu' || !ch) {
      p.classList.remove('v127-fete');
      var vx = SY ? (SY.getVoices() || []).filter(function (v) { return C.scoreVoix(v) >= 0; }).sort(function (a, b) { return C.scoreVoix(b) - C.scoreVoix(a) || String(a.name).localeCompare(String(b.name)); }) : [], vc = voixFr();
      p.innerHTML = '<button class="v127-x" data-v127="fermer" aria-label="Fermer">✕</button><h3>🔊 La visite parlée</h3>' + (C.hiverFetes(O.auj()) ? '<button class="v127-ch v127-ch-fete" data-v127="mot"><b>🎄 Le mot de Noël</b><small>De la part de Didier</small></button>' : '') + '<div class="v127-menu">' + C.VISITE_CHAPITRES.map(function (c, k) { if (!C.etapesVisibles(U.donnees(), c).length) return ''; return '<button class="v127-ch" data-v127="ch" data-k="' + k + '"><b>' + esc(c.titre) + '</b><small>' + esc(c.resume) + ' · ' + C.texteDureeVisite(C.dureeAnnonceeVisite(c, R().vitesse)) + '</small></button>'; }).join('') + '</div><div class="btns"><button class="btn prim" data-v127="tout">▶ Depuis le début</button></div>' +
        (vx.length ? '<div class="v127-voix"><label for="v127-voix">Voix</label><select id="v127-voix" data-v127="voix">' + vx.map(function (v) { return '<option value="' + esc(v.name) + '"' + (vc && vc.name === v.name ? ' selected' : '') + '>' + esc(v.name.replace(/^Microsoft /, '').replace(/ - French.*$/, '')) + (C.scoreVoix(v) >= 100 ? ' — naturelle' : '') + '</option>'; }).join('') + '</select><button class="btn petit" data-v127="essai-voix">Essayer</button></div>' : '<p class="compte">Pas de voix française sur cet ordinateur : la visite s’affiche en texte.</p>') + caseDemarrage();
      return;
    }
    var et = ch.etapes[E.i];
    p.classList.toggle('v127-fete', !!ch.fete);
    p.innerHTML = '<button class="v127-x" data-v127="fermer" aria-label="Fermer">✕</button><div class="v127-tete"><b>' + esc(ch.titre) + '</b><small>' + (E.i + 1) + ' / ' + ch.etapes.length + (E.chapitres.length > 1 ? ' · chapitre ' + (E.ch + 1) + ' / ' + E.chapitres.length : '') + '</small></div>' +
      '<div class="v127-barre"><span style="width:' + Math.round((E.i + 1) / ch.etapes.length * 100) + '%"></span></div>' +
      '<p class="v127-texte" aria-live="polite">' + esc(et.texte) + '</p>' + (ch.fete && E.i === ch.etapes.length - 1 ? '<p class="v127-signature">— ' + esc(C.MOT_FETES.signature) + '</p>' : '') + commandes(E.lecture) + caseDemarrage();
  }
  function jouer() {
    var ch = E.chapitres[E.ch]; if (!ch) return finir();
    var et = ch.etapes[E.i]; if (!et) return transition();
    montrer(et); dessiner();
    if (E.lecture) dire(et.texte, function () { E.i++; jouer(); });
  }
  function finir() {
    taire(); eteindre(); E.lecture = false;
    var fini = E.chapitres.map(function (c) { return c.id; });
    stock('visite-parlee-vue', 'oui'); stock('visite-parlee-version', version());
    E.chapitres = []; E.mode = fini.length === 1 && fini[0] === 'nouveautes' ? '' : 'menu';
    if (!E.mode) return V.fermer();
    dessiner();
  }
  /* Fin d'une partie : on s'arrête, avec un bouton « Suivant » vers la partie d'après */
  function transition() {
    taire(); eteindre(); E.lecture = false;
    var ch = E.chapitres[E.ch]; stock('visite-parlee-vue', 'oui'); if (!stock('visite-parlee-version')) stock('visite-parlee-version', version());
    if (ch && ch.id === 'nouveautes') return V.fermer();
    var nxId = ch ? C.chapitreSuivantVisible(U.donnees(), ch.id) : null, nx = nxId ? C.chapitreVisite(nxId) : null;
    E.mode = 'transition'; E.fini = ch; E.suivant = nx; E.passe = null;
    dessiner();
  }
  /* « Passer » : on saute la partie proposée, sans l'écouter, et on propose celle d'après */
  function passer(id) {
    taire(); eteindre(); E.lecture = false;
    var c = C.chapitreVisite(id), n = C.chapitreSuivantVisible(U.donnees(), id);
    E.mode = 'transition'; E.passe = c; E.suivant = n ? C.chapitreVisite(n) : null;
    dessiner();
  }
  V.passer = passer;
  V.lancer = function (ids) {
    taire();
    var l = (ids && ids.length ? ids : ['presentation']).map(function (id) {
      var c0 = C.chapitreVisite(id);
      if (c0 && !C.etapesVisibles(U.donnees(), c0).length) id = C.chapitreSuivantVisible(U.donnees(), id) || id;
      if (id === 'mot') { stock('mot-fetes', C.hiverFetes(O.auj()) || 'oui'); return C.chapitreMotFetes(U.donnees()); }
      if (id === 'nouveautes') return {id: 'nouveautes', titre: 'Les nouveautés', etapes: C.etapesNouveautes(window.QUALITE_JOURNAL || [], version())};
      var c = C.chapitreVisite(id); return c ? Object.assign({}, c, {etapes: C.etapesVisibles(U.donnees(), c)}) : null;
    }).filter(function (c) { return c && c.etapes.length; });
    if (!l.length) return;
    if (window.CarnetV120 && CarnetV120.fermerBienvenue) CarnetV120.fermerBienvenue();
    E.chapitres = l; E.ch = 0; E.i = 0; E.lecture = true; E.mode = 'lecture';
    jouer();
  };
  V.ouvrir = function (mode) { taire(); E.mode = mode || 'menu'; E.lecture = false; dessiner(); };
  V.fermer = function () { taire(); eteindre(); E.lecture = false; E.chapitres = []; stock('visite-parlee-vue', 'oui'); if (!stock('visite-parlee-version')) stock('visite-parlee-version', version()); var p = document.getElementById('v127-lecteur'); if (p) p.remove(); };
  V.etat = E; V._montrer = function (et) { montrer(et); }; V._decision = function () { var r = R(), dv = !!stock('visite-parlee-vue'); return C.decisionVisite({dejaVue: dv, auDemarrage: r.auDemarrage, nouveautes: r.nouveautes, version: version(), versionVue: stock('visite-parlee-version') || ''}); };
  function clic(e) {
    var b = e.target.closest('[data-v127]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
    var a = b.dataset.v127, ch = E.chapitres[E.ch];
    if (a === 'fermer') return V.fermer();
    if (a === 'presentation') {
      var ex = document.querySelector('[data-v127="exemple"]');
      if (ex && ex.checked && !(U.donnees().adherents || []).length && U.actions['charger-exemple']) U.actions['charger-exemple']({dataset: {}});
      return V.lancer([motActif() ? 'mot' : 'presentation']);
    }
    if (a === 'menu') return V.ouvrir('menu');
    if (a === 'mot') return V.lancer(['mot']);
    if (a === 'essai-voix') { E.lecture = false; return dire('Bonjour ' + C.prenomVisite(U.donnees()) + ' ! Voici la voix de la visite. Elle peut parler plus lentement, ou plus vite.', function () {}); }
    if (a === 'tout') return V.lancer(['presentation']);
    if (a === 'ch') return V.lancer([C.VISITE_CHAPITRES[+b.dataset.k].id]);
    if (a === 'pause') { E.lecture = !E.lecture; if (E.lecture) jouer(); else { taire(); dessiner(); } return; }
    if (a === 'suiv' && ch) { taire(); E.i++; if (E.i >= ch.etapes.length) return transition(); return jouer(); }
    if (a === 'passer') return passer(b.dataset.id);
    if (a === 'passer-ch') return transition();
    if (a === 'suite') { var nx = b.dataset.id; return nx ? V.lancer([nx]) : V.fermer(); }
    if (a === 'prec' && ch) { taire(); if (E.i > 0) E.i--; else if (E.ch > 0) { E.ch--; E.i = E.chapitres[E.ch].etapes.length - 1; } return jouer(); }
    if (a === 'son') { var s = R().son === false; O.modifier(function (d) { C.regler(d, 'visite.son', s); }); if (!s) taire(); if (E.lecture) jouer(); else dessiner(); }
  }
  function changement(e) {
    var t = e.target; if (!t.dataset) return;
    if (t.dataset.v127 === 'demarrage') { var v = t.checked; O.modifier(function (d) { C.regler(d, 'visite.auDemarrage', v); }, v ? 'La visite sera proposée à chaque démarrage' : 'La visite ne sera plus proposée au démarrage'); }
    if (t.dataset.v127 === 'voix') { var nv = t.value; O.modifier(function (d) { C.regler(d, 'visite.voix', nv); }, 'Voix choisie'); dire('Bonjour ' + C.prenomVisite(U.donnees()) + ', je serai votre voix pour la visite.', function () {}); return; }
    if (t.dataset.v127 === 'vitesse') { var x = +t.value; O.modifier(function (d) { C.regler(d, 'visite.vitesse', x); }); if (E.lecture) jouer(); }
    if (t.dataset.v127 === 'chapitre' && t.value) { var k = C.VISITE_CHAPITRES.map(function (c) { return c.id; }).indexOf(t.value); V.lancer([t.value]); if (k < 0) return; }
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.getElementById('v127-lecteur') && E.lecture) { E.lecture = false; taire(); dessiner(); } });

  /* ---------- Aide › Visite parlée ---------- */
  V.carteAide = function () {
    return '<div class="carte" id="v127-carte-aide"><h3>🔊 Visite parlée</h3><p>Une voix présente le logiciel et montre l’écran. Après chaque partie, un bouton « Suivant » mène à la suivante.</p><div class="btns"><button class="btn prim" data-act="v127-presentation">▶ La présentation (' + C.texteDureeVisite(C.dureeAnnonceeVisite(C.chapitreVisite('presentation'), R().vitesse)) + ')</button><button class="btn" data-act="v127-menu">Choisir un chapitre</button></div>' +
      '<label class="coche"><input type="checkbox" data-v127-aide="demarrage"' + (R().auDemarrage ? ' checked' : '') + '> Proposer la visite à chaque démarrage</label></div>';
  };
  document.addEventListener('change', function (e) { var t = e.target; if (t && t.dataset && t.dataset.v127Aide === 'demarrage') { var v = t.checked; O.modifier(function (d) { C.regler(d, 'visite.auDemarrage', v); }, v ? 'La visite sera proposée à chaque démarrage' : 'La visite ne sera plus proposée au démarrage'); } }, true);
  U.ajouterActions({'v127-presentation': function () { V.lancer(['presentation']); }, 'v127-menu': function () { V.ouvrir('menu'); }});
  /* L'ancienne visite en bulles du socle est remplacée par celle-ci */
  function marquerAncienne() { try { var m = String(version() || '1').split('.')[0] || '1'; [m, '1'].forEach(function (k) { S.stock.ecrire('visite-faite-' + k, true); }); } catch (e) { /* rien */ } }
  if (S && S.aide) { S.aide.lancerVisite = function () { V.ouvrir('menu'); }; marquerAncienne(); setTimeout(marquerAncienne, 0); }


  /* =========================================================== 1.30 : bouton « Visite » et rubriques affichées */
  function boutonVisite() {
    var r = document.getElementById('btn-recherche'); if (!r || document.getElementById('btn-visite')) return;
    var b = document.createElement('button'); b.className = 'btn'; b.id = 'btn-visite'; b.type = 'button'; b.title = 'Visite parlée : une voix présente le logiciel'; b.innerHTML = '🔊 Visite';
    b.addEventListener('click', function () { V.ouvrir('menu'); });
    r.parentNode.insertBefore(b, r);
  }
  /* Cache les rubriques décochées : menu complet, menu simple, tuiles « Plus d’outils » */
  var dernierStyle = null;
  function appliquerMasque() {
    var d = U.donnees(); if (!d) return;
    var mq = C.rubriquesMasquees(d), regles = [];
    mq.forEach(function (v) { regles.push('#nav [data-vue="' + v + '"]', '.tuile[data-v="' + v + '"]'); });
    (C.MENU_SIMPLE || []).forEach(function (m) { if (!C.rubriqueSimpleVisible(d, m.cle)) regles.push('#nav-simple [data-rub="' + m.cle + '"]'); });
    var css = regles.length ? regles.join(',\n') + ' { display: none !important; }' : '';
    if (css === dernierStyle) return; dernierStyle = css;
    var st = document.getElementById('v127-masque'); if (!st) { st = document.createElement('style'); st.id = 'v127-masque'; document.head.appendChild(st); }
    st.textContent = css;
  }
  V.appliquerMasque = appliquerMasque;
  function libellesRubriques() {
    var out = [], groupe = 'Principal';
    var nav = document.getElementById('nav'); if (!nav) return out;
    Array.prototype.forEach.call(nav.children, function (el) {
      if (el.tagName === 'H6') groupe = el.textContent.trim();
      else if (el.dataset && el.dataset.vue) out.push({vue: el.dataset.vue, titre: (el.querySelector('.txt') || el).textContent.trim(), groupe: groupe});
    });
    return out;
  }
  V.blocRubriques = function () {
    var d = U.donnees(), mq = C.rubriquesMasquees(d), l = libellesRubriques(), groupes = [];
    l.forEach(function (r) { if (groupes.indexOf(r.groupe) < 0) groupes.push(r.groupe); });
    var case_ = function (r) {
      var fixe = C.RUBRIQUES_FIXES.indexOf(r.vue) >= 0;
      return '<label class="coche v127-rub"><input type="checkbox" data-v127-rub="' + esc(r.vue) + '"' + (mq.indexOf(r.vue) < 0 ? ' checked' : '') + (fixe ? ' disabled title="Toujours affichée"' : '') + '> ' + esc(r.titre) + (fixe ? ' <small class="compte">(toujours)</small>' : '') + '</label>';
    };
    return '<div class="carte"><h3>Rubriques affichées</h3><p class="compte">Décochez les rubriques dont vous ne vous servez pas pour l’instant : elles disparaissent du menu. Rien n’est effacé, et on les retrouve en les recochant. La visite parlée n’en parle plus non plus.</p>' +
      '<div class="btns"><button class="btn" data-act="v127-tout-afficher"' + (mq.length ? '' : ' disabled') + '>Tout réafficher</button><span class="compte">' + (mq.length ? mq.length + ' rubrique(s) cachée(s)' : 'Toutes les rubriques sont affichées') + '</span></div>' +
      groupes.map(function (g) { return '<div class="section-titre">' + esc(g) + '</div><div class="v127-rubs">' + l.filter(function (r) { return r.groupe === g; }).map(case_).join('') + '</div>'; }).join('') +
      '<p class="compte">Accueil, Sauvegarde, Réglages et Aide restent toujours là. Une rubrique cachée reste accessible par « Rechercher partout ».</p></div>';
  };
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.dataset || !t.dataset.v127Rub) return;
    var vue = t.dataset.v127Rub, montrer = t.checked;
    if (O.modifier(function (d) { C.masquerRubrique(d, vue, !montrer); }, montrer ? 'Rubrique de nouveau affichée' : 'Rubrique cachée (recochez pour la retrouver)')) appliquerMasque();
  }, true);
  U.ajouterActions({'v127-tout-afficher': function () { if (O.modifier(function (d) { C.toutAfficher(d); }, 'Toutes les rubriques sont de nouveau affichées')) appliquerMasque(); }});
  function brancher130() {
    boutonVisite(); appliquerMasque();
    var vue = document.getElementById('vue');
    if (vue) new MutationObserver(function () { appliquerMasque(); }).observe(vue, {childList: true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher130); else setTimeout(brancher130, 0);


  /* =========================================================== 1.31 : la page « Les versions » */
  function dfrV(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function vueVersions() {
    var l = C.listeVersions(window.QUALITE_JOURNAL || []), v = version(), nbMaj = l.filter(function (x) { return x.majeure; }).length;
    var premier = l.length ? l[l.length - 1].date : '';
    return '<div class="carte v131-intro"><p>Toutes les versions du logiciel, de la plus récente à la plus ancienne. Une ligne par version ; « Voir le détail » donne la liste complète de ce qui a changé.</p>' +
      '<p class="compte">' + l.length + ' versions depuis le ' + esc(dfrV(premier)) + (v ? ' · version installée : <b>' + esc(v) + '</b>' : '') + '</p></div>' +
      '<ol class="v131-liste">' + l.map(function (x) {
        var ici = x.version === v;
        return '<li class="v131-v' + (ici ? ' v131-ici' : '') + (x.majeure ? '' : ' v131-petite') + '"><div class="v131-num"><b>' + esc(x.version) + '</b><small>' + esc(dfrV(x.date)) + '</small></div>' +
          '<div class="v131-corps"><div class="v131-titre">' + esc(x.titre) + (ici ? ' ' + tag('installée', 'ok') : '') + '</div>' + (x.resume ? '<div class="v131-resume">' + esc(x.resume.charAt(0).toUpperCase() + x.resume.slice(1)) + '.</div>' : '') +
          (x.lignes.length ? '<details><summary>Voir le détail (' + x.lignes.length + ')</summary><ul>' + x.lignes.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></details>' : '') + '</div></li>';
      }).join('') + '</ol>';
  }
  var tag = O.tag;
  U.ajouterVue('versions', 'Les versions', vueVersions);
  V.vueVersions = vueVersions;
  if (C.OUTILS_SIMPLES && !C.OUTILS_SIMPLES.some(function (o) { return o[0] === 'versions'; })) C.OUTILS_SIMPLES.push(['versions', 'Les versions', 'Ce qui a changé, version après version']);

  /* Réglages › Accueil */
  if (window.CarnetV15 && CarnetV15.SPEC) CarnetV15.SPEC.push(
    ['accueil', 'visite.auDemarrage', 'Proposer la visite parlée à chaque démarrage', 'Elle est proposée au premier démarrage seulement ; cochez pour la retrouver à chaque ouverture.'],
    ['accueil', 'visite.nouveautes', 'Présenter les nouveautés après une mise à jour', 'Une courte visite parlée des nouveautés de la version.'],
    ['accueil', 'visite.vitesse', 'Vitesse de la voix de la visite', '1 = normale.'],
    ['accueil', 'visite.son', 'Voix de la visite', 'Décoché : le texte s’affiche, sans le son.'],
    ['accueil', 'visite.motFetes', 'Le mot de Noël avant la visite', 'Du 1er décembre au 6 janvier, une fois par hiver.']);

  /* ---------- Au démarrage ---------- */
  function auDemarrage() {
    if (testAutomatique() && !window.__VISITE_ESSAI__) return;
    var r = R(), dejaVue = !!stock('visite-parlee-vue'), d = C.decisionVisite({dejaVue: dejaVue, auDemarrage: r.auDemarrage, nouveautes: r.nouveautes, version: version(), versionVue: stock('visite-parlee-version') || (dejaVue ? '' : null)});
    if (!dejaVue && !stock('visite-parlee-version')) { /* rien de plus : la première visite enregistrera la version */ }
    var essais = 0;
    (function attendre() {
      /* on attend que la fenêtre de bienvenue soit fermée */
      if (document.getElementById('v120-bienvenue') && essais++ < 240) return setTimeout(attendre, 500);
      if (d === 'visite') V.ouvrir('invitation');
      else if (d === 'nouveautes') { stock('visite-parlee-version', version()); V.ouvrir('nouveautes-invitation'); }
    })();
  }
  /* Invitation aux nouveautés : petite carte, un clic pour écouter */
  var dessinerBase = dessiner;
  dessiner = function () {
    if (E.mode !== 'nouveautes-invitation') return dessinerBase();
    var p = panneau();
    p.innerHTML = '<button class="v127-x" data-v127="fermer" aria-label="Fermer">✕</button><h3>✨ Nouvelle version ' + esc(version()) + '</h3><p>Écouter les nouveautés en 30 secondes ?</p><div class="btns"><button class="btn prim" data-v127="nouveautes">▶ Écouter</button><button class="btn" data-v127="fermer">Non merci</button></div>';
  };
  var clicBase = clic;
  clic = function (e) { var b = e.target.closest('[data-v127]'); if (b && b.dataset.v127 === 'nouveautes') return V.lancer(['nouveautes']); return clicBase(e); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(auDemarrage, 2500); }); else setTimeout(auDemarrage, 2500);
})();
