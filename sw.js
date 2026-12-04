/* Maîtriser Claude : copie locale du cours pour l'utiliser hors connexion. Version 77e626fd93 */
'use strict';
var CACHE = 'maitriser-claude-77e626fd93';
var CORE = ["./", "manifest.webmanifest", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/favicon-32.png"];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE)
    .then(function (cache) { return cache.addAll(CORE.map(function (u) { return new Request(u, { cache: 'reload' }); })); })
    .then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('maitriser-claude-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* Show the saved copy at once, refresh it in the background: the course opens instantly,
   works without a connection, and an update arrives at the next launch. */
self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var scope = new URL(self.registration.scope).pathname;
  var isPage = req.mode === 'navigate' && (url.pathname === scope || url.pathname === scope + 'index.html');
  var key = isPage ? './' : req;
  var saving = null;
  var fresh = fetch(req).then(function (res) {
    if (res && res.ok && res.type === 'basic' && !res.redirected) {
      var copy = res.clone();
      saving = caches.open(CACHE).then(function (cache) { return cache.put(key, copy); });
    }
    return res;
  });
  event.waitUntil(fresh.then(function () { return saving; }).catch(function () {}));
  event.respondWith(caches.open(CACHE)
    .then(function (cache) { return cache.match(key, { ignoreSearch: true }); })
    .then(function (hit) {
      if (hit) return hit;
      return fresh.catch(function () { return isPage ? caches.match('./') : Response.error(); });
    }));
});
