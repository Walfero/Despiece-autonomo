// Funciona sin conexión (en la tienda a veces no hay cobertura).
const CACHE = 'despiece-v99';
const ARCHIVOS = ['./', 'index.html',
  'js/huella.js', 'js/miniaturas.js', 'js/ui/miniatura.js',
  'js/ui/visor.js', 'js/ui/escena.js', 'vendor/three-180.js',
  'css/tokens.css', 'css/base.css', 'css/componentes.css', 'css/pantallas.css', 'css/modos.css', 'css/impresion.css',
  'js/tema.js', 'js/arranque.js', 'js/app.js', 'js/medir.js',
  'js/model.js', 'js/plan.js', 'js/pack.js', 'js/precios.js', 'js/dibujo.js', 'js/catalogo.js', 'js/extras.js',
  'js/estado.js', 'js/filtros.js', 'js/enlace.js', 'js/rutas.js', 'js/calculo.js', 'js/acciones.js', 'js/tienda.js', 'js/taller.js', 'js/montaje.js', 'js/comunidad.js',
  'js/ui/dom.js', 'js/ui/almacen.js', 'js/ui/store.js', 'js/ui/nav.js', 'js/ui/router.js', 'js/ui/globales.js',
  'js/ui/componentes.js', 'js/ui/imprimir.js', 'js/ui/wake.js', 'js/ui/apariencia.js', 'js/ui/instalar.js',
  'js/ui/vistas/comun.js', 'js/ui/vistas/comun-proyecto.js', 'js/ui/vistas/inicio.js', 'js/ui/vistas/catalogo.js', 'js/ui/vistas/proyectos.js',
  'js/ui/vistas/proyecto.js', 'js/ui/vistas/elegir.js', 'js/ui/vistas/piezas.js', 'js/ui/vistas/compra.js',
  'js/ui/vistas/cortes.js', 'js/ui/vistas/montar.js', 'js/ui/vistas/modo-comun.js', 'js/ui/vistas/tienda.js', 'js/ui/vistas/taller.js', 'js/ui/vistas/comunidad.js', 'js/ui/vistas/subir.js', 'js/ui/vistas/legal.js', 'js/ui/compartir-imagen.js', 'js/ui/ensenalo.js', 'js/ui/enviar.js', 'js/gustos.js', 'js/retos.js', 'js/papelera.js', 'js/insignias.js', 'js/diseno.js', 'js/ejemplos.js', 'js/ui/galeria.js', 'js/ui/vistas/disenar.js',
  'icono.svg', 'icono-180.png', 'icono-192.png', 'icono-512.png', 'manifest.webmanifest'];
// Las copias se guardan SIN el ?v=N: así hay una sola por archivo y la más reciente siempre gana (sin copias viejas que se cuelen sin conexión).
const clave = url => { const u = new URL(url, self.location.href); u.search = ''; u.hash = ''; return u.href; };
self.addEventListener('install', e => {
  // cache: 'reload' salta la caché HTTP (GitHub Pages guarda 10 min): se precachea lo que hay en el servidor ahora mismo
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ARCHIVOS.map(async u => {
    const r = await fetch(new Request(u, { cache: 'reload' }));
    if (!r.ok) throw new Error(`${u}: ${r.status}`);
    await c.put(clave(r.url || u), r);
  }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Red primero (para recibir mejoras), caché si no hay conexión.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    // Solo guardamos respuestas buenas: un 404 o la página de un wifi de tienda no deben pisar la copia buena
    if (r.ok && r.type === 'basic' && r.status === 200) {
      const copia = r.clone();
      caches.open(CACHE).then(c => c.put(clave(e.request.url), copia)).catch(() => {});
    }
    return r;
  }).catch(() => caches.match(clave(e.request.url))));
});
