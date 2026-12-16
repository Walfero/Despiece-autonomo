// Deja en la página solo el título real de la pantalla que pide la URL (js/tema.js ya marcó cuál en <html data-ruta>).
// Se carga diferido: el CSS ya oculta los demás, esto solo evita que haya varios <h1> en el documento.
(function () {
  var ruta = document.documentElement.getAttribute('data-ruta');
  var todos = document.querySelectorAll('[data-estatico]');
  for (var i = 0; i < todos.length; i++) if (todos[i].getAttribute('data-e') !== ruta) todos[i].remove();
})();
