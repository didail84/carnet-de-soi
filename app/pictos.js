/*
 * Un chemin vers Soi — pictogrammes de postures (dessins originaux, faits en code)
 * ------------------------------------------------------------------
 * Chaque dessin tient dans un carré 100 × 100 : une tête (cercle plein), des traits (membres, buste),
 * des cercles vides (objets) et une ligne de sol. Le même dessin sert à l'écran (SVG) et au PDF (traits jsPDF, nets).
 */
(function (racine) {
  'use strict';
  /* t : tête [x, y] ; l : traits (suites de points x1,y1,x2,y2…) ; c : cercles [x, y, r] ; f : formes pleines légères ; sol : false pour l'enlever */
  var P = {
    montagne: {nom: 'Montagne (debout)', t: [50, 13], l: [[50, 20, 50, 52], [50, 52, 46, 74, 46, 95], [50, 52, 54, 74, 54, 95], [50, 26, 43, 40, 42, 54], [50, 26, 57, 40, 58, 54]]},
    bras_leves: {nom: 'Bras levés', t: [50, 18], l: [[50, 25, 50, 55], [50, 55, 46, 75, 46, 95], [50, 55, 54, 75, 54, 95], [50, 29, 43, 16, 41, 3], [50, 29, 57, 16, 59, 3]]},
    arbre: {nom: 'Arbre', t: [50, 18], l: [[50, 25, 50, 55], [50, 55, 52, 75, 52, 95], [50, 55, 33, 67, 50, 74], [50, 29, 43, 16, 50, 4], [50, 29, 57, 16, 50, 4]]},
    guerrier2: {nom: 'Guerrier II', t: [50, 17], l: [[50, 24, 50, 56], [50, 56, 30, 70, 29, 95], [50, 56, 68, 75, 85, 95], [50, 29, 31, 29, 12, 29], [50, 29, 69, 29, 88, 29]]},
    triangle: {nom: 'Triangle', t: [27, 38], l: [[53, 60, 34, 44], [53, 60, 31, 95], [53, 60, 79, 95], [34, 44, 33, 62, 32, 80], [34, 44, 36, 26, 38, 8]]},
    flexion_laterale: {nom: 'Flexion latérale', t: [36, 20], l: [[50, 54, 42, 27], [50, 54, 46, 75, 46, 95], [50, 54, 54, 75, 54, 95], [43, 29, 34, 13, 20, 8], [43, 31, 50, 43, 54, 55]]},
    pince_debout: {nom: 'Flexion avant debout', t: [40, 79], l: [[62, 44, 45, 70], [62, 44, 65, 69, 61, 95], [62, 44, 59, 69, 55, 95], [47, 68, 46, 84, 47, 93]]},
    chaise: {nom: 'Chaise', t: [56, 28], l: [[40, 62, 53, 35], [40, 62, 58, 72, 54, 95], [52, 40, 61, 25, 68, 10]]},
    fente: {nom: 'Fente basse', t: [51, 34], l: [[55, 72, 52, 41], [55, 72, 34, 74, 32, 95], [55, 72, 76, 93, 96, 94], [52, 46, 46, 30, 46, 15], [52, 46, 58, 30, 58, 15]]},
    planche: {nom: 'Planche', t: [14, 64], l: [[22, 70, 88, 91], [22, 70, 22, 95], [88, 91, 92, 95]]},
    enfant: {nom: 'Posture de l’enfant', t: [38, 87], l: [[80, 74, 56, 93, 86, 95], [80, 74, 45, 83], [50, 82, 30, 92, 12, 94]]},
    chat: {nom: 'Chat (dos rond)', t: [25, 79], l: [[68, 70, 57, 57, 44, 57, 32, 68], [32, 68, 30, 95], [68, 70, 68, 95, 88, 95]]},
    vache: {nom: 'Vache (dos creux)', t: [24, 59], l: [[68, 67, 56, 76, 44, 76, 32, 66], [32, 66, 30, 95], [68, 67, 68, 95, 88, 95]]},
    chien: {nom: 'Chien tête en bas', t: [30, 80], l: [[20, 95, 36, 72, 52, 47], [52, 47, 66, 71, 80, 95]]},
    sphinx: {nom: 'Sphinx / cobra', t: [24, 62], l: [[96, 94, 55, 94, 31, 72], [31, 72, 33, 93, 16, 94]]},
    pont: {nom: 'Demi-pont', t: [13, 91], l: [[22, 92, 52, 70], [52, 70, 68, 73, 70, 95], [24, 93, 50, 95]]},
    genoux_poitrine: {nom: 'Genoux à la poitrine', t: [13, 88], l: [[20, 88, 54, 88], [54, 88, 50, 66, 66, 62], [24, 88, 40, 72, 50, 67]]},
    torsion_allongee: {nom: 'Torsion allongée', t: [13, 88], l: [[20, 88, 54, 88], [54, 88, 64, 72, 80, 84], [24, 88, 30, 72, 34, 60]]},
    savasana: {nom: 'Relaxation allongée', t: [11, 88], l: [[18, 88, 56, 88], [56, 88, 94, 91], [22, 89, 48, 93]]},
    jambes_mur: {nom: 'Jambes au mur', t: [13, 90], l: [[86, 8, 86, 96], [20, 90, 78, 90], [78, 90, 80, 52, 82, 14], [24, 91, 46, 94]]},
    tailleur: {nom: 'Assis en tailleur', t: [50, 46], l: [[50, 53, 50, 86], [50, 86, 30, 91, 62, 94], [50, 86, 70, 91, 38, 94], [50, 58, 37, 71, 30, 86], [50, 58, 63, 71, 70, 86]]},
    papillon: {nom: 'Papillon', t: [50, 46], l: [[50, 53, 50, 86], [50, 86, 26, 80, 48, 93], [50, 86, 74, 80, 52, 93], [50, 58, 43, 76, 49, 90], [50, 58, 57, 76, 51, 90]]},
    pince_assise: {nom: 'Flexion avant assise', t: [72, 72], l: [[38, 92, 64, 72], [38, 92, 94, 92], [62, 74, 77, 84, 90, 90]]},
    torsion_assise: {nom: 'Torsion assise', t: [50, 46], l: [[50, 53, 50, 86], [50, 86, 30, 91, 62, 94], [50, 86, 70, 91, 38, 94], [50, 58, 38, 66, 32, 80], [50, 58, 62, 64, 66, 76, 54, 82]]},
    chaise_assis: {nom: 'Yoga sur chaise', t: [53, 24], l: [[40, 66, 68, 66], [42, 66, 42, 95], [66, 66, 66, 95], [68, 66, 68, 34], [58, 64, 55, 31], [58, 64, 35, 66, 35, 95], [55, 37, 46, 50, 38, 62]]},
    respiration: {nom: 'Respirer', t: [50, 46], l: [[50, 53, 50, 86], [50, 86, 30, 91, 62, 94], [50, 86, 70, 91, 38, 94], [50, 58, 40, 70, 47, 74], [50, 58, 60, 70, 53, 70], [20, 30, 26, 26, 32, 30, 38, 26], [62, 26, 68, 30, 74, 26, 80, 30]]},
    marche: {nom: 'Marcher', t: [52, 14], l: [[52, 21, 50, 53], [50, 53, 40, 74, 34, 95], [50, 53, 58, 74, 66, 95], [51, 27, 44, 40, 40, 52], [51, 27, 60, 38, 64, 50]]},
    duo: {nom: 'Pratique à deux', t: [34, 46], l: [[34, 53, 34, 86], [34, 86, 18, 92, 50, 94], [64, 22, 64, 58], [64, 58, 62, 76, 62, 95], [64, 58, 70, 76, 70, 95], [64, 30, 52, 40, 42, 52], [64, 30, 56, 44, 30, 56]], c2: [[64, 15, 6]]},
    mains: {nom: 'Les mains (mudra)', sol: false, l: [[22, 90, 22, 52, 26, 40, 32, 36], [22, 60, 16, 46, 14, 38], [32, 36, 38, 40, 40, 60, 40, 90], [78, 90, 78, 52, 74, 40, 68, 36], [78, 60, 84, 46, 86, 38], [68, 36, 62, 40, 60, 60, 60, 90], [40, 62, 60, 62]]},
    verre: {nom: 'Verre d’eau', sol: false, l: [[34, 14, 40, 92, 60, 92, 66, 14], [36, 40, 64, 40], [44, 24, 48, 20, 52, 24]]},
    assiette: {nom: 'Assiette équilibrée', sol: false, c: [[50, 52, 40], [50, 52, 30]], l: [[50, 22, 50, 82], [50, 52, 76, 67]]},
    fruit: {nom: 'Fruits et légumes', sol: false, c: [[38, 60, 22], [70, 66, 16]], l: [[38, 38, 42, 26], [42, 30, 54, 24, 48, 34], [70, 50, 72, 40]]},
    lune: {nom: 'Le soir', sol: false, l: [[60, 14, 42, 22, 34, 42, 40, 64, 58, 74, 76, 70, 58, 62, 52, 42, 60, 14]], c: [[24, 24, 2], [80, 34, 2], [74, 16, 1.5]]},
    soleil: {nom: 'Le matin', sol: false, c: [[50, 54, 16]], l: [[50, 22, 50, 30], [50, 78, 50, 86], [18, 54, 26, 54], [74, 54, 82, 54], [27, 31, 33, 37], [67, 71, 73, 77], [73, 31, 67, 37], [27, 77, 33, 71]]}
  };
  var EP = 5.2, R_TETE = 6.4;
  function pts(a) { var r = []; for (var i = 0; i < a.length; i += 2) r.push([a[i], a[i + 1]]); return r; }

  /* SVG pour l'écran */
  function svg(cle, taille, couleur) {
    var p = P[cle]; if (!p) return '';
    couleur = couleur || '#4A7C6F'; taille = taille || 64;
    var h = '<svg class="picto" viewBox="0 0 100 100" width="' + taille + '" height="' + taille + '" role="img" aria-label="' + p.nom.replace(/"/g, '') + '"><title>' + p.nom + '</title>';
    if (p.sol !== false) h += '<line x1="4" y1="97" x2="96" y2="97" stroke="' + couleur + '" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>';
    (p.l || []).forEach(function (l) { h += '<polyline points="' + pts(l).map(function (q) { return q.join(','); }).join(' ') + '" fill="none" stroke="' + couleur + '" stroke-width="' + EP + '" stroke-linecap="round" stroke-linejoin="round"/>'; });
    (p.c || []).forEach(function (c) { h += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="none" stroke="' + couleur + '" stroke-width="' + (c[2] < 4 ? 3 : EP * 0.8) + '"/>'; });
    if (p.t) h += '<circle cx="' + p.t[0] + '" cy="' + p.t[1] + '" r="' + R_TETE + '" fill="' + couleur + '"/>';
    (p.c2 || []).forEach(function (c) { h += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="' + couleur + '"/>'; });
    return h + '</svg>';
  }
  /* Dessin vectoriel dans un PDF jsPDF : x, y = coin haut-gauche, t = côté en mm, rgb = [r, g, b] */
  function pdf(doc, cle, x, y, t, rgb) {
    var p = P[cle]; if (!p) return false;
    rgb = rgb || [74, 124, 111]; var k = t / 100;
    doc.setDrawColor.apply(doc, rgb); doc.setFillColor.apply(doc, rgb); doc.setLineCap('round'); doc.setLineJoin('round');
    if (p.sol !== false) { doc.setLineWidth(2 * k); doc.setDrawColor(200, 214, 209); doc.line(x + 4 * k, y + 97 * k, x + 96 * k, y + 97 * k); doc.setDrawColor.apply(doc, rgb); }
    doc.setLineWidth(EP * k);
    (p.l || []).forEach(function (l) { var q = pts(l); for (var i = 1; i < q.length; i++) doc.line(x + q[i - 1][0] * k, y + q[i - 1][1] * k, x + q[i][0] * k, y + q[i][1] * k); });
    (p.c || []).forEach(function (c) { doc.setLineWidth((c[2] < 4 ? 3 : EP * 0.8) * k); doc.circle(x + c[0] * k, y + c[1] * k, c[2] * k, 'S'); });
    if (p.t) doc.circle(x + p.t[0] * k, y + p.t[1] * k, R_TETE * k, 'F');
    (p.c2 || []).forEach(function (c) { doc.circle(x + c[0] * k, y + c[1] * k, c[2] * k, 'F'); });
    doc.setLineCap('butt'); doc.setLineJoin('miter');
    return true;
  }
  /* Contrôle : tous les points restent dans le carré, et chaque dessin a au moins un trait */
  function verifier() {
    var e = [];
    Object.keys(P).forEach(function (k) {
      var p = P[k]; if (!p.nom) e.push(k + ' : nom'); if (!(p.l && p.l.length)) e.push(k + ' : aucun trait');
      (p.l || []).forEach(function (l) { if (l.length % 2 || l.length < 4) e.push(k + ' : trait mal formé'); l.forEach(function (v) { if (!(v >= 0 && v <= 100)) e.push(k + ' : point hors cadre ' + v); }); });
      if (p.t && !(p.t[0] >= R_TETE && p.t[0] <= 100 - R_TETE && p.t[1] >= R_TETE && p.t[1] <= 100 - R_TETE)) e.push(k + ' : tête hors cadre');
    });
    return e;
  }
  racine.PICTOS = {liste: P, svg: svg, pdf: pdf, verifier: verifier, cles: function () { return Object.keys(P); }};
  if (typeof module !== 'undefined' && module.exports) module.exports = racine.PICTOS;
})(typeof window !== 'undefined' ? window : globalThis);
