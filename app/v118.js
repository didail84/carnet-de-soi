/*
 * Un chemin vers Soi — 1.18.0 : Statistiques › Site internet
 *   Liaison : Koko Analytics par le compte WordPress de « Publier » (application installée), ou Google Analytics (compte Google relié)
 *   Chiffres : visiteurs, pages vues, en ce moment, courbe, jours de la semaine, pages, origine, pays/villes/appareils (Google)
 *   Croisements : publications, envois, stages, essais et adhésions ; conseils ; Excel, PDF, assistant (chiffres seulement)
 *   Mise à jour à l'ouverture puis toutes les heures ; visites de la semaine sur l'accueil
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS, S = window.Socle;
  if (!U || !C || !C.statsSite) return;
  var O = U.outils, esc = O.esc, GS = window.carnetGSheet || null;
  var V = window.CarnetV118 = {}, SV = {periode: '30j', liaison: false, occupe: false, gs: null, proprietes: null, message: ''};
  V.etat = SV;
  function D() { return U.donnees(); }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function hfr(iso) { var x = new Date(iso); return isNaN(x) ? 'jamais' : dfr(C.dateISO(x)) + ' à ' + ('0' + x.getHours()).slice(-2) + 'h' + ('0' + x.getMinutes()).slice(-2); }
  function n(x) { return x == null ? '—' : Number(x).toLocaleString('fr-FR'); }
  function evo(e) { return e === null || e === undefined ? '' : '<small class="' + (e >= 0 ? 'v118-hausse' : 'v118-baisse') + '">' + (e >= 0 ? '▲ +' : '▼ ') + e + ' %</small>'; }
  function duree(s) { return s == null ? '—' : Math.floor(s / 60) + ' min ' + ('0' + (s % 60)).slice(-2) + ' s'; }
  function bureau() { return !!(window.carnetWeb && window.carnetSecret) && !(O.cadre && O.cadre()); }
  function compteWP() { var c = (D().comptesPub || {}).site; return c && c.ok && c.site ? c : null; }

  /* ================== Lecture des chiffres ================== */
  function lireKoko() {
    var c = compteWP(); if (!c) return Promise.reject(new Error('Reliez d’abord le site dans Publier › Comptes (mot de passe d’application WordPress).'));
    return window.carnetSecret.lire().then(function (t) {
      var sec = {}; try { sec = JSON.parse(t || '{}'); } catch (e) { sec = {}; }
      if (!sec.wp) throw new Error('Le mot de passe d’application du site n’est plus enregistré : reliez de nouveau le site dans Publier › Comptes.');
      var auth = window.PUB ? PUB.authWP({utilisateur: c.utilisateur, motDePasse: sec.wp}) : '';
      var auj = O.auj(), d = D(), q = C.requetesKoko(c.site, C.moisAMettreAJour(d, auj), auj), res = {};
      return q.reduce(function (ch, x) {
        return ch.then(function () {
          return window.carnetWeb.requete({url: x.url, method: 'GET', headers: {Authorization: auth, Accept: 'application/json'}}).then(function (r) {
            if (!r.ok) { if (x.cle === 'direct') return; throw new Error(C.erreurKoko(r.statut, r.texte)); }
            var j; try { j = JSON.parse(r.texte); } catch (e) { throw new Error('Réponse illisible du site (ce n’est peut-être pas Koko Analytics).'); }
            res[x.cle + (x.mois ? ':' + x.mois : '')] = j;
          });
        });
      }, Promise.resolve()).then(function () {
        O.modifier(function (dd) {
          C.integrerJoursSite(dd, C.lireKokoJours(res.jours), 'koko');
          Object.keys(res).forEach(function (k) { var p = k.split(':'); if (p[1]) C.integrerMoisSite(dd, p[1], p[0], p[0] === 'pages' ? C.lireKokoPages(res[k]) : C.lireKokoSources(res[k])); });
          var s = C.etatSite(dd); s.derniere = new Date().toISOString(); s.erreur = '';
          if (res.direct !== undefined) s.enDirect = {n: C.lireKokoDirect(res.direct), quand: s.derniere};
        });
        return true;
      });
    });
  }
  function lireGA() {
    var s = C.etatSite(D()); if (!GS) return Promise.reject(new Error('Google Analytics se lit depuis l’application installée.'));
    if (!s.propriete) return Promise.reject(new Error('Choisissez d’abord la propriété Google Analytics du site.'));
    var auj = O.auj(), q = C.requetesGA(C.moisAMettreAJour(D(), auj), auj), res = [];
    return q.reduce(function (ch, x) {
      return ch.then(function () { return GS.gaRapport({propriete: s.propriete, type: x.type, du: x.du, au: x.au}).then(function (r) { if (!r || !r.ok) throw new Error((r && r.erreur) || 'Google Analytics ne répond pas.'); res.push({x: x, r: r}); }); });
    }, Promise.resolve()).then(function () {
      O.modifier(function (dd) {
        res.forEach(function (z) { if (z.x.type === 'jours') C.integrerJoursSite(dd, C.lireGA('jours', z.r), 'ga'); else C.integrerMoisSite(dd, z.x.mois, z.x.type, C.lireGA(z.x.type, z.r)); });
        var e = C.etatSite(dd); e.derniere = new Date().toISOString(); e.erreur = ''; e.source = 'ga'; delete e.enDirect;
      });
      return true;
    });
  }
  V.mettreAJour = function (auto) {
    var s = C.etatSite(D());
    if (SV.occupe) return Promise.resolve(false);
    if (!bureau()) { if (!auto) O.toast('Dans la page Claude, les chiffres viennent de la dernière sauvegarde importée : mettez-les à jour depuis l’application installée.', 'info'); return Promise.resolve(false); }
    var source = s.source === 'ga' ? 'ga' : s.source === 'koko' ? 'koko' : (SV.choix || 'koko');
    if (auto && (!s.source || s.source === 'exemple')) return Promise.resolve(false);
    if (s.source === 'exemple' || !s.source) { s.jours = {}; s.mois = {}; s.derniere = ''; delete s.enDirect; }
    SV.occupe = true; if (!auto) U.rendre();
    return (source === 'ga' ? lireGA() : lireKoko()).then(function () {
      SV.occupe = false; if (!auto) O.toast('Chiffres du site à jour', 'ok'); U.rendre(); return true;
    }, function (e) {
      SV.occupe = false; C.etatSite(D()).erreur = e.message; O.enregistrer(); if (!auto) O.toast(e.message, 'bad'); U.rendre(); return false;
    });
  };
  function statutGS() { if (!GS) return Promise.resolve(null); return GS.statut().then(function (x) { SV.gs = x; return x; }, function () { return null; }); }

  /* ================== Petits dessins ================== */
  function courbe(l) {
    if (!l.length) return '';
    var W = 720, H = 160, m = 24, max = Math.max.apply(null, l.map(function (x) { return x.v; }).concat([1])), bw = (W - m) / l.length;
    var barres = l.map(function (x, i) { var h = Math.round(x.v / max * (H - 30)); return '<rect x="' + (m + i * bw + 1).toFixed(1) + '" y="' + (H - 18 - h) + '" width="' + Math.max(1, bw - 2).toFixed(1) + '" height="' + h + '" rx="1.5" class="' + (x.connu ? 'v118-b' : 'v118-b0') + '"><title>' + dfr(x.date) + ' : ' + x.v + ' visiteur(s), ' + x.p + ' page(s)</title></rect>'; }).join('');
    var etiq = l.filter(function (x, i) { return i === 0 || i === l.length - 1 || (l.length > 40 ? x.date.slice(8) === '01' : i % 7 === 0); }).map(function (x) { var i = l.indexOf(x); return '<text x="' + (m + i * bw + bw / 2).toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle">' + dfr(x.date).slice(0, 5) + '</text>'; }).join('');
    return '<svg class="v118-courbe" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Visiteurs par jour"><text x="2" y="12">' + max + '</text><line x1="' + m + '" x2="' + W + '" y1="' + (H - 18) + '" y2="' + (H - 18) + '" class="v118-axe"/>' + barres + etiq + '</svg>';
  }
  function kpi(v, l, e) { return '<div class="carte chiffre"><span class="val">' + v + '</span><span class="lib">' + esc(l) + '</span>' + (e || '') + '</div>'; }
  function tagCat(c) { return O.tag(C.CATS_PAGE[c] || c, {accueil: 'neutre', cours: 'ok', stages: 'info', tarifs: 'warn', accompagnement: 'info', contact: 'warn', blog: 'neutre', autres: 'neutre'}[c] || 'neutre'); }

  /* ================== Liaison ================== */
  function panneauLiaison() {
    var s = C.etatSite(D()), c = compteWP(), gs = SV.gs, choix = SV.choix || (s.source === 'ga' ? 'ga' : 'koko');
    var h = '<div class="carte v118-liaison"><h3>Relier le site</h3>' +
      '<div class="v114-moyens"><label class="v114-moyen' + (choix === 'koko' ? ' actif' : '') + '"><input type="radio" name="v118-src" value="koko"' + (choix === 'koko' ? ' checked' : '') + '> Koko Analytics (conseillé)</label><label class="v114-moyen' + (choix === 'ga' ? ' actif' : '') + '"><input type="radio" name="v118-src" value="ga"' + (choix === 'ga' ? ' checked' : '') + '> Google Analytics</label></div>';
    if (choix === 'koko') {
      h += '<p class="compte">Extension gratuite qui compte les visites sur le site lui-même : pas de cookies, rien n’est envoyé ailleurs. Elle ne compte qu’à partir de son installation.</p><ol class="v114-etapes">' +
        '<li>' + (c ? '✅ Site relié : <b>' + esc(c.site) + '</b>' : 'Reliez le site dans <button class="lien-btn" data-act="v118-comptes">Publier › Comptes</button> (mot de passe d’application WordPress).') + '</li>' +
        '<li>Dans l’administration du site : <b>Extensions › Ajouter une extension</b>, cherchez <b>« Koko Analytics »</b>, puis <b>Installer</b> et <b>Activer</b>.</li>' +
        '<li>Revenez ici et touchez « Tester et lire les chiffres ».</li></ol>' +
        '<div class="btns"><button class="btn prim" data-act="v118-lire" data-src="koko"' + (!bureau() || SV.occupe ? ' disabled' : '') + '>' + (SV.occupe ? 'Lecture en cours…' : 'Tester et lire les chiffres') + '</button></div>';
    } else {
      h += '<p class="compte">Plus de détails (pays, villes, téléphone ou ordinateur, temps passé). Il faut que le site ait déjà Google Analytics, avec un bandeau cookies, et les données des visiteurs passent par Google. Si vous ne savez pas, choisissez Koko Analytics.</p>';
      if (!GS) h += '<p class="compte">À faire depuis l’application installée.</p>';
      else if (!gs || !gs.configure) h += '<p class="compte">Le compte Google n’est pas encore préparé : voyez Inscriptions Google Sheet › Liaison (identifiants Google, à faire une fois). Activez aussi les API « Google Analytics Admin » et « Google Analytics Data » dans le même projet Google Cloud.</p>';
      else if (!gs.analytics) h += '<div class="btns"><button class="btn prim" data-act="v118-ga-relier">Autoriser Google Analytics (lecture seule)</button></div>';
      else {
        h += '<p>✅ Compte Google relié' + (gs.compte ? ' : ' + esc(gs.compte) : '') + '</p>';
        if (SV.proprietes) h += '<div class="champ"><label for="v118-prop">Propriété du site</label><select id="v118-prop"><option value="">— choisir —</option>' + SV.proprietes.map(function (p) { return '<option value="' + esc(p.id) + '"' + (s.propriete === p.id ? ' selected' : '') + '>' + esc(p.nom + (p.compte ? ' (' + p.compte + ')' : '')) + '</option>'; }).join('') + '</select></div>';
        h += '<div class="btns"><button class="btn" data-act="v118-ga-proprietes">' + (SV.proprietes ? 'Recharger les propriétés' : 'Choisir la propriété') + '</button><button class="btn prim" data-act="v118-lire" data-src="ga"' + (!s.propriete || SV.occupe ? ' disabled' : '') + '>' + (SV.occupe ? 'Lecture en cours…' : 'Lire les chiffres') + '</button></div>';
      }
    }
    h += '<div class="btns v118-bas">' + (s.source === 'exemple' || !Object.keys(s.jours).length ? '<button class="btn petit" data-act="v118-exemple">Voir un exemple fictif</button>' : '') + (Object.keys(s.jours).length ? '<button class="btn petit dang" data-act="v118-effacer">Effacer les chiffres gardés</button>' : '') + '</div></div>';
    return h;
  }

  /* ================== L'onglet ================== */
  V.vue = function () {
    var d = D(), s = C.etatSite(d), a = C.analyseSite(d, {periode: SV.periode, auj: O.auj()}), r = a.stats, x = a.croisements;
    var h = '<div class="carte"><div class="v114-ligne"><div class="champ"><label for="v118-per">Période</label><select id="v118-per">' + O.options(C.PERIODES_SITE, SV.periode) + '</select></div>' +
      '<p class="compte v118-etat">' + (s.source ? (s.source === 'exemple' ? '<b>Exemple fictif</b> : reliez le site pour voir les vrais chiffres. ' : 'Source : ' + esc(C.SOURCES_SITE[s.source]) + ' · ') + (s.source !== 'exemple' ? 'mis à jour ' + hfr(s.derniere) : '') : 'Site pas encore relié.') + (s.erreur ? '<br><span class="msg-erreur">⚠ ' + esc(s.erreur) + '</span>' : '') + '</p><span class="esp"></span>' +
      (s.source && s.source !== 'exemple' ? '<button class="btn" data-act="v118-maj"' + (SV.occupe ? ' disabled' : '') + '>' + (SV.occupe ? 'Mise à jour…' : 'Mettre à jour') + '</button>' : '') +
      '<button class="btn" data-act="v118-liaison">' + (SV.liaison || !s.source ? 'Masquer la liaison' : 'Liaison') + '</button>' + (r.aDonnees ? '<button class="btn" data-act="v118-excel">Excel</button><button class="btn" data-act="v118-pdf">PDF</button><button class="btn" data-act="v118-ia">✨ Conseils de l’assistant</button>' : '') + '</div></div>';
    if (SV.liaison || !s.source) h += panneauLiaison();
    if (!r.aDonnees) return h + '<div class="carte"><div class="vide"><div class="gros">🌐</div><p>' + (s.source ? 'Pas de chiffres sur cette période.' : 'Reliez le site pour voir ses visites ici.') + '</p></div></div>';
    h += '<div class="grille g4">' + kpi(n(r.visiteurs), 'visiteurs', evo(r.evolution)) + kpi(n(r.pagesVues), 'pages vues', evo(r.evolutionPages)) + kpi(String(r.moyenneJour).replace('.', ','), 'visiteurs par jour') + kpi(String(r.pagesParVisiteur).replace('.', ','), 'pages par visiteur') +
      (r.enDirect ? kpi(n(r.enDirect.n), 'pages vues dans la dernière heure') : '') + (r.dureeMoyenne !== null ? kpi(duree(r.dureeMoyenne), 'temps moyen d’une visite') : '') + (r.nouveaux !== null ? kpi(n(r.nouveaux), 'nouveaux visiteurs') : '') + '</div>';
    h += '<div class="carte"><h3>Visiteurs par jour</h3>' + courbe(r.parJour) + (r.meilleurJour ? '<p class="compte">Meilleur jour : ' + dfr(r.meilleurJour.date) + ' (' + r.meilleurJour.v + ' visiteurs). ' + (r.precedent.joursConnus ? 'Période précédente : ' + n(r.precedent.visiteurs) + ' visiteurs.' : '') + ' Les visiteurs sont comptés jour par jour : une personne qui revient un autre jour compte deux fois.</p>' : '') + '</div>';
    h += '<div class="carte"><h3>Conseils</h3><ul class="v118-conseils">' + a.conseils.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul><div id="v118-ia-zone"></div></div>';
    h += '<div class="grille g2"><div class="carte"><h3>Jours de la semaine</h3>' + O.barres(r.joursSemaine.map(function (j) { return {l: j.jour, v: j.moyenne}; }), function (v) { return String(v).replace('.', ',') + ' / jour'; }) + '</div>' +
      '<div class="carte"><h3>D’où viennent les visiteurs</h3>' + (r.sources.length ? O.barres(r.sources.map(function (z) { return {l: z.nom, v: z.part}; }), function (v) { return v + ' %'; }) + (r.sourcesDetail.length ? '<details><summary>Sites d’origine</summary><ul class="liste-simple">' + r.sourcesDetail.map(function (z) { return '<li><span>' + esc(z.nom) + '</span><small class="compte">' + n(z.v) + '</small></li>'; }).join('') + '</ul></details>' : '') : '<p class="compte">Pas encore d’origine connue sur ces mois.</p>') + '</div></div>';
    h += '<div class="carte"><h3>Pages les plus vues</h3>' + (r.pages.length ? '<table class="tableau"><thead><tr><th>Page</th><th>Type</th><th class="num">Visiteurs</th><th class="num">Vues</th></tr></thead><tbody>' + r.pages.map(function (p) { return '<tr><td>' + esc(p.t) + '<br><small class="compte">' + esc(p.c) + '</small></td><td>' + tagCat(p.cat) + '</td><td class="num">' + n(p.v) + '</td><td class="num">' + n(p.p) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="v118-cats">' + O.barres(r.categoriesPages.map(function (c) { return {l: c.nom, v: c.part}; }), function (v) { return v + ' %'; }) + '</div><p class="compte">Pages et origines comptées par mois entiers (' + r.moisCouverts.map(function (m) { return m.split('-').reverse().join('/'); }).join(', ') + ').</p>' : '<p class="compte">Pas encore de pages sur ces mois.</p>') + '</div>';
    if (r.pays.length || r.villes.length || r.appareils.length) h += '<div class="grille g3">' + [['pays', 'Pays'], ['villes', 'Villes'], ['appareils', 'Appareils']].map(function (k) { return '<div class="carte"><h3>' + k[1] + '</h3>' + (r[k[0]].length ? O.barres(r[k[0]].slice(0, 8).map(function (z) { return {l: z.nom, v: z.part}; }), function (v) { return v + ' %'; }) : '<p class="compte">—</p>') + '</div>'; }).join('') + '</div>';
    /* Croisements */
    var pu = x.publications;
    h += '<div class="section-titre">Ce qui fait venir sur le site</div><div class="grille g2"><div class="carte"><h3>Après une publication</h3>' + (pu.liste.length ? O.barres(pu.parReseau.filter(function (p) { return p.hausseMoyenne !== null; }).map(function (p) { return {l: p.nom + ' (' + p.n + ')', v: p.hausseMoyenne}; }), function (v) { return (v >= 0 ? '+' : '') + v + ' %'; }) +
      '<details><summary>Le détail (' + pu.liste.length + ')</summary><table class="tableau"><thead><tr><th>Date</th><th>Publication</th><th class="num">Avant</th><th class="num">Après</th><th class="num">Hausse</th></tr></thead><tbody>' + pu.liste.slice(0, 30).map(function (p) { return '<tr><td>' + dfr(p.date) + '</td><td>' + esc(p.titre) + '</td><td class="num">' + String(p.avant).replace('.', ',') + '</td><td class="num">' + String(p.apres).replace('.', ',') + '</td><td class="num">' + (p.hausse === null ? '—' : (p.hausse >= 0 ? '+' : '') + p.hausse + ' %') + '</td></tr>'; }).join('') + '</tbody></table></details>' : '<p class="compte">Pas encore de publication avec assez de jours de visites avant et après.</p>') +
      '<p class="compte">Visiteurs par jour sur les ' + pu.jours + ' jours qui suivent, comparés aux 7 jours d’avant.</p></div>' +
      '<div class="carte"><h3>Après un envoi de messages</h3>' + (x.envois.liste.length ? O.barres(x.envois.parMoyen.filter(function (p) { return p.hausseMoyenne !== null; }).map(function (p) { return {l: p.nom + ' (' + p.n + ')', v: p.hausseMoyenne}; }), function (v) { return (v >= 0 ? '+' : '') + v + ' %'; }) : '<p class="compte">Pas encore d’envoi mesurable.</p>') + '</div></div>';
    if (x.stages.length) h += '<div class="carte"><h3>Pages des stages et inscriptions</h3><table class="tableau"><thead><tr><th>Stage</th><th>Page(s)</th><th class="num">Visiteurs</th><th class="num">Inscrits</th><th class="num">Taux</th></tr></thead><tbody>' + x.stages.map(function (z) { return '<tr><td>' + esc(z.titre) + '<br><small class="compte">' + dfr(z.debut) + '</small></td><td>' + esc(z.pages.join(', ')) + '</td><td class="num">' + n(z.visiteurs) + '</td><td class="num">' + z.inscrits + '</td><td class="num">' + (z.taux === null ? '—' : String(z.taux).replace('.', ',') + ' %') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    var ad = x.adhesions, mc = ad.mois.filter(function (m) { return m.connu; });
    if (mc.length) h += '<div class="carte"><h3>Visites, séances d’essai et nouveaux adhérents</h3><table class="tableau"><thead><tr><th>Mois</th><th class="num">Visiteurs</th><th class="num">Essais</th><th class="num">Nouveaux adhérents</th></tr></thead><tbody>' + mc.map(function (m) { return '<tr><td>' + m.mois.split('-').reverse().join('/') + '</td><td class="num">' + n(m.visiteurs) + '</td><td class="num">' + m.essais + '</td><td class="num">' + m.nouveaux + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<p class="compte">' + (ad.visitesParEssai ? 'Environ ' + ad.visitesParEssai + ' visites pour une séance d’essai. ' : '') + (ad.visitesParAdherent ? 'Environ ' + ad.visitesParAdherent + ' visites pour un nouvel adhérent.' : '') + '</p></div>';
    return h;
  };
  V.apres = function (z) {
    var p = z.querySelector('#v118-per'); if (p) p.onchange = function () { SV.periode = p.value; U.rendre(); };
    z.querySelectorAll('input[name=v118-src]').forEach(function (r) { r.onchange = function () { SV.choix = r.value; if (r.value === 'ga') statutGS().then(function () { U.rendre(); }); else U.rendre(); }; });
    var pr = z.querySelector('#v118-prop'); if (pr) pr.onchange = function () { var v = pr.value; O.modifier(function (d) { var s = C.etatSite(d); if (s.propriete !== v) { s.propriete = /^properties\/\d{1,15}$/.test(v) ? v : ''; if (s.source === 'ga') { s.jours = {}; s.mois = {}; s.derniere = ''; } } }); };
  };

  U.ajouterActions({
    'v118-liaison': function () { SV.liaison = !SV.liaison; if (SV.liaison) statutGS().then(function () { U.rendre(); }); U.rendre(); },
    'v118-comptes': function () { U.etat.sous.publier = 'comptes'; U.aller('publier'); },
    'v118-lire': function (el) {
      var src = el.dataset.src, s = C.etatSite(D());
      if (s.source !== src) { s.jours = {}; s.mois = {}; s.derniere = ''; s.source = src === 'ga' ? 'ga' : 'koko'; delete s.enDirect; }
      V.mettreAJour(false).then(function (ok) { if (ok) SV.liaison = false; U.rendre(); });
    },
    'v118-maj': function () { V.mettreAJour(false); },
    'v118-exemple': function () { O.modifier(function (d) { C.exempleSite(d, O.auj()); }, 'Exemple fictif chargé'); },
    'v118-effacer': function () { Socle.ui.confirmer('Effacer les chiffres du site gardés dans le logiciel ? (Ils restent sur le site ou dans Google Analytics.)', function () { O.modifier(function (d) { d.siteStats = {}; }, 'Chiffres effacés'); }); },
    'v118-ga-relier': function () {
      var g = SV.gs || {}; O.toast('Terminez dans le navigateur qui s’ouvre…', 'info');
      GS.connecter({ecriture: !!g.ecriture, mail: !!g.mail, drive: !!g.drive, reponses: !!g.reponses, analytics: true}).then(function (r) {
        if (!r || !r.ok) { O.toast((r && r.erreur) || 'Connexion impossible', 'bad'); return; }
        if (!r.analytics) O.toast('Google Analytics n’a pas été autorisé (case non cochée dans le navigateur).', 'bad'); else O.toast('Google Analytics autorisé', 'ok');
        return statutGS().then(function () { if (r.analytics) return V.proprietes(); });
      }).then(function () { U.rendre(); });
    },
    'v118-ga-proprietes': function () { V.proprietes().then(function () { U.rendre(); }); },
    'v118-excel': function () { if (!O.horsCadre() || !window.CarnetV114) return; try { CarnetV114.telecharger(CarnetV114.fichier(C.tableauExcel(D(), 'site', {periode: SV.periode}, O.auj()))); } catch (e) { O.toast(e.message, 'bad'); } },
    'v118-pdf': function () { if (!O.horsCadre() || !S || !S.exports) return; S.exports.exporterPDF('site-internet', 'Site internet — ' + C.PERIODES_SITE[SV.periode].toLowerCase(), V.pdfBlocs()); },
    'v118-ia': function () {
      var t = C.resumeSiteIA(C.analyseSite(D(), {periode: SV.periode, auj: O.auj()}));
      if (document.getElementById('v118-ia-zone')) O.demanderIA(t, 'v118-ia-zone'); else O.copier(t, 'Résumé copié : collez-le dans l’assistant');
    }
  });
  V.proprietes = function () {
    return GS.gaProprietes().then(function (r) {
      if (!r || !r.ok) { O.toast((r && r.erreur) || 'Propriétés introuvables', 'bad'); return; }
      SV.proprietes = r.proprietes;
      if (!r.proprietes.length) O.toast('Aucune propriété Google Analytics sur ce compte', 'bad');
      else if (r.proprietes.length === 1) { var s = C.etatSite(D()); s.propriete = r.proprietes[0].id; O.enregistrer(); }
    });
  };
  V.pdfBlocs = function () {
    var a = C.analyseSite(D(), {periode: SV.periode, auj: O.auj()}), r = a.stats;
    return [{texte: 'Du ' + dfr(r.du) + ' au ' + dfr(r.au) + ' — ' + (C.SOURCES_SITE[r.source] || '') + '. Visiteurs : ' + n(r.visiteurs) + (r.evolution !== null ? ' (' + (r.evolution >= 0 ? '+' : '') + r.evolution + ' %)' : '') + ' · pages vues : ' + n(r.pagesVues) + ' · ' + String(r.moyenneJour).replace('.', ',') + ' visiteurs par jour.'},
      {tableau: {colonnes: [{cle: 'p', titre: 'Page'}, {cle: 'v', titre: 'Visiteurs'}, {cle: 'vu', titre: 'Pages vues'}], lignes: r.pages.slice(0, 15).map(function (p) { return {p: p.t, v: n(p.v), vu: n(p.p)}; })}},
      {tableau: {colonnes: [{cle: 'o', titre: 'D’où'}, {cle: 'x', titre: 'Part'}], lignes: r.sources.map(function (z) { return {o: z.nom, x: z.part + ' %'}; })}},
      {texte: 'Conseils : ' + a.conseils.join(' — ')}];
  };

  /* ---------- Accueil : visites de la semaine ---------- */
  function accueil() {
    if (U.etat.vue !== 'accueil') return;
    var z = document.querySelector('#vue [data-cle=saison] .ac15-chiffres'); if (!z || z.querySelector('.v118-ac')) return;
    var w = null; try { w = C.visitesSemaine(D(), O.auj()); } catch (e) { w = null; }
    if (!w) return;
    z.insertAdjacentHTML('beforeend', '<div class="v118-ac"><b>' + n(w.v) + '</b><span>visites du site (7 jours)' + (w.evolution !== null ? ' ' + (w.evolution >= 0 ? '▲ +' : '▼ ') + w.evolution + ' %' : '') + '</span></div>');
  }
  var obs = new MutationObserver(function () { accueil(); if (U.etat.vue === 'stats' && U.etat.sous.stats === 'site') { var z = document.getElementById('vue'); if (z && z.querySelector('#v118-per')) V.apres(z); } });
  function demarrer() {
    var z = document.getElementById('vue'); if (z) obs.observe(z, {childList: true}); accueil();
    setTimeout(function () { if (C.reglages(D()).site.auto) V.mettreAJour(true); }, 6000);
    setInterval(function () { if (C.reglages(D()).site.auto) V.mettreAJour(true); }, 3600000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
