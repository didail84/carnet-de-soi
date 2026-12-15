/* Un chemin vers Soi — 1.32 : banc de la page « Appel » de l'iPhone (sans fenêtre)
   chiffrement aller-retour, mauvais code, texte abîmé, copies identiques entre app/ et appel/, fichiers hors ligne */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..');
globalThis.fflate = require(path.join(R, 'app/lib/fflate.min.js'));
const A = require(path.join(R, 'app/appel-commun.js'));
let ok = 0, ko = 0;
const vrai = (c, m) => { if (c) ok++; else { ko++; console.log('  ✘ ' + m); } };
(async () => {
  const paquet = {v: 1, id: 'ap1', g: Array.from({length: 120}, (_, i) => ['Prénom' + i + ' N.', 'a', 'ABCDEFGH', i % 7]), s: [['s1', 'Hatha', '2026-12-01', '10:00', [1, 2], [3]]]};
  const t = await A.chiffrer(paquet, '2468');
  vrai(JSON.stringify(await A.dechiffrer(t, '2468')) === JSON.stringify(paquet), 'aller-retour identique');
  vrai(t.indexOf('Prénom') < 0 && !/[+/=]/.test(t), 'texte chiffré, base64 « url » (sans + / =)');
  let e = '';
  try { await A.dechiffrer(t, '1357'); } catch (x) { e = x.message; } vrai(/Code incorrect/.test(e), 'mauvais code refusé');
  e = ''; try { await A.dechiffrer(t.slice(0, -4) + (t.slice(-4) === 'AAAA' ? 'BBBB' : 'AAAA'), '2468'); } catch (x) { e = x.message; } vrai(/Code incorrect|abîmé/.test(e), 'texte modifié refusé');
  e = ''; try { await A.chiffrer(paquet, '12'); } catch (x) { e = x.message; } vrai(/4 à 8 chiffres/.test(e), 'code trop court refusé');
  const t2 = await A.chiffrer(paquet, '2468'); vrai(t2 !== t, 'deux chiffrements différents (sel et vecteur au hasard)');
  const sel = A.nouveauSel(), u1 = await A.chiffrer({a: 1}, '2468', sel), u2 = await A.chiffrer({a: 1}, '2468', sel);
  vrai(u1 !== u2 && Buffer.from(A.selDe(u1)).equals(Buffer.from(sel)), 'même sel gardé, vecteur toujours neuf');
  const m = A.decouper(t, 800, 'ap1'), col = A.collecteur(); m.slice().reverse().forEach(x => col.ajouter(x));
  vrai(col.complet() && col.texte() === t, 'QR recomposés dans le désordre (' + m.length + ' QR pour 120 personnes)');
  vrai(m.length <= 4, '120 personnes tiennent en 4 QR au plus');
  vrai(A.extraireRetour('Bonjour\nUCVS-RETOUR:' + t + '\nmerci') === t, 'code retrouvé dans un mail collé');
  vrai(A.extraireRetour('rien') === '', 'texte sans code : rien');
  /* copies identiques */
  const h = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(R, f))).digest('hex');
  [['app/appel-commun.js', 'appel/appel-commun.js'], ['app/lib/fflate.min.js', 'appel/lib/fflate.min.js'], ['app/lib/jsqr.min.js', 'appel/lib/jsqr.min.js'], ['app/lib/qrcode.js', 'appel/lib/qrcode.js']].forEach(([a, b]) => vrai(fs.existsSync(path.join(R, b)) && h(a) === h(b), b + ' identique à ' + a));
  /* page hors ligne : tout ce que le service worker met en cache existe */
  const sw = fs.readFileSync(path.join(R, 'appel/sw.js'), 'utf8'), l = JSON.parse(/FICHIERS = (\[[^\]]*\])/.exec(sw)[1].replace(/'/g, '"'));
  l.filter(f => f !== './').forEach(f => vrai(fs.existsSync(path.join(R, 'appel', f)), 'hors ligne : ' + f + ' présent'));
  const html = fs.readFileSync(path.join(R, 'appel/index.html'), 'utf8');
  vrai(/Content-Security-Policy/.test(html) && !/https?:\/\/(?!www\.w3)/.test(html.replace(/<!--[\s\S]*?-->/g, '')), 'page sans ressource extérieure, avec CSP');
  vrai(/VERSION = 'appel-1\.32\.0'/.test(sw), 'version du cache à jour');
  console.log((ko ? '❌' : '✅') + ' Page Appel (iPhone) : ' + ok + '/' + (ok + ko) + ' contrôles');
  process.exit(ko ? 1 : 0);
})().catch(x => { console.log('❌ ' + x.message); process.exit(1); });
