/*
 * Un chemin vers Soi — 1.21.0 : récupérer une page, un PDF ou une image sur Internet (partie « main »)
 *  - adresses publiques http(s) seulement : pas d'adresse locale ni de réseau privé, pas de mot de passe dans l'adresse ;
 *  - redirections suivies une à une (5 au plus), chacune contrôlée ; 15 Mo au plus ; 25 secondes au plus ;
 *  - rien n'est envoyé au site à part l'adresse demandée (pas de cookie, pas de compte).
 * Mode essai : CARNET_RECUP_FAUX=1 répond avec tests/recup-faux.js.
 */
'use strict';
const MAX = 15 * 1024 * 1024;
function controler(u) {
  let x; try { x = new URL(String(u || '')); } catch (e) { throw new Error('Adresse illisible'); }
  if (x.protocol !== 'https:' && x.protocol !== 'http:') throw new Error('Seules les adresses http et https sont acceptées');
  if (x.username || x.password) throw new Error('Adresse avec mot de passe refusée');
  const h = x.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!h || h === 'localhost' || /\.(local|localhost|internal|lan|home|intranet)$/.test(h) || (!/\./.test(h) && !/:/.test(h))) throw new Error('Adresse locale refusée');
  const ip = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ip) { const a = +ip[1], b = +ip[2]; if (a === 10 || a === 127 || a === 0 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)) throw new Error('Adresse d’un réseau privé refusée'); }
  if (/:/.test(h) && (h === '::1' || h === '::' || /^f[cd]/.test(h) || /^fe[89ab]/.test(h) || /^::ffff:/.test(h))) throw new Error('Adresse d’un réseau privé refusée');
  x.hash = '';
  return x.toString();
}
function typeDe(ct, url, octets) {
  ct = String(ct || '').toLowerCase();
  if (/application\/pdf/.test(ct) || (octets && octets.slice(0, 5).toString('latin1') === '%PDF-')) return 'pdf';
  if (/^image\/(jpeg|png|webp|gif)/.test(ct)) return 'image';
  if (/json/.test(ct)) return 'json';
  if (/html|xml/.test(ct)) return 'html';
  if (/^text\//.test(ct)) return 'texte';
  if (/\.pdf(\?|$)/i.test(url)) return 'pdf';
  return '';
}
function decoder(octets, ct) {
  let cs = (String(ct || '').match(/charset=([\w-]+)/i) || [])[1];
  if (!cs) { const debut = octets.slice(0, 4096).toString('latin1'); cs = (debut.match(/<meta[^>]+charset=["']?([\w-]+)/i) || [])[1]; }
  try { return new TextDecoder(cs || 'utf-8').decode(octets); } catch (e) { return new TextDecoder('utf-8').decode(octets); }
}
function creer(dep) {
  const faux = process.env.CARNET_RECUP_FAUX ? require('./tests/recup-faux.js') : null;
  const fetcher = faux ? faux.fetch : (u, o) => dep.net.fetch(u, o);
  async function recuperer(o) {
    o = o || {};
    let url;
    try { url = controler(o.url); } catch (e) { return {ok: false, erreur: e.message}; }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 25000) : null;
    try {
      for (let i = 0; i <= 5; i++) {
        const r = await fetcher(url, {method: 'GET', redirect: 'manual', credentials: 'omit', headers: {Accept: o.accepte === 'json' ? 'application/json' : 'text/html,application/pdf,image/*;q=0.9,*/*;q=0.5', 'Accept-Language': 'fr-FR,fr;q=0.9', 'User-Agent': 'UnCheminVersSoi/1.22 (logiciel associatif)'}, signal: ctrl ? ctrl.signal : undefined});
        const loc = r.headers && r.headers.get ? r.headers.get('location') : null;
        if (r.status >= 300 && r.status < 400 && loc) {
          if (i === 5) return {ok: false, erreur: 'Trop de redirections'};
          try { url = controler(new URL(loc, url).toString()); } catch (e) { return {ok: false, erreur: 'Redirection refusée : ' + e.message}; }
          continue;
        }
        if (!r.ok) return {ok: false, statut: r.status, erreur: r.status === 404 ? 'Page introuvable (404)' : r.status === 403 || r.status === 401 ? 'Le site refuse l’accès (' + r.status + ') : ouvrez la page dans le navigateur et enregistrez-la' : r.status === 429 ? 'Le site est très demandé : réessayez dans une minute' : 'Le site a répondu une erreur (' + r.status + ')'};
        const lg = +(r.headers && r.headers.get ? r.headers.get('content-length') : 0) || 0;
        if (lg > MAX) return {ok: false, erreur: 'Fichier trop gros (plus de 15 Mo)'};
        const octets = Buffer.from(await r.arrayBuffer());
        if (octets.length > MAX) return {ok: false, erreur: 'Fichier trop gros (plus de 15 Mo)'};
        const ct = r.headers && r.headers.get ? r.headers.get('content-type') || '' : '', type = typeDe(ct, url, octets);
        if (!type) return {ok: false, erreur: 'Ce type de fichier n’est pas pris en charge (' + (ct.split(';')[0] || 'inconnu') + ')'};
        if (type === 'pdf' && octets.slice(0, 5).toString('latin1') !== '%PDF-') return {ok: false, erreur: 'Le fichier annoncé comme PDF n’en est pas un'};
        const rep = {ok: true, url, type, contentType: ct.split(';')[0], taille: octets.length};
        if (type === 'pdf' || type === 'image') rep.base64 = octets.toString('base64');
        else rep.texte = decoder(octets, ct).slice(0, 3000000);
        return rep;
      }
      return {ok: false, erreur: 'Trop de redirections'};
    } catch (e) {
      return {ok: false, statut: 0, erreur: ctrl && ctrl.signal.aborted ? 'Le site met trop de temps à répondre' : 'Pas de connexion au site : vérifiez Internet et l’adresse'};
    } finally { if (t) clearTimeout(t); }
  }
  return {recuperer, controler};
}
function installer(dep) {
  const R = creer(dep);
  dep.ipcMain.handle('carnet:recuperer', async (_e, o) => { try { return await R.recuperer(o); } catch (e) { return {ok: false, erreur: 'Erreur : ' + String(e && e.message || e).slice(0, 120)}; } });
  return R;
}
module.exports = {installer, creer, controler};
