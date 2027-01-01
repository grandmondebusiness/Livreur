// N'ouvre que la vraie appli Grand Monde Business. Un faux lien (autre identifiant après le #) pourrait
// afficher un faux écran de mot de passe dans cette page. L'identifiant n'est pas écrit ici, seulement son empreinte.
function appliConnue(id) {
  var a = 0xdeadbeef, b = 0x41c6ce57; id = String(id || '');
  for (var i = 0; i < id.length; i++) { var c = id.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return 4294967296 * (2097151 & b) + (a >>> 0) === 5875417408763394;
}
