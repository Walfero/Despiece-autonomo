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
})();
