/*
 * Un chemin vers Soi — 1.16.0 : sauvegarde automatique à la fermeture
 *   - application : la fenêtre attend la sauvegarde avant de se fermer (fermer la fenêtre ou quitter le logiciel) ;
 *   - page Claude : sauvegarde quand l'onglet est fermé ou caché ;
 *   - dans le logiciel : sauvegarde en refermant une fiche (panneau de détail) ou en réduisant la fenêtre, s'il y a eu des changements.
 */
(function () {
  'use strict';
  var U = window.CarnetUI, S = window.Socle;
  if (!U || !S || !S.sauvegarde) return;
  var V = window.CarnetV116 = {}, derniere = 0;

  /* Termine la saisie en cours (le champ quitté enregistre sa valeur) avant de sauvegarder */
  function validerSaisie() {
    var a = document.activeElement;
    if (a && a !== document.body && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { try { a.dispatchEvent(new Event('change', {bubbles: true})); a.blur(); } catch (e) { /* rien */ } }
  }
  function message(texte) {
    var z = document.getElementById('v116-fermeture');
    if (!texte) { if (z) z.remove(); return; }
    if (!z) { z = document.createElement('div'); z.id = 'v116-fermeture'; z.setAttribute('role', 'status'); document.body.appendChild(z); }
    z.textContent = texte;
  }
  V.sauver = function (raison) {
    validerSaisie();
    derniere = Date.now();
    return S.sauvegarde.sauvegarder(raison || 'fermeture');
  };

  /* Application : demandé par la fenêtre juste avant de se fermer */
  if (window.carnetFermeture) {
    carnetFermeture.surFermeture(function () {
      message('💾 Sauvegarde avant fermeture…');
      return V.sauver('fermeture').then(function () { message('✓ Sauvegardé'); }, function (e) { if (S.plantages) S.plantages.noter(e, 'sauvegarde à la fermeture'); message(''); });
    });
  }

  /* Page Claude (ou fenêtre réduite) : quand la page est cachée ou fermée, s'il y a eu des changements */
  function siModifie(raison) { if (S.sauvegarde._modifie && Date.now() - derniere > 2000) V.sauver(raison).catch(function () {}); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') siModifie(window.carnetFermeture ? 'auto' : 'fermeture'); });
  window.addEventListener('pagehide', function () { if (!window.carnetFermeture) siModifie('fermeture'); });

  /* Fermeture d'une fiche (panneau de détail) : sauvegarde discrète, au plus toutes les 2 minutes */
  var detail = document.getElementById('detail');
  if (detail && window.MutationObserver) {
    var ouvert = detail.classList.contains('ouvert');
    new MutationObserver(function () {
      var maintenant = detail.classList.contains('ouvert');
      if (ouvert && !maintenant && S.sauvegarde._modifie && Date.now() - derniere > 120000) V.sauver('auto').catch(function () {});
      ouvert = maintenant;
    }).observe(detail, {attributes: true, attributeFilter: ['class']});
  }
})();
