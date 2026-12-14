/*
 * Un chemin vers Soi — version 1.6 : simple pour les débutants
 * ------------------------------------------------------------------
 * Mode simple (6 rubriques), accueil « Que voulez-vous faire ? », assistants pas à pas (adhérent, encaisser,
 * stage, rentrée), mise en route au premier lancement, visite guidée, bulles d'aide, « Comment faire ? »,
 * Annuler, formulaires plus clairs, rien de perdu, mode entraînement, « Besoin d'aide ? », fiche d'essai.
 */
(function () {
  'use strict';
  var U = window.CarnetUI, V15 = window.CarnetV15; if (!U || !V15) return;
  var O = U.outils, esc = O.esc, S = window.Socle, M = window.carnetMateriel || null;
  var D = function () { return U.donnees(); };
  var R = function () { return CDS.reglages(D()); };
  var V = window.CarnetV16 = {};
  var fenetre = V15.fenetre, fermer = V15.fermer;
  function stock(k, v) { try { if (arguments.length > 1) S.stock.ecrire('carnet-' + k, v); return S.stock.lire('carnet-' + k, null); } catch (e) { return null; } }
  var eur = function (n) { return CDS.euros(n); };

  /* ================== Icônes au trait ================== */
  var I = {
    pointer: '<path d="M5 12.5l4.2 4.2L19 7"/><rect x="2.5" y="2.5" width="19" height="19" rx="4"/>',
    inscrire: '<circle cx="9" cy="8" r="3.6"/><path d="M2.8 20c.8-3.8 3.3-5.8 6.2-5.8 1.6 0 3 .5 4.1 1.5M18 13v7M14.5 16.5h7"/>',
    encaisser: '<rect x="2.5" y="6" width="19" height="13" rx="2"/><circle cx="12" cy="12.5" r="2.6"/><path d="M6 9.5v.01M18 15.5v.01"/>',
    prevenir: '<path d="M3 6h18v12H3z"/><path d="M3 7l9 6 9-6"/>',
    imprimer: '<path d="M7 8V3h10v5M7 17H4.5A1.5 1.5 0 0 1 3 15.5v-6A1.5 1.5 0 0 1 4.5 8h15A1.5 1.5 0 0 1 21 9.5v6a1.5 1.5 0 0 1-1.5 1.5H17"/><path d="M7 13h10v8H7z"/>',
    scanner: '<path d="M3 15h18v4.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5z"/><path d="M5 15l2-9h10l2 9M7 18h4"/>',
    stage: '<path d="M3 20l6.5-11 4 6 2.5-3.5L21 20z"/><circle cx="17" cy="6" r="2"/>',
    rentree: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8.5 15l2.2 2.2L15.5 13"/>',
    accueil: '<path d="M12 19c-2.6-3-2.4-7.6 0-10.6 2.4 3 2.6 7.6 0 10.6z"/><path d="M12 19c-4.2-.6-6.8-3.8-7-7.2 3.4.7 5.9 3.4 7 7.2zM12 19c4.2-.6 6.8-3.8 7-7.2-3.4.7-5.9 3.4-7 7.2z"/><path d="M6 21.5h12"/>',
    planning: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h3M8 17h6"/>',
    adherents: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.7 3.4-5.5 6.5-5.5s5.7 1.8 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.5c2.6.2 4.3 1.9 5 5"/>',
    paiements: '<rect x="2.5" y="6" width="19" height="13" rx="2"/><path d="M2.5 10.5h19M6.5 15h4"/>',
    communication: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    outils: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    annuler: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    comment: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17.5v.1"/>',
    question: '<path d="M4 5h16v11H9l-5 4z"/><path d="M12 13v.01M10.2 8.6a1.9 1.9 0 1 1 2.7 1.7c-.5.2-.9.6-.9 1.2"/>',
    aide: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M5.6 5.6l3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9"/>',
    yoga: '<circle cx="12" cy="5" r="2"/><path d="M4 11c3 1 5 1 8 1s5 0 8-1M12 12v4M7 21c1.5-3 3-5 5-5s3.5 2 5 5"/>',
    mode: '<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="8" cy="12" r="3"/>'
  };
  function ico(k, cls) { return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>'; }
  V.ico = ico;

  /* ================== 1. Mode simple ================== */
  V.simple = function () { if (window.__SERIE_MODE_COMPLET) return false; return R().apparence.mode !== 'complet'; };
  function menuSimple() {
    var side = document.querySelector('.side'), nav = document.getElementById('nav'); if (!side || !nav) return;
    var ns = document.getElementById('nav-simple');
    if (!ns) { ns = document.createElement('nav'); ns.id = 'nav-simple'; nav.parentNode.insertBefore(ns, nav); ns.addEventListener('click', function (e) { var b = e.target.closest('[data-rub]'); if (!b) return; var m = CDS.MENU_SIMPLE.filter(function (x) { return x.cle === b.dataset.rub; })[0]; U.aller(m && m.vues[0] ? m.vues[0] : b.dataset.rub); }); }
    ns.innerHTML = CDS.MENU_SIMPLE.map(function (m) { return '<button data-rub="' + m.cle + '" title="' + esc(m.aide) + '">' + ico(m.cle) + '<span class="txt"><b>' + esc(m.titre) + '</b><small>' + esc(m.aide) + '</small></span></button>'; }).join('');
    var bas = side.querySelector('.bas');
    if (bas && !document.getElementById('btn-besoin-aide')) {
      bas.insertAdjacentHTML('beforeend', '<button id="btn-besoin-aide" class="besoin-aide">' + ico('aide') + '<span class="txt">Besoin d’aide ?</span></button><button id="btn-mode" class="btn-mode">' + ico('mode') + '<span class="txt" id="btn-mode-txt"></span></button>');
      document.getElementById('btn-besoin-aide').onclick = V.besoinAide;
      document.getElementById('btn-mode').onclick = function () { V.changerMode(); };
    }
  }
  V.changerMode = function (m) {
    m = m || (V.simple() ? 'complet' : 'simple');
    O.modifier(function (d) { CDS.regler(d, 'apparence.mode', m); });
    appliquerMode(); O.toast(m === 'simple' ? 'Mode simple : 6 rubriques et de gros boutons' : 'Mode complet : toutes les rubriques', 'ok');
  };
  function appliquerMode() {
    var s = V.simple(), h = document.documentElement;
    h.classList.toggle('mode-simple', s);
    var t = document.getElementById('btn-mode-txt'); if (t) t.textContent = s ? 'Passer en mode complet' : 'Revenir au mode simple';
    marquerActif();
  }
  function marquerActif() {
    var v = U.etat.vue, r = CDS.rubriqueSimple(v);
    document.querySelectorAll('#nav-simple [data-rub]').forEach(function (b) { b.classList.toggle('actif', b.dataset.rub === r); });
    var vues = ['tableau', 'adherents', 'paiements', 'association', 'stats'];
    document.documentElement.classList.toggle('sans-saison', V.simple() && vues.indexOf(v) < 0);
  }
  V.marquerActif = marquerActif;
  /* « Plus d'outils » */
  function vueOutils() {
    return '<p class="compte" style="margin-top:0">Tout le reste du logiciel est ici. Rien n’est perdu : en mode complet, ces rubriques sont dans le menu de gauche.</p><div class="tuiles">' +
      CDS.OUTILS_SIMPLES.map(function (o) { return '<button class="tuile" data-act="v15-aller" data-v="' + o[0] + '"><b>' + esc(o[1]) + '</b><span>' + esc(o[2]) + '</span></button>'; }).join('') +
      '<button class="tuile" data-act="v16-mode"><b>Mode complet</b><span>Afficher toutes les rubriques dans le menu</span></button></div>';
  }
  U.ajouterVue('outils', 'Plus d’outils', vueOutils);

  /* ================== 2. Accueil « Que voulez-vous faire ? » ================== */
  var ACTIONS = [
    ['pointer', 'Pointer le cours du jour', 'Cocher les présents', 'v16-pointer-jour'],
    ['inscrire', 'Inscrire une personne', 'Nouvelle adhérente, nouvel adhérent', 'v16-assistant', 'adherent'],
    ['encaisser', 'Encaisser un paiement', 'Adhésion, carte, séance, don', 'v16-assistant', 'encaisser'],
    ['prevenir', 'Prévenir les adhérents', 'Message, rappel, annulation', 'v15-aller', 'communication'],
    ['imprimer', 'Imprimer', 'Ce qui est à l’écran', 'v15-imprimer'],
    ['scanner', 'Scanner une feuille', 'Fiche signée, certificat…', 'v15-numeriser'],
    ['stage', 'Nouveau stage', 'Ou un atelier', 'v16-assistant', 'stage'],
    ['rentree', 'Préparer la rentrée', 'Toutes les séances de la saison', 'v16-assistant', 'rentree']
  ];
  V.blocActions = function () {
    return '<section class="actions16" aria-label="Que voulez-vous faire ?"><h2>Que voulez-vous faire ?</h2><div class="actions16-grille">' + ACTIONS.map(function (a) {
      return '<button class="action16" data-act="' + a[3] + '"' + (a[4] ? (a[3] === 'v15-aller' ? ' data-v="' + a[4] + '"' : ' data-k="' + a[4] + '"') : '') + '>' + ico(a[0], 'ico16') + '<b>' + esc(a[1]) + '</b><span>' + esc(a[2]) + '</span></button>';
    }).join('') + '</div><p class="compte actions16-aide">Une question ? <button class="lien-btn" data-act="v16-comment">Comment faire…</button></p></section>';
  };
  function pointerDuJour() {
    var d = D(), auj = O.auj();
    try { CDS.genererSeances(d, auj, CDS.ajouterJours(auj, 7)); } catch (e) { /* rien */ }
    var h = function (s) { return CDS.heureSeance(d, s); };
    var duJour = d.seances.filter(function (s) { return !s.annulee && s.date === auj; }).sort(function (a, b) { return h(a).localeCompare(h(b)); });
    if (duJour.length === 1) return U.actions['v15-pointage']({dataset: {s: duJour[0].id}});
    if (duJour.length > 1) {
      var f = fenetre('Quel cours pointer ?', '<div class="tuiles">' + duJour.map(function (s) { var c = CDS.parId(d.cours, s.coursId) || {}, l = CDS.parId(d.lieux, c.lieuId) || {}; return '<button class="tuile" data-s="' + s.id + '"><b>' + esc(h(s)) + ' — ' + esc(c.nom || 'Cours') + '</b><span>' + esc(l.nom || '') + '</span></button>'; }).join('') + '</div>', 'petite');
      f.querySelector('.tuiles').onclick = function (e) { var b = e.target.closest('[data-s]'); if (!b) return; fermer(f); U.actions['v15-pointage']({dataset: {s: b.dataset.s}}); };
      return;
    }
    var passe = d.seances.filter(function (s) { return !s.annulee && s.date < auj; }).sort(function (a, b) { return (b.date + h(b)).localeCompare(a.date + h(a)); })[0];
    var f2 = fenetre('Pas de cours aujourd’hui', '<p>Il n’y a pas de cours prévu aujourd’hui.</p>' + (passe ? '<p>Le dernier cours était le <b>' + esc(CDS.dateFR(passe.date)) + '</b>.</p><div class="btns"><button class="btn prim" data-s="' + passe.id + '">Pointer ce cours</button><button class="btn" data-v15-aller="planning">Voir le planning</button></div>' : '<div class="btns"><button class="btn prim" data-v15-aller="planning">Voir le planning</button></div>'), 'petite');
    var b2 = f2.querySelector('[data-s]'); if (b2) b2.onclick = function () { fermer(f2); U.actions['v15-pointage']({dataset: {s: b2.dataset.s}}); };
  }

  /* ================== 4. Assistants pas à pas ================== */
  function ch(k, label, val, o) {
    o = o || {}; var t = o.type || 'text';
    var ctl = t === 'textarea' ? '<textarea data-a="' + k + '" rows="3" placeholder="' + esc(o.ph || '') + '">' + esc(val == null ? '' : val) + '</textarea>'
      : t === 'select' ? '<select data-a="' + k + '">' + o.options + '</select>'
      : '<input data-a="' + k + '" type="' + t + '" value="' + esc(val == null ? '' : val) + '" placeholder="' + esc(o.ph || '') + '"' + (o.mode ? ' inputmode="' + o.mode + '"' : '') + (t === 'date' ? '' : ' autocomplete="off"') + '>';
    return '<div class="champ as-champ" data-champ="' + k + '"><label>' + esc(label) + (o.req ? ' <span class="oblig" title="obligatoire">*</span>' : ' <small class="compte">(facultatif)</small>') + '</label>' + ctl + (o.aide ? '<small class="compte">' + esc(o.aide) + '</small>' : '') + '</div>';
  }
  function tuiles(k, choix, cur, petites) {
    return '<div class="as-tuiles' + (petites ? ' petites' : '') + '" data-tuiles="' + k + '">' + Object.keys(choix).map(function (c) { var x = choix[c], titre = typeof x === 'string' ? x : x[0], sous = typeof x === 'string' ? '' : x[1]; return '<button type="button" class="as-tuile' + (String(cur) === c ? ' choisie' : '') + '" data-val="' + esc(c) + '" aria-pressed="' + (String(cur) === c) + '"><b>' + esc(titre) + '</b>' + (sous ? '<span>' + esc(sous) + '</span>' : '') + '</button>'; }).join('') + '</div><span class="msg-tuiles" data-msg="' + k + '"></span>';
  }
  function lire(z, v) {
    z.querySelectorAll('[data-a]').forEach(function (el) { v[el.dataset.a] = el.type === 'checkbox' ? el.checked : el.value; });
    z.querySelectorAll('[data-tuiles]').forEach(function (t) { var s = t.querySelector('.choisie'); v[t.dataset.tuiles] = s ? s.dataset.val : (v[t.dataset.tuiles] || ''); });
    return v;
  }
  function erreurs(z, e) {
    z.querySelectorAll('.as-champ.erreur').forEach(function (c) { c.classList.remove('erreur'); var m = c.querySelector('.msg'); if (m) m.remove(); });
    z.querySelectorAll('.msg-tuiles').forEach(function (m) { m.textContent = ''; });
    var premier = null;
    Object.keys(e).forEach(function (k) {
      var c = z.querySelector('[data-champ="' + k + '"]'), mt = z.querySelector('[data-msg="' + k + '"]');
      if (c) { c.classList.add('erreur'); var s = document.createElement('span'); s.className = 'msg'; s.textContent = e[k]; c.appendChild(s); premier = premier || c.querySelector('input,select,textarea'); }
      else if (mt) { mt.textContent = e[k]; premier = premier || mt.previousElementSibling.querySelector('button'); }
    });
    if (premier) premier.focus();
    return Object.keys(e).length > 0;
  }
  V.assistant = function (o) {
    var v = o.depart || {}, i = 0;
    var f = fenetre(o.titre, '<div class="as-progres"><div class="as-barre"><span></span></div><small></small></div><div class="as-corps"></div><div class="as-nav"></div>', 'moyenne assistant16');
    var corps = f.querySelector('.as-corps');
    function visibles() { return o.etapes.filter(function (e) { return !e.sauter || !e.sauter(v); }); }
    function dessiner() {
      var l = visibles(), n = l.length + 1, e = l[i];
      f.querySelector('.as-barre span').style.width = Math.round((i + 1) / n * 100) + '%';
      f.querySelector('.as-progres small').textContent = 'Étape ' + (i + 1) + ' sur ' + n;
      corps.innerHTML = e ? '<h3>' + esc(e.titre) + '</h3>' + (e.aide ? '<p class="compte">' + esc(e.aide) + '</p>' : '') + e.html(v) : '<h3>Vérifiez avant d’enregistrer</h3><p class="compte">Rien n’est encore enregistré. Vous pouvez revenir en arrière pour corriger.</p>' + o.resume(v);
      f.querySelector('.as-nav').innerHTML = (i > 0 ? '<button class="btn grand" data-n="prec">← Précédent</button>' : '<button class="btn grand" data-v15="fermer">Abandonner</button>') + '<span class="esp"></span><button class="btn prim grand" data-n="suiv">' + (e ? 'Suivant →' : esc(o.bouton || 'Enregistrer')) + '</button>';
      var foc = corps.querySelector('input:not([type=checkbox]), textarea, select, .as-tuile.choisie, .as-tuile'); if (foc) setTimeout(function () { foc.focus(); }, 20);
      if (e && e.apres) e.apres(corps, v);
    }
    function suivant() {
      var l = visibles(), e = l[i];
      if (e) { lire(corps, v); var er = e.verifier ? e.verifier(v) : {}; if (erreurs(corps, er)) { if (e.surErreur) e.surErreur(corps, v); return; } i++; dessiner(); return; }
      var res; try { res = O.modifier(function (d) { res = o.fin(d, v); }); } catch (x) { O.toast(x.message, 'bad'); return; }
      if (res === false) return;
      fermer(f); if (o.apres) o.apres(v);
    }
    corps.addEventListener('click', function (e) {
      var t = e.target.closest('.as-tuile'); if (!t) return;
      var g = t.parentNode; g.querySelectorAll('.as-tuile').forEach(function (x) { x.classList.toggle('choisie', x === t); x.setAttribute('aria-pressed', String(x === t)); });
      lire(corps, v); var l = visibles(), et = l[i]; if (et && et.surChoix) { et.surChoix(g.dataset.tuiles, t.dataset.val, v, corps); }
    });
    f.querySelector('.as-nav').addEventListener('click', function (e) { var b = e.target.closest('[data-n]'); if (!b) return; if (b.dataset.n === 'prec') { lire(corps, v); i = Math.max(0, i - 1); dessiner(); } else suivant(); });
    corps.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && !e.target.closest('.as-tuile')) { e.preventDefault(); suivant(); } });
    f._v = v; dessiner(); return f;
  };
  function resumeLignes(l) { return '<dl class="as-resume">' + l.filter(function (x) { return x && x[1] !== '' && x[1] != null; }).map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>'; }
  var MODES = {especes: ['Espèces', ''], cheque: ['Chèque', ''], virement: ['Virement', ''], enligne: ['En ligne', 'HelloAsso']};

  var ASSISTANTS = {
    adherent: function () {
      var d = D(), t = d.asso.tarifs;
      return {titre: 'Inscrire une personne', bouton: 'Enregistrer la personne', depart: {adhesion: 'non', carte: 'aucune', essai: 'non', modeAdhesion: '', modeCarte: ''},
        etapes: [
          {titre: 'Comment s’appelle-t-elle ?', html: function (v) { return '<div class="ligne2">' + ch('prenom', 'Prénom', v.prenom, {req: true, ph: 'Ex. : Claire'}) + ch('nom', 'Nom de famille', v.nom, {req: true, ph: 'Ex. : Martin'}) + '</div><div id="as-doublon"></div>'; },
            verifier: function (v) { var e = CDS.verifierEtapeAdherent('identite', v); if (Object.keys(e).length) return e; var x = D().adherents.filter(function (a) { return CDS.nomComplet(a).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') === (v.prenom + ' ' + v.nom).trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); })[0]; if (x && !v.memeNom) { v._doublon = x.id; return {nom: CDS.nomComplet(x) + ' est déjà dans le logiciel. Ouvrez sa fiche, ou cochez « C’est une autre personne » ci-dessous.'}; } return {}; },
            surErreur: function (z, v) { this.apres(z, v); },
            apres: function (z, v) { if (v._doublon && !z.querySelector('[data-a=memeNom]')) z.querySelector('#as-doublon').innerHTML = '<label class="coche"><input type="checkbox" data-a="memeNom"' + (v.memeNom ? ' checked' : '') + '> C’est une autre personne qui porte le même nom</label> <button class="btn petit" data-ouvrir="' + v._doublon + '">Ouvrir la fiche existante</button>'; var b = z.querySelector('[data-ouvrir]'); if (b) b.onclick = function () { fermer(); U.aller('adherents', true); U.ouvrirAdherent(b.dataset.ouvrir); }; }},
          {titre: 'Comment la joindre ?', aide: 'Au moins un téléphone ou un e-mail, pour les rappels et les annulations.', html: function (v) { return '<div class="ligne2">' + ch('tel', 'Téléphone', v.tel, {type: 'tel', ph: 'Ex. : 06 12 34 56 78', mode: 'tel'}) + ch('mail', 'E-mail', v.mail, {type: 'email', ph: 'Ex. : claire@exemple.fr', mode: 'email'}) + '</div><p class="compte" style="margin-top:14px">Comment a-t-elle connu l’association ?</p>' + tuiles('connu', CDS.ORIGINES, v.connu, true); }, verifier: function (v) { return CDS.verifierEtapeAdherent('contact', v); }},
          {titre: 'Où et comment vient-elle ?', html: function (v) { return (d.lieux.length ? '<p class="compte">Son lieu de cours habituel</p>' + tuiles('lieuHabituel', d.lieux.reduce(function (m, l) { m[l.id] = l.nom; return m; }, {}), v.lieuHabituel, true) : '') + '<p class="compte" style="margin-top:14px">Vient-elle pour une séance d’essai gratuite ?</p>' + tuiles('essai', {non: ['Non', 'Elle s’inscrit pour de bon'], oui: ['Oui', 'Séance d’essai gratuite']}, v.essai); }},
          {titre: 'A-t-elle payé quelque chose aujourd’hui ?', aide: 'Vous pourrez aussi encaisser plus tard avec « Encaisser un paiement ».', sauter: function (v) { return v.essai === 'oui'; },
            html: function (v) { return '<p class="compte">Adhésion de la saison (' + eur(t.adhesion) + ')</p>' + tuiles('adhesion', {non: 'Pas maintenant', oui: 'Oui, payée'}, v.adhesion) + '<div class="as-si" data-si="adhesion"' + (v.adhesion === 'oui' ? '' : ' hidden') + '><p class="compte">Payée comment ?</p>' + tuiles('modeAdhesion', MODES, v.modeAdhesion, true) + '</div>' +
              '<p class="compte" style="margin-top:16px">Carte de séances</p>' + tuiles('carte', {aucune: 'Aucune', unite: ['Une séance', eur(t.unite)], carte5: ['5 séances', eur(t.carte5)], carte10: ['10 séances', eur(t.carte10)]}, v.carte, true) + '<div class="as-si" data-si="carte"' + (v.carte && v.carte !== 'aucune' ? '' : ' hidden') + '><p class="compte">Payée comment ?</p>' + tuiles('modeCarte', MODES, v.modeCarte, true) + '</div>'; },
            surChoix: function (k, val, v, z) { if (k === 'adhesion') z.querySelector('[data-si=adhesion]').hidden = val !== 'oui'; if (k === 'carte') z.querySelector('[data-si=carte]').hidden = val === 'aucune'; },
            verifier: function (v) { return CDS.verifierEtapeAdherent('paiement', {adhesion: v.adhesion === 'oui', modeAdhesion: v.modeAdhesion, carte: v.carte, modeCarte: v.modeCarte}); }}
        ],
        resume: function (v) {
          var l = d.lieux.filter(function (x) { return x.id === v.lieuHabituel; })[0];
          return resumeLignes([['Nom', v.prenom + ' ' + v.nom], ['Téléphone', v.tel], ['E-mail', v.mail], ['Lieu', l ? l.nom : ''], ['Séance d’essai', v.essai === 'oui' ? 'Oui (gratuite)' : ''], v.essai !== 'oui' && v.adhesion === 'oui' ? ['Adhésion', eur(t.adhesion) + ' — ' + MODES[v.modeAdhesion][0]] : null, v.essai !== 'oui' && v.carte !== 'aucune' ? [CDS.CARTES[v.carte].nom, eur(t[v.carte]) + ' — ' + MODES[v.modeCarte][0]] : null]) +
            '<label class="coche as-rgpd"><input type="checkbox" data-a="rgpd"' + (v.rgpd ? ' checked' : '') + '> Elle accepte que l’association garde ces informations (obligation légale : RGPD)</label>';
        },
        fin: function (dd, v) { lire(document.querySelector('.assistant16 .as-corps'), v); var r = CDS.creerAdherentAssistant(dd, {prenom: v.prenom, nom: v.nom, tel: v.tel, mail: v.mail, connu: v.connu, lieuHabituel: v.lieuHabituel, essai: v.essai === 'oui', adhesion: v.essai !== 'oui' && v.adhesion === 'oui', modeAdhesion: v.modeAdhesion, carte: v.essai === 'oui' ? 'aucune' : v.carte, modeCarte: v.modeCarte, rgpd: v.rgpd, memeNom: v.memeNom, date: O.auj()}); v._id = r.adherent.id; v._r = r; },
        apres: function (v) { O.toast(v.prenom + ' ' + v.nom + ' est inscrit(e)' + (v._r.paiements ? ' — ' + eur(v._r.total) + ' encaissés' : ''), 'ok'); U.aller('adherents', true); U.ouvrirAdherent(v._id); }
      };
    },
    encaisser: function (dep) {
      var d = D(), q = '';
      return {titre: 'Encaisser un paiement', bouton: 'Enregistrer le paiement', depart: Object.assign({quoi: '', mode: '', date: O.auj()}, dep || {}),
        etapes: [
          {titre: 'Qui paie ?', html: function (v) { return '<input type="search" class="as-cherche" placeholder="Tapez quelques lettres du nom…" value="' + esc(q) + '" aria-label="Chercher une personne"><div class="as-liste">' + listeGens(v) + '</div><label class="coche" style="margin-top:10px"><input type="checkbox" data-a="exterieur"' + (v.exterieur ? ' checked' : '') + '> Ce n’est pas un adhérent (don, vente…)</label><span class="msg-tuiles" data-msg="adherentId"></span>'; },
            apres: function (z, v) { var s = z.querySelector('.as-cherche'); s.oninput = function () { q = s.value; z.querySelector('.as-liste').innerHTML = listeGens(v); }; z.querySelector('.as-liste').onclick = function (e) { var b = e.target.closest('[data-id]'); if (!b) return; v.adherentId = b.dataset.id; z.querySelectorAll('.as-liste [data-id]').forEach(function (x) { x.classList.toggle('choisie', x === b); }); }; },
            verifier: function (v) { return v.exterieur || v.adherentId ? {} : {adherentId: 'Touchez le nom de la personne (ou cochez « pas un adhérent »)'}; }},
          {titre: 'Pour quoi ?', html: function (v) { var t = d.asso.tarifs, ch2 = {}; Object.keys(CDS.QUOI_ENCAISSER).forEach(function (k) { if (v.exterieur && ['don', 'autre'].indexOf(k) < 0) return; var m = CDS.montantPropose(d, k); ch2[k] = [CDS.QUOI_ENCAISSER[k], m != null ? eur(m) : '']; }); void t; return tuiles('quoi', ch2, v.quoi) + '<div style="margin-top:14px" class="ligne2">' + ch('montant', 'Montant en euros', v.montant != null && v.montant !== '' ? v.montant : (CDS.montantPropose(d, v.quoi) || ''), {mode: 'decimal', ph: 'Ex. : 60', req: true}) + '</div>'; },
            surChoix: function (k, val, v, z) { if (k === 'quoi') { var m = CDS.montantPropose(d, val); z.querySelector('[data-a=montant]').value = m != null ? String(m).replace('.', ',') : ''; } },
            verifier: function (v) { var e = {}; if (!v.quoi) e.quoi = 'Choisissez ce qui est payé'; var m = CDS.montant(v.montant); if (m == null || !(m > 0) || m > 100000) e.montant = 'Écrivez le montant en euros (ex. : 60)'; if (!e.quoi && v.quoi === 'adhesion' && v.adherentId && CDS.adhesionDe(d, v.adherentId, CDS.saison(v.date))) e.quoi = 'L’adhésion de cette saison est déjà notée pour cette personne'; return e; }},
          {titre: 'Payé comment ?', html: function (v) { return tuiles('mode', MODES, v.mode) + '<div class="as-si" data-si="cheque"' + (v.mode === 'cheque' ? '' : ' hidden') + '><div class="ligne2" style="margin-top:12px">' + ch('ref', 'Numéro du chèque', v.ref, {ph: 'Ex. : 1234567'}) + ch('banque', 'Banque', v.banque, {ph: 'Ex. : Crédit Agricole'}) + '</div></div><div class="ligne2" style="margin-top:12px">' + ch('date', 'Date du paiement', v.date, {type: 'date', req: true}) + '</div>'; },
            surChoix: function (k, val, v, z) { if (k === 'mode') z.querySelector('[data-si=cheque]').hidden = val !== 'cheque'; },
            verifier: function (v) { var e = {}; if (!v.mode) e.mode = 'Choisissez espèces, chèque, virement ou en ligne'; if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date || '')) e.date = 'Choisissez la date'; return e; }}
        ],
        resume: function (v) { var a = CDS.parId(d.adherents, v.adherentId); return resumeLignes([['Qui', v.exterieur ? 'Personne extérieure' : a ? CDS.nomComplet(a) : ''], ['Pour', CDS.QUOI_ENCAISSER[v.quoi]], ['Montant', eur(CDS.montant(v.montant))], ['Payé par', MODES[v.mode][0] + (v.ref ? ' n° ' + v.ref : '') + (v.banque ? ' — ' + v.banque : '')], ['Date', CDS.dateFR(v.date)]]); },
        fin: function (dd, v) { CDS.encaisserAssistant(dd, {adherentId: v.exterieur ? '' : v.adherentId, quoi: v.quoi, montant: v.montant, mode: v.mode, date: v.date, ref: v.ref, banque: v.banque}); },
        apres: function (v) { O.toast(eur(CDS.montant(v.montant)) + ' encaissés' + (v.mode === 'cheque' ? ' — le chèque attend dans « Chèques à déposer »' : ''), 'ok'); if (v.adherentId && !v.exterieur) { U.aller('adherents', true); U.ouvrirAdherent(v.adherentId); } }
      };
      function listeGens(v) {
        var n = q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        var l = d.adherents.filter(function (a) { return a.statut !== 'ancien' && (!n || CDS.nomComplet(a).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').indexOf(n) >= 0); }).sort(function (x, y) { return CDS.nomComplet(x).localeCompare(CDS.nomComplet(y), 'fr'); }).slice(0, 30);
        return l.length ? l.map(function (a) { var so = CDS.soldeSeances(d, a.id); return '<button type="button" class="as-personne' + (a.id === v.adherentId ? ' choisie' : '') + '" data-id="' + a.id + '"><b>' + esc(CDS.nomComplet(a)) + '</b><span>' + (so.achetees ? so.solde + ' séance(s) restante(s)' : 'pas de carte') + '</span></button>'; }).join('') : '<p class="compte">Personne ne correspond. <button class="lien-btn" data-act="v16-assistant" data-k="adherent">Inscrire une nouvelle personne</button></p>';
      }
    },
    stage: function () {
      return {titre: 'Nouveau stage ou atelier', bouton: 'Créer le stage', depart: Object.assign({type: 'stage', places: 12}, arguments[0] || {}),
        etapes: [
          {titre: 'Quel stage ?', html: function (v) { return tuiles('type', {stage: ['Un stage', 'Une ou plusieurs journées'], atelier: ['Un atelier', 'Quelques heures']}, v.type) + '<div style="margin-top:12px">' + ch('titre', 'Titre', v.titre, {req: true, ph: 'Ex. : Stage de printemps — respiration et détente'}) + '</div>'; }, verifier: function (v) { return (v.titre || '').trim() ? {} : {titre: 'Donnez un titre au stage'}; }},
          {titre: 'Quand ?', html: function (v) { return '<div class="ligne2">' + ch('debut', 'Premier jour', v.debut, {type: 'date', req: true}) + ch('fin', 'Dernier jour', v.fin, {type: 'date', aide: 'Laissez vide si c’est sur une seule journée.'}) + '</div>'; }, verifier: function (v) { var e = {}; if (!v.debut) e.debut = 'Choisissez la date du premier jour'; else if (v.fin && v.fin < v.debut) e.fin = 'Le dernier jour ne peut pas être avant le premier'; return e; }},
          {titre: 'Où, combien de places, quel prix ?', html: function (v) { return ch('lieu', 'Lieu', v.lieu, {ph: 'Ex. : Gîte de Chaloux, Simiane-la-Rotonde'}) + '<div class="ligne3">' + ch('places', 'Places', v.places, {mode: 'numeric', ph: 'Ex. : 12', req: true}) + ch('prix', 'Prix par personne (€)', v.prix, {mode: 'decimal', ph: 'Ex. : 90'}) + ch('acompte', 'Acompte (€)', v.acompte, {mode: 'decimal', ph: 'Ex. : 30'}) + '</div>'; },
            verifier: function (v) { var e = {}, p = Math.round(+String(v.places).replace(',', '.')); if (!(p >= 1 && p <= 500)) e.places = 'Un nombre entre 1 et 500'; if (v.prix !== '' && v.prix != null && CDS.montant(v.prix) == null) e.prix = 'Un prix en euros (ex. : 90)'; if (v.acompte && CDS.montant(v.acompte) == null) e.acompte = 'Un montant en euros (ex. : 30)'; return e; }},
          {titre: 'Quelques mots pour l’annonce', aide: 'Facultatif : ce texte servira pour le programme, le flyer et la publication.', html: function (v) { return ch('description', 'Description', v.description, {type: 'textarea', ph: 'Ex. : Deux jours de pratique douce, respiration et relaxation au cœur de la nature.'}); }}
        ],
        resume: function (v) { return resumeLignes([['Titre', v.titre], ['Type', v.type === 'atelier' ? 'Atelier' : 'Stage'], ['Dates', CDS.dateFR(v.debut) + (v.fin && v.fin !== v.debut ? ' au ' + CDS.dateFR(v.fin) : '')], ['Lieu', v.lieu], ['Places', v.places], ['Prix', v.prix ? eur(CDS.montant(v.prix)) : 'gratuit'], ['Acompte', v.acompte ? eur(CDS.montant(v.acompte)) : '']]); },
        fin: function (dd, v) { v._id = CDS.creerStageAssistant(dd, v).id; },
        apres: function (v) { O.toast('Stage créé : inscrivez maintenant les participants', 'ok'); U.aller('stages', true); U.ouvrirStage(v._id); }
      };
    },
    rentree: function () {
      var d = D(), cur = CDS.saison(O.auj()), suiv = (+cur.slice(0, 4) + 1) + '-' + (+cur.slice(0, 4) + 2);
      return {titre: 'Préparer la rentrée', bouton: 'Créer les séances', depart: {saison: O.auj().slice(5, 7) >= '05' && O.auj().slice(5, 7) <= '08' ? suiv : cur},
        etapes: [
          {titre: 'Vos cours de la semaine', aide: 'Les séances de toute la saison seront créées à partir de cette liste.', html: function () { return d.cours.length ? '<ul class="liste-simple">' + d.cours.map(function (c) { var l = CDS.parId(d.lieux, c.lieuId) || {}; return '<li><span><b>' + esc(CDS.JOURS[c.jour] || '') + ' ' + esc(c.debut) + '</b> — ' + esc(c.nom) + '</span><small class="compte">' + esc(l.nom || '') + ' · ' + esc(c.duree) + ' min · ' + esc(c.capacite) + ' places</small></li>'; }).join('') + '</ul><p class="compte">Pour changer un cours : « Mes cours », onglet « Cours de la semaine ».</p>' : '<div class="alerte warn"><span>Aucun cours enregistré. Ajoutez d’abord les cours de la semaine.</span></div><button class="btn" data-v15-aller="planning">Ajouter les cours</button>'; }, verifier: function () { return d.cours.length ? {} : {aucun: 'Ajoutez d’abord les cours'}; }},
          {titre: 'Pour quelle saison ?', aide: 'Les vacances scolaires (zone B, réglable dans Mes cours › Vacances) sont laissées sans cours.', html: function (v) { var c = {}; c[cur] = ['Saison ' + cur.replace('-', '–'), 'celle qui est en cours']; c[suiv] = ['Saison ' + suiv.replace('-', '–'), 'la prochaine']; return tuiles('saison', c, v.saison); }}
        ],
        resume: function (v) { var b = CDS.bornesSaison(v.saison); return resumeLignes([['Saison', v.saison.replace('-', '–')], ['Du', CDS.dateFR(b.debut)], ['Au', CDS.dateFR(b.fin)], ['Cours par semaine', d.cours.length]]) + '<p class="compte">Les séances déjà créées ne seront pas doublées.</p>'; },
        fin: function (dd, v) { v._r = CDS.preparerRentree(dd, v.saison); },
        apres: function (v) {
          var f = fenetre('La rentrée est prête', '<p><b>' + v._r.creees + '</b> séance(s) créée(s) du ' + esc(CDS.dateFR(v._r.debut)) + ' au ' + esc(CDS.dateFR(v._r.fin)) + '.</p><p>Il reste à prévenir les adhérents pour le renouvellement de leur adhésion.</p><div class="btns"><button class="btn prim" data-v15-aller="communication">Préparer le message de rentrée</button><button class="btn" data-v15="fermer">Plus tard</button></div>', 'petite');
          void f; U.etat.sous.communication = 'messages';
        }
      };
    }
  };
  V.aides = {ch: ch, tuiles: tuiles, lire: lire, erreurs: erreurs, resumeLignes: resumeLignes, MODES: MODES};
  V.ASSISTANTS = ASSISTANTS;
  V.ouvrirAssistant = function (k, dep) { if (ASSISTANTS[k]) return V.assistant(ASSISTANTS[k](dep)); };

  /* ================== 5. Mise en route au premier lancement ================== */
  var JOURS = {1: 'Lundi', 2: 'Mardi', 3: 'Mercredi', 4: 'Jeudi', 5: 'Vendredi', 6: 'Samedi', 7: 'Dimanche'};
  V.miseEnRoute = function () {
    var d = D(), t = d.asso.tarifs;
    var f = V.assistant({titre: 'Bienvenue dans Un chemin vers Soi', bouton: 'C’est parti !', depart: {texte: String(R().apparence.texte), nom: d.asso.nom, responsable: d.asso.responsable, tel: d.asso.tel, mail: d.asso.mail, adhesion: t.adhesion, unite: t.unite, carte5: t.carte5, carte10: t.carte10, jour0: '1', debut0: '18:30', duree0: '75', places0: '12'},
      etapes: [
        {titre: 'Bienvenue !', aide: 'Quelques questions simples, et le logiciel sera prêt. Tout se modifie ensuite.', html: function (v) { return '<p class="compte">D’abord, la taille du texte : choisissez celle qui se lit le mieux.</p>' + tuiles('texte', {100: ['Normal', 'Texte comme ceci'], 115: ['Grand', 'Texte un peu plus grand'], 130: ['Très grand', 'Texte bien plus grand']}, v.texte) + '<p style="margin-top:18px"><button class="btn" data-exemple>Je préfère d’abord essayer avec un exemple fictif</button></p>'; },
          apres: function (z) { var b = z.querySelector('[data-exemple]'); b.onclick = function () { fermer(); stock('mise-en-route', 'exemple'); U.actions['charger-exemple']({dataset: {}}); U.aller('accueil'); relancerVisite(); }; },
          surChoix: function (k, val) { if (k === 'texte') { O.modifier(function (dd) { CDS.regler(dd, 'apparence.texte', +val); }); if (V15.appliquer) V15.appliquer(); } }},
        {titre: 'Votre association', html: function (v) { return ch('nom', 'Nom de l’association', v.nom, {req: true, ph: 'Ex. : Un chemin vers Soi'}) + '<div class="ligne2">' + ch('responsable', 'Votre nom (signature des messages)', v.responsable, {ph: 'Ex. : Sarah Paquet'}) + ch('tel', 'Téléphone', v.tel, {type: 'tel', ph: 'Ex. : 06 12 34 56 78'}) + '</div>' + ch('mail', 'E-mail', v.mail, {type: 'email', ph: 'Ex. : contact@exemple.fr'}); }, verifier: function (v) { return (v.nom || '').trim() ? {} : {nom: 'Écrivez le nom de l’association'}; }},
        {titre: 'Où donnez-vous vos cours ?', aide: 'Un nom de salle ou de village suffit. Vous pourrez en ajouter d’autres plus tard.', html: function (v) { return ch('lieu0', 'Premier lieu', v.lieu0, {req: true, ph: 'Ex. : Salle des fêtes de Séderon'}) + ch('lieu1', 'Deuxième lieu', v.lieu1, {ph: 'Ex. : Mas Amrita — Sisteron'}) + ch('lieu2', 'Troisième lieu', v.lieu2, {ph: ''}); }, verifier: function (v) { return (v.lieu0 || '').trim() ? {} : {lieu0: 'Écrivez au moins un lieu'}; }},
        {titre: 'Vos cours de la semaine', aide: 'Le cours qui revient chaque semaine. Vous pourrez en ajouter d’autres dans « Mes cours ».', html: function (v) { var lieux = [v.lieu0, v.lieu1, v.lieu2].map(function (x) { return (x || '').trim(); }); var opt = lieux.map(function (l, i) { return l ? '<option value="' + i + '"' + (String(v.lieu0c) === String(i) ? ' selected' : '') + '>' + esc(l) + '</option>' : ''; }).join(''); return ch('nom0', 'Nom du cours', v.nom0, {req: true, ph: 'Ex. : Hatha doux'}) + '<div class="ligne3">' + ch('jour0', 'Jour', null, {type: 'select', options: O.options(JOURS, v.jour0)}) + ch('debut0', 'Heure', v.debut0, {type: 'time', req: true}) + ch('duree0', 'Durée (min)', v.duree0, {mode: 'numeric'}) + '</div><div class="ligne2">' + ch('lieu0c', 'Lieu', null, {type: 'select', options: opt}) + ch('places0', 'Places', v.places0, {mode: 'numeric'}) + '</div>'; },
          verifier: function (v) { var e = {}; if (!(v.nom0 || '').trim()) e.nom0 = 'Donnez un nom au cours'; if (!/^\d{1,2}:\d{2}$/.test(v.debut0 || '')) e.debut0 = 'Choisissez l’heure'; var du = +v.duree0; if (!(du >= 15 && du <= 300)) e.duree0 = 'Entre 15 et 300 minutes'; var p = +v.places0; if (!(p >= 1 && p <= 200)) e.places0 = 'Entre 1 et 200 places'; return e; }},
        {titre: 'Vos tarifs', aide: 'Déjà remplis avec ceux du site : changez-les si besoin.', html: function (v) { return '<div class="ligne2">' + ch('adhesion', 'Adhésion annuelle (€)', v.adhesion, {mode: 'decimal'}) + ch('unite', 'Une séance (€)', v.unite, {mode: 'decimal'}) + '</div><div class="ligne2">' + ch('carte5', 'Carte 5 séances (€)', v.carte5, {mode: 'decimal'}) + ch('carte10', 'Carte 10 séances (€)', v.carte10, {mode: 'decimal'}) + '</div>'; },
          verifier: function (v) { var e = {}; ['adhesion', 'unite', 'carte5', 'carte10'].forEach(function (k) { var m = CDS.montant(v[k]); if (m == null || m < 0 || m > 10000) e[k] = 'Un prix en euros (ex. : 60)'; }); return e; }}
      ],
      resume: function (v) { return resumeLignes([['Association', v.nom], ['Lieux', [v.lieu0, v.lieu1, v.lieu2].filter(function (x) { return (x || '').trim(); }).join(', ')], ['Cours', JOURS[v.jour0] + ' ' + v.debut0 + ' — ' + v.nom0], ['Tarifs', 'adhésion ' + eur(CDS.montant(v.adhesion)) + ', séance ' + eur(CDS.montant(v.unite)) + ', cartes ' + eur(CDS.montant(v.carte5)) + ' / ' + eur(CDS.montant(v.carte10))]]) + '<p class="compte">Ensuite, une courte visite vous montrera où tout se trouve.</p>'; },
      fin: function (dd, v) { CDS.miseEnRoute(dd, {asso: {nom: v.nom, responsable: v.responsable, tel: v.tel, mail: v.mail}, lieux: [v.lieu0, v.lieu1, v.lieu2], cours: [{nom: v.nom0, jour: v.jour0, debut: v.debut0, duree: v.duree0, lieu: v.lieu0c || 0, capacite: v.places0}], tarifs: {adhesion: v.adhesion, unite: v.unite, carte5: v.carte5, carte10: v.carte10}}); },
      apres: function () { stock('mise-en-route', 'faite'); U.aller('accueil'); relancerVisite(); }
    });
    return f;
  };
  /* ================== 6. Visite guidée ================== */
  var VISITE = [
    {selecteur: '#nav-simple [data-rub=accueil], #nav [data-vue=accueil]', texte: 'Voici le menu. L’Accueil résume votre journée : prochain cours, choses à faire, rappels.'},
    {selecteur: '.actions16', texte: '« Que voulez-vous faire ? » : les gestes de tous les jours en un clic. Chaque bouton ouvre un assistant qui pose les questions une à une.'},
    {selecteur: '#nav-simple [data-rub=planning], #nav [data-vue=planning]', texte: '« Mon calendrier » : cours, rendez-vous, stages et formations au même endroit. Cliquez sur un moment libre pour noter un rendez-vous.'},
    {selecteur: '#nav-simple [data-rub=adherents], #nav [data-vue=adherents]', texte: '« Mes adhérents » : la fiche de chaque personne, avec ses séances restantes et ses paiements.'},
    {selecteur: '#btn-annuler16', texte: 'Une erreur ? Ce bouton « Annuler » défait la dernière action. Rien n’est grave.'},
    {selecteur: '#btn-comment16', texte: '« Comment faire ? » : posez votre question avec vos mots, le logiciel vous montre le chemin.'},
    {selecteur: '#btn-imprimer', texte: 'Imprimer ce qui est à l’écran. À côté, « Scanner » pour ranger une feuille signée.'},
    {selecteur: '#btn-besoin-aide', texte: 'Bloquée ? « Besoin d’aide ? » prépare un message pour la personne qui vous aide. Bonne pratique !'}
  ];
  function relancerVisite() { if (!S || !S.aide) return; S.aide.visite(VISITE); setTimeout(function () { S.aide.lancerVisite(); }, 400); }
  V.visite = relancerVisite;

  /* ================== 7. Bulles d'aide ================== */
  var BULLES = {
    'nouvel-adherent': 'Créer la fiche d’une nouvelle personne.', 'form-paiement': 'Noter un paiement reçu.', 'v16-assistant': 'Ouvre un assistant qui pose les questions une à une.',
    'v16-pointer-jour': 'Ouvre la liste des personnes du cours d’aujourd’hui : touchez celles qui sont là.', 'v15-imprimer': 'Imprimer ce qui est à l’écran, avec un aperçu.', 'v15-numeriser': 'Transformer une feuille en fichier (scanner ou photo) et la ranger.',
    'v15-ics': 'Créer un fichier à ouvrir dans l’agenda du téléphone ou de l’ordinateur.', 'v15-pointage': 'Grand écran pour cocher les présents, pratique sur une tablette.', 'pointer': 'Cocher : cette personne était présente.',
    'v14-reserver': 'Réserver une place pour cette personne (ou la mettre en liste d’attente si c’est complet).', 'v14-desister': 'La personne ne vient pas : sa place est libérée.', 'v14-releve': 'Feuille récapitulative de ses séances et paiements, à imprimer ou envoyer.',
    'v14-entree': 'Fiche à faire remplir et signer à l’inscription.', 'v15-doc-voir': 'Ouvrir le document scanné.', 'archiver-adherent': 'La personne ne vient plus : elle passe en « ancien » sans rien effacer.',
    'supprimer-adherent': 'Supprimer la fiche (elle reste 30 jours dans la corbeille).', 'enregistrer-adherent': 'Enregistrer les informations de la fiche.', 'form-stage': 'Créer un stage ou un atelier.',
    'v16-comment': 'Chercher comment faire quelque chose, avec vos mots.', 'v16-mode': 'Changer l’affichage du menu (simple ou complet).', 'v16-entrainement': 'S’exercer sur des personnes fictives, sans toucher à vos vraies données.',
    'export-json': 'Créer un fichier qui contient toutes vos données (copie de sécurité).', 'v15r-usb': 'Copier vos données sur une clé USB et vérifier la copie.', 'sous': 'Changer d’onglet dans cet écran.',
    'v14-rappel-fait': 'Indiquer que ce message est envoyé : il disparaît de la liste.', 'ouvrir-mail': 'Ouvrir votre messagerie avec le message prêt.', 'copier-tels': 'Copier les numéros pour un SMS groupé.'
  };
  var IDS = {'btn-imprimer': 'Imprimer ce qui est à l’écran (Ctrl+P).', 'btn-scanner': 'Scanner une feuille ou photographier un document.', 'btn-exporter': 'Enregistrer cet écran dans un fichier (tableur ou PDF).', 'btn-nouveau': 'Créer une fiche : adhérent, paiement, stage, cours…', 'btn-recherche': 'Retrouver une personne, un stage ou un écran en tapant son nom.', 'btn-annuler16': 'Défaire la dernière action (Ctrl+Z).', 'btn-comment16': 'Chercher comment faire quelque chose, avec vos mots.', 'btn-question16': 'Poser une question à l’assistant, en français.', 'btn-besoin-aide': 'Préparer un message pour la personne qui vous aide.', 'btn-mode': 'Passer du menu simple au menu complet.', 'btn-aide-ecran': 'Ce qu’on peut faire sur cet écran (F2).', 'saison': 'Choisir la saison affichée (les chiffres changent).'};
  var bulle = null, minuterie = null;
  function texteBulle(el) {
    if (!el || !el.closest) return '';
    var b = el.closest('[data-act], [id], [data-rub]'); if (!b) return '';
    if (b.dataset.rub) { var m = CDS.MENU_SIMPLE.filter(function (x) { return x.cle === b.dataset.rub; })[0]; return m ? m.titre + ' : ' + m.aide : ''; }
    if (b.dataset.act && BULLES[b.dataset.act]) return BULLES[b.dataset.act];
    if (b.id && IDS[b.id]) return IDS[b.id];
    return '';
  }
  function montrer(el, t) {
    cacher(); if (!t) return;
    bulle = document.createElement('div'); bulle.className = 'bulle16'; bulle.setAttribute('role', 'tooltip'); bulle.textContent = t; document.body.appendChild(bulle);
    var r = el.getBoundingClientRect(), w = bulle.offsetWidth, h = bulle.offsetHeight;
    var top = r.bottom + 8; if (top + h > innerHeight - 8) top = r.top - h - 8;
    bulle.style.top = Math.max(8, top) + 'px'; bulle.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  }
  function cacher() { clearTimeout(minuterie); if (bulle) { bulle.remove(); bulle = null; } }
  document.addEventListener('mouseover', function (e) {
    if (!R().apparence.bulles) return;
    var t = texteBulle(e.target); if (!t) { if (bulle && !e.target.closest('.bulle16')) cacher(); return; }
    var el = e.target.closest('[data-act], [id], [data-rub]'); clearTimeout(minuterie); minuterie = setTimeout(function () { montrer(el, t); }, 650);
  });
  document.addEventListener('mouseout', function (e) { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('[data-act], [id], [data-rub]')) cacher(); });
  document.addEventListener('pointerdown', function (e) {
    cacher(); if (e.pointerType !== 'touch' || !R().apparence.bulles) return;
    var t = texteBulle(e.target); if (!t) return; var el = e.target.closest('[data-act], [id], [data-rub]');
    minuterie = setTimeout(function () { montrer(el, t); setTimeout(cacher, 3500); }, 600);
  });
  document.addEventListener('pointerup', function () { clearTimeout(minuterie); });
  document.addEventListener('keydown', cacher);
  V.texteBulle = texteBulle;

  /* ================== 8. « Comment faire ? » ================== */
  V.commentFaire = function (q0) {
    var f = fenetre('Comment faire ?', '<input type="search" id="cf-q" class="cf-q" placeholder="Écrivez votre question, par exemple : encaisser un chèque" value="' + esc(q0 || '') + '" aria-label="Votre question"><div id="cf-res"></div>', 'moyenne');
    var inp = f.querySelector('#cf-q'), z = f.querySelector('#cf-res');
    function dessiner() {
      var q = inp.value.trim(), l = q ? CDS.chercherGuides(q, 5) : CDS.GUIDES.slice(0, 8);
      z.innerHTML = (q ? '' : '<p class="compte">Les questions les plus courantes :</p>') + (l.length ? l.map(function (g) {
        return '<details class="cf-guide"' + (q && g === l[0] ? ' open' : '') + '><summary>' + esc(g.q) + '</summary><ol>' + g.etapes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><button class="btn prim" data-g="' + g.id + '">Y aller</button></details>';
      }).join('') : '<p>Je n’ai pas trouvé de réponse toute prête.</p>') + '<div class="cf-pied"><button class="btn" data-ia>Poser la question à l’assistant</button><button class="btn" data-aide16>Demander de l’aide à une personne</button></div>';
    }
    inp.oninput = dessiner; dessiner();
    z.addEventListener('click', function (e) {
      var b = e.target.closest('[data-g]');
      if (b) { var g = CDS.GUIDES.filter(function (x) { return x.id === b.dataset.g; })[0]; fermer(f); allerGuide(g); return; }
      if (e.target.closest('[data-ia]')) { var q = inp.value; fermer(f); poserQuestion(q); return; }
      if (e.target.closest('[data-aide16]')) { fermer(f); V.besoinAide(inp.value); }
    });
  };
  function allerGuide(g) {
    var a = g.aller || {};
    if (a.assistant) return V.ouvrirAssistant(a.assistant);
    if (a.act) return U.actions[a.act] ? U.actions[a.act]({dataset: {}}) : null;
    if (a.sous) U.etat.sous[a.vue] = a.sous;
    if (a.vue) U.aller(a.vue);
  }
  V.allerGuide = allerGuide;
  function poserQuestion(q) {
    if (S && S.ia && S.ia.ouvrir) { S.ia.ouvrir(); if (q) setTimeout(function () { var t = document.querySelector('.sc-panneau textarea'); if (t) { t.value = q; t.focus(); } }, 150); }
    else V.commentFaire(q);
  }

  /* ================== 9. Annuler ================== */
  V.annuler = function () { if (S && S.historique && S.historique.pile.length) { S.historique.annuler(); majAnnuler(); } else O.toast('Rien à annuler', 'info'); };
  function majAnnuler() { var b = document.getElementById('btn-annuler16'); if (b) b.disabled = !(S && S.historique && S.historique.pile.length); }
  V.apresModification = function (message) {
    V.propre();
    majAnnuler(); enregistre();
    if (message && S && S.notifications) { S.notifications.toast(message, 'ok', {action: 'Annuler', fn: function () { V.annuler(); }}); return true; }
    return false;
  };

  /* ================== 12. Rien de perdu ================== */
  var sale = false, averti = false;
  V.propre = function () { sale = false; averti = false; };
  document.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('#detail-contenu .form') && !e.target.closest('[type=search]')) sale = true; }, true);
  /* Formulaire commencé : au premier essai de fermeture, on le garde ouvert et on prévient (sans fenêtre bloquante) ; au second, il se ferme */
  V.retenirFermeture = function (suite) {
    if (!sale || averti) return false;
    averti = true;
    if (S && S.notifications) S.notifications.toast('Ce formulaire n’est pas enregistré : touchez « Enregistrer », ou fermez-le encore une fois pour l’abandonner.', 'warn', {action: 'Fermer sans enregistrer', fn: function () { sale = false; suite(); }});
    var p = document.getElementById('detail'); if (p) { p.classList.remove('secoue'); void p.offsetWidth; p.classList.add('secoue'); }
    return true;
  };
  function enregistre() {
    var p = document.getElementById('enregistre16'); if (!p) return;
    p.classList.remove('flash'); void p.offsetWidth; p.classList.add('flash');
  }

  /* ================== 11. Formulaires plus clairs ================== */
  var EXEMPLES = {prenom: 'Ex. : Claire', nom: 'Ex. : Martin', tel: 'Ex. : 06 12 34 56 78', mail: 'Ex. : claire@exemple.fr', adresse: 'Ex. : 12 rue des Lavandes', cp: 'Ex. : 04200', ville: 'Ex. : Sisteron', urgenceNom: 'Ex. : Paul Martin (conjoint)', urgenceTel: 'Ex. : 06 98 76 54 32', titre: 'Ex. : Stage de printemps', lieu: 'Ex. : Salle des fêtes', montant: 'Ex. : 60', prix: 'Ex. : 90', acompte: 'Ex. : 30', ref: 'Ex. : n° du chèque', banque: 'Ex. : Crédit Agricole', libelle: 'Ex. : Location de la salle', motif: 'Ex. : professeure malade', objectifs: 'Ex. : soulager le dos'};
  function clarifier(z) {
    if (!z) return;
    z.querySelectorAll('.form').forEach(function (f) {
      var aDesOblig = false;
      f.querySelectorAll('[data-k]').forEach(function (el) {
        var k = el.dataset.k, c = el.closest('.champ'); if (!c) return;
        if (!el.placeholder && EXEMPLES[k] && (el.tagName === 'INPUT' && /^(text|tel|email|search|)$/.test(el.type || 'text') || el.tagName === 'TEXTAREA')) el.placeholder = EXEMPLES[k];
        if (el.dataset.req && !c.querySelector('.oblig')) { var l = c.querySelector('label'); if (l) { l.insertAdjacentHTML('beforeend', ' <span class="oblig" title="obligatoire">*</span>'); aDesOblig = true; } }
      });
      if (aDesOblig && !f.querySelector('.legende-oblig')) f.insertAdjacentHTML('afterbegin', '<p class="legende-oblig compte"><span class="oblig">*</span> à remplir obligatoirement</p>');
    });
  }
  V.clarifier = clarifier;

  /* ================== 13. Mode entraînement ================== */
  V.entrainement = function () {
    if (!S || !S.demo) return;
    if (S.demo.actif()) { S.demo.desactiver(); U.recharger(); O.toast('Vos vraies données sont revenues, intactes', 'ok'); bandeauEntrainement(); return; }
    S.ui.confirmer('Mode entraînement : vos vraies données sont mises de côté, et vous travaillez sur des personnes fictives. Tout ce que vous faites sera oublié en revenant. Commencer ?', function () {
      var ex = CDS.exemple(); ex.reglages = D().reglages; var o = {}; o['carnetdesoi.donnees'] = ex;
      S.demo.activer(o); U.recharger(); U.aller('accueil'); bandeauEntrainement(); O.toast('Entraînement : faites ce que vous voulez, rien ne compte', 'warn');
    });
  };
  function bandeauEntrainement() {
    var b = document.getElementById('bandeau-entrainement'), actif = S && S.demo && S.demo.actif();
    if (!b) { b = document.createElement('div'); b.id = 'bandeau-entrainement'; b.className = 'bandeau entrainement'; var m = document.getElementById('bandeau-exemple'); m.parentNode.insertBefore(b, m); }
    b.hidden = !actif; b.innerHTML = actif ? '<b>Mode entraînement</b> — personnes fictives, rien n’est gardé. <button class="btn petit prim" data-entr>Revenir à mes vraies données</button>' : '';
    var x = b.querySelector('[data-entr]'); if (x) x.onclick = V.entrainement;
  }
  /* Pas de copie de sécurité automatique pendant l'entraînement (elle remplacerait une vraie copie) */
  if (S && S.sauvegarde && !S.sauvegarde.sauvegarder.__v16) {
    var sv = S.sauvegarde.sauvegarder; S.sauvegarde.sauvegarder = function (raison) { if (S.demo && S.demo.actif() && raison !== 'manuelle') return Promise.resolve(null); return sv.apply(this, arguments); }; S.sauvegarde.sauvegarder.__v16 = true;
  }

  /* ================== 14. Besoin d'aide ? ================== */
  V.besoinAide = function (q0) {
    var contact = R().aide.contact;
    var f = fenetre('Besoin d’aide ?', '<p>Décrivez en quelques mots ce que vous vouliez faire et ce qui s’est passé. Pas besoin de mots techniques.</p><div class="form">' +
      '<div class="champ"><label for="ba-texte">Ce qui ne va pas</label><textarea id="ba-texte" rows="5" placeholder="Ex. : je voulais encaisser le chèque de Claire, mais je ne trouve pas où.">' + esc(typeof q0 === 'string' ? q0 : '') + '</textarea></div>' +
      (M && M.capture ? '<label class="coche"><input type="checkbox" id="ba-image" checked> Joindre une image de l’écran (sans le texte de cette fenêtre)</label>' : '') +
      '<div class="champ"><label for="ba-contact">E-mail de la personne qui vous aide</label><input id="ba-contact" type="email" value="' + esc(contact) + '" placeholder="Ex. : prenom.nom@exemple.fr"></div>' +
      '<div class="btns"><button class="btn prim" id="ba-mail">Préparer l’e-mail</button>' + (window.CarnetV18 ? '<button class="btn btn-wa" id="ba-wa">Envoyer par WhatsApp</button>' : '') + '<button class="btn" id="ba-copier">Copier le message</button></div><p class="compte" id="ba-info"></p></div>', 'moyenne');
    function rapport() {
      var p = S && S.plantages ? S.plantages.liste().slice(0, 5) : [];
      return 'Bonjour,\n\n' + (f.querySelector('#ba-texte').value.trim() || '(pas de description)') + '\n\n— Informations pour vous aider —\nLogiciel : Un chemin vers Soi ' + window.CDS_VERSION + (M ? ' (application)' : ' (page Claude)') + '\nÉcran : ' + document.getElementById('titre').textContent + '\nMode : ' + (V.simple() ? 'simple' : 'complet') + '\nDate : ' + new Date().toLocaleString('fr-FR') + (p.length ? '\nDerniers problèmes notés :\n' + p.map(function (x) { return '- ' + (x.quand || '') + ' ' + (x.message || x.msg || '') + (x.ou ? ' (' + x.ou + ')' : ''); }).join('\n') : '') + '\n\nMerci !\n' + (D().asso.responsable || '');
    }
    var bw = f.querySelector('#ba-wa');
    if (bw) bw.onclick = function () { window.CarnetV18.besoinAide(f, rapport()); };
    f.querySelector('#ba-copier').onclick = function () { O.copier(rapport(), 'Message copié : collez-le dans un e-mail ou un SMS'); };
    f.querySelector('#ba-mail').onclick = function () {
      var c = f.querySelector('#ba-contact').value.trim(), info = f.querySelector('#ba-info');
      if (c && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(c)) { info.textContent = 'Cette adresse e-mail ne semble pas complète.'; return; }
      if (c && c !== contact) try { CDS.regler(D(), 'aide.contact', c); O.enregistrer(); } catch (e) { /* rien */ }
      var texte = rapport(), img = f.querySelector('#ba-image');
      function ouvrirMail(joint) {
        var url = 'mailto:' + encodeURIComponent(c) + '?subject=' + encodeURIComponent('Un chemin vers Soi : besoin d’aide') + '&body=' + encodeURIComponent(texte + (joint ? '\n\n(Image de l’écran : le fichier « ' + joint + ' » vient d’être enregistré dans Téléchargements, joignez-le à cet e-mail.)' : ''));
        if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(url); else window.location.href = url;
        info.textContent = joint ? 'L’e-mail s’ouvre. Pensez à joindre l’image « ' + joint + ' » (dossier Téléchargements).' : 'L’e-mail s’ouvre dans votre messagerie.';
      }
      if (img && img.checked && M && M.capture) {
        f.style.visibility = 'hidden';
        setTimeout(function () { M.capture().then(function (r) { f.style.visibility = ''; if (!r.ok) return ouvrirMail(''); var nom = 'ecran-un-chemin-vers-soi-' + O.auj() + '.png'; var s = atob(r.base64), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); Socle.exports.telecharger(nom, new Blob([u], {type: 'image/png'})); ouvrirMail(nom); }); }, 120);
      } else ouvrirMail('');
    };
  };

  /* ================== 17. Fiche d'essai, lexique, carte d'aide ================== */
  V.ficheEssai = function () {
    if (!O.horsCadre() || !window.jspdf) return;
    var doc = new window.jspdf.jsPDF({unit: 'mm', format: 'a4'}), c = V15.couleurPDF(), y = 46;
    doc.setFillColor.apply(doc, c); doc.rect(0, 0, 210, 30, 'F'); doc.setTextColor(255); doc.setFont('times', 'bold'); doc.setFontSize(22); doc.text('Un chemin vers Soi : 10 missions d’essai', 105, 18, {align: 'center'});
    doc.setTextColor(40); doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
    doc.text(doc.splitTextToSize('Faites chaque mission seule, sans aide. Cochez quand c’est réussi, et notez ce qui vous a bloquée : c’est précieux pour améliorer le logiciel. Pour ne rien abîmer, commencez par Aide › « M’entraîner sans risque ».', 180), 15, 38);
    CDS.MISSIONS.forEach(function (m, i) {
      doc.setDrawColor.apply(doc, c); doc.setLineWidth(0.4); doc.rect(15, y - 4, 5, 5);
      doc.setFont('helvetica', 'bold'); doc.text((i + 1) + '.', 24, y); doc.setFont('helvetica', 'normal'); doc.text(doc.splitTextToSize(m, 165), 31, y);
      doc.setDrawColor(200); doc.setLineWidth(0.2); doc.line(31, y + 7, 195, y + 7); doc.setFontSize(8); doc.setTextColor(140); doc.text('Ce qui m’a bloquée :', 31, y + 6); doc.setFontSize(10.5); doc.setTextColor(40);
      y += 22;
    });
    doc.setFontSize(9); doc.setTextColor(120); doc.text('Temps total : ………… minutes      Date : ……/……/………', 15, 285);
    if (V15.piedPDF) V15.piedPDF(doc);
    Socle.exports.telecharger('missions-d-essai-un-chemin-vers-soi.pdf', doc.output('blob')); O.toast('Fiche d’essai prête', 'ok');
  };
  V.lexique = function () { fenetre('Petit lexique', '<dl class="lexique">' + CDS.LEXIQUE.map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>', 'moyenne'); };
  V.carteAide = function () {
    return '<div class="carte aide16 sans-repli"><h3>Pour bien démarrer</h3><div class="tuiles">' +
      '<button class="tuile" data-act="v16-visite"><b>Visite guidée</b><span>8 étapes pour savoir où tout se trouve</span></button>' +
      '<button class="tuile" data-act="v16-comment"><b>Comment faire ?</b><span>Une question avec vos mots</span></button>' +
      '<button class="tuile" data-act="v16-entrainement"><b>' + (S && S.demo && S.demo.actif() ? 'Revenir à mes vraies données' : 'M’entraîner sans risque') + '</b><span>Sur des personnes fictives</span></button>' +
      '<button class="tuile" data-act="v16-lexique"><b>Petit lexique</b><span>Les mots du logiciel expliqués</span></button>' +
      '<button class="tuile" data-act="v16-fiche-essai"><b>Fiche d’essai (PDF)</b><span>10 missions pour se tester</span></button>' +
      '<button class="tuile" data-act="v16-mise-en-route"><b>Mise en route</b><span>Association, lieux, cours, tarifs</span></button>' +
      '<button class="tuile" data-act="v16-besoin-aide"><b>Besoin d’aide ?</b><span>Écrire à la personne qui vous aide</span></button>' +
      '<button class="tuile" data-act="v16-mode"><b>' + (V.simple() ? 'Passer en mode complet' : 'Revenir au mode simple') + '</b><span>Changer le menu de gauche</span></button></div></div>';
  };

  /* ================== Barre du haut ================== */
  function barre() {
    var top = document.querySelector('header.top'); if (!top || document.getElementById('btn-annuler16')) return;
    var rech = document.getElementById('btn-recherche');
    rech.insertAdjacentHTML('beforebegin', '<span class="enregistre16" id="enregistre16" title="Tout ce que vous faites est enregistré aussitôt">✓ Enregistré</span><button class="btn" id="btn-annuler16" title="Annuler la dernière action (Ctrl+Z)" disabled>' + ico('annuler') + '<span class="txt-btn">Annuler</span></button><button class="btn" id="btn-comment16">' + ico('comment') + '<span class="txt-btn">Comment faire ?</span></button><button class="btn" id="btn-question16">' + ico('question') + '<span class="txt-btn">Poser une question</span></button>');
    document.getElementById('btn-annuler16').onclick = V.annuler;
    document.getElementById('btn-comment16').onclick = function () { V.commentFaire(); };
    document.getElementById('btn-question16').onclick = function () { poserQuestion(''); };
    if (S) {
      S.sur('modification', function () { majAnnuler(); enregistre(); });
      S.sur('donnees-restaurees', function () { setTimeout(majAnnuler, 50); });
      S.raccourci('F1', 'Comment faire ?', function () { V.commentFaire(); });
      S.recherche.source('Comment faire ?', function () { return CDS.GUIDES.map(function (g) { return {titre: g.q, sous: g.etapes[0], mots: g.mots, ouvrir: function () { allerGuide(g); }}; }); });
    }
  }

  /* Les boutons « data-act » des fenêtres par-dessus passent par les mêmes actions que le reste */
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('.v15-fond [data-act]'); if (!el) return;
    var f = U.actions[el.dataset.act]; if (!f) return;
    var fond = el.closest('.v15-fond'); if (fond && el.dataset.act.indexOf('v16-assistant') === 0) fermer(fond);
    try { f(el, e); } catch (x) { O.toast(x.message, 'bad'); }
  });

  /* ================== Actions ================== */
  U.ajouterActions({
    'v16-mode': function () { V.changerMode(); },
    'v16-assistant': function (el) { V.ouvrirAssistant(el.dataset.k, el.dataset.a ? {adherentId: el.dataset.a} : null); },
    'v16-pointer-jour': function () { pointerDuJour(); },
    'v16-comment': function () { V.commentFaire(); },
    'v16-visite': function () { relancerVisite(); },
    'v16-entrainement': function () { V.entrainement(); },
    'v16-lexique': function () { V.lexique(); },
    'v16-fiche-essai': function () { V.ficheEssai(); },
    'v16-mise-en-route': function () { V.miseEnRoute(); },
    'v16-besoin-aide': function () { V.besoinAide(); }
  });

  /* ================== Démarrage ================== */
  function demarrer() {
    menuSimple(); barre(); appliquerMode(); bandeauEntrainement(); majAnnuler();
    ['vue', 'detail-contenu'].forEach(function (id) { var z = document.getElementById(id); if (!z) return; new MutationObserver(function () { clarifier(z); if (id === 'vue') marquerActif(); }).observe(z, {childList: true}); clarifier(z); });
    if (S && S.aide) S.aide.visite(VISITE);
    /* Premier lancement : rien d'enregistré et visite pas encore faite → mise en route (la visite suivra) */
    var d = D(), premiere = !d.adherents.length && !d.cours.length && !d.exemple && !stock('mise-en-route') && !(S && S.stock.lire('visite-faite-' + String(window.CDS_VERSION || '1').split('.')[0], false));
    if (premiere) { if (S && S.aide) S.aide.visite([]); setTimeout(V.miseEnRoute, 300); }
  }
  V.appliquerMode = appliquerMode;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(demarrer, 5); }); else setTimeout(demarrer, 5);
})();
