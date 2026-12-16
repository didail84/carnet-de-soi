'use strict';
/*
 * Application de bureau (Windows / macOS) autour de la page HTML de l'appli.
 * La page vit dans le dossier « app/ » et s'ouvre à l'adresse app://<nom>/index.html :
 * une adresse fixe, pour que les données enregistrées (localStorage) soient retrouvées
 * à chaque lancement.
 */
const {app, BrowserWindow, protocol, net, shell, ipcMain, dialog, session, Menu, Notification, safeStorage} = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const {pathToFileURL} = require('node:url');

const PKG = require('./package.json');
const CFG = PKG.desktop || {};
const SCHEME = 'app';
const HOST = CFG.host || 'local';
const APP_DIR = path.join(__dirname, 'app');
const START_URL = `${SCHEME}://${HOST}/index.html`;

/* Banc d'essai (npm test) : fenêtre cachée, données dans un dossier temporaire vide */
const BANC = process.argv.includes('--banc-essai');
if (BANC) app.setPath('userData', path.join(require('node:os').tmpdir(), `${PKG.name}-banc-essai-${process.pid}`));
/* 1.22 : le logiciel s'appelle « Un chemin vers Soi », mais ses données restent dans le dossier d'avant (« Le Carnet de Soi ») */
else if (!app.commandLine.hasSwitch('user-data-dir')) app.setPath('userData', path.join(app.getPath('appData'), 'Le Carnet de Soi'));

protocol.registerSchemesAsPrivileged([{
  scheme: SCHEME,
  privileges: {standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true}
}]);

if (!BANC && !app.requestSingleInstanceLock()) app.quit();

let win = null;
let VIDEOS = null;

/* ---------- Fichiers de l'appli ---------- */
function serveApp() {
  protocol.handle(SCHEME, async (req) => {
    const u = new URL(req.url);
    if (u.host !== HOST) return new Response('Introuvable', {status: 404});
    const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html';
    if (rel.startsWith('__videos/')) return VIDEOS ? VIDEOS.servir(req, rel.slice(9)) : new Response('Introuvable', {status: 404});
    const file = path.normalize(path.join(APP_DIR, rel));
    if (!file.startsWith(APP_DIR + path.sep)) return new Response('Interdit', {status: 403});
    try {
      await fs.access(file);
      return net.fetch(pathToFileURL(file).toString());
    } catch (e) {
      return new Response('Introuvable', {status: 404});
    }
  });
}

/* ---------- Liens externes : dans le navigateur habituel ---------- */
const isAppUrl = (url) => url.startsWith(`${SCHEME}://${HOST}/`);
function openOutside(url) {
  if (/^(https?|mailto):/i.test(url)) shell.openExternal(url);
}
function guardWindow(w) {
  w.webContents.setWindowOpenHandler(({url}) => { openOutside(url); return {action: 'deny'}; });
  w.webContents.on('will-navigate', (ev, url) => { if (!isAppUrl(url)) { ev.preventDefault(); openOutside(url); } });
}

/* ---------- Permissions : seulement ce dont l'appli a besoin ---------- */
function setupPermissions() {
  const ses = session.defaultSession;
  /* 1.23 : caméra et micro (photo d'identité, vidéos filmées dans le logiciel), seulement pour les pages du logiciel */
  const allowed = new Set(['clipboard-sanitized-write', 'fullscreen', 'media']);
  ses.setPermissionRequestHandler(async (wc, permission, cb, details) => {
    const fromApp = isAppUrl(details.requestingUrl || wc.getURL());
    if (!fromApp || !allowed.has(permission)) return cb(false);
    cb(true);
  });
  ses.setPermissionCheckHandler((wc, permission, origin) => allowed.has(permission) && String(origin).startsWith(`${SCHEME}://${HOST}`));
}

/* ---------- Nouvelle version sur GitHub ? ---------- */
const newer = (a, b) => {
  const pa = String(a).replace(/^v/i, '').split('.').map(Number), pb = String(b).replace(/^v/i, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
  return false;
};
async function checkUpdate() {
  if (!CFG.repo) return;
  try {
    const r = await net.fetch(`https://api.github.com/repos/${CFG.repo}/releases/latest`, {headers: {'Accept': 'application/vnd.github+json', 'User-Agent': PKG.name}});
    if (!r.ok) return;
    const rel = await r.json();
    if (!rel.tag_name || !newer(rel.tag_name, app.getVersion())) return;
    const {response} = await dialog.showMessageBox(win, {
      type: 'info', buttons: ['Télécharger', 'Plus tard'], defaultId: 0, cancelId: 1,
      message: `Une nouvelle version de ${PKG.productName} est disponible (${rel.tag_name.replace(/^v/i, '')}).`,
      detail: `Vous avez la version ${app.getVersion()}. Les données de l’association sont conservées lors de la mise à jour.`
    });
    if (response === 0) shell.openExternal(rel.html_url);
  } catch (e) { /* hors ligne : on réessaiera au prochain lancement */ }
}

/* ---------- Fenêtre principale ---------- */
/* Taille et position de la fenêtre gardées d'une fois sur l'autre */
const fsSync = require('node:fs');
const FENETRE = () => path.join(app.getPath('userData'), 'fenetre.json');
/* 1.20 : taille au lancement (agrandie par défaut, plein écran total, ou fenêtre réduite à sa dernière place) */
const MODES_FENETRE = ['agrandie', 'plein', 'reduite'];
function lireFichierFenetre() { try { const b = JSON.parse(fsSync.readFileSync(FENETRE(), 'utf8')); return b && typeof b === 'object' ? b : {}; } catch (e) { return {}; } }
function lireFenetre() {
  const f = lireFichierFenetre(), mode = MODES_FENETRE.includes(f.mode) ? f.mode : 'agrandie';
  const b = {mode, width: 1400, height: 900};
  if (f.width > 300 && f.height > 300 && isFinite(f.width) && isFinite(f.height)) Object.assign(b, {width: Math.round(f.width), height: Math.round(f.height)});
  if (isFinite(f.x) && isFinite(f.y)) Object.assign(b, {x: Math.round(f.x), y: Math.round(f.y)});
  return placerSurEcran(b);
}
/* Fenêtre réduite : remise sur un écran présent (écran débranché, fenêtre hors de vue ou plus grande que l'écran).
   Agrandie ou plein écran : sur l'écran où se trouve la souris. */
function placerSurEcran(b) {
  try {
    const {screen} = require('electron');
    if (b.mode !== 'reduite' || b.x === undefined) {
      const z = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
      const w = Math.min(b.width, z.width), h = Math.min(b.height, z.height);
      return Object.assign(b, {width: w, height: h, x: z.x + Math.round((z.width - w) / 2), y: z.y + Math.round((z.height - h) / 2)});
    }
    const visible = screen.getAllDisplays().some((d) => { const z = d.workArea; const lx = Math.min(b.x + b.width, z.x + z.width) - Math.max(b.x, z.x), ly = Math.min(b.y + b.height, z.y + z.height) - Math.max(b.y, z.y); return lx >= 200 && ly >= 100 && b.y >= z.y - 10; });
    const z = visible ? screen.getDisplayMatching({x: b.x, y: b.y, width: b.width, height: b.height}).workArea : screen.getPrimaryDisplay().workArea;
    const w = Math.min(b.width, z.width), h = Math.min(b.height, z.height);
    if (!visible || w !== b.width || h !== b.height) Object.assign(b, {width: w, height: h, x: z.x + Math.round((z.width - w) / 2), y: z.y + Math.round((z.height - h) / 2)});
  } catch (e) { /* écran inconnu : taille par défaut */ }
  return b;
}
function garderFenetre() { try { if (win && !win.isDestroyed() && !win.isMinimized()) { const f = lireFichierFenetre(); fsSync.writeFileSync(FENETRE(), JSON.stringify(Object.assign({mode: MODES_FENETRE.includes(f.mode) ? f.mode : 'agrandie'}, win.isFullScreen() ? {x: f.x, y: f.y, width: f.width, height: f.height} : win.getNormalBounds(), {max: win.isMaximized()}))); } } catch (e) { /* lecture seule */ } }
function changerModeFenetre(m) {
  if (!MODES_FENETRE.includes(m)) return {ok: false, erreur: 'Choix inconnu'};
  try { const f = lireFichierFenetre(); f.mode = m; fsSync.writeFileSync(FENETRE(), JSON.stringify(f)); return {ok: true}; } catch (e) { return {ok: false, erreur: e.message}; }
}
function basculerPleinEcran() { if (win && !win.isDestroyed()) win.setFullScreen(!win.isFullScreen()); }

/* 1.16 : sauvegarde automatique à la fermeture (fenêtre fermée ou logiciel quitté).
   La fenêtre attend que la page ait fini sa sauvegarde (8 secondes au plus), puis se ferme pour de bon. */
let sauvegardeFermetureFaite = false, fermetureEnCours = false;
function fermerAvecSauvegarde(e) {
  garderFenetre();
  if (sauvegardeFermetureFaite || !win || win.isDestroyed() || win.webContents.isCrashed() || win.webContents.isLoading()) return;
  e.preventDefault();
  if (fermetureEnCours) return;
  fermetureEnCours = true;
  let fini = false, minuterie = null;
  const ok = (ev) => { if (win && !win.isDestroyed() && ev.sender === win.webContents) terminer(); };
  const terminer = () => {
    if (fini) return; fini = true; clearTimeout(minuterie);
    ipcMain.removeListener('carnet:fermetureOk', ok);
    sauvegardeFermetureFaite = true; fermetureEnCours = false;
    if (win && !win.isDestroyed()) win.close();
    if (app.isQuitting) app.quit();
  };
  ipcMain.on('carnet:fermetureOk', ok);
  minuterie = setTimeout(terminer, 8000);
  try { win.webContents.send('carnet:avantFermeture'); } catch (x) { terminer(); }
}

ipcMain.handle('carnet:modeFenetre', (_e, m) => changerModeFenetre(String(m || '')));
ipcMain.handle('carnet:pleinEcran', (_e, x) => { if (x === 'etat') return !!(win && !win.isDestroyed() && win.isFullScreen()); if (win && !win.isDestroyed()) win.setFullScreen(x === undefined ? !win.isFullScreen() : !!x); return true; });

/* 1.33 : icône sur le Bureau et dans le menu Démarrer (Windows). Utile surtout pour la version portable,
   l'installateur les crée déjà. L'épinglage à la barre des tâches reste à faire à la main (Windows l'interdit aux logiciels). */
function cheminsRaccourcis() {
  const essai = process.env.CARNET_ESSAI_RACCOURCI;   /* banc d'essai hors Windows : dossier de test */
  const nom = (PKG.build && PKG.build.nsis && PKG.build.nsis.shortcutName) || 'Un chemin vers Soi';
  const bureau = essai ? path.join(essai, 'Bureau') : app.getPath('desktop');
  const menu = essai ? path.join(essai, 'Menu') : path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs');
  return {nom, bureau: path.join(bureau, nom + '.lnk'), menu: path.join(menu, nom + '.lnk'), cible: process.env.PORTABLE_EXECUTABLE_FILE || process.execPath, essai: !!essai};
}
ipcMain.handle('carnet:raccourcis', async (_e, action, ou) => {
  const c = cheminsRaccourcis(), fs = require('node:fs');
  /* icône : copiée dans le dossier des données (stable, même pour la version portable qui s'extrait ailleurs à chaque lancement) */
  let icone = c.cible;
  try { const src = path.join(process.resourcesPath || '', 'icone.ico'), dst = path.join(app.getPath('userData'), 'icone.ico'); if (fs.existsSync(src)) { fs.copyFileSync(src, dst); icone = dst; } } catch (x) { /* icône du .exe */ }
  const possible = process.platform === 'win32' || c.essai;
  if (action === 'etat') return {possible, systeme: process.platform, portable: !!process.env.PORTABLE_EXECUTABLE_FILE, bureau: possible && fs.existsSync(c.bureau), menu: possible && fs.existsSync(c.menu)};
  if (action !== 'creer') return {ok: false, erreur: 'Action inconnue'};
  if (!possible) return {ok: false, erreur: process.platform === 'darwin' ? 'Sur Mac : ouvrez le logiciel, clic droit sur son icône dans le Dock › Options › Garder dans le Dock.' : 'Seulement sous Windows'};
  const faits = [];
  for (const k of ['bureau', 'menu']) {
    if (ou && ou !== k && ou !== 'tous') continue;
    try {
      fs.mkdirSync(path.dirname(c[k]), {recursive: true});
      if (c.essai) fs.writeFileSync(c[k], 'cible=' + c.cible);
      else if (!shell.writeShortcutLink(c[k], fs.existsSync(c[k]) ? 'replace' : 'create', {target: c.cible, cwd: path.dirname(c.cible), description: 'Un chemin vers Soi — association de yoga', icon: icone, iconIndex: 0})) throw new Error('Windows a refusé la création');
      faits.push(k);
    } catch (x) { return {ok: false, erreur: (k === 'bureau' ? 'Bureau' : 'Menu Démarrer') + ' : ' + x.message, faits}; }
  }
  return {ok: true, faits};
});

function createWindow() {
  sauvegardeFermetureFaite = false; fermetureEnCours = false;
  const args = BANC ? ['--carnet-banc'] : [];
  const b = BANC ? {width: 1400, height: 900} : lireFenetre();
  win = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height, minWidth: 380, minHeight: 500,
    title: PKG.productName, backgroundColor: CFG.background || '#111111', show: false,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, additionalArguments: args, spellcheck: true, plugins: true}
  });
  guardWindow(win);
  if (!BANC) win.once('ready-to-show', () => {
    if (b.mode === 'plein') win.setFullScreen(true); else if (b.mode === 'agrandie' || b.max) win.maximize();
    win.show();
    /* Sans gestionnaire de fenêtres (rare), « agrandir » ne fait rien : on prend alors toute la zone de l'écran */
    if (b.mode === 'agrandie') setTimeout(() => { try { if (win && !win.isDestroyed() && !win.isMaximized() && !win.isFullScreen()) { const {screen} = require('electron'); win.setBounds(screen.getDisplayMatching(win.getBounds()).workArea); } } catch (e) { /* rien */ } }, 400);
  });
  const etatPlein = () => { try { win.webContents.send('carnet:etatPleinEcran', win.isFullScreen()); } catch (e) { /* fenêtre fermée */ } };
  win.on('enter-full-screen', etatPlein); win.on('leave-full-screen', etatPlein);
  win.webContents.on('before-input-event', (ev, i) => { if (i.type === 'keyDown' && i.key === 'F11' && !i.control && !i.alt && !i.meta) { ev.preventDefault(); basculerPleinEcran(); } });
  if (!BANC || process.env.CARNET_ESSAI_FERMETURE) win.on('close', fermerAvecSauvegarde);
  win.on('page-title-updated', (e) => e.preventDefault());
  if (BANC) require('./tests/banc-essai.js')(win, PKG);
  /* 1.25 : contrôle de démarrage de l'application installée (utilisé par GitHub après l'installation sur Windows) :
     --controle-demarrage=<fichier.json> ouvre la fenêtre, lance le banc interne, visite chaque rubrique, écrit le résultat et quitte. */
  const ctrl = (process.argv.find((a) => a.startsWith('--controle-demarrage=')) || '').slice(21);
  if (ctrl && path.isAbsolute(ctrl) && /\.json$/i.test(ctrl)) {
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
      let r;
      try {
        r = await win.webContents.executeJavaScript(`(async () => {
          const erreurs = []; window.addEventListener('error', (e) => erreurs.push(String(e.message)));
          const att = (ms) => new Promise((ok) => setTimeout(ok, ms));
          const b = window.Qualite ? Qualite.lancer({complet: true}) : null;
          const vues = [...document.querySelectorAll('[data-vue]')].map((x) => x.dataset.vue).filter((v, i, t) => v && t.indexOf(v) === i);
          const vues2 = [];
          for (const v of vues) { try { CarnetUI.aller(v, true); CarnetUI.rendre(); await att(150); vues2.push(v + ':' + (document.getElementById('vue').textContent.length > 20 ? 'ok' : 'vide')); } catch (e) { erreurs.push(v + ' : ' + e.message); } }
          return {ok: !!(b && b.ok) && !erreurs.length, version: ${JSON.stringify(PKG.version)}, banc: b ? {total: b.total, reussis: b.reussis, controles: b.controles, echecs: b.resultats.filter((x) => x.statut === 'echec').map((x) => x.nom + ' : ' + x.message)} : null, vues: vues2, erreurs, donnees: !!CarnetUI.donnees()};
        })()`);
      } catch (e) { r = {ok: false, erreur: String(e && e.message || e)}; }
      r.dossierDonnees = app.getPath('userData');
      try { fsSync.writeFileSync(ctrl, JSON.stringify(r, null, 1)); } catch (e) { /* rien */ }
      app.exit(r.ok ? 0 : 1);
    }, 6000));
  }
  win.loadURL(START_URL);
}

/* ===== 1.2 : publication (site WordPress, Facebook, Instagram) =====
   La page ne joint pas Internet elle-même : elle demande ici, et seules ces adresses sont permises. */
function adressePermise(u) {
  try {
    const x = new URL(u);
    if (x.protocol !== 'https:') return false;
    if (x.hostname === 'graph.facebook.com' || x.hostname === 'graph.instagram.com') return true;
    return x.pathname.startsWith('/wp-json/');
  } catch (e) { return false; }
}
function installerPublication() {
  ipcMain.handle('carnet:web', async (_e, q) => {
    if (!q || !adressePermise(q.url)) return {ok: false, statut: 0, texte: 'Adresse non permise : ' + String(q && q.url).slice(0, 80)};
    const o = {method: q.method || 'GET', headers: q.headers || {}};
    if (q.formulaire) {
      const fd = new FormData();
      Object.entries(q.formulaire.champs || {}).forEach(([k, v]) => fd.append(k, String(v)));
      const f = q.formulaire.fichier;
      if (f) fd.append(f.champ || 'source', new Blob([Buffer.from(f.octets)], {type: f.type || 'image/jpeg'}), f.nom || 'image.jpg');
      o.body = fd; delete o.headers['Content-Type'];
    } else if (q.octets) o.body = Buffer.from(q.octets);
    else if (q.corps != null) o.body = q.corps;
    try {
      const r = await net.fetch(q.url, o);
      return {ok: r.ok, statut: r.status, texte: (await r.text()).slice(0, 200000)};
    } catch (e) { return {ok: false, statut: 0, texte: 'Pas de connexion : ' + e.message}; }
  });
  /* Secrets (mots de passe, jetons) : chiffrés par le système (Windows : DPAPI), jamais dans les sauvegardes */
  const fichierSecrets = () => path.join(app.getPath('userData'), 'comptes-publication.bin');
  ipcMain.handle('carnet:secretLire', async () => {
    try {
      const b = await fs.readFile(fichierSecrets());
      return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(b) : '';
    } catch (e) { return ''; }
  });
  ipcMain.handle('carnet:secretEcrire', async (_e, texte) => {
    if (!safeStorage.isEncryptionAvailable()) return {ok: false, erreur: 'Chiffrement indisponible sur cet ordinateur'};
    await fs.writeFile(fichierSecrets(), safeStorage.encryptString(String(texte || '')));
    return {ok: true};
  });
}

/* ===== 1.5 : imprimer, scanner (Windows), copier sur une clé USB ===== */
const crypto = require('node:crypto');
const os = require('node:os');
const {execFile} = require('node:child_process');
const JPEG_WIA = '{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}';
function nomFichierSur(n) { return String(n || 'fichier').replace(/[^\p{L}\p{N} ._-]+/gu, '-').replace(/^[.\s]+/, '').slice(0, 120) || 'fichier'; }
function installerMateriel() {
  ipcMain.handle('carnet:imprimantes', async (ev) => {
    try { return (await ev.sender.getPrintersAsync()).map((p) => ({nom: p.name, affiche: p.displayName || p.name, defaut: !!p.isDefault})); } catch (e) { return []; }
  });
  /* Impression d'une page préparée par le logiciel (HTML sans script), dans une fenêtre cachée */
  ipcMain.handle('carnet:imprimer', async (_e, html, o) => {
    if (typeof html !== 'string' || !html.length || html.length > 40e6) return {ok: false, erreur: 'Document vide ou trop lourd'};
    o = o || {};
    const fichier = path.join(os.tmpdir(), 'carnet-impression-' + crypto.randomBytes(6).toString('hex') + '.html');
    await fs.writeFile(fichier, html, 'utf8');
    const w = new BrowserWindow({show: false, width: 900, height: 1200, webPreferences: {javascript: false, sandbox: true, contextIsolation: true}});
    try {
      await w.loadFile(fichier);
      const opts = {silent: !!o.direct, printBackground: true, color: o.couleur !== false, landscape: o.orientation === 'paysage', pageSize: o.format === 'A5' ? 'A5' : 'A4',
        copies: Math.max(1, Math.min(50, Math.round(+o.copies || 1))), margins: {marginType: 'default'}};
      if (o.imprimante) opts.deviceName = String(o.imprimante);
      return await new Promise((ok) => w.webContents.print(opts, (reussi, raison) => ok(reussi ? {ok: true} : {ok: false, erreur: raison === 'cancelled' ? 'Impression annulée' : 'Impression impossible : ' + (raison || 'imprimante indisponible')})));
    } catch (e) { return {ok: false, erreur: e.message}; }
    finally { setTimeout(() => { try { w.destroy(); } catch (e) { /* déjà fermée */ } fs.rm(fichier, {force: true}).catch(() => {}); }, 1500); }
  });
  /* Aperçu : la même page mise en PDF (vraies pages, marges, en-tête et numéros) */
  ipcMain.handle('carnet:pdf', async (_e, html, o) => {
    if (typeof html !== 'string' || !html.length || html.length > 40e6) return {ok: false, erreur: 'Document vide ou trop lourd'};
    o = o || {};
    const fichier = path.join(os.tmpdir(), 'carnet-apercu-' + crypto.randomBytes(6).toString('hex') + '.html');
    await fs.writeFile(fichier, html, 'utf8');
    const w = new BrowserWindow({show: false, width: 900, height: 1200, webPreferences: {javascript: false, sandbox: true, contextIsolation: true}});
    try {
      await w.loadFile(fichier);
      const b = await w.webContents.printToPDF({printBackground: true, preferCSSPageSize: true, landscape: o.orientation === 'paysage', pageSize: o.format === 'A5' ? 'A5' : 'A4'});
      return {ok: true, base64: Buffer.from(b).toString('base64')};
    } catch (e) { return {ok: false, erreur: e.message}; }
    finally { try { w.destroy(); } catch (e) { /* déjà fermée */ } fs.rm(fichier, {force: true}).catch(() => {}); }
  });
  /* 1.6 : image de l'écran pour « Besoin d'aide ? » */
  ipcMain.handle('carnet:capture', async (ev) => {
    try { const w = BrowserWindow.fromWebContents(ev.sender); const im = await w.webContents.capturePage(); const r = im.getSize().width > 1600 ? im.resize({width: 1600}) : im; return {ok: true, base64: r.toPNG().toString('base64')}; }
    catch (e) { return {ok: false, erreur: e.message}; }
  });
  /* Scan : outil de numérisation de Windows (WIA), qui marche avec la plupart des scanners et imprimantes multifonctions */
  ipcMain.handle('carnet:scanner', async (_e, o) => {
    if (process.platform !== 'win32') return {ok: false, code: 'systeme', erreur: 'Le scan direct n’existe que sous Windows : utilisez « Importer un fichier scanné » ou « Photo d’un document ».'};
    const intention = ({couleur: 1, gris: 2, texte: 4})[o && o.type] || 1;
    const sortie = path.join(os.tmpdir(), 'carnet-scan-' + crypto.randomBytes(6).toString('hex') + '.jpg');
    const ps = [
      "$ErrorActionPreference = 'Stop'",
      "try { $d = New-Object -ComObject WIA.CommonDialog } catch { Write-Output 'PAS_WIA'; exit 0 }",
      "try { $img = $d.ShowAcquireImage(1, " + intention + ", 0, '" + JPEG_WIA + "', $false, $true, $false) } catch { Write-Output ('ERREUR:' + $_.Exception.HResult + ':' + $_.Exception.Message); exit 0 }",
      "if ($img -eq $null) { Write-Output 'ANNULE'; exit 0 }",
      "if ($img.FormatID -ne '" + JPEG_WIA + "') { $ip = New-Object -ComObject WIA.ImageProcess; $ip.Filters.Add($ip.FilterInfos.Item('Convert').FilterID); $ip.Filters.Item(1).Properties.Item('FormatID').Value = '" + JPEG_WIA + "'; $ip.Filters.Item(1).Properties.Item('Quality').Value = 90; $img = $ip.Apply($img) }",
      "$img.SaveFile('" + sortie.replace(/'/g, "''") + "')",
      "Write-Output 'OK'"
    ].join('\n');
    const r = await new Promise((ok) => execFile('powershell.exe', ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-Command', ps], {timeout: 15 * 60000, windowsHide: true}, (err, out, errTxt) => ok({err, out: String(out || '').trim(), errTxt: String(errTxt || '')})));
    if (r.out.endsWith('OK')) {
      try { const b = await fs.readFile(sortie); return {ok: true, type: 'image/jpeg', base64: b.toString('base64')}; }
      finally { fs.rm(sortie, {force: true}).catch(() => {}); }
    }
    if (r.out === 'ANNULE') return {ok: false, code: 'annule', erreur: 'Scan annulé'};
    if (r.out === 'PAS_WIA') return {ok: false, code: 'wia', erreur: 'L’outil de numérisation de Windows est absent de cet ordinateur.'};
    if (/-2145320939|0x80210015/i.test(r.out)) return {ok: false, code: 'aucun', erreur: 'Aucun scanner trouvé : vérifiez qu’il est allumé, branché (ou sur le même Wi-Fi) et installé dans Windows (Paramètres › Imprimantes et scanners).'};
    if (/-2145320954|0x80210006/i.test(r.out)) return {ok: false, code: 'occupe', erreur: 'Le scanner est occupé : réessayez dans un instant.'};
    if (/-2145320957|0x80210003/i.test(r.out)) return {ok: false, code: 'papier', erreur: 'Pas de feuille dans le chargeur du scanner.'};
    return {ok: false, code: 'autre', erreur: 'Scan impossible' + (r.out ? ' (' + r.out.replace(/^ERREUR:-?\d+:/, '').slice(0, 200) + ')' : r.err ? ' (' + r.err.message.slice(0, 200) + ')' : '')};
  });
  /* Copie sur une clé USB (ou un dossier) choisie ici, puis relecture pour vérifier que la copie est intacte */
  ipcMain.handle('carnet:copieCle', async (_e, fichiers) => {
    if (!Array.isArray(fichiers) || !fichiers.length || fichiers.length > 5) return {ok: false, erreur: 'Rien à copier'};
    const c = await dialog.showOpenDialog(win, {title: 'Choisir la clé USB (ou un dossier)', buttonLabel: 'Copier ici', properties: ['openDirectory', 'createDirectory']});
    if (c.canceled || !c.filePaths[0]) return {ok: false, annule: true};
    const dossier = path.join(c.filePaths[0], 'Un chemin vers Soi - sauvegardes');
    try {
      await fs.mkdir(dossier, {recursive: true});
      const res = [];
      for (const f of fichiers) {
        const texte = String(f.texte || ''), chemin = path.join(dossier, nomFichierSur(f.nom));
        await fs.writeFile(chemin, texte, 'utf8');
        const relu = await fs.readFile(chemin, 'utf8');
        const h1 = crypto.createHash('sha256').update(texte).digest('hex'), h2 = crypto.createHash('sha256').update(relu).digest('hex');
        let lisible = true; try { JSON.parse(relu); } catch (e) { lisible = false; }
        res.push({nom: path.basename(chemin), octets: Buffer.byteLength(relu), identique: h1 === h2, lisible});
      }
      return {ok: res.every((x) => x.identique && x.lisible), dossier, fichiers: res};
    } catch (e) { return {ok: false, erreur: 'Copie impossible : ' + e.message + ' (clé pleine ou protégée en écriture ?)'}; }
  });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('before-quit', () => { app.isQuitting = true; });
app.whenReady().then(() => {
  app.setName(PKG.productName);
  /* Un accent dans le nom (« Ciné ») ne doit pas finir dans l'en-tête User-Agent : il bloquerait le chargement des fichiers */
  app.userAgentFallback = app.userAgentFallback.normalize('NFD').replace(/[^\x20-\x7E]/g, '');
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
  serveApp();
  setupPermissions();
  installerPublication();
  installerMateriel();
  require('./agenda-main.js').installer({app, ipcMain, shell, safeStorage, net});
  require('./helloasso-main.js').installer({app, ipcMain, shell, safeStorage, net});
  VIDEOS = require('./videos-main.js').installer({app, ipcMain, shell, dialog, net, adressePermise: (u) => adressePermise(u)});
  require('./gsheet-main.js').installer({app, ipcMain, shell, safeStorage, net, cheminVideo: (f) => VIDEOS.chemin(f)});
  require('./annuaire-main.js').installer({ipcMain, net});
  require('./meteo-main.js').installer({ipcMain, net});
  require('./recup-main.js').installer({ipcMain, net});
  require('./socle-main.js').installer({app, ipcMain, shell, dialog, Notification, PKG, fenetre: () => win});
  createWindow();
  if (!BANC) setTimeout(checkUpdate, 8000);
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); else if (win) win.show(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
