// Acciones que valen en cualquier pantalla: elegir idea, menú del proyecto, guardar, compartir, imprimir.
import { html, crudo, toast, poner, $ } from './dom.js?v=15';
import { icono, boton } from './componentes.js?v=15';
import { st, cambiar, plan, mem, rutaProyecto } from './store.js?v=15';
import { ir, abrirHoja, cerrarHoja, rutaActual } from './nav.js?v=15';
import { elegirCatalogo, guardarProyecto, marcarHito, paramsDe, plantillaDe } from '../acciones.js?v=15';
import { enlaceCompartir } from '../enlace.js?v=15';
import { ponerTema } from '../acciones.js?v=15';
import { aplicarTema } from './apariencia.js?v=15';

const etapaActual = () => rutaActual().etapa || 'elegir';
const enlace = () => enlaceCompartir(st, location.origin + location.pathname);

export function terminar() {
  const id = cambiar(s => { marcarHito(s, 'montar'); return guardarProyecto(s, plan().total); }, { proyecto: true, notificar: false });
  toast('Proyecto guardado en Mis proyectos');
  ir('#/');
  return id;
}

function guardar() {
  const id = cambiar(s => guardarProyecto(s, plan().total), { proyecto: true, notificar: false });
  toast('Proyecto guardado');
  ir(rutaProyecto(id, etapaActual()), { reemplazar: true });
}

async function compartir() {
  const url = enlace(), nombre = paramsDe(st).nombre;
  const datos = { title: `Despiece: ${nombre}`, text: `Mi proyecto de carpintería: ${nombre.toLowerCase()}`, url };
  if (navigator.share) { try { await navigator.share(datos); } catch { /* cancelado */ } return; }
  try { await navigator.clipboard.writeText(url); toast('Enlace copiado'); }
  catch {
    abrirHoja({ titulo: 'Copia este enlace', cuerpo: html`<p class="c-nota">Cualquiera que lo abra verá este mismo proyecto.</p>
      <label class="sr-only" for="enlace-copia">Enlace del proyecto</label><input id="enlace-copia" class="c-input" readonly value="${url}" autofocus>` });
    setTimeout(() => $('#enlace-copia')?.select(), 50);
  }
}

const OPCIONES_TEMA = [['auto', 'Automático', 'Sigue al móvil: claro de día y oscuro de noche'], ['claro', 'Claro', 'Fondo de papel, el más legible a la luz del día'], ['oscuro', 'Oscuro', 'Menos deslumbrante en un taller con poca luz']];
const cuerpoTema = () => html`<div class="c-opciones-tema" role="group" aria-label="Apariencia">${OPCIONES_TEMA.map(([id, t, ayuda]) => html`
  <button type="button" class="c-opcion-tema" aria-pressed="${String(st.ui.tema === id)}" data-accion="tema" data-id="${id}" data-foco="tema-${id}">
    <span class="c-opcion-tema__texto"><b>${t}</b><small>${ayuda}</small></span></button>`)}</div>`;

const item = (accion, ic, texto, extra = '') => html`<li><button type="button" class="c-hoja__item" data-accion="${accion}">${icono(ic)}<span>${texto}</span>${extra}</button></li>`;

export default {
  'elegir-idea': el => {
    mem.resaltar = null;
    const ok = cambiar(s => { const r = elegirCatalogo(s, el.dataset.id); if (r) marcarHito(s, 'elegir', 'ses'); return r; });
    if (ok) ir(rutaProyecto('ses', 'elegir'));
  },
  'menu-proyecto': () => abrirHoja({ titulo: 'Este proyecto', cuerpo: html`<ul class="c-hoja__lista">
    ${item('guardar', 'guardar', st.abierto ? 'Guardar cambios' : 'Guardar proyecto')}
    ${item('compartir', 'compartir', 'Compartir enlace')}
    ${item('pdf', 'imprimir', 'Descargar PDF del proyecto')}
    ${item('etiquetas', 'imprimir', 'Imprimir etiquetas de las piezas')}
    ${item('duplicar-actual', 'duplicar', 'Duplicar proyecto')}
    ${item('abrir-tema-menu', 'luna', 'Apariencia: claro u oscuro')}
    ${item('nuevo', 'nuevo', 'Empezar otro proyecto')}
    ${item('ver-proyectos', 'carpeta', 'Mis proyectos')}</ul>` }),
  'renombrar-proyecto': () => abrirHoja({ titulo: 'Nombre del proyecto', cuerpo: html`<form data-envio="renombrar-guardar" class="c-form-hoja">
    <label class="c-campo__label" for="nombre-proyecto-inp">Nombre</label>
    <input id="nombre-proyecto-inp" name="nombre" class="c-input" maxlength="60" value="${paramsDe(st).nombre}" autocomplete="off" autofocus>
    <div class="c-botones">${crudo('<button type="submit" class="c-boton c-boton--primario"><span>Guardar nombre</span></button>')}</div></form>` }),
  'renombrar-guardar': (form, ev) => {
    const nombre = String(form.elements.nombre.value).trim().slice(0, 60) || plantillaDe(st).defecto.nombre;
    cambiar(s => { paramsDe(s).nombre = nombre; }, { zonas: ['cabecera'], proyecto: true });
    cerrarHoja();
  },
  'abrir-tema': () => abrirHoja({ titulo: 'Apariencia', cuerpo: cuerpoTema() }),
  'abrir-tema-menu': () => cerrarHoja(() => abrirHoja({ titulo: 'Apariencia', cuerpo: cuerpoTema() })),
  tema: el => {
    cambiar(s => ponerTema(s, el.dataset.id), { zonas: [] });
    aplicarTema(st.ui.tema);
    poner($('#hoja-cuerpo'), cuerpoTema());
    $(`#hoja-cuerpo [data-foco="tema-${st.ui.tema}"]`)?.focus();
  },
  'cerrar-hoja': () => cerrarHoja(),
  guardar: () => cerrarHoja(guardar),
  compartir: () => cerrarHoja(compartir),
  // El módulo de impresión solo se descarga cuando se pide
  pdf: () => cerrarHoja(async () => (await import('./imprimir.js?v=15')).imprimirProyecto()),
  etiquetas: () => cerrarHoja(async () => (await import('./imprimir.js?v=15')).imprimirEtiquetas()),
  'duplicar-actual': () => cerrarHoja(() => {
    const id = cambiar(s => guardarProyecto(s, plan().total, { nuevo: true, nombre: `${paramsDe(s).nombre} (copia)` }), { proyecto: true, notificar: false });
    toast('Proyecto duplicado: ahora trabajas en la copia');
    ir(rutaProyecto(id, etapaActual()), { reemplazar: true });
  }),
  nuevo: () => cerrarHoja(() => ir('#/catalogo')),
  'ver-proyectos': () => cerrarHoja(() => ir('#/proyectos')),
  terminar,
};
