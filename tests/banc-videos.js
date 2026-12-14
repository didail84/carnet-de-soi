/* Banc d'essai de la vidéothèque (videos-main.js) — dossier temporaire, faux site WordPress */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'videos-'));
process.env.CARNET_VIDEOS_DOSSIER = path.join(tmp, 'Vidéos');
const VM = require(path.join(__dirname, '..', 'videos-main.js'));
let ok = 0, ko = 0; const v = (c, m) => { if (c) ok++; else { ko++; console.log('✘ ' + m); } };
const envois = [];
const fauxFetch = async (u, o) => { envois.push({u, o}); const r = (st, j) => ({ok: st < 300, status: st, text: async () => JSON.stringify(j)}); if (/refus/.test(u)) return r(401, {}); return r(201, {id: 42, source_url: 'https://yoga-therapie-04.fr/wp-content/uploads/2026/12/chat.mp4'}); };
(async () => {
  const V = VM.creer({app: {getPath: () => tmp}, fetch: fauxFetch, adressePermise: (u) => /^https:\/\/(yoga-therapie-04\.fr|refus\.fr)\//.test(u)});
  const src = path.join(tmp, 'Mon film.MP4'); const contenu = Buffer.alloc(300000); for (let i = 0; i < contenu.length; i++) contenu[i] = i % 251; fs.writeFileSync(src, contenu);
  let r = await V.importer({chemin: src});
  v(r.ok && VM.NOM.test(r.fichier) && /\.mp4$/.test(r.fichier) && r.taille === 300000 && r.origine === 'Mon film.MP4', 'vidéo importée (copie renommée)');
  v(fs.readFileSync(path.join(tmp, 'Vidéos', r.fichier)).equals(contenu), 'copie identique');
  const f1 = r.fichier;
  fs.writeFileSync(path.join(tmp, 'a.avi'), Buffer.alloc(5000)); r = await V.importer({chemin: path.join(tmp, 'a.avi')}); v(!r.ok && /MP4/.test(r.erreur), 'format AVI refusé');
  fs.writeFileSync(path.join(tmp, 'vide.mp4'), Buffer.alloc(10)); r = await V.importer({chemin: path.join(tmp, 'vide.mp4')}); v(!r.ok && /vide/.test(r.erreur), 'fichier vide refusé');
  r = await V.importer({chemin: 'relatif.mp4'}); v(!r.ok, 'chemin relatif refusé');
  r = await V.importer({chemin: path.join(tmp, 'absent.mp4')}); v(!r.ok && /introuvable/.test(r.erreur), 'fichier absent');
  r = await V.importer({chemin: tmp + '.mp4'}); v(!r.ok, 'dossier refusé');
  r = await V.ecrire({ext: 'webm', octets: new Uint8Array(5000).buffer}); v(r.ok && /\.webm$/.test(r.fichier) && r.taille === 5000, 'vidéo enregistrée dans le logiciel');
  const f2 = r.fichier;
  r = await V.ecrire({ext: 'exe', octets: new Uint8Array(5000).buffer}); v(!r.ok, 'extension inconnue refusée');
  r = await V.ecrire({ext: 'mp4', octets: new Uint8Array(10).buffer}); v(!r.ok, 'vidéo vide refusée');
  for (const n of ['../x.mp4', 'v-ABC123.mp4', 'v-abc.mp4', 'v-abcdef1.exe', 'v-abcdef1.mp4/../../a', '', null]) { let e = ''; try { V.chemin(n); } catch (x) { e = x.message; } v(/incorrect/.test(e), 'nom refusé : ' + n); }
  let inf = await V.infos(); v(inf.ok && inf.fichiers.length === 2 && inf.fichiers.some((x) => x.fichier === f1 && x.taille === 300000) && (inf.libre === null || inf.libre > 0), 'liste et place libre');
  /* Lecture avec Range */
  const req = (h) => ({headers: {get: (k) => (h || {})[k] || null}});
  const lire = async (res) => Buffer.from(await new Response(res.body).arrayBuffer());
  let rep = await V.servir(req({}), f1); v(rep.status === 200 && rep.headers.get('Content-Type') === 'video/mp4' && (await lire(rep)).equals(contenu), 'lecture complète');
  rep = await V.servir(req({range: 'bytes=100-199'}), f1); let b = await lire(rep);
  v(rep.status === 206 && rep.headers.get('Content-Range') === 'bytes 100-199/300000' && b.length === 100 && b.equals(contenu.subarray(100, 200)), 'morceau 100-199');
  rep = await V.servir(req({range: 'bytes=299990-'}), f1); b = await lire(rep); v(rep.status === 206 && b.length === 10 && rep.headers.get('Content-Range') === 'bytes 299990-299999/300000', 'fin du fichier');
  rep = await V.servir(req({range: 'bytes=-50'}), f1); b = await lire(rep); v(rep.status === 206 && b.equals(contenu.subarray(299950)), '50 derniers octets');
  rep = await V.servir(req({range: 'bytes=400000-'}), f1); v(rep.status === 416, 'au-delà de la fin : 416');
  rep = await V.servir(req({}), '../../secret.mp4'); v(rep.status === 403, 'chemin piège refusé');
  rep = await V.servir(req({}), 'v-zzzzzzzz.mp4'); v(rep.status === 404, 'vidéo absente : 404');
  /* Site WordPress */
  r = await V.versSite({fichier: f1, nom: 'Le chat-vache', url: 'https://yoga-therapie-04.fr/wp-json/wp/v2/media', auth: 'Basic dXNlcjpwYXNz'});
  const e = envois[envois.length - 1];
  v(r.ok && /chat\.mp4$/.test(r.lien) && e.o.headers['Content-Disposition'] === 'attachment; filename="Le-chat-vache.mp4"' && e.o.body.length === 300000, 'vidéo envoyée sur le site');
  r = await V.versSite({fichier: f1, url: 'https://ailleurs.fr/wp-json/wp/v2/media', auth: 'Basic dXNlcjpwYXNz'}); v(!r.ok && /non permise/.test(r.erreur), 'autre site refusé');
  r = await V.versSite({fichier: f1, url: 'https://yoga-therapie-04.fr/wp-json/wp/v2/posts', auth: 'Basic dXNlcjpwYXNz'}); v(!r.ok, 'autre adresse du site refusée');
  r = await V.versSite({fichier: f1, url: 'https://yoga-therapie-04.fr/wp-json/wp/v2/media', auth: ''}); v(!r.ok && /mot de passe/i.test(r.erreur), 'sans mot de passe');
  r = await V.versSite({fichier: f1, url: 'https://refus.fr/wp-json/wp/v2/media', auth: 'Basic eDp5'}); v(!r.ok && /refuse/.test(r.erreur), 'mot de passe refusé : message clair');
  /* Copie sur clé USB */
  const cle = path.join(tmp, 'USB'); fs.mkdirSync(cle);
  r = await V.copierVers(cle); v(r.ok && r.copies === 2 && fs.existsSync(path.join(cle, 'Un chemin vers Soi - vidéos', f1)), 'copie sur la clé');
  r = await V.copierVers(cle); v(r.ok && r.copies === 0 && r.deja === 2, 'deuxième copie : rien à recopier');
  r = await V.supprimer(f2); inf = await V.infos(); v(r.ok && inf.fichiers.length === 1, 'suppression');
  r = await V.supprimer(f2); v(r.ok, 'supprimer deux fois : sans erreur');
  fs.rmSync(tmp, {recursive: true, force: true});
  console.log((ko ? '✘' : '✔') + ' Vidéothèque : ' + ok + ' vérification(s) réussie(s)' + (ko ? ', ' + ko + ' échec(s)' : ''));
  process.exit(ko ? 1 : 0);
})();
