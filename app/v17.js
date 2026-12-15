/*
 * Un chemin vers Soi — version 1.7 : un seul calendrier
 * ------------------------------------------------------------------
 * Calendrier jour / semaine / mois (cours, accompagnements, stages, formations, chacun de sa couleur),
 * clic sur un moment libre → assistant déjà rempli, glisser pour déplacer + message prêt, chevauchements
 * avec temps de route, disponibilités, rubrique Formations (données et suivies), impression,
 * liaison directe avec Google Agenda ou Outlook (dans l'application installée).
 */
(function () {
  'use strict';
  var U = window.CarnetUI, V15 = window.CarnetV15, V16 = window.CarnetV16; if (!U || !V15 || !V16) return;
  var O = U.outils, esc = O.esc, S = window.Socle, A = window.carnetAgenda || null;
  var D = function () { return U.donnees(); };
  var R = function () { return CDS.reglages(D()); };
  var V = window.CarnetV17 = {};
  var fenetre = V15.fenetre, fermer = V15.fermer, AI = V16.aides;
  var eur = function (n) { return CDS.euros(n); };
  var dfr = CDS.dateFR;
  var PX_HEURE = 48;
  var CAL = {vue: '', date: '', caches: {}};
  var NOMS_TYPES = {cours: 'Cours collectifs', individuel: 'Accompagnements', stage: 'Stages et ateliers', formation: 'Formations données', formationSuivie: 'Formations suivies'};
  function maj1(t) { return String(t).replace(/^./, function (c) { return c.toUpperCase(); }); }
  function quand(date, minutes, journee) { return maj1(CDS.jourLong(date)) + (journee || minutes == null ? '' : ' à ' + CDS.heureFR(minutes)); }
  function lireOccupe() { return !!(A && R().agenda.lireOccupe && R().agenda.fournisseur !== 'aucun'); }

  /* ================== Période affichée ================== */
  function periode() {
    var r = R().calendrier;
    if (CAL.vueReglee !== r.vue) { CAL.vueReglee = r.vue; CAL.vue = r.vue; }
    var v = CAL.vue || r.vue || 'semaine', j = CAL.date || O.auj();
    CAL.vue = v; CAL.date = j;
    if (v === 'jour') return {vue: v, jours: [j], du: j, au: j, titre: maj1(CDS.jourLong(j)) + ' ' + j.slice(0, 4)};
    if (v === 'mois') {
      var g = CDS.grilleMois(+j.slice(0, 4), +j.slice(5, 7));
      return {vue: v, semaines: g, du: g[0][0], au: g[g.length - 1][6], titre: maj1(CDS.MOIS[+j.slice(5, 7) - 1]) + ' ' + j.slice(0, 4)};
    }
    var s = CDS.semaineDe(j); if (!r.weekend) s = s.slice(0, 5);
    var t = 'Semaine du ' + (+s[0].slice(8, 10)) + (s[0].slice(5, 7) !== s[s.length - 1].slice(5, 7) ? ' ' + CDS.MOIS[+s[0].slice(5, 7) - 1] : '') + ' au ' + (+s[s.length - 1].slice(8, 10)) + ' ' + CDS.MOIS[+s[s.length - 1].slice(5, 7) - 1] + ' ' + s[s.length - 1].slice(0, 4);
    return {vue: 'semaine', jours: s, du: s[0], au: s[s.length - 1], titre: t};
  }
  function decaler(sens) {
    var v = CAL.vue, j = CAL.date || O.auj();
    if (!sens) { CAL.date = O.auj(); return; }
    if (v === 'jour') CAL.date = CDS.ajouterJours(j, sens);
    else if (v === 'semaine') CAL.date = CDS.ajouterJours(j, 7 * sens);
    else { var a = +j.slice(0, 4), m = +j.slice(5, 7) + sens; if (m < 1) { m = 12; a--; } if (m > 12) { m = 1; a++; } CAL.date = a + '-' + (m < 10 ? '0' : '') + m + '-01'; }
  }

  /* ================== Écran « Mon calendrier » ================== */
  function vueCalendrier() {
    var d = D(), P = periode(), r = R().calendrier;
    var tous = CDS.evenements(d, P.du, P.au);
    var evts = tous.filter(function (e) { return !CAL.caches[e.type]; });
    var conflits = CDS.chevauchements(d, tous, {occupes: lireOccupe()});
    var enConflit = {}; conflits.forEach(function (c) { enConflit[c.a] = true; enConflit[c.b] = true; });
    var h = '<div class="cal-barre"><div class="cal-nav"><button class="btn" data-act="v17-nav" data-d="-1" title="Période précédente" aria-label="Période précédente">‹</button><button class="btn" data-act="v17-nav" data-d="0">Aujourd’hui</button><button class="btn" data-act="v17-nav" data-d="1" title="Période suivante" aria-label="Période suivante">›</button></div>' +
      '<h2 class="cal-periode">' + esc(P.titre) + '</h2><span class="esp"></span>' +
      '<div class="cal-vues" role="group" aria-label="Affichage">' + [['jour', 'Jour'], ['semaine', 'Semaine'], ['mois', 'Mois']].map(function (x) { return '<button class="btn' + (P.vue === x[0] ? ' actif' : '') + '" data-act="v17-vue" data-v="' + x[0] + '" aria-pressed="' + (P.vue === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<button class="btn" data-act="v17-dispos">Mes disponibilités</button><button class="btn" data-act="v17-imprimer" title="Imprimer ou enregistrer en PDF">Imprimer</button><button class="btn prim" data-act="v17-nouveau">+ Nouveau</button></div>';
    h += '<div class="cal-legende">' + Object.keys(NOMS_TYPES).map(function (t) { return '<label class="cal-filtre" style="--c:' + CDS.couleurType(d, t) + '"><input type="checkbox" data-act="v17-filtre" data-t="' + t + '"' + (CAL.caches[t] ? '' : ' checked') + '><span class="pt"></span>' + esc(NOMS_TYPES[t]) + '</label>'; }).join('') +
      (lireOccupe() ? '<span class="cal-filtre occupe-leg"><span class="pt"></span>Occupé (agenda personnel)</span>' : '') + '<span class="esp"></span><span class="cal-synchro" id="cal-synchro">' + etiquetteSynchro() + '</span></div>';
    if (conflits.length) {
      h += '<div class="alerte warn cal-alerte"><span><b>' + (conflits.length === 1 ? 'Un chevauchement' : conflits.length + ' chevauchements') + ' sur cette période</b><ul>' + conflits.slice(0, 6).map(function (c) { return '<li><a href="#" data-act="v17-evt" data-cle="' + esc(c.a) + '">' + esc(dfr(c.date)) + '</a> — ' + esc(CDS.texteConflit(d, c, tous)) + '</li>'; }).join('') + (conflits.length > 6 ? '<li>… et ' + (conflits.length - 6) + ' autre(s)</li>' : '') + '</ul></span></div>';
    }
    if (!tous.length && !d.cours.length && !d.individuels.length && !d.stages.length && !(d.formations || []).length) h += '<div class="alerte info"><span>Le calendrier est vide. Cliquez sur un jour et une heure pour noter un cours particulier, un stage ou une formation. Les cours de la semaine se créent dans « Présences des cours » › Cours de la semaine.</span></div>';
    h += P.vue === 'mois' ? grilleMois(d, P, evts, enConflit) : grilleSemaine(d, P, evts, enConflit, r);
    return '<div class="cal">' + h + '</div>';
  }
  function styleEv(d, e) { return '--c:' + CDS.couleurType(d, e.type); }
  function libelleEv(e, court) {
    return (e.journee ? '' : '<b>' + CDS.heureFR(e.debut) + '</b> ') + esc(e.titre) + (!court && e.lieu ? '<small>' + esc(e.lieu) + '</small>' : '') + (e.annule ? ' <small>(annulé)</small>' : '') + (e.deplace ? ' <small>(déplacé)</small>' : '');
  }
  function infobulle(e) { return e.titre + ' — ' + (e.journee ? 'toute la journée' : CDS.heureFR(e.debut) + ' à ' + CDS.heureFR(e.fin)) + (e.lieu ? ' — ' + e.lieu : '') + (e.trajetAvant ? ' — ' + e.trajetAvant + ' min de route avant et après' : ''); }
  function grilleSemaine(d, P, evts, enConflit, r) {
    var h0 = Math.min(r.heureDebut, r.heureFin - 1), h1 = Math.max(r.heureFin, h0 + 1), k = PX_HEURE / 60, H = (h1 - h0) * PX_HEURE, auj = O.auj();
    var n = P.jours.length;
    var h = '<div class="cal-grille' + (n === 1 ? ' un-jour' : '') + '" style="--n:' + n + ';--hauteur:' + H + 'px" data-h0="' + h0 + '" data-h1="' + h1 + '">';
    h += '<div class="cal-ligne cal-tete"><div class="cal-coin"></div>' + P.jours.map(function (j) { return '<div class="cal-jt' + (j === auj ? ' auj' : '') + '" data-act="v17-jour" data-date="' + j + '" role="button" tabindex="0" title="Voir la journée"><span>' + esc(CDS.JOURS[CDS.jourSemaine(j)].slice(0, 3)) + '.</span> <b>' + (+j.slice(8, 10)) + '</b>' + (CDS.enVacances(d, j) ? '<small>vacances</small>' : '') + '</div>'; }).join('') + '</div>';
    h += '<div class="cal-ligne cal-journee"><div class="cal-coin">Journée</div>' + P.jours.map(function (j) {
      return '<div class="cal-jj" data-date="' + j + '">' + evts.filter(function (e) { return e.date === j && e.journee; }).map(function (e) { return '<div class="cal-chip t-' + e.type + (e.annule ? ' annule' : '') + (enConflit[e.cle] ? ' conflit' : '') + '" data-cle="' + esc(e.cle) + '" style="' + styleEv(d, e) + '" tabindex="0" role="button" title="' + esc(infobulle(e)) + '">' + libelleEv(e, true) + '</div>'; }).join('') + '</div>';
    }).join('') + '</div>';
    h += '<div class="cal-defile"><div class="cal-corps"><div class="cal-heures">';
    for (var x = h0; x < h1; x++) h += '<div class="cal-h" style="top:' + ((x - h0) * PX_HEURE) + 'px">' + x + 'h</div>';
    h += '</div>' + P.jours.map(function (j) {
      var c = '<div class="cal-col' + (j === auj ? ' auj' : '') + '" data-date="' + j + '">';
      var place = function (a, b) { var t = Math.max(0, (a - h0 * 60) * k), bas = Math.min(H, (b - h0 * 60) * k); if (bas - t < 16) { if (t >= H - 16) t = H - 16; bas = t + 16; } return 'top:' + t.toFixed(1) + 'px;height:' + (bas - t).toFixed(1) + 'px'; };
      if (lireOccupe()) CDS.occupesDuJour(d, j).forEach(function (o) { if (o.fin <= h0 * 60 || o.debut >= h1 * 60) return; c += '<div class="cal-occupe" style="' + place(o.debut, o.fin) + '" title="Occupé dans votre agenda personnel">Occupé</div>'; });
      if (j === auj) { var now = new Date(), m = now.getHours() * 60 + now.getMinutes(); if (m >= h0 * 60 && m <= h1 * 60) c += '<div class="cal-maintenant" style="top:' + ((m - h0 * 60) * k).toFixed(1) + 'px"></div>'; }
      CDS.disposerJour(evts.filter(function (e) { return e.date === j && !e.journee; })).forEach(function (e) {
        var gauche = 'left:calc(' + (e.col / e.nbCol * 100).toFixed(3) + '% + 2px);width:calc(' + (100 / e.nbCol).toFixed(3) + '% - 4px)';
        if (e.trajetAvant) c += '<div class="cal-trajet" style="' + place(e.debut - e.trajetAvant, e.debut) + ';' + gauche + ';' + styleEv(d, e) + '" title="' + e.trajetAvant + ' min de route"></div>';
        if (e.trajetApres) c += '<div class="cal-trajet" style="' + place(e.fin, e.fin + e.trajetApres) + ';' + gauche + ';' + styleEv(d, e) + '" title="' + e.trajetApres + ' min de route"></div>';
        c += '<div class="cal-ev t-' + e.type + (e.annule ? ' annule' : '') + (enConflit[e.cle] ? ' conflit' : '') + (e.fin - e.debut < 45 ? ' court' : '') + '" data-cle="' + esc(e.cle) + '" style="' + place(e.debut, e.fin) + ';' + gauche + ';' + styleEv(d, e) + '" tabindex="0" role="button" title="' + esc(infobulle(e)) + '">' + libelleEv(e) + '</div>';
      });
      return c + '</div>';
    }).join('') + '</div></div></div>';
    return h;
  }
  function grilleMois(d, P, evts, enConflit) {
    var mois = CAL.date.slice(0, 7), auj = O.auj();
    var h = '<div class="cal-mois"><div class="cal-mtete">' + [1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<div>' + esc(CDS.JOURS[i].slice(0, 3)) + '.</div>'; }).join('') + '</div>';
    P.semaines.forEach(function (s) {
      h += '<div class="cal-msem">' + s.map(function (j) {
        var l = evts.filter(function (e) { return e.date === j; });
        return '<div class="cal-mj' + (j.slice(0, 7) !== mois ? ' hors' : '') + (j === auj ? ' auj' : '') + (CDS.enVacances(d, j) ? ' vac' : '') + '" data-date="' + j + '"><div class="cal-mnum" data-act="v17-jour" data-date="' + j + '" role="button" tabindex="0" title="Voir la journée">' + (+j.slice(8, 10)) + '</div>' +
          l.slice(0, 4).map(function (e) { return '<div class="cal-chip t-' + e.type + (e.annule ? ' annule' : '') + (enConflit[e.cle] ? ' conflit' : '') + '" data-cle="' + esc(e.cle) + '" style="' + styleEv(d, e) + '" tabindex="0" role="button" title="' + esc(infobulle(e)) + '">' + libelleEv(e, true) + '</div>'; }).join('') +
          (l.length > 4 ? '<button class="cal-plus" data-act="v17-jour" data-date="' + j + '">+ ' + (l.length - 4) + ' autre(s)</button>' : '') + '</div>';
      }).join('') + '</div>';
    });
    return h + '</div>';
  }

  /* ---------- Clics, glisser-déposer ---------- */
  function apresCalendrier(zv) {
    var z = zv.querySelector('.cal'); if (!z) return;
    var g = z.querySelector('.cal-grille');
    if (g) {
      var def = z.querySelector('.cal-defile');
      if (def && !CAL._defile) { var r = R().calendrier, h0 = +g.dataset.h0; def.scrollTop = Math.max(0, (Math.min(8, r.heureFin - 2) - h0) * PX_HEURE - 14); }
      else if (def) def.scrollTop = CAL._defile;
      if (def) def.addEventListener('scroll', function () { CAL._defile = def.scrollTop; });
    }
    z.addEventListener('pointerdown', debutGlisser);
    z.addEventListener('click', surClic);
    z.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && (e.target.dataset.cle || (e.target.dataset.act && e.target.getAttribute('role') === 'button'))) { e.preventDefault(); if (e.target.dataset.cle) ficheEvenement(e.target.dataset.cle); else e.target.click(); } });
  }
  var G = null;
  function minuteDe(col, y) {
    var g = col.closest('.cal-grille'), h0 = +g.dataset.h0, h1 = +g.dataset.h1;
    var m = h0 * 60 + (y - col.getBoundingClientRect().top) / (PX_HEURE / 60);
    return Math.max(h0 * 60, Math.min(h1 * 60 - 15, Math.round(m / 15) * 15));
  }
  function surClic(e) {
    if (G && G.bouge) return;
    if (e.target.closest('[data-act]')) return;
    var ev = e.target.closest('[data-cle]'); if (ev) { ficheEvenement(ev.dataset.cle); return; }
    var col = e.target.closest('.cal-col'); if (col) { menuCreneau(col.dataset.date, minuteDe(col, e.clientY), false); return; }
    var jj = e.target.closest('.cal-jj'); if (jj) { menuCreneau(jj.dataset.date, null, true); return; }
    var mj = e.target.closest('.cal-mj'); if (mj) menuCreneau(mj.dataset.date, null, false);
  }
  function debutGlisser(e) {
    if (e.button !== 0) return;
    var el = e.target.closest('.cal-ev, .cal-chip'); if (!el || el.classList.contains('annule')) return;
    var ev = CDS.evenement(D(), el.dataset.cle); if (!ev) return;
    e.preventDefault();   /* pas de sélection de texte ni de défilement pendant qu'on glisse */
    var r = el.getBoundingClientRect();
    G = {el: el, ev: ev, x0: e.clientX, y0: e.clientY, dy: e.clientY - r.top, bouge: false, cible: null};
    document.addEventListener('pointermove', bougerGlisser);
    document.addEventListener('pointerup', finGlisser, {once: true});
  }
  function bougerGlisser(e) {
    if (!G) return;
    if (!G.bouge && Math.abs(e.clientX - G.x0) + Math.abs(e.clientY - G.y0) < 6) return;
    if (!G.bouge) {
      G.bouge = true; G.fantome = G.el.cloneNode(true); G.fantome.classList.add('cal-fantome');
      var r = G.el.getBoundingClientRect(); G.fantome.style.cssText += ';position:fixed;width:' + r.width + 'px;height:' + r.height + 'px;left:0;top:0;z-index:50;pointer-events:none';
      document.body.appendChild(G.fantome); G.el.classList.add('cal-source');
    }
    G.fantome.style.transform = 'translate(' + (e.clientX - 20) + 'px,' + (e.clientY - G.dy) + 'px)';
    var sous = document.elementFromPoint(e.clientX, e.clientY);
    var col = sous && sous.closest('.cal-col'), jj = sous && sous.closest('.cal-jj'), mj = sous && sous.closest('.cal-mj');
    document.querySelectorAll('.cal-survol').forEach(function (x) { x.classList.remove('cal-survol'); });
    G.cible = null;
    if (col && !G.ev.journee) { G.cible = {date: col.dataset.date, minute: minuteDe(col, e.clientY - G.dy)}; col.classList.add('cal-survol'); G.fantome.dataset.heure = CDS.heureFR(G.cible.minute); }
    else if (jj || col) { var z = jj || col; G.cible = {date: z.dataset.date, minute: null}; z.classList.add('cal-survol'); }
    else if (mj) { G.cible = {date: mj.dataset.date, minute: null}; mj.classList.add('cal-survol'); }
  }
  function finGlisser() {
    document.removeEventListener('pointermove', bougerGlisser);
    var g = G; setTimeout(function () { G = null; }, 0);
    if (!g || !g.bouge) return;
    if (g.fantome) g.fantome.remove(); g.el.classList.remove('cal-source');
    document.querySelectorAll('.cal-survol').forEach(function (x) { x.classList.remove('cal-survol'); });
    var c = g.cible; if (!c) return;
    var heure = c.minute == null ? '' : CDS.mh(c.minute);
    if (c.date === g.ev.date && (c.minute == null || c.minute === g.ev.debut)) return;
    proposerDeplacement(g.ev.cle, c.date, heure);
  }

  /* ---------- Menu d'un moment libre ---------- */
  function menuCreneau(date, minute, journee) {
    if (!CDS.dateValide(date)) return;
    var m = minute == null ? 10 * 60 : minute, d = D();
    var conf = minute == null ? [] : CDS.conflitsPour(d, {date: date, debut: m, fin: m + 60, lieuCle: ''});
    var f = fenetre(quand(date, minute, journee || minute == null), '<p class="compte">Que voulez-vous noter ?</p><div class="cal-menu">' +
      '<button class="as-tuile" data-k="individuel"><b>Cours particulier</b><span>Accompagnement à domicile, en salle ou en visio</span></button>' +
      '<button class="as-tuile" data-k="stage"><b>Stage ou atelier</b><span>Une ou plusieurs journées</span></button>' +
      '<button class="as-tuile" data-k="donnee"><b>Formation que je donne</b><span>Participants, présences, attestations</span></button>' +
      '<button class="as-tuile" data-k="suivie"><b>Formation que je suis</b><span>Dates, coût, heures</span></button></div>' +
      (conf.length ? '<div class="alerte warn"><span>' + esc(CDS.texteConflit(d, conf[0])) + '</span></div>' : '') +
      '<div class="btns"><button class="btn" data-act-f="dispo">Noter ce moment comme créneau libre habituel</button></div>', 'petite');
    f.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'), a = e.target.closest('[data-act-f]');
      if (a) { fermer(f); var deb = minute == null ? 9 * 60 : m; try { O.modifier(function (dd) { CDS.ajouterDisponibilite(dd, {jour: CDS.jourSemaine(date), debut: CDS.mh(deb), fin: CDS.mh(Math.min(1440, deb + 180))}); }, 'Créneau libre noté (vous pouvez l’ajuster dans « Mes disponibilités »)'); } catch (er) { O.toast(er.message, 'bad'); } return; }
      if (!b) return;
      fermer(f);
      var k = b.dataset.k, h = CDS.mh(m);
      if (k === 'individuel') V16.ouvrirAssistant('individuel', {date: date, heure: h});
      else if (k === 'stage') V16.ouvrirAssistant('stage', {debut: date, heureDebut: minute == null ? '' : h});
      else V16.ouvrirAssistant('formation', {sens: k, date: date, debut: minute == null ? '09:00' : h, fin: CDS.mh(Math.min(1440, (minute == null ? 540 : m) + (minute == null ? 480 : 180)))});
    });
  }

  /* ---------- Fiche rapide d'un rendez-vous ---------- */
  function ficheEvenement(cle) {
    var d = D(), e = CDS.evenement(d, cle); if (!e) return O.toast('Rendez-vous introuvable', 'bad');
    var conf = CDS.chevauchements(d, CDS.evenements(d, e.date, e.date), {occupes: lireOccupe()}).filter(function (c) { return c.a === cle || c.b === cle; });
    var gens = e.personnes.length;
    var h = '<div class="cal-fiche" style="' + styleEv(d, e) + '"><span class="cal-type"><span class="pt"></span>' + esc(CDS.TYPES_AGENDA[e.type].nom) + '</span>' +
      '<dl class="as-resume"><dt>Quand</dt><dd>' + esc(quand(e.date, e.debut, e.journee)) + (e.journee ? ' (toute la journée)' : ' – ' + CDS.heureFR(e.fin)) + '</dd>' + (e.lieu ? '<dt>Où</dt><dd>' + esc(e.lieu) + '</dd>' : '') +
      (e.trajetAvant ? '<dt>Route</dt><dd>' + e.trajetAvant + ' min avant et après (calculé avec les km)</dd>' : '') + (gens ? '<dt>Personnes</dt><dd>' + gens + ' concernée(s)</dd>' : '') + (e.annule ? '<dt>État</dt><dd>Annulé</dd>' : '') + (e.deplace ? '<dt>État</dt><dd>Déplacé (prévu le ' + esc(dfr(e.ref.date)) + ')</dd>' : '') + '</dl>' +
      conf.map(function (c) { return '<div class="alerte warn"><span>' + esc(CDS.texteConflit(d, c)) + '</span></div>'; }).join('') + '</div>' +
      '<div class="btns"><button class="btn prim" data-f="ouvrir">Ouvrir la fiche</button>' + (e.annule ? '' : '<button class="btn" data-f="deplacer">Déplacer…</button>') + '</div>' +
      '<div class="cal-deplacer" hidden><div class="ligne2"><div class="champ"><label for="dp-date">Nouvelle date</label><input type="date" id="dp-date" value="' + e.date + '"></div>' + (e.journee ? '' : '<div class="champ"><label for="dp-heure">Nouvelle heure</label><input type="time" id="dp-heure" step="300" value="' + CDS.mh(e.debut) + '"></div>') + '</div><div class="btns"><button class="btn prim" data-f="valider">Continuer</button></div></div>';
    var f = fenetre(e.titre, h, 'petite');
    f.addEventListener('click', function (x) {
      var b = x.target.closest('[data-f]'); if (!b) return;
      if (b.dataset.f === 'deplacer') { f.querySelector('.cal-deplacer').hidden = false; f.querySelector('#dp-date').focus(); }
      if (b.dataset.f === 'valider') { var nd = f.querySelector('#dp-date').value, nh = f.querySelector('#dp-heure'); if (!CDS.dateValide(nd)) return O.toast('Choisissez une date', 'bad'); fermer(f); proposerDeplacement(cle, nd, nh ? nh.value : ''); }
      if (b.dataset.f === 'ouvrir') { fermer(f); ouvrirFiche(e); }
    });
  }
  function ouvrirFiche(e) {
    var p = e.cle.split(':');
    if (e.type === 'individuel') { U.aller('individuels', true); U.actions.individuel({dataset: {id: p[1]}}); return; }
    if (e.type === 'stage') { U.aller('stages', true); U.ouvrirStage(p[1]); return; }
    if (e.type === 'formation' || e.type === 'formationSuivie') { U.aller('formations', true); V.ouvrirFormation(p[1]); return; }
    var sid = e.ref.seanceId;
    if (!sid) {
      O.modifier(function (dd) { var cree = CDS.genererSeances(dd, e.date, e.date).filter(function (s) { return s.coursId === p[1]; }); if (cree[0]) sid = cree[0].id; });
      if (!sid) { var s = CDS.seanceDu(D(), p[1], p[2]); sid = s && s.id; }
    }
    if (sid) { U.aller('planning', true); U.ouvrirSeance(sid); }
  }

  /* ---------- Déplacer + message prêt ---------- */
  function proposerDeplacement(cle, date, heure) {
    var d = D(), e = CDS.evenement(d, cle); if (!e) return;
    var deb = heure ? CDS.hm(heure) : e.debut, duree = e.fin - e.debut;
    if (!e.journee && deb + duree > 1440) return O.toast('Le rendez-vous finirait après minuit', 'bad');
    var cand = {cle: e.cle, date: date, debut: e.journee ? 0 : deb, fin: e.journee ? 1440 : deb + duree, journee: e.journee, lieuCle: e.lieuCle, trajetAvant: e.trajetAvant, trajetApres: e.trajetApres};
    var conf = CDS.conflitsPour(d, cand);
    var note = e.type === 'cours' ? 'Seule cette séance est déplacée : les autres semaines ne changent pas.' : e.type === 'stage' ? 'Tout le stage est décalé d’autant de jours.' : '';
    var f = fenetre('Déplacer ce rendez-vous ?', '<p><b>' + esc(e.titre) + '</b></p><p class="cal-fleche"><span>' + esc(quand(e.date, e.debut, e.journee)) + '</span> → <b>' + esc(quand(date, deb, e.journee)) + '</b></p>' + (note ? '<p class="compte">' + esc(note) + '</p>' : '') +
      conf.map(function (c) { return '<div class="alerte warn"><span>' + esc(CDS.texteConflit(d, c)) + '</span></div>'; }).join('') +
      (e.personnes.length ? '<p class="compte">' + e.personnes.length + ' personne(s) concernée(s) : un message prêt à envoyer vous sera proposé.</p>' : '') +
      '<div class="btns"><button class="btn grand" data-v15="fermer">Ne rien changer</button><span class="esp"></span><button class="btn prim grand" data-f="ok">Déplacer</button></div>', 'petite');
    f.querySelector('[data-f=ok]').onclick = function () {
      var r = null;
      var ok = O.modifier(function (dd) { r = CDS.deplacer(dd, cle, date, heure); }, 'Rendez-vous déplacé');
      fermer(f);
      if (ok && r && r.personnes.length) fenetreMessage(CDS.messageDeplacement(D(), r), 'Prévenir les personnes');
    };
  }
  function fenetreMessage(m, titre) {
    var mails = m.destinataires.map(function (x) { return x.mail; }).filter(Boolean), tels = m.destinataires.map(function (x) { return x.tel; }).filter(Boolean);
    var f = fenetre(titre || 'Message prêt', '<textarea class="cal-message" rows="10" aria-label="Message">' + esc(m.texte) + '</textarea>' +
      '<p class="compte">' + m.destinataires.length + ' personne(s) : ' + esc(m.destinataires.slice(0, 8).map(function (x) { return x.nom; }).join(', ')) + (m.destinataires.length > 8 ? '…' : '') + ' — ' + mails.length + ' e-mail(s), ' + tels.length + ' téléphone(s).</p>' +
      '<div class="btns"><button class="btn prim" data-f="copier">Copier le message</button>' + (mails.length ? '<button class="btn" data-f="mail">Ouvrir dans la messagerie</button>' : '') + (tels.length ? '<button class="btn" data-f="tels">Copier les numéros</button>' : '') + (window.CarnetV18 ? '<button class="btn btn-wa" data-f="wa">' + (m.destinataires.length === 1 && CDS.numeroWhatsApp(m.destinataires[0].tel) ? 'WhatsApp' : 'WhatsApp (groupe)') + '</button>' : '') + '<button class="btn" data-v15="fermer">Plus tard</button></div>', 'moyenne');
    f.addEventListener('click', function (e) {
      var b = e.target.closest('[data-f]'); if (!b) return;
      var t = f.querySelector('textarea').value;
      if (b.dataset.f === 'copier') O.copier(t);
      if (b.dataset.f === 'tels') O.copier(tels.join(', '));
      if (b.dataset.f === 'wa') CarnetV18.ouvrir(m.destinataires.length === 1 && CDS.numeroWhatsApp(m.destinataires[0].tel) ? m.destinataires[0].tel : '', t);
      if (b.dataset.f === 'mail') { var u = 'mailto:?bcc=' + encodeURIComponent(mails.join(',')) + '&subject=' + encodeURIComponent('Changement d’horaire — ' + (D().asso.nom || 'yoga')) + '&body=' + encodeURIComponent(t); if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(u); else window.location.href = u; }
    });
    return f;
  }
  V.fenetreMessage = fenetreMessage;
  V.proposerDeplacement = proposerDeplacement;
  V.ficheEvenement = ficheEvenement;
  V.menuCreneau = menuCreneau;

  /* ---------- Avertissement dans le formulaire complet d'un accompagnement ---------- */
  V.avertirConflit = function (zone, x, id) {
    if (!zone) return;
    var deb = CDS.hm(x.heure), duree = CDS.nombre(x.duree, 600) || 60;
    if (!CDS.dateValide(x.date) || deb == null) { zone.innerHTML = ''; return; }
    var t = x.lieu === 'domicile' ? CDS.minutesTrajet(x.km, R().calendrier.vitesse) : 0;
    var conf = CDS.conflitsPour(D(), {cle: id ? 'ind:' + id : '', date: x.date, debut: deb, fin: deb + duree, lieuCle: x.lieu === 'domicile' ? 'dom:' + (id || 'nouveau') : x.lieu === 'salle' ? 'salle' : '', trajetAvant: t, trajetApres: t});
    zone.innerHTML = conf.map(function (c) { return '<div class="alerte warn"><span>' + esc(CDS.texteConflit(D(), c)) + '</span></div>'; }).join('') + (t ? '<p class="compte">Route estimée : ' + t + ' min avant et après.</p>' : '');
  };

  /* ================== Assistants : cours particulier, formation ================== */
  var ch = AI.ch, tuiles = AI.tuiles;
  function listeGens(v, q) {
    var n = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    var l = D().adherents.filter(function (a) { return a.statut !== 'ancien' && (!q || n(CDS.nomComplet(a)).indexOf(n(q)) >= 0); }).sort(function (a, b) { return CDS.nomComplet(a).localeCompare(CDS.nomComplet(b), 'fr'); });
    if (!l.length) return '<p class="compte">Personne ne correspond. Inscrivez d’abord la personne (« Inscrire une personne »).</p>';
    return l.slice(0, 40).map(function (a) { return '<button type="button" class="as-personne' + (v.adherentId === a.id ? ' choisie' : '') + '" data-id="' + a.id + '">' + esc(CDS.nomComplet(a)) + (a.ville ? '<small>' + esc(a.ville) + '</small>' : '') + '</button>'; }).join('') + (l.length > 40 ? '<p class="compte">… tapez quelques lettres pour trouver les autres.</p>' : '');
  }
  function boiteConflit(z, v) {
    var b = z.querySelector('.as-conflit'); if (!b) return;
    var x = {date: v.date, heure: v.heure, duree: v.duree, lieu: v.lieu || 'salle', km: v.km};
    V.avertirConflit(b, x, '');
  }
  V16.ASSISTANTS.individuel = function (dep) {
    var q = '';
    return {titre: 'Nouveau cours particulier', bouton: 'Enregistrer le rendez-vous', depart: Object.assign({date: O.auj(), heure: '10:00', duree: 60, lieu: 'domicile', tarif: 'adulte', km: ''}, dep || {}),
      etapes: [
        {titre: 'Avec qui ?', html: function (v) { return '<input type="search" class="as-cherche" placeholder="Tapez quelques lettres du nom…" aria-label="Chercher une personne"><div class="as-liste">' + listeGens(v, q) + '</div><span class="msg-tuiles" data-msg="adherentId"></span>'; },
          apres: function (z, v) { var s = z.querySelector('.as-cherche'); s.oninput = function () { q = s.value; z.querySelector('.as-liste').innerHTML = listeGens(v, q); }; z.querySelector('.as-liste').onclick = function (e) { var b = e.target.closest('[data-id]'); if (!b) return; v.adherentId = b.dataset.id; var a = CDS.parId(D().adherents, v.adherentId); if (a && a.tarifReduit) v.tarif = 'reduit'; z.querySelectorAll('.as-liste [data-id]').forEach(function (x) { x.classList.toggle('choisie', x === b); }); }; },
          verifier: function (v) { return v.adherentId ? {} : {adherentId: 'Touchez le nom de la personne'}; }},
        {titre: 'Quand ?', html: function (v) { return '<div class="ligne3">' + ch('date', 'Date', v.date, {type: 'date', req: true}) + ch('heure', 'Heure', v.heure, {type: 'time', req: true}) + ch('duree', 'Durée (minutes)', v.duree, {mode: 'numeric', req: true, ph: 'Ex. : 60'}) + '</div><div class="as-conflit"></div>'; },
          apres: function (z, v) { var maj = function () { AI.lire(z, v); boiteConflit(z, v); }; z.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', maj); i.addEventListener('change', maj); }); maj(); },
          verifier: function (v) { var e = {}, n = CDS.nombre(v.duree, 600); if (!CDS.dateValide(v.date)) e.date = 'Choisissez la date'; if (CDS.hm(v.heure) == null) e.heure = 'Choisissez l’heure (ex. : 14:00)'; if (!(n >= 15 && n <= 600)) e.duree = 'Entre 15 et 600 minutes'; else if (CDS.hm(v.heure) != null && CDS.hm(v.heure) + n > 1440) e.duree = 'Le rendez-vous finirait après minuit'; return e; }},
        {titre: 'Où ?', html: function (v) { return tuiles('lieu', {domicile: ['À domicile', 'Chez la personne'], salle: ['En salle', ''], visio: ['En visio', '']}, v.lieu) + '<div class="as-si" data-si="km"' + (v.lieu === 'domicile' ? '' : ' hidden') + '><div class="ligne2" style="margin-top:12px">' + ch('km', 'Km aller-retour', v.km, {mode: 'decimal', ph: 'Ex. : 24', aide: 'Sert au prix du déplacement et au temps de route.'}) + '</div></div><p class="compte" style="margin-top:14px">Tarif</p>' + tuiles('tarif', {adulte: ['Adulte', eur(D().asso.tarifs.indivAdulte) + ' / h'], reduit: ['Enfant, ado, étudiant', eur(D().asso.tarifs.indivReduit) + ' / h']}, v.tarif, true) + '<label class="coche" style="margin-top:12px"><input type="checkbox" data-a="presentation"' + (v.presentation ? ' checked' : '') + '> Séance de présentation (offerte)</label><div class="as-conflit"></div>'; },
          surChoix: function (k, val, v, z) { if (k === 'lieu') z.querySelector('[data-si=km]').hidden = val !== 'domicile'; boiteConflit(z, v); },
          apres: function (z, v) { var i = z.querySelector('[data-a=km]'); if (i) i.addEventListener('input', function () { AI.lire(z, v); boiteConflit(z, v); }); boiteConflit(z, v); },
          verifier: function (v) { return v.lieu === 'domicile' && v.km !== '' && v.km != null && CDS.nombre(v.km, 2000) == null ? {km: 'Un nombre de km (ex. : 24)'} : {}; }}
      ],
      resume: function (v) {
        var a = CDS.parId(D().adherents, v.adherentId), prix = CDS.prixIndividuel(D().asso.tarifs, {tarif: v.tarif, duree: v.duree, lieu: v.lieu, km: v.km, presentation: v.presentation});
        return AI.resumeLignes([['Avec', CDS.nomComplet(a)], ['Quand', quand(v.date, CDS.hm(v.heure)) + ' (' + v.duree + ' min)'], ['Où', {domicile: 'À domicile', salle: 'En salle', visio: 'En visio'}[v.lieu] + (v.lieu === 'domicile' && v.km ? ' — ' + v.km + ' km aller-retour' : '')], ['Prix', v.presentation ? 'Offerte' : eur(prix)]]) + '<div class="as-conflit"></div>';
      },
      fin: function (dd, v) {
        var x = {id: CDS.id('ind'), adherentId: v.adherentId, date: v.date, heure: CDS.mh(CDS.hm(v.heure)), duree: CDS.nombre(v.duree, 600) || 60, lieu: v.lieu, km: v.lieu === 'domicile' ? (CDS.nombre(v.km, 2000) || '') : '', tarif: v.tarif === 'reduit' ? 'reduit' : 'adulte', presentation: !!v.presentation, fait: false, objectifs: '', notes: ''};
        x.prix = CDS.prixIndividuel(dd.asso.tarifs, x); dd.individuels.push(x); v._id = x.id;
      },
      apres: function () { O.toast('Rendez-vous enregistré', 'ok'); if (U.etat.vue !== 'calendrier') U.aller('calendrier'); }
    };
  };
  /* Formation : les dates se saisissent ligne par ligne */
  function lignesSessions(v) {
    var n = Math.max(1, Math.min(30, +v.nbSessions || 1)), h = '';
    for (var i = 0; i < n; i++) {
      h += '<div class="as-session"><span class="num">' + (i + 1) + '</span>' + ch('s' + i + '_date', 'Date', v['s' + i + '_date'], {type: 'date', req: i === 0}) +
        ch('s' + i + '_debut', 'Début', v['s' + i + '_debut'], {type: 'time'}) + ch('s' + i + '_fin', 'Fin', v['s' + i + '_fin'], {type: 'time'}) + ch('s' + i + '_pause', 'Pause (min)', v['s' + i + '_pause'], {mode: 'numeric', ph: '0'}) + '</div>';
    }
    return h;
  }
  function sessionsDe(v) {
    var out = [], err = {};
    for (var i = 0; i < Math.max(1, +v.nbSessions || 1); i++) {
      var dt = v['s' + i + '_date']; if (!dt && i > 0) continue;
      try { out.push(CDS.verifierSession({id: v['s' + i + '_id'], date: dt, debut: v['s' + i + '_debut'], fin: v['s' + i + '_fin'], pause: v['s' + i + '_pause']})); } catch (e) { err['s' + i + '_date'] = e.message; }
    }
    return {sessions: out, erreurs: err};
  }
  V16.ASSISTANTS.formation = function (dep) {
    dep = dep || {};
    var v0 = {sens: dep.sens || 'donnee', nbSessions: 1, s0_date: dep.date || '', s0_debut: dep.debut || '09:00', s0_fin: dep.fin || '17:00', s0_pause: dep.debut === '' ? '' : (dep.fin && CDS.hm(dep.fin) - CDS.hm(dep.debut) > 360 ? 60 : 0), places: 10, financement: 'perso'};
    var f = dep.id ? CDS.parId(D().formations, dep.id) : null;
    if (f) {
      v0 = {id: f.id, sens: f.sens, titre: f.titre, organisme: f.organisme, formateur: f.formateur, lieu: f.lieu, places: f.places || '', prix: f.prix || '', cout: f.cout || '', financement: f.financement, heuresDeclarees: f.heuresDeclarees, objectifs: f.objectifs, programme: f.programme, prerequis: f.prerequis, notes: f.notes, statut: f.statut, nbSessions: f.sessions.length || 1};
      f.sessions.forEach(function (s, i) { v0['s' + i + '_id'] = s.id; v0['s' + i + '_date'] = s.date; v0['s' + i + '_debut'] = s.debut; v0['s' + i + '_fin'] = s.fin; v0['s' + i + '_pause'] = s.pause || ''; });
    }
    return {titre: f ? 'Modifier la formation' : 'Nouvelle formation', bouton: f ? 'Enregistrer les changements' : 'Créer la formation', depart: v0,
      etapes: [
        {titre: 'Quelle formation ?', html: function (v) { return (f ? '' : tuiles('sens', {donnee: ['Une formation que je donne', 'Participants, présences, attestations'], suivie: ['Une formation que je suis', 'Formation continue : dates, coût, heures']}, v.sens) + '<div style="margin-top:12px"></div>') + ch('titre', 'Intitulé', v.titre, {req: true, ph: 'Ex. : Yoga sur chaise pour aides à domicile'}) + '<div class="ligne2"><div data-si="organisme"' + (v.sens === 'suivie' ? '' : ' hidden') + '>' + ch('organisme', 'Organisme de formation', v.organisme, {ph: 'Ex. : Institut …'}) + '</div><div data-si="formateur"' + (v.sens === 'suivie' ? ' hidden' : '') + '>' + ch('formateur', 'Formatrice / formateur', v.formateur != null ? v.formateur : (D().asso.responsable || ''), {}) + '</div>' + ch('lieu', 'Lieu', v.lieu, {ph: 'Ex. : Salle de Noyers-sur-Jabron, ou « en visio »'}) + '</div>'; },
          surChoix: function (k, val, v, z) { if (k === 'sens') { z.querySelector('[data-si=organisme]').hidden = val !== 'suivie'; z.querySelector('[data-si=formateur]').hidden = val === 'suivie'; } },
          verifier: function (v) { return (v.titre || '').trim() ? {} : {titre: 'Donnez un intitulé'}; }},
        {titre: 'Quelles dates ?', aide: 'Une ligne par jour (ou demi-journée). Laissez les heures vides pour une journée entière (comptée 7 h).', html: function (v) { return '<div class="as-sessions">' + lignesSessions(v) + '</div><button type="button" class="btn petit" data-plus>+ Ajouter une date</button>'; },
          apres: function (z, v) { z.querySelector('[data-plus]').onclick = function () { AI.lire(z, v); var n = +v.nbSessions || 1; var der = v['s' + (n - 1) + '_date']; v.nbSessions = n + 1; v['s' + n + '_debut'] = v['s' + (n - 1) + '_debut']; v['s' + n + '_fin'] = v['s' + (n - 1) + '_fin']; v['s' + n + '_pause'] = v['s' + (n - 1) + '_pause']; if (CDS.dateValide(der)) v['s' + n + '_date'] = CDS.ajouterJours(der, 1); z.querySelector('.as-sessions').innerHTML = lignesSessions(v); }; },
          verifier: function (v) { var r = sessionsDe(v); if (!r.sessions.length && !Object.keys(r.erreurs).length) r.erreurs.s0_date = 'Choisissez au moins une date'; return r.erreurs; }},
        {titre: 'Combien ?', html: function (v) {
          if (v.sens === 'suivie') return '<div class="ligne2">' + ch('cout', 'Coût total (€)', v.cout, {mode: 'decimal', ph: 'Ex. : 450'}) + ch('heuresDeclarees', 'Nombre d’heures (facultatif)', v.heuresDeclarees, {mode: 'decimal', ph: 'Calculé avec les dates si vide', aide: 'Celui de l’attestation de l’organisme, s’il est différent.'}) + '</div><p class="compte">Payée par</p>' + tuiles('financement', CDS.FINANCEMENTS, v.financement, true);
          return '<div class="ligne2">' + ch('places', 'Places', v.places, {mode: 'numeric', ph: 'Ex. : 10', aide: '0 = sans limite'}) + ch('prix', 'Prix par participant (€)', v.prix, {mode: 'decimal', ph: 'Ex. : 90'}) + '</div>';
        },
          verifier: function (v) { var e = {}; if (v.sens === 'suivie') { if (v.cout !== '' && v.cout != null && CDS.montant(v.cout) == null) e.cout = 'Un montant en euros (ex. : 450)'; if (v.heuresDeclarees !== '' && v.heuresDeclarees != null && CDS.nombre(v.heuresDeclarees, 2000) == null) e.heuresDeclarees = 'Un nombre d’heures (ex. : 21)'; } else { if (v.places !== '' && v.places != null && CDS.nombre(v.places, 500) == null) e.places = 'Un nombre entre 0 et 500'; if (v.prix !== '' && v.prix != null && CDS.montant(v.prix) == null) e.prix = 'Un prix en euros (ex. : 90)'; } return e; }},
        {titre: 'Contenu', aide: 'Facultatif : repris sur le programme et les attestations.', html: function (v) { return v.sens === 'suivie' ? ch('notes', 'Notes', v.notes, {type: 'textarea', ph: 'Ex. : attestation à demander, documents à lire avant…'}) : ch('objectifs', 'Objectifs', v.objectifs, {type: 'textarea', ph: 'Ex. : savoir proposer 15 minutes de yoga sur chaise en sécurité.'}) + ch('programme', 'Programme', v.programme, {type: 'textarea', ph: 'Ex. : Matin 1 : postures assises… Matin 2 : …'}) + ch('prerequis', 'Prérequis', v.prerequis, {ph: 'Ex. : aucun'}); }}
      ],
      resume: function (v) {
        var r = sessionsDe(v), h = r.sessions.reduce(function (m, s) { return m + CDS.heuresSession(s); }, 0);
        return AI.resumeLignes([['Intitulé', v.titre], ['Sens', v.sens === 'suivie' ? 'Formation que je suis' : 'Formation que je donne'], ['Dates', r.sessions.map(function (s) { return dfr(s.date) + (s.debut ? ' ' + CDS.heureFR(CDS.hm(s.debut)) + '–' + CDS.heureFR(CDS.hm(s.fin)) : ''); }).join(' · ')], ['Durée', String(v.sens === 'suivie' && v.heuresDeclarees ? v.heuresDeclarees : h).replace('.', ',') + ' h'], ['Lieu', v.lieu], v.sens === 'suivie' ? ['Coût', v.cout ? eur(CDS.montant(v.cout)) : ''] : ['Prix', v.prix ? eur(CDS.montant(v.prix)) + ' par participant' : 'gratuit'], v.sens === 'suivie' ? null : ['Places', v.places || 'sans limite']]);
      },
      fin: function (dd, v) {
        var r = sessionsDe(v); if (Object.keys(r.erreurs).length) throw new Error(r.erreurs[Object.keys(r.erreurs)[0]]);
        var ex = v.id ? CDS.parId(dd.formations, v.id) : null;
        var fo = CDS.creerFormation(dd, {id: v.id, sens: v.sens, titre: v.titre, organisme: v.organisme, formateur: v.formateur, lieu: v.lieu, sessions: r.sessions, places: v.sens === 'suivie' ? 0 : v.places, prix: v.sens === 'suivie' ? 0 : v.prix, cout: v.sens === 'suivie' ? v.cout : 0, financement: v.financement, heuresDeclarees: v.sens === 'suivie' ? v.heuresDeclarees : '', objectifs: v.objectifs, programme: v.programme, prerequis: v.prerequis, notes: v.notes, statut: v.statut, participants: ex ? ex.participants : [], certificatId: ex ? ex.certificatId : ''});
        if (ex) fo.certificatRecu = ex.certificatRecu;
        v._id = fo.id;
      },
      apres: function (v) { O.toast(f ? 'Formation enregistrée' : 'Formation créée', 'ok'); U.etat.sous.formations = v.sens === 'suivie' ? 'suivies' : 'donnees'; U.aller('formations', true); V.ouvrirFormation(v._id); }
    };
  };

  /* ================== Mes disponibilités ================== */
  var DSP = {jours: 14, duree: 0};
  function ouvrirDispos() {
    var f = fenetre('Mes disponibilités pour des cours particuliers', '<div class="dsp"></div>', 'large');
    function dessiner() {
      var d = D(), r = R().calendrier, duree = DSP.duree || r.dureeCreneau, du = O.auj(), au = CDS.ajouterJours(du, DSP.jours - 1);
      var now = new Date(), mx = du + 'T' + CDS.mh(now.getHours() * 60 + now.getMinutes());
      var libres = CDS.creneauxLibres(d, du, au, {duree: duree, maintenant: mx, occupes: lireOccupe()});
      var msg = CDS.texteDisponibilites(d, libres, {duree: duree}), site = CDS.texteDisposSemaine(d);
      f.querySelector('.dsp').innerHTML = '<div class="grille g2"><div class="carte sans-repli"><h3>Mes créneaux habituels</h3><p class="compte">Les moments de la semaine où vous acceptez des cours particuliers. Notez-les une fois pour toutes.</p>' +
        (d.disponibilites.length ? '<ul class="liste-simple">' + d.disponibilites.map(function (z) { return '<li><span><b>' + esc(maj1(CDS.JOURS[z.jour])) + '</b> — ' + esc(CDS.heureFR(CDS.hm(z.debut))) + ' à ' + esc(CDS.heureFR(CDS.hm(z.fin))) + '</span><button class="btn petit" data-retirer="' + z.id + '" title="Retirer ce créneau">Retirer</button></li>'; }).join('') + '</ul>' : '<p class="compte"><i>Aucun créneau noté.</i></p>') +
        '<div class="form dsp-ajout"><div class="ligne3"><div class="champ"><label for="dsp-jour">Jour</label><select id="dsp-jour">' + [1, 2, 3, 4, 5, 6, 7].map(function (j) { return '<option value="' + j + '">' + maj1(CDS.JOURS[j]) + '</option>'; }).join('') + '</select></div><div class="champ"><label for="dsp-debut">De</label><input type="time" id="dsp-debut" value="14:00" step="900"></div><div class="champ"><label for="dsp-fin">À</label><input type="time" id="dsp-fin" value="17:00" step="900"></div></div><button class="btn" data-ajout>+ Ajouter ce créneau</button></div>' +
        '<h4>Pour le site</h4><textarea class="cal-message" rows="6" id="dsp-site" aria-label="Texte pour le site">' + esc(site) + '</textarea><div class="btns"><button class="btn" data-copier="site">Copier le texte pour le site</button>' + (window.PUBLIER ? '<button class="btn" data-publier>Ouvrir « Site et réseaux »</button>' : '') + '</div></div>' +
        '<div class="carte sans-repli"><h3>Ce qui est vraiment libre</h3><div class="ligne2"><div class="champ"><label for="dsp-periode">Sur</label><select id="dsp-periode">' + O.options({7: 'les 7 prochains jours', 14: 'les 2 prochaines semaines', 28: 'les 4 prochaines semaines'}, String(DSP.jours)) + '</select></div><div class="champ"><label for="dsp-duree">Pour un cours de</label><select id="dsp-duree">' + O.options({30: '30 min', 45: '45 min', 60: '1 h', 75: '1 h 15', 90: '1 h 30', 120: '2 h'}, String(duree)) + '</select></div></div>' +
        '<p class="compte">Retirés : les cours, les rendez-vous (avec le temps de route), les stages, les formations' + (lireOccupe() ? ' et les moments occupés de votre agenda' : '') + '.</p><textarea class="cal-message" rows="12" id="dsp-msg" aria-label="Message">' + esc(msg) + '</textarea><div class="btns"><button class="btn prim" data-copier="msg">Copier le message</button>' + (window.CarnetV18 ? '<button class="btn btn-wa" data-wa>Envoyer par WhatsApp</button>' : '') + '</div></div></div>';
    }
    f.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('[data-retirer]')) { var id = t.closest('[data-retirer]').dataset.retirer; O.modifier(function (d) { d.disponibilites = d.disponibilites.filter(function (z) { return z.id !== id; }); }, 'Créneau retiré'); dessiner(); }
      if (t.closest('[data-ajout]')) { var ok = O.modifier(function (d) { CDS.ajouterDisponibilite(d, {jour: f.querySelector('#dsp-jour').value, debut: f.querySelector('#dsp-debut').value, fin: f.querySelector('#dsp-fin').value}); }, 'Créneau ajouté'); if (ok) dessiner(); }
      if (t.closest('[data-copier]')) O.copier(f.querySelector(t.closest('[data-copier]').dataset.copier === 'site' ? '#dsp-site' : '#dsp-msg').value);
      if (t.closest('[data-publier]')) { fermer(f); U.aller('publier'); }
      if (t.closest('[data-wa]')) CarnetV18.ouvrir('', f.querySelector('#dsp-msg').value);
    });
    f.addEventListener('change', function (e) { if (e.target.id === 'dsp-periode') { DSP.jours = +e.target.value; dessiner(); } if (e.target.id === 'dsp-duree') { DSP.duree = +e.target.value; dessiner(); } });
    dessiner();
    return f;
  }
  V.ouvrirDispos = ouvrirDispos;

  /* ================== Rubrique Formations ================== */
  function lignePeriode(f) { var p = CDS.periodeFormation(f); return p.du ? (p.du === p.au ? dfr(p.du) : dfr(p.du) + ' → ' + dfr(p.au)) : 'sans date'; }
  function heuresTxt(h) { return String(Math.round(h * 100) / 100).replace('.', ',') + ' h'; }
  function vueFormations() {
    var d = D(), s = O.sous('formations', 'donnees');
    var h = O.onglets('formations', [['donnees', 'Que je donne'], ['suivies', 'Que je suis'], ['bilan', 'Bilan']]);
    if (s === 'bilan') return h + vueBilan(d);
    var sens = s === 'suivies' ? 'suivie' : 'donnee';
    var l = d.formations.filter(function (f) { return f.sens === sens; }).sort(function (a, b) { return (CDS.periodeFormation(b).du || '').localeCompare(CDS.periodeFormation(a).du || ''); });
    var btn = '<button class="btn prim" data-act="v17-formation-nouvelle" data-sens="' + sens + '">+ Nouvelle formation</button>';
    if (!l.length) return h + '<div class="carte vide"><div class="gros">🎓</div><p>' + (sens === 'donnee' ? 'Aucune formation donnée pour l’instant. Le logiciel gère les dates, les participants, les présences, la feuille d’émargement et les attestations de fin de formation.' : 'Aucune formation suivie notée. Notez vos formations (dates, coût, heures) : le bilan additionne vos heures de formation continue.') + '</p>' + btn + '</div>';
    return h + '<div class="outils-liste"><span class="compte">' + l.length + ' formation(s)</span><span class="esp"></span>' + btn + '</div><div class="cartes-liste">' + l.map(function (f) {
      var b = CDS.budgetFormation(d, f), passe = (CDS.periodeFormation(f).au || '9999') < O.auj();
      return '<div class="mini" data-act="v17-formation" data-id="' + f.id + '"><b>' + esc(f.titre) + '</b><small class="compte">' + esc(lignePeriode(f)) + ' · ' + f.sessions.length + ' date(s) · ' + heuresTxt(CDS.heuresFormation(f)) + '<br>' + esc(sens === 'suivie' ? (f.organisme || '') : (f.lieu || '')) + '</small><div class="btns" style="margin-top:10px">' +
        (sens === 'donnee' ? O.tag(b.participants + (f.places ? ' / ' + f.places : '') + ' participant(s)', f.places && b.participants >= f.places ? 'warn' : 'ok') + (f.prix ? O.tag(eur(b.recettesPrevues), 'info') : '') : (f.cout ? O.tag(eur(f.cout), 'info') : '') + (f.certificatRecu ? O.tag('Attestation reçue', 'ok') : '')) +
        (f.statut === 'annulee' ? O.tag('Annulée', 'bad') : f.statut === 'faite' || passe ? O.tag('Faite', 'neutre') : '') + '</div></div>';
    }).join('') + '</div>';
  }
  function vueBilan(d) {
    var sa = U.etat.saison || CDS.saison(O.auj()), bo = CDS.bornesSaison(sa);
    var b = CDS.bilanFormationsSuivies(d, bo.debut, bo.fin), a0 = +CDS.saison(O.auj()).slice(0, 4), choix = {};
    for (var an = a0 + 1; an >= a0 - 5; an--) choix[an + '-' + (an + 1)] = 'Saison ' + an + '–' + (an + 1);
    var donnees = d.formations.filter(function (f) { var p = CDS.periodeFormation(f); return f.sens === 'donnee' && f.statut !== 'annulee' && p.du && p.du <= bo.fin && p.au >= bo.debut; });
    var part = 0, hDisp = 0, rec = 0; donnees.forEach(function (f) { part += f.participants.length; hDisp += CDS.heuresFormation(f); rec += CDS.budgetFormation(d, f).recettesPrevues; });
    return '<div class="outils-liste"><label for="fo-saison">Saison</label> <select id="fo-saison">' + O.options(choix, sa) + '</select></div><div class="grille kpis">' + O.kpi(heuresTxt(b.heures), 'heures de formation suivies', b.nombre + ' formation(s)', 'formations', 'suivies') + O.kpi(eur(b.cout), 'coût de mes formations', '', 'formations', 'suivies') + O.kpi(donnees.length, 'formations données', part + ' participant(s)', 'formations', 'donnees') + O.kpi(heuresTxt(hDisp), 'heures données', eur(rec) + ' prévus', 'formations', 'donnees') + '</div>' +
      '<div class="grille g2"><div class="carte"><h3>Formations suivies — saison ' + esc(sa.replace('-', '–')) + '</h3>' + (b.liste.length ? '<ul class="liste-simple">' + b.liste.map(function (f) { return '<li data-act="v17-formation" data-id="' + f.id + '" style="cursor:pointer"><span><b>' + esc(f.titre) + '</b><br><small class="compte">' + esc(lignePeriode(f)) + (f.organisme ? ' · ' + esc(f.organisme) : '') + '</small></span><span>' + heuresTxt(CDS.heuresFormation(f)) + ' · ' + eur(f.cout) + '</span></li>'; }).join('') + '</ul>' : '<p class="compte">Aucune sur cette saison.</p>') +
      (Object.keys(b.parFinancement).length ? '<h4>Qui a payé</h4><ul class="liste-simple">' + Object.keys(b.parFinancement).map(function (k) { return '<li><span>' + esc(CDS.FINANCEMENTS[k] || k) + '</span><span>' + eur(b.parFinancement[k]) + '</span></li>'; }).join('') + '</ul>' : '') + '<div class="btns"><button class="btn" data-act="v17-bilan-pdf">Bilan en PDF</button></div></div>' +
      '<div class="carte"><h3>Formations données — saison ' + esc(sa.replace('-', '–')) + '</h3>' + (donnees.length ? '<ul class="liste-simple">' + donnees.map(function (f) { return '<li data-act="v17-formation" data-id="' + f.id + '" style="cursor:pointer"><span><b>' + esc(f.titre) + '</b><br><small class="compte">' + esc(lignePeriode(f)) + '</small></span><span>' + f.participants.length + ' pers. · ' + heuresTxt(CDS.heuresFormation(f)) + '</span></li>'; }).join('') + '</ul>' : '<p class="compte">Aucune sur cette saison.</p>') + '</div></div>';
  }
  function ficheFormation(id) {
    var d = D(), f = CDS.parId(d.formations, id); if (!f) return '<p class="compte">Formation introuvable.</p>';
    var b = CDS.budgetFormation(d, f), donnee = f.sens === 'donnee';
    var h = '<div class="kv"><span>Sens</span><span>' + (donnee ? 'Formation que je donne' : 'Formation que je suis') + '</span>' + (f.organisme ? '<span>Organisme</span><span>' + esc(f.organisme) + '</span>' : '') + (f.formateur && donnee ? '<span>Formatrice</span><span>' + esc(f.formateur) + '</span>' : '') + '<span>Lieu</span><span>' + esc(f.lieu || '—') + '</span><span>Durée</span><span>' + heuresTxt(CDS.heuresFormation(f)) + '</span>' +
      (donnee ? '<span>Prix</span><span>' + (f.prix ? eur(f.prix) + ' par participant' : 'Gratuit') + '</span><span>Places</span><span>' + b.participants + ' / ' + (f.places || '∞') + '</span>' : '<span>Coût</span><span>' + eur(f.cout) + ' — ' + esc(CDS.FINANCEMENTS[f.financement] || '') + '</span>') +
      '<span>État</span><span>' + O.tag(CDS.STATUTS_FORMATION[f.statut] || 'Prévue', f.statut === 'annulee' ? 'bad' : f.statut === 'faite' ? 'ok' : 'info') + '</span></div>';
    h += '<h4>Dates</h4><ul class="liste-simple">' + f.sessions.map(function (s) { return '<li><span>' + esc(maj1(CDS.jourLong(s.date))) + ' ' + s.date.slice(0, 4) + '</span><span>' + (s.debut ? esc(CDS.heureFR(CDS.hm(s.debut)) + ' – ' + CDS.heureFR(CDS.hm(s.fin))) + (s.pause ? ' (pause ' + s.pause + ' min)' : '') : 'Journée') + ' · ' + heuresTxt(CDS.heuresSession(s)) + '</span></li>'; }).join('') + '</ul>';
    if (donnee) {
      h += '<h4>Participants et présences</h4>' + (f.participants.length ? '<div class="tableau-wrap"><table class="tableau fo-presences"><thead><tr><th>Participant</th>' + f.sessions.map(function (s) { return '<th title="' + esc(dfr(s.date)) + '">' + esc(s.date.slice(8, 10) + '/' + s.date.slice(5, 7)) + '</th>'; }).join('') + '<th>Heures</th><th>Paiement</th><th></th></tr></thead><tbody>' +
        f.participants.map(function (p) {
          return '<tr><td>' + esc(CDS.nomParticipant(d, p)) + (p.structure ? '<br><small class="compte">' + esc(p.structure) + '</small>' : '') + '</td>' + f.sessions.map(function (s) { return '<td class="centre"><input type="checkbox" data-act="v17-presence" data-f="' + f.id + '" data-p="' + p.id + '" data-s="' + s.id + '" aria-label="Présent(e) le ' + esc(dfr(s.date)) + '"' + (p.presences[s.id] ? ' checked' : '') + '></td>'; }).join('') +
            '<td class="nowrap">' + heuresTxt(CDS.heuresParticipant(f, p)) + '</td><td>' + (p.paye ? O.tag('Payé', 'ok') : f.prix ? '<button class="btn petit" data-act="v17-formation-payer" data-f="' + f.id + '" data-p="' + p.id + '">Encaisser</button>' : '—') + '</td><td class="nowrap"><button class="btn petit" data-act="v17-formation-attestation" data-f="' + f.id + '" data-p="' + p.id + '" title="Attestation de fin de formation">Attestation</button> <button class="btn petit dang" data-act="v17-formation-retirer" data-f="' + f.id + '" data-p="' + p.id + '" title="Retirer">×</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<p class="compte">Aucun participant pour l’instant.</p>');
      h += '<div class="form fo-ajout"><div class="ligne2"><div class="champ"><label for="fo-adh">Un adhérent</label><select id="fo-adh">' + O.optionsAdherents('', true) + '</select></div><div class="champ"><label for="fo-nom">… ou une autre personne</label><input id="fo-nom" placeholder="Prénom Nom"></div></div><div class="ligne2"><div class="champ"><label for="fo-mail">E-mail (autre personne)</label><input id="fo-mail" type="email" placeholder="Ex. : prenom@exemple.fr"></div><div class="champ"><label for="fo-structure">Structure (facultatif)</label><input id="fo-structure" placeholder="Ex. : ADMR Sisteron"></div></div><button class="btn" data-act="v17-formation-inscrire" data-f="' + f.id + '">+ Inscrire</button></div>';
      h += '<div class="btns"><button class="btn" data-act="v17-formation-emargement" data-f="' + f.id + '">Feuille d’émargement (PDF)</button><button class="btn" data-act="v17-formation-attestations" data-f="' + f.id + '">Toutes les attestations (PDF)</button><button class="btn" data-act="v17-formation-programme" data-f="' + f.id + '">Programme (PDF)</button></div>';
      if (f.objectifs || f.programme) h += '<h4>Programme</h4>' + (f.objectifs ? '<p><b>Objectifs :</b> ' + esc(f.objectifs) + '</p>' : '') + (f.programme ? '<p class="pre">' + esc(f.programme) + '</p>' : '');
    } else {
      h += '<label class="coche"><input type="checkbox" data-act="v17-formation-certificat" data-f="' + f.id + '"' + (f.certificatRecu ? ' checked' : '') + '> Attestation ou certificat reçu de l’organisme</label>' + (f.notes ? '<p class="pre">' + esc(f.notes) + '</p>' : '') + '<p class="compte">Astuce : numérisez l’attestation reçue (bouton « Numériser ») pour la garder avec les documents de l’association.</p>';
    }
    h += '<div class="btns"><button class="btn" data-act="v17-formation-modifier" data-f="' + f.id + '">Modifier</button>' + (f.statut !== 'faite' ? '<button class="btn" data-act="v17-formation-statut" data-f="' + f.id + '" data-s="faite">Marquer comme faite</button>' : '<button class="btn" data-act="v17-formation-statut" data-f="' + f.id + '" data-s="prevue">Remettre « prévue »</button>') + (f.statut !== 'annulee' ? '<button class="btn" data-act="v17-formation-statut" data-f="' + f.id + '" data-s="annulee">Annuler la formation</button>' : '') + '<button class="btn dang" data-act="v17-formation-supprimer" data-f="' + f.id + '">Supprimer</button></div>';
    return h;
  }
  V.ouvrirFormation = function (id) {
    var f = CDS.parId(D().formations, id); if (!f) return;
    O.ouvrirDetail(f.titre, ficheFormation(id), null, function () { var c = document.getElementById('detail-contenu'); if (c) c.innerHTML = ficheFormation(id); });
    if (f.sens === 'donnee') document.getElementById('detail').classList.add('large');
  };

  /* ---------- PDF des formations ---------- */
  function jsPDF() { var J = window.jspdf && window.jspdf.jsPDF; if (!J) throw new Error('Module PDF indisponible'); return J; }
  function couleurDoc() { var h = R().documents.couleur || '#4A7C6F'; return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function enregistrerPDF(doc, nom) { if (V15.piedPDF) V15.piedPDF(doc); if (O.horsCadre()) S.exports.telecharger(nom.replace(/[^\p{L}\p{N} _-]+/gu, '-').slice(0, 80) + '.pdf', doc.output('blob')); }
  function attestationsPDF(f, participants) {
    var d = D(), J = jsPDF(), doc = new J({unit: 'mm', format: 'a4'}), c = couleurDoc(), asso = d.asso || {};
    participants.forEach(function (p, i) {
      if (i) doc.addPage();
      var a = CDS.attestation(d, f, p), y = 26;
      doc.setFillColor(c[0], c[1], c[2]); doc.rect(0, 0, 210, 4, 'F');
      if (window.CarnetV132 && CDS.coordonneesImprimes(d).actif) {
        y = CarnetV132.entetePDF(doc, {x: 20, y: 12, largeur: 170, grand: true});
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(90); [asso.rna ? 'RNA ' + asso.rna : '', asso.siret ? 'SIRET ' + asso.siret : ''].filter(Boolean).forEach(function (l) { doc.text(l, 20, y); y += 4.5; });
      } else {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text(asso.nom || '', 20, y); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90);
      [asso.sousTitre, [asso.adresse, [asso.cp, asso.ville].filter(Boolean).join(' ')].filter(Boolean).join(', '), [asso.tel, asso.mail].filter(Boolean).join(' · '), asso.rna ? 'RNA ' + asso.rna : '', asso.siret ? 'SIRET ' + asso.siret : ''].filter(Boolean).forEach(function (l) { y += 5; doc.text(l, 20, y); });
      }
      doc.setTextColor(0); y = Math.max(72, y + 14);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(c[0], c[1], c[2]); doc.text('Attestation de fin de formation', 105, y, {align: 'center'}); doc.setTextColor(0); y += 18;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(11.5);
      doc.splitTextToSize(a.texte, 170).forEach(function (l) { doc.text(l, 20, y); y += 7; }); y += 6;
      var lignes = [['Intitulé', a.titre], ['Dates', a.du === a.au ? dfr(a.du) : 'du ' + dfr(a.du) + ' au ' + dfr(a.au)], ['Lieu', a.lieu || '—'], ['Formatrice', a.formateur || '—'], ['Durée suivie', heuresTxt(a.heuresSuivies) + ' sur ' + heuresTxt(a.heuresPrevues) + ' (' + a.assiduite + ' %)']];
      if (a.objectifs) lignes.push(['Objectifs', a.objectifs]);
      lignes.forEach(function (l) { doc.setFont('helvetica', 'bold'); doc.text(l[0], 20, y); doc.setFont('helvetica', 'normal'); var t = doc.splitTextToSize(String(l[1]), 120); doc.text(t, 62, y); y += 7 * t.length; });
      y += 14; doc.text('Fait à ' + (asso.ville || '…………………') + ', le ' + new Date().toLocaleDateString('fr-FR'), 20, y); y += 10;
      doc.text((a.formateur || asso.responsable || '') + ' — signature', 120, y); doc.setDrawColor(180); doc.rect(120, y + 4, 70, 30);
    });
    enregistrerPDF(doc, 'attestations-' + f.titre);
  }
  function emargementPDF(f) {
    var d = D(), J = jsPDF(), doc = new J({unit: 'mm', format: 'a4', orientation: 'landscape'}), c = couleurDoc();
    var W = 297, M = 14, n = f.sessions.length, parPage = 6;
    for (var debut = 0; debut < Math.max(1, n); debut += parPage) {
      if (debut) doc.addPage();
      var ses = f.sessions.slice(debut, debut + parPage), y = 20;
      doc.setFillColor(c[0], c[1], c[2]); doc.rect(0, 0, W, 3, 'F');
      if (window.CarnetV132) y = CarnetV132.entetePDF(doc, {x: M, y: 7, largeur: W - 2 * M, compact: true, sansTrait: true}) + 5;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text('Feuille d’émargement — ' + f.titre, M, y); y += 7;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text([(d.asso || {}).nom, f.lieu ? 'Lieu : ' + f.lieu : '', f.formateur ? 'Formatrice : ' + f.formateur : ''].filter(Boolean).join('   ·   '), M, y); y += 8;
      var colNom = 70, w = (W - 2 * M - colNom) / Math.max(1, ses.length), hl = 14;
      doc.setFont('helvetica', 'bold'); doc.setFillColor(238, 241, 237); doc.rect(M, y, W - 2 * M, 12, 'F'); doc.text('Participant', M + 2, y + 7.5);
      ses.forEach(function (s, i) { doc.text(dfr(s.date), M + colNom + i * w + 2, y + 5.5); doc.setFont('helvetica', 'normal'); doc.text(s.debut ? CDS.heureFR(CDS.hm(s.debut)) + ' – ' + CDS.heureFR(CDS.hm(s.fin)) : 'journée', M + colNom + i * w + 2, y + 10); doc.setFont('helvetica', 'bold'); });
      y += 12; doc.setFont('helvetica', 'normal'); doc.setDrawColor(170);
      var gens = f.participants.length ? f.participants : [];
      var lignes = gens.map(function (p) { return CDS.nomParticipant(d, p); }).concat(['', '']);
      lignes.forEach(function (nom) {
        if (y + hl > 200) { doc.addPage(); y = 20; }
        doc.rect(M, y, colNom, hl); doc.text(doc.splitTextToSize(nom, colNom - 4), M + 2, y + 6);
        ses.forEach(function (s, i) { doc.rect(M + colNom + i * w, y, w, hl); });
        y += hl;
      });
      y += 8; if (y < 196) { doc.text('Signature de la formatrice :', M, y); ses.forEach(function (s, i) { doc.rect(M + colNom + i * w, y - 5, w, 12); }); }
    }
    enregistrerPDF(doc, 'emargement-' + f.titre);
  }
  function programmePDF(f) {
    var blocs = [{texte: lignePeriode(f) + ' — ' + heuresTxt(CDS.heuresFormation(f)) + (f.lieu ? ' — ' + f.lieu : '')}];
    if (f.formateur) blocs.push({texte: 'Formatrice : ' + f.formateur});
    if (f.objectifs) blocs.push({titre: 'Objectifs'}, {texte: f.objectifs});
    if (f.prerequis) blocs.push({titre: 'Prérequis'}, {texte: f.prerequis});
    blocs.push({titre: 'Dates et horaires'}, {tableau: {lignes: f.sessions.map(function (s) { return {date: maj1(CDS.jourLong(s.date)) + ' ' + s.date.slice(0, 4), heures: s.debut ? CDS.heureFR(CDS.hm(s.debut)) + ' – ' + CDS.heureFR(CDS.hm(s.fin)) : 'Journée', duree: heuresTxt(CDS.heuresSession(s))}; }), colonnes: [{cle: 'date', titre: 'Date'}, {cle: 'heures', titre: 'Horaires'}, {cle: 'duree', titre: 'Durée'}]}});
    if (f.programme) blocs.push({titre: 'Programme'}, {texte: f.programme});
    if (f.prix) blocs.push({titre: 'Tarif'}, {texte: eur(f.prix) + ' par participant' + (f.places ? ' — ' + f.places + ' places' : '')});
    if (O.horsCadre()) S.exports.exporterPDF('programme-' + f.titre, f.titre, blocs);
  }

  /* ================== Liaison avec Google Agenda / Outlook ================== */
  var SYN = {enCours: false, statut: null, erreur: '', promesse: null, derniere: ''};
  var NOMS_F = {google: 'Google Agenda', outlook: 'Outlook'};
  function etiquetteSynchro() {
    if (!A) return '';
    var d = D(), st = SYN.statut;
    if (!st || !st.connecte) return R().agenda.fournisseur !== 'aucun' ? '<a href="#" data-act="v17-agenda-reglages">Relier mon agenda ' + esc(NOMS_F[R().agenda.fournisseur] || '') + '</a>' : '';
    if (SYN.enCours) return '<span class="sync en-cours">Synchronisation…</span>';
    if (SYN.erreur) return '<span class="sync bad" title="' + esc(SYN.erreur) + '">⚠ ' + esc(NOMS_F[st.fournisseur]) + ' : ' + esc(SYN.erreur.slice(0, 60)) + '</span> <a href="#" data-act="v17-synchro">Réessayer</a>';
    var der = d.agendaSync && d.agendaSync.derniere;
    return '<span class="sync ok">✓ ' + esc(NOMS_F[st.fournisseur]) + (der ? ' à jour (' + esc(new Date(der).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'})) + ')' : '') + '</span> <a href="#" data-act="v17-synchro" title="Synchroniser maintenant">↻</a>';
  }
  function majEtiquettes() {
    var e = document.getElementById('cal-synchro'); if (e) e.innerHTML = etiquetteSynchro();
    var z = document.getElementById('ag-statut'); if (z) remplirStatut();
  }
  function rafraichirStatut() { if (!A) return Promise.resolve(null); return A.statut().then(function (st) { SYN.statut = st; majEtiquettes(); return st; }, function () { return null; }); }
  function sansHistorique(fn) { var dd = U.donnees(); fn(dd); O.enregistrer(); }
  V.synchroniser = function (o) {
    o = o || {};
    if (!A) { if (o.montrer) O.toast('La liaison d’agenda n’existe que dans l’application installée', 'info'); return Promise.resolve({ok: false}); }
    if (S && S.demo && S.demo.actif && S.demo.actif()) return Promise.resolve({ok: false, entrainement: true});
    if (SYN.promesse) return SYN.promesse;
    SYN.enCours = true; majEtiquettes();
    var fournisseur = '', cal = '', plan = null, ops = [];
    SYN.promesse = A.statut().then(function (st) {
      SYN.statut = st;
      if (!st.connecte) throw new Error('Agenda non relié (Réglages › Calendrier et agenda).');
      if (R().agenda.fournisseur !== st.fournisseur) throw new Error('Le réglage « Agenda à relier » ne correspond plus à ' + NOMS_F[st.fournisseur] + ' : déliez-le ou remettez le réglage.');
      fournisseur = st.fournisseur;
      return A.preparer({nom: CDS.NOM_AGENDA, calendrierId: (D().agendaSync || {}).calendrierId});
    }).then(function (p) {
      if (!p.ok) throw new Error(p.erreur || 'Calendrier dédié inaccessible');
      cal = p.calendrierId;
      plan = CDS.planSynchro(D(), O.auj(), R().agenda);
      return A.lister({du: plan.du, au: plan.au});
    }).then(function (l) {
      if (!l.ok) throw new Error(l.erreur || 'Lecture du calendrier impossible');
      var d = D(), liens = d.agendaSync.calendrierId === cal ? d.agendaSync.liens : {};
      var os = CDS.operationsSynchro(liens, plan.voulus, l.evenements);
      var vers = fournisseur === 'google' ? CDS.versGoogle : CDS.versOutlook;
      ops = os.ops.map(function (x) { return x.op === 'supprimer' ? x : Object.assign({}, x, {corps: vers(x.cle, plan.voulus[x.cle])}); });
      sansHistorique(function (dd) { dd.agendaSync.calendrierId = cal; dd.agendaSync.fournisseur = fournisseur; dd.agendaSync.liens = os.liens; });
      return ops.length ? A.appliquer({ops: ops}) : {ok: true, resultats: []};
    }).then(function (res) {
      if (!res.resultats) throw new Error(res.erreur || 'Envoi impossible');
      res.resultats.forEach(function (r, i) { if (ops[i] && ops[i].doublon) r.doublon = true; });
      var n; sansHistorique(function (dd) { n = CDS.noterSynchro(dd, plan, res.resultats, new Date().toISOString()); });
      var premiereErreur = res.resultats.filter(function (r) { return !r.ok; })[0];
      SYN.erreur = premiereErreur ? (premiereErreur.erreur || 'erreur') : '';
      if (!R().agenda.lireOccupe) { sansHistorique(function (dd) { dd.agendaSync.occupes = []; }); return n; }
      return A.occupes({du: O.auj(), au: CDS.ajouterJours(O.auj(), 92)}).then(function (oc) {
        if (oc && oc.ok) sansHistorique(function (dd) { dd.agendaSync.occupes = CDS.lireOccupes(fournisseur, oc.reponse, cal); });
        return n;
      });
    }).then(function (n) {
      SYN.enCours = false; SYN.promesse = null; SYN.derniere = new Date().toISOString(); majEtiquettes();
      if (o.montrer) O.toast(SYN.erreur ? 'Synchronisation incomplète : ' + SYN.erreur : 'Agenda à jour : ' + n.crees + ' ajouté(s), ' + n.modifies + ' modifié(s), ' + n.supprimes + ' retiré(s)', SYN.erreur ? 'warn' : 'ok');
      if (U.etat.vue === 'calendrier' && lireOccupe()) U.rendre();
      return {ok: !SYN.erreur, n: n};
    }).catch(function (e) {
      SYN.enCours = false; SYN.promesse = null; SYN.erreur = e.message; majEtiquettes();
      if (o.montrer) O.toast(e.message, 'bad');
      return {ok: false, erreur: e.message};
    });
    return SYN.promesse;
  };
  /* Automatique : un coup d'œil chaque minute (rien à faire = aucun échange), tout relire toutes les 15 minutes */
  var derniereComplete = 0;
  function tic() {
    if (!A || !R().agenda.auto || SYN.enCours || !SYN.statut || !SYN.statut.connecte || R().agenda.fournisseur !== SYN.statut.fournisseur) return;
    var maintenant = Date.now(), d = D();
    if (maintenant - derniereComplete > 15 * 60000) { derniereComplete = maintenant; V.synchroniser(); return; }
    var p = CDS.planSynchro(d, O.auj(), R().agenda);
    if (p.diff.creer.length || p.diff.modifier.length || p.diff.supprimer.length) V.synchroniser();
  }
  if (A) {
    setTimeout(function () { rafraichirStatut().then(function (st) { if (st && st.connecte && R().agenda.auto) { derniereComplete = Date.now(); V.synchroniser(); } }); }, window.__SERIE_MODE_COMPLET ? 100 : 6000);
    setInterval(tic, 60000);
  }

  /* ---------- Bloc « Liaison » dans Réglages › Calendrier et agenda ---------- */
  var GUIDE_GOOGLE = ['Allez sur console.cloud.google.com (avec un compte Google, celui de Sarah ou le vôtre) et créez un projet « Un chemin vers Soi ».', 'Menu « API et services » › « Bibliothèque » : cherchez « Google Calendar API » et cliquez sur « Activer ».', '« Google Auth Platform » (écran de consentement OAuth) : type « Externe », nom « Un chemin vers Soi », votre e-mail. Dans « Accès aux données », ajoutez les champs d’application …/auth/calendar.app.created et …/auth/calendar.freebusy.', 'Dans « Audience », cliquez sur « Publier l’application » (« En production ») : sinon la liaison expire au bout de 7 jours.', '« Clients » › « Créer un client » › type « Application de bureau », nom « Un chemin vers Soi ». Copiez l’ID client et le code secret dans les cases ci-dessous.', 'Au premier « Relier », Google affiche « Google n’a pas validé cette application » : touchez « Paramètres avancés » puis « Accéder à Un chemin vers Soi ». C’est normal pour une application personnelle.'];
  var GUIDE_MS = ['Allez sur entra.microsoft.com (ou portal.azure.com) avec un compte Microsoft, puis « Inscriptions d’applications » › « Nouvelle inscription ». Un compte Azure gratuit peut être demandé la première fois.', 'Nom : « Un chemin vers Soi ». Types de comptes : « Comptes dans un annuaire organisationnel et comptes Microsoft personnels ».', 'URI de redirection : plateforme « Client public/natif (mobile et bureau) », adresse http://localhost', '« Authentification » › « Autoriser les flux de clients publics » : Oui.', '« Autorisations d’API » › Microsoft Graph › Autorisations déléguées : Calendars.ReadWrite, User.Read et offline_access.', 'Copiez l’« ID d’application (client) » dans la case ci-dessous.'];
  V.blocReglages = function () {
    var R2 = R().agenda;
    if (!A) return '<div class="carte"><h3>Liaison avec Google Agenda ou Outlook</h3><p class="compte">La liaison directe n’existe que dans l’application installée sur l’ordinateur. Dans cette page, utilisez « Mettre le planning dans mon agenda » (fichier à ouvrir avec Google Agenda ou Outlook).</p><button class="btn" data-act="v15-ics">Mettre le planning dans mon agenda</button></div>';
    return '<div class="carte sans-repli"><h3>Liaison avec ' + esc(NOMS_F[R2.fournisseur] || 'Google Agenda ou Outlook') + '</h3>' + (R2.fournisseur === 'aucun' ? '<p class="compte">Choisissez d’abord « Agenda à relier » (Google ou Outlook) dans la liste à gauche.</p>' : '<div id="ag-statut" class="ag-statut"><p class="compte">Vérification…</p></div>') +
      '<h4>Ce qui est envoyé</h4>' + Object.keys(CDS.ELEMENTS_AGENDA).map(function (k) { return '<label class="coche"><input type="checkbox" data-act="v17-element" data-k="' + k + '"' + (R2.elements.indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(CDS.ELEMENTS_AGENDA[k]) + '</label>'; }).join('') +
      '<p class="compte">Jamais envoyé : notes, objectifs, santé, adresses et téléphones. Le nom des personnes seulement si vous cochez « Mettre le nom des personnes ».</p></div>' +
      '<div class="carte"><h3>Première fois : l’identifiant de l’application</h3><p class="compte">À faire une seule fois, par la personne qui vous aide. Ces identifiants restent chiffrés sur cet ordinateur, jamais dans les sauvegardes.</p>' +
      '<details><summary>Google Agenda : créer l’identifiant (environ 10 minutes)</summary><ol>' + GUIDE_GOOGLE.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></details>' +
      '<div class="form"><div class="champ"><label for="ag-g-id">ID client Google</label><input id="ag-g-id" autocomplete="off" placeholder="…apps.googleusercontent.com"></div><div class="champ"><label for="ag-g-sec">Code secret du client</label><input id="ag-g-sec" type="password" autocomplete="off" placeholder="GOCSPX-…"></div><button class="btn" data-act="v17-ids" data-f="google">Enregistrer pour Google</button></div>' +
      '<details><summary>Outlook : créer l’identifiant (environ 10 minutes)</summary><ol>' + GUIDE_MS.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></details>' +
      '<div class="form"><div class="champ"><label for="ag-m-id">ID d’application Microsoft</label><input id="ag-m-id" autocomplete="off" placeholder="1a2b3c4d-…"></div><button class="btn" data-act="v17-ids" data-f="outlook">Enregistrer pour Outlook</button></div></div>' +
      '<div class="carte"><h3>Et FamilyWall ?</h3><p class="compte">FamilyWall ne se relie pas directement au logiciel. Reliez ici Google Agenda ou Outlook, puis, dans FamilyWall, ajoutez ce même compte Google ou Outlook à vos calendriers (option FamilyWall Premium) : le calendrier « ' + esc(CDS.NOM_AGENDA) + ' » apparaîtra pour toute la famille. Gardez « Mettre le nom des personnes » décoché si l’agenda est partagé.</p></div>';
  };
  function remplirStatut() {
    var z = document.getElementById('ag-statut'); if (!z || !A) return;
    var st = SYN.statut, f = R().agenda.fournisseur, d = D();
    if (!st) { rafraichirStatut(); return; }
    if (st.connecte) {
      var j = (d.agendaSync.journal || []).slice(-1)[0];
      z.innerHTML = '<p>✓ Relié à <b>' + esc(NOMS_F[st.fournisseur]) + '</b>' + (st.compte ? ' (' + esc(st.compte) + ')' : '') + '. Calendrier : « ' + esc(CDS.NOM_AGENDA) + ' ».</p>' + (st.fournisseur !== f ? '<div class="alerte warn"><span>Le réglage dit « ' + esc(NOMS_F[f] || 'aucun') + ' » : déliez d’abord ' + esc(NOMS_F[st.fournisseur]) + ' pour changer.</span></div>' : '') +
        (j ? '<p class="compte">Dernière synchronisation : ' + esc(new Date(j.quand).toLocaleString('fr-FR')) + ' — ' + j.crees + ' ajouté(s), ' + j.modifies + ' modifié(s), ' + j.supprimes + ' retiré(s)' + (j.erreurs ? ', ' + j.erreurs + ' erreur(s)' : '') + '.</p>' : '') + (SYN.erreur ? '<div class="alerte bad"><span>' + esc(SYN.erreur) + '</span></div>' : '') +
        '<div class="btns"><button class="btn prim" data-act="v17-synchro">Synchroniser maintenant</button><button class="btn" data-act="v17-delier">Délier</button></div>';
    } else {
      var pret = f === 'google' ? st.google : f === 'outlook' ? st.outlook : false;
      z.innerHTML = '<p>Pas encore relié.</p>' + (pret ? '<p class="compte">Un navigateur va s’ouvrir : connectez-vous au compte ' + esc(NOMS_F[f]) + ' et acceptez. Le logiciel crée alors le calendrier « ' + esc(CDS.NOM_AGENDA) + ' » et le tient à jour.</p><div class="btns"><button class="btn prim" data-act="v17-relier">' + (st.enCours ? 'Connexion en cours… (terminez dans le navigateur)' : 'Relier mon agenda ' + esc(NOMS_F[f])) + '</button>' + (st.enCours ? '<button class="btn" data-act="v17-relier-annuler">Annuler</button>' : '') + '</div>' : '<div class="alerte info"><span>Il manque l’identifiant de l’application ' + esc(NOMS_F[f]) + ' : voir « Première fois » ci-dessous.</span></div>');
    }
  }
  V.apresReglages = function () { remplirStatut(); };

  /* ================== Vues, menus, actions ================== */
  U.ajouterVue('calendrier', 'Mon calendrier', vueCalendrier, apresCalendrier);
  U.ajouterVue('formations', 'Formations', vueFormations, function (z) { var s = z.querySelector('#fo-saison'); if (s) s.onchange = function () { U.etat.saison = s.value; var h = document.getElementById('saison'); if (h) h.value = s.value; U.rendre(); }; });
  function formation(el) { return CDS.parId(D().formations, el.dataset.f); }
  function rafraichirFiche(id) { if (document.getElementById('detail').classList.contains('ouvert')) { var c = document.getElementById('detail-contenu'); if (c) c.innerHTML = ficheFormation(id); } }
  U.ajouterActions({
    'v17-nav': function (el) { decaler(+el.dataset.d); U.rendre(); },
    'v17-vue': function (el) { CAL.vue = el.dataset.v; U.rendre(); },
    'v17-jour': function (el) { CAL.vue = 'jour'; CAL.date = el.dataset.date; U.rendre(); },
    'v17-filtre': function (el) { CAL.caches[el.dataset.t] = !el.checked; U.rendre(); },
    'v17-evt': function (el) { ficheEvenement(el.dataset.cle); },
    'v17-dispos': function () { ouvrirDispos(); },
    'v17-imprimer': function () { V15.imprimer('ecran', {orientation: 'paysage'}); },
    'v17-nouveau': function () { menuCreneau(CAL.date && CAL.date >= O.auj() ? CAL.date : O.auj(), 10 * 60, false); },
    'v17-synchro': function () { V.synchroniser({montrer: true}); },
    'v17-agenda-reglages': function () { U.etat.sous.reglages = 'calendrier'; U.aller('reglages'); },
    'v17-element': function (el) { var l = R().agenda.elements.filter(function (k) { return k !== el.dataset.k; }); if (el.checked) l.push(el.dataset.k); if (V15.enregistrerReglage) V15.enregistrerReglage('agenda.elements', l); },
    'v17-ids': function (el) {
      var f = el.dataset.f, o = f === 'google' ? {fournisseur: f, clientId: document.getElementById('ag-g-id').value, clientSecret: document.getElementById('ag-g-sec').value} : {fournisseur: f, clientId: document.getElementById('ag-m-id').value};
      A.identifiants(o).then(function (r) { if (r.ok) { O.toast('Identifiant enregistré (chiffré sur cet ordinateur)', 'ok'); ['ag-g-id', 'ag-g-sec', 'ag-m-id'].forEach(function (i) { var x = document.getElementById(i); if (x) x.value = ''; }); rafraichirStatut(); } else O.toast(r.erreur, 'bad'); });
    },
    'v17-relier': function () {
      var f = R().agenda.fournisseur; if (SYN.statut && SYN.statut.enCours) return;
      O.toast('Le navigateur s’ouvre : connectez-vous et acceptez', 'info');
      var p = A.connecter(f); setTimeout(rafraichirStatut, 300);
      p.then(function (r) { rafraichirStatut(); if (!r.ok) return O.toast(r.erreur, 'bad'); O.toast('Agenda relié' + (r.compte ? ' : ' + r.compte : ''), 'ok'); derniereComplete = Date.now(); V.synchroniser({montrer: true}); });
    },
    'v17-relier-annuler': function () { A.annuler().then(rafraichirStatut); },
    'v17-delier': function () {
      var f = V15.fenetre('Délier l’agenda ?', '<p>Le logiciel n’enverra plus rien. Le calendrier « ' + esc(CDS.NOM_AGENDA) + ' » reste dans votre agenda : vous pouvez le supprimer vous-même depuis Google Agenda ou Outlook.</p><div class="btns"><button class="btn" data-v15="fermer">Garder la liaison</button><span class="esp"></span><button class="btn dang" data-f="ok">Délier</button></div>', 'petite');
      f.querySelector('[data-f=ok]').onclick = function () { fermer(f); A.deconnecter().then(function () { sansHistorique(function (dd) { CDS.oublierLiaison(dd); }); SYN.erreur = ''; rafraichirStatut(); O.toast('Agenda délié', 'ok'); U.rendre(); }); };
    },
    'v17-formation': function (el) { if (U.etat.vue !== 'formations') U.aller('formations', true); V.ouvrirFormation(el.dataset.id); },
    'v17-formation-nouvelle': function (el) { V16.ouvrirAssistant('formation', {sens: el.dataset.sens || 'donnee'}); },
    'v17-formation-modifier': function (el) { O.fermerDetail(true); V16.ouvrirAssistant('formation', {id: el.dataset.f}); },
    'v17-formation-statut': function (el) { var id = el.dataset.f; O.modifier(function (d) { CDS.parId(d.formations, id).statut = el.dataset.s; }, el.dataset.s === 'annulee' ? 'Formation annulée' : 'Formation mise à jour'); V.ouvrirFormation(id); },
    'v17-formation-supprimer': function (el) {
      var id = el.dataset.f, fo = formation(el);
      var f = V15.fenetre('Supprimer la formation ?', '<p>« ' + esc(fo.titre) + ' » et ses ' + fo.participants.length + ' participant(s) seront supprimés. Les paiements déjà encaissés restent dans les comptes.</p><div class="btns"><button class="btn" data-v15="fermer">Garder</button><span class="esp"></span><button class="btn dang" data-f="ok">Supprimer</button></div>', 'petite');
      f.querySelector('[data-f=ok]').onclick = function () { fermer(f); O.modifier(function (d) { d.formations = d.formations.filter(function (x) { return x.id !== id; }); }, 'Formation supprimée'); O.fermerDetail(true); };
    },
    'v17-presence': function (el) { var id = el.dataset.f; O.modifier(function (d) { CDS.pointerFormation(CDS.parId(d.formations, id), el.dataset.p, el.dataset.s, el.checked); }); rafraichirFiche(id); },
    'v17-formation-certificat': function (el) { var id = el.dataset.f; O.modifier(function (d) { CDS.parId(d.formations, id).certificatRecu = el.checked; }, el.checked ? 'Attestation notée comme reçue' : ''); },
    'v17-formation-inscrire': function (el) {
      var id = el.dataset.f, c = document.getElementById('detail-contenu');
      var p = {adherentId: c.querySelector('#fo-adh').value, nom: c.querySelector('#fo-nom').value, mail: c.querySelector('#fo-mail').value, structure: c.querySelector('#fo-structure').value};
      if (O.modifier(function (d) { CDS.inscrireFormation(d, CDS.parId(d.formations, id), p); }, 'Participant inscrit')) rafraichirFiche(id);
    },
    'v17-formation-retirer': function (el) { var id = el.dataset.f; O.modifier(function (d) { var f = CDS.parId(d.formations, id); f.participants = f.participants.filter(function (p) { return p.id !== el.dataset.p; }); }, 'Participant retiré'); rafraichirFiche(id); },
    'v17-formation-payer': function (el) {
      var id = el.dataset.f, pid = el.dataset.p, fo = formation(el);
      var f = V15.fenetre('Encaisser ' + eur(fo.prix), '<p class="compte">' + esc(CDS.nomParticipant(D(), CDS.parId(fo.participants, pid))) + ' — « ' + esc(fo.titre) + ' »</p>' + AI.tuiles('mode', AI.MODES, '', true) + '<div class="form"><div class="champ"><label for="fp-ref">N° de chèque (facultatif)</label><input id="fp-ref"></div></div><div class="btns"><span class="esp"></span><button class="btn prim" data-f="ok">Enregistrer</button></div>', 'petite');
      f.addEventListener('click', function (e) { var t = e.target.closest('.as-tuile'); if (t) f.querySelectorAll('.as-tuile').forEach(function (x) { x.classList.toggle('choisie', x === t); }); });
      f.querySelector('[data-f=ok]').onclick = function () { var m = f.querySelector('.as-tuile.choisie'); if (!m) return O.toast('Choisissez le mode de paiement', 'bad'); if (O.modifier(function (d) { CDS.payerFormation(d, CDS.parId(d.formations, id), pid, m.dataset.val, O.auj(), f.querySelector('#fp-ref').value); }, 'Paiement enregistré')) { fermer(f); rafraichirFiche(id); } };
    },
    'v17-formation-attestation': function (el) { var f = formation(el); attestationsPDF(f, [CDS.parId(f.participants, el.dataset.p)]); },
    'v17-formation-attestations': function (el) { var f = formation(el); var l = f.participants.filter(function (p) { return CDS.heuresParticipant(f, p) > 0; }); if (!l.length) return O.toast('Cochez d’abord les présences : une attestation n’est faite que pour les participants présents', 'info'); attestationsPDF(f, l); },
    'v17-formation-emargement': function (el) { emargementPDF(formation(el)); },
    'v17-formation-programme': function (el) { programmePDF(formation(el)); },
    'v17-bilan-pdf': function () {
      var sa = U.etat.saison || CDS.saison(O.auj()), bo = CDS.bornesSaison(sa), b = CDS.bilanFormationsSuivies(D(), bo.debut, bo.fin);
      if (O.horsCadre()) S.exports.exporterPDF('formations-suivies-' + sa, 'Formations suivies — saison ' + sa.replace('-', '–'), [{texte: b.nombre + ' formation(s), ' + heuresTxt(b.heures) + ', ' + eur(b.cout)}, {tableau: {lignes: b.liste.map(function (f) { return {titre: f.titre, organisme: f.organisme, dates: lignePeriode(f), heures: heuresTxt(CDS.heuresFormation(f)), cout: eur(f.cout)}; }), colonnes: [{cle: 'titre', titre: 'Formation'}, {cle: 'organisme', titre: 'Organisme'}, {cle: 'dates', titre: 'Dates'}, {cle: 'heures', titre: 'Heures'}, {cle: 'cout', titre: 'Coût'}]}}]);
    }
  });
  /* Calendrier par défaut à l'ouverture : celui des réglages */
  V.reinitialiser = function () { CAL.vue = ''; CAL.vueReglee = null; CAL.date = ''; CAL._defile = 0; };
  V.etat = CAL;
})();
