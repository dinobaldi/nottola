// Pagina sempre disponibile senza rete. A ogni modifica dei file cambia VERSIONE.
var VERSIONE = 'livella-3';
var FILE = ['./', 'index.html', 'stile.css', 'wmm2025.js', 'calcoli.js', 'lingue.js', 'app.js', 'manifest-it.webmanifest', 'manifest-en.webmanifest', 'manifest-fr.webmanifest', 'manifest-de.webmanifest', 'manifest-es.webmanifest', 'icona.svg', 'icona-180.png', 'icona-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSIONE).then(function (c) {
    return c.addAll(FILE.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (n) { return n.indexOf('livella-') === 0 && n !== VERSIONE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSIONE).then(function (c) { return c.match(e.request, { ignoreSearch: true }); }).then(function (r) { return r || fetch(e.request); }));
});
