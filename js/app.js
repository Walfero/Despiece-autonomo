// Arranque: estado → pantalla → service worker.
import { iniciar } from './ui/router.js?v=15';
import { avisoInicial, st } from './ui/store.js?v=15';
import { iniciarTema } from './ui/apariencia.js?v=15';
import { toast } from './ui/dom.js?v=15';

iniciarTema(st.ui.tema);
iniciar();
if (avisoInicial) toast(avisoInicial, { ms: 7000 });

// El service worker guarda todo para el modo sin conexión: se registra con la página ya cargada y en reposo,
// para que esa descarga no le quite ancho de banda a lo que se está viendo.
const seguro = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
function enReposo() {
  // La hoja de impresión no hace falta hasta que se imprime: se pide cuando la página ya está en reposo
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = 'css/impresion.css?v=15'; l.media = 'print';
  document.head.appendChild(l);
  if ('serviceWorker' in navigator && seguro) navigator.serviceWorker.register('sw.js?v=15').catch(() => {});
}
const registrar = () => setTimeout(enReposo, 1500);
if (document.readyState === 'complete') registrar(); else window.addEventListener('load', registrar, { once: true });
