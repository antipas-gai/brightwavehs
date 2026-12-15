// Minimal service worker: makes the page installable and shows a friendly page when offline.
// School data is never cached here; it always comes live from the school system.
var CACHE = 'bw-app-202612141419';
var SHELL = ['./', 'index.html', 'offline.html', 'crest.png', 'icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
// Opening the app: show the saved page at once (the whole app screen; data always comes live from the
// school system) and refresh the saved copy in the background. Offline with no copy: offline page.
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  var shell = e.request.mode === 'navigate' || /\/crest\.png$/.test(url.pathname);
  if (!shell) return;
  var key = e.request.mode === 'navigate' ? 'index.html' : e.request;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (saved) {
      var fresh = fetch(e.request).then(function (res) {
        // Pages with a one-time sign-in link are never saved; the saved copy is the plain page.
        if (res.ok && !url.search) c.put(key, res.clone());
        return res;
      });
      if (saved && !url.search) { fresh.catch(function () {}); return saved; }
      return fresh.catch(function () { return saved || caches.match('offline.html'); });
    });
  }));
});
