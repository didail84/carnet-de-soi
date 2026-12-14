/*
 * Un chemin vers Soi — 1.12.0 : options à cocher (Réglages › Options)
 *   A. Paiement en ligne HelloAsso — rubrique « Paiement en ligne »
 *   B. Suivi en yoga thérapie      — rubrique « Suivi yoga thérapie » (données chiffrées, code à part)
 *   C. Mon assistant                — rubrique « Mon assistant »
 * Une option décochée cache sa rubrique, ses tuiles et ses boutons, sans rien effacer.
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS, V15 = window.CarnetV15;
  if (!U || !C || !C.OPTIONS) return;
  var O = U.outils, esc = O.esc, S = window.Socle, HA = window.carnetHelloAsso || null;
  var V = window.CarnetV112 = {};
  function D() { return U.donnees(); }
  function eur(n) { return C.euros(n || 0); }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function actif(k) { return C.optionActive(D(), k); }
  function desactivee(k, vue) {
    return '<div class="carte vide"><div class="gros">☐</div><p><b>' + esc(C.OPTIONS[k].titre) + '</b> est une option désactivée.</p><p class="compte">' + esc(C.OPTIONS[k].aide) + '</p><button class="btn prim" data-act="v112-option" data-k="' + k + '" data-vue="' + vue + '">Activer cette option</button></div>';
  }

  /* ================== Options : réglages et affichage ================== */
  if (V15 && V15.ONGLETS && !V15.ONGLETS.some(function (o) { return o[0] === 'options'; })) V15.ONGLETS.splice(1, 0, ['options', 'Options']);
  if (V15 && V15.SPEC) V15.SPEC.push(
    ['options', 'options.helloasso', C.OPTIONS.helloasso.titre, C.OPTIONS.helloasso.aide],
    ['options', 'options.therapie', C.OPTIONS.therapie.titre, C.OPTIONS.therapie.aide],
    ['options', 'options.assistant', C.OPTIONS.assistant.titre, C.OPTIONS.assistant.aide],
    ['options', 'helloasso.lienAdhesion', 'Lien HelloAsso de l’adhésion', 'Formulaire d’adhésion de l’association sur HelloAsso. Ajouté aux messages et au flyer de rentrée.'],
    ['options', 'helloasso.lienCartes', 'Lien HelloAsso des cartes de séances', 'Facultatif.'],
    ['options', 'helloasso.lienDons', 'Lien HelloAsso des dons', 'Facultatif.'],
    ['options', 'helloasso.auto', 'Chercher les nouveaux paiements HelloAsso à l’ouverture', 'Application de bureau, avec les identifiants de l’API.'],
    ['options', 'therapie.verrouMinutes', 'Refermer le suivi en yoga thérapie après … minutes sans utilisation', 'Le code sera redemandé.']
  );
  if (V15 && V15.vueReglages && !V15.vueReglages.__v112) {
    var vrBase = V15.vueReglages;
    V15.vueReglages = function (onglet) {
      var h = vrBase.apply(this, arguments);
      if (onglet !== 'options' || V15._recherche) return h;
      h = h.replace('<h3></h3>', '<h3>Options à cocher</h3><p class="compte">Cochez pour activer, décochez pour cacher : rien n’est effacé.</p>');
      var extra = '<div class="carte"><h3>HelloAsso : liaison automatique</h3>' + (HA ? '<p class="compte">Facultatif. Pour récupérer tout seul les paiements reçus et proposer un paiement immédiat. Dans HelloAsso : Mon compte › Intégrations et API, créez un client API (droits « Checkout » et « Accès aux transactions »). Les identifiants sont chiffrés sur cet ordinateur, jamais dans les sauvegardes.</p><div id="v112-ha-statut" class="compte">…</div>' +
        '<div class="form"><div class="champ"><label for="v112-ha-id">Client ID</label><input id="v112-ha-id" autocomplete="off"></div><div class="champ"><label for="v112-ha-sec">Client secret</label><input id="v112-ha-sec" type="password" autocomplete="off"></div>' +
        '<div class="champ"><label for="v112-ha-org">Nom court de l’association</label><input id="v112-ha-org" placeholder="un-chemin-vers-soi"><span class="aide-champ">Dans l’adresse de la page HelloAsso : helloasso.com/associations/<b>nom-court</b></span></div>' +
        '<label class="coche"><input type="checkbox" id="v112-ha-essai"> Mode essai (bac à sable HelloAsso, sans vrai argent)</label>' +
        '<div class="btns"><button class="btn prim" data-act="v112-ha-enregistrer">Enregistrer</button><button class="btn" data-act="v112-ha-tester">Tester</button><button class="btn dang" data-act="v112-ha-effacer">Effacer</button></div></div>'
        : '<p class="compte">Dans l’application de bureau seulement. Ici, collez simplement les liens de vos formulaires HelloAsso ci-contre.</p>') + '</div>' +
        '<div class="carte"><h3>Suivi en yoga thérapie : le code</h3><p class="compte">Les suivis sont chiffrés avec un code qui n’est enregistré nulle part. <b>Sans ce code, ils ne peuvent pas être relus</b> : notez-le en lieu sûr.</p><div class="btns"><button class="btn" data-act="v15-aller" data-v="therapie">Ouvrir le suivi</button></div></div>' +
        '<div class="carte"><h3>Mon assistant : l’IA</h3><p class="compte">Avec une clé Gemini gratuite (Réglages › Association › Assistant IA), l’assistant rédige pour vous. Sans clé ni Internet, il propose des modèles tout prêts. Il ne reçoit que l’association, les cours et les stages à venir.</p><div class="btns"><button class="btn" data-act="socle-reglages" data-o="ia">Clé de l’assistant IA</button></div></div>';
      var i = h.lastIndexOf('</div>'); return h.slice(0, i) + extra + h.slice(i);
    };
    V15.vueReglages.__v112 = true;
  }
  function appliquerOptions() {
    var cl = document.documentElement.classList;
    Object.keys(C.OPTIONS).forEach(function (k) { cl.toggle('opt-off-' + k, !actif(k)); });
  }
  V.appliquerOptions = appliquerOptions;
  setInterval(appliquerOptions, 1000);
  document.addEventListener('change', function (e) { if (e.target && e.target.dataset && /^options\./.test(e.target.dataset.r || '')) setTimeout(function () { appliquerOptions(); if (e.target.dataset.r === 'options.helloasso' && e.target.checked) haStatut(); }, 0); });
  setTimeout(appliquerOptions, 0);
  if (S && S.ia && !S.ia.ouvrir.__v112) {
    var ouvrirIA = S.ia.ouvrir;
    S.ia.ouvrir = function () { if (!actif('assistant')) { O.toast('Mon assistant est désactivé : Réglages › Options', 'info'); return; } S.ia.contexte(C.contexteIA(D())); return ouvrirIA.apply(this, arguments); };
    S.ia.ouvrir.__v112 = true;
    /* Hors ligne : les questions « comment faire » trouvent leur réponse dans les guides du logiciel */
    S.ia.regle(function (q) { if (!/^\s*(comment|o[uù]\b|que faire|je (veux|voudrais)|puis-je|peut-on|faut-il|how)/i.test(String(q || ''))) return null; var g = C.chercherGuides ? C.chercherGuides(q)[0] : null; return g ? g.q + '\n' + g.etapes.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n') : null; });
  }

  /* ================== A. Paiement en ligne HelloAsso ================== */
  var HAS = {statut: null, commandes: null, choix: {}, checkout: null, minuterie: null};
  function haStatut() {
    if (!HA) return Promise.resolve(null);
    return HA.statut().then(function (s) {
      HAS.statut = s; var z = document.getElementById('v112-ha-statut');
      if (z) z.innerHTML = s && s.configure ? '✅ Relié à <b>' + esc(s.organisation) + '</b>' + (s.essai ? ' (mode essai)' : '') : 'Pas encore relié.';
      if (s && s.configure) { var org = document.getElementById('v112-ha-org'); if (org && !org.value) org.value = s.organisation; var es = document.getElementById('v112-ha-essai'); if (es) es.checked = !!s.essai; }
      return s;
    });
  }
  function qrSvg(url) {
    try { if (!window.qrcode) return ''; if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; var q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({cellSize: 4, margin: 2}); } catch (e) { return ''; }
  }
  function vueEnLigne() {
    if (!actif('helloasso')) return desactivee('helloasso', 'enligne');
    var d = D(), r = C.reglages(d).helloasso, auj = O.auj();
    var stages = d.stages.filter(function (s) { return (s.fin || s.debut || '') >= auj; }).sort(function (a, b) { return a.debut < b.debut ? -1 : 1; });
    var h = '<div class="carte yo-intro"><p>HelloAsso est gratuit pour les associations : les personnes paient en ligne, l’association reçoit tout (HelloAsso vit des contributions volontaires des payeurs). Créez vos formulaires sur helloasso.com, collez ici leurs liens : ils sont ajoutés aux messages, aux confirmations et au QR code des flyers.</p></div>';
    h += '<div class="grille g2"><div class="carte"><h3>Liens de l’association</h3>' + [['lienAdhesion', 'Adhésion'], ['lienCartes', 'Cartes de séances'], ['lienDons', 'Dons']].map(function (x) {
      return '<div class="champ"><label for="v112-l-' + x[0] + '">' + x[1] + '</label><input id="v112-l-' + x[0] + '" data-r="helloasso.' + x[0] + '" value="' + esc(r[x[0]]) + '" placeholder="https://www.helloasso.com/associations/…"></div>';
    }).join('') + '</div><div class="carte"><h3>Liens des stages à venir</h3>' + (stages.length ? stages.map(function (s) {
      return '<div class="champ"><label for="v112-s-' + s.id + '">' + esc(s.titre) + ' — ' + dfr(s.debut) + '</label><input id="v112-s-' + s.id + '" data-v112-stage="' + s.id + '" value="' + esc(s.helloassoLien || '') + '" placeholder="Lien de la billetterie HelloAsso"></div>';
    }).join('') : '<p class="compte">Aucun stage à venir.</p>') + '</div></div>';
    h += '<div class="section-titre">Récupérer les paiements reçus</div><div class="carte">';
    if (HA && HAS.statut && HAS.statut.configure) {
      h += '<p class="compte">Dernière récupération : ' + (d.helloasso && d.helloasso.derniere ? dfr(d.helloasso.derniere) : 'jamais') + '. Les paiements déjà enregistrés ne sont jamais recopiés.</p><div class="btns"><button class="btn prim" data-act="v112-ha-recuperer">Récupérer les paiements HelloAsso</button><button class="btn" data-act="v15-aller" data-v="paiements" data-s="import">Ou importer un fichier exporté</button></div>';
      if (HAS.commandes) {
        var csv = C.commandesVersCSV(HAS.commandes), gr = C.formulairesHelloAsso(d, csv);
        h += gr.length ? '<table class="tableau o-table"><thead><tr><th>Formulaire HelloAsso</th><th class="num">Paiements</th><th class="num">Nouveaux</th><th class="num">Total</th><th>À enregistrer comme</th></tr></thead><tbody>' + gr.map(function (g) {
          var c = HAS.choix[g.formulaire] || {objet: g.objet, stageId: g.stageId};
          return '<tr><td>' + esc(g.formulaire) + '<br><small class="compte">' + esc(g.type || '') + '</small></td><td class="num">' + g.lignes.length + '</td><td class="num"><b>' + g.nouvelles + '</b></td><td class="num">' + eur(g.total) + '</td><td><select data-v112-objet="' + esc(g.formulaire) + '">' + O.options({adhesion: 'Adhésions', stage: 'Stage', carte: 'Cartes de séances', don: 'Dons', autre: 'Autres recettes', ignorer: 'Ne pas enregistrer'}, c.objet) + '</select>' +
            (c.objet === 'stage' ? ' <select data-v112-stage-de="' + esc(g.formulaire) + '"><option value="">— quel stage ? —</option>' + d.stages.map(function (s) { return '<option value="' + s.id + '"' + (s.id === c.stageId ? ' selected' : '') + '>' + esc(s.titre) + '</option>'; }).join('') + '</select>' : '') + '</td></tr>';
        }).join('') + '</tbody></table><div class="btns"><button class="btn prim" data-act="v112-ha-enregistrer-paiements">Enregistrer les nouveaux paiements</button></div>' : '<p>Aucun paiement reçu sur la période.</p>';
      }
    } else h += '<p>' + (HA ? 'Pour les récupérer tout seul, reliez HelloAsso dans Réglages › Options (identifiants de l’API). En attendant, ' : '') + 'exportez le fichier des paiements depuis HelloAsso puis importez-le : les paiements sont enregistrés sans doublon.</p><div class="btns"><button class="btn prim" data-act="v15-aller" data-v="paiements" data-s="import">Importer un fichier HelloAsso</button>' + (HA ? '<button class="btn" data-act="v15-aller" data-v="reglages" data-s="options">Relier HelloAsso</button>' : '') + '</div>';
    h += '</div>';
    if (HA && HAS.statut && HAS.statut.configure) {
      var ch = HAS.checkout;
      h += '<div class="section-titre">Paiement immédiat, sur place</div><div class="carte"><p class="compte">Pour une personne présente : HelloAsso ouvre une page de paiement (valable 15 minutes), à remplir sur l’ordinateur ou en scannant le QR code avec son téléphone.</p>' +
        (ch ? '<div class="v112-checkout">' + (ch.paye ? '<p class="v112-ok">✅ Paiement reçu : ' + eur(ch.montant) + ' — enregistré.</p>' : '<div>' + qrSvg(ch.url) + '</div><div><p><b>' + eur(ch.montant) + '</b> — ' + esc(ch.libelle) + '</p><p class="compte">En attente du paiement… (jusqu’à ' + new Date(ch.expire).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'}) + ')</p><div class="btns"><button class="btn" data-act="v112-ha-ouvrir">Ouvrir la page de paiement</button><button class="btn" data-act="v112-ha-verifier">Vérifier maintenant</button><button class="btn" data-act="v112-ha-abandon">Abandonner</button></div></div>') + '</div>' + (ch.paye ? '<div class="btns"><button class="btn" data-act="v112-ha-abandon">Nouveau paiement</button></div>' : '')
        : '<div class="form"><div class="ligne3"><div class="champ"><label for="v112-p-montant">Montant</label><div class="unite"><input id="v112-p-montant" inputmode="decimal"><span>€</span></div></div><div class="champ"><label for="v112-p-objet">Pour</label><select id="v112-p-objet">' + O.options({carte: 'Carte de séances', adhesion: 'Adhésion', stage: 'Stage', individuel: 'Accompagnement', autre: 'Autre'}, 'carte') + '</select></div><div class="champ"><label for="v112-p-adh">Personne</label><select id="v112-p-adh">' + O.optionsAdherents('', true) + '</select></div></div>' +
          '<div class="champ"><label for="v112-p-lib">Libellé</label><input id="v112-p-lib" placeholder="ex. : Carte de 10 séances"></div><div class="btns"><button class="btn prim" data-act="v112-ha-payer">Créer la page de paiement</button></div></div>') + '</div>';
    }
    return h;
  }
  function enregistrerCheckout() {
    var ch = HAS.checkout; if (!ch || ch.paye) return;
    HA.etatPaiement({id: ch.id}).then(function (e) {
      if (!e || !e.ok) { if (e && e.erreur) O.toast(e.erreur, 'bad'); return; }
      if (!e.paye) { if (Date.now() > ch.expire) { clearInterval(HAS.minuterie); O.toast('Le paiement n’a pas été fait dans les 15 minutes.', 'info'); } return; }
      clearInterval(HAS.minuterie); ch.paye = true; ch.montant = e.montant != null ? e.montant : ch.montant;
      O.modifier(function (d) { C.enregistrerCheckout(d, {id: ch.id, montant: ch.montant, date: e.date || O.auj(), objet: ch.objet === 'individuel' ? 'individuel' : ch.objet, adherentId: ch.adherentId, libelle: ch.libelle}); }, 'Paiement HelloAsso reçu et enregistré');
    });
  }

  /* ================== B. Suivi en yoga thérapie ================== */
  var TH = {T: null, cle: null, sel: null, iter: 0, chiffre: '', suivi: '', onglet: 'fiche', derniere: 0, enCours: false};
  function verrouiller(msg) { TH.T = null; TH.cle = null; TH.suivi = ''; if (U.etat.vue === 'therapie') U.rendre(); if (msg) O.toast(msg, 'info'); }
  V.verrouiller = verrouiller;
  setInterval(function () { if (TH.T && Date.now() - TH.derniere > (C.reglages(D()).therapie.verrouMinutes || 10) * 60000) verrouiller('Suivi en yoga thérapie refermé (code redemandé)'); }, 15000);
  document.addEventListener('pointerdown', function () { if (TH.T) TH.derniere = Date.now(); }, true);
  document.addEventListener('keydown', function () { if (TH.T) TH.derniere = Date.now(); }, true);
  /* Toute modification : sur la copie en clair, puis chiffrée et enregistrée */
  function changerT(fn, message) {
    if (!TH.T || TH.enCours) return Promise.resolve(false);
    var copie = JSON.parse(JSON.stringify(TH.T)), res;
    try { res = fn(copie); } catch (e) { O.toast(e.message, 'bad'); return Promise.resolve(false); }
    TH.enCours = true;
    return C.chiffrerTherapie(copie, TH.cle, TH.sel, TH.iter).then(function (ct) {
      TH.enCours = false; TH.T = copie; TH.chiffre = ct.donnees; TH.derniere = Date.now();
      O.modifier(function (d) { d.therapie = ct; }, message);
      return res === undefined ? true : res;
    }).catch(function (e) { TH.enCours = false; O.toast(e.message, 'bad'); return false; });
  }
  V.changerT = changerT;
  function suiviCourant() { return TH.T ? TH.T.suivis.filter(function (s) { return s.id === TH.suivi; })[0] || null : null; }
  function nomSuivi(d, s) { var a = s.adherentId && C.parId(d.adherents, s.adherentId); return a ? (a.prenom + ' ' + a.nom).trim() : s.nom; }
  function courbe(ev) {
    var p = ev.points; if (p.length < 2) return '<p class="compte">La courbe apparaît à partir de deux séances notées.</p>';
    var W = 520, H = 180, m = 28, x = function (i) { return m + i * (W - 2 * m) / (p.length - 1); }, y = function (v) { return H - m - v * (H - 2 * m) / 10; };
    var trace = function (k) { var pts = p.map(function (q, i) { return q[k] == null ? null : x(i) + ',' + y(q[k]); }).filter(Boolean); return pts.length ? '<polyline fill="none" stroke-width="2.5" class="v112-' + k + '" points="' + pts.join(' ') + '"/>' + p.map(function (q, i) { return q[k] == null ? '' : '<circle cx="' + x(i) + '" cy="' + y(q[k]) + '" r="3.5" class="v112-' + k + '"/>'; }).join('') : ''; };
    return '<svg class="v112-courbe" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Ressenti avant et après les séances">' + [0, 5, 10].map(function (v) { return '<line x1="' + m + '" x2="' + (W - m) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="v112-grille"/><text x="4" y="' + (y(v) + 4) + '" class="v112-txt">' + v + '</text>'; }).join('') +
      trace('avant') + trace('apres') + p.map(function (q, i) { return '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle" class="v112-txt">' + q.date.slice(8, 10) + '/' + q.date.slice(5, 7) + '</text>'; }).join('') + '</svg><p class="compte"><span class="v112-leg v112-avant"></span> avant la séance <span class="v112-leg v112-apres"></span> après la séance (0 = très mal, 10 = très bien)</p>';
  }
  function vueTherapie() {
    if (!actif('therapie')) return desactivee('therapie', 'therapie');
    var d = D();
    if (!d.therapie) return '<div class="carte v112-coffre"><h3>Créer le suivi protégé</h3><p>Les suivis en yoga thérapie sont des <b>données de santé</b>. Ils sont chiffrés avec un code que vous choisissez : il n’est enregistré nulle part, ni sur l’ordinateur ni dans les sauvegardes.</p><p class="msg-erreur"><b>Si le code est perdu, les suivis ne peuvent plus être relus.</b> Notez-le en lieu sûr.</p>' +
      '<div class="form"><div class="ligne2"><div class="champ"><label for="v112-code1">Code (6 caractères au moins)</label><input type="password" id="v112-code1" autocomplete="new-password"></div><div class="champ"><label for="v112-code2">Le même, une deuxième fois</label><input type="password" id="v112-code2" autocomplete="new-password"></div></div><div class="btns"><button class="btn prim" data-act="v112-th-creer">Créer</button></div></div></div>';
    if (TH.T && d.therapie.donnees !== TH.chiffre) { resynchroniser(); return '<p class="compte">Mise à jour…</p>'; }
    if (!TH.T) return '<div class="carte v112-coffre"><h3>🔒 Suivi en yoga thérapie</h3><p class="compte">Entrez votre code pour ouvrir les suivis.</p><div class="form"><div class="champ"><label for="v112-code">Code</label><input type="password" id="v112-code" autocomplete="current-password"></div><div class="btns"><button class="btn prim" data-act="v112-th-ouvrir">Ouvrir</button></div></div></div>';
    var s = suiviCourant();
    if (s) return ficheSuivi(d, s);
    var st = C.statsTherapie(TH.T);
    return '<div class="outils-liste"><span class="compte">' + st.actifs + ' suivi(s) en cours · ' + st.seances + ' séance(s) notée(s)' + (st.sansAccord ? ' · <b>' + st.sansAccord + ' sans accord noté</b>' : '') + '</span><span class="esp"></span><button class="btn prim" data-act="v112-th-nouveau">+ Nouveau suivi</button><button class="btn" data-act="v112-th-code">Changer le code</button><button class="btn" data-act="v112-th-verrou">🔒 Refermer</button></div>' +
      (TH.T.suivis.length ? '<div class="cartes-liste yo-grille">' + TH.T.suivis.slice().sort(function (a, b) { return (a.clos - b.clos) || (a.debut < b.debut ? 1 : -1); }).map(function (x) {
        var ev = C.evolutionSuivi(x), der = x.seances[x.seances.length - 1];
        return '<div class="mini" data-act="v112-th-voir" data-id="' + x.id + '"><b>' + esc(nomSuivi(d, x)) + '</b><small class="compte">depuis le ' + dfr(x.debut) + (x.clos ? ' · terminé' : '') + '</small><p>' + esc((x.motif || '').slice(0, 120)) + '</p><div class="tags">' + O.tag(x.seances.length + ' séance(s)', 'info') + (der ? ' ' + O.tag('dernière ' + dfr(der.date), 'neutre') : '') + (ev.gainMoyen != null ? ' ' + O.tag('+' + String(ev.gainMoyen).replace('.', ',') + ' en moyenne', 'ok') : '') + (!x.accord ? ' ' + O.tag('Accord à noter', 'warn') : '') + '</div></div>';
      }).join('') + '</div>' : '<div class="carte vide"><div class="gros">🌱</div><p>Aucun suivi pour l’instant.</p></div>') +
      '<p class="compte v112-note">Repères de pratique, pas un dossier médical : la personne garde son suivi médical et ses traitements.</p>';
  }
  function ficheSuivi(d, s) {
    var o = TH.onglet, ev = C.evolutionSuivi(s), nom = nomSuivi(d, s);
    var tete = '<div class="outils-liste"><button class="btn" data-act="v112-th-liste">← Tous les suivis</button><h3 class="v112-nom">' + esc(nom) + '</h3><span class="compte">depuis le ' + dfr(s.debut) + '</span><span class="esp"></span><button class="btn" data-act="v112-th-verrou">🔒 Refermer</button></div>' +
      '<div class="onglets">' + [['fiche', 'Fiche'], ['seances', 'Séances (' + s.seances.length + ')'], ['programme', 'Programme à la maison'], ['bilan', 'Bilan']].map(function (x) { return '<button data-act="v112-th-onglet" data-o="' + x[0] + '" class="' + (o === x[0] ? 'actif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (o === 'seances') return tete + '<div class="carte"><h3>Nouvelle séance</h3><div class="form v112-form-seance"><div class="ligne3"><div class="champ"><label for="v112-se-date">Date</label><input type="date" id="v112-se-date" value="' + O.auj() + '"></div><div class="champ"><label for="v112-se-duree">Durée (min)</label><input id="v112-se-duree" inputmode="numeric" value="60"></div><div class="champ"><label>Ressenti (0 à 10)</label><div class="v112-notes"><input id="v112-se-avant" inputmode="numeric" placeholder="avant" aria-label="Ressenti avant"><input id="v112-se-apres" inputmode="numeric" placeholder="après" aria-label="Ressenti après"></div></div></div>' +
      '<div class="champ"><label for="v112-se-travail">Ce qui a été travaillé</label><textarea id="v112-se-travail" rows="2"></textarea></div><div class="ligne2"><div class="champ"><label for="v112-se-rem">Remarques, ressentis exprimés</label><textarea id="v112-se-rem" rows="2"></textarea></div><div class="champ"><label for="v112-se-prep">À préparer pour la prochaine fois</label><textarea id="v112-se-prep" rows="2"></textarea></div></div><div class="btns"><button class="btn prim" data-act="v112-th-seance">Ajouter la séance</button></div></div></div>' +
      (s.seances.length ? '<table class="tableau o-table"><thead><tr><th>Date</th><th>Travaillé</th><th class="num">Avant</th><th class="num">Après</th><th>À préparer</th><th></th></tr></thead><tbody>' + s.seances.slice().reverse().map(function (x) { return '<tr><td>' + dfr(x.date) + '<br><small class="compte">' + x.duree + ' min</small></td><td>' + esc(x.travail) + (x.remarques ? '<br><small class="compte">' + esc(x.remarques) + '</small>' : '') + '</td><td class="num">' + (x.avant == null ? '—' : x.avant) + '</td><td class="num">' + (x.apres == null ? '—' : x.apres) + '</td><td>' + esc(x.aPreparer) + '</td><td><button class="btn petit dang" data-act="v112-th-suppr-seance" data-id="' + x.id + '" aria-label="Retirer">✕</button></td></tr>'; }).join('') + '</tbody></table>' : '');
    if (o === 'programme') {
      var Y = window.CDS_YOGA, F = window.CDS_FICHES || [];
      var choix = '<optgroup label="Postures">' + (Y ? Y.ASANAS.map(function (a) { return '<option value="asana|' + a.id + '|' + esc(a.nom + ' (' + a.sanskrit + ')') + '">' + esc(a.nom) + '</option>'; }).join('') : '') + '</optgroup><optgroup label="Souffle">' + (Y ? Y.PRANAYAMA.map(function (a) { return '<option value="pranayama|' + a.id + '|' + esc(a.nom) + '">' + esc(a.nom) + '</option>'; }).join('') : '') + '</optgroup><optgroup label="Fiches">' + F.map(function (f) { return '<option value="fiche|' + f.id + '|' + esc(f.titre) + '">' + esc(f.titre) + '</option>'; }).join('') + '</optgroup><option value="libre||">Consigne libre…</option>';
      return tete + '<div class="grille g2"><div class="carte"><h3>Ajouter</h3><div class="form"><div class="champ"><label for="v112-pg-choix">Quoi</label><select id="v112-pg-choix">' + choix + '</select></div><div class="champ"><label for="v112-pg-titre">Titre (consigne libre)</label><input id="v112-pg-titre" placeholder="ex. : marcher 10 minutes en conscience"></div><div class="ligne2"><div class="champ"><label for="v112-pg-min">Minutes</label><input id="v112-pg-min" inputmode="numeric" value="5"></div><div class="champ"><label for="v112-pg-cons">Consigne</label><input id="v112-pg-cons" placeholder="ex. : 5 respirations de chaque côté"></div></div><div class="btns"><button class="btn prim" data-act="v112-th-prog-ajouter">Ajouter au programme</button></div></div>' +
        '<div class="champ"><label for="v112-pg-freq">Fréquence</label><input id="v112-pg-freq" data-v112-prog="frequence" value="' + esc(s.programme.frequence) + '" placeholder="ex. : 3 fois par semaine, le matin"></div><div class="champ"><label for="v112-pg-cons2">Conseils</label><textarea id="v112-pg-cons2" data-v112-prog="conseils" rows="3">' + esc(s.programme.conseils) + '</textarea></div></div>' +
        '<div class="carte"><h3>Le programme — ' + C.dureeProgramme(s) + ' min</h3>' + (s.programme.items.length ? '<ol class="v112-prog">' + s.programme.items.map(function (x) { return '<li><b>' + esc(x.titre) + '</b>' + (x.minutes ? ' — ' + x.minutes + ' min' : '') + (x.consigne ? '<br><small>' + esc(x.consigne) + '</small>' : '') + ' <button class="btn petit dang" data-act="v112-th-prog-retirer" data-id="' + x.id + '" aria-label="Retirer">✕</button></li>'; }).join('') + '</ol>' : '<p class="compte">Vide pour l’instant.</p>') +
        '<div class="btns"><button class="btn" data-act="v112-th-prog-pdf">Programme (PDF)</button><button class="btn" data-act="v112-th-prog-copier">Copier</button>' + (window.CarnetV18 ? '<button class="btn" data-act="v112-th-prog-wa">WhatsApp</button>' : '') + '</div></div></div>';
    }
    if (o === 'bilan') return tete + '<div class="grille g2"><div class="carte"><h3>Évolution du ressenti</h3>' + courbe(ev) + '</div><div class="carte"><h3>En chiffres</h3><div class="kv"><span>Séances</span><span>' + ev.seances + '</span><span>Ressenti moyen avant</span><span>' + (ev.moyenneAvant == null ? '—' : String(ev.moyenneAvant).replace('.', ',') + ' / 10') + '</span><span>Gain moyen par séance</span><span>' + (ev.gainMoyen == null ? '—' : (ev.gainMoyen >= 0 ? '+' : '') + String(ev.gainMoyen).replace('.', ',')) + '</span><span>Tendance (3 dernières / 3 premières)</span><span>' + (ev.tendance == null ? 'à partir de 4 séances' : (ev.tendance >= 0 ? '+' : '') + String(ev.tendance).replace('.', ',')) + '</span></div>' +
      '<div class="btns"><button class="btn prim" data-act="v112-th-bilan-pdf">Bilan à remettre (PDF)</button><button class="btn" data-act="v112-th-clore">' + (s.clos ? 'Rouvrir le suivi' : 'Terminer l’accompagnement') + '</button><button class="btn dang" data-act="v112-th-effacer">Effacer ce suivi</button></div><p class="compte">« Effacer » supprime définitivement le suivi (à faire à la fin de l’accompagnement si la personne le souhaite).</p></div></div>';
    return tete + '<div class="carte"><div class="form v112-fiche">' + (s.adherentId ? '' : '<div class="champ"><label for="v112-f-nom">Personne</label><input id="v112-f-nom" data-v112-f="nom" value="' + esc(s.nom) + '"></div>') +
      '<div class="champ"><label for="v112-f-motif">Motif de la demande (dans ses mots)</label><textarea id="v112-f-motif" data-v112-f="motif" rows="3">' + esc(s.motif) + '</textarea></div><div class="champ"><label for="v112-f-obj">Objectifs de l’accompagnement</label><textarea id="v112-f-obj" data-v112-f="objectifs" rows="3">' + esc(s.objectifs) + '</textarea></div>' +
      '<div class="champ"><label for="v112-f-ci">Précautions et contre-indications signalées</label><textarea id="v112-f-ci" data-v112-f="contreIndications" rows="2">' + esc(s.contreIndications) + '</textarea></div><div class="ligne2"><div class="champ"><label for="v112-f-debut">Début</label><input type="date" id="v112-f-debut" data-v112-f="debut" value="' + esc(s.debut) + '"></div>' +
      '<label class="coche"><input type="checkbox" data-v112-f="accord"' + (s.accord ? ' checked' : '') + '> La personne est d’accord pour ce suivi écrit' + (s.accordDate ? ' (noté le ' + dfr(s.accordDate) + ')' : '') + '</label></div><p class="compte">Enregistré à la sortie de chaque champ.</p></div></div>';
  }
  function resynchroniser() {
    if (TH.enCours) return; TH.enCours = true;
    var ct = D().therapie;
    var fin = function () { TH.enCours = false; U.rendre(); };
    if (!ct || !TH.cle) { TH.enCours = false; verrouiller(); return; }
    (function () {
      try { var c = window.crypto; var iv = Uint8Array.from(atob(ct.iv), function (x) { return x.charCodeAt(0); }), data = Uint8Array.from(atob(ct.donnees), function (x) { return x.charCodeAt(0); }); return c.subtle.decrypt({name: 'AES-GCM', iv: iv}, TH.cle, data); } catch (e) { return Promise.reject(e); }
    })().then(function (b) { TH.T = C.verifierTherapie(JSON.parse(new TextDecoder().decode(b))); TH.chiffre = ct.donnees; fin(); }).catch(function () { TH.enCours = false; verrouiller('Le code a changé : entrez-le à nouveau'); });
  }
  function versPDF(nom, titre, blocs) { if (!O.horsCadre() || !S) return; S.exports.exporterPDF(nom, titre, blocs); }
  function prenomDe(d, s) { var a = s.adherentId && C.parId(d.adherents, s.adherentId); return a ? a.prenom : String(s.nom || '').split(' ')[0]; }
  function telDe(d, s) { var a = s.adherentId && C.parId(d.adherents, s.adherentId); return a ? a.tel || '' : ''; }

  /* ================== C. Mon assistant ================== */
  var IA = {tache: 'annonce', v: {}, resultat: '', etiquette: '', enCours: false, voir: false};
  var CHAMPS_IA = {
    stage: function (v) { return '<div class="champ"><label for="v112-ia-stage">Stage</label><select id="v112-ia-stage" data-ia="stage"><option value="">— choisir —</option>' + D().stages.slice().sort(function (a, b) { return a.debut < b.debut ? 1 : -1; }).map(function (s) { return '<option value="' + s.id + '"' + (v.stage === s.id ? ' selected' : '') + '>' + esc(s.titre) + ' — ' + dfr(s.debut) + '</option>'; }).join('') + '</select></div>'; },
    canal: function (v) { return '<div class="champ"><label for="v112-ia-canal">Pour</label><select id="v112-ia-canal" data-ia="canal">' + O.options({whatsapp: 'WhatsApp', mail: 'E-mail', site: 'Le site', reseaux: 'Facebook / Instagram'}, v.canal || 'whatsapp') + '</select></div>'; },
    longueur: function (v) { return '<div class="champ"><label for="v112-ia-long">Longueur</label><select id="v112-ia-long" data-ia="longueur">' + O.options({court: 'Court', moyen: 'Moyen', long: 'Développé'}, v.longueur || 'court') + '</select></div>'; },
    sujet: function (v) { return '<div class="champ"><label for="v112-ia-sujet">Sujet</label><input id="v112-ia-sujet" data-ia="sujet" value="' + esc(v.sujet || '') + '" placeholder="ex. : pas de cours le 25 décembre"></div>'; },
    theme: function (v) { return '<div class="champ"><label for="v112-ia-theme">Thème</label><input id="v112-ia-theme" data-ia="theme" value="' + esc(v.theme || '') + '" placeholder="ex. : ancrage, dos, sommeil, saison d’hiver"></div>'; },
    duree: function (v) { return '<div class="champ"><label for="v112-ia-duree">Durée (min)</label><select id="v112-ia-duree" data-ia="duree">' + O.options({45: '45', 60: '60', 75: '75', 90: '90'}, String(v.duree || 75)) + '</select></div>'; },
    public: function (v) { return '<div class="champ"><label for="v112-ia-public">Public</label><input id="v112-ia-public" data-ia="public" value="' + esc(v.public || '') + '" placeholder="ex. : débutants, seniors, groupe mixte"></div>'; },
    question: function (v) { return '<div class="champ"><label for="v112-ia-q">Question</label><textarea id="v112-ia-q" data-ia="question" rows="3">' + esc(v.question || '') + '</textarea></div>'; },
    destinataire: function (v) { return '<div class="champ"><label for="v112-ia-dest">Destinataire</label><input id="v112-ia-dest" data-ia="destinataire" value="' + esc(v.destinataire || '') + '" placeholder="ex. : mairie de Noyers-sur-Jabron"></div>'; },
    texte: function (v) { return '<div class="champ"><label for="v112-ia-texte">Votre texte</label><textarea id="v112-ia-texte" data-ia="texte" rows="6">' + esc(v.texte || '') + '</textarea></div>'; },
    consigne: function (v) { return '<div class="champ"><label for="v112-ia-cons">Ce qu’il faut faire</label><select id="v112-ia-cons" data-ia="consigne">' + O.options({corriger: 'Corriger les fautes', raccourcir: 'Raccourcir', clair: 'Plus clair', chaleureux: 'Plus chaleureux', formel: 'Plus formel'}, v.consigne || 'corriger') + '</select></div>'; }
  };
  function iaDisponible() { return !!(S && S.ia && (S.ia.reglages().cle || (window.claude && window.claude.complete))); }
  function vueAssistant() {
    if (!actif('assistant')) return desactivee('assistant', 'assistant');
    var t = C.tacheIA(IA.tache) || C.TACHES_IA[0], v = IA.v;
    var h = '<div class="v112-ia"><div class="v112-taches">' + C.TACHES_IA.map(function (x) { return '<button class="tuile' + (x.id === t.id ? ' actif' : '') + '" data-act="v112-ia-tache" data-id="' + x.id + '"><b>' + esc(x.titre) + '</b><span>' + esc(x.aide) + '</span></button>'; }).join('') + '</div>' +
      '<div class="carte v112-ia-corps"><h3>' + esc(t.titre) + '</h3><div class="form">' + t.champs.map(function (c) { return CHAMPS_IA[c](v); }).join('') + '</div>' +
      '<div class="btns"><button class="btn prim" data-act="v112-ia-demander"' + (IA.enCours ? ' disabled' : '') + '>' + (IA.enCours ? 'L’assistant réfléchit…' : (iaDisponible() ? 'Demander à l’assistant' : 'Proposer un texte')) + '</button><button class="btn" data-act="v112-ia-modele">Modèle tout prêt (sans IA)</button><button class="btn petit" data-act="v112-ia-voir">' + (IA.voir ? 'Masquer' : 'Voir') + ' ce qui est envoyé</button></div>' +
      (IA.voir ? '<pre class="v112-envoi">' + esc((function () { try { return C.promptIA(D(), t.id, v); } catch (e) { return e.message; } })()) + '</pre>' : '') +
      '<p class="compte">' + (iaDisponible() ? 'Envoyé à l’IA : l’association, les cours et les stages à venir — jamais les noms des adhérents ni les données de santé. Relisez toujours avant d’envoyer.' : 'Pas de clé IA : l’assistant propose des modèles tout prêts. Pour qu’il rédige vraiment, ajoutez une clé Gemini gratuite (Réglages › Options › Mon assistant).') + '</p>' +
      (IA.resultat ? '<div class="v112-res"><textarea id="v112-ia-res" rows="12" aria-label="Texte proposé">' + esc(IA.resultat) + '</textarea><small class="compte">' + esc(IA.etiquette) + '</small><div class="btns"><button class="btn" data-act="v112-ia-copier">Copier</button>' + (window.CarnetV18 ? '<button class="btn" data-act="v112-ia-wa">WhatsApp</button>' : '') + (window.PUBLIER ? '<button class="btn" data-act="v112-ia-publier">Publier sur le site ou les réseaux</button>' : '') + '<button class="btn" data-act="v112-ia-retravailler">Retravailler ce texte</button></div></div>' : '') + '</div></div>';
    return h;
  }
  function lireIA() { document.querySelectorAll('#vue [data-ia]').forEach(function (el) { IA.v[el.dataset.ia] = el.value; }); }

  /* ================== Vues, menus, actions ================== */
  U.ajouterVue('enligne', 'Paiement en ligne', vueEnLigne, function (z) { if (HA && !HAS.statut && actif('helloasso')) haStatut().then(function () { if (U.etat.vue === 'enligne') U.rendre(); }); });
  U.ajouterVue('therapie', 'Suivi en yoga thérapie', vueTherapie, function (z) { var c = z.querySelector('#v112-code'); if (c) { c.focus(); c.onkeydown = function (e) { if (e.key === 'Enter') U.actions['v112-th-ouvrir'](); }; } });
  U.ajouterVue('assistant', 'Mon assistant', vueAssistant, function () {});
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.closest || !t.closest('#vue')) return;
    if (t.dataset.v112Stage) { var id = t.dataset.v112Stage, url = t.value; if (!O.modifier(function (d) { C.lienStageHelloAsso(d, id, url); }, 'Lien du stage enregistré')) t.value = (C.parId(D().stages, id) || {}).helloassoLien || ''; }
    if (t.dataset.v112Objet) { var f = t.dataset.v112Objet; HAS.choix[f] = Object.assign({}, HAS.choix[f] || {}, {objet: t.value}); U.rendre(); }
    if (t.dataset.v112StageDe) { var f2 = t.dataset.v112StageDe; HAS.choix[f2] = Object.assign({objet: 'stage'}, HAS.choix[f2] || {}, {stageId: t.value}); }
    if (t.dataset.v112F) { var k = t.dataset.v112F, val = t.type === 'checkbox' ? t.checked : t.value, sid = TH.suivi; changerT(function (T) { var x = {}; x[k] = val; C.majSuivi(T, sid, x); }); }
    if (t.dataset.v112Prog) { var k2 = t.dataset.v112Prog, v2 = t.value, sid2 = TH.suivi; changerT(function (T) { var x = {}; x[k2] = v2; C.reglerProgramme(T, sid2, x); }); }
    if (t.dataset.ia) { IA.v[t.dataset.ia] = t.value; }
  });
  function nouvelUtilisateurSuivi() {
    var d = D();
    O.ouvrirDetail('Nouveau suivi en yoga thérapie', '<div class="form"><div class="champ"><label for="v112-n-adh">Adhérent(e)</label><select id="v112-n-adh">' + O.optionsAdherents('', true) + '</select></div><div class="champ"><label for="v112-n-nom">ou personne non adhérente</label><input id="v112-n-nom" placeholder="Prénom et nom"></div>' +
      '<div class="champ"><label for="v112-n-motif">Motif de la demande</label><textarea id="v112-n-motif" rows="3"></textarea></div><label class="coche"><input type="checkbox" id="v112-n-accord"> La personne est d’accord pour ce suivi écrit</label><div class="btns"><button class="btn prim" data-act="v112-th-creer-suivi">Créer le suivi</button></div></div>');
    void d;
  }
  U.ajouterActions({
    'v112-option': function (el) { var k = el.dataset.k; if (O.modifier(function (d) { C.regler(d, 'options.' + k, true); }, C.OPTIONS[k].titre + ' activé')) { appliquerOptions(); U.aller(el.dataset.vue); } },
    /* HelloAsso : liaison */
    'v112-ha-enregistrer': function () {
      if (!HA) return;
      HA.identifiants({clientId: document.getElementById('v112-ha-id').value, clientSecret: document.getElementById('v112-ha-sec').value, organisation: document.getElementById('v112-ha-org').value, essai: document.getElementById('v112-ha-essai').checked})
        .then(function (r) { if (r && r.ok) { O.toast('Identifiants HelloAsso enregistrés (chiffrés)', 'ok'); document.getElementById('v112-ha-sec').value = ''; document.getElementById('v112-ha-id').value = ''; haStatut(); } else O.toast((r && r.erreur) || 'Erreur', 'bad'); });
    },
    'v112-ha-tester': function () { if (!HA) return; HA.tester().then(function (r) { O.toast(r && r.ok ? 'HelloAsso répond : liaison correcte' + (r.essai ? ' (mode essai)' : '') : (r && r.erreur) || 'Erreur', r && r.ok ? 'ok' : 'bad'); }); },
    'v112-ha-effacer': function () { if (!HA) return; HA.effacer().then(function () { HAS.statut = null; O.toast('Identifiants HelloAsso effacés', 'ok'); haStatut(); }); },
    'v112-ha-recuperer': function (el) {
      var d = D(), depuis = d.helloasso && d.helloasso.derniere ? C.ajouterJours(d.helloasso.derniere, -30) : C.saisonDebut ? C.saisonDebut(C.saison(O.auj())) : C.ajouterJours(O.auj(), -365);
      el.disabled = true; el.textContent = 'Récupération…';
      HA.commandes({depuis: depuis}).then(function (r) { if (!r || !r.ok) { O.toast((r && r.erreur) || 'Erreur', 'bad'); U.rendre(); return; } HAS.commandes = r.commandes; HAS.choix = {}; O.toast(r.commandes.length + ' paiement(s) lu(s) sur HelloAsso' + (r.tronque ? ' (les plus anciens seulement : relancez)' : ''), 'ok'); U.rendre(); });
    },
    'v112-ha-enregistrer-paiements': function () {
      var res; if (O.modifier(function (d) { res = C.synchroniserHelloAsso(d, HAS.commandes, HAS.choix); }, null)) {
        O.toast(res.paiements + ' paiement(s) enregistré(s)' + (res.adherentsCrees ? ', ' + res.adherentsCrees + ' nouvelle(s) fiche(s)' : '') + (res.doublons ? ', ' + res.doublons + ' déjà connu(s)' : '') + (res.ignores ? ', ' + res.ignores + ' laissé(s) de côté' : ''), 'ok');
        HAS.commandes = null; U.rendre();
      }
    },
    'v112-ha-payer': function () {
      var d = D(), adh = document.getElementById('v112-p-adh').value, a = adh && C.parId(d.adherents, adh), corps;
      try { corps = C.corpsCheckout(d, {montant: document.getElementById('v112-p-montant').value, libelle: document.getElementById('v112-p-lib').value || ({carte: 'Carte de séances', adhesion: 'Adhésion', stage: 'Stage', individuel: 'Accompagnement', autre: 'Paiement'}[document.getElementById('v112-p-objet').value]), ref: 'immediat', payeur: a ? {prenom: a.prenom, nom: a.nom, email: a.mail} : null}); } catch (e) { O.toast(e.message, 'bad'); return; }
      HA.paiement(corps).then(function (r) {
        if (!r || !r.ok) { O.toast((r && r.erreur) || 'Erreur', 'bad'); return; }
        HAS.checkout = {id: r.id, url: r.url, expire: r.expire, montant: corps.totalAmount / 100, libelle: corps.itemName, objet: document.getElementById('v112-p-objet').value, adherentId: adh, paye: false};
        clearInterval(HAS.minuterie); HAS.minuterie = setInterval(enregistrerCheckout, 5000); U.rendre();
      });
    },
    'v112-ha-ouvrir': function () { if (HAS.checkout) HA.ouvrir(HAS.checkout.url); },
    'v112-ha-verifier': function () { enregistrerCheckout(); },
    'v112-ha-abandon': function () { clearInterval(HAS.minuterie); HAS.checkout = null; U.rendre(); },
    /* Suivi */
    'v112-th-creer': function () {
      var a = document.getElementById('v112-code1').value, b = document.getElementById('v112-code2').value;
      try { C.verifierCodeTherapie(a); if (a !== b) throw new Error('Les deux codes ne sont pas identiques'); } catch (e) { O.toast(e.message, 'bad'); return; }
      var sel = C.nouveauSel(), T = C.therapieVide();
      C.cleTherapie(a, sel).then(function (cle) { return C.chiffrerTherapie(T, cle, sel).then(function (ct) { TH.T = T; TH.cle = cle; TH.sel = sel; TH.iter = ct.iter; TH.chiffre = ct.donnees; TH.derniere = Date.now(); O.modifier(function (d) { d.therapie = ct; }, 'Suivi protégé créé : gardez votre code en lieu sûr'); }); }).catch(function (e) { O.toast(e.message, 'bad'); });
    },
    'v112-th-ouvrir': function () {
      var c = document.getElementById('v112-code'); if (!c) return; var code = c.value;
      C.ouvrirTherapie(D().therapie, code).then(function (o) { TH.T = o.T; TH.cle = o.cle; TH.sel = o.sel; TH.iter = o.iter; TH.chiffre = D().therapie.donnees; TH.derniere = Date.now(); U.rendre(); }).catch(function (e) { O.toast(e.message, 'bad'); c.value = ''; c.focus(); });
    },
    'v112-th-verrou': function () { verrouiller(); },
    'v112-th-code': function () {
      O.ouvrirDetail('Changer le code', '<div class="form"><div class="champ"><label for="v112-cc1">Nouveau code</label><input type="password" id="v112-cc1" autocomplete="new-password"></div><div class="champ"><label for="v112-cc2">Le même, une deuxième fois</label><input type="password" id="v112-cc2" autocomplete="new-password"></div><div class="btns"><button class="btn prim" data-act="v112-th-code-ok">Changer</button></div></div>');
    },
    'v112-th-code-ok': function () {
      var a = document.getElementById('v112-cc1').value, b = document.getElementById('v112-cc2').value;
      try { C.verifierCodeTherapie(a); if (a !== b) throw new Error('Les deux codes ne sont pas identiques'); } catch (e) { O.toast(e.message, 'bad'); return; }
      var sel = C.nouveauSel();
      C.cleTherapie(a, sel).then(function (cle) { return C.chiffrerTherapie(TH.T, cle, sel).then(function (ct) { TH.cle = cle; TH.sel = sel; TH.iter = ct.iter; TH.chiffre = ct.donnees; O.fermerDetail(true); O.modifier(function (d) { d.therapie = ct; }, 'Code changé'); }); }).catch(function (e) { O.toast(e.message, 'bad'); });
    },
    'v112-th-nouveau': nouvelUtilisateurSuivi,
    'v112-th-creer-suivi': function () {
      var adh = document.getElementById('v112-n-adh').value, nom = document.getElementById('v112-n-nom').value, motif = document.getElementById('v112-n-motif').value, accord = document.getElementById('v112-n-accord').checked;
      var a = adh && C.parId(D().adherents, adh);
      changerT(function (T) { return C.nouveauSuivi(T, {adherentId: adh, nom: a ? (a.prenom + ' ' + a.nom).trim() : nom, motif: motif, accord: accord}); }, 'Suivi créé').then(function (s) { if (s) { O.fermerDetail(true); TH.suivi = s.id; TH.onglet = 'fiche'; U.rendre(); } });
    },
    'v112-th-voir': function (el) { TH.suivi = el.dataset.id; TH.onglet = 'fiche'; U.rendre(); },
    'v112-th-liste': function () { TH.suivi = ''; U.rendre(); },
    'v112-th-onglet': function (el) { TH.onglet = el.dataset.o; U.rendre(); },
    'v112-th-seance': function () {
      var g = function (id) { return document.getElementById(id).value; }, sid = TH.suivi;
      changerT(function (T) { C.ajouterSeanceTherapie(T, sid, {date: g('v112-se-date'), duree: g('v112-se-duree'), avant: g('v112-se-avant'), apres: g('v112-se-apres'), travail: g('v112-se-travail'), remarques: g('v112-se-rem'), aPreparer: g('v112-se-prep')}); }, 'Séance ajoutée');
    },
    'v112-th-suppr-seance': function (el) { var sid = TH.suivi; changerT(function (T) { C.retirerSeanceTherapie(T, sid, el.dataset.id); }, 'Séance retirée'); },
    'v112-th-prog-ajouter': function () {
      var c = document.getElementById('v112-pg-choix').value.split('|'), sid = TH.suivi, titre = c[0] === 'libre' ? document.getElementById('v112-pg-titre').value : c.slice(2).join('|');
      changerT(function (T) { C.ajouterAuProgramme(T, sid, {type: c[0], ref: c[1], titre: titre, minutes: document.getElementById('v112-pg-min').value, consigne: document.getElementById('v112-pg-cons').value}); }, 'Ajouté au programme');
    },
    'v112-th-prog-retirer': function (el) { var sid = TH.suivi; changerT(function (T) { C.retirerDuProgramme(T, sid, el.dataset.id); }); },
    'v112-th-prog-copier': function () { var d = D(), s = suiviCourant(); if (s) O.copier(C.texteProgramme(s, prenomDe(d, s))); },
    'v112-th-prog-wa': function () { var d = D(), s = suiviCourant(); if (s) CarnetV18.ouvrir(telDe(d, s), C.texteProgramme(s, prenomDe(d, s))); },
    'v112-th-prog-pdf': function () {
      var d = D(), s = suiviCourant(); if (!s) return;
      versPDF('programme-maison', 'Ma pratique à la maison — ' + nomSuivi(d, s), [{texte: (s.programme.frequence ? 'Quand : ' + s.programme.frequence + '. ' : '') + 'Durée : environ ' + C.dureeProgramme(s) + ' minutes.'}].concat(s.programme.items.map(function (x, i) { return {texte: (i + 1) + '. ' + x.titre + (x.minutes ? ' — ' + x.minutes + ' min' : '') + (x.consigne ? ' : ' + x.consigne : '')}; })).concat(s.programme.conseils ? [{titre: 'Conseils'}, {texte: s.programme.conseils}] : []).concat([{texte: 'Écoutez vos sensations : si une posture provoque une douleur, arrêtez-la et parlons-en à la prochaine séance. — ' + (d.asso.responsable || '')}]));
    },
    'v112-th-bilan-pdf': function () {
      var d = D(), s = suiviCourant(); if (!s) return; var ev = C.evolutionSuivi(s);
      versPDF('bilan-accompagnement', 'Bilan d’accompagnement en yoga thérapie — ' + nomSuivi(d, s), [
        {texte: 'Accompagnement depuis le ' + dfr(s.debut) + (s.fin ? ' jusqu’au ' + dfr(s.fin) : '') + ' — ' + ev.seances + ' séance(s).'},
        {titre: 'Objectifs'}, {texte: s.objectifs || '—'},
        {titre: 'Ressenti (0 à 10)'}, {tableau: {colonnes: [{cle: 'date', titre: 'Séance'}, {cle: 'avant', titre: 'Avant'}, {cle: 'apres', titre: 'Après'}], lignes: ev.points.map(function (p) { return {date: dfr(p.date), avant: p.avant == null ? '—' : String(p.avant), apres: p.apres == null ? '—' : String(p.apres)}; })}},
        {texte: 'Gain moyen par séance : ' + (ev.gainMoyen == null ? '—' : String(ev.gainMoyen).replace('.', ',')) + (ev.tendance != null ? ' · évolution du ressenti avant séance : ' + (ev.tendance >= 0 ? '+' : '') + String(ev.tendance).replace('.', ',') : '')},
        {titre: 'Pratique à la maison'}, {texte: s.programme.items.map(function (x) { return x.titre + (x.minutes ? ' (' + x.minutes + ' min)' : ''); }).join(' · ') || '—'},
        {texte: 'Ce bilan décrit une pratique de yoga ; il ne remplace pas un avis médical. — ' + (d.asso.responsable || '')}]);
    },
    'v112-th-clore': function () { var s = suiviCourant(), sid = TH.suivi; if (s) changerT(function (T) { C.majSuivi(T, sid, {clos: !s.clos}); }, s.clos ? 'Suivi rouvert' : 'Accompagnement terminé'); },
    'v112-th-effacer': function (el) {
      if (!el.dataset.sur) { el.dataset.sur = '1'; el.textContent = 'Cliquer encore pour effacer définitivement'; return; }
      var sid = TH.suivi; changerT(function (T) { C.effacerSuivi(T, sid); }, 'Suivi effacé').then(function (ok) { if (ok) { TH.suivi = ''; U.rendre(); } });
    },
    /* Assistant */
    'v112-ia-tache': function (el) { lireIA(); IA.tache = el.dataset.id; IA.resultat = ''; U.rendre(); },
    'v112-ia-voir': function () { lireIA(); IA.voir = !IA.voir; U.rendre(); },
    'v112-ia-modele': function () { lireIA(); try { IA.resultat = C.modeleIA(D(), IA.tache, IA.v); IA.etiquette = '📚 modèle tout prêt du logiciel — à compléter'; } catch (e) { O.toast(e.message, 'bad'); } U.rendre(); },
    'v112-ia-demander': function () {
      lireIA(); var p;
      try { p = C.promptIA(D(), IA.tache, IA.v); } catch (e) { O.toast(e.message, 'bad'); return; }
      if (!iaDisponible()) { IA.resultat = C.modeleIA(D(), IA.tache, IA.v); IA.etiquette = '📚 modèle tout prêt du logiciel (pas de clé IA) — à compléter'; U.rendre(); return; }
      IA.enCours = true; U.rendre();
      S.ia.demander(p, {contexte: null}).then(function (r) { IA.resultat = r.texte; IA.etiquette = r.etiquette; })
        .catch(function (e) { IA.resultat = C.modeleIA(D(), IA.tache, IA.v); IA.etiquette = 'IA indisponible (' + e.message + ') : modèle tout prêt du logiciel, à compléter'; })
        .then(function () { IA.enCours = false; if (U.etat.vue === 'assistant') U.rendre(); });
    },
    'v112-ia-copier': function () { O.copier(document.getElementById('v112-ia-res').value); },
    'v112-ia-wa': function () { CarnetV18.ouvrir('', document.getElementById('v112-ia-res').value); },
    'v112-ia-publier': function () { var t = document.getElementById('v112-ia-res').value; PUBLIER.nouveau({titre: (C.tacheIA(IA.tache) || {}).titre || 'Publication', texte: t, hashtags: '#yoga #hathayoga'}); PUBLIER.majVersions(true); U.etat.sous.publier = 'nouvelle'; U.aller('publier'); },
    'v112-ia-retravailler': function () { IA.v = {texte: document.getElementById('v112-ia-res').value, consigne: 'clair'}; IA.tache = 'ameliorer'; IA.resultat = ''; U.rendre(); }
  });
  /* À l'ouverture : nouveaux paiements HelloAsso ? (application de bureau, option cochée, liaison faite) */
  setTimeout(function () {
    if (!HA || !actif('helloasso') || !C.reglages(D()).helloasso.auto) return;
    haStatut().then(function (s) {
      if (!s || !s.configure) return;
      var d = D(), depuis = d.helloasso && d.helloasso.derniere ? C.ajouterJours(d.helloasso.derniere, -30) : C.ajouterJours(O.auj(), -90);
      HA.commandes({depuis: depuis}).then(function (r) {
        if (!r || !r.ok) return; var n = C.formulairesHelloAsso(D(), C.commandesVersCSV(r.commandes)).reduce(function (t, g) { return t + g.nouvelles; }, 0);
        if (n) { HAS.commandes = r.commandes; O.toast(n + ' nouveau(x) paiement(s) HelloAsso à enregistrer (Paiement en ligne)', 'info'); }
      });
    });
  }, 6000);
  if (S && S.recherche && S.recherche.commande) {
    S.recherche.commande('Mon assistant (rédiger une annonce, un message…)', function () { U.aller('assistant'); });
    S.recherche.commande('Paiement en ligne HelloAsso', function () { U.aller('enligne'); });
    S.recherche.commande('Suivi en yoga thérapie', function () { U.aller('therapie'); });
  }
  if (V15 && V15.AIDE) {
    V15.AIDE.enligne = ['Collez les liens de vos formulaires HelloAsso (adhésion, stages) : ils sont ajoutés aux messages, aux confirmations et au QR code des flyers.', 'Les paiements reçus se récupèrent tout seuls (application de bureau, liaison dans Réglages › Options) ou en important le fichier exporté de HelloAsso. Jamais de doublon.'];
    V15.AIDE.therapie = ['Les suivis sont chiffrés avec votre code : sans lui, ils ne peuvent pas être relus.', 'Fiche, séances avec ressenti avant/après, programme à la maison, bilan en PDF.'];
    V15.AIDE.assistant = ['Choisissez ce que vous voulez faire, remplissez les champs, puis « Demander à l’assistant ».', 'Relisez toujours le texte avant de l’envoyer. Sans clé IA, des modèles tout prêts sont proposés.'];
  }
})();
