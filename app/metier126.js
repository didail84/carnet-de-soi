/*
 * Un chemin vers Soi — 1.26.0 (sans interface, testé sous Node)
 *   1. Intervenants et prestataires (répertoire à part des adhérents, liés aux stages et aux dépenses)
 *   2. Facturation : devis et factures numérotés, encaissement, retards et relances
 *   3. Compta enrichie : dépenses par prestataire et par véhicule, factures reçues à payer, bilan d'AG
 *   4. Voiture : véhicules, trajets, indemnités kilométriques (barème fiscal), entretien, pleins
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT || !C.compta || !C.ajouterDepense) return;
  var parId = C.parId, ISO = /^\d{4}-\d{2}-\d{2}$/;
  function txt(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n || 200); }
  function long(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\r\n?/g, '\n').trim().slice(0, n || 4000); }
  function dateOK(s) { return typeof s === 'string' && ISO.test(s) && C.dateValide(s); }
  function arrondi(x) { return Math.round(x * 100) / 100; }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  function euros(x) { return C.eurosTexte ? C.eurosTexte(x) : arrondi(x).toFixed(2).replace('.', ',') + ' €'; }
  function auj0(a) { return dateOK(a) ? a : C.dateISO(new Date()); }
  function lireMontant(v, nom, max) {
    if (v === '' || v == null) return null;
    var m = typeof v === 'number' ? v : C.montant(v);
    if (m == null || !isFinite(m) || m < 0 || m > (max || 1e6)) throw new Error((nom || 'Montant') + ' impossible : ' + v);
    return arrondi(m);
  }
  function lireNombre(v, nom, min, max, dec) {
    if (v === '' || v == null) return null;
    var n = typeof v === 'number' ? v : +String(v).replace(/\s/g, '').replace(',', '.');
    if (!isFinite(n) || n < min || n > max) throw new Error(nom + ' impossible : ' + v);
    var f = Math.pow(10, dec || 0); return Math.round(n * f) / f;
  }
  function lireDate(v, nom) { if (!v) return ''; if (!dateOK(v)) throw new Error((nom || 'Date') + ' impossible : ' + v); return v; }
  function tableau(d, k) { if (!Array.isArray(d[k])) d[k] = []; return d[k]; }

  /* =================================================================== 1. Intervenants et prestataires */
  C.CATEGORIES_PRESTATAIRES = {prof: 'Professeur, remplaçant(e)', intervenant: 'Intervenant(e) de stage', traiteur: 'Traiteur, repas', hebergement: 'Gîte, hébergement', salle: 'Salle, lieu', photo: 'Photo, vidéo', impression: 'Graphisme, impression', garage: 'Garage, entretien de voiture', conseil: 'Comptable, conseil', autre: 'Autre'};
  C.UNITES_TARIF = {heure: 'de l’heure', seance: 'la séance', jour: 'la journée', forfait: 'au forfait', repas: 'le repas', nuit: 'la nuit'};
  /* SIRET : 14 chiffres, clé de Luhn (sauf La Poste, SIREN 356000000 : somme des chiffres multiple de 5) */
  C.siretValide = function (s) {
    var c = String(s == null ? '' : s).replace(/[\s.]/g, '');
    if (!/^\d{14}$/.test(c)) return false;
    if (c.slice(0, 9) === '356000000') return c.split('').reduce(function (t, x) { return t + +x; }, 0) % 5 === 0;
    var t = 0;
    for (var i = 0; i < 14; i++) { var n = +c[13 - i]; if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; } t += n; }
    return t % 10 === 0;
  };
  function nettoyerPrestataire(x, base) {
    x = x || {}; base = base || {};
    var g = function (k) { return x[k] !== undefined ? x[k] : base[k]; };
    var nom = txt(g('nom'), 120); if (!nom) throw new Error('Nom du prestataire ou de l’intervenant ?');
    var mail = txt(g('mail'), 120); if (mail && C.mailValide && !C.mailValide(mail)) throw new Error('Adresse mail impossible : ' + mail);
    var siret = String(g('siret') || '').replace(/[\s.]/g, ''); if (siret && !C.siretValide(siret)) throw new Error('Numéro SIRET impossible (14 chiffres, clé fausse) : ' + g('siret'));
    var cat = C.CATEGORIES_PRESTATAIRES[g('categorie')] ? g('categorie') : 'autre';
    var unite = C.UNITES_TARIF[g('unite')] ? g('unite') : 'forfait';
    return {nom: nom, categorie: cat, contact: txt(g('contact'), 80), tel: txt(g('tel'), 30), mail: mail, adresse: long(g('adresse'), 300), siret: siret,
      tarif: lireMontant(g('tarif'), 'Tarif', 1e5), unite: unite, assureur: txt(g('assureur'), 80), assuranceFin: lireDate(g('assuranceFin'), 'Fin de l’assurance'),
      documents: long(g('documents'), 1000), notes: long(g('notes'), 2000), actif: g('actif') !== false};
  }
  C.nouveauPrestataire = function (d, x, auj) {
    var l = tableau(d, 'prestataires'); if (l.length >= 500) throw new Error('500 prestataires au plus');
    var p = nettoyerPrestataire(x); p.id = C.id('pr'); p.cree = auj0(auj); l.push(p); return p;
  };
  C.modifierPrestataire = function (d, id, x) {
    var p = parId(d.prestataires || [], id); if (!p) throw new Error('Prestataire introuvable');
    var n = nettoyerPrestataire(x, p); Object.assign(p, n); return p;
  };
  /* Supprimer : les dépenses gardent le nom (la compta ne perd rien), les stages perdent seulement le lien */
  C.supprimerPrestataire = function (d, id) {
    var p = parId(d.prestataires || [], id); if (!p) throw new Error('Prestataire introuvable');
    (d.depenses || []).forEach(function (x) { if (x.prestataireId === id) { x.prestataireNom = p.nom; delete x.prestataireId; } });
    (d.entretiens || []).forEach(function (x) { if (x.prestataireId === id) { x.garage = x.garage || p.nom; delete x.prestataireId; } });
    (d.stages || []).forEach(function (st) { ((st.orga && st.orga.intervenants) || []).forEach(function (i) { if (i.prestataireId === id) delete i.prestataireId; }); });
    d.prestataires = d.prestataires.filter(function (x) { return x.id !== id; });
    return true;
  };
  C.nomPrestataireDepense = function (d, x) { var p = x && x.prestataireId ? parId(d.prestataires || [], x.prestataireId) : null; return p ? p.nom : (x && x.prestataireNom) || ''; };
  C.historiquePrestataire = function (d, id) {
    var dep = (d.depenses || []).filter(function (x) { return x.prestataireId === id; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    var parSaison = {}, total = 0, aPayer = 0, st = {};
    dep.forEach(function (x) { var s = C.saison(x.date); parSaison[s] = arrondi((parSaison[s] || 0) + x.montant); total += x.montant; if (x.aPayer) aPayer += x.montant; if (x.stageId) st[x.stageId] = 1; });
    (d.stages || []).forEach(function (s) { if (((s.orga && s.orga.intervenants) || []).some(function (i) { return i.prestataireId === id; })) st[s.id] = 1; });
    var stages = (d.stages || []).filter(function (s) { return st[s.id]; }).sort(function (a, b) { return a.debut < b.debut ? 1 : -1; });
    return {depenses: dep, total: arrondi(total), aPayer: arrondi(aPayer), parSaison: parSaison, stages: stages};
  };
  /* Assurance d'un prestataire : terminée, ou qui se termine dans les 30 jours */
  C.alertesPrestataires = function (d, auj) {
    auj = auj0(auj);
    return (d.prestataires || []).filter(function (p) { return p.actif !== false && p.assuranceFin; }).map(function (p) {
      var j = C.ecartJours(auj, p.assuranceFin);
      return j < 0 ? {id: p.id, nom: p.nom, niveau: 'expiree', jours: j} : j <= 30 ? {id: p.id, nom: p.nom, niveau: 'bientot', jours: j} : null;
    }).filter(Boolean);
  };
  /* Ajouter un intervenant du répertoire à l'organisation d'un stage (honoraires repris du tarif) */
  var UNITE_VERS_HONO = {heure: 'heure', jour: 'jour', forfait: 'forfait', seance: 'forfait', repas: 'forfait', nuit: 'forfait'};
  C.ajouterIntervenantRepertoire = function (d, stId, prestId) {
    var p = parId(d.prestataires || [], prestId); if (!p) throw new Error('Prestataire introuvable');
    if (!C.ajouterOrga) throw new Error('Organisation des stages absente');
    var st = parId(d.stages || [], stId); if (!st) throw new Error('Stage introuvable');
    if (st.orga && (st.orga.intervenants || []).some(function (i) { return i.prestataireId === prestId; })) throw new Error(p.nom + ' est déjà dans ce stage');
    var x = C.ajouterOrga(d, stId, 'intervenants', {nom: p.nom, role: C.CATEGORIES_PRESTATAIRES[p.categorie], honoraires: p.tarif || 0, unite: UNITE_VERS_HONO[p.unite] || 'forfait'});
    x.prestataireId = p.id; return x;
  };

  /* =================================================================== 3a. Dépenses : prestataire, véhicule, facture reçue à payer */
  var depBase = C.ajouterDepense;
  if (!depBase.__v126) {
    C.ajouterDepense = function (d, x) {
      x = x || {};
      var m = C.montant(x.montant); if (m == null || m < 0 || m > 1e6) throw new Error('Montant impossible : ' + x.montant);
      if (x.date && !dateOK(x.date)) throw new Error('Date impossible : ' + x.date);
      var dep = depBase.apply(this, arguments);
      if (x.prestataireId && parId(d.prestataires || [], x.prestataireId)) dep.prestataireId = x.prestataireId;
      if (x.vehiculeId && parId(d.vehicules || [], x.vehiculeId)) dep.vehiculeId = x.vehiculeId;
      if (x.numeroFacture) dep.numeroFacture = txt(x.numeroFacture, 40);
      if (x.aPayer) { dep.aPayer = true; dep.echeance = lireDate(x.echeance, 'Date limite de paiement') || C.ajouterJours(dep.date, 30); }
      return dep;
    };
    C.ajouterDepense.__v126 = true;
  }
  /* Modifier une dépense depuis le formulaire (garde les liens valides, refuse les montants impossibles) */
  C.modifierDepense = function (d, id, v) {
    var x = parId(d.depenses || [], id); if (!x) throw new Error('Dépense introuvable');
    var m = C.montant(v.montant); if (m == null || m < 0 || m > 1e6) throw new Error('Montant impossible : ' + v.montant);
    if (v.date !== undefined && !dateOK(v.date)) throw new Error('Date impossible : ' + v.date);
    ['libelle', 'date', 'mode'].forEach(function (k) { if (v[k] !== undefined) x[k] = k === 'libelle' ? txt(v[k], 200) : v[k]; });
    if (v.categorie !== undefined) x.categorie = C.CATEGORIES_DEPENSES[v.categorie] ? v.categorie : 'autre';
    x.montant = arrondi(m);
    if (v.prestataireId !== undefined) { if (v.prestataireId && parId(d.prestataires || [], v.prestataireId)) x.prestataireId = v.prestataireId; else delete x.prestataireId; }
    if (v.vehiculeId !== undefined) { if (v.vehiculeId && parId(d.vehicules || [], v.vehiculeId)) x.vehiculeId = v.vehiculeId; else delete x.vehiculeId; }
    if (v.numeroFacture !== undefined) { if (v.numeroFacture) x.numeroFacture = txt(v.numeroFacture, 40); else delete x.numeroFacture; }
    if (v.aPayer !== undefined) { if (v.aPayer) { x.aPayer = true; x.echeance = lireDate(v.echeance, 'Date limite de paiement') || x.echeance || C.ajouterJours(x.date, 30); } else { delete x.aPayer; delete x.echeance; } }
    return x;
  };
  C.payerDepense = function (d, id, date, mode) {
    var x = parId(d.depenses || [], id); if (!x) throw new Error('Dépense introuvable');
    if (!x.aPayer) throw new Error('Cette dépense est déjà payée');
    date = lireDate(date, 'Date du paiement') || C.dateISO(new Date());
    delete x.aPayer; delete x.echeance; x.payeLe = date; if (mode && C.MODES[mode]) x.mode = mode;
    return x;
  };
  C.depensesAPayer = function (d) { return (d.depenses || []).filter(function (x) { return x.aPayer; }).sort(function (a, b) { return (a.echeance || '') < (b.echeance || '') ? -1 : 1; }); };

  /* =================================================================== 2. Facturation */
  C.REGLAGES_DEFAUT.facture = {delaiJours: 30, mention: '293B'};
  if (C.BORNES_REGLAGES) C.BORNES_REGLAGES['facture.delaiJours'] = [0, 90, 1];
  if (C.CHOIX_REGLAGES) C.CHOIX_REGLAGES['facture.mention'] = {'293B': 'TVA non applicable, art. 293 B du CGI', '261': 'Exonération de TVA, art. 261-7-1° du CGI', aucune: 'Aucune mention de TVA'};
  C.MENTIONS_TVA = {'293B': 'TVA non applicable, article 293 B du CGI', '261': 'Exonération de TVA, article 261-7-1° du CGI', aucune: ''};
  C.TYPES_PIECE = {devis: 'Devis', facture: 'Facture'};
  C.STATUTS_DEVIS = {attente: 'En attente de réponse', accepte: 'Accepté', refuse: 'Refusé'};
  function lignesPiece(l) {
    var out = (Array.isArray(l) ? l : []).map(function (x) {
      x = x || {};
      var lib = txt(x.libelle, 200);
      var q = x.quantite === '' || x.quantite == null ? 1 : lireNombre(x.quantite, 'Quantité', 0.01, 10000, 2);
      var p = lireMontant(x.prix, 'Prix', 1e5); if (p == null) p = 0;
      if (!lib && !p) return null;
      if (!lib) throw new Error('Désignation manquante pour une ligne à ' + euros(p));
      return {libelle: lib, quantite: q, prix: p};
    }).filter(Boolean);
    if (out.length > 30) throw new Error('30 lignes au plus');
    return out;
  }
  /* Texte « désignation ; quantité ; prix » (une ligne par prestation) */
  C.lireLignesPiece = function (t) {
    return lignesPiece(String(t || '').split(/\n/).map(function (l) {
      l = l.trim(); if (!l) return null;
      var p = l.split(/\s*;\s*/);
      if (p.length === 1) return {libelle: p[0], quantite: 1, prix: 0};
      if (p.length === 2) return {libelle: p[0], quantite: 1, prix: p[1]};
      return {libelle: p[0], quantite: p[1], prix: p[2]};
    }).filter(Boolean));
  };
  C.texteLignesPiece = function (l) { return (l || []).map(function (x) { return x.libelle + ' ; ' + String(x.quantite).replace('.', ',') + ' ; ' + String(x.prix).replace('.', ','); }).join('\n'); };
  C.totalPiece = function (f) { return arrondi((f.lignes || []).reduce(function (t, x) { return t + arrondi(x.quantite * x.prix); }, 0)); };
  function nettoyerClient(d, c) {
    c = c || {};
    if (c.adherentId) {
      var a = parId(d.adherents || [], c.adherentId); if (!a) throw new Error('Adhérent introuvable');
      return {adherentId: a.id, nom: C.nomComplet(a), adresse: long(c.adresse !== undefined ? c.adresse : [a.adresse, [a.cp, a.ville].filter(Boolean).join(' ')].filter(Boolean).join('\n'), 300), mail: txt(c.mail !== undefined ? c.mail : a.mail, 120), pro: !!c.pro};
    }
    var nom = txt(c.nom, 120); if (!nom) throw new Error('À qui est faite la facture ou le devis ?');
    var mail = txt(c.mail, 120); if (mail && C.mailValide && !C.mailValide(mail)) throw new Error('Adresse mail impossible : ' + mail);
    return {adherentId: '', nom: nom, adresse: long(c.adresse, 300), mail: mail, pro: !!c.pro};
  }
  /* Numéro suivant pour l'année : F2027-001, F2027-002… (D pour les devis), sans trou */
  C.numeroSuivant = function (d, type, annee) {
    var pre = (type === 'devis' ? 'D' : 'F') + annee + '-', max = 0;
    (d.factures || []).forEach(function (f) { if (f.numero && f.numero.indexOf(pre) === 0) { var n = +f.numero.slice(pre.length); if (n > max) max = n; } });
    var s = String(max + 1); while (s.length < 3) s = '0' + s;
    return pre + s;
  };
  C.nouvellePiece = function (d, x, auj) {
    var l = tableau(d, 'factures'); if (l.length >= 3000) throw new Error('3 000 pièces au plus');
    x = x || {}; auj = auj0(auj);
    var type = x.type === 'devis' ? 'devis' : 'facture', date = lireDate(x.date, 'Date') || auj;
    var lignes = Array.isArray(x.lignes) ? lignesPiece(x.lignes) : C.lireLignesPiece(x.lignesTexte);
    if (!lignes.length) throw new Error('Ajoutez au moins une prestation');
    var f = {id: C.id(type === 'devis' ? 'dv' : 'fa'), type: type, numero: C.numeroSuivant(d, type, date.slice(0, 4)), date: date,
      client: nettoyerClient(d, x.client), lignes: lignes, objet: C.OBJETS[x.objet] ? x.objet : 'individuel', note: long(x.note, 1000),
      statut: type === 'devis' ? 'attente' : 'emise', paiementIds: [], relances: [], envois: [], cree: auj};
    var delai = C.reglages(d).facture.delaiJours;
    f.echeance = lireDate(x.echeance, type === 'devis' ? 'Validité' : 'Échéance') || C.ajouterJours(date, type === 'devis' ? 30 : delai);
    if (f.echeance < date) throw new Error(type === 'devis' ? 'Le devis ne peut pas finir avant sa date' : 'L’échéance ne peut pas être avant la date de la facture');
    if (type === 'facture' && C.totalPiece(f) <= 0) throw new Error('Une facture doit avoir un montant');
    if (x.devisId) f.devisId = x.devisId;
    l.push(f); return f;
  };
  /* Une facture envoyée ou payée ne se modifie plus (on l'annule et on en refait une) */
  C.factureVerrouillee = function (f) { return f.type === 'facture' && (f.statut === 'annulee' || (f.paiementIds || []).length > 0 || (f.envois || []).length > 0); };
  C.modifierPiece = function (d, id, x) {
    var f = parId(d.factures || [], id); if (!f) throw new Error('Pièce introuvable');
    if (C.factureVerrouillee(f)) throw new Error('Facture déjà envoyée ou payée : elle ne se modifie plus. Annulez-la et faites-en une nouvelle.');
    x = x || {};
    if (x.date !== undefined) { var dt = lireDate(x.date, 'Date'); if (dt && dt.slice(0, 4) !== f.numero.slice(1, 5)) throw new Error('La date doit rester en ' + f.numero.slice(1, 5) + ' (numéro ' + f.numero + ')'); if (dt) f.date = dt; }
    if (x.client !== undefined) f.client = nettoyerClient(d, x.client);
    if (x.lignes !== undefined || x.lignesTexte !== undefined) { var lg = Array.isArray(x.lignes) ? lignesPiece(x.lignes) : C.lireLignesPiece(x.lignesTexte); if (!lg.length) throw new Error('Ajoutez au moins une prestation'); f.lignes = lg; }
    if (x.objet !== undefined && C.OBJETS[x.objet]) f.objet = x.objet;
    if (x.note !== undefined) f.note = long(x.note, 1000);
    if (x.echeance !== undefined) { var e = lireDate(x.echeance, 'Échéance'); if (e) { if (e < f.date) throw new Error('L’échéance ne peut pas être avant la date'); f.echeance = e; } }
    if (f.type === 'facture' && C.totalPiece(f) <= 0) throw new Error('Une facture doit avoir un montant');
    if (f.type === 'devis' && x.statut && C.STATUTS_DEVIS[x.statut]) f.statut = x.statut;
    return f;
  };
  C.supprimerPiece = function (d, id) {
    var f = parId(d.factures || [], id); if (!f) throw new Error('Pièce introuvable');
    if (f.type === 'facture') throw new Error('Une facture ne se supprime pas (numérotation sans trou) : annulez-la.');
    d.factures = d.factures.filter(function (x) { return x.id !== id; }); return true;
  };
  C.annulerFacture = function (d, id, motif, auj) {
    var f = parId(d.factures || [], id); if (!f || f.type !== 'facture') throw new Error('Facture introuvable');
    if ((f.paiementIds || []).some(function (p) { return parId(d.paiements, p); })) throw new Error('Facture déjà encaissée : supprimez d’abord le paiement si c’est une erreur');
    f.statut = 'annulee'; f.annulee = {date: auj0(auj), motif: txt(motif, 200)}; return f;
  };
  C.devisVersFacture = function (d, devisId, auj) {
    var v = parId(d.factures || [], devisId); if (!v || v.type !== 'devis') throw new Error('Devis introuvable');
    if (v.factureId && parId(d.factures, v.factureId)) throw new Error('Ce devis a déjà sa facture');
    var f = C.nouvellePiece(d, {type: 'facture', date: auj0(auj), client: v.client, lignes: v.lignes, objet: v.objet, note: v.note, devisId: v.id}, auj);
    v.statut = 'accepte'; v.factureId = f.id; return f;
  };
  C.payeFacture = function (d, f) { return arrondi((f.paiementIds || []).reduce(function (t, id) { var p = parId(d.paiements, id); return t + (p ? p.montant : 0); }, 0)); };
  C.etatFacture = function (d, f, auj) {
    auj = auj0(auj);
    var total = C.totalPiece(f);
    if (f.type === 'devis') return {total: total, statut: f.statut, expire: f.statut === 'attente' && f.echeance < auj};
    if (f.statut === 'annulee') return {total: total, paye: 0, reste: 0, statut: 'annulee', joursRetard: 0};
    var paye = C.payeFacture(d, f), reste = arrondi(Math.max(0, total - paye)), j = C.ecartJours(f.echeance, auj);
    var statut = reste < 0.005 ? 'payee' : j > 0 ? 'retard' : paye > 0 ? 'partielle' : 'attente';
    return {total: total, paye: paye, reste: reste, statut: statut, joursRetard: statut === 'retard' ? j : 0};
  };
  C.encaisserFacture = function (d, id, x) {
    var f = parId(d.factures || [], id); if (!f || f.type !== 'facture') throw new Error('Facture introuvable');
    if (f.statut === 'annulee') throw new Error('Facture annulée');
    x = x || {};
    var e = C.etatFacture(d, f), m = x.montant === '' || x.montant == null ? e.reste : lireMontant(x.montant, 'Montant', 1e6);
    if (!(m > 0)) throw new Error('Rien à encaisser');
    if (m > e.reste + 0.005) throw new Error('Le montant dépasse ce qui reste à payer (' + euros(e.reste) + ')');
    var date = lireDate(x.date, 'Date') || C.dateISO(new Date());
    var p = C.ajouterPaiement(d, {date: date, montant: m, mode: x.mode || 'virement', objet: f.objet, adherentId: f.client.adherentId || '', libelle: 'Facture ' + f.numero + (f.client.adherentId ? '' : ' — ' + f.client.nom), ref: x.ref || ''});
    p.factureId = f.id; f.paiementIds.push(p.id);
    return p;
  };
  C.noterEnvoiPiece = function (d, id, moyen, auj) {
    var f = parId(d.factures || [], id); if (!f) throw new Error('Pièce introuvable');
    f.envois.push({date: auj0(auj), moyen: ['mail', 'main', 'courrier', 'whatsapp'].indexOf(moyen) >= 0 ? moyen : 'mail'}); return f;
  };
  /* Relances : courtoise, puis ferme, puis dernière (8 jours) */
  C.relanceFacture = function (d, f, auj) {
    auj = auj0(auj);
    var e = C.etatFacture(d, f, auj), a = d.asso || {}, n = Math.min(3, (f.relances || []).length + 1), sign = '\n\n' + (a.responsable || '') + '\n' + (a.nom || '');
    var deb = 'Bonjour,\n\n', ref = 'la facture ' + f.numero + ' du ' + dfr(f.date) + ' (' + euros(e.total) + ')';
    var corps = n === 1 ? 'Sauf erreur de ma part, ' + ref + ' attend encore son règlement : il reste ' + euros(e.reste) + ', à régler depuis le ' + dfr(f.echeance) + '. Si c’est déjà fait, merci de ne pas tenir compte de ce message.'
      : n === 2 ? 'Je reviens vers vous au sujet de ' + ref + ', échue depuis le ' + dfr(f.echeance) + '. Il reste ' + euros(e.reste) + ' à régler. Merci de me dire quand le paiement pourra être fait.'
      : 'Malgré mes deux messages, ' + ref + ' n’est toujours pas réglée (' + euros(e.reste) + ' restant dus depuis le ' + dfr(f.echeance) + '). Merci de régler sous 8 jours, ou de m’appeler pour trouver une solution.';
    return {niveau: n, sujet: (n === 3 ? 'Dernière relance — ' : 'Rappel — ') + 'facture ' + f.numero, texte: deb + corps + (a.iban && n > 1 ? '\n\nIBAN de l’association : ' + a.iban : '') + sign};
  };
  C.noterRelanceFacture = function (d, id, auj) {
    var f = parId(d.factures || [], id); if (!f) throw new Error('Facture introuvable');
    var e = C.etatFacture(d, f, auj); if (e.statut !== 'retard') throw new Error('Cette facture n’est pas en retard');
    f.relances.push({date: auj0(auj), niveau: Math.min(3, f.relances.length + 1)}); return f;
  };
  /* Contenu de la pièce (sert au PDF) : en-tête, client, lignes, total, mentions obligatoires */
  C.contenuPiece = function (d, f) {
    var a = d.asso || {}, r = C.reglages(d).facture, total = C.totalPiece(f), mentions = [];
    var emet = [a.nom || 'Association', 'Association loi 1901', a.adresse, [a.cp, a.ville].filter(Boolean).join(' '), a.siret ? 'SIRET ' + a.siret : '', a.rna ? 'RNA ' + a.rna : '', a.tel, a.mail].filter(Boolean);
    if (C.MENTIONS_TVA[r.mention]) mentions.push(C.MENTIONS_TVA[r.mention]);
    if (f.type === 'facture') {
      mentions.push('Date d’échéance : ' + dfr(f.echeance) + '. Pas d’escompte pour paiement anticipé.');
      if (f.client.pro) mentions.push('En cas de retard de paiement : pénalités au taux de trois fois le taux d’intérêt légal, et indemnité forfaitaire de 40 € pour frais de recouvrement.');
      if (a.iban) mentions.push('Règlement par virement : IBAN ' + a.iban);
      if (f.devisId) { var v = parId(d.factures || [], f.devisId); if (v) mentions.push('Selon le devis ' + v.numero + ' du ' + dfr(v.date) + '.'); }
    } else mentions.push('Devis valable jusqu’au ' + dfr(f.echeance) + '. Bon pour accord : date et signature.');
    var alertes = [];
    if (!a.adresse || !a.ville) alertes.push('Adresse de l’association manquante (Réglages › Association) : elle est obligatoire sur une facture.');
    if (f.client.pro && !f.client.adresse) alertes.push('Adresse du client manquante : obligatoire pour un client professionnel ou une collectivité.');
    return {titre: (f.type === 'devis' ? 'DEVIS' : 'FACTURE') + ' N° ' + f.numero, date: dfr(f.date), emetteur: emet, client: [f.client.nom].concat(f.client.adresse ? f.client.adresse.split('\n') : []),
      lignes: f.lignes.map(function (x) { return {libelle: x.libelle, quantite: x.quantite, prix: x.prix, total: arrondi(x.quantite * x.prix)}; }), total: total, mentions: mentions, note: f.note, alertes: alertes};
  };
  C.bilanFactures = function (d, saison, auj) {
    var o = {emises: 0, total: 0, paye: 0, reste: 0, retard: 0, montantRetard: 0, devisAttente: 0};
    (d.factures || []).forEach(function (f) {
      if (saison && !C.dansSaison(f.date, saison)) return;
      var e = C.etatFacture(d, f, auj);
      if (f.type === 'devis') { if (f.statut === 'attente' && !e.expire) o.devisAttente++; return; }
      if (e.statut === 'annulee') return;
      o.emises++; o.total += e.total; o.paye += e.paye; o.reste += e.reste; if (e.statut === 'retard') { o.retard++; o.montantRetard += e.reste; }
    });
    ['total', 'paye', 'reste', 'montantRetard'].forEach(function (k) { o[k] = arrondi(o[k]); });
    return o;
  };

  /* =================================================================== 4. Voiture */
  /* Barème kilométrique des voitures (brochure fiscale 2026, inchangé depuis l'arrêté du 26 février 2023).
     [jusqu'à 5 000 km : d × a] [5 001 à 20 000 km : d × b + c] [au-delà : d × e] */
  C.BAREME_KM = {
    thermique: {3: [0.529, 0.316, 1065, 0.370], 4: [0.606, 0.340, 1330, 0.407], 5: [0.636, 0.357, 1395, 0.427], 6: [0.665, 0.374, 1457, 0.447], 7: [0.697, 0.394, 1515, 0.470]},
    electrique: {3: [0.635, 0.379, 1278, 0.444], 4: [0.727, 0.408, 1596, 0.488], 5: [0.763, 0.428, 1674, 0.512], 6: [0.798, 0.449, 1748, 0.536], 7: [0.836, 0.473, 1818, 0.564]}
  };
  C.BAREME_KM_SOURCE = 'Barème kilométrique 2026 des voitures (impots.gouv.fr, economie.gouv.fr), électriques majorées de 20 %';
  C.ENERGIES = {thermique: 'Essence, diesel, hybride', electrique: '100 % électrique'};
  C.indemniteKm = function (cv, energie, km) {
    km = +km; if (!isFinite(km) || km <= 0) return 0;
    var c = Math.max(3, Math.min(7, Math.round(+cv) || 3)), b = (C.BAREME_KM[energie] || C.BAREME_KM.thermique)[c];
    return arrondi(km <= 5000 ? km * b[0] : km <= 20000 ? km * b[1] + b[2] : km * b[3]);
  };
  C.PROPRIETAIRES = {perso: 'Voiture personnelle (indemnités kilométriques)', asso: 'Voiture de l’association (frais réels)'};
  function nettoyerVehicule(x, base) {
    x = x || {}; base = base || {};
    var g = function (k) { return x[k] !== undefined ? x[k] : base[k]; };
    var nom = txt(g('nom'), 60); if (!nom) throw new Error('Nom de la voiture ? (ex. : Clio de Sarah)');
    var cv = lireNombre(g('cv'), 'Puissance fiscale', 1, 50, 0); if (cv == null) throw new Error('Puissance fiscale (CV) ? Elle est sur la carte grise, case P.6');
    var km = lireNombre(g('kmReleve'), 'Compteur', 0, 2000000, 0);
    return {nom: nom, immat: txt(g('immat'), 15).toUpperCase(), cv: cv, energie: C.ENERGIES[g('energie')] ? g('energie') : 'thermique', proprietaire: g('proprietaire') === 'asso' ? 'asso' : 'perso',
      kmReleve: km == null ? 0 : km, kmDate: lireDate(g('kmDate'), 'Date du relevé') || '', ct: lireDate(g('ct'), 'Contrôle technique'), assurance: lireDate(g('assurance'), 'Échéance de l’assurance'), actif: g('actif') !== false};
  }
  C.nouveauVehicule = function (d, x, auj) {
    var l = tableau(d, 'vehicules'); if (l.length >= 10) throw new Error('10 véhicules au plus');
    var v = nettoyerVehicule(x); v.id = C.id('ve'); if (!v.kmDate) v.kmDate = auj0(auj); l.push(v); return v;
  };
  C.modifierVehicule = function (d, id, x) { var v = parId(d.vehicules || [], id); if (!v) throw new Error('Véhicule introuvable'); Object.assign(v, nettoyerVehicule(x, v)); return v; };
  C.supprimerVehicule = function (d, id) {
    var v = parId(d.vehicules || [], id); if (!v) throw new Error('Véhicule introuvable');
    if ((d.trajets || []).some(function (t) { return t.vehiculeId === id && t.ikId; })) throw new Error('Des indemnités ont déjà été calculées avec cette voiture : gardez-la (décochez « en service »)');
    ['trajets', 'entretiens', 'pleins'].forEach(function (k) { d[k] = (d[k] || []).filter(function (x) { return x.vehiculeId !== id; }); });
    (d.depenses || []).forEach(function (x) { if (x.vehiculeId === id) delete x.vehiculeId; });
    d.vehicules = d.vehicules.filter(function (x) { return x.id !== id; }); return true;
  };
  /* Distances : chaque lieu garde ses km depuis le domicile (aller) */
  C.reglerKmLieu = function (d, lieuId, km) {
    var l = parId(d.lieux || [], lieuId); if (!l) throw new Error('Lieu introuvable');
    var k = lireNombre(km, 'Distance', 0, 1000, 1); if (k == null || k === 0) delete l.kmAller; else l.kmAller = k; return l;
  };
  /* Estimation à vol d'oiseau × 1,3 (les routes tournent) — à corriger avec le compteur */
  C.distanceEstimee = function (lat1, lon1, lat2, lon2) {
    if (![lat1, lon1, lat2, lon2].every(function (x) { return isFinite(+x) && x !== '' && x != null; })) return null;
    var R = 6371, r = Math.PI / 180, dl = (lat2 - lat1) * r, dn = (lon2 - lon1) * r;
    var a = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dn / 2) * Math.sin(dn / 2);
    return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(a))) * 1.3 * 10) / 10;
  };
  C.reglerDomicile = function (d, x) {
    x = x || {}; var lat = +x.lat, lon = +x.lon;
    if (x.lat != null && x.lat !== '' && !(C.positionValide ? C.positionValide(lat, lon) : isFinite(lat) && isFinite(lon))) throw new Error('Position impossible');
    d.trajetsConfig = {commune: txt(x.commune, 80), lat: x.lat != null && x.lat !== '' ? lat : null, lon: x.lon != null && x.lon !== '' ? lon : null};
    return d.trajetsConfig;
  };
  function nettoyerTrajet(d, x) {
    x = x || {};
    var v = parId(d.vehicules || [], x.vehiculeId); if (!v) throw new Error('Choisissez la voiture');
    var km = lireNombre(x.km, 'Distance', 0.1, 2000, 1); if (km == null) throw new Error('Combien de kilomètres ?');
    var date = lireDate(x.date, 'Date'); if (!date) throw new Error('Date du trajet ?');
    return {vehiculeId: v.id, date: date, km: km, motif: txt(x.motif, 120) || 'Déplacement pour l’association', depart: txt(x.depart, 80), arrivee: txt(x.arrivee, 80), ref: txt(x.ref, 80)};
  }
  C.ajouterTrajet = function (d, x) {
    var l = tableau(d, 'trajets'); if (l.length >= 20000) throw new Error('20 000 trajets au plus');
    var t = nettoyerTrajet(d, x);
    if (t.ref && l.some(function (y) { return y.ref === t.ref && y.vehiculeId === t.vehiculeId; })) throw new Error('Ce trajet est déjà noté');
    t.id = C.id('tj'); l.push(t); return t;
  };
  C.modifierTrajet = function (d, id, x) {
    var t = parId(d.trajets || [], id); if (!t) throw new Error('Trajet introuvable');
    if (t.ikId) throw new Error('Indemnité déjà calculée pour ce trajet : supprimez d’abord la dépense d’indemnités');
    var n = nettoyerTrajet(d, Object.assign({}, t, x)); Object.assign(t, n); return t;
  };
  C.supprimerTrajet = function (d, id) {
    var t = parId(d.trajets || [], id); if (!t) throw new Error('Trajet introuvable');
    if (t.ikId && parId(d.depenses || [], t.ikId)) throw new Error('Indemnité déjà calculée pour ce trajet : supprimez d’abord la dépense d’indemnités');
    d.trajets = d.trajets.filter(function (x) { return x.id !== id; }); return true;
  };
  /* Trajets à noter : cours, stages et accompagnements à domicile passés, pas encore notés (aller-retour) */
  C.trajetsAProposer = function (d, vehiculeId, du, au, auj) {
    auj = auj0(auj); if (!dateOK(du) || !dateOK(au) || au < du) return [];
    if (au > auj) au = auj;
    if (au < du || !C.evenements) return [];
    var deja = {}; (d.trajets || []).forEach(function (t) { if (t.vehiculeId === vehiculeId && t.ref) deja[t.ref] = 1; });
    var lieuxNom = {}; (d.lieux || []).forEach(function (l) { lieuxNom[String(l.nom || '').toLowerCase()] = l; });
    var out = [], vus = {};
    /* par tranches de 60 jours (limite du calendrier) */
    for (var a = du; a <= au; a = C.ajouterJours(a, 60)) {
      var b = C.ajouterJours(a, 59); if (b > au) b = au;
      C.evenements(d, a, b).forEach(function (e) {
        if (e.annule || vus[e.cle] || deja[e.cle]) return;
        var km = null, lieu = '';
        if (e.type === 'cours' && e.lieuCle && e.lieuCle.indexOf('l:') === 0) { var l = parId(d.lieux || [], e.lieuCle.slice(2)); if (!l) return; lieu = l.nom; km = l.kmAller ? arrondi(2 * l.kmAller) : null; }
        else if (e.type === 'stage') { var st = parId(d.stages || [], e.ref.id), ls = st && lieuxNom[String(st.lieu || '').toLowerCase()]; lieu = (st && st.lieu) || ''; km = ls && ls.kmAller ? arrondi(2 * ls.kmAller) : st && st.kmAller ? arrondi(2 * st.kmAller) : null; }
        else if (e.type === 'individuel') { var x = parId(d.individuels || [], e.ref.id); if (!x || x.lieu !== 'domicile') return; lieu = e.titre.replace(/^Accompagnement — /, 'chez '); km = +x.km > 0 ? arrondi(2 * x.km) : null; }
        else return;
        vus[e.cle] = 1;
        out.push({ref: e.cle, date: e.date, titre: e.titre, lieu: lieu, km: km, motif: (e.type === 'cours' ? 'Cours' : e.type === 'stage' ? 'Stage' : 'Accompagnement') + (lieu ? ' — ' + lieu : '')});
      });
    }
    return out.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; });
  };
  C.ajouterTrajetsProposes = function (d, vehiculeId, liste) {
    var n = 0, sans = 0;
    (liste || []).forEach(function (p) {
      if (!(+p.km > 0)) { sans++; return; }
      if ((d.trajets || []).some(function (t) { return t.ref === p.ref && t.vehiculeId === vehiculeId; })) return;
      C.ajouterTrajet(d, {vehiculeId: vehiculeId, date: p.date, km: p.km, motif: p.motif, ref: p.ref, arrivee: p.lieu}); n++;
    });
    return {ajoutes: n, sansKm: sans};
  };
  /* Indemnités d'une liste de trajets : le barème s'applique au total de l'année civile
     (montant = barème(km déjà indemnisés + nouveaux) − barème(km déjà indemnisés)) */
  C.calculIK = function (d, vehiculeId, trajetIds) {
    var v = parId(d.vehicules || [], vehiculeId); if (!v) throw new Error('Véhicule introuvable');
    var choisis = (d.trajets || []).filter(function (t) { return t.vehiculeId === vehiculeId && !t.ikId && trajetIds.indexOf(t.id) >= 0; });
    var parAn = {};
    choisis.forEach(function (t) { var a = t.date.slice(0, 4); parAn[a] = parAn[a] || {km: 0, deja: 0}; parAn[a].km += t.km; });
    Object.keys(parAn).forEach(function (a) { parAn[a].deja = (d.trajets || []).filter(function (t) { return t.vehiculeId === vehiculeId && t.ikId && t.date.slice(0, 4) === a; }).reduce(function (s, t) { return s + t.km; }, 0); });
    var detail = Object.keys(parAn).sort().map(function (a) {
      var p = parAn[a], km = Math.round(p.km * 10) / 10, deja = Math.round(p.deja * 10) / 10;
      return {annee: a, km: km, deja: deja, montant: arrondi(C.indemniteKm(v.cv, v.energie, deja + km) - C.indemniteKm(v.cv, v.energie, deja))};
    });
    return {trajets: choisis, km: Math.round(choisis.reduce(function (s, t) { return s + t.km; }, 0) * 10) / 10, montant: arrondi(detail.reduce(function (s, x) { return s + x.montant; }, 0)), detail: detail};
  };
  C.enregistrerIK = function (d, vehiculeId, trajetIds, auj) {
    var v = parId(d.vehicules || [], vehiculeId); if (!v) throw new Error('Véhicule introuvable');
    if (v.proprietaire === 'asso') throw new Error('Voiture de l’association : pas d’indemnités, notez les frais réels (pleins, entretien)');
    var r = C.calculIK(d, vehiculeId, trajetIds || []); if (!r.trajets.length) throw new Error('Aucun trajet à indemniser');
    var dates = r.trajets.map(function (t) { return t.date; }).sort();
    var dep = C.ajouterDepense(d, {date: auj0(auj), libelle: 'Indemnités kilométriques ' + v.nom + ' — ' + String(r.km).replace('.', ',') + ' km (' + dfr(dates[0]) + ' au ' + dfr(dates[dates.length - 1]) + ')', categorie: 'deplacement', montant: r.montant, mode: 'virement', vehiculeId: v.id, aPayer: true});
    dep.trajetIds = r.trajets.map(function (t) { return t.id; });
    r.trajets.forEach(function (t) { t.ikId = dep.id; });
    return {depense: dep, calcul: r};
  };
  /* Si la dépense d'indemnités est supprimée, ses trajets redeviennent à indemniser */
  C.libererTrajetsIK = function (d) { var ids = {}; (d.depenses || []).forEach(function (x) { ids[x.id] = 1; }); (d.trajets || []).forEach(function (t) { if (t.ikId && !ids[t.ikId]) delete t.ikId; }); };
  /* Entretien et pleins */
  C.TYPES_ENTRETIEN = {vidange: 'Vidange', revision: 'Révision', pneus: 'Pneus', freins: 'Freins', ct: 'Contrôle technique', courroie: 'Courroie de distribution', batterie: 'Batterie', assurance: 'Assurance', reparation: 'Réparation', autre: 'Autre'};
  /* Suggestions pour le prochain entretien (à adapter au carnet du constructeur) */
  C.PROCHAIN_ENTRETIEN = {vidange: {km: 15000, mois: 12}, revision: {mois: 12}, ct: {mois: 24}, assurance: {mois: 12}};
  C.suggestionProchain = function (type, date, km) {
    var s = C.PROCHAIN_ENTRETIEN[type]; if (!s || !dateOK(date)) return {date: '', km: null};
    var dd = new Date(date + 'T12:00:00'); dd.setMonth(dd.getMonth() + (s.mois || 0));
    return {date: s.mois ? C.dateISO(dd) : '', km: s.km && +km > 0 ? +km + s.km : null};
  };
  C.ajouterEntretien = function (d, x) {
    x = x || {}; var l = tableau(d, 'entretiens'); if (l.length >= 2000) throw new Error('2 000 entretiens au plus');
    var v = parId(d.vehicules || [], x.vehiculeId); if (!v) throw new Error('Choisissez la voiture');
    var date = lireDate(x.date, 'Date'); if (!date) throw new Error('Date de l’entretien ?');
    var e = {id: C.id('en'), vehiculeId: v.id, date: date, type: C.TYPES_ENTRETIEN[x.type] ? x.type : 'autre', km: lireNombre(x.km, 'Compteur', 0, 2000000, 0), montant: lireMontant(x.montant, 'Montant', 1e5),
      garage: txt(x.garage, 80), note: long(x.note, 500), prochaineDate: lireDate(x.prochaineDate, 'Prochaine date'), prochainKm: lireNombre(x.prochainKm, 'Prochain kilométrage', 0, 2000000, 0)};
    if (x.prestataireId && parId(d.prestataires || [], x.prestataireId)) { e.prestataireId = x.prestataireId; if (!e.garage) e.garage = parId(d.prestataires, x.prestataireId).nom; }
    if (e.prochaineDate && e.prochaineDate <= date) throw new Error('Le prochain entretien doit être après celui-ci');
    if (e.prochainKm != null && e.km != null && e.prochainKm <= e.km) throw new Error('Le prochain kilométrage doit être plus grand que le compteur');
    if (e.type === 'ct' && e.prochaineDate) v.ct = e.prochaineDate;
    if (e.type === 'assurance' && e.prochaineDate) v.assurance = e.prochaineDate;
    /* voiture de l'association : la facture du garage entre dans les dépenses */
    if (v.proprietaire === 'asso' && e.montant) {
      var dep = C.ajouterDepense(d, {date: date, libelle: C.TYPES_ENTRETIEN[e.type] + ' — ' + v.nom, categorie: e.type === 'assurance' ? 'assurance' : 'deplacement', montant: e.montant, mode: x.mode || 'cheque', vehiculeId: v.id, prestataireId: e.prestataireId});
      e.depenseId = dep.id;
    }
    l.push(e); return e;
  };
  C.supprimerEntretien = function (d, id) {
    var e = parId(d.entretiens || [], id); if (!e) throw new Error('Entretien introuvable');
    if (e.depenseId) d.depenses = (d.depenses || []).filter(function (x) { return x.id !== e.depenseId; });
    d.entretiens = d.entretiens.filter(function (x) { return x.id !== id; }); return true;
  };
  C.ajouterPlein = function (d, x) {
    x = x || {}; var l = tableau(d, 'pleins'); if (l.length >= 5000) throw new Error('5 000 pleins au plus');
    var v = parId(d.vehicules || [], x.vehiculeId); if (!v) throw new Error('Choisissez la voiture');
    var date = lireDate(x.date, 'Date'); if (!date) throw new Error('Date du plein ?');
    var p = {id: C.id('pl'), vehiculeId: v.id, date: date, km: lireNombre(x.km, 'Compteur', 0, 2000000, 0), quantite: lireNombre(x.quantite, v.energie === 'electrique' ? 'kWh' : 'Litres', 0.1, 300, 2), montant: lireMontant(x.montant, 'Montant', 1000), plein: x.plein !== false};
    if (p.montant == null) throw new Error('Montant du plein ?');
    if (v.proprietaire === 'asso') { var dep = C.ajouterDepense(d, {date: date, libelle: 'Carburant — ' + v.nom, categorie: 'deplacement', montant: p.montant, mode: x.mode || 'especes', vehiculeId: v.id}); p.depenseId = dep.id; }
    l.push(p); return p;
  };
  C.supprimerPlein = function (d, id) {
    var p = parId(d.pleins || [], id); if (!p) throw new Error('Plein introuvable');
    if (p.depenseId) d.depenses = (d.depenses || []).filter(function (x) { return x.id !== p.depenseId; });
    d.pleins = d.pleins.filter(function (x) { return x.id !== id; }); return true;
  };
  /* Compteur estimé : dernier relevé connu (fiche, plein, entretien) + trajets notés depuis */
  C.kmActuel = function (d, vehiculeId) {
    var v = parId(d.vehicules || [], vehiculeId); if (!v) return null;
    var rel = [{date: v.kmDate || '', km: v.kmReleve || 0}];
    (d.pleins || []).concat(d.entretiens || []).forEach(function (x) { if (x.vehiculeId === vehiculeId && x.km != null) rel.push({date: x.date, km: x.km}); });
    rel.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.km - b.km; });
    var r = rel[rel.length - 1];
    var apres = (d.trajets || []).filter(function (t) { return t.vehiculeId === vehiculeId && t.date > r.date; }).reduce(function (s, t) { return s + t.km; }, 0);
    return Math.round(r.km + apres);
  };
  /* Consommation et coût au km (entre le premier et le dernier plein avec compteur) */
  C.consommation = function (d, vehiculeId) {
    var l = (d.pleins || []).filter(function (p) { return p.vehiculeId === vehiculeId && p.km != null; }).sort(function (a, b) { return a.km - b.km; });
    if (l.length < 2 || l[l.length - 1].km <= l[0].km) return null;
    var km = l[l.length - 1].km - l[0].km, suite = l.slice(1);
    var q = suite.reduce(function (s, p) { return s + (p.quantite || 0); }, 0), m = suite.reduce(function (s, p) { return s + p.montant; }, 0);
    return {km: km, quantite: Math.round(q * 100) / 100, parCent: q ? Math.round(q / km * 1000) / 10 : null, coutKm: Math.round(m / km * 1000) / 1000};
  };
  C.bilanVehicule = function (d, vehiculeId, saison) {
    var v = parId(d.vehicules || [], vehiculeId); if (!v) return null;
    var dans = function (x) { return !saison || C.dansSaison(x.date, saison); };
    var tr = (d.trajets || []).filter(function (t) { return t.vehiculeId === vehiculeId && dans(t); });
    var ik = (d.depenses || []).filter(function (x) { return x.vehiculeId === vehiculeId && dans(x) && /^Indemnités kilométriques/.test(x.libelle); });
    var en = (d.entretiens || []).filter(function (e) { return e.vehiculeId === vehiculeId && dans(e); });
    var pl = (d.pleins || []).filter(function (p) { return p.vehiculeId === vehiculeId && dans(p); });
    var s = function (l, k) { return arrondi(l.reduce(function (t, x) { return t + (+x[k] || 0); }, 0)); };
    return {vehicule: v, trajets: tr.length, km: Math.round(tr.reduce(function (t, x) { return t + x.km; }, 0) * 10) / 10, aIndemniser: Math.round(tr.filter(function (t) { return !t.ikId; }).reduce(function (t, x) { return t + x.km; }, 0) * 10) / 10,
      indemnites: s(ik, 'montant'), entretien: s(en, 'montant'), carburant: s(pl, 'montant'), conso: C.consommation(d, vehiculeId), kmActuel: C.kmActuel(d, vehiculeId)};
  };
  /* Alertes voiture : contrôle technique, assurance, prochain entretien (date ou kilométrage) */
  C.REGLAGES_DEFAUT.voiture = {alerteJours: 30, alerteKm: 1000};
  if (C.BORNES_REGLAGES) { C.BORNES_REGLAGES['voiture.alerteJours'] = [7, 90, 1]; C.BORNES_REGLAGES['voiture.alerteKm'] = [100, 5000, 100]; }
  C.alertesVehicules = function (d, auj) {
    auj = auj0(auj); var r = C.reglages(d).voiture, out = [];
    (d.vehicules || []).filter(function (v) { return v.actif !== false; }).forEach(function (v) {
      var km = C.kmActuel(d, v.id);
      [['ct', 'Contrôle technique'], ['assurance', 'Assurance']].forEach(function (k) {
        if (!v[k[0]]) return; var j = C.ecartJours(auj, v[k[0]]);
        if (j <= r.alerteJours) out.push({cle: 'v-' + k[0] + '-' + v.id + '-' + v[k[0]], vehiculeId: v.id, type: k[0], date: v[k[0]], jours: j, titre: k[1] + ' — ' + v.nom, detail: (j < 0 ? 'Dépassé depuis le ' : 'Avant le ') + dfr(v[k[0]]), niveau: j < 0 ? 'bad' : 'warn'});
      });
      /* dernier entretien de chaque type : seul lui compte pour « le prochain » */
      var dernier = {};
      (d.entretiens || []).filter(function (e) { return e.vehiculeId === v.id; }).forEach(function (e) { if (!dernier[e.type] || e.date >= dernier[e.type].date) dernier[e.type] = e; });
      Object.keys(dernier).forEach(function (t) {
        var e = dernier[t]; if (t === 'ct' || t === 'assurance') return;
        var jd = e.prochaineDate ? C.ecartJours(auj, e.prochaineDate) : null, rk = e.prochainKm != null && km != null ? e.prochainKm - km : null;
        var parDate = jd != null && jd <= r.alerteJours, parKm = rk != null && rk <= r.alerteKm;
        if (!parDate && !parKm) return;
        out.push({cle: 'v-ent-' + e.id, vehiculeId: v.id, type: 'entretien', date: e.prochaineDate || auj, jours: jd != null ? jd : 0, titre: C.TYPES_ENTRETIEN[t] + ' à prévoir — ' + v.nom,
          detail: [parDate ? (jd < 0 ? 'dépassé depuis le ' : 'avant le ') + dfr(e.prochaineDate) : '', parKm ? (rk < 0 ? 'dépassé de ' + (-rk) + ' km' : 'dans ' + rk + ' km') + ' (compteur estimé ' + km + ' km)' : ''].filter(Boolean).join(' · '),
          niveau: (jd != null && jd < 0) || (rk != null && rk < 0) ? 'bad' : 'warn'});
      });
    });
    return out;
  };

  /* =================================================================== 3b. Compta : par prestataire, par véhicule, à payer */
  var comptaBase = C.compta;
  if (!comptaBase.__v126) {
    C.compta = function (d, saison) {
      var r = comptaBase.apply(this, arguments), pp = {}, pv = {}, ap = {n: 0, montant: 0};
      (d.depenses || []).forEach(function (x) {
        if (x.aPayer) { ap.n++; ap.montant += x.montant; }
        if (!C.dansSaison(x.date, saison)) return;
        var n = C.nomPrestataireDepense(d, x); if (n) { var k = x.prestataireId || 'nom:' + n; pp[k] = pp[k] || {id: x.prestataireId || '', nom: n, montant: 0, n: 0}; pp[k].montant += x.montant; pp[k].n++; }
        if (x.vehiculeId) { var v = parId(d.vehicules || [], x.vehiculeId); pv[x.vehiculeId] = pv[x.vehiculeId] || {id: x.vehiculeId, nom: v ? v.nom : 'Voiture', montant: 0, n: 0}; pv[x.vehiculeId].montant += x.montant; pv[x.vehiculeId].n++; }
      });
      var trie = function (o) { return Object.keys(o).map(function (k) { o[k].montant = arrondi(o[k].montant); return o[k]; }).sort(function (a, b) { return b.montant - a.montant || a.nom.localeCompare(b.nom, 'fr'); }); };
      r.parPrestataire = trie(pp); r.parVehicule = trie(pv); ap.montant = arrondi(ap.montant); r.aPayer = ap;
      return r;
    };
    C.compta.__v126 = true;
  }
  /* Bilan pour l'assemblée générale (ajouté au dossier d'AG) */
  C.bilanAG126 = function (d, saison, auj) {
    var c = C.compta(d, saison);
    return {parPrestataire: c.parPrestataire, aPayer: c.aPayer, factures: C.bilanFactures(d, saison, auj),
      vehicules: (d.vehicules || []).map(function (v) { return C.bilanVehicule(d, v.id, saison); }).filter(function (b) { return b && (b.km || b.indemnites || b.entretien || b.carburant); })};
  };

  /* =================================================================== Échéances */
  var echBase = C.echeances;
  if (echBase && !echBase.__v126) {
    C.echeances = function (d, auj) {
      var out = echBase.apply(this, arguments); auj = auj0(auj);
      var et = d.echeancesEtat && typeof d.echeancesEtat === 'object' ? d.echeancesEtat : {};
      var pousser = function (o, delai) { var e = et[o.cle] || {}; o.vu = !!e.vu; o.reporte = e.reporte && e.reporte > auj ? e.reporte : ''; o.alerte = o.jours <= delai && !e.vu; out.push(o); };
      C.depensesAPayer(d).forEach(function (x) {
        var j = C.ecartJours(auj, x.echeance), n = C.nomPrestataireDepense(d, x);
        pousser({cle: 'dep-' + x.id, type: 'apayer', date: x.echeance, jours: j, titre: 'À payer : ' + (n || x.libelle), detail: euros(x.montant) + (x.numeroFacture ? ' · facture ' + x.numeroFacture : '') + ' · avant le ' + dfr(x.echeance), niveau: j < 0 ? 'bad' : 'warn'}, 7);
      });
      (d.factures || []).forEach(function (f) {
        if (f.type !== 'facture') return; var e = C.etatFacture(d, f, auj); if (e.statut !== 'retard') return;
        pousser({cle: 'fa-' + f.id + '-' + f.relances.length, type: 'facture', date: f.echeance, jours: -e.joursRetard, titre: 'Facture en retard : ' + f.numero + ' — ' + f.client.nom, detail: euros(e.reste) + ' à recevoir depuis le ' + dfr(f.echeance) + (f.relances.length ? ' · ' + f.relances.length + ' relance(s)' : ''), niveau: 'bad'}, 0);
      });
      C.alertesPrestataires(d, auj).forEach(function (a) {
        var p = parId(d.prestataires, a.id);
        pousser({cle: 'pr-ass-' + a.id + '-' + p.assuranceFin, type: 'prestataire', date: p.assuranceFin, jours: a.jours, titre: 'Assurance de ' + a.nom, detail: (a.jours < 0 ? 'Terminée le ' : 'Se termine le ') + dfr(p.assuranceFin) + ' : demander la nouvelle attestation', niveau: a.jours < 0 ? 'bad' : 'warn'}, 30);
      });
      C.alertesVehicules(d, auj).forEach(function (a) { pousser({cle: a.cle, type: 'voiture', date: a.date, jours: a.jours, titre: a.titre, detail: a.detail, niveau: a.niveau}, Math.max(a.jours, C.reglages(d).voiture.alerteJours)); });
      return out;
    };
    C.echeances.__v126 = true;
    if (C.familleEcheance) { var famB = C.familleEcheance; C.familleEcheance = function (t) { return t === 'apayer' || t === 'facture' || t === 'prestataire' || t === 'voiture' ? 'association' : famB(t); }; }
  }

  /* =================================================================== Excel, guides, migration */
  if (C.TABLEAUX_EXCEL) { C.TABLEAUX_EXCEL.prestataires = 'Intervenants et prestataires'; C.TABLEAUX_EXCEL.factures = 'Factures et devis'; C.TABLEAUX_EXCEL.trajets = 'Trajets et indemnités kilométriques'; C.TABLEAUX_EXCEL.entretiens = 'Entretien des voitures'; }
  if (C.EXCEL_PERSONNEL) { C.EXCEL_PERSONNEL.prestataires = true; C.EXCEL_PERSONNEL.factures = true; }
  var excelBase = C.tableauExcel;
  if (excelBase && !excelBase.__v126) {
    C.tableauExcel = function (d, type, o, auj) {
      var nomV = function (id) { var v = parId(d.vehicules || [], id); return v ? v.nom : ''; };
      if (type === 'prestataires') return {fichier: 'Intervenants et prestataires', feuilles: [{nom: 'Répertoire', lignes: [['Nom', 'Métier', 'Contact', 'Téléphone', 'Mail', 'Adresse', 'SIRET', 'Tarif', 'Unité', 'Assureur', 'Assurance jusqu’au', 'Total payé', 'Notes']].concat((d.prestataires || []).map(function (p) { var h = C.historiquePrestataire(d, p.id); return [p.nom, C.CATEGORIES_PRESTATAIRES[p.categorie], p.contact, p.tel, p.mail, p.adresse, p.siret, p.tarif == null ? '' : p.tarif, C.UNITES_TARIF[p.unite], p.assureur, p.assuranceFin, h.total, p.notes]; }))}]};
      if (type === 'factures') return {fichier: 'Factures et devis', feuilles: [{nom: 'Pièces', lignes: [['Type', 'Numéro', 'Date', 'Client', 'Objet', 'Total', 'Payé', 'Reste', 'Échéance', 'État']].concat((d.factures || []).slice().sort(function (a, b) { return a.numero < b.numero ? -1 : 1; }).map(function (f) { var e = C.etatFacture(d, f, auj); return [C.TYPES_PIECE[f.type], f.numero, f.date, f.client.nom, C.OBJETS[f.objet], e.total, f.type === 'facture' ? e.paye : '', f.type === 'facture' ? e.reste : '', f.echeance, f.type === 'devis' ? C.STATUTS_DEVIS[f.statut] : {payee: 'Payée', partielle: 'Payée en partie', attente: 'À recevoir', retard: 'En retard', annulee: 'Annulée'}[e.statut]]; }))}]};
      if (type === 'trajets') return {fichier: 'Trajets', feuilles: [{nom: 'Trajets', lignes: [['Date', 'Voiture', 'Motif', 'Départ', 'Arrivée', 'Km', 'Indemnisé']].concat((d.trajets || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).map(function (t) { return [t.date, nomV(t.vehiculeId), t.motif, t.depart, t.arrivee, t.km, t.ikId ? 'oui' : 'non']; }))}, {nom: 'Barème', lignes: [['Puissance', 'Énergie', 'Jusqu’à 5 000 km', 'De 5 001 à 20 000 km', 'Au-delà de 20 000 km']].concat([].concat.apply([], Object.keys(C.BAREME_KM).map(function (en) { return Object.keys(C.BAREME_KM[en]).map(function (cv) { var b = C.BAREME_KM[en][cv]; return [(cv === '3' ? '3 CV et moins' : cv === '7' ? '7 CV et plus' : cv + ' CV'), C.ENERGIES[en], 'd × ' + b[0], '(d × ' + b[1] + ') + ' + b[2], 'd × ' + b[3]]; }); }))).concat([[C.BAREME_KM_SOURCE]])}]};
      if (type === 'entretiens') return {fichier: 'Entretien des voitures', feuilles: [{nom: 'Entretien', lignes: [['Date', 'Voiture', 'Type', 'Compteur', 'Montant', 'Garage', 'Prochain (date)', 'Prochain (km)', 'Note']].concat((d.entretiens || []).map(function (e) { return [e.date, nomV(e.vehiculeId), C.TYPES_ENTRETIEN[e.type], e.km == null ? '' : e.km, e.montant == null ? '' : e.montant, e.garage, e.prochaineDate, e.prochainKm == null ? '' : e.prochainKm, e.note]; }))}, {nom: 'Pleins', lignes: [['Date', 'Voiture', 'Compteur', 'Quantité', 'Montant']].concat((d.pleins || []).map(function (p) { return [p.date, nomV(p.vehiculeId), p.km == null ? '' : p.km, p.quantite == null ? '' : p.quantite, p.montant]; }))}]};
      return excelBase.apply(this, arguments);
    };
    C.tableauExcel.__v126 = true;
  }
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'prestataires'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'prestataires', q: 'Où noter les intervenants et prestataires ?', mots: 'intervenant prestataire remplacant professeur traiteur gite photographe fournisseur repertoire siret assurance', etapes: ['Adhérents › Intervenants et prestataires › « Nouveau prestataire ».', 'Notez le métier, le tarif, le SIRET et la fin de l’assurance (rappel 30 jours avant).', 'Dans un stage (Organisation › Intervenants), « Depuis le répertoire » l’ajoute avec son tarif.'], aller: {vue: 'adherents'}},
    {id: 'facture', q: 'Comment faire une facture ou un devis ?', mots: 'facture devis facturer numero mairie client relance retard payer encaisser', etapes: ['Cartes et paiements › Factures et devis › « Nouvelle facture » ou « Nouveau devis ».', 'Choisissez le client (adhérent ou autre), écrivez une prestation par ligne : désignation ; quantité ; prix.', '« PDF » fabrique la pièce numérotée ; « Encaisser » l’ajoute aux recettes. En retard : « Relancer ».'], aller: {vue: 'paiements'}},
    {id: 'indemnites-km', q: 'Comment calculer les indemnités kilométriques ?', mots: 'voiture kilometres km indemnites bareme trajet deplacement essence frais', etapes: ['Association › Voiture : ajoutez la voiture (puissance fiscale sur la carte grise, case P.6).', '« Distances des lieux » : km depuis chez vous pour chaque lieu.', '« Trajets à noter » propose les cours, stages et accompagnements passés ; « Calculer les indemnités » crée la dépense au barème fiscal.'], aller: {vue: 'association'}},
    {id: 'entretien-voiture', q: 'Comment suivre l’entretien de la voiture ?', mots: 'entretien vidange pneus controle technique assurance garage plein carburant', etapes: ['Association › Voiture › « Entretien » : notez la date, le compteur et le prochain entretien.', 'Les rappels (contrôle technique, assurance, vidange) arrivent sur l’accueil.', 'Les pleins donnent la consommation et le coût au kilomètre.'], aller: {vue: 'association'}},
    {id: 'dossier-sauvegardes', q: 'Où sont rangées les sauvegardes ?', mots: 'sauvegarde dossier cle usb drive nas disque ranger choisir', etapes: ['Réglages › Sauvegarde › « Dossier des sauvegardes » : « Choisir un autre dossier ».', 'Les anciennes sauvegardes y sont déplacées. Si le dossier manque (clé débranchée), elles vont dans le dossier d’origine.'], aller: {vue: 'reglages'}});
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v126) {
    C.migrer = function (dd) {
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object') {
        ['prestataires', 'factures', 'vehicules', 'trajets', 'entretiens', 'pleins'].forEach(function (k) { if (!Array.isArray(x[k])) x[k] = []; x[k] = x[k].filter(function (o) { return o && typeof o === 'object' && o.id; }); });
        x.prestataires = x.prestataires.map(function (p) { try { var n = nettoyerPrestataire(p); n.id = p.id; n.cree = p.cree || ''; return n; } catch (e) { return null; } }).filter(Boolean);
        x.vehicules = x.vehicules.map(function (v) { try { var n = nettoyerVehicule(v); n.id = v.id; return n; } catch (e) { return null; } }).filter(Boolean);
        var veh = {}; x.vehicules.forEach(function (v) { veh[v.id] = 1; });
        ['trajets', 'entretiens', 'pleins'].forEach(function (k) { x[k] = x[k].filter(function (o) { return veh[o.vehiculeId] && dateOK(o.date); }); });
        x.trajets = x.trajets.filter(function (t) { return +t.km > 0 && +t.km <= 2000; });
        x.factures = x.factures.filter(function (f) { return (f.type === 'devis' || f.type === 'facture') && typeof f.numero === 'string' && dateOK(f.date) && f.client && Array.isArray(f.lignes); });
        x.factures.forEach(function (f) { ['paiementIds', 'relances', 'envois'].forEach(function (k) { if (!Array.isArray(f[k])) f[k] = []; }); });
        if (!x.trajetsConfig || typeof x.trajetsConfig !== 'object') x.trajetsConfig = {commune: '', lat: null, lon: null};
      }
      return r;
    };
    C.migrer.__v126 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
