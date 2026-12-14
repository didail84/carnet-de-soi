/* Grand contrôle : une saison complète (septembre 2026 → juin 2027) jouée de bout en bout dans l'application,
   en partant d'un fichier vide. Chaque résultat est recalculé à part (double calcul) et chaque rubrique est affichée après chaque étape. */
const path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(path.join(__dirname, '..', 'node_modules', 'playwright')); }
const {_electron} = pw;
const os = require('os'), fs = require('fs');
(async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'cdssaison-'));
  const app = await _electron.launch({args: ['.', '--no-sandbox', '--password-store=basic', '--user-data-dir=' + dossier], cwd: path.join(__dirname, '..'), executablePath: require(path.join(__dirname, '..', 'node_modules', 'electron'))});
  const proc = app.process(); await app.firstWindow(); await new Promise(r => setTimeout(r, 4500));
  let w = null; for (const x of app.windows()) { if (await x.evaluate(() => !!window.CarnetUI).catch(() => false)) w = x; }
  const err = []; w.on('pageerror', e => err.push(e.message));
  const r = await w.evaluate(async () => {
    const att = (ms) => new Promise(r => setTimeout(r, ms)), C = CDS, U = CarnetUI, D = () => U.donnees(), R = {etapes: [], pb: []};
    const M = (fn) => { let e1 = null; const r0 = U.outils.modifier((d) => { try { return fn(d); } catch (e) { e1 = e; throw e; } }); if (e1) { R.etapes.push('✘ ERREUR ' + e1.message + ' ' + String(e1.stack).split('\n')[1]); R.pb.push(e1.message); } return r0; };
    const ok = (c, m, x) => { R.etapes.push((c ? '✔ ' : '✘ ') + m + (c ? '' : ' → ' + JSON.stringify(x === undefined ? '' : x).slice(0, 300))); if (!c) R.pb.push(m); };
    const vues = [...document.querySelectorAll('[data-vue]')].map((x) => x.dataset.vue).filter((v, i, l) => v && l.indexOf(v) === i);
    const toutAfficher = async (etape) => { const e0 = R.erreursAff.length; for (const v of vues) { try { U.aller(v, true); U.rendre(); } catch (e) { R.erreursAff.push(etape + ' / ' + v + ' : ' + e.message); } await att(0); } ok(R.erreursAff.length === e0, etape + ' : les ' + vues.length + ' rubriques s’affichent', R.erreursAff.slice(e0)); };
    R.erreursAff = [];
    window.addEventListener('error', (e) => R.erreursAff.push('erreur : ' + e.message));
    if (window.CarnetV120) CarnetV120.fermerBienvenue();
    /* 1. Rentrée : fichier vide, association, lieu, deux cours */
    M((d) => { const v = C.migrer(C.vide()); Object.keys(d).forEach((k) => delete d[k]); Object.assign(d, v);
      d.asso.nom = 'Un chemin vers Soi'; d.asso.responsable = 'Sarah Paquet'; d.asso.tarifs = {unite: 15, carte5: 60, carte10: 100, adhesion: 20, indivAdulte: 40, indivReduit: 25, kmTarif: 0.4, kmGratuits: 10};
      d.lieux.push({id: 'L1', nom: 'Salle des fêtes de Séderon', adresse: 'Séderon', capacite: 14, pleinAir: false, location: 0, note: ''});
      d.cours.push({id: 'C1', nom: 'Hatha doux', lieuId: 'L1', jour: 1, debut: '18:30', duree: 75, capacite: 14, niveau: 'Tous niveaux', actif: true, pauseVacances: true, debutPeriode: '', finPeriode: ''});
      d.cours.push({id: 'C2', nom: 'Yoga du matin', lieuId: 'L1', jour: 4, debut: '10:00', duree: 60, capacite: 12, niveau: 'Débutants', actif: true, pauseVacances: true, debutPeriode: '', finPeriode: ''});
      d.vacances = [{id: 'V1', nom: 'Toussaint', debut: '2026-10-17', fin: '2026-11-02'}, {id: 'V2', nom: 'Noël', debut: '2026-12-19', fin: '2027-01-04'}];
    });
    await toutAfficher('Fichier vide');
    /* 2. Inscriptions de septembre : 30 personnes, adhésion + carte */
    const ids = [];
    M((d) => { for (let i = 0; i < 30; i++) { const x = C.creerAdherentAssistant(d, {prenom: 'Pers' + i, nom: 'Essai', tel: '06 12 34 56 ' + String(10 + i), adhesion: true, modeAdhesion: i % 2 ? 'cheque' : 'especes', carte: i < 20 ? 'carte10' : 'carte5', modeCarte: 'cheque', date: C.ajouterJours('2026-09-07', i % 10), rgpd: true}); x.adherent.image = i % 3 !== 0; ids.push(x.adherent.id); } });
    const attendu = 30 * 20 + 20 * 100 + 10 * 60;
    ok(C.compta(D(), '2026-2027').totalRecettes === attendu, 'recettes de rentrée : 30 adhésions + 20 cartes de 10 + 10 cartes de 5 = ' + attendu + ' €', C.compta(D(), '2026-2027').totalRecettes);
    /* 3. Séances de la saison (vacances sautées) et pointage */
    let nb = 0; M((d) => { nb = C.genererSeances(d, '2026-09-07', '2027-06-30').length; });
    const semaines = (du, au, js) => { let n = 0; for (let j = du; j <= au; j = C.ajouterJours(j, 1)) if (C.jourSemaine(j) === js && !C.enVacances(D(), j)) n++; return n; };
    const att2 = semaines('2026-09-07', '2027-06-30', 1) + semaines('2026-09-07', '2027-06-30', 4); ok(D().seances.length === att2, 'séances de la saison : ' + att2 + ' (lundis et jeudis hors vacances, sans doublon avec celles déjà ouvertes au planning)', [nb, att2, D().seances.length]);
    const pres = {}; ids.forEach((id) => pres[id] = 0);
    M((d) => { d.seances.forEach((s, k) => { if (s.date > '2027-06-30') return; ids.forEach((id, i) => { if ((i + k) % 4 === 0 && pres[id] < (i < 20 ? 10 : 5) - (i % 2)) { C.pointer(d, s.id, id, true); pres[id]++; } }); }); });
    const soldeOk = ids.every((id, i) => C.soldeSeances(D(), id).solde === (i < 20 ? 10 : 5) - pres[id]);
    ok(soldeOk, 'soldes des cartes = achetées − présences (recalculé à part)', ids.slice(0, 3).map((id) => [C.soldeSeances(D(), id).solde, pres[id]]));
    U.aller('accueil', true); U.rendre(); await att(0);
    const soldesTour = ids.every((id) => { C.debutTour(); const a = C.soldeSeances(D(), id).solde; C.finTour(); return a === C.soldeSeances(D(), id).solde; });
    ok(soldesTour, 'soldes rapides (affichage) = soldes calculés en direct');
    const rap = C.rappels(D(), '2027-01-10').filter((x) => x.type === 'carte').length;
    ok(rap === 30, 'rappels « carte finie ou presque » : les 30 personnes (solde 0 ou 1)', rap);
    await toutAfficher('Après le pointage');
    /* 4. Stage avec liste d'attente, paiement, visio */
    M((d) => { d.stages.push({id: 'ST', titre: 'Stage de printemps', type: 'stage', lieu: 'Gîte', debut: '2027-03-20', fin: '2027-03-21', heureDebut: '09:30', heureFin: '12:30', places: 10, prix: 90, acompte: 30, description: '', depensesPrevues: [{libelle: 'Gîte', montant: 300}], inscrits: []});
      const st = d.stages[d.stages.length - 1]; for (let i = 0; i < 12; i++) C.inscrireStage(d, st, {adherentId: ids[i], date: '2027-02-01'});
      for (let i = 0; i < 10; i++) C.ajouterPaiement(d, {date: '2027-02-05', montant: 90, mode: 'cheque', objet: 'stage', adherentId: ids[i], stageId: 'ST'});
      C.definirVisio(d, 'stage:ST', {lien: 'https://meet.google.com/abc-defg-hij'}, '2027-02-10'); });
    const st = C.parId(D().stages, 'ST');
    ok(st.inscrits.filter((x) => !x.attente).length === 10 && st.inscrits.filter((x) => x.attente).length === 2, 'stage : 10 places, 2 en liste d’attente');
    ok(/3 h/.test(C.alerteDureeVisio(D(), 'stage:ST')), 'stage en visio : alerte des 60 minutes');
    /* 5. Accompagnement en visio, lettre à une mairie, fiche et vidéo */
    M((d) => { d.individuels.push({id: 'IND', adherentId: ids[3], date: '2027-01-14', heure: '14:00', duree: 60, lieu: 'visio', tarif: 'adulte', prix: 40, paye: false, notes: ''});
      C.definirVisio(d, 'ind:IND', {lien: 'https://meet.jit.si/SarahAccompagnement'});
      C.nouvelleDemande(d, {cible: {type: 'mairie', insee: '26340'}, modele: 'cours', objet: 'Salle', moyen: 'mail'}, '2026-10-01');
      const f = C.enregistrerFicheBlocs(d, {titre: 'Dos détendu', blocs: [{type: 'postures', poses: ['chat', 'enfant', 'sphinx'], legendes: ['', '', '']}, {type: 'respiration', inspire: 4, expire: 6, cycles: 6}]});
      const v = C.ajouterVideo(d, {fichier: 'v-saison01.mp4', titre: 'Dos détendu en vidéo', duree: 120, taille: 2e7, poses: ['chat'], ficheId: f.id, source: 'fiche'});
      C.enregistrerLien(d, v.id, 'drive', 'https://drive.google.com/file/d/saison');
      C.noterEnvoiVideo(d, v.id, ids.slice(0, 5), 'whatsapp', 'https://drive.google.com/file/d/saison', '2027-01-20'); });
    ok(D().fiches.length && C.planVideoFiche(D().fiches.slice(-1)[0], {}).total === 4 + 3 * 20 + 6 * 10 + 4, 'vidéo de la fiche : 4 + 3×20 + 6×10 + 4 = 128 s');
    ok(C.relancesAFaire(D(), '2026-10-20').length === 1, 'mairie sans réponse : relance proposée');
    ok(/Jitsi/.test(C.evenementsAgenda(D(), '2027-01-01', '2027-01-31', {elements: ['cours'], noms: false})['ind:IND'].description), 'accompagnement en visio envoyé à l’agenda avec son lien');
    /* 6. Dépenses et comptes */
    M((d) => { for (let m = 0; m < 10; m++) C.ajouterDepense(d, {date: C.ajouterJours('2026-09-15', m * 30), libelle: 'Location salle', categorie: 'location', montant: 100, mode: 'virement'}); C.ajouterDepense(d, {date: '2026-09-20', libelle: 'Assurance', categorie: 'assurance', montant: 150, mode: 'virement'}); });
    const cp = C.compta(D(), '2026-2027');
    ok(cp.totalRecettes === attendu + 900 && cp.totalDepenses === 1150, 'comptes de la saison : recettes ' + (attendu + 900) + ' €, dépenses 1 150 €', [cp.totalRecettes, cp.totalDepenses]);
    /* 7. Message groupé, réponses, statistiques */
    M((d) => { const c = C.nouvelleCampagne(d, {moyen: 'sms', ids: ids.slice(0, 10), modele: 'rappel'}, '2027-03-01T18:00:00.000Z'); for (let i = 0; i < 6; i++) C.repondreCampagne(d, c.id, ids[i], 'favorable', '2027-03-01T19:00:00.000Z'); C.noterContact(d, c.destinataires, 'sms', 'x', c.date); });
    const sm = C.statsMessages(D(), {du: '2027-03-01', au: '2027-03-31', auj: '2027-04-01'});
    ok(sm.campagnes === 1 && sm.global.tauxReponse === 60, 'message de mars : 6 réponses sur 10 (60 %)', [sm.campagnes, sm.global.tauxReponse]);
    const sg = C.analyseStrategie(D(), {du: '2026-09-01', au: '2027-06-30', auj: '2027-06-30'});
    ok(!!sg && sg.frequentation.parCours.length === 2, 'bilan de saison calculé (2 cours)');
    await toutAfficher('En fin de saison');
    /* 8. Exports Excel et PDF */
    const ex = []; Object.keys(C.TABLEAUX_EXCEL).forEach((k) => { try { const t = C.tableauExcel(D(), k, {}, '2027-06-30'); if (!t || !t.feuilles || !t.feuilles.length) ex.push(k + ' vide'); } catch (e) { if (!/^Choisissez/.test(e.message)) ex.push(k + ' : ' + e.message); } });
    ok(!ex.length, 'tous les tableaux Excel (' + Object.keys(C.TABLEAUX_EXCEL).length + ')', ex);
    let pdf = 0; try { pdf = CarnetV121.documentPDF(D().fiches.slice(-1)[0]).output('blob').size; } catch (e) { pdf = e.message; }
    ok(pdf > 2000, 'PDF de la fiche', pdf);
    /* 9. Sauvegarde, restauration, nouvelle saison */
    const t1 = await Socle.sauvegarde.exporterTexte(); await Socle.sauvegarde.importerTexte(t1); const t2 = await Socle.sauvegarde.exporterTexte();
    ok(JSON.stringify(JSON.parse(t1).donnees) === JSON.stringify(JSON.parse(t2).donnees), 'sauvegarde puis restauration : identiques (' + Math.round(t1.length / 1024) + ' Ko)');
    U.etat.saison = '2027-2028'; await toutAfficher('Saison suivante');
    ok(C.compta(D(), '2027-2028').totalRecettes === 0 && D().adherents.length === 30, 'saison 2027-2028 : comptes à zéro, les 30 adhérents gardés');
    U.etat.saison = '2026-2027';
    return R;
  });
  console.log(r.etapes.join('\n'));
  console.log(r.pb.length || err.length ? '❌ Saison complète : ' + r.pb.length + ' problème(s) ' + err.slice(0, 3).join(' | ') : '✔ Saison complète jouée de bout en bout : ' + r.etapes.length + ' contrôles');
  process.exitCode = r.pb.length || err.length ? 1 : 0;
  await app.close().catch(() => {}); if (proc.exitCode === null) proc.kill();
})();
