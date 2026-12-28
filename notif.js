// Notifications des trois applis : accord du téléphone, adresse d'envoi et chiffre rouge de l'icône.
// Cette page ne connaît ni message ni client. L'appli affichée dans le cadre lui parle avec postMessage,
// et c'est elle qui enregistre l'adresse d'envoi. Rien de secret ici : la clé reçue est la clé publique.
// nom : 'boutique', 'livreur' ou 'gestion' (les trois applis partagent la mémoire du même site).
function notifications(nom) {
  var iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  var installee = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  var MEMOIRE = 'gmNotif:' + nom, SEMAINE = 7 * 86400000, cadre = null, cle = '', qui = '', touchee = null, derniere = 0;
  function lire() { try { return JSON.parse(localStorage.getItem(MEMOIRE)) || {}; } catch (e) { return {}; } }
  function noter(x) { var m = lire(); Object.keys(x).forEach(function(k) { m[k] = x[k]; }); try { localStorage.setItem(MEMOIRE, JSON.stringify(m)); } catch (e) {} }
  function dire(x) { x.gmNotif = x.gmNotif || 'etat'; if (cadre) try { cadre.source.postMessage(x, cadre.origin); } catch (e) {} }
  var capable = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  function octets(t) { var b = atob(t.replace(/-/g, '+').replace(/_/g, '/')), l = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) l[i] = b.charCodeAt(i); return l; }
  function memeCle(a) {
    var k = a.options && a.options.applicationServerKey; if (!k) return true;
    k = new Uint8Array(k); var c = octets(cle); return k.length === c.length && c.every(function(x, i) { return x === k[i]; });
  }
  function abonner() {
    return navigator.serviceWorker.ready.then(function(s) {
      var creer = function() { return s.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets(cle) }); };
      return s.pushManager.getSubscription().then(function(a) { return !a ? creer() : memeCle(a) ? a : a.unsubscribe().then(creer); });
    });
  }
  // possible : on peut demander ; active ; coupee : par la personne ; refusee : dans le téléphone ; impossible (à réinstaller ou téléphone trop ancien)
  function etat() {
    var m = lire();
    if (!capable) return dire({ etat: 'impossible', iphone: iphone, installee: installee });
    if (Notification.permission === 'denied') return dire({ etat: 'refusee', iphone: iphone });
    if (m.coupee) return dire({ etat: 'coupee' });
    if (Notification.permission !== 'granted') return dire({ etat: 'possible', attendre: Date.now() - (m.plusTard || 0) < SEMAINE });
    return actif();
  }
  function actif() {
    return abonner().then(function(a) {
      var m = lire(), aEnvoyer = m.adresse !== a.endpoint || m.qui !== qui || !(Date.now() - (m.le || 0) < SEMAINE);
      dire({ etat: 'active', abonnement: aEnvoyer ? a.toJSON() : null });
    }).catch(function(e) { dire({ etat: 'erreur', detail: String(e && e.name || e) }); });
  }
  function demander() {
    if (!capable) return etat();
    noter({ coupee: false });
    if (Notification.permission !== 'default') return Notification.permission === 'granted' ? actif() : etat();
    // iPhone et Android n'acceptent la question qu'après un toucher ; si le toucher fait dans le cadre
    // ne suffit pas, la page montre son propre bouton
    var debut = Date.now(), suite = function(r) {
      if (r === 'granted') { fermer(); actif(); } else if (r === 'default' && Date.now() - debut < 400 && !feuille) ouvrir(); else { fermer(); etat(); }
    };
    try { Notification.requestPermission().then(suite, function() { if (feuille) { fermer(); etat(); } else ouvrir(); }); } catch (e) { if (!feuille) ouvrir(); }
  }
  var feuille = null;
  function fermer() { if (feuille) feuille.remove(); feuille = null; }
  function ouvrir() {
    feuille = document.createElement('div');
    feuille.setAttribute('role', 'dialog'); feuille.setAttribute('aria-label', 'Autoriser les notifications');
    feuille.style.cssText = 'position:fixed;inset:0;z-index:9;display:flex;align-items:flex-end;background:rgba(2,16,46,.6)';
    var b = document.createElement('div'); b.style.cssText = 'width:100%;max-width:520px;margin:0 auto;background:#fff;color:#0A0A0F;border-radius:22px 22px 0 0;padding:22px 18px calc(env(safe-area-inset-bottom) + 20px)';
    var p = document.createElement('p'); p.textContent = 'Votre téléphone va demander la permission. Touchez Autoriser.'; p.style.cssText = 'font-size:17px;margin-bottom:16px';
    if (nom !== 'boutique') p.textContent = 'Ton téléphone va demander la permission. Touche Autoriser.';
    var fait = function(texte, plein, action) {
      var x = document.createElement('button'); x.textContent = texte; x.onclick = action;
      x.style.cssText = 'display:block;width:100%;min-height:50px;margin-top:8px;border-radius:25px;font:600 16px/1.2 inherit;font-family:inherit;border:1.5px solid #021A4A;' + (plein ? 'background:#021A4A;color:#fff' : 'background:#fff;color:#021A4A');
      b.appendChild(x); return x;
    };
    b.appendChild(p); var oui = fait('Continuer', true, demander); fait('Plus tard', false, function() { fermer(); noter({ plusTard: Date.now() }); etat(); });
    feuille.appendChild(b); document.body.appendChild(feuille); oui.focus();
  }
  function couper() {
    noter({ coupee: true, adresse: '' });
    if (!capable) return etat();
    navigator.serviceWorker.ready.then(function(s) { return s.pushManager.getSubscription(); }).then(function(a) {
      dire({ etat: 'coupee', adresse: a ? a.endpoint : '' });
      return a && a.unsubscribe();
    }).catch(etat);
  }

  window.addEventListener('message', function(e) {
    var d = e.data, dedans = false;
    try { dedans = e.source !== window && e.source.top === window; } catch (x) {}
    if (!dedans || !d || !d.gmNotif || !/^https:\/\/([\w-]+\.)*(googleusercontent|script\.google)\.com$/.test(e.origin)) return;
    if (d.gmNotif === 'demander-etat' && /^[\w-]{87}$/.test(d.cle)) { cadre = { source: e.source, origin: e.origin }; cle = d.cle; qui = String(d.qui || ''); etat(); envoyerVers(); return; }
    if (!cadre || e.source !== cadre.source) return;
    if (d.gmNotif === 'activer') demander();
    if (d.gmNotif === 'couper') couper();
    if (d.gmNotif === 'plus-tard') noter({ plusTard: Date.now() });
    if (d.gmNotif === 'enregistre') noter({ adresse: String(d.adresse || ''), qui: qui, le: Date.now() });
  });

  // Notification touchée : l'appli ouvre le bon écran, tout de suite ou après le code
  function envoyerVers() { if (touchee && cadre) { dire({ gmNotif: 'ouvrir', vers: String(touchee.vers || ''), titre: touchee.titre || '', texte: touchee.texte || '' }); touchee = null; } }
  function recevoir(d) { if (d.quand && d.quand <= derniere) return; derniere = d.quand || derniere; touchee = d; envoyerVers(); }
  // la notification touchée est aussi gardée par le téléphone (voir notif-sw.js) : lue une seule fois
  function chercher() {
    if (!('caches' in window)) return;
    var adresse = new URL('notification-touchee', new URL('./', location.href)).href;
    caches.open('gmnotif-compte').then(function(c) {
      return c.match(adresse).then(function(r) { return r && r.json().then(function(d) { return c.delete(adresse).then(function() { if (Date.now() - d.quand < 120000) recevoir(d); }); }); });
    }).catch(function() {});
  }
  var q = location.search.match(/[?&]ouvrir=([^&]*)/);
  if (q) { try { touchee = { vers: decodeURIComponent(q[1]) }; } catch (e) {} history.replaceState(null, '', location.pathname + location.hash); }
  // L'appli est ouverte : le chiffre rouge disparaît, les notifications non touchées restent
  function vu() {
    if (document.hidden || !('serviceWorker' in navigator)) return;
    chercher();
    try { if (navigator.clearAppBadge) navigator.clearAppBadge().catch(function() {}); } catch (e) {}
    navigator.serviceWorker.ready.then(function(s) { if (s.active) s.active.postMessage({ gmNotif: 'vu' }); }).catch(function() {});
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function(e) {
    if (e.data && e.data.gmNotif === 'ouvrir') { recevoir(e.data); chercher(); }
  });
  document.addEventListener('visibilitychange', vu); vu();
}
