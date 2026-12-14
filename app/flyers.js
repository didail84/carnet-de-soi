/*
 * Un chemin vers Soi — flyers : galerie, exports, distribution et efficacité
 * L'édition se fait dans l'éditeur commun (editeur/editeur.js) et le dessin dans editeur/rendu.js.
 */
(function () {
  'use strict';
  var U = window.CarnetUI; if (!U || !window.RENDU) return;
  var O = U.outils, esc = O.esc, champ = O.champ, options = O.options, R = window.RENDU;
  var D = function () { return U.donnees(); };

  /* ================== Exports ================== */
  function nomFichier(fl) { return (fl.titre || 'flyer').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9 _-]+/g, ' ').trim().replace(/\s+/g, '-').slice(0, 60) || 'flyer'; }
  function exporterPDF(fl, mode) {
    if (!O.horsCadre()) return;
    if (!window.jspdf) return O.toast('Module PDF absent', 'bad');
    var F = CDS.FORMATS[fl.format];
    if (!F.imprime) return O.toast('Ce format est fait pour les réseaux sociaux : exportez une image', 'warn');
    O.toast('Fabrication du PDF en haute qualité…', 'info');
    if (mode !== 'planche') {
      /* PDF net : textes en vrai texte (sélectionnable, net à toute taille), formes vectorielles */
      return R.exporterPDFNet(fl, {fondPerdu: mode === 'imprimeur', sansFormulaire: true}).then(function (blob) {
        O.outils_telecharger(nomFichier(fl) + (mode === 'imprimeur' ? '-imprimeur-fond-perdu-3mm' : '') + '.pdf', blob);
      }).catch(function (e) { O.toast('PDF impossible : ' + e.message, 'bad'); });
    }
    var p = CDS.planche(fl.format);
    if (!p) return O.toast('Le format A4 s’imprime tel quel (pas de planche)', 'warn');
    R.preparer(fl).then(function (imgs) {
      var J = window.jspdf.jsPDF, px = CDS.pixelsExport(fl.format, 300), doc = new J({orientation: p.page.orientation, unit: 'mm', format: 'a4'});
      R.facesDe(fl).forEach(function (face, i) {
        if (i) doc.addPage('a4', p.page.orientation);
        var img = R.rendreCanvas(face, px.l, px.h, 0, imgs, D()).toDataURL('image/jpeg', 0.92);
        p.cases.forEach(function (c) {
          doc.addImage(img, 'JPEG', c.x, c.y, c.l, c.h, 'f' + i, 'FAST');
          doc.setDrawColor(150); doc.setLineWidth(0.15);
          [[c.x, c.y], [c.x + c.l, c.y], [c.x, c.y + c.h], [c.x + c.l, c.y + c.h]].forEach(function (k) {
            var sx = k[0] === c.x ? -1 : 1, sy = k[1] === c.y ? -1 : 1;
            doc.line(k[0] + sx * 1, k[1], k[0] + sx * 4, k[1]); doc.line(k[0], k[1] + sy * 1, k[0], k[1] + sy * 4);
          });
        });
        doc.setFontSize(7); doc.setTextColor(140);
        doc.text((i === 0 ? 'Recto' : 'Verso - imprimer en recto verso, retourner par le bord court') + ' - decouper le long des traits', 6, p.page.h - 2.5);
      });
      O.outils_telecharger(nomFichier(fl) + '-planche-a-decouper.pdf', doc.output('blob'));
    }).catch(function (e) { O.toast('PDF impossible : ' + e.message, 'bad'); });
  }
  function exporterImage(fl, type, i) {
    if (!O.horsCadre()) return;
    R.preparer(fl).then(function (imgs) {
      var F = CDS.FORMATS[fl.format], t = F.unite === 'px' ? {l: F.l, h: F.h} : {l: 1500, h: Math.round(1500 * F.h / F.l)};
      R.rendreCanvas(R.facesDe(fl)[i || 0], t.l, t.h, 0, imgs, D()).toBlob(function (bl) {
        O.outils_telecharger(nomFichier(fl) + (i ? '-verso' : '') + (type === 'png' ? '.png' : '.jpg'), bl);
      }, type === 'png' ? 'image/png' : 'image/jpeg', 0.92);
    });
  }
  O.outils_telecharger = function (nom, blob) { if (window.Socle) Socle.exports.telecharger(nom, blob); O.toast('Fichier prêt : ' + nom, 'ok'); };

  /* Photo d'exemple dessinée (jeu d'essai, sans photo réelle) */
  function photoExemple() {
    var c = document.createElement('canvas'); c.width = 1600; c.height = 2200; var x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 0, 2200); g.addColorStop(0, '#F4C9A0'); g.addColorStop(0.45, '#E9A27A'); g.addColorStop(0.62, '#9DB7A8'); g.addColorStop(1, '#3E6156'); x.fillStyle = g; x.fillRect(0, 0, 1600, 2200);
    x.fillStyle = 'rgba(255,240,210,0.9)'; x.beginPath(); x.arc(1050, 1150, 170, 0, 7); x.fill();
    [['#7E9C8E', 1250, 0.0008], ['#5E8073', 1420, 0.0011], ['#3F6155', 1600, 0.0014]].forEach(function (m, i) {
      x.fillStyle = m[0]; x.beginPath(); x.moveTo(0, 2200);
      for (var k = 0; k <= 1600; k += 20) x.lineTo(k, m[1] - 120 * Math.sin(k * m[2] * 6 + i) - 60 * Math.sin(k * 0.004 + i * 2));
      x.lineTo(1600, 2200); x.fill();
    });
    return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', 0.85); });
  }

  /* ================== Galerie, distribution, origine ================== */

  /* ================== Galerie, distribution, origine ================== */
  function vueFlyers() {
    if (window.EDITEUR && EDITEUR.actif('flyers')) return EDITEUR.vue();
    var o = O.onglets('flyers', [['galerie', 'Mes flyers'], ['distribution', 'Distribution'], ['efficacite', 'Ce qui marche']]);
    var s = O.sous('flyers', 'galerie');
    if (s === 'distribution') return o + vueDistribution();
    if (s === 'efficacite') return o + vueEfficacite();
    var l = D().flyers.slice().sort(function (a, b) { return (b.modifie || '').localeCompare(a.modifie || ''); });
    var h = o + '<div class="outils-liste"><span class="compte">' + l.length + ' flyer(s). Formats imprimés : PDF simple, PDF imprimeur (fond perdu 3 mm) ou planche A4 à découper.</span><span class="esp"></span><button class="btn prim" data-act="fly-nouveau">+ Nouveau flyer</button></div>';
    if (!l.length) return h + '<div class="carte vide"><div class="gros">🌅</div><p>Partez d’un modèle (stage, rentrée, plein air, séance découverte…), ajoutez une photo, puis modifiez tout ce que vous voulez.</p><button class="btn prim" data-act="fly-nouveau">Créer le premier flyer</button></div>';
    return h + '<div class="fly-galerie">' + l.map(function (f) {
      var dist = CDS.statsDistribution(D()).parFlyer[f.id] || 0;
      return '<div class="mini fly-carte" data-act="fly-fiche" data-id="' + f.id + '">' + (f.miniature ? '<img data-mini="' + f.id + '" src="' + f.miniature + '" alt="">' : '<div class="fly-sans">Aperçu en préparation</div>') + '<b>' + esc(f.titre) + '</b><small class="compte">' + esc(CDS.FORMATS[f.format].nom.split(' — ')[0]) + (f.verso ? ' · recto verso' : '') + ' · ' + CDS.dateFR(f.modifie) + (dist ? ' · ' + dist + ' distribués' : '') + '</small></div>';
    }).join('') + '</div>';
  }
  function ficheFlyer(id) {
    var f = CDS.parId(D().flyers, id); if (!f) return '';
    var F = CDS.FORMATS[f.format];
    return (f.miniature ? '<img src="' + f.miniature + '" alt="" style="width:100%;border-radius:8px;border:1px solid var(--ligne);margin-bottom:12px">' : '') +
      '<div class="btns" style="margin-bottom:14px"><button class="btn prim" data-act="fly-ouvrir" data-id="' + id + '">Modifier</button><button class="btn" data-act="fly-dupliquer" data-id="' + id + '">Dupliquer</button><button class="btn dang" data-act="fly-supprimer" data-id="' + id + '">Supprimer</button></div>' +
      '<div class="section-titre">Imprimer et partager</div><div class="grille">' + (F.imprime ? '<button class="btn" data-act="fly-pdf" data-id="' + id + '" data-m="simple">📄 PDF ' + esc(f.format) + (f.verso ? ' recto verso' : '') + '</button>' + (f.format !== 'A4' ? '<button class="btn" data-act="fly-pdf" data-id="' + id + '" data-m="planche">✂ Planche A4 à imprimer chez soi (' + (f.format === 'A5' ? '2' : '4') + ' par feuille)</button>' : '') + '<button class="btn" data-act="fly-pdf" data-id="' + id + '" data-m="imprimeur">🖨 PDF pour l’imprimeur (fond perdu 3 mm)</button>' : '') +
      '<button class="btn" data-act="fly-image" data-id="' + id + '" data-t="jpg">🖼 Image JPG (WhatsApp, Facebook)</button><button class="btn" data-act="fly-image" data-id="' + id + '" data-t="png">🖼 Image PNG</button></div>' +
      (window.PUBLIER ? '<button class="btn" data-act="pub-depuis-flyer" data-id="' + id + '" style="margin-top:8px">📣 Publier ce flyer (site, Facebook, Instagram)</button>' : '') +
      '<div class="section-titre">Distribution</div><button class="btn petit" data-act="fly-depot" data-f="' + id + '">+ Noter un dépôt de ce flyer</button>';
  }

  function vueDistribution() {
    var d = D(), st = CDS.statsDistribution(d), auj = O.auj();
    var l = d.depots.map(function (x) { var f = CDS.parId(d.flyers, x.flyerId); return Object.assign({}, x, {flyer: f ? f.titre : '—', typeL: CDS.TYPES_DEPOT[x.type]}); });
    return '<div class="outils-liste"><span class="compte">' + st.lieux + ' dépôt(s) · ' + st.total + ' flyers distribués</span><span class="esp"></span><button class="btn prim" data-act="fly-depot">+ Noter un dépôt</button></div>' +
      O.tableau('depots', [{k: 'date', titre: 'Date', html: function (x) { return CDS.dateFR(x.date); }}, {k: 'lieu', titre: 'Lieu'}, {k: 'village', titre: 'Village'}, {k: 'typeL', titre: 'Type'}, {k: 'flyer', titre: 'Flyer'}, {k: 'nombre', titre: 'Nombre', num: true},
        {k: 'repasser', titre: 'À repasser', html: function (x) { return !x.repasser ? '' : x.repasser <= auj ? O.tag('Le ' + CDS.dateFR(x.repasser), 'warn') : O.tag('Le ' + CDS.dateFR(x.repasser), 'neutre'); }}],
        l, {act: 'fly-depot', triDefaut: 'date', triDesc: true, vide: 'Aucun dépôt noté. Notez chaque endroit où vous laissez des flyers : le logiciel rappelle quand repasser.'}) +
      (st.total ? '<div class="carte" style="margin-top:16px"><h3>Flyers déposés par village</h3>' + O.barres(Object.keys(st.parVillage).map(function (k) { return {l: k, v: st.parVillage[k]}; })) + '</div>' : '');
  }
  function vueEfficacite() {
    var d = D(), o = CDS.origines(d), st = CDS.statsDistribution(d);
    var lignes = d.flyers.map(function (f) { var n = st.parFlyer[f.id] || 0, v = o.parFlyer[f.id] || 0; return {id: f.id, titre: f.titre, distribues: n, venus: v, taux: n ? Math.round(v / n * 1000) / 10 : null}; });
    return '<div class="grille g2"><div class="carte"><h3>Comment les adhérents nous ont connus</h3>' + (o.total ? O.barres(Object.keys(o.parOrigine).map(function (k) { return {l: CDS.ORIGINES[k] || k, v: o.parOrigine[k]}; })) : '<p class="compte">Renseignez « Comment nous a-t-il/elle connus ? » sur les fiches des adhérents.</p>') + '</div>' +
      '<div class="carte"><h3>Efficacité de chaque flyer</h3>' + O.tableau('effic', [{k: 'titre', titre: 'Flyer'}, {k: 'distribues', titre: 'Distribués', num: true}, {k: 'venus', titre: 'Personnes venues', num: true}, {k: 'taux', titre: 'Pour 100 flyers', num: true, html: function (x) { return x.taux == null ? '—' : String(x.taux).replace('.', ','); }}], lignes, {statique: true, vide: 'Aucun flyer.'}) + '</div></div>';
  }


  /* ================== Actions ================== */
  var ACT = {
    'fly-nouveau': function () {
      var d = D();
      O.ouvrirDetail('Nouveau flyer', '<div class="form">' + champ({k: 'modele', label: 'Modèle', type: 'select', options: options(CDS.MODELES_FLYER, 'stage')}) +
        champ({k: 'format', label: 'Format', type: 'select', options: Object.keys(CDS.FORMATS).map(function (k) { return '<option value="' + k + '"' + (k === 'A5' ? ' selected' : '') + '>' + esc(CDS.FORMATS[k].nom) + '</option>'; }).join('')}) +
        champ({k: 'stageId', label: 'Stage ou atelier (pour le modèle « Stage »)', type: 'select', options: '<option value="">—</option>' + d.stages.slice().sort(function (a, b) { return (b.debut || '').localeCompare(a.debut || ''); }).map(function (s) { return '<option value="' + s.id + '">' + esc(s.titre) + ' — ' + CDS.dateFR(s.debut) + '</option>'; }).join('')}) +
        '<p class="compte">Le stage remplit tout seul le titre, les dates, le lieu et le prix. Le verso (planning, tarifs, coordonnées) est ajouté pour les formats à imprimer.</p><button class="btn prim" data-act="fly-creer">Créer et modifier</button></div>');
    },
    'fly-creer': function (el) {
      var v = O.lireForm(O.zoneDe(el)); if (!v) return;
      var f = CDS.nouveauFlyer(D(), v.modele, {format: v.format, stageId: v.stageId});
      if (!CDS.FORMATS[f.format].imprime) f.verso = null;
      D().flyers.push(f); O.enregistrer(); O.fermerDetail();
      ouvrirEditeur(f);
    },
    'fly-fiche': function (el) { var f = CDS.parId(D().flyers, el.dataset.id); if (!f) return; O.ouvrirDetail(f.titre, ficheFlyer(f.id)); },
    'fly-ouvrir': function (el) { var f = CDS.parId(D().flyers, el.dataset.id); if (f) { O.fermerDetail(); ouvrirEditeur(f); } },
    'fly-dupliquer': function (el) { var f = CDS.parId(D().flyers, el.dataset.id); var c = JSON.parse(JSON.stringify(f)); c.id = CDS.id('f'); c.titre = f.titre + ' (copie)'; c.cree = c.modifie = O.auj(); D().flyers.push(c); O.enregistrer(); O.fermerDetail(); ouvrirEditeur(c); O.toast('Copie créée', 'ok'); },
    'fly-supprimer': function (el) {
      var id = el.dataset.id, f = CDS.parId(D().flyers, id);
      Socle.ui.confirmer('Supprimer le flyer « ' + f.titre + ' » ? Il va dans la corbeille (30 jours).', function () {
        O.modifier(function (d) { d.flyers = d.flyers.filter(function (x) { return x.id !== id; }); if (Socle.corbeille) Socle.corbeille.jeter('flyer', f, f.titre); }, 'Flyer supprimé');
        O.fermerDetail();
      });
    },
    'fly-pdf': function (el) { var f = CDS.parId(D().flyers, el.dataset.id); if (f) exporterPDF(f, el.dataset.m); },
    'fly-image': function (el) { var f = CDS.parId(D().flyers, el.dataset.id); if (f) { exporterImage(f, el.dataset.t, 0); if (f.verso) setTimeout(function () { exporterImage(f, el.dataset.t, 1); }, 800); } },
    /* Distribution */
    'fly-depot': function (el) {
      var d = D(), x = el && el.dataset.id ? CDS.parId(d.depots, el.dataset.id) : null;
      x = x || {date: O.auj(), nombre: 20, type: 'boulangerie', flyerId: el && el.dataset.f || (d.flyers[0] ? d.flyers[d.flyers.length - 1].id : '')};
      O.ouvrirDetail(x.id ? 'Dépôt de flyers' : 'Noter un dépôt', '<div class="form"><div class="ligne2">' + champ({k: 'lieu', label: 'Lieu', val: x.lieu, req: true, ph: 'Ex. : Boulangerie du village'}) + champ({k: 'village', label: 'Village', val: x.village, ph: 'Ex. : Noyers-sur-Jabron'}) + '</div>' +
        '<div class="ligne2">' + champ({k: 'type', label: 'Type de lieu', type: 'select', options: options(CDS.TYPES_DEPOT, x.type)}) + champ({k: 'flyerId', label: 'Flyer', type: 'select', options: '<option value="">—</option>' + d.flyers.map(function (f) { return '<option value="' + f.id + '"' + (f.id === x.flyerId ? ' selected' : '') + '>' + esc(f.titre) + '</option>'; }).join('')}) + '</div>' +
        '<div class="ligne3">' + champ({k: 'nombre', label: 'Nombre', type: 'nombre', val: x.nombre, max: 100000}) + champ({k: 'date', label: 'Déposé le', type: 'date', val: x.date}) + champ({k: 'repasser', label: 'Repasser le', type: 'date', val: x.repasser || CDS.ajouterJours(O.auj(), 21)}) + '</div>' +
        champ({k: 'note', label: 'Note', val: x.note, ph: 'Ex. : demander à Mme X, présentoir à côté de la caisse'}) +
        '<div class="btns"><button class="btn prim" data-act="fly-enr-depot" data-id="' + (x.id || '') + '">Enregistrer</button>' + (x.id ? '<button class="btn" data-act="fly-repasse" data-id="' + x.id + '">Repassé aujourd’hui</button><button class="btn dang" data-act="fly-suppr-depot" data-id="' + x.id + '">Supprimer</button>' : '') + '</div></div>');
    },
    'fly-enr-depot': function (el) {
      var v = O.lireForm(O.zoneDe(el)); if (!v) return; if (v.nombre == null) v.nombre = 0;
      if (v.nombre !== Math.floor(v.nombre)) return O.toast('Un nombre entier de flyers', 'warn');
      var id = el.dataset.id;
      if (O.modifier(function (d) { if (id) Object.assign(CDS.parId(d.depots, id), v); else CDS.ajouterDepot(d, v); }, 'Dépôt enregistré')) O.fermerDetail();
    },
    'fly-repasse': function (el) { var id = el.dataset.id; O.modifier(function (d) { var x = CDS.parId(d.depots, id); x.date = O.auj(); x.repasser = CDS.ajouterJours(O.auj(), 21); }, 'Noté : prochain passage dans 3 semaines'); O.fermerDetail(); },
    'fly-suppr-depot': function (el) { var id = el.dataset.id; O.modifier(function (d) { d.depots = d.depots.filter(function (x) { return x.id !== id; }); }, 'Dépôt supprimé'); O.fermerDetail(); }
  };
  function ouvrirEditeur(f) { EDITEUR.ouvrir(f, {retour: 'flyers', exporter: function (o) { O.ouvrirDetail(o.titre, ficheFlyer(o.id)); }}); }

  /* Miniatures manquantes (flyers créés par l'exemple ou importés) : une à la fois */
  var miniEnCours = false;
  function miniaturesManquantes() {
    if (miniEnCours) return;
    var f = D().flyers.filter(function (x) { return !x.miniature; })[0]; if (!f) return;
    miniEnCours = true;
    R.preparer(f).then(function (imgs) {
      var F = CDS.FORMATS[f.format];
      f.miniature = R.rendreCanvas(R.facesDe(f)[0], 240, Math.round(240 * F.h / F.l), 0, imgs, D()).toDataURL('image/jpeg', 0.72);
      O.enregistrer(); miniEnCours = false;
      if (U.etat.vue === 'flyers' && !EDITEUR.actif('flyers')) U.rendre();
    }).catch(function () { miniEnCours = false; });
  }
  U.ajouterVue('flyers', 'Flyers', vueFlyers, function () { if (EDITEUR.actif('flyers')) EDITEUR.apres(); else miniaturesManquantes(); });
  U.ajouterActions(ACT);
  window.FLY = {photoExemple: photoExemple, ouvrirEditeur: ouvrirEditeur, exporterPDF: exporterPDF, exporterImage: exporterImage, ficheFlyer: ficheFlyer};
})();
