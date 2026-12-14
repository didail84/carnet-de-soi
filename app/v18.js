/*
 * Un chemin vers Soi — version 1.8 : WhatsApp
 * ------------------------------------------------------------------
 * « Besoin d'aide ? » par WhatsApp, bouton WhatsApp sur la fiche de chaque adhérent, et tous les
 * messages prêts (déplacement, annulation, place libérée, rappels, communication, disponibilités)
 * envoyables par WhatsApp. Le numéro de la personne qui aide n'est jamais dans le code :
 * Réglages › Apparence, ou celui fourni avec le logiciel (Socle.createur, fichier createur.json).
 */
(function () {
  'use strict';
  var U = window.CarnetUI; if (!U || !window.CDS) return;
  var O = U.outils, esc = O.esc, S = window.Socle, M = window.carnetMateriel || null;
  var D = function () { return U.donnees(); };
  var R = function () { return CDS.reglages(D()); };
  var V = window.CarnetV18 = {};

  function ouvrirUrl(url) {
    if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(url);
    else window.open(url, '_blank', 'noopener');
  }
  /* tel vide = WhatsApp s'ouvre et on choisit la personne ou le groupe */
  V.ouvrir = function (tel, texte) {
    var url = CDS.lienWhatsApp(tel, texte);
    if (!url) { O.toast('Ce numéro ne peut pas servir pour WhatsApp : vérifiez-le dans la fiche (ex. : 06 12 34 56 78)', 'bad'); return false; }
    ouvrirUrl(url);
    O.toast(tel ? 'WhatsApp s’ouvre avec le message prêt : il ne reste qu’à appuyer sur Envoyer' : 'WhatsApp s’ouvre : choisissez la personne ou le groupe, le message est prêt', 'info');
    return url;
  };
  V.numeroAide = function () { return CDS.numeroWhatsApp(R().aide.whatsapp) || (S && S.createur ? S.createur.numero() : ''); };

  /* « Besoin d'aide ? » → WhatsApp (avec l'image de l'écran enregistrée à part, à joindre) */
  V.besoinAide = function (f, texte) {
    var info = f.querySelector('#ba-info'), num = V.numeroAide();
    if (!num) {
      info.innerHTML = '<span>Numéro WhatsApp de la personne qui vous aide :</span> <input id="ba-wa-num" type="tel" inputmode="tel" placeholder="Ex. : 06 12 34 56 78" style="max-width:180px"> <button class="btn petit" id="ba-wa-ok">Enregistrer et envoyer</button>';
      var i = info.querySelector('#ba-wa-num'); i.focus();
      info.querySelector('#ba-wa-ok').onclick = function () {
        if (!CDS.numeroWhatsApp(i.value)) { O.toast('Ce numéro ne semble pas complet (ex. : 06 12 34 56 78)', 'bad'); i.focus(); return; }
        try { CDS.regler(D(), 'aide.whatsapp', i.value.trim()); O.enregistrer(); } catch (e) { O.toast(e.message, 'bad'); return; }
        V.besoinAide(f, texte);
      };
      return;
    }
    var img = f.querySelector('#ba-image');
    function envoyer(joint) {
      ouvrirUrl(CDS.lienWhatsApp(num, texte + (joint ? '\n\n(Image de l’écran enregistrée dans Téléchargements : « ' + joint + ' », je vous l’envoie juste après.)' : '')));
      info.textContent = joint ? 'WhatsApp s’ouvre. Envoyez le message, puis joignez l’image « ' + joint + ' » (dossier Téléchargements) avec le trombone.' : 'WhatsApp s’ouvre avec le message prêt : appuyez sur Envoyer.';
    }
    if (img && img.checked && M && M.capture) {
      f.style.visibility = 'hidden';
      setTimeout(function () {
        M.capture().then(function (r) {
          f.style.visibility = '';
          if (!r.ok) return envoyer('');
          var nom = 'ecran-un-chemin-vers-soi-' + O.auj() + '.png', s = atob(r.base64), u = new Uint8Array(s.length);
          for (var k = 0; k < s.length; k++) u[k] = s.charCodeAt(k);
          S.exports.telecharger(nom, new Blob([u], {type: 'image/png'})); envoyer(nom);
        }, function () { f.style.visibility = ''; envoyer(''); });
      }, 120);
    } else envoyer('');
  };

  U.ajouterActions({
    'v18-wa-adherent': function (el) {
      var a = CDS.parId(D().adherents, el.dataset.id); if (!a) return;
      V.ouvrir(a.tel, 'Bonjour ' + (a.prenom || '') + ',\n\n');
    },
    'v18-wa-apercu': function () { var z = document.getElementById('apercu'); V.ouvrir('', z ? z.textContent : ''); }
  });
})();
