/*
 * Un chemin vers Soi — page « Appel » pour l'iPhone (1.32.0)
 * Reçoit la semaine du PC par QR codes, fonctionne sans réseau, coche les présents (ou scanne les cartes),
 * renvoie l'appel au PC par QR code ou par un texte partagé. Tout est chiffré avec le code de Sarah.
 */
(function () {
  'use strict';
  var A = window.AppelCommun, CLE_META = 'ucvs-appel-meta', CLE_BLOB = 'ucvs-appel-blob', GARDE_JOURS = 8;
  var st = null, CODE = '', SEL = null, ecran = 'accueil', seanceOuverte = null, arretCamera = null, minuteur = null;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function auj() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function ajJours(iso, n) { var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  var JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'], MOIS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  function jourTexte(iso) { var d = new Date(iso + 'T12:00:00'); return JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()]; }
  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ecrire(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function toast(msg, niv) {
    var t = document.createElement('div'); t.className = 'toast ' + (niv || 'ok'); t.textContent = msg; t.setAttribute('role', 'status'); document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, niv === 'bad' ? 4200 : 2600);
  }
  var AC = null;
  function bip(ok) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); var o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = ok ? 880 : 220; g.gain.value = 0.12; o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + (ok ? 0.12 : 0.35)); } catch (e) { /* pas de son */ } }

  /* ---------- Enregistrement (chiffré) ---------- */
  function meta() { try { return JSON.parse(lire(CLE_META) || 'null'); } catch (e) { return null; } }
  function sauver() {
    if (!st || !CODE) return Promise.resolve();
    return A.chiffrer(st, CODE, SEL).then(function (t) { ecrire(CLE_BLOB, t); ecrire(CLE_META, JSON.stringify({id: st.p.id, fin: st.p.fin, debut: st.p.debut})); })
      .catch(function (e) { toast('Enregistrement impossible : ' + e.message, 'bad'); });
  }
  function toutEffacer() { ecrire(CLE_BLOB, null); ecrire(CLE_META, null); st = null; CODE = ''; SEL = null; A.oublierCles(); }
  /* Effacement automatique 8 jours après la fin de la semaine reçue */
  (function nettoyer() { var m = meta(); if (m && m.fin && auj() > ajJours(m.fin, GARDE_JOURS)) toutEffacer(); })();

  /* ---------- Caméra et lecture des QR ---------- */
  function camera(video, surCode) {
    var flux = null, fini = false, cv = document.createElement('canvas'), g = cv.getContext('2d', {willReadFrequently: true}), dernier = '', quand = 0;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('L’appareil photo n’est pas accessible depuis cette page', 'bad'); return function () {}; }
    navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment', width: {ideal: 1280}, height: {ideal: 720}}, audio: false}).then(function (f) {
      if (fini) { f.getTracks().forEach(function (t) { t.stop(); }); return; }
      flux = f; video.srcObject = f; video.setAttribute('playsinline', ''); video.muted = true; video.play();
      (function boucle() {
        if (fini) return;
        if (video.readyState >= 2 && video.videoWidth) {
          var k = Math.min(1, 800 / video.videoWidth); cv.width = Math.round(video.videoWidth * k); cv.height = Math.round(video.videoHeight * k);
          g.drawImage(video, 0, 0, cv.width, cv.height);
          var r = window.jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, {inversionAttempts: 'dontInvert'});
          if (r && r.data && (r.data !== dernier || Date.now() - quand > 2500)) { dernier = r.data; quand = Date.now(); surCode(r.data); }
        }
        setTimeout(boucle, 180);
      })();
    }, function () { toast('Autorisez l’appareil photo pour cette page (Réglages › Safari › Appareil photo)', 'bad'); });
    return function () { fini = true; if (flux) flux.getTracks().forEach(function (t) { t.stop(); }); };
  }
  function couperCamera() { if (arretCamera) { arretCamera(); arretCamera = null; } }
  function qrSvg(t) { try { var q = window.qrcode(0, 'L'); q.addData(t); q.make(); return q.createSvgTag({cellSize: 4, margin: 3}); } catch (e) { return '<p>QR impossible : ' + esc(e.message) + '</p>'; } }

  /* ---------- Données de travail ---------- */
  function seance(id) { return st.p.s.filter(function (s) { return s[0] === id; })[0]; }
  function coches(id) { st.m[id] = st.m[id] || (seance(id) ? seance(id)[4].slice() : []); return st.m[id]; }
  function basculer(sid, i) {
    var c = coches(sid), k = c.indexOf(i);
    if (k >= 0) c.splice(k, 1); else c.push(i);
    st.t[sid] = 1; st.envoye = ''; sauver();
    return k < 0;
  }
  function soldeTag(g) {
    if (g[1] === 'e') return '<span class="tag">essai</span>';
    if (g[3] === '' || g[3] == null) return '';
    var n = +g[3]; return '<span class="tag' + (n < 0 ? ' bad' : n <= 1 ? ' warn' : '') + '">carte : ' + n + '</span>';
  }

  /* Carte d'adhérent lue (caméra) : coche la personne dans la séance s */
  function lireCarte(s, t, vus) {
    var code = String(t).trim().toUpperCase().replace(/^UCVS-C[:;]?/, '');
    if (!/^UCVS-C/i.test(String(t).trim()) && !/^[A-Z2-9]{8}$/.test(code)) { bip(false); toast('Ce n’est pas une carte d’adhérent', 'bad'); return; }
    var i = -1; st.p.g.forEach(function (g, k) { if (g[2] && g[2] === code) i = k; });
    if (i < 0) { bip(false); toast('Carte inconnue (ou remplacée) : cochez la personne à la main', 'bad'); return; }
    var g = st.p.g[i], c = coches(s[0]), deja = c.indexOf(i) >= 0;
    if (!deja) basculer(s[0], i);
    var n = g[1] === 'e' ? null : (g[3] === '' ? null : +g[3]), alerte = n != null && n <= 0;
    bip(!alerte); toast(g[0] + (deja ? ' : déjà cochée' : ' : présent(e) ✓') + (n != null ? ' · carte : ' + n : ''), alerte ? 'warn' : 'ok');
    vus.unshift(g[0] + (deja ? ' (déjà)' : '')); if (!$('#derniers')) return; $('#derniers').innerHTML = '<div class="carte liste">' + vus.slice(0, 6).map(function (x) { return '<div class="pers ok"><span class="case">✓</span><span class="nom">' + esc(x) + '</span></div>'; }).join('') + '</div>';
    $('#prog').textContent = coches(s[0]).length + ' présent(s)';
  }
  /* ---------- Écrans ---------- */
  function entete(titre, retour, verrou) {
    $('#titre').textContent = titre; $('#b-retour').classList.toggle('cache', !retour); $('#b-verrou').classList.toggle('cache', !verrou);
  }
  function bas(html) { var b = $('#bas'); b.innerHTML = html || ''; b.classList.toggle('cache', !html); }
  function aller(e, o) { couperCamera(); clearInterval(minuteur); ecran = e; window.scrollTo(0, 0); (VUES[e] || VUES.accueil)(o || {}); }
  var VUES = {
    accueil: function () {
      var m = meta();
      entete('Appel', false, false); bas('');
      if (m && lire(CLE_BLOB)) {
        $('#vue').innerHTML = '<div class="carte"><h2>Votre code</h2><p class="aide">Semaine du ' + esc(jourTexte(m.debut)) + ' au ' + esc(jourTexte(m.fin)) + '. Tapez votre code pour ouvrir l’appel.</p>' +
          '<input class="code" id="code" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="8" aria-label="Code"><button class="gros" id="ouvrir">Ouvrir</button></div>' +
          '<button class="gros second" id="recevoir">📷 Recevoir une nouvelle semaine</button><p class="discret">Effacement automatique 8 jours après la fin de la semaine.</p>';
        var ouvrir = function () {
          var c = $('#code').value.trim(); if (!A.codeValide(c)) return toast('Code de 4 à 8 chiffres', 'warn');
          $('#ouvrir').disabled = true; $('#ouvrir').textContent = 'Ouverture…';
          var blob = lire(CLE_BLOB);
          A.dechiffrer(blob, c).then(function (o) { st = o; CODE = c; SEL = A.selDe(blob); aller('liste'); }, function (e) { toast(e.message, 'bad'); $('#ouvrir').disabled = false; $('#ouvrir').textContent = 'Ouvrir'; $('#code').value = ''; });
        };
        $('#ouvrir').onclick = ouvrir; $('#code').onkeydown = function (e) { if (e.key === 'Enter') ouvrir(); };
        $('#recevoir').onclick = function () { aller('recevoir'); };
        return;
      }
      $('#vue').innerHTML = '<div class="carte"><h2>Bienvenue 🙏</h2><p>Cette page fait l’appel de vos cours, <b>même sans réseau</b> à la salle.</p>' +
        '<p class="aide">1. Sur le PC : Planning › « 📱 Appel sur l’iPhone » › « Préparer l’appel ».<br>2. Ici : « Recevoir la semaine », puis visez les QR codes affichés sur le PC.</p>' +
        '<button class="gros" id="recevoir">📷 Recevoir la semaine</button></div>' +
        (navigator.standalone ? '' : '<div class="carte"><h2>Astuce</h2><p class="aide">Pour l’avoir comme une application : bouton Partager <b>⬆︎</b> en bas de Safari, puis « Sur l’écran d’accueil ».</p></div>');
      $('#recevoir').onclick = function () { aller('recevoir'); };
    },
    recevoir: function () {
      entete('Recevoir la semaine', true, false); bas('');
      $('#vue').innerHTML = '<video id="video" muted playsinline></video><div class="progres" id="prog">Visez le QR code affiché sur le PC</div><p class="aide" style="text-align:center">Les QR défilent tout seuls sur le PC : gardez le téléphone devant l’écran.</p>';
      var col = A.collecteur();
      arretCamera = camera($('#video'), function (t) {
        var r = col.ajouter(t);
        if (!r.ok) { if (/^UCVS-C:/.test(t)) toast('C’est une carte d’adhérent : ouvrez d’abord une séance', 'warn'); return; }
        if (r.neuf) bip(true);
        $('#prog').textContent = 'QR reçus : ' + r.recus + ' sur ' + r.total;
        if (col.complet()) { var texte = col.texte(); couperCamera(); aller('codeNouveau', {texte: texte}); }
      });
    },
    codeNouveau: function (o) {
      entete('Votre code', true, false); bas('');
      $('#vue').innerHTML = '<div class="carte"><h2>Semaine reçue ✓</h2><p class="aide">Tapez le code choisi sur le PC.</p><input class="code" id="code" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" aria-label="Code"><button class="gros" id="ok">Ouvrir</button></div>';
      var ok = function () {
        var c = $('#code').value.trim(); if (!A.codeValide(c)) return toast('Code de 4 à 8 chiffres', 'warn');
        $('#ok').disabled = true;
        A.dechiffrer(o.texte, c).then(function (p) {
          if (!p || p.v !== 1 || !Array.isArray(p.g) || !Array.isArray(p.s)) throw new Error('Ce n’est pas une semaine de l’appel');
          var ancien = st && st.p && st.p.id !== p.id && Object.keys(st.t || {}).length && !st.envoye;
          var go = function () { st = {p: p, m: {}, l: {}, t: {}, envoye: '', recu: new Date().toISOString().slice(0, 16)}; CODE = c; A.oublierCles(); SEL = A.nouveauSel(); sauver().then(function () { toast('Semaine enregistrée sur le téléphone'); aller('liste'); }); };
          if (ancien && !window.confirm('L’appel précédent n’a pas été envoyé au PC. Le remplacer quand même ?')) { $('#ok').disabled = false; return; }
          go();
        }).catch(function (e) { toast(e.message, 'bad'); $('#ok').disabled = false; $('#code').value = ''; });
      };
      $('#ok').onclick = ok; $('#code').onkeydown = function (e) { if (e.key === 'Enter') ok(); }; $('#code').focus();
    },
    liste: function () {
      entete(st.p.asso || 'Appel', false, true);
      var h = '', jour = '', today = auj();
      st.p.s.forEach(function (s) {
        if (s[2] !== jour) { jour = s[2]; h += '<div class="jour">' + esc(jourTexte(jour)) + (jour === today ? ' · aujourd’hui' : '') + '</div>'; }
        var n = coches(s[0]).length + (st.l[s[0]] || []).length;
        h += '<div class="carte seance" role="button" tabindex="0" data-s="' + esc(s[0]) + '"><div><div class="quand">' + esc(s[3] || '') + ' — ' + esc(s[1]) + '</div><div class="aide">' + s[5].length + ' réservé(s)</div></div><div class="nb">' + (st.t[s[0]] ? '✓ ' : '') + n + ' présent' + (n > 1 ? 's' : '') + '</div></div>';
      });
      $('#vue').innerHTML = (h || '<div class="carte"><p>Aucune séance reçue.</p></div>') + '<button class="gros danger" id="effacer">Effacer l’appel du téléphone</button><p class="discret">Reçu le ' + esc((st.recu || '').replace('T', ' à ')) + (st.envoye ? ' · envoyé au PC le ' + esc(st.envoye.replace('T', ' à ')) : '') + '</p>';
      document.querySelectorAll('.seance').forEach(function (el) { el.onclick = function () { aller('seance', {id: el.dataset.s}); }; });
      $('#effacer').onclick = function () { if (window.confirm('Effacer l’appel et les noms de ce téléphone ?' + (Object.keys(st.t).length && !st.envoye ? '\n\nAttention : il n’a pas été envoyé au PC.' : ''))) { toutEffacer(); aller('accueil'); } };
      var modif = Object.keys(st.t).length;
      bas('<button class="gros" id="envoyer">📤 Envoyer l’appel au PC' + (modif ? ' (' + modif + ' séance' + (modif > 1 ? 's' : '') + ')' : '') + '</button>');
      $('#envoyer').onclick = function () { aller('envoi'); };
    },
    seance: function (o) {
      var s = seance(o.id); if (!s) return aller('liste');
      seanceOuverte = s[0]; entete(s[3] + ' — ' + s[1], true, false);
      var q = (o.q || '').toLowerCase(), tous = !!o.tous || !!q, inscrits = {}; s[4].concat(s[5]).forEach(function (i) { inscrits[i] = 1; });
      var c = coches(s[0]);
      var gens = st.p.g.map(function (g, i) { return {g: g, i: i}; }).filter(function (x) { return inscrits[x.i] || c.indexOf(x.i) >= 0 || (tous && (!q || x.g[0].toLowerCase().indexOf(q) >= 0)); })
        .sort(function (a, b) { var ia = inscrits[a.i] ? 0 : 1, ib = inscrits[b.i] ? 0 : 1; return ia - ib || a.g[0].localeCompare(b.g[0], 'fr'); });
      var h = '<div class="aide" style="margin:0 4px 10px">' + esc(jourTexte(s[2])) + ' · ' + c.length + ' coché(s)</div>' +
        '<button class="gros second" id="scan">📷 Scanner les cartes d’adhérent</button>' +
        '<input class="cherche" id="q" type="search" placeholder="Chercher un adhérent…" value="' + esc(o.q || '') + '" autocomplete="off">' +
        '<div class="carte liste">' + (gens.length ? gens.map(function (x) { var on = c.indexOf(x.i) >= 0; return '<div class="pers' + (on ? ' ok' : '') + '" role="checkbox" aria-checked="' + on + '" tabindex="0" data-i="' + x.i + '"><span class="case">' + (on ? '✓' : '') + '</span><span class="nom">' + esc(x.g[0]) + '</span>' + (inscrits[x.i] ? '<span class="tag">réservé</span> ' : '') + soldeTag(x.g) + '</div>'; }).join('') : '<p class="aide" style="padding:14px">' + (q ? 'Aucun adhérent ne correspond.' : 'Aucune réservation pour cette séance : touchez « Afficher tous les adhérents » ou scannez les cartes.') + '</p>') + '</div>' +
        (tous ? '' : '<button class="gros second" id="tous">Afficher tous les adhérents</button>') +
        '<div class="carte"><h2>Quelqu’un d’autre</h2><p class="aide">Une personne qui n’est pas dans la liste (essai…) : son nom sera proposé sur le PC.</p><input class="cherche" id="libre" placeholder="Prénom et nom" autocomplete="off"><button class="gros second" id="ajLibre">+ Ajouter</button>' +
        ((st.l[s[0]] || []).length ? '<div class="liste">' + st.l[s[0]].map(function (n, k) { return '<div class="pers ok"><span class="case">✓</span><span class="nom">' + esc(n) + '</span><button class="tag bad" data-k="' + k + '" style="border:0">Retirer</button></div>'; }).join('') + '</div>' : '') + '</div>';
      $('#vue').innerHTML = h;
      document.querySelectorAll('.pers[data-i]').forEach(function (el) { el.onclick = function () { var on = basculer(s[0], +el.dataset.i); el.classList.toggle('ok', on); el.setAttribute('aria-checked', on); el.querySelector('.case').textContent = on ? '✓' : ''; $('#vue .aide').textContent = jourTexte(s[2]) + ' · ' + coches(s[0]).length + ' coché(s)'; }; });
      var qi = $('#q'), tq = null; qi.oninput = function () { clearTimeout(tq); tq = setTimeout(function () { aller('seance', {id: s[0], q: qi.value, tous: true}); var n = $('#q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      if ($('#tous')) $('#tous').onclick = function () { aller('seance', {id: s[0], tous: true}); };
      $('#scan').onclick = function () { aller('scanCartes', {id: s[0]}); };
      $('#ajLibre').onclick = function () { var n = $('#libre').value.replace(/\s+/g, ' ').trim().slice(0, 60); if (!n) return; st.l[s[0]] = (st.l[s[0]] || []).concat([n]); st.t[s[0]] = 1; st.envoye = ''; sauver(); aller('seance', {id: s[0]}); };
      document.querySelectorAll('button[data-k]').forEach(function (b) { b.onclick = function () { st.l[s[0]].splice(+b.dataset.k, 1); st.t[s[0]] = 1; sauver(); aller('seance', {id: s[0]}); }; });
      bas('<button class="gros" id="fini">✓ Terminé</button>'); $('#fini').onclick = function () { aller('liste'); };
    },
    scanCartes: function (o) {
      var s = seance(o.id); if (!s) return aller('liste');
      entete('Cartes — ' + s[1], true, false); bas('');
      $('#vue').innerHTML = '<video id="video" muted playsinline></video><div class="progres" id="prog">Présentez les cartes une par une</div><div id="derniers"></div>';
      var vus = [];
      arretCamera = camera($('#video'), function (t) { lireCarte(s, t, vus); });
      bas('<button class="gros" id="fini">✓ Terminé</button>'); $('#fini').onclick = function () { aller('seance', {id: s[0]}); };
    },
    envoi: function () {
      entete('Envoyer au PC', true, false); bas('');
      var r = st.p.s.filter(function (s) { return st.t[s[0]]; }).map(function (s) { return [s[0], coches(s[0]).slice(), (st.l[s[0]] || []).slice(), s[4].slice()]; });
      if (!r.length) { $('#vue').innerHTML = '<div class="carte"><h2>Rien à envoyer</h2><p class="aide">Ouvrez une séance et cochez les présents d’abord.</p></div>'; return; }
      $('#vue').innerHTML = '<div class="progres">Préparation…</div>';
      A.chiffrer({v: 1, p: st.p.id, r: r, quand: new Date().toISOString().slice(0, 16)}, CODE).then(function (texte) {
        var morceaux = A.decouper(texte, 700, st.p.id.slice(-6)), k = 0;
        $('#vue').innerHTML = '<div class="carte"><h2>Sur le PC</h2><p class="aide">Planning › « 📱 Appel sur l’iPhone » › « Recevoir l’appel » : montrez ce QR code à la webcam' + (morceaux.length > 1 ? ' (ils défilent tout seuls)' : '') + '.</p></div>' +
          '<div class="qr" id="qr"></div><div class="progres" id="n"></div>' +
          '<div class="carte"><h2>Pas de webcam ?</h2><p class="aide">Envoyez-vous le code (mail ou WhatsApp), puis collez-le sur le PC. Il est illisible sans votre code.</p><button class="gros second" id="partager">Partager le code</button><button class="gros second" id="copier">Copier le code</button></div>';
        var montre = function () { $('#qr').innerHTML = qrSvg(morceaux[k]); $('#n').textContent = morceaux.length > 1 ? 'QR ' + (k + 1) + ' sur ' + morceaux.length : ''; k = (k + 1) % morceaux.length; };
        montre(); if (morceaux.length > 1) minuteur = setInterval(montre, 1600);
        var plein = A.PREFIXE_RETOUR + texte;
        $('#partager').onclick = function () { if (navigator.share) navigator.share({title: 'Appel — Un chemin vers Soi', text: plein}).catch(function () {}); else $('#copier').onclick(); };
        $('#copier').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(plein) : Promise.reject()).then(function () { toast('Code copié'); }, function () { window.prompt('Copiez ce code :', plein); }); };
        st.envoye = new Date().toISOString().slice(0, 16); sauver();
      }).catch(function (e) { $('#vue').innerHTML = '<div class="carte"><p>' + esc(e.message) + '</p></div>'; });
    }
  };
  $('#b-retour').onclick = function () { if (ecran === 'scanCartes') aller('seance', {id: seanceOuverte}); else if (st && CODE) aller('liste'); else aller('accueil'); };
  $('#b-verrou').onclick = function () { st = null; CODE = ''; SEL = null; A.oublierCles(); aller('accueil'); };
  /* verrouillage après 15 minutes en arrière-plan */
  var cache = 0; document.addEventListener('visibilitychange', function () { if (document.hidden) cache = Date.now(); else if (cache && Date.now() - cache > 15 * 60000 && CODE) { st = null; CODE = ''; A.oublierCles(); aller('accueil'); } if (document.hidden) couperCamera(); else if (ecran === 'recevoir' || ecran === 'scanCartes') aller(ecran, {id: seanceOuverte}); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
  window.__appel = {etat: function () { return st; }, aller: aller, carte: function (sid, t) { var s = seance(sid); var v = []; return s ? (lireCarte(s, t, v), coches(sid).slice()) : null; }};
  aller('accueil');
})();
