'use strict';
/* Banc d'essai de la liaison d'agenda (1.7) : connexion, calendrier dédié, envoi, occupé — avec un faux Google et un faux Outlook */
const path = require('node:path');
const A = require(path.join(__dirname, '..', 'agenda-main.js'));
const F = require(path.join(__dirname, 'agenda-faux.js'));
require(path.join(__dirname, '..', 'app', 'metier.js'));
['metier14', 'sequences', 'metier15', 'metier16', 'metier17'].forEach((f) => require(path.join(__dirname, '..', 'app', f + '.js')));
const C = globalThis.CDS;
let ok = 0, ko = 0;
const verif = (c, m) => { if (c) ok++; else { ko++; console.log('  ✗ ' + m); } };

async function parcours(fournisseur) {
  const faux = F.creer();
  let disque = '';
  const ag = A.creer({fetch: faux.fetch, ouvrir: faux.ouvrir, lire: async () => disque, ecrire: async (t) => { disque = t; }, pause: 0, delai: 5000});
  let r = await ag.connecter(fournisseur);
  verif(!r.ok && /identifiant/.test(r.erreur), fournisseur + ' : refus sans identifiant');
  r = await ag.identifiants(fournisseur === 'google' ? {fournisseur, clientId: 'abc', clientSecret: 'x'} : {fournisseur, clientId: 'pas-un-guid'});
  verif(!r.ok, fournisseur + ' : identifiant mal formé refusé');
  r = await ag.identifiants(fournisseur === 'google' ? {fournisseur, clientId: '123-abc.apps.googleusercontent.com', clientSecret: 'GOCSPX-essai123'} : {fournisseur, clientId: '1a2b3c4d-1234-5678-9abc-def012345678'});
  verif(r.ok, fournisseur + ' : identifiants enregistrés');
  r = await ag.connecter(fournisseur);
  verif(r.ok, fournisseur + ' : connexion ' + (r.erreur || ''));
  verif(/sarah\.exemple@/.test(r.compte || ''), fournisseur + ' : compte lu');
  const st = await ag.statut();
  verif(st.connecte && st.fournisseur === fournisseur && !('jetons' in st) && !JSON.stringify(st).includes('acces-'), fournisseur + ' : statut sans jeton');
  verif(disque.includes('rafr-'), fournisseur + ' : jetons sur le disque (chiffrés par Electron)');
  r = await ag.preparer({nom: C.NOM_AGENDA});
  verif(r.ok && r.cree && r.calendrierId, fournisseur + ' : calendrier dédié créé');
  const cal = r.calendrierId;
  r = await ag.preparer({});
  verif(r.ok && !r.cree && r.calendrierId === cal, fournisseur + ' : calendrier retrouvé sans doublon');
  /* Rendez-vous de l'exemple */
  const d = C.migrer(C.exemple('2026-12-09'));
  const plan = C.planSynchro(d, '2026-12-09', {elements: Object.keys(C.ELEMENTS_AGENDA), noms: false, jours: 60});
  const vers = fournisseur === 'google' ? C.versGoogle : C.versOutlook;
  const ops = plan.diff.creer.map((k) => ({op: 'creer', cle: k, corps: vers(k, plan.voulus[k])}));
  r = await ag.appliquer({ops});
  verif(r.ok && r.resultats.length === ops.length, fournisseur + ' : ' + ops.length + ' rendez-vous créés');
  C.noterSynchro(d, plan, r.resultats, '2026-12-09T10:00:00Z');
  verif(Object.keys(faux.etat.evenements).length === ops.length, fournisseur + ' : tous dans le faux agenda');
  verif(Object.values(faux.etat.evenements).every((e) => e.cal === cal), fournisseur + ' : tous dans le calendrier dédié');
  verif(!Object.values(faux.etat.evenements).some((e) => /Fictive|Exemple/.test(JSON.stringify(e)) && /Séance individuelle —/.test(JSON.stringify(e))), fournisseur + ' : aucun nom envoyé par défaut');
  /* Le contenu du calendrier dédié est relu : rien à refaire, rien en double */
  let l = await ag.lister({du: plan.du, au: plan.au});
  verif(l.ok && l.evenements.length === ops.length && l.evenements.every((e) => plan.voulus[e.cle]), fournisseur + ' : calendrier relu avec les repères');
  let os = C.operationsSynchro(d.agendaSync.liens, plan.voulus, l.evenements);
  verif(os.ops.length === 0, fournisseur + ' : rien à refaire après envoi');
  os = C.operationsSynchro({}, plan.voulus, l.evenements);
  verif(os.ops.every((o) => o.op === 'modifier') && !os.ops.some((o) => o.op === 'creer'), fournisseur + ' : liens perdus (restauration) → mise à jour, pas de doublon');
  /* Modifier puis supprimer */
  const k = Object.keys(plan.voulus).find((x) => x.startsWith('ind:'));
  C.deplacer(d, k, '2026-12-18', '16:00');
  let p2 = C.planSynchro(d, '2026-12-09', {elements: Object.keys(C.ELEMENTS_AGENDA), noms: false, jours: 60});
  verif(p2.diff.modifier.length === 1 && p2.diff.creer.length === 0, fournisseur + ' : une modification à envoyer');
  r = await ag.appliquer({ops: p2.diff.modifier.map((c) => ({op: 'modifier', cle: c, id: d.agendaSync.liens[c].id, corps: vers(c, p2.voulus[c])}))});
  verif(r.ok, fournisseur + ' : modification envoyée');
  const evId = d.agendaSync.liens[k].id;
  verif(JSON.stringify(faux.etat.evenements[evId]).includes('2026-12-18T16:00:00'), fournisseur + ' : nouvelle heure dans l’agenda');
  C.noterSynchro(d, p2, r.resultats);
  d.individuels = d.individuels.filter((x) => 'ind:' + x.id !== k);
  p2 = C.planSynchro(d, '2026-12-09', {elements: Object.keys(C.ELEMENTS_AGENDA), noms: false, jours: 60});
  r = await ag.appliquer({ops: p2.diff.supprimer.map((c) => ({op: 'supprimer', cle: c, id: d.agendaSync.liens[c].id}))});
  verif(r.ok && !faux.etat.evenements[evId], fournisseur + ' : suppression envoyée');
  /* Effacé à la main dans l'agenda : la modification le recrée */
  const k2 = Object.keys(d.agendaSync.liens)[0]; delete faux.etat.evenements[d.agendaSync.liens[k2].id];
  r = await ag.appliquer({ops: [{op: 'modifier', cle: k2, id: d.agendaSync.liens[k2].id, corps: vers(k2, p2.voulus[k2])}]});
  verif(r.ok && r.resultats[0].id && faux.etat.evenements[r.resultats[0].id], fournisseur + ' : rendez-vous effacé à la main recréé');
  /* Occupé */
  r = await ag.occupes({du: '2026-12-14', au: '2026-12-20'});
  verif(r.ok, fournisseur + ' : occupé lu ' + (r.erreur || ''));
  const occ = C.lireOccupes(fournisseur, r.reponse, cal);
  verif(occ.length === 1 && occ[0].debut === '2026-12-15T14:00' && occ[0].fin === (fournisseur === 'google' ? '2026-12-15T15:30' : '2026-12-15T15:30'), fournisseur + ' : heure de Paris ' + JSON.stringify(occ));
  /* Jeton expiré : renouvelé tout seul */
  ag._etat().jetons.expire = 0;
  r = await ag.occupes({du: '2026-12-14', au: '2026-12-20'});
  verif(r.ok, fournisseur + ' : jeton renouvelé');
  /* Panne passagère (429) : nouvel essai */
  faux.etat.pannes.push(429);
  r = await ag.occupes({du: '2026-12-14', au: '2026-12-20'});
  verif(r.ok, fournisseur + ' : 429 puis réussite');
  /* Opérations bizarres */
  r = await ag.appliquer({ops: [{op: 'effacer-tout', cle: 'x'}, {op: 'creer', cle: 'y'}, {op: 'supprimer', cle: 'z'}]});
  verif(!r.ok && r.resultats.length === 3 && r.resultats.every((x) => !x.ok), fournisseur + ' : opérations invalides refusées');
  r = await ag.occupes({du: '2026-12-20', au: '2026-12-14'});
  verif(!r.ok, fournisseur + ' : période à l’envers refusée');
  /* Accès retiré dans le compte : message clair et déconnexion */
  /* 1.24 : visio */
  const corpsV = C.versGoogle('ind:v1', {titre: 'Accompagnement', date: '2026-12-20', debut: '10:00', fin: '11:00', finDate: '2026-12-20', journee: false, lieu: 'En visio', description: 'x'});
  r = await ag.visio({cle: 'ind:v1', corps: corpsV});
  if (fournisseur === 'google') {
    verif(r.ok && /^https:\/\/meet\.google\.com\//.test(r.lien) && r.id && faux.etat.evenements[r.id].extendedProperties.private.carnetCle === 'ind:v1', 'google : visio créée avec le rendez-vous (' + (r.erreur || r.lien) + ')');
    const id1 = r.id, l1 = r.lien;
    r = await ag.visio({cle: 'ind:v1', id: id1, corps: corpsV});
    verif(r.ok && r.id === id1 && r.lien === l1, 'google : rendez-vous existant : le lien est ajouté sans doublon');
    faux.etat.meetLent = true;
    r = await ag.visio({cle: 'ind:v2', corps: corpsV});
    verif(r.ok && /meet\.google\.com/.test(r.lien), 'google : lien en attente puis donné');
    faux.etat.meetLent = false; faux.etat.meetRefus = true;
    r = await ag.visio({cle: 'ind:v3', corps: corpsV});
    verif(!r.ok && /refusé/.test(r.erreur), 'google : refus de Google : message clair');
    faux.etat.meetRefus = false;
    r = await ag.visio({cle: 'ind:v4', id: 'nexistepas', corps: corpsV});
    verif(r.ok && r.id !== 'nexistepas', 'google : rendez-vous effacé à la main : recréé avec sa visio');
    r = await ag.visio({cle: '', corps: corpsV}); verif(!r.ok, 'google : rendez-vous sans repère refusé');
    r = await ag.visio({cle: 'ind:x', corps: {}}); verif(!r.ok, 'google : rendez-vous vide refusé');
  } else verif(!r.ok && /Outlook/.test(r.erreur), 'outlook : visio automatique refusée avec explication');
  faux.etat.rafraichir.clear(); ag._etat().jetons.expire = 0;
  r = await ag.occupes({du: '2026-12-14', au: '2026-12-20'});
  verif(!r.ok && r.deconnecte && /expiré/.test(r.erreur), fournisseur + ' : liaison expirée détectée');
  verif(!(await ag.statut()).connecte, fournisseur + ' : marqué déconnecté');
  await ag.deconnecter();
  verif(!disque.includes('rafr-'), fournisseur + ' : jetons effacés à la déconnexion');
}

(async () => {
  console.log('Liaison d’agenda (faux Google et faux Outlook)');
  await parcours('google');
  await parcours('outlook');
  /* Refus dans le navigateur */
  const faux = F.creer({refuser: true}); let disque = '';
  const ag = A.creer({fetch: faux.fetch, ouvrir: faux.ouvrir, lire: async () => disque, ecrire: async (t) => { disque = t; }, pause: 0, delai: 5000});
  await ag.identifiants({fournisseur: 'outlook', clientId: '1a2b3c4d-1234-5678-9abc-def012345678'});
  const r = await ag.connecter('outlook');
  verif(!r.ok && /refusé/.test(r.erreur), 'refus dans le navigateur : message clair');
  /* Mauvais state : ignoré, puis temps dépassé */
  const ag2 = A.creer({fetch: faux.fetch, ouvrir: async (url) => { const u = new URL(url); require('node:http').get(u.searchParams.get('redirect_uri').replace('localhost', '127.0.0.1') + '/?code=pirate&state=faux', (x) => x.resume()); }, lire: async () => '', ecrire: async () => {}, delai: 400});
  await ag2.identifiants({fournisseur: 'outlook', clientId: '1a2b3c4d-1234-5678-9abc-def012345678'});
  const r2 = await ag2.connecter('outlook');
  verif(!r2.ok && /Temps dépassé/.test(r2.erreur), 'réponse avec un faux « state » ignorée');
  /* Chiffrement impossible : rien n'est gardé à moitié */
  const ag3 = A.creer({fetch: faux.fetch, ouvrir: faux.ouvrir, lire: async () => '', ecrire: async () => { throw new Error('Chiffrement indisponible'); }});
  let r3; try { r3 = await ag3.identifiants({fournisseur: 'outlook', clientId: '1a2b3c4d-1234-5678-9abc-def012345678'}); } catch (e) { r3 = {ok: false, erreur: e.message}; }
  verif(!r3.ok && !(await ag3.statut()).outlook, 'chiffrement impossible : identifiant non gardé en mémoire');
  console.log((ko ? '✗ ' : '✓ ') + ok + ' vérifications réussies' + (ko ? ', ' + ko + ' échec(s)' : ''));
  process.exit(ko ? 1 : 0);
})();
