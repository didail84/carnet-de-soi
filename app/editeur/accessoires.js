/*
 * Un chemin vers Soi — accessoires dessinés pour les flyers et documents (sans image, sans Internet)
 * ------------------------------------------------------------------
 * Chaque accessoire se dessine dans une boîte W × H avec la couleur déjà choisie (fillStyle et strokeStyle).
 * etire = true : l'accessoire épouse la boîte (cadres, bannières, séparateurs) ; sinon il garde ses proportions.
 */
(function (racine) {
  'use strict';
  var A = {}, PI = Math.PI;
  function ajouter(cle, nom, cat, d, etire) { A[cle] = {cle: cle, nom: nom, cat: cat, d: d, etire: !!etire}; }
  /* Petits outils de dessin (dans une boîte 100 × 100, sauf accessoires étirés) */
  function petale(c, cx, cy, l, la, ang) { c.save(); c.translate(cx, cy); c.rotate(ang); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(la, -l * 0.3, la * 0.8, -l * 0.85, 0, -l); c.bezierCurveTo(-la * 0.8, -l * 0.85, -la, -l * 0.3, 0, 0); c.fill(); c.restore(); }
  function feuille(c, x, y, l, ang) { c.save(); c.translate(x, y); c.rotate(ang); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.35, -l * 0.5, 0, -l); c.quadraticCurveTo(-l * 0.35, -l * 0.5, 0, 0); c.fill(); c.restore(); }
  function rond(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); }
  function anneau(c, x, y, r, e) { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.lineWidth = e; c.stroke(); }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function etoile(c, x, y, r1, r2, n) { c.beginPath(); for (var i = 0; i < 2 * n; i++) { var r = i % 2 ? r2 : r1, a = i * PI / n - PI / 2; c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } c.closePath(); c.fill(); }
  function trait(c, e) { c.lineWidth = e; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }

  /* ---------- Lotus ---------- */
  ajouter('lotus', 'Lotus', 'Lotus et mandalas', function (c) { petale(c, 50, 72, 52, 15, 0); petale(c, 50, 74, 44, 13, -0.7); petale(c, 50, 74, 44, 13, 0.7); petale(c, 50, 76, 34, 11, -1.25); petale(c, 50, 76, 34, 11, 1.25); rr(c, 22, 82, 56, 5, 2.5); c.fill(); });
  ajouter('lotus-ouvert', 'Lotus ouvert', 'Lotus et mandalas', function (c) { for (var i = -3; i <= 3; i++) petale(c, 50, 78, 46 - Math.abs(i) * 5, 10, i * 0.42); });
  ajouter('lotus-ligne', 'Lotus au trait', 'Lotus et mandalas', function (c) {
    c.beginPath(); c.moveTo(50, 78); c.bezierCurveTo(64, 60, 60, 36, 50, 22); c.bezierCurveTo(40, 36, 36, 60, 50, 78);
    c.moveTo(50, 78); c.bezierCurveTo(30, 72, 18, 58, 14, 44); c.bezierCurveTo(30, 46, 44, 58, 50, 78); c.moveTo(50, 78); c.bezierCurveTo(70, 72, 82, 58, 86, 44); c.bezierCurveTo(70, 46, 56, 58, 50, 78);
    c.moveTo(20, 84); c.lineTo(80, 84); trait(c, 3);
  });
  /* ---------- Mandalas ---------- */
  function mandala(n, couches) { return function (c) { for (var k = 0; k < couches; k++) { var l = 46 - k * 12, la = 10 - k * 2; for (var i = 0; i < n; i++) petale(c, 50, 50, l, la, i * 2 * PI / n + (k % 2 ? PI / n : 0)); } c.save(); c.globalCompositeOperation = 'destination-out'; rond(c, 50, 50, 8); c.restore(); rond(c, 50, 50, 5); }; }
  ajouter('mandala-6', 'Mandala 6 pétales', 'Lotus et mandalas', mandala(6, 2));
  ajouter('mandala-8', 'Mandala 8 pétales', 'Lotus et mandalas', mandala(8, 2));
  ajouter('mandala-12', 'Mandala 12 pétales', 'Lotus et mandalas', mandala(12, 3));
  ajouter('mandala-16', 'Mandala 16 pétales', 'Lotus et mandalas', mandala(16, 3));
  ajouter('mandala-points', 'Mandala de points', 'Lotus et mandalas', function (c) { for (var k = 1; k <= 5; k++) { var n = k * 8; for (var i = 0; i < n; i++) { var a = i * 2 * PI / n; rond(c, 50 + Math.cos(a) * k * 9, 50 + Math.sin(a) * k * 9, 2.6 - k * 0.3); } } rond(c, 50, 50, 4); });
  ajouter('mandala-rosace', 'Rosace', 'Lotus et mandalas', function (c) { for (var i = 0; i < 6; i++) { var a = i * PI / 3; anneau(c, 50 + Math.cos(a) * 20, 50 + Math.sin(a) * 20, 20, 2.5); } anneau(c, 50, 50, 20, 2.5); anneau(c, 50, 50, 42, 2.5); });
  /* ---------- Végétal ---------- */
  ajouter('feuille', 'Feuille', 'Végétal', function (c) { feuille(c, 50, 92, 84, 0.3); });
  ajouter('feuilles-paire', 'Deux feuilles', 'Végétal', function (c) { feuille(c, 50, 90, 70, -0.45); feuille(c, 50, 90, 70, 0.45); });
  ajouter('branche-olivier', 'Branche d’olivier', 'Végétal', function (c) {
    c.beginPath(); c.moveTo(10, 85); c.quadraticCurveTo(50, 60, 90, 15); trait(c, 2.5);
    for (var i = 0; i < 7; i++) { var t = 0.12 + i * 0.12, x = 10 + 80 * t, y = 85 - 70 * t - Math.sin(t * PI) * 12; feuille(c, x, y, 18, (i % 2 ? 1 : -1) * 0.9 + 0.75); }
  });
  ajouter('lavande', 'Brin de lavande', 'Végétal', function (c) {
    c.beginPath(); c.moveTo(50, 96); c.lineTo(50, 30); trait(c, 2.5);
    for (var i = 0; i < 9; i++) { var y = 12 + i * 5.5, s = 1 - i * 0.04; c.beginPath(); c.ellipse(46, y, 4 * s, 6 * s, -0.5, 0, 2 * PI); c.fill(); c.beginPath(); c.ellipse(54, y + 2, 4 * s, 6 * s, 0.5, 0, 2 * PI); c.fill(); }
  });
  ajouter('fougere', 'Fougère', 'Végétal', function (c) { c.beginPath(); c.moveTo(50, 96); c.quadraticCurveTo(52, 50, 46, 6); trait(c, 2); for (var i = 0; i < 12; i++) { var y = 88 - i * 6.6, l = 26 - i * 1.7; feuille(c, 50 - i * 0.3, y, l, -1.25); feuille(c, 50 - i * 0.3, y, l, 1.25); } });
  ajouter('fleur-5', 'Fleur', 'Végétal', function (c) { for (var i = 0; i < 5; i++) petale(c, 50, 50, 42, 18, i * 2 * PI / 5); c.save(); c.globalCompositeOperation = 'destination-out'; rond(c, 50, 50, 11); c.restore(); rond(c, 50, 50, 7); });
  ajouter('fleur-8', 'Marguerite', 'Végétal', function (c) { for (var i = 0; i < 8; i++) petale(c, 50, 50, 44, 11, i * PI / 4); c.save(); c.globalCompositeOperation = 'destination-out'; rond(c, 50, 50, 12); c.restore(); rond(c, 50, 50, 9); });
  ajouter('eucalyptus', 'Eucalyptus', 'Végétal', function (c) { c.beginPath(); c.moveTo(50, 98); c.quadraticCurveTo(40, 50, 55, 4); trait(c, 2); for (var i = 0; i < 6; i++) { var y = 86 - i * 14; rond(c, 41 + (i % 2) * 18 - i, y, 8 - i * 0.5); } });
  /* ---------- Ciel ---------- */
  ajouter('soleil', 'Soleil', 'Ciel', function (c) { rond(c, 50, 50, 20); for (var i = 0; i < 12; i++) { var a = i * PI / 6; c.beginPath(); c.moveTo(50 + Math.cos(a) * 27, 50 + Math.sin(a) * 27); c.lineTo(50 + Math.cos(a) * 44, 50 + Math.sin(a) * 44); trait(c, 4); } });
  ajouter('soleil-rayons', 'Soleil rayonnant', 'Ciel', function (c) { rond(c, 50, 50, 16); for (var i = 0; i < 16; i++) { var a = i * PI / 8; c.save(); c.translate(50, 50); c.rotate(a); c.beginPath(); c.moveTo(-3, -22); c.lineTo(0, -(i % 2 ? 36 : 46)); c.lineTo(3, -22); c.fill(); c.restore(); } });
  ajouter('soleil-levant', 'Soleil levant', 'Ciel', function (c) { c.beginPath(); c.arc(50, 70, 26, PI, 2 * PI); c.fill(); for (var i = 0; i <= 8; i++) { var a = PI + i * PI / 8; c.beginPath(); c.moveTo(50 + Math.cos(a) * 32, 70 + Math.sin(a) * 32); c.lineTo(50 + Math.cos(a) * 44, 70 + Math.sin(a) * 44); trait(c, 3.5); } c.beginPath(); c.moveTo(6, 76); c.lineTo(94, 76); trait(c, 3.5); });
  ajouter('lune', 'Lune', 'Ciel', function (c) { c.beginPath(); c.arc(50, 50, 40, 0, 2 * PI); c.fill(); c.save(); c.globalCompositeOperation = 'destination-out'; rond(c, 66, 38, 34); c.restore(); });
  ajouter('lune-etoiles', 'Lune et étoiles', 'Ciel', function (c) { c.beginPath(); c.arc(42, 56, 32, 0, 2 * PI); c.fill(); c.save(); c.globalCompositeOperation = 'destination-out'; rond(c, 56, 46, 28); c.restore(); etoile(c, 76, 22, 9, 3.5, 5); etoile(c, 86, 50, 5, 2, 5); etoile(c, 64, 12, 4, 1.6, 5); });
  ajouter('etoile', 'Étoile', 'Ciel', function (c) { etoile(c, 50, 52, 44, 18, 5); });
  ajouter('etoiles', 'Étoiles scintillantes', 'Ciel', function (c) { [[30, 35, 22], [70, 60, 16], [66, 20, 9], [24, 76, 8]].forEach(function (e) { etoile(c, e[0], e[1], e[2], e[2] * 0.22, 4); }); });
  ajouter('nuage', 'Nuage', 'Ciel', function (c) { rond(c, 34, 58, 18); rond(c, 52, 46, 22); rond(c, 70, 58, 17); rr(c, 16, 56, 70, 20, 10); c.fill(); });
  /* ---------- Eau et pierres ---------- */
  ajouter('goutte', 'Goutte', 'Eau et pierres', function (c) { c.beginPath(); c.moveTo(50, 6); c.bezierCurveTo(56, 26, 80, 46, 80, 64); c.arc(50, 64, 30, 0, PI); c.bezierCurveTo(20, 46, 44, 26, 50, 6); c.fill(); });
  ajouter('vague', 'Vague', 'Eau et pierres', function (c) { c.beginPath(); c.moveTo(4, 70); c.bezierCurveTo(20, 30, 50, 24, 60, 44); c.bezierCurveTo(66, 56, 54, 64, 46, 56); c.bezierCurveTo(56, 52, 54, 42, 46, 42); c.bezierCurveTo(30, 44, 26, 70, 40, 78); c.lineTo(96, 78); c.lineTo(96, 88); c.lineTo(4, 88); c.closePath(); c.fill(); });
  ajouter('vagues', 'Vagues', 'Eau et pierres', function (c, W, H) { for (var k = 0; k < 3; k++) { c.beginPath(); for (var x = 0; x <= W; x += 2) c.lineTo(x, H * (0.3 + k * 0.22) + Math.sin(x / W * 4 * PI) * H * 0.07); trait(c, Math.max(1.5, H * 0.05)); } }, true);
  ajouter('galets', 'Galets', 'Eau et pierres', function (c) { [[30, 70, 22, 12], [62, 72, 18, 10], [46, 52, 14, 8], [80, 60, 10, 6]].forEach(function (g) { c.beginPath(); c.ellipse(g[0], g[1], g[2], g[3], 0, 0, 2 * PI); c.fill(); }); });
  ajouter('galets-empiles', 'Galets empilés', 'Eau et pierres', function (c) { [[50, 82, 30, 10], [50, 62, 23, 9], [50, 45, 16, 7.5], [50, 31, 10, 6]].forEach(function (g) { c.beginPath(); c.ellipse(g[0], g[1], g[2], g[3], 0, 0, 2 * PI); c.fill(); }); });
  ajouter('ondes', 'Ondes', 'Eau et pierres', function (c) { rond(c, 50, 50, 6); [16, 28, 40].forEach(function (r) { anneau(c, 50, 50, r, 2.5); }); });
  /* ---------- Cadres (étirés) ---------- */
  ajouter('cadre-simple', 'Cadre simple', 'Cadres', function (c, W, H) { var e = Math.max(2, Math.min(W, H) * 0.012); c.lineWidth = e; c.strokeRect(e / 2, e / 2, W - e, H - e); }, true);
  ajouter('cadre-double', 'Cadre double', 'Cadres', function (c, W, H) { var e = Math.max(1.5, Math.min(W, H) * 0.008), g = e * 4; c.lineWidth = e * 2; c.strokeRect(e, e, W - 2 * e, H - 2 * e); c.lineWidth = e; c.strokeRect(g, g, W - 2 * g, H - 2 * g); }, true);
  ajouter('cadre-arrondi', 'Cadre arrondi', 'Cadres', function (c, W, H) { var e = Math.max(2, Math.min(W, H) * 0.012); rr(c, e / 2, e / 2, W - e, H - e, Math.min(W, H) * 0.08); c.lineWidth = e; c.stroke(); }, true);
  ajouter('cadre-pointille', 'Cadre pointillé', 'Cadres', function (c, W, H) { var e = Math.max(2, Math.min(W, H) * 0.01); c.setLineDash([e * 2.5, e * 2]); rr(c, e, e, W - 2 * e, H - 2 * e, Math.min(W, H) * 0.04); c.lineWidth = e; c.stroke(); c.setLineDash([]); }, true);
  ajouter('cadre-coins', 'Coins décoratifs', 'Cadres', function (c, W, H) { var e = Math.max(2, Math.min(W, H) * 0.012), l = Math.min(W, H) * 0.16; c.lineWidth = e; [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]].forEach(function (k) { c.beginPath(); c.moveTo(k[0] + k[2] * e, k[1] + k[3] * l); c.lineTo(k[0] + k[2] * e, k[1] + k[3] * e); c.lineTo(k[0] + k[2] * l, k[1] + k[3] * e); c.stroke(); rond(c, k[0] + k[2] * e * 4, k[1] + k[3] * e * 4, e * 1.2); }); }, true);
  ajouter('cadre-ornement', 'Cadre orné', 'Cadres', function (c, W, H) {
    var e = Math.max(1.5, Math.min(W, H) * 0.008), m = Math.min(W, H) * 0.05;
    c.lineWidth = e; c.strokeRect(m, m, W - 2 * m, H - 2 * m); c.lineWidth = e * 0.6; c.strokeRect(m * 1.5, m * 1.5, W - 3 * m, H - 3 * m);
    [[m, m], [W - m, m], [m, H - m], [W - m, H - m]].forEach(function (k) { c.save(); c.translate(k[0], k[1]); c.rotate(PI / 4); c.fillRect(-m * 0.45, -m * 0.45, m * 0.9, m * 0.9); c.restore(); });
    var s = Math.min(W, H) * 0.0012; [[W / 2, m], [W / 2, H - m]].forEach(function (k, i) { c.save(); c.translate(k[0], k[1]); c.scale(s * 10, s * 10); if (i) c.rotate(PI); c.translate(-50, -60); petale(c, 50, 60, 22, 7, 0); petale(c, 50, 60, 18, 6, -0.8); petale(c, 50, 60, 18, 6, 0.8); c.restore(); });
  }, true);
  ajouter('cadre-feuillage', 'Cadre de feuillage', 'Cadres', function (c, W, H) {
    var l = Math.min(W, H) * 0.06, n = Math.max(6, Math.round((W + H) / l / 1.2));
    for (var i = 0; i < n; i++) { var t = i / n; var p = t < 0.5 ? [t * 2 * W, (i % 2) * l * 0.2] : [W - (t - 0.5) * 2 * W, H - (i % 2) * l * 0.2]; feuille(c, p[0], p[1] + (t < 0.5 ? l * 0.6 : -l * 0.1), l, (i % 2 ? 0.9 : -0.9) + (t < 0.5 ? 0 : PI)); }
    for (var j = 1; j < n / 2; j++) { var y = j / (n / 2) * H; feuille(c, l * 0.6, y, l * 0.8, PI / 2 + (j % 2 ? 0.6 : -0.6)); feuille(c, W - l * 0.6, y, l * 0.8, -PI / 2 + (j % 2 ? 0.6 : -0.6)); }
  }, true);
  ajouter('cadre-cercle', 'Cercle', 'Cadres', function (c, W, H) { var e = Math.max(2, Math.min(W, H) * 0.015); c.beginPath(); c.ellipse(W / 2, H / 2, W / 2 - e, H / 2 - e, 0, 0, 2 * PI); c.lineWidth = e; c.stroke(); }, true);
  /* ---------- Bannières et rubans (étirés) ---------- */
  ajouter('ruban', 'Ruban', 'Bannières', function (c, W, H) { var p = H * 0.35; c.beginPath(); c.moveTo(0, H * 0.25); c.lineTo(p, H * 0.62); c.lineTo(0, H); c.lineTo(W * 0.14, H); c.lineTo(W * 0.14, H * 0.25); c.fill(); c.beginPath(); c.moveTo(W, H * 0.25); c.lineTo(W - p, H * 0.62); c.lineTo(W, H); c.lineTo(W * 0.86, H); c.lineTo(W * 0.86, H * 0.25); c.fill(); c.fillRect(W * 0.08, 0, W * 0.84, H * 0.8); }, true);
  ajouter('banniere', 'Bannière', 'Bannières', function (c, W, H) { rr(c, 0, 0, W, H, H * 0.15); c.fill(); }, true);
  ajouter('banniere-pointes', 'Fanion', 'Bannières', function (c, W, H) { var p = H * 0.45; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W - p, H / 2); c.lineTo(W, H); c.lineTo(0, H); c.lineTo(p, H / 2); c.closePath(); c.fill(); }, true);
  ajouter('etiquette', 'Étiquette', 'Bannières', function (c, W, H) { var p = H * 0.5; c.beginPath(); c.moveTo(p, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(p, H); c.lineTo(0, H / 2); c.closePath(); c.fill(); c.save(); c.globalCompositeOperation = 'destination-out'; rond(c, p * 0.8, H / 2, H * 0.1); c.restore(); }, true);
  ajouter('bulle', 'Bulle', 'Bannières', function (c, W, H) { rr(c, 0, 0, W, H * 0.8, H * 0.2); c.fill(); c.beginPath(); c.moveTo(W * 0.2, H * 0.78); c.lineTo(W * 0.16, H); c.lineTo(W * 0.34, H * 0.78); c.fill(); }, true);
  ajouter('bandeau-courbe', 'Bandeau courbe', 'Bannières', function (c, W, H) { c.beginPath(); c.moveTo(0, H * 0.3); c.quadraticCurveTo(W / 2, -H * 0.1, W, H * 0.3); c.lineTo(W, H); c.quadraticCurveTo(W / 2, H * 0.6, 0, H); c.closePath(); c.fill(); }, true);
  /* ---------- Séparateurs (étirés) ---------- */
  ajouter('sep-ligne', 'Trait fin', 'Séparateurs', function (c, W, H) { c.fillRect(0, H / 2 - Math.max(1, H * 0.08) / 2, W, Math.max(1, H * 0.08)); }, true);
  ajouter('sep-points', 'Points', 'Séparateurs', function (c, W, H) { var n = Math.max(3, Math.round(W / (H * 0.8))); for (var i = 0; i < n; i++) rond(c, (i + 0.5) * W / n, H / 2, Math.min(H * 0.18, W / n * 0.25)); }, true);
  ajouter('sep-lotus', 'Trait et lotus', 'Séparateurs', function (c, W, H) { var e = Math.max(1, H * 0.06); c.fillRect(0, H * 0.6, W / 2 - H, e); c.fillRect(W / 2 + H, H * 0.6, W / 2 - H, e); var s = H / 100; c.save(); c.translate(W / 2 - 50 * s, 0); c.scale(s, s); petale(c, 50, 80, 70, 18, 0); petale(c, 50, 82, 56, 15, -0.75); petale(c, 50, 82, 56, 15, 0.75); c.restore(); }, true);
  ajouter('sep-vague', 'Vague fine', 'Séparateurs', function (c, W, H) { c.beginPath(); for (var x = 0; x <= W; x += 1) c.lineTo(x, H / 2 + Math.sin(x / W * 6 * PI) * H * 0.3); trait(c, Math.max(1.2, H * 0.08)); }, true);
  ajouter('sep-feuilles', 'Feuilles', 'Séparateurs', function (c, W, H) { c.fillRect(0, H / 2 - H * 0.03, W, H * 0.06); feuille(c, W / 2, H / 2, H * 0.48, -1.2); feuille(c, W / 2, H / 2, H * 0.48, 1.2); feuille(c, W / 2, H / 2, H * 0.42, 0); }, true);
  ajouter('sep-losange', 'Losanges', 'Séparateurs', function (c, W, H) { var e = Math.max(1, H * 0.06); c.fillRect(0, H / 2 - e / 2, W * 0.42, e); c.fillRect(W * 0.58, H / 2 - e / 2, W * 0.42, e); [0.46, 0.5, 0.54].forEach(function (t, i) { c.save(); c.translate(W * t, H / 2); c.rotate(PI / 4); var s = H * (i === 1 ? 0.28 : 0.16); c.fillRect(-s / 2, -s / 2, s, s); c.restore(); }); }, true);
  /* ---------- Pictos pratiques ---------- */
  function picto(cle, nom, d) { ajouter(cle, nom, 'Pictos pratiques', d); }
  picto('horloge', 'Horloge', function (c) { anneau(c, 50, 50, 38, 7); c.beginPath(); c.moveTo(50, 26); c.lineTo(50, 50); c.lineTo(66, 60); trait(c, 7); });
  picto('lieu', 'Lieu', function (c) { c.beginPath(); c.moveTo(50, 94); c.bezierCurveTo(30, 66, 18, 54, 18, 38); c.arc(50, 38, 32, PI, 2 * PI); c.bezierCurveTo(82, 54, 70, 66, 50, 94); c.fill(); c.save(); c.globalCompositeOperation = 'destination-out'; rond(c, 50, 38, 12); c.restore(); });
  picto('telephone', 'Téléphone', function (c) { c.beginPath(); c.moveTo(28, 10); c.lineTo(42, 30); c.lineTo(34, 40); c.quadraticCurveTo(44, 60, 60, 66); c.lineTo(70, 58); c.lineTo(90, 72); c.lineTo(80, 88); c.quadraticCurveTo(30, 88, 12, 22); c.closePath(); c.fill(); });
  picto('mail', 'E-mail', function (c) { rr(c, 8, 22, 84, 56, 8); c.lineWidth = 7; c.stroke(); c.beginPath(); c.moveTo(12, 28); c.lineTo(50, 56); c.lineTo(88, 28); trait(c, 7); });
  picto('euro', 'Euro', function (c) { c.beginPath(); c.arc(56, 50, 32, 0.8, 2 * PI - 0.8); trait(c, 9); c.beginPath(); c.moveTo(14, 42); c.lineTo(58, 42); c.moveTo(14, 58); c.lineTo(54, 58); trait(c, 7); });
  picto('calendrier', 'Calendrier', function (c) { rr(c, 12, 18, 76, 72, 8); c.lineWidth = 7; c.stroke(); c.fillRect(12, 18, 76, 18); c.beginPath(); c.moveTo(32, 8); c.lineTo(32, 26); c.moveTo(68, 8); c.lineTo(68, 26); trait(c, 7); [[30, 52], [50, 52], [70, 52], [30, 72], [50, 72]].forEach(function (p) { c.fillRect(p[0] - 5, p[1] - 5, 10, 10); }); });
  picto('tapis', 'Tapis de yoga', function (c) { c.save(); c.translate(50, 50); c.rotate(-0.25); rr(c, -42, -12, 70, 24, 3); c.fill(); c.beginPath(); c.arc(30, 0, 12, 0, 2 * PI); c.fill(); c.save(); c.globalCompositeOperation = 'destination-out'; rond(c, 30, 0, 5); c.restore(); c.restore(); });
  picto('voiture', 'Voiture', function (c) { c.beginPath(); c.moveTo(8, 66); c.lineTo(8, 50); c.lineTo(24, 46); c.lineTo(34, 28); c.lineTo(68, 28); c.lineTo(80, 46); c.lineTo(92, 50); c.lineTo(92, 66); c.closePath(); c.fill(); c.save(); c.globalCompositeOperation = 'destination-out'; c.fillRect(38, 33, 12, 12); c.fillRect(54, 33, 12, 12); rond(c, 28, 68, 11); rond(c, 72, 68, 11); c.restore(); rond(c, 28, 68, 7); rond(c, 72, 68, 7); });
  picto('maison', 'Maison', function (c) { c.beginPath(); c.moveTo(50, 10); c.lineTo(92, 46); c.lineTo(80, 46); c.lineTo(80, 88); c.lineTo(20, 88); c.lineTo(20, 46); c.lineTo(8, 46); c.closePath(); c.fill(); c.save(); c.globalCompositeOperation = 'destination-out'; c.fillRect(42, 60, 16, 28); c.restore(); });
  picto('coeur', 'Cœur', function (c) { c.beginPath(); c.moveTo(50, 88); c.bezierCurveTo(10, 60, 6, 34, 18, 22); c.bezierCurveTo(30, 10, 46, 16, 50, 30); c.bezierCurveTo(54, 16, 70, 10, 82, 22); c.bezierCurveTo(94, 34, 90, 60, 50, 88); c.fill(); });
  picto('mains', 'Mains jointes', function (c) { c.beginPath(); c.moveTo(47, 14); c.quadraticCurveTo(50, 10, 49, 22); c.lineTo(49, 64); c.lineTo(38, 90); c.lineTo(24, 90); c.lineTo(31, 70); c.lineTo(22, 58); c.lineTo(38, 20); c.closePath(); c.fill(); c.beginPath(); c.moveTo(53, 14); c.quadraticCurveTo(50, 10, 51, 22); c.lineTo(51, 64); c.lineTo(62, 90); c.lineTo(76, 90); c.lineTo(69, 70); c.lineTo(78, 58); c.lineTo(62, 20); c.closePath(); c.fill(); });
  picto('personne', 'Posture assise', function (c) { rond(c, 50, 18, 10); c.beginPath(); c.moveTo(50, 30); c.lineTo(50, 60); c.moveTo(50, 40); c.lineTo(30, 54); c.lineTo(36, 64); c.moveTo(50, 40); c.lineTo(70, 54); c.lineTo(64, 64); c.moveTo(16, 80); c.quadraticCurveTo(50, 60, 84, 80); trait(c, 8); });
  picto('arbre-posture', 'Posture de l’arbre', function (c) { rond(c, 50, 12, 8); c.beginPath(); c.moveTo(50, 22); c.lineTo(50, 60); c.lineTo(50, 94); c.moveTo(50, 60); c.lineTo(36, 70); c.lineTo(50, 78); c.moveTo(50, 32); c.lineTo(40, 20); c.lineTo(50, 4); c.moveTo(50, 32); c.lineTo(60, 20); c.lineTo(50, 4); trait(c, 7); });
  picto('tasse', 'Tisane', function (c) { rr(c, 18, 38, 50, 46, 10); c.fill(); c.beginPath(); c.arc(70, 58, 12, -PI / 2, PI / 2); trait(c, 6); c.beginPath(); c.moveTo(34, 30); c.quadraticCurveTo(28, 20, 34, 10); c.moveTo(50, 30); c.quadraticCurveTo(44, 20, 50, 10); trait(c, 4); });
  picto('livre', 'Livre', function (c) { c.beginPath(); c.moveTo(50, 24); c.quadraticCurveTo(30, 14, 8, 20); c.lineTo(8, 82); c.quadraticCurveTo(30, 76, 50, 86); c.quadraticCurveTo(70, 76, 92, 82); c.lineTo(92, 20); c.quadraticCurveTo(70, 14, 50, 24); c.closePath(); c.lineWidth = 6; c.stroke(); c.beginPath(); c.moveTo(50, 24); c.lineTo(50, 86); trait(c, 5); });
  picto('musique', 'Musique', function (c) { c.beginPath(); c.moveTo(36, 74); c.lineTo(36, 20); c.lineTo(80, 12); c.lineTo(80, 66); trait(c, 6); c.beginPath(); c.ellipse(26, 76, 12, 9, -0.3, 0, 2 * PI); c.fill(); c.beginPath(); c.ellipse(70, 68, 12, 9, -0.3, 0, 2 * PI); c.fill(); });
  picto('coche', 'Coche', function (c) { c.beginPath(); c.moveTo(14, 52); c.lineTo(40, 78); c.lineTo(88, 22); trait(c, 12); });
  picto('info', 'Information', function (c) { anneau(c, 50, 50, 40, 7); rond(c, 50, 30, 6); c.fillRect(44, 42, 12, 34); });
  picto('web', 'Site internet', function (c) { anneau(c, 50, 50, 40, 6); c.beginPath(); c.ellipse(50, 50, 18, 40, 0, 0, 2 * PI); c.moveTo(10, 50); c.lineTo(90, 50); c.moveTo(16, 30); c.lineTo(84, 30); c.moveTo(16, 70); c.lineTo(84, 70); trait(c, 4); });
  picto('fleche', 'Flèche', function (c) { c.beginPath(); c.moveTo(10, 50); c.lineTo(80, 50); c.moveTo(56, 26); c.lineTo(82, 50); c.lineTo(56, 74); trait(c, 10); });

  /* ---------- Pastilles (avec texte) ---------- */
  var PASTILLES = {
    gratuit: {texte: 'Gratuit', forme: 'rond', fond: '#2F7D4F'}, nouveau: {texte: 'Nouveau', forme: 'etoile', fond: '#C2571A'}, dernieres: {texte: 'Dernières places', forme: 'rond', fond: '#B23A3A'},
    complet: {texte: 'Complet', forme: 'tampon', fond: '#B23A3A'}, offert: {texte: '1re séance offerte', forme: 'rond', fond: '#4A7C6F'}, remise: {texte: '-10 %', forme: 'etoile', fond: '#E9A27A'},
    limitees: {texte: 'Places limitées', forme: 'etiquette', fond: '#8A7FB0'}, bienvenue: {texte: 'Bienvenue !', forme: 'bulle', fond: '#4A7C6F'}, debutants: {texte: 'Débutants bienvenus', forme: 'rond', fond: '#2C5DA8'}
  };
  /* Dessine la forme d'une pastille ; le texte est écrit ensuite par le moteur de rendu */
  function formePastille(c, forme, W, H) {
    var r = Math.min(W, H) / 2;
    if (forme === 'etoile') { var n = 14; c.beginPath(); for (var i = 0; i < 2 * n; i++) { var rr2 = i % 2 ? r * 0.84 : r, a = i * PI / n; c.lineTo(W / 2 + rr2 * Math.cos(a) * W / (2 * r), H / 2 + rr2 * Math.sin(a) * H / (2 * r)); } c.closePath(); c.fill(); }
    else if (forme === 'etiquette') A.etiquette.d(c, W, H);
    else if (forme === 'bulle') A.bulle.d(c, W, H);
    else if (forme === 'tampon') { rr(c, W * 0.04, H * 0.1, W * 0.92, H * 0.8, H * 0.08); c.lineWidth = Math.min(W, H) * 0.06; c.stroke(); }
    else { c.beginPath(); c.ellipse(W / 2, H / 2, W / 2, H / 2, 0, 0, 2 * PI); c.fill(); }
  }
  /* Accessoires de la version 1.1 (icônes) rangés sous le même nom */
  var ANCIENS = {lotus: 'lotus', soleil: 'soleil', feuille: 'feuille', lune: 'lune', montagne: 'galets-empiles', coeur: 'coeur', goutte: 'goutte', mains: 'mains', vague: 'vague', etoile: 'etoile'};
  racine.ACCESSOIRES = {liste: A, pastilles: PASTILLES, formePastille: formePastille, anciens: ANCIENS,
    categories: function () { var c = {}; Object.keys(A).forEach(function (k) { (c[A[k].cat] = c[A[k].cat] || []).push(A[k]); }); return c; }};
})(typeof window !== 'undefined' ? window : globalThis);
