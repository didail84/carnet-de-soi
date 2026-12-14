/*
 * Un chemin vers Soi — 1.23.0 : vidéothèque (partie « main »)
 *  - les vidéos sont rangées dans Documents › Un chemin vers Soi › Vidéos (pas dans la sauvegarde : trop lourdes) ;
 *  - lecture par l'adresse app://…/__videos/<fichier> avec prise en charge des « Range » (avance rapide, ralenti) ;
 *  - import d'un fichier choisi, écriture d'une vidéo enregistrée dans le logiciel, suppression, place libre, copie sur clé USB ;
 *  - envoi d'une vidéo sur le site WordPress (médiathèque) ; le dépôt sur Google Drive est dans gsheet-main.js.
 * Noms de fichiers contrôlés : v-<lettres et chiffres>.<mp4|webm|mov|m4v>. Essai : CARNET_VIDEOS_DOSSIER=<dossier>.
 */
'use strict';
const path = require('node:path');
const fsp = require('node:fs/promises');
const fsSync = require('node:fs');
const crypto = require('node:crypto');
const EXT = {mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm'};
const NOM = /^v-[a-z0-9]{6,40}\.(mp4|m4v|mov|webm)$/;
const MAX = 4 * 1024 * 1024 * 1024;
function creer(dep) {
  const dossier = () => process.env.CARNET_VIDEOS_DOSSIER || path.join(dep.app.getPath('documents'), 'Un chemin vers Soi', 'Vidéos');
  function chemin(fichier) {
    if (!NOM.test(String(fichier || ''))) throw new Error('Nom de vidéo incorrect');
    return path.join(dossier(), fichier);
  }
  const nouveauNom = (ext) => 'v-' + Date.now().toString(36) + crypto.randomBytes(4).toString('hex') + '.' + ext;
  async function pret() { await fsp.mkdir(dossier(), {recursive: true}); }
  async function importer(o) {
    const src = String((o && o.chemin) || '');
    if (!src || !path.isAbsolute(src)) return {ok: false, erreur: 'Fichier introuvable'};
    const ext = (path.extname(src).slice(1) || '').toLowerCase();
    if (!EXT[ext]) return {ok: false, erreur: 'Format non pris en charge : vidéos MP4, MOV, M4V ou WebM'};
    let st; try { st = await fsp.stat(src); } catch (e) { return {ok: false, erreur: 'Fichier introuvable'}; }
    if (!st.isFile()) return {ok: false, erreur: 'Ce n’est pas un fichier'};
    if (st.size > MAX) return {ok: false, erreur: 'Vidéo trop lourde (plus de 4 Go)'};
    if (st.size < 1000) return {ok: false, erreur: 'Fichier vide ou abîmé'};
    await pret(); const f = nouveauNom(ext);
    await fsp.copyFile(src, chemin(f));
    return {ok: true, fichier: f, taille: st.size, origine: path.basename(src).slice(0, 120)};
  }
  async function ecrire(o) {
    const ext = String((o && o.ext) || '').toLowerCase();
    if (!EXT[ext]) return {ok: false, erreur: 'Format inconnu'};
    const b = o && o.octets ? Buffer.from(o.octets) : null;
    if (!b || b.length < 1000) return {ok: false, erreur: 'Vidéo vide'};
    if (b.length > MAX) return {ok: false, erreur: 'Vidéo trop lourde'};
    await pret(); const f = nouveauNom(ext);
    await fsp.writeFile(chemin(f), b);
    return {ok: true, fichier: f, taille: b.length};
  }
  async function supprimer(f) { try { await fsp.unlink(chemin(f)); return {ok: true}; } catch (e) { return {ok: e.code === 'ENOENT', erreur: e.code === 'ENOENT' ? '' : 'Suppression impossible'}; } }
  async function infos() {
    await pret(); let fichiers = [];
    try { fichiers = (await fsp.readdir(dossier())).filter((n) => NOM.test(n)); } catch (e) { fichiers = []; }
    const l = []; for (const n of fichiers) { try { l.push({fichier: n, taille: (await fsp.stat(chemin(n))).size}); } catch (e) { /* disparu */ } }
    let libre = null; try { const s = await fsp.statfs(dossier()); libre = s.bavail * s.bsize; } catch (e) { libre = null; }
    return {ok: true, dossier: dossier(), fichiers: l, libre};
  }
  async function copierVers(cible) {
    if (!cible) return {ok: false, erreur: 'Aucun dossier choisi'};
    const dest = path.join(cible, 'Un chemin vers Soi - vidéos');
    await fsp.mkdir(dest, {recursive: true});
    const l = (await infos()).fichiers; let copies = 0, deja = 0;
    for (const x of l) {
      const d = path.join(dest, x.fichier);
      try { const s = await fsp.stat(d); if (s.size === x.taille) { deja++; continue; } } catch (e) { /* à copier */ }
      await fsp.copyFile(chemin(x.fichier), d); copies++;
    }
    return {ok: true, copies, deja, dossier: dest};
  }
  /* Lecture avec « Range » : le lecteur peut avancer, revenir, ralentir sans tout charger */
  async function servir(req, fichier) {
    let f; try { f = chemin(fichier); } catch (e) { return new Response('Interdit', {status: 403}); }
    let st; try { st = await fsp.stat(f); } catch (e) { return new Response('Introuvable', {status: 404}); }
    const type = EXT[path.extname(f).slice(1)], r = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
    const flux = (a, b) => require('node:stream').Readable.toWeb(fsSync.createReadStream(f, {start: a, end: b}));
    if (!r) return new Response(flux(0, st.size - 1), {status: 200, headers: {'Content-Type': type, 'Content-Length': String(st.size), 'Accept-Ranges': 'bytes'}});
    let a = r[1] === '' ? Math.max(0, st.size - (+r[2] || 0)) : +r[1], b = r[1] !== '' && r[2] !== '' ? Math.min(+r[2], st.size - 1) : st.size - 1;
    if (r[1] !== '' && r[2] === '') b = Math.min(st.size - 1, a + 8 * 1024 * 1024 - 1);
    if (!(a <= b) || a >= st.size) return new Response('', {status: 416, headers: {'Content-Range': 'bytes */' + st.size}});
    return new Response(flux(a, b), {status: 206, headers: {'Content-Type': type, 'Content-Length': String(b - a + 1), 'Content-Range': 'bytes ' + a + '-' + b + '/' + st.size, 'Accept-Ranges': 'bytes'}});
  }
  /* Envoi dans la médiathèque WordPress (mot de passe d'application déjà enregistré pour les publications) */
  async function versSite(o) {
    o = o || {};
    if (!o.url || !/^https:\/\/[^/]+\/(.+\/)?wp-json\/wp\/v2\/media$/.test(o.url) || (dep.adressePermise && !dep.adressePermise(o.url))) return {ok: false, erreur: 'Adresse du site non permise'};
    if (!/^Basic [A-Za-z0-9+/=]{4,400}$/.test(String(o.auth || ''))) return {ok: false, erreur: 'Mot de passe du site manquant'};
    let f; try { f = chemin(o.fichier); } catch (e) { return {ok: false, erreur: e.message}; }
    const nom = String(o.nom || 'video').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').slice(0, 60) + path.extname(f);
    try {
      const corps = await fsp.readFile(f);
      const r = await (dep.fetch || dep.net.fetch)(o.url, {method: 'POST', headers: {Authorization: o.auth, 'Content-Type': EXT[path.extname(f).slice(1)], 'Content-Disposition': 'attachment; filename="' + nom + '"'}, body: corps});
      const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) { j = {}; }
      if (!r.ok) return {ok: false, erreur: r.status === 401 || r.status === 403 ? 'Le site refuse : vérifiez le mot de passe d’application (Réglages › Publication)' : r.status === 413 ? 'Vidéo trop lourde pour le site (limite de l’hébergeur)' : 'Le site a répondu une erreur (' + r.status + ')'};
      return {ok: true, lien: j.source_url || j.link || '', id: j.id};
    } catch (e) { return {ok: false, erreur: 'Pas de connexion au site : ' + e.message}; }
  }
  return {dossier, chemin, importer, ecrire, supprimer, infos, copierVers, servir, versSite};
}
function installer(dep) {
  const V = creer(dep);
  const sur = (f) => async (_e, o) => { try { return await f(o); } catch (e) { return {ok: false, erreur: String(e && e.message || e).slice(0, 160)}; } };
  dep.ipcMain.handle('carnet:videoImporter', sur((o) => V.importer(o)));
  dep.ipcMain.handle('carnet:videoEcrire', sur((o) => V.ecrire(o)));
  dep.ipcMain.handle('carnet:videoSupprimer', sur((f) => V.supprimer(f)));
  dep.ipcMain.handle('carnet:videoInfos', sur(() => V.infos()));
  dep.ipcMain.handle('carnet:videoCopier', sur(async () => { const r = await dep.dialog.showOpenDialog({title: 'Copier les vidéos vers…', properties: ['openDirectory', 'createDirectory']}); if (r.canceled || !r.filePaths[0]) return {ok: false, annule: true}; return V.copierVers(r.filePaths[0]); }));
  dep.ipcMain.handle('carnet:videoMontrer', sur(async (f) => { dep.shell.showItemInFolder(V.chemin(f)); return {ok: true}; }));
  dep.ipcMain.handle('carnet:videoSite', sur((o) => V.versSite(o)));
  return V;
}
module.exports = {installer, creer, NOM};
