/*
 * Un chemin vers Soi — 1.20.0 : ouverture du logiciel (sans interface, testé sous Node)
 *  - taille de la fenêtre au lancement : agrandie (par défaut), plein écran total, ou réduite à sa dernière place ;
 *  - fenêtre de bienvenue à chaque ouverture : « Bienvenue Sarah sur ton application « Un chemin vers Soi » », la journée en bref, la phrase du jour.
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT || !C.CHOIX_REGLAGES) return;
  C.MODES_FENETRE = {agrandie: 'Agrandie (tout l’écran, barre des tâches visible)', plein: 'Plein écran total (F11 pour en sortir)', reduite: 'Fenêtre réduite (dernière taille et place)'};
  C.REGLAGES_DEFAUT.fenetre = {mode: 'agrandie'};
  C.CHOIX_REGLAGES['fenetre.mode'] = C.MODES_FENETRE;
  C.REGLAGES_DEFAUT.bienvenue = {afficher: true, prenom: '', fermeture: 0};
  C.BORNES_REGLAGES['bienvenue.fermeture'] = [0, 60, 1];

  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  function txt(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
  /* Prénom : celui choisi dans les réglages, sinon le premier mot du nom de la responsable */
  C.prenomBienvenue = function (d) {
    var p = txt(C.reglages(d).bienvenue.prenom, 40);
    if (p) return p;
    return txt(((d.asso || {}).responsable || '').split(' ')[0], 40);
  };
  /* Salutation selon l'heure : bonjour jusqu'à 17 h 59, bonsoir à partir de 18 h, et une douce nuit après 22 h */
  C.salutation = function (heure) { heure = +heure; return heure >= 22 || heure < 5 ? 'Bonne nuit' : heure >= 18 ? 'Bonsoir' : 'Bonjour'; };
  C.dateBienvenue = function (iso) {
    var p = String(iso || '').split('-'), dt = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    if (isNaN(dt)) return '';
    var j = +p[2];
    return JOURS[dt.getUTCDay()] + ' ' + (j === 1 ? '1er' : j) + ' ' + MOIS[+p[1] - 1] + ' ' + p[0];
  };
  function seancesDuJour(d, auj) {
    return (d.seances || []).filter(function (s) { return s && !s.annulee && !s.annule && String(s.date || '').slice(0, 10) === auj; })
      .map(function (s) { var c = C.parId ? C.parId(d.cours || [], s.coursId) : null; return {heure: C.heureSeance ? C.heureSeance(d, s) : (s.heure || ''), nom: (c && c.nom) || ''}; })
      .sort(function (a, b) { return String(a.heure).localeCompare(String(b.heure)); });
  }
  /* Ce qu'affiche la fenêtre de bienvenue (aucun nom d'adhérent) */
  C.bienvenue = function (d, auj, heure) {
    var r = C.reglages(d).bienvenue, prenom = C.prenomBienvenue(d), s = seancesDuJour(d, auj), lignes = [];
    if (s.length) lignes.push((s.length === 1 ? '1 séance aujourd’hui' : s.length + ' séances aujourd’hui') + (s[0].heure ? '' + (s.length > 1 ? ', la première à ' : ' à ') + String(s[0].heure).replace(/^0(\d)/, '$1').replace(':', ' h ').replace(/ h 00$/, ' h') : '') + (s.length === 1 && s[0].nom ? ' (' + s[0].nom + ')' : ''));
    else lignes.push('Pas de séance aujourd’hui');
    var af = 0; try { af = (C.accueil ? (C.accueil(d, auj).aFaire || []) : []).reduce(function (t, x) { return t + (+x.n || 0); }, 0); } catch (e) { af = 0; }
    if (af) lignes.push(af + ' chose' + (af > 1 ? 's' : '') + ' à faire');
    var ech = 0; try { ech = C.alertesEcheances ? C.alertesEcheances(d, auj).length : 0; } catch (e) { ech = 0; }
    if (ech) lignes.push(ech + ' échéance' + (ech > 1 ? 's' : '') + ' à regarder');
    return {
      titre: 'Bienvenue' + (prenom ? ' ' + prenom : ''),
      sousTitre: 'sur ton application « Un chemin vers Soi »',
      salut: C.salutation(heure) + (prenom ? ' ' + prenom : '') + ', nous sommes ' + C.dateBienvenue(auj) + '.',
      lignes: lignes,
      phrase: C.phraseDuJour ? C.phraseDuJour(d, auj) : '',
      fermeture: +r.fermeture || 0
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
