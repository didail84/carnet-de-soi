/*
 * Un chemin vers Soi — 1.33.0 : icône du logiciel sur le Bureau et dans le menu Démarrer (Windows)
 *   Réglages › Apparence › « Icône du logiciel » ; au premier lancement, une petite proposition (une seule fois).
 *   La barre des tâches : Windows interdit l'épinglage automatique, on explique le geste.
 */
(function () {
  'use strict';
  var U = window.CarnetUI, S = window.Socle, F = window.carnetFenetre;
  if (!U) return;
  var O = U.outils, esc = O.esc;
  var V = window.CarnetV133 = {etat: null};
  var DISPO = !!(F && F.raccourcis);
  function testAutomatique() { return !!(navigator.webdriver || (F && F.banc) || window.__SERIE_BAVARD__ || window.__SERIE_MODE_COMPLET); }
  function stock(k, v) { if (!S || !S.stock) return null; if (v === undefined) return S.stock.lire(k, null); S.stock.ecrire(k, v); return v; }
  V.lireEtat = function () { if (!DISPO) return Promise.resolve(null); return F.raccourcis('etat').then(function (e) { V.etat = e; return e; }, function () { return null; }); };
  V.creer = function (ou) {
    if (!DISPO) return Promise.resolve({ok: false, erreur: 'Possible seulement dans le logiciel installé sur l’ordinateur'});
    return F.raccourcis('creer', ou || 'tous').then(function (r) {
      if (r && r.ok) O.toast(r.faits.length === 2 ? 'Icône créée sur le Bureau et dans le menu Démarrer' : r.faits[0] === 'bureau' ? 'Icône créée sur le Bureau' : 'Icône ajoutée au menu Démarrer', 'ok');
      else O.toast((r && r.erreur) || 'Création impossible', 'bad');
      return V.lireEtat().then(function () { remplir(); return r; });
    });
  };
  var GESTE = 'Ouvrez le logiciel, faites un clic droit sur son icône dans la barre du bas, puis « Épingler à la barre des tâches ». Windows ne permet pas à un logiciel de le faire tout seul.';
  /* Réglages › Apparence */
  V.blocRaccourcis = function () { setTimeout(function () { V.lireEtat().then(remplir); }, 0); return '<div class="carte" id="v133-carte"><h3>Icône du logiciel</h3><div id="v133-corps"><p class="compte">Vérification…</p></div></div>'; };
  function remplir() {
    var z = document.getElementById('v133-corps'); if (!z) return;
    var e = V.etat;
    if (!DISPO || !e) { z.innerHTML = '<p class="compte">À faire depuis le logiciel installé sur l’ordinateur (pas depuis la page Claude).</p>'; return; }
    if (!e.possible) { z.innerHTML = '<p class="compte">' + (e.systeme === 'darwin' ? 'Sur Mac : ouvrez le logiciel, clic droit sur son icône dans le Dock › Options › « Garder dans le Dock ».' : 'Possible seulement sous Windows.') + '</p>'; return; }
    var ligne = function (ok, txt) { return '<li>' + (ok ? '✅ ' : '⬜ ') + esc(txt) + (ok ? ' : présente' : ' : absente') + '</li>'; };
    z.innerHTML = '<ul class="v133-liste">' + ligne(e.bureau, 'Icône sur le Bureau') + ligne(e.menu, 'Dans le menu Démarrer') + '</ul>' +
      '<div class="btns"><button class="btn prim" data-act="v133-creer" data-ou="tous">' + (e.bureau && e.menu ? 'Recréer les icônes' : 'Créer les icônes') + '</button>' + (e.bureau ? '' : '<button class="btn" data-act="v133-creer" data-ou="bureau">Seulement sur le Bureau</button>') + '</div>' +
      '<p class="compte"><b>Barre des tâches (en bas) :</b> ' + esc(GESTE) + '</p>' + (e.portable ? '<p class="compte">Version portable : si vous déplacez le fichier du logiciel, recréez les icônes.</p>' : '');
  }
  /* Premier lancement : proposition discrète, une seule fois */
  function proposer() {
    if (!DISPO || (testAutomatique() && !window.__RACCOURCI_ESSAI__) || stock('raccourci-propose')) return;
    V.lireEtat().then(function (e) {
      if (!e || !e.possible || e.bureau) { if (e && e.bureau) stock('raccourci-propose', '1'); return; }
      var attendre = function (n) {
        if (document.getElementById('v127-lecteur') || document.querySelector('.bienvenue, #bienvenue, .sc-voile')) { if (n < 120) setTimeout(function () { attendre(n + 1); }, 5000); return; }
        if (document.getElementById('v133-invite')) return;
        var d = document.createElement('div'); d.id = 'v133-invite'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Icône sur le Bureau');
        d.innerHTML = '<b>Mettre l’icône du logiciel sur le Bureau ?</b><p>Pour l’ouvrir d’un double-clic. Vous pourrez aussi l’épingler dans la barre du bas.</p><div class="btns"><button class="btn prim" data-act="v133-invite-oui">Oui, créer l’icône</button><button class="btn" data-act="v133-invite-non">Non merci</button></div>';
        document.body.appendChild(d);
        /* la fenêtre est hors de la page principale : boutons branchés directement */
        d.querySelector('[data-act="v133-invite-oui"]').addEventListener('click', function (ev) { ev.stopPropagation(); U.actions['v133-invite-oui'](); });
        d.querySelector('[data-act="v133-invite-non"]').addEventListener('click', function (ev) { ev.stopPropagation(); U.actions['v133-invite-non'](); });
      };
      setTimeout(function () { attendre(0); }, window.__RACCOURCI_ESSAI__ ? 10 : 6000);
    });
  }
  function fermerInvite() { var d = document.getElementById('v133-invite'); if (d) d.remove(); stock('raccourci-propose', '1'); }
  U.ajouterActions({
    'v133-creer': function (el) { V.creer(el.dataset.ou); },
    'v133-invite-oui': function () { fermerInvite(); V.creer('tous').then(function (r) { if (r && r.ok) setTimeout(function () { O.toast('Astuce : ' + GESTE, 'info'); }, 2600); }); },
    'v133-invite-non': function () { fermerInvite(); O.toast('D’accord. C’est possible plus tard dans Réglages › Apparence.', 'info'); }
  });
  V._proposer = proposer;
  if (document.readyState === 'complete') proposer(); else window.addEventListener('load', proposer);
})();
