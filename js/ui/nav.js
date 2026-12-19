// Navegación: ir a una ruta y hojas (diálogos) que ocupan una entrada del historial para que Atrás las cierre.
import { construirRuta } from '../rutas.js?v=98';
import { poner, html } from './dom.js?v=98';

let actual = { vista: 'inicio' };
export const rutaActual = () => actual;
export const fijarRutaActual = r => { actual = r; };
export const EVENTO_RUTA = 'despiece:ruta';
const hash = r => (typeof r === 'string' ? r : construirRuta(r));

export function ir(ruta, { reemplazar = false } = {}) {
  if (hojaAbierta) { cerrarHoja(() => ir(ruta, { reemplazar })); return; }
  const h = hash(ruta);
  if (reemplazar) { history.replaceState(null, '', h); window.dispatchEvent(new Event(EVENTO_RUTA)); }
  else if (location.hash === h) window.dispatchEvent(new Event(EVENTO_RUTA));
  else location.hash = h;
}

// ---------- Hojas ----------
let hojaAbierta = false, pendiente = null, alCerrarHoja = null;
const dlg = () => document.getElementById('hoja');

export function abrirHoja({ titulo, cuerpo, alCerrar = null, ancha = false }) {
  const d = dlg();
  if (!d) return;
  // Si ya hay una hoja abierta se cambia su contenido: sigue habiendo una sola entrada de historial (Atrás la cierra de una vez)
  const yaAbierta = hojaAbierta;
  const anterior = yaAbierta ? alCerrarHoja : null;
  poner(document.getElementById('hoja-tit'), html`${titulo}`);
  poner(document.getElementById('hoja-cuerpo'), cuerpo);
  d.classList.toggle('c-hoja--ancha', ancha);
  alCerrarHoja = alCerrar;
  if (!yaAbierta) {
    history.pushState({ hoja: 1 }, '', location.href);
    hojaAbierta = true;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  }
  if (yaAbierta) (d.querySelector('#hoja-cuerpo [autofocus]') || d.querySelector('#hoja-cuerpo button, #hoja-cuerpo a, #hoja-cuerpo input'))?.focus();
  anterior?.();
}
function cerrarDialogo() {
  const d = dlg();
  hojaAbierta = false;
  if (d?.open) d.close();
  const f = alCerrarHoja; alCerrarHoja = null; f?.();
}
/** Cierra la hoja (vuelve atrás en el historial) y, cuando ya está cerrada, ejecuta `luego`. */
export function cerrarHoja(luego) {
  if (!hojaAbierta) { luego?.(); return; }
  pendiente = luego || null;
  history.back();
}
/** Cierra la hoja ahora mismo, sin tocar el historial (para cuando la ruta cambia por otro camino). */
export function cerrarHojaYa() {
  if (!hojaAbierta) return;
  pendiente = null;
  cerrarDialogo();
  // La entrada de historial de la hoja queda atrás; al volver a ella no hay nada que cerrar
}

export function iniciarNav() {
  if (history.state && history.state.hoja) history.replaceState(null, '', location.href);
  window.addEventListener('popstate', () => {
    if (!hojaAbierta) return;
    cerrarDialogo();
    const p = pendiente; pendiente = null;
    p?.();
  });
  const d = dlg();
  d?.addEventListener('cancel', ev => { ev.preventDefault(); cerrarHoja(); });
  d?.addEventListener('click', ev => { if (ev.target === d) cerrarHoja(); }); // clic en el fondo
}
