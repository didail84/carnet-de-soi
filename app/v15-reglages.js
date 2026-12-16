/*
 * Un chemin vers Soi — écrans de la version 1.5 (partie 2) : la zone Réglages et l'application des réglages
 * ------------------------------------------------------------------
 * Onglets : Association et tarifs (écran d'origine), Apparence, Accueil, Impression et scan, Cours et cartes,
 * Rappels, Documents PDF, Mode « en cours », Sauvegarde et sécurité, Raccourcis clavier, Remise à zéro.
 * Une recherche retrouve n'importe quel réglage par son nom.
 */
(function () {
  'use strict';
  var U = window.CarnetUI, V = window.CarnetV15; if (!U || !V) return;
  var O = U.outils, esc = O.esc, S = window.Socle, M = window.carnetMateriel || null;
  var D = function () { return U.donnees(); };
  var R = function () { return CDS.reglages(D()); };
  function val(chemin) { var p = chemin.split('.'); return R()[p[0]][p[1]]; }

  V.ONGLETS = [['general', 'Association et tarifs'], ['apparence', 'Apparence'], ['accueil', 'Accueil'], ['impression', 'Impression et scan'], ['cours', 'Cours et cartes'], ['rappels', 'Rappels'], ['documents', 'Documents PDF'], ['encours', 'Mode « en cours »'], ['calendrier', 'Calendrier et agenda'], ['sauvegarde', 'Sauvegarde et sécurité'], ['raccourcis', 'Raccourcis clavier'], ['rubriques', 'Rubriques affichées'], ['remise', 'Remise à zéro']];
  /* [onglet, chemin, libellé, aide, type particulier] */
  var SPEC = [
    ['apparence', 'apparence.theme', 'Thème', 'Clair, sombre, ou comme l’ordinateur.'],
    ['apparence', 'apparence.couleur', 'Couleur principale', 'Couleur des boutons, onglets et titres.', 'couleurs'],
    ['apparence', 'apparence.texte', 'Taille du texte', 'De 80 à 150 %. Raccourcis : Ctrl + et Ctrl −.', 'range'],
    ['apparence', 'apparence.police', 'Police du texte', ''],
    ['apparence', 'apparence.titres', 'Police des titres', 'À empattements, comme sur le site de l’association.'],
    ['apparence', 'apparence.densite', 'Densité', 'Compacte : plus de lignes à l’écran.'],
    ['apparence', 'apparence.replier', 'Sections repliables (flèches fleurs)', 'Permet de replier les cartes et les sections.'],
    ['apparence', 'apparence.flecheGrande', 'Flèche des grandes sections', '', 'fleche'],
    ['apparence', 'apparence.flechePetite', 'Flèche des petites sections', '', 'fleche'],
    ['apparence', 'apparence.animations', 'Animations', 'Ouvertures en douceur ; à couper sur un ordinateur lent.'],
    ['apparence', 'apparence.contraste', 'Contraste renforcé', 'Textes plus foncés, bordures plus marquées.'],
    ['apparence', 'apparence.defilement', 'Barres de défilement', 'Haut-bas et gauche-droite. Maj + molette fait défiler de gauche à droite.'],
    ['apparence', 'apparence.defilementToujours', 'Barres de défilement toujours visibles', 'Sinon elles apparaissent quand le contenu dépasse.'],
    ['accueil', 'accueil.demarrage', 'Écran au démarrage', ''],
    ['accueil', 'accueil.cartes', 'Cartes de l’accueil', 'Cochez celles à afficher et réglez leur ordre.', 'cartes'],
    ['accueil', 'accueil.photoId', 'Photo du bandeau', 'Une photo de la vallée, d’un cours… (sinon un paysage dessiné).', 'photo'],
    ['accueil', 'accueil.phrases', 'Phrases du jour', 'Une phrase par ligne ; elles tournent chaque jour.', 'phrases'],
    ['impression', 'impression.imprimante', 'Imprimante habituelle', 'Laissez vide pour choisir à chaque impression.', 'imprimante'],
    ['impression', 'impression.format', 'Format du papier', ''],
    ['impression', 'impression.orientation', 'Orientation', ''],
    ['impression', 'impression.marges', 'Marges (mm)', 'De 0 à 30 mm.'],
    ['impression', 'impression.copies', 'Nombre de copies', ''],
    ['impression', 'impression.couleur', 'Imprimer en couleur', 'Sinon en noir et blanc (économise l’encre).'],
    ['impression', 'impression.entete', 'En-tête (nom de l’association et date)', ''],
    ['impression', 'impression.pied', 'Numéros de page', ''],
    ['impression', 'scan.type', 'Scan : couleur', 'Noir et blanc pour les textes, couleur pour les photos.'],
    ['impression', 'scan.qualite', 'Scan : qualité (points par pouce)', '200 suffit pour un document ; 300 pour une photo.', 'qualite'],
    ['impression', 'scan.ameliorer', 'Scan : améliorer l’image', ''],
    ['impression', 'scan.rangement', 'Scan : où ranger', ''],
    ['cours', 'cours.duree', 'Durée d’un nouveau cours (min)', ''],
    ['cours', 'cours.places', 'Places d’un nouveau cours', ''],
    ['cours', 'cours.moisSaison', 'Début de la saison', 'Les adhésions et les statistiques suivent ce mois.', 'mois'],
    ['rappels', 'rappels.stage', 'Rappel avant un stage', ''],
    ['rappels', 'rappels.stageJours', 'Combien de jours avant le stage', '0 = le jour même.'],
    ['rappels', 'rappels.carte', 'Carte de séances presque finie', ''],
    ['rappels', 'rappels.carteSeuil', 'Prévenir quand il reste … séance(s)', ''],
    ['rappels', 'rappels.adhesion', 'Adhésion à renouveler', ''],
    ['rappels', 'rappels.essai', 'Relance après une séance d’essai', ''],
    ['rappels', 'rappels.essaiMin', 'Relancer à partir de … jours', ''],
    ['rappels', 'rappels.essaiMax', 'Jusqu’à … jours après l’essai', ''],
    ['rappels', 'rappels.attente', 'Place libérée (liste d’attente)', ''],
    ['rappels', 'rappels.anniversaire', 'Anniversaires des adhérents', 'Un petit message prêt le jour J (date de naissance dans la fiche).'],
    ['rappels', 'rappels.signature', 'Signature des messages', 'Par défaut : le nom de la responsable.'],
    ['documents', 'documents.couleur', 'Couleur des titres et bandeaux', '', 'color'],
    ['documents', 'documents.police', 'Police des textes', ''],
    ['documents', 'documents.logoId', 'Logo', 'Affiché en haut des PDF (relevés, séances, défis, diaporama…). Sans image choisie : le logo de l’association (l’arbre).', 'logo'],
    ['documents', 'documents.mentions', 'Mentions en bas de page', 'Ex. : association loi 1901, n° RNA, adresse.', 'textarea'],
    ['encours', 'enCours.voix', 'Voix de lecture', 'Voix françaises installées sur l’ordinateur.', 'voix'],
    ['encours', 'enCours.vitesse', 'Vitesse de lecture', 'Plus lent pour une relaxation.', 'range'],
    ['encours', 'enCours.gong', 'Son du gong', '', 'gong'],
    ['encours', 'enCours.volume', 'Volume du gong', '', 'range'],
    ['encours', 'enCours.inspire', 'Cohérence cardiaque : inspiration (s)', '5 s / 5 s est le rythme habituel (6 respirations par minute).'],
    ['encours', 'enCours.expire', 'Cohérence cardiaque : expiration (s)', 'Une expiration plus longue (4 s / 6 s) apaise davantage.'],
    ['encours', 'enCours.coherenceMin', 'Cohérence cardiaque : durée (min)', ''],
    ['calendrier', 'calendrier.vue', 'Affichage du calendrier à l’ouverture', 'Jour, semaine ou mois.'],
    ['calendrier', 'calendrier.heureDebut', 'Le calendrier commence à … h', ''],
    ['calendrier', 'calendrier.heureFin', 'Le calendrier finit à … h', ''],
    ['calendrier', 'calendrier.weekend', 'Afficher le samedi et le dimanche', ''],
    ['calendrier', 'calendrier.vitesse', 'Vitesse moyenne sur la route (km/h)', 'Pour calculer le temps de trajet des séances à domicile (à partir des km aller-retour).'],
    ['calendrier', 'calendrier.margeLieux', 'Temps minimum entre deux lieux différents (min)', 'Signalé si deux rendez-vous dans des lieux différents sont trop rapprochés.'],
    ['calendrier', 'calendrier.dureeCreneau', 'Durée d’un cours particulier proposé (min)', 'Pour la liste des disponibilités.'],
    ['calendrier', 'calendrier.couleurCours', 'Couleur des cours collectifs', '', 'color'],
    ['calendrier', 'calendrier.couleurIndividuel', 'Couleur des accompagnements', '', 'color'],
    ['calendrier', 'calendrier.couleurStage', 'Couleur des stages et ateliers', '', 'color'],
    ['calendrier', 'calendrier.couleurFormation', 'Couleur des formations que je donne', '', 'color'],
    ['calendrier', 'calendrier.couleurSuivie', 'Couleur des formations que je suis', '', 'color'],
    ['calendrier', 'agenda.fournisseur', 'Agenda à relier', 'Google Agenda ou Outlook : vos rendez-vous y sont recopiés tout seuls.'],
    ['calendrier', 'agenda.noms', 'Mettre le nom des personnes dans l’agenda', 'Sinon : « Séance individuelle » (conseillé si l’agenda est partagé, par exemple avec FamilyWall).'],
    ['calendrier', 'agenda.auto', 'Tenir l’agenda à jour automatiquement', 'Après chaque changement et toutes les 15 minutes.'],
    ['calendrier', 'agenda.lireOccupe', 'Tenir compte de mes moments occupés dans l’agenda', 'Pour les chevauchements et les disponibilités (seules les heures sont lues, jamais le contenu).'],
    ['calendrier', 'agenda.jours', 'Envoyer les rendez-vous des … prochains jours', 'De 14 à 365 jours.'],
    ['sauvegarde', 'sauvegarde.frequence', 'Sauvegarde automatique toutes les … minutes', 'S’il y a eu des changements.', 'frequence']
  ];
  SPEC.unshift(['apparence', 'apparence.mode', 'Mode d’affichage', 'Simple : 6 rubriques et de gros boutons. Complet : toutes les rubriques.'], ['apparence', 'apparence.bulles', 'Bulles d’aide au survol des boutons', 'Une petite explication apparaît quand la souris reste sur un bouton (ou en appuyant longtemps sur une tablette).'], ['apparence', 'aide.contact', 'E-mail de la personne qui vous aide', 'Utilisé par le bouton « Besoin d’aide ? ».'], ['apparence', 'aide.whatsapp', 'WhatsApp de la personne qui vous aide', 'Numéro de portable (ex. : 06 12 34 56 78), utilisé par « Besoin d’aide ? ». Vide : celui fourni avec le logiciel.']);
  V.SPEC = SPEC;
  var MOIS = ['', 'janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

  /* ---------- Une ligne de réglage ---------- */
  function ligne(sp) {
    var c = sp[1], v = val(c), t = sp[4], ch = CDS.CHOIX_REGLAGES[c], b = CDS.BORNES_REGLAGES[c], ctl = '', id = 'rg-' + c.replace('.', '-');
    var aide = sp[3] ? '<small class="compte">' + esc(sp[3]) + '</small>' : '';
    if (t === 'couleurs') ctl = '<div class="rg-couleurs">' + Object.keys(CDS.COULEURS).map(function (k) { var x = CDS.COULEURS[k]; return '<button type="button" class="rg-pastille' + (k === v ? ' actif' : '') + '" data-act="v15r-valeur" data-c="' + c + '" data-v="' + k + '" style="--p:' + x.accent + '" title="' + esc(x.nom) + '" aria-pressed="' + (k === v) + '"><span></span>' + esc(x.nom) + '</button>'; }).join('') + '</div>';
    else if (t === 'fleche') ctl = '<div class="rg-fleches">' + Object.keys(CDS.FLECHES).map(function (k) { return '<button type="button" class="rg-fleche' + (k === v ? ' actif' : '') + '" data-act="v15r-valeur" data-c="' + c + '" data-v="' + k + '" aria-pressed="' + (k === v) + '"><span class="fl-btn ' + (c === 'apparence.flecheGrande' ? 'grande' : 'petite') + ' ouvert">' + V.FLEURS[k] + '</span><span class="fl-btn ' + (c === 'apparence.flecheGrande' ? 'grande' : 'petite') + '">' + V.FLEURS[k] + '</span>' + esc(CDS.FLECHES[k]) + '</button>'; }).join('') + '</div>';
    else if (t === 'range') { var st = b[2] < 1 ? b[2] : 1; ctl = '<div class="rg-range"><input type="range" id="' + id + '" data-r="' + c + '" min="' + b[0] + '" max="' + b[1] + '" step="' + (c === 'apparence.texte' ? 5 : st) + '" value="' + v + '"><output>' + affiche(c, v) + '</output></div>'; }
    else if (t === 'mois') ctl = '<select id="' + id + '" data-r="' + c + '">' + MOIS.slice(1).map(function (m, i) { return '<option value="' + (i + 1) + '"' + (+v === i + 1 ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select>';
    else if (t === 'qualite') ctl = '<select id="' + id + '" data-r="' + c + '">' + [150, 200, 300, 400, 600].map(function (q) { return '<option value="' + q + '"' + (+v === q ? ' selected' : '') + '>' + q + ' ppp' + (q === 200 ? ' (conseillé)' : '') + '</option>'; }).join('') + '</select>';
    else if (t === 'frequence') ctl = '<select id="' + id + '" data-r="' + c + '">' + [5, 10, 15, 30].map(function (q) { return '<option value="' + q + '"' + (+v === q ? ' selected' : '') + '>' + q + ' minutes</option>'; }).join('') + '</select>';
    else if (t === 'imprimante') ctl = '<select id="' + id + '" data-r="' + c + '" data-imprimantes><option value="">Choisir à chaque impression</option>' + (v ? '<option value="' + esc(v) + '" selected>' + esc(v) + '</option>' : '') + '</select>' + (M ? '' : '<small class="compte">La liste des imprimantes n’existe que dans l’application.</small>');
    else if (t === 'voix') ctl = '<select id="' + id + '" data-r="' + c + '" data-voix><option value="">Voix française par défaut</option>' + (v ? '<option value="' + esc(v) + '" selected>' + esc(v) + '</option>' : '') + '</select><button type="button" class="btn petit" data-act="v15r-ecouter-voix">Écouter</button>';
    else if (t === 'gong') ctl = '<select id="' + id + '" data-r="' + c + '">' + O.options(ch, v) + '</select><button type="button" class="btn petit" data-act="v15r-gong">Écouter</button>';
    else if (t === 'color') ctl = '<input type="color" id="' + id + '" data-r="' + c + '" value="' + esc(v) + '">';
    else if (t === 'textarea') ctl = '<textarea id="' + id + '" data-r="' + c + '" rows="3">' + esc(v) + '</textarea>';
    else if (t === 'phrases') ctl = '<textarea id="' + id + '" data-r="' + c + '" data-liste rows="8">' + esc(v.join('\n')) + '</textarea><button type="button" class="btn petit" data-act="v15r-phrases-defaut">Remettre les phrases d’origine</button>';
    else if (t === 'cartes') { var cach = val('accueil.cachees'); ctl = '<ul class="rg-ordre">' + v.map(function (k, i) { return '<li><label class="coche"><input type="checkbox" data-act="v15r-carte" data-k="' + k + '"' + (cach.indexOf(k) < 0 ? ' checked' : '') + '> ' + esc(CDS.CARTES_ACCUEIL[k]) + '</label><span class="btns">' + (i ? '<button type="button" class="btn petit" data-act="v15r-ordre" data-k="' + k + '" data-d="-1" title="Monter">↑</button>' : '') + (i < v.length - 1 ? '<button type="button" class="btn petit" data-act="v15r-ordre" data-k="' + k + '" data-d="1" title="Descendre">↓</button>' : '') + '</span></li>'; }).join('') + '</ul>'; }
    else if (t === 'photo' || t === 'logo') ctl = '<div class="rg-image" data-image="' + esc(v) + '">' + (v ? '<img alt="" data-media="' + esc(v) + '">' : '<span class="compte">Aucune</span>') + '</div><label class="btn petit">Choisir une image<input type="file" accept="image/*" data-r-image="' + c + '" hidden></label>' + (v ? '<button type="button" class="btn petit" data-act="v15r-valeur" data-c="' + c + '" data-v="">Retirer</button>' : '');
    else if (ch) ctl = '<select id="' + id + '" data-r="' + c + '">' + O.options(ch, v) + '</select>';
    else if (typeof v === 'boolean') return '<div class="rg-ligne rg-coche" data-cherche="' + esc((sp[2] + ' ' + sp[3]).toLowerCase()) + '"><label class="coche"><input type="checkbox" id="' + id + '" data-r="' + c + '"' + (v ? ' checked' : '') + '> ' + esc(sp[2]) + '</label>' + aide + '</div>';
    else if (typeof v === 'number') ctl = '<input type="number" id="' + id + '" data-r="' + c + '" min="' + (b ? b[0] : '') + '" max="' + (b ? b[1] : '') + '" step="' + (b ? b[2] : 1) + '" value="' + v + '" style="max-width:120px">';
    else ctl = '<input id="' + id + '" data-r="' + c + '" value="' + esc(v) + '">';
    return '<div class="rg-ligne" data-cherche="' + esc((sp[2] + ' ' + sp[3]).toLowerCase()) + '"><label for="' + id + '">' + esc(sp[2]) + '</label><div class="rg-ctl">' + ctl + '</div>' + aide + '</div>';
  }
  function affiche(c, v) { if (c === 'apparence.texte') return v + ' %'; if (c === 'enCours.volume') return Math.round(v * 100) + ' %'; if (c === 'enCours.vitesse') return '× ' + String(v).replace('.', ','); return String(v); }
  function lignesDe(onglet) { return SPEC.filter(function (s) { return s[0] === onglet; }).map(ligne).join(''); }

  /* ---------- Blocs particuliers ---------- */
  function blocSauvegarde() {
    var d2 = S ? S.stock.lire('sauvegarde-dossier2', '') : '', code = S && S.securite && S.securite.aUnCode(), v = S ? S.stock.lire('verrou', null) : null;
    return (window.CarnetV126 ? CarnetV126.carteDossier() : '') + '<div class="carte"><h3>Copie sur une clé USB</h3><p class="compte">Copie les données ' + '(et si vous le voulez les documents et photos), puis relit la copie pour vérifier qu’elle est intacte.</p><label class="coche"><input type="checkbox" id="usb-media" checked> Avec les documents PDF et les photos</label><div class="btns"><button class="btn prim" data-act="v15r-usb">Copier sur une clé USB</button></div><div id="usb-res"></div></div>' +
      '<div class="carte"><h3>Deuxième copie automatique</h3><p class="compte">' + (window.socleDisque ? 'Chaque sauvegarde automatique est aussi copiée dans ce dossier (clé USB laissée branchée, disque externe, NAS, Google Drive…).' : 'Disponible dans l’application seulement.') + '</p><p><b>' + (d2 ? esc(d2) : 'Aucun dossier choisi') + '</b></p><div class="btns">' + (window.socleDisque ? '<button class="btn" data-act="v15r-dossier2">Choisir le dossier</button>' + (d2 ? '<button class="btn" data-act="v15r-dossier2-retirer">Ne plus copier</button>' : '') : '') + '<button class="btn" data-act="aller" data-v="sauvegarde">Voir les sauvegardes</button></div></div>' +
      '<div class="carte"><h3>Code de verrouillage</h3>' + (code ? '<p>Un code protège l’ouverture du logiciel.</p><div class="form"><div class="champ"><label for="vr-delai">Verrouiller après … minutes sans utilisation</label><select id="vr-delai">' + [0, 5, 10, 15, 30, 60].map(function (m) { return '<option value="' + m + '"' + ((v && +v.minutes) === m ? ' selected' : '') + '>' + (m ? m + ' minutes' : 'Jamais (seulement à l’ouverture)') + '</option>'; }).join('') + '</select></div><div class="btns"><button class="btn" data-act="v15r-verrou-delai">Enregistrer le délai</button><button class="btn" data-act="v15r-verrouiller">Verrouiller maintenant</button></div><div class="champ"><label for="vr-actuel">Code actuel (pour le retirer)</label><input id="vr-actuel" type="password" inputmode="numeric" autocomplete="off"></div><button class="btn dang" data-act="v15r-verrou-retirer">Retirer le code</button></div>'
        : '<p class="compte">Pratique si l’ordinateur est partagé. Gardez le code en lieu sûr : sans lui, il faudra restaurer une sauvegarde.</p><div class="form"><div class="ligne2"><div class="champ"><label for="vr-code">Nouveau code (4 à 8 chiffres)</label><input id="vr-code" type="password" inputmode="numeric" autocomplete="off"></div><div class="champ"><label for="vr-code2">Le retaper</label><input id="vr-code2" type="password" inputmode="numeric" autocomplete="off"></div></div><button class="btn" data-act="v15r-verrou">Mettre un code</button></div>') + '</div>';
  }
  var FIXES = [['Ctrl+N', 'Nouvel adhérent'], ['Ctrl+S', 'Sauvegarder maintenant'], ['Ctrl+F', 'Chercher dans la liste'], ['Échap', 'Fermer le panneau ou la fenêtre'], ['Ctrl+Z', 'Annuler']];
  var ORIG = {};
  function blocRaccourcis() {
    if (!S) return '<p class="compte">Indisponible.</p>';
    S.raccourcis.forEach(function (r) { if (!(r.libelle in ORIG)) ORIG[r.libelle] = r.combo; });
    var perso = R().raccourcis || {};
    return '<div class="carte sans-repli"><h3>Raccourcis modifiables</h3><p class="compte">Cliquez sur « Changer » puis appuyez sur la nouvelle combinaison (par exemple Ctrl + Maj + une lettre). Échap annule.</p><ul class="liste-simple rg-raccourcis">' +
      S.raccourcis.slice().sort(function (a, b) { return a.libelle.localeCompare(b.libelle, 'fr'); }).map(function (r) { return '<li><span>' + esc(r.libelle) + '</span><span class="btns"><kbd>' + esc(r.combo) + '</kbd>' + (perso[r.libelle] ? ' <small class="compte">(modifié)</small>' : '') + '<button type="button" class="btn petit" data-act="v15r-touche" data-l="' + esc(r.libelle) + '">Changer</button>' + (perso[r.libelle] ? '<button type="button" class="btn petit" data-act="v15r-touche-defaut" data-l="' + esc(r.libelle) + '">D’origine</button>' : '') + '</span></li>'; }).join('') + '</ul></div>' +
      '<div class="carte"><h3>Raccourcis fixes</h3><ul class="liste-simple">' + FIXES.map(function (x) { return '<li><span>' + esc(x[1]) + '</span><kbd>' + esc(x[0]) + '</kbd></li>'; }).join('') + '</ul></div>';
  }
  function blocRemise() {
    return '<div class="carte"><h3>Exporter ou importer les réglages</h3><p class="compte">Pour retrouver les mêmes réglages sur un autre ordinateur. Les données (adhérents, paiements…) ne sont pas dans ce fichier.</p><div class="btns"><button class="btn" data-act="v15r-exporter">Enregistrer mes réglages dans un fichier</button><label class="btn">Reprendre des réglages depuis un fichier<input type="file" accept=".json,application/json" id="rg-import" hidden></label></div></div>' +
      '<div class="carte"><h3>Remettre les réglages d’origine</h3><div class="form"><div class="champ"><label for="rg-section">Quels réglages</label><select id="rg-section"><option value="">Tous les réglages</option>' + V.ONGLETS.filter(function (o) { return ['general', 'remise'].indexOf(o[0]) < 0; }).map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('') + '</select></div><button class="btn dang" data-act="v15r-reinit">Remettre d’origine</button><p class="compte">Les données ne sont pas touchées. Les sections repliées sont toutes dépliées.</p></div></div>';
  }
  var SECTIONS = {apparence: ['apparence'], accueil: ['accueil'], impression: ['impression', 'scan'], cours: ['cours'], rappels: ['rappels'], documents: ['documents'], encours: ['enCours'], calendrier: ['calendrier', 'agenda'], sauvegarde: ['sauvegarde'], raccourcis: ['raccourcis'], dispositions: ['dispositions'], rubriques: ['rubriques']};

  V.vueReglages = function (onglet) {
    var q = V._recherche || '';
    var h = '<div class="rg-tete"><input type="search" id="rg-q" placeholder="Rechercher un réglage (ex. : imprimante, gong, couleur)…" value="' + esc(q) + '" aria-label="Rechercher un réglage"><span class="compte" id="rg-etat"></span></div>';
    if (q) {
      var mots = q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/\s+/).filter(Boolean);
      var tr = SPEC.filter(function (s) { var t = (s[2] + ' ' + s[3]).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); return mots.every(function (m) { return t.indexOf(m) >= 0; }); });
      return h + (tr.length ? V.ONGLETS.filter(function (o) { return tr.some(function (s) { return s[0] === o[0]; }); }).map(function (o) { return '<div class="carte sans-repli"><h3>' + esc(o[1]) + '</h3>' + tr.filter(function (s) { return s[0] === o[0]; }).map(ligne).join('') + '</div>'; }).join('') : '<div class="carte vide"><p>Aucun réglage ne correspond à « ' + esc(q) + ' ».</p></div>');
    }
    if (onglet === 'sauvegarde') return h + '<div class="grille g2"><div class="carte"><h3>Sauvegarde automatique</h3>' + lignesDe('sauvegarde') + '<p class="compte">Le logiciel garde aussi une sauvegarde par jour, et une avant chaque mise à jour.</p></div>' + blocSauvegarde() + '</div>';
    if (onglet === 'raccourcis') return h + '<div class="grille g2">' + blocRaccourcis() + '</div>';
    if (onglet === 'rubriques') return h + (window.CarnetV127 && CarnetV127.blocRubriques ? CarnetV127.blocRubriques() : '');
    if (onglet === 'remise') return h + '<div class="grille g2">' + blocRemise() + '</div>';
    var titres = {apparence: 'Apparence', accueil: 'Page d’accueil', impression: 'Impression et numérisation', cours: 'Cours et cartes', rappels: 'Rappels à envoyer', documents: 'Documents PDF', encours: 'Mode « en cours »', calendrier: 'Calendrier'};
    var corps = '<div class="carte sans-repli"><h3>' + esc(titres[onglet] || '') + '</h3>' + lignesDe(onglet) + '</div>';
    if (onglet === 'cours') corps += (window.CarnetV14 ? CarnetV14.carteReglages() : '') + '<div class="carte"><h3>Vacances et agenda</h3><p class="compte">La zone de vacances scolaires et les jours sans cours se règlent dans Planning › Vacances.</p><div class="btns"><button class="btn" data-act="v15-aller" data-v="planning" data-s="vacances">Ouvrir les vacances</button><button class="btn" data-act="v15-ics">Mettre le planning dans mon agenda</button></div></div>';
    if (onglet === 'impression') corps += '<div class="carte"><h3>Essayer</h3><div class="btns"><button class="btn" data-act="v15-imprimer">Aperçu avant impression</button><button class="btn" data-act="v15-numeriser">Numériser un document</button></div><p class="compte">' + (M ? 'Le scanner passe par l’outil de numérisation de Windows : il marche avec la plupart des scanners et imprimantes multifonctions déjà installés dans Windows.' : 'Le scan direct n’existe que dans l’application ; ici, utilisez un fichier ou une photo.') + '</p></div>';
    if (onglet === 'calendrier' && window.CarnetV17) corps += CarnetV17.blocReglages();
    if (onglet === 'documents' && window.CarnetV132) corps += CarnetV132.blocEntete();
    if (onglet === 'apparence' && window.CarnetV133) corps += CarnetV133.blocRaccourcis();
    if (onglet === 'accueil') corps += '<div class="carte"><h3>Aperçu</h3><button class="btn" data-act="v15-aller" data-v="accueil">Voir l’accueil</button></div>';
    if (onglet === 'apparence') corps += '<div class="carte"><h3>Tailles des panneaux</h3><p class="compte">Faites glisser le bord gauche du panneau de détail (ou du panneau des réglages de l’éditeur) pour l’élargir ; double-cliquez pour revenir à la taille d’origine.</p><div class="btns"><button class="btn" data-act="v15r-dispositions">Remettre les tailles d’origine</button><button class="btn" data-act="v15r-deplier">Déplier toutes les sections</button></div></div>';
    return h + '<div class="grille g2 rg-grille">' + corps + '</div>';
  };
  function apresReglages(z) {
    z.querySelectorAll('img[data-media]').forEach(function (im) { if (window.MEDIA) MEDIA.image(im.dataset.media).then(function (x) { if (x) im.src = x.src; }); });
    var si = z.querySelector('[data-imprimantes]');
    if (si && M) M.imprimantes().then(function (l) { var cur = si.value; si.innerHTML = '<option value="">Choisir à chaque impression</option>' + l.map(function (p) { return '<option value="' + esc(p.nom) + '"' + (p.nom === cur ? ' selected' : '') + '>' + esc(p.affiche) + (p.defaut ? ' (par défaut)' : '') + '</option>'; }).join('') + (cur && !l.some(function (p) { return p.nom === cur; }) ? '<option value="' + esc(cur) + '" selected>' + esc(cur) + ' (absente)</option>' : ''); });
    var sv = z.querySelector('[data-voix]');
    if (sv && window.speechSynthesis) { var remplir = function () { var cur = val('enCours.voix'), l = speechSynthesis.getVoices().filter(function (v) { return /^fr/i.test(v.lang); }); if (!l.length) return; sv.innerHTML = '<option value="">Voix française par défaut</option>' + l.map(function (v) { return '<option value="' + esc(v.name) + '"' + (v.name === cur ? ' selected' : '') + '>' + esc(v.name) + '</option>'; }).join(''); }; remplir(); speechSynthesis.onvoiceschanged = remplir; }
    if (window.CarnetV17 && z.querySelector('#ag-statut')) CarnetV17.apresReglages(z);
    var rq = z.querySelector('#rg-q');
    if (rq) { rq.oninput = function () { V._recherche = rq.value; var p = rq.selectionStart; U.rendre(); var n = document.getElementById('rg-q'); if (n) { n.focus(); n.setSelectionRange(p, p); } }; }
  }
  V.apresReglages = apresReglages;

  /* ---------- Enregistrer un réglage ---------- */
  function enregistrer(c, v) {
    var ok = O.modifier(function (d) { CDS.regler(d, c, v); });
    if (!ok) { var champ = document.querySelector('#vue [data-r="' + c + '"]'); if (champ && champ.type !== 'checkbox' && champ.dataset.liste === undefined) { var x = val(c); champ.value = x; if (champ.type === 'range') { var out = champ.parentNode.querySelector('output'); if (out) out.textContent = affiche(c, x); } } }
    if (ok) { V.appliquer(); if (window.CarnetV16 && c === 'apparence.mode') CarnetV16.appliquerMode(); var e = document.getElementById('rg-etat'); if (e) { e.textContent = 'Enregistré ✓'; clearTimeout(enregistrer._t); enregistrer._t = setTimeout(function () { var x = document.getElementById('rg-etat'); if (x) x.textContent = ''; }, 1800); } }
    return ok;
  }
  V.enregistrerReglage = enregistrer;
  document.addEventListener('input', function (e) { var t = e.target; if (t.type === 'range' && t.dataset.r) { var o = t.parentNode.querySelector('output'); if (o) o.textContent = affiche(t.dataset.r, +t.value); } });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.closest || !t.closest('#vue')) return;
    if (t.dataset.r) {
      var c = t.dataset.r, v = t.type === 'checkbox' ? t.checked : t.dataset.liste !== undefined ? t.value.split(/\r?\n/) : t.value;
      enregistrer(c, v);
    } else if (t.dataset.rImage && t.files && t.files[0]) {
      var c2 = t.dataset.rImage;
      MEDIA.preparerPhoto(t.files[0]).then(function (b) { return MEDIA.mettre({nom: c2 === 'accueil.photoId' ? 'bandeau-accueil.jpg' : 'logo.jpg', blob: b}); }).then(function (rec) {
        var ancien = val(c2); enregistrer(c2, rec.id); if (ancien) MEDIA.supprimer(ancien);
      }).catch(function (er) { O.toast(er.message, 'bad'); });
    } else if (t.id === 'rg-import' && t.files && t.files[0]) {
      var fr = new FileReader(); fr.onload = function () { var r; if (O.modifier(function (d) { r = CDS.importerReglages(d, String(fr.result)); })) { V.appliquer(); O.toast(r.appliques + ' réglage(s) importé(s)' + (r.refuses ? ', ' + r.refuses + ' ignoré(s)' : ''), 'ok'); } }; fr.readAsText(t.files[0]);
    }
  });

  /* ---------- Changer un raccourci ---------- */
  function capturer(libelle) {
    var f = V.fenetre('Nouveau raccourci', '<p>Appuyez sur la combinaison voulue pour « <b>' + esc(libelle) + '</b> ».</p><p class="rg-capture" id="rg-capture">…</p><p class="compte">Échap annule. Utilisez Ctrl, Maj ou Alt avec une lettre, ou une touche F1 à F12.</p>', 'petite');
    function touche(e) {
      if (['Control', 'Shift', 'Alt', 'Meta'].indexOf(e.key) >= 0) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.key === 'Escape') { fin(); return; }
      var combo = S.comboDe(e), z = f.querySelector('#rg-capture'); z.textContent = combo;
      if (!/^(Ctrl|Alt)\+/.test(combo) && !/^(Maj\+)?F([1-9]|1[0-2])$/.test(combo)) { z.textContent = combo + ' : il faut Ctrl ou Alt (ou une touche F1 à F12)'; return; }
      var pris = S.raccourcis.filter(function (r) { return r.combo === combo && r.libelle !== libelle; })[0] || FIXES.filter(function (x) { return x[0] === combo; })[0];
      if (pris) { z.textContent = combo + ' sert déjà à « ' + (pris.libelle || pris[1]) + ' »'; return; }
      O.modifier(function (d) { d.reglages = d.reglages || {}; var x = Object.assign({}, d.reglages.raccourcis || {}); x[libelle] = combo; d.reglages.raccourcis = x; }, 'Raccourci enregistré');
      V.appliquer(); fin(); U.rendre();
    }
    function fin() { document.removeEventListener('keydown', touche, true); V.fermer(f); }
    document.addEventListener('keydown', touche, true);
    f._quandFermer = function () { document.removeEventListener('keydown', touche, true); };
  }

  U.ajouterActions({
    'v15r-valeur': function (el) { enregistrer(el.dataset.c, el.dataset.v); },
    'v15r-carte': function (el) { var k = el.dataset.k, c = val('accueil.cachees').filter(function (x) { return x !== k; }); if (!el.checked) c.push(k); enregistrer('accueil.cachees', c); },
    'v15r-ordre': function (el) { var l = val('accueil.cartes').slice(), i = l.indexOf(el.dataset.k), j = i + +el.dataset.d; if (j < 0 || j >= l.length) return; l[i] = l[j]; l[j] = el.dataset.k; enregistrer('accueil.cartes', l); },
    'v15r-phrases-defaut': function () { enregistrer('accueil.phrases', CDS.PHRASES_DEFAUT.slice()); },
    'v15r-gong': function () { if (window.CarnetV14 && CarnetV14.gong) CarnetV14.gong(); },
    'v15r-ecouter-voix': function () {
      if (!window.speechSynthesis) return O.toast('Lecture à voix haute indisponible', 'warn');
      var r = R().enCours, u = new SpeechSynthesisUtterance('Installez-vous confortablement, et laissez le souffle ralentir.'), l = speechSynthesis.getVoices();
      u.lang = 'fr-FR'; u.rate = r.vitesse; u.voice = l.filter(function (v) { return v.name === r.voix; })[0] || l.filter(function (v) { return /^fr/i.test(v.lang); })[0] || null;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    },
    'v15r-dispositions': function () { O.modifier(function (d) { if (d.reglages) delete d.reglages.dispositions; }, 'Tailles d’origine'); V.appliquer(); },
    'v15r-deplier': function () { V.toutDeplier(); O.toast('Toutes les sections sont dépliées', 'ok'); },
    'v15r-touche': function (el) { capturer(el.dataset.l); },
    'v15r-touche-defaut': function (el) { var l = el.dataset.l; O.modifier(function (d) { var x = Object.assign({}, (d.reglages && d.reglages.raccourcis) || {}); delete x[l]; d.reglages.raccourcis = x; }, 'Raccourci d’origine remis'); V.appliquer(); U.rendre(); },
    'v15r-exporter': function () { if (O.horsCadre()) Socle.exports.telecharger('reglages-un-chemin-vers-soi.json', new Blob([CDS.exporterReglages(D())], {type: 'application/json'})); },
    'v15r-reinit': function () {
      var s = document.getElementById('rg-section').value, nom = s ? V.ONGLETS.filter(function (o) { return o[0] === s; })[0][1] : 'tous les réglages';
      Socle.ui.confirmer('Remettre d’origine : ' + nom + ' ?', function () {
        O.modifier(function (d) { if (!s) { CDS.reinitialiserReglages(d); } else (SECTIONS[s] || [s]).forEach(function (k) { CDS.reinitialiserReglages(d, k); }); }, 'Réglages remis d’origine');
        if (!s || s === 'apparence') V.toutDeplier(); V.appliquer(); U.rendre();
      });
    },
    'v15r-dossier2': function () { socleDisque.choisirDossier().then(function (d) { if (d) { S.stock.ecrire('sauvegarde-dossier2', d); O.toast('Les sauvegardes seront aussi copiées dans ' + d, 'ok'); U.rendre(); } }); },
    'v15r-dossier2-retirer': function () { S.stock.ecrire('sauvegarde-dossier2', ''); U.rendre(); },
    'v15r-usb': function (el) {
      var media = document.getElementById('usb-media').checked, z = document.getElementById('usb-res'), jour = O.auj();
      el.disabled = true; z.innerHTML = '<p class="compte">Préparation de la copie…</p>';
      Promise.all([S.sauvegarde.exporterTexte(), media && window.MEDIA ? MEDIA.exporter() : null]).then(function (t) {
        var f = [{nom: 'un-chemin-vers-soi-' + jour + '.json', texte: t[0]}]; if (t[1]) f.push({nom: 'un-chemin-vers-soi-documents-photos-' + jour + '.json', texte: t[1]});
        if (!M) { f.forEach(function (x) { Socle.exports.telecharger(x.nom, new Blob([x.texte], {type: 'application/json'})); }); z.innerHTML = '<p class="compte">Fichier(s) téléchargé(s) : déplacez-les sur la clé USB.</p>'; return; }
        return M.copieCle(f).then(function (r) {
          if (r.annule) { z.innerHTML = ''; return; }
          z.innerHTML = r.ok ? '<div class="alerte ok"><span>Copie faite et vérifiée dans <b>' + esc(r.dossier) + '</b> : ' + r.fichiers.map(function (x) { return esc(x.nom) + ' (' + Math.round(x.octets / 1024) + ' Ko)'; }).join(', ') + '.</span></div>'
            : '<div class="alerte bad"><span>' + esc(r.erreur || 'La copie relue ne correspond pas : la clé est peut-être abîmée. Réessayez sur une autre clé.') + '</span></div>';
          if (r.ok) S.stock.ecrire('derniere-copie-cle', new Date().toISOString());
        });
      }).catch(function (e) { z.innerHTML = '<div class="alerte bad"><span>' + esc(e.message) + '</span></div>'; }).then(function () { el.disabled = false; });
    },
    'v15r-verrou': function () {
      var a = document.getElementById('vr-code').value, b = document.getElementById('vr-code2').value;
      if (!/^\d{4,8}$/.test(a)) return O.toast('Le code doit avoir 4 à 8 chiffres', 'warn'); if (a !== b) return O.toast('Les deux codes sont différents', 'warn');
      Promise.resolve(S.securite.definirCode(a)).then(function () { O.toast('Code enregistré', 'ok'); U.rendre(); });
    },
    'v15r-verrou-delai': function () { S.securite.delai(+document.getElementById('vr-delai').value); O.toast('Délai enregistré', 'ok'); },
    'v15r-verrouiller': function () { S.securite.verrouiller(); },
    'v15r-verrou-retirer': function () { var c = document.getElementById('vr-actuel').value; Promise.resolve(S.securite.verifier(c)).then(function (ok) { if (!ok) return O.toast('Code incorrect', 'bad'); S.securite.retirerCode(); O.toast('Code retiré', 'ok'); U.rendre(); }); }
  });

  /* ================== Appliquer les réglages ================== */
  var timerSauvegarde = null, signatureFleches = '', logo = {id: '', url: ''};
  var POLICES = {inter: 'Inter, "Segoe UI", system-ui, sans-serif', lato: '"Lato", "Segoe UI", sans-serif', nunito: '"Nunito", "Segoe UI", sans-serif', quicksand: '"Quicksand", "Segoe UI", sans-serif', worksans: '"Work Sans", "Segoe UI", sans-serif', systeme: '"Segoe UI", system-ui, -apple-system, sans-serif'};
  V.appliquer = function () {
    var d = D(), r = CDS.reglages(d), a = r.apparence, h = document.documentElement, coul = CDS.COULEURS[a.couleur] || CDS.COULEURS.sauge;
    CDS.appliquerReglages(d);
    if (S && S.accessibilite) { var cur = S.accessibilite.reglages(); if (cur.theme !== a.theme || cur.texte !== a.texte || !!cur.contraste !== a.contraste || !!cur.animations !== a.animations) S.accessibilite.regler({theme: a.theme, texte: a.texte, contraste: a.contraste, animations: a.animations}); }
    h.classList.toggle('compact', a.densite === 'compact');
    h.style.setProperty('--accent', coul.accent); h.style.setProperty('--accent-fonce', coul.fonce); h.style.setProperty('--accent-clair', 'color-mix(in srgb, ' + coul.accent + ' 16%, var(--surface))'); h.style.setProperty('--sc-accent', coul.accent);
    h.style.fontFamily = POLICES[a.police] || POLICES.inter;
    h.classList.toggle('titres-serif', a.titres === 'serif');
    h.dataset.defilement = a.defilement; h.classList.toggle('def-toujours', !!a.defilementToujours);
    h.style.setProperty('--detail-l', r.dispositions.detail + 'px'); h.style.setProperty('--panneau-l', r.dispositions.editeur + 'px');
    if (S) S.conf.couleur = r.documents.couleur;
    /* flèches : on redécore si le style a changé */
    var sig = [a.replier, a.flecheGrande, a.flechePetite].join('|');
    if (sig !== signatureFleches) {
      signatureFleches = sig;
      document.querySelectorAll('#vue .fl-btn, #detail-contenu .fl-btn').forEach(function (b) { if (!b.closest('.rg-fleche')) b.remove(); });
      document.querySelectorAll('.replie, .fl-cache').forEach(function (x) { if (!x.closest('#nav')) x.classList.remove('replie', 'fl-cache'); });
      V.decorer(document.getElementById('vue')); V.decorer(document.getElementById('detail-contenu')); V.decorerMenu();
    }
    /* raccourcis personnalisés */
    if (S) { S.raccourcis.forEach(function (x) { if (!(x.libelle in ORIG)) ORIG[x.libelle] = x.combo; }); var p = r.raccourcis || {}; S.raccourcis.forEach(function (x) { x.combo = p[x.libelle] || ORIG[x.libelle]; }); }
    /* sauvegarde plus fréquente que celle du socle (30 min) */
    clearInterval(timerSauvegarde);
    if (S && S.sauvegarde && r.sauvegarde.frequence < 30) timerSauvegarde = setInterval(function () { if (S.sauvegarde._modifie) S.sauvegarde.sauvegarder('auto').catch(function () {}); }, r.sauvegarde.frequence * 60000);
    /* logo des PDF, préparé à l'avance (les PDF se fabriquent sans attendre) */
    var lid = r.documents.logoId || 'logo-association';
    if (lid !== logo.id) { logo = {id: lid, url: '', ratio: 1}; (lid === 'logo-association' ? new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = 'logo-association.png'; }) : window.MEDIA ? MEDIA.image(lid) : Promise.resolve(null)).then(function (im) { if (!im || logo.id !== lid) return; var c = document.createElement('canvas'), k = Math.min(1, 400 / Math.max(im.width, im.height)); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); logo.url = c.toDataURL('image/jpeg', 0.9); logo.ratio = c.width / c.height; }); }
  };
  /* 1.32 : le logo choisi sert aussi à l'en-tête des imprimés (CarnetV132.entetePDF) */
  V.logoPDF = function () { return logo.url ? logo : null; };
  /* Logo en haut à droite et mentions en bas de chaque page d'un PDF jsPDF */
  V.piedPDF = function (doc) {
    var r = R().documents, n = doc.getNumberOfPages();
    for (var p = 1; p <= n; p++) {
      doc.setPage(p); var L = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
      if (logo.url && !doc.__ucvsEntete) { var h = 9, w = Math.min(28, h * logo.ratio); try { doc.addImage(logo.url, 'JPEG', L - 12 - w, H - 21, w, w / logo.ratio); } catch (e) { /* image illisible */ } }
      if (r.mentions) { doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(120); doc.splitTextToSize(r.mentions.replace(/\s*\n\s*/g, ' · '), L - 90).slice(0, 2).forEach(function (l, i) { doc.text(l, L / 2, H - 14 + i * 3.4, {align: 'center'}); }); doc.setTextColor(0); }
    }
    return doc;
  };
  /* Les PDF simples du socle (relevés, listes) reçoivent aussi logo et mentions */
  if (S && S.exports && S.exports.pdf && !S.exports.pdf.__v15) { var base = S.exports.pdf; S.exports.pdf = function () { var doc = base.apply(this, arguments); if (doc && doc.getNumberOfPages) { if (window.CarnetV132 && CarnetV132.enteteActive()) doc.__ucvsEntete = true; V.piedPDF(doc); } return doc; }; S.exports.pdf.__v15 = true; }
})();
