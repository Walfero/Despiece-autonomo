// Piezas de interfaz reutilizables (c-...). Todas devuelven html``.
import { html, crudo, esc } from './dom.js?v=68';
import { TEXTO_DIFICULTAD } from '../catalogo.js?v=68';
import { HITOS } from '../rutas.js?v=68';

const ICONOS = {
  atras: '<path d="M15 5l-7 7 7 7"/>',
  campana: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/>',
  marcador: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  deshacer: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
  adelante: '<path d="M9 5l7 7-7 7"/>',
  abajo: '<path d="M6 9l6 6 6-6"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  cubo: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  menu: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  buscar: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  peso: '<path d="M6 9h12l2 11H4z"/><circle cx="12" cy="5.5" r="2"/>',
  herramienta: '<path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>',
  compartir: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>',
  imprimir: '<path d="M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z"/>',
  guardar: '<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>',
  copiar: '<rect x="8" y="8" width="11" height="12" rx="1.5"/><path d="M5 16V5a1 1 0 0 1 1-1h9"/>',
  aviso: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.01"/>',
  casa: '<path d="M4 11l8-7 8 7M6 10v10h12V10"/>',
  carpeta: '<path d="M3 7a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
  lapiz: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  carro: '<path d="M3 5h2l2 11h11l2-8H7M9 20h.01M17 20h.01"/>',
  corte: '<path d="M3 4h18v16H3zM12 4v16M3 12h9"/>',
  lista: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  aprox: '<path d="M4 9.5c3-4 5 4 8 0s5 4 8 0M4 16c3-4 5 4 8 0s5 4 8 0"/>',
  estrella: '<path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5L12 16.3 7 19l1.1-5.5L4 9.7 9.6 9z"/>',
  duplicar: '<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/>',
  alerta: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  bloquear: '<circle cx="12" cy="12" r="8"/><path d="M6.4 6.4l11.2 11.2"/>',
  papelera: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  nuevo: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M12 11v6M9 14h6"/>',
  taller: '<path d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-6h4v6"/>',
  luna: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  sinred: '<path d="M4 4l16 16M8.5 8.5A8 8 0 0 0 4 10.5M20 10.5a12 12 0 0 0-9-3.5M8 14a6 6 0 0 1 3-1.7M12 18h.01"/>',
  mueble: '<path d="M4 8h16v4H4zM6 12v8M18 12v8M4 8V5h16v3"/>',
  candado: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  corazon: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  bento: '<rect x="4" y="4" width="7" height="9" rx="1"/><rect x="13" y="4" width="7" height="5" rx="1"/><rect x="13" y="11" width="7" height="9" rx="1"/><rect x="4" y="15" width="7" height="5" rx="1"/>',
  explorar: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  persona: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  camara: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  gente: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 5.5a3 3 0 0 1 0 5.5M18 14a6 6 0 0 1 3 6"/>',
};
export const icono = (n, clase = '') => crudo(`<svg class="c-icono ${esc(clase)}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONOS[n] || ''}</svg>`);

/** Botón o enlace con estilo. tipo: primario | secundario | texto | peligro */
export function boton({ texto, tipo = 'secundario', accion = '', datos = {}, href = '', icono: ic = '', bloque = false, extra = '', deshabilitado = false, foco = '' }) {
  const clases = `c-boton c-boton--${tipo}${bloque ? ' c-boton--bloque' : ''}`;
  const d = Object.entries(datos).map(([k, v]) => ` data-${k.replace(/[A-Z]/g, m => '-' + m.toLowerCase())}="${esc(v)}"`).join('');
  const contenido = html`${ic ? icono(ic) : ''}<span>${texto}</span>`;
  const f = foco ? ` data-foco="${esc(foco)}"` : '';
  if (href) return crudo(`<a class="${clases}" href="${esc(href)}"${d}${f} ${extra}>${contenido}</a>`);
  return crudo(`<button type="button" class="${clases}"${accion ? ` data-accion="${esc(accion)}"` : ''}${d}${f}${deshabilitado ? ' aria-disabled="true"' : ''} ${extra}>${contenido}</button>`);
}

/** Grupo de chips con aria-pressed. items: [{id, texto, pulsado, sub?, muestra?}] */
export function chips({ etiqueta, items, accion, clase = '' }) {
  return html`<div class="c-chips ${clase}" role="group" aria-label="${etiqueta}">${items.map(i => html`
    <button type="button" class="c-chip" aria-pressed="${i.pulsado ? 'true' : 'false'}" data-accion="${accion}" data-id="${i.id}" data-foco="${accion}-${i.id}" ${i.desactivado ? 'disabled' : ''}>
      ${i.muestra ? crudo(`<span class="c-chip__muestra" data-mat="${esc(i.muestra)}" aria-hidden="true"></span>`) : ''}
      <span class="c-chip__texto">${i.texto}${i.n != null ? html` <span class="c-chip__n">(${i.n})</span>` : ''}${i.sub ? html`<small>${i.sub}</small>` : ''}</span>
    </button>`)}</div>`;
}

/** Medida con − / + y número. valor ya en la unidad que se muestra (cm o mm). */
export function stepper({ k, label, valor, min, max, paso, unidad, ayuda = '', oculto = false, si = '' }) {
  const id = `p-${k}`;
  return html`<div class="c-campo" data-k="${k}" data-si="${si}" ${oculto ? 'hidden' : ''}>
    <label class="c-campo__label" for="${id}">${label}</label>
    <div class="c-stepper" role="group" aria-label="${label}">
      <button type="button" class="c-stepper__boton" data-accion="paso" data-k="${k}" data-dir="-1" aria-label="Reducir ${label}">${icono('menos')}</button>
      <input id="${id}" class="c-stepper__input" name="${k}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${paso}" value="${valor}" data-cambio="param" data-entrada="param" data-k="${k}" aria-describedby="${id}-u${ayuda ? ` ${id}-h` : ''}">
      <span class="c-stepper__unidad" id="${id}-u">${unidad}</span>
      <button type="button" class="c-stepper__boton" data-accion="paso" data-k="${k}" data-dir="1" aria-label="Aumentar ${label}">${icono('mas')}</button>
    </div>
    ${ayuda ? html`<small class="c-campo__ayuda" id="${id}-h">${ayuda}</small>` : ''}
  </div>`;
}

export function interruptor({ k, label, valor, ayuda = '', oculto = false, si = '' }) {
  const id = `p-${k}`;
  return html`<div class="c-campo c-campo--interruptor" data-k="${k}" data-si="${si}" ${oculto ? 'hidden' : ''}>
    <label class="c-interruptor" for="${id}"><span class="c-interruptor__texto">${label}</span>
      <input id="${id}" type="checkbox" role="switch" class="c-interruptor__input" name="${k}" ${valor ? 'checked' : ''} data-cambio="param-bool" data-k="${k}" ${ayuda ? crudo(`aria-describedby="${id}-h"`) : ''}>
      <span class="c-interruptor__pista" aria-hidden="true"></span></label>
    ${ayuda ? html`<small class="c-campo__ayuda" id="${id}-h">${ayuda}</small>` : ''}
  </div>`;
}

/** Etiqueta con icono y texto (nunca solo color). tipo: web | aprox | tuyo | barata | info */
const ETI = { web: ['check', 'Precio web'], aprox: ['aprox', 'Aproximado'], tuyo: ['lapiz', 'Tuyo'], barata: ['estrella', 'Más barata'] };
export function etiqueta(tipo, texto) {
  const [ic, t] = ETI[tipo] || ['', ''];
  return html`<span class="c-etiqueta c-etiqueta--${tipo}">${ic ? icono(ic) : ''}<span>${texto || t}</span></span>`;
}
export function etiquetaPrecio(estado) { return etiqueta(estado === 'web' ? 'web' : estado === 'tuyo' ? 'tuyo' : 'aprox'); }

export function etiquetaDif(n) {
  if (!n) return '';
  const barras = [1, 2, 3].map(i => `<path d="M${6 + (i - 1) * 6} 19v-${2 + i * 3}"${i <= n ? ' class="on"' : ''}/>`).join('');
  return crudo(`<span class="c-etiqueta c-etiqueta--dif"><svg class="c-icono" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${barras}</svg><span>${esc(TEXTO_DIFICULTAD[n])}</span></span>`);
}

export function vacio({ titulo, texto = '', accion = '' }) {
  return html`<div class="c-vacio">
    <svg class="c-vacio__dibujo" viewBox="0 0 120 80" aria-hidden="true" focusable="false"><path d="M10 64h100M22 64V30h76v34M22 30l12-14h52l12 14M40 64V44h40v20"/></svg>
    <p class="c-vacio__titulo">${titulo}</p>${texto ? html`<p class="c-vacio__texto">${texto}</p>` : ''}${accion}</div>`;
}

/** Progreso: barra + lista de hitos. actual = id del hito actual. */
export function progresoHitos({ hitos, actual, hrefs }) {
  return html`<ol class="c-progreso__lista">${HITOS.map((h, i) => {
    const estado = h.id === actual ? 'actual' : hitos[h.id] ? 'hecho' : 'pendiente';
    return html`<li class="c-progreso__hito c-progreso__hito--${estado}">
      <a href="${hrefs[h.etapa]}" data-hito="${h.id}" ${h.id === actual ? crudo('aria-current="step"') : ''}><span class="c-progreso__num" aria-hidden="true">${estado === 'hecho' ? icono('check') : i + 1}</span>
      <span class="c-progreso__nombre">${h.nombre}</span><span class="sr-only">${estado === 'hecho' ? ', hecho' : estado === 'actual' ? ', paso actual' : ''}</span></a></li>`;
  })}</ol>`;
}


/** Barra de pestañas de las pantallas principales (Explorar, Plantillas, Subir, Mis proyectos, Perfil). */
const TABS = [['explorar', '#/', 'bento', 'Explorar'], ['plantillas', '#/catalogo', 'mueble', 'Plantillas'], ['subir', '#/subir', 'mas', 'Publicar'],
  ['proyectos', '#/proyectos', 'carpeta', 'Proyectos'], ['perfil', '#/perfil/yo', 'persona', 'Perfil']];
export const barraTabs = activa => html`<nav class="c-tabs" aria-label="Secciones">${TABS.map(([id, href, ic, t]) =>
  html`<a class="c-tabs__item${id === 'subir' ? ' c-tabs__item--subir' : ''}" href="${href}" ${id === activa ? crudo('aria-current="page"') : ''}>${icono(ic)}<span>${t}</span></a>`)}</nav>`;

/** Avatar: inicial del nombre sobre un color estable sacado del propio nombre. */
export function avatar(nombre, clase = '') {
  const n = String(nombre || '?');
  let h = 0; for (const c of n) h = (h * 31 + c.codePointAt(0)) % 360;
  // Color plano de la paleta de categorías (no degradados): cada nombre cae siempre en el mismo
  const ini = n.trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase() || '?';
  return html`<span class="c-avatar c-avatar--t${h % 5} ${clase}" style="--tono:${h}" aria-hidden="true">${/c-avatar--s/.test(clase) ? ini[0] : ini}</span>`;
}
