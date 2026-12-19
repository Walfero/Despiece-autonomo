// Arranque: estado → pantalla → service worker.
import { iniciar } from './ui/router.js?v=97';
import { avisoInicial, st } from './ui/store.js?v=97';
import { iniciarTema } from './ui/apariencia.js?v=97';
import { toast } from './ui/dom.js?v=97';

// Vuelta del correo de entrada a la comunidad: la sesión llega en el hash; se guarda y se va a la comunidad
if (/(^|[#&])(access_token|error)=/.test(location.hash)) {
  const { recogerSesionDelHash } = await import('./comunidad.js?v=97');
  if (recogerSesionDelHash(location.hash)) {
    const error = location.hash.includes('error=');
    let destino = error ? '#/comunidad' : '#/comunidad?entrado=1';
    try {
      const edad = Date.now() - Number(localStorage.getItem('despiece:volver-diseno'));
      localStorage.removeItem('despiece:volver-diseno');
      if (!error && edad >= 0 && edad < 30 * 60 * 1000 && st.plantilla === 'diseno' && st.proyectos.diseno.dis.length)
        destino = '#/subir?desde=diseno';
    } catch { /* sin almacenamiento */ }
    history.replaceState(null, '', location.pathname + location.search + destino);
  }
}
iniciarTema(st.ui.tema);
iniciar();
if (avisoInicial) toast(avisoInicial, { ms: 7000 });

// El service worker guarda todo para el modo sin conexión: se registra con la página ya cargada y en reposo,
// para que esa descarga no le quite ancho de banda a lo que se está viendo.
const seguro = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
function enReposo() {
  // La hoja de impresión no hace falta hasta que se imprime: se pide cuando la página ya está en reposo
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = 'css/impresion.css?v=97'; l.media = 'print';
  document.head.appendChild(l);
  if ('serviceWorker' in navigator && seguro) navigator.serviceWorker.register('sw.js?v=97').catch(() => {});
}
const registrar = () => setTimeout(enReposo, 1500);
if (document.readyState === 'complete') registrar(); else window.addEventListener('load', registrar, { once: true });
