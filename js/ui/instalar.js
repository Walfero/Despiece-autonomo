// «Instálala en el móvil»: un icono en la pantalla de inicio es el mejor motivo para volver.
// Android/Chrome avisa con beforeinstallprompt; en iPhone hay que hacerlo a mano desde Compartir.
const CLAVE = 'despiece:instalar-no';
let evento = null;
let alCambiar = () => {};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); evento = e; alCambiar(); });
  window.addEventListener('appinstalled', () => { evento = null; alCambiar(); });
}

/** Para repintar cuando el navegador dice que se puede instalar (llega después de pintar). */
export const alPoderInstalar = fn => { alCambiar = fn; };
export const instalada = () => (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
export const esIOS = (ua = navigator.userAgent) => /iPhone|iPad|iPod/.test(ua);
export function descartada() { try { return localStorage.getItem(CLAVE) === '1'; } catch { return false; } }
export function descartar() { try { localStorage.setItem(CLAVE, '1'); } catch { /* sin almacén */ } }
/** Se ofrece si no está instalada, no se dijo «Ahora no» y el navegador lo permite (o es un iPhone). */
export const sePuedeOfrecer = () => !instalada() && !descartada() && (!!evento || esIOS());

/** Abre el aviso del navegador. Devuelve 'aceptada' | 'rechazada' | 'ios' (hay que explicarlo). */
export async function instalar() {
  if (!evento) return 'ios';
  const e = evento; evento = null;
  e.prompt();
  const r = await e.userChoice.catch(() => ({ outcome: 'dismissed' }));
  if (r.outcome !== 'accepted') descartar();
  return r.outcome === 'accepted' ? 'aceptada' : 'rechazada';
}
