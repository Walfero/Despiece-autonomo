// Ayudas de DOM: plantillas que escapan todo lo dinámico, avisos y foco.
// Es el único módulo (junto con el router) que escribe HTML en la página.
import { euros } from '../plan.js?v=13';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s).replace(/[&<>"']/g, ch => ESC[ch]);
export const $ = (s, raiz = document) => raiz.querySelector(s);
export const $$ = (s, raiz = document) => [...raiz.querySelectorAll(s)];

class Crudo { constructor(s) { this.s = String(s); } toString() { return this.s; } }
/** HTML que ya es de fiar (salida de dibujo.js, iconos constantes, otras plantillas html``). */
export const crudo = s => new Crudo(s);
const texto = v => {
  if (v === null || v === undefined || v === false || v === true) return '';
  if (v instanceof Crudo) return v.s;
  if (Array.isArray(v)) return v.map(texto).join('');
  return esc(v);
};
/** Plantilla etiquetada: cada ${valor} se escapa, salvo otro html``, crudo() o listas de ellos. */
export function html(trozos, ...valores) {
  let out = trozos[0];
  for (let i = 0; i < valores.length; i++) out += texto(valores[i]) + trozos[i + 1];
  return new Crudo(out);
}
/** Pone contenido (html``) en un elemento. */
const ultimo = new WeakMap();
export function poner(el, contenido) { const t = texto(contenido); el.innerHTML = t; ultimo.set(el, t); }
/** Como poner(), pero no toca el DOM si el contenido es el mismo (así no se pierde un toque a mitad). */
export function ponerSiCambia(el, contenido) {
  const t = texto(contenido);
  if (ultimo.get(el) === t) return false;
  el.innerHTML = t; ultimo.set(el, t); return true;
}
/**
 * Como ponerSiCambia(), pero actualiza el DOM existente en lugar de sustituirlo: los botones siguen siendo los mismos.
 * Así un repintado a mitad de un toque (p. ej. al salir de un campo para tocar un chip) no se come el toque.
 */
export function ponerRetocando(el, contenido) {
  const t = texto(contenido);
  if (ultimo.get(el) === t) return false;
  const plantilla = document.createElement('template');
  plantilla.innerHTML = t;
  retocar(el, plantilla.content);
  ultimo.set(el, t);
  return true;
}
function retocar(destino, origen) {
  const a = [...destino.childNodes], b = [...origen.childNodes];
  for (let i = 0; i < b.length; i++) {
    const n = b[i], v = a[i];
    if (!v) { destino.appendChild(n); continue; }
    if (v.nodeType !== n.nodeType || v.nodeName !== n.nodeName) { destino.replaceChild(n, v); continue; }
    if (n.nodeType === 3 || n.nodeType === 8) { if (v.nodeValue !== n.nodeValue) v.nodeValue = n.nodeValue; continue; }
    for (const at of [...v.attributes]) if (!n.hasAttribute(at.name)) v.removeAttribute(at.name);
    for (const at of n.attributes) if (v.getAttribute(at.name) !== at.value) v.setAttribute(at.name, at.value);
    if (v.nodeName === 'svg' || n.nodeName === 'svg') { if (v.innerHTML !== n.innerHTML) v.innerHTML = n.innerHTML; continue; }
    retocar(v, n);
  }
  for (let i = a.length - 1; i >= b.length; i--) destino.removeChild(a[i]);
}
// ---------- Toques a medias ----------
// Al tocar un botón estando en un campo, el campo pierde el foco (y lanza su "change") ANTES de que llegue el clic.
// Si ese cambio repinta la pantalla, el botón se mueve o se sustituye y el toque se pierde. Aquí se espera al clic.
let punteroAbajo = false, tPuntero;
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', () => { punteroAbajo = true; clearTimeout(tPuntero); tPuntero = setTimeout(() => { punteroAbajo = false; }, 600); }, true);
  document.addEventListener('click', () => { punteroAbajo = false; clearTimeout(tPuntero); }, true);
  document.addEventListener('pointercancel', () => { punteroAbajo = false; }, true);
}
/** Ejecuta `f` ya, o justo después del clic si hay un toque en marcha (con un tope por si el clic no llega). */
export function trasElToque(f) {
  if (!punteroAbajo) { f(); return; }
  let hecho = false;
  const una = () => { if (hecho) return; hecho = true; document.removeEventListener('click', alClic); clearTimeout(t); f(); };
  const alClic = () => setTimeout(una, 0);
  const t = setTimeout(una, 700);
  document.addEventListener('click', alClic, { once: true });
}

/** Avisa de que alguien cambió el DOM de este elemento a mano: la próxima vez se repinta sí o sí. */
export const invalidar = el => { if (el) ultimo.set(el, null); };

export const euros0 = n => euros(n).replace(/,\d\d\s/, ' ');
export const fechaCorta = ms => new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
export const mm = n => `${Math.round(n)}`;
export const coma = (n, d = 2) => n.toFixed(d).replace('.', ',');

// ---------- Avisos ----------
let tAnuncio;
export function anunciar(txt) {
  const el = $('#anuncio');
  if (!el) return;
  el.textContent = '';
  clearTimeout(tAnuncio);
  tAnuncio = setTimeout(() => { el.textContent = txt; }, 60);
}

let tToast, alAccionToast = null;
export function toast(txt, { accion = '', alAccion = null, ms } = {}) {
  const el = $('#toast');
  if (!el) return;
  clearTimeout(tToast);
  alAccionToast = alAccion;
  el.hidden = true;
  poner(el, html`<span>${txt}</span>${accion ? html`<button type="button" class="c-boton c-boton--texto" data-toast="1">${accion}</button>` : ''}`);
  requestAnimationFrame(() => { el.hidden = false; el.classList.add('c-toast--ver'); });
  tToast = setTimeout(ocultarToast, ms || (accion ? 6000 : 3500));
}
export function ocultarToast() {
  const el = $('#toast');
  if (!el) return;
  el.classList.remove('c-toast--ver'); el.hidden = true; alAccionToast = null;
}
document.addEventListener('click', ev => {
  if (ev.target.closest?.('#toast [data-toast]')) { const f = alAccionToast; ocultarToast(); f?.(); }
});

export function enfocarTitulo() {
  const h = $('main h1');
  if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
}
/** Foco por data-foco (o id) para recuperarlo tras repintar una zona. */
export const claveFoco = el => el?.dataset?.foco || el?.id || '';
export function enfocarClave(raiz, clave) {
  if (!clave) return;
  const el = raiz.querySelector(`[data-foco="${CSS.escape(clave)}"]`) || raiz.querySelector(`#${CSS.escape(clave)}`);
  el?.focus({ preventScroll: true });
}
