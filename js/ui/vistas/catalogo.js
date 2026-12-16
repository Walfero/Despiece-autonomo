// Catálogo: las ideas, con búsqueda por texto y filtros.
import { html, $ } from '../dom.js?v=13';
import { chips, vacio, boton, icono } from '../componentes.js?v=13';
import { st, cambiar } from '../store.js?v=13';
import { CATALOGO, GRUPOS } from '../../catalogo.js?v=13';
import { previaCatalogo, costeDesdeInfo, costeDesdeCalculado } from '../../calculo.js?v=13';
import { ponerFiltros, quitarFiltros } from '../../acciones.js?v=13';
import { tarjetaIdea, rellenarPrecios } from './comun.js?v=13';

const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Ideas que cumplen los filtros. Con "Menos de 100 €" solo cuenta las que ya tienen el precio calculado; el resto va en `pendientes`. */
export function filtrar() {
  const f = st.ui.filtros;
  const q = norm(f.q.trim());
  const pendientes = [];
  const lista = CATALOGO.filter(c => {
    if (f.grupo !== 'todo' && c.grupo !== f.grupo) return false;
    if (q && !norm(`${c.nombre} ${c.desc}`).includes(q)) return false;
    const { ficha } = previaCatalogo(c);
    if (f.dificultad && ficha.dificultad !== f.dificultad) return false;
    if (f.sinExtra && (c.plantilla === 'medida' || ficha.extra.length)) return false;
    if (f.barato) {
      if (c.plantilla === 'medida') return false;
      const info = costeDesdeCalculado(c, { precios: st.precios, kerf: st.kerf });
      if (!info) { pendientes.push(c); return false; }
      if (info.total >= 100) return false;
    }
    return true;
  });
  return { lista, pendientes };
}

/** Calcula los precios que faltan de 3 en 3 cuando el navegador está libre, y repinta los resultados al acabar cada tanda. */
let tCalculo = 0;
const idle = f => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 200 }) : setTimeout(f, 16));
const frenar = () => { if (tCalculo) { (typeof cancelIdleCallback === 'function' ? cancelIdleCallback : clearTimeout)(tCalculo); tCalculo = 0; } };
function calcularPendientes() {
  frenar();
  const { pendientes } = filtrar();
  if (!pendientes.length) return;
  tCalculo = idle(() => {
    tCalculo = 0;
    for (const c of pendientes.slice(0, 3)) costeDesdeInfo(c, { precios: st.precios, kerf: st.kerf });
    cambiar(() => {}, { zonas: ['resultados'] }); // al repintar, montar() sigue con la siguiente tanda
  });
}

const zonas = {
  filtros: () => {
    const f = st.ui.filtros;
    return html`${chips({ etiqueta: 'Tipo de mueble', accion: 'filtro-grupo', items: [{ id: 'todo', texto: 'Todo', pulsado: f.grupo === 'todo' },
      ...GRUPOS.map(([id, t]) => ({ id, texto: t.replace('Para el jardín o la terraza', 'Jardín y terraza').replace('Para el ', '').replace('Para ', '').replace(/^./, m => m.toUpperCase()), pulsado: f.grupo === id }))] })}
      <div class="c-chips" role="group" aria-label="Filtros">
      ${[[1, 'Fácil'], [2, 'Media'], [3, 'Precisión']].map(([n, t]) => html`<button type="button" class="c-chip" aria-pressed="${String(f.dificultad === n)}" data-accion="filtro-dif" data-id="${n}" data-foco="dif-${n}"><span class="c-chip__texto">${t}</span></button>`)}
      <button type="button" class="c-chip" aria-pressed="${String(f.sinExtra)}" data-accion="filtro-extra" data-foco="extra"><span class="c-chip__texto">Sin herramientas extra</span></button>
      <button type="button" class="c-chip" aria-pressed="${String(f.barato)}" data-accion="filtro-barato" data-foco="barato"><span class="c-chip__texto">Menos de 100 €</span></button></div>`;
  },
  resultados: () => {
    const { lista, pendientes } = filtrar();
    const f = st.ui.filtros;
    if (!lista.length && pendientes.length) return html`<p class="c-nota" role="status">Calculando precios de ${pendientes.length} ${pendientes.length === 1 ? 'idea' : 'ideas'}…</p>`;
    if (!lista.length) return vacio({ titulo: 'No hay ideas con esos filtros', texto: 'Prueba con otra palabra o quita algún filtro.', accion: boton({ texto: 'Quitar filtros', tipo: 'primario', accion: 'quitar-filtros' }) });
    const porGrupo = f.grupo === 'todo' ? GRUPOS.map(([g, t]) => [t, lista.filter(c => c.grupo === g)]).filter(([, l]) => l.length) : [[null, lista]];
    return html`<p class="c-nota" role="status">${lista.length} ${lista.length === 1 ? 'idea' : 'ideas'}${pendientes.length ? ` · calculando precios de ${pendientes.length} más…` : ''}</p>
      ${porGrupo.map(([titulo, l]) => html`${titulo ? html`<h2 class="c-grupo-titulo">${titulo}</h2>` : ''}<div class="c-rejilla">${l.map(c => tarjetaIdea(c, { actual: false }))}</div>`)}`;
  },
};

const repintar = () => { const r = $('[data-zona="resultados"]'); rellenarPrecios(r); calcularPendientes(); };
let t;
export default {
  titulo: () => 'Ideas para construir',
  cabecera: () => html`<div class="c-cabecera__fila"><a class="c-cabecera__atras" href="#/" aria-label="Volver al inicio">${icono('atras')}</a><span class="c-cabecera__titulo">Catálogo</span></div>`,
  pintar: () => html`<div class="p-catalogo">
    <h1 class="c-titulo-pantalla">Ideas para construir</h1>
    <p class="c-nota">Elige una idea y luego cambia las medidas y el material a tu gusto. El precio es el de la tienda más barata.</p>
    <div class="c-buscador"><label for="buscar" class="sr-only">Buscar ideas por nombre</label>${icono('buscar')}
      <input id="buscar" type="search" inputmode="search" placeholder="Buscar: mesa, baúl, jardinera…" value="${st.ui.filtros.q}" data-cambio="buscar" data-entrada="buscar" autocomplete="off" maxlength="40"></div>
    <div data-zona="filtros">${zonas.filtros()}</div>
    <div data-zona="resultados">${zonas.resultados()}</div></div>`,
  zonas,
  montar: () => { repintar(); },
  acciones: {
    'filtro-grupo': el => { cambiar(s => ponerFiltros(s, { grupo: el.dataset.id }), { zonas: ['filtros', 'resultados'] }); repintar(); },
    'filtro-dif': el => { const n = Number(el.dataset.id); cambiar(s => ponerFiltros(s, { dificultad: s.ui.filtros.dificultad === n ? 0 : n }), { zonas: ['filtros', 'resultados'] }); repintar(); },
    'filtro-extra': () => { cambiar(s => ponerFiltros(s, { sinExtra: !s.ui.filtros.sinExtra }), { zonas: ['filtros', 'resultados'] }); repintar(); },
    'filtro-barato': () => { cambiar(s => ponerFiltros(s, { barato: !s.ui.filtros.barato }), { zonas: ['filtros', 'resultados'] }); repintar(); },
    'quitar-filtros': () => { cambiar(quitarFiltros, { zonas: ['filtros', 'resultados'] }); const b = $('#buscar'); if (b) b.value = ''; repintar(); },
    buscar: (el, ev) => {
      clearTimeout(t);
      if (el.value === st.ui.filtros.q) return;
      const hacer = () => { cambiar(s => ponerFiltros(s, { q: el.value }), { zonas: ['resultados'] }); repintar(); };
      if (ev.type === 'input') t = setTimeout(hacer, 250); else hacer();
    },
  },
  desmontar: () => { clearTimeout(t); frenar(); },
};
