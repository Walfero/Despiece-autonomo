// Pone el tema antes del primer pintado (script clásico, sin módulos).
// 'auto' sigue al sistema; 'claro' y 'oscuro' mandan sobre él. En <html> queda data-tema="claro|oscuro" ya resuelto.
(function () {
  var pref = 'auto';
  try {
    var s = JSON.parse(localStorage.getItem('despiece:v1') || '{}');
    if (s && s.ui && (s.ui.tema === 'claro' || s.ui.tema === 'oscuro')) pref = s.ui.tema;
  } catch (e) { /* sin acceso al almacén: tema automático */ }
  var oscuro = pref === 'oscuro' || (pref === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  var raiz = document.documentElement;
  raiz.setAttribute('data-tema', oscuro ? 'oscuro' : 'claro');
  raiz.setAttribute('data-tema-pref', pref);
  raiz.setAttribute('data-js', '1'); // con JavaScript: el CSS enseña el "Preparando…" de arranque (sin él no tendría sentido)
})();

// Ruta inicial (script clásico, antes del primer pintado): deja en <html data-ruta> la pantalla que se va a abrir, para que el
// título real de esa pantalla (ya escrito en index.html) se vea con el primer pintado, y pide ya los módulos de esa pantalla
// para que no lleguen en cascada tras la primera.
(function () {
  var h = location.hash, ruta = '', m, s = null;
  try { s = JSON.parse(localStorage.getItem('despiece:v1') || 'null'); } catch (e) { s = null; }
  var uno = function (r) { return /^#\/p\/([A-Za-z0-9_-]{1,40})(\/(elegir|piezas|compra|cortes|montar))?(\?|$)/.exec(r); };
  if (h === '' || h === '#' || h === '#/') {
    var nuevo = true;
    if (s && typeof s === 'object') {
      // Con datos de una versión anterior (sin "version") no se arriesga: se tratan como de alguien que ya usa la app
      nuevo = s.version != null && !(s.guardados && s.guardados.length) && !(s.progreso && s.progreso.ses) && !s.abierto && !(s.comprado && Object.keys(s.comprado).length);
    }
    ruta = nuevo ? 'inicio-nuevo' : 'inicio';
  } else if ((m = uno(h))) {
    // Un proyecto que no existe lleva al inicio con un aviso: no se enseña un título que luego cambia
    var existe = m[1] === 'ses' || (s && s.guardados && s.guardados.some(function (g) { return g && g.id === m[1]; }));
    if (existe) ruta = m[3] || 'elegir';
  }
  if (ruta) { /* ya resuelta */ }
  else if (/^#\/catalogo\/?$/.test(h)) ruta = 'catalogo';
  else if (/^#\/proyectos\/?$/.test(h)) ruta = 'proyectos';
  else if (/^#[^\/]/.test(h) && /(^|&)(t|l)=/.test(h.slice(1))) ruta = 'elegir';
  if (!ruta) return;
  document.documentElement.setAttribute('data-ruta', ruta);
  var V = 'js/ui/vistas/', P = [V + 'proyecto.js?v=82', 'js/ui/globales.js?v=82'], T = 'js/tienda.js?v=82', C = V + 'comun-proyecto.js?v=82';
  var pedir = {
    elegir: P.concat([V + 'elegir.js?v=82', C, T]), piezas: P.concat([V + 'piezas.js?v=82', C, T]),
    compra: P.concat([V + 'compra.js?v=82', T, 'js/ui/imprimir.js?v=82', C]), cortes: P.concat([V + 'cortes.js?v=82', T, C, 'js/ui/imprimir.js?v=82']),
    montar: P.concat([V + 'montar.js?v=82', 'js/taller.js?v=82', 'js/montaje.js?v=82', C, T]), catalogo: [V + 'catalogo.js?v=82'], proyectos: [V + 'proyectos.js?v=82']
  }[ruta] || [];
  for (var i = 0; i < pedir.length; i++) {
    var l = document.createElement('link');
    l.rel = 'modulepreload'; l.href = pedir[i];
    document.head.appendChild(l);
  }
})();
