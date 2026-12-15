/*
 * Un chemin vers Soi — interface
 * ------------------------------------------------------------------
 * Une seule base de code pour l'application Windows/Mac et la page Claude
 * (mode réduit). Données dans localStorage, clé « carnetdesoi.donnees »,
 * suivies par le socle (sauvegardes, Ctrl+Z, corbeille, mode démo).
 */
(function () {
  'use strict';
  var CLE = 'carnetdesoi.donnees';
  var CLE_UI = 'carnetdesoi.affichage';
  var S = window.Socle || null;
  var D = null;
  var auj = function () { return CDS.dateISO(new Date()); };

  function lundiDe(iso) { return CDS.ajouterJours(iso, 1 - CDS.jourSemaine(iso)); }
  var UI = lireUI();
  var etat = {vue: 'tableau', saison: CDS.saison(), semaine: lundiDe(auj()), sous: {}, filtre: {}, tri: {}, coffre: null, selection: {}};

  function lireUI() { try { return JSON.parse(localStorage.getItem(CLE_UI)) || {}; } catch (e) { return {}; } }
  function ecrireUI() { try { localStorage.setItem(CLE_UI, JSON.stringify(UI)); } catch (e) { /* plein */ } }

  /* ================== Données ================== */
  function charger() {
    var brut = null;
    try { brut = JSON.parse(localStorage.getItem(CLE)); } catch (e) { brut = null; }
    D = CDS.migrer(brut || CDS.vide());
    if (S && S.conf) S.conf.entete = D.asso.nom + (D.asso.sousTitre ? ' — ' + D.asso.sousTitre : '');
  }
  var minuteur = null;
  function enregistrer() {
    try { localStorage.setItem(CLE, JSON.stringify(D)); }
    catch (e) { toast('Enregistrement impossible : la mémoire est pleine. Exportez une sauvegarde puis videz la corbeille.', 'bad'); }
  }
  /* Toute modification passe par ici : on modifie, on enregistre, on redessine */
  function modifier(fn, message) {
    try { fn(D); } catch (e) { toast(e.message || String(e), 'bad'); return false; }
    enregistrer();
    rendre();
    if (window.CarnetV16 && CarnetV16.apresModification(message)) return true;
    if (message) toast(message, 'ok');
    return true;
  }
  function toast(m, type) { if (S && S.notifications) S.notifications.toast(m, type || 'info'); else console.log(m); }

  /* ================== Petits outils d'affichage ================== */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  var eur = CDS.euros, dfr = CDS.dateFR;
  function initiales(a) { if (a && a.photo && a.photo.mini && a.photo.accord) return '<img class="avatar-photo" src="' + esc(a.photo.mini) + '" alt="">'; return esc(((a.prenom || '?')[0] + (a.nom || '')[0] || '').toUpperCase()); }
  function adh(id) { return CDS.parId(D.adherents, id); }
  function nom(id) { var a = adh(id); return a ? CDS.nomComplet(a) : '—'; }
  function lieuNom(id) { var l = CDS.parId(D.lieux, id); return l ? l.nom : '—'; }
  function coursLib(c) { return c ? (c.nom + ' · ' + CDS.JOURS[c.jour] + ' ' + c.debut + ' · ' + lieuNom(c.lieuId)) : '—'; }
  function tag(t, cl) { return '<span class="tag ' + (cl || 'neutre') + '">' + esc(t) + '</span>'; }
  function statutTag(a) { return a.statut === 'essai' ? tag('Essai', 'info') : a.statut === 'ancien' ? tag('Ancien', 'neutre') : tag('Actif', 'ok'); }
  function soldeTag(id) {
    var s = CDS.soldeSeances(D, id);
    if (!s.achetees && !s.consommees) return tag('Pas de carte', 'neutre');
    return tag(s.solde + ' séance' + (Math.abs(s.solde) > 1 ? 's' : ''), s.solde < 0 ? 'bad' : s.solde <= 1 ? 'warn' : 'ok');
  }
  function optionsAdherents(sel, avecVide) {
    var l = D.adherents.filter(function (a) { return a.statut !== 'ancien' || a.id === sel; }).sort(function (x, y) { return CDS.nomComplet(x).localeCompare(CDS.nomComplet(y), 'fr'); });
    return (avecVide ? '<option value="">— Choisir —</option>' : '') + l.map(function (a) { return '<option value="' + a.id + '"' + (a.id === sel ? ' selected' : '') + '>' + esc(CDS.nomComplet(a)) + '</option>'; }).join('');
  }
  function options(obj, sel) { return Object.keys(obj).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(obj[k]) + '</option>'; }).join(''); }

  /* Champs de formulaire. type : text, date, time, nombre, euros, km, minutes, select, textarea, coche */
  function champ(o) {
    var id = 'f-' + o.k, v = o.val == null ? '' : o.val;
    var lab = '<label for="' + id + '">' + esc(o.label) + (o.req ? ' *' : '') + '</label>';
    var unite = {euros: '€', km: 'km', minutes: 'min', places: 'pl.'}[o.type];
    var inp;
    if (o.type === 'select') inp = '<select id="' + id + '" data-k="' + o.k + '">' + o.options + '</select>';
    else if (o.type === 'textarea') inp = '<textarea id="' + id + '" data-k="' + o.k + '" placeholder="' + esc(o.ph || '') + '">' + esc(v) + '</textarea>';
    else if (o.type === 'coche') return '<label class="coche"><input type="checkbox" id="' + id + '" data-k="' + o.k + '"' + (v ? ' checked' : '') + '> ' + esc(o.label) + '</label>';
    else if (unite || o.type === 'nombre') inp = '<div class="unite"><input id="' + id + '" data-k="' + o.k + '" data-num="' + (o.max || '') + '" inputmode="decimal" value="' + esc(typeof v === 'number' ? String(v).replace('.', ',') : v) + '"><span>' + (unite || '') + '</span></div>';
    else inp = '<input id="' + id + '" data-k="' + o.k + '" type="' + (o.type || 'text') + '" value="' + esc(v) + '" placeholder="' + esc(o.ph || '') + '"' + (o.req ? ' data-req="1"' : '') + '>';
    return '<div class="champ' + (o.cl ? ' ' + o.cl : '') + '">' + lab + inp + (o.aide ? '<span class="aide-champ">' + esc(o.aide) + '</span>' : '') + '</div>';
  }
  /* Lit un formulaire ; marque les erreurs dans les champs ; renvoie null si erreur */
  function lireForm(racine) {
    var v = {}, ok = true;
    racine.querySelectorAll('[data-k]').forEach(function (el) {
      var k = el.dataset.k, c = el.closest('.champ');
      if (c) { c.classList.remove('erreur'); var m = c.querySelector('.msg'); if (m) m.remove(); }
      if (el.type === 'checkbox') { v[k] = el.checked; return; }
      if (el.dataset.num !== undefined) {
        var max = el.dataset.num ? +el.dataset.num : undefined;
        if (el.value.trim() === '') { v[k] = null; return; }
        var n = CDS.nombre(el.value, max);
        if (n == null) { ok = false; erreurChamp(c, 'Écrivez un nombre positif, par exemple 12' + (max ? ' (au plus ' + max.toLocaleString('fr-FR') + ')' : '')); return; }
        v[k] = n; return;
      }
      v[k] = el.value.trim();
      if (el.dataset.req && !v[k]) { ok = false; erreurChamp(c, 'Ce champ est obligatoire : remplissez-le'); }
      if (el.type === 'date' && v[k] && !/^\d{4}-\d{2}-\d{2}$/.test(v[k])) { ok = false; erreurChamp(c, 'Date incomplète : choisissez-la dans le calendrier'); }
    });
    if (!ok) { var pe = racine.querySelector('.champ.erreur input, .champ.erreur select, .champ.erreur textarea'); if (pe) { pe.focus(); if (pe.scrollIntoView) pe.scrollIntoView({block: 'center'}); } toast('Il manque quelque chose : regardez les champs en rouge', 'warn'); }
    return ok ? v : null;
  }
  function erreurChamp(c, txt) { if (!c) return; c.classList.add('erreur'); var s = document.createElement('span'); s.className = 'msg'; s.textContent = txt; c.appendChild(s); }

  /* Tableau triable */
  function tableau(id, colonnes, lignes, opts) {
    opts = opts || {};
    var t = etat.tri[id] || {col: opts.triDefaut || colonnes[0].k, desc: !!opts.triDesc};
    var col = colonnes.find(function (c) { return c.k === t.col; }) || colonnes[0];
    var tri = lignes.slice().sort(function (a, b) {
      var x = col.tri ? col.tri(a) : a[col.k], y = col.tri ? col.tri(b) : b[col.k];
      var r = (typeof x === 'number' && typeof y === 'number') ? x - y : String(x == null ? '' : x).localeCompare(String(y == null ? '' : y), 'fr', {numeric: true});
      return t.desc ? -r : r;
    });
    if (!lignes.length) return '<div class="tableau-wrap"><div class="vide"><div class="gros">' + (opts.videIco || '🌿') + '</div><p>' + esc(opts.vide || 'Rien pour l’instant.') + '</p>' + (opts.videBtn || '') + '</div></div>';
    return '<div class="tableau-wrap"><table class="tab' + (opts.statique ? ' statique' : '') + '"><thead><tr>' + colonnes.map(function (c) {
      return '<th data-act="trier" data-t="' + id + '" data-c="' + c.k + '" class="' + (c.num ? 'num ' : '') + (c.k === t.col ? 'tri' + (t.desc ? ' desc' : '') : '') + '">' + esc(c.titre) + '</th>';
    }).join('') + '</tr></thead><tbody>' + tri.map(function (l) {
      return '<tr' + (opts.act ? ' data-act="' + opts.act + '" data-id="' + esc(l.id) + '"' : '') + '>' + colonnes.map(function (c) {
        return '<td' + (c.num ? ' class="num"' : '') + '>' + (c.html ? c.html(l) : esc(l[c.k])) + '</td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody></table></div>';
  }
  function onglets(vue, liste) {
    var cur = etat.sous[vue] || liste[0][0];
    return '<div class="onglets" role="tablist">' + liste.map(function (o) { return '<button role="tab" data-act="sous" data-v="' + vue + '" data-s="' + o[0] + '"' + (o[0] === cur ? ' class="actif"' : '') + '>' + esc(o[1]) + '</button>'; }).join('') + '</div>';
  }
  function sous(vue, defaut) { return etat.sous[vue] || defaut; }
  function barres(items, fmt) {
    var max = Math.max.apply(null, items.map(function (i) { return Math.abs(i.v); }).concat([1]));
    return '<div class="barres">' + items.map(function (i) { return '<div class="barre"><span>' + esc(i.l) + '</span><div class="fond"><div class="plein' + (i.v < 0 ? ' neg' : '') + '" style="width:' + Math.round(Math.abs(i.v) / max * 100) + '%"></div></div><span>' + esc(fmt ? fmt(i.v) : i.v) + '</span></div>'; }).join('') + '</div>';
  }

  /* ================== Panneau de détail ================== */
  var detail = {ouvert: false, rendre: null};
  function ouvrirDetail(titre, html, apres, rendreFn) {
    document.getElementById('detail').classList.remove('large');
    document.getElementById('detail-titre').textContent = titre;
    var c = document.getElementById('detail-contenu'); c.innerHTML = html;
    document.getElementById('detail').classList.add('ouvert');
    detail.ouvert = true; detail.rendre = rendreFn || null;
    if (apres) apres(c);
    var f = c.querySelector('input:not([type=checkbox]), select, textarea'); if (f && !rendreFn) setTimeout(function () { try { f.focus(); } catch (e) { /* rien */ } }, 50);
  }
  function fermerDetail(force) { if (force !== true && window.CarnetV16 && CarnetV16.retenirFermeture && CarnetV16.retenirFermeture(function () { fermerDetail(true); })) return; if (window.CarnetV16) CarnetV16.propre(); document.getElementById('detail').classList.remove('ouvert'); detail.ouvert = false; detail.rendre = null; }
  function rafraichirDetail() { if (detail.ouvert && detail.rendre) { if (CDS.debutTour) CDS.debutTour(); try { detail.rendre(); } catch (e) { fermerDetail(); } finally { if (CDS.finTour) CDS.finTour(); } } }

  /* ================== Navigation ================== */
  var VUES = {
    tableau: ['Tableau de bord', vueTableau], adherents: ['Adhérents', vueAdherents], planning: ['Planning et présences', vuePlanning],
    paiements: ['Cartes et paiements', vuePaiements], individuels: ['Accompagnements personnalisés', vueIndividuels], stages: ['Stages et ateliers', vueStages],
    association: ['Association et comptabilité', vueAssociation], communication: ['Communication', vueCommunication], bibliotheque: ['Bibliothèque', vueBibliotheque],
    stats: ['Statistiques', vueStats], sauvegarde: ['Sauvegarde', vueSauvegarde], reglages: ['Réglages', vueReglages, function (z) { if (window.CarnetV15 && CarnetV15.apresReglages) CarnetV15.apresReglages(z); }], aide: ['Aide', vueAide]
  };
  function aller(v, garderDetail) {
    if (!VUES[v]) v = 'tableau';
    etat.vue = v; if (!garderDetail) fermerDetail();
    if (S && S.usage) try { S.usage.noter('ecran:' + v); } catch (e) { /* rien */ }
    rendre();
    var z = document.getElementById('vue'); if (z) z.scrollTop = 0;
  }
  function rendre() { if (CDS.debutTour) CDS.debutTour(); try { return rendreBrut.apply(this, arguments); } finally { if (CDS.finTour) CDS.finTour(); } }
  function rendreBrut() {
    var v = VUES[etat.vue];
    document.getElementById('titre').textContent = v[0];
    document.getElementById('sous-titre').textContent = ['tableau', 'adherents', 'paiements', 'association', 'stats'].indexOf(etat.vue) >= 0 ? 'Saison ' + etat.saison.replace('-', '–') : '';
    document.querySelectorAll('#nav button, .side .bas button').forEach(function (b) { b.classList.toggle('actif', b.dataset.vue === etat.vue); });
    document.getElementById('nom-asso').textContent = D.asso.nom && D.asso.nom !== 'Un chemin vers Soi' ? D.asso.nom : (D.asso.sousTitre || 'Hatha yoga');
    document.getElementById('bandeau-exemple').hidden = !D.exemple;
    var z = document.getElementById('vue');
    var focus = document.activeElement && z.contains(document.activeElement) && document.activeElement.id ? {id: document.activeElement.id, pos: document.activeElement.selectionStart} : null;
    try { z.innerHTML = v[1](); if (v[2]) v[2](z); } catch (e) { z.innerHTML = '<div class="carte">Cet écran n’a pas pu s’afficher : ' + esc(e.message) + '</div>'; if (S && S.plantages) S.plantages.noter(e, 'écran ' + etat.vue); }
    if (focus) { var el = document.getElementById(focus.id); if (el) { el.focus(); try { el.setSelectionRange(focus.pos, focus.pos); } catch (e) { /* champ sans curseur */ } } }
    pastilles();
    rafraichirDetail();
  }
  function pastilles() {
    var al = CDS.alertes(D, auj());
    var na = al.filter(function (a) { return a.type === 'adhesion'; }).length;
    var np = al.filter(function (a) { return a.type === 'impaye' || a.type === 'cheques'; }).length;
    var pa = document.getElementById('past-adh'), pp = document.getElementById('past-pay');
    pa.hidden = !na; pa.textContent = na; pp.hidden = !np; pp.textContent = np;
    var nf = al.filter(function (a) { return a.type === 'depot'; }).length, pf = document.getElementById('past-fly');
    if (pf) { pf.hidden = !nf; pf.textContent = nf; }
  }

  /* ================== 1. Tableau de bord ================== */
  function vueTableau() {
    if (!D.adherents.length && !D.cours.length) {
      return '<div class="carte"><div class="vide"><div class="gros">🪷</div><h2>Bienvenue dans Un chemin vers Soi</h2>' +
        '<p>Pour commencer : renseignez les lieux et les cours de la semaine, puis ajoutez les adhérents. Vous pouvez aussi charger un exemple fictif pour découvrir le logiciel.</p>' +
        '<div class="btns" style="justify-content:center"><button class="btn prim" data-act="aller" data-v="planning" data-s="lieux">1. Ajouter les lieux et les cours</button><button class="btn" data-act="nouvel-adherent">2. Ajouter un adhérent</button><button class="btn" data-act="charger-exemple">Charger l’exemple fictif</button></div></div></div>';
    }
    var sa = etat.saison, cpt = CDS.compta(D, sa), al = CDS.alertes(D, auj());
    var ajour = D.adherents.filter(function (a) { return CDS.adhesionAJour(D, a.id, sa); }).length;
    var lun = lundiDe(auj()), dim = CDS.ajouterJours(lun, 6);
    CDS.genererSeances(D, lun, dim);
    var sem = D.seances.filter(function (s) { return s.date >= lun && s.date <= dim; }).sort(function (a, b) { return (a.date + heureDe(a)).localeCompare(b.date + heureDe(b)); });
    var ch = CDS.chequesARemettre(D), totCh = ch.reduce(function (m, p) { return m + p.montant; }, 0);
    var dues = CDS.seancesDues(D);
    var h = '<div class="grille g4">' +
      kpi(ajour, 'adhérents à jour', D.adherents.filter(function (a) { return a.statut === 'essai'; }).length + ' en essai', 'adherents') +
      kpi(sem.filter(function (s) { return !s.annulee; }).length, 'cours cette semaine', sem.filter(function (s) { return s.annulee; }).length + ' annulé(s)', 'planning') +
      kpi(eur(cpt.totalRecettes), 'recettes de la saison', 'résultat ' + eur(cpt.resultat), 'association') +
      kpi(ch.length, 'chèques à déposer', eur(totCh), 'paiements', 'cheques') +
      kpi(dues.seances, 'séances payées d’avance', 'valeur ' + eur(dues.valeur), 'paiements', 'cartes') + '</div>';
    h += '<div class="grille g2" style="margin-top:16px">';
    h += '<div class="carte"><h3>À faire <span class="esp"></span>' + tag(al.length + '', al.length ? 'warn' : 'ok') + '</h3>' + (al.length ? al.slice(0, 12).map(function (a, i) { return '<div class="alerte ' + a.niveau + '" data-act="alerte" data-i="' + i + '">' + (a.niveau === 'warn' ? '⚠' : 'ℹ') + ' <span>' + esc(a.texte) + '</span></div>'; }).join('') + (al.length > 12 ? '<p class="compte">… et ' + (al.length - 12) + ' autre(s)</p>' : '') : '<p class="compte">Rien d’urgent. Belle journée !</p>') + '</div>';
    h += '<div class="carte"><h3>Cette semaine</h3>' + (sem.length ? '<ul class="liste-simple">' + sem.map(function (s) {
      var c = CDS.parId(D.cours, s.coursId);
      return '<li data-act="seance" data-id="' + s.id + '" style="cursor:pointer"><span><b>' + esc(capital(CDS.JOURS[CDS.jourSemaine(s.date)])) + ' ' + dfr(s.date).slice(0, 5) + '</b> · ' + esc(c ? CDS.heureSeance(D, s) : '') + ' · ' + esc(c ? lieuNom(c.lieuId) : '') + '</span>' + (s.annulee ? tag('Annulé', 'bad') : tag(CDS.inscritsSeance(s) + (c && c.capacite ? ' / ' + c.capacite : '') + ' présents', CDS.inscritsSeance(s) ? 'ok' : 'neutre')) + '</li>';
    }).join('') + '</ul>' : '<p class="compte">Aucun cours cette semaine (vacances ?).</p>') + '<button class="btn petit" data-act="aller" data-v="planning">Ouvrir le planning</button></div>';
    var der = D.paiements.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 6);
    h += '<div class="carte"><h3>Derniers encaissements</h3>' + (der.length ? '<ul class="liste-simple">' + der.map(function (p) { return '<li><span>' + esc(p.libelle) + '<br><small>' + dfr(p.date) + ' · ' + esc(CDS.MODES[p.mode]) + '</small></span><b>' + eur(p.montant) + '</b></li>'; }).join('') + '</ul>' : '<p class="compte">Aucun encaissement.</p>') + '</div>';
    var prochains = D.stages.filter(function (s) { return s.debut >= auj(); }).sort(function (a, b) { return a.debut < b.debut ? -1 : 1; });
    h += '<div class="carte"><h3>Prochains stages et ateliers</h3>' + (prochains.length ? '<ul class="liste-simple">' + prochains.map(function (s) { var b = CDS.budgetStage(D, s); return '<li data-act="stage" data-id="' + s.id + '" style="cursor:pointer"><span><b>' + esc(s.titre) + '</b><br><small>' + dfr(s.debut) + ' · ' + esc(s.lieu) + '</small></span>' + tag(b.inscrits + (s.places ? ' / ' + s.places : '') + ' inscrits', b.seuil != null && b.inscrits < b.seuil ? 'warn' : 'ok') + '</li>'; }).join('') + '</ul>' : '<p class="compte">Aucun stage prévu.</p>') + '</div>';
    h += '</div>';
    return h;
  }
  function kpi(val, lib, det, vue, s) { return '<div class="carte chiffre cliquable" data-act="aller" data-v="' + vue + '"' + (s ? ' data-s="' + s + '"' : '') + '><span class="val">' + esc(val) + '</span><span class="lib">' + esc(lib) + '</span><span class="det">' + esc(det) + '</span></div>'; }
  function capital(s) { return s ? s[0].toUpperCase() + s.slice(1) : ''; }
  function heureDe(s) { return CDS.heureSeance(D, s); }

  /* ================== 2. Adhérents ================== */
  function listeAdherents() {
    var f = etat.filtre.adh || {q: '', statut: 'actuels', lieu: ''};
    var q = (f.q || '').toLowerCase();
    return D.adherents.filter(function (a) {
      if (f.statut === 'actuels' && a.statut === 'ancien') return false;
      if (f.statut && f.statut !== 'actuels' && f.statut !== 'tous' && a.statut !== f.statut) return false;
      if (f.statut === 'nonajour' && CDS.adhesionAJour(D, a.id, etat.saison)) return false;
      if (f.lieu && a.lieuHabituel !== f.lieu) return false;
      if (q && (CDS.nomComplet(a) + ' ' + (a.ville || '') + ' ' + (a.tel || '') + ' ' + (a.mail || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).map(function (a) {
      var s = CDS.soldeSeances(D, a.id);
      return {id: a.id, a: a, nom: CDS.nomComplet(a), ville: a.ville || '', lieu: lieuNom(a.lieuHabituel), statut: a.statut, adhesion: CDS.adhesionAJour(D, a.id, etat.saison) ? 1 : 0, solde: s.achetees || s.consommees ? s.solde : -999, tel: a.tel || ''};
    });
  }
  function vueAdherents() {
    var oA = window.CarnetV126 ? onglets('adherents', [['liste', 'Adhérents'], ['prestataires', 'Intervenants et prestataires']].concat(window.CarnetV132 ? [['cartes', 'Cartes d’adhérent'], ['reinscription', 'Réinscriptions']] : [])) : '';
    if (oA && sous('adherents', 'liste') === 'prestataires') return oA + CarnetV126.vuePrestataires();
    if (oA && window.CarnetV132 && sous('adherents', 'liste') === 'cartes') return oA + CarnetV132.vueCartes();
    if (oA && window.CarnetV132 && sous('adherents', 'liste') === 'reinscription') return oA + CarnetV132.vueReinscription();
    return oA + vueAdherentsListe();
  }
  function vueAdherentsListe() {
    var f = etat.filtre.adh || {q: '', statut: 'actuels', lieu: ''};
    var l = listeAdherents();
    var h = '<div class="outils-liste"><input type="search" id="q-adh" data-filtre="adh.q" placeholder="Nom, ville, téléphone…" value="' + esc(f.q) + '">' +
      '<select data-filtre="adh.statut"><option value="actuels"' + (f.statut === 'actuels' ? ' selected' : '') + '>Actifs et essais</option><option value="actif"' + (f.statut === 'actif' ? ' selected' : '') + '>Actifs</option><option value="essai"' + (f.statut === 'essai' ? ' selected' : '') + '>Séance d’essai</option><option value="nonajour"' + (f.statut === 'nonajour' ? ' selected' : '') + '>Adhésion à régler</option><option value="ancien"' + (f.statut === 'ancien' ? ' selected' : '') + '>Anciens</option><option value="tous"' + (f.statut === 'tous' ? ' selected' : '') + '>Tous</option></select>' +
      '<select data-filtre="adh.lieu"><option value="">Tous les lieux</option>' + D.lieux.map(function (x) { return '<option value="' + x.id + '"' + (f.lieu === x.id ? ' selected' : '') + '>' + esc(x.nom) + '</option>'; }).join('') + '</select>' +
      '<span class="compte">' + l.length + ' personne(s)</span><span class="esp"></span>' +
      '<button class="btn petit" data-act="bascule-cartes">' + (UI.cartes ? '☰ Liste' : '▦ Cartes') + '</button><button class="btn prim" data-act="nouvel-adherent">+ Nouvel adhérent</button></div>';
    if (UI.cartes && l.length) {
      h += '<div class="cartes-liste">' + l.map(function (x) { return '<div class="mini" data-act="adherent" data-id="' + x.id + '"><div class="btns"><span class="avatar">' + initiales(x.a) + '</span><div><b>' + esc(x.nom) + '</b><small class="compte">' + esc(x.ville) + '</small></div></div><div class="btns" style="margin-top:10px">' + statutTag(x.a) + (x.adhesion ? tag('Adhésion ✓', 'ok') : tag('Adhésion à régler', 'warn')) + soldeTag(x.id) + '</div></div>'; }).join('') + '</div>';
    } else {
      h += tableau('adh', [
        {k: 'nom', titre: 'Nom', html: function (x) { return '<div class="btns"><span class="avatar">' + initiales(x.a) + '</span><b>' + esc(x.nom) + '</b></div>'; }},
        {k: 'ville', titre: 'Ville'}, {k: 'lieu', titre: 'Lieu habituel'},
        {k: 'statut', titre: 'Statut', html: function (x) { return statutTag(x.a); }},
        {k: 'adhesion', titre: 'Adhésion ' + etat.saison, html: function (x) { return x.adhesion ? tag('À jour', 'ok') : tag('À régler', 'warn'); }},
        {k: 'solde', titre: 'Séances restantes', num: true, html: function (x) { return soldeTag(x.id); }},
        {k: 'tel', titre: 'Téléphone'}
      ], l, {act: 'adherent', vide: D.adherents.length ? 'Personne ne correspond à ces filtres.' : 'Aucun adhérent pour l’instant.', videIco: '🧘', videBtn: '<button class="btn prim" data-act="nouvel-adherent">+ Ajouter le premier adhérent</button>'});
    }
    return h;
  }
  function formAdherent(a) {
    a = a || {statut: 'actif', rgpd: false, image: false, newsletter: true};
    return '<div class="form">' +
      '<fieldset><legend>Identité</legend><div class="ligne2">' + champ({k: 'prenom', label: 'Prénom', val: a.prenom, req: true}) + champ({k: 'nom', label: 'Nom', val: a.nom, req: true}) + '</div>' +
      '<div class="ligne2">' + champ({k: 'naissance', label: 'Date de naissance', type: 'date', val: a.naissance}) + champ({k: 'statut', label: 'Statut', type: 'select', options: options({actif: 'Actif', essai: 'Séance d’essai', ancien: 'Ancien'}, a.statut)}) + '</div></fieldset>' +
      '<fieldset><legend>Coordonnées</legend><div class="ligne2">' + champ({k: 'tel', label: 'Téléphone', type: 'tel', val: a.tel}) + champ({k: 'mail', label: 'E-mail', type: 'email', val: a.mail}) + '</div>' +
      champ({k: 'adresse', label: 'Adresse', val: a.adresse}) + '<div class="ligne2">' + champ({k: 'cp', label: 'Code postal', val: a.cp}) + champ({k: 'ville', label: 'Ville', val: a.ville}) + '</div></fieldset>' +
      (window.CarnetV114 ? CarnetV114.champsContact(a, champ, options) : '') +
      '<fieldset><legend>En cas d’urgence</legend><div class="ligne2">' + champ({k: 'urgenceNom', label: 'Personne à prévenir', val: a.urgenceNom}) + champ({k: 'urgenceTel', label: 'Son téléphone', type: 'tel', val: a.urgenceTel}) + '</div></fieldset>' +
      '<fieldset><legend>Pratique</legend><div class="ligne2">' + champ({k: 'lieuHabituel', label: 'Lieu habituel', type: 'select', options: '<option value="">—</option>' + D.lieux.map(function (l) { return '<option value="' + l.id + '"' + (l.id === a.lieuHabituel ? ' selected' : '') + '>' + esc(l.nom) + '</option>'; }).join('')}) +
      champ({k: 'niveau', label: 'Niveau', type: 'select', options: options({'Débutant': 'Débutant', 'Intermédiaire': 'Intermédiaire', 'Confirmé': 'Confirmé'}, a.niveau || 'Débutant')}) + '</div>' +
      champ({k: 'tarifReduit', label: 'Tarif réduit pour les accompagnements (enfant, ado, étudiant)', type: 'coche', val: a.tarifReduit}) +
      '<div class="ligne2">' + champ({k: 'connu', label: 'Comment nous a-t-il/elle connus ?', type: 'select', options: '<option value="">—</option>' + options(CDS.ORIGINES, a.connu)}) +
      champ({k: 'connuFlyer', label: 'Quel flyer ? (si flyer)', type: 'select', options: '<option value="">—</option>' + D.flyers.map(function (f) { return '<option value="' + f.id + '"' + (f.id === a.connuFlyer ? ' selected' : '') + '>' + esc(f.titre) + '</option>'; }).join('')}) + '</div>' +
      champ({k: 'remarques', label: 'Remarques (visibles)', type: 'textarea', val: a.remarques, ph: 'Ex. : vient en covoiturage avec…'}) + '</fieldset>' +
      '<fieldset><legend>Consentements</legend>' + champ({k: 'rgpd', label: 'Accepte que ses données soient gardées par l’association (RGPD)', type: 'coche', val: a.rgpd}) +
      champ({k: 'image', label: 'Autorise les photos (site, réseaux)', type: 'coche', val: a.image}) + champ({k: 'newsletter', label: 'Reçoit la lettre d’information', type: 'coche', val: a.newsletter}) + '</fieldset>' +
      '<div class="btns"><button class="btn prim" data-act="enregistrer-adherent" data-id="' + (a.id || '') + '">Enregistrer</button>' + (a.id ? '<button class="btn" data-act="adherent" data-id="' + a.id + '">Annuler</button>' : '') + '</div></div>';
  }
  function ficheAdherent(id) {
    var a = adh(id); if (!a) return fermerDetail();
    var s = CDS.soldeSeances(D, id), sa = etat.saison, ad = CDS.adhesionDe(D, id, sa);
    var cartes = D.cartes.filter(function (c) { return c.adherentId === id; }).sort(function (x, y) { return x.date < y.date ? 1 : -1; });
    var pays = D.paiements.filter(function (p) { return p.adherentId === id; }).sort(function (x, y) { return x.date < y.date ? 1 : -1; });
    var pres = D.seances.filter(function (x) { return !x.annulee && (x.presents.indexOf(id) >= 0 || x.essais.indexOf(id) >= 0); }).sort(function (x, y) { return x.date < y.date ? 1 : -1; });
    var inds = D.individuels.filter(function (x) { return x.adherentId === id; });
    var h = '<div class="fiche-tete"><span class="avatar">' + initiales(a) + '</span><div><b style="font-size:16px">' + esc(CDS.nomComplet(a)) + '</b><div class="btns" style="margin-top:4px">' + statutTag(a) + (ad ? tag('Adhésion ' + sa + ' ✓', 'ok') : tag('Adhésion ' + sa + ' à régler', 'warn')) + soldeTag(id) + '</div></div></div>';
    if (window.CarnetV14) h += CarnetV14.sectionAdherent(a);
    if (window.CarnetV15) h += CarnetV15.sectionAdherent(a);
    if (window.CarnetV123) h += CarnetV123.sectionAdherent(a);
    if (window.CarnetV125) h += CarnetV125.sectionAdherent(a);
    h += '<div class="btns" style="margin-bottom:14px">' + (ad ? '' : '<button class="btn prim petit" data-act="form-adhesion" data-id="' + id + '">Enregistrer l’adhésion</button>') +
      '<button class="btn petit" data-act="form-carte" data-id="' + id + '">Vendre une carte</button><button class="btn petit" data-act="nouvel-individuel" data-id="' + id + '">Accompagnement</button>' +
      '<button class="btn petit" data-act="modifier-adherent" data-id="' + id + '">Modifier</button><button class="btn petit" data-act="attestation" data-id="' + id + '">Attestation</button></div>';
    h += '<div class="kv"><span>Téléphone</span><span>' + (a.tel ? '<a href="tel:' + esc(a.tel.replace(/\s/g, '')) + '">' + esc(a.tel) + '</a>' + (CDS.numeroWhatsApp && CDS.numeroWhatsApp(a.tel) ? ' <button class="btn petit btn-wa" data-act="v18-wa-adherent" data-id="' + esc(a.id) + '" title="Écrire sur WhatsApp">WhatsApp</button>' : '') : '—') + '</span><span>E-mail</span><span>' + (a.mail ? '<a href="mailto:' + esc(a.mail) + '">' + esc(a.mail) + '</a>' : '—') + '</span>' +
      '<span>Adresse</span><span>' + esc([a.adresse, [a.cp, a.ville].filter(Boolean).join(' ')].filter(Boolean).join(', ') || '—') + '</span><span>Urgence</span><span>' + esc([a.urgenceNom, a.urgenceTel].filter(Boolean).join(' · ') || '—') + '</span>' +
      '<span>Lieu habituel</span><span>' + esc(lieuNom(a.lieuHabituel)) + '</span><span>Niveau</span><span>' + esc(a.niveau || '—') + '</span>' +
      '<span>Consentements</span><span>' + (a.rgpd ? 'RGPD ✓' : 'RGPD ✗') + ' · ' + (a.image ? 'photos ✓' : 'photos ✗') + ' · ' + (a.newsletter ? 'lettre ✓' : 'lettre ✗') + '</span>' +
      (a.connu ? '<span>Nous a connus</span><span>' + esc(CDS.ORIGINES[a.connu] || a.connu) + (a.connuFlyer && CDS.parId(D.flyers, a.connuFlyer) ? ' — ' + esc(CDS.parId(D.flyers, a.connuFlyer).titre) : '') + '</span>' : '') +
      (a.remarques ? '<span>Remarques</span><span>' + esc(a.remarques) + '</span>' : '') + '</div>';
    h += blocNotesPrivees('adherent', id, a.notesPrivees, 'Notes corporelles (dos, cervicales, contre-indications…)');
    h += '<div class="section-titre">Séances : ' + s.achetees + ' achetées · ' + s.consommees + ' faites · ' + s.solde + ' restantes</div>';
    h += cartes.length ? '<ul class="liste-simple">' + cartes.map(function (c) { return '<li><span>' + esc(CDS.CARTES[c.type].nom) + '<br><small>' + dfr(c.date) + '</small></span><span>' + eur(c.prix) + ' ' + (c.paiementId ? tag('Payée', 'ok') : '<button class="btn petit" data-act="form-payer-carte" data-id="' + c.id + '">Encaisser</button>') + '</span></li>'; }).join('') + '</ul>' : '<p class="compte">Aucune carte.</p>';
    h += '<div class="section-titre">Présences (' + pres.length + ')</div>' + (pres.length ? '<ul class="liste-simple">' + pres.slice(0, 10).map(function (x) { var c = CDS.parId(D.cours, x.coursId); return '<li><span>' + dfr(x.date) + ' · ' + esc(c ? lieuNom(c.lieuId) : '') + '</span>' + (x.essais.indexOf(id) >= 0 ? tag('Essai', 'info') : '') + '</li>'; }).join('') + '</ul>' + (pres.length > 10 ? '<p class="compte">… et ' + (pres.length - 10) + ' plus anciennes</p>' : '') : '<p class="compte">Aucune présence pointée.</p>');
    if (inds.length) h += '<div class="section-titre">Accompagnements (' + inds.length + ')</div><ul class="liste-simple">' + inds.map(function (x) { return '<li data-act="individuel" data-id="' + x.id + '" style="cursor:pointer"><span>' + dfr(x.date) + ' · ' + esc(x.lieu) + '</span><span>' + eur(x.prix) + '</span></li>'; }).join('') + '</ul>';
    h += '<div class="section-titre">Paiements</div>' + (pays.length ? '<ul class="liste-simple">' + pays.map(function (p) { return '<li><span>' + esc(CDS.OBJETS[p.objet]) + '<br><small>' + dfr(p.date) + ' · ' + esc(CDS.MODES[p.mode]) + (p.ref ? ' n° ' + esc(p.ref) : '') + '</small></span><span><b>' + eur(p.montant) + '</b> <button class="btn petit" data-act="recu" data-id="' + p.id + '" title="Reçu PDF">Reçu</button></span></li>'; }).join('') + '</ul>' : '<p class="compte">Aucun paiement.</p>');
    h += '<div class="btns" style="margin-top:18px">' + (a.statut !== 'ancien' ? '<button class="btn petit" data-act="archiver-adherent" data-id="' + id + '">Passer en « ancien »</button>' : '') + '<button class="btn petit dang" data-act="supprimer-adherent" data-id="' + id + '">Supprimer</button></div>';
    return h;
  }
  function ouvrirAdherent(id) { var a = adh(id); if (!a) return; ouvrirDetail(CDS.nomComplet(a), ficheAdherent(id), null, function () { var b = adh(id); if (!b) return fermerDetail(); document.getElementById('detail-titre').textContent = CDS.nomComplet(b); document.getElementById('detail-contenu').innerHTML = ficheAdherent(id); }); }

  /* ---------- Notes privées chiffrées (mot de passe gardé seulement en mémoire) ---------- */
  function blocNotesPrivees(type, id, paquet, titre) {
    var h = '<div class="section-titre">🔒 ' + esc(titre) + '</div>';
    if (!D.asso.coffre) return h + '<div class="confid">Ces notes sont chiffrées avec un mot de passe que vous seule connaissez. <button class="btn petit" data-act="creer-coffre">Choisir le mot de passe</button></div>';
    if (!etat.coffre) return h + '<div class="confid">' + (paquet ? 'Note chiffrée.' : 'Aucune note.') + ' <button class="btn petit" data-act="ouvrir-coffre">Ouvrir avec le mot de passe</button></div>';
    var cle = type + ':' + id, clair = etat.coffreClair[cle];
    if (paquet && clair === undefined) { dechiffrerNote(cle, paquet); return h + '<div class="confid">Déchiffrement…</div>'; }
    return h + '<div class="champ"><textarea id="note-privee" placeholder="Ex. : lombalgie chronique, éviter les flexions avant profondes">' + esc(clair || '') + '</textarea></div><div class="btns"><button class="btn petit" data-act="enregistrer-note" data-type="' + type + '" data-id="' + id + '">Enregistrer la note</button><span class="compte">Jamais exportée en clair, masquée en mode démo.</span></div>';
  }
  etat.coffreClair = {};
  function dechiffrerNote(cle, paquet) {
    S.securite.dechiffrer(paquet, etat.coffre).then(function (t) { etat.coffreClair[cle] = t; rafraichirDetail(); })
      .catch(function () { etat.coffreClair[cle] = ''; toast('Note illisible avec ce mot de passe', 'bad'); rafraichirDetail(); });
  }
  function champMdp(titre, texte, ok) {
    ouvrirDetail(titre, '<p>' + esc(texte) + '</p><div class="form">' + champ({k: 'mdp', label: 'Mot de passe', type: 'password', req: true}) + '<div class="btns"><button class="btn prim" id="btn-mdp">Valider</button></div></div>', function (c) {
      var go = function () { var v = lireForm(c); if (v) ok(v.mdp); };
      c.querySelector('#btn-mdp').onclick = go; c.querySelector('input').onkeydown = function (e) { if (e.key === 'Enter') go(); };
    });
  }

  /* ================== 3. Planning et présences ================== */
  function vuePlanning() {
    var o = onglets('planning', [['semaine', 'Semaine'], ['cours', 'Cours de la semaine'], ['lieux', 'Lieux'], ['vacances', 'Vacances et fermetures']]);
    var s = sous('planning', 'semaine');
    if (s === 'cours') return o + vueCours();
    if (s === 'lieux') return o + vueLieux();
    if (s === 'vacances') return o + vueVacances();
    var lun = etat.semaine, dim = CDS.ajouterJours(lun, 6);
    if (D.cours.length) CDS.genererSeances(D, lun, dim);
    var h = o + '<div class="semaine-nav"><button class="btn petit" data-act="semaine" data-n="-7">◀</button><b>Semaine du ' + dfr(lun) + ' au ' + dfr(dim) + '</b><button class="btn petit" data-act="semaine" data-n="7">▶</button><button class="btn petit" data-act="semaine" data-n="0">Aujourd’hui</button><span class="esp" style="flex:1"></span>' + (window.CarnetV132 ? '<button class="btn petit" data-act="v132-appel" title="Faire l’appel sur l’iPhone, même sans réseau">📱 Appel iPhone</button><button class="btn petit" data-act="v132-scan" title="Scanner les cartes d’adhérent (webcam ou douchette)">▦ Cartes</button>' : '') + '<button class="btn petit" data-act="form-generer">Préparer les séances de la saison</button></div>';
    if (!D.cours.length) return h + '<div class="carte vide"><div class="gros">🗓</div><p>Aucun cours enregistré. Ajoutez d’abord les lieux, puis les cours de la semaine (jour, heure, lieu, nombre de places).</p><button class="btn prim" data-act="sous" data-v="planning" data-s="lieux">Ajouter les lieux</button></div>';
    h += '<div class="jours">';
    for (var i = 0; i < 7; i++) {
      var j = CDS.ajouterJours(lun, i), vac = CDS.enVacances(D, j);
      var ss = D.seances.filter(function (x) { return x.date === j; }).sort(function (a, b) { return heureDe(a).localeCompare(heureDe(b)); });
      h += '<div class="jour' + (j === auj() ? ' auj' : '') + '"><h4>' + CDS.JOURS[i + 1] + ' ' + dfr(j).slice(0, 5) + '</h4>' + (vac ? '<div class="vac">🌴 ' + esc(vac.nom) + '</div>' : '') +
        ss.map(function (x) { var c = CDS.parId(D.cours, x.coursId); return '<div class="seance' + (x.annulee ? ' annulee' : '') + '" data-act="seance" data-id="' + x.id + '"><b>' + esc(c ? CDS.heureSeance(D, x) : '') + ' · ' + esc(c ? c.nom : '') + '</b><small>' + esc(c ? lieuNom(c.lieuId) : '') + '</small><br><small>' + (x.annulee ? 'Annulé' : CDS.inscritsSeance(x) + (c && c.capacite ? ' / ' + c.capacite : '') + ' présent(s)') + '</small></div>'; }).join('') + '</div>';
    }
    return h + '</div>';
  }
  function vueCours() {
    return '<div class="outils-liste"><span class="compte">Les séances datées sont créées automatiquement à partir de ces cours.</span><span class="esp"></span><button class="btn prim" data-act="form-cours">+ Nouveau cours</button></div>' +
      tableau('cours', [{k: 'jour', titre: 'Jour', html: function (c) { return esc(capital(CDS.JOURS[c.jour])); }}, {k: 'debut', titre: 'Heure'}, {k: 'nom', titre: 'Cours'}, {k: 'lieu', titre: 'Lieu', tri: function (c) { return lieuNom(c.lieuId); }, html: function (c) { return esc(lieuNom(c.lieuId)); }},
        {k: 'duree', titre: 'Durée', num: true, html: function (c) { return esc(c.duree) + ' min'; }}, {k: 'capacite', titre: 'Places', num: true}, {k: 'pause', titre: 'Vacances', html: function (c) { return c.pauseVacances ? tag('Pause', 'neutre') : tag('Maintenu', 'info'); }}, {k: 'actif', titre: 'État', html: function (c) { return c.actif === false ? tag('Arrêté', 'neutre') : tag('Actif', 'ok'); }}],
      D.cours, {act: 'form-cours', vide: 'Aucun cours.', videBtn: '<button class="btn prim" data-act="form-cours">+ Ajouter un cours</button>'});
  }
  function vueLieux() {
    return '<div class="outils-liste"><span class="esp"></span><button class="btn prim" data-act="form-lieu">+ Nouveau lieu</button></div>' +
      tableau('lieux', [{k: 'nom', titre: 'Lieu'}, {k: 'adresse', titre: 'Adresse'}, {k: 'capacite', titre: 'Places', num: true}, {k: 'location', titre: 'Location', num: true, html: function (l) { return l.location ? eur(l.location) : '—'; }}, {k: 'pleinAir', titre: 'Type', html: function (l) { return l.pleinAir ? tag('Plein air', 'info') : tag('Salle', 'neutre'); }}],
        D.lieux, {act: 'form-lieu', vide: 'Aucun lieu.', videBtn: '<button class="btn prim" data-act="form-lieu">+ Ajouter un lieu</button>'});
  }
  function vueVacances() {
    return '<div class="outils-liste"><span class="compte">Zone B (académie d’Aix-Marseille). Les cours marqués « pause pendant les vacances » n’ont pas lieu sur ces périodes. Dates officielles à revérifier chaque année.</span><span class="esp"></span><button class="btn prim" data-act="form-vacances">+ Nouvelle période</button></div>' +
      tableau('vac', [{k: 'nom', titre: 'Période'}, {k: 'debut', titre: 'Début', html: function (v) { return dfr(v.debut); }}, {k: 'fin', titre: 'Reprise', html: function (v) { return dfr(v.fin); }}], D.vacances.map(function (v, i) { return Object.assign({id: 'v' + i}, v); }), {act: 'form-vacances', vide: 'Aucune période.'});
  }
  function ficheSeance(id) {
    var s = CDS.parId(D.seances, id); if (!s) return '';
    var c = CDS.parId(D.cours, s.coursId) || {};
    var places = CDS.placesRestantes(D, s);
    var h = '<div class="kv"><span>Cours</span><span>' + esc(c.nom || '') + '</span><span>Date</span><span>' + esc(capital(CDS.JOURS[CDS.jourSemaine(s.date)])) + ' ' + dfr(s.date) + ' · ' + esc(CDS.heureSeance(D, s)) + ' (' + esc(c.duree || '') + ' min)</span><span>Lieu</span><span>' + esc(lieuNom(c.lieuId)) + '</span><span>Places</span><span>' + (places === Infinity ? 'sans limite' : places < 0 ? tag('Complet (+' + (-places) + ')', 'bad') : places + ' restante(s)') + '</span></div>';
    if (s.annulee) return h + '<div class="alerte bad">Cours annulé' + (s.motif ? ' : ' + esc(s.motif) : '') + '. Il n’est décompté d’aucune carte.</div><div class="btns"><button class="btn" data-act="message-annulation" data-id="' + s.id + '">Message à envoyer</button><button class="btn" data-act="retablir-seance" data-id="' + s.id + '">Rétablir le cours</button></div>';
    var gens = D.adherents.filter(function (a) { return a.statut !== 'ancien' || s.presents.indexOf(a.id) >= 0; }).sort(function (x, y) {
      var px = x.lieuHabituel === c.lieuId ? 0 : 1, py = y.lieuHabituel === c.lieuId ? 0 : 1;
      return px - py || CDS.nomComplet(x).localeCompare(CDS.nomComplet(y), 'fr');
    });
    h += '<div class="section-titre">Pointage · ' + CDS.inscritsSeance(s) + ' présent(s)</div><input type="search" id="q-pointage" placeholder="Filtrer…" style="width:100%;padding:7px 10px;border:1px solid var(--ligne);border-radius:8px;margin-bottom:8px"><ul class="liste-simple pointage">';
    gens.forEach(function (a) {
      var p = s.presents.indexOf(a.id) >= 0 || s.essais.indexOf(a.id) >= 0;
      h += '<li data-nom="' + esc(CDS.nomComplet(a).toLowerCase()) + '"><label><input type="checkbox" data-act="pointer" data-s="' + s.id + '" data-id="' + a.id + '"' + (p ? ' checked' : '') + '> ' + (a.photo && a.photo.accord ? '<span class="avatar mini">' + initiales(a) + '</span>' : '') + esc(CDS.nomComplet(a)) + (a.lieuHabituel !== c.lieuId ? ' <small>(' + esc(lieuNom(a.lieuHabituel)) + ')</small>' : '') + '</label>' + (a.statut === 'essai' ? tag('Essai', 'info') : soldeTag(a.id)) + '</li>';
    });
    h += '</ul>' + (window.CarnetV125 ? CarnetV125.sectionSeance(s) : '') + (window.CarnetV124 ? CarnetV124.section(CarnetV124.cleDeSeance(s)) : '') + (window.CarnetV15 ? CarnetV15.boutonPointage(s) : '') + (window.CarnetV14 ? CarnetV14.sectionSeance(s) : '') + '<div class="section-titre">Personne à l’essai</div><div class="form"><div class="ligne3">' + champ({k: 'prenom', label: 'Prénom'}) + champ({k: 'nom', label: 'Nom'}) + champ({k: 'tel', label: 'Téléphone', type: 'tel'}) + '</div><button class="btn petit" data-act="ajouter-essai" data-id="' + s.id + '">+ Ajouter et pointer (séance gratuite)</button></div>';
    h += '<div class="section-titre">Séance</div><div class="form">' + champ({k: 'seanceType', label: 'Séance type utilisée', type: 'select', options: '<option value="">—</option>' + D.seancesTypes.map(function (t) { return '<option value="' + t.id + '"' + (t.id === s.seanceType ? ' selected' : '') + '>' + esc(t.titre) + '</option>'; }).join('')}) +
      champ({k: 'note', label: 'Note', type: 'textarea', val: s.note}) + '<div class="btns"><button class="btn petit" data-act="enregistrer-seance" data-id="' + s.id + '">Enregistrer</button><button class="btn petit dang" data-act="annuler-seance" data-id="' + s.id + '">Annuler ce cours…</button></div></div>';
    return h;
  }
  function ouvrirSeance(id) {
    var s = CDS.parId(D.seances, id); if (!s) return;
    var r = function () { document.getElementById('detail-contenu').innerHTML = ficheSeance(id); brancherFiltrePointage(); };
    ouvrirDetail('Séance du ' + dfr(s.date), ficheSeance(id), brancherFiltrePointage, r);
  }
  function brancherFiltrePointage() {
    var q = document.getElementById('q-pointage'); if (!q) return;
    q.oninput = function () { var v = q.value.toLowerCase(); document.querySelectorAll('.pointage li').forEach(function (li) { li.style.display = li.dataset.nom.indexOf(v) >= 0 ? '' : 'none'; }); };
  }

  /* ================== 4. Cartes et paiements ================== */
  function vuePaiements() {
    var o = onglets('paiements', [['encaissements', 'Encaissements'], ['cartes', 'Cartes de séances'], ['cheques', 'Chèques à déposer'], ['remises', 'Remises en banque'], ['import', 'Inscriptions en ligne'], ['banque', 'Relevé bancaire'], ['remboursements', 'ANCV et Pass’Sport']].concat(window.CarnetV126 ? [['factures', 'Factures et devis']] : []));
    var s = sous('paiements', 'encaissements');
    if (s === 'remboursements') return o + (window.CarnetV125 ? CarnetV125.vueRemboursements() : '');
    if (s === 'factures') return o + (window.CarnetV126 ? CarnetV126.vueFactures() : '');
    if ((s === 'import' || s === 'banque') && window.CarnetV14) return o + (s === 'import' ? CarnetV14.vueImport() : CarnetV14.vueBanque());
    var bout = '<button class="btn prim" data-act="form-paiement">+ Encaisser</button>';
    if (s === 'cartes') {
      var l = D.cartes.map(function (c) { var so = CDS.soldeSeances(D, c.adherentId); return {id: c.id, c: c, nom: nom(c.adherentId), type: CDS.CARTES[c.type].nom, date: c.date, prix: c.prix, paye: c.paiementId ? 1 : 0, solde: so.solde}; });
      return o + '<div class="outils-liste"><span class="compte">' + l.length + ' carte(s) · tarifs : ' + eur(D.asso.tarifs.unite) + ' l’unité, ' + eur(D.asso.tarifs.carte5) + ' les 5 (' + eur(CDS.prixParSeance('carte5', D.asso.tarifs)) + '/séance), ' + eur(D.asso.tarifs.carte10) + ' les 10 (' + eur(CDS.prixParSeance('carte10', D.asso.tarifs)) + '/séance)</span><span class="esp"></span><button class="btn prim" data-act="form-carte">+ Vendre une carte</button></div>' +
        tableau('cartes', [{k: 'date', titre: 'Date', html: function (x) { return dfr(x.date); }}, {k: 'nom', titre: 'Adhérent'}, {k: 'type', titre: 'Carte'}, {k: 'prix', titre: 'Prix', num: true, html: function (x) { return eur(x.prix); }},
          {k: 'paye', titre: 'Paiement', html: function (x) { return x.paye ? tag('Payée', 'ok') : tag('À encaisser', 'warn'); }}, {k: 'solde', titre: 'Solde adhérent', num: true, html: function (x) { return soldeTag(x.c.adherentId); }}], l, {act: 'carte', triDefaut: 'date', triDesc: true, vide: 'Aucune carte vendue.'});
    }
    if (s === 'cheques') {
      var ch = CDS.chequesARemettre(D);
      var sel = etat.selection.cheques || {};
      var tot = ch.filter(function (p) { return sel[p.id] !== false; }).reduce(function (m, p) { return m + p.montant; }, 0);
      return o + '<div class="outils-liste"><span class="compte">' + ch.length + ' chèque(s) pas encore déposé(s)</span><span class="esp"></span><b>Total sélectionné : ' + eur(tot) + '</b><button class="btn prim" data-act="creer-remise"' + (ch.length ? '' : ' disabled') + '>Créer le bordereau de remise</button></div>' +
        tableau('cheques', [{k: 'sel', titre: '✓', html: function (p) { return '<input type="checkbox" data-act="sel-cheque" data-id="' + p.id + '"' + (sel[p.id] !== false ? ' checked' : '') + '>'; }}, {k: 'date', titre: 'Date', html: function (p) { return dfr(p.date); }}, {k: 'libelle', titre: 'Libellé'}, {k: 'ref', titre: 'N° de chèque'}, {k: 'banque', titre: 'Banque'}, {k: 'montant', titre: 'Montant', num: true, html: function (p) { return eur(p.montant); }}],
          ch, {statique: true, triDefaut: 'date', vide: 'Tous les chèques ont été déposés.', videIco: '✅'});
    }
    if (s === 'remises') {
      return o + tableau('remises', [{k: 'date', titre: 'Date', html: function (r) { return dfr(r.date); }}, {k: 'banque', titre: 'Banque'}, {k: 'nb', titre: 'Chèques', num: true, html: function (r) { return r.paiementIds.length; }}, {k: 'total', titre: 'Total', num: true, html: function (r) { return eur(r.total); }}, {k: 'pdf', titre: '', html: function (r) { return '<button class="btn petit" data-act="bordereau" data-id="' + r.id + '">Bordereau PDF</button>'; }}],
        D.remises, {statique: true, triDefaut: 'date', triDesc: true, vide: 'Aucune remise de chèques.'});
    }
    var f = etat.filtre.pay || {q: '', objet: '', mode: ''};
    var q = (f.q || '').toLowerCase();
    var lp = D.paiements.filter(function (p) { return CDS.dansSaison(p.date, etat.saison) && (!f.objet || p.objet === f.objet) && (!f.mode || p.mode === f.mode) && (!q || (p.libelle + ' ' + p.ref).toLowerCase().indexOf(q) >= 0); });
    var tot2 = lp.reduce(function (m, p) { return m + p.montant; }, 0);
    return o + '<div class="outils-liste"><input type="search" id="q-pay" data-filtre="pay.q" placeholder="Rechercher…" value="' + esc(f.q) + '"><select data-filtre="pay.objet"><option value="">Tous les objets</option>' + options(CDS.OBJETS, f.objet) + '</select><select data-filtre="pay.mode"><option value="">Tous les modes</option>' + options(CDS.MODES, f.mode) + '</select><span class="compte">' + lp.length + ' encaissement(s) · ' + eur(tot2) + '</span><span class="esp"></span>' + bout + '</div>' +
      tableau('pay', [{k: 'date', titre: 'Date', html: function (p) { return dfr(p.date); }}, {k: 'libelle', titre: 'Libellé'}, {k: 'objet', titre: 'Objet', html: function (p) { return esc(CDS.OBJETS[p.objet]); }}, {k: 'mode', titre: 'Mode', html: function (p) { return esc(CDS.MODES[p.mode]) + (p.ref ? ' <small class="compte">n° ' + esc(p.ref) + '</small>' : ''); }},
        {k: 'remise', titre: 'Banque', html: function (p) { return p.mode !== 'cheque' ? '' : p.remiseId ? tag('Déposé', 'ok') : tag('À déposer', 'warn'); }}, {k: 'montant', titre: 'Montant', num: true, html: function (p) { return eur(p.montant); }}],
      lp, {act: 'paiement', triDefaut: 'date', triDesc: true, vide: 'Aucun encaissement sur cette saison.', videBtn: bout});
  }
  function formPaiement(adherentId, objet) {
    var t = D.asso.tarifs;
    return '<div class="form" id="form-pay"><fieldset><legend>Encaissement</legend>' + champ({k: 'adherentId', label: 'Adhérent', type: 'select', options: optionsAdherents(adherentId, true)}) +
      '<div class="ligne2">' + champ({k: 'objet', label: 'Pour', type: 'select', options: options({carte10: 'Carte 10 séances (' + eur(t.carte10) + ')', carte5: 'Carte 5 séances (' + eur(t.carte5) + ')', unite: 'Séance à l’unité (' + eur(t.unite) + ')', adhesion: 'Adhésion (' + eur(t.adhesion) + ')', don: 'Don', autre: 'Autre recette'}, objet || 'carte10')}) +
      champ({k: 'montant', label: 'Montant', type: 'euros', val: objet === 'adhesion' ? t.adhesion : t[objet || 'carte10']}) + '</div>' +
      '<div class="ligne2">' + champ({k: 'mode', label: 'Mode de paiement', type: 'select', options: options(CDS.MODES, 'cheque')}) + champ({k: 'date', label: 'Date', type: 'date', val: auj()}) + '</div>' +
      '<div class="ligne2">' + champ({k: 'ref', label: 'N° de chèque', ph: 'facultatif'}) + champ({k: 'banque', label: 'Banque', ph: 'facultatif'}) + '</div>' + champ({k: 'libelle', label: 'Libellé (pour « autre »)', ph: 'Ex. : vente de briques'}) +
      champ({k: 'apayer', label: 'Pas encore payé (la carte est donnée, l’encaissement viendra plus tard)', type: 'coche'}) + '</fieldset>' +
      '<div class="btns"><button class="btn prim" data-act="enregistrer-paiement">Enregistrer</button></div></div>';
  }
  function brancherFormPaiement(c) {
    var o = c.querySelector('[data-k=objet]'), m = c.querySelector('[data-k=montant]');
    if (o && m) o.onchange = function () { var t = D.asso.tarifs; var v = o.value === 'adhesion' ? t.adhesion : t[o.value]; m.value = v != null ? String(v).replace('.', ',') : ''; };
  }

  /* ================== 5. Accompagnements personnalisés ================== */
  function vueIndividuels() {
    var l = D.individuels.map(function (x) { return Object.assign({}, x, {qui: nom(x.adherentId), etatT: x.paiementId ? 2 : x.fait ? 1 : 0}); });
    return '<div class="outils-liste"><span class="compte">Adulte ' + eur(D.asso.tarifs.indivAdulte) + ' · enfant, ado, étudiant ' + eur(D.asso.tarifs.indivReduit) + ' la séance d’1 h · déplacement ' + eur(D.asso.tarifs.kmTarif) + '/km au-delà de ' + D.asso.tarifs.kmGratuits + ' km aller-retour</span><span class="esp"></span><button class="btn prim" data-act="nouvel-individuel">+ Nouveau rendez-vous</button></div>' +
      tableau('ind', [{k: 'date', titre: 'Date', html: function (x) { return dfr(x.date) + ' ' + esc(x.heure || ''); }}, {k: 'qui', titre: 'Personne'}, {k: 'lieu', titre: 'Lieu', html: function (x) { return esc({domicile: 'À domicile', visio: 'Visio', salle: 'En salle'}[x.lieu] || x.lieu); }}, {k: 'duree', titre: 'Durée', num: true, html: function (x) { return esc(x.duree) + ' min'; }},
        {k: 'prix', titre: 'Prix', num: true, html: function (x) { return x.presentation ? tag('Présentation offerte', 'info') : eur(x.prix); }}, {k: 'etatT', titre: 'État', html: function (x) { return x.paiementId ? tag('Payé', 'ok') : x.fait ? tag('Fait · à encaisser', 'warn') : x.date < auj() ? tag('À confirmer', 'neutre') : tag('Prévu', 'info'); }}],
      l, {act: 'individuel', triDefaut: 'date', triDesc: true, vide: 'Aucun accompagnement personnalisé.', videIco: '🤲', videBtn: '<button class="btn prim" data-act="nouvel-individuel">+ Premier rendez-vous</button>'});
  }
  function formIndividuel(x) {
    x = x || {date: auj(), heure: '10:00', duree: 60, lieu: 'domicile', km: '', tarif: 'adulte'};
    return '<div class="form" id="form-ind"><fieldset><legend>Rendez-vous</legend>' + champ({k: 'adherentId', label: 'Personne', type: 'select', options: optionsAdherents(x.adherentId, true), req: true}) +
      '<div class="ligne3">' + champ({k: 'date', label: 'Date', type: 'date', val: x.date, req: true}) + champ({k: 'heure', label: 'Heure', type: 'time', val: x.heure}) + champ({k: 'duree', label: 'Durée', type: 'minutes', val: x.duree, max: 600}) + '</div>' +
      '<div class="ligne3">' + champ({k: 'lieu', label: 'Où', type: 'select', options: options({domicile: 'À domicile', visio: 'En visio', salle: 'En salle'}, x.lieu)}) + champ({k: 'km', label: 'Km aller-retour', type: 'km', val: x.km, max: 2000}) + champ({k: 'tarif', label: 'Tarif', type: 'select', options: options({adulte: 'Adulte', reduit: 'Enfant / ado / étudiant'}, x.tarif)}) + '</div>' +
      champ({k: 'presentation', label: 'Séance de présentation (offerte)', type: 'coche', val: x.presentation}) + '<div class="resume-prix"><span>Prix</span><span id="prix-ind">—</span></div><div id="conflit-ind"></div>' +
      champ({k: 'objectifs', label: 'Objectifs de l’accompagnement', type: 'textarea', val: x.objectifs}) + champ({k: 'fait', label: 'Séance faite', type: 'coche', val: x.fait}) + '</fieldset>' +
      '<div class="btns"><button class="btn prim" data-act="enregistrer-individuel" data-id="' + (x.id || '') + '">Enregistrer</button></div></div>';
  }
  function brancherFormIndividuel(c) {
    var maj = function () {
      var g = function (k) { var e = c.querySelector('[data-k=' + k + ']'); return e ? (e.type === 'checkbox' ? e.checked : e.value) : ''; };
      var a = adh(g('adherentId')); var t = c.querySelector('[data-k=tarif]');
      if (a && t && !t.dataset.touche) t.value = a.tarifReduit ? 'reduit' : 'adulte';
      var p = CDS.prixIndividuel(D.asso.tarifs, {tarif: g('tarif'), duree: g('duree'), lieu: g('lieu'), km: g('km'), presentation: g('presentation')});
      if (window.CarnetV17) { var bi = c.querySelector('[data-act=enregistrer-individuel]'); CarnetV17.avertirConflit(document.getElementById('conflit-ind'), {date: g('date'), heure: g('heure'), duree: g('duree'), lieu: g('lieu'), km: g('km')}, bi ? bi.dataset.id : ''); }
      document.getElementById('prix-ind').textContent = isFinite(p) ? eur(p) + (g('lieu') === 'domicile' && CDS.supplementDeplacement(D.asso.tarifs, g('km')) ? ' (dont déplacement ' + eur(CDS.supplementDeplacement(D.asso.tarifs, g('km'))) + ')' : '') : '—';
    };
    c.querySelectorAll('[data-k]').forEach(function (e) { e.addEventListener('input', maj); e.addEventListener('change', maj); });
    var t = c.querySelector('[data-k=tarif]'); if (t) t.addEventListener('change', function () { t.dataset.touche = '1'; });
    maj();
  }
  function ficheIndividuel(id) {
    var x = CDS.parId(D.individuels, id); if (!x) return '';
    return '<div class="kv"><span>Personne</span><span><a href="#" data-act="adherent" data-id="' + x.adherentId + '">' + esc(nom(x.adherentId)) + '</a></span><span>Quand</span><span>' + dfr(x.date) + ' ' + esc(x.heure || '') + ' · ' + esc(x.duree) + ' min</span><span>Où</span><span>' + esc({domicile: 'À domicile', visio: 'En visio', salle: 'En salle'}[x.lieu]) + (x.lieu === 'domicile' && x.km ? ' · ' + esc(x.km) + ' km A/R' : '') + '</span><span>Prix</span><span>' + (x.presentation ? 'Présentation offerte' : eur(x.prix)) + '</span><span>État</span><span>' + (x.paiementId ? tag('Payé', 'ok') : x.fait ? tag('Fait · à encaisser', 'warn') : tag('Prévu', 'info')) + '</span>' + (x.objectifs ? '<span>Objectifs</span><span>' + esc(x.objectifs) + '</span>' : '') + '</div>' +
      '<div class="btns">' + (!x.fait ? '<button class="btn prim petit" data-act="individuel-fait" data-id="' + id + '">Marquer comme faite</button>' : '') + (!x.paiementId && x.prix > 0 ? '<button class="btn petit" data-act="form-payer-individuel" data-id="' + id + '">Encaisser ' + eur(x.prix) + '</button>' : '') + '<button class="btn petit" data-act="modifier-individuel" data-id="' + id + '">Modifier</button><button class="btn petit dang" data-act="supprimer-individuel" data-id="' + id + '">Supprimer</button></div>' +
      (window.CarnetV124 ? CarnetV124.section('ind:' + id) : '') + blocNotesPrivees('individuel', id, x.notesPrivees, 'Notes de séance (ressenti, postures conseillées…)');
  }
  function ouvrirIndividuel(id) { ouvrirDetail('Accompagnement', ficheIndividuel(id), null, function () { document.getElementById('detail-contenu').innerHTML = ficheIndividuel(id); }); }

  /* ================== 6. Stages et ateliers ================== */
  function vueStages() {
    var l = D.stages.slice().sort(function (a, b) { return (b.debut || '').localeCompare(a.debut || ''); });
    if (!l.length) return '<div class="carte vide"><div class="gros">⛰</div><p>Aucun stage ni atelier. Créez-en un : le logiciel calcule le budget, le nombre d’inscrits nécessaire et suit les acomptes.</p><button class="btn prim" data-act="form-stage">+ Nouveau stage ou atelier</button></div>';
    return '<div class="outils-liste"><span class="esp"></span><button class="btn prim" data-act="form-stage">+ Nouveau stage ou atelier</button></div><div class="cartes-liste">' + l.map(function (s) {
      var b = CDS.budgetStage(D, s), passe = s.debut && s.debut < auj();
      return '<div class="mini" data-act="stage" data-id="' + s.id + '"><b>' + esc(s.titre) + '</b><small class="compte">' + esc(s.type === 'atelier' ? 'Atelier' : 'Stage') + ' · ' + dfr(s.debut) + (s.fin && s.fin !== s.debut ? ' → ' + dfr(s.fin) : '') + '<br>' + esc(s.lieu) + '</small><div class="btns" style="margin-top:10px">' +
        tag(b.inscrits + (s.places ? ' / ' + s.places : '') + ' inscrits', b.seuil != null && b.inscrits < b.seuil ? 'warn' : 'ok') + (b.attente ? tag(b.attente + ' en attente', 'info') : '') + tag((b.benefice >= 0 ? '+' : '') + eur(b.benefice), b.benefice >= 0 ? 'ok' : 'bad') + (passe ? tag('Passé', 'neutre') : '') + '</div></div>';
    }).join('') + '</div>';
  }
  function formStage(s) {
    s = s || {type: 'stage', debut: '', fin: '', places: 12, prix: '', acompte: ''};
    return '<div class="form"><fieldset><legend>Le stage</legend>' + champ({k: 'titre', label: 'Titre', val: s.titre, req: true}) +
      '<div class="ligne2">' + champ({k: 'type', label: 'Type', type: 'select', options: options({stage: 'Stage', atelier: 'Atelier'}, s.type)}) + champ({k: 'lieu', label: 'Lieu', val: s.lieu, ph: 'Ex. : Gîte de Chaloux, Simiane-la-Rotonde'}) + '</div>' +
      '<div class="ligne2">' + champ({k: 'debut', label: 'Début', type: 'date', val: s.debut, req: true}) + champ({k: 'fin', label: 'Fin', type: 'date', val: s.fin}) + '</div>' +
      '<div class="ligne3">' + champ({k: 'places', label: 'Places', type: 'places', val: s.places, max: 500}) + champ({k: 'prix', label: 'Prix par personne', type: 'euros', val: s.prix}) + champ({k: 'acompte', label: 'Acompte', type: 'euros', val: s.acompte}) + '</div>' +
      champ({k: 'description', label: 'Description (pour l’annonce)', type: 'textarea', val: s.description}) + '</fieldset><div class="btns"><button class="btn prim" data-act="enregistrer-stage" data-id="' + (s.id || '') + '">Enregistrer</button></div></div>';
  }
  function ficheStage(id) {
    var s = CDS.parId(D.stages, id); if (!s) return '';
    var b = CDS.budgetStage(D, s);
    var h = '<div class="kv"><span>Dates</span><span>' + dfr(s.debut) + (s.fin && s.fin !== s.debut ? ' → ' + dfr(s.fin) : '') + '</span><span>Lieu</span><span>' + esc(s.lieu || '—') + '</span><span>Prix</span><span>' + eur(s.prix) + (s.acompte ? ' (acompte ' + eur(s.acompte) + ')' : '') + '</span><span>Places</span><span>' + b.inscrits + ' / ' + (s.places || '∞') + (b.attente ? ' · ' + b.attente + ' en attente' : '') + '</span></div>';
    if (window.PUBLIER) h += '<div class="btns" style="margin-bottom:12px"><button class="btn petit" data-act="pub-stage" data-id="' + id + '">📣 Annoncer ce stage</button><button class="btn petit" data-act="pub-annulation" data-id="' + id + '">Annoncer une annulation</button></div>';
    h += '<div class="carte" style="margin-bottom:14px"><h3>Budget</h3><div class="kv" style="margin:0"><span>Dépenses prévues</span><span>' + eur(b.depenses) + '</span><span>Recettes prévues</span><span>' + eur(b.recettesPrevues) + '</span><span>Déjà encaissé</span><span>' + eur(b.encaisse) + '</span><span>Résultat prévu</span><span><b style="color:' + (b.benefice >= 0 ? 'var(--ok)' : 'var(--bad)') + '">' + eur(b.benefice) + '</b></span><span>Seuil de rentabilité</span><span>' + (b.seuil == null ? '—' : b.seuil + ' inscrit(s)' + (b.inscrits >= b.seuil ? ' ✓' : ' (il en manque ' + (b.seuil - b.inscrits) + ')')) + '</span></div></div>';
    h += '<div class="section-titre">Dépenses prévues</div><ul class="liste-simple">' + (s.depensesPrevues || []).map(function (x, i) { return '<li><span>' + esc(x.libelle) + '</span><span>' + eur(x.montant) + ' <button class="btn petit" data-act="suppr-dep-stage" data-id="' + id + '" data-i="' + i + '">×</button></span></li>'; }).join('') + '</ul>' +
      '<div class="form"><div class="ligne2">' + champ({k: 'depLib', label: 'Libellé', ph: 'Ex. : location du gîte'}) + champ({k: 'depMontant', label: 'Montant', type: 'euros'}) + '</div><button class="btn petit" data-act="ajout-dep-stage" data-id="' + id + '">+ Ajouter la dépense</button></div>';
    h += '<div class="section-titre">Inscrits</div><ul class="liste-simple">' + s.inscrits.map(function (i) {
      var verse = CDS.verseParInscrit(D, s, i.id), du = CDS.prixInscrit ? CDS.prixInscrit(s, i) : s.prix;
      var pa = i.adherentId && adh(i.adherentId); return '<li><span>' + (pa && pa.photo && pa.photo.accord ? '<span class="avatar mini">' + initiales(pa) + '</span>' : '') + esc(i.adherentId ? nom(i.adherentId) : i.nom) + (i.attente ? ' ' + tag('Attente', 'info') : '') + '<br><small>versé ' + eur(verse) + ' / ' + eur(du) + '</small></span><span class="btns">' + (!i.attente && verse < du ? '<button class="btn petit" data-act="form-encaisser-stage" data-id="' + id + '" data-i="' + i.id + '">Encaisser</button>' : '') + '<button class="btn petit" data-act="desinscrire" data-id="' + id + '" data-i="' + i.id + '">×</button></span></li>';
    }).join('') + '</ul><div class="form"><div class="ligne2">' + champ({k: 'insAdh', label: 'Adhérent', type: 'select', options: optionsAdherents('', true)}) + champ({k: 'insNom', label: 'ou personne extérieure', ph: 'Nom et téléphone'}) + '</div><button class="btn petit" data-act="inscrire" data-id="' + id + '">+ Inscrire</button></div>';
    if (window.CarnetV124) h += CarnetV124.section('stage:' + id);
    h += '<div class="btns" style="margin-top:18px"><button class="btn prim petit" data-act="v111-organiser" data-id="' + id + '">Organiser : salle, repas, couchage, prix</button><button class="btn petit" data-act="liste-stage" data-id="' + id + '">Liste des inscrits (PDF)</button><button class="btn petit" data-act="annonce-stage" data-id="' + id + '">Préparer l’annonce</button><button class="btn petit" data-act="modifier-stage" data-id="' + id + '">Modifier</button><button class="btn petit dang" data-act="supprimer-stage" data-id="' + id + '">Supprimer</button></div>';
    return h;
  }
  function ouvrirStage(id) { var s = CDS.parId(D.stages, id); if (!s) return; ouvrirDetail(s.titre, ficheStage(id), null, function () { document.getElementById('detail-contenu').innerHTML = ficheStage(id); }); }

  /* ================== 7. Association et comptabilité ================== */
  function vueAssociation() {
    var o = onglets('association', [['compta', 'Comptabilité'], ['depenses', 'Dépenses'], ['ag', 'Assemblée générale'], ['bureau', 'Bureau et échéances'], ['subventions', 'Subventions']].concat(window.CarnetV132 ? [['budget', 'Budget et trésorerie']] : [], window.CarnetV126 ? [['voiture', 'Voiture']] : []));
    var s = sous('association', 'compta'), sa = etat.saison;
    if (s === 'budget' && window.CarnetV132) return o + CarnetV132.vueBudget();
    if (s === 'subventions') return o + (window.CarnetV125 ? CarnetV125.vueSubventions() : '');
    if (s === 'voiture') return o + (window.CarnetV126 ? CarnetV126.vueVoiture() : '');
    if (s === 'depenses') {
      var l = D.depenses.filter(function (x) { return CDS.dansSaison(x.date, sa); });
      return o + '<div class="outils-liste"><span class="compte">' + l.length + ' dépense(s) · ' + eur(l.reduce(function (m, x) { return m + x.montant; }, 0)) + '</span><span class="esp"></span><button class="btn prim" data-act="form-depense">+ Nouvelle dépense</button></div>' + (window.CarnetV126 ? CarnetV126.blocAPayer() : '') +
        tableau('dep', [{k: 'date', titre: 'Date', html: function (x) { return dfr(x.date); }}, {k: 'libelle', titre: 'Libellé', html: function (x) { return esc(x.libelle) + (x.aPayer ? ' ' + tag('À payer', 'warn') : ''); }}].concat(window.CarnetV126 ? [{k: 'presta', titre: 'Prestataire', tri: function (x) { return CDS.nomPrestataireDepense(D, x); }, html: function (x) { return esc(CDS.nomPrestataireDepense(D, x)); }}] : []).concat([{k: 'categorie', titre: 'Catégorie', html: function (x) { return esc(CDS.CATEGORIES_DEPENSES[x.categorie]); }}, {k: 'mode', titre: 'Mode', html: function (x) { return esc(CDS.MODES[x.mode] || x.mode); }}, {k: 'montant', titre: 'Montant', num: true, html: function (x) { return eur(x.montant); }}]),
          l, {act: 'form-depense', triDefaut: 'date', triDesc: true, vide: 'Aucune dépense sur cette saison.'});
    }
    if (s === 'ag') {
      var st = CDS.stats(D, sa), c = CDS.compta(D, sa);
      return o + '<div class="carte"><h3>Bilan de la saison ' + esc(sa) + '</h3><p>Le dossier d’assemblée générale réunit le rapport d’activité (adhérents, cours, fréquentation, stages) et le rapport financier (recettes, dépenses, résultat, séances payées d’avance).</p>' +
        '<div class="kv"><span>Adhérents à jour</span><span>' + st.adherents + '</span><span>Séances données</span><span>' + Object.keys(st.parCours).reduce(function (m, k) { return m + st.parCours[k].seances; }, 0) + '</span><span>Recettes</span><span>' + eur(c.totalRecettes) + '</span><span>Dépenses</span><span>' + eur(c.totalDepenses) + '</span><span>Résultat</span><span><b>' + eur(c.resultat) + '</b></span></div>' +
        '<div class="btns"><button class="btn prim" data-act="pdf-ag">Dossier d’AG (PDF)</button><button class="btn" data-act="v14-diaporama">Diaporama d’AG (PDF)</button><button class="btn" data-act="ia-rapport-moral">Brouillon du rapport moral (assistant)</button><button class="btn" data-act="convocation-ag">Convocation à copier</button></div><div id="sortie-ag"></div></div>';
    }
    if (s === 'bureau') {
      return o + '<div class="grille g2"><div class="carte"><h3>Bureau</h3><div class="form" id="form-bureau">' + D.asso.bureau.map(function (b, i) { return '<div class="ligne2">' + champ({k: 'role' + i, label: 'Rôle', val: b.role}) + champ({k: 'nom' + i, label: 'Nom', val: b.nom}) + '</div>'; }).join('') +
        '<div class="btns"><button class="btn petit" data-act="bureau-plus">+ Une ligne</button><button class="btn prim petit" data-act="enregistrer-bureau">Enregistrer</button></div></div></div>' +
        '<div class="carte"><h3>Échéances</h3><div class="form" id="form-echeances">' + D.asso.echeances.map(function (e, i) { return '<div class="ligne2">' + champ({k: 'lib' + i, label: 'Échéance', val: e.libelle}) + champ({k: 'date' + i, label: 'Date', type: 'date', val: e.date}) + '</div>'; }).join('') +
        '<div class="btns"><button class="btn petit" data-act="echeance-plus">+ Une échéance</button><button class="btn prim petit" data-act="enregistrer-echeances">Enregistrer</button></div><p class="compte">Rappel dans le tableau de bord 30 jours avant.</p></div></div></div>';
    }
    var cpt = CDS.compta(D, sa), dues = CDS.seancesDues(D);
    var rec = Object.keys(cpt.recettes).filter(function (k) { return cpt.recettes[k]; }).map(function (k) { return {l: CDS.OBJETS[k], v: cpt.recettes[k]}; });
    var dep = Object.keys(cpt.depenses).filter(function (k) { return cpt.depenses[k]; }).map(function (k) { return {l: CDS.CATEGORIES_DEPENSES[k], v: cpt.depenses[k]}; });
    var mois = Object.keys(cpt.parMois).sort().map(function (m) { return {l: m.slice(5, 7) + '/' + m.slice(0, 4), v: CDS.arrondi(cpt.parMois[m].recettes - cpt.parMois[m].depenses)}; });
    return o + '<div class="grille g4">' + kpi(eur(cpt.totalRecettes), 'recettes', 'saison ' + sa, 'paiements') + kpi(eur(cpt.totalDepenses), 'dépenses', D.depenses.filter(function (x) { return CDS.dansSaison(x.date, sa); }).length + ' opération(s)', 'association', 'depenses') + kpi(eur(cpt.resultat), 'résultat', cpt.resultat >= 0 ? 'excédent' : 'déficit', 'association') + kpi(eur(dues.valeur), 'séances payées d’avance', dues.seances + ' séance(s) à donner', 'paiements', 'cartes') + '</div>' +
      '<div class="grille g2" style="margin-top:16px"><div class="carte"><h3>Recettes par objet</h3>' + (rec.length ? barres(rec, eur) : '<p class="compte">Aucune recette.</p>') + '</div><div class="carte"><h3>Dépenses par catégorie</h3>' + (dep.length ? barres(dep, eur) : '<p class="compte">Aucune dépense.</p>') + '</div>' +
      '<div class="carte"><h3>Résultat par mois</h3>' + (mois.length ? barres(mois, eur) : '<p class="compte">Rien encore.</p>') + '</div><div class="carte"><h3>Par mode de paiement</h3>' + barres(Object.keys(CDS.MODES).map(function (k) { return {l: CDS.MODES[k], v: CDS.arrondi(cpt.parMode[k] || 0)}; }), eur) + '</div></div>' +
      (window.CarnetV126 ? CarnetV126.cartesCompta(cpt) : '') +
      '<div class="btns" style="margin-top:16px"><button class="btn" data-act="export-compta-excel">Livre des comptes (Excel)</button><button class="btn" data-act="pdf-ag">Rapport financier (PDF)</button></div>';
  }

  /* ================== 8. Communication ================== */
  var GROUPES = {actifs: 'Tous les adhérents actifs', nonajour: 'Adhésion pas encore réglée', carte: 'Carte presque vide (≤ 1 séance)', essais: 'Personnes venues à l’essai', newsletter: 'Abonnés à la lettre d’information'};
  function destinataires(g, lieu) {
    var sa = etat.saison;
    return D.adherents.filter(function (a) {
      if (lieu && a.lieuHabituel !== lieu) return false;
      if (g === 'actifs') return a.statut === 'actif';
      if (g === 'nonajour') return a.statut === 'actif' && !CDS.adhesionAJour(D, a.id, sa);
      if (g === 'carte') { var s = CDS.soldeSeances(D, a.id); return a.statut === 'actif' && s.achetees > 0 && s.solde <= 1; }
      if (g === 'essais') return a.statut === 'essai';
      if (g === 'newsletter') return a.statut !== 'ancien' && a.newsletter;
      if (g && g.indexOf('stage:') === 0) { var st = CDS.parId(D.stages, g.slice(6)); return !!st && st.inscrits.some(function (i) { return i.adherentId === a.id; }); }
      return false;
    });
  }
  function comFiltre() {
    var f = etat.filtre.com = Object.assign({groupe: 'actifs', lieu: ''}, etat.filtre.com || {});
    if (!f.modele || !CDS.parId(D.modeles, f.modele)) f.modele = CDS.parId(D.modeles, 'm-renouvellement') ? 'm-renouvellement' : (D.modeles[0] ? D.modeles[0].id : '');
    return f;
  }
  function vueCommunication() {
    var o = onglets('communication', [['messages', 'Messages groupés'], ['rappels', 'Rappels à envoyer' + (window.CDS && CDS.rappels ? ' (' + CDS.rappels(D, auj()).length + ')' : '')], ['lettreinfo', 'Lettre du mois'], ['parrainages', 'Parrainages']]);
    if (sous('communication', 'messages') === 'rappels' && window.CarnetV14) return o + CarnetV14.vueRappels();
    if ((etat.sous.communication === 'lettreinfo' || etat.sous.communication === 'parrainages') && window.CarnetV125) return o + (etat.sous.communication === 'lettreinfo' ? CarnetV125.vueLettre() : CarnetV125.vueParrainages());
    var f = comFiltre();
    var gens = destinataires(f.groupe, f.lieu), m = CDS.parId(D.modeles, f.modele) || D.modeles[0] || {texte: ''};
    var t = D.asso.tarifs;
    var ex = gens[0] || {prenom: 'Claire'};
    var stage = D.stages.filter(function (s) { return s.debut >= auj(); })[0];
    var apercu = CDS.remplirModele(m.texte, {motif: 'imprévu', prenom: ex.prenom || '', saison: etat.saison, adhesion: eur(t.adhesion), carte5: eur(t.carte5), carte10: eur(t.carte10), solde: ex.id ? CDS.soldeSeances(D, ex.id).solde : 1, stage: stage ? stage.titre : '{stage}', prix: stage ? eur(stage.prix) : '{prix}', date: stage ? dfr(stage.debut) : '{date}', lieu: stage ? stage.lieu : '{lieu}'});
    var mails = gens.filter(function (a) { return a.mail; }), tels = gens.filter(function (a) { return a.tel; });
    return o + '<div class="grille g2"><div class="carte"><h3>1. Destinataires</h3><div class="form"><div class="ligne2">' +
      champ({k: 'groupe', label: 'Groupe', type: 'select', options: options(GROUPES, f.groupe) + D.stages.map(function (s) { return '<option value="stage:' + s.id + '"' + (f.groupe === 'stage:' + s.id ? ' selected' : '') + '>Inscrits : ' + esc(s.titre) + '</option>'; }).join('')}).replace('data-k="groupe"', 'data-filtre="com.groupe"') +
      champ({k: 'lieuCom', label: 'Lieu', type: 'select', options: '<option value="">Tous les lieux</option>' + D.lieux.map(function (l) { return '<option value="' + l.id + '"' + (f.lieu === l.id ? ' selected' : '') + '>' + esc(l.nom) + '</option>'; }).join('')}).replace('data-k="lieuCom"', 'data-filtre="com.lieu"') + '</div></div>' +
      '<p><b>' + gens.length + '</b> personne(s) · ' + mails.length + ' e-mail(s) · ' + tels.length + ' téléphone(s)</p><ul class="liste-simple">' + gens.slice(0, 30).map(function (a) { return '<li><span>' + esc(CDS.nomComplet(a)) + '</span><small>' + esc(a.mail || a.tel || 'aucun contact') + '</small></li>'; }).join('') + '</ul>' + (gens.length > 30 ? '<p class="compte">… et ' + (gens.length - 30) + ' autres</p>' : '') +
      '<div class="btns"><button class="btn petit" data-act="copier-mails">Copier les e-mails</button><button class="btn petit" data-act="copier-tels">Copier les numéros (SMS)</button><button class="btn petit" data-act="export-contacts">Enregistrer la liste (tableur)</button></div></div>' +
      '<div class="carte"><h3>2. Message</h3><div class="form">' + champ({k: 'modele', label: 'Modèle', type: 'select', options: D.modeles.map(function (x) { return '<option value="' + x.id + '"' + (x.id === f.modele ? ' selected' : '') + '>' + esc(x.titre) + '</option>'; }).join('')}).replace('data-k="modele"', 'data-filtre="com.modele"') + '</div>' +
      '<div class="apercu-msg" id="apercu">' + esc(apercu) + '</div><p class="compte">Aperçu pour la première personne. Les mots entre accolades sont remplacés pour chacun.</p>' +
      '<div class="btns"><button class="btn prim petit" data-act="ouvrir-mail">Ouvrir dans la messagerie (copie cachée)</button><button class="btn petit btn-wa" data-act="v18-wa-apercu">WhatsApp (groupe ou personne)</button><button class="btn petit" data-act="copier-apercu">Copier le texte</button><button class="btn petit" data-act="modifier-modele">Modifier le modèle</button><button class="btn petit" data-act="ia-message">Rédiger avec l’IA</button></div><div id="sortie-ia-msg"></div></div></div>';
  }

  /* ================== 9. Bibliothèque de séances ================== */
  function vueBibliotheque() {
    var o = onglets('bibliotheque', [['fiches', 'Fiches à imprimer'], ['createur', 'Créer une fiche'], ['recuperer', 'Récupérer sur Internet'], ['livres', 'Livres'], ['ressources', 'Ressources gratuites'], ['documents', 'Mes documents PDF'], ['videos', 'Vidéothèque'], ['creer', 'Créer une séance'], ['defis', 'Défis 21 jours'], ['types', 'Séances types'], ['postures', 'Postures'], ['ia', 'Idées de séance (assistant)']]);
    var s = sous('bibliotheque', 'fiches');
    if ((s === 'creer' || s === 'defis') && window.CarnetV14) return o + (s === 'creer' ? CarnetV14.vueCreer() : CarnetV14.vueDefis());
    if (s === 'videos') return o + (window.CarnetV123 ? window.CarnetV123.vue() : '');
    if ((s === 'createur' || s === 'recuperer') && window.CarnetV121) return o + window.CarnetV121.vue(s);
    if (['fiches', 'documents', 'livres', 'ressources'].indexOf(s) >= 0 && window.CarnetBiblio) return o + window.CarnetBiblio.vue(s);
    if (s === 'postures') {
      var q = ((etat.filtre.post || {}).q || '').toLowerCase();
      var l = D.postures.filter(function (p) { return !q || (p.nom + ' ' + p.sanskrit + ' ' + p.famille + ' ' + p.bienfaits).toLowerCase().indexOf(q) >= 0; });
      return o + '<div class="outils-liste"><input type="search" id="q-post" data-filtre="post.q" placeholder="Posture, famille, bienfait…" value="' + esc(q) + '"><span class="compte">' + l.length + ' posture(s) — liste de départ à relire et compléter</span><span class="esp"></span><button class="btn prim" data-act="form-posture">+ Nouvelle posture</button></div>' +
        tableau('post', [{k: 'nom', titre: 'Posture'}, {k: 'sanskrit', titre: 'Nom sanskrit'}, {k: 'famille', titre: 'Famille'}, {k: 'bienfaits', titre: 'Bienfaits'}, {k: 'precautions', titre: 'Précautions'}], l, {act: 'form-posture', vide: 'Aucune posture.'});
    }
    if (s === 'ia') {
      return o + '<div class="carte"><h3>Préparer une séance avec l’assistant</h3><div class="form"><div class="ligne3">' + champ({k: 'theme', label: 'Thème', val: 'Dos et cervicales', ph: 'Ex. : sommeil, hanches, équilibre'}) + champ({k: 'public', label: 'Public', type: 'select', options: options({tous: 'Tous niveaux', debutants: 'Débutants', seniors: 'Seniors', enfants: 'Enfants'}, 'tous')}) + champ({k: 'duree', label: 'Durée', type: 'minutes', val: 75, max: 300}) + '</div>' +
        '<div class="btns"><button class="btn prim" data-act="ia-seance">Proposer un déroulé</button></div></div><div id="sortie-ia"></div><p class="compte">L’assistant utilise Gemini (clé à coller dans Réglages) ou Claude dans la page Claude. Ses propositions sont des idées à adapter : elles ne remplacent ni votre expertise ni un avis médical.</p></div>';
    }
    return o + '<div class="outils-liste"><span class="esp"></span><button class="btn prim" data-act="form-seance-type">+ Nouvelle séance type</button></div><div class="cartes-liste">' + D.seancesTypes.map(function (t) {
      return '<div class="mini" data-act="form-seance-type" data-id="' + t.id + '"><b>' + esc(t.titre) + '</b><small class="compte">' + esc(t.theme) + ' · ' + esc(t.duree) + ' min' + (t.ia ? ' · 🤖 proposée par l’IA' : '') + '</small><p class="compte" style="white-space:pre-line;margin:8px 0 0">' + esc((t.deroule || '').split('\n').slice(0, 3).join('\n')) + '</p></div>';
    }).join('') + '</div>';
  }

  /* ================== 10. Statistiques ================== */
  function vueStats() {
    var o = onglets('stats', [['chiffres', 'Fréquentation'], ['satisfaction', 'Satisfaction']].concat(window.CarnetV114 ? [['analyse', 'Analyse et stratégie']] : []).concat(window.CarnetV118 ? [['site', 'Site internet']] : []).concat(window.CarnetV117 ? [['abonnements', 'Abonnements']] : []));
    if (sous('stats', 'chiffres') === 'site' && window.CarnetV118) return o + CarnetV118.vue();
    if (sous('stats', 'chiffres') === 'abonnements' && window.CarnetV117) return o + CarnetV117.vueStats();
    if (sous('stats', 'chiffres') === 'satisfaction' && window.CarnetV14) return o + CarnetV14.vueSatisfaction();
    if (sous('stats', 'chiffres') === 'analyse' && window.CarnetV114) return o + CarnetV114.vueAnalyse();
    return o + vueStatsChiffres();
  }
  function vueStatsChiffres() {
    var st = CDS.stats(D, etat.saison);
    var cs = Object.keys(st.parCours).map(function (k) { return st.parCours[k]; });
    var h = '<div class="grille g4">' + kpi(st.adherents, 'adhérents à jour', 'saison ' + etat.saison, 'adherents') + kpi(st.essais, 'séances d’essai', st.conversion == null ? '—' : st.conversion + ' % ont adhéré', 'adherents') +
      kpi(cs.reduce(function (m, c) { return m + c.seances; }, 0), 'séances données', cs.reduce(function (m, c) { return m + c.presences; }, 0) + ' présences', 'planning') + kpi(D.stages.filter(function (s) { return CDS.dansSaison(s.debut || '', etat.saison); }).length, 'stages et ateliers', '', 'stages') + '</div>';
    h += '<div class="grille g2" style="margin-top:16px"><div class="carte"><h3>Présence moyenne par cours</h3>' + (cs.length ? barres(cs.map(function (c) { return {l: CDS.JOURS[c.cours.jour] + ' ' + c.cours.debut + ' · ' + lieuNom(c.cours.lieuId).split(' — ')[0], v: c.moyenne}; })) : '<p class="compte">Pas encore de présences pointées.</p>') + '</div>' +
      '<div class="carte"><h3>Taux de remplissage</h3>' + (cs.length ? barres(cs.filter(function (c) { return c.remplissage != null; }).map(function (c) { return {l: CDS.JOURS[c.cours.jour] + ' ' + c.cours.debut, v: c.remplissage}; }), function (v) { return v + ' %'; }) : '<p class="compte">—</p>') + '</div>' +
      '<div class="carte"><h3>Présences par lieu</h3>' + barres(Object.keys(st.parLieu).map(function (k) { return {l: k, v: st.parLieu[k].presences}; })) + '</div>' +
      '<div class="carte"><h3>Présences par mois</h3>' + barres(Object.keys(st.parMois).sort().map(function (k) { return {l: k.slice(5, 7) + '/' + k.slice(0, 4), v: st.parMois[k]}; })) + '</div>';
    var o = CDS.origines(D, etat.saison);
    h += '<div class="carte"><h3>Comment les nouveaux nous ont connus</h3>' + (o.total ? barres(Object.keys(o.parOrigine).map(function (k) { return {l: CDS.ORIGINES[k] || k, v: o.parOrigine[k]}; })) : '<p class="compte">Renseignez « Comment nous a-t-il/elle connus ? » sur les fiches.</p>') + '</div></div>';
    return h;
  }

  /* ================== Sauvegarde, réglages, aide ================== */
  function vueSauvegarde() {
    var taille = (JSON.stringify(D).length / 1024).toFixed(0);
    return '<div class="grille g2"><div class="carte"><h3>Sauvegarde automatique</h3><p>' + (window.socleDisque ? 'Le logiciel enregistre une copie chaque jour et toutes les 30 minutes s’il y a eu des changements, dans <b>Documents/Didail/Sauvegardes</b>. Une 2ᵉ copie peut aller sur une clé USB ou Google Drive.' : 'Dans la page Claude, les données restent dans ce navigateur. Exportez régulièrement une sauvegarde.') + '</p>' +
      '<div class="btns"><button class="btn prim" data-act="socle-sauvegardes">Voir et restaurer les sauvegardes</button></div><p class="compte">Taille des données : ' + taille + ' Ko.</p></div>' +
      '<div class="carte"><h3>Fichier de sauvegarde</h3><p>Pour passer de l’application à la page Claude (ou à un autre ordinateur) : exportez ici, importez là-bas.</p><div class="btns"><button class="btn" data-act="export-json">Faire une copie de sécurité (fichier)</button><button class="btn" data-act="export-chiffre">Copie de sécurité protégée par un mot de passe</button><label class="btn">Reprendre une copie de sécurité<input type="file" accept=".json,application/json" id="import-json" hidden></label></div></div>' +
      '<div class="carte"><h3>Exemple et remise à zéro</h3><div class="btns"><button class="btn" data-act="charger-exemple">Charger l’exemple fictif</button><button class="btn dang" data-act="tout-effacer">Tout effacer…</button></div><p class="compte">Avant tout effacement, une sauvegarde est faite automatiquement.</p></div></div>';
  }
  function vueReglages() {
    if (window.CarnetV15 && CarnetV15.vueReglages) {
      var oR = onglets('reglages', CarnetV15.ONGLETS), sR = sous('reglages', 'general');
      if (sR !== 'general' || CarnetV15._recherche) return oR + CarnetV15.vueReglages(sR);
      return oR + '<div class="rg-tete"><input type="search" id="rg-q" placeholder="Rechercher un réglage (ex. : imprimante, gong, couleur)…" aria-label="Rechercher un réglage"></div>' + vueReglagesGeneral();
    }
    return vueReglagesGeneral();
  }
  function vueReglagesGeneral() {
    var a = D.asso, t = a.tarifs;
    return '<div class="grille g2"><div class="carte"><h3>Association</h3><div class="form" id="form-asso">' + champ({k: 'nom', label: 'Nom', val: a.nom, req: true}) + champ({k: 'sousTitre', label: 'Sous-titre (en-tête des PDF)', val: a.sousTitre}) +
      '<div class="ligne2">' + champ({k: 'responsable', label: 'Responsable', val: a.responsable}) + champ({k: 'rna', label: 'N° RNA', val: a.rna, ph: 'W04…'}) + '</div>' + champ({k: 'adresse', label: 'Adresse du siège', val: a.adresse}) +
      '<div class="ligne2">' + champ({k: 'cp', label: 'Code postal', val: a.cp}) + champ({k: 'ville', label: 'Ville', val: a.ville}) + '</div><div class="ligne2">' + champ({k: 'tel', label: 'Téléphone', val: a.tel}) + champ({k: 'mail', label: 'E-mail', val: a.mail}) + '</div>' +
      champ({k: 'site', label: 'Site', val: a.site}) + champ({k: 'iban', label: 'IBAN (pour les virements, imprimé sur les reçus)', val: a.iban}) + '<button class="btn prim" data-act="enregistrer-asso">Enregistrer</button></div></div>' +
      '<div class="carte"><h3>Tarifs</h3><div class="form" id="form-tarifs"><div class="ligne3">' + champ({k: 'unite', label: 'Séance à l’unité', type: 'euros', val: t.unite}) + champ({k: 'carte5', label: 'Carte 5 séances', type: 'euros', val: t.carte5}) + champ({k: 'carte10', label: 'Carte 10 séances', type: 'euros', val: t.carte10}) + '</div>' +
      '<div class="ligne3">' + champ({k: 'adhesion', label: 'Adhésion annuelle', type: 'euros', val: t.adhesion}) + champ({k: 'indivAdulte', label: 'Accompagnement adulte (1 h)', type: 'euros', val: t.indivAdulte}) + champ({k: 'indivReduit', label: 'Enfant / ado / étudiant', type: 'euros', val: t.indivReduit}) + '</div>' +
      '<div class="ligne2">' + champ({k: 'kmTarif', label: 'Déplacement à domicile', type: 'euros', val: t.kmTarif, aide: 'par km aller-retour'}) + champ({k: 'kmGratuits', label: 'Km offerts', type: 'km', val: t.kmGratuits, max: 2000}) + '</div>' +
      '<p class="compte">Tarifs repris du site (décembre 2026). Le supplément de déplacement est « sur demande » sur le site : réglez-le ici.</p><button class="btn prim" data-act="enregistrer-tarifs">Enregistrer les tarifs</button></div></div>' +
      '<div class="carte"><h3>Affichage et confort</h3><div class="btns"><button class="btn" data-act="theme">Mode sombre / clair</button><button class="btn" data-act="densite">Densité ' + (UI.compact ? 'confort' : 'compacte') + '</button><button class="btn" data-act="socle-reglages" data-o="affichage">Taille du texte, contraste…</button></div></div>' +
      (window.CarnetV14 ? CarnetV14.carteReglages() : '') + '<div class="carte"><h3>Assistant IA et sécurité</h3><p>Collez une clé Gemini gratuite pour l’assistant (<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>). Un code de verrouillage protège l’ouverture du logiciel.</p><div class="btns"><button class="btn" data-act="socle-reglages" data-o="ia">Clé de l’assistant IA</button><button class="btn" data-act="socle-reglages" data-o="securite">Code de verrouillage</button><button class="btn" data-act="socle-reglages" data-o="profils">Profil</button></div></div></div>';
  }
  function vueAide() {
    return (window.CarnetV127 ? CarnetV127.carteAide() : '') + (window.CarnetV16 ? CarnetV16.carteAide() : '') + '<div class="grille g2"><div class="carte"><h3>Bien démarrer</h3><ol><li><b>Réglages</b> : vérifiez les coordonnées et les tarifs.</li><li><b>Planning › Lieux</b> puis <b>Cours de la semaine</b> : jour, heure, nombre de places.</li><li><b>Adhérents</b> : ajoutez chaque personne, enregistrez l’adhésion et la carte.</li><li>À chaque cours : <b>Planning</b>, cliquez sur la séance et cochez les présents. Les cartes se décomptent seules.</li><li>Une fois par mois : <b>Cartes et paiements › Chèques à déposer</b> pour le bordereau de banque.</li></ol><div class="btns"><button class="btn" data-act="visite">Visite guidée</button><button class="btn" data-act="socle-aide">Toute l’aide (F1)</button></div></div>' +
      '<div class="carte"><h3>Raccourcis clavier</h3><ul class="liste-simple"><li><span>Rechercher partout</span><kbd>Ctrl K</kbd></li><li><span>Nouvel adhérent</span><kbd>Ctrl N</kbd></li><li><span>Sauvegarder maintenant</span><kbd>Ctrl S</kbd></li><li><span>Annuler / rétablir</span><kbd>Ctrl Z / Ctrl Maj Z</kbd></li><li><span>Assistant IA</span><kbd>Ctrl I</kbd></li><li><span>Mode sombre</span><kbd>Ctrl Maj D</kbd></li><li><span>Verrouiller</span><kbd>Ctrl Maj L</kbd></li><li><span>Contrôle qualité</span><kbd>Ctrl Maj Q</kbd></li><li><span>Fermer le panneau</span><kbd>Échap</kbd></li></ul></div>' +
      '<div class="carte"><h3>Un problème ?</h3><p>Le bouton 🛡 en bas à gauche ouvre le contrôle qualité : « Signaler une erreur » prépare un rapport à envoyer à Didier.</p><button class="btn" data-act="qualite">Ouvrir le contrôle qualité</button></div>' +
      '<div class="carte"><h3>À propos</h3><p>Un chemin vers Soi ' + esc(window.CDS_VERSION) + ' — logiciel de gestion de l’association « ' + esc(D.asso.nom) + ' ». Fabriqué par Didier Beltran. Fonctionne sans Internet ; données gardées sur cet ordinateur.</p></div></div>';
  }

  /* ================== Exports et PDF ================== */
  /* Page Claude (cadre protégé) : les téléchargements y sont bloqués */
  var CADRE = !window.socleDisque && (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
  function horsCadre() { if (!CADRE) return true; toast('Dans la page Claude, les fichiers PDF et Excel ne peuvent pas être téléchargés : faites-le depuis l’application installée.', 'warn'); return false; }
  function pdf(nom, titre, blocs) { if (!S) return toast('Exports indisponibles', 'bad'); if (!horsCadre()) return; S.exports.exporterPDF(nom, titre, blocs); }
  function exporterVue() {
    var sa = etat.saison;
    if (CADRE) return exporterJSON();
    if (etat.vue === 'adherents' || etat.vue === 'tableau') {
      return S.exports.exporterExcel('adherents-' + sa, {'Adhérents': {lignes: D.adherents.map(function (a) { var s = CDS.soldeSeances(D, a.id); return {prenom: a.prenom, nom: a.nom, statut: a.statut, tel: a.tel, mail: a.mail, adresse: a.adresse, cp: a.cp, ville: a.ville, lieu: lieuNom(a.lieuHabituel), adhesion: CDS.adhesionAJour(D, a.id, sa) ? 'oui' : 'non', seances_restantes: s.solde, rgpd: a.rgpd ? 'oui' : 'non', photos: a.image ? 'oui' : 'non'}; }),
        colonnes: [{cle: 'prenom', titre: 'Prénom'}, {cle: 'nom', titre: 'Nom'}, {cle: 'statut', titre: 'Statut'}, {cle: 'tel', titre: 'Téléphone'}, {cle: 'mail', titre: 'E-mail'}, {cle: 'adresse', titre: 'Adresse'}, {cle: 'cp', titre: 'CP'}, {cle: 'ville', titre: 'Ville'}, {cle: 'lieu', titre: 'Lieu habituel'}, {cle: 'adhesion', titre: 'Adhésion ' + sa}, {cle: 'seances_restantes', titre: 'Séances restantes'}, {cle: 'rgpd', titre: 'RGPD'}, {cle: 'photos', titre: 'Photos'}]}});
    }
    if (etat.vue === 'paiements' || etat.vue === 'association') return exporterCompta();
    if (etat.vue === 'stats') { var st = CDS.stats(D, sa); return S.exports.exporterCSV('statistiques-' + sa, Object.keys(st.parCours).map(function (k) { var c = st.parCours[k]; return {cours: coursLib(c.cours), seances: c.seances, presences: c.presences, moyenne: c.moyenne, remplissage: c.remplissage}; })); }
    if (etat.vue === 'individuels') return S.exports.exporterCSV('accompagnements', D.individuels.map(function (x) { return {date: x.date, personne: nom(x.adherentId), lieu: x.lieu, duree: x.duree, prix: x.prix, paye: x.paiementId ? 'oui' : 'non'}; }));
    if (etat.vue === 'bibliotheque') return S.exports.exporterJSON('bibliotheque-seances', {postures: D.postures, seancesTypes: D.seancesTypes});
    return exporterJSON();
  }
  function exporterCompta() {
    var sa = etat.saison;
    if (!horsCadre()) return;
    return S.exports.exporterExcel('comptes-' + sa, {
      'Recettes': {lignes: D.paiements.filter(function (p) { return CDS.dansSaison(p.date, sa); }).map(function (p) { return {date: dfr(p.date), libelle: p.libelle, objet: CDS.OBJETS[p.objet], mode: CDS.MODES[p.mode], ref: p.ref, montant: p.montant}; }), colonnes: [{cle: 'date', titre: 'Date'}, {cle: 'libelle', titre: 'Libellé'}, {cle: 'objet', titre: 'Objet'}, {cle: 'mode', titre: 'Mode'}, {cle: 'ref', titre: 'N° chèque'}, {cle: 'montant', titre: 'Montant (€)'}]},
      'Dépenses': {lignes: D.depenses.filter(function (x) { return CDS.dansSaison(x.date, sa); }).map(function (x) { return {date: dfr(x.date), libelle: x.libelle, categorie: CDS.CATEGORIES_DEPENSES[x.categorie], mode: CDS.MODES[x.mode] || x.mode, montant: x.montant}; }), colonnes: [{cle: 'date', titre: 'Date'}, {cle: 'libelle', titre: 'Libellé'}, {cle: 'categorie', titre: 'Catégorie'}, {cle: 'mode', titre: 'Mode'}, {cle: 'montant', titre: 'Montant (€)'}]}
    });
  }
  /* La sauvegarde exportée n'emporte jamais les notes privées en clair : elles restent chiffrées */
  function exporterJSON() {
    if (CADRE) {
      var t = JSON.stringify({logiciel: 'Un chemin vers Soi', version: window.CDS_VERSION, exporte: new Date().toISOString(), donnees: D});
      ouvrirDetail('Faire une copie de sécurité', '<p>Dans la page Claude, le fichier ne peut pas être téléchargé. Copiez ce texte et collez-le dans un fichier « sauvegarde.json » (Bloc-notes), puis importez-le dans l’application.</p><textarea id="txt-export" style="width:100%;min-height:220px;font:12px monospace" readonly></textarea><div class="btns"><button class="btn prim" id="b-copier-export">Copier</button></div>', function (z) { z.querySelector('#txt-export').value = t; z.querySelector('#b-copier-export').onclick = function () { copier(t, 'Sauvegarde copiée'); }; });
      return;
    }
    S.exports.exporterJSON('un-chemin-vers-soi-' + auj(), {logiciel: 'Un chemin vers Soi', version: window.CDS_VERSION, exporte: new Date().toISOString(), donnees: D}); }
  function importerJSON(texte) {
    var o = JSON.parse(texte);
    var d = o && o.donnees ? o.donnees : o;
    if (!d || !Array.isArray(d.adherents)) throw new Error('Ce fichier n’est pas une sauvegarde du logiciel Un chemin vers Soi');
    var avant = S && S.sauvegarde ? S.sauvegarde.sauvegarder('avant import') : Promise.resolve();
    return Promise.resolve(avant).then(function () { D = CDS.migrer(d); enregistrer(); rendre(); toast('Sauvegarde importée : ' + D.adherents.length + ' adhérent(s)', 'ok'); });
  }
  function recu(p) {
    var a = adh(p.adherentId);
    pdf('recu-' + p.date + '-' + (a ? a.nom : 'paiement'), 'Reçu de paiement', [
      {texte: 'L’association ' + D.asso.nom + (D.asso.rna ? ' (RNA ' + D.asso.rna + ')' : '') + ' reconnaît avoir reçu de ' + (a ? CDS.nomComplet(a) : '—') + ' la somme de ' + eur(p.montant) + ' le ' + dfr(p.date) + ', réglée par ' + CDS.MODES[p.mode].toLowerCase() + (p.ref ? ' n° ' + p.ref : '') + '.'},
      {tableau: {lignes: [{objet: court((p.libelle || CDS.OBJETS[p.objet]).split(' — ')[0]), montant: eur(p.montant)}], colonnes: [{cle: 'objet', titre: 'Objet'}, {cle: 'montant', titre: 'Montant'}]}},
      {texte: 'Fait à ' + (D.asso.ville || '__________') + ', le ' + dfr(auj()) + '.\n' + (D.asso.responsable || '') + ' — ' + D.asso.nom},
      {texte: 'Ce reçu n’est pas un reçu fiscal (pas de réduction d’impôt).'}
    ]);
  }
  function attestation(id) {
    var a = adh(id), sa = etat.saison;
    var l = D.paiements.filter(function (p) { return p.adherentId === id && CDS.dansSaison(p.date, sa); });
    var tot = l.reduce(function (m, p) { return m + p.montant; }, 0);
    pdf('attestation-' + sa + '-' + (a.nom || ''), 'Attestation de paiement — saison ' + sa, [
      {texte: 'L’association ' + D.asso.nom + ' atteste que ' + CDS.nomComplet(a) + ' a pratiqué le yoga au sein de l’association pendant la saison ' + sa + ' et a réglé les sommes suivantes :'},
      {tableau: {lignes: l.map(function (p) { return {date: dfr(p.date), objet: court((p.libelle || CDS.OBJETS[p.objet]).split(' — ')[0]), montant: eur(p.montant)}; }), colonnes: [{cle: 'date', titre: 'Date'}, {cle: 'objet', titre: 'Objet'}, {cle: 'montant', titre: 'Montant'}]}},
      {texte: 'Total : ' + eur(tot) + '. Attestation remise pour servir et valoir ce que de droit (comité d’entreprise, mutuelle…).\nFait le ' + dfr(auj()) + ' — ' + (D.asso.responsable || D.asso.nom)}
    ]);
  }
  function bordereau(r) {
    var l = r.paiementIds.map(function (id) { return CDS.parId(D.paiements, id); }).filter(Boolean);
    pdf('bordereau-remise-' + r.date, 'Bordereau de remise de chèques', [
      {texte: 'Titulaire du compte : ' + D.asso.nom + (D.asso.iban ? '\nIBAN : ' + D.asso.iban : '') + '\nDate de remise : ' + dfr(r.date) + (r.banque ? '\nBanque : ' + r.banque : '')},
      {tableau: {lignes: l.map(function (p, i) { return {n: i + 1, tireur: nom(p.adherentId), banque: p.banque || '', cheque: p.ref || '', montant: eur(p.montant)}; }), colonnes: [{cle: 'n', titre: 'N°'}, {cle: 'tireur', titre: 'Tireur'}, {cle: 'banque', titre: 'Banque'}, {cle: 'cheque', titre: 'N° chèque'}, {cle: 'montant', titre: 'Montant'}]}},
      {titre: 'Nombre de chèques : ' + l.length + ' — Total : ' + eur(r.total)}
    ]);
  }
  function court(t) { t = String(t || ''); return t.length > 26 ? t.slice(0, 25) + '…' : t; }
  function lieuCourt(id) { return lieuNom(id).split(' — ')[0].replace(/^Salle (de |d’)/, ''); }
  function dossierAG() {
    var sa = etat.saison, st = CDS.stats(D, sa), c = CDS.compta(D, sa), dues = CDS.seancesDues(D);
    var cs = Object.keys(st.parCours).map(function (k) { return st.parCours[k]; });
    pdf('assemblee-generale-' + sa, 'Assemblée générale — saison ' + sa, [
      {titre: 'Rapport d’activité'},
      {texte: st.adherents + ' adhérent(s) à jour de cotisation. ' + st.essais + ' séance(s) d’essai' + (st.conversion != null ? ', dont ' + st.conversion + ' % ont adhéré' : '') + '. ' + cs.reduce(function (m, x) { return m + x.seances; }, 0) + ' cours collectifs donnés pour ' + cs.reduce(function (m, x) { return m + x.presences; }, 0) + ' présences. ' + D.individuels.filter(function (x) { return CDS.dansSaison(x.date, sa); }).length + ' accompagnement(s) personnalisé(s).'},
      {tableau: {lignes: cs.map(function (x) { return {cours: court(CDS.JOURS[x.cours.jour] + ' ' + x.cours.debut + ' ' + lieuCourt(x.cours.lieuId)), seances: x.seances, moyenne: x.moyenne, remplissage: x.remplissage == null ? '—' : x.remplissage + ' %'}; }), colonnes: [{cle: 'cours', titre: 'Cours'}, {cle: 'seances', titre: 'Séances'}, {cle: 'moyenne', titre: 'Moyenne'}, {cle: 'remplissage', titre: 'Remplissage'}]}},
      {tableau: {lignes: D.stages.filter(function (s) { return CDS.dansSaison(s.debut || '', sa); }).map(function (s) { var b = CDS.budgetStage(D, s); return {stage: court(s.titre), date: dfr(s.debut), inscrits: b.inscrits, resultat: eur(b.benefice)}; }), colonnes: [{cle: 'stage', titre: 'Stages et ateliers'}, {cle: 'date', titre: 'Date'}, {cle: 'inscrits', titre: 'Inscrits'}, {cle: 'resultat', titre: 'Résultat prévu'}]}},
      {titre: 'Rapport financier'},
      {tableau: {lignes: Object.keys(c.recettes).filter(function (k) { return c.recettes[k]; }).map(function (k) { return {poste: CDS.OBJETS[k], montant: eur(c.recettes[k])}; }).concat([{poste: 'TOTAL DES RECETTES', montant: eur(c.totalRecettes)}]), colonnes: [{cle: 'poste', titre: 'Recettes'}, {cle: 'montant', titre: 'Montant'}]}},
      {tableau: {lignes: Object.keys(c.depenses).filter(function (k) { return c.depenses[k]; }).map(function (k) { return {poste: CDS.CATEGORIES_DEPENSES[k], montant: eur(c.depenses[k])}; }).concat([{poste: 'TOTAL DES DÉPENSES', montant: eur(c.totalDepenses)}]), colonnes: [{cle: 'poste', titre: 'Dépenses'}, {cle: 'montant', titre: 'Montant'}]}},
      {texte: 'Résultat de la saison : ' + eur(c.resultat) + (c.resultat >= 0 ? ' (excédent)' : ' (déficit)') + '.\nSéances payées d’avance restant à donner : ' + dues.seances + ' (valeur ' + eur(dues.valeur) + ').'},
      {titre: 'Bureau'}, {texte: D.asso.bureau.filter(function (b) { return b.nom; }).map(function (b) { return b.role + ' : ' + b.nom; }).join('\n') || '—'}
    ].slice(0, -2).concat(window.CarnetV126 ? CarnetV126.sectionsAG(sa) : []).concat([{titre: 'Bureau'}, {texte: D.asso.bureau.filter(function (b) { return b.nom; }).map(function (b) { return b.role + ' : ' + b.nom; }).join('\n') || '—'}]));
  }

  /* ================== IA ================== */
  function demanderIA(question, zone, contexte) {
    var z = document.getElementById(zone); if (!z) return;
    if (!S || !S.ia) { z.innerHTML = '<p class="compte">Assistant indisponible.</p>'; return; }
    z.innerHTML = '<p class="compte">L’assistant réfléchit…</p>';
    S.ia.demander(question, {contexte: contexte || null}).then(function (r) {
      z.innerHTML = '<div class="texte-ia">' + esc(r.texte) + '</div><div class="etiquette-ia">' + esc(r.etiquette || '🤖 estimation IA — à vérifier') + '</div>';
      z.dataset.texte = r.texte;
    }).catch(function (e) { z.innerHTML = '<p class="alerte warn">' + esc(e.message) + '</p>'; });
  }

  /* ================== Actions (clics) ================== */
  function copier(txt, msg) {
    var fin = function () { toast(msg || 'Copié', 'ok'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(fin, function () { secours(); });
    else secours();
    function secours() { var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); fin(); } catch (e) { toast('Copie impossible', 'bad'); } t.remove(); }
  }
  function ouvrirLien(url) { if (window.socleDisque && window.socleDisque.ouvrirExterne) window.socleDisque.ouvrirExterne(url); else window.open(url, '_blank'); }
  function zoneDe(el) { return el.closest('.form') || el.closest('.contenu') || document.getElementById('vue'); }

  var ACT = {
    aller: function (el) { if (el.dataset.s) etat.sous[el.dataset.v] = el.dataset.s; aller(el.dataset.v); },
    sous: function (el) { etat.sous[el.dataset.v] = el.dataset.s; if (etat.vue !== el.dataset.v) aller(el.dataset.v); else rendre(); },
    trier: function (el) { var t = etat.tri[el.dataset.t] || {}; etat.tri[el.dataset.t] = {col: el.dataset.c, desc: t.col === el.dataset.c ? !t.desc : false}; rendre(); },
    'bascule-cartes': function () { UI.cartes = !UI.cartes; ecrireUI(); rendre(); },
    alerte: function (el) { var a = CDS.alertes(D, auj())[+el.dataset.i]; if (!a) return; if (a.adherentId) { aller('adherents', true); ouvrirAdherent(a.adherentId); } else if (a.type === 'cheques') { etat.sous.paiements = 'cheques'; aller('paiements'); } else if (a.type === 'stage') aller('stages'); else if (a.type === 'depot') { etat.sous.flyers = 'distribution'; aller('flyers'); } else aller('association'); },
    'charger-exemple': function () {
      var go = function () {
        D = CDS.exemple(auj()); enregistrer(); aller('tableau'); toast('Exemple fictif chargé : 6 adhérents, 3 cours, 2 stages, 2 flyers', 'ok');
        /* Photo d'exemple dessinée pour le flyer du stage */
        if (window.FLY && window.MEDIA) FLY.photoExemple().then(function (b) { return MEDIA.mettre({id: 'photo-exemple', nom: 'photo-exemple.jpg', blob: b}); }).then(function () { var f = CDS.parId(D.flyers, 'fly-1'); if (f) { f.recto.photoId = 'photo-exemple'; f.miniature = ''; enregistrer(); if (etat.vue === 'flyers') rendre(); } }).catch(function () { /* sans photo */ });
      };
      if (D.adherents.length && !D.exemple) S.ui.confirmer('Remplacer vos données par l’exemple ? (une sauvegarde est faite avant)', function () { S.sauvegarde.sauvegarder('avant exemple').then(go, go); }); else go();
    },
    'tout-effacer': function () { S.ui.confirmer('Tout effacer ? Une sauvegarde est faite juste avant, restaurable dans Sauvegarde.', function () { var go = function () { D = CDS.vide(); enregistrer(); aller('tableau'); toast('Données effacées', 'ok'); }; S.sauvegarde.sauvegarder('avant effacement').then(go, go); }); },

    /* Adhérents */
    'nouvel-adherent': function () { ouvrirDetail('Nouvel adhérent', formAdherent()); },
    adherent: function (el) { ouvrirAdherent(el.dataset.id); },
    'modifier-adherent': function (el) { ouvrirDetail('Modifier', formAdherent(adh(el.dataset.id))); },
    'enregistrer-adherent': function (el) {
      var v = lireForm(zoneDe(el)); if (!v) return;
      var id = el.dataset.id;
      modifier(function () {
        if (id) Object.assign(adh(id), v);
        else { id = CDS.id('a'); D.adherents.push(Object.assign({id: id, cree: auj()}, v)); if (D.exemple) D.exemple = false; }
      }, 'Fiche enregistrée');
      ouvrirAdherent(id);
    },
    'archiver-adherent': function (el) { modifier(function () { adh(el.dataset.id).statut = 'ancien'; }, 'Passé en « ancien » (historique conservé)'); },
    'supprimer-adherent': function (el) {
      var a = adh(el.dataset.id);
      S.ui.confirmer('Supprimer ' + CDS.nomComplet(a) + ' ? Ses paiements restent dans la comptabilité. La fiche va dans la corbeille (30 jours).', function () {
        modifier(function () { D.adherents = D.adherents.filter(function (x) { return x.id !== a.id; }); if (CDS.retirerDesVideos) CDS.retirerDesVideos(D, a.id); if (CDS.retirerDesVisios) CDS.retirerDesVisios(D, a.id); if (CDS.retirerDesParrainages) CDS.retirerDesParrainages(D, a.id); if (S.corbeille) S.corbeille.jeter('adherent', a, CDS.nomComplet(a)); }, 'Fiche supprimée — récupérable dans la corbeille');
        fermerDetail();
      });
    },
    'form-adhesion': function (el) {
      var a = adh(el.dataset.id);
      ouvrirDetail('Adhésion ' + etat.saison, '<p>' + esc(CDS.nomComplet(a)) + '</p><div class="form">' + champ({k: 'montant', label: 'Montant', type: 'euros', val: D.asso.tarifs.adhesion}) + '<div class="ligne2">' + champ({k: 'mode', label: 'Mode', type: 'select', options: options(CDS.MODES, 'cheque')}) + champ({k: 'date', label: 'Date', type: 'date', val: auj()}) + '</div>' + champ({k: 'ref', label: 'N° de chèque'}) + '<button class="btn prim" data-act="enregistrer-adhesion" data-id="' + a.id + '">Enregistrer</button></div>');
    },
    'enregistrer-adhesion': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; if (v.montant == null) v.montant = D.asso.tarifs.adhesion; var id = el.dataset.id; modifier(function () { CDS.enregistrerAdhesion(D, id, {saison: etat.saison, date: v.date, montant: v.montant, mode: v.mode, ref: v.ref}); }, 'Adhésion enregistrée'); ouvrirAdherent(id); },
    'form-carte': function (el) { ouvrirDetail('Vendre une carte', formPaiement(el.dataset.id || '', 'carte10'), brancherFormPaiement); },
    'form-paiement': function () { ouvrirDetail('Encaisser', formPaiement('', 'carte10'), brancherFormPaiement); },
    'enregistrer-paiement': function (el) {
      var v = lireForm(zoneDe(el)); if (!v) return;
      var t = D.asso.tarifs, mt = v.montant != null ? v.montant : (v.objet === 'adhesion' ? t.adhesion : t[v.objet]);
      if (mt == null) return toast('Indiquez le montant', 'warn');
      if (CDS.CARTES[v.objet] || v.objet === 'adhesion') { if (!v.adherentId) return toast('Choisissez l’adhérent', 'warn'); }
      var ok = modifier(function () {
        if (CDS.CARTES[v.objet]) CDS.vendreCarte(D, v.adherentId, v.objet, {prix: mt, date: v.date, mode: v.apayer ? '' : v.mode, ref: v.ref, banque: v.banque});
        else if (v.objet === 'adhesion') { if (CDS.adhesionDe(D, v.adherentId, CDS.saison(v.date))) throw new Error('Adhésion déjà enregistrée pour cette saison'); CDS.enregistrerAdhesion(D, v.adherentId, {date: v.date, montant: mt, mode: v.apayer ? '' : v.mode, ref: v.ref, banque: v.banque}); }
        else CDS.ajouterPaiement(D, {date: v.date, montant: mt, mode: v.mode, objet: v.objet, adherentId: v.adherentId, libelle: v.libelle || CDS.OBJETS[v.objet] + (v.adherentId ? ' — ' + nom(v.adherentId) : ''), ref: v.ref, banque: v.banque});
      }, 'Enregistré');
      if (ok) { if (v.adherentId) ouvrirAdherent(v.adherentId); else fermerDetail(); }
    },
    'form-payer-carte': function (el) { var c = CDS.parId(D.cartes, el.dataset.id); ouvrirDetail('Encaisser la carte', '<p>' + esc(CDS.CARTES[c.type].nom) + ' — ' + esc(nom(c.adherentId)) + ' : <b>' + eur(c.prix) + '</b></p><div class="form"><div class="ligne2">' + champ({k: 'mode', label: 'Mode', type: 'select', options: options(CDS.MODES, 'cheque')}) + champ({k: 'date', label: 'Date', type: 'date', val: auj()}) + '</div>' + champ({k: 'ref', label: 'N° de chèque'}) + '<button class="btn prim" data-act="payer-carte" data-id="' + c.id + '">Encaisser</button></div>'); },
    'payer-carte': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; var c = CDS.parId(D.cartes, el.dataset.id); modifier(function () { CDS.marquerCartePayee(D, c.id, v.mode, v.date, v.ref); }, 'Carte encaissée'); ouvrirAdherent(c.adherentId); },
    carte: function (el) { var c = CDS.parId(D.cartes, el.dataset.id); if (c) ouvrirAdherent(c.adherentId); },
    paiement: function (el) {
      var p = CDS.parId(D.paiements, el.dataset.id); if (!p) return;
      ouvrirDetail('Encaissement', '<div class="kv"><span>Date</span><span>' + dfr(p.date) + '</span><span>Libellé</span><span>' + esc(p.libelle) + '</span><span>Objet</span><span>' + esc(CDS.OBJETS[p.objet]) + '</span><span>Mode</span><span>' + esc(CDS.MODES[p.mode]) + (p.ref ? ' n° ' + esc(p.ref) : '') + '</span><span>Montant</span><span><b>' + eur(p.montant) + '</b></span></div><div class="btns"><button class="btn" data-act="recu" data-id="' + p.id + '">Reçu PDF</button>' + (p.adherentId ? '<button class="btn" data-act="adherent" data-id="' + p.adherentId + '">Voir la fiche</button>' : '') + (!p.remiseId ? '<button class="btn dang" data-act="supprimer-paiement" data-id="' + p.id + '">Supprimer</button>' : '') + '</div>');
    },
    'supprimer-paiement': function (el) {
      var p = CDS.parId(D.paiements, el.dataset.id);
      S.ui.confirmer('Supprimer cet encaissement de ' + eur(p.montant) + ' ? La carte ou l’adhésion liée redevient « à encaisser ».', function () {
        modifier(function () {
          D.paiements = D.paiements.filter(function (x) { return x.id !== p.id; });
          D.cartes.forEach(function (c) { if (c.paiementId === p.id) c.paiementId = ''; });
          D.adhesions = D.adhesions.filter(function (h) { return h.paiementId !== p.id; });
          D.individuels.forEach(function (x) { if (x.paiementId === p.id) x.paiementId = ''; });
        }, 'Encaissement supprimé'); fermerDetail();
      });
    },
    recu: function (el) { var p = CDS.parId(D.paiements, el.dataset.id); if (p) recu(p); },
    attestation: function (el) { attestation(el.dataset.id); },
    'sel-cheque': function (el) { etat.selection.cheques = etat.selection.cheques || {}; etat.selection.cheques[el.dataset.id] = el.checked; rendre(); },
    'creer-remise': function () {
      var sel = etat.selection.cheques || {};
      var ids = CDS.chequesARemettre(D).filter(function (p) { return sel[p.id] !== false; }).map(function (p) { return p.id; });
      if (!ids.length) return toast('Cochez au moins un chèque', 'warn');
      var r; modifier(function () { r = CDS.creerRemise(D, ids, auj(), ''); }, 'Remise créée');
      etat.selection.cheques = {}; if (r) bordereau(r);
    },
    bordereau: function (el) { var r = CDS.parId(D.remises, el.dataset.id); if (r) bordereau(r); },

    /* Planning */
    semaine: function (el) { var n = +el.dataset.n; etat.semaine = n ? CDS.ajouterJours(etat.semaine, n) : lundiDe(auj()); rendre(); },
    seance: function (el) { if (etat.vue !== 'planning' && etat.vue !== 'tableau') aller('planning'); ouvrirSeance(el.dataset.id); },
    pointer: function (el) { var sid = el.dataset.s, id = el.dataset.id, c = el.checked; modifier(function () { CDS.pointer(D, sid, id, c); }); },
    'ajouter-essai': function (el) {
      var v = lireForm(zoneDe(el)); if (!v) return; if (!v.prenom && !v.nom) return toast('Indiquez au moins un prénom', 'warn');
      var sid = el.dataset.id; var s = CDS.parId(D.seances, sid), c = CDS.parId(D.cours, s.coursId);
      modifier(function () { var a = {id: CDS.id('a'), prenom: v.prenom, nom: v.nom, tel: v.tel, statut: 'essai', dateEssai: s.date, lieuHabituel: c ? c.lieuId : '', cree: auj(), niveau: 'Débutant'}; D.adherents.push(a); CDS.pointer(D, sid, a.id, true); }, 'Personne ajoutée à l’essai');
    },
    'enregistrer-seance': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; modifier(function () { var s = CDS.parId(D.seances, el.dataset.id); s.note = v.note; s.seanceType = v.seanceType; }, 'Séance enregistrée'); },
    'annuler-seance': function (el) {
      var id = el.dataset.id;
      ouvrirDetail('Annuler le cours', '<div class="form">' + champ({k: 'motif', label: 'Motif', val: 'Météo', ph: 'Ex. : météo, salle indisponible'}) + '<p class="compte">Les présences éventuelles sont retirées : rien n’est décompté des cartes.</p><button class="btn prim" data-act="confirmer-annulation" data-id="' + id + '">Annuler le cours</button></div>');
    },
    'confirmer-annulation': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; var id = el.dataset.id; modifier(function () { var s = CDS.parId(D.seances, id); s.annulee = true; s.motif = v.motif; s.presents = []; s.essais = []; }, 'Cours annulé'); ouvrirSeance(id); },
    'retablir-seance': function (el) { modifier(function () { CDS.parId(D.seances, el.dataset.id).annulee = false; }, 'Cours rétabli'); },
    'message-annulation': function (el) {
      var s = CDS.parId(D.seances, el.dataset.id), c = CDS.parId(D.cours, s.coursId);
      var m = CDS.parId(D.modeles, 'm-annulation') || D.modeles[0];
      var txt = CDS.remplirModele(m.texte, {date: capital(CDS.JOURS[CDS.jourSemaine(s.date)]) + ' ' + dfr(s.date) + ' (' + CDS.heureSeance(D, s) + ')', lieu: c ? lieuNom(c.lieuId) : '', motif: s.motif || 'imprévu'});
      var gens = D.adherents.filter(function (a) { return a.statut !== 'ancien' && c && a.lieuHabituel === c.lieuId; });
      ouvrirDetail('Message d’annulation', '<div class="apercu-msg">' + esc(txt) + '</div><p class="compte">' + gens.length + ' personne(s) qui viennent habituellement à ce lieu.</p><div class="btns"><button class="btn prim" id="b-mail">Ouvrir dans la messagerie</button><button class="btn" id="b-copier">Copier le texte</button><button class="btn" id="b-tels">Copier les numéros</button><button class="btn btn-wa" id="b-wa">WhatsApp (groupe)</button></div>', function (z) {
        z.querySelector('#b-copier').onclick = function () { copier(txt, 'Texte copié'); };
        z.querySelector('#b-wa').onclick = function () { if (window.CarnetV18) CarnetV18.ouvrir('', txt); };
        z.querySelector('#b-tels').onclick = function () { copier(gens.map(function (a) { return a.tel; }).filter(Boolean).join(', '), 'Numéros copiés'); };
        z.querySelector('#b-mail').onclick = function () { ouvrirLien('mailto:?bcc=' + encodeURIComponent(gens.map(function (a) { return a.mail; }).filter(Boolean).join(',')) + '&subject=' + encodeURIComponent('Cours de yoga annulé') + '&body=' + encodeURIComponent(txt)); };
      });
    },
    'form-generer': function () {
      var b = CDS.bornesSaison(etat.saison);
      ouvrirDetail('Préparer les séances', '<p>Crée à l’avance toutes les séances des cours actifs (sans doublon), en sautant les vacances pour les cours en pause.</p><div class="form"><div class="ligne2">' + champ({k: 'du', label: 'Du', type: 'date', val: auj() > b.debut ? auj() : b.debut}) + champ({k: 'au', label: 'Au', type: 'date', val: CDS.ajouterJours(b.fin, -61)}) + '</div><button class="btn prim" data-act="generer">Préparer</button></div>');
    },
    generer: function (el) { var v = lireForm(zoneDe(el)); if (!v) return; if (!v.du || !v.au || v.au < v.du) return toast('Période incorrecte', 'warn'); if (CDS.ecartJours(v.du, v.au) > 400) return toast('Période trop longue (400 jours au plus)', 'warn'); var n = 0; modifier(function () { n = CDS.genererSeances(D, v.du, v.au).length; }); toast(n + ' séance(s) préparée(s)', 'ok'); fermerDetail(); },
    'form-cours': function (el) {
      var c = CDS.parId(D.cours, el.dataset.id) || {jour: 1, debut: '18:30', duree: CDS.reglage ? CDS.reglage(D, 'cours.duree') : 75, capacite: CDS.reglage ? CDS.reglage(D, 'cours.places') : 12, actif: true, pauseVacances: true, nom: 'Hatha doux', niveau: 'Tous niveaux'};
      if (!D.lieux.length) { etat.sous.planning = 'lieux'; rendre(); return toast('Ajoutez d’abord un lieu', 'warn'); }
      ouvrirDetail(c.id ? 'Modifier le cours' : 'Nouveau cours', '<div class="form">' + champ({k: 'nom', label: 'Nom du cours', val: c.nom, req: true}) + '<div class="ligne3">' + champ({k: 'jour', label: 'Jour', type: 'select', options: [1, 2, 3, 4, 5, 6, 7].map(function (j) { return '<option value="' + j + '"' + (+c.jour === j ? ' selected' : '') + '>' + capital(CDS.JOURS[j]) + '</option>'; }).join('')}) + champ({k: 'debut', label: 'Heure', type: 'time', val: c.debut, req: true}) + champ({k: 'duree', label: 'Durée', type: 'minutes', val: c.duree, max: 600}) + '</div>' +
        '<div class="ligne2">' + champ({k: 'lieuId', label: 'Lieu', type: 'select', options: D.lieux.map(function (l) { return '<option value="' + l.id + '"' + (l.id === c.lieuId ? ' selected' : '') + '>' + esc(l.nom) + '</option>'; }).join('')}) + champ({k: 'capacite', label: 'Places', type: 'places', val: c.capacite, max: 500}) + '</div>' +
        champ({k: 'niveau', label: 'Niveau', val: c.niveau}) + '<div class="ligne2">' + champ({k: 'debutPeriode', label: 'À partir du (facultatif)', type: 'date', val: c.debutPeriode, aide: 'Ex. : cours en plein air de mai à septembre'}) + champ({k: 'finPeriode', label: 'Jusqu’au (facultatif)', type: 'date', val: c.finPeriode}) + '</div>' +
        champ({k: 'pauseVacances', label: 'Pause pendant les vacances scolaires', type: 'coche', val: c.pauseVacances}) + champ({k: 'actif', label: 'Cours actif', type: 'coche', val: c.actif !== false}) + champ({k: 'musique', label: '🎵 Musique du cours (lien Spotify, Deezer, YouTube…, facultatif)', val: c.musique || '', ph: 'https://…'}) +
        '<div class="btns"><button class="btn prim" data-act="enregistrer-cours" data-id="' + (c.id || '') + '">Enregistrer</button>' + (c.id ? '<button class="btn dang" data-act="supprimer-cours" data-id="' + c.id + '">Supprimer</button>' : '') + '</div></div>');
    },
    'enregistrer-cours': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; if (v.musique && CDS.lienMusiqueValide && !CDS.lienMusiqueValide(v.musique).ok) return toast(CDS.lienMusiqueValide(v.musique).message, 'warn'); if (!v.musique) delete v.musique; v.jour = +v.jour; if (v.duree == null) v.duree = 60; if (v.capacite == null) v.capacite = 0; var id = el.dataset.id; modifier(function () { if (id) Object.assign(CDS.parId(D.cours, id), v); else D.cours.push(Object.assign({id: CDS.id('c')}, v)); }, 'Cours enregistré'); fermerDetail(); },
    'supprimer-cours': function (el) {
      var id = el.dataset.id, n = D.seances.filter(function (s) { return s.coursId === id && (s.presents.length || s.essais.length); }).length;
      S.ui.confirmer(n ? 'Ce cours a ' + n + ' séance(s) avec des présences : il sera seulement arrêté (historique gardé).' : 'Supprimer ce cours et ses séances futures vides ?', function () {
        modifier(function () { if (n) CDS.parId(D.cours, id).actif = false; else { D.cours = D.cours.filter(function (c) { return c.id !== id; }); D.seances = D.seances.filter(function (s) { return s.coursId !== id; }); } }, n ? 'Cours arrêté' : 'Cours supprimé'); fermerDetail();
      });
    },
    'form-lieu': function (el) {
      var l = CDS.parId(D.lieux, el.dataset.id) || {capacite: 12};
      ouvrirDetail(l.id ? 'Modifier le lieu' : 'Nouveau lieu', '<div class="form">' + champ({k: 'nom', label: 'Nom', val: l.nom, req: true, ph: 'Ex. : Mas Amrita — Sisteron'}) + champ({k: 'adresse', label: 'Adresse', val: l.adresse}) + '<div class="ligne2">' + champ({k: 'capacite', label: 'Places', type: 'places', val: l.capacite, max: 500}) + champ({k: 'location', label: 'Location (par séance)', type: 'euros', val: l.location}) + '</div>' + champ({k: 'pleinAir', label: 'Pratique en plein air', type: 'coche', val: l.pleinAir}) + champ({k: 'note', label: 'Note (clés, accès…)', type: 'textarea', val: l.note}) +
        '<div class="btns"><button class="btn prim" data-act="enregistrer-lieu" data-id="' + (l.id || '') + '">Enregistrer</button>' + (l.id ? '<button class="btn dang" data-act="supprimer-lieu" data-id="' + l.id + '">Supprimer</button>' : '') + '</div></div>');
    },
    'enregistrer-lieu': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; var id = el.dataset.id; modifier(function () { if (id) Object.assign(CDS.parId(D.lieux, id), v); else D.lieux.push(Object.assign({id: CDS.id('l')}, v)); }, 'Lieu enregistré'); fermerDetail(); },
    'supprimer-lieu': function (el) { var id = el.dataset.id; if (D.cours.some(function (c) { return c.lieuId === id; })) return toast('Des cours utilisent ce lieu : changez-les d’abord', 'warn'); modifier(function () { D.lieux = D.lieux.filter(function (l) { return l.id !== id; }); }, 'Lieu supprimé'); fermerDetail(); },
    'form-vacances': function (el) {
      var i = el.dataset.id ? +el.dataset.id.slice(1) : -1, v = i >= 0 ? D.vacances[i] : {nom: '', debut: '', fin: ''};
      ouvrirDetail('Période sans cours', '<div class="form">' + champ({k: 'nom', label: 'Nom', val: v.nom, req: true}) + '<div class="ligne2">' + champ({k: 'debut', label: 'Premier jour', type: 'date', val: v.debut, req: true}) + champ({k: 'fin', label: 'Jour de reprise', type: 'date', val: v.fin, req: true}) + '</div><div class="btns"><button class="btn prim" data-act="enregistrer-vacances" data-i="' + i + '">Enregistrer</button>' + (i >= 0 ? '<button class="btn dang" data-act="supprimer-vacances" data-i="' + i + '">Supprimer</button>' : '') + '</div></div>');
    },
    'enregistrer-vacances': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; if (v.fin <= v.debut) return toast('La reprise doit être après le premier jour', 'warn'); var i = +el.dataset.i; modifier(function () { if (i >= 0) D.vacances[i] = v; else D.vacances.push(v); D.vacances.sort(function (a, b) { return a.debut < b.debut ? -1 : 1; }); }, 'Période enregistrée'); fermerDetail(); },
    'supprimer-vacances': function (el) { var i = +el.dataset.i; modifier(function () { D.vacances.splice(i, 1); }, 'Période supprimée'); fermerDetail(); },

    /* Accompagnements */
    'nouvel-individuel': function (el) { ouvrirDetail('Nouvel accompagnement', formIndividuel(el && el.dataset.id ? {adherentId: el.dataset.id, date: auj(), heure: '10:00', duree: 60, lieu: 'domicile', tarif: (adh(el.dataset.id) || {}).tarifReduit ? 'reduit' : 'adulte'} : null), brancherFormIndividuel); },
    individuel: function (el) { ouvrirIndividuel(el.dataset.id); },
    'modifier-individuel': function (el) { ouvrirDetail('Modifier', formIndividuel(CDS.parId(D.individuels, el.dataset.id)), brancherFormIndividuel); },
    'enregistrer-individuel': function (el) {
      var v = lireForm(zoneDe(el)); if (!v) return; if (!v.adherentId) return toast('Choisissez la personne', 'warn');
      v.prix = CDS.prixIndividuel(D.asso.tarifs, v); if (v.duree == null) v.duree = 60;
      var id = el.dataset.id;
      modifier(function () { if (id) Object.assign(CDS.parId(D.individuels, id), v); else { id = CDS.id('ind'); D.individuels.push(Object.assign({id: id}, v)); } }, 'Rendez-vous enregistré');
      ouvrirIndividuel(id);
    },
    'individuel-fait': function (el) { modifier(function () { CDS.parId(D.individuels, el.dataset.id).fait = true; }, 'Séance faite'); },
    'form-payer-individuel': function (el) { var x = CDS.parId(D.individuels, el.dataset.id); ouvrirDetail('Encaisser', '<p>Accompagnement du ' + dfr(x.date) + ' — ' + esc(nom(x.adherentId)) + ' : <b>' + eur(x.prix) + '</b></p><div class="form"><div class="ligne2">' + champ({k: 'mode', label: 'Mode', type: 'select', options: options(CDS.MODES, 'especes')}) + champ({k: 'date', label: 'Date', type: 'date', val: auj()}) + '</div>' + champ({k: 'ref', label: 'N° de chèque'}) + '<button class="btn prim" data-act="payer-individuel" data-id="' + x.id + '">Encaisser</button></div>'); },
    'payer-individuel': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; var id = el.dataset.id; modifier(function () { var x = CDS.parId(D.individuels, id); x.fait = true; CDS.payerIndividuel(D, id, v.mode, v.date, v.ref); }, 'Encaissé'); ouvrirIndividuel(id); },
    'supprimer-individuel': function (el) { var id = el.dataset.id; S.ui.confirmer('Supprimer ce rendez-vous ?', function () { modifier(function () { D.individuels = D.individuels.filter(function (x) { return x.id !== id; }); }, 'Rendez-vous supprimé'); fermerDetail(); }); },

    /* Notes privées */
    'creer-coffre': function () {
      champMdp('Mot de passe des notes privées', 'Choisissez un mot de passe (8 caractères ou plus). Il n’est enregistré nulle part : s’il est perdu, les notes ne peuvent plus être lues.', function (m) {
        if (m.length < 8) return toast('8 caractères au moins', 'warn');
        S.securite.chiffrer('coffre-ok', m).then(function (p) { modifier(function () { D.asso.coffre = {test: p}; }); etat.coffre = m; toast('Notes privées prêtes', 'ok'); fermerDetail(); });
      });
    },
    'ouvrir-coffre': function () {
      var retour = detail.rendre;
      champMdp('Notes privées', 'Mot de passe des notes privées :', function (m) {
        S.securite.dechiffrer(D.asso.coffre.test, m).then(function (t) { if (t !== 'coffre-ok') throw new Error(); etat.coffre = m; etat.coffreClair = {}; toast('Notes ouvertes jusqu’à la fermeture du logiciel', 'ok'); if (retour) { detail.rendre = retour; document.getElementById('detail').classList.add('ouvert'); detail.ouvert = true; retour(); } else fermerDetail(); })
          .catch(function () { toast('Mot de passe incorrect', 'bad'); });
      });
    },
    'enregistrer-note': function (el) {
      var t = document.getElementById('note-privee').value, type = el.dataset.type, id = el.dataset.id;
      S.securite.chiffrer(t, etat.coffre).then(function (p) {
        etat.coffreClair[type + ':' + id] = t;
        modifier(function () { var o = type === 'adherent' ? adh(id) : CDS.parId(D.individuels, id); o.notesPrivees = t ? p : ''; }, 'Note chiffrée et enregistrée');
      });
    },

    /* Stages */
    'form-stage': function () { ouvrirDetail('Nouveau stage ou atelier', formStage()); },
    'modifier-stage': function (el) { ouvrirDetail('Modifier', formStage(CDS.parId(D.stages, el.dataset.id))); },
    stage: function (el) { if (etat.vue !== 'stages') aller('stages'); ouvrirStage(el.dataset.id); },
    'enregistrer-stage': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; var id = el.dataset.id; modifier(function () { if (id) Object.assign(CDS.parId(D.stages, id), v); else { id = CDS.id('stg'); D.stages.push(Object.assign({id: id, depensesPrevues: [], inscrits: []}, v)); } }, 'Stage enregistré'); ouvrirStage(id); },
    'supprimer-stage': function (el) { var id = el.dataset.id; S.ui.confirmer('Supprimer ce stage ? Les encaissements déjà faits restent en comptabilité.', function () { modifier(function () { D.stages = D.stages.filter(function (s) { return s.id !== id; }); }, 'Stage supprimé'); fermerDetail(); }); },
    'ajout-dep-stage': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; if (!v.depLib || v.depMontant == null) return toast('Libellé et montant', 'warn'); modifier(function () { CDS.parId(D.stages, el.dataset.id).depensesPrevues.push({libelle: v.depLib, montant: v.depMontant}); }); },
    'suppr-dep-stage': function (el) { modifier(function () { CDS.parId(D.stages, el.dataset.id).depensesPrevues.splice(+el.dataset.i, 1); }); },
    inscrire: function (el) {
      var v = lireForm(zoneDe(el)); if (!v) return; if (!v.insAdh && !v.insNom) return toast('Choisissez un adhérent ou écrivez un nom', 'warn');
      var st = CDS.parId(D.stages, el.dataset.id);
      if (v.insAdh && st.inscrits.some(function (i) { return i.adherentId === v.insAdh; })) return toast('Déjà inscrit', 'warn');
      var i; modifier(function () { i = CDS.inscrireStage(D, st, {adherentId: v.insAdh, nom: v.insNom}); }); toast(i && i.attente ? 'Complet : placé en liste d’attente' : 'Inscrit', i && i.attente ? 'info' : 'ok');
    },
    desinscrire: function (el) { var st = CDS.parId(D.stages, el.dataset.id), r; modifier(function () { r = CDS.desinscrireStage(D, st, el.dataset.i); }); if (r) toast((r.adherentId ? nom(r.adherentId) : r.nom) + ' passe de la liste d’attente aux inscrits', 'ok'); },
    'form-encaisser-stage': function (el) {
      var st = CDS.parId(D.stages, el.dataset.id), ins = CDS.parId(st.inscrits, el.dataset.i), verse = CDS.verseParInscrit(D, st, ins.id);
      var du = CDS.prixInscrit ? CDS.prixInscrit(st, ins) : st.prix, def = verse ? CDS.arrondi(du - verse) : (st.acompte || du);
      ouvrirDetail('Encaisser — ' + st.titre, '<p>' + esc(ins.adherentId ? nom(ins.adherentId) : ins.nom) + ' · déjà versé ' + eur(verse) + ' sur ' + eur(du) + '</p><div class="form">' + champ({k: 'montant', label: 'Montant', type: 'euros', val: CDS.arrondi(def)}) + '<div class="ligne2">' + champ({k: 'mode', label: 'Mode', type: 'select', options: options(CDS.MODES, 'cheque')}) + champ({k: 'date', label: 'Date', type: 'date', val: auj()}) + '</div>' + champ({k: 'ref', label: 'N° de chèque'}) + '<button class="btn prim" data-act="encaisser-stage" data-id="' + st.id + '" data-i="' + ins.id + '">Encaisser</button></div>');
    },
    'encaisser-stage': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; if (!v.montant) return toast('Montant ?', 'warn'); var id = el.dataset.id; modifier(function () { CDS.encaisserStage(D, CDS.parId(D.stages, id), el.dataset.i, v.montant, v.mode, v.date, v.ref); }, 'Encaissé'); ouvrirStage(id); },
    'liste-stage': function (el) { var st = CDS.parId(D.stages, el.dataset.id); pdf('inscrits-' + st.titre, st.titre, [{texte: dfr(st.debut) + (st.fin && st.fin !== st.debut ? ' → ' + dfr(st.fin) : '') + ' — ' + (st.lieu || '')}, {tableau: {lignes: st.inscrits.map(function (i, k) { var a = adh(i.adherentId); return {n: k + 1, nom: a ? CDS.nomComplet(a) : i.nom, tel: a ? a.tel || '' : i.tel || '', urgence: a ? [a.urgenceNom, a.urgenceTel].filter(Boolean).join(' ') : '', verse: eur(CDS.verseParInscrit(D, st, i.id)), etat: i.attente ? 'attente' : 'inscrit'}; }), colonnes: [{cle: 'n', titre: 'N°'}, {cle: 'nom', titre: 'Nom'}, {cle: 'tel', titre: 'Téléphone'}, {cle: 'urgence', titre: 'Urgence'}, {cle: 'verse', titre: 'Versé'}, {cle: 'etat', titre: 'État'}]}}]); },
    'annonce-stage': function (el) { var st = CDS.parId(D.stages, el.dataset.id); etat.filtre.com = {groupe: 'newsletter', lieu: '', modele: 'm-stage'}; aller('communication'); toast('Modèle « Annonce de stage » prêt pour « ' + st.titre + ' »', 'info'); },

    /* Association */
    'form-depense': function (el) {
      var x = CDS.parId(D.depenses, el.dataset.id) || {date: auj(), categorie: 'salle', mode: 'cheque'};
      ouvrirDetail(x.id ? 'Modifier la dépense' : 'Nouvelle dépense', '<div class="form">' + champ({k: 'libelle', label: 'Libellé', val: x.libelle, req: true}) + '<div class="ligne2">' + champ({k: 'montant', label: 'Montant', type: 'euros', val: x.montant}) + champ({k: 'date', label: 'Date', type: 'date', val: x.date}) + '</div><div class="ligne2">' + champ({k: 'categorie', label: 'Catégorie', type: 'select', options: options(CDS.CATEGORIES_DEPENSES, x.categorie)}) + champ({k: 'mode', label: 'Mode', type: 'select', options: options(CDS.MODES, x.mode)}) + '</div>' + (window.CarnetV126 ? CarnetV126.champsDepense(x) : '') + '<div class="btns"><button class="btn prim" data-act="enregistrer-depense" data-id="' + (x.id || '') + '">Enregistrer</button>' + (x.id ? '<button class="btn dang" data-act="supprimer-depense" data-id="' + x.id + '">Supprimer</button>' : '') + '</div></div>');
    },
    'enregistrer-depense': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; if (v.montant == null) return toast('Montant ?', 'warn'); var id = el.dataset.id; if (!modifier(function () { if (id && CDS.modifierDepense) CDS.modifierDepense(D, id, v); else if (id) Object.assign(CDS.parId(D.depenses, id), v, {montant: CDS.arrondi(v.montant)}); else CDS.ajouterDepense(D, v); }, 'Dépense enregistrée')) return; fermerDetail(); },
    'supprimer-depense': function (el) { var id = el.dataset.id; modifier(function () { D.depenses = D.depenses.filter(function (x) { return x.id !== id; }); if (CDS.libererTrajetsIK) CDS.libererTrajetsIK(D); }, 'Dépense supprimée'); fermerDetail(); },
    'export-compta-excel': function () { exporterCompta(); },
    'pdf-ag': function () { dossierAG(); },
    'ia-rapport-moral': function () { var st = CDS.stats(D, etat.saison); demanderIA('Rédige un brouillon de rapport moral (ton chaleureux, 15 lignes) pour l’assemblée générale de l’association de yoga « ' + D.asso.nom + ' », saison ' + etat.saison + '. Chiffres : ' + st.adherents + ' adhérents, ' + st.essais + ' séances d’essai, présences par lieu : ' + JSON.stringify(st.parLieu) + ', stages : ' + D.stages.map(function (s) { return s.titre; }).join(', ') + '. N’invente aucun chiffre.', 'sortie-ag'); },
    'convocation-ag': function () { var e = (D.asso.echeances || []).find(function (x) { return /assembl/i.test(x.libelle); }); copier('Bonjour,\n\nVous êtes convié(e) à l’assemblée générale de l’association ' + D.asso.nom + ' le ' + (e && e.date ? dfr(e.date) : '__/__/____') + ' à ____ h, à ________.\n\nOrdre du jour :\n- rapport moral de la présidente ;\n- rapport financier de la saison ' + etat.saison + ' ;\n- montant de l’adhésion ' + CDS.saison(CDS.ajouterJours(CDS.bornesSaison(etat.saison).fin, 1)) + ' ;\n- élection du bureau ;\n- questions diverses.\n\nSi vous ne pouvez pas venir, vous pouvez donner un pouvoir à un autre adhérent.\n\n' + (D.asso.responsable || ''), 'Convocation copiée : collez-la dans votre messagerie'); },
    'bureau-plus': function () { D.asso.bureau.push({role: '', nom: ''}); rendre(); },
    'echeance-plus': function () { D.asso.echeances.push({libelle: '', date: ''}); rendre(); },
    'enregistrer-bureau': function () { var v = lireForm(document.getElementById('form-bureau')); if (!v) return; modifier(function () { D.asso.bureau = D.asso.bureau.map(function (b, i) { return {role: v['role' + i], nom: v['nom' + i]}; }).filter(function (b) { return b.role || b.nom; }); }, 'Bureau enregistré'); },
    'enregistrer-echeances': function () { var v = lireForm(document.getElementById('form-echeances')); if (!v) return; modifier(function () { D.asso.echeances = D.asso.echeances.map(function (e, i) { return {libelle: v['lib' + i], date: v['date' + i]}; }).filter(function (e) { return e.libelle; }); }, 'Échéances enregistrées'); },

    /* Communication */
    'copier-mails': function () { var f = comFiltre(); var l = destinataires(f.groupe, f.lieu).map(function (a) { return a.mail; }).filter(Boolean); if (!l.length) return toast('Aucun e-mail dans ce groupe', 'warn'); copier(l.join(', '), l.length + ' adresse(s) copiée(s)'); },
    'copier-tels': function () { var f = comFiltre(); var l = destinataires(f.groupe, f.lieu).map(function (a) { return a.tel; }).filter(Boolean); if (!l.length) return toast('Aucun numéro dans ce groupe', 'warn'); copier(l.join(', '), l.length + ' numéro(s) copié(s)'); },
    'export-contacts': function () { var f = comFiltre(); S.exports.exporterCSV('contacts-' + f.groupe.replace(':', '-'), destinataires(f.groupe, f.lieu).map(function (a) { return {prenom: a.prenom, nom: a.nom, email: a.mail || '', telephone: a.tel || ''}; })); },
    'copier-apercu': function () { copier(document.getElementById('apercu').textContent, 'Texte copié'); },
    'ouvrir-mail': function () { var f = comFiltre(); var l = destinataires(f.groupe, f.lieu).map(function (a) { return a.mail; }).filter(Boolean); var m = CDS.parId(D.modeles, f.modele) || D.modeles[0]; ouvrirLien('mailto:?bcc=' + encodeURIComponent(l.join(',')) + '&subject=' + encodeURIComponent(m.titre + ' — ' + D.asso.nom) + '&body=' + encodeURIComponent(document.getElementById('apercu').textContent)); },
    'modifier-modele': function () {
      var f = comFiltre(); var m = CDS.parId(D.modeles, f.modele) || D.modeles[0];
      ouvrirDetail('Modèle de message', '<div class="form">' + champ({k: 'titre', label: 'Titre', val: m.titre, req: true}) + champ({k: 'texte', label: 'Texte', type: 'textarea', val: m.texte}) + '<p class="compte">Mots remplacés : {prenom} {saison} {adhesion} {carte5} {carte10} {solde} {stage} {prix} {date} {lieu} {motif}</p><div class="btns"><button class="btn prim" data-act="enregistrer-modele" data-id="' + m.id + '">Enregistrer</button><button class="btn" data-act="enregistrer-modele" data-id="">Enregistrer comme nouveau modèle</button></div></div>', function (z) { z.querySelector('textarea').style.minHeight = '220px'; });
    },
    'enregistrer-modele': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; var id = el.dataset.id; modifier(function () { if (id) Object.assign(CDS.parId(D.modeles, id), v); else { id = CDS.id('m'); D.modeles.push(Object.assign({id: id}, v)); } etat.filtre.com = Object.assign({groupe: 'actifs', lieu: ''}, etat.filtre.com, {modele: id}); }, 'Modèle enregistré'); fermerDetail(); },
    'ia-message': function () { var f = comFiltre(); var m = CDS.parId(D.modeles, f.modele) || D.modeles[0]; demanderIA('Réécris ce message pour les adhérents d’une association de yoga, ton chaleureux et simple, 8 lignes au plus, sans rien inventer (garde les mots entre accolades) :\n\n' + m.texte, 'sortie-ia-msg'); },

    /* Bibliothèque */
    'form-posture': function (el) {
      var p = CDS.parId(D.postures, el.dataset.id) || {};
      ouvrirDetail(p.id ? p.nom : 'Nouvelle posture', '<div class="form">' + champ({k: 'nom', label: 'Nom', val: p.nom, req: true}) + '<div class="ligne2">' + champ({k: 'sanskrit', label: 'Nom sanskrit', val: p.sanskrit}) + champ({k: 'famille', label: 'Famille', val: p.famille}) + '</div>' + champ({k: 'bienfaits', label: 'Bienfaits', type: 'textarea', val: p.bienfaits}) + champ({k: 'precautions', label: 'Précautions', type: 'textarea', val: p.precautions}) + '<div class="btns"><button class="btn prim" data-act="enregistrer-posture" data-id="' + (p.id || '') + '">Enregistrer</button>' + (p.id ? '<button class="btn dang" data-act="supprimer-posture" data-id="' + p.id + '">Supprimer</button>' : '') + '</div></div>');
    },
    'enregistrer-posture': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; var id = el.dataset.id; modifier(function () { if (id) Object.assign(CDS.parId(D.postures, id), v); else D.postures.push(Object.assign({id: CDS.id('p')}, v)); }, 'Posture enregistrée'); fermerDetail(); },
    'supprimer-posture': function (el) { var id = el.dataset.id; modifier(function () { D.postures = D.postures.filter(function (p) { return p.id !== id; }); }, 'Posture supprimée'); fermerDetail(); },
    'form-seance-type': function (el) {
      var t = CDS.parId(D.seancesTypes, el.dataset.id) || {duree: 75};
      ouvrirDetail(t.id ? t.titre : 'Nouvelle séance type', '<div class="form">' + champ({k: 'titre', label: 'Titre', val: t.titre, req: true}) + '<div class="ligne2">' + champ({k: 'theme', label: 'Thème', val: t.theme}) + champ({k: 'duree', label: 'Durée', type: 'minutes', val: t.duree, max: 600}) + '</div>' + champ({k: 'deroule', label: 'Déroulé (une étape par ligne)', type: 'textarea', val: t.deroule}) + champ({k: 'musique', label: '🎵 Musique de la séance type (lien, facultatif)', val: t.musique || '', ph: 'https://…'}) +
        (t.postures && t.postures.length ? '<p class="compte">Postures : ' + t.postures.map(function (id) { var p = CDS.parId(D.postures, id); return p ? esc(p.nom) : ''; }).filter(Boolean).join(', ') + '</p>' : '') + (t.ia ? '<p class="etiquette-ia">🤖 Proposée par l’assistant IA — à adapter</p>' : '') +
        '<div class="btns"><button class="btn prim" data-act="enregistrer-seance-type" data-id="' + (t.id || '') + '">Enregistrer</button>' + (t.id ? '<button class="btn" data-act="pdf-seance-type" data-id="' + t.id + '">Fiche PDF</button><button class="btn dang" data-act="supprimer-seance-type" data-id="' + t.id + '">Supprimer</button>' : '') + '</div></div>', function (z) { z.querySelector('textarea').style.minHeight = '180px'; });
    },
    'enregistrer-seance-type': function (el) { var v = lireForm(zoneDe(el)); if (!v) return; if (v.musique && CDS.lienMusiqueValide && !CDS.lienMusiqueValide(v.musique).ok) return toast(CDS.lienMusiqueValide(v.musique).message, 'warn'); var id = el.dataset.id; modifier(function () { if (id) Object.assign(CDS.parId(D.seancesTypes, id), v); else D.seancesTypes.push(Object.assign({id: CDS.id('st'), postures: []}, v)); }, 'Séance type enregistrée'); fermerDetail(); },
    'supprimer-seance-type': function (el) { var id = el.dataset.id; modifier(function () { D.seancesTypes = D.seancesTypes.filter(function (t) { return t.id !== id; }); }, 'Séance supprimée'); fermerDetail(); },
    'pdf-seance-type': function (el) { var t = CDS.parId(D.seancesTypes, el.dataset.id); pdf('seance-' + t.titre, t.titre, [{texte: t.theme + ' · ' + t.duree + ' min'}, {texte: t.deroule}, {tableau: {lignes: (t.postures || []).map(function (id) { var p = CDS.parId(D.postures, id) || {}; return {posture: p.nom, precautions: p.precautions}; }), colonnes: [{cle: 'posture', titre: 'Posture'}, {cle: 'precautions', titre: 'Précautions'}]}}]); },
    'ia-seance': function (el) {
      var v = lireForm(zoneDe(el)); if (!v) return;
      etat.derniereDemandeIA = v;
      demanderIA('Propose le déroulé d’une séance de Hatha yoga doux de ' + (v.duree || 75) + ' minutes, thème « ' + v.theme + ' », public : ' + v.public + '. Étapes minutées, postures choisies de préférence dans cette liste : ' + D.postures.map(function (p) { return p.nom; }).join(', ') + '. Ajoute pour chaque posture une précaution. Pas de conseil médical. Réponds en français, en texte simple.', 'sortie-ia');
      setTimeout(function () { var z = document.getElementById('sortie-ia'); if (z && !z.querySelector('[data-act=garder-ia]')) { var b = document.createElement('div'); b.className = 'btns'; b.style.marginTop = '8px'; b.innerHTML = '<button class="btn petit" data-act="garder-ia">Garder comme séance type</button>'; z.after(b); } }, 50);
    },
    'garder-ia': function () { var z = document.getElementById('sortie-ia'); var t = z && z.dataset.texte; if (!t) return toast('Attendez la réponse de l’assistant', 'warn'); var v = etat.derniereDemandeIA || {}; modifier(function () { D.seancesTypes.push({id: CDS.id('st'), titre: 'Séance « ' + (v.theme || 'IA') + ' »', theme: v.theme || '', duree: v.duree || 75, deroule: t, postures: [], ia: true}); }, 'Séance gardée dans la bibliothèque (marquée 🤖 IA)'); },

    /* Sauvegarde, réglages, aide */
    'socle-sauvegardes': function () { S.ui.reglages('sauvegardes'); },
    'socle-reglages': function (el) { S.ui.reglages(el.dataset.o); },
    'socle-aide': function () { S.aide.ouvrir(); },
    visite: function () { if (S.aide.lancerVisite) S.aide.lancerVisite(); else S.aide.ouvrir(); },
    qualite: function () { if (window.Qualite) Qualite.ouvrir(); },
    'export-json': function () { exporterJSON(); },
    'export-chiffre': function () { champMdp('Sauvegarde chiffrée', 'Mot de passe de la sauvegarde (à noter : sans lui, elle ne peut pas être relue).', function (m) { S.sauvegarde.exporterTexte(m).then(function (t) { S.exports.telecharger('carnet-de-soi-chiffre-' + auj() + '.json', t, 'application/json'); fermerDetail(); }); }); },
    'enregistrer-asso': function () { var v = lireForm(document.getElementById('form-asso')); if (!v) return; modifier(function () { Object.assign(D.asso, v); if (S) S.conf.entete = D.asso.nom + (D.asso.sousTitre ? ' — ' + D.asso.sousTitre : ''); }, 'Coordonnées enregistrées'); },
    'enregistrer-tarifs': function () { var v = lireForm(document.getElementById('form-tarifs')); if (!v) return; modifier(function () { Object.keys(v).forEach(function (k) { if (v[k] != null) D.asso.tarifs[k] = CDS.arrondi(v[k]); }); }, 'Tarifs enregistrés'); },
    theme: function () { var r = S.accessibilite.reglages(); S.accessibilite.regler({theme: r.theme === 'sombre' ? 'clair' : 'sombre'}); },
    densite: function () { UI.compact = !UI.compact; ecrireUI(); document.documentElement.classList.toggle('compact', !!UI.compact); rendre(); }
  };

  /* Pour le banc d'essai et l'hôte du socle */
  window.CarnetUI = {
    ajouterVue: function (cle, titre, fn, apres) { VUES[cle] = [titre, fn, apres]; },
    ajouterActions: function (o) { Object.keys(o).forEach(function (k) { ACT[k] = o[k]; }); },
    outils: {esc: esc, champ: champ, options: options, optionsAdherents: optionsAdherents, lireForm: lireForm, tableau: tableau, onglets: onglets, sous: sous, tag: tag, kpi: kpi, barres: barres, toast: toast,
      enregistrer: function () { enregistrer(); pastilles(); }, modifier: modifier, ouvrirDetail: ouvrirDetail, fermerDetail: fermerDetail, rafraichirDetail: rafraichirDetail, demanderIA: demanderIA, copier: copier, horsCadre: function () { return horsCadre(); }, cadre: function () { return CADRE; }, zoneDe: zoneDe, auj: auj},
    aller: aller, rendre: rendre, recharger: function () { charger(); rendre(); }, donnees: function () { return D; }, ouvrirAdherent: ouvrirAdherent, ouvrirSeance: ouvrirSeance, ouvrirStage: ouvrirStage, nouveau: function () { ACT['nouvel-adherent'](); }, exporterVue: exporterVue, sauver: exporterJSON, actions: ACT, etat: etat};

  /* ================== Menus du haut ================== */
  var MENUS = [
    ['Fichier', [['Nouvel adhérent', 'Ctrl+N', function () { ACT['nouvel-adherent'](); }], ['Encaisser un paiement', '', function () { ACT['form-paiement'](); }], ['Nouveau stage ou atelier', '', function () { aller('stages'); ACT['form-stage'](); }], ['Nouvelle formation', '', function () { if (ACT['v17-formation-nouvelle']) ACT['v17-formation-nouvelle']({dataset: {}}); }], null,
      ['Enregistrer cet écran dans un fichier', '', exporterVue], ['Faire une copie de sécurité', 'Ctrl+S', exporterJSON], ['Reprendre une copie de sécurité', '', function () { aller('sauvegarde'); }], null, ['Imprimer…', 'Ctrl+P', function () { if (window.CarnetV15) CarnetV15.imprimer(); else window.print(); }], ['Numériser un document…', 'Ctrl+Maj+N', function () { if (window.CarnetV15) CarnetV15.numeriser(); }], null, ['Mettre le planning dans mon agenda', '', function () { if (window.CarnetV15) CarnetV15.exportICS(); }]]],
    ['Édition', [['Annuler', 'Ctrl+Z', function () { if (S.historique) S.historique.annuler(); }], ['Rétablir', 'Ctrl+Maj+Z', function () { if (S.historique) S.historique.retablir(); }], null, ['Rechercher partout', 'Ctrl+K', function () { S.recherche.ouvrir(); }], ['Corbeille', '', function () { S.ui.reglages('historique'); }]]],
    ['Affichage', [['Mode sombre / clair', 'Ctrl+Maj+D', ACT.theme], ['Densité compacte / confort', '', ACT.densite], ['Replier la barre latérale', '', function () { UI.replie = !UI.replie; ecrireUI(); document.getElementById('app').classList.toggle('replie', !!UI.replie); }], ['Liste / cartes (adhérents)', '', ACT['bascule-cartes']], ['Taille du texte…', '', function () { S.ui.reglages('affichage'); }], ['Plein écran', 'F11', function () { if (window.CarnetV120) CarnetV120.pleinEcran(); }], ['Revoir la bienvenue', '', function () { if (window.CarnetV120) CarnetV120.ouvrirBienvenue(); }]]],
    ['Outils', [['Préparer les séances de la saison', '', function () { aller('planning'); ACT['form-generer'](); }], ['Chèques à déposer', '', function () { etat.sous.paiements = 'cheques'; aller('paiements'); }], ['Dossier d’assemblée générale', '', dossierAG], ['Communication', '', function () { aller('communication'); }], ['Mes disponibilités', '', function () { if (ACT['v17-dispos']) ACT['v17-dispos'](); }], ['Synchroniser l’agenda Google / Outlook', '', function () { if (ACT['v17-synchro']) ACT['v17-synchro'](); }], null, ['Assistant IA', 'Ctrl+I', function () { S.ia.ouvrir(); }], ['Contrôle qualité', 'Ctrl+Maj+Q', ACT.qualite]]],
    ['Aide', [['Aide', 'F1', function () { aller('aide'); }], ['Aide sur cet écran', 'F2', function () { if (window.CarnetV15) CarnetV15.aideEcran(); }], ['Visite guidée', '', ACT.visite], ['Signaler un problème', '', function () { if (window.Qualite) Qualite.ouvrir('signaler'); }], ['À propos', '', function () { aller('aide'); }]]]
  ];
  function poserMenus() {
    var m = document.getElementById('menus');
    m.innerHTML = MENUS.map(function (x, i) { return '<div data-m="' + i + '"><button>' + x[0] + '</button><ul>' + x[1].map(function (it, j) { return it ? '<li><button data-mi="' + j + '"><span>' + esc(it[0]) + '</span><kbd>' + esc(it[1]) + '</kbd></button></li>' : '<li class="sep"></li>'; }).join('') + '</ul></div>'; }).join('');
    m.querySelectorAll(':scope > div').forEach(function (d) {
      d.firstChild.onclick = function (e) { e.stopPropagation(); var o = d.classList.contains('ouvert'); m.querySelectorAll('.ouvert').forEach(function (x) { x.classList.remove('ouvert'); }); if (!o) d.classList.add('ouvert'); };
      d.firstChild.onmouseenter = function () { if (m.querySelector('.ouvert') && !d.classList.contains('ouvert')) { m.querySelectorAll('.ouvert').forEach(function (x) { x.classList.remove('ouvert'); }); d.classList.add('ouvert'); } };
      d.querySelectorAll('[data-mi]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); d.classList.remove('ouvert'); try { MENUS[+d.dataset.m][1][+b.dataset.mi][2](); } catch (err) { toast(err.message, 'bad'); } }; });
    });
    document.addEventListener('click', function () { m.querySelectorAll('.ouvert').forEach(function (x) { x.classList.remove('ouvert'); }); });
  }

  /* ================== Démarrage ================== */
  function demarrer() {
    document.documentElement.classList.toggle('compact', !!UI.compact);
    if (UI.replie) document.getElementById('app').classList.add('replie');
    /* Saisons proposées : de la plus ancienne donnée à la saison prochaine */
    var sel = document.getElementById('saison'), cur = CDS.saison(), a0 = +cur.slice(0, 4);
    var min = a0; D.paiements.concat(D.seances).forEach(function (x) { if (x.date) min = Math.min(min, +CDS.saison(x.date).slice(0, 4)); });
    for (var a = a0 + 1; a >= Math.max(min, a0 - 10); a--) { var o = document.createElement('option'); o.value = a + '-' + (a + 1); o.textContent = 'Saison ' + a + '–' + (a + 1); if (o.value === cur) o.selected = true; sel.appendChild(o); }
    sel.onchange = function () { etat.saison = sel.value; rendre(); };

    document.getElementById('nav').addEventListener('click', function (e) { var b = e.target.closest('[data-vue]'); if (b) aller(b.dataset.vue); });
    document.querySelector('.side .bas').addEventListener('click', function (e) { var b = e.target.closest('[data-vue]'); if (b) aller(b.dataset.vue); });
    document.getElementById('detail-fermer').onclick = fermerDetail;
    document.getElementById('btn-recherche').onclick = function () { if (S) S.recherche.ouvrir(); };
    document.getElementById('btn-exporter').onclick = exporterVue;
    document.getElementById('btn-effacer-exemple').onclick = function () { ACT['tout-effacer'](); };
    document.getElementById('btn-nouveau').onclick = function () {
      ouvrirDetail('Nouveau…', '<div class="grille">' + [['nouvel-adherent', '🧘 Adhérent'], ['form-paiement', '💶 Encaissement (carte, adhésion, don)'], ['nouvel-individuel', '🤲 Accompagnement personnalisé'], ['form-stage', '⛰ Stage ou atelier'], ['v17-formation-nouvelle', '🎓 Formation'], ['form-cours', '🗓 Cours de la semaine'], ['form-lieu', '📍 Lieu'], ['form-depense', '🧾 Dépense']].map(function (x) { return '<button class="btn" style="justify-content:flex-start;padding:12px" data-act="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>');
    };
    /* Délégation : un seul écouteur pour tous les boutons data-act */
    function surClic(e) {
      var el = e.target.closest('[data-act]'); if (!el) return;
      if (el.tagName === 'INPUT' && el.type === 'checkbox' && e.type === 'click') { /* traité au change */ return; }
      var f = ACT[el.dataset.act]; if (!f) return;
      if (el.tagName === 'A') e.preventDefault();
      try { f(el, e); } catch (err) { toast(err.message || String(err), 'bad'); if (S && S.plantages) S.plantages.noter(err, 'action ' + el.dataset.act); }
    }
    function surChange(e) {
      var el = e.target;
      if (el.dataset && el.dataset.act && el.type === 'checkbox') { var f = ACT[el.dataset.act]; if (f) f(el, e); return; }
      if (el.dataset && el.dataset.filtre) filtrer(el);
    }
    function filtrer(el) { var p = el.dataset.filtre.split('.'); etat.filtre[p[0]] = etat.filtre[p[0]] || {}; etat.filtre[p[0]][p[1]] = el.value; rendre(); }
    ['vue', 'detail-contenu'].forEach(function (id) {
      var z = document.getElementById(id);
      z.addEventListener('click', surClic); z.addEventListener('change', surChange);
      z.addEventListener('input', function (e) { if (e.target.dataset && e.target.dataset.filtre && e.target.type === 'search') filtrer(e.target); });
    });
    document.getElementById('vue').addEventListener('change', function (e) {
      if (e.target.id === 'import-json' && e.target.files[0]) {
        var r = new FileReader(); r.onload = function () { try { importerJSON(String(r.result)).catch(function (err) { toast(err.message, 'bad'); }); } catch (err) { toast('Fichier illisible : ' + err.message, 'bad'); } }; r.readAsText(e.target.files[0]);
      }
    });
    document.addEventListener('keydown', function (e) {
      var c = e.ctrlKey || e.metaKey;
      if (c && !e.shiftKey && (e.key === 'n' || e.key === 'N')) { e.preventDefault(); ACT['nouvel-adherent'](); }
      else if (c && !e.shiftKey && (e.key === 's' || e.key === 'S')) { e.preventDefault(); if (S && S.sauvegarde) S.sauvegarde.sauvegarder('manuelle').then(function () { toast('Sauvegarde faite', 'ok'); }, function () { exporterJSON(); }); else exporterJSON(); }
      else if (c && !e.shiftKey && (e.key === 'f' || e.key === 'F')) { var q = document.querySelector('#vue input[type=search]'); if (q) { e.preventDefault(); q.focus(); } }
      else if (e.key === 'Escape' && detail.ouvert && !document.querySelector('.sc-panneau, .sc-fenetre')) fermerDetail();
    });
    poserMenus();
    /* Page Claude : mode réduit */
    if (!window.socleDisque) {
      var b = document.getElementById('bandeau-reduit'); b.hidden = false;
      b.innerHTML = 'Page Claude — mode réduit : les données restent dans ce navigateur. Pour retrouver celles de l’application, exportez la sauvegarde sur l’ordinateur de l’association puis <a href="#" data-vue-lien="sauvegarde">importez-la ici</a>.';
      b.querySelector('a').onclick = function (e) { e.preventDefault(); aller('sauvegarde'); };
    }
    aller(UI.derniereVue && VUES[UI.derniereVue] ? 'tableau' : 'tableau');
  }

  charger();   /* tout de suite : l'hôte du socle lit les données avant l'affichage */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
