// Le lien personnel du livreur. Cette page est publique : elle ne contient ni l'adresse de
// l'appli ni aucun nom. Ils sont dans le lien envoyé au livreur, après le #, et cette partie
// d'une adresse n'est jamais envoyée au serveur de GitHub.
//   ancien lien : https://script.google.com/macros/s/IDENTIFIANT/exec?livreur=Nom
//   nouveau lien : https://…github.io/livreur/#app=IDENTIFIANT&livreur=Nom
function lireLien(texte) {
  texte = String(texte || '');
  var app = texte.match(/\/macros\/(?:u\/\d+\/)?s\/([\w-]{20,})\/exec/) || texte.match(/#app=([\w-]{20,})/);
  var nom = texte.match(/[?&]livreur=([^&#\s]+)/);
  if (!app || !nom) return null;
  try { nom = decodeURIComponent(nom[1].replace(/\+/g, ' ')).trim(); } catch (e) { return null; }
  return nom ? { app: app[1], nom: nom } : null;
}
// encodeURIComponent laisse passer ( ) ' ! * : WhatsApp pourrait couper le lien dessus
function encoderNom(nom) {
  return encodeURIComponent(nom).replace(/[!'()*]/g, function(c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); });
}
function lienInstallable(page, l) { return page + '#app=' + l.app + '&livreur=' + encoderNom(l.nom); }
function adresseAppli(l) { return 'https://script.google.com/macros/s/' + l.app + '/exec?livreur=' + encoderNom(l.nom); }
