// Piezas que comparten el modo tienda y el modo taller: cabecera, aviso sin conexión, pantalla encendida y filas con casilla grande.
import { html, crudo, esc } from '../dom.js?v=59';
import { icono } from '../componentes.js?v=59';
import { st, cambiar, mem, rutaProyecto } from '../store.js?v=59';
import { idActual } from '../../acciones.js?v=59';
import * as wake from '../wake.js?v=59';

/** Cabecera de un modo: volver a la etapa del proyecto, nombre y botón de apariencia. */
export const cabeceraModo = (titulo, etapa) => html`<div class="c-cabecera__fila">
  <a class="c-cabecera__atras" href="${rutaProyecto(idActual(st), etapa)}" aria-label="Volver al proyecto">${icono('atras')}</a>
  <span class="c-cabecera__nombre c-cabecera__nombre--fijo"><span class="c-cabecera__titulo">${titulo}</span><small>${st.proyectos[st.plantilla].nombre}</small></span>
  <button type="button" class="c-cabecera__menu" data-accion="abrir-tema" aria-haspopup="dialog" aria-label="Apariencia: claro u oscuro" data-foco="abrir-tema">${icono('luna')}</button></div>`;

// ---------- Sin conexión ----------
const conectado = () => (typeof navigator === 'undefined' || navigator.onLine !== false);
export const avisoConexion = () => (conectado() ? '' : html`<p class="c-conexion">${icono('sinred')}<span><b>Sin conexión:</b> todo lo que ves está guardado en tu móvil y sigue funcionando.</span></p>`);
const alRed = () => cambiar(() => {}, { zonas: ['conexion'] });
export function vigilarConexion() { window.addEventListener('online', alRed); window.addEventListener('offline', alRed); }
export function dejarDeVigilarConexion() { window.removeEventListener('online', alRed); window.removeEventListener('offline', alRed); }

// ---------- Pantalla encendida ----------
const TEXTO_WAKE = {
  activa: 'La pantalla no se apagará mientras uses la app.',
  apagada: 'La pantalla se apagará con el tiempo normal de tu móvil.',
  'no-soportada': 'Este navegador no puede mantener la pantalla encendida. Si se te apaga, alarga el tiempo de bloqueo en los ajustes del móvil.',
  fallo: 'No hemos podido mantener la pantalla encendida (a veces pasa con poca batería). Toca el interruptor para intentarlo otra vez.',
};
export function bloqueWake() {
  const e = wake.estado();
  return html`<div class="c-campo c-campo--interruptor c-wake">
    <label class="c-interruptor" for="interruptor-wake"><span class="c-interruptor__texto">Mantener la pantalla encendida</span>
      <input id="interruptor-wake" type="checkbox" role="switch" class="c-interruptor__input" data-cambio="wake" ${e === 'activa' ? 'checked' : ''} ${e === 'no-soportada' ? 'disabled' : ''} aria-describedby="wake-estado"></label>
    <small class="c-campo__ayuda" id="wake-estado" role="status">${TEXTO_WAKE[e]}</small></div>`;
}
const alWake = () => cambiar(() => {}, { zonas: ['wake'] });
/** Al entrar en un modo: pide la pantalla encendida, salvo que el usuario la haya apagado. */
export function iniciarWake() {
  wake.alCambiar(alWake);
  if (!mem.wakeApagado) wake.pedir();
}
export function terminarWake() { wake.soltarTras(); }
export const accionWake = el => {
  if (el.checked) { mem.wakeApagado = false; wake.pedir(); } else { mem.wakeApagado = true; wake.soltar(); }
};

// ---------- Filas con casilla grande ----------
/** Una fila de lista que se marca entera al tocarla. `datos` = atributos data-… de la casilla. */
export function filaCheck({ marcado, cambio, datos = {}, prefijo = '', cuerpo, clase = '' }) {
  const d = Object.entries(datos).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  const casilla = crudo(`<input type="checkbox" class="c-check c-check--grande" data-cambio="${esc(cambio)}"${d}${marcado ? ' checked' : ''}>`);
  return html`<li class="c-modo-fila${marcado ? ' c-modo-fila--hecha' : ''} ${clase}"><label class="c-modo-fila__etq">${casilla}${prefijo ? html`<span class="sr-only">${prefijo} </span>` : ''}<span class="c-modo-fila__cuerpo">${cuerpo}</span></label></li>`;
}
