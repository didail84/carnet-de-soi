'use strict';
/* Pont entre la page et l'ordinateur : seulement les fonctions du socle commun.
   Avec sandbox: true, preload.js ne peut pas charger d'autre fichier : le bloc du socle est copié ici. */
const {contextBridge, ipcRenderer, webUtils} = require('electron');

/* Un chemin vers Soi 1.2 : publication (requêtes limitées au site WordPress et à Meta) et comptes chiffrés */
contextBridge.exposeInMainWorld('carnetWeb', {requete: (q) => ipcRenderer.invoke('carnet:web', q)});
contextBridge.exposeInMainWorld('carnetSecret', {lire: () => ipcRenderer.invoke('carnet:secretLire'), ecrire: (t) => ipcRenderer.invoke('carnet:secretEcrire', t)});

/* Un chemin vers Soi 1.5 : imprimer, scanner (Windows), copier sur une clé USB */
contextBridge.exposeInMainWorld('carnetMateriel', {imprimantes: () => ipcRenderer.invoke('carnet:imprimantes'), imprimer: (html, o) => ipcRenderer.invoke('carnet:imprimer', html, o), pdf: (html, o) => ipcRenderer.invoke('carnet:pdf', html, o), scanner: (o) => ipcRenderer.invoke('carnet:scanner', o), copieCle: (f) => ipcRenderer.invoke('carnet:copieCle', f), capture: () => ipcRenderer.invoke('carnet:capture')});

/* Un chemin vers Soi 1.7 : liaison avec Google Agenda ou Outlook (les jetons restent dans la partie principale, chiffrés) */
contextBridge.exposeInMainWorld('carnetHelloAsso', {
  statut: () => ipcRenderer.invoke('carnet:haStatut'), identifiants: (o) => ipcRenderer.invoke('carnet:haIdentifiants', o), effacer: () => ipcRenderer.invoke('carnet:haEffacer'),
  tester: () => ipcRenderer.invoke('carnet:haTester'), commandes: (o) => ipcRenderer.invoke('carnet:haCommandes', o), paiement: (c) => ipcRenderer.invoke('carnet:haPaiement', c),
  etatPaiement: (o) => ipcRenderer.invoke('carnet:haEtatPaiement', o), ouvrir: (u) => ipcRenderer.invoke('carnet:haOuvrir', {url: u})
});
/* 1.16 : la fenêtre prévient la page avant de se fermer ; la page sauvegarde puis répond */
let surFermeture = null;
ipcRenderer.on('carnet:avantFermeture', () => {
  Promise.resolve().then(() => (surFermeture ? surFermeture() : null)).catch(() => null).then(() => ipcRenderer.send('carnet:fermetureOk'));
});
contextBridge.exposeInMainWorld('carnetFermeture', {surFermeture: (fn) => { if (typeof fn === 'function') surFermeture = fn; }});
contextBridge.exposeInMainWorld('carnetFenetre', {
  banc: process.argv.includes('--carnet-banc'),
  mode: (m) => ipcRenderer.invoke('carnet:modeFenetre', m),
  pleinEcran: (x) => ipcRenderer.invoke('carnet:pleinEcran', x),
  raccourcis: (action, ou) => ipcRenderer.invoke('carnet:raccourcis', action, ou),
  surPleinEcran: (f) => { ipcRenderer.removeAllListeners('carnet:etatPleinEcran'); ipcRenderer.on('carnet:etatPleinEcran', (_e, v) => f(!!v)); }
});
contextBridge.exposeInMainWorld('carnetVideos', {
  chemin: (fichier) => { try { return webUtils.getPathForFile(fichier); } catch (e) { return ''; } },
  importer: (o) => ipcRenderer.invoke('carnet:videoImporter', o),
  ecrire: (o) => ipcRenderer.invoke('carnet:videoEcrire', o),
  supprimer: (f) => ipcRenderer.invoke('carnet:videoSupprimer', f),
  infos: () => ipcRenderer.invoke('carnet:videoInfos'),
  copier: () => ipcRenderer.invoke('carnet:videoCopier'),
  montrer: (f) => ipcRenderer.invoke('carnet:videoMontrer', f),
  site: (o) => ipcRenderer.invoke('carnet:videoSite', o),
  drive: (o) => ipcRenderer.invoke('carnet:gsDeposerVideo', o)
});
contextBridge.exposeInMainWorld('carnetRecup', {
  recuperer: (o) => ipcRenderer.invoke('carnet:recuperer', o)
});
contextBridge.exposeInMainWorld('carnetMeteo', {
  position: (nom) => ipcRenderer.invoke('carnet:meteoPosition', nom),
  previsions: (o) => ipcRenderer.invoke('carnet:meteoPrevisions', o)
});
contextBridge.exposeInMainWorld('carnetAnnuaire', {
  communes: (dep) => ipcRenderer.invoke('carnet:annuaireCommunes', dep),
  mairie: (o) => ipcRenderer.invoke('carnet:annuaireMairie', o)
});
contextBridge.exposeInMainWorld('carnetGSheet', {
  statut: () => ipcRenderer.invoke('carnet:gsStatut'), identifiants: (o) => ipcRenderer.invoke('carnet:gsIdentifiants', o),
  connecter: (o) => ipcRenderer.invoke('carnet:gsConnecter', o), annuler: () => ipcRenderer.invoke('carnet:gsAnnuler'),
  deconnecter: () => ipcRenderer.invoke('carnet:gsDeconnecter'), effacer: () => ipcRenderer.invoke('carnet:gsEffacer'),
  infos: (o) => ipcRenderer.invoke('carnet:gsInfos', o), lire: (o) => ipcRenderer.invoke('carnet:gsLire', o), ecrirePlaces: (o) => ipcRenderer.invoke('carnet:gsEcrirePlaces', o),
  envoyerMail: (o) => ipcRenderer.invoke('carnet:gsEnvoyerMail', o), deposer: (o) => ipcRenderer.invoke('carnet:gsDeposer', o), reponsesMail: (o) => ipcRenderer.invoke('carnet:gsReponsesMail', o),
  gaProprietes: () => ipcRenderer.invoke('carnet:gsGaProprietes'), gaRapport: (o) => ipcRenderer.invoke('carnet:gsGaRapport', o)
});
contextBridge.exposeInMainWorld('carnetAgenda', {
  statut: () => ipcRenderer.invoke('carnet:agendaStatut'),
  identifiants: (o) => ipcRenderer.invoke('carnet:agendaIdentifiants', o),
  connecter: (f) => ipcRenderer.invoke('carnet:agendaConnecter', {fournisseur: f}),
  annuler: () => ipcRenderer.invoke('carnet:agendaAnnuler'),
  deconnecter: () => ipcRenderer.invoke('carnet:agendaDeconnecter'),
  preparer: (o) => ipcRenderer.invoke('carnet:agendaPreparer', o),
  appliquer: (o) => ipcRenderer.invoke('carnet:agendaAppliquer', o),
  lister: (o) => ipcRenderer.invoke('carnet:agendaLister', o),
  occupes: (o) => ipcRenderer.invoke('carnet:agendaOccupes', o),
  visio: (o) => ipcRenderer.invoke('carnet:agendaVisio', o)
});

/* Socle 3.0 : sauvegardes sur le disque, base commune, liens entre logiciels */
contextBridge.exposeInMainWorld('socleDisque', {
  electron: true,
  listerSauvegardes: (l) => ipcRenderer.invoke('socle:listerSauvegardes', l),
  ecrireSauvegarde: (l, f, t, m) => ipcRenderer.invoke('socle:ecrireSauvegarde', l, f, t, m),
  lireSauvegarde: (l, id) => ipcRenderer.invoke('socle:lireSauvegarde', l, id),
  supprimerSauvegarde: (l, id) => ipcRenderer.invoke('socle:supprimerSauvegarde', l, id),
  copierVers: (d, l, f, t) => ipcRenderer.invoke('socle:copierVers', d, l, f, t),
  choisirDossier: () => ipcRenderer.invoke('socle:choisirDossier'),
  infoDossierSauvegardes: (l) => ipcRenderer.invoke('socle:infoDossierSauvegardes', l),
  choisirDossierSauvegardes: (l) => ipcRenderer.invoke('socle:choisirDossierSauvegardes', l),
  dossierSauvegardesDefaut: (l) => ipcRenderer.invoke('socle:dossierSauvegardesDefaut', l),
  essaiDossierSauvegardes: (l, d) => ipcRenderer.invoke('socle:essaiDossierSauvegardes', l, d),
  lireBase: () => ipcRenderer.invoke('socle:lireBase'),
  ecrireBase: (t) => ipcRenderer.invoke('socle:ecrireBase', t),
  enregistrerSous: (n, c) => ipcRenderer.invoke('socle:enregistrerSous', n, c),
  ouvrirExterne: (u) => ipcRenderer.invoke('socle:ouvrirExterne', u),
  notifier: (t, x) => ipcRenderer.invoke('socle:notifier', t, x),
  ouvrirLien: (u) => ipcRenderer.invoke('socle:ouvrirLien', u),
  surLien: (fn) => ipcRenderer.on('socle:lien', (e, url) => fn(url)),
  lireCommun: (n) => ipcRenderer.invoke('socle:lireCommun', n),
  ecrireCommun: (n, t) => ipcRenderer.invoke('socle:ecrireCommun', n, t),
  deposer: (d, f, t) => ipcRenderer.invoke('socle:deposer', d, f, t),
  relever: (d) => ipcRenderer.invoke('socle:relever', d),
  jeter: (d, f) => ipcRenderer.invoke('socle:jeter', d, f),
  infoAppli: () => ipcRenderer.invoke('socle:infoAppli'),
  lancer: (e) => ipcRenderer.invoke('socle:lancer', e),
  ranger: (o) => ipcRenderer.invoke('socle:ranger', o),
  bornes: () => ipcRenderer.invoke('socle:bornes'),
  placer: (b) => ipcRenderer.invoke('socle:placer', b),
  derniereVersion: (d) => ipcRenderer.invoke('socle:derniereVersion', d),
  espaceDisque: () => ipcRenderer.invoke('socle:espaceDisque'),
  toutCopier: () => ipcRenderer.invoke('socle:toutCopier')
});
