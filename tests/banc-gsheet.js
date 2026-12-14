'use strict';
/* Banc d'essai de la liaison Google Sheet (1.13) : connexion, lecture, droits, écriture des places — avec un faux Google */
const path = require('node:path');
const GSM = require(path.join(__dirname, '..', 'gsheet-main.js'));
const F = require(path.join(__dirname, 'gsheet-faux.js'));
['metier', 'metier14', 'sequences', 'metier15', 'metier16', 'metier17', 'metier18', 'fiches', 'pictos', 'livres', 'yoga', 'metier19', 'metier111', 'metier112', 'metier113'].forEach((f) => require(path.join(__dirname, '..', 'app', f + '.js')));
const C = globalThis.CDS;
let ok = 0, ko = 0;
const verif = (c, m) => { if (c) ok++; else { ko++; console.log('  ✗ ' + m); } };

async function main() {
  const faux = F.creer();
  let disque = '', agenda = null;
  const gs = GSM.creer({fetch: faux.fetch, ouvrir: faux.ouvrir, lire: async () => disque, ecrire: async (t) => { disque = t; }, pause: 0, delai: 5000, identifiantsAgenda: async () => agenda, cheminVideo: (f) => { if (!/^v-[a-z0-9]{6,40}\.(mp4|webm|mov|m4v)$/.test(String(f || ''))) throw new Error('Nom de vidéo incorrect'); return '/videos/' + f; }, lireFichier: async (f) => { if (f === '/videos/v-abcdef1.mp4') return Buffer.alloc(5000, 7); throw new Error('absent'); }});
  let r = await gs.connecter({});
  verif(!r.ok && /identifiant/.test(r.erreur), 'refus sans identifiant');
  r = await gs.identifiants({clientId: 'abc', clientSecret: 'GOCSPX-essai123'}); verif(!r.ok, 'identifiant mal formé refusé');
  r = await gs.identifiants({clientId: '123-abc.apps.googleusercontent.com', clientSecret: 'x'}); verif(!r.ok, 'secret trop court refusé');
  r = await gs.identifiants({reprendreAgenda: true}); verif(!r.ok && /agenda/.test(r.erreur), 'reprendre l’agenda : rien à reprendre');
  agenda = {clientId: '999-agenda.apps.googleusercontent.com', clientSecret: 'GOCSPX-agenda99'};
  let st = await gs.statut(); verif(st.agendaDisponible && !st.configure, 'identifiants de l’agenda proposés');
  r = await gs.identifiants({reprendreAgenda: true}); verif(r.ok, 'identifiants repris de l’agenda');
  r = await gs.lire({id: F.ID}); verif(!r.ok && r.deconnecte, 'lecture refusée avant la connexion');
  r = await gs.connecter({});
  verif(r.ok && r.compte === 'sarah.exemple@gmail.com' && r.ecriture === false, 'connexion en lecture seule ' + (r.erreur || ''));
  verif(faux.E.appels.includes('ouvrir accounts.google.com'), 'navigateur ouvert sur Google');
  st = await gs.statut();
  verif(st.connecte && !st.ecriture && !JSON.stringify(st).includes('acces-') && !JSON.stringify(st).includes('GOCSPX'), 'statut sans jeton ni secret');
  verif(disque.includes('rafr-') && disque.includes('GOCSPX-agenda99'), 'jetons et secret dans le fichier chiffré seulement');
  r = await gs.infos({id: F.ID}); verif(r.ok && r.titre === 'Inscriptions yoga' && r.onglets.length === 2, 'titre et onglets lus');
  r = await gs.infos({id: 'pas-un-id'}); verif(!r.ok && /invalide/.test(r.erreur), 'identifiant de feuille invalide refusé');
  r = await gs.infos({id: 'Z'.repeat(30)}); verif(!r.ok && /introuvable/.test(r.erreur), 'feuille inconnue : message clair');
  r = await gs.lire({id: F.ID}); verif(r.ok && r.onglet === 'Réponses au formulaire 1' && r.valeurs.length === 4, 'premier onglet lu par défaut');
  r = await gs.lire({id: F.ID, onglet: 'Inexistant'}); verif(!r.ok && /Onglet introuvable/.test(r.erreur), 'onglet inconnu : message clair');
  r = await gs.lire({id: F.ID, onglet: 'a:b'}); verif(!r.ok && /invalide/.test(r.erreur), 'nom d’onglet dangereux refusé');
  /* Du tableau lu aux réservations */
  const auj = '2026-12-11', d = C.migrer(C.exemple(auj));
  r = await gs.lire({id: F.ID});
  const an = C.analyserFeuille(r.valeurs, C.reglages(d).gsheet, auj), plan = C.planFeuille(d, an, auj);
  verif(an.format === 'lignes' && an.inscriptions.length === 3, 'feuille reconnue : 3 inscriptions');
  verif(plan.nouvelles.length === 2 && plan.aVerifier.length === 1 && plan.aVerifier[0].ins.nomComplet === 'Nouvelle Élève', '2 reconnues, 1 à vérifier');
  const res = C.appliquerFeuille(d, plan, {personnes: {[plan.aVerifier[0].cle]: 'nouveau'}}, Date.parse('2026-12-11T10:00:00Z'), auj);
  verif(res.reservees === 3 && res.crees === 1, '3 réservations, 1 fiche créée');
  /* Écriture : refusée en lecture seule */
  const places = C.tableauPlaces(d, auj, 1, Date.parse('2026-12-11T17:05:00'));
  r = await gs.ecrirePlaces({id: F.ID, onglet: 'Places – Un chemin vers Soi', valeurs: places}); verif(!r.ok && /lecture/.test(r.erreur), 'écriture refusée en lecture seule');
  /* Connexion avec écriture, mais Google ne donne que la lecture */
  faux.E.limiterLecture = true;
  r = await gs.connecter({ecriture: true}); verif(r.ok && r.ecriture === false, 'écriture demandée mais refusée par le compte : signalé');
  faux.E.limiterLecture = false;
  r = await gs.connecter({ecriture: true}); verif(r.ok && r.ecriture === true, 'connexion avec écriture des places');
  r = await gs.ecrirePlaces({id: F.ID, onglet: 'Réponses au formulaire 1', ongletSource: 'Réponses au formulaire 1', valeurs: places}); verif(!r.ok && /différent/.test(r.erreur), 'jamais dans l’onglet des inscriptions');
  r = await gs.ecrirePlaces({id: F.ID, onglet: 'Places – Un chemin vers Soi', valeurs: [['x'.repeat(5)]].concat(new Array(500).fill(['a']))}); verif(!r.ok, 'tableau trop grand refusé');
  r = await gs.ecrirePlaces({id: F.ID, onglet: 'Places – Un chemin vers Soi', ongletSource: 'Réponses au formulaire 1', valeurs: places});
  verif(r.ok && r.cree, 'onglet des places créé et rempli ' + (r.erreur || ''));
  const ecrit = faux.E.feuilles[F.ID].onglets['Places – Un chemin vers Soi'];
  verif(ecrit && ecrit.length === places.length && ecrit[1][6] === places[1][6] && ecrit[1][6] === '13 places', 'places écrites (13 places lundi : 14 moins la réservation de Claire)');
  verif(faux.E.feuilles[F.ID].onglets['Réponses au formulaire 1'].length === 4, 'les réponses de Sarah ne sont pas touchées');
  r = await gs.ecrirePlaces({id: F.ID, onglet: 'Places – Un chemin vers Soi', ongletSource: 'Réponses au formulaire 1', valeurs: [['=HYPERLINK("http://x")']]});
  verif(r.ok && faux.E.feuilles[F.ID].onglets['Places – Un chemin vers Soi'][0][0] === '=HYPERLINK("http://x")' && faux.E.appels.some((a) => /PUT/.test(a)), 'écriture brute (RAW) : jamais de formule exécutée');
  /* 1.14 : Gmail et Google Drive */
  const xlsx = Buffer.from('PK fichier excel de test').toString('base64');
  r = await gs.envoyerMail({destinataires: ['a@exemple.fr'], sujet: 'x', texte: 'y'}); verif(!r.ok && /Gmail n’est pas relié/.test(r.erreur), 'mail refusé sans droit d’envoi');
  r = await gs.deposerFichier({nom: 'a.xlsx', base64: xlsx}); verif(!r.ok && /Drive n’est pas relié/.test(r.erreur), 'Drive refusé sans droit');
  r = await gs.connecter({ecriture: true, mail: true, drive: true}); verif(r.ok && r.mail && r.drive && r.ecriture, 'compte relié avec mail et Drive');
  verif(faux.E.appels.filter((x) => /ouvrir/.test(x)).length >= 1, 'consentement demandé dans le navigateur');
  const dest = ['claire@exemple.fr', 'CLAIRE@exemple.fr', 'pas-un-mail', 'marc@exemple.fr'].concat(Array.from({length: 60}, (_, i) => 'eleve' + i + '@exemple.fr'));
  r = await gs.envoyerMail({destinataires: dest, sujet: 'Cours annulé — lundi', texte: 'Bonjour à tous,\nle cours est annulé.', pieces: [{nom: 'Places.xlsx', base64: xlsx}]});
  verif(r.ok && r.envoyes === 62 && r.ignores === 2, '62 adresses envoyées, doublon et adresse invalide écartés ' + JSON.stringify(r));
  verif(faux.E.mails.length === 2, 'deux paquets (50 + 12) : chacun en copie cachée');
  const m1 = faux.E.mails[0];
  verif(/^To: sarah\.exemple@gmail\.com\r\n/.test(m1) && /Bcc: claire@exemple\.fr, marc@exemple\.fr/.test(m1) && !/^To:.*claire/m.test(m1), 'destinataires en copie cachée, copie à Sarah');
  verif(m1.includes('Subject: =?UTF-8?B?' + Buffer.from('Cours annulé — lundi').toString('base64') + '?=') && m1.includes('spreadsheetml.sheet') && m1.includes('filename="=?UTF-8?B?'), 'objet accentué encodé, pièce Excel jointe');
  r = await gs.envoyerMail({destinataires: ['a@b.fr'], sujet: 'x', texte: 'y', pieces: [{nom: 'virus.exe', base64: 'AAAA'}]}); verif(!r.ok && /refusé/.test(r.erreur), 'pièce .exe refusée');
  r = await gs.envoyerMail({destinataires: ['a@b.fr'], sujet: 'x', texte: 'y', pieces: [{nom: 'gros.xlsx', base64: 'A'.repeat(12 * 1024 * 1024)}]}); verif(!r.ok && /trop grosse/.test(r.erreur), 'pièce trop grosse refusée');
  r = await gs.envoyerMail({destinataires: ['a@b.fr'], sujet: '', texte: 'y'}); verif(!r.ok && /objet/.test(r.erreur), 'objet vide refusé');
  r = await gs.envoyerMail({destinataires: ['a@b.fr\r\nBcc: pirate@x.fr'], sujet: 'x', texte: 'y'}); verif(!r.ok, 'adresse piégée (retour à la ligne) refusée');
  r = await gs.envoyerMail({destinataires: ['a@b.fr'], sujet: 'x\r\nBcc: pirate@x.fr', texte: 'y'}); verif(r.ok && !/^Bcc: pirate/m.test(faux.E.mails[faux.E.mails.length - 1]), 'objet piégé neutralisé');
  faux.E.limiteMails = faux.E.mails.length + 1;
  r = await gs.envoyerMail({destinataires: dest, sujet: 'x', texte: 'y'}); verif(r.envoyes === 50 && /arrêté après 50/.test(r.erreur), 'limite du jour : envoi arrêté, le nombre déjà envoyé est dit');
  delete faux.E.limiteMails;
  r = await gs.deposerFichier({nom: 'Places des cours.xlsx', base64: xlsx});
  verif(r.ok && /^https:\/\/drive\.google\.com\/file\/d\/f1\//.test(r.lien) && faux.E.drive.f1.public && faux.E.drive.f1.nom === 'Places des cours.xlsx', 'fichier déposé sur Drive et partagé en lecture');
  r = await gs.deposerFichier({nom: '../x.xlsx', base64: xlsx}); verif(!r.ok, 'nom de fichier dangereux refusé');
  /* 1.23 : vidéo déposée sur Drive (envoi reprenable) */
  r = await gs.deposerVideo({fichier: 'v-abcdef1.mp4', nom: 'Le chat / la vache'});
  const fv = r.id && faux.E.drive[r.id];
  verif(r.ok && fv && fv.public && fv.taille === 5000 && fv.type === 'video/mp4' && fv.nom === 'Le chat   la vache.mp4', 'vidéo déposée sur Drive (reprenable) et partagée');
  r = await gs.deposerVideo({fichier: '../../etc/passwd'}); verif(!r.ok && /incorrect/.test(r.erreur), 'nom de vidéo dangereux refusé');
  r = await gs.deposerVideo({fichier: 'v-zzzzzz9.mp4'}); verif(!r.ok && /introuvable/.test(r.erreur), 'vidéo absente : message clair');
  st = await gs.statut(); verif(st.mail && st.drive, 'statut : mail et Drive');
  /* 1.15 : réponses aux mails (en-têtes seulement) */
  r = await gs.reponsesMail({fils: ['abc123']}); verif(!r.ok && /pas autorisé/.test(r.erreur), 'repérage des réponses refusé sans droit');
  r = await gs.connecter({mail: true, drive: true, reponses: true}); verif(r.ok && r.reponses, 'compte relié avec le repérage des réponses');
  r = await gs.envoyerMail({destinataires: ['claire@exemple.fr', 'marc@exemple.fr'], sujet: 'Stage', texte: 'Venez !'});
  verif(r.ok && r.fils.length === 1, 'envoi : identifiant du fil gardé');
  const fil = r.fils[0];
  faux.E.fils[fil].push({from: 'Claire Fictive <Claire@Exemple.fr>', t: Date.parse('2026-12-12T09:30:00Z')}, {from: 'sarah.exemple@gmail.com', t: Date.parse('2026-12-12T10:00:00Z')});
  r = await gs.reponsesMail({fils: [fil, '0123456789abcdef', '../x', fil]});
  verif(r.ok && r.reponses.length === 1 && r.reponses[0].de === 'claire@exemple.fr' && r.reponses[0].date === '2026-12-12T09:30:00.000Z', 'réponse de Claire repérée (sans le message de Sarah)');
  verif(faux.E.appels.filter((x) => /threads\/0123456789abcdef/.test(x)).length === 1 && !faux.E.appels.some((x) => /threads\/\.\./.test(x)), 'fil inconnu ignoré, identifiant piégé jamais envoyé');
  /* 1.18 : Google Analytics (lecture seule, rapports fixés) */
  r = await gs.gaProprietes(); verif(!r.ok && /pas autorisé/.test(r.erreur), 'Google Analytics refusé sans droit');
  st = await gs.statut();
  r = await gs.connecter({ecriture: st.ecriture, mail: st.mail, drive: st.drive, reponses: st.reponses, analytics: true});
  verif(r.ok && r.analytics && r.reponses === st.reponses && r.mail === st.mail, 'Google Analytics autorisé sans perdre les autres droits');
  r = await gs.gaProprietes(); verif(r.ok && r.proprietes.length === 1 && r.proprietes[0].id === 'properties/123456', 'propriétés lues (adresse mal formée écartée)');
  r = await gs.gaRapport({propriete: 'properties/123456', type: 'jours', du: '2026-12-01', au: '2026-12-10'}); verif(r.ok && r.lignes.length === 10 && r.lignes[0].d[0] === '20261201' && r.lignes[0].m[0] === 10, 'rapport des jours');
  r = await gs.gaRapport({propriete: 'properties/123456', type: 'appareils', du: '2026-12-01', au: '2026-12-10'}); verif(r.ok && r.lignes[0].d[0] === 'mobile', 'rapport des appareils');
  r = await gs.gaRapport({propriete: 'properties/123456; DROP', type: 'jours', du: '2026-12-01', au: '2026-12-10'}); verif(!r.ok && /Propriété/.test(r.erreur), 'propriété dangereuse refusée');
  r = await gs.gaRapport({propriete: 'properties/123456', type: 'userEmail', du: '2026-12-01', au: '2026-12-10'}); verif(!r.ok && /inconnu/.test(r.erreur), 'rapport non prévu refusé');
  r = await gs.gaRapport({propriete: 'properties/123456', type: 'jours', du: '2026-12-10', au: '2026-12-01'}); verif(!r.ok && /Période/.test(r.erreur), 'période à l’envers refusée');
  r = await gs.gaRapport({propriete: 'properties/123456', type: 'jours', du: '2026-02-30', au: '2026-03-01'}); verif(!r.ok, 'date impossible refusée');
  r = await gs.gaRapport({propriete: 'properties/999', type: 'jours', du: '2026-12-01', au: '2026-12-02'}); verif(!r.ok && /refuse l’accès/.test(r.erreur), 'propriété d’un autre compte : message clair');
  verif((await gs.statut()).analytics === true, 'statut : Google Analytics');
  /* Jeton expiré puis renouvelé ; liaison révoquée */
  gs._etat().jetons.expire = 0;
  r = await gs.lire({id: F.ID}); verif(r.ok, 'jeton renouvelé tout seul');
  faux.E.pannes.push(429);
  r = await gs.lire({id: F.ID}); verif(r.ok, 'trop de demandes : nouvel essai');
  faux.E.pannes.push(500, 500, 500);
  r = await gs.lire({id: F.ID}); verif(!r.ok && /ne répond pas/.test(r.erreur), 'Google en panne : message clair');
  faux.E.pannes.length = 0;
  faux.E.rafraichir = {}; gs._etat().jetons.expire = 0;
  r = await gs.lire({id: F.ID}); verif(!r.ok && r.deconnecte && /expiré/.test(r.erreur), 'liaison expirée : il faut relier de nouveau');
  r = await gs.connecter({}); r = await gs.deconnecter(); st = await gs.statut();
  verif(st.analytics === false, 'déconnexion : Google Analytics retiré');
  verif(r.ok && !st.connecte && st.configure, 'déconnexion (identifiants gardés)');
  await gs.effacer(); st = await gs.statut(); verif(!st.configure && !disque.includes('GOCSPX'), 'tout effacé');
  /* Refus dans le navigateur */
  const f2 = F.creer({refuser: true}); let d2 = '';
  const g2 = GSM.creer({fetch: f2.fetch, ouvrir: f2.ouvrir, lire: async () => d2, ecrire: async (t) => { d2 = t; }, pause: 0, delai: 5000});
  await g2.identifiants({clientId: '123-abc.apps.googleusercontent.com', clientSecret: 'GOCSPX-essai123'});
  r = await g2.connecter({}); verif(!r.ok && /refusé/.test(r.erreur), 'refus dans le navigateur : rien n’est relié');
  /* Hors ligne */
  const g3 = GSM.creer({fetch: async (u) => { if (/token/.test(u)) return f2.fetch(u, arguments[1]); throw new Error('ENOTFOUND'); }, ouvrir: f2.ouvrir, lire: async () => JSON.stringify({identifiants: {clientId: 'a.apps.googleusercontent.com', clientSecret: 'GOCSPX-12345'}, jetons: {acces: 'z', rafraichir: 'y', expire: Date.now() + 1e6}}), ecrire: async () => {}, pause: 0});
  r = await g3.lire({id: F.ID}); verif(!r.ok && /Pas de connexion/.test(r.erreur), 'hors ligne : message clair');
  /* Deux demandes en même temps au démarrage : les identifiants ne doivent pas être perdus (1.14) */
  let d4 = ''; const g4 = GSM.creer({fetch: faux.fetch, ouvrir: faux.ouvrir, lire: () => new Promise((ok2) => setTimeout(() => ok2(d4), 30)), ecrire: async (x) => { d4 = x; }, pause: 0});
  await Promise.all([g4.statut(), g4.identifiants({clientId: '1-a.apps.googleusercontent.com', clientSecret: 'GOCSPX-12345678'}), g4.statut()]);
  verif((await g4.statut()).configure && d4.includes('GOCSPX-12345678'), 'lectures simultanées : identifiants gardés');
  const A2 = require(path.join(__dirname, '..', 'agenda-main.js')), H2 = require(path.join(__dirname, '..', 'helloasso-main.js'));
  let d5 = ''; const a5 = A2.creer({fetch: faux.fetch, ouvrir: faux.ouvrir, lire: () => new Promise((ok2) => setTimeout(() => ok2(d5), 30)), ecrire: async (x) => { d5 = x; }});
  await Promise.all([a5.statut(), a5.identifiants({fournisseur: 'google', clientId: '1-a.apps.googleusercontent.com', clientSecret: 'GOCSPX-12345678'}), a5.statut()]);
  verif((await a5.statut()).google, 'agenda : lectures simultanées sans perte');
  console.log((ko ? '❌ ' : '✓ ') + ok + ' vérifications Google Sheet réussies' + (ko ? ', ' + ko + ' en échec' : ''));
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
