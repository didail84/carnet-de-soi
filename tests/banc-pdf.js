/* Banc d'essai du module RETOUCHE (modifier un PDF existant) — lancé par npm test et la série commune.
   Fabrique des PDF de test avec pdf-lib, applique les retouches, puis relit le résultat. */
'use strict';
const path = require('path'), fs = require('fs');
const APP = path.join(__dirname, '..', 'app');
global.PDFLib = require(path.join(APP, 'lib', 'pdf-lib.min.js'));
global.fontkit = require(path.join(APP, 'lib', 'fontkit.umd.min.js'));
const R = require(path.join(APP, 'retouche', 'retouche.js'));
const L = global.PDFLib;
let ok = 0, ko = 0;
function verif(c, nom) { if (c) ok++; else { ko++; console.log('  ✘ ' + nom); } }
function proche(a, b, tol, nom) { verif(Math.abs(a - b) <= tol, nom + ' : obtenu ' + a + ', attendu ' + b); }
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

(async () => {
  /* Points de la page affichée → page PDF (calculés à la main) : page 600 × 800 */
  let p = R.versPage(0, 0, 600, 800, 0); verif(p.x === 0 && p.y === 800, 'coin haut-gauche sans rotation');
  p = R.versPage(0.5, 0.25, 600, 800, 0); verif(p.x === 300 && p.y === 600, 'point sans rotation');
  p = R.versPage(0, 0, 600, 800, 90); verif(p.x === 0 && p.y === 0, 'rotation 90 : haut-gauche affiché = origine');
  p = R.versPage(1, 0, 600, 800, 90); verif(p.x === 0 && p.y === 800, 'rotation 90 : haut-droite affiché');
  p = R.versPage(0, 0, 600, 800, 180); verif(p.x === 600 && p.y === 0, 'rotation 180');
  p = R.versPage(0, 0, 600, 800, 270); verif(p.x === 600 && p.y === 800, 'rotation 270');
  const t = R.tailleAffichee(600, 800, 90); verif(t.l === 800 && t.h === 600, 'taille affichée tournée');

  /* PDF d'essai : A4, A5 tournée de 90°, Letter */
  const src = await L.PDFDocument.create();
  src.addPage([595.28, 841.89]); const p2 = src.addPage([419.53, 595.28]); p2.setRotation(L.degrees(90)); src.addPage([612, 792]);
  const octets = await src.save();
  const inf = await R.infos(octets);
  verif(inf.pages.length === 3 && inf.pages[1].rot === 90, 'infos : 3 pages, rotation d’origine lue');

  /* Réordonner, supprimer, tourner, écrire, surligner, image, aplatir */
  const ttf = fs.readFileSync(path.join(APP, 'polices', 'ttf', 'quicksand-latin-400-normal.ttf'));
  const res = await R.appliquer(octets, {
    pages: [{src: 2, rot: 0}, {src: 1, rot: 0}, {src: 0, rot: 90}],
    ajouts: [
      {page: 0, type: 'texte', u: 0.1, v: 0.1, w: 0.8, h: 0.2, texte: 'Séance 15,00 € — l’été, œuvre', taille: 18, couleur: '#4A7C6F', police: 'quicksand'},
      {page: 1, type: 'texte', u: 0.1, v: 0.1, w: 0.8, h: 0.2, texte: 'Texte sur page tournée « ok »', taille: 14, couleur: '#000000'},
      {page: 0, type: 'rect', u: 0.1, v: 0.5, w: 0.3, h: 0.05, couleur: '#FFEB3B', opacite: 0.35},
      {page: 2, type: 'image', u: 0.5, v: 0.5, w: 0.2, h: 0.1, octets: PNG, typeImage: 'png'}
    ],
    aplatir: {1: {octets: PNG, typeImage: 'png'}}
  }, {polices: {quicksand: ttf}});
  const doc = await L.PDFDocument.load(res);
  verif(doc.getPageCount() === 3, 'trois pages');
  proche(doc.getPage(0).getWidth(), 612, 0.01, 'page 1 = ancienne page 3 (Letter)');
  verif(doc.getPage(1).getWidth() > doc.getPage(1).getHeight(), 'page aplatie : dimensions de la page affichée (paysage)');
  verif(doc.getPage(1).getRotation().angle === 0, 'page aplatie sans rotation');
  verif(doc.getPage(2).getRotation().angle === 90, 'rotation ajoutée à l’ancienne page 1');
  const brut = Buffer.from(res).toString('latin1');
  verif(/FontFile2/.test(brut) && /Quicksand/i.test(brut), 'police Quicksand intégrée au PDF');
  verif(/Helvetica/.test(brut), 'police standard pour le texte sans police choisie');
  fs.writeFileSync(path.join(require('os').tmpdir(), 'banc-retouche.pdf'), res);

  /* Supprimer une page, garder au moins une page */
  const une = await L.PDFDocument.load(await R.appliquer(octets, {pages: [{src: 1, rot: 0}]}));
  verif(une.getPageCount() === 1 && Math.abs(une.getPage(0).getWidth() - 419.53) < 0.01, 'suppression de deux pages');
  let refus = false; try { await R.appliquer(octets, {pages: []}); } catch (e) { refus = true; } verif(refus, 'refus d’un document sans page');
  refus = false; try { await R.appliquer(octets, {pages: [{src: 7}]}); } catch (e) { refus = true; } verif(refus, 'refus d’une page inexistante');

  /* Assembler */
  const ass = await L.PDFDocument.load(await R.assembler([octets, res, octets]));
  verif(ass.getPageCount() === 9, 'assemblage 3 + 3 + 3 pages');
  refus = false; try { await R.assembler([]); } catch (e) { refus = true; } verif(refus, 'assemblage vide refusé');

  console.log((ko ? '❌' : '✅') + ' Banc RETOUCHE (PDF existants) : ' + ok + ' contrôles justes, ' + ko + ' faux');
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log('❌ Banc RETOUCHE : ' + e.stack); process.exit(1); });
