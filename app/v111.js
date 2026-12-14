/*
 * Un chemin vers Soi — 1.11.0 : rubrique « Organiser un stage »
 * Lieu (prêt ou location), repas, couchage, programme, intervenants, prix réparti,
 * tâches, matériel à emporter, documents pour les participants, bilan.
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS;
  if (!U || !C || !C.orgaStage) return;
  var O = U.outils, esc = O.esc, S = window.Socle;
  var V = window.CarnetV111 = {};
  var ORG = {stId: ''};
  function D() { return U.donnees(); }
  function eur(n) { return C.euros(n || 0); }
  function dfr(s) { return s ? s.split('-').reverse().join('/') : ''; }
  function stageCourant() {
    var d = D(), l = d.stages || [];
    var st = C.parId(l, ORG.stId);
    if (!st) {
      var auj = O.auj(), avenir = l.filter(function (s) { return (s.fin || s.debut || '') >= auj; }).sort(function (a, b) { return a.debut < b.debut ? -1 : 1; });
      st = avenir.filter(function (s) { return s.orga; })[0] || avenir[0] || l[0] || null;
      ORG.stId = st ? st.id : '';
    }
    return st;
  }
  V.choisir = function (id) { ORG.stId = id; };

  /* ---------- Champs modifiables (enregistrés à la sortie du champ) ---------- */
  function champ(liste, id, f, val, opts) {
    opts = opts || {};
    var regle = C.SCHEMAS_ORGA[liste][f], a = ' data-o="' + liste + '" data-id="' + esc(id || '') + '" data-f="' + f + '" aria-label="' + esc(opts.label || f) + '"';
    if (Array.isArray(regle)) {
      var noms = opts.noms || {}; return '<select' + a + '>' + regle.map(function (k) { return '<option value="' + k + '"' + (String(val) === k ? ' selected' : '') + '>' + esc(noms[k] || k) + '</option>'; }).join('') + '</select>';
    }
    if (regle === 'b') return '<input type="checkbox"' + a + (val ? ' checked' : '') + '>';
    if (regle === 'T') return '<textarea rows="' + (opts.lignes || 3) + '"' + a + '>' + esc(val || '') + '</textarea>';
    var type = regle === 'd' ? 'date' : regle === 'h' ? 'time' : 'text';
    var v = typeof val === 'number' ? String(val).replace('.', ',') : (val || '');
    return '<input type="' + type + '"' + a + ' value="' + esc(v) + '"' + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : '') + (regle === 'm' || /^[in]/.test(regle) ? ' inputmode="decimal" class="yo-num"' : '') + '>';
  }
  function ligneChamp(lib, html, aide) { return '<label class="o-champ"><span>' + esc(lib) + '</span>' + html + (aide ? '<small class="compte">' + esc(aide) + '</small>' : '') + '</label>'; }
  function boutonAjout(liste, lib) { return '<button class="btn petit" data-act="v111-ajouter" data-o="' + liste + '">+ ' + esc(lib) + '</button>'; }
  function boutonRetirer(liste, id) { return '<button class="btn petit dang" data-act="v111-retirer" data-o="' + liste + '" data-id="' + id + '" title="Retirer" aria-label="Retirer">✕</button>'; }

  /* ---------- Onglets ---------- */
  function ongletPrix(d, st) {
    var o = st.orga, r = C.prixStage(d, st), b = C.budgetStage(d, st);
    var detail = [['Salle', r.salle, r.parPersonne.salle, r.modeSalle === 'pret' ? 'prêt' + (r.salle ? ' (contrepartie)' : ', gratuit') : r.lieu],
      ['Honoraires et frais des intervenants', C.arrondi(r.honoraires + r.extrasIntervenants), r.parPersonne.honoraires, 'honoraires, défraiement, transport, repas et lit'],
      ['Autres frais (communication, assurance…)', r.autres, r.parPersonne.autres, 'dépenses prévues du stage']];
    return '<div class="grille g2"><div class="carte"><h3>Répartition des frais</h3>' +
      '<div class="o-form">' + ligneChamp('Répartir sur', champ('orga', '', 'base', o.base, {noms: {places: 'les places du stage (' + (st.places || 0) + ')', inscrits: 'les inscrits actuels (' + C.inscritsActifs(st).length + ')', nombre: 'un nombre choisi'}})) +
      (o.base === 'nombre' ? ligneChamp('Nombre de participants', champ('orga', '', 'nombre', o.nombre)) : '') +
      ligneChamp('Marge de sécurité', '<span class="o-nw">' + champ('orga', '', 'marge', o.marge) + ' %</span>', 'pour les imprévus ; 0 si l’association ne cherche pas de bénéfice') +
      ligneChamp('Arrondir au-dessus à', champ('orga', '', 'arrondi', o.arrondi, {noms: {'1': '1 €', '5': '5 €', '10': '10 €'}})) + '</div>' +
      '<table class="tableau yo-besoins"><thead><tr><th>Frais fixes</th><th class="num">Total</th><th class="num">Par personne</th></tr></thead><tbody>' +
      detail.map(function (x) { return '<tr><td>' + esc(x[0]) + '<br><small class="compte">' + esc(x[3] || '') + '</small></td><td class="num">' + eur(x[1]) + '</td><td class="num">' + eur(x[2]) + '</td></tr>'; }).join('') +
      '<tr><td><b>Total des frais fixes</b>, répartis sur ' + r.participants + ' personne(s)</td><td class="num"><b>' + eur(r.fixes) + '</b></td><td class="num"><b>' + eur(C.arrondi(r.fixes / r.participants)) + '</b></td></tr>' +
      '<tr><td>Repas (par personne, tout le stage)</td><td class="num"></td><td class="num">' + eur(r.repasParPersonne) + '</td></tr>' +
      (o.marge ? '<tr><td>Marge de sécurité</td><td></td><td class="num">' + esc(String(o.marge).replace('.', ',')) + ' %</td></tr>' : '') +
      '</tbody></table>' +
      (r.couchage.total ? '<p>Couchage : ' + eur(r.couchage.total) + ' (' + r.nuits + ' nuit(s)) réparti sur ' + r.couchage.heberges + ' lit(s) → <b>supplément hébergement ' + eur(r.supplementHebergement) + '</b> par personne logée. ' + ligneChamp('Personnes logées prévues', champ('orga', '', 'hebergesPrevus', o.hebergesPrevus || ''), 'vide = tous les lits occupés') + '</p>' : '') +
      '</div><div class="carte o-prix"><h3>Prix conseillé</h3><div class="o-gros">' + eur(r.prixConseille) + '</div><p class="compte">par participant' + (r.couchage.total ? ', sans hébergement' : '') + '</p>' +
      (r.couchage.total ? '<div class="o-gros petit">' + eur(r.prixAvecHebergement) + '</div><p class="compte">avec hébergement (' + eur(r.supplementHebergement) + ' de supplément)</p>' : '') +
      '<p>Seuil : <b>' + (r.seuil == null ? '—' : r.seuil + ' participant(s)') + '</b> pour couvrir les frais fixes.</p>' +
      (r.capaciteDepassee ? '<p class="msg-erreur">Attention : ' + r.participants + ' personnes pour une salle de ' + esc(String(C.parId(o.lieux, o.lieuChoisi) ? C.parId(o.lieux, o.lieuChoisi).capacite : '')) + ' places.</p>' : '') +
      '<p class="compte">Prix actuel du stage : ' + eur(st.prix) + (st.prixHebergement ? ' + ' + eur(st.prixHebergement) + ' avec hébergement' : '') + '.</p>' +
      '<div class="btns"><button class="btn prim" data-act="v111-appliquer">Appliquer ce prix au stage</button></div>' +
      '<h4>Budget avec les inscrits actuels (' + b.inscrits + ')</h4><div class="kv"><span>Dépenses</span><span>' + eur(b.depenses) + '</span><span>Recettes prévues</span><span>' + eur(b.recettesPrevues) + '</span><span>Résultat</span><span>' + eur(b.benefice) + '</span><span>Seuil</span><span>' + (b.seuil == null ? '—' : b.seuil + ' participant(s)') + '</span></div></div></div>' +
      (o.lieux.length > 1 ? '<div class="section-titre">Comparer les lieux</div>' + tableauLieux(d, st) : '');
  }
  function tableauLieux(d, st) {
    var l = C.comparerLieux(d, st.id);
    return '<div class="table-defile"><table class="tableau yo-comparer"><thead><tr><th>Lieu</th><th>Salle</th><th class="num">Coût salle</th><th class="num">Places</th><th>Couchage</th><th>Repas</th><th class="num">km</th><th class="num">Prix conseillé</th><th></th></tr></thead><tbody>' +
      l.map(function (x) { return '<tr' + (x.choisi ? ' class="yo-manque"' : '') + '><td><b>' + esc(x.nom) + '</b><br><small>' + esc(C.STATUTS_LIEU[x.statut] || '') + '</small></td><td>' + esc(C.MODES_SALLE[x.mode]) + '</td><td class="num">' + eur(x.salle) + '</td><td class="num">' + (x.capacite || '—') + '</td><td>' + (x.couchage ? 'oui' : 'non') + '</td><td>' + (x.repas ? 'oui' : 'non') + '</td><td class="num">' + (x.distanceKm || '—') + '</td><td class="num"><b>' + eur(x.prixConseille) + '</b></td><td>' + (x.choisi ? O.tag('Choisi', 'ok') : '<button class="btn petit" data-act="v111-choisir-lieu" data-id="' + x.id + '">Choisir</button>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function ongletLieu(d, st) {
    var o = st.orga;
    return '<div class="outils-liste"><span class="compte">Notez un ou plusieurs lieux ; celui qui est choisi compte dans le prix. Une salle prêtée ne coûte rien, sauf une éventuelle contrepartie (don, ménage…).</span><span class="esp"></span>' + boutonAjout('lieux', 'Un lieu') + '</div>' +
      (o.lieux.length ? o.lieux.map(function (l) {
        var choisi = (o.lieuChoisi || o.lieux[0].id) === l.id;
        return '<div class="carte o-carte' + (choisi ? ' yo-vedette' : '') + '"><div class="o-tete">' + champ('lieux', l.id, 'nom', l.nom, {label: 'Nom du lieu'}) + (choisi ? O.tag('Lieu choisi', 'ok') : '<button class="btn petit" data-act="v111-choisir-lieu" data-id="' + l.id + '">Choisir ce lieu</button>') + boutonRetirer('lieux', l.id) + '</div>' +
          '<div class="o-form o-3">' + ligneChamp('Salle', champ('lieux', l.id, 'mode', l.mode, {noms: C.MODES_SALLE})) +
          (l.mode === 'pret' ? ligneChamp('Contrepartie éventuelle', '<span class="o-nw">' + champ('lieux', l.id, 'contrepartie', l.contrepartie) + ' €</span>', 'don, ménage… compté dans le prix') : ligneChamp('Prix de location', '<span class="o-nw">' + champ('lieux', l.id, 'prix', l.prix) + ' € ' + champ('lieux', l.id, 'unite', l.unite, {noms: {jour: 'par jour', forfait: 'au forfait'}}) + '</span>', 'compté dans le prix du stage')) +
          ligneChamp('État', champ('lieux', l.id, 'statut', l.statut, {noms: C.STATUTS_LIEU})) +
          ligneChamp('Arrhes', '<span class="o-nw">' + champ('lieux', l.id, 'arrhes', l.arrhes) + ' €</span>', 'acompte déjà compris dans la location') + ligneChamp('Dépôt de garantie', '<span class="o-nw">' + champ('lieux', l.id, 'caution', l.caution) + ' €</span>', 'rendu après le stage : pas compté dans le prix') +
          ligneChamp('Confirmer avant le', champ('lieux', l.id, 'dateLimite', l.dateLimite)) +
          ligneChamp('Capacité (personnes)', champ('lieux', l.id, 'capacite', l.capacite || '')) + ligneChamp('Distance (km)', champ('lieux', l.id, 'distanceKm', l.distanceKm || '')) +
          ligneChamp('Couchage sur place', champ('lieux', l.id, 'couchage', l.couchage)) + ligneChamp('Repas sur place', champ('lieux', l.id, 'repas', l.repas)) +
          ligneChamp('Contact', champ('lieux', l.id, 'contact', l.contact, {ph: 'Nom, téléphone'})) + ligneChamp('Adresse', champ('lieux', l.id, 'adresse', l.adresse)) + '</div>' +
          ligneChamp('Ce que le lieu fournit', champ('lieux', l.id, 'fournit', l.fournit, {ph: 'tapis, chaises, cuisine, sono, parking, accès PMR…'})) + ligneChamp('Notes', champ('lieux', l.id, 'note', l.note, {lignes: 2})) + '</div>';
      }).join('') : '<div class="carte vide"><div class="gros">🏡</div><p>Aucun lieu noté. Ajoutez la salle prêtée ou louée, et le gîte s’il y a du couchage.</p>' + boutonAjout('lieux', 'Un lieu') + '</div>') +
      (o.lieux.length > 1 ? '<div class="section-titre">Comparer les lieux</div>' + tableauLieux(d, st) : '');
  }
  function ongletRepas(d, st) {
    var o = st.orga, r = C.prixStage(d, st), reg = C.regimesStage(st);
    return '<div class="carte"><div class="o-form o-3">' + ligneChamp('Formule', champ('orga', '', 'repasFormule', o.repasFormule, {noms: C.FORMULES_REPAS})) + '</div>' +
      (o.repasFormule === 'aucun' ? '<p class="compte">Pas de repas compté dans le prix (atelier court, ou chacun apporte le sien).</p>' :
      '<table class="tableau o-table"><thead><tr><th>Repas</th><th class="num">Nombre sur le stage</th><th class="num">Prix par personne</th><th class="num">Total par personne</th><th></th></tr></thead><tbody>' +
      o.repas.map(function (x) { return '<tr><td>' + champ('repas', x.id, 'libelle', x.libelle) + '</td><td class="num">' + champ('repas', x.id, 'quantite', x.quantite) + '</td><td class="num">' + champ('repas', x.id, 'prix', x.prix) + ' €</td><td class="num">' + eur(C.arrondi(x.quantite * x.prix)) + '</td><td>' + boutonRetirer('repas', x.id) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><th colspan="3">Repas par personne (compté dans le prix)</th><th class="num">' + eur(r.repasParPersonne) + '</th><th></th></tr></tfoot></table>' +
      '<div class="btns">' + boutonAjout('repas', 'Un repas') + '<button class="btn petit" data-act="v111-repas-types">Remplir selon la durée (' + r.jours + ' j, ' + r.nuits + ' nuit(s))</button></div>' +
      '<p class="compte">À commander : ' + (C.inscritsActifs(st).length + o.intervenants.filter(function (x) { return x.nourri; }).length) + ' couvert(s) par repas (inscrits + intervenants nourris).</p>') + '</div>' +
      '<div class="carte"><h3>Régimes et allergies</h3><p class="compte">Notés dans l’onglet « Participants ». Ils ne servent qu’à ce stage et sont <b>effacés automatiquement</b> une fois le stage terminé.</p>' +
      (reg.length ? '<ul class="liste-simple">' + reg.map(function (x) { return '<li><span>' + esc(x.regime) + '</span><span>' + x.nombre + '</span></li>'; }).join('') + '</ul><div class="btns"><button class="btn petit" data-act="v111-copier-regimes">Copier pour le traiteur</button></div>' : '<p>Aucun régime signalé.</p>') + '</div>';
  }
  function ongletCouchage(d, st) {
    var o = st.orga, r = C.prixStage(d, st), actifs = C.inscritsActifs(st), nom = function (i) { var a = i.adherentId && C.parId(d.adherents, i.adherentId); return a ? (a.prenom + ' ' + a.nom).trim() : (i.nom || '?'); };
    return '<div class="carte"><div class="o-form o-3">' + ligneChamp('Nuits', champ('orga', '', 'nuits', o.nuits), 'le stage dure ' + r.jours + ' jour(s)') + '</div>' +
      '<table class="tableau o-table"><thead><tr><th>Chambre</th><th>Type</th><th class="num">Lits</th><th class="num">Prix par nuit</th><th>Linge fourni</th><th>Occupants</th><th></th></tr></thead><tbody>' +
      (o.chambres.length ? o.chambres.map(function (c) {
        return '<tr><td>' + champ('chambres', c.id, 'nom', c.nom) + '</td><td>' + champ('chambres', c.id, 'type', c.type, {noms: C.TYPES_CHAMBRE}) + '</td><td class="num">' + champ('chambres', c.id, 'lits', c.lits) + '</td><td class="num">' + champ('chambres', c.id, 'prixNuit', c.prixNuit) + ' €</td><td>' + champ('chambres', c.id, 'linge', c.linge) + '</td><td>' + (c.occupants.map(function (id) { var i = C.parId(st.inscrits, id); return i ? esc(nom(i)) : ''; }).filter(Boolean).join(', ') || '<span class="compte">libre</span>') + ' <small class="compte">(' + c.occupants.length + '/' + c.lits + ')</small></td><td>' + boutonRetirer('chambres', c.id) + '</td></tr>';
      }).join('') : '<tr><td colspan="7" class="compte">Aucune chambre : ajoutez-les si le lieu propose le couchage.</td></tr>') +
      '</tbody><tfoot><tr><th colspan="3">' + r.couchage.lits + ' lit(s) · ' + r.nuits + ' nuit(s)</th><th class="num">' + eur(r.couchage.total) + '</th><th colspan="3">soit ' + eur(r.supplementHebergement) + ' de supplément par personne logée</th></tr></tfoot></table>' +
      '<div class="btns">' + boutonAjout('chambres', 'Une chambre') + '<button class="btn petit" data-act="v111-pdf-chambres">Liste des chambres (PDF)</button></div></div>' +
      '<div class="carte"><h3>Répartir les inscrits</h3>' + (actifs.length ? '<table class="tableau o-table"><tbody>' + actifs.map(function (i) {
        return '<tr><td>' + esc(nom(i)) + '</td><td><label>' + champ('inscrits', i.id, 'hebergement', i.hebergement) + ' logé(e)</label></td><td>' + (i.hebergement ? '<select data-o="inscrits" data-id="' + i.id + '" data-f="chambreId" aria-label="Chambre"><option value="">— chambre —</option>' + o.chambres.map(function (c) { return '<option value="' + c.id + '"' + (i.chambreId === c.id ? ' selected' : '') + '>' + esc(c.nom) + ' (' + c.occupants.length + '/' + c.lits + ')</option>'; }).join('') + '</select>' : '<span class="compte">externe</span>') + '</td></tr>';
      }).join('') + '</tbody></table>' : '<p class="compte">Pas encore d’inscrit.</p>') + '</div>';
  }
  function ongletProgramme(d, st) {
    var o = st.orga, j = C.joursStage(st), l = o.programme.slice().sort(function (a, b) { return a.jour - b.jour || (a.debut < b.debut ? -1 : 1); }), h = '';
    for (var k = 1; k <= j; k++) {
      var jl = l.filter(function (p) { return p.jour === k; });
      h += '<div class="section-titre">Jour ' + k + (st.debut ? ' — ' + dfr(C.ajouterJours(st.debut, k - 1)) : '') + '</div><table class="tableau o-table"><tbody>' +
        (jl.length ? jl.map(function (p) { return '<tr><td>' + champ('programme', p.id, 'debut', p.debut) + '</td><td>' + champ('programme', p.id, 'fin', p.fin) + '</td><td>' + champ('programme', p.id, 'titre', p.titre) + '</td><td>' + champ('programme', p.id, 'type', p.type, {noms: C.TYPES_PROGRAMME}) + '</td><td>' + champ('programme', p.id, 'jour', p.jour) + '</td><td>' + boutonRetirer('programme', p.id) + '</td></tr>'; }).join('') : '<tr><td class="compte">Rien de prévu.</td></tr>') + '</tbody></table>';
    }
    return '<div class="outils-liste"><span class="compte">' + j + ' jour(s). Colonne de droite : le jour.</span><span class="esp"></span>' + boutonAjout('programme', 'Un moment') + '<button class="btn petit" data-act="v111-programme-type">Programme type de Hatha yoga</button><button class="btn petit" data-act="v111-pdf-programme">Programme (PDF)</button></div>' + h;
  }
  function ongletIntervenants(d, st) {
    var o = st.orga, j = C.joursStage(st);
    return '<div class="outils-liste"><span class="compte">L’enseignante (Sarah) et les autres intervenants : leurs honoraires et frais sont répartis sur tous les participants.</span><span class="esp"></span>' + (window.CarnetV126 ? CarnetV126.boutonRepertoire(st) : '') + boutonAjout('intervenants', 'Un intervenant') + '</div>' +
      (o.intervenants.length ? '<table class="tableau o-table"><thead><tr><th>Nom</th><th>Rôle</th><th>Honoraires</th><th>Heures</th><th>Défraiement</th><th>Transport</th><th>Nourri</th><th>Logé</th><th class="num">Coût</th><th></th></tr></thead><tbody>' +
      o.intervenants.map(function (x) { return '<tr><td>' + champ('intervenants', x.id, 'nom', x.nom) + '</td><td>' + champ('intervenants', x.id, 'role', x.role) + '</td><td class="o-nw">' + champ('intervenants', x.id, 'honoraires', x.honoraires) + ' € ' + champ('intervenants', x.id, 'unite', x.unite, {noms: C.UNITES_HONORAIRES}) + '</td><td>' + (x.unite === 'heure' ? champ('intervenants', x.id, 'heures', x.heures) : '—') + '</td><td>' + champ('intervenants', x.id, 'defraiement', x.defraiement) + ' €</td><td>' + champ('intervenants', x.id, 'transport', x.transport) + ' €</td><td>' + champ('intervenants', x.id, 'nourri', x.nourri) + '</td><td>' + champ('intervenants', x.id, 'loge', x.loge) + '</td><td class="num">' + eur(C.coutIntervenant(x, j)) + '</td><td>' + boutonRetirer('intervenants', x.id) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<p class="compte">Les repas et le lit des intervenants nourris et logés sont aussi répartis sur les participants.</p>' : '<div class="carte vide"><div class="gros">🧘‍♀️</div><p>Ajoutez la personne qui donne les cours et ses honoraires : ils seront répartis sur tous les participants.</p>' + boutonAjout('intervenants', 'Un intervenant') + '</div>');
  }
  function ongletTaches(d, st) {
    var l = C.tachesStage(st, O.auj()), faites = l.filter(function (t) { return t.fait; }).length;
    return '<div class="outils-liste"><span class="compte">' + faites + ' / ' + l.length + ' faites · les tâches en retard ou à faire dans la semaine apparaissent sur l’accueil et le tableau de bord.</span><span class="esp"></span>' + boutonAjout('taches', 'Une tâche') + '</div>' +
      '<table class="tableau o-table"><thead><tr><th></th><th>Tâche</th><th>Jours avant</th><th>Échéance</th><th></th></tr></thead><tbody>' + l.map(function (t) {
        return '<tr class="' + (t.fait ? 'o-fait' : t.retard ? 'o-retard' : '') + '"><td>' + champ('taches', t.id, 'fait', t.fait, {label: 'Fait'}) + '</td><td>' + champ('taches', t.id, 'libelle', t.libelle) + '</td><td>' + champ('taches', t.id, 'avant', t.avant) + '</td><td>' + (t.echeance ? dfr(t.echeance) : '—') + (t.retard ? ' ' + O.tag('En retard', 'bad') : t.bientot ? ' ' + O.tag('Cette semaine', 'warn') : '') + '</td><td>' + boutonRetirer('taches', t.id) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  function ongletMateriel(d, st) {
    var m = C.materielStage(d, st);
    return '<div class="carte"><h3>Pour ' + m.participants + ' participant(s) et l’enseignante</h3>' + (m.lieuFournit ? '<p>Le lieu fournit : <b>' + esc(m.lieuFournit) + '</b></p>' : '') +
      (m.besoins ? '<table class="tableau yo-besoins"><thead><tr><th>Matériel</th><th class="num">Il faut</th><th class="num">L’association a</th><th class="num">À emprunter ou acheter</th></tr></thead><tbody>' + m.besoins.lignes.map(function (l) { return '<tr' + (l.manque ? ' class="yo-manque"' : '') + '><td>' + esc(l.nom) + '</td><td class="num">' + l.besoin + '</td><td class="num">' + l.dispo + '</td><td class="num"><b>' + l.manque + '</b></td></tr>'; }).join('') + '</tbody></table><p class="compte">Les participants peuvent aussi apporter leur tapis et leur plaid.</p>' : '') +
      '<h4>À emporter aussi</h4><ul>' + m.emporter.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><div class="btns"><button class="btn petit" data-act="v111-pdf-materiel">Liste à cocher (PDF)</button><button class="btn petit" data-act="aller" data-v="yoga" data-s="materiel">Inventaire du matériel</button></div></div>';
  }
  function ongletParticipants(d, st) {
    var actifs = C.inscritsActifs(st), nom = function (i) { var a = i.adherentId && C.parId(d.adherents, i.adherentId); return a ? (a.prenom + ' ' + a.nom).trim() : (i.nom || '?'); };
    return '<div class="grille g2"><div class="carte"><h3>Participants (' + actifs.length + ')</h3>' + (actifs.length ? '<table class="tableau o-table"><thead><tr><th>Nom</th><th>Logé</th><th>Régime, allergie</th><th class="num">Prix</th><th></th></tr></thead><tbody>' + actifs.map(function (i) {
        return '<tr><td>' + esc(nom(i)) + '</td><td>' + champ('inscrits', i.id, 'hebergement', i.hebergement, {label: 'Logé'}) + '</td><td>' + champ('inscrits', i.id, 'regime', i.regime || '', {ph: 'végétarien, sans gluten…', label: 'Régime'}) + '</td><td class="num">' + eur(C.prixInscrit(st, i)) + '</td><td><button class="btn petit" data-act="v111-confirmation" data-id="' + i.id + '">Confirmation</button></td></tr>';
      }).join('') + '</tbody></table><p class="compte">Inscrire ou retirer quelqu’un : fiche du stage, rubrique « Stages et ateliers ». Les régimes sont effacés automatiquement après le stage.</p>' : '<p class="compte">Pas encore d’inscrit. Les inscriptions se font depuis la fiche du stage.</p>') +
      '<div class="btns"><button class="btn petit" data-act="stage" data-id="' + st.id + '">Ouvrir la fiche du stage</button></div></div>' +
      '<div class="carte"><h3>Infos pratiques à envoyer</h3>' + ligneChamp('À ajouter au message', champ('orga', '', 'infos', st.orga.infos, {lignes: 3}), 'plan d’accès, parking, horaires d’arrivée…') +
      '<textarea class="cal-message" rows="12" id="o-infos" aria-label="Infos pratiques">' + esc(C.infosPratiques(d, st)) + '</textarea><div class="btns"><button class="btn petit" data-act="v111-copier-infos">Copier</button>' + (window.CarnetV18 ? '<button class="btn petit" data-act="v111-wa-infos">WhatsApp</button>' : '') + '<button class="btn petit" data-act="v111-pdf-dossier">Dossier du stage (PDF)</button></div></div></div>';
  }
  function ongletBilan(d, st) {
    var bl = C.bilanStage(d, st), b = bl.budget;
    return '<div class="grille g2"><div class="carte"><h3>Prévu</h3>' + (bl.prevu ? '<div class="kv"><span>Frais fixes</span><span>' + eur(bl.prevu.fixes) + '</span><span>Prix conseillé</span><span>' + eur(bl.prevu.prixConseille) + '</span><span>Seuil</span><span>' + (bl.prevu.seuil || '—') + ' participant(s)</span></div>' : '') +
      '<h3>Avec les inscrits</h3><div class="kv"><span>Inscrits</span><span>' + b.inscrits + (b.heberges ? ' dont ' + b.heberges + ' logé(s)' : '') + '</span><span>Dépenses calculées</span><span>' + eur(b.depenses) + '</span><span>Recettes prévues</span><span>' + eur(b.recettesPrevues) + '</span><span>Résultat prévu</span><span>' + eur(b.benefice) + '</span></div></div>' +
      '<div class="carte"><h3>Réel</h3><div class="kv"><span>Encaissé</span><span>' + eur(b.encaisse) + '</span><span>Dépenses enregistrées pour ce stage</span><span>' + eur(bl.depensesEnregistrees) + '</span><span>Résultat réel</span><span><b>' + eur(bl.resultatReel) + '</b></span></div>' +
      ligneChamp('Notes pour la prochaine fois', champ('orga', '', 'bilanNotes', st.orga.bilanNotes, {lignes: 4})) +
      '<div class="btns"><button class="btn" data-act="v111-dupliquer">Dupliquer ce stage pour l’an prochain</button></div></div></div>';
  }
  var ONGLETS = [['prix', 'Prix et budget'], ['lieu', 'Lieu et salle'], ['repas', 'Repas'], ['couchage', 'Couchage'], ['programme', 'Programme'], ['intervenants', 'Intervenants'], ['taches', 'Tâches'], ['materiel', 'Matériel'], ['participants', 'Participants'], ['bilan', 'Bilan']];
  function vueOrga() {
    var d = D(), st = stageCourant();
    if (!st) return '<div class="carte vide"><div class="gros">⛰</div><p>Aucun stage pour l’instant. Créez un stage, un atelier ou un séminaire : vous pourrez ensuite organiser la salle, les repas, le couchage et calculer le prix.</p><button class="btn prim" data-act="form-stage">Nouveau stage ou séminaire</button></div>';
    C.purgerRegimes(d);
    C.orgaStage(st);
    var choix = '<select id="o-stage" aria-label="Stage">' + d.stages.slice().sort(function (a, b) { return (b.debut || '') < (a.debut || '') ? -1 : 1; }).map(function (s) { return '<option value="' + s.id + '"' + (s.id === st.id ? ' selected' : '') + '>' + esc(s.titre) + (s.debut ? ' — ' + dfr(s.debut) : '') + '</option>'; }).join('') + '</select>';
    var tete = '<div class="outils-liste o-tete-stage">' + choix + champ('orga', '', 'format', st.orga.format, {noms: C.FORMATS_STAGE, label: 'Format'}) + '<span class="compte">' + C.joursStage(st) + ' jour(s) · ' + (st.places || 0) + ' places</span><span class="esp"></span><button class="btn petit" data-act="form-stage">+ Nouveau stage ou séminaire</button></div>';
    var s = O.sous('orga', 'prix'), h = O.onglets('orga', ONGLETS), f = {prix: ongletPrix, lieu: ongletLieu, repas: ongletRepas, couchage: ongletCouchage, programme: ongletProgramme, intervenants: ongletIntervenants, taches: ongletTaches, materiel: ongletMateriel, participants: ongletParticipants, bilan: ongletBilan}[s] || ongletPrix;
    return tete + h + f(d, st);
  }
  function apres(z) {
    var sel = z.querySelector('#o-stage'); if (sel) sel.onchange = function () { ORG.stId = sel.value; U.rendre(); };
    z.onchange = function (e) {
      var el = e.target; if (U.etat.vue !== 'orga' || !el || !el.dataset || !el.dataset.o || !el.dataset.f) return;
      var st = stageCourant(), v = el.type === 'checkbox' ? el.checked : el.value;
      O.modifier(function (d) { C.majOrga(d, st.id, el.dataset.o, el.dataset.id, el.dataset.f, v); });
    };
  }
  /* PDF */
  function pdf(nom, titre, blocs) { if (!O.horsCadre() || !S) return; S.exports.exporterPDF(nom, titre, blocs); }
  function nomInscrit(d, i) { var a = i.adherentId && C.parId(d.adherents, i.adherentId); return a ? (a.prenom + ' ' + a.nom).trim() : (i.nom || '?'); }
  function blocsProgramme(st) {
    var l = st.orga.programme.slice().sort(function (a, b) { return a.jour - b.jour || (a.debut < b.debut ? -1 : 1); });
    return [{tableau: {colonnes: [{cle: 'jour', titre: 'Jour'}, {cle: 'h', titre: 'Horaire'}, {cle: 'titre', titre: 'Au programme'}], lignes: l.map(function (p) { return {jour: (st.debut ? dfr(C.ajouterJours(st.debut, p.jour - 1)) : 'Jour ' + p.jour), h: p.debut + (p.fin ? ' – ' + p.fin : ''), titre: p.titre}; })}}];
  }
  function blocsChambres(d, st) {
    return [{tableau: {colonnes: [{cle: 'c', titre: 'Chambre'}, {cle: 'l', titre: 'Lits'}, {cle: 'o', titre: 'Occupants'}], lignes: st.orga.chambres.map(function (c) { return {c: c.nom + ' (' + (C.TYPES_CHAMBRE[c.type] || '') + ')', l: String(c.lits), o: c.occupants.map(function (id) { var i = C.parId(st.inscrits, id); return i ? nomInscrit(d, i) : ''; }).filter(Boolean).join(', ') || '—'}; })}}];
  }
  U.ajouterVue('orga', 'Organiser un stage', vueOrga, apres);
  U.ajouterActions({
    'v111-organiser': function (el) { ORG.stId = el.dataset.id; O.fermerDetail(true); U.etat.sous.orga = 'prix'; U.aller('orga'); },
    'v111-ajouter': function (el) { var st = stageCourant(), l = el.dataset.o; O.modifier(function (d) { C.ajouterOrga(d, st.id, l, l === 'intervenants' && !st.orga.intervenants.length ? {nom: d.asso.responsable || '', role: 'Enseignante'} : {}); }, 'Ajouté'); },
    'v111-retirer': function (el) { var st = stageCourant(); O.modifier(function (d) { C.retirerOrga(d, st.id, el.dataset.o, el.dataset.id); }, 'Retiré'); },
    'v111-choisir-lieu': function (el) { var st = stageCourant(); O.modifier(function (d) { C.majOrga(d, st.id, 'orga', '', 'lieuChoisi', el.dataset.id); }, 'Lieu choisi : le prix est recalculé'); },
    'v111-appliquer': function () { var st = stageCourant(); O.modifier(function (d) { C.appliquerPrixStage(d, st.id); }, 'Prix du stage mis à jour'); },
    'v111-repas-types': function () { var st = stageCourant(); O.modifier(function (d) { C.repasTypes(d, st.id); }, 'Repas préparés : indiquez les prix'); },
    'v111-programme-type': function () { var st = stageCourant(); O.modifier(function (d) { C.programmeType(d, st.id); }, 'Programme type posé (Ctrl+Z pour revenir en arrière) : adaptez-le'); },
    'v111-dupliquer': function () { var st = stageCourant(), cp; if (O.modifier(function (d) { cp = C.dupliquerStage(d, st.id); }, 'Stage dupliqué pour l’an prochain : vérifiez les dates')) { ORG.stId = cp.id; U.rendre(); } },
    'v111-copier-infos': function () { O.copier(document.getElementById('o-infos').value); },
    'v111-wa-infos': function () { CarnetV18.ouvrir('', document.getElementById('o-infos').value); },
    'v111-copier-regimes': function () { var st = stageCourant(); O.copier(st.titre + ' — régimes :\n' + C.regimesStage(st).map(function (x) { return x.nombre + ' × ' + x.regime; }).join('\n')); },
    'v111-confirmation': function (el) {
      var d = D(), st = stageCourant(), i = C.parId(st.inscrits, el.dataset.id); if (!i) return;
      var t = C.confirmationInscription(d, st, i), a = i.adherentId && C.parId(d.adherents, i.adherentId);
      O.ouvrirDetail('Confirmation — ' + nomInscrit(d, i), '<textarea class="cal-message" rows="16" id="o-conf">' + esc(t) + '</textarea><div class="btns"><button class="btn" data-act="v111-copier-conf">Copier</button>' + (window.CarnetV18 ? '<button class="btn" data-act="v111-wa-conf" data-tel="' + esc((a && a.tel) || i.tel || '') + '">WhatsApp</button>' : '') + '</div>');
    },
    'v111-copier-conf': function () { O.copier(document.getElementById('o-conf').value); },
    'v111-wa-conf': function (el) { CarnetV18.ouvrir(el.dataset.tel, document.getElementById('o-conf').value); },
    'v111-pdf-programme': function () { var st = stageCourant(); pdf('programme-stage', 'Programme — ' + st.titre, blocsProgramme(st)); },
    'v111-pdf-chambres': function () { var d = D(), st = stageCourant(); pdf('chambres-stage', 'Chambres — ' + st.titre, blocsChambres(d, st)); },
    'v111-pdf-materiel': function () {
      var d = D(), st = stageCourant(), m = C.materielStage(d, st);
      pdf('materiel-stage', 'Matériel à emporter — ' + st.titre, (m.besoins ? m.besoins.lignes.map(function (l) { return {texte: '☐ ' + l.nom + ' : ' + l.besoin + ' (l’association en a ' + l.dispo + (l.manque ? ', il en manque ' + l.manque : '') + ')'}; }) : []).concat(m.emporter.map(function (x) { return {texte: '☐ ' + x}; })));
    },
    'v111-pdf-dossier': function () {
      var d = D(), st = stageCourant(), r = C.prixStage(d, st);
      pdf('dossier-stage', 'Dossier — ' + st.titre, [{titre: 'Infos pratiques'}, {texte: C.infosPratiques(d, st)}, {titre: 'Programme'}].concat(blocsProgramme(st)).concat(st.orga.chambres.length ? [{titre: 'Chambres'}].concat(blocsChambres(d, st)) : []).concat([{titre: 'Prix'}, {texte: 'Prix par participant : ' + eur(st.prix) + (st.prixHebergement ? ' ; avec hébergement : ' + eur(C.arrondi(st.prix + st.prixHebergement)) : '') + '. Frais fixes ' + eur(r.fixes) + ' répartis sur ' + r.participants + ' personnes ; repas ' + eur(r.repasParPersonne) + ' par personne.'}]));
    }
  });
  /* Les alertes d'organisation et de matériel ouvrent le bon écran */
  var alerteBase = U.actions && U.actions.alerte;
  if (alerteBase) U.ajouterActions({alerte: function (el) {
    var a = C.alertes(D(), O.auj())[+el.dataset.i];
    if (a && a.type === 'orga') { ORG.stId = a.stageId; U.etat.sous.orga = 'taches'; U.aller('orga'); return; }
    if (a && a.type === 'materiel') { U.etat.sous.yoga = 'materiel'; U.aller('yoga'); return; }
    return alerteBase.apply(this, arguments);
  }});
  if (window.CarnetV15 && CarnetV15.AIDE) CarnetV15.AIDE.orga = ['Choisissez le stage en haut, puis remplissez les onglets : lieu (prêt ou location), repas, couchage, intervenants.', '« Prix et budget » additionne tout ce qui se paie : les frais fixes (salle, honoraires, frais) sont répartis sur tous les participants, les repas comptent par personne, le couchage devient un supplément pour les personnes logées.', '« Appliquer ce prix au stage » met à jour le prix des inscriptions.'];
  if (S && S.recherche && S.recherche.commande) S.recherche.commande('Organiser un stage (salle, repas, couchage, prix)', function () { U.aller('orga'); });
})();
