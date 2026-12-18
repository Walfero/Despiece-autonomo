// Catálogo: las ideas, con búsqueda por texto y filtros.
import { html, $ } from '../dom.js?v=70';
import { chips, vacio, boton, icono, barraTabs } from '../componentes.js?v=70';
import { st, cambiar } from '../store.js?v=70';
import { CATALOGO, GRUPOS } from '../../catalogo.js?v=70';
import { previaCatalogo, costeDesdeInfo, costeDesdeCalculado } from '../../calculo.js?v=70';
import { ponerFiltros, quitarFiltros, quitarFiltro } from '../../acciones.js?v=70';
import { evaluar, opcionesFiltro, sinResultados, filtrosActivos } from '../../filtros.js?v=70';
import { tarjetaIdea, rellenarPrecios } from './comun.js?v=70';

/** Con herramientas marcadas en tus gustos el filtro las tiene en cuenta, y lo dice. */
const textoExtra = () => (Object.values(st.ui.herramientas || {}).some(Boolean) ? 'Con mis herramientas' : 'Sin herramientas extra');
const datos = c => {
  const info = costeDesdeCalculado(c, { precios: st.precios, kerf: st.kerf });
  return { ficha: previaCatalogo(c).ficha, total: info ? info.total : null, tengo: st.ui.herramientas };
};
const nombreGrupo = id => { const g = GRUPOS.find(x => x[0] === id); return g ? corto(g[1]) : id; };
const corto = t => t.replace('Para el jardín o la terraza', 'Jardín y terraza').replace('Para el ', '').replace('Para ', '').replace(/^./, m => m.toUpperCase());

/** Ideas que cumplen los filtros. Con "Menos de 100 €" las que aún no tienen el precio calculado van en `pendientes`. */
export function filtrar() {
  const f = st.ui.filtros;
  const pendientes = [];
  const lista = CATALOGO.filter(c => {
    const r = evaluar(c, f, datos(c));
    if (r === null) pendientes.push(c);
    return r === true;
  });
  return { lista, pendientes };
}
/** Ideas sin precio calculado todavía (para rellenarlo en los ratos libres y poder contar en los chips). */
const sinPrecio = () => CATALOGO.filter(c => c.plantilla !== 'medida' && !costeDesdeCalculado(c, { precios: st.precios, kerf: st.kerf }));

/** Calcula los precios que faltan de 3 en 3 cuando el navegador está libre, y repinta los resultados al acabar cada tanda. */
let tCalculo = 0;
const idle = f => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 200 }) : setTimeout(f, 16));
const frenar = () => { if (tCalculo) { (typeof cancelIdleCallback === 'function' ? cancelIdleCallback : clearTimeout)(tCalculo); tCalculo = 0; } };
function calcularPendientes() {
  frenar();
  const pendientes = sinPrecio();
  if (!pendientes.length) return;
  tCalculo = idle(() => {
    tCalculo = 0;
    for (const c of pendientes.slice(0, 3)) costeDesdeInfo(c, { precios: st.precios, kerf: st.kerf });
    cambiar(() => {}, { zonas: ['filtros', 'resultados'] }); // al repintar, montar() sigue con la siguiente tanda
  });
}

const zonas = {
  filtros: () => {
    const f = st.ui.filtros;
    const op = opcionesFiltro(CATALOGO, f, datos, GRUPOS.map(g => g[0]));
    const chip = (r, pulsado) => ({ n: r.completo ? r.n : null, desactivado: sinResultados(r, pulsado) });
    const activos = filtrosActivos({ ...f, conMias: textoExtra() === 'Con mis herramientas' }, nombreGrupo);
    return html`${chips({ etiqueta: 'Tipo de mueble', accion: 'filtro-grupo', clase: 'c-chips--fila', items: [{ id: 'todo', texto: 'Todo', pulsado: f.grupo === 'todo', ...chip(op.grupo.todo, f.grupo === 'todo') },
      ...GRUPOS.map(([id, t]) => ({ id, texto: corto(t), pulsado: f.grupo === id, ...chip(op.grupo[id], f.grupo === id) }))] })}
      <div class="c-chips c-chips--fila" role="group" aria-label="Filtros">
      ${[[1, 'Fácil'], [2, 'Media'], [3, 'Precisión']].map(([n, t]) => { const c = chip(op.dificultad[n], f.dificultad === n); return html`<button type="button" class="c-chip" aria-pressed="${String(f.dificultad === n)}" data-accion="filtro-dif" data-id="${n}" data-foco="dif-${n}" ${c.desactivado ? 'disabled' : ''}><span class="c-chip__texto">${t}${c.n != null ? html` <span class="c-chip__n">(${c.n})</span>` : ''}</span></button>`; })}
      ${[['filtro-extra', 'extra', 'sinExtra', textoExtra()], ['filtro-barato', 'barato', 'barato', 'Menos de 100 €']].map(([acc, foco, k, t]) => { const c = chip(op[k], f[k]); return html`<button type="button" class="c-chip" aria-pressed="${String(f[k])}" data-accion="${acc}" data-foco="${foco}" ${c.desactivado ? 'disabled' : ''}><span class="c-chip__texto">${t}${c.n != null ? html` <span class="c-chip__n">(${c.n})</span>` : ''}</span></button>`; })}</div>
      ${activos.length ? html`<div class="c-activos" role="group" aria-label="Filtros puestos">
        ${activos.map(a => html`<button type="button" class="c-chip c-chip--quitar" data-accion="quitar-filtro" data-id="${a.clave}" data-foco="quitar-${a.clave}">${icono('cerrar')}<span class="c-chip__texto">Quitar ${a.texto}</span></button>`)}
        ${activos.length > 1 ? boton({ texto: 'Quitar todos', tipo: 'texto', accion: 'quitar-filtros', foco: 'quitar-todos' }) : ''}</div>` : ''}`;
  },
  resultados: () => {
    const { lista, pendientes } = filtrar();
    const f = st.ui.filtros;
    if (!lista.length && pendientes.length) return html`<p class="c-nota" role="status">Calculando precios de ${pendientes.length} ${pendientes.length === 1 ? 'idea' : 'ideas'}…</p>`;
    if (!lista.length) return vacio({ titulo: 'No hay ideas con esos filtros', texto: 'Prueba con otra palabra o quita algún filtro (arriba puedes quitarlos de uno en uno).', accion: boton({ texto: 'Quitar filtros', tipo: 'primario', accion: 'quitar-filtros' }) });
    const porGrupo = f.grupo === 'todo' ? GRUPOS.map(([g, t]) => [t, lista.filter(c => c.grupo === g)]).filter(([, l]) => l.length) : [[null, lista]];
    return html`<p class="c-nota" role="status">${lista.length} ${lista.length === 1 ? 'idea' : 'ideas'}${pendientes.length ? ` · calculando precios de ${pendientes.length} más…` : ''}</p>
      ${porGrupo.map(([titulo, l]) => html`${titulo ? html`<h2 class="c-grupo-titulo">${titulo}</h2>` : ''}<div class="c-rejilla">${l.map(c => tarjetaIdea(c, { actual: false }))}</div>`)}`;
  },
};

const repintar = () => { const r = $('[data-zona="resultados"]'); rellenarPrecios(r); calcularPendientes(); };
let t;
export default {
  pie: () => barraTabs('plantillas'),
  clasePie: 'c-pie-accion--tabs',
  titulo: () => 'Ideas para construir',
  cabecera: () => html`<div class="c-cabecera__fila"><a class="c-cabecera__atras" href="#/" aria-label="Volver a Explorar">${icono('atras')}</a><span class="c-cabecera__titulo">Plantillas</span></div>`,
  pintar: () => html`<div class="p-catalogo">
    <h1 class="c-titulo-pantalla">Ideas para construir</h1>
    <p class="c-nota">Elige una idea y luego cambia las medidas y el material a tu gusto. El precio es el de la tienda más barata.</p>
    <a class="c-disena" href="#/disenar">${icono('lapiz')}<span><b>Diseña el tuyo</b><small>Pieza a pieza, con esquinas redondas, arcos y biseles. Despiece y precio al momento.</small></span>${icono('adelante')}</a>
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
    'quitar-filtro': el => { cambiar(s => quitarFiltro(s, el.dataset.id), { zonas: ['filtros', 'resultados'] }); if (el.dataset.id === 'q') { const b = $('#buscar'); if (b) b.value = ''; } repintar(); },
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
