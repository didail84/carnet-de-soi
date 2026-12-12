'use strict';
/* Banc d'essai de la liaison HelloAsso (1.12) : identifiants, jeton, commandes, paiement immédiat — avec un faux HelloAsso */
const path = require('node:path');
const H = require(path.join(__dirname, '..', 'helloasso-main.js'));
const F = require(path.join(__dirname, 'helloasso-faux.js'));
globalThis.window = globalThis;
['metier', 'metier14', 'sequences', 'metier15', 'metier16', 'metier17', 'metier18', 'fiches', 'pictos', 'livres', 'yoga', 'metier19', 'metier111', 'metier112'].forEach((f) => require(path.join(__dirname, '..', 'app', f + '.js')));
const C = globalThis.CDS;
let ok = 0, ko = 0;
const verif = (c, m) => { if (c) ok++; else { ko++; console.log('  ✗ ' + m); } };

(async () => {
  const faux = F.creer();
  let disque = '', t = 0;
  const h = H.creer({fetch: faux.fetch, lire: async () => disque, ecrire: async (x) => { disque = x; }, maintenant: () => 1e12 + t});
  let r;
  try { await h.commandes({}); verif(false, 'sans identifiants refusé'); } catch (e) { verif(/pas encore relié/.test(e.message), 'sans identifiants : message clair'); }
  r = await h.identifiants({clientId: 'court', clientSecret: 'secret-de-test', organisation: 'un-chemin-vers-soi'}); verif(!r.ok, 'client ID trop court refusé');
  r = await h.identifiants({clientId: 'client-de-test-123', clientSecret: 'x', organisation: 'un-chemin-vers-soi'}); verif(!r.ok, 'secret trop court refusé');
  r = await h.identifiants({clientId: 'client-de-test-123', clientSecret: 'secret-de-test', organisation: 'Un Chemin'}); verif(!r.ok && /Nom court/.test(r.erreur), 'nom court mal formé refusé');
  r = await h.identifiants({clientId: 'client-de-test-123', clientSecret: 'secret-de-test', organisation: 'Un-Chemin-Vers-Soi', essai: true}); verif(r.ok, 'identifiants enregistrés');
  const st = await h.statut();
  verif(st.configure && st.organisation === 'un-chemin-vers-soi' && st.essai && !JSON.stringify(st).includes('secret'), 'statut sans le secret');
  verif(disque.includes('secret-de-test'), 'secret sur le disque (chiffré par Electron)');
  r = await h.tester(); verif(r.ok, 'test de connexion');
  verif(faux.appels.every((a) => /helloasso-sandbox\.com/.test(a.url)), 'mode essai : bac à sable seulement');
  const nJetons = () => faux.appels.filter((a) => /oauth2\/token/.test(a.url)).length;
  await h.tester(); verif(nJetons() === 1, 'jeton réutilisé pendant 30 minutes');
  t = 31 * 60000; await h.tester(); verif(nJetons() === 2, 'nouveau jeton après expiration');
  r = await h.commandes({depuis: '2026-12-02'}); verif(r.ok && r.commandes.length === 2, 'commandes depuis une date');
  r = await h.commandes({}); verif(r.ok && r.commandes.length === 3, 'toutes les commandes');

  /* Intégration avec le logiciel : synchronisation sans doublon */
  const d = C.exemple('2026-12-11');
  C.regler(d, 'options.helloasso', true);
  const st2 = C.parId(d.stages, 'stg-2'); C.lienStageHelloAsso(d, 'stg-2', 'https://www.helloasso.com/associations/un-chemin-vers-soi/evenements/seminaire-ete-2027');
  const csv = C.commandesVersCSV(r.commandes), gr = C.formulairesHelloAsso(d, csv);
  verif(gr.length === 2 && gr.find((g) => g.formulaire === 'seminaire-ete-2027').stageId === 'stg-2' && gr.find((g) => g.formulaire === 'adhesion-2026-2027').objet === 'adhesion', 'formulaires reconnus (adhésion, séminaire relié au stage)');
  const avant = d.paiements.length, insAvant = st2.inscrits.length;
  let s = C.synchroniserHelloAsso(d, r.commandes);
  verif(s.paiements === 2 && s.ignores === 1, 'synchronisation : 2 paiements, 1 remboursé ignoré');
  verif(d.paiements.length === avant + 2 && st2.inscrits.length === insAvant + 1, 'paiements et inscription créés');
  verif(d.paiements.filter((p) => p.ref === 'helloasso:9002')[0].montant === 245, 'montant en euros (24 500 centimes → 245 €)');
  s = C.synchroniserHelloAsso(d, r.commandes); verif(s.paiements === 0 && s.doublons === 2, 'deuxième synchronisation : aucun doublon');

  /* Paiement immédiat */
  let corps;
  try { C.corpsCheckout(d, {montant: '0', libelle: 'x'}); verif(false, 'montant nul refusé'); } catch (e) { verif(true, 'montant nul refusé'); }
  try { C.corpsCheckout(d, {montant: '20', libelle: ''}); verif(false, 'libellé vide refusé'); } catch (e) { verif(true, 'libellé vide refusé'); }
  try { C.corpsCheckout(d, {montant: '20', libelle: 'a', payeur: {email: 'pas-un-mail'}}); verif(false, 'e-mail faux refusé'); } catch (e) { verif(true, 'e-mail faux refusé'); }
  corps = C.corpsCheckout(d, {montant: '12,5', libelle: 'Carte 5 séances', ref: 'x1', payeur: {prenom: 'Lucie', nom: 'Martin', email: 'lucie@exemple.fr'}});
  verif(corps.totalAmount === 1250 && corps.initialAmount === 1250 && corps.returnUrl.startsWith('https://yoga-therapie-04.fr') && !corps.containsDonation, 'corps du paiement (centimes, retours https)');
  r = await h.paiement(Object.assign({}, corps, {totalAmount: 12.5})); verif(!r.ok, 'montant non entier refusé côté main');
  r = await h.paiement(corps); verif(r.ok && /^https:\/\/www\.helloasso-sandbox\.com\//.test(r.url), 'page de paiement obtenue');
  let e = await h.etatPaiement({id: r.id}); verif(e.ok && !e.paye, 'pas encore payé');
  faux.payer(r.id); e = await h.etatPaiement({id: r.id}); verif(e.ok && e.paye && e.montant === 12.5, 'payé : montant lu');
  r = await h.etatPaiement({id: 'abc'}); verif(!r.ok, 'identifiant de paiement impossible refusé');
  const n0 = d.paiements.length, adh = d.adherents[0].id;
  verif(!!C.enregistrerCheckout(d, {id: 501, montant: 12.5, date: '2026-12-11', objet: 'carte', adherentId: adh, libelle: 'Carte'}) && C.enregistrerCheckout(d, {id: 501, montant: 12.5, date: '2026-12-11', objet: 'carte', adherentId: adh}) === null && d.paiements.length === n0 + 1, 'paiement immédiat enregistré une seule fois');

  /* Erreurs de HelloAsso */
  const h2 = H.creer({fetch: faux.fetch, lire: async () => '', ecrire: async () => {}});
  await h2.identifiants({clientId: 'mauvais-client', clientSecret: 'secret-de-test', organisation: 'un-chemin-vers-soi'});
  try { await h2.tester(); verif(false, 'mauvais identifiants'); } catch (er) { verif(/Identifiants HelloAsso refusés/.test(er.message), 'mauvais identifiants : message clair'); }
  const h3 = H.creer({fetch: faux.fetch, lire: async () => '', ecrire: async () => {}});
  await h3.identifiants({clientId: 'client-de-test-123', clientSecret: 'secret-de-test', organisation: 'non-verifiee'});
  r = await h3.paiement(corps).catch((er) => ({ok: false, erreur: er.message})); verif(!r.ok && /pas encore vérifié/.test(r.erreur), 'association non vérifiée (409) : message clair');
  const h4 = H.creer({fetch: faux.fetch, lire: async () => '', ecrire: async () => {}});
  await h4.identifiants({clientId: 'client-de-test-123', clientSecret: 'secret-de-test', organisation: 'inconnue'});
  try { await h4.tester(); verif(false, 'association inconnue'); } catch (er) { verif(/introuvable/.test(er.message), 'association inconnue : message clair'); }
  const h5 = H.creer({fetch: async () => { throw new Error('réseau coupé'); }, lire: async () => disque, ecrire: async () => {}});
  try { await h5.tester(); verif(false, 'hors ligne'); } catch (er) { verif(/Pas de connexion à HelloAsso \(réseau coupé\)/.test(er.message), 'hors ligne : message clair'); }
  const h6 = H.creer({fetch: faux.fetch, lire: async () => disque, ecrire: async () => { throw new Error('disque plein'); }});
  r = await h6.identifiants({clientId: 'client-de-test-123', clientSecret: 'secret-de-test', organisation: 'abc'}).catch((er) => ({ok: false, erreur: er.message}));
  verif(!r.ok && (await h6.statut()).configure, 'écriture ratée : rien d’enregistré à moitié (ancien état relu)');
  await h.effacer(); verif(!(await h.statut()).configure && !disque.includes('secret'), 'identifiants effacés');

  /* Suivi en yoga thérapie : chiffrement (AES-GCM, clé PBKDF2) */
  const T = C.therapieVide(); C.nouveauSuivi(T, {nom: 'Claire', motif: 'lombalgie chronique'});
  const sel = C.nouveauSel(), cle = await C.cleTherapie('Lotus-2027', sel);
  const c1 = await C.chiffrerTherapie(T, cle, sel), c2 = await C.chiffrerTherapie(T, cle, sel);
  verif(!JSON.stringify(c1).includes('lombalgie') && !JSON.stringify(c1).includes('Claire'), 'suivi chiffré : rien de lisible');
  verif(c1.iv !== c2.iv && c1.donnees !== c2.donnees, 'chaque enregistrement a son propre vecteur');
  verif(c1.iter >= 200000 && c1.algo === 'AES-GCM/PBKDF2-SHA256', 'paramètres de chiffrement');
  const o = await C.ouvrirTherapie(c1, 'Lotus-2027'); verif(o.T.suivis[0].motif === 'lombalgie chronique', 'relu avec le bon code');
  try { await C.ouvrirTherapie(c1, 'lotus-2027'); verif(false, 'mauvais code'); } catch (er) { verif(er.message === 'Code incorrect', 'mauvais code refusé (majuscule près)'); }
  const abime = Object.assign({}, c1, {donnees: c1.donnees.slice(0, -8) + 'AAAAAAA='}); try { await C.ouvrirTherapie(abime, 'Lotus-2027'); verif(false, 'données abîmées'); } catch (er) { verif(er.message === 'Code incorrect', 'données modifiées détectées'); }
  try { await C.ouvrirTherapie(null, 'x'); verif(false, 'sans coffre'); } catch (er) { verif(/Aucun suivi/.test(er.message), 'sans coffre : message clair'); }
  const autreSel = C.nouveauSel(), autreCle = await C.cleTherapie('Lotus-2027', autreSel), c3 = await C.chiffrerTherapie(T, autreCle, autreSel);
  verif(c3.sel !== c1.sel && (await C.ouvrirTherapie(c3, 'Lotus-2027')).T.suivis.length === 1, 'même code, autre sel : relu');

  console.log((ko ? '❌' : '✓') + ' ' + ok + ' vérifications HelloAsso et chiffrement réussies' + (ko ? ', ' + ko + ' en échec' : ''));
  process.exit(ko ? 1 : 0);
})();
