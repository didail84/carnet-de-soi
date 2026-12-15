/*
 * Un chemin vers Soi — écrans de la version 1.5 (partie 1)
 * ------------------------------------------------------------------
 * Accueil dans le style du site, flèches fleurs, impression avec aperçu, numérisation (scanner, fichier,
 * photo redressée), documents des adhérents, pointage à gros boutons, export agenda, aide de chaque écran,
 * barres de défilement, séparateurs à glisser, bouton « remonter ». Les réglages sont dans v15-reglages.js.
 */
(function () {
  'use strict';
  var U = window.CarnetUI; if (!U) return;
  var O = U.outils, esc = O.esc, S = window.Socle;
  var D = function () { return U.donnees(); };
  var R = function () { return CDS.reglages(D()); };
  var M = window.carnetMateriel || null;
  var V = window.CarnetV15 = {};
  function lireStock(k, def) { try { return S ? S.stock.lire('carnet-' + k, def) : def; } catch (e) { return def; } }
  function ecrireStock(k, v) { try { if (S) S.stock.ecrire('carnet-' + k, v); } catch (e) { /* stockage plein */ } }
  function nomSur(t) { return String(t || 'document').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9 _-]+/g, ' ').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 60) || 'document'; }
  function b64VersBlob(b64, type) { var s = atob(b64), n = s.length, u = new Uint8Array(n); for (var i = 0; i < n; i++) u[i] = s.charCodeAt(i); return new Blob([u], {type: type}); }
  function hexRgb(h) { h = /^#[0-9a-f]{6}$/i.test(h || '') ? h : '#4A7C6F'; return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  V.couleurPDF = function () { return hexRgb(R().documents.couleur); };

  /* ================== Fenêtre par-dessus (aperçu, numérisation, pointage) ================== */
  var pile = [];
  function fenetre(titre, html, classe) {
    var f = document.createElement('div'); f.className = 'v15-fond'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-label', titre);
    f.innerHTML = '<div class="v15-fen ' + (classe || '') + '"><div class="v15-tete"><h2>' + esc(titre) + '</h2><button class="fermer" data-v15="fermer" title="Fermer (Échap)">×</button></div><div class="v15-corps">' + html + '</div></div>';
    document.body.appendChild(f); pile.push(f);
    f.addEventListener('click', function (e) { var al = e.target.closest('[data-v15-aller]'); if (al) { fermer(f); U.aller(al.dataset.v15Aller); return; } if (e.target === f || e.target.closest('[data-v15="fermer"]')) fermer(f); });
    var foc = f.querySelector('button:not(.fermer), input, select'); if (foc) setTimeout(function () { foc.focus(); }, 30);
    return f;
  }
  function fermer(f) { f = f || pile[pile.length - 1]; if (!f) return; if (f._quandFermer) try { f._quandFermer(); } catch (e) { /* rien */ } f.remove(); pile = pile.filter(function (x) { return x !== f; }); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pile.length) { e.preventDefault(); e.stopImmediatePropagation(); fermer(); } }, true);
  V.fenetre = fenetre; V.fermer = fermer;

  /* ================== Flèches fleurs ================== */
  var FLEURS = {
    lotus: '<svg viewBox="0 0 24 24" class="fl fl-lotus" aria-hidden="true"><path class="f" d="M12 18c-2.4-2.8-2.2-7 0-9.8 2.2 2.8 2.4 7 0 9.8z"/><g class="o"><path d="M12 18c-2.4-2.8-2.2-7 0-9.8 2.2 2.8 2.4 7 0 9.8z"/><path d="M12 18c-4-.6-6.3-3.6-6.5-6.7 3 .6 5.4 3.2 6.5 6.7z"/><path d="M12 18c4-.6 6.3-3.6 6.5-6.7-3 .6-5.4 3.2-6.5 6.7z"/><path d="M12 18.4c-3.2 1-6.4.2-8.2-1.5 2.8-.9 5.7.1 8.2 1.5z"/><path d="M12 18.4c3.2 1 6.4.2 8.2-1.5-2.8-.9-5.7.1-8.2 1.5z"/></g><path class="s" d="M7 21h10"/></svg>',
    feuille: '<svg viewBox="0 0 24 24" class="fl fl-tourne" aria-hidden="true"><path d="M4.5 12c2.2-5 8.5-6.3 15 0-6.5 6.3-12.8 5-15 0z"/><path d="M4.5 12h11M9.5 12l3-2.6M9.5 12l3 2.6"/></svg>',
    petales: '<svg viewBox="0 0 24 24" class="fl fl-petales" aria-hidden="true"><g class="f"><path d="M12 9.6c-1.6-2.6.4-4.6 0-4.6s1.6 2 0 4.6z"/></g><g class="o"><ellipse cx="12" cy="6.6" rx="2.6" ry="3.6"/><ellipse cx="12" cy="17.4" rx="2.6" ry="3.6"/><ellipse cx="6.6" cy="12" rx="3.6" ry="2.6"/><ellipse cx="17.4" cy="12" rx="3.6" ry="2.6"/></g><circle class="s" cx="12" cy="12" r="2.2"/></svg>',
    pousse: '<svg viewBox="0 0 24 24" class="fl fl-pousse" aria-hidden="true"><path class="s" d="M12 21v-8.5M7.5 21.2h9"/><path class="f" d="M12 12.5c-1.6-1.4-1.2-3.4 0-4 1.2.6 1.6 2.6 0 4z"/><g class="o"><path d="M12 14.2c-3.6-.4-6-2.8-6.4-6.2 3.5.4 5.8 2.7 6.4 6.2z"/><path d="M12 11.6c3.4-.4 5.8-2.8 6.2-6.2-3.4.4-5.7 2.7-6.2 6.2z"/></g></svg>',
    classique: '<svg viewBox="0 0 24 24" class="fl fl-tourne" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'
  };
  V.FLEURS = FLEURS;
  function cleRepli(txt) { return U.etat.vue + ':' + String(txt).trim().replace(/\s+/g, ' ').slice(0, 60); }
  function bouton(style, ouvert, grande) {
    var b = document.createElement('button'); b.type = 'button';
    b.className = 'fl-btn ' + (grande ? 'grande' : 'petite') + (ouvert ? ' ouvert' : ''); b.title = ouvert ? 'Replier' : 'Déplier';
    b.setAttribute('aria-expanded', String(ouvert)); b.innerHTML = FLEURS[style] || FLEURS.lotus; return b;
  }
  function decorer(zone) {
    if (!zone) return; var r = R().apparence; if (!r.replier) return;
    var rep = lireStock('replies', {});
    zone.querySelectorAll('.carte > h3:first-child').forEach(function (h) {
      if (h.querySelector('.fl-btn') || h.closest('.sans-repli')) return;
      var carte = h.parentNode, k = cleRepli(h.textContent), ouvert = !rep[k], b = bouton(r.flecheGrande, ouvert, true);
      h.insertBefore(b, h.firstChild); h.classList.add('repliable'); carte.classList.toggle('replie', !ouvert);
      b.addEventListener('click', function (e) {
        e.stopPropagation(); var o = !b.classList.contains('ouvert');
        b.classList.toggle('ouvert', o); b.setAttribute('aria-expanded', String(o)); b.title = o ? 'Replier' : 'Déplier'; carte.classList.toggle('replie', !o);
        var x = lireStock('replies', {}); if (o) delete x[k]; else x[k] = 1; ecrireStock('replies', x);
      });
    });
    zone.querySelectorAll('.section-titre').forEach(function (h) {
      if (h.querySelector('.fl-btn')) return;
      var k = cleRepli('§' + h.textContent), ouvert = !rep[k], b = bouton(r.flechePetite, ouvert, false);
      h.insertBefore(b, h.firstChild); h.classList.add('repliable');
      function poser(o) { var n = h.nextElementSibling; while (n && !n.classList.contains('section-titre')) { n.classList.toggle('fl-cache', !o); n = n.nextElementSibling; } }
      poser(ouvert);
      b.addEventListener('click', function (e) {
        e.stopPropagation(); var o = !b.classList.contains('ouvert');
        b.classList.toggle('ouvert', o); b.setAttribute('aria-expanded', String(o)); b.title = o ? 'Replier' : 'Déplier'; poser(o);
        var x = lireStock('replies', {}); if (o) delete x[k]; else x[k] = 1; ecrireStock('replies', x);
      });
    });
  }
  V.decorer = decorer;
  function decorerMenu() {
    var r = R().apparence, nav = document.getElementById('nav'); if (!nav) return;
    nav.querySelectorAll('h6').forEach(function (h) {
      var vieux = h.querySelector('.fl-btn'); if (vieux) vieux.remove();
      var n0 = h.nextElementSibling; while (n0 && n0.tagName !== 'H6') { n0.classList.remove('fl-cache'); n0 = n0.nextElementSibling; }
      if (!r.replier) return;
      var k = 'menu:' + h.textContent.trim(), ouvert = !lireStock('replies', {})[k], b = bouton(r.flechePetite, ouvert, false);
      h.appendChild(b);
      function poser(o) { var n = h.nextElementSibling; while (n && n.tagName !== 'H6') { n.classList.toggle('fl-cache', !o); n = n.nextElementSibling; } }
      poser(ouvert);
      b.onclick = function (e) { e.stopPropagation(); var o = !b.classList.contains('ouvert'); b.classList.toggle('ouvert', o); poser(o); var x = lireStock('replies', {}); if (o) delete x[k]; else x[k] = 1; ecrireStock('replies', x); };
    });
  }
  V.decorerMenu = decorerMenu;
  V.toutDeplier = function () { ecrireStock('replies', {}); U.rendre(); decorerMenu(); };

  /* ================== Accueil ================== */
  var HAMSA = '<svg viewBox="0 0 48 48" class="hamsa" aria-hidden="true"><path d="M24 44c-7 0-12-4.5-12-11V19.5c0-1.6 2.6-1.6 2.6 0V27h1.2V11.5c0-1.7 2.8-1.7 2.8 0V25h1.2V8.6c0-1.8 3-1.8 3 0V25h1.2V9.6c0-1.8 2.8-1.8 2.8 0V25h1.2V12.6c0-1.7 2.6-1.7 2.6 0V33c0 6.5-5 11-11.6 11z"/><path d="M17.5 33.5c2-3 4.2-4.4 6.5-4.4s4.5 1.4 6.5 4.4c-2 3-4.2 4.4-6.5 4.4s-4.5-1.4-6.5-4.4z"/><circle cx="24" cy="33.5" r="1.8"/></svg>';
  var LOTUS = '<svg viewBox="0 0 48 48" class="lotus" aria-hidden="true"><path d="M24 36c-4.8-5.4-4.4-13.6 0-19 4.4 5.4 4.8 13.6 0 19z"/><path d="M24 36c-7.8-1-12.4-6.8-12.8-12.8 6 1.2 10.6 6.2 12.8 12.8z"/><path d="M24 36c7.8-1 12.4-6.8 12.8-12.8-6 1.2-10.6 6.2-12.8 12.8z"/><path d="M24 37c-6.4 2-12.8.4-16.4-3 5.6-1.8 11.4.2 16.4 3zM24 37c6.4 2 12.8.4 16.4-3-5.6-1.8-11.4.2-16.4 3z"/><path d="M14 41h20"/></svg>';
  V.HAMSA = HAMSA; V.LOTUS = LOTUS;
  /* Paysage dessiné (bandeau par défaut, en attendant une photo) */
  var PAYSAGE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMid slice"><rect width="1200" height="300" fill="#EFE4D2"/><circle cx="930" cy="92" r="46" fill="#F3C98B"/><path d="M0 170 C180 110 300 130 430 150 S700 90 860 120 1080 150 1200 120 V300 H0Z" fill="#C9B79C"/><path d="M0 205 C200 160 360 190 520 175 S820 140 980 175 1120 190 1200 170 V300 H0Z" fill="#9DB4A3"/><path d="M0 240 C240 205 420 235 640 220 S960 200 1200 225 V300 H0Z" fill="#6F9384"/><path d="M0 268 C300 250 600 272 900 258 S1120 255 1200 262 V300 H0Z" fill="#4A7C6F"/><g stroke="#8A6F9E" stroke-width="3" stroke-linecap="round" opacity=".55"><path d="M80 285 l6 -14M100 288 l6 -14M120 286 l6 -14M140 289 l6 -14M160 287 l6 -14M1040 286 l6 -14M1060 289 l6 -14M1080 287 l6 -14M1100 288 l6 -14"/></g></svg>');
  function prenom() { var p = S && S.profils ? S.profils.actif() : null; return (p && p.nom) || (D().asso.responsable || 'Sarah').split(' ')[0]; }
  function dateLongue(iso) { var d = new Date(iso + 'T12:00:00'); var s = d.toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}); return s.charAt(0).toUpperCase() + s.slice(1); }
  function carteTrois(cle, ico, titre, corps, vue, sous) { return '<div class="carte ac15-trois-carte" data-cle="' + cle + '"><div class="ac15-ico">' + ico + '</div><h3>' + esc(titre) + '</h3>' + corps + '<button class="btn petit" data-act="v15-aller" data-v="' + vue + '"' + (sous ? ' data-s="' + sous + '"' : '') + '>En savoir plus</button></div>'; }
  function vueAccueil() {
    var d = D(), auj = O.auj(), a, r = R().accueil;
    try { CDS.genererSeances(d, auj, CDS.ajouterJours(auj, 13)); } catch (e) { /* planning vide */ }
    a = CDS.accueil(d, auj);
    var eur = CDS.euros, pc = a.prochainCours, st = a.prochainStage;
    var picto = function (k) { return window.PICTOS ? PICTOS.svg(k, 46) : ''; };
    var blocs = {
      collectifs: carteTrois('collectifs', picto('guerrier2'), 'Séances collectives', pc ? '<p class="ac15-grand">' + esc(CDS.dateFR(pc.date)) + ' · ' + esc(pc.heure || '') + '</p><p>' + esc(pc.nom || '') + (pc.lieu ? ' — ' + esc(pc.lieu) : '') + '</p><p class="compte">' + (pc.capacite ? pc.reserves + ' réservation(s) sur ' + pc.capacite + ' places' : pc.reserves + ' réservation(s)') + (pc.attente ? ' · ' + pc.attente + ' en attente' : '') + ' · ' + a.seancesSemaine + ' cours cette semaine</p>' : '<p class="compte">Aucun cours à venir : ajoutez les cours de la semaine dans Planning.</p>', 'planning'),
      individuels: carteTrois('individuels', HAMSA, 'Accompagnements', a.individuels.length ? '<ul class="liste-simple">' + a.individuels.slice(0, 4).map(function (x) { return '<li><span>' + esc(CDS.dateFR(x.date)) + ' ' + esc(x.heure) + '</span><span>' + esc(x.nom) + '</span></li>'; }).join('') + '</ul>' : '<p class="compte">Aucun rendez-vous dans les 7 prochains jours.</p>', 'individuels'),
      stages: carteTrois('stages', picto('arbre'), 'Ateliers et stages', st ? '<p class="ac15-grand">' + esc(st.titre) + '</p><p>' + esc(CDS.dateFR(st.debut)) + (st.lieu ? ' — ' + esc(st.lieu) : '') + '</p><p class="compte">' + st.inscrits + ' inscrit(s)' + (st.places ? ' sur ' + st.places : '') + (st.reste > 0 ? ' · ' + eur(st.reste) + ' à encaisser' : '') + '</p>' : '<p class="compte">Aucun stage prévu.</p>', 'stages'),
      afaire: '<div class="carte" data-cle="afaire"><h3>À faire aujourd’hui</h3>' + (a.aFaire.length ? '<ul class="ac15-faire">' + a.aFaire.map(function (x) { return '<li><button class="lien-btn" data-act="v15-aller" data-v="' + x.vue + '"' + (x.sous ? ' data-s="' + x.sous + '"' : '') + '><b>' + x.n + '</b> ' + esc(x.libelle) + '</button></li>'; }).join('') + '</ul>' : '<p class="compte">Tout est à jour. Belle journée !</p>') + '</div>',
      rappels: (function () { var l = CDS.rappels(d, auj); return '<div class="carte" data-cle="rappels"><h3>Rappels à envoyer</h3>' + (l.length ? '<ul class="liste-simple">' + l.slice(0, 5).map(function (x) { return '<li><span>' + esc(x.nom) + '</span><small class="compte">' + esc(CDS.TYPES_RAPPELS[x.type] || '') + '</small></li>'; }).join('') + '</ul><button class="btn petit" data-act="v15-aller" data-v="communication" data-s="rappels">Voir les ' + l.length + ' message(s)</button>' : '<p class="compte">Aucun rappel aujourd’hui.</p>') + '</div>'; })(),
      anniversaires: '<div class="carte" data-cle="anniversaires"><h3>Anniversaires</h3>' + (a.anniversaires.length ? '<ul class="liste-simple">' + a.anniversaires.map(function (x) { return '<li><span>' + esc(x.nom) + '</span><small class="compte">' + (x.dans === 0 ? 'aujourd’hui' : x.dans === 1 ? 'demain' : 'le ' + esc(CDS.dateFR(x.date))) + '</small></li>'; }).join('') + '</ul>' : '<p class="compte">Aucun dans les 7 prochains jours' + (d.adherents.some(function (x) { return x.naissance; }) ? '.' : ' (renseignez les dates de naissance dans les fiches).') + '</p>') + '</div>',
      saison: '<div class="carte" data-cle="saison"><h3>La saison en chiffres</h3><div class="ac15-chiffres"><div><b>' + a.adherentsAJour + '</b><span>adhérents à jour</span></div><div><b>' + eur(a.recettes) + '</b><span>recettes</span></div></div></div>',
      raccourcis: '<div class="carte" data-cle="raccourcis"><h3>Raccourcis</h3><div class="btns"><button class="btn petit" data-act="nouvel-adherent">+ Adhérent</button><button class="btn petit" data-act="form-paiement">Encaisser</button><button class="btn petit" data-act="v15-numeriser">Numériser</button><button class="btn petit" data-act="v15-imprimer">Imprimer</button><button class="btn petit" data-act="v15-ics">Mettre dans mon agenda</button></div></div>'
    };
    var ordre = r.cartes.filter(function (k) { return r.cachees.indexOf(k) < 0 && blocs[k]; });
    var trois = ordre.filter(function (k) { return ['collectifs', 'individuels', 'stages'].indexOf(k) >= 0; }), autres = ordre.filter(function (k) { return trois.indexOf(k) < 0; });
    var h = '<div class="accueil15"><section class="ac15-bandeau" id="ac15-bandeau" style="background-image:url(\'' + PAYSAGE + '\')"><div class="ac15-voile"><div class="ac15-qui"><span class="ac15-logo"><img src="logo-association.png" alt="Logo de l’association Un chemin vers Soi"></span><div><small>' + esc(d.asso.nom || 'Un chemin vers Soi') + '</small><h2>Bonjour ' + esc(prenom()) + '</h2><p>' + esc(dateLongue(auj)) + ' · saison ' + esc(a.saison.replace('-', '–')) + '</p></div></div><blockquote>« ' + esc(CDS.phraseDuJour(d, auj).replace(/[.\s]+$/, '')) + ' »</blockquote></div></section>';
    if (r.cachees.indexOf('actions') < 0 && window.CarnetV16) h += CarnetV16.blocActions();
    if (trois.length) h += '<div class="ac15-trois">' + trois.map(function (k) { return blocs[k]; }).join('') + '</div>';
    if (autres.length) h += '<div class="grille g2 ac15-autres">' + autres.map(function (k) { return blocs[k]; }).join('') + '</div>';
    h += '<p class="ac15-pied"><button class="lien-btn" data-act="v15-reglages" data-s="accueil">Choisir les cartes, la photo et les phrases de l’accueil</button></p></div>';
    return h;
  }
  function apresAccueil(z) {
    var id = R().accueil.photoId; if (!id || !window.MEDIA) return;
    MEDIA.image(id).then(function (im) { var b = z.querySelector('#ac15-bandeau'); if (im && b) b.style.backgroundImage = 'url("' + im.src + '")'; });
  }
  U.ajouterVue('accueil', 'Accueil', vueAccueil, apresAccueil);

  /* ================== Impression avec aperçu ================== */
  function cssDuLogiciel() {
    var t = ''; for (var i = 0; i < document.styleSheets.length; i++) { try { var rs = document.styleSheets[i].cssRules; for (var j = 0; j < rs.length; j++) if (!/^@media print/.test(rs[j].cssText)) t += rs[j].cssText + '\n'; } catch (e) { /* feuille d'ailleurs */ } }
    return t;
  }
  function cssTexte(s) { return '"' + String(s || '').replace(/[\\"]/g, ' ').replace(/[\r\n]+/g, ' ') + '"'; }
  V.pageImpression = function (source, titre, o) {
    o = o || R().impression; var asso = D().asso || {};
    var clone = source.cloneNode(true);
    var src = source.querySelectorAll('input, select, textarea'), dst = clone.querySelectorAll('input, select, textarea');
    Array.prototype.forEach.call(dst, function (el, i) {
      var s = src[i], sp = document.createElement('span'); sp.className = 'imp-val';
      if (s.type === 'checkbox' || s.type === 'radio') sp.textContent = s.checked ? '☑' : '☐';
      else if (s.tagName === 'SELECT') sp.textContent = s.selectedOptions && s.selectedOptions[0] ? s.selectedOptions[0].textContent : '';
      else if (s.type === 'file' || s.type === 'hidden' || s.type === 'search' || s.type === 'range') sp.textContent = '';
      else sp.textContent = s.value;
      el.replaceWith(sp);
    });
    var cs = source.querySelectorAll('canvas'), cd = clone.querySelectorAll('canvas');
    Array.prototype.forEach.call(cd, function (c, i) { try { var im = document.createElement('img'); im.src = cs[i].toDataURL('image/png'); im.style.maxWidth = '100%'; c.replaceWith(im); } catch (e) { c.remove(); } });
    clone.querySelectorAll('button, .fl-btn, label.btn, .onglets, .outils-liste .esp, iframe, [data-imp-non], .ac15-pied').forEach(function (x) { x.remove(); });
    clone.querySelectorAll('.replie, .fl-cache').forEach(function (x) { x.classList.remove('replie', 'fl-cache'); });
    clone.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); });
    var haut = (o.entete || o.pied) ? Math.max(o.marges, 14) : o.marges;
    var page = '@page { size: ' + o.format + ' ' + (o.orientation === 'paysage' ? 'landscape' : 'portrait') + '; margin: ' + haut + 'mm ' + o.marges + 'mm;' +
      (o.entete ? ' @top-left { content: ' + cssTexte(asso.nom) + '; font: 8.5pt sans-serif; color: #777; } @top-right { content: ' + cssTexte(new Date().toLocaleDateString('fr-FR')) + '; font: 8.5pt sans-serif; color: #777; }' : '') +
      (o.pied ? ' @bottom-center { content: "Page " counter(page) " / " counter(pages); font: 8.5pt sans-serif; color: #777; }' : '') + ' }';
    var extra = 'html, body { background: #fff !important; height: auto !important; overflow: visible !important; } body { margin: 0; font-size: 10.5pt; color: #222; } .impression #vue, .impression > div { padding: 0 !important; overflow: visible !important; }' +
      ' .imp-titre { font: 600 17pt Georgia, serif; color: ' + (o.couleur ? R().documents.couleur : '#222') + '; margin: 0 0 10px; } .carte, .kpi, tr, li { break-inside: avoid; } .carte { box-shadow: none !important; } .tableau-wrap { overflow: visible !important; box-shadow: none !important; } a { color: inherit; text-decoration: none; }' +
      (o.couleur ? ' * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }' : ' html { filter: grayscale(1); }');
    return '<!DOCTYPE html><html lang="fr" data-theme="light"><head><meta charset="utf-8"><title>' + esc(titre) + '</title><style>' + cssDuLogiciel() + '\n' + page + '\n' + extra + '</style></head><body class="impression">' + (o.entete && window.CarnetV132 ? CarnetV132.enteteHtml() : '') + '<h1 class="imp-titre">' + esc(titre) + '</h1>' + clone.outerHTML + '</body></html>';
  };
  var IMP = {quoi: 'ecran'};
  V.imprimer = function (quoi, force) {
    var detailOuvert = document.getElementById('detail').classList.contains('ouvert');
    IMP.quoi = quoi || (detailOuvert && IMP.quoi === 'fiche' ? 'fiche' : 'ecran');
    var o = Object.assign({}, R().impression, force || {});
    var f = fenetre('Imprimer', '<div class="imp-cadre"><div class="imp-apercu" id="imp-apercu"><p class="compte">Préparation de l’aperçu…</p></div><div class="imp-options form">' +
      '<div class="champ"><label>Quoi imprimer</label><select id="imp-quoi"><option value="ecran">Cet écran : ' + esc(document.getElementById('titre').textContent) + '</option>' + (detailOuvert ? '<option value="fiche"' + (IMP.quoi === 'fiche' ? ' selected' : '') + '>La fiche ouverte : ' + esc(document.getElementById('detail-titre').textContent) + '</option>' : '') + '</select></div>' +
      '<div class="champ"><label>Imprimante</label><select id="imp-imprimante"><option value="">' + (M ? 'Choisir au moment d’imprimer' : 'Celle du navigateur') + '</option></select></div>' +
      '<div class="ligne2"><div class="champ"><label>Copies</label><input id="imp-copies" type="number" min="1" max="50" value="' + o.copies + '"></div><div class="champ"><label>Format</label><select id="imp-format">' + O.options({A4: 'A4', A5: 'A5'}, o.format) + '</select></div></div>' +
      '<div class="champ"><label>Orientation</label><select id="imp-orientation">' + O.options({portrait: 'Portrait (en hauteur)', paysage: 'Paysage (en largeur)'}, o.orientation) + '</select></div>' +
      '<label class="coche"><input type="checkbox" id="imp-couleur"' + (o.couleur ? ' checked' : '') + '> En couleur</label><label class="coche"><input type="checkbox" id="imp-entete"' + (o.entete ? ' checked' : '') + '> En-tête (association et date)</label><label class="coche"><input type="checkbox" id="imp-pied"' + (o.pied ? ' checked' : '') + '> Numéros de page</label>' +
      '<div class="btns" style="margin-top:12px"><button class="btn prim" id="imp-go">Imprimer</button>' + (M ? '<button class="btn" id="imp-pdf">Enregistrer en PDF</button>' : '') + '</div><p class="compte" id="imp-info">' + (M ? 'Les réglages par défaut se changent dans Réglages › Impression et scan.' : 'Dans la page Claude, la fenêtre d’impression du navigateur s’ouvre : choisissez l’imprimante ou « Enregistrer au format PDF ».') + '</p></div></div>', 'large');
    if (M) M.imprimantes().then(function (l) {
      var sel = f.querySelector('#imp-imprimante'); if (!sel) return;
      l.forEach(function (p) { var op = document.createElement('option'); op.value = p.nom; op.textContent = p.affiche + (p.defaut ? ' (par défaut)' : ''); if (p.nom === o.imprimante) op.selected = true; sel.appendChild(op); });
      if (o.imprimante && !l.some(function (p) { return p.nom === o.imprimante; })) f.querySelector('#imp-info').textContent = 'L’imprimante habituelle « ' + o.imprimante + ' » n’est pas disponible : choisissez-en une autre.';
    });
    function lire() { return Object.assign({}, o, {imprimante: f.querySelector('#imp-imprimante').value, copies: Math.max(1, Math.min(50, Math.round(+f.querySelector('#imp-copies').value || 1))), format: f.querySelector('#imp-format').value, orientation: f.querySelector('#imp-orientation').value, couleur: f.querySelector('#imp-couleur').checked, entete: f.querySelector('#imp-entete').checked, pied: f.querySelector('#imp-pied').checked}); }
    function page() {
      IMP.quoi = f.querySelector('#imp-quoi').value;
      var src = IMP.quoi === 'fiche' ? document.getElementById('detail-contenu') : document.getElementById('vue');
      var titre = IMP.quoi === 'fiche' ? document.getElementById('detail-titre').textContent : document.getElementById('titre').textContent;
      return V.pageImpression(src, titre, lire());
    }
    var jeton = 0;
    function apercu() {
      var z = f.querySelector('#imp-apercu'), html = page(), n = ++jeton;
      if (M && M.pdf && window.pdfjsLib) {
        z.innerHTML = '<p class="compte">Mise en page…</p>';
        M.pdf(html, lire()).then(function (r) {
          if (n !== jeton) return; if (!r.ok) { z.innerHTML = '<div class="alerte bad"><span>' + esc(r.erreur) + '</span></div>'; return; }
          f._pdf = r.base64; pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
          return pdfjsLib.getDocument({data: Uint8Array.from(atob(r.base64), function (c) { return c.charCodeAt(0); })}).promise.then(function (pdf) {
            if (n !== jeton) return; z.innerHTML = '<p class="compte">' + pdf.numPages + ' page(s)</p>';
            var k = Math.min(pdf.numPages, 12), chaine = Promise.resolve();
            for (var i = 1; i <= k; i++) (function (i) { chaine = chaine.then(function () { return pdf.getPage(i).then(function (pg) { var v = pg.getViewport({scale: 1}), e = 360 / v.width, vp = pg.getViewport({scale: e * 1.5}), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.className = 'imp-page'; z.appendChild(c); return pg.render({canvasContext: c.getContext('2d'), viewport: vp}).promise; }); }); })(i);
            if (pdf.numPages > k) chaine.then(function () { z.insertAdjacentHTML('beforeend', '<p class="compte">… et ' + (pdf.numPages - k) + ' autre(s) page(s).</p>'); });
          });
        }).catch(function (e) { z.innerHTML = '<div class="alerte bad"><span>' + esc(e.message) + '</span></div>'; });
      } else {
        z.innerHTML = '<iframe class="imp-cadre-page" id="imp-iframe" title="Aperçu"></iframe>';
        z.querySelector('iframe').srcdoc = html;
      }
    }
    ['#imp-quoi', '#imp-format', '#imp-orientation', '#imp-couleur', '#imp-entete', '#imp-pied'].forEach(function (s) { f.querySelector(s).addEventListener('change', apercu); });
    f.querySelector('#imp-go').onclick = function () {
      var o2 = lire();
      if (M) {
        var b = this; b.disabled = true; b.textContent = 'Impression…';
        M.imprimer(page(), Object.assign({direct: !!o2.imprimante}, o2)).then(function (r) { b.disabled = false; b.textContent = 'Imprimer'; if (r.ok) { O.toast('Envoyé à l’imprimante', 'ok'); fermer(f); } else O.toast(r.erreur, r.erreur === 'Impression annulée' ? 'info' : 'bad'); });
      } else { var fr = f.querySelector('#imp-iframe'); if (fr && fr.contentWindow) fr.contentWindow.print(); }
    };
    var bp = f.querySelector('#imp-pdf');
    if (bp) bp.onclick = function () { if (!f._pdf) return O.toast('Aperçu pas encore prêt', 'info'); if (O.horsCadre()) Socle.exports.telecharger(nomSur(document.getElementById('titre').textContent) + '.pdf', b64VersBlob(f._pdf, 'application/pdf')); };
    apercu();
  };

  /* ================== Numérisation : scanner, fichier, photo redressée ================== */
  var NUM = null;
  function ameliorer(canvas, mode) {
    if (mode === 'aucun') return canvas;
    var ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height, im = ctx.getImageData(0, 0, w, h), p = im.data, hist = new Uint32Array(256), n = w * h;
    for (var i = 0; i < p.length; i += 4) hist[(p[i] * 299 + p[i + 1] * 587 + p[i + 2] * 114) / 1000 | 0]++;
    /* blanc = niveau du papier (80 % des points sont plus sombres ou égaux) ; noir jamais plus clair que la moitié du papier */
    function centile(q) { var c = 0; for (var v = 0; v < 256; v++) { c += hist[v]; if (c >= n * q) return v; } return 255; }
    var blanc = centile(0.80), noir = Math.min(centile(0.02), Math.round(blanc * 0.5));
    if (blanc < 60 || blanc - noir < 20) return canvas; /* photo très sombre : on n'y touche pas */
    var k = 255 / (blanc - noir);
    for (i = 0; i < p.length; i += 4) {
      if (mode === 'nb') { var l = (p[i] * 299 + p[i + 1] * 587 + p[i + 2] * 114) / 1000; l = (l - noir) * k; var x = l > 150 ? 255 : 0; p[i] = p[i + 1] = p[i + 2] = x; }
      else for (var c = 0; c < 3; c++) { var y = (p[i + c] - noir) * k; p[i + c] = y < 0 ? 0 : y > 255 ? 255 : y; }
    }
    ctx.putImageData(im, 0, 0); return canvas;
  }
  V.ameliorer = ameliorer;
  function imageVersCanvas(img, maxPx, gris) {
    var k = Math.min(1, maxPx / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
    var c = document.createElement('canvas'); c.width = Math.round((img.naturalWidth || img.width) * k); c.height = Math.round((img.naturalHeight || img.height) * k);
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    if (gris) { var im = x.getImageData(0, 0, c.width, c.height), p = im.data; for (var i = 0; i < p.length; i += 4) { var l = (p[i] * 299 + p[i + 1] * 587 + p[i + 2] * 114) / 1000; p[i] = p[i + 1] = p[i + 2] = l; } x.putImageData(im, 0, 0); }
    return c;
  }
  function chargerImage(blob) { return new Promise(function (ok, ko) { var u = URL.createObjectURL(blob), im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ko(new Error('Image illisible (format HEIC de l’iPhone ? Enregistrez-la en JPG)')); }; im.src = u; }); }
  function maxPx() { var q = R().scan.qualite; return Math.round(297 / 25.4 * q); }
  function ajouterPage(canvas) { NUM.pages.push(canvas.toDataURL('image/jpeg', 0.86)); dessinerNum(); }
  V.numeriser = function (opts) {
    NUM = {pages: [], adherentId: (opts && opts.adherentId) || ''};
    var f = fenetre('Numériser un document', '<div id="num-zone"></div>', 'moyenne');
    f._quandFermer = function () { NUM = null; };
    NUM.f = f; dessinerNum();
  };
  function dessinerNum() {
    if (!NUM) return; var z = NUM.f.querySelector('#num-zone');
    z.innerHTML = '<div class="num-sources"><button class="num-src" data-n="scanner"' + (M ? '' : ' disabled title="Seulement dans l’application Windows"') + '><b>Scanner</b><span>' + (M ? 'avec le scanner ou l’imprimante multifonction' : 'dans l’application Windows') + '</span></button>' +
      '<label class="num-src"><b>Fichier scanné</b><span>image ou PDF déjà sur l’ordinateur</span><input type="file" accept="image/*,application/pdf,.pdf" data-n="fichier" hidden multiple></label>' +
      '<label class="num-src"><b>Photo d’un document</b><span>prise au téléphone, redressée ici</span><input type="file" accept="image/*" data-n="photo" hidden></label></div>' +
      '<div class="num-pages">' + (NUM.pages.length ? NUM.pages.map(function (p, i) { return '<figure><img src="' + p + '" alt="Page ' + (i + 1) + '"><figcaption>Page ' + (i + 1) + ' <button class="btn petit" data-n="retirer" data-i="' + i + '" title="Retirer">✕</button>' + (i ? '<button class="btn petit" data-n="monter" data-i="' + i + '" title="Avancer">↑</button>' : '') + '</figcaption></figure>'; }).join('') : '<p class="compte">Aucune page pour l’instant. Ajoutez une ou plusieurs pages, puis rangez le document.</p>') + '</div>' +
      (NUM.pages.length ? '<div class="btns"><button class="btn prim" data-n="ranger">Terminer et ranger (' + NUM.pages.length + ' page' + (NUM.pages.length > 1 ? 's' : '') + ')</button></div>' : '');
    z.onclick = function (e) {
      var b = e.target.closest('[data-n]'); if (!b || b.tagName === 'INPUT') return; var a = b.dataset.n;
      if (a === 'scanner') scanner(); else if (a === 'retirer') { NUM.pages.splice(+b.dataset.i, 1); dessinerNum(); } else if (a === 'monter') { var i = +b.dataset.i, t = NUM.pages[i]; NUM.pages[i] = NUM.pages[i - 1]; NUM.pages[i - 1] = t; dessinerNum(); } else if (a === 'ranger') ranger();
    };
    z.onchange = function (e) {
      var t = e.target; if (!t.files || !t.files.length) return; var fs = Array.prototype.slice.call(t.files);
      if (t.dataset.n === 'photo') return chargerImage(fs[0]).then(redresser).catch(function (er) { O.toast(er.message, 'bad'); });
      fs.reduce(function (ch, fi) { return ch.then(function () { return /pdf/.test(fi.type) || /\.pdf$/i.test(fi.name) ? pagesPDF(fi) : chargerImage(fi).then(function (im) { ajouterPage(ameliorer(imageVersCanvas(im, maxPx(), R().scan.type !== 'couleur'), R().scan.ameliorer)); }); }); }, Promise.resolve()).catch(function (er) { O.toast(er.message, 'bad'); });
    };
  }
  function pagesPDF(fichier) {
    if (!window.pdfjsLib) return Promise.reject(new Error('Lecteur PDF indisponible'));
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
    return fichier.arrayBuffer().then(function (b) { return pdfjsLib.getDocument({data: new Uint8Array(b)}).promise; }).then(function (pdf) {
      var ch = Promise.resolve(), n = Math.min(pdf.numPages, 40);
      for (var i = 1; i <= n; i++) (function (i) { ch = ch.then(function () { return pdf.getPage(i).then(function (pg) { var v = pg.getViewport({scale: 1}), k = maxPx() / Math.max(v.width, v.height), vp = pg.getViewport({scale: k}), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return pg.render({canvasContext: x, viewport: vp}).promise.then(function () { NUM.pages.push(c.toDataURL('image/jpeg', 0.86)); }); }); }); })(i);
      return ch.then(dessinerNum);
    });
  }
  function scanner() {
    if (!M) return;
    var z = NUM.f.querySelector('.num-sources'); z.classList.add('occupe');
    O.toast('Ouverture de l’outil de numérisation de Windows…', 'info');
    M.scanner({type: R().scan.type}).then(function (r) {
      z.classList.remove('occupe');
      if (!r.ok) { if (r.code !== 'annule') NUM.f.querySelector('#num-zone').insertAdjacentHTML('afterbegin', '<div class="alerte warn"><span>' + esc(r.erreur) + ' Vous pouvez aussi utiliser « Fichier scanné » ou « Photo d’un document ».</span></div>'); return; }
      return chargerImage(b64VersBlob(r.base64, r.type)).then(function (im) { ajouterPage(ameliorer(imageVersCanvas(im, maxPx(), false), R().scan.ameliorer)); });
    }).catch(function (e) { z.classList.remove('occupe'); O.toast(e.message, 'bad'); });
  }
  /* Photo : on place les 4 coins du document, puis on le redresse (homographie) */
  function redresser(img) {
    var rot = 0, src = imageVersCanvas(img, 2400, false), q;
    function coinsDefaut() { var w = src.width, h = src.height; return [[w * 0.06, h * 0.06], [w * 0.94, h * 0.06], [w * 0.94, h * 0.94], [w * 0.06, h * 0.94]]; }
    q = coinsDefaut();
    var f = fenetre('Redresser la photo', '<p class="compte">Faites glisser les 4 ronds sur les coins de la feuille, puis « Redresser ».</p><div class="red-zone"><canvas id="red-c"></canvas></div><div class="btns"><button class="btn" data-r="tourner">↻ Tourner</button><button class="btn" data-r="coins">Coins par défaut</button><span class="esp"></span><button class="btn prim" data-r="ok">Redresser et ajouter</button></div>', 'large');
    var c = f.querySelector('#red-c'), ctx = c.getContext('2d'), echelle = 1, prise = -1;
    function dessiner() {
      var zone = f.querySelector('.red-zone'), maxW = Math.min(zone.clientWidth || 800, 900), maxH = Math.max(320, window.innerHeight - 260);
      echelle = Math.min(maxW / src.width, maxH / src.height, 1); c.width = Math.round(src.width * echelle); c.height = Math.round(src.height * echelle);
      ctx.drawImage(src, 0, 0, c.width, c.height);
      ctx.fillStyle = 'rgba(74,124,111,.18)'; ctx.strokeStyle = '#E2763A'; ctx.lineWidth = 2; ctx.beginPath(); q.forEach(function (p, i) { if (i) ctx.lineTo(p[0] * echelle, p[1] * echelle); else ctx.moveTo(p[0] * echelle, p[1] * echelle); }); ctx.closePath(); ctx.fill(); ctx.stroke();
      q.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0] * echelle, p[1] * echelle, 11, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); });
    }
    function pos(e) { var r = c.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return [(t.clientX - r.left) / echelle * (c.width / r.width), (t.clientY - r.top) / echelle * (c.height / r.height)]; }
    c.addEventListener('pointerdown', function (e) { var p = pos(e), best = -1, dm = 1e9; q.forEach(function (x, i) { var dd = Math.hypot(x[0] - p[0], x[1] - p[1]); if (dd < dm) { dm = dd; best = i; } }); if (dm * echelle < 40) { prise = best; c.setPointerCapture(e.pointerId); } });
    c.addEventListener('pointermove', function (e) { if (prise < 0) return; var p = pos(e); q[prise] = [Math.max(0, Math.min(src.width, p[0])), Math.max(0, Math.min(src.height, p[1]))]; dessiner(); });
    c.addEventListener('pointerup', function () { prise = -1; });
    f.querySelector('.btns').onclick = function (e) {
      var b = e.target.closest('[data-r]'); if (!b) return;
      if (b.dataset.r === 'tourner') { var t = document.createElement('canvas'); t.width = src.height; t.height = src.width; var x = t.getContext('2d'); x.translate(t.width, 0); x.rotate(Math.PI / 2); x.drawImage(src, 0, 0); src = t; rot = (rot + 90) % 360; q = coinsDefaut(); dessiner(); }
      else if (b.dataset.r === 'coins') { q = coinsDefaut(); dessiner(); }
      else if (b.dataset.r === 'ok') {
        if (!CDS.quadValide(q)) return O.toast('Les coins se croisent : placez-les dans l’ordre haut-gauche, haut-droit, bas-droit, bas-gauche', 'warn');
        b.disabled = true; b.textContent = 'Redressement…';
        setTimeout(function () { try { var out = deformer(src, q, maxPx()); ajouterPage(ameliorer(out, R().scan.type === 'texte' ? 'nb' : R().scan.ameliorer)); fermer(f); } catch (er) { O.toast(er.message, 'bad'); b.disabled = false; b.textContent = 'Redresser et ajouter'; } }, 20);
      }
    };
    setTimeout(dessiner, 30);
  }
  /* Correction de perspective : pour chaque point du résultat, on lit la photo (interpolation bilinéaire) */
  function deformer(src, q, max) {
    var t = CDS.tailleRedressee(q, max), W = t.l, H = t.h;
    var h = CDS.homographie([[0, 0], [W, 0], [W, H], [0, H]], q);
    var sw = src.width, sh = src.height, sp = src.getContext('2d').getImageData(0, 0, sw, sh).data;
    var out = document.createElement('canvas'); out.width = W; out.height = H;
    var oc = out.getContext('2d'), od = oc.createImageData(W, H), dp = od.data;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var w = h[6] * x + h[7] * y + h[8], u = (h[0] * x + h[1] * y + h[2]) / w, v = (h[3] * x + h[4] * y + h[5]) / w;
      var o = (y * W + x) * 4;
      if (u < 0 || v < 0 || u >= sw - 1 || v >= sh - 1) { dp[o] = dp[o + 1] = dp[o + 2] = 255; dp[o + 3] = 255; continue; }
      var x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0, i00 = (y0 * sw + x0) * 4, i10 = i00 + 4, i01 = i00 + sw * 4, i11 = i01 + 4;
      for (var c = 0; c < 3; c++) dp[o + c] = (sp[i00 + c] * (1 - fx) + sp[i10 + c] * fx) * (1 - fy) + (sp[i01 + c] * (1 - fx) + sp[i11 + c] * fx) * fy;
      dp[o + 3] = 255;
    }
    oc.putImageData(od, 0, 0); return out;
  }
  V.deformer = deformer;
  function pdfDesPages(pages) {
    var J = window.jspdf.jsPDF, doc = null;
    return Promise.all(pages.map(function (p) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.src = p; }); })).then(function (ims) {
      ims.forEach(function (im, i) {
        var paysage = im.width > im.height, L = paysage ? 297 : 210, Hh = paysage ? 210 : 297;
        if (!doc) doc = new J({unit: 'mm', format: 'a4', orientation: paysage ? 'landscape' : 'portrait'}); else doc.addPage('a4', paysage ? 'landscape' : 'portrait');
        var k = Math.min(L / im.width, Hh / im.height), w = im.width * k, h = im.height * k;
        doc.addImage(pages[i], 'JPEG', (L - w) / 2, (Hh - h) / 2, w, h);
      });
      doc.setProperties({title: 'Document numérisé', creator: 'Un chemin vers Soi'});
      return doc.output('blob');
    });
  }
  function ranger() {
    var d = D(), r = R().scan, dernier = NUM.adherentId || V.dernierAdherent || '', choix = NUM.adherentId ? 'adherent' : r.rangement === 'adherent' && dernier ? 'adherent' : r.rangement === 'association' ? 'association' : (dernier ? 'adherent' : 'association');
    var gens = d.adherents.slice().sort(function (x, y) { return CDS.nomComplet(x).localeCompare(CDS.nomComplet(y), 'fr'); });
    var z = NUM.f.querySelector('#num-zone');
    z.innerHTML = '<div class="form"><div class="champ"><label>Nom du document</label><input id="num-titre" value="' + esc('Document du ' + CDS.dateFR(O.auj())) + '"></div>' +
      '<div class="champ"><label>Ranger dans</label><select id="num-ou">' + O.options({adherent: 'La fiche d’un adhérent', association: 'Les documents de l’association (Bibliothèque › Mes documents PDF)', deux: 'Les deux'}, choix) + '</select></div>' +
      '<div class="champ" id="num-qui-c"><label>Adhérent</label><select id="num-qui"><option value="">—</option>' + gens.map(function (a) { return '<option value="' + a.id + '"' + (a.id === dernier ? ' selected' : '') + '>' + esc(CDS.nomComplet(a)) + '</option>'; }).join('') + '</select></div>' +
      '<div class="ligne2"><div class="champ"><label>Type</label><select id="num-type">' + O.options({entree: 'Fiche d’entrée signée', certificat: 'Certificat médical', cheque: 'Chèque ou paiement', courrier: 'Courrier', autre: 'Autre document'}, 'autre') + '</select></div></div>' +
      '<div class="btns"><button class="btn prim" id="num-ok">Ranger le document</button><button class="btn" id="num-retour">← Revenir aux pages</button></div></div>';
    var ou = z.querySelector('#num-ou'), qc = z.querySelector('#num-qui-c');
    function maj() { qc.hidden = ou.value === 'association'; } ou.onchange = maj; maj();
    z.querySelector('#num-retour').onclick = dessinerNum;
    z.querySelector('#num-ok').onclick = function () {
      var titre = z.querySelector('#num-titre').value.trim() || 'Document numérisé', o = ou.value, qui = z.querySelector('#num-qui').value, type = z.querySelector('#num-type').value;
      if (o !== 'association' && !qui) return O.toast('Choisissez l’adhérent', 'warn');
      var b = this; b.disabled = true; b.textContent = 'Rangement…';
      pdfDesPages(NUM.pages).then(function (blob) { return MEDIA.mettre({nom: nomSur(titre) + '.pdf', blob: blob}).then(function (rec) { return {rec: rec, blob: blob}; }); }).then(function (x) {
        O.modifier(function (dd) {
          if (o !== 'association') { var a = CDS.parId(dd.adherents, qui); a.documents = a.documents || []; a.documents.push({id: x.rec.id, titre: titre, type: type, date: O.auj(), taille: x.blob.size, pages: NUM.pages.length}); if (type === 'entree' && !a.ficheEntree) a.ficheEntree = O.auj(); }
          if (o !== 'adherent') dd.documents.push({id: x.rec.id, titre: titre, cat: 'autre', notes: 'Numérisé le ' + CDS.dateFR(O.auj()) + (qui && o === 'deux' ? ' — ' + CDS.nomComplet(CDS.parId(dd.adherents, qui)) : ''), taille: x.blob.size, ajoute: x.rec.ajoute || O.auj()});
        }, 'Document rangé' + (type === 'entree' && o !== 'association' ? ' (fiche d’entrée notée reçue)' : ''));
        fermer(NUM.f); if (o !== 'association' && U.ouvrirAdherent) U.ouvrirAdherent(qui);
      }).catch(function (e) { b.disabled = false; b.textContent = 'Ranger le document'; O.toast(e.message, 'bad'); });
    };
  }

  /* ================== Documents d'un adhérent ================== */
  var TYPES_DOC = {entree: 'Fiche d’entrée', certificat: 'Certificat', cheque: 'Paiement', courrier: 'Courrier', autre: 'Document'};
  V.sectionAdherent = function (a) {
    V.dernierAdherent = a.id;
    var l = a.documents || [];
    return '<div class="section-titre">Documents (' + l.length + ')</div>' + (l.length ? '<ul class="liste-simple">' + l.slice().reverse().map(function (x) { return '<li><span>' + esc(x.titre) + '<br><small class="compte">' + esc(TYPES_DOC[x.type] || 'Document') + ' · ' + esc(CDS.dateFR(x.date)) + (x.pages ? ' · ' + x.pages + ' p.' : '') + '</small></span><span class="btns"><button class="btn petit" data-act="v15-doc-voir" data-a="' + a.id + '" data-id="' + x.id + '">Ouvrir</button><button class="btn petit dang" data-act="v15-doc-suppr" data-a="' + a.id + '" data-id="' + x.id + '" title="Supprimer">✕</button></span></li>'; }).join('') + '</ul>' : '<p class="compte">Aucun document. Numérisez une fiche d’entrée signée, un certificat…</p>') +
      '<div class="btns" style="margin-bottom:12px"><button class="btn petit" data-act="v15-numeriser" data-a="' + a.id + '">Numériser pour ' + esc(a.prenom || 'cette personne') + '</button></div>';
  };
  function voirDocument(id, titre) {
    MEDIA.lire(id).then(function (r) {
      if (!r) return O.toast('Fichier introuvable : les documents et photos sont peut-être à reprendre depuis une copie de sécurité', 'warn');
      var url = URL.createObjectURL(r.blob), f = fenetre(titre, '<iframe class="visionneuse grande" src="' + url + '" title="' + esc(titre) + '"></iframe><div class="btns"><button class="btn" id="doc-copie">Enregistrer une copie</button></div>', 'large');
      f._quandFermer = function () { setTimeout(function () { URL.revokeObjectURL(url); }, 1000); };
      f.querySelector('#doc-copie').onclick = function () { if (O.horsCadre()) Socle.exports.telecharger(nomSur(titre) + '.pdf', r.blob); };
    });
  }

  /* ================== Pointage à gros boutons ================== */
  V.boutonPointage = function (s) { return s && !s.annulee ? '<div class="btns" style="margin:4px 0 10px"><button class="btn" data-act="v15-pointage" data-s="' + s.id + '">Pointage à gros boutons (tablette)</button></div>' : ''; };
  function pointage(sid) {
    var f = fenetre('Pointage', '<div id="pt-zone"></div>', 'plein'), q = '';
    function dessiner() {
      var d = D(), s = CDS.parId(d.seances, sid); if (!s) return fermer(f);
      var c = CDS.parId(d.cours, s.coursId) || {}, presents = s.presents.length + s.essais.length;
      var gens = d.adherents.filter(function (a) { return (a.statut !== 'ancien' || s.presents.indexOf(a.id) >= 0); }).sort(function (x, y) {
        var rx = (s.reserves || []).indexOf(x.id) >= 0 ? 0 : x.lieuHabituel === c.lieuId ? 1 : 2, ry = (s.reserves || []).indexOf(y.id) >= 0 ? 0 : y.lieuHabituel === c.lieuId ? 1 : 2;
        return rx - ry || CDS.nomComplet(x).localeCompare(CDS.nomComplet(y), 'fr');
      }).filter(function (a) { return !q || CDS.nomComplet(a).toLowerCase().indexOf(q) >= 0; });
      f.querySelector('#pt-zone').innerHTML = '<div class="pt-tete"><div><b>' + esc(c.nom || 'Cours') + '</b> · ' + esc(CDS.dateFR(s.date)) + ' ' + esc(CDS.heureSeance(CarnetUI.donnees(), s)) + '</div><div class="pt-compte"><b>' + presents + '</b> présent(s)' + (c.capacite ? ' / ' + c.capacite : '') + '</div><input type="search" id="pt-q" placeholder="Chercher un nom…" value="' + esc(q) + '"></div>' +
        '<div class="pt-grille">' + gens.map(function (a) {
          var p = s.presents.indexOf(a.id) >= 0 || s.essais.indexOf(a.id) >= 0, so = CDS.soldeSeances(d, a.id), res = (s.reserves || []).indexOf(a.id) >= 0;
          return '<button class="pt-tuile' + (p ? ' present' : '') + '" data-id="' + a.id + '" aria-pressed="' + p + '"><span class="pt-init">' + esc(((a.prenom || ' ')[0] + (a.nom || ' ')[0]).toUpperCase()) + '</span><span class="pt-nom">' + esc(CDS.nomComplet(a)) + '</span><small>' + (res ? 'a réservé · ' : '') + (so.achetees ? so.solde + ' séance(s) sur la carte' : 'pas de carte') + '</small></button>';
        }).join('') + '</div>';
      var inp = f.querySelector('#pt-q'); inp.oninput = function () { q = inp.value.toLowerCase(); var pos = inp.selectionStart; dessiner(); var n = f.querySelector('#pt-q'); n.focus(); n.setSelectionRange(pos, pos); };
    }
    f.querySelector('#pt-zone').onclick = function (e) {
      var t = e.target.closest('.pt-tuile'); if (!t) return;
      var s = CDS.parId(D().seances, sid), id = t.dataset.id, p = s.presents.indexOf(id) >= 0 || s.essais.indexOf(id) >= 0;
      O.modifier(function (d) { CDS.pointer(d, sid, id, !p); }); dessiner();
    };
    dessiner();
  }

  /* ================== Export agenda (.ics) ================== */
  V.exportICS = function () {
    var f = fenetre('Mettre le planning dans mon agenda', '<div class="form"><div class="champ"><label>Période</label><select id="ics-mois">' + O.options({1: 'Le mois qui vient', 3: 'Les 3 prochains mois', 6: 'Les 6 prochains mois', 12: 'Toute l’année qui vient'}, '3') + '</select></div>' +
      '<label class="coche"><input type="checkbox" id="ics-st" checked> Stages et ateliers</label><label class="coche"><input type="checkbox" id="ics-ind" checked> Accompagnements personnalisés</label>' +
      '<div class="btns" style="margin-top:10px"><button class="btn prim" id="ics-go">Créer le fichier pour l’agenda</button></div>' +
      '<p class="compte"><b>Google Agenda</b> : sur un ordinateur, Paramètres › Importer et exporter › Importer, choisir le fichier.<br><b>iPhone</b> : envoyez-vous le fichier par e-mail et touchez-le dans l’e-mail.<br><b>Outlook</b> : double-cliquez sur le fichier.<br>Un nouvel export ajoute les nouveautés sans créer de doublons (chaque cours a un identifiant).</p></div>', 'petite');
    f.querySelector('#ics-go').onclick = function () {
      var auj = O.auj(), m = +f.querySelector('#ics-mois').value, d = D();
      try { CDS.genererSeances(d, auj, CDS.ajouterJours(auj, m * 31)); } catch (e) { /* rien */ }
      var r = CDS.ics(d, {debut: auj, fin: CDS.ajouterJours(auj, m * 31), stages: f.querySelector('#ics-st').checked, individuels: f.querySelector('#ics-ind').checked});
      if (!r.evenements) return O.toast('Rien à exporter sur cette période', 'warn');
      if (!O.horsCadre()) return;
      Socle.exports.telecharger('planning-' + nomSur(d.asso.nom || 'yoga') + '.ics', new Blob([r.texte], {type: 'text/calendar;charset=utf-8'}));
      O.toast(r.evenements + ' rendez-vous exportés', 'ok'); fermer(f);
    };
  };

  /* ================== Aide de chaque écran ================== */
  var AIDE = {
    accueil: ['L’accueil résume la journée : prochain cours, accompagnements de la semaine, prochain stage, ce qui reste à faire et les rappels.', 'Cliquez sur une ligne de « À faire aujourd’hui » pour aller directement au bon écran.', 'Les cartes, leur ordre, la photo du bandeau et les phrases du jour se choisissent dans Réglages › Accueil.'],
    tableau: ['Le tableau de bord donne les chiffres de la saison et les alertes.', 'La saison affichée se change en haut à droite.'],
    adherents: ['La liste des adhérents se trie en cliquant sur les titres de colonnes et se filtre avec la recherche.', 'Cliquez sur une personne pour ouvrir sa fiche à droite : adhésion, carte de séances, présences, paiements, documents numérisés, relevé et fiche d’entrée.', 'Ctrl+N crée un nouvel adhérent.'],
    planning: ['La semaine affiche les cours ; cliquez sur un cours pour pointer les présences, gérer les réservations et la liste d’attente.', '« Pointage à gros boutons » ouvre un grand écran pratique sur une tablette pendant le cours.', 'Les lieux, les cours de la semaine et les vacances se règlent dans les onglets.'],
    paiements: ['Encaissements, cartes de séances, chèques à déposer et remises en banque.', 'Import HelloAsso : ouvrez le fichier exporté depuis HelloAsso pour créer les paiements sans doublon.', 'Relevé bancaire : ouvrez le fichier CSV de la banque pour pointer remises et virements.'],
    calendrier: ['Le calendrier réunit les cours, les accompagnements, les stages et les formations, chacun de sa couleur. Jour, Semaine ou Mois en haut ; les flèches changent de période.', 'Cliquez sur un moment libre pour noter un cours particulier, un stage ou une formation : la date et l’heure sont déjà remplies.', 'Faites glisser un rendez-vous pour le déplacer : un message prêt à envoyer s’ouvre pour prévenir les personnes.', 'Un cadre rouge signale un chevauchement ; les hachures montrent le temps de route des séances à domicile.', '« Mes disponibilités » prépare la liste de vos créneaux libres à envoyer ou à mettre sur le site.'],
    formations: ['« Que je donne » : vos formations, avec les dates, le programme, les participants, les présences, la feuille d’émargement et les attestations de fin de formation.', '« Que je suis » : les formations que vous suivez (dates, coût, heures).', '« Bilan » : vos heures de formation continue et ce qu’elles ont coûté, par saison.'],
    individuels: ['Les accompagnements personnalisés : rendez-vous, déplacement, prix calculé selon les tarifs.', 'Ils apparaissent sur l’accueil et dans l’export agenda.'],
    stages: ['Chaque stage a ses inscrits, sa liste d’attente, son budget et ce qui reste à encaisser.', 'Depuis la fiche d’un stage : programme, bulletin d’inscription et publication.'],
    association: ['Bureau, assemblée générale, comptabilité et dépenses.', 'Le diaporama d’AG fabrique un PDF de la saison à projeter.'],
    flyers: ['Créez des flyers à partir de modèles, modifiez textes, polices, photos et accessoires.', 'Exportez en PDF net pour l’imprimeur ou en image pour les réseaux.'],
    studio: ['Studio PDF : documents prêts (programme, bulletin, règlement…), modifier un PDF existant, assembler plusieurs PDF.'],
    publier: ['Écrivez une fois, publiez sur le site, Facebook et Instagram.', 'Les comptes se connectent une seule fois dans l’onglet Comptes.'],
    communication: ['Messages groupés : choisissez les destinataires et un modèle, puis ouvrez la messagerie.', 'Rappels à envoyer : les messages du jour sont prêts ; cochez « Fait » après l’envoi.'],
    bibliotheque: ['Fiches illustrées à imprimer, livres, ressources gratuites, documents PDF.', 'Créer une séance compose une séance illustrée ; le mode « en cours » l’accompagne pendant le cours.'],
    stats: ['Fréquentation, remplissage, origine des nouveaux et satisfaction.'],
    sauvegarde: ['Le logiciel sauvegarde tout seul. Ici : restaurer une sauvegarde, exporter un fichier, copier sur une clé USB.'],
    reglages: ['Tous les réglages sont rangés par onglets ; la recherche en haut retrouve un réglage par son nom.', 'Remise à zéro : revenir aux réglages d’origine, ou les exporter pour un autre ordinateur.'],
    aide: ['Mode d’emploi rapide, raccourcis et contrôle qualité.']
  };
  V.aideEcran = function () {
    var v = U.etat.vue, l = AIDE[v] || ['Pas d’aide particulière pour cet écran.'];
    var rac = S && S.raccourcis ? S.raccourcis.slice(0, 8).map(function (r) { return '<li><span>' + esc(r.libelle) + '</span><kbd>' + esc(r.combo) + '</kbd></li>'; }).join('') : '';
    fenetre('Aide : ' + document.getElementById('titre').textContent, '<ul class="aide-liste">' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' + (rac ? '<div class="section-titre">Raccourcis utiles</div><ul class="liste-simple">' + rac + '<li><span>Imprimer</span><kbd>Ctrl+P</kbd></li></ul>' : '') + '<div class="btns" style="margin-top:12px"><button class="btn" data-v15-aller="aide">Mode d’emploi complet</button></div>', 'petite');
  };
  V.AIDE = AIDE;

  /* ================== Défilement, séparateurs, remonter ================== */
  function installerDefilement() {
    var vue = document.getElementById('vue'), corps = document.querySelector('.corps');
    if (!vue || !corps || document.getElementById('v15-haut')) return;
    var haut = document.createElement('button'); haut.id = 'v15-haut'; haut.className = 'v15-haut'; haut.title = 'Remonter en haut'; haut.setAttribute('aria-label', 'Remonter en haut');
    haut.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6"/></svg>'; corps.appendChild(haut);
    vue.addEventListener('scroll', function () { haut.classList.toggle('visible', vue.scrollTop > 500); }, {passive: true});
    haut.onclick = function () { vue.scrollTo({top: 0, behavior: R().apparence.animations ? 'smooth' : 'auto'}); };
    /* Maj + molette : défilement de gauche à droite là où ça déborde (si l'ordinateur ne le fait pas déjà) */
    document.addEventListener('wheel', function (e) {
      if (!e.shiftKey || e.deltaX || !e.deltaY) return;
      var el = e.target; while (el && el !== document.body) { if (el.scrollWidth > el.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(el).overflowX)) { el.scrollLeft += e.deltaY; e.preventDefault(); return; } el = el.parentElement; }
    }, {passive: false});
    /* Séparateur entre la liste et le panneau de détail */
    var det = document.getElementById('detail'), sep = document.createElement('div'); sep.className = 'v15-sep'; sep.title = 'Glisser pour élargir ou réduire le panneau'; sep.setAttribute('role', 'separator');
    det.insertBefore(sep, det.firstChild);
    glisser(sep, function (dx, depart) { var l = Math.max(320, Math.min(900, depart - dx)); document.documentElement.style.setProperty('--detail-l', l + 'px'); return l; }, function () { return det.getBoundingClientRect().width; }, function (l) { enregistrerDisposition('dispositions.detail', l); });
  }
  function glisser(poignee, bouger, mesurer, fin) {
    poignee.addEventListener('pointerdown', function (e) {
      e.preventDefault(); var x0 = e.clientX, dep = mesurer(), dernier = dep; poignee.setPointerCapture(e.pointerId); document.body.classList.add('v15-glisse');
      function mv(ev) { dernier = bouger(ev.clientX - x0, dep); }
      function up() { poignee.removeEventListener('pointermove', mv); poignee.removeEventListener('pointerup', up); document.body.classList.remove('v15-glisse'); fin(Math.round(dernier)); }
      poignee.addEventListener('pointermove', mv); poignee.addEventListener('pointerup', up);
    });
    poignee.addEventListener('dblclick', function () { fin(null); });
  }
  function enregistrerDisposition(chemin, val) {
    var d = D(); d.reglages = d.reglages || {}; d.reglages.dispositions = d.reglages.dispositions || {};
    if (val == null) { delete d.reglages.dispositions[chemin.split('.')[1]]; } else { try { d.reglages.dispositions[chemin.split('.')[1]] = CDS.verifierReglage(chemin, val); } catch (e) { return; } }
    O.enregistrer(); V.appliquer && V.appliquer();
  }
  /* Poignée sur le panneau de droite de l'éditeur de flyers et du Studio */
  function poigneesEditeur(zone) {
    zone.querySelectorAll('.fly-panneau, .std-panneau, .std-corps > :last-child').forEach(function (p) {
      if (p.querySelector(':scope > .v15-sep')) return; p.classList.add('v15-redim');
      var s = document.createElement('div'); s.className = 'v15-sep'; s.title = 'Glisser pour élargir ou réduire'; p.insertBefore(s, p.firstChild);
      glisser(s, function (dx, dep) { var l = Math.max(220, Math.min(520, dep - dx)); document.documentElement.style.setProperty('--panneau-l', l + 'px'); return l; }, function () { return p.getBoundingClientRect().width; }, function (l) { enregistrerDisposition('dispositions.editeur', l); });
    });
  }

  /* ================== Barre du haut, menus, raccourcis ================== */
  var ICO = {
    imprimer: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8V3h10v5M7 17H4.5A1.5 1.5 0 0 1 3 15.5v-6A1.5 1.5 0 0 1 4.5 8h15A1.5 1.5 0 0 1 21 9.5v6a1.5 1.5 0 0 1-1.5 1.5H17"/><path d="M7 13h10v8H7z"/></svg>',
    scanner: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 15h18v4.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5z"/><path d="M5 15l2-9h10l2 9M7 18h4"/><path d="M8.5 9h7"/></svg>',
    aide: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17.5v.1"/></svg>',
    accueil: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 19c-2.6-3-2.4-7.6 0-10.6 2.4 3 2.6 7.6 0 10.6z"/><path d="M12 19c-4.2-.6-6.8-3.8-7-7.2 3.4.7 5.9 3.4 7 7.2zM12 19c4.2-.6 6.8-3.8 7-7.2-3.4.7-5.9 3.4-7 7.2z"/><path d="M6 21.5h12"/></svg>'
  };
  function installerBarre() {
    var top = document.querySelector('header.top'), exp = document.getElementById('btn-exporter');
    if (top && exp && !document.getElementById('btn-imprimer')) {
      exp.insertAdjacentHTML('beforebegin', '<button class="btn" id="btn-imprimer" title="Imprimer (Ctrl+P)">' + ICO.imprimer + '<span class="txt-btn">Imprimer</span></button><button class="btn" id="btn-scanner" title="Numériser un document">' + ICO.scanner + '<span class="txt-btn">Scanner</span></button>');
      top.querySelector('#titre').insertAdjacentHTML('afterend', '<button class="aide-ecran" id="btn-aide-ecran" title="Aide sur cet écran" aria-label="Aide sur cet écran">?</button>');
      document.getElementById('btn-imprimer').onclick = function () { V.imprimer(); };
      document.getElementById('btn-scanner').onclick = function () { V.numeriser(); };
      document.getElementById('btn-aide-ecran').onclick = V.aideEcran;
    }
    var nav = document.getElementById('nav');
    if (nav && !nav.querySelector('[data-vue="accueil"]')) { var h6 = nav.querySelector('h6'); h6.insertAdjacentHTML('afterend', '<button data-vue="accueil">' + ICO.accueil + '<span class="txt">Accueil</span></button>'); }
    if (S) {
      S.raccourci('Ctrl+P', 'Imprimer', function () { V.imprimer(); });
      S.raccourci('Ctrl+Maj+N', 'Numériser un document', function () { V.numeriser(); });
      S.raccourci('F2', 'Aide sur cet écran', V.aideEcran);
      S.raccourci('Ctrl+Maj+A', 'Aller à l’accueil', function () { U.aller('accueil'); });
    }
  }

  /* ================== Actions ================== */
  U.ajouterActions({
    'v15-aller': function (el) { if (el.dataset.s) U.etat.sous[el.dataset.v] = el.dataset.s; U.aller(el.dataset.v); },
    'v15-reglages': function (el) { U.etat.sous.reglages = el.dataset.s || 'apparence'; U.aller('reglages'); },
    'v15-imprimer': function () { V.imprimer(); },
    'v15-numeriser': function (el) { V.numeriser({adherentId: el.dataset.a || ''}); },
    'v15-ics': function () { V.exportICS(); },
    'v15-pointage': function (el) { pointage(el.dataset.s); },
    'v15-doc-voir': function (el) { var a = CDS.parId(D().adherents, el.dataset.a), x = a && (a.documents || []).filter(function (y) { return y.id === el.dataset.id; })[0]; if (x) voirDocument(x.id, x.titre); },
    'v15-doc-suppr': function (el) {
      var aid = el.dataset.a, id = el.dataset.id;
      Socle.ui.confirmer('Supprimer ce document de la fiche ?', function () {
        var encore = D().documents.some(function (x) { return x.id === id; });
        if (!encore) MEDIA.supprimer(id);
        O.modifier(function (d) { var a = CDS.parId(d.adherents, aid); a.documents = (a.documents || []).filter(function (x) { return x.id !== id; }); }, 'Document supprimé');
      });
    }
  });

  /* ================== Démarrage ================== */
  function observer() {
    ['vue', 'detail-contenu'].forEach(function (id) {
      var z = document.getElementById(id); if (!z) return;
      new MutationObserver(function () { decorer(z); if (id === 'vue') poigneesEditeur(z); }).observe(z, {childList: true});
      decorer(z);
    });
  }
  V.installer = function () { installerBarre(); installerDefilement(); observer(); decorerMenu(); };
  function demarrer() {
    V.installer();
    if (V.appliquer) V.appliquer();
    var dem = R().accueil.demarrage;
    if (dem && dem !== 'tableau' && U.etat.vue === 'tableau') U.aller(dem);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(demarrer, 0); }); else setTimeout(demarrer, 0);
})();
