// Calcoli della livella polare: nessun accesso alla pagina, cosi' si provano da soli.
var Calcoli = (function () {
  'use strict';
  var RAD = Math.PI / 180;
  var limita = function (v) { return Math.max(-1, Math.min(1, v)); };
  var giro = function (g) { return ((g % 360) + 360) % 360; };          // 0..360
  var scarto = function (g) { return giro(g + 180) - 180; };            // -180..180

  function annoDecimale(data) {
    var a = data.getUTCFullYear(), i = Date.UTC(a, 0, 1), f = Date.UTC(a + 1, 0, 1);
    return a + (data.getTime() - i) / (f - i);
  }

  // Campo magnetico WMM: latitudine e longitudine geodetiche WGS84 in gradi, quota in km.
  function campo(lat, lon, km, anno, modello) {
    var N = 12, a = 6378.137, b = 6356.7523142, Rif = 6371.2, n, m;
    // Sul polo la longitudine non e' definita: ci si ferma un soffio prima.
    var la = Math.max(-89.99999, Math.min(89.99999, lat)) * RAD, lo = lon * RAD;
    var e2 = 1 - (b * b) / (a * a), sl = Math.sin(la), cl = Math.cos(la);
    var Rc = a / Math.sqrt(1 - e2 * sl * sl);
    var p = (Rc + km) * cl, z = (Rc * (1 - e2) + km) * sl, r = Math.sqrt(p * p + z * z);
    var x = z / r, s = p / r;                       // coseno e seno della colatitudine geocentrica
    var P = [], dP = [];                            // Legendre semi-normalizzati di Schmidt
    for (n = 0; n <= N; n++) { P.push([]); dP.push([]); }
    P[0][0] = 1; dP[0][0] = 0;
    for (n = 1; n <= N; n++) {
      for (m = 0; m <= n; m++) {
        if (m === n) {
          var k = n === 1 ? 1 : Math.sqrt((2 * n - 1) / (2 * n));
          P[n][n] = k * s * P[n - 1][n - 1];
          dP[n][n] = k * (s * dP[n - 1][n - 1] + x * P[n - 1][n - 1]);
        } else {
          var d = Math.sqrt(n * n - m * m), c1 = (2 * n - 1) / d;
          var c2 = Math.sqrt((n - 1) * (n - 1) - m * m) / d;
          var P2 = m <= n - 2 ? P[n - 2][m] : 0, d2 = m <= n - 2 ? dP[n - 2][m] : 0;
          P[n][m] = c1 * x * P[n - 1][m] - (P2 ? c2 * P2 : 0);
          dP[n][m] = c1 * (x * dP[n - 1][m] - s * P[n - 1][m]) - (d2 ? c2 * d2 : 0);
        }
      }
    }
    var t = anno - modello.epoca, Xg = 0, Y = 0, Zg = 0;
    modello.righe.forEach(function (q) {
      var n = q[0], m = q[1], g = q[2] + t * q[4], h = q[3] + t * q[5];
      var f = Math.pow(Rif / r, n + 2), c = Math.cos(m * lo), sn = Math.sin(m * lo);
      Xg += f * (g * c + h * sn) * dP[n][m];
      Y += f * m * (g * sn - h * c) * P[n][m] / s;
      Zg -= f * (n + 1) * (g * c + h * sn) * P[n][m];
    });
    var psi = Math.atan2(z, p) - la;                // da geocentrico a geodetico
    var X = Xg * Math.cos(psi) - Zg * Math.sin(psi), Z = Xg * Math.sin(psi) + Zg * Math.cos(psi);
    var H = Math.sqrt(X * X + Y * Y);
    return { X: X, Y: Y, Z: Z, H: H, F: Math.sqrt(H * H + Z * Z), D: Math.atan2(Y, X) / RAD, I: Math.atan2(Z, H) / RAD };
  }

  // Verticale vista dal telefono (x a destra, y in alto, z fuori dallo schermo),
  // dagli angoli W3C Z-X'-Y''. Alfa non conta.
  function verticale(beta, gamma) {
    var b = beta * RAD, g = gamma * RAD;
    return [-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)];
  }
  function normale(v) {
    var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  // Direzione (0..360) verso cui punta il lato alto del telefono, se alfa e' assoluto.
  function direzione(alfa, beta) {
    return giro(Math.cos(beta * RAD) >= 0 ? -alfa : 180 - alfa);
  }
  // Gradi sui due assi: positivo se il lato destro (x) o il lato alto (y) e' piu' in alto.
  function assi(v) { return { x: Math.asin(limita(v[0])) / RAD, y: Math.asin(limita(v[1])) / RAD }; }
  // Angolo fra il dorso del telefono e un piano orizzontale, 0..90.
  function inclinazionePiano(v) {
    return Math.atan2(Math.sqrt(v[0] * v[0] + v[1] * v[1]), Math.abs(v[2])) / RAD;
  }
  // Angolo fra il lato lungo del telefono e l'orizzonte, 0..90.
  function inclinazioneLato(v) { return Math.abs(assi(v).y); }

  // Taratura: due misure sullo stesso appoggio, la seconda dopo mezzo giro.
  // La media e' la verticale vera nel sistema del sensore.
  function taratura(v1, v2) { return normale([v1[0] + v2[0], v1[1] + v2[1], v1[2] + v2[2]]); }
  // Ruota v con la rotazione che porta z0 sull'asse z.
  function correggi(v, z0) {
    if (!z0) return v;
    var ax = z0[1], ay = -z0[0], c = z0[2], k = 1 / (1 + c);   // asse = z0 x z
    var pv = ax * v[0] + ay * v[1];
    return normale([
      v[0] * c + ay * v[2] + ax * pv * k,
      v[1] * c - ax * v[2] + ay * pv * k,
      v[2] * c + (ax * v[1] - ay * v[0])
    ]);
  }

  // Dove deve guardare l'asse: polo celeste visibile.
  function polo(lat) { return { azimut: lat < 0 ? 180 : 0, altezza: Math.abs(lat), piano: 90 - Math.abs(lat) }; }

  function mediaAngoli(lista) {
    var s = 0, c = 0;
    lista.forEach(function (g) { s += Math.sin(g * RAD); c += Math.cos(g * RAD); });
    return giro(Math.atan2(s, c) / RAD);
  }
  // Massima distanza dalla media: se bussola e giroscopio non raccontano lo stesso giro, cresce.
  function dispersione(lista) {
    if (!lista.length) return 0;
    var m = mediaAngoli(lista);
    return Math.max.apply(null, lista.map(function (g) { return Math.abs(scarto(g - m)); }));
  }
  // ovest = lettera dell'ovest: O in italiano, francese e spagnolo, W in inglese e tedesco (dove O e' l'est).
  // "45,07" / "45.07" / "45 4 12 S"; null se non valido.
  function leggiCoordinata(testo, massimo, ovest) {
    var t = String(testo).trim().toUpperCase().replace(/,/g, '.').replace(/[\u2212\u2013]/g, '-');
    var m = t.match(/^([+-]?)(\d+(?:\.\d+)?)(?:[°\s]+(\d+(?:\.\d+)?))?(?:['’′\s]+(\d+(?:\.\d+)?))?[°'’′"”″\s]*([NSEOW]?)$/);
    if (!m) return null;
    var mi = m[3] ? +m[3] : 0, se = m[4] ? +m[4] : 0, lat = massimo === 90, meno = ovest === 'W' ? 'SW' : 'SOW';
    if (mi >= 60 || se >= 60) return null;
    if (m[5] && (lat ? 'NS' : 'EOW').indexOf(m[5]) < 0) return null;
    if (m[1] && m[5]) return null;
    var v = +m[2] + mi / 60 + se / 3600;
    if (v > massimo) return null;
    return (m[1] === '-' || (m[5] && meno.indexOf(m[5]) >= 0)) ? -v : v;
  }

  return {
    giro: giro, scarto: scarto, annoDecimale: annoDecimale, campo: campo, verticale: verticale, normale: normale,
    direzione: direzione, assi: assi, inclinazionePiano: inclinazionePiano, inclinazioneLato: inclinazioneLato,
    taratura: taratura, correggi: correggi, polo: polo, mediaAngoli: mediaAngoli, dispersione: dispersione,
    leggiCoordinata: leggiCoordinata
  };
})();
