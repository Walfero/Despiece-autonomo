// Funciona sin conexión (en la tienda a veces no hay cobertura).
const CACHE = 'despiece-v12';
const ARCHIVOS = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/model.js', 'js/plan.js', 'js/pack.js',
  'js/precios.js', 'js/dibujo.js', 'js/catalogo.js', 'js/extras.js', 'icono.svg', 'icono-180.png', 'icono-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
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
      caches.open(CACHE).then(c => c.put(e.request, copia)).catch(() => {});
    }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
