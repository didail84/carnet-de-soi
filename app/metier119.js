/*
 * Un chemin vers Soi — 1.19.0 : lettres pour demander une salle ou un gîte (sans interface, testé sous Node)
 *  1. annuaire des mairies autour de Châteauneuf-Miravail, Montfroc et Séderon (rayon réglable, 30 km par défaut, 04 · 05 · 26 · 84) ;
 *  2. lettres types modifiables (salle pour les cours, stage, prêt gratuit, gîte communal, séminaire, gîte privé, relance, remerciement) ;
 *  3. lettre prête à envoyer (mail, courrier), une par mairie pour un envoi groupé ;
 *  4. suivi des demandes, relance, création du lieu quand c'est oui ; 5. aide de l'assistant (sans nom d'adhérent).
 */
(function (racine) {
  'use strict';
  var C = racine.CDS;
  if (!C || !C.REGLAGES_DEFAUT || !C.ajouterJours) return;
  var parId = C.parId, ISO = /^\d{4}-\d{2}-\d{2}$/;
  function dateOK(s) { return typeof s === 'string' && ISO.test(s) && (!C.dateValide || C.dateValide(s)); }
  function txt(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n || 200); }
  function dfr(s) { return s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''; }
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  C.dateLongue = function (iso) { if (!dateOK(iso)) return ''; var p = iso.split('-'); return (+p[2] === 1 ? '1er' : String(+p[2])) + ' ' + MOIS[+p[1] - 1] + ' ' + p[0]; };

  /* ================== 1. Les communes (source : geo.api.gouv.fr, décembre 2026) ================== */
  C.DEPARTEMENTS = {'04': 'Alpes-de-Haute-Provence', '05': 'Hautes-Alpes', '26': 'Drôme', '84': 'Vaucluse'};
  var BRUT = '04012|Aubenas-les-Alpes|04110|5.6757|43.9359;04013|Aubignosc|04200|5.9542|44.1211;04018|Banon|04150|5.6496|44.0244;04021|Barras|04380|6.0987|44.0949;04027|Bevons|04200|5.8772|44.1753;04034|La Brillanne|04700|5.8822|43.93;04037|Le Caire|04250|6.0706|44.3776;04041|Le Castellet|04700|5.9798|43.9218;04049|Château-Arnoux-Saint-Auban|04160|5.9942|44.0801;04050|Châteaufort|04250|6.0263|44.2762;04051|Châteauneuf-Miravail|04200|5.7142|44.1521;04053|Châteauneuf-Val-Saint-Donat|04200|5.9289|44.0951;04057|Clamensane|04250|6.0784|44.3301;04058|Claret|05110|5.9662|44.3728;04065|Cruis|04230|5.8397|44.0845;04066|Curbans|05110|6.0189|44.4132;04067|Curel|04200|5.6717|44.1765;04068|Dauphin|04300|5.7765|43.8947;04075|Entrepierres|04200|6.0254|44.195;04077|Entrevennes|04700|6.0366|43.9393;04079|L\'Escale|04160|6.0363|44.0777;04085|Faucon-du-Caire|04250|6.0998|44.3952;04087|Fontienne|04230|5.7897|44.0076;04088|Forcalquier|04300|5.7842|43.9582;04091|Ganagobie|04310|5.9113|44.0026;04095|L\'Hospitalet|04150|5.7078|44.1068;04101|Lardiers|04230|5.7228|44.0846;04104|Limans|04300|5.7188|43.986;04106|Lurs|04700|5.878|43.9674;04108|Malijai|04350|6.052|44.0392;04109|Mallefougasse-Augès|04230|5.8998|44.0766;04111|Mane|04300|5.7419|43.9426;04116|Les Mées|04190|5.9679|43.9956;04118|Melve|04250|5.9895|44.3546;04122|Mirabeau|04510|6.0826|44.0608;04123|Mison|04200|5.8676|44.2629;04127|Montfort|04600|5.9505|44.0551;04130|Montlaux|04230|5.8443|44.0405;04132|Montsalier|04150|5.5896|44.0232;04134|La Motte-du-Caire|04250|6.0406|44.3412;04137|Nibles|04250|6.0095|44.2882;04138|Niozelles|04300|5.8445|43.933;04139|Noyers-sur-Jabron|04200|5.8078|44.1644;04140|Les Omergues|04200|5.5933|44.1513;04141|Ongles|04230|5.7249|44.039;04142|Oppedette|04110|5.5906|43.9304;04143|Oraison|04700|5.9232|43.9116;04145|Peipin|04200|5.9447|44.1407;04149|Peyruis|04310|5.9306|44.0351;04151|Pierrerue|04300|5.8394|43.9645;04156|Puimichel|04700|6.0245|43.9803;04159|Redortiers|04150|5.6111|44.0982;04160|Reillanne|04110|5.6565|43.8884;04162|Revest-des-Brousses|04150|5.6742|43.9805;04163|Revest-du-Bion|04150|5.5439|44.1024;04164|Revest-Saint-Martin|04230|5.8258|44.0228;04169|La Rochegiron|04150|5.6654|44.1061;04175|Sainte-Croix-à-Lauze|04110|5.6152|43.9054;04178|Saint-Étienne-les-Orgues|04230|5.7798|44.0648;04179|Saint-Geniez|04200|6.0526|44.2368;04188|Saint-Maime|04300|5.7988|43.8981;04192|Saint-Michel-l\'Observatoire|04870|5.7276|43.9135;04199|Saint-Vincent-sur-Jabron|04200|5.7425|44.1674;04200|Salignac|04290|5.9889|44.1546;04201|Saumane|04150|5.6808|44.0829;04206|Sigonce|04300|5.8505|44.0087;04207|Sigoyer|04200|5.9648|44.3231;04208|Simiane-la-Rotonde|04150|5.5659|44.0047;04209|Sisteron|04200|5.9276|44.1993;04211|Sourribes|04290|6.0433|44.1582;04216|Thèze|04200|5.9248|44.3303;04227|Vachères|04110|5.6397|43.9489;04228|Valavoire|04250|6.0787|44.2793;04229|Valbelle|04200|5.8753|44.1398;04231|Valernes|04200|5.9777|44.2561;04233|Vaumeilh|04200|5.9589|44.289;04242|Villeneuve|04180|5.8509|43.8848;04244|Volonne|04290|6.0333|44.1232;26013|Arpavon|26110|5.2739|44.3706;26018|Aulan|26570|5.4197|44.2289;26022|Ballons|26560|5.6478|44.2476;26026|Barret-de-Lioure|26570|5.5195|44.1768;26043|Beauvoisin|26170|5.2151|44.3046;26046|Bellecombe-Tarendol|26110|5.3581|44.3569;26048|Bénivay-Ollon|26170|5.1908|44.3107;26050|Bésignan|26110|5.3265|44.3214;26063|Buis-les-Baronnies|26170|5.2811|44.2714;26091|Chauvac-Laux-Montaux|26510|5.5388|44.3234;26104|Cornillac|26510|5.4018|44.4392;26105|Cornillon-sur-l\'Oule|26510|5.3636|44.4557;26112|Curnier|26110|5.2329|44.3836;26126|Eygalayes|26560|5.5908|44.2223;26127|Eygaliers|26170|5.2877|44.2383;26130|Eyroles|26110|5.2466|44.4148;26135|Ferrassières|26570|5.4993|44.1425;26150|Izon-la-Bruisse|26560|5.6003|44.2676;26153|Laborel|26560|5.5944|44.2871;26154|Lachau|26560|5.6487|44.2182;26161|Lemps|26510|5.4083|44.3489;26181|Mévouillon|26560|5.484|44.2334;26188|Mollans-sur-Ouvèze|26170|5.1949|44.2371;26189|Montauban-sur-l\'Ouvèze|26170|5.5204|44.2827;26190|Montaulieu|26110|5.2208|44.3579;26193|Montbrun-les-Bains|26570|5.4313|44.1823;26199|Montferrand-la-Fare|26510|5.4482|44.3433;26200|Montfroc|26560|5.644|44.1722;26201|Montguers|26170|5.4763|44.2998;26209|Montréal-les-Sources|26510|5.305|44.4012;26227|Pelonne|26510|5.3825|44.3815;26229|La Penne-sur-l\'Ouvèze|26170|5.2334|44.2529;26236|Pierrelongue|26170|5.2145|44.2493;26238|Les Pilles|26110|5.1992|44.3786;26239|Plaisians|26170|5.3398|44.2288;26242|Le Poët-en-Percip|26170|5.3961|44.2498;26244|Le Poët-Sigillat|26110|5.3204|44.3662;26245|Pommerol|26470|5.468|44.437;26256|Propiac|26170|5.2113|44.2749;26263|Reilhanette|26570|5.4085|44.1751;26264|Rémuzat|26510|5.3564|44.4048;26267|Rioms|26170|5.4642|44.2692;26269|Rochebrune|26110|5.2379|44.3272;26278|La Roche-sur-le-Buis|26170|5.3396|44.2586;26279|La Rochette-du-Buis|26170|5.4206|44.2604;26286|Roussieux|26510|5.4793|44.3312;26288|Sahune|26510|5.2731|44.4057;26292|Saint-Auban-sur-l\'Ouvèze|26170|5.4306|44.2961;26303|Sainte-Euphémie-sur-Ouvèze|26170|5.3918|44.2984;26304|Saint-Ferréol-Trente-Pas|26110|5.2256|44.4425;26306|Sainte-Jalle|26110|5.2784|44.336;26318|Saint-May|26510|5.3272|44.4243;26329|Saint-Sauveur-Gouvernet|26110|5.3744|44.3307;26340|Séderon|26560|5.5602|44.1945;26369|Verclause|26510|5.4023|44.395;26370|Vercoiran|26170|5.353|44.2916;26372|Vers-sur-Méouge|26560|5.5558|44.2367;26374|Villebois-les-Pins|05700|5.5988|44.3183;26375|Villefranche-le-Château|26560|5.5067|44.2174;26376|Villeperdrix|26510|5.2986|44.4577;84005|Aurel|84390|5.3906|44.1357;84015|Beaumont-du-Ventoux|84340|5.2197|44.182;84017|Bédoin|84410|5.2342|44.1337;84018|Blauvac|84570|5.2418|44.0356;84021|Brantes|84390|5.3315|44.1861;84046|Flassan|84410|5.2613|44.0995;84048|Gignac|84400|5.526|43.9283;84050|Gordes|84220|5.204|43.9074;84057|Joucas|84220|5.2522|43.9223;84060|Lagarde-d\'Apt|84400|5.4769|43.9842;84066|Lioux|84220|5.3122|43.9782;84075|Méthamis|84570|5.2483|44.0153;84079|Monieux|84390|5.345|44.052;84082|Mormoiron|84570|5.1918|44.0686;84085|Murs|84220|5.2432|43.965;84103|Rustrel|84400|5.4759|43.9315;84107|Saint-Christol|84390|5.4923|44.0216;84110|Saint-Léger-du-Ventoux|84390|5.2749|44.2027;84118|Saint-Saturnin-lès-Apt|84490|5.3566|43.961;84120|Saint-Trinit|84390|5.4747|44.0913;84123|Sault|84390|5.3892|44.0774;84125|Savoillan|84390|5.3707|44.1778;84145|Villars|84400|5.434|43.9573;84148|Villes-sur-Auzon|84570|5.2572|44.0658;05013|Barcillonnette|05110|5.8973|44.4333;05014|Barret-sur-Méouge|05300|5.7244|44.2591;05021|Le Bersac|05700|5.7537|44.4078;05024|Valdoule|05150|5.5309|44.4627;05033|Chanousse|05700|5.6592|44.3648;05047|Éourres|05300|5.7349|44.2113;05048|L\'Épine|05700|5.6095|44.4319;05049|Esparron|05110|5.8875|44.4597;05051|Étoile-Saint-Cyrice|05700|5.6426|44.3217;05053|Garde-Colombe|05300|5.7865|44.3602;05057|Fouillouse|05130|5.9992|44.45;05070|Laragne-Montéglin|05300|5.8197|44.3372;05071|Lardier-et-Valença|05110|5.9721|44.4372;05073|Lazer|05300|5.851|44.3488;05076|Méreuil|05700|5.7133|44.385;05078|Monêtier-Allemont|05110|5.9317|44.3917;05081|Montclus|05700|5.6673|44.4119;05086|Montjay|05150|5.6194|44.3668;05089|Montrond|05700|5.7453|44.3878;05091|Moydans|05150|5.5083|44.4084;05094|Nossage-et-Bénévent|05700|5.7554|44.3103;05097|Orpierre|05700|5.7071|44.316;05103|Le Poët|05300|5.9008|44.2756;05117|Ribeyret|05150|5.5552|44.4123;05118|Val Buëch-Méouge|05300|5.8338|44.2516;05126|Rosans|05150|5.4581|44.4005;05129|Saint-André-de-Rosans|05150|5.5168|44.3658;05135|Sainte-Colombe|05700|5.675|44.2887;05155|Saint-Pierre-Avez|05300|5.7672|44.2488;05159|Saléon|05300|5.7769|44.3212;05160|Salérans|05300|5.7041|44.2459;05162|La Saulce|05110|6.0108|44.4318;05165|Savournon|05700|5.7965|44.4234;05166|Serres|05700|5.7142|44.4224;05169|Sorbiers|05150|5.57|44.3615;05170|Tallard|05130|6.0485|44.4599;05172|Trescléoux|05700|5.7249|44.3522;05173|Upaix|05300|5.8869|44.3208;05178|Ventavon|05300|5.889|44.3819;05184|Vitrolles|05110|5.9485|44.4296';
  C.COMMUNES_ZONE = BRUT.split(';').map(function (l) { var p = l.split('|'); return {insee: p[0], nom: p[1], cp: p[2], lon: +p[3], lat: +p[4], dep: p[0].slice(0, 2)}; });
  C.CENTRES_DEFAUT = ['04051', '26200', '26340'];
  C.distanceKm = function (a, b) {
    var R = 6371, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  };
  C.REGLAGES_DEFAUT.lettres = {rayon: 30, relanceJours: 15};
  C.BORNES_REGLAGES['lettres.rayon'] = [1, 60, 1];
  C.BORNES_REGLAGES['lettres.relanceJours'] = [3, 120, 1];
  function etat(d) {
    if (!d.lettres || typeof d.lettres !== 'object' || Array.isArray(d.lettres)) d.lettres = {};
    var L = d.lettres;
    if (!Array.isArray(L.centres) || !L.centres.length) L.centres = C.CENTRES_DEFAUT.slice();
    if (!Array.isArray(L.communesAjoutees)) L.communesAjoutees = [];
    if (!L.textes || typeof L.textes !== 'object' || Array.isArray(L.textes)) L.textes = {};
    if (!L.params || typeof L.params !== 'object' || Array.isArray(L.params)) L.params = {};
    if (!d.mairies || typeof d.mairies !== 'object' || Array.isArray(d.mairies)) d.mairies = {};
    if (!Array.isArray(d.gitesPrives)) d.gitesPrives = [];
    if (!Array.isArray(d.demandesLieux)) d.demandesLieux = [];
    return L;
  }
  C.etatLettres = etat;
  function toutesCommunes(d) {
    var vu = {}, l = [];
    C.COMMUNES_ZONE.concat(((d.lettres || {}).communesAjoutees) || []).forEach(function (c) { if (c && !vu[c.insee]) { vu[c.insee] = 1; l.push(c); } });
    return l;
  }
  C.communeParCode = function (d, insee) { return toutesCommunes(d).filter(function (c) { return c.insee === insee; })[0] || null; };
  /* Communes à moins de « rayon » km d'au moins un centre, triées par distance (à vol d'oiseau) */
  C.communesProches = function (d, opts) {
    opts = opts || {}; var L = etat(d), rayon = opts.rayon != null ? +opts.rayon : +C.reglages(d).lettres.rayon || 30;
    var centres = L.centres.map(function (i) { return C.communeParCode(d, i); }).filter(Boolean);
    if (!centres.length) return [];
    var q = C.sansAccents ? C.sansAccents(opts.recherche || '') : String(opts.recherche || '').toLowerCase();
    return toutesCommunes(d).map(function (c) {
      var best = null; centres.forEach(function (ce) { var k = C.distanceKm(c, ce); if (!best || k < best.km) best = {km: k, centre: ce.nom}; });
      return {insee: c.insee, nom: c.nom, cp: c.cp, dep: c.dep, departement: C.DEPARTEMENTS[c.dep] || c.dep, km: Math.round(best.km * 10) / 10, depuis: best.centre, mairie: d.mairies[c.insee] || null, derniere: derniereDemande(d, 'mairie', c.insee)};
    }).filter(function (c) {
      if (c.km > rayon) return false;
      if (opts.dep && opts.dep !== 'tous' && c.dep !== opts.dep) return false;
      if (q && (C.sansAccents ? C.sansAccents(c.nom) : c.nom.toLowerCase()).indexOf(q) < 0 && c.cp.indexOf(q) < 0) return false;
      if (opts.statut === 'jamais' && c.derniere) return false;
      if (opts.statut === 'attente' && !(c.derniere && c.derniere.statut === 'envoyee')) return false;
      if (opts.statut === 'oui' && !(c.derniere && c.derniere.statut === 'oui')) return false;
      return true;
    }).sort(function (a, b) { return a.km - b.km || a.nom.localeCompare(b.nom, 'fr'); });
  };
  if (!C.sansAccents) C.sansAccents = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  C.choisirCentres = function (d, codes) {
    var L = etat(d), l = (codes || []).filter(function (i) { return C.communeParCode(d, i); });
    if (!l.length) throw new Error('Choisissez au moins une commune de départ');
    if (l.length > 6) throw new Error('6 communes de départ au plus');
    L.centres = l.filter(function (x, i) { return l.indexOf(x) === i; });
    return L.centres;
  };
  /* Communes lues dans l'annuaire officiel (geo.api.gouv.fr) pour élargir au-delà de la liste fournie */
  C.lireGeoCommunes = function (rep) {
    return (Array.isArray(rep) ? rep : []).map(function (x) {
      if (!x || !/^(\d{5}|2[AB]\d{3})$/.test(x.code) || !x.centre || !Array.isArray(x.centre.coordinates)) return null;
      var lon = +x.centre.coordinates[0], lat = +x.centre.coordinates[1];
      if (!isFinite(lon) || !isFinite(lat) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
      return {insee: x.code, nom: txt(x.nom, 80), cp: txt((x.codesPostaux || [])[0] || '', 5), lon: lon, lat: lat, dep: x.code.slice(0, 2)};
    }).filter(Boolean);
  };
  C.ajouterCommunesAnnuaire = function (d, liste) {
    var L = etat(d), connues = {}; toutesCommunes(d).forEach(function (c) { connues[c.insee] = 1; });
    var n = 0; (liste || []).forEach(function (c) { if (!connues[c.insee] && L.communesAjoutees.length < 2000) { L.communesAjoutees.push(c); connues[c.insee] = 1; n++; } });
    return n;
  };

  /* ================== La mairie : coordonnées (annuaire de service-public.gouv.fr ou saisies) ================== */
  var MAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i;
  function jsonOu(x) { if (typeof x === 'string') { try { return JSON.parse(x); } catch (e) { return x; } } return x; }
  function premier(x) { x = jsonOu(x); return Array.isArray(x) ? x[0] : x; }
  /* Une fiche de l'annuaire → coordonnées (les champs y sont parfois du JSON écrit en texte) */
  C.lireAnnuaireMairie = function (rec) {
    if (!rec || typeof rec !== 'object') return null;
    var a = premier(rec.adresse) || {}, adr = '', cp = '', ville = '';
    if (typeof a === 'object') { adr = txt([a.complement1, a.complement2, a.numero_voie, a.adresse].filter(Boolean).join(', '), 160); cp = txt(a.code_postal, 5); ville = txt(a.nom_commune || a.commune, 80); }
    var tel = premier(rec.telephone); tel = typeof tel === 'object' && tel ? tel.valeur : tel;
    var mail = premier(rec.adresse_courriel); mail = typeof mail === 'object' && mail ? mail.valeur : mail;
    var site = premier(rec.site_internet); site = typeof site === 'object' && site ? site.valeur : site;
    var h = jsonOu(rec.plage_ouverture), hor = [], h5 = function (x) { return String(x).slice(0, 5).replace(':', 'h').replace(/^0(\d)/, '$1'); };
    (Array.isArray(h) ? h : []).slice(0, 7).forEach(function (p) {
      if (!p || typeof p !== 'object') return;
      var j = p.nom_jour_debut + (p.nom_jour_fin && p.nom_jour_fin !== p.nom_jour_debut ? '–' + p.nom_jour_fin : '');
      var c = [1, 2].map(function (i) { var dbt = p['valeur_heure_debut_' + i], fin = p['valeur_heure_fin_' + i]; return dbt && fin ? h5(dbt) + '–' + h5(fin) : ''; }).filter(Boolean).join(', ');
      if (p.nom_jour_debut) hor.push(txt(j + ' ' + c, 80));
    });
    site = txt(site, 200);
    return {adresse: adr, cp: /^\d{5}$/.test(cp) ? cp : '', ville: ville, tel: txt(tel, 30), mail: MAIL.test(String(mail || '').trim()) ? String(mail).trim().slice(0, 120) : '', site: /^https?:\/\//i.test(site) ? site : '', horaires: hor.join(' · ')};
  };
  /* Parmi les fiches renvoyées, garder la mairie principale de la commune (pas une mairie annexe ni un autre service) */
  C.choisirFicheMairie = function (recs, insee, nom) {
    var l = (Array.isArray(recs) ? recs : []).filter(function (r) {
      if (!r || typeof r !== 'object') return false;
      var pv = jsonOu(r.pivot), estMairie = Array.isArray(pv) ? pv.some(function (p) { return p && p.type_service_local === 'mairie' && (!insee || !p.code_insee_commune || [].concat(p.code_insee_commune).indexOf(insee) >= 0); }) : /^mairie/i.test(r.nom || '');
      return estMairie;
    });
    var score = function (r) { var n = C.sansAccents(r.nom || ''), s = 0; if (/annexe|deleguee|mairie de quartier/.test(n)) s -= 10; if (nom && n === C.sansAccents('Mairie - ' + nom)) s += 5; return s; };
    var best = l.reduce(function (m, x) { return !m || score(x) > score(m) ? x : m; }, null); /* à égalité : la première */
    return best ? C.lireAnnuaireMairie(best) : null;
  };
  C.CIVILITES = {'': 'Je ne sais pas', Madame: 'Madame la Maire', Monsieur: 'Monsieur le Maire'};
  C.majMairie = function (d, insee, x, auj) {
    etat(d); if (!C.communeParCode(d, insee)) throw new Error('Commune inconnue');
    x = x || {}; var m = d.mairies[insee] || {}, n = {};
    ['nomMaire', 'adresse', 'ville', 'tel', 'site', 'horaires', 'note'].forEach(function (k) { if (x[k] !== undefined) n[k] = txt(x[k], k === 'note' || k === 'horaires' ? 500 : 160); });
    if (x.cp !== undefined) { var cp = txt(x.cp, 5); if (cp && !/^\d{5}$/.test(cp)) throw new Error('Code postal impossible : ' + cp); n.cp = cp; }
    if (x.mail !== undefined) { var ml = txt(x.mail, 120); if (ml && !MAIL.test(ml)) throw new Error('Adresse e-mail incorrecte : ' + ml); n.mail = ml; }
    if (x.civilite !== undefined) n.civilite = C.CIVILITES[x.civilite] !== undefined ? x.civilite : '';
    if (n.site && !/^https?:\/\//i.test(n.site)) n.site = /^[\w.-]+\.[a-z]{2,}/i.test(n.site) ? 'https://' + n.site : '';
    d.mairies[insee] = Object.assign(m, n, x.depuisAnnuaire ? {maj: auj || C.dateISO(new Date())} : {});
    return d.mairies[insee];
  };
  /* Destinataire d'une mairie : ce qui a été saisi, sinon « Mairie, CP Commune » (toujours distribuable) */
  C.adresseMairie = function (d, insee) {
    var c = C.communeParCode(d, insee) || {}, m = (d.mairies || {})[insee] || {};
    var civ = m.civilite === 'Madame' ? 'Madame la Maire' : m.civilite === 'Monsieur' ? 'Monsieur le Maire' : 'Madame la Maire, Monsieur le Maire';
    return [(m.nomMaire ? civ.split(',')[0] + ' ' + m.nomMaire.replace(/^(m\.|mme|madame|monsieur)\s+/i, '') : civ), 'Mairie de ' + c.nom, m.adresse || '', (m.cp || c.cp || '') + ' ' + (m.ville || c.nom || '').toUpperCase()].filter(function (x) { return x && x.trim(); });
  };

  /* ================== Gîtes privés (ajoutés à la main) ================== */
  function nettoyerGite(x, base) {
    x = x || {}; base = base || {};
    var g = function (k) { return x[k] !== undefined ? x[k] : base[k]; };
    var nom = txt(g('nom'), 120); if (!nom) throw new Error('Donnez un nom au gîte');
    var ml = txt(g('mail'), 120); if (ml && !MAIL.test(ml)) throw new Error('Adresse e-mail incorrecte : ' + ml);
    var cp = txt(g('cp'), 5); if (cp && !/^\d{5}$/.test(cp)) throw new Error('Code postal impossible : ' + cp);
    var cap0 = g('capacite'), cap = cap0 === '' || cap0 == null ? null : C.nombre(cap0, 500);
    if (cap0 !== '' && cap0 != null && (cap == null || Math.floor(cap) !== cap)) throw new Error('Nombre de couchages impossible : ' + g('capacite'));
    var site = txt(g('site'), 200); if (site && !/^https?:\/\//i.test(site)) site = /^[\w.-]+\.[a-z]{2,}/i.test(site) ? 'https://' + site : '';
    return {nom: nom, contact: txt(g('contact'), 120), civilite: C.CIVILITES[g('civilite')] !== undefined ? (g('civilite') || '') : '', adresse: txt(g('adresse'), 160), cp: cp, ville: txt(g('ville'), 80), tel: txt(g('tel'), 30), mail: ml, site: site, capacite: cap, note: txt(g('note'), 500)};
  }
  C.ajouterGite = function (d, x) { etat(d); if (d.gitesPrives.length >= 300) throw new Error('300 gîtes au plus'); var gt = nettoyerGite(x); gt.id = C.id('gi'); d.gitesPrives.push(gt); return gt; };
  C.modifierGite = function (d, id, x) { etat(d); var gt = parId(d.gitesPrives, id); if (!gt) throw new Error('Gîte introuvable'); Object.assign(gt, nettoyerGite(x, gt)); return gt; };
  C.supprimerGite = function (d, id) { etat(d); var n = d.gitesPrives.length; d.gitesPrives = d.gitesPrives.filter(function (g) { return g.id !== id; }); return d.gitesPrives.length < n; };
  C.adresseGite = function (gt) {
    var civ = gt.civilite === 'Madame' ? 'Madame' : gt.civilite === 'Monsieur' ? 'Monsieur' : '';
    return [(civ + ' ' + (gt.contact || '')).trim() || gt.nom, gt.contact ? gt.nom : '', gt.adresse, [gt.cp, (gt.ville || '').toUpperCase()].filter(Boolean).join(' ')].filter(function (x) { return x && x.trim(); });
  };

  /* ================== 2. Les lettres types ================== */
  C.CHAMPS_LETTRE = {
    activite: {label: 'Activité', def: 'des cours de Hatha yoga doux, accessibles à tous'},
    jour: {label: 'Jour', def: 'le mardi'},
    horaires: {label: 'Horaires', def: 'de 18 h à 19 h 30 (installation et rangement compris)'},
    periode: {label: 'Période', def: 'de septembre à juin, hors vacances scolaires'},
    dates: {label: 'Dates', def: 'le samedi 21 et le dimanche 22 mars 2027'},
    personnes: {label: 'Nombre de personnes', def: '12'},
    surface: {label: 'Surface souhaitée', def: 'une salle d’au moins 50 m², chauffée, avec un sol propre et plat'},
    besoins: {label: 'Besoins particuliers', def: 'un point d’eau, des toilettes, et si possible la possibilité de laisser quelques tapis sur place'},
    nuits: {label: 'Nuits', def: '2 nuits (vendredi et samedi)'},
    couchage: {label: 'Couchage', def: 'des chambres partagées ou un dortoir, avec cuisine si possible'},
    budget: {label: 'Budget', def: ''},
    contrepartie: {label: 'Contrepartie proposée', def: 'une séance découverte offerte aux habitants, ou un atelier pour les aînés de la commune'},
    dateDemande: {label: 'Date de la première demande', def: ''},
    proposition: {label: 'Ce qui a été proposé', def: 'la salle des fêtes'},
    message: {label: 'Phrase personnelle (facultatif)', def: ''}
  };
  C.MODELES_LETTRE = [
    {id: 'cours', titre: 'Salle pour les cours de la semaine', pour: 'mairie', champs: ['activite', 'jour', 'horaires', 'periode', 'personnes', 'surface', 'budget', 'message'],
      objet: 'Demande de location d’une salle communale pour des cours de yoga',
      corps: 'Je vous écris au nom de l’association {association}, qui propose {activite}, dans la vallée du Jabron et ses environs.\n\nNous souhaiterions pouvoir utiliser une salle de votre commune {jour}, {horaires}, {periode}, pour un groupe d’environ {personnes} personnes. Il nous faudrait {surface}.{budget_phrase}\n\nL’association est assurée en responsabilité civile pour ses activités ; je vous transmettrai bien volontiers l’attestation d’assurance ainsi que les statuts. Nous veillons à laisser la salle propre et rangée après chaque séance.{message_phrase}\n\nJe reste à votre disposition pour vous rencontrer ou vous donner toute précision, et vous remercie par avance de l’attention que vous porterez à cette demande.'},
    {id: 'stage', titre: 'Salle pour un stage ou un atelier', pour: 'mairie', champs: ['activite', 'dates', 'horaires', 'personnes', 'surface', 'besoins', 'budget', 'message'],
      objet: 'Demande de location d’une salle pour un stage de yoga',
      corps: 'Je vous écris au nom de l’association {association}, qui organise {dates} un stage de yoga ({activite}).\n\nPour ce stage d’environ {personnes} participants, nous recherchons {surface}, {horaires}. Il nous faudrait également {besoins}.{budget_phrase}\n\nL’association est assurée en responsabilité civile ; je peux vous transmettre l’attestation d’assurance et signer une convention d’utilisation. Nous rendrons la salle propre et rangée.{message_phrase}\n\nPourriez-vous m’indiquer si une salle de la commune est disponible à ces dates, et à quelles conditions ? Je vous remercie par avance de votre réponse.'},
    {id: 'pret', titre: 'Prêt gratuit d’une salle (association)', pour: 'mairie', champs: ['activite', 'jour', 'horaires', 'periode', 'personnes', 'contrepartie', 'message'],
      objet: 'Demande de mise à disposition d’une salle pour une association',
      corps: 'Je vous écris au nom de l’association {association}, association à but non lucratif qui propose {activite}.\n\nNous serions très reconnaissants à la commune de bien vouloir mettre à notre disposition une salle {jour}, {horaires}, {periode}, pour un groupe d’environ {personnes} personnes.\n\nEn retour, et pour faire découvrir le yoga aux habitants, nous pourrions proposer {contrepartie}. Nous pouvons aussi participer aux frais de chauffage ou de ménage si la commune le souhaite.\n\nL’association est assurée en responsabilité civile et s’engage à laisser la salle propre et rangée.{message_phrase}\n\nJe serais heureuse de vous présenter ce projet de vive voix. Je vous remercie par avance de l’attention que vous porterez à cette demande.'},
    {id: 'gite', titre: 'Gîte communal pour un stage', pour: 'mairie', champs: ['dates', 'nuits', 'personnes', 'couchage', 'surface', 'budget', 'message'],
      objet: 'Demande de réservation du gîte communal pour un stage de yoga',
      corps: 'Je vous écris au nom de l’association {association}, qui organise {dates} un stage de yoga.\n\nNous aimerions savoir si le gîte communal (ou un hébergement géré par la commune) serait disponible pour {nuits}, pour environ {personnes} personnes. Nous recherchons {couchage}, et si possible {surface} pour la pratique.{budget_phrase}\n\nPourriez-vous m’indiquer les disponibilités, les tarifs et les conditions de réservation (arrhes, caution, ménage) ? L’association est assurée en responsabilité civile.{message_phrase}\n\nJe vous remercie par avance de votre réponse.'},
    {id: 'seminaire', titre: 'Salle et hébergement pour un séminaire', pour: 'tous', champs: ['dates', 'nuits', 'personnes', 'surface', 'couchage', 'besoins', 'budget', 'message'],
      objet: 'Demande de salle et d’hébergement pour un séminaire de yoga',
      corps: 'Je vous écris au nom de l’association {association}, qui prépare un séminaire de yoga {dates}.\n\nNous recherchons pour environ {personnes} personnes : {surface} pour la pratique, et un hébergement pour {nuits} ({couchage}). Il nous faudrait aussi {besoins}.{budget_phrase}\n\nPourriez-vous me faire savoir si cela est possible chez vous, à quelles dates et à quelles conditions (tarifs, arrhes, caution, repas éventuels) ?{message_phrase}\n\nJe vous remercie par avance de votre réponse et reste joignable pour en parler.'},
    {id: 'gitePrive', titre: 'Gîte privé pour un stage', pour: 'gite', champs: ['dates', 'nuits', 'personnes', 'couchage', 'surface', 'besoins', 'budget', 'message'],
      objet: 'Demande de disponibilité pour un stage de yoga',
      corps: 'Je suis professeure de yoga et responsable de l’association {association}. Nous organisons {dates} un stage de yoga et votre gîte nous semble particulièrement adapté.\n\nNous serions environ {personnes} personnes, pour {nuits}. Nous recherchons {couchage}, et {surface} pour la pratique. Il nous faudrait aussi {besoins}.{budget_phrase}\n\nPourriez-vous m’indiquer vos disponibilités et vos conditions (tarif de groupe, arrhes, caution, ménage) ?{message_phrase}\n\nJe vous remercie par avance de votre réponse.'},
    {id: 'relance', titre: 'Relance polie', pour: 'tous', champs: ['dateDemande', 'message'],
      objet: 'Relance : {objet_demande}',
      corps: 'Je me permets de revenir vers vous au sujet de ma demande du {dateDemande}, concernant {objet_demande_minuscule}.\n\nJe comprends que vous êtes très sollicités ; une réponse, même négative, nous aiderait beaucoup à organiser la suite de nos activités.{message_phrase}\n\nJe reste à votre disposition pour toute précision, et vous remercie par avance.'},
    {id: 'merci', titre: 'Remerciement après une réponse', pour: 'tous', champs: ['proposition', 'message'],
      objet: 'Merci pour votre réponse',
      corps: 'Je tiens à vous remercier pour votre réponse et pour {proposition}.\n\nC’est une très bonne nouvelle pour l’association {association} et pour les personnes qui pratiquent avec nous. Je reviens vers vous rapidement pour fixer les modalités pratiques (convention, remise des clés, état des lieux).{message_phrase}\n\nAvec mes remerciements renouvelés.'}
  ];
  C.modeleLettre = function (d, id) {
    var m = C.MODELES_LETTRE.filter(function (x) { return x.id === id; })[0]; if (!m) return null;
    var perso = (((d || {}).lettres || {}).textes || {})[id];
    return Object.assign({}, m, perso && perso.corps ? {objet: perso.objet || m.objet, corps: perso.corps, modifie: true} : {});
  };
  C.enregistrerModeleLettre = function (d, id, objet, corps) {
    var L = etat(d); if (!C.MODELES_LETTRE.some(function (x) { return x.id === id; })) throw new Error('Modèle inconnu');
    objet = txt(objet, 200); corps = String(corps || '').slice(0, 6000);
    if (!corps.trim()) throw new Error('Le texte de la lettre est vide');
    L.textes[id] = {objet: objet, corps: corps};
  };
  C.retablirModeleLettre = function (d, id) { delete etat(d).textes[id]; };

  /* Remplit une lettre pour une mairie ({type:'mairie', insee}) ou un gîte ({type:'gite', id}) */
  C.remplirLettre = function (d, modeleId, cible, params, auj) {
    auj = auj || C.dateISO(new Date()); params = params || {};
    var m = C.modeleLettre(d, modeleId); if (!m) throw new Error('Modèle inconnu');
    var a = d.asso || {}, dest, appel, commune = '', manque = [];
    if (cible && cible.type === 'gite') {
      var gt = parId(d.gitesPrives || [], cible.id); if (!gt) throw new Error('Gîte introuvable');
      dest = C.adresseGite(gt); appel = gt.civilite === 'Madame' ? 'Madame,' : gt.civilite === 'Monsieur' ? 'Monsieur,' : 'Madame, Monsieur,'; commune = gt.ville || '';
    } else {
      var c = C.communeParCode(d, cible && cible.insee); if (!c) throw new Error('Commune inconnue');
      var mr = (d.mairies || {})[c.insee] || {};
      dest = C.adresseMairie(d, c.insee); appel = mr.civilite === 'Madame' ? 'Madame la Maire,' : mr.civilite === 'Monsieur' ? 'Monsieur le Maire,' : 'Madame la Maire, Monsieur le Maire,'; commune = c.nom;
    }
    var v = {};
    Object.keys(C.CHAMPS_LETTRE).forEach(function (k) { var x = params[k] !== undefined ? params[k] : C.CHAMPS_LETTRE[k].def; v[k] = txt(x, k === 'message' ? 800 : 300); });
    if (v.dateDemande && dateOK(v.dateDemande)) v.dateDemande = C.dateLongue(v.dateDemande);
    var p = +v.personnes; if (v.personnes && (!isFinite(p) || p < 1 || p > 500 || Math.floor(p) !== p)) throw new Error('Nombre de personnes impossible : ' + v.personnes + ' (de 1 à 500)');
    v.association = '« ' + (a.nom || 'Un chemin vers Soi') + ' »'; v.commune = commune;
    v.budget_phrase = v.budget ? ' Notre budget est de ' + v.budget + '.' : '';
    v.message_phrase = v.message ? '\n\n' + v.message : '';
    var objDem = params.objetDemande ? txt(params.objetDemande, 200) : 'notre demande de salle';
    v.objet_demande = objDem; v.objet_demande_minuscule = objDem.charAt(0).toLowerCase() + objDem.slice(1);
    var remplir = function (t) { return String(t).replace(/\{([a-z_A-Z]+)\}/g, function (x, k) { if (v[k] === undefined) return x; if (!v[k] && m.champs.indexOf(k) >= 0 && k !== 'budget' && k !== 'message') manque.push(C.CHAMPS_LETTRE[k] ? C.CHAMPS_LETTRE[k].label : k); return v[k]; }); };
    var corps = remplir(m.corps), objet = remplir(m.objet);
    var ville = a.ville || '';
    return {modele: m.id, titre: m.titre, objet: objet, appel: appel, corps: corps,
      formule: 'Je vous prie d’agréer, ' + appel.replace(/,$/, '') + ', l’expression de mes salutations distinguées.',
      destinataire: dest, expediteur: [a.nom || 'Un chemin vers Soi', a.sousTitre || '', a.adresse || '', [a.cp, a.ville].filter(Boolean).join(' '), a.tel ? 'Tél. ' + a.tel : '', a.mail || '', a.site || ''].filter(Boolean),
      lieuDate: (ville ? 'À ' + ville + ', le ' : 'Le ') + C.dateLongue(auj), signature: [a.responsable || '', 'Pour l’association ' + (a.nom || '')].filter(Boolean), manque: manque.filter(function (x, i) { return manque.indexOf(x) === i; }), commune: commune};
  };
  /* Texte complet (mail ou copie) */
  C.texteLettre = function (l) { return l.appel + '\n\n' + l.corps + '\n\n' + l.formule + '\n\n' + l.signature.join('\n'); };

  /* ================== 4. Suivi des demandes ================== */
  C.STATUTS_DEMANDE = {envoyee: 'En attente de réponse', oui: 'Oui', non: 'Non', sans: 'Sans suite'};
  C.MOYENS_DEMANDE = {mail: 'Mail', courrier: 'Courrier', main: 'Remise en main propre', telephone: 'Téléphone'};
  function derniereDemande(d, type, cle) {
    var l = (d.demandesLieux || []).filter(function (x) { return x.cible && x.cible.type === type && (type === 'mairie' ? x.cible.insee === cle : x.cible.id === cle); });
    return l.reduce(function (m, x) { return !m || x.date >= m.date ? x : m; }, null); /* à date égale : la dernière notée */
  }
  C.derniereDemande = derniereDemande;
  C.nouvelleDemande = function (d, x, auj) {
    etat(d); x = x || {}; auj = auj || C.dateISO(new Date());
    var cible = x.cible || {};
    if (cible.type === 'gite') { if (!parId(d.gitesPrives, cible.id)) throw new Error('Gîte introuvable'); cible = {type: 'gite', id: cible.id}; }
    else { if (!C.communeParCode(d, cible.insee)) throw new Error('Commune inconnue'); cible = {type: 'mairie', insee: cible.insee}; }
    if (!C.MODELES_LETTRE.some(function (m) { return m.id === x.modele; })) throw new Error('Modèle inconnu');
    var date = x.date || auj; if (!dateOK(date)) throw new Error('Date impossible : ' + date);
    if (d.demandesLieux.length >= 2000) d.demandesLieux.shift();
    var dm = {id: C.id('dl'), cible: cible, modele: x.modele, objet: txt(x.objet, 200), date: date, moyen: C.MOYENS_DEMANDE[x.moyen] ? x.moyen : 'courrier', statut: 'envoyee', relances: [], reponse: '', proposition: {}, note: txt(x.note, 500), lieuId: '', stageId: txt(x.stageId, 40)};
    d.demandesLieux.push(dm); return dm;
  };
  C.majDemande = function (d, id, x) {
    etat(d); var dm = parId(d.demandesLieux, id); if (!dm) throw new Error('Demande introuvable'); x = x || {};
    if (x.statut !== undefined) { if (!C.STATUTS_DEMANDE[x.statut]) throw new Error('État inconnu'); dm.statut = x.statut; }
    if (x.reponse !== undefined) { if (x.reponse && !dateOK(x.reponse)) throw new Error('Date de réponse impossible : ' + x.reponse); dm.reponse = x.reponse; }
    if (x.note !== undefined) dm.note = txt(x.note, 500);
    if (x.moyen !== undefined && C.MOYENS_DEMANDE[x.moyen]) dm.moyen = x.moyen;
    if (x.proposition) {
      var pr = x.proposition, prix = pr.prix === '' || pr.prix == null ? null : C.montant(pr.prix), cap = pr.capacite === '' || pr.capacite == null ? null : C.nombre(pr.capacite, 500);
      if (pr.prix !== undefined && pr.prix !== '' && pr.prix != null && prix == null) throw new Error('Prix impossible : ' + pr.prix);
      if (pr.capacite !== undefined && pr.capacite !== '' && pr.capacite != null && (cap == null || Math.floor(cap) !== cap)) throw new Error('Nombre de places impossible : ' + pr.capacite);
      dm.proposition = {nom: txt(pr.nom, 120), adresse: txt(pr.adresse, 160), capacite: cap, prix: prix, unite: {jour: 1, forfait: 1, mois: 1}[pr.unite] ? pr.unite : 'seance', note: txt(pr.note, 300)};
    }
    return dm;
  };
  C.noterRelance = function (d, id, auj) { var dm = parId(etat(d) && d.demandesLieux, id); if (!dm) throw new Error('Demande introuvable'); dm.relances = (dm.relances || []).concat([auj || C.dateISO(new Date())]).slice(-10); return dm; };
  C.supprimerDemande = function (d, id) { etat(d); var n = d.demandesLieux.length; d.demandesLieux = d.demandesLieux.filter(function (x) { return x.id !== id; }); return d.demandesLieux.length < n; };
  C.dateRelance = function (d, dm) {
    if (!dm || dm.statut !== 'envoyee') return '';
    var j = +C.reglages(d).lettres.relanceJours || 15, base = (dm.relances || []).slice(-1)[0] || dm.date;
    return C.ajouterJours(base, j);
  };
  C.nomCible = function (d, cible) {
    if (!cible) return '';
    if (cible.type === 'gite') { var g = parId(d.gitesPrives || [], cible.id); return g ? g.nom : 'Gîte supprimé'; }
    var c = C.communeParCode(d, cible.insee); return c ? 'Mairie de ' + c.nom : 'Commune ' + cible.insee;
  };
  C.relancesAFaire = function (d, auj) {
    auj = auj || C.dateISO(new Date());
    return (d.demandesLieux || []).filter(function (dm) { var r = C.dateRelance(d, dm); return r && r <= auj; });
  };
  C.bilanDemandes = function (d) {
    var l = d.demandesLieux || [], par = {}; Object.keys(C.STATUTS_DEMANDE).forEach(function (k) { par[k] = 0; });
    l.forEach(function (x) { par[x.statut] = (par[x.statut] || 0) + 1; });
    var repondu = l.filter(function (x) { return x.reponse && x.statut !== 'envoyee'; });
    var delai = repondu.length ? Math.round(repondu.reduce(function (t, x) { return t + Math.max(0, C.ecartJours(x.date, x.reponse)); }, 0) / repondu.length) : null;
    return {total: l.length, parStatut: par, tauxOui: l.length ? Math.round(par.oui / l.length * 100) : 0, delaiMoyen: delai, communes: Object.keys(l.reduce(function (m, x) { if (x.cible.type === 'mairie') m[x.cible.insee] = 1; return m; }, {})).length};
  };
  /* Quand c'est oui : le lieu est créé dans le planning (cours) ou dans l'organisation d'un stage */
  C.creerLieuDepuisDemande = function (d, id, ou, stageId) {
    etat(d); var dm = parId(d.demandesLieux, id); if (!dm) throw new Error('Demande introuvable');
    if (dm.statut !== 'oui') throw new Error('Notez d’abord la réponse « Oui »');
    var pr = dm.proposition || {}, c = dm.cible.type === 'mairie' ? C.communeParCode(d, dm.cible.insee) : null, g = dm.cible.type === 'gite' ? parId(d.gitesPrives, dm.cible.id) : null;
    var nom = pr.nom || (c ? 'Salle de ' + c.nom : g ? g.nom : 'Nouveau lieu'), adresse = pr.adresse || (c ? c.nom + ' (' + c.dep + ')' : g ? [g.adresse, g.ville].filter(Boolean).join(', ') : '');
    if (ou === 'stage') {
      var st = parId(d.stages, stageId || dm.stageId); if (!st) throw new Error('Choisissez le stage');
      var e = C.ajouterOrga(d, st.id, 'lieux', {nom: nom, adresse: adresse, capacite: pr.capacite || 0, mode: pr.prix ? 'location' : 'pret', prix: pr.prix || 0, unite: pr.unite === 'jour' ? 'jour' : 'forfait', statut: 'reserve', couchage: dm.modele === 'gite' || dm.modele === 'gitePrive' || dm.modele === 'seminaire', contact: c ? 'Mairie de ' + c.nom : g ? [g.contact, g.tel, g.mail].filter(Boolean).join(' · ') : '', note: pr.note || ''});
      dm.lieuId = e.id; dm.stageId = st.id; return {ou: 'stage', lieu: e, stage: st};
    }
    var l = {id: C.id('l'), nom: nom, adresse: adresse, capacite: pr.capacite || 14, pleinAir: false, location: pr.prix && pr.unite === 'seance' ? pr.prix : 0, note: [pr.note, pr.prix && pr.unite !== 'seance' ? 'Prix : ' + C.euros(pr.prix) + ' par ' + ({jour: 'jour', forfait: 'forfait', mois: 'mois'}[pr.unite]) : ''].filter(Boolean).join(' — ')};
    d.lieux.push(l); dm.lieuId = l.id; return {ou: 'planning', lieu: l};
  };

  /* Les relances arrivent dans « Échéances » et « À faire » */
  if (C.TYPES_ECHEANCE && !C.TYPES_ECHEANCE.demande) {
    C.TYPES_ECHEANCE.demande = 'Relancer une demande de salle';
    C.FILTRES_ECHEANCE.lieux = 'Demandes de salle';
    var famBase = C.familleEcheance; C.familleEcheance = function (t) { return t === 'demande' ? 'lieux' : famBase(t); };
    var echBase = C.echeances;
    C.echeances = function (d, auj, opts) {
      var out = echBase.apply(this, arguments); auj = auj || C.dateISO(new Date());
      var r = C.reglagesEcheances(d), et = d.echeancesEtat && typeof d.echeancesEtat === 'object' ? d.echeancesEtat : {};
      (d.demandesLieux || []).forEach(function (dm) {
        var dr = C.dateRelance(d, dm); if (!dr || dr > C.ajouterJours(auj, 365)) return;
        var cle = 'dem-' + dm.id + '-' + dr, j = C.ecartJours(auj, dr), e = et[cle] || {};
        var o = {cle: cle, type: 'demande', date: dr, jours: j, titre: C.nomCible(d, dm.cible), detail: 'Pas de réponse à la lettre du ' + dfr(dm.date) + ' : relancer à partir du ' + dfr(dr), ref: {vue: 'lettres', sous: 'suivi', id: dm.id}};
        o.niveau = j < 0 ? 'bad' : j === 0 ? 'warn' : 'ok'; /* une relance n'a pas d'alerte à l'avance : elle est due ce jour-là */
        o.vu = !!e.vu; o.reporte = e.reporte && e.reporte > auj ? e.reporte : ''; o.alerte = j <= 0 && !o.vu && !o.reporte;
        out.push(o);
      });
      return out.sort(function (a, b) { return (a.date + '|' + a.cle).localeCompare(b.date + '|' + b.cle); });
    };
  }

  /* ================== Excel ================== */
  if (C.TABLEAUX_EXCEL) { C.TABLEAUX_EXCEL.mairies = 'Mairies autour des lieux de cours'; C.TABLEAUX_EXCEL.demandes = 'Demandes de salle ou de gîte'; }
  var excelBase = C.tableauExcel;
  if (excelBase && !excelBase.__v119) {
    C.tableauExcel = function (d, type, o, auj) {
      auj = auj || C.dateISO(new Date()); o = o || {};
      if (type === 'mairies') {
        var l = C.communesProches(d, {rayon: o.rayon, dep: o.dep}).map(function (c) { var m = c.mairie || {}, dr = c.derniere; return [c.nom, c.cp, c.departement, c.km, c.depuis, m.nomMaire || '', m.adresse || '', m.tel || '', m.mail || '', m.site || '', m.horaires || '', dr ? C.STATUTS_DEMANDE[dr.statut] + ' (' + dfr(dr.date) + ')' : '']; });
        return {fichier: 'Mairies ' + dfr(auj).replace(/\//g, '-'), feuilles: [{nom: 'Mairies', lignes: [['Commune', 'Code postal', 'Département', 'Distance (km)', 'La plus proche de', 'Maire', 'Adresse', 'Téléphone', 'E-mail', 'Site', 'Horaires', 'Dernière demande']].concat(l)}]};
      }
      if (type === 'demandes') {
        var m = (d.demandesLieux || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).map(function (x) { var p = x.proposition || {}; return [dfr(x.date), C.nomCible(d, x.cible), (C.modeleLettre(d, x.modele) || {}).titre || x.modele, C.MOYENS_DEMANDE[x.moyen], C.STATUTS_DEMANDE[x.statut], dfr(x.reponse), (x.relances || []).map(dfr).join(', '), p.nom || '', p.capacite == null ? '' : p.capacite, p.prix == null ? '' : p.prix, x.note]; });
        return {fichier: 'Demandes de salle ' + dfr(auj).replace(/\//g, '-'), feuilles: [{nom: 'Demandes', lignes: [['Date', 'À qui', 'Lettre', 'Moyen', 'Réponse', 'Répondu le', 'Relances', 'Lieu proposé', 'Places', 'Prix (€)', 'Note']].concat(m)}]};
      }
      return excelBase.apply(this, arguments);
    };
    C.tableauExcel.__v119 = true;
  }
  /* Pour l'assistant : la lettre seulement (aucun nom d'adhérent n'y figure) */
  C.promptLettreIA = function (l, consigne) {
    return 'Améliore cette lettre d’une association de yoga à ' + (l.commune ? 'la mairie de ' + l.commune : 'un hébergeur') + '. Garde un ton courtois et simple, en français, une page au plus, sans inventer de dates, de prix ni d’engagements. ' + (consigne ? 'Consigne : ' + txt(consigne, 300) + '. ' : '') + 'Réponds seulement avec le texte du corps de la lettre (sans l’appel ni la formule de politesse).\n\nObjet : ' + l.objet + '\n\n' + l.corps;
  };

  /* ================== Comment faire ? ================== */
  if (C.GUIDES && !C.GUIDES.some(function (g) { return g.id === 'lettres'; })) C.GUIDES.splice(C.GUIDES.length - 1, 0,
    {id: 'lettres', q: 'Comment demander une salle ou un gîte à une mairie ?', mots: 'lettre mairie maire salle location gite communal pret demande courrier relance hebergement seminaire', etapes: ['Ouvrez « Lettres aux mairies ».', 'Onglet Mairies : choisissez une ou plusieurs communes (triées par distance), puis « Écrire ».', 'Choisissez la lettre type, remplissez dates, horaires, nombre de personnes : la lettre se remplit pour chaque mairie.', 'PDF à imprimer, ou mail ; la demande est notée dans « Suivi », avec une relance proposée après 15 jours.'], aller: {vue: 'lettres'}});

  /* ================== Exemple et migration (données 16) ================== */
  var exempleBase = C.exemple;
  if (exempleBase && !exempleBase.__v119) {
    C.exemple = function () {
      var d = exempleBase.apply(this, arguments);
      if (d && !(d.demandesLieux && d.demandesLieux.length)) {
        etat(d);
        C.majMairie(d, '04139', {civilite: '', adresse: 'Le Village', tel: '04 00 00 00 01', note: 'Exemple fictif'});
        var g = C.ajouterGite(d, {nom: 'Gîte des Lavandes (exemple)', contact: 'Paul Hôte', civilite: 'Monsieur', ville: 'Séderon', cp: '26560', capacite: 14, note: 'Exemple fictif'});
        var a = C.nouvelleDemande(d, {cible: {type: 'mairie', insee: '04139'}, modele: 'stage', objet: 'Salle pour le stage de printemps', moyen: 'mail', date: '2026-11-02'});
        C.majDemande(d, a.id, {statut: 'oui', reponse: '2026-11-10', proposition: {nom: 'Salle des fêtes de Noyers', capacite: 30, prix: 0, unite: 'forfait'}});
        C.nouvelleDemande(d, {cible: {type: 'mairie', insee: '26200'}, modele: 'cours', objet: 'Salle pour les cours de la semaine', moyen: 'courrier', date: '2026-11-20'});
        C.nouvelleDemande(d, {cible: {type: 'gite', id: g.id}, modele: 'gitePrive', objet: 'Gîte pour le séminaire d’été', moyen: 'mail', date: '2026-12-01'});
      }
      return d;
    };
    C.exemple.__v119 = true;
  }
  var migrerBase = C.migrer;
  if (migrerBase && !migrerBase.__v119) {
    C.migrer = function (dd) {
      var r = migrerBase.apply(this, arguments), x = r || dd;
      if (x && typeof x === 'object') {
        var L = etat(x);
        L.centres = L.centres.filter(function (i) { return typeof i === 'string' && C.communeParCode(x, i); }); if (!L.centres.length) L.centres = C.CENTRES_DEFAUT.slice();
        L.communesAjoutees = C.lireGeoCommunes(L.communesAjoutees.map(function (c) { return c && typeof c === 'object' ? {code: c.insee, nom: c.nom, codesPostaux: [c.cp], centre: {coordinates: [c.lon, c.lat]}} : null; }).filter(Boolean)).slice(0, 2000);
        Object.keys(L.textes).forEach(function (k) { var t = L.textes[k]; if (!C.MODELES_LETTRE.some(function (m) { return m.id === k; }) || !t || typeof t.corps !== 'string') delete L.textes[k]; });
        Object.keys(x.mairies).forEach(function (k) { if (!/^(\d{5}|2[AB]\d{3})$/.test(k) || !x.mairies[k] || typeof x.mairies[k] !== 'object') delete x.mairies[k]; else if (x.mairies[k].mail && !MAIL.test(x.mairies[k].mail)) x.mairies[k].mail = ''; });
        x.gitesPrives = x.gitesPrives.map(function (g) { try { var n = nettoyerGite(g); n.id = g.id || C.id('gi'); return n; } catch (e) { return null; } }).filter(Boolean).slice(0, 300);
        x.demandesLieux = x.demandesLieux.filter(function (dm) { return dm && typeof dm === 'object' && dm.cible && dateOK(dm.date); }).map(function (dm) { if (!C.STATUTS_DEMANDE[dm.statut]) dm.statut = 'envoyee'; if (!Array.isArray(dm.relances)) dm.relances = []; if (!dm.proposition || typeof dm.proposition !== 'object') dm.proposition = {}; if (!dm.id) dm.id = C.id('dl'); return dm; }).slice(-2000);
        x.version = C.VERSION_DONNEES;
      }
      return r;
    };
    C.migrer.__v119 = true;
  }
})(typeof window !== 'undefined' ? window : globalThis);
