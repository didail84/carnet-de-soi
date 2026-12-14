/*
 * Un chemin vers Soi — 1.10.0 : matériel de yoga de l'association
 * ------------------------------------------------------------------
 * Inventaire (d.materiel), besoins pour équiper un cours collectif, valeur, dépense.
 * Le catalogue et les prix relevés sont dans yoga.js (CDS_YOGA.MATERIEL).
 */
(function (racine) {
  'use strict';
  var C = racine.CDS, Y = racine.CDS_YOGA;
  if (!C || !Y) return;
  var MAX_QTE = 10000, MAX_ELEVES = 500;

  C.ETATS_MATERIEL = {bon: 'Bon état', use: 'Usé', remplacer: 'À remplacer'};

  function quantite(v) {
    if (v === '' || v == null) return 1;
    var n = C.nombre(v, MAX_QTE);
    if (n == null || Math.floor(n) !== n) throw new Error('Quantité impossible : ' + v + ' (un nombre entier de 0 à ' + MAX_QTE + ')');
    return n;
  }
  function prix(v) {
    if (v === '' || v == null) return null;
    var m = C.montant(v); if (m == null) throw new Error('Prix impossible : ' + v);
    return m;
  }
  function duree(v) {
    if (v === '' || v == null) return null;
    var n = C.nombre(v, 600);
    if (n == null || Math.floor(n) !== n || n < 1) throw new Error('Durée de vie impossible : ' + v + ' (en mois, de 1 à 600)');
    return n;
  }
  function nettoyer(x, base) {
    x = x || {}; base = base || {};
    var type = x.type !== undefined ? x.type : base.type;
    if (!Y.materielParId(type)) type = 'autre';
    var nom = String(x.nom !== undefined ? x.nom : (base.nom || '')).trim() || Y.materielParId(type).nom;
    var etat = x.etat !== undefined ? x.etat : base.etat;
    return {
      type: type, nom: nom.slice(0, 120),
      quantite: x.quantite !== undefined ? quantite(x.quantite) : (base.quantite != null ? base.quantite : 1),
      etat: C.ETATS_MATERIEL[etat] ? etat : 'bon',
      prix: x.prix !== undefined ? prix(x.prix) : (base.prix != null ? base.prix : null),
      achat: x.achat !== undefined ? (C.dateValide && x.achat && !C.dateValide(x.achat) ? '' : String(x.achat || '')) : (base.achat || ''),
      lieu: String(x.lieu !== undefined ? x.lieu : (base.lieu || '')).slice(0, 120),
      note: String(x.note !== undefined ? x.note : (base.note || '')).slice(0, 500),
      dureeMois: x.dureeMois !== undefined ? duree(x.dureeMois) : (base.dureeMois != null ? base.dureeMois : null),
      peremption: x.peremption !== undefined ? (function (v) { v = String(v || ''); if (v && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || (C.dateValide && !C.dateValide(v)))) throw new Error('Date de péremption impossible : ' + v); return v; })(x.peremption) : (base.peremption || '')
    };
  }
  C.ajouterMateriel = function (d, x) {
    if (!Array.isArray(d.materiel)) d.materiel = [];
    var m = Object.assign({id: C.id('mat')}, nettoyer(x));
    d.materiel.push(m); return m;
  };
  C.modifierMateriel = function (d, id, x) {
    var m = (d.materiel || []).filter(function (z) { return z.id === id; })[0];
    if (!m) throw new Error('Matériel introuvable');
    Object.assign(m, nettoyer(x, m)); return m;
  };
  C.supprimerMateriel = function (d, id) {
    var n = (d.materiel || []).length;
    d.materiel = (d.materiel || []).filter(function (z) { return z.id !== id; });
    return d.materiel.length < n;
  };
  /* Quantité utilisable d'un type : tout sauf ce qui est « à remplacer » */
  C.materielUtilisable = function (d, type) {
    return (d.materiel || []).reduce(function (s, m) { return s + (m.type === type && m.etat !== 'remplacer' ? (+m.quantite || 0) : 0); }, 0);
  };
  C.valeurMateriel = function (d) {
    var r = {total: 0, sansPrix: 0, pieces: 0, aRemplacer: 0};
    (d.materiel || []).forEach(function (m) {
      var q = +m.quantite || 0; r.pieces += q;
      if (m.etat === 'remplacer') r.aRemplacer += q;
      if (m.prix == null) r.sansPrix += q; else r.total += q * m.prix;
    });
    r.total = C.arrondi(r.total); return r;
  };
  /* ---------- Durée de vie (1.11.0) ---------- */
  function ajouterMois(iso, n) {
    var y = +iso.slice(0, 4), m = +iso.slice(5, 7) - 1 + n, j = +iso.slice(8, 10);
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    var dernier = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(Math.min(j, dernier)).padStart(2, '0');
  }
  C.ajouterMois = ajouterMois;
  C.dureeVieMateriel = function (m) { if (m && m.dureeMois) return m.dureeMois; var t = m && Y.materielParId(m.type); return t && t.dureeMois ? t.dureeMois : null; };
  /* statut : changer (fin de vie passée ou « à remplacer »), surveiller (fin dans les 6 mois), bon, inconnu (pas de date d'achat ou de durée) */
  C.vieMateriel = function (m, auj) {
    auj = auj || C.dateISO(new Date());
    var duree = C.dureeVieMateriel(m), achat = m && m.achat && /^\d{4}-\d{2}-\d{2}$/.test(m.achat) ? m.achat : '';
    var fin = achat && duree ? ajouterMois(achat, duree) : '';
    var statut = m && m.etat === 'remplacer' ? 'changer' : !fin ? 'inconnu' : fin <= auj ? 'changer' : fin <= ajouterMois(auj, 6) ? 'surveiller' : 'bon';
    return {duree: duree, fin: fin, statut: statut};
  };
  C.STATUTS_VIE = {bon: 'Encore bon', surveiller: 'À surveiller', changer: 'À changer', inconnu: 'Date d’achat inconnue'};
  C.finsDeVie = function (d, auj) {
    var r = {changer: 0, surveiller: 0, lignes: []};
    (d.materiel || []).forEach(function (m) { var v = C.vieMateriel(m, auj); if (v.statut === 'changer' || v.statut === 'surveiller') { r[v.statut] += (+m.quantite || 0); r.lignes.push({id: m.id, nom: m.nom, quantite: m.quantite, statut: v.statut, fin: v.fin}); } });
    return r;
  };

  /* Besoins pour équiper un cours de n élèves (l'enseignante compte pour une personne de plus si avecProf) */
  C.besoinsMateriel = function (d, n, opts) {
    opts = opts || {};
    var nb = C.nombre(n, MAX_ELEVES);
    if (nb == null || Math.floor(nb) !== nb) throw new Error('Nombre d’élèves impossible : ' + n + ' (de 0 à ' + MAX_ELEVES + ')');
    var personnes = nb + (opts.avecProf ? 1 : 0), gamme = Y.GAMMES[opts.gamme] ? opts.gamme : 'eco';
    var lignes = Y.MATERIEL.filter(function (m) { return m.parEleve > 0 && (m.besoin !== 'option' || opts.options); }).map(function (m) {
      var dispo = C.materielUtilisable(d, m.id);
      if (opts.remplacements) {
        var limite = ajouterMois(opts.auj || C.dateISO(new Date()), 12);
        (d.materiel || []).forEach(function (x) { if (x.type === m.id && x.etat !== 'remplacer') { var v = C.vieMateriel(x, opts.auj); if (v.fin && v.fin <= limite) dispo -= (+x.quantite || 0); } });
      }
      var besoin = m.parEleve * personnes, manque = Math.max(0, besoin - dispo);
      var o = Y.offre(m.id, gamme);
      return {type: m.id, nom: m.nom, besoin: besoin, dispo: dispo, manque: manque, prixUnitaire: o ? o.prix : null, produit: o ? o.produit + ' — ' + o.vendeur : '', cout: o ? C.arrondi(manque * o.prix) : null};
    });
    var total = C.arrondi(lignes.reduce(function (s, l) { return s + (l.cout || 0); }, 0));
    var sansPrix = lignes.filter(function (l) { return l.manque > 0 && l.cout == null; }).map(function (l) { return l.nom; });
    return {personnes: personnes, gamme: gamme, lignes: lignes, total: total, sansPrix: sansPrix};
  };
  /* Enregistre l'achat d'une ligne d'inventaire comme dépense de la saison */
  C.depenseMateriel = function (d, id, mode) {
    var m = (d.materiel || []).filter(function (z) { return z.id === id; })[0];
    if (!m) throw new Error('Matériel introuvable');
    if (m.prix == null || !m.quantite) throw new Error('Indiquez d’abord le prix et la quantité');
    return C.ajouterDepense(d, {date: m.achat || undefined, libelle: m.nom + ' × ' + m.quantite, categorie: 'materiel', montant: C.arrondi(m.prix * m.quantite), mode: mode || 'virement'});
  };

  /* ================== Migration v8 ================== */
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v19) {
    C.migrer = function (d) {
      var r = migrerBase.apply(this, arguments), x = r || d;
      if (x && typeof x === 'object') {
        if (!Array.isArray(x.materiel)) x.materiel = [];
        x.materiel = x.materiel.filter(function (m) { return m && typeof m === 'object'; });
        x.materiel.forEach(function (m) {
          if (!m.id) m.id = C.id('mat');
          if (!Y.materielParId(m.type)) m.type = 'autre';
          if (!C.ETATS_MATERIEL[m.etat]) m.etat = 'bon';
          var q = C.nombre(m.quantite, MAX_QTE); m.quantite = q == null ? 0 : Math.floor(q);
          if (m.prix != null && C.montant(m.prix) == null) m.prix = null;
          if (!m.nom) m.nom = Y.materielParId(m.type).nom;
          if (m.dureeMois != null) { var dm = C.nombre(m.dureeMois, 600); m.dureeMois = dm == null || dm < 1 ? null : Math.floor(dm); }
        });
        x.version = C.VERSION_DONNEES;
      }
      return r;
    };
    C.migrer.__v19 = true;
  }
  /* Alertes de l'accueil : matériel en fin de vie */
  var alertesBase = C.alertes;
  if (alertesBase && !alertesBase.__v19) {
    C.alertes = function (d, aujourdHui) {
      var t = alertesBase.apply(this, arguments) || [];
      var f = C.finsDeVie(d, aujourdHui);
      if (f.changer) t.push({type: 'materiel', niveau: 'warn', texte: 'Matériel à changer : ' + f.changer + ' pièce(s) en fin de vie ou usées (voir « Le yoga » › « Matériel »)'});
      else if (f.surveiller) t.push({type: 'materiel', niveau: 'info', texte: 'Matériel à surveiller : ' + f.surveiller + ' pièce(s) arrivent en fin de vie dans les 6 mois'});
      return t;
    };
    C.alertes.__v19 = true;
  }
  /* Exemple : un peu de matériel déjà acheté */
  var exempleBase = C.exemple;
  if (exempleBase && !exempleBase.__v19) {
    C.exemple = function () {
      var d = exempleBase.apply(this, arguments);
      if (d && Array.isArray(d.materiel) && !d.materiel.length) {
        C.ajouterMateriel(d, {type: 'tapis', nom: 'Tapis Kimjaly 4 mm (prêt)', quantite: 8, etat: 'bon', prix: 9.99, achat: '2025-09-02', lieu: 'Placard de la salle'});
        C.ajouterMateriel(d, {type: 'tapis', nom: 'Anciens tapis', quantite: 2, etat: 'remplacer', lieu: 'Placard de la salle'});
        C.ajouterMateriel(d, {type: 'brique', nom: 'Briques en liège', quantite: 12, etat: 'bon', prix: 10.99, achat: '2026-10-05', lieu: 'Placard de la salle'});
        C.ajouterMateriel(d, {type: 'sangle', nom: 'Sangles 2,5 m', quantite: 6, etat: 'use', prix: 7.99, lieu: 'Sac de Sarah'});
        C.ajouterMateriel(d, {type: 'bolster', nom: 'Bolsters', quantite: 3, etat: 'bon', lieu: 'Voiture'});
      }
      return d;
    };
    C.exemple.__v19 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
