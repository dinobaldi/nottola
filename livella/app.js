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
  function ricorda() { try { localStorage.setItem(CHIAVE, JSON.stringify(m)); } catch (e) { /* navigazione privata */ } }

  var passo = 1, attivo = false;
  var s = { v: null, grezza: null, tv: 0, tRel: 0, h: null, th: 0, prec: null, alfa: null, tAlfa: 0, giro: 0, storia: [] };

  function num(v, cifre) {
    var t = Math.abs(v).toFixed(cifre);
    return (v < 0 && +t !== 0 ? '−' : '') + t.replace('.', ',');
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
    testo('statoAvvio', 'Avvio…');
    var D = window.DeviceOrientationEvent, p;
    if (!D) return fallito('Questo browser non dà accesso ai sensori. Aprila su un telefono.');
    if (!window.isSecureContext) return fallito('I sensori funzionano solo da un indirizzo https.');
    // Su iPhone va chiamata qui, direttamente nel tocco.
    try { p = D.requestPermission ? D.requestPermission(true) : Promise.resolve('granted'); } catch (e) { p = Promise.reject(e); }
    p.then(function (r) {
      if (r !== 'granted') return fallito('Permesso negato. Chiudi la scheda, riapri la pagina e scegli «Consenti».');
      window.addEventListener('deviceorientation', suOrientamento);
      window.addEventListener('deviceorientationabsolute', suAssoluto);
      setTimeout(function () {
        if (!s.v) fallito('Non arrivano dati dai sensori. Serve un telefono; controlla anche i permessi del sito nel browser.');
      }, 2500);
      attivo = true; sveglio();
    }).catch(function () { fallito('Il telefono non ha concesso i sensori. Riprova con il pulsante.'); });
  }
  function fallito(t) { attivo = false; $('avvio').hidden = false; testo('statoAvvio', t); }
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
    testo('legendaAsse', (m.modo === 'leggio' ? 'asse del telescopio' : 'lato alto del telefono = asse'));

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
      testo('tLivella', !serve ? 'non serve in questo passo' : inPiano ? 'al centro' : Math.abs(ex) >= Math.abs(ey) ? (ex > 0 ? 'abbassa il lato destro' : 'abbassa il lato sinistro') : (ey > 0 ? 'abbassa il lato alto' : 'abbassa il lato basso'));
    } else { testo('vLivella', '–'); testo('tLivella', attivo && s.v ? 'sensori fermi' : ''); }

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
    testo('hPolo', passo === 1 ? 'Bussola' : 'Polo');
    $('asse').classList.toggle('debole', passo === 1);
    if (usabile && passo === 1) {
      testo('vPolo', gradi(Math.round(h) % 360, 0));
      testo('tPolo', campoQui ? 'nord geografico' : 'nord magnetico');
    } else if (usabile && polo) {
      var asse = C.giro(h - d), manca = C.scarto(polo.azimut - asse), al = Math.abs(manca) <= SOGLIA.polo;
      testo('vPolo', gradi(Math.abs(manca), 0));
      testo('tPolo', (al ? 'in direzione' : manca > 0 ? 'gira a destra ↻' : 'gira a sinistra ↺'));
    } else {
      testo('vPolo', '–');
      testo('tPolo', !v ? '' : !polo && passo !== 1 ? 'manca la posizione' : !haH ? 'bussola assente' : 'tieni il telefono in piano');
    }
    if (haH && s.prec !== null && s.prec > SOGLIA.precisione) avvisi.push('Bussola poco precisa: il telefono dichiara ±' + Math.round(s.prec) + '°. Allontanati dal metallo e muovilo disegnando un otto.');
    if (v && s.prec === -1) avvisi.push('Bussola non pronta: muovi il telefono disegnando un otto.');
    else if (v && !haH) avvisi.push('Questo telefono o browser non fornisce una bussola assoluta. Livella e inclinazione funzionano lo stesso.');
    if (haH && s.storia.length >= 5 && C.dispersione(s.storia.map(function (q) { return q.k; })) > SOGLIA.disturbo)
      avvisi.push('Bussola disturbata: non segue il giroscopio. Cerca metallo, motori o calamite vicini e aspetta qualche secondo.');

    // Altezza / inclinometro
    testo('hAltezza', m.modo === 'base' && m.appoggio === 'piano' ? 'Piano base' : 'Altezza asse');
    if (!polo) { testo('vAltezza', '–'); testo('tAltezza', 'manca la posizione'); }
    else {
      var fine = m.modo === 'base' && m.appoggio === 'piano' ? polo.piano : polo.altezza, misura = null;
      if (v && passo !== 1 && m.modo === 'leggio') {
        misura = (m.latLeggio === null ? polo.altezza : Math.abs(m.latLeggio)) + Math.asin(Math.max(-1, Math.min(1, -Math.sin(rad) * v[0] + Math.cos(rad) * v[1]))) * 180 / Math.PI;
      } else if (v && passo === 2) misura = m.appoggio === 'piano' ? piano : C.inclinazioneLato(v);
      if (misura === null) { testo('vAltezza', gradi(fine, 1)); testo('tAltezza', 'da raggiungere'); }
      else {
        var diff = fine - misura;
        testo('vAltezza', gradi(misura, 1));
        testo('tAltezza', Math.abs(diff) <= SOGLIA.altezza ? 'giusta (' + gradi(fine, 1) + ')' : (diff > 0 ? 'alza' : 'abbassa') + ' fino a ' + gradi(fine, 1));
      }
    }
    // Il piano della base si abbassa verso l'orizzontale quando l'asse sale: niente "alza".
    if (m.modo === 'base' && m.appoggio === 'piano' && passo === 2 && v && polo && Math.abs(polo.piano - piano) > SOGLIA.altezza)
      testo('tAltezza', (polo.piano > piano ? 'inclina di più: ' : 'inclina di meno: ') + gradi(polo.piano, 1));

    if (campoQui) {
      var anno = C.annoDecimale(new Date());
      if (anno < WMM2025.epoca || anno >= WMM2025.fine) avvisi.push('Il modello magnetico vale dal 2025 al 2029: controlla la data del telefono o aggiorna la pagina.');
      if (campoQui.H < 6000) avvisi.push('Qui il campo magnetico orizzontale è debole: vicino ai poli magnetici la bussola non è affidabile.');
    }
    if (m.lat !== null && Math.abs(m.lat) < 20) avvisi.push('Sotto i 20° di latitudine l\'asse è quasi orizzontale: controlla che la base regga e non si ribalti.');
    var chiave = avvisi.join('|'), box = $('avvisi');
    if (box.dataset.k !== chiave) {
      box.dataset.k = chiave; box.textContent = '';
      avvisi.forEach(function (t) { var p = document.createElement('p'); p.className = 'avviso'; p.textContent = '⚠ ' + t; box.appendChild(p); });
    }
    requestAnimationFrame(disegna);
  }

  // ---------- comandi ----------
  function istruzione() {
    var polo = m.lat === null ? null : C.polo(m.lat), leg = m.modo === 'leggio', dove = m.lat !== null && m.lat < 0 ? 'sud' : 'nord';
    if (passo === 1) return 'Appoggia il telefono sul treppiede, senza telescopio. Regola le gambe finché la bolla è al centro.';
    if (passo === 2 && leg) return 'Monta telescopio e leggio, con il telefono appoggiato e il lato alto verso la freccia. Inclina la base finché la bolla torna al centro.';
    if (passo === 2) return (m.appoggio === 'piano' ? 'Appoggia il dorso del telefono sul piano inclinato della base' : 'Appoggia il lato lungo del telefono al corpo del telescopio, parallelo all\'asse') +
      (polo ? '. Devi leggere ' + gradi(m.appoggio === 'piano' ? polo.piano : polo.altezza, 1) + '.' : '. Prima imposta la posizione.');
    if (passo === 3 && leg) return 'Gira il treppiede finché la stella arriva sul triangolo: l\'asse guarda il ' + dove + ' geografico. Poi ricontrolla la bolla.';
    if (passo === 3) return 'Tieni il telefono in piano, con il lato alto rivolto dove guarda l\'asse. Gira il treppiede finché la stella arriva sul triangolo: è il ' + dove + ' geografico.';
    return 'Togli il telefono' + (leg ? ' e il leggio' : '') + '. Ora rifinisci con l\'allineamento polare nell\'app Seestar: questa pagina ti ha portato solo vicino.';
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
    if (m.lat === null) testo('posizione', 'Non impostata: serve per il nord geografico e per l\'altezza del polo.');
    else {
      var p = C.polo(m.lat);
      testo('posizione', gradi(Math.abs(m.lat), 2) + (m.lat < 0 ? ' S, ' : ' N, ') + gradi(Math.abs(m.lon), 2) + (m.lon < 0 ? ' O' : ' E') +
        '. Asse: ' + gradi(p.altezza, 1) + ' sull\'orizzonte, cioè piano della base a ' + gradi(p.piano, 1) + '. Declinazione magnetica: ' + gradi(Math.abs(campoQui.D), 1) + (campoQui.D < 0 ? ' ovest.' : ' est.'));
    }
    $('dimentica').hidden = m.lat === null;
    $('azzera').hidden = !m.z0;
    ricorda();
  }
  document.querySelectorAll('[data-modo]').forEach(function (b) { b.onclick = function () { m.modo = b.dataset.modo; aggiorna(); }; });
  document.querySelectorAll('[data-passo]').forEach(function (b) { b.onclick = function () { passo = +b.dataset.passo; aggiorna(); }; });
  document.querySelectorAll('[data-appoggio]').forEach(function (b) { b.onclick = function () { m.appoggio = b.dataset.appoggio; aggiorna(); }; });
  $('notte').onclick = function () { m.notte = !m.notte; aggiorna(); };
  $('avvia').onclick = avvia;

  function posizione(lat, lon) { m.lat = Math.round(lat * 100) / 100; m.lon = Math.round(lon * 100) / 100; testo('erroreP', ''); aggiorna(); }
  $('gps').onclick = function () {
    if (!navigator.geolocation) return testo('erroreP', 'GPS non disponibile: scrivi la posizione a mano.');
    testo('erroreP', ''); testo('posizione', 'Cerco la posizione…');
    navigator.geolocation.getCurrentPosition(function (p) { posizione(p.coords.latitude, p.coords.longitude); }, function (e) {
      aggiorna(); testo('erroreP', e.code === 1 ? 'Permesso negato: scrivi la posizione a mano.' : 'Posizione non trovata. Riprova all\'aperto o scrivila a mano.');
    }, { enableHighAccuracy: true, timeout: 45000, maximumAge: 600000 });
  };
  $('aMano').onclick = function () {
    var apri = $('modulo').hidden; $('modulo').hidden = !apri; this.setAttribute('aria-expanded', String(apri));
    if (apri) { if (m.lat !== null) { $('lat').value = num(m.lat, 2); $('lon').value = num(m.lon, 2); } $('lat').focus(); }
  };
  $('salva').onclick = function () {
    var a = C.leggiCoordinata($('lat').value, 90), o = C.leggiCoordinata($('lon').value, 180);
    if (a === null) return testo('erroreP', 'Latitudine non valida. Esempio: 45,07 oppure 33,9 S.');
    if (o === null) return testo('erroreP', 'Longitudine non valida. Esempio: 9,15 oppure 70,6 O.');
    posizione(a, o); $('modulo').hidden = true; $('aMano').setAttribute('aria-expanded', 'false');
  };
  $('dimentica').onclick = function () { m.lat = m.lon = null; aggiorna(); };

  $('verso').value = String(m.verso);
  $('verso').onchange = function () { m.verso = +this.value; aggiorna(); };
  if (m.latLeggio !== null) $('latLeggio').value = num(m.latLeggio, 1);
  $('latLeggio').onchange = function () {
    var v = this.value.trim() ? C.leggiCoordinata(this.value, 90) : null;
    if (this.value.trim() && v === null) return testo('erroreL', 'Latitudine del leggio non valida. Esempio: 45,1.');
    testo('erroreL', ''); m.latLeggio = v; aggiorna();
  };

  // ---------- taratura ----------
  var campioni = null, prima = null;
  var INIZIO = 'Metti il telefono su un tavolo quasi in piano, segna il suo contorno e misura. Poi giralo di mezzo giro nello stesso posto e misura di nuovo. Se usi una custodia, tienila anche dopo.';
  function statoTaratura(t) {
    testo('tTaratura', prima ? 'Ora gira il telefono di 180° nello stesso contorno, sempre con lo schermo in su.' : INIZIO);
    testo('misura', prima ? 'Seconda misura' : 'Prima misura');
    testo('eTaratura', t || (m.z0 ? 'Taratura attiva.' : ''));
  }
  $('misura').onclick = function () {
    if (!attivo || !s.v) return statoTaratura('Prima avvia i sensori.');
    if (campioni) return;
    var b = this; b.disabled = true; testo('eTaratura', 'Non toccare il telefono…');
    // Mezzo secondo per far passare la scossa del tocco, poi due di misura.
    setTimeout(function () {
      campioni = [];
      setTimeout(function () {
        var c = campioni; campioni = null; b.disabled = false;
        if (c.length < 10) return statoTaratura('Troppo pochi dati dal sensore: riprova.');
        var media = C.normale(c.reduce(function (a, v) { return [a[0] + v[0], a[1] + v[1], a[2] + v[2]]; }, [0, 0, 0]));
        var mosso = c.some(function (v) { return Math.abs(C.assi(v).x - C.assi(media).x) > 0.5 || Math.abs(C.assi(v).y - C.assi(media).y) > 0.5; });
        if (mosso) return statoTaratura('Il telefono si è mosso: ripeti la misura.');
        if (media[2] < Math.cos(10 * Math.PI / 180)) return statoTaratura('Appoggio troppo inclinato: serve un piano quasi orizzontale, con lo schermo in su.');
        if (!prima) { prima = { v: media, alfa: s.alfa }; return statoTaratura(); }
        if (prima.alfa !== null && s.alfa !== null && Math.abs(C.scarto(s.alfa - prima.alfa - 180)) > 20)
          return statoTaratura('Non sembra mezzo giro: gira il telefono di 180° e ripeti la seconda misura.');
        m.z0 = C.taratura(prima.v, media); prima = null; aggiorna();
        var e = C.assi(m.z0);
        statoTaratura('Taratura salvata. Errore corretto: ↔ ' + gradi(e.x, 1) + ', ↕ ' + gradi(e.y, 1) + '. Per controllo gira ancora il telefono: i valori devono solo cambiare segno.');
      }, 2000);
    }, 500);
  };
  $('azzera').onclick = function () { m.z0 = null; prima = null; aggiorna(); statoTaratura('Taratura tolta.'); };

  // ---------- senza rete ----------
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; })
      .then(function () { testo('rete', 'Pagina salvata: si apre anche senza rete.'); })
      .catch(function () { testo('rete', 'Uso senza rete non disponibile in questo browser.'); });
  } else testo('rete', 'Uso senza rete non disponibile in questo browser.');

  aggiorna(); statoTaratura();
  if (/[?&]simula/.test(location.search)) { var sc = document.createElement('script'); sc.src = 'simulatore.js'; document.body.appendChild(sc); }
  requestAnimationFrame(disegna);
})();
