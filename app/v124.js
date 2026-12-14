/*
 * Un chemin vers Soi — 1.24.0 : visios
 *   Partie « Visio » dans l'accompagnement, la séance et le stage : créer le lien Google Meet (agenda Google relié)
 *   ou coller un lien (Zoom, Jitsi, Teams…), l'envoyer par Contacter, le rejoindre, tester la caméra et le micro.
 *   Accueil : « Rejoindre la visio » 10 minutes avant, rappels à envoyer (la veille, une heure avant).
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS, S = window.Socle;
  if (!U || !C || !C.definirVisio) return;
  var O = U.outils, esc = O.esc, A = window.carnetAgenda || null;
  var V = window.CarnetV124 = {};
  function D() { return U.donnees(); }
  function R() { return C.reglages(D()); }
  function maintenant() { var n = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; }; return n.getFullYear() + '-' + p(n.getMonth() + 1) + '-' + p(n.getDate()) + 'T' + p(n.getHours()) + ':' + p(n.getMinutes()); }
  V.maintenant = function () { return V._maintenant || maintenant(); };
  var dansAppli = !!(A && A.visio);
  function ouvrirLien(u) { if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(u); else window.open(u, '_blank', 'noopener'); }
  function cleDeSeance(s) { return C.cleVisio('cours', s.coursId, s.dateOrigine || s.date); }
  V.cleDeSeance = cleDeSeance;

  /* Réglages */
  var V15 = window.CarnetV15 || null;
  if (V15 && V15.SPEC) V15.SPEC.push(
    ['rappels', 'visio.rappel', 'Rappel des visios', 'Le rappel apparaît sur l’accueil au bon moment ; un clic prépare le message (WhatsApp, SMS ou mail).'],
    ['rappels', 'visio.avance', '« Rejoindre la visio » sur l’accueil … minutes avant', '10 minutes conseillées : le temps de s’installer.']
  );

  /* ================== Partie « Visio » des fiches ================== */
  V.section = function (cle) {
    var d = D(), v = C.visio(d, cle), i = C.infoVisio(d, cle);
    if (!i) return '';
    var h = '<div class="section-titre">🎥 Visio</div><div class="v124-visio" data-v124-cle="' + esc(cle) + '">';
    if (v) {
      var al = C.alerteDureeVisio(d, cle), env = (v.envois || []).filter(function (e) { return e.mode === 'invitation'; });
      h += '<p><b>' + esc(C.FOURNISSEURS_VISIO[v.fournisseur]) + '</b> · <a href="#" data-act="v124-rejoindre" data-cle="' + esc(cle) + '" class="v124-lien">' + esc(v.lien) + '</a></p>' +
        (al ? '<p class="alerte warn">' + esc(al) + '</p>' : '') +
        '<p class="compte">' + (env.length ? 'Lien envoyé le ' + esc(env[env.length - 1].date.split('-').reverse().join('/')) + ' à ' + env.reduce(function (n, e) { return n + e.ids.length; }, 0) + ' personne(s).' : 'Lien pas encore envoyé.') + (v.rappels && (v.rappels.veille || v.rappels.heure) ? ' Rappel envoyé.' : '') + '</p>' +
        '<div class="btns"><button class="btn prim petit" data-act="v124-rejoindre" data-cle="' + esc(cle) + '">Rejoindre la visio</button><button class="btn petit" data-act="v124-envoyer" data-cle="' + esc(cle) + '">✉ Envoyer le lien</button><button class="btn petit" data-act="v124-copier" data-cle="' + esc(cle) + '">Copier le lien</button>' +
        (dansAppli ? '<button class="btn petit" data-act="v124-tester">Tester caméra et micro</button><button class="btn petit" data-act="v124-changer" data-cle="' + esc(cle) + '">Changer le lien</button><button class="btn petit" data-act="v124-retirer" data-cle="' + esc(cle) + '">Retirer la visio</button>' : '') + '</div>';
    } else if (dansAppli) {
      h += '<p class="compte">Faire ' + (i.type === 'individuel' ? 'cet accompagnement' : i.type === 'stage' ? 'ce stage' : 'cette séance') + ' à distance : un lien que les participants ouvrent dans leur navigateur ou l’appli du téléphone, rien à installer.</p>' +
        '<div class="btns"><button class="btn prim petit" data-act="v124-meet" data-cle="' + esc(cle) + '">🎥 Créer le lien Google Meet</button><button class="btn petit" data-act="v124-meet-new">Ouvrir Google Meet (nouveau lien)</button><button class="btn petit" data-act="v124-tester">Tester caméra et micro</button></div>' +
        '<div class="form v114-ligne"><div class="champ" style="flex:1"><label for="v124-lien">Ou collez un lien (Meet, Zoom, Jitsi, Teams…)</label><input id="v124-lien" data-v124-lien placeholder="https://…"></div><div class="champ"><label>&nbsp;</label><button class="btn petit" data-act="v124-garder" data-cle="' + esc(cle) + '">Garder ce lien</button></div></div>';
    } else h += '<p class="compte">Pas de visio prévue. Les visios se créent dans l’application installée.</p>';
    return h + '</div>';
  };
  /* Revenir à la fiche ouverte après un changement */
  function rafraichir(cle) {
    var z = document.querySelector('#detail-contenu .v124-visio[data-v124-cle="' + (window.CSS && CSS.escape ? CSS.escape(cle) : cle) + '"]');
    if (z) { var t = document.createElement('div'); t.innerHTML = V.section(cle); var nv = t.querySelector('.v124-visio'); if (nv) z.replaceWith(nv); }
    U.rendre();
  }
  V.rafraichir = rafraichir;

  /* ================== Créer le lien Google Meet ================== */
  V.creerMeet = function (cle) {
    if (!dansAppli) return Promise.resolve({ok: false, erreur: 'Dans l’application seulement'});
    var d = D(), i = C.infoVisio(d, cle); if (!i) return Promise.resolve({ok: false, erreur: 'Introuvable'});
    var tout = Object.assign({}, R().agenda, {elements: Object.keys(C.ELEMENTS_AGENDA)}), cal = '';
    var o = C.evenementsAgenda(d, i.date, i.date, tout)[i.agendaCle];
    if (!o) return Promise.resolve({ok: false, erreur: 'Rendez-vous annulé ou hors des dates'});
    return A.statut().then(function (st) {
      if (!st || !st.connecte) throw new Error('Reliez d’abord Google Agenda (Réglages › Calendrier et agenda), ou collez un lien de visio.');
      if (st.fournisseur !== 'google') throw new Error('Avec Outlook, le lien Meet ne se crée pas tout seul : créez un lien (Teams, Zoom, Meet…) et collez-le.');
      return A.preparer({nom: C.NOM_AGENDA, calendrierId: (D().agendaSync || {}).calendrierId});
    }).then(function (p) {
      if (!p.ok) throw new Error(p.erreur || 'Calendrier dédié inaccessible');
      cal = p.calendrierId;
      var as = D().agendaSync || {}, l = as.calendrierId === cal && as.liens ? as.liens[i.agendaCle] : null;
      return A.visio({cle: i.agendaCle, id: l && l.id ? l.id : undefined, corps: C.versGoogle(i.agendaCle, o)});
    }).then(function (r) {
      if (!r.ok) throw new Error(r.erreur || 'Création impossible');
      O.modifier(function (dd) {
        C.definirVisio(dd, cle, {lien: r.lien, confId: r.confId, auto: true}, O.auj());
        dd.agendaSync = dd.agendaSync || {liens: {}}; dd.agendaSync.liens = dd.agendaSync.liens || {};
        if (dd.agendaSync.calendrierId && dd.agendaSync.calendrierId !== cal) dd.agendaSync.liens = {};
        dd.agendaSync.calendrierId = cal; dd.agendaSync.fournisseur = 'google';
        dd.agendaSync.liens[i.agendaCle] = {id: r.id, empreinte: '', date: i.date};
      }, 'Lien Google Meet créé et ajouté à l’agenda');
      if (window.CarnetV17 && CarnetV17.synchroniser) CarnetV17.synchroniser();
      return {ok: true, lien: r.lien};
    }).catch(function (e) { return {ok: false, erreur: e.message}; });
  };

  /* ================== Envoyer le lien (Contacter) ================== */
  function preparerMessage(cle, mode, ids, moyen) {
    var d = D(), m = C.messageVisio(d, cle, mode), CV = window.CarnetV114 && CarnetV114.etat;
    if (!CV) return O.toast('Rubrique Contacter absente', 'bad');
    if (!O.modifier(function (dd) { C.noterEnvoiVisio(dd, cle, ids, moyen, O.auj(), mode); }, mode ? 'Rappel noté' : 'Envoi noté')) return;
    CV.type = 'choix'; CV.ids = ids.slice(); CV.piece = ''; CV.modele = 'libre'; CV.moyen = moyen; CV.sujet = m.sujet; CV.texte = m.texte;
    fermerModale(); if (O.fermerDetail) O.fermerDetail(true); U.etat.sous.contacter = 'groupe'; U.aller('contacter'); U.rendre();
  }
  V.choisirDestinataires = function (cle, mode) {
    var d = D(), i = C.infoVisio(d, cle); if (!i) return;
    if (i.type === 'individuel') { if (!i.personnes.length) return O.toast('Accompagnement sans personne', 'warn'); }
    var gens = i.type === 'individuel' ? i.personnes : (i.personnes.length ? i.personnes : d.adherents.filter(function (a) { return a.statut !== 'ancien'; }).map(function (a) { return a.id; }));
    var coches = i.personnes;
    var z = modale((mode ? 'Rappel' : 'Envoyer le lien') + ' — ' + i.titre, '<div class="form">' + (i.type === 'individuel' ? '<p class="compte">🔒 Le lien d’un accompagnement ne part qu’à la personne concernée.</p>' : '<div class="btns"><button class="lien-btn" data-v124="tous">Tout cocher</button><button class="lien-btn" data-v124="aucun">Tout décocher</button></div>') +
      '<div class="v123-chips">' + gens.map(function (id) { var a = C.parId(d.adherents, id); return a ? '<label class="v123-chip"><input type="checkbox" data-v124-dest="' + id + '"' + (coches.indexOf(id) >= 0 ? ' checked' : '') + (i.type === 'individuel' ? ' disabled' : '') + '> ' + esc(C.nomComplet(a)) + '</label>' : ''; }).join('') + '</div>' +
      '<div class="champ"><label for="v124-moyen">Par</label><select id="v124-moyen">' + O.options({whatsapp: 'WhatsApp', sms: 'SMS', mail: 'Mail'}, 'whatsapp') + '</select></div><div class="btns"><button class="btn prim" data-v124="go">Préparer le message</button></div></div>');
    var t = z.querySelector('[data-v124="tous"]'); if (t) t.onclick = function () { z.querySelectorAll('[data-v124-dest]').forEach(function (c) { c.checked = true; }); };
    var a2 = z.querySelector('[data-v124="aucun"]'); if (a2) a2.onclick = function () { z.querySelectorAll('[data-v124-dest]').forEach(function (c) { c.checked = false; }); };
    z.querySelector('[data-v124="go"]').onclick = function () {
      var ids = Array.prototype.slice.call(z.querySelectorAll('[data-v124-dest]:checked')).map(function (c) { return c.dataset.v124Dest; });
      if (!ids.length) return O.toast('Cochez au moins une personne', 'warn');
      preparerMessage(cle, mode, ids, z.querySelector('#v124-moyen').value);
    };
  };

  /* ================== Tester caméra et micro ================== */
  var flux = null, anim = 0;
  function arreter() { cancelAnimationFrame(anim); if (flux) { flux.getTracks().forEach(function (t) { t.stop(); }); flux = null; } }
  function modale(titre, html) {
    fermerModale();
    var m = document.createElement('div'); m.id = 'v124-modale'; m.className = 'v123-fond';
    m.innerHTML = '<div class="v123-boite" role="dialog" aria-modal="true" aria-label="' + esc(titre) + '"><div class="v123-tete"><b>' + esc(titre) + '</b><button class="btn petit" data-v124="fermer" aria-label="Fermer">✕</button></div><div class="v123-corps">' + html + '</div></div>';
    m.addEventListener('click', function (e) { if (e.target === m || (e.target.dataset && e.target.dataset.v124 === 'fermer')) fermerModale(); });
    document.body.appendChild(m); return m.querySelector('.v123-corps');
  }
  function fermerModale() { arreter(); var m = document.getElementById('v124-modale'); if (m) m.parentNode.removeChild(m); }
  V.fermerModale = fermerModale;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.getElementById('v124-modale')) fermerModale(); });
  V.tester = function () {
    var z = modale('Tester caméra et micro', '<div class="v124-test"><video id="v124-cam" autoplay playsinline muted></video><div class="v124-micro"><span>Micro</span><div class="v124-jauge"><i id="v124-niveau"></i></div></div><p class="compte" id="v124-etat">Autorisation de la caméra…</p><p class="compte">Parlez : la jauge doit bouger. Les participants vous verront comme ici (sans l’effet miroir).</p></div>');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { z.querySelector('#v124-etat').textContent = 'Caméra et micro inaccessibles ici.'; return Promise.resolve({ok: false}); }
    return navigator.mediaDevices.getUserMedia({video: true, audio: true}).then(function (s) {
      flux = s; var vid = z.querySelector('#v124-cam'); vid.srcObject = s;
      var ac = new (window.AudioContext || window.webkitAudioContext)(), an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(s).connect(an);
      var buf = new Uint8Array(an.fftSize), max = 0;
      (function boucle() {
        an.getByteTimeDomainData(buf); var n = 0; for (var k = 0; k < buf.length; k++) n = Math.max(n, Math.abs(buf[k] - 128));
        max = Math.max(max, n); var el = document.getElementById('v124-niveau'); if (!el) { try { ac.close(); } catch (e) { /* rien */ } return; }
        el.style.width = Math.min(100, n / 1.28) + '%'; V._niveauMax = max;
        anim = requestAnimationFrame(boucle);
      })();
      z.querySelector('#v124-etat').textContent = '✓ Caméra et micro trouvés' + (s.getVideoTracks()[0] ? ' : ' + s.getVideoTracks()[0].label : '');
      return {ok: true};
    }, function (e) {
      z.querySelector('#v124-etat').textContent = /NotFound|Overconstrained/.test(e.name) ? 'Aucune caméra ou aucun micro trouvé : branchez-les, ou suivez la visio sur le téléphone.' : /NotAllowed|Security/.test(e.name) ? 'Caméra refusée : Paramètres Windows › Confidentialité › Caméra et Microphone.' : 'Caméra indisponible (' + e.name + ') : fermez les autres logiciels qui l’utilisent (Teams, Zoom).';
      return {ok: false};
    });
  };

  /* ================== Accueil : visios du jour et rappels ================== */
  V.bandeau = function () {
    var d = D(), mt = V.maintenant(), l = C.visiosDuJour(d, mt), rp = C.rappelsVisio(d, mt);
    if (!l.length && !rp.length) return '';
    var h = '<div class="carte v124-bandeau" id="v124-bandeau"><h3>🎥 Visios</h3><ul class="liste-simple">';
    l.forEach(function (x) {
      h += '<li><span><b>' + (x.info.journee ? 'Toute la journée' : C.mh(x.info.debut)) + '</b> · ' + esc(x.info.titre) + '<br><small class="compte">' + esc(C.FOURNISSEURS_VISIO[x.visio.fournisseur]) + (x.rejoindre ? '' : ' · dans ' + C.formatDureeMin(x.dans)) + '</small></span>' +
        (x.rejoindre ? '<button class="btn prim" data-act="v124-rejoindre" data-cle="' + esc(x.cle) + '">Rejoindre la visio</button>' : '<button class="btn petit" data-act="v124-ouvrir" data-cle="' + esc(x.cle) + '">Voir</button>') + '</li>';
    });
    rp.forEach(function (x) {
      h += '<li><span>Rappel à envoyer · ' + esc(x.info.titre) + '<br><small class="compte">' + (x.mode === 'veille' ? 'Visio demain' : 'Visio dans moins d’une heure') + ' · ' + x.info.personnes.length + ' personne(s)</small></span><button class="btn petit" data-act="v124-rappel" data-cle="' + esc(x.cle) + '" data-mode="' + x.mode + '">Préparer le rappel</button></li>';
    });
    return h + '</ul></div>';
  };
  function majAccueil() {
    if (U.etat.vue !== 'accueil') return;
    var vue = document.getElementById('vue'); if (!vue) return;
    var ancien = document.getElementById('v124-bandeau'), html = V.bandeau();
    if (!html) { if (ancien) ancien.remove(); return; }
    var t = document.createElement('div'); t.innerHTML = html; var nv = t.firstChild;
    if (ancien) { if (ancien.innerHTML !== nv.innerHTML) ancien.replaceWith(nv); } else vue.insertBefore(nv, vue.firstChild);
  }
  V.majAccueil = majAccueil;
  function brancher() {
    var vue = document.getElementById('vue');
    if (vue) new MutationObserver(function () { if (!document.getElementById('v124-bandeau')) majAccueil(); }).observe(vue, {childList: true});
    setInterval(majAccueil, 30000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else brancher();

  /* ================== Actions ================== */
  U.ajouterActions({
    'v124-rejoindre': function (el) { var v = C.visio(D(), el.dataset.cle); if (v) ouvrirLien(v.lien); },
    'v124-copier': function (el) { var v = C.visio(D(), el.dataset.cle); if (v) O.copier(v.lien, 'Lien copié'); },
    'v124-envoyer': function (el) { V.choisirDestinataires(el.dataset.cle, ''); },
    'v124-rappel': function (el) { V.choisirDestinataires(el.dataset.cle, el.dataset.mode); },
    'v124-tester': function () { V.tester(); },
    'v124-meet-new': function () { ouvrirLien('https://meet.new'); O.toast('Dans Google Meet : « Nouvelle réunion » › « Créer une réunion pour une date ultérieure », copiez le lien puis collez-le ici', 'info'); },
    'v124-garder': function (el) {
      var i = document.querySelector('#detail-contenu [data-v124-lien]'); if (!i) return;
      if (O.modifier(function (d) { C.definirVisio(d, el.dataset.cle, {lien: i.value}, O.auj()); }, 'Lien de visio gardé')) { if (window.CarnetV17 && CarnetV17.synchroniser) CarnetV17.synchroniser(); rafraichir(el.dataset.cle); }
    },
    'v124-meet': function (el) {
      el.disabled = true; el.textContent = 'Création du lien…';
      V.creerMeet(el.dataset.cle).then(function (r) {
        if (!r.ok) { el.disabled = false; el.textContent = '🎥 Créer le lien Google Meet'; O.toast(r.erreur, 'bad'); return; }
        var al = C.alerteDureeVisio(D(), el.dataset.cle); if (al) O.toast(al, 'warn');
        rafraichir(el.dataset.cle);
      });
    },
    'v124-changer': function (el) { var cle = el.dataset.cle, v = C.visio(D(), cle); S.ui.confirmer('Changer le lien ? Il faudra renvoyer le nouveau lien aux participants.', function () { O.modifier(function (d) { C.retirerVisio(d, cle); }); rafraichir(cle); setTimeout(function () { var i = document.querySelector('#detail-contenu [data-v124-lien]'); if (i) { i.value = v ? v.lien : ''; i.focus(); i.select(); } }, 50); }); },
    'v124-retirer': function (el) { var cle = el.dataset.cle; S.ui.confirmer('Retirer la visio ? (Pensez à prévenir les participants si le lien a déjà été envoyé.)', function () { if (O.modifier(function (d) { C.retirerVisio(d, cle); }, 'Visio retirée')) { if (window.CarnetV17 && CarnetV17.synchroniser) CarnetV17.synchroniser(); rafraichir(cle); } }); },
    'v124-ouvrir': function (el) {
      var i = C.infoVisio(D(), el.dataset.cle); if (!i) return;
      var m = /^(ind|cours|stage):([\w-]+)/.exec(el.dataset.cle);
      if (m[1] === 'ind' && U.actions.individuel) U.actions.individuel({dataset: {id: m[2]}});
      else if (m[1] === 'stage' && U.actions.stage) U.actions.stage({dataset: {id: m[2]}});
      else { var s = (D().seances || []).filter(function (x) { return cleDeSeance(x) === el.dataset.cle; })[0]; if (s && U.actions.seance) U.actions.seance({dataset: {id: s.id}}); }
    }
  });
})();
