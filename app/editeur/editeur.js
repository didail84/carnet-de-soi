/*
 * Un chemin vers Soi — éditeur commun des flyers et des documents du Studio PDF
 * ------------------------------------------------------------------
 * Sélection multiple (Maj+clic), glisser, agrandir, rotation, aligner / répartir, grouper, verrouiller,
 * grille et repères magnétiques, zoom, copier le style, annuler / rétablir (Ctrl+Z, Ctrl+Maj+Z),
 * accessoires, pastilles, fonds, photos à masque, champs de formulaire, polices personnelles.
 */
(function () {
  'use strict';
  var U = window.CarnetUI; if (!U || !window.RENDU) return;
  var O = U.outils, esc = O.esc, options = O.options, R = window.RENDU;
  var D = function () { return U.donnees(); };
  var ed = {obj: null, idx: 0, sel: [], annuler: [], refaire: [], imgs: {}, avant: null, zoom: 1, grille: false, style: null, retour: 'flyers', fermer: null};

  function faces() { return R.facesDe(ed.obj); }
  function estDoc() { return !!ed.obj.pages; }
  function page() { var f = faces(); if (ed.idx >= f.length) ed.idx = f.length - 1; return f[ed.idx]; }
  function blocs() { return page().blocs; }
  function parId(id) { return CDS.parId(blocs(), id); }
  function premier() { return ed.sel.length ? parId(ed.sel[0]) : null; }
  function selection() { return ed.sel.map(parId).filter(Boolean); }
  function memoriser() { ed.annuler.push(JSON.stringify(ed.obj)); if (ed.annuler.length > 100) ed.annuler.shift(); ed.refaire = []; }
  var minuteur = null, minuteurMini = null;
  function sauver() {
    ed.obj.modifie = O.auj();
    clearTimeout(minuteur); minuteur = setTimeout(function () { O.enregistrer(); }, 300);
    clearTimeout(minuteurMini); minuteurMini = setTimeout(miniature, 900);
  }
  function miniature() {
    var o = ed.obj; if (!o) return;
    R.preparer(o).then(function (imgs) {
      var F = CDS.FORMATS[o.format] || CDS.FORMATS.A4, f = R.facesDe(o)[0];
      o.miniature = R.rendreCanvas(f, 240, Math.round(240 * F.h / F.l), 0, imgs).toDataURL('image/jpeg', 0.72); O.enregistrer();
    });
  }
  function liste() { return estDoc() ? D().creations : D().flyers; }
  function remplacer(json) {
    var n = JSON.parse(json), l = liste(), i = l.indexOf(ed.obj); if (i < 0) return;
    l[i] = n; ed.obj = n; ed.sel = ed.sel.filter(function (id) { return parId(id); }); sauver(); U.rendre();
  }
  function annuler() { if (!ed.annuler.length) return O.toast('Rien à annuler', 'info'); ed.refaire.push(JSON.stringify(ed.obj)); remplacer(ed.annuler.pop()); }
  function refaire() { if (!ed.refaire.length) return; ed.annuler.push(JSON.stringify(ed.obj)); remplacer(ed.refaire.pop()); }

  /* ================== Contrôles du panneau ================== */
  function curseur(k, label, val, min, max, pas, unite) {
    return '<div class="champ fly-curseur"><label for="fly-' + k + '">' + esc(label) + ' <b id="fly-v-' + k.replace('.', '-') + '">' + esc(val) + (unite || '') + '</b></label><input type="range" id="fly-' + k + '" data-fly="' + k + '" data-unite="' + (unite || '') + '" min="' + min + '" max="' + max + '" step="' + (pas || 1) + '" value="' + esc(val) + '"></div>';
  }
  function coul(k, label, val) { return '<div class="champ"><label for="fly-' + k + '">' + esc(label) + '</label><input type="color" id="fly-' + k + '" data-fly="' + k + '" value="' + esc(val || '#ffffff') + '"></div>'; }
  function choix(k, label, obj, val) { return '<div class="champ"><label for="fly-' + k + '">' + esc(label) + '</label><select id="fly-' + k + '" data-fly="' + k + '">' + options(obj, val) + '</select></div>'; }
  function coche(k, label, val) { return '<label class="coche"><input type="checkbox" data-fly="' + k + '"' + (val ? ' checked' : '') + '> ' + esc(label) + '</label>'; }
  function selectPolice(val) {
    var g = {}; R.POLICES.forEach(function (p) { (g[p.groupe] = g[p.groupe] || []).push(p.nom); });
    var perso = (D().polices || []).map(function (p) { return p.nom; }); if (perso.length) g['Mes polices'] = perso;
    return '<div class="champ"><label for="fly-police">Police</label><select id="fly-police" data-fly="b.police">' + Object.keys(g).map(function (k) {
      return '<optgroup label="' + esc(k) + '">' + g[k].map(function (n) { return '<option value="' + esc(n) + '" style="font-family:\'' + esc(n) + '\';font-size:15px"' + (n === val ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</optgroup>';
    }).join('') + '</select><div class="btns" style="margin-top:4px"><label class="btn petit">+ Ajouter ma police<input type="file" accept=".ttf,.otf,.woff,.woff2" data-fly-police="1" hidden></label></div></div>';
  }
  var TITRES = {texte: 'Texte', forme: 'Forme', icone: 'Accessoire', accessoire: 'Accessoire', badge: 'Pastille', qr: 'QR code', photo: 'Photo', champ: 'Champ à remplir'};

  function panneau() {
    var o = ed.obj, f = page(), b = premier(), fi = f.filtres || {}, v = f.voile || {}, fo = f.fond || {};
    var h = '';
    if (ed.sel.length > 1) {
      var grp = selection().every(function (x) { return x.groupe && x.groupe === selection()[0].groupe; });
      h += '<div class="fly-sec"><h4>' + ed.sel.length + ' éléments choisis <button class="btn petit" data-act="ed-desel">Fermer</button></h4>' + outilsAligner(true) +
        '<div class="btns" style="margin-top:8px">' + (grp ? '<button class="btn petit" data-act="ed-degrouper">Dégrouper</button>' : '<button class="btn petit" data-act="ed-grouper">Grouper</button>') + '<button class="btn petit" data-act="ed-copie">Dupliquer</button><button class="btn petit dang" data-act="ed-suppr">Supprimer</button></div></div>';
    } else if (b) {
      h += '<div class="fly-sec"><h4>' + esc(TITRES[b.type] || 'Élément') + (b.verrou ? ' 🔒' : '') + ' <button class="btn petit" data-act="ed-desel">Fermer</button></h4>';
      if (b.type === 'texte') {
        h += '<div class="champ"><label for="fly-auto">Contenu</label><select id="fly-auto" data-fly="b.auto"><option value="">Texte libre</option>' + options({planning: 'Planning des cours (automatique)', tarifs: 'Tarifs (automatique)', contact: 'Coordonnées (automatique)'}, b.auto) + '</select></div>';
        h += '<div class="champ"><textarea id="fly-texte" data-fly="b.texte" rows="4"' + (b.auto ? ' disabled' : '') + '>' + esc(b.auto ? CDS.texteAuto(D(), b.auto) : b.texte) + '</textarea>' +
          (b.auto ? '<span class="aide-champ">Mis à jour tout seul. Choisissez « Texte libre » pour le modifier.</span>' : '<div class="btns fly-balises"><button class="btn petit" data-act="ed-balise" data-b="**" title="Gras"><b>G</b></button><button class="btn petit" data-act="ed-balise" data-b="*" title="Italique"><i>I</i></button><button class="btn petit" data-act="ed-balise" data-b="[+]" title="Plus grand">A+</button><button class="btn petit" data-act="ed-balise" data-b="[-]" title="Plus petit">A−</button><input type="color" id="fly-balise-c" value="#E9A27A" title="Couleur"><button class="btn petit" data-act="ed-balise" data-b="couleur">Colorer</button></div><span class="aide-champ">Sélectionnez des mots puis un bouton : **gras**, *italique*, [+]plus grand[/], [#c0ffee]couleur[/].</span>') + '</div>';
        h += selectPolice(b.police) + curseur('b.taille', 'Taille', Math.round(b.taille), 8, 240, 1) + '<div class="ligne2">' + coul('b.couleur', 'Couleur', b.couleur) + choix('b.align', 'Alignement', {left: 'À gauche', center: 'Centré', right: 'À droite'}, b.align || 'center') + '</div>';
        h += '<div class="btns">' + coche('b.gras', 'Gras', b.gras) + coche('b.italique', 'Italique', b.italique) + coche('b.majuscules', 'MAJUSCULES', b.majuscules) + '</div>';
        h += curseur('b.interligne', 'Interligne', Math.round((b.interligne || 1.22) * 100), 70, 250, 5, ' %') + curseur('b.espacement', 'Espacement des lettres', Math.round(b.espacement || 0), -10, 60, 1) + curseur('b.courbe', 'Texte en arc', Math.round(b.courbe || 0), -100, 100, 5);
        h += '<details class="fly-plus"><summary>Effets : ombre, contour, dégradé, encadré</summary>' +
          coche('b.ombre', 'Ombre', R.aOmbre(b)) + (R.aOmbre(b) ? '<div class="ligne2">' + coul('b.ombreCouleur', 'Couleur de l’ombre', b.ombreCouleur || '#000000') + curseur('b.ombreFlou', 'Flou', Math.round((b.ombreFlou == null ? 0.25 : b.ombreFlou) * 100), 0, 100, 5) + '</div>' + curseur('b.ombreOpacite', 'Intensité', Math.round((b.ombreOpacite == null ? 0.35 : b.ombreOpacite) * 100), 0, 100, 5, ' %') : '') +
          coche('b.contour', 'Contour', b.contour) + (b.contour ? '<div class="ligne2">' + coul('b.contourCouleur', 'Couleur du contour', b.contourCouleur || '#1E2A27') + curseur('b.contourEp', 'Épaisseur', Math.round((b.contourEp || 0.06) * 100), 1, 25, 1) + '</div>' : '') +
          coche('b.degrade', 'Dégradé de couleur', b.degrade) + (b.degrade ? '<div class="ligne2">' + coul('b.couleur2', '2ᵉ couleur', b.couleur2 || '#E9A27A') + choix('b.degradeSens', 'Sens', {v: 'De haut en bas', h: 'De gauche à droite'}, b.degradeSens || 'v') + '</div>' : '') +
          coche('b.encadre', 'Encadré de couleur', !!b.fond) + (b.fond ? '<div class="ligne2">' + coul('b.fond', 'Couleur de l’encadré', b.fond) + curseur('b.fondOpacite', 'Opacité', Math.round((b.fondOpacite == null ? 0.85 : b.fondOpacite) * 100), 10, 100, 5, ' %') + '</div>' + curseur('b.rayon', 'Coins arrondis', Math.round((b.rayon || 0) * 1000), 0, 120, 5) : '') + '</details>';
        h += '<div class="btns"><button class="btn petit" data-act="ed-style-copier">Copier le style</button>' + (ed.style ? '<button class="btn petit" data-act="ed-style-coller">Coller le style</button>' : '') + '<button class="btn petit" data-act="ed-ia-accroche">✨ Accroches (IA)</button></div><div id="fly-ia"></div>';
      } else if (b.type === 'accessoire' || b.type === 'icone') {
        h += '<div class="btns"><button class="btn petit prim" data-act="ed-accessoires" data-remplacer="1">Changer d’accessoire</button>' + coche('b.miroir', 'Miroir', b.miroir) + '</div><div class="ligne2">' + coul('b.couleur', 'Couleur', b.couleur) + curseur('b.opacite', 'Opacité', Math.round((b.opacite == null ? 1 : b.opacite) * 100), 5, 100, 5, ' %') + '</div>';
      } else if (b.type === 'badge') {
        h += '<div class="champ"><label for="fly-btexte">Texte</label><input id="fly-btexte" data-fly="b.texte" value="' + esc(b.texte) + '"></div>' + choix('b.forme', 'Forme', {rond: 'Rond', etoile: 'Étoile', etiquette: 'Étiquette', bulle: 'Bulle', tampon: 'Tampon'}, b.forme || 'rond') +
          '<div class="ligne2">' + coul('b.fond', 'Couleur de fond', b.fond || '#2F7D4F') + coul('b.couleur', 'Couleur du texte', b.couleur || '#ffffff') + '</div>' + selectPolice(b.police || 'Josefin Sans') + curseur('b.taille', 'Taille du texte', Math.round(b.taille || 60), 10, 200, 1);
      } else if (b.type === 'forme') {
        h += choix('b.forme', 'Forme', {rect: 'Rectangle', rond: 'Rond', ligne: 'Trait'}, b.forme || 'rect') + '<div class="ligne2">' + coul('b.couleur', 'Couleur', b.couleur) + curseur('b.opacite', 'Opacité', Math.round((b.opacite == null ? 1 : b.opacite) * 100), 5, 100, 5, ' %') + '</div>' + curseur('b.rayon', 'Coins arrondis', Math.round((b.rayon || 0) * 1000), 0, 200, 5) +
          coche('b.aBordure', 'Bordure', !!b.bordure) + (b.bordure ? '<div class="ligne2">' + coul('b.bordure', 'Couleur', b.bordure) + curseur('b.bordureEp', 'Épaisseur', Math.round((b.bordureEp || 0.004) * 1000), 1, 30, 1) + '</div>' : '');
      } else if (b.type === 'photo') {
        h += '<div class="btns"><label class="btn petit prim">Choisir la photo<input type="file" accept="image/*" data-fly-fichier="bloc" hidden></label></div>' + choix('b.masque', 'Forme', {rect: 'Rectangle', rond: 'Rond', arche: 'Arche', goutte: 'Goutte', flou: 'Cercle aux bords flous'}, b.masque || (b.rond ? 'rond' : 'rect')) +
          curseur('b.zoom', 'Zoom', Math.round((b.zoom || 1) * 100), 100, 300, 5, ' %') + curseur('b.px', 'Cadrage ↔', Math.round((b.px || 0) * 100), -100, 100, 5) + curseur('b.py', 'Cadrage ↕', Math.round((b.py || 0) * 100), -100, 100, 5) + curseur('b.opacite', 'Opacité', Math.round((b.opacite == null ? 1 : b.opacite) * 100), 10, 100, 5, ' %') +
          curseur('b.rayon', 'Coins arrondis', Math.round((b.rayon || 0) * 1000), 0, 200, 5) + coche('b.aBordure', 'Bordure', !!b.bordure) + (b.bordure ? '<div class="ligne2">' + coul('b.bordure', 'Couleur', b.bordure) + curseur('b.bordureEp', 'Épaisseur', Math.round((b.bordureEp || 0.008) * 1000), 1, 40, 1) + '</div>' : '');
      } else if (b.type === 'qr') {
        h += '<div class="champ"><label for="fly-cible">Le QR code ouvre</label><input id="fly-cible" data-fly="b.cible" value="' + esc(b.cible) + '"></div><div class="btns"><button class="btn petit" data-act="ed-qr" data-c="site">Site</button><button class="btn petit" data-act="ed-qr" data-c="tel">Téléphone</button><button class="btn petit" data-act="ed-qr" data-c="mail">E-mail</button></div>' + coul('b.couleur', 'Couleur', b.couleur);
      } else if (b.type === 'champ') {
        h += '<div class="champ"><label for="fly-lib">Intitulé</label><input id="fly-lib" data-fly="b.libelle" value="' + esc(b.libelle) + '"></div><div class="champ"><label for="fly-nom">Nom du champ (sans espace)</label><input id="fly-nom" data-fly="b.nom" value="' + esc(b.nom) + '"></div>' +
          coche('b.coche', 'Case à cocher', b.coche) + coche('b.multiligne', 'Plusieurs lignes', b.multiligne) + '<p class="compte">Dans le PDF, ce champ se remplit à l’écran (Adobe Reader, navigateur…).</p>';
      }
      h += curseur('b.rot', 'Rotation', Math.round(b.rot || 0), -180, 180, 1, '°') + outilsAligner(false) +
        '<div class="btns" style="margin-top:10px"><button class="btn petit" data-act="ed-ordre" data-s="1">Devant</button><button class="btn petit" data-act="ed-ordre" data-s="-1">Derrière</button><button class="btn petit" data-act="ed-verrou">' + (b.verrou ? 'Déverrouiller' : 'Verrouiller') + '</button><button class="btn petit" data-act="ed-copie">Dupliquer</button><button class="btn petit dang" data-act="ed-suppr">Supprimer</button></div></div>';
    }
    h += '<div class="fly-sec"><h4>Ajouter</h4><div class="fly-ajouts">' + [['titre', 'Titre'], ['texte', 'Texte'], ['encart', 'Encadré'], ['planning', 'Planning'], ['tarifs', 'Tarifs'], ['contact', 'Coordonnées'], ['qr', 'QR code'], ['forme', 'Forme'], ['photo', 'Photo']].map(function (x) { return '<button class="btn petit" data-act="ed-ajout" data-t="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
      (estDoc() ? '<button class="btn petit" data-act="ed-ajout" data-t="champ">Champ à remplir</button><button class="btn petit" data-act="ed-ajout" data-t="case">Case à cocher</button>' : '') +
      '<button class="btn petit prim" data-act="ed-accessoires">✿ Accessoires…</button><button class="btn petit prim" data-act="ed-pastilles">● Pastilles…</button></div></div>';
    h += '<div class="fly-sec"><h4>Fond de la page</h4>' + coul('couleurFond', 'Couleur', f.couleurFond) +
      choix('fd.type', 'Effet', {uni: 'Uni', degrade: 'Dégradé', radial: 'Halo', motif: 'Motif', texture: 'Texture'}, fo.type || 'uni') +
      (fo.type && fo.type !== 'uni' ? coul('fd.couleur2', fo.type === 'degrade' || fo.type === 'radial' ? '2ᵉ couleur' : 'Couleur du motif', fo.couleur2 || '#ffffff') : '') +
      (fo.type === 'degrade' ? curseur('fd.angle', 'Direction', fo.angle || 180, 0, 360, 15, '°') : '') +
      (fo.type === 'motif' ? choix('fd.motif', 'Motif', {points: 'Petits points', pois: 'Pois', lignes: 'Rayures', vagues: 'Vagues', chevrons: 'Chevrons', losanges: 'Losanges', feuilles: 'Feuilles'}, fo.motif || 'points') : '') +
      (fo.type === 'texture' ? choix('fd.texture', 'Texture', {papier: 'Papier', aquarelle: 'Aquarelle', lin: 'Lin', kraft: 'Grain'}, fo.texture || 'papier') : '') +
      (fo.type === 'motif' || fo.type === 'texture' ? curseur('fd.opaciteMotif', 'Intensité', Math.round((fo.opaciteMotif == null ? 0.5 : fo.opaciteMotif) * 100), 5, 100, 5, ' %') + curseur('fd.echelle', 'Taille', Math.round((fo.echelle || 1) * 100), 40, 300, 10, ' %') : '') +
      '<div class="fly-palettes">' + PALETTES.map(function (p, i) { return '<button class="fly-palette" data-act="ed-palette" data-i="' + i + '" title="' + esc(p.nom) + '">' + p.c.map(function (c) { return '<span style="background:' + c + '"></span>'; }).join('') + '</button>'; }).join('') + '</div></div>';
    h += '<div class="fly-sec"><h4>Photo de fond</h4><div class="btns"><label class="btn petit prim">' + (f.photoId ? 'Changer la photo' : 'Choisir une photo') + '<input type="file" accept="image/*" data-fly-fichier="fond" hidden></label>' + (f.photoId ? '<button class="btn petit" data-act="ed-sans-photo">Retirer</button>' : '') + '</div>' +
      (f.photoId ? curseur('zoom', 'Zoom', Math.round((f.zoom || 1) * 100), 100, 300, 5, ' %') + curseur('px', 'Cadrage ↔', Math.round((f.px || 0) * 100), -100, 100, 5) + curseur('py', 'Cadrage ↕', Math.round((f.py || 0) * 100), -100, 100, 5) +
        curseur('lum', 'Luminosité', fi.lum || 100, 50, 150, 1, ' %') + curseur('contraste', 'Contraste', fi.contraste || 100, 50, 150, 1, ' %') + curseur('nb', 'Noir et blanc', fi.nb || 0, 0, 100, 5, ' %') + curseur('sepia', 'Sépia', fi.sepia || 0, 0, 100, 5, ' %') + curseur('flou', 'Flou doux', fi.flou || 0, 0, 20, 1) +
        choix('v.sens', 'Voile pour lire le texte', {aucun: 'Aucun', bas: 'Plus foncé en bas', haut: 'Plus foncé en haut', plein: 'Uniforme'}, v.sens || 'aucun') + (v.sens && v.sens !== 'aucun' ? '<div class="ligne2">' + coul('v.couleur', 'Couleur', v.couleur) + curseur('v.opacite', 'Intensité', Math.round((v.opacite || 0) * 100), 0, 100, 5, ' %') + '</div>' : '') : '') + '</div>';
    h += '<div class="fly-sec"><h4>' + (estDoc() ? 'Document' : 'Flyer') + '</h4>' + choix('format', 'Format', Object.keys(CDS.FORMATS).filter(function (k) { return !estDoc() || CDS.FORMATS[k].imprime; }).reduce(function (m, k) { m[k] = CDS.FORMATS[k].nom; return m; }, {}), o.format) +
      (estDoc() ? '<div class="btns"><button class="btn petit" data-act="ed-page-ajout">+ Page vierge</button><button class="btn petit" data-act="ed-page-dupliquer">Dupliquer la page</button><button class="btn petit" data-act="ed-page-monter">Page ↑</button><button class="btn petit" data-act="ed-page-descendre">Page ↓</button>' + (faces().length > 1 ? '<button class="btn petit dang" data-act="ed-page-suppr">Supprimer la page</button>' : '') + '</div>'
        : (o.verso && ed.idx === 1 ? '<button class="btn petit dang" data-act="ed-suppr-verso">Retirer le verso</button>' : '')) +
      '<div class="btns" style="margin-top:8px"><button class="btn petit" data-act="ed-ia-relire">✨ Relire les fautes (IA)</button></div><div id="fly-ia-relire"></div></div>';
    return h;
  }
  function outilsAligner(plusieurs) {
    return '<div class="fly-aligner"><span class="compte">' + (plusieurs ? 'Aligner entre eux' : 'Placer dans la page') + '</span><div class="btns">' +
      [['g', '⇤', 'À gauche'], ['ch', '↔', 'Centré'], ['d', '⇥', 'À droite'], ['h', '⤒', 'En haut'], ['cv', '↕', 'Au milieu'], ['b', '⤓', 'En bas']].map(function (a) { return '<button class="btn petit" data-act="ed-aligner" data-a="' + a[0] + '" title="' + a[2] + '">' + a[1] + '</button>'; }).join('') +
      (plusieurs ? '<button class="btn petit" data-act="ed-repartir" data-a="h" title="Répartir horizontalement">⋯</button><button class="btn petit" data-act="ed-repartir" data-a="v" title="Répartir verticalement">⋮</button>' : '') + '</div></div>';
  }
  var PALETTES = [
    {nom: 'Sauge', c: ['#4A7C6F', '#1E2A27', '#ffffff']}, {nom: 'Lavande', c: ['#8A7FB0', '#3B3355', '#ffffff']}, {nom: 'Terre de Provence', c: ['#C98B5B', '#5A3A24', '#FFF7EC']},
    {nom: 'Lever de soleil', c: ['#E9A27A', '#7A3E2B', '#ffffff']}, {nom: 'Ciel', c: ['#7FA7C6', '#22384B', '#ffffff']}, {nom: 'Lin', c: ['#EFE8DA', '#B9AA8C', '#3A342A']},
    {nom: 'Nuit étoilée', c: ['#1F2A44', '#0E1424', '#F2E6C9']}, {nom: 'Rose poudré', c: ['#E8C4C0', '#7A4A47', '#3D2A29']}
  ];

  /* ================== Écran de l'éditeur ================== */
  function vue() {
    var o = ed.obj, F = CDS.FORMATS[o.format] || CDS.FORMATS.A4, f = faces();
    var nav = estDoc() ? f.map(function (x, i) { return '<button class="btn petit' + (i === ed.idx ? ' prim' : '') + '" data-act="ed-page" data-i="' + i + '">' + (i + 1) + '</button>'; }).join('') + '<button class="btn petit" data-act="ed-page-ajout" title="Ajouter une page">+</button>'
      : '<button class="btn petit' + (ed.idx === 0 ? ' prim' : '') + '" data-act="ed-page" data-i="0">Recto</button>' + (o.verso ? '<button class="btn petit' + (ed.idx === 1 ? ' prim' : '') + '" data-act="ed-page" data-i="1">Verso</button>' : (F.imprime ? '<button class="btn petit" data-act="ed-ajout-verso">+ Verso</button>' : ''));
    return '<div class="fly-ed"><div class="fly-barre"><button class="btn petit" data-act="ed-fermer">← ' + (estDoc() ? 'Studio PDF' : 'Mes flyers') + '</button>' +
      '<input class="fly-titre" data-fly="titre" value="' + esc(o.titre) + '" aria-label="Titre">' + '<div class="fly-faces">' + nav + '</div><span class="esp"></span>' +
      '<button class="btn petit" data-act="ed-zoom" data-z="-1" title="Zoom arrière">−</button><span class="compte" id="ed-zoom-val">' + Math.round(ed.zoom * 100) + ' %</span><button class="btn petit" data-act="ed-zoom" data-z="1" title="Zoom avant">+</button>' +
      '<button class="btn petit' + (ed.grille ? ' prim' : '') + '" data-act="ed-grille" title="Grille magnétique">▦</button><button class="btn petit" data-act="ed-annuler" title="Ctrl+Z">↶</button><button class="btn petit" data-act="ed-refaire" title="Ctrl+Maj+Z">↷</button>' +
      '<button class="btn petit prim" data-act="ed-exporter">⤓ Exporter</button></div>' +
      '<div class="fly-corps"><div class="fly-zone" id="fly-zone"><div class="fly-page' + (ed.grille ? ' grille' : '') + '" id="fly-page"><canvas id="fly-canvas"></canvas><div class="fly-calque" id="fly-calque"></div><div class="fly-guide v" id="fly-guide-v" hidden></div><div class="fly-guide h" id="fly-guide-h" hidden></div></div>' +
      '<p class="compte fly-astuce">Clic : choisir · Maj+clic : en choisir plusieurs · glisser : déplacer · coin : agrandir · flèches : ajuster · Suppr : enlever</p></div>' +
      '<aside class="fly-panneau" id="fly-panneau">' + panneau() + '</aside></div></div>';
  }
  var raf = false;
  function redessiner() {
    if (raf) return; raf = true;
    requestAnimationFrame(function () {
      raf = false;
      var c = document.getElementById('fly-canvas'); if (!c || !ed.obj) return;
      var r = window.devicePixelRatio || 1, W = Math.round(c.clientWidth * r), H = Math.round(c.clientHeight * r); if (!W || !H) return;
      if (c.width !== W) c.width = W; if (c.height !== H) c.height = H;
      var ctx = c.getContext('2d'); ctx.clearRect(0, 0, W, H);
      R.dessinerFace(ctx, page(), W, H, 0, ed.imgs, D());
    });
  }
  function poignees() {
    var cal = document.getElementById('fly-calque'); if (!cal) return;
    cal.innerHTML = blocs().map(function (b) {
      var lib = b.type === 'texte' ? (CDS.texteBrut(R.texteDe(b, D())).split('\n')[0] || 'Texte') : TITRES[b.type] || b.type;
      return '<div class="fly-bloc' + (ed.sel.indexOf(b.id) >= 0 ? ' sel' : '') + (b.verrou ? ' verrou' : '') + '" data-b="' + b.id + '" style="left:' + b.x * 100 + '%;top:' + b.y * 100 + '%;width:' + b.w * 100 + '%;height:' + b.h * 100 + '%;transform:rotate(' + (b.rot || 0) + 'deg)" title="' + esc(lib) + '"><span class="fly-coin" data-coin="1"></span></div>';
    }).join('');
  }
  function ajuster() {
    var z = document.getElementById('fly-zone'), p = document.getElementById('fly-page'); if (!z || !p) return;
    var F = CDS.FORMATS[ed.obj.format] || CDS.FORMATS.A4, ratio = F.h / F.l;
    var lw = z.clientWidth - 32, lh = Math.max(320, window.innerHeight - z.getBoundingClientRect().top - 60);
    var w = Math.max(200, Math.floor(Math.min(lw, lh / ratio) * ed.zoom));
    p.style.width = w + 'px'; p.style.height = Math.round(w * ratio) + 'px';
    redessiner();
  }
  function apres() {
    if (!ed.obj) return;
    ajuster(); poignees();
    R.preparer(ed.obj).then(function (m) { ed.imgs = m; redessiner(); });
    document.getElementById('fly-calque').addEventListener('pointerdown', debutGlisser);
    document.getElementById('fly-calque').addEventListener('dblclick', function () { var t = document.getElementById('fly-texte'); if (t && !t.disabled) { t.focus(); t.select(); } });
    var pan = document.getElementById('fly-panneau');
    pan.addEventListener('focusin', function () { ed.avant = JSON.stringify(ed.obj); });
    pan.addEventListener('input', reglage); pan.addEventListener('change', reglage);
    document.querySelector('.fly-titre').addEventListener('input', function (e) { ed.obj.titre = e.target.value; sauver(); });
  }
  window.addEventListener('resize', function () { if (ed.obj && document.getElementById('fly-page')) ajuster(); });
  function rafraichirPanneau() { var p = document.getElementById('fly-panneau'); if (p) { var s = p.scrollTop; p.innerHTML = panneau(); p.scrollTop = s; } }
  function choisir(ids) { ed.sel = ids; poignees(); rafraichirPanneau(); }
  function groupeDe(b) { return b.groupe ? blocs().filter(function (x) { return x.groupe === b.groupe; }).map(function (x) { return x.id; }) : [b.id]; }

  /* ================== Glisser, agrandir, repères ================== */
  function debutGlisser(e) {
    var el = e.target.closest('.fly-bloc');
    if (!el) { if (ed.sel.length) choisir([]); return; }
    var b = parId(el.dataset.b); if (!b) return;
    var ids = groupeDe(b);
    if (e.shiftKey) { var s = ed.sel.slice(); ids.forEach(function (id) { var i = s.indexOf(id); if (i >= 0) s.splice(i, 1); else s.push(id); }); choisir(s); return; }
    if (ed.sel.indexOf(b.id) < 0) choisir(ids);
    if (b.verrou) return;
    e.preventDefault();
    var pg = document.getElementById('fly-page').getBoundingClientRect(), coin = !!e.target.dataset.coin;
    var mobiles = selection().filter(function (x) { return !x.verrou; }), dep = mobiles.map(function (x) { return {b: x, x: x.x, y: x.y, w: x.w, h: x.h}; });
    var x0 = e.clientX, y0 = e.clientY, bouge = false, avant = JSON.stringify(ed.obj);
    var gv = document.getElementById('fly-guide-v'), gh = document.getElementById('fly-guide-h');
    var autres = blocs().filter(function (x) { return ed.sel.indexOf(x.id) < 0; });
    function aimanter(val, cibles) { var m = null; cibles.forEach(function (c) { if (Math.abs(val - c) < 0.008 && (m === null || Math.abs(val - c) < Math.abs(val - m))) m = c; }); return m; }
    function bouger(ev) {
      var dx = (ev.clientX - x0) / pg.width, dy = (ev.clientY - y0) / pg.height;
      if (!bouge && Math.abs(dx) + Math.abs(dy) < 0.004) return; bouge = true;
      if (coin) { var d0 = dep[0]; b.w = Math.max(0.02, Math.min(1.5, d0.w + dx)); b.h = Math.max(0.015, Math.min(1.5, d0.h + dy)); if (ev.shiftKey) b.h = b.w * d0.h / d0.w; if (ed.grille) { b.w = Math.round(b.w * 40) / 40; b.h = Math.round(b.h * 40) / 40; } }
      else {
        var b0 = dep[0], nx = b0.x + dx, ny = b0.y + dy;
        if (ed.grille) { nx = Math.round(nx * 40) / 40; ny = Math.round(ny * 40) / 40; }
        /* Repères : centre de la page, bords et centres des autres éléments */
        var cxs = [0.5, 0.05, 0.95], cys = [0.5, 0.05, 0.95];
        autres.forEach(function (a) { cxs.push(a.x, a.x + a.w / 2, a.x + a.w); cys.push(a.y, a.y + a.h / 2, a.y + a.h); });
        var gx = null, gy = null;
        [[0, 'g'], [b0.w / 2, 'c'], [b0.w, 'd']].some(function (o) { var m = aimanter(nx + o[0], cxs); if (m !== null) { nx = m - o[0]; gx = m; return true; } return false; });
        [[0, 'h'], [b0.h / 2, 'c'], [b0.h, 'b']].some(function (o) { var m = aimanter(ny + o[0], cys); if (m !== null) { ny = m - o[0]; gy = m; return true; } return false; });
        gv.hidden = gx === null; if (gx !== null) gv.style.left = gx * 100 + '%';
        gh.hidden = gy === null; if (gy !== null) gh.style.top = gy * 100 + '%';
        var ddx = nx - b0.x, ddy = ny - b0.y;
        dep.forEach(function (d) { d.b.x = Math.max(-0.5, Math.min(1.2, d.x + ddx)); d.b.y = Math.max(-0.5, Math.min(1.2, d.y + ddy)); });
      }
      poignees(); redessiner();
    }
    function fin() {
      window.removeEventListener('pointermove', bouger); window.removeEventListener('pointerup', fin); gv.hidden = true; gh.hidden = true;
      if (bouge) { ed.annuler.push(avant); ed.refaire = []; sauver(); }
    }
    window.addEventListener('pointermove', bouger); window.addEventListener('pointerup', fin);
  }

  /* ================== Réglages ================== */
  function reglage(e) {
    var el = e.target;
    if (el.dataset.flyFichier && e.type === 'change') return choisirPhoto(el);
    if (el.dataset.flyPolice && e.type === 'change') return ajouterPolice(el);
    var k = el.dataset.fly; if (!k) return;
    var f = page(), b = premier(), val = el.type === 'checkbox' ? el.checked : el.value, n = el.type === 'range' ? +val : null;
    if (el.type === 'range') { var aff = document.getElementById('fly-v-' + k.replace('.', '-')); if (aff) aff.textContent = val + (el.dataset.unite || ''); }
    var refaitPanneau = false;
    if (k.indexOf('b.') === 0 && b) {
      var p = k.slice(2), cibles = p === 'texte' || p === 'auto' || p === 'libelle' || p === 'nom' || p === 'cible' ? [b] : selection();
      cibles.forEach(function (x) {
        if (p === 'encadre') { x.fond = val ? '#ffffff' : ''; if (val && x.couleur === '#ffffff') x.couleur = '#1E2A27'; refaitPanneau = true; }
        else if (p === 'aBordure') { x.bordure = val ? '#ffffff' : ''; refaitPanneau = true; }
        else if (p === 'auto') { if (!val && x.auto) x.texte = CDS.texteAuto(D(), x.auto); x.auto = val; refaitPanneau = true; }
        else if (['fondOpacite', 'opacite', 'ombreFlou', 'ombreOpacite', 'contourEp', 'interligne'].indexOf(p) >= 0) x[p] = n / 100;
        else if (p === 'zoom') x.zoom = n / 100;
        else if (p === 'px' || p === 'py') x[p] = n / 100;
        else if (p === 'rayon' || p === 'bordureEp') x[p] = n / 1000;
        else if (['taille', 'rot', 'espacement', 'courbe'].indexOf(p) >= 0) x[p] = n;
        else { x[p] = val; if (['ombre', 'contour', 'degrade', 'coche', 'masque'].indexOf(p) >= 0) refaitPanneau = true; }
      });
      if (p === 'texte' || p === 'auto' || p === 'rot') poignees();
    } else if (k.indexOf('v.') === 0) {
      f.voile = f.voile || {}; var q = k.slice(2); f.voile[q] = q === 'opacite' ? n / 100 : val;
      if (q === 'sens') { if (val !== 'aucun' && !f.voile.opacite) f.voile.opacite = 0.5; refaitPanneau = true; }
    } else if (k.indexOf('fd.') === 0) {
      f.fond = f.fond || {type: 'uni'}; var r = k.slice(3);
      f.fond[r] = r === 'opaciteMotif' || r === 'echelle' ? n / 100 : r === 'angle' ? n : val;
      if (r === 'type') { if (!f.fond.couleur2) f.fond.couleur2 = val === 'degrade' || val === 'radial' ? '#E4EFEB' : '#ffffff'; refaitPanneau = true; }
    } else if (k === 'zoom') f.zoom = n / 100;
    else if (k === 'px' || k === 'py') f[k] = n / 100;
    else if (['lum', 'contraste', 'nb', 'sepia', 'flou'].indexOf(k) >= 0) { f.filtres = f.filtres || {}; f.filtres[k] = n; }
    else if (k === 'couleurFond') f.couleurFond = val;
    else if (k === 'format') {
      if (e.type !== 'change') return;
      ed.obj.format = val; if (!estDoc() && !CDS.FORMATS[val].imprime) { ed.obj.verso = null; ed.idx = 0; }
      memoriserSiChange(); sauver(); U.rendre(); return;
    }
    if (e.type === 'change') { memoriserSiChange(); if (refaitPanneau) rafraichirPanneau(); }
    redessiner(); sauver();
  }
  function memoriserSiChange() { if (ed.avant && ed.avant !== JSON.stringify(ed.obj)) { ed.annuler.push(ed.avant); ed.refaire = []; } ed.avant = JSON.stringify(ed.obj); }
  function choisirPhoto(el) {
    var fichier = el.files && el.files[0]; if (!fichier) return;
    O.toast('Préparation de la photo…', 'info');
    MEDIA.preparerPhoto(fichier).then(function (blob) { return MEDIA.mettre({nom: fichier.name, blob: blob}); }).then(function (rec) {
      memoriser();
      if (el.dataset.flyFichier === 'bloc' && premier()) premier().photoId = rec.id;
      else { var f = page(); f.photoId = rec.id; f.zoom = 1; f.px = 0; f.py = 0; if (!f.voile || f.voile.sens === 'aucun') f.voile = {couleur: '#1E2A27', opacite: 0.5, sens: 'bas'}; }
      return R.preparer(ed.obj).then(function (m) { ed.imgs = m; sauver(); rafraichirPanneau(); redessiner(); O.toast('Photo ajoutée', 'ok'); });
    }).catch(function (err) { O.toast(err.message, 'bad'); });
  }
  function ajouterPolice(el) {
    var fichier = el.files && el.files[0]; if (!fichier) return;
    var nom = fichier.name.replace(/\.(ttf|otf|woff2?)$/i, '').replace(/[-_]+/g, ' ').replace(/\s+(regular|normal)$/i, '').trim();
    fichier.arrayBuffer().then(function (octets) {
      return R.ajouterPolicePerso(nom, octets).then(function () { return MEDIA.mettre({nom: fichier.name, blob: new Blob([octets], {type: 'font/' + fichier.name.split('.').pop()})}); });
    }).then(function (rec) {
      if (!(D().polices || []).some(function (p) { return p.nom === nom; })) D().polices.push({nom: nom, mediaId: rec.id});
      var b = premier(); if (b) { memoriser(); b.police = nom; }
      O.enregistrer(); rafraichirPanneau(); redessiner(); O.toast('Police « ' + nom + ' » ajoutée', 'ok');
    }).catch(function () { O.toast('Ce fichier de police n’est pas lisible', 'bad'); });
  }
  /* Recharge les polices personnelles au démarrage */
  function chargerPolicesPerso() {
    (D().polices || []).forEach(function (p) { MEDIA.lire(p.mediaId).then(function (r) { if (r) r.blob.arrayBuffer().then(function (o) { R.ajouterPolicePerso(p.nom, o); }); }); });
  }
  setTimeout(chargerPolicesPerso, 1500);

  /* Touches de l'éditeur (avant le socle, pour que Ctrl+Z annule dans l'éditeur) */
  window.addEventListener('keydown', function (e) {
    if (!ed.obj || !document.getElementById('fly-page')) return;
    var dansChamp = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || ''), c = e.ctrlKey || e.metaKey;
    if (c && (e.key === 'z' || e.key === 'Z') && !dansChamp) { e.preventDefault(); e.stopImmediatePropagation(); if (e.shiftKey) refaire(); else annuler(); return; }
    if (c && (e.key === 'd' || e.key === 'D') && !dansChamp && ed.sel.length) { e.preventDefault(); e.stopImmediatePropagation(); ACT['ed-copie'](); return; }
    if (!ed.sel.length || dansChamp) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); ACT['ed-suppr'](); return; }
    if (e.key === 'Escape') { choisir([]); e.stopImmediatePropagation(); return; }
    var pas = e.shiftKey ? 0.02 : 0.004, k = {ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas]}[e.key];
    if (k) { e.preventDefault(); if (!e.repeat) memoriser(); selection().forEach(function (b) { if (!b.verrou) { b.x += k[0]; b.y += k[1]; } }); poignees(); redessiner(); sauver(); }
  }, true);

  function nouveauBloc(t) {
    var base = {id: CDS.id('b'), x: 0.2, y: 0.42, w: 0.6, h: 0.1}, doc = estDoc(), clair = doc || page().couleurFond === '#ffffff' || page().couleurFond === '#F6F4EF';
    var txt = function (o) { return Object.assign({type: 'texte', texte: '', police: doc ? 'Lato' : 'Quicksand', taille: doc ? 22 : 40, couleur: clair ? '#24302D' : '#ffffff', align: doc ? 'left' : 'center', fond: '', fondOpacite: 0.88, rayon: 0.02, auto: '', ombre: !clair}, base, o); };
    return ({
      titre: function () { return txt({texte: 'Votre titre', police: 'Cormorant Garamond', taille: doc ? 52 : 90, gras: true, x: 0.08, w: 0.84, h: 0.12, align: 'center'}); },
      texte: function () { return txt({texte: 'Votre texte'}); },
      encart: function () { return txt({texte: 'Informations pratiques', fond: clair ? '#E4EFEB' : '#ffffff', couleur: '#1E2A27', gras: true, x: 0.1, w: 0.8, h: 0.12, ombre: false}); },
      planning: function () { return txt({auto: 'planning', fond: '#ffffff', couleur: '#1E2A27', align: 'left', taille: doc ? 20 : 30, x: 0.08, w: 0.84, h: 0.2, ombre: false}); },
      tarifs: function () { return txt({auto: 'tarifs', taille: doc ? 19 : 28, x: 0.08, w: 0.84, h: 0.1}); },
      contact: function () { return txt({auto: 'contact', taille: doc ? 19 : 28, align: 'left', x: 0.08, y: 0.83, w: 0.6, h: 0.12}); },
      qr: function () { return Object.assign(base, {type: 'qr', cible: D().asso.site || 'https://yoga-therapie-04.fr', couleur: '#1E2A27', x: 0.74, y: 0.83, w: 0.18, h: 0.12}); },
      forme: function () { return Object.assign(base, {type: 'forme', forme: 'rect', couleur: clair ? '#E4EFEB' : '#ffffff', opacite: clair ? 1 : 0.6, rayon: 0.02}); },
      photo: function () { return Object.assign(base, {type: 'photo', photoId: '', zoom: 1, masque: 'rond', x: 0.3, y: 0.3, w: 0.4, h: 0.28, bordure: '#ffffff', bordureEp: 0.008}); },
      champ: function () { return Object.assign(base, {type: 'champ', libelle: 'Votre réponse', nom: 'champ', x: 0.08, w: 0.84, h: 0.035, couleur: '#24302D'}); },
      'case': function () { return Object.assign(base, {type: 'champ', libelle: 'Je suis d’accord', nom: 'accord', coche: true, x: 0.08, w: 0.84, h: 0.03, couleur: '#24302D'}); }
    }[t] || function () { return txt({}); })();
  }
  function ajouterBloc(b) { memoriser(); blocs().push(b); ed.sel = [b.id]; sauver(); poignees(); rafraichirPanneau(); redessiner(); }

  /* Catalogue d'accessoires et de pastilles (panneau de droite) */
  function catalogue(pastilles, remplacer) {
    var h;
    if (pastilles) {
      h = '<div class="acc-grille">' + Object.keys(ACCESSOIRES.pastilles).map(function (k) { return '<button class="acc" data-act="ed-pastille" data-k="' + k + '"><canvas data-pastille="' + k + '" width="120" height="120"></canvas><span>' + esc(ACCESSOIRES.pastilles[k].texte) + '</span></button>'; }).join('') + '</div>';
    } else {
      var cats = ACCESSOIRES.categories();
      h = Object.keys(cats).map(function (c) { return '<div class="section-titre">' + esc(c) + '</div><div class="acc-grille">' + cats[c].map(function (a) { return '<button class="acc" data-act="ed-accessoire" data-k="' + a.cle + '"' + (remplacer ? ' data-remplacer="1"' : '') + ' title="' + esc(a.nom) + '"><canvas data-acc="' + a.cle + '" width="120" height="120"></canvas><span>' + esc(a.nom) + '</span></button>'; }).join('') + '</div>'; }).join('');
    }
    O.ouvrirDetail(pastilles ? 'Pastilles' : 'Accessoires (' + Object.keys(ACCESSOIRES.liste).length + ')', h, function (z) {
      z.querySelectorAll('canvas[data-acc]').forEach(function (c) { var x = c.getContext('2d'); x.fillStyle = '#4A7C6F'; x.strokeStyle = '#4A7C6F'; var a = ACCESSOIRES.liste[c.dataset.acc]; if (a.etire) { x.translate(10, 30); a.d(x, 100, 60); } else { x.translate(10, 10); a.d(x, 100, 100); } });
      z.querySelectorAll('canvas[data-pastille]').forEach(function (c) { var p = ACCESSOIRES.pastilles[c.dataset.pastille]; R.dessinerBloc(c.getContext('2d'), {type: 'badge', x: 0.05, y: 0.05, w: 0.9, h: 0.9, texte: p.texte, forme: p.forme, fond: p.fond, taille: 150}, 120, 120, {}, D()); });
    });
  }

  /* ================== Actions ================== */
  var ACT = {
    'ed-fermer': function () { var r = ed.retour; ed.obj = null; ed.sel = []; O.fermerDetail(); U.aller(r); },
    'ed-page': function (el) { ed.idx = +el.dataset.i; ed.sel = []; U.rendre(); },
    'ed-ajout-verso': function () { memoriser(); ed.obj.verso = CDS.nouveauFlyer(D(), 'rentree', {format: 'A5'}).verso; ed.idx = 1; ed.sel = []; sauver(); U.rendre(); },
    'ed-suppr-verso': function () { Socle.ui.confirmer('Retirer le verso ?', function () { memoriser(); ed.obj.verso = null; ed.idx = 0; sauver(); U.rendre(); }); },
    'ed-page-ajout': function () { memoriser(); var p = JSON.parse(JSON.stringify(page())); p.blocs = []; p.photoId = ''; ed.obj.pages.splice(ed.idx + 1, 0, p); ed.idx++; ed.sel = []; sauver(); U.rendre(); },
    'ed-page-dupliquer': function () { memoriser(); var p = JSON.parse(JSON.stringify(page())); p.blocs.forEach(function (b) { b.id = CDS.id('b'); }); ed.obj.pages.splice(ed.idx + 1, 0, p); ed.idx++; sauver(); U.rendre(); },
    'ed-page-suppr': function () { Socle.ui.confirmer('Supprimer la page ' + (ed.idx + 1) + ' ?', function () { memoriser(); ed.obj.pages.splice(ed.idx, 1); ed.idx = Math.max(0, ed.idx - 1); ed.sel = []; sauver(); U.rendre(); }); },
    'ed-page-monter': function () { if (ed.idx < 1) return; memoriser(); var p = ed.obj.pages; p.splice(ed.idx - 1, 0, p.splice(ed.idx, 1)[0]); ed.idx--; sauver(); U.rendre(); },
    'ed-page-descendre': function () { var p = ed.obj.pages; if (ed.idx >= p.length - 1) return; memoriser(); p.splice(ed.idx + 1, 0, p.splice(ed.idx, 1)[0]); ed.idx++; sauver(); U.rendre(); },
    'ed-zoom': function (el) { ed.zoom = Math.max(0.5, Math.min(3, ed.zoom * (+el.dataset.z > 0 ? 1.25 : 0.8))); document.getElementById('ed-zoom-val').textContent = Math.round(ed.zoom * 100) + ' %'; ajuster(); },
    'ed-grille': function () { ed.grille = !ed.grille; U.rendre(); },
    'ed-annuler': function () { annuler(); }, 'ed-refaire': function () { refaire(); },
    'ed-desel': function () { choisir([]); },
    'ed-ajout': function (el) { ajouterBloc(nouveauBloc(el.dataset.t)); var t = document.getElementById('fly-texte'); if (t && !t.disabled) { t.focus(); t.select(); } },
    'ed-accessoires': function (el) { catalogue(false, !!(el && el.dataset.remplacer)); },
    'ed-pastilles': function () { catalogue(true); },
    'ed-accessoire': function (el) {
      var a = ACCESSOIRES.liste[el.dataset.k], b = premier();
      if (el.dataset.remplacer && b && (b.type === 'accessoire' || b.type === 'icone')) { memoriser(); b.type = 'accessoire'; b.accessoire = a.cle; delete b.icone; sauver(); poignees(); redessiner(); O.fermerDetail(); rafraichirPanneau(); return; }
      var clair = estDoc() || page().couleurFond === '#ffffff' || page().couleurFond === '#F6F4EF';
      var nb = {id: CDS.id('b'), type: 'accessoire', accessoire: a.cle, couleur: clair ? '#4A7C6F' : '#ffffff', opacite: 1, x: 0.35, y: 0.4, w: 0.3, h: 0.2};
      if (a.cat === 'Cadres') Object.assign(nb, {x: 0.04, y: 0.03, w: 0.92, h: 0.94});
      else if (a.cat === 'Séparateurs') Object.assign(nb, {x: 0.25, y: 0.48, w: 0.5, h: 0.04});
      else if (a.cat === 'Bannières') Object.assign(nb, {x: 0.15, y: 0.4, w: 0.7, h: 0.1, opacite: 0.9});
      else if (a.cat === 'Pictos pratiques') Object.assign(nb, {x: 0.45, y: 0.45, w: 0.1, h: 0.07});
      O.fermerDetail(); ajouterBloc(nb);
    },
    'ed-pastille': function (el) { var p = ACCESSOIRES.pastilles[el.dataset.k]; O.fermerDetail(); ajouterBloc({id: CDS.id('b'), type: 'badge', texte: p.texte, forme: p.forme, fond: p.fond, couleur: '#ffffff', taille: 60, x: 0.68, y: 0.28, w: 0.24, h: 0.17, rot: p.forme === 'tampon' ? -12 : 8}); },
    'ed-suppr': function () { if (!ed.sel.length) return; memoriser(); var s = ed.sel; page().blocs = blocs().filter(function (b) { return s.indexOf(b.id) < 0; }); ed.sel = []; sauver(); poignees(); rafraichirPanneau(); redessiner(); },
    'ed-copie': function () {
      if (!ed.sel.length) return; memoriser(); var nv = [], g = {};
      selection().forEach(function (b) { var c = JSON.parse(JSON.stringify(b)); c.id = CDS.id('b'); c.x += 0.03; c.y += 0.03; c.verrou = false; if (b.groupe) c.groupe = g[b.groupe] = g[b.groupe] || CDS.id('g'); blocs().push(c); nv.push(c.id); });
      ed.sel = nv; sauver(); poignees(); rafraichirPanneau(); redessiner();
    },
    'ed-ordre': function (el) {
      var l = blocs(), s = ed.sel; if (!s.length) return; memoriser();
      var pris = l.filter(function (b) { return s.indexOf(b.id) >= 0; }), reste = l.filter(function (b) { return s.indexOf(b.id) < 0; });
      page().blocs = +el.dataset.s > 0 ? reste.concat(pris) : pris.concat(reste); sauver(); poignees(); redessiner();
    },
    'ed-verrou': function () { var b = premier(); if (!b) return; memoriser(); var v = !b.verrou; selection().forEach(function (x) { x.verrou = v; }); sauver(); poignees(); rafraichirPanneau(); },
    'ed-grouper': function () { memoriser(); var g = CDS.id('g'); selection().forEach(function (b) { b.groupe = g; }); sauver(); rafraichirPanneau(); O.toast('Éléments groupés : ils se déplacent ensemble', 'ok'); },
    'ed-degrouper': function () { memoriser(); selection().forEach(function (b) { delete b.groupe; }); sauver(); rafraichirPanneau(); },
    'ed-aligner': function (el) {
      var s = selection().filter(function (b) { return !b.verrou; }); if (!s.length) return; memoriser();
      var a = el.dataset.a, plusieurs = s.length > 1;
      var g = plusieurs ? Math.min.apply(null, s.map(function (b) { return b.x; })) : 0, d = plusieurs ? Math.max.apply(null, s.map(function (b) { return b.x + b.w; })) : 1;
      var h = plusieurs ? Math.min.apply(null, s.map(function (b) { return b.y; })) : 0, bas = plusieurs ? Math.max.apply(null, s.map(function (b) { return b.y + b.h; })) : 1;
      var marge = plusieurs ? 0 : 0.05;
      s.forEach(function (b) {
        if (a === 'g') b.x = g + marge; else if (a === 'd') b.x = d - marge - b.w; else if (a === 'ch') b.x = (g + d) / 2 - b.w / 2;
        else if (a === 'h') b.y = h + marge; else if (a === 'b') b.y = bas - marge - b.h; else if (a === 'cv') b.y = (h + bas) / 2 - b.h / 2;
      });
      sauver(); poignees(); redessiner();
    },
    'ed-repartir': function (el) {
      var s = selection().filter(function (b) { return !b.verrou; }); if (s.length < 3) return O.toast('Choisissez au moins 3 éléments', 'info'); memoriser();
      var hz = el.dataset.a === 'h', k = hz ? 'x' : 'y', t = hz ? 'w' : 'h';
      s.sort(function (a, b) { return a[k] - b[k]; });
      var debut = s[0][k], fin = s[s.length - 1][k] + s[s.length - 1][t], total = s.reduce(function (m, b) { return m + b[t]; }, 0), ecart = (fin - debut - total) / (s.length - 1), pos = debut;
      s.forEach(function (b) { b[k] = pos; pos += b[t] + ecart; });
      sauver(); poignees(); redessiner();
    },
    'ed-style-copier': function () { var b = premier(); if (!b) return; ed.style = {}; ['police', 'taille', 'couleur', 'gras', 'italique', 'majuscules', 'align', 'interligne', 'espacement', 'ombre', 'ombreCouleur', 'ombreFlou', 'ombreOpacite', 'contour', 'contourCouleur', 'contourEp', 'degrade', 'couleur2', 'degradeSens', 'fond', 'fondOpacite', 'rayon'].forEach(function (k) { if (b[k] !== undefined) ed.style[k] = b[k]; }); rafraichirPanneau(); O.toast('Style copié : choisissez un autre texte puis « Coller le style »', 'info'); },
    'ed-style-coller': function () { if (!ed.style) return; memoriser(); selection().forEach(function (b) { if (b.type === 'texte') Object.assign(b, JSON.parse(JSON.stringify(ed.style))); }); sauver(); rafraichirPanneau(); redessiner(); },
    'ed-balise': function (el) {
      var t = document.getElementById('fly-texte'), b = premier(); if (!t || !b) return;
      var d0 = t.selectionStart, f0 = t.selectionEnd, v = t.value, sel = v.slice(d0, f0) || 'texte';
      var o = el.dataset.b, ouv = o, fer = o;
      if (o === '[+]' || o === '[-]') fer = '[/]';
      if (o === 'couleur') { ouv = '[' + document.getElementById('fly-balise-c').value + ']'; fer = '[/]'; }
      memoriser(); t.value = v.slice(0, d0) + ouv + sel + fer + v.slice(f0); b.texte = t.value; t.focus(); t.setSelectionRange(d0 + ouv.length, d0 + ouv.length + sel.length);
      sauver(); redessiner(); poignees();
    },
    'ed-sans-photo': function () { memoriser(); page().photoId = ''; sauver(); rafraichirPanneau(); redessiner(); },
    'ed-palette': function (el) {
      var p = PALETTES[+el.dataset.i]; if (!p) return; memoriser();
      var f = page(); f.couleurFond = p.c[0]; if (f.fond && f.fond.type && f.fond.type !== 'uni') f.fond.couleur2 = p.c[2];
      if (f.photoId) f.voile = {couleur: p.c[1], opacite: (f.voile && f.voile.opacite) || 0.5, sens: (f.voile && f.voile.sens !== 'aucun' && f.voile.sens) || 'bas'};
      f.blocs.forEach(function (b) { if (b.type === 'texte' && !b.fond) b.couleur = f.photoId ? '#ffffff' : p.c[2]; if (b.type === 'texte' && b.fond) b.couleur = p.c[1]; if (b.type === 'qr' || b.type === 'accessoire' && !f.photoId) b.couleur = b.type === 'qr' ? p.c[1] : p.c[2]; });
      sauver(); rafraichirPanneau(); redessiner();
    },
    'ed-qr': function (el) { var a = D().asso, b = premier(); if (!b) return; memoriser(); b.cible = el.dataset.c === 'tel' ? 'tel:' + String(a.tel || '').replace(/[^\d+]/g, '') : el.dataset.c === 'mail' ? 'mailto:' + (a.mail || '') : (a.site || 'https://yoga-therapie-04.fr'); sauver(); rafraichirPanneau(); redessiner(); },
    'ed-ia-accroche': function () {
      var o = ed.obj, st = o.stageId ? CDS.parId(D().stages, o.stageId) : null;
      O.demanderIA('Propose 5 accroches courtes (6 mots au plus), chaleureuses et sans promesse de santé, pour « ' + o.titre + ' » de l’association de yoga « ' + D().asso.nom + ' » (Hatha yoga doux, vallée du Jabron)' + (st ? ', stage « ' + st.titre + ' »' : '') + '. Une par ligne, sans numéro ni guillemets.', 'fly-ia');
      attendre('fly-ia', function (t) {
        var z = document.getElementById('fly-ia'); if (!z) return;
        var l = t.split('\n').map(function (x) { return x.replace(/^[-•\d.\s"«]+|["»]+$/g, '').trim(); }).filter(Boolean).slice(0, 6);
        z.insertAdjacentHTML('beforeend', '<div class="btns" style="margin-top:6px">' + l.map(function (x) { return '<button class="btn petit" data-act="ed-utiliser" data-t="' + esc(x) + '">Utiliser : ' + esc(x) + '</button>'; }).join('') + '</div>');
      });
    },
    'ed-utiliser': function (el) { var b = premier(); if (!b || b.type !== 'texte') return; memoriser(); b.auto = ''; b.texte = el.dataset.t; sauver(); rafraichirPanneau(); redessiner(); poignees(); },
    'ed-ia-relire': function () {
      var textes = []; faces().forEach(function (f) { f.blocs.forEach(function (b) { if ((b.type === 'texte' || b.type === 'badge') && !b.auto && b.texte) textes.push(CDS.texteBrut(b.texte)); }); });
      if (!textes.length) return O.toast('Aucun texte libre à relire', 'info');
      O.demanderIA('Relis ces textes en français. Pour chacun, donne la version corrigée (orthographe, accords, typographie française), sans changer le sens. Si un texte est correct, écris « correct ».\n\n' + textes.map(function (t, i) { return (i + 1) + '. ' + t; }).join('\n'), 'fly-ia-relire');
    },
    'ed-exporter': function () { if (ed.fermer) ed.fermer(ed.obj); }
  };
  function attendre(zone, fn) { var n = 0, t = setInterval(function () { var z = document.getElementById(zone); n++; if (!z || n > 120) return clearInterval(t); if (z.dataset.texte) { clearInterval(t); var x = z.dataset.texte; z.dataset.texte = ''; fn(x); } }, 500); }
  U.ajouterActions(ACT);

  window.EDITEUR = {
    /* o : flyer ou document ; opts.retour : écran au retour ; opts.exporter(o) : bouton « Exporter » */
    ouvrir: function (o, opts) { opts = opts || {}; ed.obj = o; ed.idx = 0; ed.sel = []; ed.annuler = []; ed.refaire = []; ed.imgs = {}; ed.zoom = 1; ed.retour = opts.retour || 'flyers'; ed.fermer = opts.exporter || null; if (U.etat.vue !== ed.retour) U.aller(ed.retour, true); else U.rendre(); },
    actif: function (retour) { return !!ed.obj && ed.retour === retour && liste().indexOf(ed.obj) >= 0; },
    vue: vue, apres: apres, etat: ed, miniature: miniature
  };
})();
