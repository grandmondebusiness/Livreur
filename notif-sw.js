// Partie « notifications » des trois applis, chargée par le sw.js de chacune : affiche la notification
// même quand l'appli est fermée, et compte celles qui n'ont pas encore été vues (chiffre rouge).
(function() {
  var MEMOIRE = 'gmnotif-compte', ADRESSE = new URL('compte-notifications', self.registration.scope).href, TOUCHEE = new URL('notification-touchee', self.registration.scope).href, suite = Promise.resolve();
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
    var options = { body: d.c || 'Touchez pour voir.', icon: 'icone-192.png', data: { vers: d.v || '' }, lang: 'fr' };
    // photo du modèle : affichée par Android, ignorée par l'iPhone
    if (/^[\w-]{20,80}$/.test(d.i || '')) options.image = 'https://drive.google.com/thumbnail?id=' + d.i + '&sz=w800';
    var montrer = self.registration.showNotification(d.t || 'Grand Monde Business', options);
    e.waitUntil(Promise.all([montrer, chiffre]));
  });
  self.addEventListener('notificationclick', function(e) {
    e.notification.close();
    // Gardée un instant : l'appli la retrouve même si le téléphone l'ouvre sans lui transmettre l'adresse demandée
    var n = e.notification, d = { gmNotif: 'ouvrir', vers: n.data && n.data.vers || '', titre: n.title, texte: n.body, quand: Date.now() };
    var gardee = caches.open(MEMOIRE).then(function(c) { return c.put(TOUCHEE, new Response(JSON.stringify(d))); }).catch(function() {});
    e.waitUntil(Promise.all([fenetres(), gardee]).then(function(r) {
      var c = r[0][0];
      if (!c) return self.clients.openWindow('./' + (d.vers ? '?ouvrir=' + encodeURIComponent(d.vers) : ''));
      c.postMessage(d);
      return c.focus();
    }));
  });
  self.addEventListener('message', function(e) {
    if (!e.data || e.data.gmNotif !== 'vu') return;
    // le chiffre repart de zéro ; les notifications non touchées restent, comme celles des autres applis
    e.waitUntil(compter(function() { return 0; }));
  });
})();
