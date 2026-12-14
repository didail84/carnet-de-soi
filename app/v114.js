/*
 * Un chemin vers Soi — 1.14.0 : contacter, sonder, partager, analyser
 *   Fiche adhérent : genre, moyens de contact (cases), préféré, refus ; boutons appeler / SMS / WhatsApp / mail ; journal
 *   Rubrique « Contacter » : envoi groupé, sondages, listes d'appels, fichiers Excel, carnet d'adresses, compte Google
 *   Statistiques › Analyse et stratégie : profil, fréquentation, croisements, fidélité, argent, stages, communication, conseils
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS;
  if (!U || !C || !C.MOYENS) return;
  var O = U.outils, esc = O.esc, GS = window.carnetGSheet || null, S = window.Socle;
  var V = window.CarnetV114 = {};
  function D() { return U.donnees(); }
  function RC() { return C.reglages(D()).contact; }
  function nb(x) { return String(x).replace('.', ','); }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function nomAdh(id) { var a = C.parId(D().adherents, id); return a ? C.nomComplet(a) : '—'; }
  function ouvrirUrl(u) { if (!u) return; if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(u); else window.open(u, '_blank', 'noopener'); }
  function ouvrirWA(tel, texte) { if (window.CarnetV18 && CarnetV18.ouvrir) return CarnetV18.ouvrir(tel, texte); ouvrirUrl(C.lienWhatsApp(tel, texte)); }
  function qr(texte) {
    try { if (!window.qrcode) return ''; if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; var q = qrcode(0, 'L'); q.addData(texte); q.make(); return q.createSvgTag({cellSize: 4, margin: 2}); } catch (e) { return ''; }
  }
  var ICO = {whatsapp: '🟢', sms: '💬', appel: '📞', mail: '✉️'};
  var GST = null;
  function statutGoogle() { if (!GS) return Promise.resolve(null); return GS.statut().then(function (s) { GST = s; return s; }, function () { return null; }); }
  setTimeout(statutGoogle, 3000);

  /* ================== Petite fenêtre (QR code, liens) ================== */
  function pop(titre, html) {
    fermerPop();
    var z = document.createElement('div'); z.className = 'v114-pop'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', titre);
    z.innerHTML = '<div class="v114-pop-c"><div class="v114-pop-t"><b>' + esc(titre) + '</b><button class="btn petit" data-act="v114-fermer" aria-label="Fermer">✕</button></div>' + html + '</div>';
    z.addEventListener('click', function (e) {
      if (e.target === z) { fermerPop(); return; }
      var el = e.target.closest('[data-act]'), f = el && U.actions[el.dataset.act];
      if (f) { e.preventDefault(); try { f(el, e); } catch (x) { O.toast(x.message, 'bad'); } }
    });
    z.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermerPop(); });
    document.body.appendChild(z);
  }
  function fermerPop() { var z = document.querySelector('.v114-pop'); if (z) z.remove(); }
  V.pop = pop;
  /* SMS ou appel : sur l'ordinateur (Lien avec Windows) ou en scannant le QR code avec le téléphone */
  function popTelephone(titre, lien, aide) {
    var code = qr(lien);
    pop(titre, (code ? '<div class="v114-qr">' + code + '</div><p class="compte">Scannez avec l’appareil photo du téléphone : ' + aide + '</p>' : '<p class="erreur">Trop long pour un QR code : raccourcissez le message ou choisissez moins de personnes.</p>') +
      '<div class="btns"><button class="btn" data-act="v114-ouvrir-lien" data-u="' + esc(lien) + '">Ouvrir sur cet ordinateur</button></div><p class="compte">Sur l’ordinateur, cela marche avec « Lien avec Windows » relié au téléphone' + (RC().telephone === 'iphone' ? ' (avec un iPhone : appels seulement, les SMS groupés passent par le QR code).' : '.') + '</p>');
  }

  /* ================== Fiche adhérent ================== */
  V.champsContact = function (a, champ, options) {
    a = a || {}; var m = C.moyensContact(Object.assign({tel: '06 00 00 00 00', mail: 'x@x.fr'}, a, {contactRefus: false}));
    return '<fieldset><legend>Genre et contact</legend><div class="ligne2">' + champ({k: 'genre', label: 'Genre (pour les statistiques)', type: 'select', options: '<option value="">Non précisé</option>' + options(C.GENRES, a.genre || '')}) +
      champ({k: 'contactPrefere', label: 'Moyen préféré', type: 'select', options: '<option value="">Automatique</option>' + options(C.MOYENS, a.contactPrefere || '')}) + '</div>' +
      '<div class="v114-coches">' + Object.keys(C.MOYENS).map(function (k) { return champ({k: 'contact' + k.charAt(0).toUpperCase() + k.slice(1), label: ICO[k] + ' ' + C.MOYENS[k], type: 'coche', val: a.id ? m[k] : true}); }).join('') + '</div>' +
      champ({k: 'contactRefus', label: 'Ne veut pas recevoir de messages de l’association', type: 'coche', val: !!a.contactRefus}) + '</fieldset>';
  };
  var V15 = window.CarnetV15;
  if (V15 && V15.sectionAdherent && !V15.sectionAdherent.__v114) {
    var secBase = V15.sectionAdherent;
    V15.sectionAdherent = function (a) {
      var m = C.moyensContact(a), j = C.journalContact(D(), a.id).slice(0, 8);
      var h = '<div class="section-titre">Contacter</div><div class="v114-fiche">' + Object.keys(C.MOYENS).map(function (k) {
        return '<button class="btn petit' + (m.prefere === k ? ' prim' : '') + '" data-act="v114-un" data-id="' + a.id + '" data-m="' + k + '"' + (m[k] ? '' : ' disabled title="Non coché ou coordonnée manquante"') + '>' + ICO[k] + ' ' + C.MOYENS[k] + (m.prefere === k ? ' ★' : '') + '</button>';
      }).join('') + '<select id="v114-modele-un" aria-label="Message">' + C.MODELES_CONTACT.map(function (x) { return '<option value="' + x.id + '">' + esc(x.titre) + '</option>'; }).join('') + '</select></div>' +
        (m.refus ? '<p class="erreur">Ne veut pas recevoir de messages de l’association.</p>' : '') + (m.problemes.length ? '<p class="compte">⚠️ ' + esc(m.problemes.join(', ')) + '</p>' : '') +
        (j.length ? '<details class="v114-journal"><summary>Derniers contacts (' + C.journalContact(D(), a.id).length + ')</summary><ul class="liste-simple">' + j.map(function (k) { return '<li><span>' + ICO[k.moyen] + ' ' + esc(k.objet || C.MOYENS[k.moyen]) + '</span><small class="compte">' + dfr(k.date) + '</small></li>'; }).join('') + '</ul></details>' : '');
      return h + secBase.apply(this, arguments);
    };
    V15.sectionAdherent.__v114 = true;
  }
  function contacterUn(id, moyen, modeleId) {
    var d = D(), a = C.parId(d.adherents, id); if (!a) return;
    var mod = C.MODELES_CONTACT.filter(function (x) { return x.id === modeleId; })[0] || C.MODELES_CONTACT[C.MODELES_CONTACT.length - 1];
    var texte = C.remplirTrous(d, mod.texte, a, {}), sujet = C.remplirTrous(d, mod.sujet, a, {}), calme = C.momentCalme(d, new Date());
    if (calme && moyen !== 'mail') O.toast(calme, 'info');
    if (moyen === 'whatsapp') ouvrirWA(a.tel, texte);
    else if (moyen === 'mail') ouvrirUrl('mailto:' + encodeURIComponent(String(a.mail).trim()) + '?subject=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(texte));
    else if (moyen === 'sms') popTelephone('SMS à ' + C.nomComplet(a), C.lienSms(a.tel, texte, RC().telephone), 'le SMS s’ouvre avec le message écrit.');
    else if (moyen === 'appel') popTelephone('Appeler ' + C.nomComplet(a) + ' — ' + a.tel, C.lienAppel(a.tel), 'l’appel se prépare, il reste à appuyer sur Appeler.');
    O.modifier(function (dd) { C.noterContact(dd, [id], moyen, mod.titre); if (C.nouvelleCampagne) C.nouvelleCampagne(dd, {moyen: moyen, ids: [id], objet: mod.titre, modele: mod.id, texte: texte, groupe: 'Depuis la fiche'}); });
  }

  /* ================== Rubrique « Contacter » ================== */
  var CV = {type: 'tous', gid: '', ids: [], moyen: 'prefere', modele: 'libre', sujet: '', texte: '', piece: '', pieceOpts: {}, wa: {liste: [], rang: 0}, sondage: '', appel: '', excel: {type: 'places', opts: {semaines: 2}}, saisie: false};
  V.etat = CV;
  function ongletsListe() { return [['groupe', 'Envoi groupé'], ['sondages', 'Sondages'], ['appels', 'Listes d’appels'], ['excel', 'Fichiers Excel'], ['carnet', 'Carnet d’adresses']].concat(window.CarnetV115 ? [['suivi', 'Suivi des envois']] : []).concat([['google', 'Compte Google']]); }
  function vue() { var s = O.sous('contacter', 'groupe'); return O.onglets('contacter', ongletsListe()) + ({groupe: ongletGroupe, sondages: ongletSondages, appels: ongletAppels, excel: ongletExcel, carnet: ongletCarnet, google: ongletGoogle, suivi: function () { return window.CarnetV115 ? CarnetV115.ongletSuivi() : ''; }}[s] || ongletGroupe)(); }
  function modele(id) { return C.MODELES_CONTACT.filter(function (x) { return x.id === id; })[0] || C.MODELES_CONTACT[C.MODELES_CONTACT.length - 1]; }
  if (!CV.texte) { CV.sujet = modele('libre').sujet; CV.texte = modele('libre').texte; }
  function seancesAVenir(jours) { var d = D(), auj = O.auj(); C.genererSeances(d, auj, C.ajouterJours(auj, jours)); return d.seances.filter(function (s) { return s.date >= auj && s.date <= C.ajouterJours(auj, jours); }).sort(function (a, b) { return (a.date + C.heureSeance(d, a)) < (b.date + C.heureSeance(d, b)) ? -1 : 1; }); }
  function libSeance(s) { var d = D(), c = C.parId(d.cours, s.coursId) || {}; return C.jourCourt(s.date) + ' ' + C.heureCourte(C.heureSeance(d, s)) + ' – ' + (c.nom || '') + (s.annulee ? ' (annulé)' : ''); }
  function choixQui(prefixe) {
    var d = D(), t = CV.type, h = '<div class="form v114-ligne"><div class="champ"><label for="' + prefixe + '-type">Qui ?</label><select id="' + prefixe + '-type" data-v114-cv="type">' + Object.keys(C.GROUPES_CONTACT).map(function (k) { return '<option value="' + k + '"' + (k === t ? ' selected' : '') + '>' + esc(C.GROUPES_CONTACT[k]) + '</option>'; }).join('') + '</select></div>';
    var sous = t === 'seance' || t === 'attente' ? seancesAVenir(21).map(function (s) { return [s.id, libSeance(s)]; }) : t === 'cours' ? d.cours.filter(function (c) { return c.actif !== false; }).map(function (c) { return [c.id, c.nom + ' ' + ['', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'][+c.jour] + ' ' + C.heureCourte(c.debut || '')]; }) : t === 'stage' ? d.stages.map(function (s) { return [s.id, s.titre + ' (' + dfr(s.debut) + ')']; }) : t === 'lieu' ? d.lieux.map(function (l) { return [l.id, l.nom]; }) : null;
    if (sous) { if (!CV.gid || !sous.some(function (x) { return x[0] === CV.gid; })) CV.gid = sous[0] ? sous[0][0] : ''; h += '<div class="champ"><label for="' + prefixe + '-gid">Lequel ?</label><select id="' + prefixe + '-gid" data-v114-cv="gid">' + sous.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === CV.gid ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></div>'; }
    h += '</div>';
    if (t === 'choix') {
      var gens = d.adherents.filter(function (a) { return a.statut !== 'ancien'; }).sort(function (x, y) { return C.nomComplet(x).localeCompare(C.nomComplet(y), 'fr'); });
      h += '<div class="btns"><button class="lien-btn" data-act="v114-tous">Tout cocher</button><button class="lien-btn" data-act="v114-aucun">Tout décocher</button></div><div class="v113-gens">' + gens.map(function (a) { return '<label class="coche"><input type="checkbox" data-v114-p="' + a.id + '"' + (CV.ids.indexOf(a.id) >= 0 ? ' checked' : '') + '> ' + esc(C.nomComplet(a)) + '</label>'; }).join('') + '</div>';
    }
    return h;
  }
  function idsQui() { return C.personnesGroupe(D(), {type: CV.type, id: CV.gid, ids: CV.ids}, O.auj()); }
  function aDesTrous(t) { return /\{(prénom|prenom|nom)\}/i.test(t); }

  function ongletGroupe() {
    var d = D(), ids = idsQui(), moy = CV.moyen;
    var h = '<div class="carte"><h3>1. À qui ?</h3>' + choixQui('v114') + '<p class="compte">' + ids.length + ' personne(s).</p></div>';
    h += '<div class="carte"><h3>2. Par quel moyen ?</h3><div class="v114-moyens">' + [['prefere', '★ Le moyen préféré de chacun']].concat(Object.keys(C.MOYENS).map(function (k) { return [k, ICO[k] + ' ' + C.MOYENS[k]]; })).map(function (x) {
      return '<label class="v114-moyen' + (moy === x[0] ? ' actif' : '') + '"><input type="radio" name="v114-moyen" value="' + x[0] + '"' + (moy === x[0] ? ' checked' : '') + ' data-v114-cv="moyen"> ' + esc(x[1]) + '</label>';
    }).join('') + '</div></div>';
    h += '<div class="carte"><h3>3. Le message</h3><div class="form"><div class="champ"><label for="v114-modele">Modèle</label><select id="v114-modele" data-v114-cv="modele">' + C.MODELES_CONTACT.map(function (x) { return '<option value="' + x.id + '"' + (x.id === CV.modele ? ' selected' : '') + '>' + esc(x.titre) + '</option>'; }).join('') + '</select></div>' +
      '<div class="champ"><label for="v114-sujet">Objet (mail)</label><input id="v114-sujet" value="' + esc(CV.sujet) + '"></div><div class="champ"><label for="v114-texte">Texte</label><textarea id="v114-texte" rows="8">' + esc(CV.texte) + '</textarea><span class="aide-champ">Trous remplis pour chacun : ' + C.TROUS.map(esc).join(' ') + '</span></div>' +
      '<div class="champ"><label for="v114-piece">Joindre un fichier</label><select id="v114-piece" data-v114-cv="piece"><option value="">Aucun</option>' + (/^(fiche|doc|photo):/.test(CV.piece) ? '<option value="' + esc(CV.piece) + '" selected>' + esc(nomPiece()) + (/^photo:/.test(CV.piece) ? ' (photo, par mail seulement)' : ' (PDF)') + '</option>' : '') + ['places', 'planning'].map(function (k) { return '<option value="' + k + '"' + (CV.piece === k ? ' selected' : '') + '>' + esc(C.TABLEAUX_EXCEL[k]) + '</option>'; }).join('') + '</select><span class="aide-champ">Mail : en pièce jointe. WhatsApp et SMS : un lien vers le fichier (Google Drive). Les listes avec des noms ne s’envoient que par mail.</span></div></div></div>';
    var calme = C.momentCalme(d, new Date());
    if (calme) h += '<p class="v114-calme">🌙 ' + esc(calme) + ' Vous pouvez quand même envoyer.</p>';
    h += '<div class="section-titre">4. Envoyer</div>';
    var moyens = moy === 'prefere' ? ['whatsapp', 'sms', 'mail', 'appel'] : [moy], exclusTous = [];
    var parMoyen = {};
    if (moy === 'prefere') { var r = C.destinataires(d, ids, 'prefere'); r.ok.forEach(function (p) { (parMoyen[p.moyen] = parMoyen[p.moyen] || []).push(p); }); exclusTous = r.exclus; }
    else { var r2 = C.destinataires(d, ids, moy); parMoyen[moy] = r2.ok; exclusTous = r2.exclus; }
    var perso = aDesTrous(CV.texte) || aDesTrous(CV.sujet);
    moyens.forEach(function (k) {
      var l = parMoyen[k] || []; if (!l.length && moy === 'prefere') return;
      h += '<div class="carte v114-bloc"><h3>' + ICO[k] + ' ' + C.MOYENS[k] + ' — ' + l.length + ' personne(s)</h3>';
      if (!l.length) { h += '<p class="compte">Personne ne peut être joint ainsi.</p></div>'; return; }
      if (k === 'mail') {
        var gmail = GS && GST && GST.mail;
        h += gmail ? '<p class="compte">Envoi direct depuis ' + esc(GST.compte) + (perso ? ', un mail par personne (le message contient {prénom})' : ', chacun en copie cachée') + (CV.piece ? ', avec le fichier joint' : '') + '.</p><button class="btn prim" data-act="v114-mail-gmail">Envoyer les ' + l.length + ' mails</button>'
          : '<p class="compte">Votre messagerie s’ouvre avec les adresses en copie cachée' + (perso ? ' (les trous {prénom}… sont retirés : un même message pour tous)' : '') + '.' + (CV.piece ? ' Le fichier est enregistré : joignez-le au mail.' : '') + (GS ? ' Pour un envoi direct avec pièce jointe : onglet « Compte Google ».' : '') + '</p>' +
            C.liensMailGroupe(l.map(function (p) { return p.mail; }), C.remplirTrous(d, CV.sujet, null), C.remplirTrous(d, CV.texte, null)).map(function (x, i, t) { return '<button class="btn' + (i ? '' : ' prim') + '" data-act="v114-mailto" data-u="' + esc(x.lien) + '" data-n="' + x.nombre + '">Ouvrir la messagerie' + (t.length > 1 ? ' (' + (i + 1) + '/' + t.length + ', ' + x.nombre + ' adresses)' : '') + '</button>'; }).join(' ');
      } else if (k === 'whatsapp') {
        var w = CV.wa;
        h += '<div class="btns"><button class="btn" data-act="v114-wa-groupe">Au groupe WhatsApp (un message pour tous)</button></div>';
        if (w.liste.length) { var x = w.liste[w.rang]; h += x ? '<p>Personne ' + (w.rang + 1) + ' sur ' + w.liste.length + ' : <b>' + esc(nomAdh(x)) + '</b></p><div class="btns"><button class="btn prim" data-act="v114-wa-suivant">Ouvrir WhatsApp pour ' + esc(nomAdh(x)) + '</button><button class="btn" data-act="v114-wa-arreter">Arrêter</button></div>' : '<p>✓ Les ' + w.liste.length + ' messages ont été ouverts.</p><button class="btn" data-act="v114-wa-arreter">Terminé</button>'; }
        else h += '<button class="btn prim" data-act="v114-wa-un-par-un" data-m="' + k + '">Un par un, message personnalisé (' + l.length + ')</button>';
      } else if (k === 'sms') {
        h += '<p class="compte">' + (perso ? 'Un SMS groupé ne peut pas être personnalisé : les trous {prénom}… sont retirés. ' : '') + 'Le QR code ouvre un SMS à tous, sur le téléphone.</p><div class="btns"><button class="btn prim" data-act="v114-sms-groupe">SMS groupé (QR code)</button><button class="btn" data-act="v114-sms-un-par-un">Un par un, personnalisé</button><button class="btn" data-act="v114-copier-num">Copier les numéros</button></div>';
      } else if (k === 'appel') {
        h += '<button class="btn prim" data-act="v114-liste-appels">Préparer la liste d’appels (' + l.length + ')</button>';
      }
      h += '</div>';
    });
    if (exclusTous.length) h += '<details class="carte"><summary>' + exclusTous.length + ' personne(s) ne peuvent pas être jointes ainsi</summary><ul class="liste-simple">' + exclusTous.map(function (x) { return '<li><span>' + esc(x.nom) + '</span><small class="compte">' + esc(x.raison) + '</small></li>'; }).join('') + '</ul></details>';
    return h;
  }
  /* Fichier Excel (application) ou CSV (page) */
  function fichier(tab) {
    var nom = String(tab.fichier).replace(/[\\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 100);
    if (window.XLSX) {
      var wb = XLSX.utils.book_new();
      tab.feuilles.forEach(function (f) {
        var ws = XLSX.utils.aoa_to_sheet(f.lignes), larg = [];
        f.lignes.forEach(function (l) { l.forEach(function (v, i) { larg[i] = Math.min(60, Math.max(larg[i] || 8, String(v == null ? '' : v).length + 2)); }); });
        ws['!cols'] = larg.map(function (w) { return {wch: w}; });
        XLSX.utils.book_append_sheet(wb, ws, f.nom.replace(/[\[\]*?\/\\:]/g, ' '));
      });
      var b64 = XLSX.write(wb, {bookType: 'xlsx', type: 'base64'});
      var bin = atob(b64), oct = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) oct[i] = bin.charCodeAt(i);
      return {nom: nom + '.xlsx', base64: b64, blob: new Blob([oct], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), excel: true};
    }
    var csv = '﻿' + tab.feuilles[0].lignes.map(function (l) { return l.map(function (v) { var s = String(v == null ? '' : v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';'); }).join('\r\n');
    var b = btoa(unescape(encodeURIComponent(csv)));
    return {nom: nom + '.csv', base64: b, blob: new Blob([csv], {type: 'text/csv;charset=utf-8'}), excel: false};
  }
  V.fichier = fichier;
  V.telecharger = telecharger; V.D = D;
  function telecharger(f) { if (S && S.exports) S.exports.telecharger(f.nom, f.blob, f.blob.type); }
  function pieceGroupe() { if (!CV.piece) return null; if (/^photo:/.test(CV.piece)) return window.CarnetV123 ? CarnetV123.piece(CV.piece) : null; if (/^(fiche|doc):/.test(CV.piece)) { var pf = window.CarnetV121 ? CarnetV121.piece(CV.piece) : null; if (!pf) O.toast('Fiche à préparer de nouveau : ouvrez-la et touchez « Envoyer »', 'warn'); return pf; } try { return fichier(C.tableauExcel(D(), CV.piece, {semaines: 2}, O.auj())); } catch (e) { O.toast(e.message, 'bad'); return null; } }
  /* Lien Drive du fichier (WhatsApp, SMS) — jamais pour des listes avec des noms */
  function lienPiece() {
    var f = pieceGroupe(); if (!f) return Promise.resolve('');
    if (C.EXCEL_PERSONNEL[CV.piece] || /^photo:/.test(CV.piece)) { O.toast(/^photo:/.test(CV.piece) ? 'Une photo de personne ne se partage que par mail (jamais par un lien public)' : 'Ce fichier contient des noms : il ne se partage que par mail', 'bad'); return Promise.resolve(''); }
    if (!(GS && GST && GST.drive)) { telecharger(f); O.toast('Fichier enregistré : glissez-le dans WhatsApp (ou reliez Google Drive pour envoyer un lien)', 'info'); return Promise.resolve(''); }
    return GS.deposer({nom: f.nom, base64: f.base64}).then(function (r) { if (r.ok) return r.lien; O.toast(r.erreur, 'bad'); return ''; });
  }
  function nomPiece() { if (/^photo:/.test(CV.piece)) { var ph = window.CarnetV123 && CarnetV123.piece(CV.piece); return ph ? ph.titre : 'Photo'; } return /^(fiche|doc):/.test(CV.piece) && window.CarnetV121 ? CarnetV121.nomPiece(CV.piece) : C.TABLEAUX_EXCEL[CV.piece] || 'Fichier'; }
  V.nomPiece = nomPiece;
  function avecLien(t, lien) { return lien ? t + '\n\n📎 ' + nomPiece() + ' : ' + lien : t; }
  function lireMessage() { var s = document.getElementById('v114-sujet'), t = document.getElementById('v114-texte'); if (s) CV.sujet = s.value; if (t) CV.texte = t.value; }
  function objetEnvoi() { return (CV.sujet && C.remplirTrous(D(), CV.sujet, null)) || String(CV.texte).split('\n').filter(Boolean)[1] || 'Message'; }
  /* Chaque envoi devient une campagne (1.15) : réponses et effets suivis ensuite */
  function campagne(d, ids, moyen, extra) {
    if (!C.nouvelleCampagne || !ids.length) return null;
    var c = C.nouvelleCampagne(d, Object.assign({moyen: moyen, ids: ids, objet: objetEnvoi(), modele: CV.modele, texte: CV.texte, groupe: C.GROUPES_CONTACT[CV.type] || '', cible: CV.type === 'stage' ? {type: 'stage', id: CV.gid} : null, perso: aDesTrous(CV.texte)}, extra || {}));
    if (extra && extra.fils) c.threads = extra.fils.slice();
    return c;
  }
  V.campagne = campagne;
  function noter(ids, moyen, extra) { var objet = objetEnvoi(); O.modifier(function (d) { C.noterContact(d, ids, moyen, objet); campagne(d, ids, moyen, extra); }); }
  function listeMoyen(m) { var d = D(), ids = idsQui(); var r = C.destinataires(d, ids, CV.moyen === 'prefere' ? 'prefere' : m); return r.ok.filter(function (p) { return p.moyen === m; }); }

  /* ================== Sondages ================== */
  function ongletSondages() {
    var d = D(), l = d.sondages || [], x = C.parId(l, CV.sondage) || l[0];
    var h = '<div class="grille g2"><div class="carte"><h3>Nouveau sondage « qui sera là ? »</h3><div class="champ"><label for="v114-so-s">Pour quelle séance ?</label><select id="v114-so-s"><option value="">— question libre —</option>' + seancesAVenir(14).filter(function (s) { return !s.annulee; }).map(function (s) { return '<option value="' + s.id + '">' + esc(libSeance(s)) + '</option>'; }).join('') +
      '<optgroup label="Stages">' + d.stages.filter(function (s) { return (s.debut || '') >= O.auj(); }).map(function (s) { return '<option value="stage:' + s.id + '">' + esc(s.titre) + '</option>'; }).join('') + '</optgroup></select></div>' +
      '<div class="champ"><label for="v114-so-q">Question (facultatif)</label><input id="v114-so-q" placeholder="Remplie toute seule pour une séance"></div><button class="btn prim" data-act="v114-so-creer">Créer le sondage</button>' +
      '<p class="compte">WhatsApp ne laisse aucun logiciel créer un vrai sondage : le texte est prêt à coller dans « Sondage » (trombone › Sondage), ou à envoyer en version « répondez 1, 2 ou 3 ».</p></div>';
    h += '<div class="carte"><h3>Sondages (' + l.length + ')</h3>' + (l.length ? '<ul class="liste-simple">' + l.slice(0, 20).map(function (s) { var b = C.bilanSondage(d, s); return '<li><button class="lien-btn' + (x && s.id === x.id ? ' gras' : '') + '" data-act="v114-so-voir" data-id="' + s.id + '">' + esc(s.question) + '</button><small class="compte">' + b.reponses + ' réponse(s)' + (s.clos ? ' · clos' : '') + '</small></li>'; }).join('') + '</ul>' : '<p class="compte">Aucun sondage.</p>') + '</div></div>';
    if (!x) return h;
    CV.sondage = x.id;
    var b = C.bilanSondage(d, x), wa = C.texteSondageWhatsApp(x), num = C.texteSondageNumeros(d, x), sc = x.seanceId ? C.parId(d.seances, x.seanceId) : null;
    h += '<div class="section-titre">' + esc(x.question) + '</div><div class="grille g2"><div class="carte"><h3>Dans WhatsApp (vrai sondage)</h3><ol class="v114-etapes"><li>Ouvrez le groupe, touchez le trombone › <b>Sondage</b>.</li><li>Collez la question, puis chaque choix :</li></ol>' +
      '<div class="v114-copie"><span>' + esc(wa.question) + '</span><button class="btn petit" data-act="v114-copier" data-t="' + esc(wa.question) + '">Copier</button></div>' + wa.choix.map(function (c) { return '<div class="v114-copie"><span>' + esc(c) + '</span><button class="btn petit" data-act="v114-copier" data-t="' + esc(c) + '">Copier</button></div>'; }).join('') +
      '<button class="btn" data-act="v114-so-wa">Ouvrir WhatsApp</button></div>' +
      '<div class="carte"><h3>Version « répondez 1, 2 ou 3 »</h3><textarea id="v114-so-num" rows="8">' + esc(num) + '</textarea><div class="btns"><button class="btn prim" data-act="v114-so-wa-num">WhatsApp</button><button class="btn" data-act="v114-so-sms">SMS (QR code)</button><button class="btn" data-act="v114-copier" data-t="' + esc(num) + '">Copier</button></div>' +
      '<p class="compte">Destinataires du SMS : ' + (sc ? 'les habitués de ce cours' : 'les adhérents actifs') + '. Ils sont notés « interrogés » pour suivre qui n’a pas répondu.</p></div></div>';
    var interroges = x.envoyes.length ? x.envoyes : [];
    var gens = {}; interroges.concat(Object.keys(x.reponses)).forEach(function (id) { gens[id] = 1; });
    if (sc) (sc.reserves || []).concat(sc.attente || []).forEach(function (id) { gens[id] = 1; });
    var liste = Object.keys(gens).filter(function (id) { return C.parId(d.adherents, id); }).sort(function (a, c) { return nomAdh(a).localeCompare(nomAdh(c), 'fr'); });
    h += '<div class="carte"><h3>Réponses : ' + b.reponses + (b.envoyes ? ' sur ' + b.envoyes + ' interrogé(s)' + (b.tauxReponse !== null ? ' (' + b.tauxReponse + ' %)' : '') : '') + '</h3>' + O.barres(x.choix.map(function (c, i) { return {l: c, v: b.parChoix[i]}; })) +
      (sc ? '<p class="compte">« ' + esc(x.choix[0]) + ' » réserve la place, « ' + esc(x.choix[1]) + ' » la libère (la liste d’attente avance).</p>' : '') +
      '<table class="tableau v114-pointage"><thead><tr><th>Personne</th>' + x.choix.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + liste.map(function (id) {
        return '<tr><td>' + esc(nomAdh(id)) + '</td>' + x.choix.map(function (c, i) { return '<td><button class="btn petit' + (x.reponses[id] === i ? ' prim' : '') + '" data-act="v114-so-rep" data-id="' + id + '" data-i="' + i + '" aria-label="' + esc(nomAdh(id) + ' : ' + c) + '">' + (x.reponses[id] === i ? '●' : '○') + '</button></td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>' +
      '<div class="champ"><label for="v114-so-ajout">Ajouter une personne</label><select id="v114-so-ajout"><option value="">—</option>' + d.adherents.filter(function (a) { return a.statut !== 'ancien' && !gens[a.id]; }).map(function (a) { return '<option value="' + a.id + '">' + esc(C.nomComplet(a)) + '</option>'; }).join('') + '</select></div>' +
      '<details><summary>Coller les réponses reçues</summary><p class="compte">Une ligne par personne : « Claire Fictive : 1 », « Marc oui », « Léa non ». Les lignes copiées d’un groupe WhatsApp marchent aussi.</p><textarea id="v114-so-coller" rows="5"></textarea><button class="btn" data-act="v114-so-lire">Lire ces réponses</button></details>' +
      '<div class="btns"><button class="btn" data-act="v114-so-excel">Excel des réponses</button>' + (b.sansReponse.length ? '<button class="btn" data-act="v114-so-relancer">Relancer les ' + b.sansReponse.length + ' sans réponse</button>' : '') + '<button class="btn dang" data-act="v114-so-suppr">Supprimer ce sondage</button></div></div>';
    return h;
  }

  /* ================== Listes d'appels ================== */
  function ongletAppels() {
    var d = D(), l = d.appels || [], x = C.parId(l, CV.appel) || l[0];
    var h = '<div class="carte"><h3>Nouvelle liste d’appels</h3><div class="btns"><button class="btn" data-act="v114-ap-vite" data-t="inactifs">Les inactifs (30 jours)</button><button class="btn" data-act="v114-ap-vite" data-t="essais">Les personnes à l’essai</button><button class="btn" data-act="sous" data-v="contacter" data-s="groupe">Choisir dans « Envoi groupé » (moyen : Appel)</button></div></div>';
    if (!x) return h + '<div class="carte vide"><p>Aucune liste d’appels.</p></div>';
    CV.appel = x.id;
    var b = C.bilanAppels(x);
    h += '<div class="carte"><div class="v114-ligne"><select id="v114-ap-liste" aria-label="Liste">' + l.map(function (z) { return '<option value="' + z.id + '"' + (z.id === x.id ? ' selected' : '') + '>' + esc(z.titre) + ' (' + dfr(z.cree) + ')</option>'; }).join('') + '</select><span class="compte">' + b.restants + ' à appeler ou rappeler sur ' + b.total + '</span></div>' +
      '<table class="tableau"><thead><tr><th>Personne</th><th>Numéro</th><th>Résultat</th><th>Note</th></tr></thead><tbody>' + x.lignes.map(function (z) {
        var a = C.parId(d.adherents, z.adherentId) || {};
        return '<tr class="' + (z.etat === 'afaire' || z.etat === 'rappeler' ? '' : 'v114-fait') + '"><td>' + esc(C.nomComplet(a)) + '</td><td><button class="lien-btn" data-act="v114-ap-tel" data-id="' + z.adherentId + '">📞 ' + esc(a.tel || '') + '</button></td>' +
          '<td><select data-v114-ap="' + z.adherentId + '" aria-label="Résultat">' + Object.keys(C.ETATS_APPEL).map(function (k) { return '<option value="' + k + '"' + (z.etat === k ? ' selected' : '') + '>' + C.ETATS_APPEL[k] + '</option>'; }).join('') + '</select></td><td><input data-v114-apn="' + z.adherentId + '" value="' + esc(z.note) + '" aria-label="Note"></td></tr>';
      }).join('') + '</tbody></table><p class="compte">Le numéro s’ouvre sur l’ordinateur (Lien avec Windows) ou en QR code à scanner. Chaque résultat est noté dans le journal de la personne.</p></div>';
    return h;
  }

  /* ================== Fichiers Excel ================== */
  function ongletExcel() {
    var d = D(), e = CV.excel, t = e.type, o = e.opts;
    var h = '<div class="carte"><h3>Fichier Excel tout prêt</h3><div class="form v114-ligne"><div class="champ"><label for="v114-x-type">Contenu</label><select id="v114-x-type">' + Object.keys(C.TABLEAUX_EXCEL).map(function (k) { return '<option value="' + k + '"' + (k === t ? ' selected' : '') + '>' + esc(C.TABLEAUX_EXCEL[k]) + '</option>'; }).join('') + '</select></div>';
    if (t === 'places') h += '<div class="champ"><label for="v114-x-o">Semaines</label><select id="v114-x-o" data-o="semaines">' + [1, 2, 3, 4, 6, 8].map(function (n) { return '<option' + (+o.semaines === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div>';
    if (t === 'planning') { var m = []; for (var i = -1; i < 4; i++) { var mm = C.ajouterJours(O.auj().slice(0, 8) + '15', i * 30).slice(0, 7); if (m.indexOf(mm) < 0) m.push(mm); } h += '<div class="champ"><label for="v114-x-o">Mois</label><select id="v114-x-o" data-o="mois">' + m.map(function (x) { return '<option' + ((o.mois || O.auj().slice(0, 7)) === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>'; }
    if (t === 'seance') h += '<div class="champ"><label for="v114-x-o">Séance</label><select id="v114-x-o" data-o="seanceId"><option value="">—</option>' + d.seances.filter(function (s) { return s.date >= C.ajouterJours(O.auj(), -30) && s.date <= C.ajouterJours(O.auj(), 21); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).map(function (s) { return '<option value="' + s.id + '"' + (o.seanceId === s.id ? ' selected' : '') + '>' + esc(libSeance(s)) + '</option>'; }).join('') + '</select></div>';
    if (t === 'stage') h += '<div class="champ"><label for="v114-x-o">Stage</label><select id="v114-x-o" data-o="stageId"><option value="">—</option>' + d.stages.map(function (s) { return '<option value="' + s.id + '"' + (o.stageId === s.id ? ' selected' : '') + '>' + esc(s.titre) + '</option>'; }).join('') + '</select></div>';
    if (t === 'releve') h += '<div class="champ"><label for="v114-x-o">Adhérent</label><select id="v114-x-o" data-o="adherentId"><option value="">—</option>' + d.adherents.slice().sort(function (a, b) { return C.nomComplet(a).localeCompare(C.nomComplet(b), 'fr'); }).map(function (a) { return '<option value="' + a.id + '"' + (o.adherentId === a.id ? ' selected' : '') + '>' + esc(C.nomComplet(a)) + '</option>'; }).join('') + '</select></div>';
    if (t === 'sondage') h += '<div class="champ"><label for="v114-x-o">Sondage</label><select id="v114-x-o" data-o="sondageId"><option value="">—</option>' + (d.sondages || []).map(function (s) { return '<option value="' + s.id + '"' + (o.sondageId === s.id ? ' selected' : '') + '>' + esc(s.question) + '</option>'; }).join('') + '</select></div>';
    h += '</div>';
    var tab = null, err = ''; try { tab = C.tableauExcel(d, t, o, O.auj()); } catch (x) { err = x.message; }
    if (err) return h + '<p class="compte">' + esc(err) + '</p></div>';
    var f0 = tab.feuilles[0];
    h += '<div class="v114-apercu"><table class="tableau"><thead><tr>' + f0.lignes[0].map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + f0.lignes.slice(1, 9).map(function (l) { return '<tr>' + l.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' + (f0.lignes.length > 9 ? '<p class="compte">… ' + (f0.lignes.length - 9) + ' ligne(s) de plus' + (tab.feuilles.length > 1 ? ', et ' + (tab.feuilles.length - 1) + ' autre(s) feuille(s)' : '') + '</p>' : '') + '</div>' +
      '<div class="btns"><button class="btn prim" data-act="v114-x-tele">Télécharger ' + (window.XLSX ? '(Excel)' : '(CSV, s’ouvre dans Excel)') + '</button><button class="btn" data-act="v114-x-mail">Envoyer par mail</button>' + (C.EXCEL_PERSONNEL[t] ? '' : '<button class="btn" data-act="v114-x-lien">Partager un lien (WhatsApp, SMS)</button>') + '</div>' +
      (C.EXCEL_PERSONNEL[t] ? '<p class="compte">🔒 Ce fichier contient des noms et des coordonnées : il s’envoie seulement par mail, jamais par un lien public.</p>' : '') + '</div>';
    return h;
  }

  /* ================== Carnet d'adresses ================== */
  function ongletCarnet() {
    var d = D(), act = d.adherents.filter(function (a) { return a.statut !== 'ancien'; }), m = act.map(function (a) { return {a: a, m: C.moyensContact(a)}; });
    var pb = m.filter(function (x) { return x.m.problemes.length; }), refus = m.filter(function (x) { return x.m.refus; });
    var h = '<div class="grille g2"><div class="carte"><h3>Mettre les élèves dans le téléphone</h3><p>Un fichier « carnet d’adresses » (vCard) avec les ' + act.length + ' adhérents actifs : ouvrez-le sur le téléphone pour tous les ajouter d’un coup, puis créez le groupe WhatsApp ou une <b>liste de diffusion</b> (chacun reçoit le message en privé).</p>' +
      '<div class="btns"><button class="btn prim" data-act="v114-vcard">Télécharger le carnet d’adresses</button>' + (GS && GST && GST.mail ? '<button class="btn" data-act="v114-vcard-mail">Me l’envoyer par mail</button>' : '') + '</div></div>' +
      '<div class="carte"><h3>Réglages</h3><div class="champ"><label for="v114-tel">Téléphone de Sarah</label><select id="v114-tel" data-r="contact.telephone">' + Object.keys(C.CHOIX_REGLAGES['contact.telephone']).map(function (k) { return '<option value="' + k + '"' + (RC().telephone === k ? ' selected' : '') + '>' + C.CHOIX_REGLAGES['contact.telephone'][k] + '</option>'; }).join('') + '</select><span class="aide-champ">Pour préparer les SMS groupés dans le bon format.</span></div>' +
      '<div class="ligne2"><div class="champ"><label for="v114-c1">Tranquillité à partir de</label><input id="v114-c1" type="time" data-r="contact.calmeDebut" value="' + esc(RC().calmeDebut) + '"></div><div class="champ"><label for="v114-c2">jusqu’à</label><input id="v114-c2" type="time" data-r="contact.calmeFin" value="' + esc(RC().calmeFin) + '"></div></div>' +
      '<label class="coche"><input type="checkbox" data-r="contact.calmeDimanche"' + (RC().calmeDimanche ? ' checked' : '') + '> Pas de messages le dimanche (simple rappel, jamais bloquant)</label>' +
      '<div class="champ"><label for="v114-sign">Signature des messages</label><input id="v114-sign" data-r="contact.signature" value="' + esc(RC().signature) + '" placeholder="Sarah"></div></div></div>';
    var cpt = {}; Object.keys(C.MOYENS).forEach(function (k) { cpt[k] = m.filter(function (x) { return x.m[k]; }).length; });
    h += '<div class="carte"><h3>Qui est joignable ?</h3>' + O.barres(Object.keys(C.MOYENS).map(function (k) { return {l: ICO[k] + ' ' + C.MOYENS[k], v: cpt[k]}; })) + '</div>';
    if (pb.length) h += '<div class="carte"><h3>⚠️ Coordonnées à vérifier (' + pb.length + ')</h3><ul class="liste-simple">' + pb.map(function (x) { return '<li><button class="lien-btn" data-act="adherent" data-id="' + x.a.id + '">' + esc(C.nomComplet(x.a)) + '</button><small class="compte">' + esc(x.m.problemes.join(', ')) + '</small></li>'; }).join('') + '</ul></div>';
    if (refus.length) h += '<div class="carte"><h3>Ne veulent pas de messages (' + refus.length + ')</h3><p class="compte">' + refus.map(function (x) { return esc(C.nomComplet(x.a)); }).join(', ') + '</p></div>';
    return h;
  }

  /* ================== Compte Google (mail, Drive) ================== */
  function ongletGoogle() {
    var s = GST;
    if (!GS) return '<div class="carte"><p>L’envoi direct des mails (Gmail) et le partage de fichiers (Google Drive) se font dans l’application de bureau. Ici, les mails s’ouvrent dans votre messagerie et les fichiers s’enregistrent pour être joints à la main.</p></div>';
    if (!s) { statutGoogle().then(function () { if (U.etat.vue === 'contacter') U.rendre(); }); return '<div class="carte"><p class="compte">Chargement…</p></div>'; }
    var h = '<div class="carte"><h3>Compte Google</h3><p class="compte">Le même compte sert à la feuille d’inscriptions, à l’envoi des mails et au partage des fichiers. Rien n’est envoyé sans que vous touchiez « Envoyer ».</p>';
    if (!s.configure) h += '<p>Les identifiants Google ne sont pas encore enregistrés : rubrique « Inscriptions Google Sheet » › Liaison et colonnes (ou demandez à la personne qui vous aide).</p>' + (s.agendaDisponible ? '<button class="btn" data-act="v114-g-agenda">Reprendre ceux de l’agenda Google</button>' : '');
    else {
      h += s.connecte ? '<p>✅ Relié à <b>' + esc(s.compte) + '</b> : feuille ' + (s.ecriture ? 'lecture et écriture' : 'lecture') + ' · mails ' + (s.mail ? '✓' : '✗') + ' · Drive ' + (s.drive ? '✓' : '✗') + '</p>' : '<p>Pas encore relié.</p>';
      h += '<label class="coche"><input type="checkbox" id="v114-g-mail"' + (s.mail || !s.connecte ? ' checked' : '') + '> Envoyer des mails depuis Gmail (avec pièces jointes)</label><label class="coche"><input type="checkbox" id="v114-g-drive"' + (s.drive ? ' checked' : '') + '> Partager des fichiers (Google Drive : un lien à mettre dans WhatsApp ou un SMS)</label>' +
        '<label class="coche"><input type="checkbox" id="v114-g-rep"' + (s.reponses ? ' checked' : '') + '> Repérer les réponses à mes mails (expéditeur et date seulement, jamais le contenu)</label>' +
        '<label class="coche"><input type="checkbox" id="v114-g-ecr"' + (s.ecriture ? ' checked' : '') + '> Écrire les places dans la feuille d’inscriptions</label>' +
        '<div class="btns"><button class="btn prim" data-act="v114-g-relier">' + (s.connecte ? 'Relier de nouveau avec ces droits' : 'Relier mon compte Google') + '</button></div><p class="compte">Le navigateur s’ouvre : acceptez les droits demandés. Gmail ne sert qu’à envoyer (jamais à lire vos mails) ; Drive ne voit que les fichiers déposés par Un chemin vers Soi. Dans la console Google, activez aussi les API Gmail et Google Drive.</p>';
    }
    return h + '</div>';
  }

  U.ajouterVue('contacter', 'Contacter', vue, function (z) {
    if (GS) { var avant = JSON.stringify(GST); statutGoogle().then(function () { if (U.etat.vue === 'contacter' && JSON.stringify(GST) !== avant) U.rendre(); }); }
    z.querySelectorAll('[data-v114-cv]').forEach(function (el) {
      el.onchange = function () {
        lireMessage();
        var k = el.dataset.v114Cv; CV[k] = el.value;
        if (k === 'type') { CV.gid = ''; }
        if (k === 'modele') { var m = modele(el.value); CV.sujet = m.sujet; CV.texte = m.texte; if (CV.type === 'seance' && CV.gid) { /* trous de séance remplis plus tard, pour chacun */ } }
        if (k === 'moyen' || k === 'type' || k === 'gid') CV.wa = {liste: [], rang: 0};
        U.rendre();
      };
    });
    z.querySelectorAll('[data-v114-p]').forEach(function (c) { c.onchange = function () { var i = CV.ids.indexOf(c.dataset.v114P); if (c.checked && i < 0) CV.ids.push(c.dataset.v114P); if (!c.checked && i >= 0) CV.ids.splice(i, 1); }; });
    var ap = z.querySelector('#v114-ap-liste'); if (ap) ap.onchange = function () { CV.appel = ap.value; U.rendre(); };
    z.querySelectorAll('[data-v114-ap]').forEach(function (s) { s.onchange = function () { O.modifier(function (d) { C.majAppel(d, CV.appel, s.dataset.v114Ap, {etat: s.value}); }); }; });
    z.querySelectorAll('[data-v114-apn]').forEach(function (s) { s.onchange = function () { O.modifier(function (d) { C.majAppel(d, CV.appel, s.dataset.v114Apn, {note: s.value}); }); }; });
    var xt = z.querySelector('#v114-x-type'); if (xt) xt.onchange = function () { CV.excel = {type: xt.value, opts: xt.value === 'places' ? {semaines: 2} : {}}; U.rendre(); };
    var xo = z.querySelector('#v114-x-o'); if (xo) xo.onchange = function () { CV.excel.opts[xo.dataset.o] = xo.dataset.o === 'semaines' ? +xo.value : xo.value; U.rendre(); };
    var aj = z.querySelector('#v114-so-ajout'); if (aj) aj.onchange = function () { if (!aj.value) return; var x = C.parId(D().sondages, CV.sondage); O.modifier(function () { if (x.envoyes.indexOf(aj.value) < 0) x.envoyes.push(aj.value); }); };
  });

  /* ================== Analyse et stratégie (Statistiques) ================== */
  var AN = {periode: 'saison', lieuId: '', coursId: '', ia: ''};
  var NIV = {attention: ['À regarder', 'warn'], opportunite: ['Opportunité', 'ok'], info: ['À savoir', 'info']};
  function listeBarres(titre, l, fmt) { return '<div class="carte"><h3>' + esc(titre) + '</h3>' + (l.length ? O.barres(l.map(function (x) { return {l: x.libelle, v: x.n}; }), fmt || function (v) { return v; }) : '<p class="compte">Pas de données.</p>') + '</div>'; }
  function tableau(cols, lignes) { return '<table class="tableau"><thead><tr>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + (lignes.length ? lignes.map(function (l) { return '<tr>' + l.map(function (c) { return '<td>' + (c === null || c === undefined ? '—' : esc(c)) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + cols.length + '" class="compte">Pas de données.</td></tr>') + '</tbody></table>'; }
  V.analyse = function () { return C.analyseStrategie(D(), {periode: AN.periode, lieuId: AN.lieuId, coursId: AN.coursId, auj: O.auj()}); };
  V.vueAnalyse = function () {
    var d = D(), r = V.analyse(), eur = C.euros, F = r.frequentation;
    var h = '<div class="carte v114-filtres"><div class="form v114-ligne"><div class="champ"><label for="v114-an-p">Période</label><select id="v114-an-p" data-an="periode">' + Object.keys(C.PERIODES_STATS).map(function (k) { return '<option value="' + k + '"' + (AN.periode === k ? ' selected' : '') + '>' + C.PERIODES_STATS[k] + '</option>'; }).join('') + '</select></div>' +
      '<div class="champ"><label for="v114-an-l">Lieu</label><select id="v114-an-l" data-an="lieuId"><option value="">Tous</option>' + d.lieux.map(function (l) { return '<option value="' + l.id + '"' + (AN.lieuId === l.id ? ' selected' : '') + '>' + esc(l.nom) + '</option>'; }).join('') + '</select></div>' +
      '<div class="champ"><label for="v114-an-c">Cours</label><select id="v114-an-c" data-an="coursId"><option value="">Tous</option>' + d.cours.map(function (c) { return '<option value="' + c.id + '"' + (AN.coursId === c.id ? ' selected' : '') + '>' + esc(c.nom + ' ' + ['', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'][+c.jour] + ' ' + C.heureCourte(c.debut || '')) + '</option>'; }).join('') + '</select></div></div>' +
      '<p class="compte">Du ' + dfr(r.periode.du === '2000-01-01' ? (d.seances.map(function (s) { return s.date; }).sort()[0] || r.periode.du) : r.periode.du) + ' au ' + dfr(r.periode.au) + '. Tout est calculé sur cet ordinateur ; rien n’est envoyé nulle part.</p>' +
      '<div class="btns"><button class="btn" data-act="v114-an-excel">Tout télécharger en Excel</button>' + (C.optionActive && C.optionActive(d, 'assistant') && S && S.ia ? '<button class="btn" data-act="v114-an-ia">Demander l’avis de l’assistant (chiffres seulement)</button>' : '') + '</div></div>';
    if (AN.ia) h += '<div class="carte v114-ia"><h3>L’avis de l’assistant</h3><div class="v114-ia-t">' + esc(AN.ia).replace(/\n/g, '<br>') + '</div><p class="compte">🤖 Avis de l’IA, à vérifier : il ne connaît que les chiffres ci-dessous.</p></div>';
    h += '<div class="section-titre">Ce que les chiffres suggèrent (' + r.conseils.length + ')</div><div class="v114-conseils">' + (r.conseils.length ? r.conseils.map(function (c) { return '<div class="carte v114-conseil ' + NIV[c.niveau][1] + '">' + O.tag(NIV[c.niveau][0], NIV[c.niveau][1]) + ' <small class="compte">' + esc(C.DOMAINES_CONSEIL[c.domaine]) + '</small><p>' + esc(c.texte) + '</p></div>'; }).join('') : '<p class="compte">Pas assez de données pour en tirer des conseils.</p>') + '</div>';
    h += '<div class="grille g4 v114-kpi">' + [[r.effectifs.pratiquants, 'personnes venues'], [F.presences, 'présences'], [nb(F.moyenneParSeance), 'par séance en moyenne'], [nb(F.parPersonneParSemaine), 'venues par personne et par semaine'], [nb(F.parPersonneParMois), 'venues par personne et par mois'], [r.fidelite.conversion === null ? '—' : r.fidelite.conversion + ' %', 'des essais deviennent adhérents'], [r.fidelite.inactifs.length, 'inactifs depuis 30 jours'], [eur(r.argent.recettes), 'recettes']].map(function (k) { return '<div class="carte chiffre"><span class="val">' + esc(k[0]) + '</span><span class="lib">' + esc(k[1]) + '</span></div>'; }).join('') + '</div>';
    h += '<div class="section-titre">Qui sont-ils ?</div><div class="grille g2">' + listeBarres('Âge' + (r.profil.ageMoyen ? ' (moyenne ' + r.profil.ageMoyen + ' ans)' : ''), r.profil.age) + listeBarres('Genre', r.profil.genre) + listeBarres('D’où viennent-ils ?', r.profil.villes) + listeBarres('Depuis combien de temps ?', r.profil.anciennete) + listeBarres('Niveau', r.profil.niveau) + listeBarres('Comment nous ont-ils connus ?', r.profil.origine) + '</div>';
    h += '<div class="section-titre">Quand et combien viennent-ils ?</div><div class="grille g2">' + listeBarres('Fréquence', F.frequence) + listeBarres('Moment de la journée', F.parCreneau) +
      '<div class="carte"><h3>Par mois</h3>' + O.barres(F.parMois.map(function (x) { return {l: x.mois.split('-').reverse().join('/'), v: x.presences}; })) + '</div>' +
      '<div class="carte"><h3>Par jour</h3>' + O.barres(F.parJour.map(function (x) { return {l: x.cle, v: x.presences}; })) + '</div></div>' +
      '<div class="carte"><h3>Par cours</h3>' + tableau(['Cours', 'Jour', 'Heure', 'Lieu', 'Séances', 'Présences', 'Moyenne', 'Remplissage', 'Absences'], F.parCours.map(function (x) { return [x.cours, x.jour, x.heure, x.lieu, x.seances, x.presences, nb(x.moyenne), x.remplissage === null ? null : x.remplissage + ' %', x.tauxAbsence === null ? null : x.tauxAbsence + ' %']; })) +
      '<p class="compte">Désistements : ' + F.desistements + ' dont ' + F.desistementsTardifs + ' au dernier moment' + (F.tauxAbsence !== null ? ' · réservé(e)s non venu(e)s : ' + F.tauxAbsence + ' %' : '') + '.</p></div>';
    var cr = function (titre, l) { return '<div class="carte"><h3>' + esc(titre) + '</h3>' + tableau(['', 'Personnes', 'Venues / mois', 'Moment', 'Cours préféré', 'Contact'], l.map(function (x) { return [x.libelle, x.personnes, nb(x.parMois), x.creneau, x.cours, x.contact]; })) + '</div>'; };
    h += '<div class="section-titre">Qui fait quoi ? (croisements)</div>' + cr('Par âge', r.croisements.age) + cr('Par genre', r.croisements.genre) + cr('Par ville', r.croisements.ville) + cr('Par ancienneté', r.croisements.anciennete) + cr('Par niveau', r.croisements.niveau);
    var R = r.fidelite.retention, ret = function (x) { return x ? x.taux + ' % (' + x.restes + ' sur ' + x.base + ')' : '—'; };
    h += '<div class="section-titre">Fidélité</div><div class="grille g2"><div class="carte"><h3>Reviennent-ils ?</h3><div class="kv"><span>Séances d’essai</span><span>' + r.fidelite.essais + '</span><span>Devenus adhérents</span><span>' + r.fidelite.convertis + (r.fidelite.conversion !== null ? ' (' + r.fidelite.conversion + ' %)' : '') + '</span><span>Encore là 1 mois après</span><span>' + ret(R.un) + '</span><span>3 mois après</span><span>' + ret(R.trois) + '</span><span>6 mois après</span><span>' + ret(R.six) + '</span></div>' +
      tableau(['Arrivés en', 'Arrivées', 'Encore venus ce mois-ci'], r.fidelite.cohortes.slice(-12).map(function (c) { return [c.mois.split('-').reverse().join('/'), c.arrivees, c.encore + ' (' + c.taux + ' %)']; })) + '</div>' +
      '<div class="carte"><h3>Plus venus depuis 30 jours (' + r.fidelite.inactifs.length + ')</h3>' + (r.fidelite.inactifs.length ? '<ul class="liste-simple">' + r.fidelite.inactifs.slice(0, 15).map(function (x) { return '<li><button class="lien-btn" data-act="adherent" data-id="' + x.id + '">' + esc(nomAdh(x.id)) + '</button><small class="compte">' + x.jours + ' jours</small></li>'; }).join('') + '</ul><button class="btn prim" data-act="v114-relancer" data-ids="' + r.fidelite.inactifs.map(function (x) { return x.id; }).join(',') + '">Les relancer</button>' : '<p class="compte">Personne.</p>') + '</div></div>';
    h += '<div class="section-titre">Argent</div><div class="grille g2"><div class="carte"><h3>Recettes ' + eur(r.argent.recettes) + '</h3><div class="kv"><span>Dépenses</span><span>' + eur(r.argent.depenses) + '</span><span>Résultat</span><span>' + eur(r.argent.resultat) + '</span><span>Par personne qui paie</span><span>' + eur(r.argent.parPayeur) + '</span><span>Cartes, par présence</span><span>' + eur(r.argent.parSeance) + '</span><span>Accompagnements</span><span>' + r.argent.accompagnements.nombre + ' · ' + eur(r.argent.accompagnements.montant) + '</span></div>' + O.barres(r.argent.parObjet.map(function (x) { return {l: x.cle, v: x.montant}; }), eur) + '</div>' +
      '<div class="carte"><h3>Par mois</h3>' + O.barres(r.argent.parMois.map(function (x) { return {l: x.mois.split('-').reverse().join('/'), v: x.montant}; }), eur) + '<h3>Par âge</h3>' + O.barres(r.argent.parAge.map(function (x) { return {l: x.libelle, v: x.montant}; }), eur) + '</div></div>';
    h += '<div class="section-titre">Stages</div><div class="carte">' + tableau(['Stage', 'Date', 'Inscrits', 'Remplissage', 'Adhérents', 'Extérieurs', 'En attente', 'Bénéfice'], r.stages.map(function (s) { return [s.titre, dfr(s.debut), s.inscrits + (s.places ? ' / ' + s.places : ''), s.remplissage === null ? null : s.remplissage + ' %', s.adherents, s.exterieurs, s.attente, s.benefice === null ? null : eur(s.benefice)]; })) + '</div>';
    var K = r.communication;
    h += '<div class="section-titre">Communication</div><div class="grille g2">' + listeBarres('Moyen préféré', K.preferes) + '<div class="carte"><h3>Messages</h3><div class="kv"><span>Joignables par WhatsApp</span><span>' + K.joignables.whatsapp + '</span><span>par SMS</span><span>' + K.joignables.sms + '</span><span>par mail</span><span>' + K.joignables.mail + '</span><span>Sans aucun moyen</span><span>' + K.joignables.aucun + '</span><span>Ne veulent pas de messages</span><span>' + K.joignables.refus + '</span><span>Relances envoyées</span><span>' + K.relances + (K.tauxRetour !== null ? ' (' + K.tauxRetour + ' % revenus)' : '') + '</span><span>Sondages</span><span>' + K.sondages + (K.tauxReponse !== null ? ' (' + K.tauxReponse + ' % de réponses)' : '') + '</span>' + (K.satisfaction && K.satisfaction.moyenne !== null ? '<span>Satisfaction</span><span>' + nb(K.satisfaction.moyenne) + ' / 5</span>' : '') + '</div>' + (K.envois.length ? O.barres(K.envois.map(function (x) { return {l: x.libelle, v: x.n}; })) : '') + '</div></div>';
    if (window.CarnetV115) h += CarnetV115.sectionAnalyse(AN);
    return '<div class="v114-analyse">' + h + '</div>';
  };
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.dataset || !t.dataset.an) return;
    AN[t.dataset.an] = t.value; AN.ia = ''; U.rendre();
  });

  /* Sondage envoyé par WhatsApp (au groupe) : les habitués sont notés interrogés, l'envoi devient une campagne */
  function sondageEnvoye(moyen) {
    var d = D(), x = C.parId(d.sondages, CV.sondage); if (!x) return;
    var sc = x.seanceId ? C.parId(d.seances, x.seanceId) : null;
    var ids = x.stageId ? C.personnesGroupe(d, {type: 'stage', id: x.stageId}) : sc ? C.personnesGroupe(d, {type: 'cours', id: sc.coursId}, O.auj()) : C.personnesGroupe(d, {type: 'tous'});
    var l = C.destinataires(d, ids, moyen).ok.map(function (p) { return p.id; });
    if (!l.length) return;
    O.modifier(function () { l.forEach(function (id) { if (x.envoyes.indexOf(id) < 0) x.envoyes.push(id); }); C.noterContact(d, l, moyen, 'Sondage : ' + x.question.slice(0, 80)); if (C.nouvelleCampagne && !(d.campagnes || []).some(function (c) { return c.sondageId === x.id && c.moyen === moyen && String(c.date).slice(0, 10) === O.auj(); })) C.nouvelleCampagne(d, {moyen: moyen, ids: l, objet: 'Sondage : ' + x.question.slice(0, 100), modele: 'sondage', texte: x.question, sondageId: x.id, groupe: 'Sondage', cible: x.stageId ? {type: 'stage', id: x.stageId} : null}); });
  }

  /* ================== Actions ================== */
  U.ajouterActions({
    'v114-fermer': fermerPop,
    'v114-ouvrir-lien': function (b) { ouvrirUrl(b.dataset.u); },
    'v114-copier': function (b) { O.copier(b.dataset.t, 'Copié'); },
    'v114-un': function (b) { var s = document.getElementById('v114-modele-un'); contacterUn(b.dataset.id, b.dataset.m, s ? s.value : 'libre'); },
    'v114-tous': function () { document.querySelectorAll('[data-v114-p]').forEach(function (c) { c.checked = true; if (CV.ids.indexOf(c.dataset.v114P) < 0) CV.ids.push(c.dataset.v114P); }); },
    'v114-aucun': function () { document.querySelectorAll('[data-v114-p]').forEach(function (c) { c.checked = false; }); CV.ids = []; },
    'v114-mail-gmail': function (b) {
      lireMessage(); var d = D(), l = listeMoyen('mail'); if (!l.length) return;
      var f = pieceGroupe(), pieces = f && f.excel !== undefined ? [{nom: f.nom, base64: f.base64}] : [];
      var perso = aDesTrous(CV.texte) || aDesTrous(CV.sujet);
      b.disabled = true; b.textContent = 'Envoi…';
      var fils = [];
      var fin = function (envoyes, erreur) { if (envoyes) noter(l.slice(0, envoyes).map(function (p) { return p.id; }), 'mail', {fils: fils}); O.toast(envoyes + ' mail(s) envoyé(s)' + (erreur ? ' — ' + erreur : ''), erreur ? 'bad' : 'ok'); U.rendre(); };
      if (!perso) { GS.envoyerMail({destinataires: l.map(function (p) { return p.mail; }), sujet: C.remplirTrous(d, CV.sujet, null), texte: C.remplirTrous(d, CV.texte, null), pieces: pieces}).then(function (r) { fils = (r.fils || []).slice(); fin(r.envoyes || 0, r.ok ? '' : r.erreur); }); return; }
      var i = 0, n = 0; (function suivant() {
        if (i >= l.length) return fin(n, '');
        var p = l[i++], a = C.parId(d.adherents, p.id);
        GS.envoyerMail({destinataires: [p.mail], sujet: C.remplirTrous(d, CV.sujet, a), texte: C.remplirTrous(d, CV.texte, a), pieces: pieces}).then(function (r) { if (r.ok) { n++; fils = fils.concat(r.fils || []); suivant(); } else fin(n, r.erreur); });
      })();
    },
    'v114-mailto': function (b) { lireMessage(); var f = pieceGroupe(); if (f) telecharger(f); ouvrirUrl(b.dataset.u); noter(listeMoyen('mail').map(function (p) { return p.id; }), 'mail'); },
    'v114-wa-groupe': function () { lireMessage(); lienPiece().then(function (lien) { ouvrirWA('', avecLien(C.remplirTrous(D(), CV.texte, null), lien)); noter(listeMoyen('whatsapp').map(function (p) { return p.id; }), 'whatsapp'); }); },
    'v114-wa-un-par-un': function () { lireMessage(); lienPiece().then(function (lien) { var ids = listeMoyen('whatsapp').map(function (p) { return p.id; }), cp = null; O.modifier(function (d) { cp = campagne(d, ids, 'whatsapp'); }); CV.wa = {liste: ids, rang: 0, lien: lien, campagne: cp ? cp.id : ''}; U.rendre(); }); },
    'v114-wa-suivant': function () { var w = CV.wa, id = w.liste[w.rang], a = C.parId(D().adherents, id); if (a) { ouvrirWA(a.tel, avecLien(C.remplirTrous(D(), CV.texte, a), w.lien)); O.modifier(function (d) { C.noterContact(d, [id], 'whatsapp', CV.sujet ? C.remplirTrous(d, CV.sujet, null) : 'Message'); }); } w.rang++; U.rendre(); },
    'v114-wa-arreter': function () { CV.wa = {liste: [], rang: 0}; U.rendre(); },
    'v114-sms-groupe': function () { lireMessage(); var l = listeMoyen('sms'); lienPiece().then(function (lien) { popTelephone('SMS groupé — ' + l.length + ' personne(s)', C.lienSms(l.map(function (p) { return p.tel; }), avecLien(C.remplirTrous(D(), CV.texte, null), lien), RC().telephone), 'le SMS s’ouvre avec tous les destinataires et le message.'); noter(l.map(function (p) { return p.id; }), 'sms'); }); },
    'v114-sms-un-par-un': function () {
      lireMessage(); var d = D(), l = listeMoyen('sms');
      lienPiece().then(function (lien) {
        pop('SMS un par un', '<p class="compte">Scannez chaque QR code avec le téléphone, ou cliquez pour l’ordinateur.</p><div class="v114-qrs">' + l.map(function (p) { var a = C.parId(d.adherents, p.id), u = C.lienSms(a.tel, avecLien(C.remplirTrous(d, CV.texte, a), lien), RC().telephone); return '<div class="v114-qr-p"><b>' + esc(p.nom) + '</b>' + qr(u) + '<button class="btn petit" data-act="v114-ouvrir-lien" data-u="' + esc(u) + '">Ouvrir</button></div>'; }).join('') + '</div>');
        noter(l.map(function (p) { return p.id; }), 'sms');
      });
    },
    'v114-copier-num': function () { O.copier(listeMoyen('sms').map(function (p) { return C.numeroAppel(p.tel); }).join(', '), 'Numéros copiés'); },
    'v114-liste-appels': function () { lireMessage(); var l = listeMoyen('appel'), x; if (O.modifier(function (d) { x = C.nouvelleListeAppels(d, l.map(function (p) { return p.id; }), (C.GROUPES_CONTACT[CV.type] || 'Appels') + ' — ' + dfr(O.auj()), O.auj()); })) { CV.appel = x.id; U.etat.sous.contacter = 'appels'; U.rendre(); } },
    'v114-ap-vite': function (b) { var x, ids = C.personnesGroupe(D(), {type: b.dataset.t}, O.auj()); if (O.modifier(function (d) { x = C.nouvelleListeAppels(d, ids, C.GROUPES_CONTACT[b.dataset.t] + ' — ' + dfr(O.auj()), O.auj()); })) { CV.appel = x.id; U.rendre(); } },
    'v114-ap-tel': function (b) { var a = C.parId(D().adherents, b.dataset.id); if (a) popTelephone('Appeler ' + C.nomComplet(a) + ' — ' + a.tel, C.lienAppel(a.tel), 'l’appel se prépare, il reste à appuyer sur Appeler.'); },
    'v114-so-creer': function () {
      var v = (document.getElementById('v114-so-s') || {}).value || '', q = (document.getElementById('v114-so-q') || {}).value || '', x;
      if (O.modifier(function (d) { x = C.nouveauSondage(d, /^stage:/.test(v) ? {stageId: v.slice(6), question: q} : {seanceId: v, question: q}, O.auj()); }, 'Sondage créé')) { CV.sondage = x.id; U.rendre(); }
    },
    'v114-so-voir': function (b) { CV.sondage = b.dataset.id; U.rendre(); },
    'v114-so-wa': function () { sondageEnvoye('whatsapp'); ouvrirWA('', ''); },
    'v114-so-wa-num': function () { sondageEnvoye('whatsapp'); ouvrirWA('', (document.getElementById('v114-so-num') || {}).value || ''); },
    'v114-so-sms': function () {
      var d = D(), x = C.parId(d.sondages, CV.sondage), sc = x.seanceId ? C.parId(d.seances, x.seanceId) : null;
      var ids = x.stageId ? C.personnesGroupe(d, {type: 'stage', id: x.stageId}) : sc ? C.personnesGroupe(d, {type: 'cours', id: sc.coursId}, O.auj()) : C.personnesGroupe(d, {type: 'tous'});
      var l = C.destinataires(d, ids, 'sms').ok;
      if (!l.length) { O.toast('Personne n’est joignable par SMS', 'bad'); return; }
      O.modifier(function () { l.forEach(function (p) { if (x.envoyes.indexOf(p.id) < 0) x.envoyes.push(p.id); }); C.noterContact(d, l.map(function (p) { return p.id; }), 'sms', 'Sondage : ' + x.question.slice(0, 80)); if (C.nouvelleCampagne) C.nouvelleCampagne(d, {moyen: 'sms', ids: l.map(function (p) { return p.id; }), objet: 'Sondage : ' + x.question.slice(0, 100), modele: 'sondage', texte: x.question, sondageId: x.id, groupe: 'Sondage', cible: x.stageId ? {type: 'stage', id: x.stageId} : null}); });
      popTelephone('Sondage par SMS — ' + l.length + ' personne(s)', C.lienSms(l.map(function (p) { return p.tel; }), (document.getElementById('v114-so-num') || {}).value || C.texteSondageNumeros(d, x), RC().telephone), 'le SMS s’ouvre avec le sondage et les destinataires.');
    },
    'v114-so-rep': function (b) {
      var r, x = C.parId(D().sondages, CV.sondage), cur = x.reponses[b.dataset.id];
      if (O.modifier(function (d) { r = C.repondreSondage(d, CV.sondage, b.dataset.id, cur === +b.dataset.i ? null : +b.dataset.i, Date.now()); })) {
        if (r.etat === 'reserve') O.toast(nomAdh(b.dataset.id) + ' : place réservée', 'ok'); else if (r.etat === 'attente') O.toast(nomAdh(b.dataset.id) + ' : liste d’attente n° ' + r.rang, 'info'); else if (r.etat === 'desiste') O.toast(nomAdh(b.dataset.id) + ' : place libérée' + (r.suivant ? ', ' + nomAdh(r.suivant) + ' prend la place' : ''), 'info');
      }
    },
    'v114-so-lire': function () {
      var d = D(), x = C.parId(d.sondages, CV.sondage), t = (document.getElementById('v114-so-coller') || {}).value || '', l = C.lireReponsesSondage(d, x, t);
      O.modifier(function (dd) { l.reconnues.forEach(function (z) { C.repondreSondage(dd, x.id, z.adherentId, z.index, Date.now()); }); });
      O.toast(l.reconnues.length + ' réponse(s) notée(s)' + (l.inconnues.length ? ', ' + l.inconnues.length + ' ligne(s) non reconnue(s) : ' + l.inconnues.slice(0, 3).join(' | ') : ''), l.inconnues.length ? 'info' : 'ok');
    },
    'v114-so-excel': function () { try { telecharger(fichier(C.tableauExcel(D(), 'sondage', {sondageId: CV.sondage}))); } catch (e) { O.toast(e.message, 'bad'); } },
    'v114-so-relancer': function () { var x = C.parId(D().sondages, CV.sondage), b = C.bilanSondage(D(), x); CV.type = 'choix'; CV.ids = b.sansReponse.slice(); CV.moyen = 'prefere'; CV.modele = 'libre'; CV.sujet = 'Petite question'; CV.texte = 'Bonjour {prénom},\n\n' + x.question + '\n' + x.choix.map(function (c, i) { return (i + 1) + ' → ' + c; }).join('\n') + '\n\nMerci de me répondre,\n{signature}'; U.etat.sous.contacter = 'groupe'; U.rendre(); },
    'v114-so-suppr': function (b) { if (b.dataset.sur !== '1') { b.dataset.sur = '1'; b.textContent = 'Toucher encore pour supprimer'; return; } O.modifier(function (d) { d.sondages = d.sondages.filter(function (s) { return s.id !== CV.sondage; }); }, 'Sondage supprimé'); CV.sondage = ''; },
    'v114-x-tele': function () { try { telecharger(fichier(C.tableauExcel(D(), CV.excel.type, CV.excel.opts, O.auj()))); } catch (e) { O.toast(e.message, 'bad'); } },
    'v114-x-mail': function () { var t = CV.excel.type; CV.piece = t === 'places' || t === 'planning' ? t : ''; if (!CV.piece) { try { telecharger(fichier(C.tableauExcel(D(), t, CV.excel.opts, O.auj()))); O.toast('Fichier enregistré : joignez-le au mail', 'info'); } catch (e) { O.toast(e.message, 'bad'); return; } } CV.moyen = 'mail'; U.etat.sous.contacter = 'groupe'; U.rendre(); },
    'v114-x-lien': function () {
      var f; try { f = fichier(C.tableauExcel(D(), CV.excel.type, CV.excel.opts, O.auj())); } catch (e) { O.toast(e.message, 'bad'); return; }
      if (!(GS && GST && GST.drive)) { telecharger(f); O.toast('Fichier enregistré. Pour envoyer un lien, reliez Google Drive (onglet Compte Google).', 'info'); return; }
      GS.deposer({nom: f.nom, base64: f.base64}).then(function (r) { if (!r.ok) { O.toast(r.erreur, 'bad'); return; } pop('Lien du fichier', '<p><a href="#" data-act="v114-ouvrir-lien" data-u="' + esc(r.lien) + '">' + esc(r.lien) + '</a></p><p class="compte">Toute personne qui a le lien peut voir ce fichier (sans données personnelles).</p><div class="btns"><button class="btn prim" data-act="v114-copier" data-t="' + esc(r.lien) + '">Copier le lien</button><button class="btn" data-act="v114-wa-lien" data-u="' + esc(r.lien) + '">L’envoyer par WhatsApp</button></div>'); });
    },
    'v114-wa-lien': function (b) { ouvrirWA('', (C.TABLEAUX_EXCEL[CV.excel.type] || 'Fichier') + ' : ' + b.dataset.u); },
    'v114-vcard': function () { var d = D(), ids = d.adherents.filter(function (a) { return a.statut !== 'ancien'; }).map(function (a) { return a.id; }); if (S && S.exports) S.exports.telecharger('Adherents ' + ((d.asso && d.asso.nom) || 'yoga') + '.vcf', new Blob([C.vcard(d, ids)], {type: 'text/vcard'}), 'text/vcard'); },
    'v114-vcard-mail': function () { var d = D(), ids = d.adherents.filter(function (a) { return a.statut !== 'ancien'; }).map(function (a) { return a.id; }); GS.envoyerMail({destinataires: [GST.compte], sujet: 'Carnet d’adresses des adhérents', texte: 'Ouvrez la pièce jointe sur votre téléphone pour ajouter tous les adhérents à vos contacts.', pieces: [{nom: 'Adherents.vcf', base64: btoa(unescape(encodeURIComponent(C.vcard(d, ids))))}]}).then(function (r) { O.toast(r.ok ? 'Envoyé à ' + GST.compte : r.erreur, r.ok ? 'ok' : 'bad'); }); },
    'v114-g-agenda': function () { GS.identifiants({reprendreAgenda: true}).then(function (r) { O.toast(r.ok ? 'Identifiants repris' : r.erreur, r.ok ? 'ok' : 'bad'); statutGoogle().then(U.rendre); }); },
    'v114-g-relier': function () {
      var g = function (id) { var e = document.getElementById(id); return !!(e && e.checked); };
      O.toast('Le navigateur s’ouvre : acceptez les droits demandés', 'info');
      GS.connecter({ecriture: g('v114-g-ecr'), mail: g('v114-g-mail'), drive: g('v114-g-drive'), reponses: g('v114-g-rep')}).then(function (r) { O.toast(r.ok ? 'Compte Google relié' + (r.mail ? ' · mails ✓' : '') + (r.drive ? ' · Drive ✓' : '') : r.erreur, r.ok ? 'ok' : 'bad'); statutGoogle().then(U.rendre); });
    },
    'v114-relancer': function (b) { CV.type = 'choix'; CV.ids = b.dataset.ids.split(',').filter(Boolean); CV.moyen = 'prefere'; CV.modele = 'relance'; CV.sujet = modele('relance').sujet; CV.texte = modele('relance').texte; U.etat.sous.contacter = 'groupe'; U.aller('contacter'); },
    'v114-an-excel': function () { telecharger(fichier(C.classeurStats(V.analyse(), C.statsMessages ? C.statsMessages(D(), {periode: AN.periode, auj: O.auj()}) : null))); },
    'v114-an-ia': function (b) {
      var r = V.analyse(); b.disabled = true; b.textContent = 'L’assistant réfléchit…';
      var p = 'Tu aides Sarah, professeure de Hatha yoga qui gère seule l’association « ' + ((D().asso && D().asso.nom) || 'Un chemin vers Soi') + ' ». Voici les statistiques de la période (chiffres seulement, aucune donnée personnelle). Propose en français, en 8 points courts au plus, ce qu’elle pourrait changer : communication, horaires et lieux des cours, stages, contenu des séances, accueil des nouveaux, formation. Appuie chaque point sur un chiffre précis. N’invente aucun chiffre. Pas d’avis médical.\n\n' + JSON.stringify(C.resumeStatsIA(r, C.statsMessages ? C.statsMessages(D(), {periode: AN.periode, auj: O.auj()}) : null));
      S.ia.demander(p, {contexte: null}).then(function (x) { AN.ia = x.texte; U.rendre(); }, function (e) { O.toast(e.message || 'Assistant indisponible', 'bad'); b.disabled = false; b.textContent = 'Demander l’avis de l’assistant (chiffres seulement)'; });
    }
  });
  if (S && S.recherche && S.recherche.commande) {
    S.recherche.commande('Contacter un groupe (mail, SMS, WhatsApp, appel)', function () { U.etat.sous.contacter = 'groupe'; U.aller('contacter'); });
    S.recherche.commande('Sondage « qui sera là ? »', function () { U.etat.sous.contacter = 'sondages'; U.aller('contacter'); });
    S.recherche.commande('Statistiques : analyse et stratégie', function () { U.etat.sous.stats = 'analyse'; U.aller('stats'); });
  }
})();
