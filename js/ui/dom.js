// Ayudas de DOM: plantillas que escapan todo lo dinámico, avisos y foco.
// Es el único módulo (junto con el router) que escribe HTML en la página.
import { euros } from '../plan.js?v=93';

export const medidaCm = mm => String(Math.round(mm) / 10).replace('.', ',');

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
/** Un campo se editó en el DOM sin regenerar el HTML de su zona. */
export function invalidarZona(el) { ultimo.delete(el); }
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
    // Los elementos personalizados administran sus propios hijos.
    if (v.localName !== 'mini-mueble') retocar(v, n);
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

// ---------- Avisos ----------
// Cola de avisos para lectores de pantalla: uno detrás de otro (si no, el segundo pisa al primero) y la región se vacía al terminar.
const cola = [];
let tAnuncio = null;
function siguienteAnuncio() {
  const el = $('#anuncio');
  if (!el || !cola.length) { tAnuncio = null; if (el) el.textContent = ''; return; }
  el.textContent = '';
  const txt = cola.shift();
  tAnuncio = setTimeout(() => {
    el.textContent = txt;
    tAnuncio = setTimeout(siguienteAnuncio, Math.min(4000, 1200 + txt.length * 40));
  }, 60);
}
/** Anuncia un texto. Si llegan varios a la vez, `primero` pasa por delante (p. ej. el título de la pantalla nueva antes que un aviso). */
export function anunciar(txt, { primero = false } = {}) {
  if (!txt || !$('#anuncio')) return;
  if (primero) cola.unshift(txt); else if (cola[cola.length - 1] !== txt) cola.push(txt);
  if (cola.length > 4) cola.length = 4;
  if (tAnuncio === null) tAnuncio = setTimeout(siguienteAnuncio, 250); // un momento para juntar los avisos de una misma acción
}

// El aviso (toast) está siempre en el árbol de accesibilidad (solo se oculta con opacidad): el texto se escribe con él ya presente
// y además se anuncia por la cola. Los avisos con acción duran al menos 10 s, se paran con el ratón o el foco y Esc los cierra.
let tToast, alAccionToast = null, escuchandoToast = false;
const armarToast = ms => { clearTimeout(tToast); tToast = setTimeout(ocultarToast, ms); };
export function toast(txt, { accion = '', alAccion = null, ms, enfocar = false } = {}) {
  const el = $('#toast');
  if (!el) return;
  alAccionToast = alAccion;
  poner(el, html`<span>${txt}</span>${accion ? html`<button type="button" class="c-boton c-boton--texto" data-toast="1">${accion}</button>` : ''}`);
  el.classList.add('c-toast--ver');
  if (!escuchandoToast) {
    escuchandoToast = true;
    const parar = () => clearTimeout(tToast), seguir = () => { if (el.classList.contains('c-toast--ver')) armarToast(4000); };
    el.addEventListener('mouseenter', parar); el.addEventListener('mouseleave', () => { if (!el.contains(document.activeElement)) seguir(); });
    el.addEventListener('focusin', parar); el.addEventListener('focusout', ev => { if (!el.contains(ev.relatedTarget)) seguir(); });
  }
  anunciar(accion ? `${txt}. Hay un botón ${accion}.` : txt);
  armarToast(Math.max(ms || 0, accion ? 10000 : 3500));
  if (enfocar && accion) el.querySelector('button')?.focus({ preventScroll: true });
}
export function ocultarToast() {
  const el = $('#toast');
  if (!el) return;
  clearTimeout(tToast);
  const teniaFoco = el.contains(document.activeElement);
  el.classList.remove('c-toast--ver'); alAccionToast = null;
  poner(el, '');
  if (teniaFoco) enfocarTitulo();
}
document.addEventListener('click', ev => {
  if (ev.target.closest?.('#toast [data-toast]')) { const f = alAccionToast; ocultarToast(); f?.(); }
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && $('#toast')?.classList.contains('c-toast--ver') && !document.querySelector('dialog[open]')) ocultarToast();
});

export function enfocarTitulo() {
  const h = $('main h1');
  if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
}
/** Foco por data-foco (o id) para recuperarlo tras repintar una zona. */
export const claveFoco = el => el?.dataset?.foco || el?.id || '';
export function enfocarClave(raiz, clave) {
  if (!clave) return false;
  const el = raiz.querySelector(`[data-foco="${CSS.escape(clave)}"]`) || raiz.querySelector(`#${CSS.escape(clave)}`);
  el?.focus({ preventScroll: true });
  return !!el;
}
