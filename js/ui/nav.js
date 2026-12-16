// Navegación: ir a una ruta y hojas (diálogos) que ocupan una entrada del historial para que Atrás las cierre.
import { construirRuta } from '../rutas.js?v=13';
import { poner, html } from './dom.js?v=13';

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
  if (hojaAbierta) cerrarDialogo();
  poner(document.getElementById('hoja-tit'), html`${titulo}`);
  poner(document.getElementById('hoja-cuerpo'), cuerpo);
  d.classList.toggle('c-hoja--ancha', ancha);
  alCerrarHoja = alCerrar;
  history.pushState({ hoja: 1 }, '', location.href);
  hojaAbierta = true;
  if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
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
export const hayHoja = () => hojaAbierta;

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
