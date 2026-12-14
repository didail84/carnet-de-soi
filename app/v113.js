/*
 * Un chemin vers Soi — 1.13.0 : rubrique « Inscriptions Google Sheet » (option à cocher)
 *   Inscriptions : relire la feuille, réservations reconnues, lignes à vérifier, lignes effacées
 *   Envoyer par WhatsApp : lien de la feuille + places de la semaine, au groupe, à une ou plusieurs personnes
 *   Places dans la feuille : tableau des places restantes, écrit dans un onglet à part (option)
 *   Liaison et colonnes : lien, compte Google (application de bureau), format, colonnes, fichier ou copier-coller
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS;
  if (!U || !C || !C.OPTIONS || !C.OPTIONS.gsheet) return;
  var O = U.outils, esc = O.esc, GS = window.carnetGSheet || null, V112 = window.CarnetV112 || {};
  var V = window.CarnetV113 = {};
  function D() { return U.donnees(); }
  function R() { return C.reglages(D()).gsheet; }
  function actif() { return C.optionActive(D(), 'gsheet'); }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function heureMaj(iso) { if (!iso) return 'jamais'; var x = new Date(iso); return isNaN(x) ? 'jamais' : dfr(C.dateISO(x)) + ' à ' + ('0' + x.getHours()).slice(-2) + 'h' + ('0' + x.getMinutes()).slice(-2); }
  function seanceTexte(id) {
    var d = D(), s = C.parId(d.seances, id); if (!s) return '—';
    var c = C.parId(d.cours, s.coursId) || {}, l = C.parId(d.lieux, c.lieuId) || {};
    return C.jourCourt(s.date) + ' ' + C.heureCourte(C.heureSeance(d, s)) + ' – ' + (c.nom || '') + (l.nom ? ' (' + l.nom + ')' : '') + (s.annulee ? ' — annulé' : '');
  }
  function nomAdh(id) { var a = C.parId(D().adherents, id); return a ? C.nomComplet(a) : '—'; }
  function ouvrirWA(tel, texte) { if (window.CarnetV18 && CarnetV18.ouvrir) return CarnetV18.ouvrir(tel, texte); var u = C.lienWhatsApp(tel, texte); if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(u); else window.open(u, '_blank', 'noopener'); }

  /* État de la rubrique (rien de tout ça n'est enregistré dans les données) */
  var GSV = {statut: null, valeurs: null, source: '', lu: '', analyse: null, plan: null, choix: {personnes: {}, seances: {}, annuler: {}}, resultat: null, onglets: [], titre: '', occupe: false, dernierAuto: 0, envoi: {semaines: 0, places: true, liste: [], rang: 0}};
  V.etat = GSV;

  /* ================== Option dans Réglages › Options ================== */
  var V15 = window.CarnetV15;
  if (V15 && V15.SPEC) V15.SPEC.push(['options', 'options.gsheet', C.OPTIONS.gsheet.titre, C.OPTIONS.gsheet.aide]);
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.r === 'options.gsheet') setTimeout(function () { if (V112.appliquerOptions) V112.appliquerOptions(); if (t.checked) statut(); }, 0);
    if (/^gsheet\.(lien|onglet|format|col)/.test(t.dataset.r || '')) setTimeout(function () { if (/^gsheet\.(lien|onglet)$/.test(t.dataset.r)) { GSV.onglets = []; GSV.titre = ''; if (GS && GSV.statut && GSV.statut.connecte) infosFeuille(); } else if (GSV.valeurs) analyser(GSV.valeurs, GSV.source); }, 0);
  });

  /* ================== Liaison (application de bureau) ================== */
  function statut() {
    if (!GS) return Promise.resolve(null);
    return GS.statut().then(function (s) { GSV.statut = s; return s; }, function () { return null; });
  }
  function infosFeuille() {
    var id = C.idFeuille(R().lien); if (!GS || !id) return Promise.resolve(null);
    return GS.infos({id: id}).then(function (r) {
      if (r && r.ok) { GSV.onglets = r.onglets; GSV.titre = r.titre; } else if (r) O.toast(r.erreur, 'bad');
      if (U.etat.vue === 'gsheet') U.rendre(); return r;
    });
  }
  /* Lecture de la feuille (liaison) puis analyse */
  function relire(auto) {
    var id = C.idFeuille(R().lien);
    if (!GS) return Promise.resolve(null);
    if (!id) { if (!auto) O.toast('Collez d’abord le lien de la feuille (Liaison et colonnes)', 'bad'); return Promise.resolve(null); }
    if (GSV.occupe) return Promise.resolve(null);
    GSV.occupe = true; if (!auto && U.etat.vue === 'gsheet') U.rendre();
    return GS.lire({id: id, onglet: R().onglet}).then(function (r) {
      GSV.occupe = false;
      if (!r || !r.ok) { if (r && r.deconnecte) statut(); if (!auto) O.toast((r && r.erreur) || 'Lecture impossible', 'bad'); if (U.etat.vue === 'gsheet') U.rendre(); return null; }
      if (!auto) U.etat.sous.gsheet = 'inscriptions';
      analyser(r.valeurs, 'Google Sheet' + (r.onglet ? ' › ' + r.onglet : ''));
      return r;
    }, function (e) { GSV.occupe = false; if (!auto) O.toast(e.message, 'bad'); return null; });
  }
  V.relire = relire;
  function analyser(valeurs, source) {
    var d = D(), auj = O.auj();
    try { GSV.valeurs = C.tableauPropre(valeurs); } catch (e) { O.toast(e.message, 'bad'); return; }
    GSV.source = source || GSV.source; GSV.lu = new Date().toISOString();
    var a = C.analyserFeuille(GSV.valeurs, R(), auj), plan;
    /* le rapprochement peut créer les séances du planning : c'est une modification ordinaire */
    O.modifier(function (dd) { plan = C.planFeuille(dd, a, auj); });
    GSV.analyse = a; GSV.plan = plan; GSV.resultat = null;
    GSV.choix = {personnes: {}, seances: {}, annuler: {}};
    if (plan) plan.disparues.forEach(function (x) { GSV.choix.annuler[x.cle] = !!R().annulerEfface; });
    if (U.etat.vue === 'gsheet') U.rendre();
  }
  V.analyser = analyser;
  /* Enregistrer : les reconnues + ce que Sarah a choisi + les annulations cochées */
  function appliquer(auto) {
    var p = GSV.plan; if (!p) return null;
    var res = null, choix = {personnes: GSV.choix.personnes, seances: GSV.choix.seances, annuler: auto ? [] : Object.keys(GSV.choix.annuler).filter(function (k) { return GSV.choix.annuler[k]; })};
    if (auto) { choix.personnes = {}; choix.seances = {}; }
    var ok = O.modifier(function (d) { res = C.appliquerFeuille(d, p, choix, Date.now(), O.auj()); });
    if (!ok || !res) return null;
    GSV.resultat = res;
    /* nouveau plan à partir de la même feuille : ce qui reste à vérifier */
    var a = GSV.analyse; O.modifier(function (d) { GSV.plan = C.planFeuille(d, a, O.auj()); });
    GSV.choix = {personnes: {}, seances: {}, annuler: {}};
    var n = res.reservees + res.attente;
    if (n || res.annulees || !auto) O.toast((auto ? 'Google Sheet : ' : '') + n + ' inscription(s) enregistrée(s)' + (res.attente ? ' dont ' + res.attente + ' en liste d’attente' : '') + (res.annulees ? ', ' + res.annulees + ' annulée(s)' : '') + (GSV.plan.aVerifier.length ? ' · ' + GSV.plan.aVerifier.length + ' à vérifier' : ''), n || res.annulees ? 'ok' : 'info');
    if (R().ecrire && GSV.statut && GSV.statut.ecriture && (n || res.annulees)) ecrirePlaces(true);
    return res;
  }
  V.appliquer = appliquer;
  function ecrirePlaces(auto) {
    var id = C.idFeuille(R().lien);
    if (!GS || !id) return Promise.resolve(null);
    var t = C.tableauPlaces(D(), O.auj(), Math.max(2, R().semaines), Date.now());
    return GS.ecrirePlaces({id: id, onglet: R().ongletPlaces, ongletSource: GSV.analyse && GSV.source ? (GSV.source.split(' › ')[1] || R().onglet) : R().onglet, valeurs: t}).then(function (r) {
      if (r && r.ok) { if (!auto) O.toast('Places écrites dans l’onglet « ' + R().ongletPlaces + ' »' + (r.cree ? ' (créé)' : ''), 'ok'); }
      else if (r) O.toast('Places non écrites : ' + r.erreur, 'bad');
      return r;
    });
  }
  /* Relecture automatique (application de bureau, liaison faite, option cochée) */
  function cycle() {
    if (!GS || !actif() || !R().auto || !C.idFeuille(R().lien)) return;
    var maintenant = Date.now();
    if (maintenant - GSV.dernierAuto < R().minutes * 60000) return;
    GSV.dernierAuto = maintenant;
    statut().then(function (s) {
      if (!s || !s.connecte) return;
      relire(true).then(function (r) { if (r) appliquer(true); });
    });
  }
  setTimeout(function () { if (GS && actif()) statut().then(function () { GSV.dernierAuto = 0; cycle(); }); }, 8000);
  setInterval(cycle, 60000);

  /* Fichier (.csv, .tsv, .txt, .xlsx) ou copier-coller */
  function lireFichier(f) {
    if (!f) return;
    if (f.size > 5e6) { O.toast('Fichier trop gros (5 Mo au plus)', 'bad'); return; }
    var fr = new FileReader();
    if (/\.xlsx?$/i.test(f.name)) {
      if (!window.XLSX) { O.toast('Les fichiers Excel s’ouvrent dans l’application de bureau. Ici : Fichier › Télécharger › .csv dans Google Sheet.', 'bad'); return; }
      fr.onload = function () {
        try { var wb = XLSX.read(new Uint8Array(fr.result), {type: 'array'}), nom = R().onglet && wb.SheetNames.indexOf(R().onglet) >= 0 ? R().onglet : wb.SheetNames[0]; analyser(XLSX.utils.sheet_to_json(wb.Sheets[nom], {header: 1, raw: false, defval: ''}), f.name + ' › ' + nom); }
        catch (e) { O.toast('Fichier illisible : ' + e.message, 'bad'); }
      };
      fr.readAsArrayBuffer(f);
    } else {
      fr.onload = function () { try { analyser(C.lireTableau(String(fr.result)), f.name); } catch (e) { O.toast(e.message, 'bad'); } };
      fr.readAsText(f);
    }
  }

  /* ================== Vue ================== */
  var ONGLETS = [['inscriptions', 'Inscriptions'], ['envoyer', 'Envoyer par WhatsApp'], ['places', 'Places dans la feuille'], ['liaison', 'Liaison et colonnes']];
  function desactivee() {
    return '<div class="carte vide"><div class="gros">☐</div><p><b>' + esc(C.OPTIONS.gsheet.titre) + '</b> est une option désactivée.</p><p class="compte">' + esc(C.OPTIONS.gsheet.aide) + '</p><button class="btn prim" data-act="v113-activer">Activer cette option</button></div>';
  }
  function vue() {
    if (!actif()) return desactivee();
    var s = O.sous('gsheet', 'inscriptions'), h = O.onglets('gsheet', ONGLETS);
    return h + ({inscriptions: ongletInscriptions, envoyer: ongletEnvoyer, places: ongletPlaces, liaison: ongletLiaison}[s] || ongletInscriptions)();
  }
  function barreSource() {
    var r = R(), lie = GS && GSV.statut && GSV.statut.connecte, id = C.idFeuille(r.lien);
    var h = '<div class="carte v113-source"><div><b>' + (GSV.titre ? esc(GSV.titre) : id ? 'Feuille Google' : 'Aucune feuille reliée') + '</b>' +
      '<p class="compte">' + (GSV.source ? 'Lu : ' + esc(GSV.source) + ' · ' + heureMaj(GSV.lu) : 'Pas encore lue') + ' · dernier enregistrement : ' + heureMaj(C.etatFeuille(D()).derniere) + (lie && r.auto ? ' · relue toute seule toutes les ' + r.minutes + ' min' : '') + '</p></div><div class="btns">';
    if (lie && id) h += '<button class="btn prim" data-act="v113-relire"' + (GSV.occupe ? ' disabled' : '') + '>' + (GSV.occupe ? 'Lecture…' : 'Relire maintenant') + '</button>';
    else if (!id) h += '<button class="btn prim" data-act="sous" data-v="gsheet" data-s="liaison">Coller le lien de la feuille</button>';
    else if (GS) h += '<button class="btn" data-act="sous" data-v="gsheet" data-s="liaison">Relier mon compte Google</button>';
    h += '<label class="btn">Importer un fichier<input type="file" id="v113-fichier" accept=".csv,.tsv,.txt,.xlsx,.xls,text/csv" hidden></label>' +
      (id ? '<button class="btn" data-act="v113-ouvrir-feuille">Ouvrir la feuille</button>' : '') + '</div></div>';
    return h;
  }
  function ongletInscriptions() {
    var h = barreSource(), p = GSV.plan, a = GSV.analyse;
    if (!GS) h += '<p class="compte v113-note">Ici, la feuille ne peut pas être lue directement : dans Google Sheet, Fichier › Télécharger › Valeurs séparées par des virgules (.csv), puis « Importer un fichier ». Ou sélectionnez les lignes, copiez-les et collez-les dans « Liaison et colonnes ».</p>';
    if (GSV.resultat) {
      var rs = GSV.resultat;
      h += '<div class="carte v113-ok"><h3>Enregistré</h3><p>' + rs.reservees + ' réservation(s)' + (rs.attente ? ', ' + rs.attente + ' en liste d’attente' : '') + (rs.crees ? ', ' + rs.crees + ' fiche(s) créée(s)' : '') + (rs.annulees ? ', ' + rs.annulees + ' annulation(s)' : '') + (rs.ignorees ? ', ' + rs.ignorees + ' ligne(s) ignorée(s)' : '') + '.</p>' +
        (rs.details.length ? '<ul class="liste-simple">' + rs.details.slice(0, 30).map(function (x) { return '<li><span>' + esc(x.nom) + '</span><small class="compte">' + esc(C.jourCourt(x.date) + ' ' + C.heureCourte(x.heure)) + (x.etat === 'attente' ? ' · liste d’attente n° ' + x.rang : '') + '</small></li>'; }).join('') + '</ul>' : '') + '</div>';
    }
    if (!a) return h + '<div class="carte vide"><p>Relisez la feuille ou importez-la pour voir les inscriptions.</p></div>';
    if (a.erreur) return h + '<div class="carte"><p class="erreur">' + esc(a.erreur) + '</p><button class="btn" data-act="sous" data-v="gsheet" data-s="liaison">Choisir les colonnes</button></div>';
    if (a.format === 'vide') return h + '<div class="carte vide"><p>La feuille est vide.</p></div>';
    h += '<div class="v113-pastilles">' + [
      [p.nouvelles.length, 'reconnue(s), prête(s) à enregistrer', 'ok'], [p.aVerifier.length, 'à vérifier', p.aVerifier.length ? 'att' : ''], [p.deja.length, 'déjà enregistrée(s)', ''],
      [p.disparues.length, 'effacée(s) de la feuille', p.disparues.length ? 'att' : ''], [p.passees, 'séance(s) passée(s)', ''], [p.illisibles.length, 'ligne(s) illisible(s)', p.illisibles.length ? 'att' : '']
    ].map(function (x) { return '<span class="v113-pastille ' + x[2] + '"><b>' + x[0] + '</b> ' + x[1] + '</span>'; }).join('') + '<span class="compte">Format : ' + esc(C.FORMATS_FEUILLE[a.format] || a.format) + '</span></div>';
    if (p.nouvelles.length) h += '<div class="section-titre">Reconnues</div><div class="carte"><table class="tableau"><thead><tr><th>Dans la feuille</th><th>Adhérent</th><th>Séance</th><th>Reconnu par</th></tr></thead><tbody>' + p.nouvelles.map(function (x) {
      return '<tr><td>' + esc(x.ins.nomComplet) + '<br><small class="compte">ligne ' + x.ins.ligne + ' · ' + esc(x.ins.texteSeance || '') + '</small></td><td>' + esc(nomAdh(x.personne.adherentId)) + '</td><td>' + esc(seanceTexte(x.seance.seanceId)) + '</td><td><small class="compte">' + esc(x.personne.raison) + ' · ' + esc(x.seance.raison) + '</small></td></tr>';
    }).join('') + '</tbody></table></div>';
    if (p.aVerifier.length) {
      var d = D(), tous = d.adherents.filter(function (z) { return z.statut !== 'ancien'; }).slice().sort(function (x, y) { return C.nomComplet(x).localeCompare(C.nomComplet(y), 'fr'); });
      h += '<div class="section-titre">À vérifier</div><div class="carte"><p class="compte">Choisissez la personne et la séance. Le choix d’une personne est retenu : la prochaine fois, ce nom sera reconnu tout seul.</p><table class="tableau v113-verif"><thead><tr><th>Dans la feuille</th><th>Personne</th><th>Séance</th></tr></thead><tbody>' + p.aVerifier.map(function (x) {
        var pc = GSV.choix.personnes[x.cle] || '', sc = GSV.choix.seances[x.cle] || '';
        var personne = x.personne.sur ? esc(nomAdh(x.personne.adherentId)) : '<select data-v113-p="' + esc(x.cle) + '" aria-label="Personne"><option value="">— choisir (' + esc(x.personne.raison) + ') —</option>' +
          (x.personne.candidats.length ? '<optgroup label="Proposé">' + x.personne.candidats.map(function (id) { return '<option value="' + id + '"' + (pc === id ? ' selected' : '') + '>' + esc(nomAdh(id)) + '</option>'; }).join('') + '</optgroup>' : '') +
          '<option value="nouveau"' + (pc === 'nouveau' ? ' selected' : '') + '>➕ Créer la fiche « ' + esc(x.ins.nomComplet) + ' »</option><option value="ignorer"' + (pc === 'ignorer' ? ' selected' : '') + '>Ignorer cette ligne</option>' +
          '<optgroup label="Tous les adhérents">' + tous.map(function (z) { return '<option value="' + z.id + '"' + (pc === z.id ? ' selected' : '') + '>' + esc(C.nomComplet(z)) + '</option>'; }).join('') + '</optgroup></select>';
        var cands = x.seance.candidats.length ? x.seance.candidats : d.seances.filter(function (s) { return s.date === x.ins.date; }).map(function (s) { return s.id; });
        var seance = x.seance.sur ? esc(seanceTexte(x.seance.seanceId)) : '<select data-v113-s="' + esc(x.cle) + '" aria-label="Séance"><option value="">— ' + esc(x.seance.raison) + ' —</option>' + cands.map(function (id) { return '<option value="' + id + '"' + (sc === id ? ' selected' : '') + '>' + esc(seanceTexte(id)) + '</option>'; }).join('') + '<option value="ignorer"' + (sc === 'ignorer' ? ' selected' : '') + '>Ignorer cette ligne</option></select>';
        return '<tr><td>' + esc(x.ins.nomComplet || x.ins.mail || x.ins.tel) + (x.ins.mail || x.ins.tel ? '<br><small class="compte">' + esc([x.ins.mail, x.ins.tel].filter(Boolean).join(' · ')) + '</small>' : '') + '<br><small class="compte">ligne ' + x.ins.ligne + ' · ' + esc(dfr(x.ins.date)) + ' ' + esc(x.ins.texteSeance || '') + '</small></td><td>' + personne + '</td><td>' + seance + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    }
    if (p.disparues.length) h += '<div class="section-titre">Effacées de la feuille</div><div class="carte"><p class="compte">Ces personnes étaient inscrites par la feuille, mais leur ligne a disparu. Cochez celles dont la réservation doit être annulée (la liste d’attente avance toute seule).</p>' + p.disparues.map(function (x) {
      return '<label class="coche"><input type="checkbox" data-v113-a="' + esc(x.cle) + '"' + (GSV.choix.annuler[x.cle] ? ' checked' : '') + '> Annuler <b>' + esc(x.nom) + '</b> — ' + esc(C.jourCourt(x.date) + ' ' + C.heureCourte(x.heure)) + '</label>';
    }).join('') + '</div>';
    if (p.nouvelles.length || p.aVerifier.length || p.disparues.length) h += '<div class="btns v113-actions"><button class="btn prim" data-act="v113-enregistrer">Enregistrer les inscriptions</button><span class="compte">Les lignes « à vérifier » sans choix restent en attente.</span></div>';
    else h += '<div class="carte vide"><p>Tout est à jour : aucune nouvelle inscription.</p></div>';
    if (p.illisibles.length) h += '<details class="carte"><summary>Lignes illisibles (' + p.illisibles.length + ')</summary><ul class="liste-simple">' + p.illisibles.slice(0, 50).map(function (x) { return '<li><span>Ligne ' + x.ligne + '</span><small class="compte">' + esc(x.raison) + (x.texte ? ' : « ' + esc(x.texte) + ' »' : '') + '</small></li>'; }).join('') + '</ul></details>';
    var memo = C.etatFeuille(D()).correspondances, km = Object.keys(memo);
    if (km.length) h += '<details class="carte"><summary>Noms retenus (' + km.length + ')</summary><ul class="liste-simple">' + km.slice(0, 100).map(function (k) { return '<li><span>« ' + esc(k) + ' » → ' + esc(nomAdh(memo[k])) + '</span><button class="lien-btn" data-act="v113-oublier" data-k="' + esc(k) + '">Oublier</button></li>'; }).join('') + '</ul></details>';
    return h;
  }
  function ongletEnvoyer() {
    var d = D(), r = R(), e = GSV.envoi, txt = '', err = '';
    try { txt = C.messageFeuille(d, O.auj(), {semaines: e.semaines || r.semaines, places: e.places}); } catch (x) { err = x.message; }
    if (err) return '<div class="carte"><p class="erreur">' + esc(err) + '</p><button class="btn" data-act="sous" data-v="gsheet" data-s="liaison">Liaison et colonnes</button></div>';
    var gens = d.adherents.filter(function (a) { return a.statut !== 'ancien' && a.statut !== 'supprime'; }).sort(function (x, y) { return C.nomComplet(x).localeCompare(C.nomComplet(y), 'fr'); });
    var joignables = C.joignablesWhatsApp(gens);
    var h = '<div class="grille g2"><div class="carte"><h3>Le message</h3><textarea id="v113-msg" rows="14">' + esc(txt) + '</textarea>' +
      '<div class="form v113-ligne"><div class="champ"><label for="v113-sem">Séances à annoncer</label><select id="v113-sem">' + [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '"' + ((e.semaines || r.semaines) === n ? ' selected' : '') + '>' + (n === 1 ? 'les 7 prochains jours' : 'les ' + n + ' prochaines semaines') + '</option>'; }).join('') + '</select></div>' +
      '<label class="coche"><input type="checkbox" id="v113-avec"' + (e.places ? ' checked' : '') + '> Avec les places restantes</label></div>' +
      '<p class="compte">Le message se modifie librement avant l’envoi. WhatsApp s’ouvre avec le texte prêt : il reste à appuyer sur « Envoyer » (WhatsApp ne permet pas l’envoi automatique).</p></div>' +
      '<div class="carte"><h3>Envoyer</h3><div class="btns v113-col"><button class="btn prim" data-act="v113-wa-groupe">Au groupe WhatsApp des élèves</button><button class="btn" data-act="v113-copier">Copier le message</button></div>' +
      '<div class="champ"><label for="v113-une">À une personne</label><div class="v113-ligne"><select id="v113-une"><option value="">— choisir —</option>' + joignables.map(function (a) { return '<option value="' + a.id + '">' + esc(C.nomComplet(a)) + '</option>'; }).join('') + '</select><button class="btn" data-act="v113-wa-une">Ouvrir WhatsApp</button></div></div>' +
      '<details' + (e.liste.length ? ' open' : '') + '><summary>À plusieurs personnes</summary>';
    if (e.liste.length) {
      var x = e.liste[e.rang];
      h += x ? '<p>Personne ' + (e.rang + 1) + ' sur ' + e.liste.length + ' : <b>' + esc(nomAdh(x)) + '</b></p><div class="btns"><button class="btn prim" data-act="v113-wa-suivant">Ouvrir WhatsApp pour ' + esc(nomAdh(x)) + '</button><button class="btn" data-act="v113-wa-arreter">Arrêter</button></div>'
        : '<p>✓ Les ' + e.liste.length + ' messages ont été ouverts.</p><button class="btn" data-act="v113-wa-arreter">Terminé</button>';
    } else h += '<p class="compte">' + joignables.length + ' personne(s) avec un portable sur ' + gens.length + '.</p><div class="btns"><button class="lien-btn" data-act="v113-tous">Tout cocher</button><button class="lien-btn" data-act="v113-aucun">Tout décocher</button></div><div class="v113-gens">' +
      joignables.map(function (a) { return '<label class="coche"><input type="checkbox" data-v113-g="' + a.id + '"> ' + esc(C.nomComplet(a)) + '</label>'; }).join('') + '</div><button class="btn" data-act="v113-wa-plusieurs">Préparer les messages</button>';
    h += '</details><hr><div class="champ"><label for="v113-rappel">Me le rappeler chaque semaine</label><select id="v113-rappel" data-r="gsheet.rappelJour">' + Object.keys(C.JOURS_RAPPEL).map(function (k) { return '<option value="' + k + '"' + (String(r.rappelJour) === k ? ' selected' : '') + '>' + C.JOURS_RAPPEL[k] + '</option>'; }).join('') + '</select><span class="aide-champ">Le rappel apparaît sur l’accueil, dans « À faire ».</span></div>' +
      '<p class="compte">Dernier envoi : ' + (C.etatFeuille(d).dernierEnvoi ? dfr(C.etatFeuille(d).dernierEnvoi) : 'jamais') + '</p></div></div>' +
      '<div class="carte"><h3>Le début du message</h3><textarea rows="3" data-r="gsheet.message" placeholder="' + esc(C.MESSAGE_FEUILLE) + '">' + esc(r.message) + '</textarea><span class="aide-champ">Laissez vide pour le texte proposé. Le lien, les séances et la signature s’ajoutent tout seuls.</span></div>';
    return h;
  }
  function ongletPlaces() {
    var d = D(), r = R(), n = Math.max(2, r.semaines), l = C.placesSeances(d, O.auj(), C.ajouterJours(O.auj(), n * 7 - 1)), lie = GS && GSV.statut && GSV.statut.connecte;
    var h = '<div class="carte"><h3>Places restantes des ' + n + ' prochaines semaines</h3><table class="tableau"><thead><tr><th>Séance</th><th>Lieu</th><th>Réservées</th><th>État</th></tr></thead><tbody>' +
      (l.length ? l.map(function (x) { return '<tr><td>' + esc(C.jourCourt(x.date) + ' ' + C.heureCourte(x.heure) + ' – ' + x.cours) + '</td><td>' + esc(x.lieu) + '</td><td>' + x.prises + (x.capacite ? ' / ' + x.capacite : '') + '</td><td>' + O.tag(x.etat, x.annulee ? 'neutre' : x.restantes === 0 ? 'bad' : x.restantes !== null && x.restantes <= 2 ? 'warn' : 'ok') + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="compte">Aucune séance prévue.</td></tr>') + '</tbody></table><div class="btns"><button class="btn" data-act="v113-copier-places">Copier le tableau</button></div></div>';
    h += '<div class="carte"><h3>Afficher les places dans la feuille</h3><p class="compte">Le logiciel écrit ce tableau dans un <b>onglet à part</b> de la feuille, qu’il crée et remplace à chaque fois. Les colonnes où les élèves s’inscrivent ne sont jamais touchées.</p>' +
      '<label class="coche"><input type="checkbox" data-r="gsheet.ecrire"' + (r.ecrire ? ' checked' : '') + '> Écrire les places dans la feuille après chaque lecture</label>' +
      '<div class="champ"><label for="v113-op">Nom de l’onglet des places</label><input id="v113-op" data-r="gsheet.ongletPlaces" value="' + esc(r.ongletPlaces) + '"></div>';
    if (!GS) h += '<p class="compte">Dans l’application de bureau seulement. Ici, « Copier le tableau » puis collez-le dans un onglet de la feuille.</p>';
    else if (!lie) h += '<p class="compte">Reliez d’abord le compte Google (Liaison et colonnes), en cochant l’écriture des places.</p>';
    else if (!GSV.statut.ecriture) h += '<p class="erreur">Le compte Google est relié en lecture seule.</p><button class="btn" data-act="v113-relier" data-ecriture="1">Relier de nouveau avec l’écriture des places</button>';
    else h += '<button class="btn prim" data-act="v113-ecrire">Écrire maintenant dans la feuille</button>';
    return h + '</div>';
  }
  function ongletLiaison() {
    var r = R(), s = GSV.statut, a = GSV.analyse, ent = a ? a.entetes : [];
    var h = '<div class="grille g2"><div class="carte"><h3>La feuille</h3>' +
      '<div class="champ"><label for="v113-lien">Lien de la feuille Google Sheet</label><input id="v113-lien" data-r="gsheet.lien" value="' + esc(r.lien) + '" placeholder="https://docs.google.com/spreadsheets/d/…"><span class="aide-champ">Dans Google Sheet, copiez l’adresse de la page.</span></div>' +
      '<div class="champ"><label for="v113-onglet">Onglet des inscriptions</label>' + (GSV.onglets.length ? '<select id="v113-onglet" data-r="gsheet.onglet"><option value="">Le premier onglet</option>' + GSV.onglets.filter(function (o) { return o !== r.ongletPlaces; }).map(function (o) { return '<option' + (o === r.onglet ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>' : '<input id="v113-onglet" data-r="gsheet.onglet" value="' + esc(r.onglet) + '" placeholder="vide = le premier onglet">') + '</div>' +
      '<div class="champ"><label for="v113-envoi">Lien envoyé aux élèves (facultatif)</label><input id="v113-envoi" data-r="gsheet.lienEnvoi" value="' + esc(r.lienEnvoi) + '" placeholder="vide = le lien de la feuille"><span class="aide-champ">Si les élèves s’inscrivent par un formulaire Google, collez ici le lien du formulaire.</span></div></div>';
    h += '<div class="carte"><h3>Compte Google</h3>';
    if (!GS) h += '<p class="compte">La lecture directe se fait dans l’application de bureau. Ici : importez le fichier téléchargé depuis Google Sheet, ou collez les lignes ci-dessous.</p>';
    else if (!s) h += '<p class="compte">Chargement…</p>';
    else if (!s.configure) {
      h += '<p class="compte">À faire une fois, par la personne qui vous aide : un « ID client OAuth » Google de type « Application de bureau », avec l’API Google Sheets activée (console.cloud.google.com).</p>' +
        (s.agendaDisponible ? '<button class="btn prim" data-act="v113-agenda">Reprendre les identifiants de l’agenda Google</button><p class="compte">(ajoutez l’API Google Sheets au même projet Google)</p>' : '') +
        '<div class="form"><div class="champ"><label for="v113-cid">ID client</label><input id="v113-cid" autocomplete="off" placeholder="….apps.googleusercontent.com"></div><div class="champ"><label for="v113-csec">Code secret du client</label><input id="v113-csec" type="password" autocomplete="off" placeholder="GOCSPX-…"></div><button class="btn" data-act="v113-ids">Enregistrer</button></div>';
    } else if (!s.connecte) h += '<p>Pas encore relié.</p><div class="btns"><button class="btn prim" data-act="v113-relier">Relier mon compte Google (lecture seule)</button><button class="btn" data-act="v113-relier" data-ecriture="1">Relier avec l’écriture des places</button>' + (s.enCours ? '<button class="btn" data-act="v113-annuler">Annuler la connexion</button>' : '') + '</div><p class="compte">Le navigateur s’ouvre : choisissez le compte qui a accès à la feuille, puis acceptez.</p><button class="lien-btn" data-act="v113-effacer">Effacer les identifiants</button>';
    else h += '<p>✅ Relié à <b>' + esc(s.compte || 'votre compte Google') + '</b> — ' + (s.ecriture ? 'lecture et écriture des places' : 'lecture seule') + '</p><div class="btns">' + (C.idFeuille(r.lien) ? '<button class="btn prim" data-act="v113-relire">Relire maintenant</button><button class="btn" data-act="v113-onglets">Voir les onglets</button>' : '') + '<button class="btn" data-act="v113-deconnecter">Déconnecter</button></div>';
    if (GS) h += '<hr><label class="coche"><input type="checkbox" data-r="gsheet.auto"' + (r.auto ? ' checked' : '') + '> Relire toute seule et enregistrer les inscriptions reconnues</label>' +
      '<div class="champ"><label for="v113-min">Toutes les … minutes</label><input id="v113-min" type="number" min="5" max="240" step="5" data-r="gsheet.minutes" value="' + r.minutes + '"></div>';
    h += '<label class="coche"><input type="checkbox" data-r="gsheet.annulerEfface"' + (r.annulerEfface ? ' checked' : '') + '> Ligne effacée de la feuille : proposer l’annulation cochée d’avance (jamais sans votre accord)</label></div></div>';
    /* Format et colonnes */
    var col = a && a.colonnes ? a.colonnes : {}, noms = {colNom: ['nom', 'Nom (ou nom et prénom)'], colPrenom: ['prenom', 'Prénom'], colMail: ['mail', 'E-mail'], colTel: ['tel', 'Téléphone'], colDate: ['date', 'Date ou séance choisie'], colHeure: ['heure', 'Heure'], colCours: ['cours', 'Cours ou lieu'], colAnnule: ['annule', 'Annulation (oui / x)']};
    h += '<div class="carte"><h3>Format et colonnes</h3><div class="champ"><label for="v113-format">Format de la feuille</label><select id="v113-format" data-r="gsheet.format">' + Object.keys(C.FORMATS_FEUILLE).map(function (k) { return '<option value="' + k + '"' + (r.format === k ? ' selected' : '') + '>' + esc(C.FORMATS_FEUILLE[k]) + '</option>'; }).join('') + '</select>' + (a ? '<span class="aide-champ">Reconnu : ' + esc(C.FORMATS_FEUILLE[a.format] || a.format) + '</span>' : '') + '</div>' +
      '<p class="compte">Pour une ligne par inscription, les colonnes sont reconnues par leur titre. Si l’une est mal reconnue, écrivez son titre ou sa lettre (B, C…).</p><datalist id="v113-entetes">' + ent.map(function (e) { return '<option value="' + esc(e) + '">'; }).join('') + '</datalist><div class="grille g4">' +
      Object.keys(noms).map(function (k) {
        var i = col[noms[k][0]] !== undefined ? col[noms[k][0]] : (noms[k][0] === 'nom' && col.nomComplet >= 0 ? col.nomComplet : -1);
        return '<div class="champ"><label for="v113-' + k + '">' + noms[k][1] + '</label><input id="v113-' + k + '" list="v113-entetes" data-r="gsheet.' + k + '" value="' + esc(r[k]) + '" placeholder="' + (i >= 0 ? 'auto : ' + esc(ent[i] || String.fromCharCode(65 + i)) : 'auto') + '"></div>';
      }).join('') + '</div></div>';
    h += '<div class="carte"><h3>Coller des lignes</h3><p class="compte">Dans Google Sheet, sélectionnez les lignes (avec la ligne des titres), copiez, puis collez ici.</p><textarea id="v113-coller" rows="5" placeholder="Collez ici…"></textarea><div class="btns"><button class="btn" data-act="v113-analyser-colle">Lire ces lignes</button><label class="btn">Importer un fichier<input type="file" id="v113-fichier2" accept=".csv,.tsv,.txt,.xlsx,.xls,text/csv" hidden></label></div></div>';
    return h;
  }
  U.ajouterVue('gsheet', 'Inscriptions Google Sheet', vue, function (z) {
    if (GS && !GSV.statut && actif()) statut().then(function () { if (U.etat.vue === 'gsheet') U.rendre(); });
    if (GS && GSV.statut && GSV.statut.connecte && !GSV.onglets.length && C.idFeuille(R().lien) && !GSV._infos) { GSV._infos = true; infosFeuille().then(function () { GSV._infos = false; }); }
    ['v113-fichier', 'v113-fichier2'].forEach(function (id) { var f = z.querySelector('#' + id); if (f) f.onchange = function () { lireFichier(f.files[0]); f.value = ''; }; });
    z.querySelectorAll('[data-v113-p]').forEach(function (s) { s.onchange = function () { GSV.choix.personnes[s.dataset.v113P] = s.value; }; });
    z.querySelectorAll('[data-v113-s]').forEach(function (s) { s.onchange = function () { GSV.choix.seances[s.dataset.v113S] = s.value; }; });
    z.querySelectorAll('[data-v113-a]').forEach(function (s) { s.onchange = function () { GSV.choix.annuler[s.dataset.v113A] = s.checked; }; });
    var sem = z.querySelector('#v113-sem'); if (sem) sem.onchange = function () { GSV.envoi.semaines = +sem.value; U.rendre(); };
    var av = z.querySelector('#v113-avec'); if (av) av.onchange = function () { GSV.envoi.places = av.checked; U.rendre(); };
  });

  function texteMsg() { var t = document.getElementById('v113-msg'); return t ? t.value : ''; }
  function envoye() { O.modifier(function (d) { C.noterEnvoiFeuille(d, O.auj()); }); }
  U.ajouterActions({
    'v113-activer': function () { if (O.modifier(function (d) { C.regler(d, 'options.gsheet', true); }, 'Option activée')) { if (V112.appliquerOptions) V112.appliquerOptions(); statut().then(function () { U.rendre(); }); } },
    'v113-relire': function () { relire(false); },
    'v113-enregistrer': function () { appliquer(false); },
    'v113-oublier': function (b) { O.modifier(function (d) { C.oublierCorrespondance(d, b.dataset.k); }, 'Nom oublié'); },
    'v113-ouvrir-feuille': function () { var u = C.lienFeuille(R().lien); if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(u); else window.open(u, '_blank', 'noopener'); },
    'v113-analyser-colle': function () { var t = document.getElementById('v113-coller'); if (!t || !t.value.trim()) { O.toast('Collez d’abord des lignes', 'bad'); return; } try { analyser(C.lireTableau(t.value), 'lignes collées'); U.etat.sous.gsheet = 'inscriptions'; U.rendre(); } catch (e) { O.toast(e.message, 'bad'); } },
    'v113-ids': function () { GS.identifiants({clientId: (document.getElementById('v113-cid') || {}).value, clientSecret: (document.getElementById('v113-csec') || {}).value}).then(function (r) { if (r.ok) { O.toast('Identifiants enregistrés (chiffrés sur cet ordinateur)', 'ok'); statut().then(U.rendre); } else O.toast(r.erreur, 'bad'); }); },
    'v113-agenda': function () { GS.identifiants({reprendreAgenda: true}).then(function (r) { if (r.ok) { O.toast('Identifiants de l’agenda repris', 'ok'); statut().then(U.rendre); } else O.toast(r.erreur, 'bad'); }); },
    'v113-relier': function (b) {
      var ecr = !!(b && b.dataset.ecriture);
      O.toast('Le navigateur s’ouvre : acceptez l’accès à Google Sheet', 'info');
      GS.connecter({ecriture: ecr}).then(function (r) {
        if (r.ok) { O.toast('Compte Google relié' + (r.compte ? ' : ' + r.compte : '') + (ecr && !r.ecriture ? ' (lecture seule : l’écriture n’a pas été acceptée)' : ''), ecr && !r.ecriture ? 'info' : 'ok'); if (ecr && r.ecriture) O.modifier(function (d) { C.regler(d, 'gsheet.ecrire', true); }); statut().then(function () { infosFeuille(); U.rendre(); }); }
        else O.toast(r.erreur, 'bad');
      });
      setTimeout(function () { statut().then(function () { if (U.etat.vue === 'gsheet') U.rendre(); }); }, 400);
    },
    'v113-annuler': function () { GS.annuler().then(function () { statut().then(U.rendre); }); },
    'v113-deconnecter': function () { GS.deconnecter().then(function () { O.toast('Compte Google déconnecté', 'ok'); GSV.onglets = []; statut().then(U.rendre); }); },
    'v113-effacer': function (b) { if (b.dataset.sur !== '1') { b.dataset.sur = '1'; b.textContent = 'Toucher encore pour effacer'; return; } GS.effacer().then(function () { O.toast('Identifiants effacés', 'ok'); statut().then(U.rendre); }); },
    'v113-onglets': function () { infosFeuille().then(function (r) { if (r && r.ok) O.toast('« ' + r.titre + ' » : ' + r.onglets.join(', '), 'info'); }); },
    'v113-ecrire': function () { ecrirePlaces(false); },
    'v113-copier': function () { O.copier(texteMsg(), 'Message copié : collez-le dans WhatsApp'); envoye(); },
    'v113-wa-groupe': function () { ouvrirWA('', texteMsg()); envoye(); },
    'v113-wa-une': function () { var s = document.getElementById('v113-une'), a = s && C.parId(D().adherents, s.value); if (!a) { O.toast('Choisissez une personne', 'bad'); return; } ouvrirWA(a.tel, texteMsg()); envoye(); },
    'v113-tous': function () { document.querySelectorAll('[data-v113-g]').forEach(function (c) { c.checked = true; }); },
    'v113-aucun': function () { document.querySelectorAll('[data-v113-g]').forEach(function (c) { c.checked = false; }); },
    'v113-wa-plusieurs': function () {
      var l = []; document.querySelectorAll('[data-v113-g]:checked').forEach(function (c) { l.push(c.dataset.v113G); });
      if (!l.length) { O.toast('Cochez au moins une personne', 'bad'); return; }
      GSV.envoi.liste = l; GSV.envoi.rang = 0; GSV.envoi.texte = texteMsg(); U.rendre();
    },
    'v113-wa-suivant': function () { var e = GSV.envoi, a = C.parId(D().adherents, e.liste[e.rang]); if (a) ouvrirWA(a.tel, e.texte || texteMsg()); e.rang++; if (e.rang === 1) envoye(); else U.rendre(); },
    'v113-wa-arreter': function () { GSV.envoi.liste = []; GSV.envoi.rang = 0; U.rendre(); },
    'v113-copier-places': function () { O.copier(C.tableauPlaces(D(), O.auj(), Math.max(2, R().semaines), Date.now()).map(function (l) { return l.join('\t'); }).join('\n'), 'Tableau copié : collez-le dans un onglet de la feuille'); }
  });

  /* Recherche Ctrl+K et aide */
  if (window.Socle && Socle.recherche && Socle.recherche.commande) {
    Socle.recherche.commande('Relire la feuille Google Sheet des inscriptions', function () { U.etat.sous.gsheet = 'inscriptions'; U.aller('gsheet'); relire(false); });
    Socle.recherche.commande('Envoyer la feuille d’inscription par WhatsApp', function () { U.etat.sous.gsheet = 'envoyer'; U.aller('gsheet'); });
  }
})();
