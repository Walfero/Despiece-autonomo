// Pone el tema antes del primer pintado (script clásico, sin módulos).
// El tema oscuro llega en la siguiente versión: de momento 'oscuro' y 'auto' se guardan pero se pinta en claro.
(function () {
  var tema = 'claro';
  try {
    var s = JSON.parse(localStorage.getItem('despiece:v1') || '{}');
    if (s && s.ui && s.ui.tema === 'claro') tema = 'claro';
  } catch (e) { /* sin acceso al almacén: tema claro */ }
  document.documentElement.setAttribute('data-tema', tema);
})();
