// Etapa 5: planos de corte por tienda, orden de cortes, retales propios y lista para el mostrador.
import { html, toast } from '../dom.js?v=13';
import { icono, boton, chips } from '../componentes.js?v=13';
import { st, cambiar, calc, plan } from '../store.js?v=13';
import { construirRuta } from '../../rutas.js?v=13';
import { euros } from '../../plan.js?v=13';
import { ponerTienda, ponerKerf, paramsDe, idActual } from '../../acciones.js?v=13';
import { textoMostrador } from '../../tienda.js?v=13';
import { bloqueRetales, contenidoRetales, notaRetalesCasa, accionesRetales, bloquesPlano } from './comun.js?v=13';
import { imprimirProyecto } from '../imprimir.js?v=13';

const ZONAS = ['tiendas', 'planos', 'retales-casa', 'mostrador'];

const zonas = {
  tiendas: () => chips({ etiqueta: 'Tienda', accion: 'tienda-cortes', clase: 'c-chips--tiendas',
    items: calc().planes.map(p => ({ id: p.tienda.id, texto: p.tienda.nombre, pulsado: p.tienda.id === plan().tienda.id })) }),
  planos: () => {
    const pl = plan();
    return html`${pl.avisos.map(a => html`<div class="c-aviso" role="note">${icono('aviso')}<p>${a}</p></div>`)}
      <p class="c-resumen-cortes"><b>${pl.cortes}</b> ${pl.cortes === 1 ? 'corte' : 'cortes'} en la tienda${pl.costeCortes > 0 ? ` (${euros(pl.costeCortes)})` : ' (sin coste en la tienda elegida o por confirmar)'}${pl.cortesCasa ? html` · <b>${pl.cortesCasa}</b> en casa con tus retales` : ''}.</p>
      ${bloquesPlano(pl)}`;
  },
  retales: contenidoRetales,
  'retales-casa': notaRetalesCasa,
  mostrador: () => {
    const pl = plan();
    return html`<h2 class="c-bloque__titulo">Para el mostrador de corte</h2>
      <p class="c-nota">Lleva esta lista a la tienda o enséñala en el móvil. ${pl.cortes} cortes en total. ${pl.tienda.corte.nota}</p>
      <pre class="c-texto" id="texto-cortes" tabindex="0" aria-label="Lista de cortes">${textoMostrador(pl, paramsDe(st).nombre)}</pre>
      <div class="c-botones">${boton({ texto: 'Copiar lista', tipo: 'secundario', accion: 'copiar-cortes', icono: 'copiar' })}
        ${boton({ texto: 'PDF', tipo: 'secundario', accion: 'pdf', icono: 'imprimir' })}
        ${boton({ texto: 'Abrir en modo tienda', tipo: 'secundario', href: construirRuta({ vista: 'tienda', id: idActual(st), pestana: 'mostrador' }), icono: 'carro' })}</div>`;
  },
};

export default {
  titulo: () => 'Corta',
  pintar: () => html`<h1 class="c-titulo-pantalla">Corta</h1>
    <p class="c-nota">Cómo sacar las piezas de los tableros y listones que vende cada tienda.</p>
    <div data-zona="tiendas">${zonas.tiendas()}</div>
    <div data-zona="planos">${zonas.planos()}</div>
    ${bloqueRetales()}
    <section class="c-bloque">
      <div class="c-campo"><label class="c-campo__label" for="kerf">Grosor del corte de sierra</label>
        <div class="c-stepper c-stepper--simple"><input id="kerf" class="c-stepper__input" type="number" inputmode="numeric" min="0" max="10" step="1" value="${st.kerf}" data-cambio="kerf" aria-describedby="kerf-h"><span class="c-stepper__unidad">mm</span></div>
        <small class="c-campo__ayuda" id="kerf-h">Cada corte se come unos milímetros. 4 mm es lo normal en las sierras de tienda.</small></div></section>
    <section class="c-bloque" data-zona="mostrador">${zonas.mostrador()}</section>`,
  zonas,
  acciones: {
    'tienda-cortes': el => cambiar(s => ponerTienda(s, el.dataset.id), { zonas: ZONAS, proyecto: true }),
    kerf: el => {
      cambiar(s => ponerKerf(s, el.value), { zonas: ZONAS, proyecto: true });
      el.value = st.kerf;
    },
    'copiar-cortes': async () => {
      try { await navigator.clipboard.writeText(document.getElementById('texto-cortes').textContent); toast('Lista copiada'); } catch { toast('No se pudo copiar'); }
    },
    pdf: () => imprimirProyecto(),
    ...accionesRetales(['planos', 'retales-casa', 'mostrador']),
  },
};
