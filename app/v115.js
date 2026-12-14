/*
 * Un chemin vers Soi — 1.15.0 : suivi des envois
 *   Contacter › Suivi des envois : liste des campagnes, fiche d'une campagne (réponses, effets, relance, Excel)
 *   Statistiques › Analyse et stratégie : section « Messages et sondages »
 *   Réponses aux mails repérées dans Gmail (en-têtes seulement), refus daté sur la fiche
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS, V114 = window.CarnetV114;
  if (!U || !C || !C.nouvelleCampagne || !V114) return;
  var O = U.outils, esc = O.esc, GS = window.carnetGSheet || null;
  var V = window.CarnetV115 = {}, SV = {campagne: '', filtre: 'tout'};
  function D() { return U.donnees(); }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function hfr(iso) { var x = new Date(iso); return isNaN(x) ? '' : dfr(C.dateISO(x)) + ' ' + ('0' + x.getHours()).slice(-2) + 'h' + ('0' + x.getMinutes()).slice(-2); }
  function nomAdh(id) { var a = C.parId(D().adherents, id); return a ? C.nomComplet(a) : '—'; }
  function pc(x) { return x === null || x === undefined ? '—' : x + ' %'; }
  function delai(h) { return h === null || h === undefined ? '—' : h < 24 ? String(h).replace('.', ',') + ' h' : String(Math.round(h / 24 * 10) / 10).replace('.', ',') + ' j'; }
  var ICO = {whatsapp: '🟢', sms: '💬', appel: '📞', mail: '✉️'};
  var ICO_EFFET = {venu: '🧘', reserve: '📅', inscrit: '🏕️', paye: '💶', refus: '🚫'};

  /* ================== Contacter › Suivi des envois ================== */
  V.ongletSuivi = function () {
    var d = D(), l = (d.campagnes || []).filter(function (c) { return SV.filtre === 'tout' || c.moyen === SV.filtre; }), auj = O.auj();
    var x = C.parId(d.campagnes || [], SV.campagne);
    var h = '<div class="carte"><div class="v114-ligne"><div class="champ"><label for="v115-f">Moyen</label><select id="v115-f">' + [['tout', 'Tous']].concat(Object.keys(C.MOYENS).map(function (k) { return [k, C.MOYENS[k]]; })).map(function (o) { return '<option value="' + o[0] + '"' + (SV.filtre === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>' +
      (GS ? '<button class="btn" data-act="v115-gmail">Chercher les réponses aux mails</button>' : '') + '</div>' +
      '<p class="compte">Chaque envoi groupé, sondage, liste d’appels ou message depuis une fiche est gardé ici. On ne peut pas savoir si un message a été lu : on suit les <b>réponses</b> et ce qui s’est passé ensuite (dans les ' + C.reglages(d).contact.delaiEffet + ' jours).</p>' +
      '<table class="tableau v115-liste"><thead><tr><th>Envoi</th><th>Moyen</th><th>Personnes</th><th>Réponses</th><th>Favorables</th><th>Effet</th></tr></thead><tbody>' +
      (l.length ? l.slice(0, 60).map(function (c) { var b = C.bilanCampagne(d, c, auj); return '<tr class="' + (x && x.id === c.id ? 'v115-choisi' : '') + '"><td><button class="lien-btn" data-act="v115-voir" data-id="' + c.id + '">' + esc(c.objet) + '</button><br><small class="compte">' + hfr(c.date) + (c.groupe ? ' · ' + esc(c.groupe) : '') + '</small></td><td>' + ICO[c.moyen] + ' ' + C.MOYENS[c.moyen] + '</td><td>' + b.envoyes + '</td><td>' + b.reponses + ' (' + pc(b.tauxReponse) + ')</td><td>' + pc(b.tauxFavorable) + '</td><td>' + pc(b.tauxEffet) + '</td></tr>'; }).join('') : '<tr><td colspan="6" class="compte">Aucun envoi pour l’instant.</td></tr>') + '</tbody></table></div>';
    if (!x) return h;
    var b = C.bilanCampagne(d, x, auj), rp = b.reponsesDetail, ef = b.effetsDetail;
    h += '<div class="section-titre">' + esc(x.objet) + '</div><div class="grille g4 v114-kpi">' + [[b.envoyes, 'personnes'], [b.reponses + ' (' + pc(b.tauxReponse) + ')', 'ont répondu'], [b.favorables + ' / ' + b.defavorables, 'favorables / défavorables'], [b.utiles + ' (' + pc(b.tauxEffet) + ')', 'sont venues, ont réservé, se sont inscrites ou ont payé'], [delai(b.delaiMoyenHeures), 'délai moyen de réponse']].map(function (k) { return '<div class="carte chiffre"><span class="val">' + esc(k[0]) + '</span><span class="lib">' + esc(k[1]) + '</span></div>'; }).join('') + '</div>';
    h += '<div class="carte"><p class="compte">' + ICO[x.moyen] + ' ' + C.MOYENS[x.moyen] + ' · ' + hfr(x.date) + (x.groupe ? ' · ' + esc(x.groupe) : '') + (x.cible ? ' · stage : ' + esc((C.parId(d.stages, x.cible.id) || {}).titre || '') : '') + (x.sondageId ? ' · réponses du sondage reprises' : '') + (x.gmailVerifie ? ' · réponses Gmail vérifiées le ' + hfr(x.gmailVerifie) : '') + '</p>' + (x.apercu ? '<details><summary>Le message</summary><pre class="v115-apercu">' + esc(x.apercu) + '</pre></details>' : '') +
      '<table class="tableau v115-pers"><thead><tr><th>Personne</th><th>Réponse</th><th>Ensuite</th></tr></thead><tbody>' + x.destinataires.map(function (id) {
        var r = rp[id], e = ef[id] || {};
        return '<tr><td>' + esc(nomAdh(id)) + (r && r.source !== 'pointage' ? '<br><small class="compte">' + esc({sondage: 'par le sondage', gmail: 'repéré dans Gmail', appel: 'au téléphone', colle: 'réponse collée'}[r.source] || '') + (r.date ? ' · ' + hfr(r.dateMail || r.date) : '') + '</small>' : '') + '</td><td class="v115-rep">' + Object.keys(C.REPONSES).map(function (k) {
          return '<button class="btn petit' + (r && r.r === k ? ' prim' : '') + '" data-act="v115-rep" data-id="' + id + '" data-r="' + k + '" title="' + esc(C.REPONSES[k]) + '" aria-label="' + esc(nomAdh(id) + ' : ' + C.REPONSES[k]) + '"' + (r && r.source === 'sondage' ? ' disabled' : '') + '>' + C.REPONSES[k].split(' ')[0] + '</button>';
        }).join('') + '</td><td>' + Object.keys(C.EFFETS).filter(function (k) { return e[k]; }).map(function (k) { return '<span title="' + esc(C.EFFETS[k]) + '">' + ICO_EFFET[k] + ' ' + esc(C.EFFETS[k]) + '</span>'; }).join('<br>') + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<details><summary>Coller les réponses reçues</summary><p class="compte">Une ligne par personne : « Claire : oui », « Marc - non merci », « Léa : à lundi ! » (oui, ok, avec plaisir… = favorable ; non, désolée… = défavorable ; le reste = a répondu).</p><textarea id="v115-coller" rows="5"></textarea><button class="btn" data-act="v115-lire">Lire ces réponses</button></details>' +
      '<div class="btns">' + (b.sansReponse.length ? '<button class="btn prim" data-act="v115-relancer">Relancer les ' + b.sansReponse.length + ' sans réponse</button>' : '') + '<button class="btn" data-act="v115-excel">Excel de cet envoi</button><button class="btn dang" data-act="v115-suppr">Supprimer ce suivi</button></div></div>';
    return h;
  };

  /* ================== Analyse et stratégie : messages et sondages ================== */
  function tab(titre, liste) {
    return '<div class="carte"><h3>' + esc(titre) + '</h3><table class="tableau"><thead><tr><th></th><th>Messages</th><th>Réponse</th><th>Favorables</th><th>Effet</th><th>Délai</th></tr></thead><tbody>' +
      (liste.length ? liste.map(function (x) { return '<tr><td>' + esc(x.libelle) + '</td><td>' + x.envois + '</td><td>' + pc(x.tauxReponse) + '</td><td>' + pc(x.tauxFavorable) + '</td><td>' + pc(x.tauxEffet) + '</td><td>' + delai(x.delaiMoyenHeures) + '</td></tr>'; }).join('') : '<tr><td colspan="6" class="compte">Pas encore d’envoi sur la période.</td></tr>') + '</tbody></table></div>';
  }
  V.sectionAnalyse = function (AN) {
    var r = C.statsMessages(D(), {periode: AN.periode, auj: O.auj()}), g = r.global;
    var NIV = {attention: ['À regarder', 'warn'], opportunite: ['Opportunité', 'ok'], info: ['À savoir', 'info']};
    var h = '<div class="section-titre">Messages et sondages</div>';
    if (!r.envois) return h + '<div class="carte vide"><p>Pas encore d’envoi suivi sur cette période. Les envois faits depuis « Contacter » et les fiches apparaîtront ici.</p></div>';
    h += '<div class="grille g4 v114-kpi">' + [[r.campagnes, 'envois'], [r.envois, 'messages reçus'], [pc(g.tauxReponse), 'de réponses'], [pc(g.tauxFavorable), 'des réponses sont favorables'], [pc(g.tauxEffet), 'suivis d’une venue, d’une réservation, d’une inscription ou d’un paiement'], [delai(g.delaiMoyenHeures), 'délai moyen de réponse'], [String(r.saturation.moyenneParMois).replace('.', ','), 'messages par personne et par mois'], [g.refus, 'ne veulent plus de messages']].map(function (k) { return '<div class="carte chiffre"><span class="val">' + esc(k[0]) + '</span><span class="lib">' + esc(k[1]) + '</span></div>'; }).join('') + '</div>';
    if (r.conseils.length) h += '<div class="v114-conseils">' + r.conseils.map(function (c) { return '<div class="carte v114-conseil ' + NIV[c.niveau][1] + '">' + O.tag(NIV[c.niveau][0], NIV[c.niveau][1]) + ' <small class="compte">Messages</small><p>' + esc(c.texte) + '</p></div>'; }).join('') + '</div>';
    h += tab('Par moyen', r.parMoyen) + '<div class="grille g2">' + tab('Par jour d’envoi', r.parJour) + tab('Par moment d’envoi', r.parCreneau) + '</div>' + tab('Par modèle', r.parModele) +
      '<div class="grille g2">' + tab('Par âge', r.parAge) + tab('Par genre', r.parGenre) + tab('Par ville', r.parVille) + tab('Par ancienneté', r.parAnciennete) + '</div>';
    if (r.meilleurMoyenParAge.length) h += '<div class="carte"><h3>Le moyen qui marche le mieux, par âge</h3><ul class="liste-simple">' + r.meilleurMoyenParAge.map(function (x) { return '<li><span>' + esc(x.libelle) + '</span><small class="compte">' + ICO[x.moyen] + ' ' + C.MOYENS[x.moyen] + ' · ' + x.taux + ' % (' + x.envois + ' messages)</small></li>'; }).join('') + '</ul></div>';
    h += '<div class="grille g2"><div class="carte"><h3>Ne répondent jamais (' + r.jamais.length + ')</h3>' + (r.jamais.length ? '<ul class="liste-simple">' + r.jamais.slice(0, 15).map(function (x) { return '<li><button class="lien-btn" data-act="adherent" data-id="' + x.id + '">' + esc(x.nom) + '</button><small class="compte">' + x.recus + ' messages · ' + x.moyens.map(function (m) { return C.MOYENS[m]; }).join(', ') + '</small></li>'; }).join('') + '</ul><button class="btn" data-act="v115-appeler-jamais" data-ids="' + r.jamais.map(function (x) { return x.id; }).join(',') + '">Préparer une liste d’appels</button>' : '<p class="compte">Personne (3 messages ou plus sans aucun retour).</p>') + '</div>' +
      '<div class="carte"><h3>Répondent toujours (' + r.toujours.length + ')</h3>' + (r.toujours.length ? '<p class="compte">' + r.toujours.slice(0, 20).map(function (x) { return esc(x.nom) + ' (' + x.recus + ')'; }).join(', ') + '</p>' : '<p class="compte">Pas encore assez de messages.</p>') + '</div></div>';
    h += '<div class="carte"><h3>Trop de messages ? (plus de ' + r.saturation.seuil + ' par mois)</h3>' + (r.saturation.trop.length ? '<ul class="liste-simple">' + r.saturation.trop.map(function (x) { return '<li><span>' + esc(x.nom) + '</span><small class="compte">' + x.n + ' en ' + x.mois.split('-').reverse().join('/') + '</small></li>'; }).join('') + '</ul>' : '<p class="compte">Personne n’est trop sollicité.</p>') +
      '<div class="ligne2"><div class="champ"><label for="v115-max">Seuil (messages par mois)</label><input id="v115-max" type="number" min="2" max="60" data-r="contact.maxParMois" value="' + C.reglages(D()).contact.maxParMois + '"></div><div class="champ"><label for="v115-del">Effets comptés pendant (jours)</label><input id="v115-del" type="number" min="3" max="60" data-r="contact.delaiEffet" value="' + C.reglages(D()).contact.delaiEffet + '"></div></div></div>';
    return h;
  };

  /* ================== 8. Réponses aux mails (Gmail, en-têtes seulement) ================== */
  var dernierGmail = 0;
  function chercherGmail(silencieux) {
    if (!GS) return Promise.resolve(0);
    var d = D(), delaiJ = (+C.reglages(d).contact.delaiEffet || 21) + 7, limite = C.ajouterJours(O.auj(), -delaiJ);
    var camps = (d.campagnes || []).filter(function (c) { return c.moyen === 'mail' && c.threads && c.threads.length && String(c.date).slice(0, 10) >= limite; });
    if (!camps.length) { if (!silencieux) O.toast('Aucun mail récent envoyé depuis Gmail à vérifier', 'info'); return Promise.resolve(0); }
    var fils = []; camps.forEach(function (c) { c.threads.forEach(function (f) { if (fils.indexOf(f) < 0) fils.push(f); }); });
    return GS.reponsesMail({fils: fils}).then(function (r) {
      if (!r.ok) { if (!silencieux) O.toast(r.erreur, 'bad'); return 0; }
      var n = 0;
      O.modifier(function (dd) { camps.forEach(function (c) { var c2 = C.parId(dd.campagnes, c.id); if (c2) n += C.noterReponsesMail(dd, c2.id, r.reponses.filter(function (x) { return c2.threads.indexOf(x.fil) >= 0; })); }); });
      if (n || !silencieux) O.toast(n + ' nouvelle(s) réponse(s) repérée(s) dans Gmail', n ? 'ok' : 'info');
      return n;
    });
  }
  V.chercherGmail = chercherGmail;
  function cycleGmail() {
    if (!GS || Date.now() - dernierGmail < 30 * 60000) return;
    dernierGmail = Date.now();
    GS.statut().then(function (s) { if (s && s.connecte && s.reponses) chercherGmail(true); }, function () {});
  }
  setTimeout(cycleGmail, 15000); setInterval(cycleGmail, 5 * 60000);

  /* ================== Refus daté sur la fiche (pour savoir s'il suit un envoi) ================== */
  var enrBase = U.actions['enregistrer-adherent'];
  if (enrBase && !enrBase.__v115) {
    U.actions['enregistrer-adherent'] = function (el) {
      var id = el.dataset.id, a = id ? C.parId(D().adherents, id) : null, avant = !!(a && a.contactRefus);
      var r = enrBase.apply(this, arguments);
      var b = id ? C.parId(D().adherents, id) : null;
      if (b && b.contactRefus && !avant) b.contactRefusDate = O.auj();
      if (b && !b.contactRefus) delete b.contactRefusDate;
      return r;
    };
    U.actions['enregistrer-adherent'].__v115 = true;
  }

  /* ================== Actions ================== */
  U.ajouterActions({
    'v115-voir': function (b) { SV.campagne = b.dataset.id; U.rendre(); },
    'v115-rep': function (b) {
      var x = C.parId(D().campagnes, SV.campagne), cur = x && x.reponses[b.dataset.id];
      O.modifier(function (d) { C.repondreCampagne(d, SV.campagne, b.dataset.id, cur && cur.r === b.dataset.r ? null : b.dataset.r, new Date().toISOString(), 'pointage'); });
    },
    'v115-lire': function () {
      var d = D(), x = C.parId(d.campagnes, SV.campagne), l = C.lireReponsesCampagne(d, x, (document.getElementById('v115-coller') || {}).value || '');
      O.modifier(function (dd) { l.reconnues.forEach(function (z) { C.repondreCampagne(dd, x.id, z.adherentId, z.r, new Date().toISOString(), 'colle'); }); });
      O.toast(l.reconnues.length + ' réponse(s) notée(s)' + (l.inconnues.length ? ', ' + l.inconnues.length + ' ligne(s) non reconnue(s) : ' + l.inconnues.slice(0, 3).join(' | ') : ''), l.inconnues.length ? 'info' : 'ok');
    },
    'v115-relancer': function () {
      var x = C.parId(D().campagnes, SV.campagne), b = C.bilanCampagne(D(), x, O.auj()), CV = V114.etat;
      CV.type = 'choix'; CV.ids = b.sansReponse.slice(); CV.moyen = 'prefere'; CV.modele = 'libre'; CV.sujet = 'Re : ' + x.objet; CV.texte = 'Bonjour {prénom},\n\nJe me permets de vous relancer : ' + (x.apercu ? '\n\n« ' + x.apercu.replace(/\s+/g, ' ').slice(0, 200) + ' »\n\n' : '') + 'Un petit mot en retour me ferait plaisir.\n\n{signature}';
      U.etat.sous.contacter = 'groupe'; U.rendre();
    },
    'v115-excel': function () { try { V114.telecharger(V114.fichier(C.tableauExcel(D(), 'campagne', {campagneId: SV.campagne}, O.auj()))); } catch (e) { O.toast(e.message, 'bad'); } },
    'v115-suppr': function (b) { if (b.dataset.sur !== '1') { b.dataset.sur = '1'; b.textContent = 'Toucher encore pour supprimer'; return; } O.modifier(function (d) { d.campagnes = d.campagnes.filter(function (c) { return c.id !== SV.campagne; }); }, 'Suivi supprimé'); SV.campagne = ''; },
    'v115-gmail': function () { chercherGmail(false); },
    'v115-appeler-jamais': function (b) { var x; if (O.modifier(function (d) { x = C.nouvelleListeAppels(d, b.dataset.ids.split(',').filter(Boolean), 'Ne répondent jamais — ' + dfr(O.auj()), O.auj()); })) { V114.etat.appel = x.id; U.etat.sous.contacter = 'appels'; U.aller('contacter'); } }
  });
  document.addEventListener('change', function (e) { if (e.target && e.target.id === 'v115-f') { SV.filtre = e.target.value; U.rendre(); } });
  if (window.Socle && Socle.recherche && Socle.recherche.commande) Socle.recherche.commande('Suivi des envois (réponses, effets)', function () { U.etat.sous.contacter = 'suivi'; U.aller('contacter'); });
})();
