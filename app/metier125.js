/*
 * Un chemin vers Soi — 1.25.0 (sans interface, testé sous Node)
 *   1. Dossier de subvention (chiffres de la saison, projet, budget prévisionnel équilibré, suivi)
 *   2. Lettre d'information mensuelle (stages à venir, fiche et vidéo du mois, vacances)
 *   3. Parrainage (une séance offerte au parrain quand le filleul s'inscrit)
 *   4. Chèques-Vacances, Coupons Sport (ANCV) et Pass'Sport : moyens de paiement et remboursements
 *   5. Cours en plein air : avis météo, message « cours déplacé en salle »
 *   6. Musique des séances (lien vers une liste de lecture)
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT || !C.compta) return;
  var parId = C.parId, ISO = /^\d{4}-\d{2}-\d{2}$/;
  function txt(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n || 200); }
  function long(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\r\n?/g, '\n').trim().slice(0, n || 4000); }
  function dateOK(s) { return typeof s === 'string' && ISO.test(s) && C.dateValide(s); }
  function arrondi(x) { return Math.round(x * 100) / 100; }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function euros(x) { return (Math.round(x * 100) / 100).toFixed(2).replace('.', ',').replace(/,00$/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' €'; }
  C.eurosTexte = euros;

  /* =================================================================== 1. Subventions */
  C.FINANCEURS = {commune: 'Commune', communaute: 'Communauté de communes', departement: 'Département', region: 'Région', etat: 'État (ANS, FDVA…)', fondation: 'Fondation ou entreprise', autre: 'Autre'};
  C.STATUTS_SUBVENTION = {prepa: 'En préparation', envoye: 'Envoyé', accorde: 'Accordé', refuse: 'Refusé'};
  function lignesBudget(l) {
    return (Array.isArray(l) ? l : []).map(function (x) {
      var m = C.montant(x && x.montant);
      if (m == null || m < 0 || m > 1e7) throw new Error('Montant impossible dans le budget : ' + (x && x.montant));
      return {libelle: txt(x.libelle, 120) || 'Ligne', montant: m};
    }).filter(function (x) { return x.montant > 0 || x.libelle !== 'Ligne'; }).slice(0, 40);
  }
  function nettoyerSubvention(x, base) {
    x = x || {}; base = base || {};
    var g = function (k) { return x[k] !== undefined ? x[k] : base[k]; };
    var nom = txt(g('nom'), 120); if (!nom) throw new Error('À qui la demande est-elle faite ? (ex. : Mairie de Séderon)');
    var p = g('projet') || {}, b = g('budget') || {};
    var lireM = function (k, nom) { var v = g(k); if (v === '' || v == null) return null; var m = C.montant(v); if (m == null || m < 0 || m > 1e7) throw new Error('Montant ' + nom + ' impossible : ' + v); return m; };
    var demande = lireM('demande', 'demandé'), accorde = lireM('accorde', 'accordé');
    ['envoye', 'reponse'].forEach(function (k) { var v = g(k); if (v && !dateOK(v)) throw new Error('Date impossible : ' + v); });
    var statut = C.STATUTS_SUBVENTION[g('statut')] ? g('statut') : 'prepa';
    return {nom: nom, financeur: C.FINANCEURS[g('financeur')] ? g('financeur') : 'commune', saison: /^\d{4}-\d{4}$/.test(g('saison') || '') ? g('saison') : C.saison(C.dateISO(new Date())),
      projet: {titre: txt(p.titre, 150), objectif: long(p.objectif, 3000), public: long(p.public, 1500), lieux: txt(p.lieux, 300), calendrier: long(p.calendrier, 1500), indicateurs: long(p.indicateurs, 1500)},
      budget: {depenses: lignesBudget(b.depenses), recettes: lignesBudget(b.recettes)},
      demande: demande, statut: statut, envoye: g('envoye') || '', reponse: g('reponse') || '', accorde: statut === 'accorde' ? (accorde != null ? accorde : demande) : (statut === 'refuse' ? 0 : accorde), notes: long(g('notes'), 2000)};
  }
  /* Lignes saisies « Location de la salle ; 600 » (ou « … 600 € ») → [{libelle, montant}] */
  C.lireLignesBudget = function (t) {
    return String(t || '').split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean).slice(0, 40).map(function (l) {
      if (/(^|[\s;:=])-\d/.test(l)) throw new Error('Montant négatif : « ' + l.slice(0, 40) + ' »');
      var m = /^(.*?)[\s;:=\t-]+(-?\d[\d\s.]*(?:,\d{1,2})?)\s*(€|eur|euros)?$/i.exec(l);
      if (!m) throw new Error('Ligne sans montant : « ' + l.slice(0, 40) + ' » (écrivez par ex. « Location de la salle ; 600 »)');
      var v = C.montant(m[2].replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, ''));
      if (v == null || v < 0) throw new Error('Montant impossible : « ' + l.slice(0, 40) + ' »');
      return {libelle: txt(m[1].replace(/[;:=\t-]+$/, ''), 120) || 'Ligne', montant: v};
    });
  };
  C.texteLignesBudget = function (l) { return (l || []).map(function (x) { return x.libelle + ' ; ' + String(x.montant).replace('.', ','); }).join('\n'); };
  C.nouvelleSubvention = function (d, x, auj) {
    if (!Array.isArray(d.subventions)) d.subventions = [];
    if (d.subventions.length >= 300) throw new Error('300 dossiers au plus');
    var s = nettoyerSubvention(x); s.id = C.id('sb'); s.cree = auj || C.dateISO(new Date());
    d.subventions.push(s); return s;
  };
  C.modifierSubvention = function (d, id, x) { var s = parId(d.subventions || [], id); if (!s) throw new Error('Dossier introuvable'); Object.assign(s, nettoyerSubvention(x, s)); return s; };
  C.supprimerSubvention = function (d, id) { var n = (d.subventions || []).length; d.subventions = (d.subventions || []).filter(function (s) { return s.id !== id; }); return d.subventions.length < n; };
  /* Budget : la subvention demandée équilibre les dépenses prévues moins les autres recettes */
  C.budgetSubvention = function (s) {
    var dep = arrondi((s.budget.depenses || []).reduce(function (t, x) { return t + x.montant; }, 0));
    var aut = arrondi((s.budget.recettes || []).reduce(function (t, x) { return t + x.montant; }, 0));
    var propose = Math.max(0, arrondi(dep - aut)), dem = s.demande != null ? s.demande : propose;
    var total = arrondi(aut + dem);
    return {depenses: dep, autresRecettes: aut, propose: propose, demande: dem, totalRecettes: total, ecart: arrondi(total - dep), equilibre: Math.abs(total - dep) < 0.005, part: total > 0 ? Math.round(dem / total * 100) : 0};
  };
  /* Chiffres de la saison (pour présenter l'association) */
  C.chiffresAssociation = function (d, saison, auj) {
    auj = auj || C.dateISO(new Date());
    var b = C.bornesSaison(saison), dans = function (x) { return x && x >= b.debut && x <= b.fin; };
    var seances = (d.seances || []).filter(function (s) { return !s.annulee && dans(s.date) && s.date <= auj; });
    var presences = seances.reduce(function (t, s) { return t + (s.presents || []).length + (s.essais || []).length; }, 0);
    var venus = {}; seances.forEach(function (s) { (s.presents || []).forEach(function (id) { venus[id] = 1; }); });
    (d.adhesions || []).forEach(function (h) { if (h.saison === saison) venus[h.adherentId] = 1; });
    var ad = d.adherents.filter(function (a) { return venus[a.id]; });
    var ages = {}; C.TRANCHES_AGE.forEach(function (t) { ages[t[0]] = 0; }); ages.inconnu = 0;
    ad.forEach(function (a) { var t = a.naissance ? C.trancheAge(C.ageAu(a.naissance, b.debut)) : null; if (t && ages[t] != null) ages[t]++; else ages.inconnu++; });
    var communes = {}; ad.forEach(function (a) { var v = txt(a.ville, 60) || 'Non précisée'; communes[v] = (communes[v] || 0) + 1; });
    var stages = (d.stages || []).filter(function (s) { return dans(s.debut); });
    var cp = C.compta(d, saison);
    return {saison: saison, adherents: ad.length, nouveaux: ad.filter(function (a) { return dans(a.cree); }).length,
      femmes: ad.filter(function (a) { return a.genre === 'femme'; }).length, hommes: ad.filter(function (a) { return a.genre === 'homme'; }).length,
      ages: ages, communes: Object.keys(communes).map(function (k) { return {nom: k, n: communes[k]}; }).sort(function (x, y) { return y.n - x.n || x.nom.localeCompare(y.nom, 'fr'); }),
      cours: (d.cours || []).filter(function (c) { return c.actif !== false; }).length, seances: seances.length, presences: presences, moyenne: seances.length ? Math.round(presences / seances.length * 10) / 10 : 0,
      stages: stages.length, participantsStages: stages.reduce(function (t, s) { return t + (s.inscrits || []).filter(function (i) { return !i.attente; }).length; }, 0),
      accompagnements: (d.individuels || []).filter(function (x) { return dans(x.date) && x.date <= auj; }).length,
      recettes: arrondi(cp.totalRecettes), depenses: arrondi(cp.totalDepenses), resultat: arrondi(cp.totalRecettes - cp.totalDepenses)};
  };
  /* Contenu du dossier (texte, mis en page en PDF par l'interface) — aucun nom d'adhérent */
  C.dossierSubvention = function (d, s, auj) {
    var a = d.asso || {}, bu = C.budgetSubvention(s), P = s.projet;
    /* Chiffres de la dernière saison terminée ; si elle est vide (association récente), ceux de la saison en cours */
    var ch = C.chiffresAssociation(d, C.saisonPrecedente(s.saison), auj), enCours = false;
    if (!ch.seances && !ch.adherents) { ch = C.chiffresAssociation(d, s.saison, auj); enCours = true; }
    var ag = C.TRANCHES_AGE.filter(function (t) { return ch.ages[t[0]]; }).map(function (t) { return t[1] + ' : ' + ch.ages[t[0]]; });
    var sections = [
      {t: 'L’association', l: [a.nom || 'Un chemin vers Soi', a.objet || 'Association de pratique du hatha yoga, ouverte à tous.', [a.adresse, a.cp, a.ville].filter(Boolean).join(' '), a.responsable ? 'Responsable : ' + a.responsable : '', a.siret ? 'SIRET : ' + a.siret : '', a.rna ? 'RNA : ' + a.rna : '', [a.tel, a.mail, a.site].filter(Boolean).join(' · ')].filter(Boolean)},
      {t: 'La saison ' + ch.saison.replace('-', '–') + (enCours ? ' (en cours, au ' + dfr(auj || C.dateISO(new Date())) + ')' : '') + ' en chiffres', l: [ch.adherents + ' adhérents (' + ch.nouveaux + ' nouveaux)' + (ch.femmes + ch.hommes ? ' : ' + ch.femmes + ' femmes, ' + ch.hommes + ' hommes' : ''), ch.cours + ' cours par semaine, ' + ch.seances + ' séances, ' + ch.presences + ' présences (' + String(ch.moyenne).replace('.', ',') + ' par séance)', ch.stages + ' stage(s) et atelier(s), ' + ch.participantsStages + ' participant(s)', ch.accompagnements + ' accompagnement(s) individuel(s)', ag.length ? 'Âges : ' + ag.join(' · ') : '', ch.communes.length ? 'Communes : ' + ch.communes.slice(0, 8).map(function (c) { return c.nom + ' (' + c.n + ')'; }).join(', ') : '', 'Recettes : ' + euros(ch.recettes) + ' · Dépenses : ' + euros(ch.depenses) + ' · Résultat : ' + euros(ch.resultat)].filter(Boolean)},
      {t: 'Le projet' + (P.titre ? ' : ' + P.titre : ''), l: [P.objectif ? 'Objectif : ' + P.objectif : '', P.public ? 'Public : ' + P.public : '', P.lieux ? 'Lieux : ' + P.lieux : '', P.calendrier ? 'Calendrier : ' + P.calendrier : '', P.indicateurs ? 'Comment on mesurera les résultats : ' + P.indicateurs : ''].filter(Boolean)},
      {t: 'Budget prévisionnel', l: [], tableau: {depenses: s.budget.depenses, recettes: s.budget.recettes.concat([{libelle: 'Subvention demandée — ' + s.nom, montant: bu.demande}]), totalDepenses: bu.depenses, totalRecettes: bu.totalRecettes}}
    ];
    var lettre = 'Madame, Monsieur,\n\nL’association « ' + (a.nom || 'Un chemin vers Soi') + ' » sollicite une subvention de ' + euros(bu.demande) + (P.titre ? ' pour son projet « ' + P.titre + ' »' : ' pour la saison ' + s.saison.replace('-', '–')) + '.\n\nAu cours de la saison ' + ch.saison.replace('-', '–') + ', ' + ch.adherents + ' personnes ont pratiqué avec nous, pour ' + ch.seances + ' séances. ' + (P.objectif ? P.objectif + '\n\n' : '\n') + 'Vous trouverez ci-joint la présentation de l’association, le projet et son budget prévisionnel.\n\nJe reste à votre disposition pour tout renseignement et vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.\n\n' + (a.responsable || '');
    return {titre: 'Demande de subvention — ' + s.nom, sections: sections, lettre: lettre, budget: bu, chiffres: ch, alertes: [bu.equilibre ? '' : 'Le budget n’est pas équilibré : les recettes (' + euros(bu.totalRecettes) + ') doivent égaler les dépenses (' + euros(bu.depenses) + ').', !s.budget.depenses.length ? 'Ajoutez les dépenses prévues.' : '', !P.objectif ? 'Décrivez l’objectif du projet.' : '', !a.siret ? 'Le SIRET de l’association est souvent demandé (Réglages › Association).' : ''].filter(Boolean)};
  };
  C.saisonPrecedente = function (s) { var m = /^(\d{4})-(\d{4})$/.exec(s || ''); return m ? (+m[1] - 1) + '-' + (+m[2] - 1) : s; };

  /* =================================================================== 2. Lettre d'information */
  C.nouvelleLettreInfo = function (d, x, auj) {
    if (!Array.isArray(d.lettresInfo)) d.lettresInfo = [];
    x = x || {}; var mois = /^\d{4}-\d{2}$/.test(x.mois || '') ? x.mois : String(auj || C.dateISO(new Date())).slice(0, 7);
    if (d.lettresInfo.some(function (l) { return l.mois === mois; })) throw new Error('La lettre de ce mois existe déjà');
    var l = {id: C.id('li'), mois: mois, titre: txt(x.titre, 120), mot: long(x.mot, 3000), ficheId: txt(x.ficheId, 60), videoId: txt(x.videoId, 60), stages: x.stages !== false, vacances: x.vacances !== false, envois: []};
    d.lettresInfo.push(l); d.lettresInfo.sort(function (a, b) { return a.mois < b.mois ? 1 : -1; });
    return l;
  };
  C.modifierLettreInfo = function (d, id, x) {
    var l = parId(d.lettresInfo || [], id); if (!l) throw new Error('Lettre introuvable');
    ['titre'].forEach(function (k) { if (x[k] !== undefined) l[k] = txt(x[k], 120); });
    if (x.mot !== undefined) l.mot = long(x.mot, 3000);
    ['ficheId', 'videoId'].forEach(function (k) { if (x[k] !== undefined) l[k] = txt(x[k], 60); });
    ['stages', 'vacances'].forEach(function (k) { if (x[k] !== undefined) l[k] = !!x[k]; });
    return l;
  };
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  C.nomMois = function (m) { var p = String(m).split('-'); return MOIS[+p[1] - 1] + ' ' + p[0]; };
  /* Contenu : stages des 2 mois qui viennent, vacances du mois, fiche du mois, vidéo du mois (si diffusable) */
  C.contenuLettreInfo = function (d, l) {
    var debut = l.mois + '-01', fin = C.ajouterJours(C.ajouterJours(debut, 62), 0), finMois = C.ajouterJours(l.mois.slice(0, 4) + '-' + ('0' + ((+l.mois.slice(5) % 12) + 1)).slice(-2) + '-01', +l.mois.slice(5) === 12 ? 365 : 0);
    if (+l.mois.slice(5) === 12) finMois = (+l.mois.slice(0, 4) + 1) + '-01-01';
    finMois = C.ajouterJours(finMois, -1);
    var a = d.asso || {}, blocs = [], alertes = [];
    if (l.mot) blocs.push({t: 'Le mot de ' + ((String(a.responsable || '').split(' ')[0]) || 'l’association'), l: [l.mot]});
    if (l.stages) {
      var st = (d.stages || []).filter(function (s) { return s.debut >= debut && s.debut <= fin && !s.annule; }).sort(function (x, y) { return x.debut < y.debut ? -1 : 1; });
      if (st.length) blocs.push({t: 'Stages et ateliers à venir', l: st.map(function (s) { var b = C.budgetStage(d, s); return '• ' + s.titre + ' — ' + dfr(s.debut) + (s.fin && s.fin !== s.debut ? ' au ' + dfr(s.fin) : '') + (s.lieu ? ', ' + s.lieu : '') + (s.prix ? ' — ' + euros(s.prix) : '') + (b.placesRestantes === 0 ? ' (complet, liste d’attente)' : b.placesRestantes != null && b.placesRestantes <= 3 ? ' (plus que ' + b.placesRestantes + ' place' + (b.placesRestantes > 1 ? 's' : '') + ')' : ''); })});
    }
    if (l.vacances) {
      var va = (d.vacances || []).filter(function (v) { return v.debut <= finMois && v.fin > debut; });
      if (va.length) blocs.push({t: 'Pas de cours pendant les vacances', l: va.map(function (v) { return '• ' + (v.nom || 'Vacances') + ' : du ' + dfr(v.debut) + ' au ' + dfr(C.ajouterJours(v.fin, -1)); })});
    }
    if (l.ficheId) { var f = parId(d.fiches || [], l.ficheId); if (f) blocs.push({t: 'La fiche du mois : ' + f.titre, l: [f.objectif || (f.blocs && f.blocs[0] && f.blocs[0].texte) || 'À pratiquer à la maison, à votre rythme.', 'La fiche est jointe à ce message.'], ficheId: f.id}); else alertes.push('La fiche choisie n’existe plus.'); }
    if (l.videoId) {
      var v = parId(d.videos || [], l.videoId);
      if (!v) alertes.push('La vidéo choisie n’existe plus.');
      else if (!C.droitsVideo(d, v).ok) alertes.push(C.droitsVideo(d, v).message);
      else if (!C.lienVideo(v)) alertes.push('La vidéo du mois n’a pas encore de lien (Drive, site ou YouTube).');
      else blocs.push({t: 'La vidéo du mois : ' + v.titre, l: [C.lienVideo(v)]});
    }
    if (!blocs.length) alertes.push('La lettre est vide : écrivez un mot, ou choisissez une fiche ou une vidéo.');
    var titre = l.titre || 'Les nouvelles de ' + C.nomMois(l.mois);
    var texte = ['Bonjour {prénom},', '', titre + '.', ''].concat(blocs.reduce(function (t, b) { return t.concat([b.t.toUpperCase()]).concat(b.l).concat(['']); }, [])).concat(['Belle pratique,', (String(a.responsable || '').split(' ')[0]) || a.nom || '', '', 'Pour ne plus recevoir cette lettre, répondez simplement « stop ».']).join('\n');
    return {sujet: (a.nom || 'Un chemin vers Soi') + ' — ' + titre, texte: texte, blocs: blocs, alertes: alertes, ficheId: blocs.filter(function (b) { return b.ficheId; }).map(function (b) { return b.ficheId; })[0] || ''};
  };
  /* Destinataires : adhérents actuels avec un mail, sauf ceux qui ont demandé à ne plus la recevoir */
  C.destinatairesLettre = function (d) { return d.adherents.filter(function (a) { return a.statut !== 'ancien' && a.mail && !a.pasDeLettre; }).map(function (a) { return a.id; }); };
  C.noterEnvoiLettre = function (d, id, ids, auj) {
    var l = parId(d.lettresInfo || [], id); if (!l) throw new Error('Lettre introuvable');
    ids = (ids || []).filter(function (x, i, t) { return parId(d.adherents, x) && t.indexOf(x) === i; }); if (!ids.length) throw new Error('Aucun destinataire');
    l.envois.push({date: auj || C.dateISO(new Date()), n: ids.length}); return l;
  };

  /* =================================================================== 3. Parrainage */
  C.REGLAGES_DEFAUT.parrainage = {seances: 1};
  C.BORNES_REGLAGES['parrainage.seances'] = [1, 5, 1];
  C.ajouterParrainage = function (d, parrainId, filleulId, auj) {
    if (!Array.isArray(d.parrainages)) d.parrainages = [];
    var p = parId(d.adherents, parrainId), f = parId(d.adherents, filleulId);
    if (!p || !f) throw new Error('Adhérent introuvable');
    if (parrainId === filleulId) throw new Error('On ne se parraine pas soi-même');
    if (d.parrainages.some(function (x) { return x.filleulId === filleulId; })) throw new Error(C.nomComplet(f) + ' a déjà un parrain ou une marraine');
    var x = {id: C.id('pr'), parrainId: parrainId, filleulId: filleulId, date: auj || C.dateISO(new Date()), statut: 'attente', offert: '', carteId: ''};
    d.parrainages.push(x); return x;
  };
  /* Acquis dès que le filleul a payé une adhésion ou une carte (à partir de la date du parrainage) */
  C.etatParrainage = function (d, x) {
    if (x.statut === 'offert') return 'offert';
    var paye = (d.paiements || []).some(function (p) { return p.adherentId === x.filleulId && (p.objet === 'adhesion' || p.objet === 'carte') && p.date >= x.date; }) ||
      (d.cartes || []).some(function (c) { return c.adherentId === x.filleulId && c.date >= x.date && !c.offerte; });
    return paye ? 'acquis' : 'attente';
  };
  C.offrirParrainage = function (d, id, auj) {
    var x = parId(d.parrainages || [], id); if (!x) throw new Error('Parrainage introuvable');
    var e = C.etatParrainage(d, x);
    if (e === 'offert') throw new Error('Séance déjà offerte');
    if (e !== 'acquis') throw new Error('Le filleul ne s’est pas encore inscrit');
    var n = C.reglages(d).parrainage.seances, f = parId(d.adherents, x.filleulId);
    var carte = {id: C.id('k'), adherentId: x.parrainId, type: 'unite', nb: n, prix: 0, date: auj || C.dateISO(new Date()), paiementId: 'offert', offerte: true, note: 'Parrainage de ' + (f ? C.nomComplet(f) : '')};
    d.cartes.push(carte);
    x.statut = 'offert'; x.offert = carte.date; x.carteId = carte.id;
    return carte;
  };
  C.parrainagesAdherent = function (d, id) {
    return {filleuls: (d.parrainages || []).filter(function (x) { return x.parrainId === id; }), parrain: (d.parrainages || []).filter(function (x) { return x.filleulId === id; })[0] || null};
  };
  C.bilanParrainages = function (d) {
    var l = d.parrainages || [], e = l.map(function (x) { return C.etatParrainage(d, x); });
    return {total: l.length, attente: e.filter(function (x) { return x === 'attente'; }).length, acquis: e.filter(function (x) { return x === 'acquis'; }).length, offerts: e.filter(function (x) { return x === 'offert'; }).length};
  };
  C.retirerDesParrainages = function (d, id) { var n = (d.parrainages || []).length; d.parrainages = (d.parrainages || []).filter(function (x) { return x.parrainId !== id && x.filleulId !== id; }); return n - d.parrainages.length; };

  /* =================================================================== 4. ANCV et Pass'Sport */
  C.MODES.ancv = 'Chèques-Vacances (ANCV)';
  C.MODES.coupon = 'Coupons Sport (ANCV)';
  C.MODES.passsport = 'Pass’Sport';
  C.MODES_REMBOURSES = {ancv: 'ANCV', coupon: 'ANCV', passsport: 'Pass’Sport (Le Compte Asso)'};
  C.REGLAGES_DEFAUT.ancv = {commission: 0, delaiJours: 30};
  C.REGLAGES_DEFAUT.passsport = {montant: 50, dateLimite: '12-31'};
  C.BORNES_REGLAGES['ancv.commission'] = [0, 10, 0.1];
  C.BORNES_REGLAGES['ancv.delaiJours'] = [7, 365, 1];
  C.BORNES_REGLAGES['passsport.montant'] = [1, 500, 1];
  var payBase = C.ajouterPaiement;
  if (payBase && !payBase.__v125) {
    C.ajouterPaiement = function (d, p) {
      if (p && p.mode === 'passsport') {
        var code = txt(p.code || p.ref, 40).toUpperCase();
        if (code && !/^[A-Z0-9-]{4,40}$/.test(code)) throw new Error('Code Pass’Sport incorrect (lettres et chiffres)');
      }
      if (p && (p.mode === 'ancv' || p.mode === 'coupon') && p.nbCheques != null && p.nbCheques !== '' && !(+p.nbCheques >= 1 && +p.nbCheques <= 200 && Math.round(+p.nbCheques) === +p.nbCheques)) throw new Error('Nombre de chèques impossible');
      var x = payBase.apply(this, arguments);
      if (p && p.mode === 'passsport' && (p.code || p.ref)) x.code = txt(p.code || p.ref, 40).toUpperCase();
      if (p && (p.mode === 'ancv' || p.mode === 'coupon') && p.nbCheques) x.nbCheques = +p.nbCheques;
      return x;
    };
    C.ajouterPaiement.__v125 = true;
  }
  function famille(mode) { return mode === 'coupon' ? 'ancv' : mode; }
  /* Paiements en attente d'une demande de remboursement */
  C.aRembourser = function (d, type) {
    var deja = {}; (d.remboursements || []).forEach(function (r) { (r.paiementIds || []).forEach(function (id) { deja[id] = 1; }); });
    return (d.paiements || []).filter(function (p) { return C.MODES_REMBOURSES[p.mode] && famille(p.mode) === type && !deja[p.id]; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  };
  C.creerRemboursement = function (d, type, ids, auj) {
    if (type !== 'ancv' && type !== 'passsport') throw new Error('Type inconnu');
    if (!Array.isArray(d.remboursements)) d.remboursements = [];
    var dispo = C.aRembourser(d, type), l = dispo.filter(function (p) { return (ids || []).indexOf(p.id) >= 0; });
    if (!l.length) throw new Error('Aucun paiement à faire rembourser');
    var brut = arrondi(l.reduce(function (t, p) { return t + p.montant; }, 0)), com = type === 'ancv' ? arrondi(brut * C.reglages(d).ancv.commission / 100) : 0;
    var r = {id: C.id('rb'), type: type, date: auj || C.dateISO(new Date()), paiementIds: l.map(function (p) { return p.id; }), montant: brut, commission: com, attendu: arrondi(brut - com), statut: 'envoye', recu: '', montantRecu: null};
    d.remboursements.push(r); return r;
  };
  C.noterRemboursement = function (d, id, date, montant) {
    var r = parId(d.remboursements || [], id); if (!r) throw new Error('Remboursement introuvable');
    if (!dateOK(date)) throw new Error('Date impossible : ' + date);
    if (date < r.date) throw new Error('Le remboursement ne peut pas arriver avant la demande');
    var m = montant === '' || montant == null ? r.attendu : C.montant(montant);
    if (m == null || m < 0 || m > r.montant * 1.01 + 0.01) throw new Error('Montant reçu impossible');
    r.statut = 'rembourse'; r.recu = date; r.montantRecu = m; r.ecart = arrondi(m - r.attendu); return r;
  };
  C.bilanRemboursements = function (d) {
    var o = {};
    ['ancv', 'passsport'].forEach(function (t) {
      var a = C.aRembourser(d, t), env = (d.remboursements || []).filter(function (r) { return r.type === t && r.statut === 'envoye'; });
      o[t] = {aDemander: a.length, montantADemander: arrondi(a.reduce(function (s, p) { return s + p.montant; }, 0)), enAttente: env.length, montantEnAttente: arrondi(env.reduce(function (s, r) { return s + r.attendu; }, 0))};
    });
    return o;
  };
  /* Échéances : Pass'Sport à demander avant la date limite, chèques ANCV gardés trop longtemps */
  var echBase = C.echeances;
  if (echBase && !echBase.__v125) {
    C.echeances = function (d, auj) {
      var out = echBase.apply(this, arguments); auj = auj || C.dateISO(new Date());
      var r = C.reglages(d), et = d.echeancesEtat && typeof d.echeancesEtat === 'object' ? d.echeancesEtat : {};
      var ps = C.aRembourser(d, 'passsport');
      if (ps.length) {
        var an = ps[0].date.slice(0, 4), lim = an + '-' + r.passsport.dateLimite; if (!dateOK(lim) || lim < ps[0].date) lim = an + '-12-31';
        var j = C.ecartJours(auj, lim), cle = 'passsport-' + lim, e = et[cle] || {};
        out.push({cle: cle, type: 'passsport', date: lim, jours: j, titre: 'Pass’Sport : demander le remboursement', detail: ps.length + ' code(s), ' + euros(ps.reduce(function (s, p) { return s + p.montant; }, 0)) + ' — sur Le Compte Asso avant le ' + dfr(lim), niveau: j < 0 ? 'bad' : j <= 15 ? 'warn' : 'ok', vu: !!e.vu, reporte: e.reporte && e.reporte > auj ? e.reporte : '', alerte: j <= 15 && !e.vu});
      }
      var an2 = C.aRembourser(d, 'ancv');
      if (an2.length) {
        var lim2 = C.ajouterJours(an2[0].date, r.ancv.delaiJours), j2 = C.ecartJours(auj, lim2), cle2 = 'ancv-' + an2[0].id, e2 = et[cle2] || {};
        out.push({cle: cle2, type: 'ancv', date: lim2, jours: j2, titre: 'Chèques-Vacances / Coupons Sport à envoyer à l’ANCV', detail: an2.length + ' paiement(s), ' + euros(an2.reduce(function (s, p) { return s + p.montant; }, 0)), niveau: j2 < 0 ? 'warn' : 'ok', vu: !!e2.vu, reporte: e2.reporte && e2.reporte > auj ? e2.reporte : '', alerte: j2 <= 0 && !e2.vu});
      }
      (d.subventions || []).forEach(function (s) {
        if (s.statut !== 'envoye' || !s.envoye) return;
        var l3 = C.ajouterJours(s.envoye, 60), j3 = C.ecartJours(auj, l3), cle3 = 'subv-' + s.id, e3 = et[cle3] || {};
        out.push({cle: cle3, type: 'subvention', date: l3, jours: j3, titre: 'Subvention sans réponse : ' + s.nom, detail: 'Envoyée le ' + dfr(s.envoye) + ' : relancer si pas de nouvelles', niveau: j3 < 0 ? 'warn' : 'ok', vu: !!e3.vu, reporte: e3.reporte && e3.reporte > auj ? e3.reporte : '', alerte: j3 <= 0 && !e3.vu});
      });
      return out;
    };
    C.echeances.__v125 = true;
    if (C.familleEcheance) { var famB = C.familleEcheance; C.familleEcheance = function (t) { return t === 'passsport' || t === 'ancv' || t === 'subvention' ? 'association' : famB(t); }; }
  }

  /* =================================================================== 5. Plein air */
  C.REGLAGES_DEFAUT.meteo = {pluie: 60, vent: 40, froid: 8, chaud: 32, jours: 7};
  C.BORNES_REGLAGES['meteo.pluie'] = [10, 100, 5];
  C.BORNES_REGLAGES['meteo.vent'] = [10, 120, 5];
  C.BORNES_REGLAGES['meteo.froid'] = [-10, 25, 1];
  C.BORNES_REGLAGES['meteo.chaud'] = [20, 45, 1];
  C.BORNES_REGLAGES['meteo.jours'] = [1, 14, 1];
  C.positionValide = function (lat, lon) { lat = +lat; lon = +lon; return isFinite(lat) && isFinite(lon) && lat >= 41 && lat <= 51.5 && lon >= -5.5 && lon <= 10; };
  C.reglerPleinAir = function (d, lieuId, x) {
    var l = parId(d.lieux, lieuId); if (!l) throw new Error('Lieu introuvable');
    x = x || {};
    if (x.lat !== undefined || x.lon !== undefined) { if (!C.positionValide(x.lat, x.lon)) throw new Error('Position hors de France'); l.lat = Math.round(+x.lat * 10000) / 10000; l.lon = Math.round(+x.lon * 10000) / 10000; l.commune = txt(x.commune, 80); }
    if (x.repliId !== undefined) { if (x.repliId && (x.repliId === lieuId || !parId(d.lieux, x.repliId))) throw new Error('Lieu de repli impossible'); l.repliId = x.repliId || ''; }
    if (x.pleinAir !== undefined) l.pleinAir = !!x.pleinAir;
    return l;
  };
  /* Prévision d'une séance : pire pluie et vent, plus froid et plus chaud sur les heures du cours.
     meteo = {heures: ['AAAA-MM-JJTHH:00'], pluie: [%], vent: [km/h], temp: [°C]} (Open-Meteo, heure de Paris) */
  C.previsionSeance = function (meteo, date, debut, duree) {
    if (!meteo || !Array.isArray(meteo.heures)) return null;
    var h0 = Math.floor(debut / 60), h1 = Math.max(h0, Math.ceil((debut + duree) / 60) - 1), r = null;
    meteo.heures.forEach(function (h, i) {
      if (h.slice(0, 10) !== date) return; var hh = +h.slice(11, 13); if (hh < h0 || hh > h1) return;
      var p = +meteo.pluie[i], v = +meteo.vent[i], t = +meteo.temp[i]; if (![p, v, t].every(isFinite)) return;
      if (!r) r = {pluie: p, vent: v, tmin: t, tmax: t, heures: 0};
      r.pluie = Math.max(r.pluie, p); r.vent = Math.max(r.vent, v); r.tmin = Math.min(r.tmin, t); r.tmax = Math.max(r.tmax, t); r.heures++;
    });
    return r;
  };
  C.avisMeteo = function (prev, s) {
    if (!prev) return {niveau: 'inconnu', raisons: ['Pas de prévision pour cette heure']};
    var r = [];
    if (prev.pluie >= s.pluie) r.push('pluie probable (' + prev.pluie + ' %)');
    if (prev.vent >= s.vent) r.push('vent fort (' + Math.round(prev.vent) + ' km/h)');
    if (prev.tmin <= s.froid) r.push('froid (' + Math.round(prev.tmin) + ' °C)');
    if (prev.tmax >= s.chaud) r.push('chaleur (' + Math.round(prev.tmax) + ' °C)');
    var risque = !r.length && (prev.pluie >= s.pluie - 20 || prev.vent >= s.vent - 10);
    return {niveau: r.length ? 'deplacer' : risque ? 'surveiller' : 'ok', raisons: r.length ? r : risque ? ['à surveiller (pluie ' + prev.pluie + ' %, vent ' + Math.round(prev.vent) + ' km/h)'] : ['beau temps pour pratiquer dehors']};
  };
  /* Séances des prochains jours dans un lieu en plein air (séances déjà créées ou à venir) */
  C.seancesPleinAir = function (d, du, au) {
    var dehors = {}; (d.lieux || []).forEach(function (l) { if (l.pleinAir) dehors[l.id] = l; });
    if (!Object.keys(dehors).length) return [];
    return C.evenements(d, du, au).filter(function (e) { if (e.type !== 'cours' || e.annule) return false; var c = parId(d.cours, e.ref.id); var s = e.ref.seanceId && parId(d.seances, e.ref.seanceId); var lid = s && s.lieuId ? s.lieuId : c && c.lieuId; return !!dehors[lid]; })
      .map(function (e) { var c = parId(d.cours, e.ref.id), s = e.ref.seanceId && parId(d.seances, e.ref.seanceId); return {cle: e.cle, coursId: c.id, date: e.date, debut: e.debut, duree: e.fin - e.debut, titre: e.titre, lieu: dehors[c.lieuId], seanceId: s ? s.id : '', deplace: !!(s && s.lieuId && s.lieuId !== c.lieuId), personnes: e.personnes || []}; });
  };
  /* Déplacer en salle : la séance garde ses inscrits, seul le lieu change (et une note) */
  C.deplacerEnSalle = function (d, coursId, date, lieuId) {
    var c = parId(d.cours, coursId), l = parId(d.lieux, lieuId); if (!c || !l) throw new Error('Cours ou lieu introuvable');
    var s = C.seanceDu(d, coursId, date);
    if (!s) { s = {id: C.id('s'), coursId: coursId, date: date, annulee: false, motif: '', presents: [], essais: [], note: '', reserves: [], attente: [], desistements: []}; d.seances.push(s); }
    s.lieuId = lieuId; s.note = txt(('Déplacé en salle (' + l.nom + ') à cause de la météo. ' + (s.note || '').replace(/^Déplacé en salle \([^)]*\) à cause de la météo\. ?/, '')), 500);
    return s;
  };
  /* Une séance déplacée dans une autre salle montre ce lieu (calendrier, agenda) */
  var evBase = C.evenements;
  if (evBase && !evBase.__v125) {
    C.evenements = function (d) {
      var out = evBase.apply(this, arguments);
      out.forEach(function (e) { if (e.type !== 'cours' || !e.ref || !e.ref.seanceId) return; var s = parId(d.seances, e.ref.seanceId), l = s && s.lieuId && parId(d.lieux, s.lieuId); if (l) { e.lieu = l.nom; e.lieuCle = 'l:' + l.id; } });
      return out;
    };
    C.evenements.__v125 = true;
  }
  C.messageMeteo = function (d, x, lieuRepli, raisons) {
    var a = d.asso || {}, l = lieuRepli;
    return {sujet: 'Cours du ' + dfr(x.date) + ' : en salle', texte: ['Bonjour {prénom},', '', 'Le cours « ' + x.titre + ' » du ' + C.dateFR(x.date) + ' à ' + C.mh(x.debut).replace(':', ' h ') + ' aura lieu ' + (l ? 'en salle : ' + l.nom + (l.adresse ? ', ' + l.adresse : '') : 'en salle') + ', à la même heure' + (raisons && raisons.length ? ' (' + raisons.join(', ') + ' annoncés)' : '') + '.', '', 'À bientôt,', (String(a.responsable || '').split(' ')[0]) || a.nom || ''].join('\n')};
  };

  /* =================================================================== 6. Musique */
  C.SERVICES_MUSIQUE = {spotify: 'Spotify', deezer: 'Deezer', youtube: 'YouTube', apple: 'Apple Music', soundcloud: 'SoundCloud', autre: 'Lien'};
  C.lienMusiqueValide = function (lien) {
    var t = String(lien == null ? '' : lien).trim(); if (!t) return {ok: false, message: 'Collez le lien de la musique'};
    var m = /^https:\/\/([a-z0-9.-]+)(\/[^\s]*)?$/i.exec(t); if (!m || t.length > 500) return {ok: false, message: 'Le lien doit commencer par https://'};
    var h = m[1].toLowerCase();
    return {ok: true, lien: t, service: /(^|\.)spotify\.(com|link)$/.test(h) ? 'spotify' : /(^|\.)deezer\.(com|page\.link)$|(^|\.)link\.deezer\.com$/.test(h) ? 'deezer' : /(^|\.)(youtube\.com|youtu\.be)$/.test(h) ? 'youtube' : /(^|\.)music\.apple\.com$/.test(h) ? 'apple' : /(^|\.)soundcloud\.com$/.test(h) ? 'soundcloud' : 'autre'};
  };
  /* La musique d'une séance : la sienne, sinon celle de sa séance type, sinon celle du cours */
  C.musiqueSeance = function (d, s) {
    var c = s && parId(d.cours, s.coursId), t = s && s.seanceType && parId(d.seancesTypes || [], s.seanceType);
    var l = [[s && s.musique, 'séance'], [t && t.musique, 'séance type « ' + (t && t.titre) + ' »'], [c && c.musique, 'cours']];
    for (var i = 0; i < l.length; i++) { var v = l[i][0] && C.lienMusiqueValide(l[i][0]); if (v && v.ok) return {lien: v.lien, service: v.service, source: l[i][1]}; }
    return null;
  };
  C.reglerMusique = function (d, ou, id, lien) {
    var o = ou === 'seance' ? parId(d.seances, id) : ou === 'cours' ? parId(d.cours, id) : ou === 'type' ? parId(d.seancesTypes || [], id) : null;
    if (!o) throw new Error('Introuvable');
    if (!lien) { delete o.musique; return o; }
    var v = C.lienMusiqueValide(lien); if (!v.ok) throw new Error(v.message);
    o.musique = v.lien; return o;
  };

  /* =================================================================== Excel, guides, migration */
  if (C.TABLEAUX_EXCEL) { C.TABLEAUX_EXCEL.subventions = 'Subventions'; C.TABLEAUX_EXCEL.remboursements = 'Remboursements ANCV et Pass’Sport'; C.TABLEAUX_EXCEL.parrainages = 'Parrainages'; }
  var excelBase = C.tableauExcel;
  if (excelBase && !excelBase.__v125) {
    C.tableauExcel = function (d, type) {
      if (type === 'subventions') return {fichier: 'Subventions', feuilles: [{nom: 'Subventions', lignes: [['Financeur', 'Nom', 'Saison', 'Projet', 'Dépenses prévues', 'Demandé', 'Statut', 'Envoyé le', 'Réponse le', 'Accordé']].concat((d.subventions || []).map(function (s) { var b = C.budgetSubvention(s); return [C.FINANCEURS[s.financeur], s.nom, s.saison, s.projet.titre, b.depenses, b.demande, C.STATUTS_SUBVENTION[s.statut], s.envoye, s.reponse, s.accorde == null ? '' : s.accorde]; }))}]};
      if (type === 'remboursements') return {fichier: 'Remboursements', feuilles: [{nom: 'Remboursements', lignes: [['Type', 'Demandé le', 'Paiements', 'Montant', 'Commission', 'Attendu', 'Reçu le', 'Reçu']].concat((d.remboursements || []).map(function (r) { return [r.type === 'ancv' ? 'ANCV' : 'Pass’Sport', r.date, r.paiementIds.length, r.montant, r.commission, r.attendu, r.recu, r.montantRecu == null ? '' : r.montantRecu]; }))}]};
      if (type === 'parrainages') return {fichier: 'Parrainages', feuilles: [{nom: 'Parrainages', lignes: [['Parrain ou marraine', 'Filleul', 'Depuis le', 'État', 'Séance offerte le']].concat((d.parrainages || []).map(function (x) { var p = parId(d.adherents, x.parrainId), f = parId(d.adherents, x.filleulId); return [p ? C.nomComplet(p) : '—', f ? C.nomComplet(f) : '—', x.date, {attente: 'En attente', acquis: 'À offrir', offert: 'Offerte'}[C.etatParrainage(d, x)], x.offert]; }))}]};
      return excelBase.apply(this, arguments);
    };
    C.tableauExcel.__v125 = true;
  }
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'subvention'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'subvention', q: 'Comment demander une subvention ?', mots: 'subvention mairie departement region aide financement dossier budget previsionnel cerfa', etapes: ['Association et comptabilité › Subventions › « Nouveau dossier ».', 'Choisissez le financeur, décrivez le projet, remplissez le budget prévisionnel (le montant à demander est proposé).', '« Dossier PDF » : présentation de l’association, chiffres de la saison, projet, budget, lettre.', 'Notez la date d’envoi : une relance est proposée au bout de 60 jours.'], aller: {vue: 'association', sous: 'subventions'}},
    {id: 'lettre-info', q: 'Comment envoyer la lettre d’information du mois ?', mots: 'lettre information newsletter mensuelle nouvelles mois mail adherents', etapes: ['Communication › Lettre du mois › « Nouvelle lettre ».', 'Écrivez un mot, choisissez la fiche et la vidéo du mois ; les stages et vacances s’ajoutent seuls.', '« Envoyer » prépare le mail dans Contacter (fiche en pièce jointe).'], aller: {vue: 'communication', sous: 'lettreinfo'}},
    {id: 'parrainage', q: 'Comment fonctionne le parrainage ?', mots: 'parrainage parrain marraine filleul seance offerte ami recommandation', etapes: ['Dans la fiche du nouvel adhérent, partie « Parrainage » : choisissez qui l’a fait venir.', 'Dès qu’il paie son adhésion ou sa carte, « Offrir la séance » ajoute la séance à la carte du parrain.'], aller: {vue: 'adherents'}},
    {id: 'ancv', q: 'Comment encaisser des Chèques-Vacances ou le Pass’Sport ?', mots: 'ancv cheques vacances coupon sport pass sport remboursement compte asso', etapes: ['Encaissez avec le moyen « Chèques-Vacances », « Coupons Sport » ou « Pass’Sport » (avec son code).', 'Cartes et paiements › Remboursements : cochez les paiements, « Créer la demande ».', 'Quand l’argent arrive, notez-le : l’écart éventuel est calculé.'], aller: {vue: 'paiements', sous: 'remboursements'}},
    {id: 'meteo', q: 'Que faire s’il pleut pour un cours en plein air ?', mots: 'meteo pluie vent plein air dehors exterieur salle deplacer annuler', etapes: ['Pour un lieu en plein air, choisissez sa commune et son lieu de repli (bandeau « Plein air » de l’accueil › Réglages).', 'L’accueil montre la météo des cours des 7 prochains jours.', '« Prévenir : cours en salle » déplace la séance et prépare le message.'], aller: {vue: 'accueil'}},
    {id: 'musique', q: 'Comment mettre de la musique pour une séance ?', mots: 'musique playlist spotify deezer youtube son ambiance', etapes: ['Dans le cours, la séance type ou la séance : collez le lien de la liste de lecture.', 'Dans la séance : « 🎵 Ouvrir la musique ».'], aller: {vue: 'planning'}});
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v125) {
    C.migrer = function (dd) {
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object') {
        ['subventions', 'lettresInfo', 'parrainages', 'remboursements'].forEach(function (k) { if (!Array.isArray(x[k])) x[k] = []; x[k] = x[k].filter(function (o) { return o && typeof o === 'object' && o.id; }); });
        x.subventions = x.subventions.map(function (s) { try { var n = nettoyerSubvention(s); n.id = s.id; n.cree = s.cree || ''; return n; } catch (e) { return null; } }).filter(Boolean);
        x.parrainages = x.parrainages.filter(function (p) { return p.parrainId && p.filleulId && p.parrainId !== p.filleulId; });
        x.lettresInfo.forEach(function (l) { if (!Array.isArray(l.envois)) l.envois = []; });
        x.remboursements.forEach(function (r) { if (!Array.isArray(r.paiementIds)) r.paiementIds = []; });
      }
      return r;
    };
    C.migrer.__v125 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
