(function () {
  'use strict';
  var C = Calcoli, $ = function (id) { return document.getElementById(id); };
  var CHIAVE = 'nottola-livella';
  // Soglie di comodo per i messaggi: non sono la precisione dello strumento.
  var SOGLIA = { bolla: 0.5, polo: 2, altezza: 0.5, precisione: 15, disturbo: 8, piano: 30 };

  var m = { modo: 'leggio', appoggio: 'piano', notte: false, lat: null, lon: null, z0: null, latLeggio: null, verso: 90 };
  try {
    var letto = JSON.parse(localStorage.getItem(CHIAVE)) || {};
    Object.keys(m).forEach(function (k) { if (k in letto) m[k] = letto[k]; });
  } catch (e) { /* memoria non disponibile: si parte da zero */ }
  var LS = Object.keys(TESTI), L = 'it';
  function T(k, d) { return TESTI[L][k].replace(/\{(\w)\}/g, function (_, c) { return d[c]; }); }
  function sceltaLingua() {
    var l = location.hash.slice(1, 3);
    if (LS.indexOf(l) < 0) { try { l = localStorage.getItem('lingua'); } catch (e) { l = null; } l = l || (navigator.language || 'it').slice(0, 2); }
    return LS.indexOf(l) < 0 ? 'en' : l;
  }
  function ricorda() { try { localStorage.setItem(CHIAVE, JSON.stringify(m)); } catch (e) { /* navigazione privata */ } }

  var passo = 1, attivo = false;
  var s = { v: null, grezza: null, tv: 0, tRel: 0, h: null, th: 0, prec: null, alfa: null, tAlfa: 0, giro: 0, storia: [] };

  function num(v, cifre) {
    var t = Math.abs(v).toFixed(cifre);
    return (v < 0 && +t !== 0 ? '−' : '') + t.replace('.', T('dec'));
  }
  function gradi(v, cifre) { return num(v, cifre) + '°'; }
  function testo(id, t) { var e = $(id); if (e.textContent !== t) e.textContent = t; }

  // ---------- sensori ----------
  function fondi(vecchio, nuovo, dt) { var k = 1 - Math.exp(-dt / 250); return vecchio + (nuovo - vecchio) * k; }

  function inclina(e) {
    if (e.beta === null || e.gamma === null || e.beta === undefined) return;
    var t = performance.now(), g = C.verticale(e.beta, e.gamma), dt = t - s.tv;
    s.grezza = g;
    s.v = !s.v || dt > 1000 ? g : C.normale([0, 1, 2].map(function (i) { return fondi(s.v[i], g[i], dt); }));
    s.tv = t;
    if (campioni) campioni.push(g);
  }
  function punta(h, prec) {
    var t = performance.now(), dt = t - s.th;
    s.h = s.h === null || dt > 1000 ? h : C.giro(s.h + C.scarto(h - s.h) * (1 - Math.exp(-dt / 250)));
    s.th = t; s.prec = prec;
    // Bussola + angolo del giroscopio deve restare costante: se cambia, il campo e' disturbato.
    if (s.alfa !== null && t - s.tAlfa < 300 && s.giro < 20 && s.v && C.inclinazionePiano(s.v) < SOGLIA.piano) {
      var u = s.storia[s.storia.length - 1];
      if (!u || t - u.t > 200) s.storia.push({ t: t, k: C.giro(h + s.alfa) });
    }
    s.storia = s.storia.filter(function (q) { return t - q.t < 10000; });
  }
  function relativo(a) {
    var t = performance.now(), dt = t - s.tAlfa;
    if (s.alfa !== null && dt > 0) s.giro = dt > 1000 ? 0 : fondi(s.giro, Math.abs(C.scarto(a - s.alfa)) / dt * 1000, dt);
    s.alfa = a; s.tAlfa = t;
  }
  function suOrientamento(e) {
    var ios = typeof e.webkitCompassHeading === 'number';
    s.tRel = performance.now();
    inclina(e);
    if (ios) {
      if (e.alpha !== null) relativo(e.alpha);
      // In WebKit la direzione e' magnetica; precisione negativa = bussola non pronta.
      if (e.webkitCompassAccuracy >= 0) punta(e.webkitCompassHeading, e.webkitCompassAccuracy);
      else { s.h = null; s.prec = -1; }
    } else if (e.alpha !== null && e.beta !== null) {
      if (e.absolute) punta(C.direzione(e.alpha, e.beta), null); else relativo(e.alpha);
    }
  }
  function suAssoluto(e) {
    if (e.alpha === null || e.beta === null) return;
    if (performance.now() - s.tRel > 1000) inclina(e);
    punta(C.direzione(e.alpha, e.beta), null);
  }

  function avvia() {
    testo('statoAvvio', T('avvio'));
    var D = window.DeviceOrientationEvent, p;
    if (!D) return fallito('noSensori');
    if (!window.isSecureContext) return fallito('noHttps');
    // Su iPhone va chiamata qui, direttamente nel tocco.
    try { p = D.requestPermission ? D.requestPermission(true) : Promise.resolve('granted'); } catch (e) { p = Promise.reject(e); }
    p.then(function (r) {
      if (r !== 'granted') return fallito('negato');
      window.addEventListener('deviceorientation', suOrientamento);
      window.addEventListener('deviceorientationabsolute', suAssoluto);
      setTimeout(function () {
        if (!s.v) fallito('noDati');
      }, 2500);
      attivo = true; sveglio();
    }).catch(function () { fallito('noSensori2'); });
  }
  var chiaveAvvio = 'avvio0';
  function fallito(k) { attivo = false; $('avvio').hidden = false; chiaveAvvio = k; testo('statoAvvio', T(k)); }
  function sveglio() {
    if (attivo && navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').catch(function () {});
  }
  document.addEventListener('visibilitychange', sveglio);

  // ---------- disegno ----------
  var NS = 'http://www.w3.org/2000/svg';
  (function () {
    var r = $('rosa');
    for (var g = 0; g < 360; g += 15) {
      if (g % 90 === 0) continue;
      var l = document.createElementNS(NS, 'path');
      l.setAttribute('d', 'M0-140V' + (g % 45 ? -133 : -128)); l.setAttribute('class', 'tacca'); l.setAttribute('transform', 'rotate(' + g + ')');
      r.appendChild(l);
    }
    ['N', 'E', 'S', 'O'].forEach(function (c, i) {
      var t = document.createElementNS(NS, 'text');
      t.textContent = c; t.setAttribute('class', 'cardine'); t.setAttribute('data-g', i * 90); r.appendChild(t);
    });
  })();

  function declinazione() {
    if (m.lat === null) return null;
    return C.campo(m.lat, m.lon, 0, C.annoDecimale(new Date()), WMM2025);
  }
  var campoQui = declinazione();

  // Con il leggio il telefono sta di traverso; il passo 1 non dipende dal verso.
  function versoAsse() { return m.modo === 'leggio' ? m.verso : 0; }

  function disegna() {
    var ora = performance.now(), d = versoAsse(), rad = d * Math.PI / 180;
    var vivo = attivo && s.v && ora - s.tv < 2000;
    if (vivo && !$('avvio').hidden) $('avvio').hidden = true;
    var sud = m.lat !== null && m.lat < 0, polo = m.lat === null ? null : C.polo(m.lat);
    var v = vivo ? C.correggi(s.v, m.z0) : null, avvisi = [];
    // Lo schermo puo' ruotare: lo strumento resta fermo rispetto al telefono.
    var so = screen.orientation ? screen.orientation.angle : (window.orientation || 0);
    $('telefono').setAttribute('transform', 'rotate(' + (-so) + ')');
    $('asse').setAttribute('transform', 'rotate(' + (-d) + ')');
    testo('legendaAsse', T(m.modo === 'leggio' ? 'asseTel' : 'latoAsse'));

    // Livella
    var ax = v && C.assi(v), latoLibero = m.modo === 'leggio' && polo && passo !== 1;
    var bersaglio = latoLibero && m.latLeggio !== null ? polo.altezza - Math.abs(m.latLeggio) : 0;
    var ex = 0, ey = 0;
    if (v) {
      ex = ax.x + Math.sin(rad) * bersaglio; ey = ax.y - Math.cos(rad) * bersaglio;
      var l = Math.sqrt(ex * ex + ey * ey), q = Math.min(1, 10 / (l || 1)) * 7.1;
      $('bolla').setAttribute('transform', 'translate(' + (ex * q).toFixed(1) + ' ' + (-ey * q).toFixed(1) + ')');
      var inPiano = Math.abs(ex) <= SOGLIA.bolla && Math.abs(ey) <= SOGLIA.bolla;
      $('bolla').classList.toggle('bene', inPiano);
      testo('vLivella', '↔ ' + gradi(ex, 1) + '\n↕ ' + gradi(ey, 1));
      var serve = !(m.modo === 'base' && passo === 2);
      $('bolla').classList.toggle('debole', !serve);
      testo('tLivella', !serve ? T('nonServe') : inPiano ? T('centro') : Math.abs(ex) >= Math.abs(ey) ? (ex > 0 ? T('giuDx') : T('giuSx')) : (ey > 0 ? T('giuAlto') : T('giuBasso')));
    } else { testo('vLivella', '–'); testo('tLivella', attivo && s.v ? T('fermi') : ''); }

    // Bussola
    var piano = v ? C.inclinazionePiano(v) : 90, haH = v && s.h !== null && ora - s.th < 2000;
    var usabile = haH && piano < SOGLIA.piano, h = haH ? C.giro(s.h + (campoQui ? campoQui.D : 0)) : 0;
    $('rosa').classList.toggle('debole', !usabile); $('stella').classList.toggle('debole', !usabile || !polo);
    Array.prototype.forEach.call($('rosa').children, function (e, i) {
      if (e.hasAttribute('data-g')) {
        var g = +e.getAttribute('data-g') - h;
        e.setAttribute('transform', 'rotate(' + g.toFixed(1) + ') translate(0 -150) rotate(' + (-g + so).toFixed(1) + ')');
      } else {
        if (!e.g0) e.g0 = parseFloat(e.getAttribute('transform').slice(7));
        e.setAttribute('transform', 'rotate(' + (e.g0 - h).toFixed(1) + ')');
      }
    });
    $('stella').setAttribute('transform', 'rotate(' + ((polo ? polo.azimut : 0) - h).toFixed(1) + ') translate(0 -112)');
    testo('hPolo', T(passo === 1 ? 'hBussola' : 'hPolo'));
    $('asse').classList.toggle('debole', passo === 1);
    if (usabile && passo === 1) {
      testo('vPolo', gradi(Math.round(h) % 360, 0));
      testo('tPolo', T(campoQui ? 'nordGeo' : 'nordMag'));
    } else if (usabile && polo) {
      var asse = C.giro(h - d), manca = C.scarto(polo.azimut - asse), al = Math.abs(manca) <= SOGLIA.polo;
      testo('vPolo', gradi(Math.abs(manca), 0));
      testo('tPolo', T(al ? 'inDir' : manca > 0 ? 'destra' : 'sinistra'));
    } else {
      testo('vPolo', '–');
      testo('tPolo', !v ? '' : !polo && passo !== 1 ? T('noPos') : !haH ? T('noBus') : T('inPiano'));
    }
    if (haH && s.prec !== null && s.prec > SOGLIA.precisione) avvisi.push(T('aPrec', { a: Math.round(s.prec) + '°' }));
    if (v && s.prec === -1) avvisi.push(T('aPronta'));
    else if (v && !haH) avvisi.push(T('aAssente'));
    if (haH && s.storia.length >= 5 && C.dispersione(s.storia.map(function (q) { return q.k; })) > SOGLIA.disturbo)
      avvisi.push(T('aDisturbo'));

    // Altezza / inclinometro
    testo('hAltezza', T(m.modo === 'base' && m.appoggio === 'piano' ? 'hPiano' : 'hAltezza'));
    if (!polo) { testo('vAltezza', '–'); testo('tAltezza', T('noPos')); }
    else {
      var fine = m.modo === 'base' && m.appoggio === 'piano' ? polo.piano : polo.altezza, misura = null;
      if (v && passo !== 1 && m.modo === 'leggio') {
        misura = (m.latLeggio === null ? polo.altezza : Math.abs(m.latLeggio)) + Math.asin(Math.max(-1, Math.min(1, -Math.sin(rad) * v[0] + Math.cos(rad) * v[1]))) * 180 / Math.PI;
      } else if (v && passo === 2) misura = m.appoggio === 'piano' ? piano : C.inclinazioneLato(v);
      if (misura === null) { testo('vAltezza', gradi(fine, 1)); testo('tAltezza', T('daFare')); }
      else {
        var diff = fine - misura;
        testo('vAltezza', gradi(misura, 1));
        testo('tAltezza', Math.abs(diff) <= SOGLIA.altezza ? T('giusta', { a: gradi(fine, 1) }) : T(diff > 0 ? 'alza' : 'abbassa', { a: gradi(fine, 1) }));
      }
    }
    // Il piano della base si abbassa verso l'orizzontale quando l'asse sale: niente "alza".
    if (m.modo === 'base' && m.appoggio === 'piano' && passo === 2 && v && polo && Math.abs(polo.piano - piano) > SOGLIA.altezza)
      testo('tAltezza', T(polo.piano > piano ? 'piu' : 'meno', { a: gradi(polo.piano, 1) }));

    if (campoQui) {
      var anno = C.annoDecimale(new Date());
      if (anno < WMM2025.epoca || anno >= WMM2025.fine) avvisi.push(T('aModello'));
      if (campoQui.H < 6000) avvisi.push(T('aPoli'));
    }
    if (m.lat !== null && Math.abs(m.lat) < 20) avvisi.push(T('aBassa'));
    var chiave = avvisi.join('|'), box = $('avvisi');
    if (box.dataset.k !== chiave) {
      box.dataset.k = chiave; box.textContent = '';
      avvisi.forEach(function (t) { var p = document.createElement('p'); p.className = 'avviso'; p.textContent = '⚠ ' + t; box.appendChild(p); });
    }
    requestAnimationFrame(disegna);
  }

  // ---------- comandi ----------
  function istruzione() {
    var polo = m.lat === null ? null : C.polo(m.lat), leg = m.modo === 'leggio', dove = T(m.lat !== null && m.lat < 0 ? 'sud' : 'nord'), piatto = m.appoggio === 'piano';
    if (passo === 1) return T('i1');
    if (passo === 2 && leg) return T('i2l');
    if (passo === 2) return T(piatto ? 'i2p' : 'i2a') + ' ' + (polo ? T('leggere', { a: gradi(piatto ? polo.piano : polo.altezza, 1) }) : T('primaPos'));
    if (passo === 3) return T(leg ? 'i3l' : 'i3b', { a: dove });
    return T(leg ? 'i4l' : 'i4b');
  }
  function traduci() {
    L = sceltaLingua(); $('lingua').value = L; document.documentElement.lang = L; document.title = T('titolo');
    try { localStorage.setItem('lingua', L); } catch (e) { /* navigazione privata */ }
    document.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = T(e.dataset.t); });
    document.querySelectorAll('[data-p]').forEach(function (e) { e.placeholder = T(e.dataset.p); });
    document.querySelectorAll('[data-a]').forEach(function (e) { e.setAttribute('aria-label', T(e.dataset.a)); });
    document.querySelectorAll('[data-h]').forEach(function (e) { e.href = e.dataset.h + '#' + L; });
    document.querySelectorAll('.cardine').forEach(function (e, i) { e.textContent = T('cardini')[i]; });
    document.querySelector('link[rel=manifest]').href = 'manifest-' + L + '.webmanifest';
    testo('statoAvvio', T(chiaveAvvio)); testo('rete', T(chiaveRete)); testo('erroreP', ''); testo('erroreL', '');
    aggiorna(); statoTaratura();
  }
  function aggiorna() {
    var premi = function (sel, k, val) { document.querySelectorAll(sel).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset[k] === String(val))); }); };
    premi('[data-modo]', 'modo', m.modo); premi('[data-passo]', 'passo', passo); premi('[data-appoggio]', 'appoggio', m.appoggio);
    $('appoggio').hidden = !(m.modo === 'base' && passo === 2);
    testo('istruzione', istruzione());
    $('lLivella').classList.toggle('ora', passo === 1 || (passo === 2 && m.modo === 'leggio'));
    $('lAltezza').classList.toggle('ora', passo === 2); $('lPolo').classList.toggle('ora', passo === 3);
    if (m.notte) document.documentElement.setAttribute('data-notte', ''); else document.documentElement.removeAttribute('data-notte');
    $('notte').setAttribute('aria-pressed', String(m.notte));
    document.querySelector('meta[name=theme-color]').content = m.notte ? '#000000' : '#0d1117';
    campoQui = declinazione();
    if (m.lat === null) testo('posizione', T('pos0'));
    else {
      var p = C.polo(m.lat);
      testo('posizione', T('pos1', { a: gradi(Math.abs(m.lat), 2) + (m.lat < 0 ? ' S' : ' N'), b: gradi(Math.abs(m.lon), 2) + ' ' + (m.lon < 0 ? T('ovest') : T('cardini')[1]),
        c: gradi(p.altezza, 1), d: gradi(p.piano, 1), e: gradi(Math.abs(campoQui.D), 1), f: T(campoQui.D < 0 ? 'ovestP' : 'est') }));
    }
    $('dimentica').hidden = m.lat === null;
    $('azzera').hidden = !m.z0;
    ricorda();
  }
  document.querySelectorAll('[data-modo]').forEach(function (b) { b.onclick = function () { m.modo = b.dataset.modo; aggiorna(); }; });
  document.querySelectorAll('[data-passo]').forEach(function (b) { b.onclick = function () { passo = +b.dataset.passo; aggiorna(); }; });
  document.querySelectorAll('[data-appoggio]').forEach(function (b) { b.onclick = function () { m.appoggio = b.dataset.appoggio; aggiorna(); }; });
  $('notte').onclick = function () { m.notte = !m.notte; aggiorna(); };
  $('avvia').onclick = function () { chiaveAvvio = 'avvio0'; avvia(); };

  function posizione(lat, lon) { m.lat = Math.round(lat * 100) / 100; m.lon = Math.round(lon * 100) / 100; testo('erroreP', ''); aggiorna(); }
  $('gps').onclick = function () {
    if (!navigator.geolocation) return testo('erroreP', T('gpsNo'));
    testo('erroreP', ''); testo('posizione', T('cerco'));
    navigator.geolocation.getCurrentPosition(function (p) { posizione(p.coords.latitude, p.coords.longitude); }, function (e) {
      aggiorna(); testo('erroreP', T(e.code === 1 ? 'gpsNeg' : 'gpsKo'));
    }, { enableHighAccuracy: true, timeout: 45000, maximumAge: 600000 });
  };
  $('aMano').onclick = function () {
    var apri = $('modulo').hidden; $('modulo').hidden = !apri; this.setAttribute('aria-expanded', String(apri));
    if (apri) { if (m.lat !== null) { $('lat').value = num(m.lat, 2); $('lon').value = num(m.lon, 2); } $('lat').focus(); }
  };
  $('salva').onclick = function () {
    var a = C.leggiCoordinata($('lat').value, 90, T('ovest')), o = C.leggiCoordinata($('lon').value, 180, T('ovest'));
    if (a === null) return testo('erroreP', T('eLat'));
    if (o === null) return testo('erroreP', T('eLon'));
    posizione(a, o); $('modulo').hidden = true; $('aMano').setAttribute('aria-expanded', 'false');
  };
  $('dimentica').onclick = function () { m.lat = m.lon = null; aggiorna(); };

  $('verso').value = String(m.verso);
  $('verso').onchange = function () { m.verso = +this.value; aggiorna(); };
  if (m.latLeggio !== null) $('latLeggio').value = num(m.latLeggio, 1);
  $('latLeggio').onchange = function () {
    var v = this.value.trim() ? C.leggiCoordinata(this.value, 90, T('ovest')) : null;
    if (this.value.trim() && v === null) return testo('erroreL', T('eLeg'));
    testo('erroreL', ''); m.latLeggio = v; aggiorna();
  };

  // ---------- taratura ----------
  var campioni = null, prima = null, chiaveRete = 'rete0';
  function statoTaratura(t) {
    testo('tTaratura', T(prima ? 'tar2' : 'tar1'));
    testo('misura', T(prima ? 'mis2' : 'mis1'));
    testo('eTaratura', t || (m.z0 ? T('tarSi') : ''));
  }
  $('misura').onclick = function () {
    if (!attivo || !s.v) return statoTaratura(T('tarAvvia'));
    if (campioni) return;
    var b = this; b.disabled = true; testo('eTaratura', T('fermo'));
    // Mezzo secondo per far passare la scossa del tocco, poi due di misura.
    setTimeout(function () {
      campioni = [];
      setTimeout(function () {
        var c = campioni; campioni = null; b.disabled = false;
        if (c.length < 10) return statoTaratura(T('pochi'));
        var media = C.normale(c.reduce(function (a, v) { return [a[0] + v[0], a[1] + v[1], a[2] + v[2]]; }, [0, 0, 0]));
        var mosso = c.some(function (v) { return Math.abs(C.assi(v).x - C.assi(media).x) > 0.5 || Math.abs(C.assi(v).y - C.assi(media).y) > 0.5; });
        if (mosso) return statoTaratura(T('mosso'));
        if (media[2] < Math.cos(10 * Math.PI / 180)) return statoTaratura(T('storto'));
        if (!prima) { prima = { v: media, alfa: s.alfa }; return statoTaratura(); }
        if (prima.alfa !== null && s.alfa !== null && Math.abs(C.scarto(s.alfa - prima.alfa - 180)) > 20)
          return statoTaratura(T('noGiro'));
        m.z0 = C.taratura(prima.v, media); prima = null; aggiorna();
        var e = C.assi(m.z0);
        statoTaratura(T('tarOk', { a: gradi(e.x, 1), b: gradi(e.y, 1) }));
      }, 2000);
    }, 500);
  };
  $('azzera').onclick = function () { m.z0 = null; prima = null; aggiorna(); statoTaratura(T('tarNo')); };

  // ---------- senza rete ----------
  function rete(k) { chiaveRete = k; testo('rete', T(k)); }
  $('lingua').onchange = function () { history.replaceState(null, '', '#' + this.value); traduci(); };
  window.addEventListener('hashchange', traduci);
  traduci();
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; })
      .then(function () { rete('reteSi'); }).catch(function () { rete('reteNo'); });
  } else rete('reteNo');

  if (/[?&]simula/.test(location.search)) { var sc = document.createElement('script'); sc.src = 'simulatore.js'; document.body.appendChild(sc); }
  requestAnimationFrame(disegna);
})();
