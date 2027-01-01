// Garde une copie de la page d'accueil pour qu'elle s'ouvre même sans Internet.
// Les modèles, eux, viennent toujours en direct de la boutique : rien n'est gardé ici.
var CACHE = 'gm-boutique-13';
importScripts('../notif-sw.js');
var FICHIERS = ['./', '../notif.js', '../appli.js', 'manifest.json', 'icone-180.png', 'icone-192.png', 'icone-512.png'];

self.addEventListener('install', function(e) {
  e.waitUntil(caches.open(CACHE).then(function(c) { return c.addAll(FICHIERS); }).then(function() { return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e) {
  e.waitUntil(caches.keys().then(function(noms) {
    return Promise.all(noms.filter(function(n) { return n.indexOf('gm-boutique-') === 0 && n !== CACHE; }).map(function(n) { return caches.delete(n); }));
  }).then(function() { return self.clients.claim(); }));
});
// Internet d'abord (toujours la dernière version), la copie seulement si la connexion manque
self.addEventListener('fetch', function(e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (/\/videos\//.test(e.request.url)) return; // les vidéos ne passent pas par la copie : trop lourdes
  e.respondWith(fetch(e.request).then(function(r) {
    if (r.ok && !new URL(e.request.url).search) { var copie = r.clone(); e.waitUntil(caches.open(CACHE).then(function(c) { return c.put(e.request, copie); })); }
    return r;
  }).catch(function() {
    return caches.match(e.request, { ignoreSearch: true }).then(function(r) { return r || Response.error(); });
  }));
});
