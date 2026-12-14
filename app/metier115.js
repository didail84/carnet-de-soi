/*
 * Un chemin vers Soi — 1.15.0 : suivi des envois et de leurs effets (sans interface, testé sous Node)
 *  1. chaque envoi devient une campagne (date, moyen, modèle, objet, destinataires) ;
 *  2. réponses pointées : favorable, défavorable, neutre (ou collées, ou repérées dans Gmail) ;
 *  3. effets mesurés tout seuls dans les N jours : venue au cours, réservation, inscription au stage, paiement, refus ;
 *  4. statistiques : par moyen, modèle, jour, heure, profil ; délai de réponse ; jamais / toujours ; saturation ;
 *  6. conseils ; 7. Excel ; 8. réponses aux mails repérées (en-têtes Gmail seulement).
 * On ne mesure jamais l'ouverture d'un mail ni la lecture d'un message (pas de mouchard).
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.MOYENS || !C.REGLAGES_DEFAUT.contact) return;
  var parId = C.parId;
  var pct = function (a, b) { return b ? Math.round(a / b * 100) : null; };
  var r1 = function (x) { return Math.round((+x || 0) * 10) / 10; };

  C.REGLAGES_DEFAUT.contact.delaiEffet = 21;
  C.REGLAGES_DEFAUT.contact.maxParMois = 8;
  C.BORNES_REGLAGES['contact.delaiEffet'] = [3, 60, 1];
  C.BORNES_REGLAGES['contact.maxParMois'] = [2, 60, 1];
  C.REPONSES = {favorable: '✅ Favorable', defavorable: '❌ Défavorable', neutre: '💬 A répondu'};
  C.EFFETS = {venu: 'Venu(e) au cours', reserve: 'A réservé', inscrit: 'Inscrit(e) au stage', paye: 'A payé', refus: 'Ne veut plus de messages'};

  /* ================== 1. Campagnes ================== */
  C.nouvelleCampagne = function (d, o, quand) {
    o = o || {};
    if (!C.MOYENS[o.moyen]) throw new Error('Moyen inconnu');
    var ids = (o.ids || []).filter(function (id, i, t) { return t.indexOf(id) === i && parId(d.adherents, id); });
    if (!ids.length) throw new Error('Aucun destinataire');
    d.campagnes = Array.isArray(d.campagnes) ? d.campagnes : [];
    var c = {id: C.id('cp'), date: quand || new Date().toISOString(), moyen: o.moyen, modele: String(o.modele || '').slice(0, 40), objet: String(o.objet || 'Message').slice(0, 120), apercu: String(o.texte || '').slice(0, 300),
      groupe: String(o.groupe || '').slice(0, 80), destinataires: ids, reponses: {}, sondageId: o.sondageId || '', cible: o.cible && o.cible.type === 'stage' && parId(d.stages, o.cible.id) ? {type: 'stage', id: o.cible.id} : null, threads: [], perso: !!o.perso};
    d.campagnes.unshift(c);
    if (d.campagnes.length > 1000) d.campagnes.length = 1000;
    return c;
  };
  C.ajouterACampagne = function (d, cid, ids) {
    var c = parId(d.campagnes || [], cid); if (!c) throw new Error('Envoi introuvable');
    (ids || []).forEach(function (id) { if (parId(d.adherents, id) && c.destinataires.indexOf(id) < 0) c.destinataires.push(id); });
    return c;
  };

  /* ================== 2. Réponses ================== */
  C.repondreCampagne = function (d, cid, adherentId, rep, quand, source) {
    var c = parId(d.campagnes || [], cid); if (!c) throw new Error('Envoi introuvable');
    if (c.destinataires.indexOf(adherentId) < 0) throw new Error('Cette personne n’a pas reçu ce message');
    if (rep === null || rep === undefined || rep === '') { delete c.reponses[adherentId]; return null; }
    if (!C.REPONSES[rep]) throw new Error('Réponse inconnue');
    var ancien = c.reponses[adherentId];
    c.reponses[adherentId] = {r: rep, date: ancien && ancien.date && source === 'gmail' ? ancien.date : (quand || new Date().toISOString()), source: source || 'pointage'};
    if (ancien && ancien.source === 'gmail' && source !== 'gmail') c.reponses[adherentId].date = ancien.date;   // le délai reste celui de la vraie réponse
    return c.reponses[adherentId];
  };
  /* Réponses d'un sondage relié : 1er choix favorable, 2e défavorable, les autres neutres */
  function reponsesDe(d, c) {
    var r = {}; Object.keys(c.reponses || {}).forEach(function (id) { r[id] = c.reponses[id]; });
    if (c.sondageId) { var s = parId(d.sondages || [], c.sondageId); if (s) Object.keys(s.reponses).forEach(function (id) { if (c.destinataires.indexOf(id) >= 0 && !r[id]) r[id] = {r: s.reponses[id] === 0 ? 'favorable' : s.reponses[id] === 1 ? 'defavorable' : 'neutre', date: '', source: 'sondage'}; }); }
    return r;
  }
  C.reponsesCampagne = reponsesDe;
  /* Réponses collées : « Claire : oui », « Marc - non merci », « Léa : à lundi ! » */
  C.lireReponsesCampagne = function (d, c, texte) {
    var out = {reconnues: [], inconnues: []};
    String(texte || '').split(/\r?\n/).forEach(function (l) {
      l = l.replace(/^\[[^\]]*\]\s*/, '').replace(/^\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4},?\s*\d{1,2}:\d{2}\s*-\s*/, '').trim(); if (!l) return;
      var m = /^(.+?)\s*:\s*(.+)$/.exec(l) || /^(.+?)\s+[-–]\s+(.+)$/.exec(l) || /^(\S+\s+\S+)\s+(.+)$/.exec(l);
      if (!m) { out.inconnues.push(l); return; }
      var p = C.rapprocherPersonne ? C.rapprocherPersonne(d, {nomComplet: m[1].trim()}) : {sur: false};
      if (!p.sur || c.destinataires.indexOf(p.adherentId) < 0) { out.inconnues.push(l); return; }
      var t = C.normaliserNom(m[2]);
      var r = /^(non|no|pas (dispo|possible|cette fois)|impossible|desolee?|je ne (viens|peux|serai) pas|absente?|2)\b/.test(t) ? 'defavorable' : /^(oui|ok|d accord|daccord|super|parfait|avec plaisir|je viens|present|presente|ca marche|volontiers|1|bien sur)\b/.test(t) || /✅|👍/.test(m[2]) ? 'favorable' : /❌|👎/.test(m[2]) ? 'defavorable' : 'neutre';
      out.reconnues.push({adherentId: p.adherentId, r: r, ligne: l});
    });
    return out;
  };
  /* 8. Réponses repérées dans Gmail : {de, date} → « a répondu » (le favorable reste à cocher) */
  C.noterReponsesMail = function (d, cid, liste) {
    var c = parId(d.campagnes || [], cid); if (!c) return 0;
    var n = 0;
    (liste || []).forEach(function (x) {
      var mail = String(x.de || '').toLowerCase().trim();
      var id = c.destinataires.filter(function (z) { var a = parId(d.adherents, z); return a && String(a.mail || '').toLowerCase().trim() === mail; })[0];
      if (!id) return;
      var deja = c.reponses[id];
      if (deja && deja.source !== 'gmail') { if (!deja.dateMail) { deja.dateMail = x.date; } return; }
      if (deja) return;
      c.reponses[id] = {r: 'neutre', date: x.date || new Date().toISOString(), source: 'gmail'}; n++;
    });
    c.gmailVerifie = new Date().toISOString();
    return n;
  };

  /* ================== 3. Effets mesurés tout seuls ================== */
  C.effetsCampagne = function (d, c, auj) {
    var r = C.reglages(d).contact, jour = String(c.date).slice(0, 10), fin = C.ajouterJours(jour, +r.delaiEffet || 21);
    auj = auj || C.dateISO(new Date());
    var e = {};
    c.destinataires.forEach(function (id) {
      var x = {};
      if (d.seances.some(function (s) { return !s.annulee && s.date >= jour && s.date <= fin && s.date <= auj && ((s.presents || []).indexOf(id) >= 0 || (s.essais || []).indexOf(id) >= 0); })) x.venu = true;
      if (d.seances.some(function (s) { return !s.annulee && s.date >= jour && s.date <= fin && ((s.reserves || []).indexOf(id) >= 0 || (s.attente || []).indexOf(id) >= 0); })) x.reserve = true;
      var stages = c.cible ? [parId(d.stages, c.cible.id)].filter(Boolean) : d.stages;
      if (stages.some(function (st) { return (st.inscrits || []).some(function (i) { return i.adherentId === id && !i.annule && (i.date || '') >= jour && (i.date || '') <= fin; }); })) x.inscrit = true;
      if (d.paiements.some(function (p) { return p.adherentId === id && p.date >= jour && p.date <= fin; })) x.paye = true;
      var a = parId(d.adherents, id); if (a && a.contactRefus && (!a.contactRefusDate || (a.contactRefusDate >= jour && a.contactRefusDate <= fin))) x.refus = true;
      e[id] = x;
    });
    return e;
  };
  C.bilanCampagne = function (d, c, auj) {
    var rep = reponsesDe(d, c), eff = C.effetsCampagne(d, c, auj), n = c.destinataires.length, ids = Object.keys(rep).filter(function (id) { return c.destinataires.indexOf(id) >= 0; });
    var fav = ids.filter(function (id) { return rep[id].r === 'favorable'; }).length, def = ids.filter(function (id) { return rep[id].r === 'defavorable'; }).length;
    var compte = function (k) { return c.destinataires.filter(function (id) { return eff[id][k]; }).length; };
    var utile = c.destinataires.filter(function (id) { var x = eff[id]; return x.venu || x.reserve || x.inscrit || x.paye; }).length;
    var delais = ids.map(function (id) { return rep[id].date && rep[id].source !== 'sondage' ? (Date.parse(rep[id].dateMail || rep[id].date) - Date.parse(c.date)) / 3600000 : null; }).filter(function (h) { return h !== null && isFinite(h) && h >= 0; });
    return {envoyes: n, reponses: ids.length, favorables: fav, defavorables: def, neutres: ids.length - fav - def, sansReponse: c.destinataires.filter(function (id) { return !rep[id]; }),
      tauxReponse: pct(ids.length, n), tauxFavorable: pct(fav, ids.length), effets: {venu: compte('venu'), reserve: compte('reserve'), inscrit: compte('inscrit'), paye: compte('paye'), refus: compte('refus')}, utiles: utile, tauxEffet: pct(utile, n),
      delaiMoyenHeures: delais.length ? r1(delais.reduce(function (s, h) { return s + h; }, 0) / delais.length) : null, reponsesDetail: rep, effetsDetail: eff};
  };

  /* ================== 4. Statistiques des envois ================== */
  var JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  function heureLocale(iso) { var x = new Date(iso); return isNaN(x) ? null : x; }
  C.statsMessages = function (d, opts) {
    opts = opts || {};
    var auj = opts.auj || C.dateISO(new Date()), per = opts.du ? {du: opts.du, au: opts.au || auj} : C.bornesPeriode(opts.periode || 'saison', auj);
    var camps = (d.campagnes || []).filter(function (c) { var j = String(c.date).slice(0, 10); return j >= per.du && j <= per.au; });
    var lignes = [];   // une ligne par message reçu par une personne
    camps.forEach(function (c) {
      var b = C.bilanCampagne(d, c, auj), x = heureLocale(c.date);
      c.destinataires.forEach(function (id) {
        var rp = b.reponsesDetail[id], ef = b.effetsDetail[id] || {};
        lignes.push({c: c, id: id, moyen: c.moyen, modele: c.modele || 'libre', jour: x ? JOURS[x.getDay()] : '?', creneau: x ? C.creneau(('0' + x.getHours()).slice(-2) + ':' + ('0' + x.getMinutes()).slice(-2)) : null,
          repondu: !!rp, favorable: rp && rp.r === 'favorable', defavorable: rp && rp.r === 'defavorable', utile: !!(ef.venu || ef.reserve || ef.inscrit || ef.paye), refus: !!ef.refus,
          delai: rp && rp.date && rp.source !== 'sondage' ? (Date.parse(rp.dateMail || rp.date) - Date.parse(c.date)) / 3600000 : null});
      });
    });
    var agreger = function (cle, libelles, ordre) {
      var m = {};
      lignes.forEach(function (l) { var k = cle(l); if (k === null || k === undefined || k === '') k = '?'; (m[k] = m[k] || []).push(l); });
      var cles = ordre ? ordre.filter(function (k) { return m[k]; }).concat(Object.keys(m).filter(function (k) { return ordre.indexOf(k) < 0; })) : Object.keys(m).sort(function (a, b) { return m[b].length - m[a].length || (a < b ? -1 : 1); });
      return cles.map(function (k) {
        var l = m[k], rep = l.filter(function (x) { return x.repondu; }), del = l.map(function (x) { return x.delai; }).filter(function (h) { return h !== null && h >= 0; });
        var cps = {}; l.forEach(function (x) { cps[x.c.id] = 1; });
        return {cle: k, libelle: k === '?' ? 'Non renseigné' : (libelles && libelles[k]) || k, campagnes: Object.keys(cps).length, envois: l.length, reponses: rep.length, tauxReponse: pct(rep.length, l.length),
          tauxFavorable: pct(rep.filter(function (x) { return x.favorable; }).length, rep.length), tauxEffet: pct(l.filter(function (x) { return x.utile; }).length, l.length), refus: l.filter(function (x) { return x.refus; }).length,
          delaiMoyenHeures: del.length ? r1(del.reduce(function (s, h) { return s + h; }, 0) / del.length) : null};
      });
    };
    var adh = function (l) { return parId(d.adherents, l.id) || {}; };
    var libAge = {}; C.TRANCHES_AGE.forEach(function (x) { libAge[x[0]] = x[1]; });
    var libAnc = {}; C.TRANCHES_ANCIENNETE.forEach(function (x) { libAnc[x[0]] = x[1]; });
    var libCr = {}; C.CRENEAUX.forEach(function (x) { libCr[x[0]] = x[1]; });
    var libMod = {}; C.MODELES_CONTACT.forEach(function (m) { libMod[m.id] = m.titre; }); libMod.sondage = 'Sondage'; libMod.fiche = 'Message depuis la fiche';
    var res = {periode: per, campagnes: camps.length, envois: lignes.length, personnes: Object.keys(lignes.reduce(function (o, l) { o[l.id] = 1; return o; }, {})).length};
    var tout = agreger(function () { return 'tout'; })[0] || {tauxReponse: null, tauxFavorable: null, tauxEffet: null, delaiMoyenHeures: null, reponses: 0};
    res.global = {reponses: tout.reponses, tauxReponse: tout.tauxReponse, tauxFavorable: tout.tauxFavorable, tauxEffet: tout.tauxEffet, delaiMoyenHeures: tout.delaiMoyenHeures, refus: lignes.filter(function (l) { return l.refus; }).length};
    res.parMoyen = agreger(function (l) { return l.moyen; }, C.MOYENS, ['whatsapp', 'sms', 'mail', 'appel']);
    res.parModele = agreger(function (l) { return l.modele; }, libMod);
    res.parJour = agreger(function (l) { return l.jour; }, null, JOURS.slice(1).concat('Dimanche'));
    res.parCreneau = agreger(function (l) { return l.creneau; }, libCr, C.CRENEAUX.map(function (x) { return x[0]; }));
    res.parAge = agreger(function (l) { return C.trancheAge(C.ageAu(adh(l).naissance, auj)); }, libAge, C.TRANCHES_AGE.map(function (x) { return x[0]; }));
    res.parGenre = agreger(function (l) { return adh(l).genre || null; }, C.GENRES, ['femme', 'homme', 'autre']);
    res.parVille = agreger(function (l) { var v = String(adh(l).ville || '').trim(); return v || null; }).slice(0, 10);
    res.parAnciennete = agreger(function (l) { var a = adh(l); return a.cree ? (function (j) { for (var i = 0; i < C.TRANCHES_ANCIENNETE.length; i++) if (j >= C.TRANCHES_ANCIENNETE[i][2] && j <= C.TRANCHES_ANCIENNETE[i][3]) return C.TRANCHES_ANCIENNETE[i][0]; return null; })(C.ecartJours(a.cree, auj)) : null; }, libAnc, C.TRANCHES_ANCIENNETE.map(function (x) { return x[0]; }));
    /* Moyen qui marche le mieux pour chaque tranche d'âge */
    res.meilleurMoyenParAge = C.TRANCHES_AGE.map(function (t) {
      var l = lignes.filter(function (x) { return C.trancheAge(C.ageAu(adh(x).naissance, auj)) === t[0]; }), best = null;
      Object.keys(C.MOYENS).forEach(function (m) { var z = l.filter(function (x) { return x.moyen === m; }); if (z.length >= 3) { var tx = pct(z.filter(function (x) { return x.repondu || x.utile; }).length, z.length); if (!best || tx > best.taux) best = {moyen: m, taux: tx, envois: z.length}; } });
      return best ? {cle: t[0], libelle: t[1], moyen: best.moyen, taux: best.taux, envois: best.envois} : null;
    }).filter(Boolean);
    /* Personnes : jamais / toujours */
    var parPers = {}; lignes.forEach(function (l) { var p = parPers[l.id] = parPers[l.id] || {id: l.id, recus: 0, repondus: 0, utiles: 0, derniers: []}; p.recus++; if (l.repondu) p.repondus++; if (l.utile) p.utiles++; p.derniers.push({date: l.c.date, repondu: l.repondu, moyen: l.moyen}); });
    var pers = Object.keys(parPers).map(function (k) { var p = parPers[k], a = parId(d.adherents, k); p.nom = a ? C.nomComplet(a) : '—'; p.taux = pct(p.repondus, p.recus); p.derniers.sort(function (x, y) { return x.date < y.date ? 1 : -1; }); return p; });
    res.jamais = pers.filter(function (p) { return p.recus >= 3 && p.repondus === 0 && p.utiles === 0; }).sort(function (a, b) { return b.recus - a.recus; }).map(function (p) { return {id: p.id, nom: p.nom, recus: p.recus, moyens: p.derniers.map(function (x) { return x.moyen; }).filter(function (m, i, t) { return t.indexOf(m) === i; })}; });
    res.toujours = pers.filter(function (p) { return p.recus >= 3 && p.repondus === p.recus; }).sort(function (a, b) { return b.recus - a.recus; }).map(function (p) { return {id: p.id, nom: p.nom, recus: p.recus}; });
    /* Saturation : messages reçus par personne et par mois (journal de contact complet) */
    var max = +C.reglages(d).contact.maxParMois || 8, mois = {};
    (d.contacts || []).forEach(function (k) { var m = String(k.date).slice(0, 7); if (m < per.du.slice(0, 7) || m > per.au.slice(0, 7)) return; var cle = k.adherentId + '|' + m; mois[cle] = (mois[cle] || 0) + 1; });
    var sat = {}; Object.keys(mois).forEach(function (cle) { var p = cle.split('|'); if (!sat[p[0]] || mois[cle] > sat[p[0]].n) sat[p[0]] = {id: p[0], mois: p[1], n: mois[cle]}; });
    var satL = Object.keys(sat).map(function (k) { return sat[k]; });
    res.saturation = {seuil: max, moyenneParMois: satL.length ? r1(Object.keys(mois).reduce(function (s, k) { return s + mois[k]; }, 0) / Object.keys(mois).length) : 0,
      trop: satL.filter(function (x) { return x.n > max; }).sort(function (a, b) { return b.n - a.n; }).map(function (x) { var a = parId(d.adherents, x.id); return {id: x.id, nom: a ? C.nomComplet(a) : '—', mois: x.mois, n: x.n}; })};
    res.campagnesListe = camps.map(function (c) { var b = C.bilanCampagne(d, c, auj); return {id: c.id, date: c.date, moyen: c.moyen, objet: c.objet, modele: c.modele, envoyes: b.envoyes, tauxReponse: b.tauxReponse, tauxFavorable: b.tauxFavorable, tauxEffet: b.tauxEffet}; });
    res.conseils = C.conseilsMessages(res);
    return res;
  };

  /* ================== 6. Conseils ================== */
  C.conseilsMessages = function (r) {
    var c = [], add = function (niveau, texte) { c.push({domaine: 'communication', niveau: niveau, texte: texte}); };
    var score = function (x) { return Math.max(x.tauxReponse || 0, x.tauxEffet || 0); };
    var m = r.parMoyen.filter(function (x) { return x.envois >= 5; }).sort(function (a, b) { return score(b) - score(a); });
    if (m.length >= 2 && score(m[m.length - 1]) > 0 && score(m[0]) >= 1.5 * score(m[m.length - 1])) add('opportunite', 'Les messages par ' + m[0].libelle + ' obtiennent ' + score(m[0]) + ' % de réponses ou de venues, contre ' + score(m[m.length - 1]) + ' % par ' + m[m.length - 1].libelle + ' : privilégier ' + m[0].libelle + '.');
    else if (m.length >= 2 && score(m[m.length - 1]) === 0 && score(m[0]) > 0) add('opportunite', 'Les messages par ' + m[m.length - 1].libelle + ' n’ont eu aucun retour, contre ' + score(m[0]) + ' % par ' + m[0].libelle + '.');
    var j = r.parJour.filter(function (x) { return x.envois >= 5; }).sort(function (a, b) { return score(b) - score(a); });
    if (j.length >= 2 && score(j[0]) - score(j[j.length - 1]) >= 15) add('info', 'Meilleur jour d’envoi : le ' + j[0].libelle.toLowerCase() + ' (' + score(j[0]) + ' % de retours), le moins bon : le ' + j[j.length - 1].libelle.toLowerCase() + ' (' + score(j[j.length - 1]) + ' %).');
    var h = r.parCreneau.filter(function (x) { return x.envois >= 5 && x.cle !== '?'; }).sort(function (a, b) { return score(b) - score(a); });
    if (h.length >= 2 && score(h[0]) - score(h[h.length - 1]) >= 15) add('info', 'Les messages envoyés le ' + h[0].libelle.replace(/ \(.*\)$/, '').toLowerCase() + ' ont plus de retours (' + score(h[0]) + ' %) que ceux du ' + h[h.length - 1].libelle.replace(/ \(.*\)$/, '').toLowerCase() + ' (' + score(h[h.length - 1]) + ' %).');
    r.meilleurMoyenParAge.forEach(function (x) { if (x.envois >= 3 && x.taux >= 30) add('info', x.libelle + ' : le moyen qui marche le mieux est ' + C.MOYENS[x.moyen] + ' (' + x.taux + ' % de retours).'); });
    var mo = r.parModele.filter(function (x) { return x.envois >= 5; }).sort(function (a, b) { return score(b) - score(a); });
    if (mo.length >= 2) add('info', 'Modèle le plus efficace : « ' + mo[0].libelle + ' » (' + score(mo[0]) + ' %) ; le moins : « ' + mo[mo.length - 1].libelle + ' » (' + score(mo[mo.length - 1]) + ' %).');
    if (r.jamais.length) add('attention', r.jamais.length + (r.jamais.length > 1 ? ' personnes n’ont' : ' personne n’a') + ' répondu à aucun de leurs messages (3 ou plus) : essayer un autre moyen' + (r.jamais.some(function (p) { return p.moyens.indexOf('appel') < 0; }) ? ', par exemple un appel' : '') + ', ou leur demander comment elles préfèrent être prévenues.');
    if (r.saturation.trop.length) add('attention', r.saturation.trop.length + ' personne(s) ont reçu plus de ' + r.saturation.seuil + ' messages en un mois : espacer les envois pour ne pas lasser.');
    if (r.global.refus) add('attention', r.global.refus + ' personne(s) ont demandé à ne plus recevoir de messages après un envoi.');
    if (r.global.tauxFavorable !== null && r.global.reponses >= 5 && r.global.tauxFavorable < 50) add('attention', 'Seulement ' + r.global.tauxFavorable + ' % des réponses sont favorables : revoir l’offre, l’horaire ou le ton des messages.');
    if (r.global.delaiMoyenHeures !== null && r.global.reponses >= 5) add('info', 'Délai moyen de réponse : ' + (r.global.delaiMoyenHeures < 24 ? String(r.global.delaiMoyenHeures).replace('.', ',') + ' h' : String(r1(r.global.delaiMoyenHeures / 24)).replace('.', ',') + ' jours') + ' : envoyer ' + (r.global.delaiMoyenHeures > 24 ? 'au moins 2 jours' : 'la veille') + ' avant l’échéance.');
    var ordre = {attention: 0, opportunite: 1, info: 2};
    return c.sort(function (a, b) { return ordre[a.niveau] - ordre[b.niveau]; });
  };

  /* ================== 7. Excel ================== */
  C.TABLEAUX_EXCEL.campagne = 'Suivi d’un envoi';
  C.EXCEL_PERSONNEL.campagne = true;
  var tabBase = C.tableauExcel;
  C.tableauExcel = function (d, type, o, auj) {
    if (type !== 'campagne') return tabBase.apply(this, arguments);
    var c = parId(d.campagnes || [], (o || {}).campagneId); if (!c) throw new Error('Choisissez un envoi');
    var b = C.bilanCampagne(d, c, auj), dt = String(c.date).slice(0, 10).split('-').reverse().join('/');
    var l = c.destinataires.map(function (id) {
      var a = parId(d.adherents, id) || {}, rp = b.reponsesDetail[id], e = b.effetsDetail[id] || {};
      return [a.nom || '', a.prenom || '', rp ? C.REPONSES[rp.r].replace(/^\S+ /, '') : 'Pas de réponse', e.venu ? 'Oui' : '', e.reserve ? 'Oui' : '', e.inscrit ? 'Oui' : '', e.paye ? 'Oui' : '', e.refus ? 'Oui' : ''];
    });
    return {fichier: 'Envoi ' + c.objet + ' ' + dt, feuilles: [{nom: 'Personnes', lignes: [[c.objet + ' — ' + C.MOYENS[c.moyen] + ' — ' + dt], [], ['Nom', 'Prénom', 'Réponse', 'Venu(e)', 'A réservé', 'Inscrit(e)', 'A payé', 'Ne veut plus']].concat(l)},
      {nom: 'Bilan', lignes: [['Envoyés', b.envoyes], ['Réponses', b.reponses], ['Taux de réponse (%)', b.tauxReponse === null ? '' : b.tauxReponse], ['Favorables', b.favorables], ['Défavorables', b.defavorables], ['Neutres', b.neutres], ['Venus au cours', b.effets.venu], ['Réservations', b.effets.reserve], ['Inscriptions au stage', b.effets.inscrit], ['Paiements', b.effets.paye], ['Ne veulent plus', b.effets.refus], ['Délai moyen de réponse (h)', b.delaiMoyenHeures === null ? '' : b.delaiMoyenHeures]]}]};
  };
  var classeurBase = C.classeurStats;
  C.classeurStats = function (r, rm) {
    var c = classeurBase.apply(this, arguments);
    if (!rm) return c;
    var L = function (titre, liste) { return [[titre], ['', 'Messages', 'Réponses', 'Réponse (%)', 'Favorables (%)', 'Effet (%)', 'Délai moyen (h)']].concat(liste.map(function (x) { return [x.libelle, x.envois, x.reponses, x.tauxReponse === null ? '' : x.tauxReponse, x.tauxFavorable === null ? '' : x.tauxFavorable, x.tauxEffet === null ? '' : x.tauxEffet, x.delaiMoyenHeures === null ? '' : x.delaiMoyenHeures]; }), [[]]); };
    c.feuilles.push({nom: 'Envois', lignes: [].concat(L('Par moyen', rm.parMoyen), L('Par modèle', rm.parModele), L('Par jour', rm.parJour), L('Par moment', rm.parCreneau), L('Par âge', rm.parAge), L('Par genre', rm.parGenre), L('Par ville', rm.parVille), L('Par ancienneté', rm.parAnciennete))});
    c.feuilles.push({nom: 'Campagnes', lignes: [['Date', 'Moyen', 'Objet', 'Envoyés', 'Réponse (%)', 'Favorables (%)', 'Effet (%)']].concat(rm.campagnesListe.map(function (x) { return [String(x.date).slice(0, 10), C.MOYENS[x.moyen], x.objet, x.envoyes, x.tauxReponse === null ? '' : x.tauxReponse, x.tauxFavorable === null ? '' : x.tauxFavorable, x.tauxEffet === null ? '' : x.tauxEffet]; }))});
    return c;
  };
  var iaBase = C.resumeStatsIA;
  C.resumeStatsIA = function (r, rm) {
    var x = iaBase.apply(this, arguments);
    if (rm) x.envois = {global: rm.global, parMoyen: rm.parMoyen, parModele: rm.parModele, parJour: rm.parJour, parCreneau: rm.parCreneau, parAge: rm.parAge, jamais: rm.jamais.length, saturation: rm.saturation.trop.length, conseils: rm.conseils.map(function (c) { return c.texte; })};
    return x;
  };
  /* Refus des messages daté (pour savoir s'il suit un envoi) */
  var reglerBase = C.reglerContact;
  C.reglerContact = function (d, id, v) {
    var a = parId(d.adherents, id), avant = a && a.contactRefus, r = reglerBase.apply(this, arguments);
    if (a && 'contactRefus' in v) { if (v.contactRefus && !avant) a.contactRefusDate = C.dateISO(new Date()); if (!v.contactRefus) delete a.contactRefusDate; }
    return r;
  };

  /* Listes d'appels : une campagne « appel » ; « répondu » compte comme une réponse */
  var listeBase = C.nouvelleListeAppels;
  C.nouvelleListeAppels = function (d, ids, titre, auj) {
    var x = listeBase.apply(this, arguments);
    var c = C.nouvelleCampagne(d, {moyen: 'appel', ids: x.lignes.map(function (l) { return l.adherentId; }), objet: x.titre, modele: 'appel', groupe: 'Liste d’appels'});
    x.campagneId = c.id; return x;
  };
  var majBase = C.majAppel;
  C.majAppel = function (d, listeId, adherentId, v, quand) {
    var l = majBase.apply(this, arguments), x = parId(d.appels || [], listeId), c = x && x.campagneId ? parId(d.campagnes || [], x.campagneId) : null;
    if (c && v.etat !== undefined) {
      if (v.etat === 'repondu' && !c.reponses[adherentId]) c.reponses[adherentId] = {r: 'neutre', date: l.quand, source: 'appel'};
      if (v.etat !== 'repondu' && c.reponses[adherentId] && c.reponses[adherentId].source === 'appel') delete c.reponses[adherentId];
    }
    return l;
  };

  /* ================== Comment faire ? ================== */
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'suivi-envois'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'suivi-envois', q: 'Comment savoir si mes messages ont marché ?', mots: 'suivi envoi message reponse favorable taux retour mailing campagne efficace', etapes: ['Chaque envoi groupé, sondage ou message depuis une fiche est gardé dans Contacter › Suivi des envois.', 'Ouvrez un envoi et cochez les réponses : ✅ favorable, ❌ défavorable, 💬 a répondu (ou collez-les).', 'Les venues, réservations, inscriptions et paiements qui suivent sont comptés tout seuls.', 'Statistiques › Analyse et stratégie › Messages et sondages : ce qui marche le mieux, par moyen, jour, heure et profil.'], aller: {vue: 'contacter'}});

  /* ================== Migration : l'historique du journal devient des campagnes ================== */
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v115) {
    C.migrer = function (dd) {
      var v0 = dd && typeof dd === 'object' ? +dd.version || 0 : 0, sans = !(dd && Array.isArray(dd.campagnes));
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object') {
        if (sans && v0 < 13) {
          x.campagnes = [];
          var g = {};
          (x.contacts || []).forEach(function (k) { if (!k.groupe) return; var c = g[k.groupe] = g[k.groupe] || {id: 'cp-' + k.groupe, date: k.date, moyen: k.moyen, modele: '', objet: k.objet || 'Message', apercu: '', groupe: 'Avant la 1.15', destinataires: [], reponses: {}, sondageId: '', cible: null, threads: []}; if (c.destinataires.indexOf(k.adherentId) < 0) c.destinataires.push(k.adherentId); });
          x.campagnes = Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 1000);
        }
        x.campagnes = x.campagnes.filter(function (c) { return c && typeof c.date === 'string' && C.MOYENS[c.moyen] && Array.isArray(c.destinataires); });
        x.campagnes.forEach(function (c) {
          if (!c.reponses || typeof c.reponses !== 'object' || Array.isArray(c.reponses)) c.reponses = {};
          Object.keys(c.reponses).forEach(function (id) { var v = c.reponses[id]; if (!v || !C.REPONSES[v.r]) delete c.reponses[id]; });
          if (!Array.isArray(c.threads)) c.threads = [];
        });
        x.version = C.VERSION_DONNEES;
      }
      return r;
    };
    C.migrer.__v115 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
