/*
 * Un chemin vers Soi — règles de la version 1.8 : WhatsApp (sans interface, testées sous Node)
 * ------------------------------------------------------------------
 * Numéros au format WhatsApp, liens « wa.me » avec un message déjà écrit, réglage du numéro
 * de la personne qui aide (jamais écrit dans le code : le dépôt est public).
 */
(function (racine) {
  'use strict';
  var C = racine.CDS; if (!C) return;

  /* '06 37 71 09 00' → '33637710900' (international, sans « + ») ; '' si ce n'est pas un numéro */
  C.numeroWhatsApp = function (tel) {
    var t = String(tel == null ? '' : tel).trim();
    if (!t) return '';
    var plus = /^\+/.test(t), n = t.replace(/[^\d]/g, '');
    if (!plus && /^00/.test(n)) n = n.slice(2);
    else if (!plus && /^0\d{9}$/.test(n)) n = '33' + n.slice(1);
    if (/^330/.test(n) && n.length === 12) n = '33' + n.slice(3);
    return /^[1-9]\d{7,14}$/.test(n) ? n : '';
  };
  /* Lien qui ouvre WhatsApp : vers une personne (si numéro) ou « choisir la personne ou le groupe » (sans numéro).
     Renvoie '' si un numéro est donné mais impossible. Message coupé à 3 000 caractères. */
  C.lienWhatsApp = function (tel, texte) {
    var t = String(texte == null ? '' : texte).slice(0, 3000), q = t ? '?text=' + encodeURIComponent(t) : '';
    if (tel === null || tel === undefined || String(tel).trim() === '') return 'https://wa.me/' + q;
    var n = C.numeroWhatsApp(tel);
    return n ? 'https://wa.me/' + n + q : '';
  };
  /* Personnes joignables par WhatsApp parmi une liste d'adhérents */
  C.joignablesWhatsApp = function (liste) { return (liste || []).filter(function (a) { return a && C.numeroWhatsApp(a.tel); }); };

  /* Comment faire ? */
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'whatsapp'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'whatsapp', q: 'Comment envoyer un message par WhatsApp ?', mots: 'whatsapp watsap message envoyer telephone portable groupe sms', etapes: ['Sur la fiche d’un adhérent, touchez « WhatsApp » à côté du téléphone.', 'Pour un groupe : « Prévenir les gens », choisissez le message, puis « WhatsApp (groupe ou personne) ».', 'WhatsApp s’ouvre avec le message prêt : choisissez la personne ou le groupe, puis Envoyer.'], aller: {vue: 'communication'}});

  /* Réglage : WhatsApp de la personne qui aide */
  if (C.REGLAGES_DEFAUT && C.REGLAGES_DEFAUT.aide && !('whatsapp' in C.REGLAGES_DEFAUT.aide)) {
    C.REGLAGES_DEFAUT.aide.whatsapp = '';
    var verif = C.verifierReglage;
    C.verifierReglage = function (chemin, v) {
      var r = verif(chemin, v);
      if (chemin === 'aide.whatsapp') { r = String(r || '').trim(); if (r && !C.numeroWhatsApp(r)) throw new Error('Numéro WhatsApp attendu (ex. : 06 12 34 56 78)'); }
      return r;
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
