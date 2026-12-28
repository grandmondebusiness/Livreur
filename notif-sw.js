// Partie « notifications » des trois applis, chargée par le sw.js de chacune : affiche la notification
// même quand l'appli est fermée, et compte celles qui n'ont pas encore été vues (chiffre rouge).
(function() {
  var MEMOIRE = 'gmnotif-compte', ADRESSE = new URL('compte-notifications', self.registration.scope).href, suite = Promise.resolve();
  function compter(action) { // une à la fois : deux notifications reçues ensemble comptent pour deux
    return suite = suite.then(function() { return caches.open(MEMOIRE); }).then(function(c) {
      return c.match(ADRESSE).then(function(r) { return r ? r.text() : '0'; }).then(function(t) {
        var n = action(parseInt(t, 10) || 0);
        return c.put(ADRESSE, new Response(String(n))).then(function() { return n; });
      });
    }).catch(function() { return 1; });
  }
  // les trois applis sont sur le même site : seulement les fenêtres de cette appli-ci
  function fenetres() {
    return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(l) {
      return l.filter(function(x) { return new URL(x.url).pathname.replace(/index\.html$/, '') === new URL(self.registration.scope).pathname; });
    });
  }
  self.addEventListener('push', function(e) {
    var d = {}; try { d = e.data.json(); } catch (x) {}
    // appli déjà ouverte devant la personne : la notification s'affiche, mais le chiffre rouge ne monte pas
    var chiffre = fenetres().then(function(l) {
      if (l.some(function(c) { return c.visibilityState === 'visible'; })) return;
      return compter(function(n) { return n + 1; }).then(function(n) { return self.navigator.setAppBadge && self.navigator.setAppBadge(n); });
    }).catch(function() {});
    var montrer = self.registration.showNotification(d.t || 'Grand Monde Business', { body: d.c || 'Touchez pour voir.', icon: 'icone-192.png', data: { vers: d.v || '' }, lang: 'fr' });
    e.waitUntil(Promise.all([montrer, chiffre]));
  });
  self.addEventListener('notificationclick', function(e) {
    e.notification.close();
    var vers = e.notification.data && e.notification.data.vers || '';
    e.waitUntil(fenetres().then(function(l) {
      var c = l[0];
      if (!c) return self.clients.openWindow('./' + (vers ? '?ouvrir=' + encodeURIComponent(vers) : ''));
      c.postMessage({ gmNotif: 'ouvrir', vers: vers });
      return c.focus();
    }));
  });
  self.addEventListener('message', function(e) {
    if (!e.data || e.data.gmNotif !== 'vu') return;
    e.waitUntil(Promise.all([compter(function() { return 0; }), self.registration.getNotifications().then(function(l) { l.forEach(function(n) { n.close(); }); }).catch(function() {})]));
  });
})();
