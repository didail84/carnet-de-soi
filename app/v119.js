/*
 * Un chemin vers Soi — 1.19.0 : rubrique « Lettres aux mairies »
 *   Mairies : communes autour de Châteauneuf-Miravail, Montfroc et Séderon (30 km), triées par distance, coordonnées des mairies
 *   Écrire : lettre type remplie pour chaque destinataire coché, PDF (une page par lettre, adresse pour enveloppe à fenêtre), mail, copie
 *   Suivi : demandes envoyées, réponses, relances, création du lieu (planning ou stage)
 *   Gîtes privés : carnet d'adresses des hébergeurs ; Réglages : communes de départ, rayon, délai de relance
 */
(function () {
  'use strict';
  var U = window.CarnetUI, C = window.CDS, S = window.Socle;
  if (!U || !C || !C.communesProches) return;
  var O = U.outils, esc = O.esc, GS = window.carnetGSheet || null, AN = window.carnetAnnuaire || null;
  var V = window.CarnetV119 = {};
  var LV = V.etat = {dep: 'tous', statut: 'tous', recherche: '', mairies: {}, gites: {}, modele: 'cours', params: null, apercu: 0, moyen: 'courrier', majEnCours: false, gmail: null};
  function D() { return U.donnees(); }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function ouvrirUrl(u) { if (!u) return; if (window.socleDisque && socleDisque.ouvrirExterne) socleDisque.ouvrirExterne(u); else window.open(u, '_blank', 'noopener'); }
  var TAG_STATUT = {envoyee: 'warn', oui: 'ok', non: 'bad', sans: 'info'};
  function params() {
    if (!LV.params) { LV.params = {}; var p = ((D().lettres || {}).params) || {}; Object.keys(C.CHAMPS_LETTRE).forEach(function (k) { LV.params[k] = p[k] !== undefined ? p[k] : C.CHAMPS_LETTRE[k].def; }); }
    return LV.params;
  }
  function cibles() {
    var d = D(), l = [];
    Object.keys(LV.mairies).filter(function (i) { return LV.mairies[i] && C.communeParCode(d, i); }).sort(function (a, b) { return C.communeParCode(d, a).nom.localeCompare(C.communeParCode(d, b).nom, 'fr'); }).forEach(function (i) { l.push({type: 'mairie', insee: i}); });
    Object.keys(LV.gites).forEach(function (i) { if (LV.gites[i] && C.parId(d.gitesPrives || [], i)) l.push({type: 'gite', id: i}); });
    return l;
  }
  function mailDe(d, c) { if (c.type === 'gite') { var g = C.parId(d.gitesPrives || [], c.id); return g ? g.mail : ''; } return ((d.mairies || {})[c.insee] || {}).mail || ''; }
  function lettres() { var d = D(), p = params(); return cibles().map(function (c) { return {cible: c, l: C.remplirLettre(d, LV.modele, c, p, O.auj()), mail: mailDe(d, c)}; }); }

  /* ---------- Mairies ---------- */
  function ongletMairies() {
    var d = D(), r = C.reglages(d).lettres, l = C.communesProches(d, {dep: LV.dep, statut: LV.statut, recherche: LV.recherche});
    var centres = C.etatLettres(d).centres.map(function (i) { var c = C.communeParCode(d, i); return c ? c.nom : i; });
    var nb = cibles().length, avecMail = l.filter(function (c) { return c.mairie && c.mairie.mail; }).length;
    var h = '<div class="carte"><p class="compte">Communes à moins de <b>' + r.rayon + ' km</b> (à vol d’oiseau) de ' + esc(centres.join(', ')) + ' — rayon et communes de départ dans l’onglet Réglages.</p>' +
      '<div class="v114-ligne"><div class="champ"><label for="v119-dep">Département</label><select id="v119-dep">' + O.options(Object.assign({tous: 'Tous'}, (function () { var o = {}; Object.keys(C.DEPARTEMENTS).forEach(function (k) { o[k] = k + ' — ' + C.DEPARTEMENTS[k]; }); return o; })()), LV.dep) + '</select></div>' +
      '<div class="champ"><label for="v119-statut">Demandes</label><select id="v119-statut">' + O.options({tous: 'Toutes les communes', jamais: 'Jamais contactées', attente: 'En attente de réponse', oui: 'Réponse oui'}, LV.statut) + '</select></div>' +
      '<div class="champ"><label for="v119-cherche">Chercher</label><input id="v119-cherche" value="' + esc(LV.recherche) + '" placeholder="Nom ou code postal"></div><span class="esp"></span>' +
      '<button class="btn" data-act="v119-tout">' + (l.length && l.every(function (c) { return LV.mairies[c.insee]; }) ? 'Tout décocher' : 'Tout cocher') + '</button>' +
      '<button class="btn" data-act="v119-maj-cochees"' + (LV.majEnCours ? ' disabled' : '') + '>' + (LV.majEnCours ? 'Mise à jour…' : 'Coordonnées depuis l’annuaire') + '</button>' +
      '<button class="btn" data-act="v119-excel-mairies">Excel</button>' +
      '<button class="btn prim" data-act="v119-vers-ecrire"' + (nb ? '' : ' disabled') + '>Écrire aux ' + nb + ' cochée(s)</button></div>' +
      '<p class="compte">' + l.length + ' commune(s) · ' + avecMail + ' adresse(s) e-mail connue(s). Sans adresse connue, la lettre part par courrier à « Mairie, code postal, commune », qui arrive toujours.</p></div>';
    var cols = [
      {k: 'coche', titre: '✓', html: function (c) { return '<input type="checkbox" data-act="v119-cocher" data-id="' + c.insee + '"' + (LV.mairies[c.insee] ? ' checked' : '') + ' aria-label="Choisir ' + esc(c.nom) + '">'; }, tri: function (c) { return LV.mairies[c.insee] ? 0 : 1; }},
      {k: 'nom', titre: 'Commune', html: function (c) { return '<b>' + esc(c.nom) + '</b><br><small class="compte">' + esc(c.cp) + '</small>'; }},
      {k: 'dep', titre: 'Dép.'},
      {k: 'km', titre: 'Distance', num: true, html: function (c) { return c.km.toLocaleString('fr-FR') + ' km<br><small class="compte">de ' + esc(c.depuis) + '</small>'; }},
      {k: 'contact', titre: 'Mairie', html: function (c) { var m = c.mairie || {}; return [m.mail ? '✉️' : '', m.tel ? '📞' : '', m.nomMaire ? esc(m.nomMaire) : ''].filter(Boolean).join(' ') || '<small class="compte">à compléter</small>'; }, tri: function (c) { return c.mairie && c.mairie.mail ? 0 : 1; }},
      {k: 'derniere', titre: 'Dernière demande', html: function (c) { var x = c.derniere; return x ? O.tag(C.STATUTS_DEMANDE[x.statut], TAG_STATUT[x.statut]) + '<br><small class="compte">' + dfr(x.date) + '</small>' : '—'; }, tri: function (c) { return c.derniere ? c.derniere.date : ''; }}
    ];
    return h + O.tableau('v119-mairies', cols, l.map(function (c) { return Object.assign({id: c.insee}, c); }), {act: 'v119-fiche', triDefaut: 'km', vide: 'Aucune commune avec ces filtres.', videIco: '🏛️'});
  }
  function ficheMairie(insee) {
    var d = D(), c = C.communeParCode(d, insee), m = (d.mairies || {})[insee] || {}, dr = C.derniereDemande(d, 'mairie', insee);
    return '<div class="form v119-form-mairie">' + (m.maj ? '<p class="compte">Coordonnées de l’annuaire officiel (service-public.gouv.fr) lues le ' + dfr(m.maj) + '.</p>' : '<p class="compte">Coordonnées à compléter, ou « Depuis l’annuaire » (application, Internet).</p>') +
      '<div class="ligne2">' + O.champ({k: 'civilite', label: 'On écrit à', type: 'select', options: O.options(C.CIVILITES, m.civilite || '')}) + O.champ({k: 'nomMaire', label: 'Nom du maire (facultatif)', val: m.nomMaire || '', ph: 'ex. Jean Dupont'}) + '</div>' +
      O.champ({k: 'adresse', label: 'Adresse de la mairie', val: m.adresse || '', ph: 'ex. Place de la Mairie'}) +
      '<div class="ligne2">' + O.champ({k: 'cp', label: 'Code postal', val: m.cp || c.cp}) + O.champ({k: 'ville', label: 'Commune', val: m.ville || c.nom}) + '</div>' +
      '<div class="ligne2">' + O.champ({k: 'tel', label: 'Téléphone', val: m.tel || ''}) + O.champ({k: 'mail', label: 'E-mail', val: m.mail || ''}) + '</div>' +
      O.champ({k: 'site', label: 'Site internet', val: m.site || '', ph: 'https://…'}) +
      O.champ({k: 'horaires', label: 'Horaires d’ouverture', type: 'textarea', val: m.horaires || ''}) +
      O.champ({k: 'note', label: 'Note (salle des fêtes, gîte communal, secrétaire de mairie…)', type: 'textarea', val: m.note || ''}) +
      (dr ? '<p class="compte">Dernière demande : ' + dfr(dr.date) + ' — ' + esc(C.STATUTS_DEMANDE[dr.statut]) + '.</p>' : '') +
      '<div class="btns"><button class="btn primaire" data-act="v119-mairie-enregistrer" data-id="' + insee + '">Enregistrer</button>' +
      (AN ? '<button class="btn" data-act="v119-maj-une" data-id="' + insee + '">Depuis l’annuaire</button>' : '') +
      '<button class="btn" data-act="v119-ecrire-une" data-id="' + insee + '">Écrire à cette mairie</button>' +
      (m.site ? '<button class="btn" data-act="v119-lien" data-u="' + esc(m.site) + '">Site</button>' : '') + '</div></div>';
  }

  /* ---------- Écrire ---------- */
  function ongletEcrire() {
    var d = D(), p = params(), m = C.modeleLettre(d, LV.modele), cs = cibles();
    var h = '<div class="v119-ecrire"><div class="carte form"><h3>1. La lettre</h3>' +
      '<div class="champ"><label for="v119-modele">Lettre type</label><select id="v119-modele">' + C.MODELES_LETTRE.map(function (x) { return '<option value="' + x.id + '"' + (x.id === LV.modele ? ' selected' : '') + '>' + esc(x.titre) + (D().lettres && D().lettres.textes && D().lettres.textes[x.id] ? ' (modifiée)' : '') + '</option>'; }).join('') + '</select></div>' +
      m.champs.map(function (k) { var c = C.CHAMPS_LETTRE[k]; var long = ['surface', 'besoins', 'contrepartie', 'message', 'couchage'].indexOf(k) >= 0; return '<div class="champ"><label for="v119-p-' + k + '">' + esc(c.label) + '</label>' + (k === 'dateDemande' ? '<input type="date" id="v119-p-' + k + '" data-p="' + k + '" value="' + esc(p[k]) + '">' : long ? '<textarea id="v119-p-' + k + '" data-p="' + k + '" rows="2">' + esc(p[k]) + '</textarea>' : '<input id="v119-p-' + k + '" data-p="' + k + '" value="' + esc(p[k]) + '">') + '</div>'; }).join('') +
      '<div class="btns"><button class="btn" data-act="v119-modele-modifier">Modifier le texte du modèle</button><button class="btn" data-act="v119-params-garder">Garder ces valeurs</button></div></div>';
    h += '<div class="carte"><h3>2. Destinataires (' + cs.length + ')</h3>' + (cs.length ? '<ul class="liste-simple">' + cs.map(function (c, i) { var mail = mailDe(d, c); return '<li><span>' + (i === LV.apercu ? '▸ ' : '') + '<a href="#" data-act="v119-apercu" data-i="' + i + '">' + esc(C.nomCible(d, c)) + '</a></span><small class="compte">' + (mail ? '✉️ ' + esc(mail) : 'courrier') + '</small><button class="btn petit" data-act="v119-retirer" data-t="' + c.type + '" data-id="' + esc(c.insee || c.id) + '">Retirer</button></li>'; }).join('') + '</ul>' :
      '<div class="vide"><div class="gros">🏛️</div><p>Cochez des mairies (onglet Mairies) ou des gîtes (onglet Gîtes privés).</p><div class="btns" style="justify-content:center"><button class="btn prim" data-act="v119-aller" data-s="mairies">Choisir des mairies</button></div></div>') + '</div>';
    if (cs.length) {
      var x; try { x = lettres(); } catch (e) { return h + '<div class="carte"><p class="alerte bad">' + esc(e.message) + '</p></div></div>'; }
      var i = Math.min(LV.apercu, x.length - 1), L = x[i].l, nbMail = x.filter(function (z) { return z.mail; }).length;
      h += '<div class="carte"><h3>3. Aperçu (' + (i + 1) + ' / ' + x.length + ')</h3>' + (L.manque.length ? '<p class="alerte warn">À compléter : ' + esc(L.manque.join(', ')) + '</p>' : '') +
        '<div class="v119-lettre"><div class="v119-tete"><div>' + L.expediteur.map(esc).join('<br>') + '</div><div class="v119-dest">' + L.destinataire.map(esc).join('<br>') + '</div></div>' +
        '<p class="v119-date">' + esc(L.lieuDate) + '</p><p><b>Objet : ' + esc(L.objet) + '</b></p><p>' + esc(L.appel) + '</p>' + L.corps.split('\n\n').map(function (pa) { return '<p>' + esc(pa) + '</p>'; }).join('') + '<p>' + esc(L.formule) + '</p><p class="v119-sign">' + L.signature.map(esc).join('<br>') + '</p></div>' +
        '<h3>4. Envoyer</h3><div class="btns">' +
        '<button class="btn prim" data-act="v119-pdf">PDF à imprimer (' + x.length + ' lettre' + (x.length > 1 ? 's' : '') + ')</button>' +
        '<button class="btn" data-act="v119-copier">Copier le texte</button>' +
        (LV.gmail ? '<button class="btn" data-act="v119-gmail"' + (nbMail ? '' : ' disabled') + '>Envoyer ' + nbMail + ' mail(s) par Gmail, lettre PDF jointe</button>' : '') +
        (x[i].mail ? '<button class="btn" data-act="v119-mailto" data-i="' + i + '">Ouvrir la messagerie pour ' + esc(C.nomCible(d, x[i].cible)) + '</button>' : '') +
        '<button class="btn" data-act="v119-ia">Améliorer avec l’assistant</button></div>' +
        '<p class="compte">Le PDF met l’adresse à droite, à la place de la fenêtre d’une enveloppe DL (lettre pliée en trois). Après l’envoi, notez-le ci-dessous : la relance sera proposée au bout de ' + C.reglages(d).lettres.relanceJours + ' jours.</p>' +
        '<div class="v114-ligne"><div class="champ"><label for="v119-moyen">Envoyée par</label><select id="v119-moyen">' + O.options(C.MOYENS_DEMANDE, LV.moyen) + '</select></div><span class="esp"></span><button class="btn primaire" data-act="v119-noter">Noter ' + x.length + ' demande(s) comme envoyée(s)</button></div>' +
        '<div id="v119-ia-zone"></div></div>';
    }
    return h + '</div>';
  }
  function formModele() {
    var m = C.modeleLettre(D(), LV.modele), trous = ['association'].concat(m.champs).concat(['budget_phrase', 'message_phrase']);
    if (LV.modele === 'relance') trous.push('objet_demande', 'objet_demande_minuscule');
    return '<div class="form v119-form-modele"><p class="compte">Les mots entre accolades se remplacent tout seuls : ' + trous.map(function (t) { return '<code>{' + t + '}</code>'; }).join(' ') + '. L’appel (« Madame la Maire… »), la formule de politesse et la signature sont ajoutés automatiquement.</p>' +
      O.champ({k: 'objet', label: 'Objet', val: m.objet}) + O.champ({k: 'corps', label: 'Texte', type: 'textarea', val: m.corps}) +
      '<div class="btns"><button class="btn primaire" data-act="v119-modele-enregistrer">Enregistrer</button>' + (m.modifie ? '<button class="btn" data-act="v119-modele-retablir">Revenir au texte d’origine</button>' : '') + '</div></div>';
  }

  /* ---------- Suivi ---------- */
  function ongletSuivi() {
    var d = D(), b = C.bilanDemandes(d), auj = O.auj(), relances = C.relancesAFaire(d, auj).length;
    var h = '<div class="grille g4">' + [[b.total, 'demandes'], [b.parStatut.envoyee, 'en attente'], [b.parStatut.oui, 'réponses oui'], [relances, 'à relancer']].map(function (x) { return '<div class="carte chiffre"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>';
    h += '<div class="carte"><div class="v114-ligne"><p class="compte">' + b.communes + ' commune(s) contactée(s)' + (b.delaiMoyen != null ? ' · réponse en ' + b.delaiMoyen + ' jour(s) en moyenne' : '') + '.</p><span class="esp"></span><button class="btn" data-act="v119-excel-demandes">Excel</button></div></div>';
    var cols = [
      {k: 'date', titre: 'Envoyée', html: function (x) { return dfr(x.date); }},
      {k: 'qui', titre: 'À qui'},
      {k: 'lettre', titre: 'Lettre'},
      {k: 'moyen', titre: 'Par', html: function (x) { return esc(C.MOYENS_DEMANDE[x.moyen]); }},
      {k: 'statut', titre: 'Réponse', html: function (x) { return O.tag(C.STATUTS_DEMANDE[x.statut], TAG_STATUT[x.statut]) + (x.reponse ? '<br><small class="compte">' + dfr(x.reponse) + '</small>' : ''); }},
      {k: 'relance', titre: 'Relancer le', html: function (x) { return x.relance ? (x.relance <= auj ? O.tag(dfr(x.relance), 'bad') : dfr(x.relance)) : '—'; }}
    ];
    var l = (d.demandesLieux || []).map(function (x) { return {id: x.id, date: x.date, qui: C.nomCible(d, x.cible), lettre: (C.modeleLettre(d, x.modele) || {}).titre || '', moyen: x.moyen, statut: x.statut, reponse: x.reponse, relance: C.dateRelance(d, x)}; });
    return h + O.tableau('v119-suivi', cols, l, {act: 'v119-demande', triDefaut: 'date', triDesc: true, vide: 'Aucune demande notée. Écrivez une lettre puis « Noter comme envoyée ».', videIco: '📮'});
  }
  function ficheDemande(id) {
    var d = D(), x = C.parId(d.demandesLieux, id); if (!x) return '';
    var p = x.proposition || {}, rel = C.dateRelance(d, x);
    var stages = (d.stages || []).filter(function (s) { return !s.annule; });
    return '<div class="form v119-form-demande"><p><b>' + esc(C.nomCible(d, x.cible)) + '</b> — ' + esc((C.modeleLettre(d, x.modele) || {}).titre || '') + '</p>' +
      '<p class="compte">Envoyée le ' + dfr(x.date) + ' par ' + esc(C.MOYENS_DEMANDE[x.moyen]).toLowerCase() + (x.relances && x.relances.length ? ' · relancée le ' + x.relances.map(dfr).join(', ') : '') + (rel ? ' · prochaine relance le ' + dfr(rel) : '') + '</p>' +
      '<div class="ligne2">' + O.champ({k: 'statut', label: 'Réponse', type: 'select', options: O.options(C.STATUTS_DEMANDE, x.statut)}) + O.champ({k: 'reponse', label: 'Répondu le', type: 'date', val: x.reponse || ''}) + '</div>' +
      '<h3>Ce qui est proposé</h3>' + O.champ({k: 'p_nom', label: 'Lieu', val: p.nom || '', ph: 'ex. Salle des fêtes'}) + O.champ({k: 'p_adresse', label: 'Adresse', val: p.adresse || ''}) +
      '<div class="ligne3">' + O.champ({k: 'p_capacite', label: 'Places', type: 'nombre', val: p.capacite == null ? '' : p.capacite, max: 500}) + O.champ({k: 'p_prix', label: 'Prix', type: 'euros', val: p.prix == null ? '' : p.prix}) + O.champ({k: 'p_unite', label: 'Par', type: 'select', options: O.options({seance: 'Séance', jour: 'Jour', forfait: 'Forfait', mois: 'Mois'}, p.unite || 'seance')}) + '</div>' +
      O.champ({k: 'p_note', label: 'Conditions (clés, ménage, convention…)', type: 'textarea', val: p.note || ''}) +
      O.champ({k: 'note', label: 'Note', type: 'textarea', val: x.note || ''}) +
      '<div class="btns"><button class="btn primaire" data-act="v119-demande-enregistrer" data-id="' + x.id + '">Enregistrer</button>' +
      (x.statut === 'envoyee' ? '<button class="btn" data-act="v119-relance-ecrire" data-id="' + x.id + '">Écrire une relance</button><button class="btn" data-act="v119-relance-noter" data-id="' + x.id + '">Noter une relance faite</button>' : '') +
      (x.statut === 'oui' ? '<button class="btn" data-act="v119-merci" data-id="' + x.id + '">Écrire un remerciement</button>' : '') +
      '<button class="btn danger" data-act="v119-demande-supprimer" data-id="' + x.id + '">Supprimer</button></div>' +
      (x.statut === 'oui' ? '<div class="carte"><h3>Créer le lieu</h3>' + (x.lieuId ? '<p class="compte">Lieu déjà créé.</p>' : '') +
        '<div class="btns"><button class="btn prim" data-act="v119-lieu-planning" data-id="' + x.id + '">Dans le planning (cours)</button></div>' +
        (stages.length ? '<div class="v114-ligne"><div class="champ"><label for="v119-stage">Ou pour le stage</label><select id="v119-stage">' + stages.map(function (s) { return '<option value="' + s.id + '"' + (s.id === x.stageId ? ' selected' : '') + '>' + esc(s.titre || s.nom || 'Stage') + ' — ' + dfr(s.date || s.debut) + '</option>'; }).join('') + '</select></div><button class="btn" data-act="v119-lieu-stage" data-id="' + x.id + '">Ajouter au stage</button></div>' : '') + '</div>' : '') + '</div>';
  }

  /* ---------- Gîtes privés ---------- */
  function ongletGites() {
    var d = D(), l = d.gitesPrives || [];
    var cols = [
      {k: 'coche', titre: '✓', html: function (g) { return '<input type="checkbox" data-act="v119-cocher-gite" data-id="' + g.id + '"' + (LV.gites[g.id] ? ' checked' : '') + ' aria-label="Choisir ' + esc(g.nom) + '">'; }},
      {k: 'nom', titre: 'Gîte', html: function (g) { return '<b>' + esc(g.nom) + '</b>' + (g.contact ? '<br><small class="compte">' + esc(g.contact) + '</small>' : ''); }},
      {k: 'ville', titre: 'Commune'},
      {k: 'capacite', titre: 'Couchages', num: true, html: function (g) { return g.capacite == null ? '—' : String(g.capacite); }},
      {k: 'contact2', titre: 'Contact', html: function (g) { return [g.mail ? '✉️' : '', g.tel ? '📞 ' + esc(g.tel) : ''].filter(Boolean).join(' ') || '—'; }},
      {k: 'derniere', titre: 'Dernière demande', html: function (g) { var x = C.derniereDemande(d, 'gite', g.id); return x ? O.tag(C.STATUTS_DEMANDE[x.statut], TAG_STATUT[x.statut]) + ' <small class="compte">' + dfr(x.date) + '</small>' : '—'; }}
    ];
    var nb = Object.keys(LV.gites).filter(function (k) { return LV.gites[k]; }).length;
    return '<div class="carte"><div class="v114-ligne"><p class="compte">Les gîtes privés, chambres d’hôtes ou centres d’accueil que vous connaissez. Leur adresse reste dans le logiciel.</p><span class="esp"></span><button class="btn" data-act="v119-gite-ajouter">+ Un gîte</button><button class="btn prim" data-act="v119-vers-ecrire"' + (nb ? '' : ' disabled') + '>Écrire aux ' + nb + ' coché(s)</button></div></div>' +
      O.tableau('v119-gites', cols, l, {act: 'v119-gite', triDefaut: 'nom', vide: 'Aucun gîte noté.', videIco: '🏡', videBtn: '<div class="btns" style="justify-content:center"><button class="btn prim" data-act="v119-gite-ajouter">Ajouter un gîte</button></div>'});
  }
  function formGite(g) {
    g = g || {};
    return '<div class="form v119-form-gite">' + O.champ({k: 'nom', label: 'Nom du gîte', val: g.nom || '', req: true}) +
      '<div class="ligne2">' + O.champ({k: 'contact', label: 'Propriétaire ou gérant', val: g.contact || ''}) + O.champ({k: 'civilite', label: 'On écrit à', type: 'select', options: O.options({'': 'Madame, Monsieur', Madame: 'Madame', Monsieur: 'Monsieur'}, g.civilite || '')}) + '</div>' +
      O.champ({k: 'adresse', label: 'Adresse', val: g.adresse || ''}) + '<div class="ligne2">' + O.champ({k: 'cp', label: 'Code postal', val: g.cp || ''}) + O.champ({k: 'ville', label: 'Commune', val: g.ville || ''}) + '</div>' +
      '<div class="ligne3">' + O.champ({k: 'tel', label: 'Téléphone', val: g.tel || ''}) + O.champ({k: 'mail', label: 'E-mail', val: g.mail || ''}) + O.champ({k: 'capacite', label: 'Couchages', type: 'nombre', val: g.capacite == null ? '' : g.capacite, max: 500}) + '</div>' +
      O.champ({k: 'site', label: 'Site', val: g.site || '', ph: 'https://…'}) + O.champ({k: 'note', label: 'Note (salle de pratique, repas, tarifs…)', type: 'textarea', val: g.note || ''}) +
      '<div class="btns"><button class="btn primaire" data-act="v119-gite-enregistrer"' + (g.id ? ' data-id="' + g.id + '"' : '') + '>Enregistrer</button>' + (g.id ? '<button class="btn danger" data-act="v119-gite-supprimer" data-id="' + g.id + '">Supprimer</button>' : '') + '</div></div>';
  }

  /* ---------- Réglages ---------- */
  function ongletReglages() {
    var d = D(), r = C.reglages(d).lettres, L = C.etatLettres(d), a = d.asso || {};
    var toutes = C.COMMUNES_ZONE.concat(L.communesAjoutees).slice().sort(function (x, y) { return x.nom.localeCompare(y.nom, 'fr'); });
    return '<div class="carte form"><h3>Autour de quelles communes</h3><ul class="liste-simple">' + L.centres.map(function (i) { var c = C.communeParCode(d, i); return '<li><span>' + esc(c ? c.nom + ' (' + c.dep + ')' : i) + '</span>' + (L.centres.length > 1 ? '<button class="btn petit" data-act="v119-centre-retirer" data-id="' + i + '">Retirer</button>' : '') + '</li>'; }).join('') + '</ul>' +
      '<div class="v114-ligne"><div class="champ"><label for="v119-centre">Ajouter une commune de départ</label><select id="v119-centre">' + toutes.filter(function (c) { return L.centres.indexOf(c.insee) < 0; }).map(function (c) { return '<option value="' + c.insee + '">' + esc(c.nom + ' (' + c.dep + ')') + '</option>'; }).join('') + '</select></div><button class="btn" data-act="v119-centre-ajouter">Ajouter</button></div>' +
      '<div class="ligne2"><div class="champ"><label for="v119-rayon">Rayon (km, à vol d’oiseau)</label><input id="v119-rayon" data-r="lettres.rayon" inputmode="numeric" value="' + r.rayon + '"><small class="aide">La liste fournie couvre environ 40 km autour de Châteauneuf-Miravail, Montfroc et Séderon.</small></div>' +
      '<div class="champ"><label for="v119-relance">Relancer après (jours sans réponse)</label><input id="v119-relance" data-r="lettres.relanceJours" inputmode="numeric" value="' + r.relanceJours + '"></div></div>' +
      (AN ? '<h3>Élargir la liste</h3><p class="compte">Ajoute toutes les communes d’un département depuis l’annuaire officiel (geo.api.gouv.fr).</p><div class="v114-ligne"><div class="champ"><label for="v119-dep-ajout">Département</label><input id="v119-dep-ajout" placeholder="ex. 13" maxlength="3"></div><button class="btn" data-act="v119-dep-charger">Charger</button></div>' : '') +
      '<h3>En-tête des lettres</h3><p class="compte">' + esc([a.nom, a.adresse, [a.cp, a.ville].filter(Boolean).join(' '), a.tel, a.mail].filter(Boolean).join(' · ')) + '</p>' +
      (a.ville ? '' : '<p class="alerte warn">L’adresse de l’association n’est pas remplie : les mairies répondent plus volontiers à une adresse postale.</p>') +
      '<div class="btns"><button class="btn" data-act="v119-asso">Modifier dans Réglages › Association</button></div></div>';
  }

  function vue() {
    var o = O.onglets('lettres', [['mairies', 'Mairies'], ['ecrire', 'Écrire'], ['suivi', 'Suivi'], ['gites', 'Gîtes privés'], ['reglages', 'Réglages']]);
    var s = O.sous('lettres', 'mairies');
    if (LV.gmail === null && GS && GS.statut) { LV.gmail = false; GS.statut().then(function (x) { LV.gmail = !!(x && x.mail); if (LV.gmail && U.etat.vue === 'lettres' && U.etat.sous.lettres === 'ecrire') U.rendre(); }, function () {}); }
    return o + (s === 'ecrire' ? ongletEcrire() : s === 'suivi' ? ongletSuivi() : s === 'gites' ? ongletGites() : s === 'reglages' ? ongletReglages() : ongletMairies());
  }
  function apres(z) {
    var dep = z.querySelector('#v119-dep'); if (dep) dep.onchange = function () { LV.dep = dep.value; U.rendre(); };
    var st = z.querySelector('#v119-statut'); if (st) st.onchange = function () { LV.statut = st.value; U.rendre(); };
    var ch = z.querySelector('#v119-cherche'); if (ch) { var t; ch.oninput = function () { clearTimeout(t); t = setTimeout(function () { LV.recherche = ch.value; U.rendre(); var c = document.getElementById('v119-cherche'); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }, 350); }; }
    var md = z.querySelector('#v119-modele'); if (md) md.onchange = function () { LV.modele = md.value; U.rendre(); };
    var my = z.querySelector('#v119-moyen'); if (my) my.onchange = function () { LV.moyen = my.value; };
    z.querySelectorAll('[data-p]').forEach(function (el) { var t2; el.oninput = function () { params()[el.dataset.p] = el.value; clearTimeout(t2); t2 = setTimeout(function () { var a = document.activeElement, id = a && a.id, pos = a && a.selectionStart; U.rendre(); var n = id && document.getElementById(id); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }, 600); }; });
  }
  U.ajouterVue('lettres', 'Lettres aux mairies', vue, apres);

  /* ---------- PDF des lettres (jsPDF, une page par lettre) ---------- */
  var LOGO = {url: '', ratio: 1};
  (function () { try { var im = new Image(); im.onload = function () { try { var c = document.createElement('canvas'), k = Math.min(1, 300 / Math.max(im.width, im.height)); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); LOGO.url = c.toDataURL('image/jpeg', 0.9); LOGO.ratio = c.width / c.height; } catch (e) {} }; im.src = 'logo-association.png'; } catch (e) {} })();
  function pdfTxt(t) { return String(t).replace(/²/g, '2').replace(/³/g, '3').replace(/[\u00a0\u202f]/g, ' ').replace(/…/g, '...'); }
  V.pdfLettres = function (liste) {
    var J = window.jspdf && window.jspdf.jsPDF; if (!J) return null;
    liste = liste.map(function (L) { var c = {}; Object.keys(L).forEach(function (k) { var v = L[k]; c[k] = typeof v === 'string' ? pdfTxt(v) : Array.isArray(v) ? v.map(function (x) { return typeof x === 'string' ? pdfTxt(x) : x; }) : v; }); return c; });
    var doc = new J({unit: 'mm', format: 'a4'}), M = 20, W = 210 - 2 * M;
    liste.forEach(function (L, n) {
      if (n) doc.addPage();
      var y = 18;
      if (window.CarnetV132 && CDS.coordonneesImprimes(CarnetUI.donnees()).actif) {
        y = CarnetV132.entetePDF(doc, {x: M, y: 14, largeur: 82, sansTrait: true});
        doc.setFont('helvetica', 'normal'); doc.setFontSize(11); L.destinataire.forEach(function (t, i) { doc.text(t, 110, 52 + i * 5.2); });
        y = Math.max(y, 52 + L.destinataire.length * 5.2) + 10;
      } else {
      if (LOGO.url) { var h = 22, w = Math.min(40, h * LOGO.ratio); doc.addImage(LOGO.url, 'JPEG', M, y, w, w / LOGO.ratio); y += w / LOGO.ratio + 4; }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(46, 90, 70); doc.text(L.expediteur[0], M, y); doc.setTextColor(0);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); L.expediteur.slice(1).forEach(function (t, i) { doc.text(t, M, y + 5 + i * 4.3); });
      doc.setFontSize(11); L.destinataire.forEach(function (t, i) { doc.text(t, 110, 52 + i * 5.2); });
      y = Math.max(y + 5 + L.expediteur.length * 4.3, 52 + L.destinataire.length * 5.2) + 10;
      }
      doc.text(L.lieuDate, 210 - M, y, {align: 'right'}); y += 10;
      doc.setFont('helvetica', 'bold'); doc.splitTextToSize('Objet : ' + L.objet, W).forEach(function (t) { doc.text(t, M, y); y += 5.5; }); doc.setFont('helvetica', 'normal'); y += 4;
      var lignes = [L.appel, ''].concat(L.corps.split('\n')).concat(['', L.formule]);
      lignes.forEach(function (p) { if (!p.trim()) { y += 3; return; } doc.splitTextToSize(p, W).forEach(function (t) { if (y > 272) { doc.addPage(); y = 25; } doc.text(t, M, y); y += 5.3; }); });
      y += 8; if (y > 262) { doc.addPage(); y = 25; }
      L.signature.forEach(function (t, i) { doc.setFont('helvetica', i ? 'normal' : 'bold'); doc.text(t, 125, y + i * 5.3); });
    });
    return doc;
  };
  function nomFichier(L) { return 'Lettre ' + (L.commune || 'gite').replace(/[^\wÀ-ÿ -]/g, '') + ' ' + O.auj(); }

  /* ---------- Annuaire ---------- */
  function majMairie(insee) {
    var d = D(), c = C.communeParCode(d, insee); if (!c || !AN) return Promise.resolve(false);
    return AN.mairie({insee: insee, nom: c.nom}).then(function (r) {
      if (!r || !r.ok) throw new Error((r && r.erreur) || 'Annuaire indisponible');
      var f = C.choisirFicheMairie(r.enregistrements, insee, c.nom); if (!f) return false;
      var garde = {}; Object.keys(f).forEach(function (k) { if (f[k]) garde[k] = f[k]; }); garde.depuisAnnuaire = true;
      O.modifier(function (dd) { C.majMairie(dd, insee, garde, O.auj()); });
      return true;
    });
  }
  function excel(type) { if (!O.horsCadre() || !window.CarnetV114 || !CarnetV114.fichier) return; try { CarnetV114.telecharger(CarnetV114.fichier(C.tableauExcel(D(), type, {dep: LV.dep}, O.auj()))); } catch (e) { O.toast(e.message, 'bad'); } }
  function ecrireA(cible, modele, extra) {
    LV.mairies = {}; LV.gites = {}; if (cible.type === 'gite') LV.gites[cible.id] = true; else LV.mairies[cible.insee] = true;
    LV.modele = modele || (cible.type === 'gite' ? 'gitePrive' : LV.modele === 'gitePrive' ? 'cours' : LV.modele); LV.apercu = 0;
    if (extra) Object.assign(params(), extra);
    O.fermerDetail(); U.etat.sous.lettres = 'ecrire'; U.aller('lettres'); U.rendre();
  }

  U.ajouterActions({
    'v119-cocher': function (el) { LV.mairies[el.dataset.id] = el.checked; U.rendre(); },
    'v119-cocher-gite': function (el) { LV.gites[el.dataset.id] = el.checked; U.rendre(); },
    'v119-tout': function () { var l = C.communesProches(D(), {dep: LV.dep, statut: LV.statut, recherche: LV.recherche}), tous = l.length && l.every(function (c) { return LV.mairies[c.insee]; }); l.forEach(function (c) { LV.mairies[c.insee] = !tous; }); U.rendre(); },
    'v119-vers-ecrire': function () { LV.apercu = 0; U.etat.sous.lettres = 'ecrire'; U.rendre(); },
    'v119-aller': function (el) { U.etat.sous.lettres = el.dataset.s; U.rendre(); },
    'v119-fiche': function (el) { var c = C.communeParCode(D(), el.dataset.id); if (c) O.ouvrirDetail('Mairie de ' + c.nom, ficheMairie(c.insee)); },
    'v119-mairie-enregistrer': function (el) { var z = document.querySelector('.v119-form-mairie'), v = z && O.lireForm(z); if (!v) return; if (O.modifier(function (d) { C.majMairie(d, el.dataset.id, v, O.auj()); }, 'Mairie enregistrée')) O.fermerDetail(); },
    'v119-maj-une': function (el) {
      if (!AN) return O.toast('Dans l’application seulement (Internet)', 'info');
      el.disabled = true; el.textContent = 'Recherche…';
      majMairie(el.dataset.id).then(function (ok) { O.toast(ok ? 'Coordonnées mises à jour' : 'Mairie introuvable dans l’annuaire', ok ? 'ok' : 'warn'); var c = C.communeParCode(D(), el.dataset.id); if (c) O.ouvrirDetail('Mairie de ' + c.nom, ficheMairie(c.insee)); }, function (e) { O.toast(e.message, 'bad'); el.disabled = false; el.textContent = 'Depuis l’annuaire'; });
    },
    'v119-maj-cochees': function () {
      if (!AN) return O.toast('La mise à jour depuis l’annuaire se fait dans l’application (Internet)', 'info');
      var l = Object.keys(LV.mairies).filter(function (k) { return LV.mairies[k]; });
      if (!l.length) l = C.communesProches(D(), {dep: LV.dep, statut: LV.statut, recherche: LV.recherche}).map(function (c) { return c.insee; });
      if (l.length > 40 && !confirm('Mettre à jour ' + l.length + ' mairies ? Cela prend environ ' + Math.ceil(l.length / 2) + ' secondes.')) return;
      LV.majEnCours = true; U.rendre(); var i = 0, ok = 0, ko = 0;
      (function suivant() {
        if (i >= l.length) { LV.majEnCours = false; U.rendre(); return O.toast(ok + ' mairie(s) mise(s) à jour' + (ko ? ', ' + ko + ' non trouvée(s)' : ''), ko ? 'warn' : 'ok'); }
        majMairie(l[i++]).then(function (x) { if (x) ok++; else ko++; setTimeout(suivant, 250); }, function (e) { LV.majEnCours = false; U.rendre(); O.toast(e.message + ' (' + ok + ' faite(s))', 'bad'); });
      })();
    },
    'v119-ecrire-une': function (el) { ecrireA({type: 'mairie', insee: el.dataset.id}); },
    'v119-lien': function (el) { ouvrirUrl(el.dataset.u); },
    'v119-excel-mairies': function () { excel('mairies'); },
    'v119-excel-demandes': function () { excel('demandes'); },
    'v119-retirer': function (el) { if (el.dataset.t === 'gite') LV.gites[el.dataset.id] = false; else LV.mairies[el.dataset.id] = false; LV.apercu = 0; U.rendre(); },
    'v119-apercu': function (el) { LV.apercu = +el.dataset.i || 0; U.rendre(); },
    'v119-params-garder': function () { var p = params(); O.modifier(function (d) { var L = C.etatLettres(d); L.params = {}; Object.keys(p).forEach(function (k) { if (k !== 'message' && k !== 'dateDemande') L.params[k] = String(p[k]).slice(0, 300); }); }, 'Valeurs gardées pour les prochaines lettres'); },
    'v119-modele-modifier': function () { O.ouvrirDetail('Modèle — ' + C.modeleLettre(D(), LV.modele).titre, formModele()); },
    'v119-modele-enregistrer': function () { var z = document.querySelector('.v119-form-modele'), v = z && O.lireForm(z); if (!v) return; if (O.modifier(function (d) { C.enregistrerModeleLettre(d, LV.modele, v.objet, v.corps); }, 'Modèle enregistré')) O.fermerDetail(); },
    'v119-modele-retablir': function () { if (O.modifier(function (d) { C.retablirModeleLettre(d, LV.modele); }, 'Texte d’origine remis')) O.fermerDetail(); },
    'v119-pdf': function () {
      if (!O.horsCadre()) return; var x; try { x = lettres(); } catch (e) { return O.toast(e.message, 'bad'); }
      var doc = V.pdfLettres(x.map(function (z) { return z.l; }));
      if (doc && S && S.exports && S.exports.telecharger) S.exports.telecharger((x.length === 1 ? nomFichier(x[0].l) : 'Lettres ' + x.length + ' destinataires ' + O.auj()) + '.pdf', doc.output('blob'));
      else if (S && S.exports) S.exports.exporterPDF('lettres', x[0].l.objet, x.map(function (z) { return {texte: z.l.destinataire.join('\n') + '\n\n' + z.l.lieuDate + '\nObjet : ' + z.l.objet + '\n\n' + C.texteLettre(z.l)}; }));
    },
    'v119-copier': function () { try { var x = lettres(), L = x[Math.min(LV.apercu, x.length - 1)].l; O.copier('Objet : ' + L.objet + '\n\n' + C.texteLettre(L), 'Lettre copiée'); } catch (e) { O.toast(e.message, 'bad'); } },
    'v119-mailto': function (el) { var x = lettres()[+el.dataset.i]; if (!x || !x.mail) return; ouvrirUrl('mailto:' + encodeURIComponent(x.mail) + '?subject=' + encodeURIComponent(x.l.objet) + '&body=' + encodeURIComponent(C.texteLettre(x.l))); },
    'v119-gmail': function (b) {
      if (!GS || !GS.envoyerMail) return; var x = lettres().filter(function (z) { return z.mail; }); if (!x.length) return;
      if (!confirm('Envoyer ' + x.length + ' mail(s), un par destinataire, avec la lettre en PDF ?')) return;
      b.disabled = true; b.textContent = 'Envoi…'; var i = 0, faits = [];
      var fin = function (err) {
        if (faits.length) O.modifier(function (d) { faits.forEach(function (z) { C.nouvelleDemande(d, {cible: z.cible, modele: LV.modele, objet: z.l.objet, moyen: 'mail'}, O.auj()); }); });
        faits.forEach(function (z) { if (z.cible.type === 'gite') LV.gites[z.cible.id] = false; else LV.mairies[z.cible.insee] = false; });
        O.toast(faits.length + ' mail(s) envoyé(s) et noté(s) dans le suivi' + (err ? ' — ' + err : ''), err ? 'bad' : 'ok'); U.rendre();
      };
      (function suivant() {
        if (i >= x.length) return fin('');
        var z = x[i++], doc = V.pdfLettres([z.l]), b64 = doc ? doc.output('datauristring').split(',')[1] : '';
        GS.envoyerMail({destinataires: [z.mail], sujet: z.l.objet, texte: C.texteLettre(z.l), pieces: b64 ? [{nom: nomFichier(z.l) + '.pdf', base64: b64}] : []}).then(function (r) { if (r && r.ok) { faits.push(z); suivant(); } else fin((r && r.erreur) || 'Envoi impossible'); }, function (e) { fin(e.message); });
      })();
    },
    'v119-ia': function () { var x = lettres(), L = x[Math.min(LV.apercu, x.length - 1)].l; O.demanderIA(C.promptLettreIA(L, ''), 'v119-ia-zone'); setTimeout(function wait() { var z = document.getElementById('v119-ia-zone'); if (z && z.dataset.texte && !z.querySelector('.v119-ia-btn')) z.insertAdjacentHTML('beforeend', '<div class="btns v119-ia-btn"><button class="btn" data-act="v119-ia-garder">Utiliser ce texte comme modèle</button></div>'); else if (z && !z.dataset.texte) setTimeout(wait, 800); }, 800); },
    'v119-ia-garder': function () { var z = document.getElementById('v119-ia-zone'); if (!z || !z.dataset.texte) return; var m = C.modeleLettre(D(), LV.modele); O.modifier(function (d) { C.enregistrerModeleLettre(d, LV.modele, m.objet, z.dataset.texte); }, 'Texte de l’assistant gardé comme modèle (modifiable, retour possible au texte d’origine)'); },
    'v119-noter': function () {
      var x; try { x = lettres(); } catch (e) { return O.toast(e.message, 'bad'); }
      if (O.modifier(function (d) { x.forEach(function (z) { C.nouvelleDemande(d, {cible: z.cible, modele: LV.modele, objet: z.l.objet, moyen: LV.moyen}, O.auj()); }); }, x.length + ' demande(s) notée(s) dans le suivi')) { LV.mairies = {}; LV.gites = {}; U.etat.sous.lettres = 'suivi'; U.rendre(); }
    },
    'v119-demande': function (el) { var h = ficheDemande(el.dataset.id); if (h) O.ouvrirDetail('Demande', h); },
    'v119-demande-enregistrer': function (el) {
      var z = document.querySelector('.v119-form-demande'), v = z && O.lireForm(z); if (!v) return;
      if (O.modifier(function (d) { C.majDemande(d, el.dataset.id, {statut: v.statut, reponse: v.reponse || '', note: v.note, proposition: {nom: v.p_nom, adresse: v.p_adresse, capacite: v.p_capacite, prix: v.p_prix, unite: v.p_unite, note: v.p_note}}); }, 'Demande enregistrée')) O.ouvrirDetail('Demande', ficheDemande(el.dataset.id));
    },
    'v119-relance-noter': function (el) { if (O.modifier(function (d) { C.noterRelance(d, el.dataset.id, O.auj()); }, 'Relance notée')) O.ouvrirDetail('Demande', ficheDemande(el.dataset.id)); },
    'v119-relance-ecrire': function (el) { var x = C.parId(D().demandesLieux, el.dataset.id); if (x) ecrireA(x.cible, 'relance', {dateDemande: x.date, objetDemande: x.objet}); },
    'v119-merci': function (el) { var x = C.parId(D().demandesLieux, el.dataset.id); if (x) ecrireA(x.cible, 'merci', {proposition: x.proposition && x.proposition.nom ? 'la mise à disposition de « ' + x.proposition.nom + ' »' : 'votre proposition'}); },
    'v119-demande-supprimer': function (el) { if (!confirm('Supprimer cette demande du suivi ?')) return; if (O.modifier(function (d) { C.supprimerDemande(d, el.dataset.id); }, 'Demande supprimée')) O.fermerDetail(); },
    'v119-lieu-planning': function (el) { var r; if (O.modifier(function (d) { r = C.creerLieuDepuisDemande(d, el.dataset.id, 'planning'); }, 'Lieu ajouté au planning')) O.ouvrirDetail('Demande', ficheDemande(el.dataset.id)); },
    'v119-lieu-stage': function (el) { var s = document.getElementById('v119-stage'); if (!s) return; if (O.modifier(function (d) { C.creerLieuDepuisDemande(d, el.dataset.id, 'stage', s.value); }, 'Lieu ajouté à l’organisation du stage')) O.ouvrirDetail('Demande', ficheDemande(el.dataset.id)); },
    'v119-gite': function (el) { var g = C.parId(D().gitesPrives || [], el.dataset.id); if (g) O.ouvrirDetail(g.nom, formGite(g)); },
    'v119-gite-ajouter': function () { O.ouvrirDetail('Nouveau gîte', formGite()); },
    'v119-gite-enregistrer': function (el) { var z = document.querySelector('.v119-form-gite'), v = z && O.lireForm(z); if (!v) return; var id = el.dataset.id; if (O.modifier(function (d) { if (id) C.modifierGite(d, id, v); else C.ajouterGite(d, v); }, 'Gîte enregistré')) O.fermerDetail(); },
    'v119-gite-supprimer': function (el) { if (!confirm('Supprimer ce gîte ?')) return; if (O.modifier(function (d) { C.supprimerGite(d, el.dataset.id); }, 'Gîte supprimé')) { LV.gites[el.dataset.id] = false; O.fermerDetail(); } },
    'v119-centre-ajouter': function () { var s = document.getElementById('v119-centre'); if (!s || !s.value) return; O.modifier(function (d) { C.choisirCentres(d, C.etatLettres(d).centres.concat([s.value])); }, 'Commune de départ ajoutée'); },
    'v119-centre-retirer': function (el) { O.modifier(function (d) { C.choisirCentres(d, C.etatLettres(d).centres.filter(function (i) { return i !== el.dataset.id; })); }, 'Commune de départ retirée'); },
    'v119-dep-charger': function (b) {
      var i = document.getElementById('v119-dep-ajout'), dep = i && i.value.trim().toUpperCase().padStart(2, '0'); if (!AN || !dep) return;
      b.disabled = true; b.textContent = 'Chargement…';
      AN.communes(dep).then(function (r) { b.disabled = false; b.textContent = 'Charger'; if (!r || !r.ok) return O.toast((r && r.erreur) || 'Annuaire indisponible', 'bad'); var n = 0; O.modifier(function (d) { n = C.ajouterCommunesAnnuaire(d, C.lireGeoCommunes(r.communes)); }); O.toast(n + ' commune(s) ajoutée(s)', n ? 'ok' : 'info'); });
    },
    'v119-asso': function () { U.etat.sous.reglages = 'general'; U.aller('reglages'); U.rendre(); }
  });

  /* Pastille : relances à faire */
  V.relances = function () { try { return C.relancesAFaire(D(), O.auj()).length; } catch (e) { return 0; } };
  function pastille() { var p = document.getElementById('past-let'); if (!p) return; var n = V.relances(); p.hidden = !n; p.textContent = n; p.title = n + ' demande(s) à relancer'; }
  V.pastille = pastille;
  var obs = new MutationObserver(pastille);
  function brancher() { var z = document.getElementById('vue'); if (z) obs.observe(z, {childList: true}); pastille(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher); else brancher();
})();
