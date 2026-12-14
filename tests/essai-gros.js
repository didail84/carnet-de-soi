/* 10 ans de données (500 adhérents, ~5 000 séances, ~6 000 paiements…) : temps d'ouverture de chaque rubrique dans l'application */
const path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(path.join(__dirname, '..', 'node_modules', 'playwright')); }
const {_electron} = pw;
const os = require('os'), fs = require('fs');
(async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'cdsgros-'));
  const app = await _electron.launch({args: ['.', '--no-sandbox', '--password-store=basic', '--user-data-dir=' + dossier], cwd: path.join(__dirname, '..'), executablePath: require(path.join(__dirname, '..', 'node_modules', 'electron'))});
  const proc = app.process(); await app.firstWindow(); await new Promise(r => setTimeout(r, 4500));
  let w = null; for (const x of app.windows()) { if (await x.evaluate(() => !!window.CarnetUI).catch(() => false)) w = x; }
  const err = []; w.on('pageerror', e => err.push(e.message));
  const r = await w.evaluate(async () => {
    const att = (ms) => new Promise(r => setTimeout(r, ms)), C = CDS, R = {};
    if (window.CarnetV120) CarnetV120.fermerBienvenue();
    CarnetUI.actions['charger-exemple']({dataset: {}}); await att(400);
    const t0 = performance.now();
    CarnetUI.outils.modifier((d) => {
      const cl = (o) => JSON.parse(JSON.stringify(o));
      const A0 = d.adherents[0], S0 = d.seances[0], P0 = d.paiements[0], I0 = d.individuels[0];
      const prenoms = ['Claire', 'Marc', 'Sophie', 'Louis', 'Anne', 'Paul', 'Julie', 'Hugo', 'Emma', 'Léa'], noms = ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy', 'Moreau'];
      for (let i = 0; i < 500; i++) { const a = cl(A0); a.id = 'g' + i; a.prenom = prenoms[i % 10]; a.nom = noms[(i / 10 | 0) % 10] + ' ' + i; a.statut = i < 380 ? 'actif' : 'ancien'; a.cree = C.ajouterJours('2017-01-02', i * 7); delete a.photo; d.adherents.push(a); }
      const base = d.cours.length; for (let c = 0; c < 10 - base; c++) { const nc = cl(d.cours[c % base]); nc.id = 'gc' + c; nc.nom = 'Cours ' + c; nc.jour = 1 + c % 5; d.cours.push(nc); }
      for (let c = 0; c < d.cours.length; c++) {
        let jour = C.ajouterJours('2016-09-05', (d.cours[c].jour || 1) - 1);
        for (let k = 0; k < 520; k++) { const s = cl(S0); s.id = 'gs' + c + '-' + k; s.coursId = d.cours[c].id; s.date = C.ajouterJours(jour, k * 7); if (s.date > '2026-12-10') break; delete s.dateOrigine; s.presents = []; for (let p = 0; p < 9; p++) s.presents.push('g' + ((k * 7 + p * 37 + c * 11) % 500)); s.essais = []; s.annulee = false; d.seances.push(s); }
      }
      for (let i = 0; i < 6000; i++) { const p = cl(P0); p.id = 'gp' + i; p.adherentId = 'g' + (i % 500); p.date = C.ajouterJours('2016-09-01', Math.floor(i * 3700 / 6000)); p.montant = [12, 90, 250, 180][i % 4]; d.paiements.push(p); }
      for (let i = 0; i < 800; i++) { const x = cl(I0); x.id = 'gi' + i; x.adherentId = 'g' + (i % 500); x.date = C.ajouterJours('2017-01-05', i * 4); d.individuels.push(x); }
      d.contacts = d.contacts || []; for (let i = 0; i < 3000; i++) d.contacts.push({id: 'gk' + i, adherentId: 'g' + (i % 500), moyen: ['mail', 'sms', 'whatsapp'][i % 3], objet: 'x', date: C.ajouterJours('2020-01-01', i % 2500) + 'T10:00:00.000Z'});
    });
    const D = CarnetUI.donnees();
    R.taille = {adherents: D.adherents.length, seances: D.seances.length, paiements: D.paiements.length, individuels: D.individuels.length, contacts: D.contacts.length, octets: JSON.stringify(D).length};
    R.creation = Math.round(performance.now() - t0);
    let t = performance.now(); await Socle.sauvegarde.exporterTexte(); R.sauvegarde = Math.round(performance.now() - t);
    t = performance.now(); C.echeances(D, '2026-12-14'); C.alertes(D, '2026-12-14'); R.echeancesAlertes = Math.round(performance.now() - t);
    t = performance.now(); try { C.analyseStrategie(D, {du: '2026-01-01', au: '2026-12-14', auj: '2026-12-14'}); } catch (e) { R.strategieErreur = e.message; } R.strategie = Math.round(performance.now() - t);
    t = performance.now(); C.statsMessages(D, {du: '2020-01-01', au: '2026-12-14', auj: '2026-12-14'}); R.statsMessages = Math.round(performance.now() - t);
    const vues = [...document.querySelectorAll('[data-vue]')].map((x) => x.dataset.vue).filter((v, i, l) => v && l.indexOf(v) === i);
    R.vues = {};
    for (const v of vues) { const a = performance.now(); try { CarnetUI.aller(v, true); CarnetUI.rendre(); } catch (e) { R.vues[v] = 'ERREUR ' + e.message; continue; } await att(0); R.vues[v] = Math.round(performance.now() - a); }
    let a = performance.now(); CarnetUI.ouvrirAdherent('g250'); await att(0); R.ficheAdherent = Math.round(performance.now() - a);
    a = performance.now(); const sx = D.seances[D.seances.length - 1]; if (CarnetUI.actions.seance) CarnetUI.actions.seance({dataset: {id: sx.id}}); await att(0); R.ficheSeance = Math.round(performance.now() - a);
    a = performance.now(); CarnetUI.outils.modifier((d) => { d.adherents[3].notes = 'x'; }); R.enregistrement = Math.round(performance.now() - a);
    return R;
  });
  const lentes = Object.entries(r.vues).filter(([, ms]) => typeof ms !== 'number' || ms > 1500);
  console.log((lentes.length || err.length ? '❌' : '✔') + ' 10 ans de données (' + r.taille.adherents + ' adhérents, ' + r.taille.seances + ' séances, ' + r.taille.paiements + ' paiements) : rubriques lentes (> 1,5 s) : ' + (lentes.length ? lentes.map(x => x.join(' ')).join(', ') : 'aucune') + (err.length ? ' | erreurs : ' + err.slice(0, 3).join(' | ') : ''));
  process.exitCode = lentes.length || err.length ? 1 : 0;
  await app.close().catch(() => {}); if (proc.exitCode === null) proc.kill();
})();
