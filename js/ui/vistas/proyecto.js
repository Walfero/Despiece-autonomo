import { faltantes } from '../../plan.js?v=95';
// Marco del proyecto: cabecera con progreso, pie con "Siguiente" y las cinco etapas.
import { html, euros0 } from '../dom.js?v=95';
import { icono, boton, progresoHitos, etiqueta } from '../componentes.js?v=95';
import { st, plan, cambiar, rutaProyecto } from '../store.js?v=95';
import { ir } from '../nav.js?v=95';
import { terminar } from '../globales.js?v=95';
import { ETAPAS, HITOS, construirRuta } from '../../rutas.js?v=95';
import { idActual, marcarHito, progresoDe } from '../../acciones.js?v=95';
import { PLANTILLAS } from '../../model.js?v=95';

/** Cada etapa se descarga al entrar en ella. */
const ETAPA_VISTAS = {
  elegir: () => import('./elegir.js?v=95'), piezas: () => import('./piezas.js?v=95'), compra: () => import('./compra.js?v=95'),
  cortes: () => import('./cortes.js?v=95'), montar: () => import('./montar.js?v=95'),
};
const SIGUIENTE = { elegir: 'Piezas', piezas: 'Comprar', compra: 'Cortar', cortes: 'Montar', montar: '' };
const rutaTaller = id => construirRuta({ vista: 'taller', id });

/** Hito actual de cada pantalla (Elegir y Ajustar comparten pantalla: aquí se ajusta). */
const hitoDe = etapa => (etapa === 'elegir' ? 'ajustar' : HITOS.find(h => h.etapa === etapa).id);

function cabecera(ctx) {
  const { etapa } = ctx.ruta, id = idActual(st);
  const pr = progresoDe(st, id);
  const actual = hitoDe(etapa);
  const n = HITOS.findIndex(h => h.id === actual) + 1;
  const hrefs = Object.fromEntries(ETAPAS.map(e => [e, rutaProyecto(id, e)]));
  const hechos = HITOS.filter(h => pr.hitos[h.id]).length;
  const p = st.proyectos[st.plantilla];
  const tipo = PLANTILLAS[st.plantilla].nombre;
  // La segunda línea solo aporta algo si no repite el nombre
  const sub = [tipo.trim().toLowerCase() === String(p.nombre).trim().toLowerCase() ? '' : tipo, st.abierto ? 'guardado' : ''].filter(Boolean).join(' · ');
  return html`<div class="c-cabecera__fila">
      <a class="c-cabecera__atras" href="#/" aria-label="Volver al inicio">${icono('atras')}</a>
      <button type="button" class="c-cabecera__nombre" data-accion="renombrar-proyecto" data-foco="nombre-proyecto">
        <span class="c-cabecera__titulo">${p.nombre}</span>${sub ? html`<small>${sub}</small>` : ''}<span class="sr-only">. Cambiar nombre</span></button>
      <button type="button" class="c-cabecera__menu" data-accion="menu-proyecto" aria-haspopup="dialog" aria-label="Más opciones del proyecto" data-foco="menu-proyecto">${icono('menu')}</button>
    </div>
    <nav class="c-progreso" aria-label="Progreso del proyecto">
      <button type="button" class="c-progreso__resumen" data-accion="ver-etapas" aria-expanded="false" aria-controls="lista-etapas" data-foco="ver-etapas">
        <span class="c-progreso__texto">Paso ${n} de ${HITOS.length} · <b>${HITOS[n - 1].nombre}</b></span>
        <span class="c-barra" aria-hidden="true"><span style="width:${Math.round(100 * Math.max(hechos, n - 1) / HITOS.length)}%"></span></span>
        <span class="c-progreso__abrir" aria-hidden="true">${icono('adelante')}</span></button>
      <div id="lista-etapas" class="c-progreso__panel" hidden>${progresoHitos({ hitos: pr.hitos, actual, hrefs })}</div>
    </nav>`;
}

function pieTotal() {
  const pl = plan();
  if (faltantes(pl).length) return html`<span>Subtotal <b>≈ ${euros0(pl.total)}</b> · Lista incompleta</span>`;
  return html`<span>Total <b>${pl.aprox >= 0.5 ? '≈ ' : ''}${euros0(pl.total)}</b> · ${pl.tienda.nombre}</span>${pl.aprox >= 0.5 ? etiqueta('aprox', 'Aproximado') : ''}`;
}
function pie(ctx) {
  const { etapa } = ctx.ruta, id = idActual(st);
  const i = ETAPAS.indexOf(etapa);
  const ant = ETAPAS[i - 1];
  const sig = SIGUIENTE[etapa];
  return html`<div class="c-pie-accion__total" data-zona="pie-total">${pieTotal()}</div>
    <div class="c-pie-accion__botones">
      ${ant ? boton({ texto: 'Anterior', tipo: 'secundario', href: rutaProyecto(id, ant), icono: 'atras' }) : ''}
      ${sig ? boton({ texto: `Siguiente: ${sig}`, tipo: 'primario', accion: 'siguiente', icono: 'adelante', foco: 'siguiente' })
        : boton({ texto: 'Empezar a montar', tipo: 'primario', href: rutaTaller(id), icono: 'taller', foco: 'empezar-taller' })}
    </div>`;
}

const marco = {
  'ver-etapas': el => {
    const panel = document.getElementById('lista-etapas');
    const abierto = el.getAttribute('aria-expanded') === 'true';
    el.setAttribute('aria-expanded', String(!abierto)); panel.hidden = abierto;
  },
  siguiente: (el, ev, ctx) => {
    const { etapa } = ctx.ruta, i = ETAPAS.indexOf(etapa);
    cambiar(s => { marcarHito(s, hitoDe(etapa)); }, { zonas: ['cabecera'] });
    if (i < ETAPAS.length - 1) { ir(rutaProyecto(idActual(st), ETAPAS[i + 1])); return; }
    terminar();
  },
};

const cache = {};
/** La pantalla de una etapa, ya con cabecera, pie y acciones del marco. */
export async function vistaEtapa(etapa) {
  if (cache[etapa]) return cache[etapa];
  const v = (await ETAPA_VISTAS[etapa]()).default;
  if (cache[etapa]) return cache[etapa];
  return (cache[etapa] = {
    titulo: () => `${v.titulo()} · ${st.proyectos[st.plantilla].nombre}`,
    cabecera, pie, pieTotal,
    pintar: ctx => html`<div class="p-proyecto p-proyecto--2col p-${etapa}">${v.pintar(ctx)}</div>`,
    zonas: v.zonas || {},
    acciones: { ...marco, ...v.acciones },
    montar: v.montar, desmontar: v.desmontar,
  });
}
