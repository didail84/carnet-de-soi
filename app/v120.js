/*
 * Un chemin vers Soi — 1.20.0 : ouverture du logiciel
 *   - fenêtre de bienvenue à chaque ouverture (Réglages › Accueil) ;
 *   - taille de la fenêtre au lancement (Réglages › Apparence), F11 pour le plein écran, bouton pour en sortir.
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS, V15 = window.CarnetV15;
  if (!U || !C || !C.bienvenue) return;
  var O = U.outils, esc = O.esc, F = window.carnetFenetre || null;
  var V = window.CarnetV120 = {};
  function D() { return U.donnees(); }
  function R() { return C.reglages(D()); }

  /* ---------- Réglages ---------- */
  if (V15 && V15.SPEC) V15.SPEC.push(
    ['apparence', 'fenetre.mode', 'Taille de la fenêtre au lancement', F ? 'Agrandie : tout l’écran avec la barre des tâches. Plein écran total : F11 pour en sortir à tout moment (ou le bouton qui apparaît en haut de l’écran quand on y approche la souris).' : 'Dans l’application seulement. Ici, le navigateur décide : utilisez F11.'],
    ['accueil', 'bienvenue.afficher', 'Fenêtre de bienvenue à l’ouverture', 'Un petit mot d’accueil, la journée en bref et la phrase du jour.'],
    ['accueil', 'bienvenue.prenom', 'Prénom de la bienvenue', 'Vide : le prénom de la responsable (Réglages › Association).'],
    ['accueil', 'bienvenue.fermeture', 'Fermer la bienvenue toute seule après … secondes', '0 = elle reste jusqu’au clic sur « Commencer ».']
  );

  /* ---------- Taille de la fenêtre : la page garde le réglage, l'application le retient pour le prochain lancement ---------- */
  var dernierMode = null;
  function synchroniser() {
    if (!F || !F.mode) return;
    var m = R().fenetre.mode;
    if (m === dernierMode) return;
    dernierMode = m;
    F.mode(m).then(function (r) { if (!r || !r.ok) dernierMode = null; }, function () { dernierMode = null; });
  }
  V.synchroniser = synchroniser;
  if (V15 && V15.appliquer && !V15.appliquer.__v120) { var base = V15.appliquer; V15.appliquer = function () { var x = base.apply(this, arguments); try { synchroniser(); } catch (e) { /* rien */ } return x; }; V15.appliquer.__v120 = true; }

  V.pleinEcran = function (x) {
    if (F && F.pleinEcran) return F.pleinEcran(x);
    try {
      if (document.fullscreenElement) return document.exitFullscreen();
      if (x !== false) return document.documentElement.requestFullscreen().catch(function () { O.toast('Le navigateur refuse le plein écran ici : appuyez sur F11', 'info'); });
    } catch (e) { O.toast('Appuyez sur F11 pour le plein écran', 'info'); }
  };
  function etatPlein(v) { document.body.classList.toggle('v120-plein', !!v); }
  if (F && F.surPleinEcran) F.surPleinEcran(etatPlein);
  document.addEventListener('fullscreenchange', function () { if (!F) etatPlein(!!document.fullscreenElement); });

  /* ---------- La fenêtre de bienvenue ---------- */
  var minuterie = null;
  V.fermerBienvenue = function () {
    clearTimeout(minuterie);
    var f = document.getElementById('v120-bienvenue'); if (!f) return;
    f.classList.add('v120-sort');
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, R().apparence.animations === false ? 0 : 260);
    document.removeEventListener('keydown', clavier, true);
    var cible = document.querySelector('#vue h1, #vue h2, #vue button, #vue [tabindex]'); if (cible && cible.focus) try { cible.focus({preventScroll: true}); } catch (e) { /* rien */ }
  };
  function clavier(e) { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); V.fermerBienvenue(); } }
  V.ouvrirBienvenue = function () {
    if (document.getElementById('v120-bienvenue')) return;
    var b; try { b = C.bienvenue(D(), O.auj(), new Date().getHours()); } catch (e) { return; }
    var h = '<div class="v120-carte" role="dialog" aria-modal="true" aria-labelledby="v120-titre">' +
      '<img class="v120-logo" src="logo-association.png" alt="">' +
      '<h1 id="v120-titre">' + esc(b.titre) + '</h1><p class="v120-sous">' + esc(b.sousTitre) + '</p>' +
      '<p class="v120-salut">' + esc(b.salut) + '</p>' +
      '<ul class="v120-lignes">' + b.lignes.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' +
      (b.phrase ? '<blockquote>« ' + esc(String(b.phrase).replace(/[.\s]+$/, '')) + ' »</blockquote>' : '') +
      '<button class="btn prim v120-go" data-v120="fermer">Commencer</button>' +
      '<label class="v120-plus"><input type="checkbox" data-v120="plus"> Ne plus afficher (à remettre dans Réglages › Accueil)</label>' +
      (b.fermeture ? '<div class="v120-barre"><span style="animation-duration:' + b.fermeture + 's"></span></div>' : '') + '</div>';
    var f = document.createElement('div'); f.id = 'v120-bienvenue'; f.className = 'v120-fond' + (R().apparence.animations === false ? ' v120-sans-anim' : ''); f.innerHTML = h;
    f.addEventListener('click', function (e) {
      var t = e.target;
      if (t.dataset && t.dataset.v120 === 'plus') { var v = !t.checked; O.modifier(function (d) { C.regler(d, 'bienvenue.afficher', v); }, v ? 'La bienvenue reviendra à l’ouverture' : 'La bienvenue ne s’affichera plus (Réglages › Accueil pour la remettre)'); clearTimeout(minuterie); return; }
      if (t === f || (t.dataset && t.dataset.v120 === 'fermer')) V.fermerBienvenue();
    });
    document.body.appendChild(f);
    document.addEventListener('keydown', clavier, true);
    var go = f.querySelector('.v120-go'); if (go) setTimeout(function () { try { go.focus(); } catch (e) { /* rien */ } }, 50);
    if (b.fermeture) minuterie = setTimeout(V.fermerBienvenue, b.fermeture * 1000);
  };
  function testAutomatique() { return !!(navigator.webdriver || (F && F.banc) || window.__SERIE_BAVARD__ || window.__SERIE_MODE_COMPLET); }
  function auDemarrage() {
    var deja = false; try { deja = sessionStorage.getItem('cds-bienvenue') === '1'; sessionStorage.setItem('cds-bienvenue', '1'); } catch (e) { /* stockage refusé */ }
    synchroniser();
    if (deja || testAutomatique() || !R().bienvenue.afficher) return;
    V.ouvrirBienvenue();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(auDemarrage, 300); }); else setTimeout(auDemarrage, 300);

  /* ---------- Bouton pour sortir du plein écran (il apparaît quand la souris approche du haut de l'écran) ---------- */
  function boutonSortie() {
    if (document.getElementById('v120-sortie')) return;
    var z = document.createElement('div'); z.className = 'v120-zone'; z.setAttribute('aria-hidden', 'true');
    var bt = document.createElement('button'); bt.id = 'v120-sortie'; bt.className = 'btn'; bt.type = 'button'; bt.textContent = 'Quitter le plein écran (F11)';
    bt.addEventListener('click', function () { V.pleinEcran(false); });
    document.body.appendChild(z); document.body.appendChild(bt);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boutonSortie); else boutonSortie();

  /* ---------- Bouton « Plein écran maintenant » sous le réglage, et « Revoir la bienvenue » ---------- */
  U.ajouterActions({
    'v120-plein': function () { V.pleinEcran(); },
    'v120-revoir': function () { V.ouvrirBienvenue(); }
  });
  var obs = new MutationObserver(function () {
    var c = document.querySelector('#vue [data-r="fenetre.mode"]'); if (c && !document.getElementById('v120-btn-plein')) { var z = c.closest('.champ') || c.parentNode; z.insertAdjacentHTML('beforeend', '<div class="btns"><button class="btn petit" id="v120-btn-plein" data-act="v120-plein">Plein écran maintenant (F11)</button></div>'); }
    var w = document.querySelector('#vue [data-r="bienvenue.afficher"]'); if (w && !document.getElementById('v120-btn-revoir')) { var y = w.closest('.champ') || w.parentNode; y.insertAdjacentHTML('beforeend', '<div class="btns"><button class="btn petit" id="v120-btn-revoir" data-act="v120-revoir">Revoir la bienvenue</button></div>'); }
  });
  function brancher() { var v = document.getElementById('vue'); if (v) obs.observe(v, {childList: true, subtree: true}); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else brancher();
})();
