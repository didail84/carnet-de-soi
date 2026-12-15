/*
 * Un chemin vers Soi — écrans de la version 1.4
 * ------------------------------------------------------------------
 * Réservations et liste d'attente (fiche séance), relevé et fiche d'entrée (fiche adhérent), rappels (Communication),
 * import HelloAsso et relevé bancaire (Cartes et paiements), Créer une séance et défis (Bibliothèque),
 * mode « en cours », satisfaction (Statistiques), diaporama d'assemblée générale, réglage des annulations.
 */
(function () {
  'use strict';
  var U = window.CarnetUI; if (!U) return;
  var O = U.outils, esc = O.esc, champ = O.champ, options = O.options, tag = O.tag;
  var D = function () { return U.donnees(); };
  var adh = function (id) { return CDS.parId(D().adherents, id); };
  function ouvrirLien(u) { if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(u); else if (/^mailto:/.test(u)) window.location.href = u; else window.open(u, '_blank', 'noopener'); }
  function nomSur(t) { return String(t || 'document').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9 _-]+/g, ' ').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 60) || 'document'; }
  function telecharger(nom, blob) { if (!O.horsCadre()) return; Socle.exports.telecharger(nom, blob); O.toast('Fichier prêt : ' + nom, 'ok'); }
  var TXT = [36, 48, 45];
  /* 1.5 : couleur, police et sons suivent les réglages */
  function acc() { return window.CarnetV15 && CarnetV15.couleurPDF ? CarnetV15.couleurPDF() : [74, 124, 111]; }
  function pol() { try { return CDS.reglages(D()).documents.police || 'helvetica'; } catch (e) { return 'helvetica'; } }
  function rgl() { try { return CDS.reglages(D()).enCours; } catch (e) { return {gong: 'bol', volume: 0.7, vitesse: 0.82, voix: '', inspire: 5, expire: 5, coherenceMin: 5}; } }

  /* ================== 1-2. Réservations, liste d'attente, désistements ================== */
  function sectionSeance(s) {
    if (s.annulee) return '';
    s.reserves = s.reserves || []; s.attente = s.attente || []; s.desistements = s.desistements || [];
    var c = CDS.parId(D().cours, s.coursId) || {}, cap = +c.capacite || 0, r = D().asso.annulation || {};
    var libres = D().adherents.filter(function (a) { return a.statut !== 'ancien' && s.reserves.indexOf(a.id) < 0 && s.attente.indexOf(a.id) < 0; }).sort(function (x, y) { return CDS.nomComplet(x).localeCompare(CDS.nomComplet(y), 'fr'); });
    var h = '<div class="section-titre">Réservations · ' + s.reserves.length + (cap ? ' / ' + cap : '') + (s.attente.length ? ' · ' + s.attente.length + ' en attente' : '') + '</div>';
    h += s.reserves.length ? '<ul class="liste-simple">' + s.reserves.map(function (id) { return '<li><span>' + esc(CDS.nomComplet(adh(id))) + (s.promus && s.promus.indexOf(id) >= 0 ? ' ' + tag('Venu(e) de la liste d’attente', 'info') : '') + '</span><button class="btn petit" data-act="v14-desister" data-s="' + s.id + '" data-id="' + id + '">Se désiste</button></li>'; }).join('') + '</ul>' : '<p class="compte">Aucune réservation (facultatif : on peut seulement pointer les présences).</p>';
    if (s.attente.length) h += '<div class="compte" style="margin:6px 0 2px">Liste d’attente</div><ol class="liste-simple">' + s.attente.map(function (id, i) { return '<li><span>' + (i + 1) + '. ' + esc(CDS.nomComplet(adh(id))) + '</span><button class="btn petit" data-act="v14-desister" data-s="' + s.id + '" data-id="' + id + '">Retirer</button></li>'; }).join('') + '</ol>';
    h += '<div class="form" style="margin-top:6px"><div class="ligne2">' + champ({k: 'resa', label: 'Réserver pour', type: 'select', options: '<option value="">—</option>' + libres.map(function (a) { return '<option value="' + a.id + '">' + esc(CDS.nomComplet(a)) + '</option>'; }).join('')}) +
      '<div class="champ" style="align-self:end"><button class="btn petit" data-act="v14-reserver" data-s="' + s.id + '">' + (cap && CDS.placesPrises(D(), s) >= cap ? 'Mettre en liste d’attente' : 'Réserver') + '</button></div></div></div>';
    var tard = s.desistements.filter(function (x) { return x.tardif; });
    if (tard.length) h += '<div class="compte" style="margin-top:6px">Désistements tardifs (moins de ' + (r.delaiHeures || 24) + ' h avant)</div><ul class="liste-simple">' + tard.map(function (x) { return '<li><span>' + esc(CDS.nomComplet(adh(x.adherentId))) + '</span><span>' + (x.decompte ? tag('Séance décomptée', 'warn') + ' <button class="btn petit" data-act="v14-pardonner" data-s="' + s.id + '" data-id="' + x.adherentId + '">Ne pas décompter</button>' : tag('Non décomptée', 'neutre')) + '</span></li>'; }).join('') + '</ul>';
    h += '<div class="btns" style="margin-top:8px"><button class="btn petit" data-act="v14-mode-cours-libre">▶ Mode « en cours » (minuteur, gong)</button></div>';
    return h;
  }

  /* ================== 6. Relevé, 5. fiche d'entrée ================== */
  function sectionAdherent(a) {
    return '<div class="btns" style="margin:-6px 0 14px"><button class="btn petit" data-act="v14-releve" data-id="' + a.id + '">Relevé personnel (PDF)</button><button class="btn petit" data-act="v14-entree" data-id="' + a.id + '">Fiche d’entrée à signer (PDF)</button>' +
      (a.ficheEntree ? tag('Fiche d’entrée reçue le ' + CDS.dateFR(a.ficheEntree), 'ok') : '<button class="btn petit" data-act="v14-entree-recue" data-id="' + a.id + '">Fiche d’entrée reçue signée</button>') + '</div>';
  }
  function relevePDF(id) {
    var r = CDS.releve(D(), id, U.etat.saison); if (!r) return;
    var a = r.adherent, eur = CDS.euros;
    var blocs = [{texte: CDS.nomComplet(a) + ' — saison ' + r.saison}, {texte: 'Adhésion : ' + (r.adhesion ? 'réglée le ' + CDS.dateFR(r.adhesion.date) + ' (' + eur(r.adhesion.montant) + ')' : 'non réglée')},
      {texte: 'Séances : ' + r.solde.achetees + ' achetées, ' + r.solde.consommees + ' utilisées, ' + r.solde.solde + ' restantes' + (r.tardifs.length ? ' (dont ' + r.tardifs.length + ' désistement(s) tardif(s) décompté(s))' : '') + '.'},
      {titre: 'Présences (' + r.presences.length + ')'},
      r.presences.length ? {tableau: {lignes: r.presences.map(function (p) { return {date: CDS.dateFR(p.date), cours: p.cours + (p.essai ? ' (essai)' : '')}; }), colonnes: [{cle: 'date', titre: 'Date'}, {cle: 'cours', titre: 'Cours'}]}} : {texte: 'Aucune présence cette saison.'},
      {titre: 'Paiements (' + eur(r.totalPaye) + ')'},
      r.paiements.length ? {tableau: {lignes: r.paiements.map(function (p) { return {date: CDS.dateFR(p.date), objet: CDS.OBJETS[p.objet] || p.objet, mode: CDS.MODES[p.mode] || p.mode, montant: eur(p.montant)}; }), colonnes: [{cle: 'date', titre: 'Date'}, {cle: 'objet', titre: 'Objet'}, {cle: 'mode', titre: 'Mode'}, {cle: 'montant', titre: 'Montant'}]}} : {texte: 'Aucun paiement cette saison.'},
      {texte: 'Relevé établi le ' + CDS.dateFR(O.auj()) + ' par ' + (D().asso.responsable || D().asso.nom) + '.'}];
    if (!O.horsCadre()) return;
    Socle.exports.exporterPDF('releve-' + nomSur(CDS.nomComplet(a)) + '-' + r.saison, 'Relevé personnel', blocs);
  }

  /* ================== 3. Rappels ================== */
  function vueRappels() {
    var l = CDS.rappels(D(), O.auj()), T = CDS.TYPES_RAPPELS;
    var h = '<div class="outils-liste"><span class="compte">' + l.length + ' rappel(s) à envoyer aujourd’hui. Chaque message est prêt : envoyez-le par e-mail, copiez-le pour un SMS, puis cochez « Fait ».</span><span class="esp"></span>' + (l.length ? '<button class="btn" data-act="v14-rappels-tous">Tout marquer fait</button>' : '') + '</div>';
    if (!l.length) return h + '<div class="carte vide"><div class="gros">✉️</div><p>Rien à envoyer pour l’instant. Les rappels apparaissent ici tout seuls : stage du lendemain, carte presque terminée, adhésion à renouveler, relance après une séance d’essai, place libérée.</p></div>';
    return h + Object.keys(T).filter(function (t) { return l.some(function (x) { return x.type === t; }); }).map(function (t) {
      return '<div class="section-titre">' + esc(T[t]) + '</div><ul class="liste-simple rappels">' + l.filter(function (x) { return x.type === t; }).map(function (x) {
        return '<li><span><b>' + esc(x.nom) + '</b><br><small class="compte">' + esc(x.mail || x.tel || 'aucun contact') + '</small></span><span class="btns">' +
          (x.mail ? '<button class="btn petit" data-act="v14-rappel-mail" data-cle="' + esc(x.cle) + '">E-mail</button>' : '') + (CDS.numeroWhatsApp && CDS.numeroWhatsApp(x.tel) ? '<button class="btn petit btn-wa" data-act="v14-rappel-wa" data-cle="' + esc(x.cle) + '">WhatsApp</button>' : '') + '<button class="btn petit" data-act="v14-rappel-copier" data-cle="' + esc(x.cle) + '">Copier</button><button class="btn petit prim" data-act="v14-rappel-fait" data-cle="' + esc(x.cle) + '">Fait</button></span></li>';
      }).join('') + '</ul>';
    }).join('');
  }
  function rappel(cle) { return CDS.rappels(D(), O.auj()).filter(function (x) { return x.cle === cle; })[0]; }

  /* ================== 4. Import HelloAsso, 11. relevé bancaire ================== */
  var IMP = {csv: null, carte: {}, nom: ''}, BQ = {csv: null, carte: {}, nom: ''};
  var CHAMPS_HA = {nom: 'Nom', prenom: 'Prénom', email: 'E-mail', tel: 'Téléphone', montant: 'Montant', date: 'Date', tarif: 'Tarif / formule', ref: 'Référence', statut: 'Statut'};
  function selectColonne(prefixe, k, entetes, val) { return '<select data-' + prefixe + '="' + k + '"><option value="">—</option>' + entetes.map(function (e, i) { return '<option value="' + i + '"' + (+val === i && val !== '' && val !== undefined ? ' selected' : '') + '>' + esc(e || ('Colonne ' + (i + 1))) + '</option>'; }).join('') + '</select>'; }
  function vueImport() {
    var h = '<div class="carte"><h3>Récupérer les inscriptions et paiements HelloAsso</h3><p class="compte">HelloAsso est gratuit pour les associations : créez un formulaire d’adhésion ou une billetterie pour un stage, mettez le lien sur le site et les flyers. Ensuite, dans HelloAsso, exportez la liste des participants (HelloAsso propose un fichier « CSV » : c’est un tableau simple) et ouvrez-la ici : les personnes et les paiements arrivent tout seuls, sans doublon.</p>' +
      '<label class="btn prim">Choisir le fichier venu de HelloAsso<input type="file" accept=".csv,text/csv,.txt" data-v14-fichier="ha" hidden></label></div>';
    if (!IMP.csv) return h;
    var e = IMP.csv.entetes;
    h += '<div class="carte" style="margin-top:14px"><h3>' + esc(IMP.nom) + ' — ' + IMP.csv.lignes.length + ' ligne(s)</h3><p class="compte">Vérifiez quelle colonne correspond à quoi (le logiciel a deviné).</p><div class="grille g3">' +
      Object.keys(CHAMPS_HA).map(function (k) { return '<div class="champ"><label>' + CHAMPS_HA[k] + '</label>' + selectColonne('v14-ha', k, e, IMP.carte[k]) + '</div>'; }).join('') + '</div>' +
      '<div class="form" style="margin-top:10px"><div class="ligne2">' + champ({k: 'objet', label: 'Ces paiements sont', type: 'select', options: options({adhesion: 'Des adhésions', stage: 'Des inscriptions à un stage', carte: 'Des cartes de séances', don: 'Des dons', autre: 'Autre'}, IMP.objet || 'adhesion')}) +
      champ({k: 'stageId', label: 'Stage (si inscriptions)', type: 'select', options: '<option value="">—</option>' + D().stages.map(function (s) { return '<option value="' + s.id + '">' + esc(s.titre) + '</option>'; }).join('')}) + '</div>' +
      '<div class="tableau-rapide"><table class="tab"><tr>' + ['nom', 'prenom', 'email', 'montant', 'date'].map(function (k) { return '<th>' + CHAMPS_HA[k] + '</th>'; }).join('') + '</tr>' + IMP.csv.lignes.slice(0, 5).map(function (l) { return '<tr>' + ['nom', 'prenom', 'email', 'montant', 'date'].map(function (k) { return '<td>' + esc(IMP.carte[k] === undefined || IMP.carte[k] === '' ? '' : l[+IMP.carte[k]] || '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>' +
      '<div class="btns" style="margin-top:10px"><button class="btn prim" data-act="v14-ha-importer">Ajouter ces inscriptions</button><button class="btn" data-act="v14-ha-annuler">Annuler</button></div></div></div>';
    return h;
  }
  var CHAMPS_BQ = {date: 'Date', libelle: 'Libellé', montant: 'Montant (+/−)', credit: 'Crédit', debit: 'Débit'};
  function vueBanque() {
    var h = '<div class="carte"><h3>Pointer le relevé bancaire</h3><p class="compte">Sur le site de la banque, téléchargez le relevé du compte de l’association en fichier « CSV » (souvent appelé « tableur » ou « Excel » sur le site de la banque), puis ouvrez-le ici. Le logiciel retrouve les remises de chèques et les virements correspondants ; vous confirmez d’un clic.</p>' +
      '<label class="btn prim">Choisir le fichier du relevé<input type="file" accept=".csv,text/csv,.txt" data-v14-fichier="bq" hidden></label>' + ((D().pointages || []).length ? ' <span class="compte">' + D().pointages.length + ' opération(s) déjà pointée(s).</span>' : '') + '</div>';
    if (!BQ.csv) return h;
    var e = BQ.csv.entetes;
    h += '<div class="carte" style="margin-top:14px"><h3>' + esc(BQ.nom) + '</h3><div class="grille g3">' + Object.keys(CHAMPS_BQ).map(function (k) { return '<div class="champ"><label>' + CHAMPS_BQ[k] + '</label>' + selectColonne('v14-bq', k, e, BQ.carte[k]) + '</div>'; }).join('') + '</div><p class="compte">Indiquez soit « Montant », soit « Crédit » et « Débit ».</p></div>';
    var ops = CDS.operationsBanque(BQ.csv, BQ.carte), res = CDS.rapprocher(D(), ops);
    var n = {pointe: 0, propose: 0, inconnu: 0}; res.forEach(function (r) { n[r.etat]++; });
    h += '<div class="carte" style="margin-top:14px"><h3>' + res.length + ' crédit(s) : ' + n.pointe + ' pointé(s), ' + n.propose + ' à confirmer, ' + n.inconnu + ' sans correspondance</h3><ul class="liste-simple">' + res.map(function (r, i) {
      return '<li><span><b>' + CDS.euros(r.op.montant) + '</b> · ' + CDS.dateFR(r.op.date) + '<br><small class="compte">' + esc(r.op.libelle) + '</small></span><span>' +
        (r.etat === 'pointe' ? tag('Pointé', 'ok') : r.etat === 'propose' ? '<select data-v14-prop="' + i + '">' + r.propositions.map(function (p) { return '<option value="' + esc(p.cible) + '">' + esc(p.libelle) + '</option>'; }).join('') + '</select> <button class="btn petit prim" data-act="v14-pointer" data-i="' + i + '">Pointer</button>' : tag('À vérifier', 'warn')) + '</span></li>';
    }).join('') + '</ul></div>';
    BQ.res = res;
    return h;
  }

  /* ================== 7. Créer une séance, 8. mode en cours ================== */
  var SEQ = {param: {duree: 60, niveau: 't', zone: 'tous', sans: [], exclure: [], graine: 1}, res: null, titre: ''};
  function composer() { SEQ.res = SEQUENCES.generer(SEQ.param); }
  function vueCreer() {
    var S = SEQUENCES, p = SEQ.param;
    var h = '<div class="grille g2"><div class="carte"><h3>Composer une séance</h3><div class="form" id="form-seq"><div class="ligne3">' + champ({k: 'duree', label: 'Durée', type: 'minutes', val: p.duree, max: 120}) + champ({k: 'niveau', label: 'Niveau', type: 'select', options: options(S.niveaux, p.niveau)}) + champ({k: 'zone', label: 'Thème', type: 'select', options: options(S.zones, p.zone)}) + '</div>' +
      '<div class="btns">' + Object.keys(S.precautions).map(function (k) { return '<label class="coche"><input type="checkbox" data-v14-sans="' + k + '"' + (p.sans.indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(S.precautions[k]) + '</label>'; }).join('') + '</div>' +
      (p.exclure.length ? '<p class="compte">Postures écartées : ' + p.exclure.map(function (k) { var x = S.postures.filter(function (y) { return y.cle === k; })[0]; return '<button class="btn petit" data-act="v14-reinclure" data-k="' + k + '" title="Remettre">' + esc(x ? x.nom : k) + ' ✕</button>'; }).join(' ') + '</p>' : '') +
      '<div class="btns"><button class="btn prim" data-act="v14-composer">Composer</button>' + (SEQ.res ? '<button class="btn" data-act="v14-autre">Autre proposition</button>' : '') + '</div></div><p class="compte">La séance suit un fil classique : arrivée et souffle, échauffement, postures debout, équilibre, sol, étirements, relaxation. Tout se modifie ensuite.</p></div>';
    h += '<div class="carte"><h3>Mes séances composées</h3>' + ((D().seancesCreees || []).length ? '<ul class="liste-simple">' + D().seancesCreees.slice().reverse().map(function (x) { return '<li><span><b>' + esc(x.titre) + '</b><br><small class="compte">' + x.duree + ' min · ' + esc(S.zones[x.zone] || '') + ' · ' + CDS.dateFR(x.date) + '</small></span><span class="btns"><button class="btn petit" data-act="v14-seq-ouvrir" data-id="' + x.id + '">Ouvrir</button><button class="btn petit" data-act="v14-seq-cours" data-id="' + x.id + '">▶</button><button class="btn petit dang" data-act="v14-seq-suppr" data-id="' + x.id + '">✕</button></span></li>'; }).join('') + '</ul>' : '<p class="compte">Aucune pour l’instant.</p>') + '</div></div>';
    if (!SEQ.res) return h;
    var r = SEQ.res, total = r.etapes.reduce(function (m, e) { return m + e.minutes; }, 0), ph = '';
    h += '<div class="carte" style="margin-top:14px"><div class="outils-liste"><input id="seq-titre" value="' + esc(SEQ.titre || ('Séance ' + S.zones[r.zone].toLowerCase() + ' — ' + total + ' min')) + '" style="flex:1;min-width:220px" aria-label="Titre"><span class="compte">' + total + ' min</span><span class="esp"></span>' +
      '<button class="btn" data-act="v14-seq-pdf">📄 Fiche illustrée</button><button class="btn" data-act="v14-seq-cours">▶ Mode en cours</button><button class="btn" data-act="v14-seq-type">Ranger en séance type</button><button class="btn prim" data-act="v14-seq-enr">Enregistrer</button></div><div class="seq">';
    r.etapes.forEach(function (e, i) {
      if (e.phaseNom !== ph) { ph = e.phaseNom; h += '<div class="section-titre">' + esc(ph) + '</div>'; }
      h += '<div class="seq-etape">' + (window.PICTOS ? PICTOS.svg(e.picto, 52) : '') + '<div><b>' + esc(e.nom) + '</b><br><small class="compte">' + esc(e.consigne) + '</small></div>' +
        '<input type="number" min="1" max="30" value="' + e.minutes + '" data-v14-min="' + i + '" aria-label="Minutes" style="width:56px"> min<span class="btns"><button class="btn petit" data-act="v14-etape" data-i="' + i + '" data-o="haut" title="Monter">↑</button><button class="btn petit" data-act="v14-etape" data-i="' + i + '" data-o="bas" title="Descendre">↓</button><button class="btn petit" data-act="v14-etape" data-i="' + i + '" data-o="autre" title="Autre posture">⟳</button><button class="btn petit" data-act="v14-etape" data-i="' + i + '" data-o="ecarter" title="Ne plus proposer">✕</button></span></div>';
    });
    return h + '</div></div>';
  }
  function seqPDF(r, titre) {
    if (!O.horsCadre() || !window.jspdf) return;
    var doc = new window.jspdf.jsPDF({unit: 'mm', format: 'a4'}), y = 30, ph = '';
    function tete() { doc.setFillColor.apply(doc, acc()); doc.rect(0, 0, 210, 14, 'F'); doc.setTextColor(255); doc.setFontSize(9); doc.text(D().asso.nom || '', 15, 9); doc.text('Séance', 195, 9, {align: 'right'}); }
    if (window.CarnetV132 && CDS.coordonneesImprimes(D()).actif) y = CarnetV132.entetePDF(doc, {x: 15, y: 8, largeur: 180, compact: true, date: 'Séance'}) + 6; else tete();
    doc.setTextColor.apply(doc, TXT); doc.setFont('times', 'bold'); doc.setFontSize(20); doc.text(doc.splitTextToSize(titre, 175), 18, y); y += 9;
    doc.setFont(pol(), 'normal'); doc.setFontSize(9.5); doc.setTextColor(110); doc.text(r.etapes.reduce(function (m, e) { return m + e.minutes; }, 0) + ' minutes · ' + SEQUENCES.niveaux[r.niveau] + ' · ' + SEQUENCES.zones[r.zone], 18, y); y += 8;
    r.etapes.forEach(function (e) {
      var lignes = doc.splitTextToSize(e.consigne, 128), haut = Math.max(18, lignes.length * 4.6 + 9);
      if (y + haut + (e.phaseNom !== ph ? 8 : 0) > 280) { doc.addPage(); tete(); y = 24; }
      if (e.phaseNom !== ph) { ph = e.phaseNom; doc.setFont(pol(), 'bold'); doc.setFontSize(11.5); doc.setTextColor.apply(doc, acc()); doc.text(ph, 18, y + 4); y += 8; }
      if (window.PICTOS) PICTOS.pdf(doc, e.picto, 18, y, 16, acc());
      doc.setFont(pol(), 'bold'); doc.setFontSize(11); doc.setTextColor.apply(doc, TXT); doc.text(e.nom, 40, y + 5);
      doc.setFont(pol(), 'normal'); doc.setFontSize(10); doc.setTextColor(90); doc.text(e.minutes + ' min', 192, y + 5, {align: 'right'});
      doc.setTextColor.apply(doc, TXT); lignes.forEach(function (l, k) { doc.text(l, 40, y + 10.5 + k * 4.6); });
      y += haut;
    });
    doc.setFontSize(8.5); doc.setTextColor(120); doc.text(doc.splitTextToSize(window.CDS_PRECAUTION || '', 175), 18, Math.min(y + 6, 286));
    if (window.CarnetV15 && CarnetV15.piedPDF) CarnetV15.piedPDF(doc);
    telecharger('seance-' + nomSur(titre) + '.pdf', doc.output('blob'));
  }
  /* Mode « en cours » : plein écran, minuteur par étape, gong, cohérence cardiaque, relaxation lue */
  var MC = null;
  function gong() {
    try {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return; var ctx = MC && MC.audio || new A(); if (MC) MC.audio = ctx;
      var r = rgl(), vol = Math.max(0, Math.min(1, +r.volume)), sons = {
        bol: [[220, 0, 4, 0.35], [330, 0, 4, 0.18], [528, 0, 3.5, 0.12]],
        cloche: [[660, 0, 2.2, 0.3], [1320, 0, 1.4, 0.12], [1980, 0, 0.9, 0.06]],
        carillon: [[784, 0, 1.6, 0.22], [659, 0.45, 1.6, 0.22], [523, 0.9, 2.4, 0.24]]
      }[r.gong];
      if (!sons || !vol) return;
      sons.forEach(function (s) {
        var o = ctx.createOscillator(), g = ctx.createGain(), t0 = ctx.currentTime + s[1]; o.type = 'sine'; o.frequency.value = s[0];
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, s[3] * vol), t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + s[2]);
        o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + s[2] + 0.1);
      });
    } catch (e) { /* pas de son */ }
  }
  function ouvrirModeCours(etapes, titre) {
    fermerModeCours();
    MC = {etapes: etapes && etapes.length ? etapes : [{nom: 'Pratique libre', minutes: 60, picto: 'tailleur', consigne: ''}], i: 0, reste: 0, pause: true, titre: titre || 'Séance', audio: null, outil: ''};
    MC.reste = MC.etapes[0].minutes * 60;
    var el = document.createElement('div'); el.id = 'mode-cours'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Mode en cours'); document.body.appendChild(el);
    MC.minuteur = setInterval(function () { if (!MC || MC.pause || MC.outil) return; MC.reste--; if (MC.reste <= 0) { gong(); if (MC.i < MC.etapes.length - 1) { MC.i++; MC.reste = MC.etapes[MC.i].minutes * 60; } else { MC.pause = true; MC.reste = 0; } } dessinerModeCours(); }, 1000);
    document.addEventListener('keydown', toucheModeCours, true);
    dessinerModeCours();
    if (el.requestFullscreen) el.requestFullscreen().catch(function () { /* fenêtre */ });
  }
  function toucheModeCours(e) {
    if (!MC) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fermerModeCours(); }
    else if (e.key === ' ') { e.preventDefault(); MC.pause = !MC.pause; dessinerModeCours(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); etapeModeCours(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); etapeModeCours(-1); }
  }
  function etapeModeCours(s) { if (!MC) return; MC.i = Math.max(0, Math.min(MC.etapes.length - 1, MC.i + s)); MC.reste = MC.etapes[MC.i].minutes * 60; gong(); dessinerModeCours(); }
  function fermerModeCours() {
    if (!MC) return; clearInterval(MC.minuteur); clearInterval(MC.anim); if (window.speechSynthesis) speechSynthesis.cancel();
    document.removeEventListener('keydown', toucheModeCours, true);
    var el = document.getElementById('mode-cours'); if (el) el.remove(); if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); MC = null;
  }
  function mmss(s) { s = Math.max(0, s); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function dessinerModeCours() {
    var el = document.getElementById('mode-cours'); if (!el || !MC) return;
    if (MC.outil === 'coherence') return;
    var e = MC.etapes[MC.i], suiv = MC.etapes[MC.i + 1];
    el.innerHTML = '<div class="mc-haut"><span>' + esc(MC.titre) + ' · étape ' + (MC.i + 1) + ' / ' + MC.etapes.length + '</span><button class="mc-btn" data-mc="fermer">✕ Fermer (Échap)</button></div>' +
      '<div class="mc-centre">' + (window.PICTOS ? PICTOS.svg(e.picto || 'tailleur', 220, '#E4EFEB') : '') + '<h1>' + esc(e.nom) + '</h1><p>' + esc(e.consigne || '') + '</p><div class="mc-temps">' + mmss(MC.reste) + '</div>' +
      (suiv ? '<p class="mc-suite">Ensuite : ' + esc(suiv.nom) + '</p>' : '') + '</div>' +
      '<div class="mc-bas"><button class="mc-btn" data-mc="prec">◀</button><button class="mc-btn grand" data-mc="pause">' + (MC.pause ? '▶ Démarrer' : '⏸ Pause') + '</button><button class="mc-btn" data-mc="suiv">▶▶</button><button class="mc-btn" data-mc="gong">🔔 Gong</button><button class="mc-btn" data-mc="coherence">Cohérence cardiaque</button><button class="mc-btn" data-mc="lire">🗣 Relaxation lue</button></div>';
    el.onclick = function (ev) {
      var b = ev.target.closest('[data-mc]'); if (!b) return; var a = b.dataset.mc;
      if (a === 'fermer') fermerModeCours(); else if (a === 'pause') { MC.pause = !MC.pause; dessinerModeCours(); } else if (a === 'suiv') etapeModeCours(1); else if (a === 'prec') etapeModeCours(-1);
      else if (a === 'gong') gong(); else if (a === 'coherence') coherence(); else if (a === 'lire') choisirLecture();
    };
  }
  function coherence() {
    var el = document.getElementById('mode-cours'); MC.outil = 'coherence'; var rc = rgl(), INS = (+rc.inspire || 5) * 1000, EXP = (+rc.expire || 5) * 1000, t0 = Date.now(), duree = (+rc.coherenceMin || 5) * 60 * 1000;
    el.innerHTML = '<div class="mc-haut"><span>Cohérence cardiaque · ' + (duree / 60000) + ' minutes · ' + (INS / 1000) + ' s / ' + (EXP / 1000) + ' s</span><button class="mc-btn" data-mc2="retour">Retour à la séance</button></div><div class="mc-centre"><div class="mc-bulle" id="mc-bulle"></div><h1 id="mc-souffle">Inspirez</h1><div class="mc-temps" id="mc-reste">' + mmss(duree / 1000) + '</div></div>';
    el.onclick = function (ev) { if (ev.target.closest('[data-mc2]')) { clearInterval(MC.anim); MC.outil = ''; dessinerModeCours(); } };
    clearInterval(MC.anim);
    MC.anim = setInterval(function () {
      var t = Date.now() - t0, ph = t % (INS + EXP), insp = ph < INS, k = insp ? ph / INS : 1 - (ph - INS) / EXP;
      var b = document.getElementById('mc-bulle'); if (!b) return;
      b.style.transform = 'scale(' + (0.45 + 0.55 * (0.5 - 0.5 * Math.cos(Math.PI * k))) + ')';
      document.getElementById('mc-souffle').textContent = insp ? 'Inspirez' : 'Expirez';
      document.getElementById('mc-reste').textContent = mmss(Math.ceil((duree - t) / 1000));
      if (t >= duree) { clearInterval(MC.anim); gong(); document.getElementById('mc-souffle').textContent = 'Terminé'; }
    }, 50);
  }
  function choisirLecture() {
    if (!window.speechSynthesis) return O.toast('La lecture à voix haute n’est pas disponible sur cet ordinateur', 'warn');
    var F = (window.CarnetBiblio ? CarnetBiblio.fiches() : window.CDS_FICHES || []).filter(function (f) { return f.cat === 'relaxation'; });
    var el = document.getElementById('mode-cours'); MC.outil = 'lecture';
    el.innerHTML = '<div class="mc-haut"><span>Relaxation lue à voix haute</span><button class="mc-btn" data-mc3="retour">Retour à la séance</button></div><div class="mc-centre"><h1>Quelle relaxation ?</h1><div class="mc-liste">' + F.map(function (f) { return '<button class="mc-btn" data-mc3="' + esc(f.id) + '">' + esc(f.titre) + '</button>'; }).join('') + '</div><p>La voix de l’ordinateur lit lentement le texte de la fiche, avec des silences entre les étapes.</p><button class="mc-btn" data-mc3="stop">⏹ Arrêter la lecture</button></div>';
    el.onclick = function (ev) {
      var b = ev.target.closest('[data-mc3]'); if (!b) return; var k = b.dataset.mc3;
      if (k === 'retour') { speechSynthesis.cancel(); MC.outil = ''; dessinerModeCours(); return; }
      if (k === 'stop') { speechSynthesis.cancel(); return; }
      var f = F.filter(function (x) { return x.id === k; })[0]; if (f) lire(f);
    };
  }
  function lire(f) {
    speechSynthesis.cancel();
    var morceaux = [f.intro].concat((f.sections || []).filter(function (s) { return s.o; }).reduce(function (m, s) { return m.concat(s.l); }, []));
    var rv = rgl(), toutes = speechSynthesis.getVoices(), voix = toutes.filter(function (v) { return rv.voix && v.name === rv.voix; })[0] || toutes.filter(function (v) { return /^fr/i.test(v.lang); })[0];
    morceaux.forEach(function (t, i) {
      var u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.rate = Math.max(0.5, Math.min(1.5, +rv.vitesse || 0.82)); u.pitch = 0.95; if (voix) u.voice = voix;
      speechSynthesis.speak(u);
      if (i < morceaux.length - 1) { var pause = new SpeechSynthesisUtterance('. . .'); pause.lang = 'fr-FR'; pause.rate = 0.3; pause.volume = 0; speechSynthesis.speak(pause); }
    });
  }

  /* ================== 9. Défis de 21 jours ================== */
  function vueDefis() {
    return '<p class="compte">Trois défis à proposer aux adhérents : une petite action par jour pendant 21 jours, sur une feuille à cocher. Idéal en janvier, à la rentrée ou avant l’été.</p><div class="grille g3">' + Object.keys(CDS.DEFIS).map(function (k) {
      var x = CDS.DEFIS[k];
      return '<div class="carte"><h3>' + esc(x.titre) + '</h3><p class="compte">' + esc(x.intro) + '</p><ol class="compte" style="padding-left:18px">' + x.jours.slice(0, 4).map(function (j) { return '<li>' + esc(j) + '</li>'; }).join('') + '<li>…</li></ol><div class="btns"><button class="btn prim petit" data-act="v14-defi-pdf" data-k="' + k + '">📄 Feuille à imprimer</button><button class="btn petit" data-act="v14-defi-message" data-k="' + k + '">Message aux adhérents</button>' + (window.PUBLIER ? '<button class="btn petit" data-act="v14-defi-publier" data-k="' + k + '">📣 Publier</button>' : '') + '</div></div>';
    }).join('') + '</div>';
  }
  function defiPDF(k) {
    if (!O.horsCadre() || !window.jspdf) return;
    var x = CDS.DEFIS[k], doc = new window.jspdf.jsPDF({unit: 'mm', format: 'a4'}), a = D().asso;
    doc.setFillColor.apply(doc, acc()); doc.rect(0, 0, 210, 40, 'F'); if (window.CarnetV132) CarnetV132.logoBandeau(doc, 8, 7, 26); doc.setTextColor(255); doc.setFont('times', 'bold'); doc.setFontSize(24); doc.text(x.titre, 105, 20, {align: 'center'});
    doc.setFont(pol(), 'normal'); doc.setFontSize(10.5); doc.text(doc.splitTextToSize(x.intro, 170), 105, 29, {align: 'center'});
    doc.setTextColor.apply(doc, TXT); doc.setFontSize(10); doc.text('Prénom : ………………………………………      Début du défi : ……/……/………', 18, 50);
    var L = 56, H = 30, X0 = 12, Y0 = 56;
    x.jours.forEach(function (j, i) {
      var col = i % 3, lig = Math.floor(i / 3), px = X0 + col * (L + 7), py = Y0 + lig * (H + 3.4);
      doc.setDrawColor(200, 214, 209); doc.setFillColor(246, 244, 239); doc.roundedRect(px, py, L + 5, H, 2, 2, 'FD');
      doc.setFont(pol(), 'bold'); doc.setFontSize(9); doc.setTextColor.apply(doc, acc()); doc.text('Jour ' + (i + 1), px + 3, py + 5.5);
      doc.setDrawColor.apply(doc, acc()); doc.setLineWidth(0.4); doc.rect(px + L - 3, py + 2.2, 5, 5);
      doc.setFont(pol(), 'normal'); doc.setFontSize(8.8); doc.setTextColor.apply(doc, TXT); doc.text(doc.splitTextToSize(j, L - 1), px + 3, py + 11);
    });
    doc.setFontSize(8.5); doc.setTextColor(120); doc.text((a.nom || '') + ' · ' + [a.tel, (a.site || '').replace(/^https?:\/\//, '')].filter(Boolean).join(' · '), 105, 290, {align: 'center'});
    if (window.CarnetV15 && CarnetV15.piedPDF) CarnetV15.piedPDF(doc);
    telecharger('defi-' + k + '.pdf', doc.output('blob'));
  }
  function defiTexte(k) { var x = CDS.DEFIS[k]; return x.titre + ' !\n\n' + x.intro + '\n\nLes premiers jours :\n' + x.jours.slice(0, 5).map(function (j, i) { return 'Jour ' + (i + 1) + ' : ' + j; }).join('\n') + '\n\nLa feuille complète est à votre disposition au prochain cours. Qui relève le défi avec moi ?'; }

  /* ================== 10. Satisfaction ================== */
  function vueSatisfaction() {
    var st = CDS.statsSatisfaction(D(), U.etat.saison), Q = CDS.QUESTIONS_SATISFACTION, a = D().asso;
    var h = '<div class="grille g2"><div class="carte"><h3>Questionnaire de fin de saison</h3><p class="compte">Imprimez le questionnaire (anonyme) et distribuez-le au dernier cours, puis saisissez les réponses ici. Vous pouvez aussi ajouter un lien vers un questionnaire en ligne (Google Forms, Framaforms…) : un QR code apparaîtra sur la feuille.</p>' +
      '<div class="form">' + champ({k: 'lienSatisfaction', label: 'Lien du questionnaire en ligne (facultatif)', val: a.lienSatisfaction, ph: 'https://framaforms.org/…'}) + '<div class="btns"><button class="btn petit" data-act="v14-sat-lien">Enregistrer le lien</button><button class="btn prim petit" data-act="v14-sat-pdf">📄 Questionnaire à imprimer</button></div></div></div>' +
      '<div class="carte"><h3>Saisir une réponse</h3><div class="form" id="form-sat">' + Q.map(function (q) { return '<div class="sat-q"><span>' + esc(q.texte) + '</span><select data-k="' + q.id + '"><option value="">—</option>' + [1, 2, 3, 4, 5].map(function (n) { return '<option>' + n + '</option>'; }).join('') + '</select></div>'; }).join('') +
      champ({k: 'souhaits', label: 'Souhaits pour l’an prochain', type: 'textarea'}) + champ({k: 'commentaire', label: 'Mot libre', type: 'textarea'}) + '<button class="btn prim" data-act="v14-sat-ajouter">Ajouter la réponse</button></div></div></div>';
    h += '<div class="carte" style="margin-top:16px"><h3>Résultats ' + esc(U.etat.saison) + ' : ' + st.reponses + ' réponse(s)' + (st.moyenne != null ? ' · moyenne ' + String(st.moyenne).replace('.', ',') + ' / 5' : '') + '</h3>' +
      (st.reponses ? O.barres(Q.map(function (q) { var x = st.parQuestion[q.id]; return {l: q.texte, v: x.moyenne || 0}; }), function (v) { return String(v).replace('.', ',') + ' / 5'; }) : '<p class="compte">Aucune réponse saisie pour cette saison.</p>') +
      (st.commentaires.length ? '<div class="section-titre">Souhaits et mots libres</div><ul class="liste-simple">' + st.commentaires.map(function (c) { return '<li><span>' + esc([c.souhaits, c.commentaire].filter(Boolean).join(' — ')) + '</span><small class="compte">' + CDS.dateFR(c.date) + '</small></li>'; }).join('') + '</ul>' : '') + '</div>';
    return h;
  }

  /* ================== 12. Diaporama d'assemblée générale ================== */
  function diaporamaAG() {
    if (!O.horsCadre() || !window.jspdf) return;
    var d = D(), sa = U.etat.saison, st = CDS.stats(d, sa), c = CDS.compta(d, sa), o = CDS.origines(d, sa), sat = CDS.statsSatisfaction(d, sa), a = d.asso, eur = CDS.euros;
    var doc = new window.jspdf.jsPDF({unit: 'mm', format: 'a4', orientation: 'landscape'}), W = 297, H = 210, n = 0;
    function diapo(titre) {
      if (n++) doc.addPage('a4', 'landscape');
      doc.setFillColor(246, 244, 239); doc.rect(0, 0, W, H, 'F'); doc.setFillColor.apply(doc, acc()); doc.rect(0, 0, W, 6, 'F');
      doc.setTextColor.apply(doc, acc()); doc.setFont('times', 'bold'); doc.setFontSize(30); doc.text(titre, 20, 30);
      doc.setFont(pol(), 'normal'); doc.setFontSize(9); doc.setTextColor(140); doc.text((a.nom || '') + ' · assemblée générale ' + sa, 20, H - 8); doc.text(String(n), W - 20, H - 8, {align: 'right'});
    }
    function chiffres(liste) {
      liste.forEach(function (x, i) {
        var col = i % 3, lig = Math.floor(i / 3), px = 20 + col * 88, py = 48 + lig * 62;
        doc.setFillColor(255, 255, 255); doc.setDrawColor(227, 224, 216); doc.setLineWidth(0.3); doc.roundedRect(px, py, 80, 52, 3, 3, 'FD');
        doc.setFont(pol(), 'bold'); doc.setFontSize(30); doc.setTextColor.apply(doc, TXT); doc.text(String(x[0]), px + 40, py + 26, {align: 'center'});
        doc.setFont(pol(), 'normal'); doc.setFontSize(12); doc.setTextColor(100); doc.text(doc.splitTextToSize(x[1], 70), px + 40, py + 38, {align: 'center'});
      });
    }
    function barres(liste, fmt) {
      var max = Math.max.apply(null, liste.map(function (x) { return x.v; }).concat([1])), y = 50, h = Math.min(14, 130 / Math.max(1, liste.length));
      liste.forEach(function (x) {
        doc.setFont(pol(), 'normal'); doc.setFontSize(12); doc.setTextColor.apply(doc, TXT); doc.text(doc.splitTextToSize(x.l, 80)[0], 20, y + h * 0.65);
        doc.setFillColor.apply(doc, acc()); doc.roundedRect(105, y, Math.max(1, 150 * x.v / max), h * 0.7, 1.5, 1.5, 'F');
        doc.setTextColor(90); doc.text(fmt ? fmt(x.v) : String(x.v), 105 + 150 * x.v / max + 4, y + h * 0.6); y += h;
      });
    }
    doc.setFillColor.apply(doc, acc()); doc.rect(0, 0, W, H, 'F'); n++;
    if (window.PICTOS) PICTOS.pdf(doc, 'tailleur', W / 2 - 22, 28, 44, [255, 255, 255]);
    doc.setTextColor(255); doc.setFont('times', 'bold'); doc.setFontSize(40); doc.text(a.nom || 'Assemblée générale', W / 2, 98, {align: 'center'});
    doc.setFont(pol(), 'normal'); doc.setFontSize(18); doc.text('Assemblée générale — saison ' + sa.replace('-', '–'), W / 2, 114, {align: 'center'}); doc.setFontSize(12); doc.text(a.responsable || '', W / 2, 128, {align: 'center'});
    var cs = Object.keys(st.parCours).map(function (k) { return st.parCours[k]; }), seances = cs.reduce(function (m, x) { return m + x.seances; }, 0), presences = cs.reduce(function (m, x) { return m + x.presences; }, 0);
    var stages = d.stages.filter(function (s) { return CDS.dansSaison(s.debut || '', sa); });
    diapo('La saison en chiffres'); chiffres([[st.adherents, 'adhérents à jour'], [seances, 'séances données'], [presences, 'présences'], [stages.length, 'stages et ateliers'], [st.essais, 'séances d’essai' + (st.conversion != null ? ' (' + st.conversion + ' % ont adhéré)' : '')], [eur(c.resultat), 'résultat de l’exercice']]);
    if (Object.keys(st.parMois).length) { diapo('Fréquentation par mois'); barres(Object.keys(st.parMois).sort().map(function (k) { return {l: ['', 'janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][+k.slice(5, 7)] + ' ' + k.slice(0, 4), v: st.parMois[k]}; })); }
    if (cs.length) { diapo('Présence moyenne par cours'); barres(cs.map(function (x) { return {l: CDS.JOURS[x.cours.jour] + ' ' + x.cours.debut + ' · ' + ((CDS.parId(d.lieux, x.cours.lieuId) || {}).nom || ''), v: x.moyenne}; }), function (v) { return String(v).replace('.', ','); }); }
    if (stages.length) { diapo('Stages et ateliers'); barres(stages.map(function (s) { var b = CDS.budgetStage(d, s); return {l: s.titre, v: b.inscrits}; }), function (v) { return v + ' participant(s)'; }); }
    if (o.total) { diapo('Comment les nouveaux nous ont connus'); barres(Object.keys(o.parOrigine).map(function (k) { return {l: CDS.ORIGINES[k] || k, v: o.parOrigine[k]}; })); }
    diapo('Les comptes'); chiffres([[eur(c.totalRecettes), 'recettes'], [eur(c.totalDepenses), 'dépenses'], [eur(c.resultat), 'résultat']]);
    if (sat.reponses) { diapo('Votre avis (' + sat.reponses + ' réponses)'); barres(CDS.QUESTIONS_SATISFACTION.map(function (q) { return {l: q.texte, v: sat.parQuestion[q.id].moyenne || 0}; }), function (v) { return String(v).replace('.', ',') + ' / 5'; }); }
    diapo('Merci !'); doc.setFont(pol(), 'normal'); doc.setFontSize(16); doc.setTextColor.apply(doc, TXT);
    doc.text(doc.splitTextToSize('Merci à toutes et à tous pour cette belle saison. Place aux questions, aux idées… et au verre de l’amitié.', 240), 20, 60);
    if (window.CarnetV15 && CarnetV15.piedPDF) CarnetV15.piedPDF(doc);
    telecharger('diaporama-ag-' + sa + '.pdf', doc.output('blob'));
  }

  /* ================== Réglages ================== */
  function carteReglages() {
    var r = D().asso.annulation || {delaiHeures: 24, decompte: true};
    return '<div class="carte"><h3>Annulations et liste d’attente</h3><div class="form" id="form-annulation">' + champ({k: 'delaiHeures', label: 'Un désistement est « tardif » moins de … heures avant le cours', type: 'nombre', val: r.delaiHeures, max: 168}) +
      champ({k: 'decompte', label: 'Décompter la séance de la carte en cas de désistement tardif', type: 'coche', val: r.decompte}) + '<p class="compte">Vous pouvez toujours annuler le décompte au cas par cas, depuis la fiche de la séance.</p><button class="btn prim" data-act="v14-regle-annulation">Enregistrer</button></div></div>';
  }

  /* ================== Événements ================== */
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.dataset) return;
    if (t.dataset.v14Fichier) {
      var f = t.files && t.files[0]; if (!f) return; var qui = t.dataset.v14Fichier;
      var fr = new FileReader(); fr.onload = function () {
        var txt = String(fr.result); if (/�/.test(txt.slice(0, 2000))) { var fr2 = new FileReader(); fr2.onload = function () { charger(String(fr2.result)); }; fr2.readAsText(f, 'windows-1252'); } else charger(txt);
      }; fr.readAsText(f, 'utf-8');
      function charger(texte) {
        var csv = CDS.lireCSV(texte); if (!csv.lignes.length) return O.toast('Fichier vide ou illisible', 'bad');
        if (qui === 'ha') { IMP.csv = csv; IMP.nom = f.name; IMP.carte = CDS.devinerColonnes(csv.entetes); }
        else { BQ.csv = csv; BQ.nom = f.name; var g = CDS.devinerColonnes(csv.entetes), m = {}; if (g.date !== undefined) m.date = g.date; if (g.montant !== undefined) m.montant = g.montant;
          csv.entetes.forEach(function (x, i) { var y = x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); if (/libelle|intitule|operation|description/.test(y) && m.libelle === undefined) m.libelle = i; if (/credit/.test(y)) m.credit = i; if (/debit/.test(y)) m.debit = i; });
          if (m.credit !== undefined) delete m.montant; BQ.carte = m; }
        U.rendre();
      }
    }
    if (t.dataset.v14Ha !== undefined) { IMP.carte[t.dataset.v14Ha] = t.value; U.rendre(); }
    if (t.dataset.v14Bq !== undefined) { BQ.carte[t.dataset.v14Bq] = t.value; U.rendre(); }
    if (t.dataset.k === 'objet' && IMP.csv) IMP.objet = t.value;
    if (t.dataset.v14Sans) { var p = SEQ.param.sans, i = p.indexOf(t.dataset.v14Sans); if (t.checked && i < 0) p.push(t.dataset.v14Sans); if (!t.checked && i >= 0) p.splice(i, 1); }
    if (t.dataset.v14Min !== undefined && SEQ.res) { var m = Math.max(1, Math.min(30, Math.round(+t.value || 1))); SEQ.res.etapes[+t.dataset.v14Min].minutes = m; U.rendre(); }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'seq-titre') SEQ.titre = e.target.value; });
  function lireParamSeq() { var f = document.getElementById('form-seq'); if (!f) return; var v = O.lireForm(f); if (!v) return; SEQ.param.duree = Math.max(20, Math.min(120, v.duree || 60)); SEQ.param.niveau = v.niveau; SEQ.param.zone = v.zone; }

  var ACT = {
    'v14-reserver': function (el) {
      var z = O.zoneDe(el), sel = z.querySelector('[data-k="resa"]'), id = sel && sel.value; if (!id) return O.toast('Choisissez une personne', 'warn');
      var r; O.modifier(function (d) { r = CDS.reserver(d, el.dataset.s, id); }); O.toast(r.etat === 'attente' ? 'Cours complet : en liste d’attente (rang ' + r.rang + ')' : 'Place réservée', r.etat === 'attente' ? 'info' : 'ok'); U.outils.rafraichirDetail && U.outils.rafraichirDetail();
    },
    'v14-desister': function (el) {
      var r, sid = el.dataset.s, id = el.dataset.id;
      O.modifier(function (d) { r = CDS.desister(d, sid, id, Date.now()); });
      if (r.etat === 'desiste') O.toast(r.tardif ? 'Désistement tardif' + (r.decompte ? ' : séance décomptée de la carte' : '') : 'Désistement enregistré', r.tardif ? 'warn' : 'ok');
      O.rafraichirDetail && O.rafraichirDetail();
      if (r.suivant) {
        var s = CDS.parId(D().seances, sid), a = adh(r.suivant), txt = CDS.messagePlaceLiberee(D(), s, r.suivant);
        O.ouvrirDetail('Place libérée pour ' + CDS.nomComplet(a), '<p>La place revient à <b>' + esc(CDS.nomComplet(a)) + '</b>, premier(ère) de la liste d’attente. Message prêt :</p><div class="apercu-msg">' + esc(txt) + '</div><div class="btns"><button class="btn prim" data-act="v14-msg-copier">Copier</button>' + (a && a.mail ? '<button class="btn" data-act="v14-msg-mail" data-m="' + esc(a.mail) + '">E-mail</button>' : '') + (a && CDS.numeroWhatsApp && CDS.numeroWhatsApp(a.tel) ? '<button class="btn btn-wa" data-act="v14-msg-wa" data-t="' + esc(a.tel) + '">WhatsApp</button>' : '') + (a && a.tel ? '<span class="compte">Tél. ' + esc(a.tel) + '</span>' : '') + '</div>');
        ACT._msg = txt;
      }
    },
    'v14-msg-copier': function () { O.copier(ACT._msg || '', 'Message copié'); },
    'v14-msg-mail': function (el) { ouvrirLien('mailto:' + el.dataset.m + '?subject=' + encodeURIComponent('Une place s’est libérée') + '&body=' + encodeURIComponent(ACT._msg || '')); },
    'v14-pardonner': function (el) { O.modifier(function (d) { CDS.pardonnerDesistement(d, el.dataset.s, el.dataset.id); }, 'La séance n’est plus décomptée'); O.rafraichirDetail && O.rafraichirDetail(); },
    'v14-mode-cours-libre': function () { ouvrirModeCours(null, 'Cours'); },
    'v14-releve': function (el) { relevePDF(el.dataset.id); },
    'v14-entree': function (el) {
      if (!O.horsCadre()) return; var o = CDS.nouveauDocument(D(), 'entree', {adherentId: el.dataset.id}), a = adh(el.dataset.id);
      O.toast('Préparation de la fiche…', 'info');
      RENDU.exporterPDFNet(o, {}).then(function (b) { telecharger('fiche-entree-' + nomSur(CDS.nomComplet(a)) + '.pdf', b); }).catch(function (e) { O.toast(e.message, 'bad'); });
    },
    'v14-entree-recue': function (el) { var id = el.dataset.id; O.modifier(function (d) { CDS.parId(d.adherents, id).ficheEntree = O.auj(); }, 'Fiche d’entrée notée comme reçue'); O.rafraichirDetail && O.rafraichirDetail(); },
    'v14-rappel-mail': function (el) { var r = rappel(el.dataset.cle); if (r) ouvrirLien('mailto:' + r.mail + '?subject=' + encodeURIComponent(r.sujet) + '&body=' + encodeURIComponent(r.texte)); },
    'v14-rappel-wa': function (el) { var r = rappel(el.dataset.cle); if (r && window.CarnetV18) CarnetV18.ouvrir(r.tel, r.texte); },
    'v14-msg-wa': function (el) { if (window.CarnetV18) CarnetV18.ouvrir(el.dataset.t, ACT._msg || ''); },
    'v14-rappel-copier': function (el) { var r = rappel(el.dataset.cle); if (r) O.copier(r.texte, 'Message copié : collez-le dans un SMS ou un e-mail'); },
    'v14-rappel-fait': function (el) { var k = el.dataset.cle; O.modifier(function (d) { d.rappelsFaits = d.rappelsFaits || {}; d.rappelsFaits[k] = O.auj(); }); },
    'v14-rappels-tous': function () { var l = CDS.rappels(D(), O.auj()); O.modifier(function (d) { d.rappelsFaits = d.rappelsFaits || {}; l.forEach(function (x) { d.rappelsFaits[x.cle] = O.auj(); }); }, l.length + ' rappel(s) marqué(s) faits'); },
    'v14-ha-annuler': function () { IMP.csv = null; U.rendre(); },
    'v14-ha-importer': function (el) {
      var z = O.zoneDe(el), obj = z.querySelector('[data-k="objet"]').value, stg = z.querySelector('[data-k="stageId"]').value;
      if (IMP.carte.nom === undefined && IMP.carte.email === undefined) return O.toast('Indiquez au moins la colonne du nom ou de l’e-mail', 'warn');
      if (IMP.carte.montant === undefined || IMP.carte.montant === '') return O.toast('Indiquez la colonne du montant', 'warn');
      if (obj === 'stage' && !stg) return O.toast('Choisissez le stage', 'warn');
      var r; if (!O.modifier(function (d) { r = CDS.importerHelloAsso(d, IMP.csv, IMP.carte, {objet: obj, stageId: stg, saison: U.etat.saison}); })) return;
      IMP.csv = null; U.rendre();
      O.ouvrirDetail('Import terminé', '<ul class="liste-simple"><li><span>Paiements enregistrés</span><b>' + r.paiements + '</b></li><li><span>Nouveaux adhérents</span><b>' + r.adherentsCrees + '</b></li><li><span>Adhérents déjà connus</span><b>' + r.adherentsTrouves + '</b></li><li><span>Déjà importés (ignorés)</span><b>' + r.doublons + '</b></li><li><span>Lignes annulées ou vides</span><b>' + r.ignores + '</b></li></ul>' + (r.erreurs.length ? '<div class="alerte warn"><span>' + r.erreurs.map(esc).join('<br>') + '</span></div>' : ''));
    },
    'v14-pointer': function (el) {
      var r = BQ.res && BQ.res[+el.dataset.i]; if (!r) return; var sel = document.querySelector('[data-v14-prop="' + el.dataset.i + '"]'), cible = sel ? sel.value : r.propositions[0].cible;
      O.modifier(function (d) { CDS.pointer2(d, r.cle, cible); }, 'Opération pointée'); U.rendre();
    },
    'v14-composer': function () { lireParamSeq(); SEQ.titre = ''; composer(); U.rendre(); },
    'v14-autre': function () { lireParamSeq(); SEQ.param.graine++; SEQ.titre = ''; composer(); U.rendre(); },
    'v14-reinclure': function (el) { SEQ.param.exclure = SEQ.param.exclure.filter(function (k) { return k !== el.dataset.k; }); U.rendre(); },
    'v14-etape': function (el) {
      var i = +el.dataset.i, l = SEQ.res.etapes, o = el.dataset.o, e = l[i];
      if (o === 'haut' && i > 0) { l.splice(i - 1, 0, l.splice(i, 1)[0]); }
      else if (o === 'bas' && i < l.length - 1) { l.splice(i + 1, 0, l.splice(i, 1)[0]); }
      else if (o === 'ecarter' || o === 'autre') {
        if (o === 'ecarter' && SEQ.param.exclure.indexOf(e.cle) < 0) SEQ.param.exclure.push(e.cle);
        var dans = l.map(function (x) { return x.cle; });
        var rempl = SEQUENCES.postures.filter(function (x) { return x.phase === e.phase && dans.indexOf(x.cle) < 0 && SEQ.param.exclure.indexOf(x.cle) < 0 && x.niv.indexOf(SEQ.param.niveau) >= 0 && !(x.p || []).some(function (p) { return SEQ.param.sans.indexOf(p) >= 0; }); });
        if (rempl.length) { var x = rempl[Math.floor(Math.random() * rempl.length)]; l[i] = {cle: x.cle, nom: x.nom, picto: x.picto, phase: e.phase, phaseNom: e.phaseNom, minutes: e.minutes, consigne: x.c}; }
        else if (o === 'ecarter') l.splice(i, 1); else O.toast('Pas d’autre posture pour ce temps de la séance', 'info');
      }
      U.rendre();
    },
    'v14-seq-enr': function () {
      if (!SEQ.res) return; var t = (document.getElementById('seq-titre') || {}).value || 'Séance';
      O.modifier(function (d) { (d.seancesCreees = d.seancesCreees || []).push({id: CDS.id('sq'), titre: t, date: O.auj(), duree: SEQ.res.etapes.reduce(function (m, e) { return m + e.minutes; }, 0), zone: SEQ.res.zone, niveau: SEQ.res.niveau, etapes: JSON.parse(JSON.stringify(SEQ.res.etapes))}); }, 'Séance enregistrée');
    },
    'v14-seq-type': function () {
      if (!SEQ.res) return; var t = (document.getElementById('seq-titre') || {}).value || 'Séance';
      O.modifier(function (d) { d.seancesTypes.push({id: CDS.id('st'), titre: t, theme: SEQUENCES.zones[SEQ.res.zone], duree: SEQ.res.etapes.reduce(function (m, e) { return m + e.minutes; }, 0), deroule: SEQ.res.etapes.map(function (e) { return e.minutes + ' min — ' + e.nom; }).join('\n')}); }, 'Rangée dans Séances types');
    },
    'v14-seq-pdf': function () { if (SEQ.res) seqPDF(SEQ.res, (document.getElementById('seq-titre') || {}).value || 'Séance'); },
    'v14-seq-cours': function (el) {
      var x = el.dataset.id ? CDS.parId(D().seancesCreees || [], el.dataset.id) : null;
      if (x) return ouvrirModeCours(x.etapes, x.titre);
      if (SEQ.res) ouvrirModeCours(SEQ.res.etapes, (document.getElementById('seq-titre') || {}).value || 'Séance');
    },
    'v14-seq-ouvrir': function (el) { var x = CDS.parId(D().seancesCreees || [], el.dataset.id); if (!x) return; SEQ.res = {duree: x.duree, niveau: x.niveau, zone: x.zone, etapes: JSON.parse(JSON.stringify(x.etapes))}; SEQ.titre = x.titre; U.rendre(); },
    'v14-seq-suppr': function (el) { var id = el.dataset.id; Socle.ui.confirmer('Supprimer cette séance ?', function () { O.modifier(function (d) { d.seancesCreees = d.seancesCreees.filter(function (x) { return x.id !== id; }); }, 'Séance supprimée'); }); },
    'v14-defi-pdf': function (el) { defiPDF(el.dataset.k); },
    'v14-defi-message': function (el) { O.copier(defiTexte(el.dataset.k), 'Message copié : à coller dans Communication ou un e-mail'); },
    'v14-defi-publier': function (el) { var x = CDS.DEFIS[el.dataset.k]; PUBLIER.nouveau({titre: x.titre, texte: defiTexte(el.dataset.k), hashtags: '#defi21jours #yoga #hathayoga'}); PUBLIER.majVersions(true); U.etat.sous.publier = 'nouvelle'; U.aller('publier'); },
    'v14-sat-lien': function (el) { var v = O.lireForm(O.zoneDe(el)); if (!v) return; if (v.lienSatisfaction && !/^https:\/\//.test(v.lienSatisfaction)) return O.toast('Le lien doit commencer par https://', 'warn'); O.modifier(function (d) { d.asso.lienSatisfaction = v.lienSatisfaction || ''; }, 'Lien enregistré'); },
    'v14-sat-pdf': function () { if (!O.horsCadre()) return; RENDU.exporterPDFNet(CDS.nouveauDocument(D(), 'satisfaction', {}), {sansFormulaire: true}).then(function (b) { telecharger('questionnaire-satisfaction.pdf', b); }); },
    'v14-sat-ajouter': function () {
      var f = document.getElementById('form-sat'), notes = {}; f.querySelectorAll('select[data-k]').forEach(function (s) { notes[s.dataset.k] = s.value; });
      var sou = f.querySelector('[data-k="souhaits"]').value, com = f.querySelector('[data-k="commentaire"]').value;
      if (O.modifier(function (d) { CDS.ajouterReponse(d, {notes: notes, souhaits: sou, commentaire: com, date: O.auj()}); }, 'Réponse ajoutée')) U.rendre();
    },
    'v14-diaporama': function () { diaporamaAG(); },
    'v14-regle-annulation': function (el) {
      var v = O.lireForm(O.zoneDe(el)); if (!v) return; var h = v.delaiHeures == null ? 24 : v.delaiHeures;
      if (h < 0 || h > 168 || h !== Math.floor(h)) return O.toast('Un nombre d’heures entier entre 0 et 168', 'warn');
      O.modifier(function (d) { d.asso.annulation = {delaiHeures: h, decompte: !!v.decompte}; }, 'Règle d’annulation enregistrée');
    }
  };
  U.ajouterActions(ACT);
  window.CarnetV14 = {gong: gong, sectionSeance: sectionSeance, sectionAdherent: sectionAdherent, vueRappels: vueRappels, vueImport: vueImport, vueBanque: vueBanque, vueCreer: vueCreer, vueDefis: vueDefis, vueSatisfaction: vueSatisfaction,
    carteReglages: carteReglages, diaporamaAG: diaporamaAG, modeCours: ouvrirModeCours, fermerModeCours: fermerModeCours, etat: {SEQ: SEQ, IMP: IMP, BQ: BQ}};
})();
