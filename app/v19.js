/*
 * Un chemin vers Soi — 1.9.0 : rubrique « Le yoga »
 * ------------------------------------------------------------------
 * Onglets : les styles de yoga (lexique, filtres, comparaison, PDF), le Hatha yoga,
 * le pranayama, les postures, les mots du yoga. Contenu dans yoga.js (CDS_YOGA).
 */
(function () {
  'use strict';
  var U = window.CarnetUI, Y = window.CDS_YOGA;
  if (!U || !Y) return;
  var O = U.outils, esc = O.esc, S = window.Socle;
  var V = window.CarnetV19 = {};
  var F = {q: '', famille: '', rythme: '', doux: false, interieur: false};
  var choisis = [];   /* styles cochés pour la comparaison (4 au plus) */
  var motQ = '';

  function barres(s) {
    return '<div class="yo-barres">' + [['Rythme', s.rythme, 'lent → rapide'], ['Intensité', s.intensite, 'physique'], ['Intériorité', s.interieur, 'souffle et méditation']].map(function (b) {
      return '<span title="' + esc(b[0] + ' : ' + b[1] + ' sur 5 (' + b[2] + ')') + '"><small>' + b[0] + '</small><b class="yo-pts">' + Y.barre(b[1]) + '</b></span>';
    }).join('') + '</div>';
  }
  function carte(s) {
    var coche = choisis.indexOf(s.id) >= 0;
    return '<div class="mini yo-style' + (s.vedette ? ' yo-vedette' : '') + '" data-act="v19-style" data-id="' + s.id + '">' +
      '<label class="yo-coche" title="Ajouter à la comparaison"><input type="checkbox" data-act="v19-cocher" data-id="' + s.id + '"' + (coche ? ' checked' : '') + '> comparer</label>' +
      '<b>' + esc(s.nom) + '</b>' + (s.autres ? '<small class="compte">' + esc(s.autres) + '</small>' : '') +
      '<small class="compte">' + esc(s.origine.lieu + ' · ' + s.origine.epoque) + '</small>' +
      '<p>' + esc(s.enBref) + '</p>' + barres(s) +
      '<div class="tags">' + (s.vedette ? O.tag('Au cœur de l’association', 'ok') : '') + (s.chaleur ? O.tag('Salle chauffée', 'warn') : '') + '</div></div>';
  }
  function listeStyles() {
    var l = Y.chercher(F);
    if (!l.length) return '<div class="carte vide"><div class="gros">🔎</div><p>Aucun style ne correspond. Essayez un autre mot ou retirez un filtre.</p></div>';
    return Object.keys(Y.FAMILLES).map(function (fa) {
      var g = l.filter(function (s) { return s.famille === fa; });
      return g.length ? '<div class="section-titre">' + esc(Y.FAMILLES[fa]) + ' <span class="compte">(' + g.length + ')</span></div><div class="cartes-liste yo-grille">' + g.map(carte).join('') + '</div>' : '';
    }).join('');
  }
  function barreComparer() { return '<button class="btn" data-act="v19-comparer"' + (choisis.length < 2 ? ' disabled' : '') + '>Comparer (' + choisis.length + ')</button>'; }
  function vueStyles() {
    var fam = {}; Object.keys(Y.FAMILLES).forEach(function (k) { fam[k] = Y.FAMILLES[k]; });
    return '<div class="carte yo-intro"><p>Il existe de nombreux yogas. Tous viennent de l’Inde, mais beaucoup sont nés au XXᵉ siècle. Ce lexique situe chacun : <b>d’où il vient</b>, <b>ce qui le distingue</b>, <b>ses bienfaits</b> (des repères généraux, jamais un avis médical) et <b>pour qui</b>. Les points ●○ donnent le rythme, l’intensité physique et la place du souffle et de la méditation, sur 5.</p></div>' +
      '<div class="outils-liste"><input type="search" id="yo-q" placeholder="Chercher : chaleur, Krishnamacharya, seniors…" value="' + esc(F.q) + '" aria-label="Chercher un style">' +
      '<select id="yo-famille" aria-label="Famille"><option value="">Toutes les familles</option>' + O.options(fam, F.famille) + '</select>' +
      '<select id="yo-rythme" aria-label="Rythme">' + O.options({'': 'Tous les rythmes', lent: 'Lents', dynamique: 'Dynamiques'}, F.rythme) + '</select>' +
      '<label><input type="checkbox" id="yo-doux"' + (F.doux ? ' checked' : '') + '> doux</label><label><input type="checkbox" id="yo-int"' + (F.interieur ? ' checked' : '') + '> très méditatif</label>' +
      '<span class="esp"></span><span id="yo-comp">' + barreComparer() + '</span><button class="btn" data-act="v19-pdf-styles">PDF du lexique</button></div>' +
      '<div id="yo-liste">' + listeStyles() + '</div>';
  }
  function ficheStyle(s) {
    var o = s.origine, proches = (s.procheDe || []).map(Y.parId).filter(Boolean);
    return '<div class="lecture yo-fiche"><p class="compte">' + esc(Y.FAMILLES[s.famille]) + (s.autres ? ' · ' + esc(s.autres) : '') + '</p>' +
      '<p><b>' + esc(s.enBref) + '</b></p>' + barres(s) +
      '<h4>Origine</h4><ul class="liste-simple"><li><span>Où</span><span>' + esc(o.lieu) + '</span></li><li><span>Quand</span><span>' + esc(o.epoque) + '</span></li><li><span>Qui</span><span>' + esc(o.fondateur) + '</span></li>' + (o.textes && o.textes !== '—' ? '<li><span>Textes</span><span>' + esc(o.textes) + '</span></li>' : '') + '</ul>' +
      '<h4>Ce qui le distingue</h4><p>' + esc(s.difference) + '</p>' +
      '<h4>Bienfaits souvent rapportés</h4><ul>' + s.bienfaits.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' +
      '<h4>Pour qui</h4><p>' + esc(s.pourQui) + '</p>' +
      '<h4>Précautions</h4><p>' + esc(s.precautions) + '</p>' +
      (proches.length ? '<h4>Styles proches</h4><div class="tags">' + proches.map(function (p) { return '<button class="btn petit" data-act="v19-style" data-id="' + p.id + '">' + esc(p.nom) + '</button>'; }).join(' ') + '</div>' : '') +
      '<p class="compte yo-note">Repères généraux pour découvrir les styles : ils ne remplacent pas un avis médical.</p>' +
      '<div class="btns">' + (s.fiche ? '<button class="btn" data-act="bib-lire" data-id="' + s.fiche + '">Lire la fiche</button>' : '') +
      '<button class="btn" data-act="v19-publier" data-id="' + s.id + '">Publier sur le site</button>' +
      (window.CarnetV18 ? '<button class="btn" data-act="v19-whatsapp" data-id="' + s.id + '">WhatsApp</button>' : '') + '</div></div>';
  }
  function texteStyle(s) {
    return s.nom + '\n\n' + s.enBref + '\n\nOrigine : ' + s.origine.lieu + ', ' + s.origine.epoque + ' — ' + s.origine.fondateur + '.\n\nCe qui le distingue : ' + s.difference +
      '\n\nBienfaits souvent rapportés :\n' + s.bienfaits.map(function (b) { return '• ' + b; }).join('\n') + '\n\nPour qui : ' + s.pourQui + '\nPrécautions : ' + s.precautions;
  }
  V.texteStyle = texteStyle;

  function vueComparer() {
    var ids = choisis.length >= 2 ? choisis : ['hatha', 'iyengar', 'ashtanga', 'yin'], l = Y.comparer(ids);
    var lignes = [['Famille', function (s) { return Y.FAMILLES[s.famille]; }], ['Origine', function (s) { return s.origine.lieu; }], ['Époque', function (s) { return s.origine.epoque; }],
      ['Fondateur', function (s) { return s.origine.fondateur; }], ['Rythme', function (s) { return Y.barre(s.rythme); }], ['Intensité', function (s) { return Y.barre(s.intensite); }],
      ['Souffle et méditation', function (s) { return Y.barre(s.interieur); }], ['Salle chauffée', function (s) { return s.chaleur ? 'oui' : 'non'; }], ['En bref', function (s) { return s.enBref; }],
      ['Pour qui', function (s) { return s.pourQui; }], ['Précautions', function (s) { return s.precautions; }]];
    return (choisis.length < 2 ? '<p class="compte">Exemple : cochez « comparer » sur 2 à 4 styles dans l’onglet « Les styles » pour choisir vos propres styles.</p>' : '<div class="outils-liste"><span class="compte">' + l.length + ' styles comparés</span><span class="esp"></span><button class="btn" data-act="v19-vider">Vider la comparaison</button><button class="btn" data-act="v19-pdf-comparer">PDF</button></div>') +
      '<div class="table-defile"><table class="tableau yo-comparer"><thead><tr><th></th>' + l.map(function (s) { return '<th>' + esc(s.nom) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      lignes.map(function (r) { return '<tr><th>' + esc(r[0]) + '</th>' + l.map(function (s) { return '<td>' + esc(r[1](s)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function vueHatha() {
    var h = Y.parId('hatha');
    return '<div class="carte yo-intro"><h3>Le Hatha yoga, au cœur de l’association</h3><p>' + esc(h.enBref) + '</p>' + barres(h) + '</div>' +
      '<div class="grille g2">' + Y.HATHA.map(function (b) { return '<div class="carte"><h3>' + esc(b.t) + '</h3>' + (b.o ? '<ol>' : '<ul>') + b.l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + (b.o ? '</ol>' : '</ul>') + '</div>'; }).join('') + '</div>' +
      '<div class="btns"><button class="btn" data-act="bib-lire" data-id="fi-textes-hatha">Fiche : les textes du Hatha yoga</button><button class="btn" data-act="bib-lire" data-id="fi-huit-membres">Fiche : les huit membres</button><button class="btn" data-act="bib-lire" data-id="fi-seance-hatha">Fiche : construire une séance</button><button class="btn" data-act="v19-pdf-hatha">PDF</button></div>';
  }
  var EFFETS = {apaise: ['Apaise', 'ok'], equilibre: ['Équilibre', 'info'], 'équilibre': ['Équilibre', 'info'], concentre: ['Concentre', 'info'], dynamise: ['Dynamise', 'warn'], 'rafraîchit': ['Rafraîchit', 'neutre']};
  function vuePranayama() {
    return '<div class="carte yo-intro"><p>Le pranayama, maîtrise du souffle, est le cœur du Hatha yoga traditionnel. Commencez toujours sans rétention, assis confortablement, et arrêtez au moindre vertige.</p></div>' +
      '<div class="cartes-liste yo-grille">' + Y.PRANAYAMA.map(function (p) {
        var e = EFFETS[p.effet] || [p.effet, 'neutre'];
        return '<div class="mini"><b>' + esc(p.nom) + '</b><small class="compte">' + esc(p.sanskrit) + ' · ' + esc(p.niveau) + '</small><p>' + esc(p.comment) + '</p><p class="compte"><b>Précautions :</b> ' + esc(p.precautions) + '</p><div class="tags">' + O.tag(e[0], e[1]) +
          (p.fiche ? ' <button class="btn petit" data-act="bib-lire" data-id="' + p.fiche + '">Fiche</button>' : '') + '</div></div>';
      }).join('') + '</div>';
  }
  function vueAsanas() {
    var fam = {}; Y.ASANAS.forEach(function (a) { (fam[a.famille] = fam[a.famille] || []).push(a); });
    return '<div class="carte yo-intro"><p>Les postures de base du Hatha yoga, avec leur nom sanskrit. Selon les Yoga Sutras, une posture doit être « stable et confortable » : on l’adapte toujours à son corps.</p></div>' +
      Object.keys(fam).map(function (k) {
        return '<div class="section-titre">' + esc(k) + '</div><div class="cartes-liste yo-grille">' + fam[k].map(function (a) {
          return '<div class="mini yo-asana">' + (window.PICTOS && PICTOS.liste[a.picto] ? '<span class="fiche-picto">' + PICTOS.svg(a.picto, 46) + '</span>' : '') + '<b>' + esc(a.nom) + '</b><small class="compte"><i>' + esc(a.sanskrit) + '</i></small><p>' + esc(a.effet) + '</p><p class="compte"><b>Précaution :</b> ' + esc(a.precautions) + '</p></div>';
        }).join('') + '</div>';
      }).join('');
  }
  function listeMots() {
    var l = Y.chercherMot(motQ);
    return l.length ? '<ul class="liste-simple yo-mots">' + l.map(function (m) { return '<li><span><b>' + esc(m.mot) + '</b></span><span>' + esc(m.sens) + '</span></li>'; }).join('') + '</ul>' : '<p class="compte">Aucun mot trouvé.</p>';
  }
  function vueMots() {
    return '<div class="outils-liste"><input type="search" id="yo-mot" placeholder="Chercher un mot : prana, chakra…" value="' + esc(motQ) + '" aria-label="Chercher un mot"><span class="compte">' + Y.MOTS.length + ' mots</span><span class="esp"></span><button class="btn" data-act="v19-pdf-mots">PDF</button></div><div class="carte" id="yo-mots">' + listeMots() + '</div>';
  }
  function vueYoga() {
    var s = O.sous('yoga', 'styles');
    var h = O.onglets('yoga', [['styles', 'Les styles de yoga'], ['comparer', 'Comparer'], ['hatha', 'Le Hatha yoga'], ['pranayama', 'Pranayama'], ['asanas', 'Les postures'], ['mots', 'Mots du yoga'], ['materiel', 'Matériel']]);
    if (s === 'comparer') return h + vueComparer();
    if (s === 'hatha') return h + vueHatha();
    if (s === 'pranayama') return h + vuePranayama();
    if (s === 'asanas') return h + vueAsanas();
    if (s === 'mots') return h + vueMots();
    if (s === 'materiel') return h + vueMateriel();
    return h + vueStyles();
  }
  function apres(z) {
    var maj = function () { var l = z.querySelector('#yo-liste'); if (l) l.innerHTML = listeStyles(); };
    var q = z.querySelector('#yo-q'); if (q) q.oninput = function () { F.q = q.value; maj(); };
    var fa = z.querySelector('#yo-famille'); if (fa) fa.onchange = function () { F.famille = fa.value; maj(); };
    var ry = z.querySelector('#yo-rythme'); if (ry) ry.onchange = function () { F.rythme = ry.value; maj(); };
    var dx = z.querySelector('#yo-doux'); if (dx) dx.onchange = function () { F.doux = dx.checked; maj(); };
    var it = z.querySelector('#yo-int'); if (it) it.onchange = function () { F.interieur = it.checked; maj(); };
    apresMateriel(z);
    var mq = z.querySelector('#yo-mot'); if (mq) mq.oninput = function () { motQ = mq.value; var c = z.querySelector('#yo-mots'); if (c) c.innerHTML = listeMots(); };
  }
  V.ouvrirStyle = function (id) {
    var s = Y.parId(id); if (!s) return;
    O.ouvrirDetail(s.nom, ficheStyle(s));
  };
  V.cocher = function (id, oui) {
    var i = choisis.indexOf(id);
    if (oui && i < 0) { if (choisis.length >= 4) { O.toast('4 styles au plus dans la comparaison', 'warn'); return false; } choisis.push(id); }
    if (!oui && i >= 0) choisis.splice(i, 1);
    var c = document.getElementById('yo-comp'); if (c) c.innerHTML = barreComparer();
    return true;
  };
  V.choisis = function () { return choisis.slice(); };
  V.filtres = F;

  /* ---------- PDF ---------- */
  function blocsStyle(s) {
    return [{titre: s.nom + (s.autres ? ' (' + s.autres + ')' : '')}, {texte: s.enBref},
      {texte: 'Origine : ' + s.origine.lieu + ' — ' + s.origine.epoque + ' — ' + s.origine.fondateur + (s.origine.textes && s.origine.textes !== '—' ? '. Textes : ' + s.origine.textes : '') + '.'},
      {texte: 'Ce qui le distingue : ' + s.difference}, {texte: 'Bienfaits souvent rapportés : ' + s.bienfaits.join(' ')},
      {texte: 'Rythme ' + s.rythme + '/5 · intensité ' + s.intensite + '/5 · souffle et méditation ' + s.interieur + '/5' + (s.chaleur ? ' · salle chauffée' : '')},
      {texte: 'Pour qui : ' + s.pourQui}, {texte: 'Précautions : ' + s.precautions}];
  }
  V.blocsLexique = function () {
    var b = [{texte: 'Lexique des styles de yoga — origine, différences, bienfaits, pour qui. Repères généraux : ils ne remplacent pas un avis médical.'}];
    Object.keys(Y.FAMILLES).forEach(function (fa) { Y.STYLES.filter(function (s) { return s.famille === fa; }).forEach(function (s) { b = b.concat(blocsStyle(s)); }); });
    return b;
  };
  function pdf(nom, titre, blocs) { if (!O.horsCadre() || !S) return; S.exports.exporterPDF(nom, titre, blocs); }

  /* ---------- 1.10.0 : onglet « Matériel » ---------- */
  var EQ = {n: 12, gamme: 'eco', options: false, prof: true};
  var BESOINS = {indispensable: ['Indispensable', 'ok'], conseille: ['Conseillé', 'info'], option: ['En option', 'neutre']};
  var ETAT_TAG = {bon: 'ok', use: 'warn', remplacer: 'bad'};
  var VIE_TAG = {bon: 'ok', surveiller: 'warn', changer: 'bad', inconnu: 'neutre'};
  function euros(n) { return n == null ? '—' : (window.CDS && CDS.euros ? CDS.euros(n) : n.toFixed(2).replace('.', ',') + ' €'); }
  function dateFR(s) { return s ? s.split('-').reverse().join('/') : ''; }
  function D() { return U.donnees(); }
  function blocBesoins() {
    var b;
    try { b = CDS.besoinsMateriel(D(), EQ.n, {gamme: EQ.gamme, options: EQ.options, avecProf: EQ.prof, remplacements: EQ.remplacements, auj: O.auj()}); }
    catch (e) { return '<p class="msg-erreur">' + esc(e.message) + '</p>'; }
    return '<table class="tableau yo-besoins"><thead><tr><th>Matériel</th><th class="num">Il faut</th><th class="num">On a</th><th class="num">Manque</th><th>Proposition</th><th class="num">Coût</th></tr></thead><tbody>' +
      b.lignes.map(function (l) { return '<tr' + (l.manque ? ' class="yo-manque"' : '') + '><td>' + esc(l.nom) + '</td><td class="num">' + l.besoin + '</td><td class="num">' + l.dispo + '</td><td class="num"><b>' + l.manque + '</b></td><td>' + esc(l.manque ? (l.produit || 'pas de prix relevé') : '') + '</td><td class="num">' + (l.manque ? euros(l.cout) : '—') + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><th colspan="5">Total estimé pour ' + b.personnes + ' personne' + (b.personnes > 1 ? 's' : '') + ' (' + esc(Y.GAMMES[b.gamme].toLowerCase()) + ')</th><th class="num">' + euros(b.total) + '</th></tr></tfoot></table>' +
      (b.sansPrix.length ? '<p class="compte">Sans prix relevé : ' + esc(b.sansPrix.join(', ')) + '.</p>' : '');
  }
  function vueMateriel() {
    var d = D(), v = CDS.valeurMateriel(d);
    var cat = Y.MATERIEL.map(function (m) {
      var b = BESOINS[m.besoin], e = Y.ecartPrix(m.id);
      return '<div class="mini yo-mat"><b>' + esc(m.nom) + '</b><div class="tags">' + O.tag(b[0], b[1]) + (e ? ' <span class="compte">de ' + euros(e.min) + ' à ' + euros(e.max) + '</span>' : '') + '</div>' +
        '<p>' + esc(m.role) + '</p><p class="compte">' + esc(m.conseil) + '</p>' + (m.dureeMois ? '<p class="yo-vie"><b>Durée de vie indicative : ' + (m.dureeMois % 12 ? m.dureeMois + ' mois' : m.dureeMois + ' mois (' + (m.dureeMois / 12) + ' an' + (m.dureeMois > 12 ? 's' : '') + ')') + '</b><br><small>À changer quand : ' + esc(m.usure) + '</small>' + (m.sourceDuree ? '<br><small class="compte">' + esc(m.sourceDuree) + '</small>' : '') + '</p>' : '') +
        (m.offres.length ? '<table class="yo-offres"><tbody>' + m.offres.map(function (o) {
          return '<tr><td><small>' + esc(Y.GAMMES[o.gamme]) + '</small><br>' + esc(o.produit) + '<br><small class="compte">' + esc(o.vendeur) + (o.note ? ' · ' + esc(o.note) : '') + '</small></td><td class="num"><b>' + euros(o.prix) + '</b><br><button class="btn petit" data-act="bib-lien" data-u="' + esc(o.url) + '">Voir</button></td></tr>';
        }).join('') + '</tbody></table>' : '<p class="compte"><i>Pas besoin d’acheter : on utilise ce qu’on a.</i></p>') + '</div>';
    }).join('');
    var inv = O.tableau('yo-inventaire', [
      {k: 'nom', titre: 'Matériel'}, {k: 'quantite', titre: 'Qté', num: true},
      {k: 'etat', titre: 'État', html: function (m) { return O.tag(CDS.ETATS_MATERIEL[m.etat], ETAT_TAG[m.etat]); }},
      {k: 'prix', titre: 'Prix unitaire', num: true, html: function (m) { return euros(m.prix); }, tri: function (m) { return m.prix == null ? -1 : m.prix; }},
      {k: 'valeur', titre: 'Valeur', num: true, html: function (m) { return m.prix == null ? '—' : euros(Math.round(m.prix * m.quantite * 100) / 100); }, tri: function (m) { return m.prix == null ? -1 : m.prix * m.quantite; }},
      {k: 'vie', titre: 'À changer vers', html: function (m) { var v = CDS.vieMateriel(m, O.auj()); return (v.fin ? dateFR(v.fin) + ' ' : '') + O.tag(CDS.STATUTS_VIE[v.statut], VIE_TAG[v.statut]); }, tri: function (m) { return CDS.vieMateriel(m, O.auj()).fin || '9999'; }},
      {k: 'peremption', titre: 'Périme le', html: function (m) { var p = CDS.peremption ? CDS.peremption(m, O.auj()) : null; return p ? dateFR(p.date) + ' ' + (p.depassee ? O.tag('Périmé', 'bad') : p.jours <= 30 ? O.tag('Bientôt', 'warn') : '') : '—'; }, tri: function (m) { return m.peremption || '9999'; }},
      {k: 'lieu', titre: 'Rangé où'}], d.materiel || [], {act: 'v19-mat-modifier', vide: 'Aucun matériel noté. Ajoutez les tapis, briques et sangles que l’association prête.', videIco: '🧘', videBtn: '<button class="btn primaire" data-act="v19-mat-ajouter">Ajouter du matériel</button>'});
    return '<div class="carte yo-intro"><p>Pour le Hatha yoga, un tapis suffit pour commencer ; briques, sangle et couverture aident à adapter les postures, bolster et coussin rendent la relaxation et le pranayama plus confortables. <b>Prix relevés en ligne le ' + dateFR(Y.RELEVE_PRIX) + '</b> : ils changent souvent, vérifiez-les avant d’acheter.</p></div>' +
      '<div class="section-titre">Le matériel de l’association</div>' +
      '<div class="grille g4">' + [[String(v.pieces), 'pièces'], [euros(v.total), 'valeur connue'], [String(CDS.finsDeVie(d, O.auj()).changer), 'à changer'], [String(CDS.finsDeVie(d, O.auj()).surveiller), 'à surveiller']].map(function (k) { return '<div class="carte chiffre"><span class="val">' + esc(k[0]) + '</span><span class="lib">' + esc(k[1]) + '</span></div>'; }).join('') + '</div>' +
      '<div class="outils-liste"><span class="esp"></span><button class="btn primaire" data-act="v19-mat-ajouter">+ Ajouter du matériel</button></div>' + inv +
      '<div class="section-titre">Équiper un cours collectif</div><div class="carte">' +
      '<div class="outils-liste yo-eq"><label>Élèves <input id="yo-eq-n" inputmode="numeric" value="' + esc(String(EQ.n)) + '" size="4" aria-label="Nombre d’élèves"></label>' +
      '<select id="yo-eq-gamme" aria-label="Gamme">' + O.options(Y.GAMMES, EQ.gamme) + '</select>' +
      '<label><input type="checkbox" id="yo-eq-remp"' + (EQ.remplacements ? ' checked' : '') + '> prévoir les remplacements (12 mois)</label><label><input type="checkbox" id="yo-eq-prof"' + (EQ.prof ? ' checked' : '') + '> + l’enseignante</label><label><input type="checkbox" id="yo-eq-opt"' + (EQ.options ? ' checked' : '') + '> avec bolsters et coussins</label>' +
      '<span class="esp"></span><button class="btn" data-act="v19-mat-pdf">Liste d’achat (PDF)</button></div><div id="yo-eq-res">' + blocBesoins() + '</div></div>' +
      '<div class="section-titre">Comparatif des prix</div><div class="cartes-liste yo-grille">' + cat + '</div>';
  }
  function formMateriel(m) {
    m = m || {};
    var types = {}; Y.MATERIEL.forEach(function (x) { types[x.id] = x.nom; });
    return '<div class="form yo-form-mat">' +
      O.champ({k: 'type', label: 'Type', type: 'select', options: O.options(types, m.type || 'tapis')}) +
      O.champ({k: 'nom', label: 'Nom ou modèle', val: m.nom || '', ph: 'ex. Tapis Kimjaly 8 mm'}) +
      '<div class="ligne3">' + O.champ({k: 'quantite', label: 'Quantité', type: 'nombre', val: m.quantite == null ? 1 : m.quantite, max: 10000}) +
      O.champ({k: 'prix', label: 'Prix unitaire', type: 'euros', val: m.prix == null ? '' : m.prix}) +
      O.champ({k: 'etat', label: 'État', type: 'select', options: O.options(CDS.ETATS_MATERIEL, m.etat || 'bon')}) + '</div>' +
      '<div class="ligne2">' + O.champ({k: 'achat', label: 'Date d’achat', type: 'date', val: m.achat || ''}) + O.champ({k: 'lieu', label: 'Rangé où', val: m.lieu || '', ph: 'Placard de la salle, voiture…'}) + '</div>' +
      O.champ({k: 'peremption', label: 'Périme le (facultatif)', type: 'date', val: m.peremption || '', aide: 'Trousse de secours, huiles essentielles, produits d’entretien… Une alerte arrive avant la date (Échéances).'}) +
      O.champ({k: 'dureeMois', label: 'Durée de vie (mois)', type: 'nombre', val: m.dureeMois == null ? '' : m.dureeMois, max: 600, aide: 'Vide = durée indicative du type (' + (function () { var x = Y.materielParId(m.type || 'tapis'); return x && x.dureeMois ? x.dureeMois + ' mois' : 'aucune'; })() + '). Mettez-la à la main pour un tapis garanti à vie ou qui s’use plus vite.'}) +
      (m.id ? (function () { var v = CDS.vieMateriel(m, O.auj()); return '<p class="compte">' + (v.fin ? 'À changer vers le <b>' + dateFR(v.fin) + '</b> — ' + esc(CDS.STATUTS_VIE[v.statut]) : 'Indiquez la date d’achat pour savoir quand le changer.') + '</p>'; })() : '') +
      O.champ({k: 'note', label: 'Note', type: 'textarea', val: m.note || ''}) +
      '<div class="btns"><button class="btn primaire" data-act="v19-mat-enregistrer"' + (m.id ? ' data-id="' + m.id + '"' : '') + '>Enregistrer</button>' +
      (m.id ? '<button class="btn" data-act="v19-mat-depense" data-id="' + m.id + '">Noter l’achat en dépense</button><button class="btn dang" data-act="v19-mat-supprimer" data-id="' + m.id + '">Supprimer</button>' : '') + '</div></div>';
  }
  function lireMat() {
    var z = document.querySelector('.yo-form-mat'), v = {};
    z.querySelectorAll('[data-k]').forEach(function (el) { v[el.dataset.k] = el.value; });
    return v;
  }
  function apresMateriel(z) {
    var maj = function () { var r = z.querySelector('#yo-eq-res'); if (r) r.innerHTML = blocBesoins(); };
    var n = z.querySelector('#yo-eq-n'); if (n) n.oninput = function () { EQ.n = n.value.trim(); maj(); };
    var g = z.querySelector('#yo-eq-gamme'); if (g) g.onchange = function () { EQ.gamme = g.value; maj(); };
    var p = z.querySelector('#yo-eq-prof'); if (p) p.onchange = function () { EQ.prof = p.checked; maj(); };
    var rp = z.querySelector('#yo-eq-remp'); if (rp) rp.onchange = function () { EQ.remplacements = rp.checked; maj(); };
    var o = z.querySelector('#yo-eq-opt'); if (o) o.onchange = function () { EQ.options = o.checked; maj(); };
  }
  V.EQ = EQ;
  U.ajouterActions({
    'v19-mat-ajouter': function () { O.ouvrirDetail('Ajouter du matériel', formMateriel()); },
    'v19-mat-modifier': function (el) { var m = (D().materiel || []).filter(function (x) { return x.id === el.dataset.id; })[0]; if (m) O.ouvrirDetail(m.nom, formMateriel(m)); },
    'v19-mat-enregistrer': function (el) {
      var v = lireMat(), id = el.dataset.id;
      if (O.modifier(function (d) { if (id) CDS.modifierMateriel(d, id, v); else CDS.ajouterMateriel(d, v); }, id ? 'Matériel modifié' : 'Matériel ajouté')) O.fermerDetail(true);
    },
    'v19-mat-supprimer': function (el) { if (O.modifier(function (d) { CDS.supprimerMateriel(d, el.dataset.id); }, 'Matériel retiré de l’inventaire')) O.fermerDetail(true); },
    'v19-mat-depense': function (el) {
      var id = el.dataset.id, v = lireMat();
      if (O.modifier(function (d) { CDS.modifierMateriel(d, id, v); CDS.depenseMateriel(d, id); }, 'Achat noté dans les dépenses (catégorie Matériel)')) O.fermerDetail(true);
    },
    'v19-mat-pdf': function () {
      var b; try { b = CDS.besoinsMateriel(D(), EQ.n, {gamme: EQ.gamme, options: EQ.options, avecProf: EQ.prof, remplacements: EQ.remplacements, auj: O.auj()}); } catch (e) { O.toast(e.message, 'bad'); return; }
      var l = b.lignes.filter(function (x) { return x.manque > 0; });
      pdf('liste-achat-materiel', 'Liste d’achat — matériel de yoga', [
        {texte: 'Pour ' + b.personnes + ' personnes, gamme « ' + Y.GAMMES[b.gamme] + ' ». Prix relevés le ' + dateFR(Y.RELEVE_PRIX) + ', à vérifier avant d’acheter.'},
        l.length ? {tableau: {colonnes: [{cle: 'nom', titre: 'Matériel'}, {cle: 'manque', titre: 'À acheter'}, {cle: 'produit', titre: 'Proposition'}, {cle: 'cout', titre: 'Coût'}], lignes: l.map(function (x) { return {nom: x.nom, manque: String(x.manque), produit: x.produit || 'pas de prix relevé', cout: euros(x.cout)}; })}} : {texte: 'Rien à acheter : l’association a déjà tout le matériel.'},
        {texte: 'Total estimé : ' + euros(b.total)}]);
    }
  });

  U.ajouterVue('yoga', 'Le yoga', vueYoga, apres);
  U.ajouterActions({
    'v19-style': function (el, e) { if (e && e.target && (e.target.matches('input[type=checkbox]') || e.target.closest('.yo-coche'))) return; V.ouvrirStyle(el.dataset.id); },
    'v19-cocher': function (el, e) { if (e) e.stopPropagation(); if (!V.cocher(el.dataset.id, el.checked)) el.checked = false; },
    'v19-comparer': function () { U.etat.sous.yoga = 'comparer'; U.rendre(); },
    'v19-vider': function () { choisis = []; U.rendre(); },
    'v19-publier': function (el) {
      var s = Y.parId(el.dataset.id); if (!s || !window.PUBLIER) return;
      PUBLIER.nouveau({titre: 'Découvrir le ' + s.nom, texte: texteStyle(s) + '\n\nCes repères ne remplacent pas un avis médical.', hashtags: '#yoga #hathayoga #yogatherapie'});
      PUBLIER.majVersions(true); O.fermerDetail(true); U.etat.sous.publier = 'nouvelle'; U.aller('publier');
    },
    'v19-whatsapp': function (el) { var s = Y.parId(el.dataset.id); if (s && window.CarnetV18) CarnetV18.ouvrir('', texteStyle(s)); },
    'v19-pdf-styles': function () { pdf('lexique-des-yogas', 'Les styles de yoga', V.blocsLexique()); },
    'v19-pdf-comparer': function () {
      var l = Y.comparer(choisis), cols = [{cle: 'k', titre: ''}].concat(l.map(function (s, i) { return {cle: 'c' + i, titre: s.nom}; }));
      var ligne = function (k, f) { var o = {k: k}; l.forEach(function (s, i) { o['c' + i] = f(s); }); return o; };
      pdf('comparaison-yogas', 'Comparaison de styles de yoga', [{tableau: {colonnes: cols, lignes: [ligne('Origine', function (s) { return s.origine.lieu; }), ligne('Époque', function (s) { return s.origine.epoque; }), ligne('Rythme', function (s) { return s.rythme + '/5'; }), ligne('Intensité', function (s) { return s.intensite + '/5'; }), ligne('Souffle, méditation', function (s) { return s.interieur + '/5'; }), ligne('Pour qui', function (s) { return s.pourQui; })]}}]);
    },
    'v19-pdf-hatha': function () { var b = []; Y.HATHA.forEach(function (x) { b.push({titre: x.t}); x.l.forEach(function (t) { b.push({texte: '• ' + t}); }); }); pdf('le-hatha-yoga', 'Le Hatha yoga', b); },
    'v19-pdf-mots': function () { pdf('mots-du-yoga', 'Les mots du yoga', [{tableau: {colonnes: [{cle: 'mot', titre: 'Mot'}, {cle: 'sens', titre: 'Sens'}], lignes: Y.MOTS}}]); }
  });

  /* Aide de l'écran et « Comment faire ? » */
  if (window.CarnetV15 && CarnetV15.AIDE) CarnetV15.AIDE.yoga = ['« Les styles de yoga » : un lexique de ' + Y.STYLES.length + ' yogas, avec leur origine, ce qui les distingue, leurs bienfaits et pour qui. Cliquez sur un style pour tout lire ; cochez « comparer » sur 2 à 4 styles.', '« Le Hatha yoga » raconte son histoire et ses piliers ; « Pranayama » et « Les postures » renvoient aux fiches à imprimer.', 'Depuis la fiche d’un style : publier le texte sur le site ou l’envoyer par WhatsApp.', '« Matériel » : ce qu’il faut pour pratiquer, les prix comparés, l’inventaire du matériel de l’association et ce qu’il manque pour équiper un cours.'];

  /* Recherche Ctrl+K */
  if (S && S.recherche && S.recherche.source) {
    S.recherche.source('Styles de yoga', function () { return Y.STYLES.map(function (s) { return {titre: s.nom, sous: s.enBref, mots: [s.autres, s.origine.fondateur, s.famille].join(' '), ouvrir: function () { U.etat.sous.yoga = 'styles'; U.aller('yoga'); V.ouvrirStyle(s.id); }}; }); });
    S.recherche.source('Mots du yoga', function () { return Y.MOTS.map(function (m) { return {titre: m.mot, sous: m.sens, mots: 'sanskrit', ouvrir: function () { motQ = m.mot; U.etat.sous.yoga = 'mots'; U.aller('yoga'); }}; }); });
  }
})();
