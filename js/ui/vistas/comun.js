// Piezas que usa Inicio (y el catálogo): tarjetas de ideas y precios "desde". Lo demás está en comun-proyecto.js.
import { html, poner, euros0, $$ } from '../dom.js?v=94';
import { icono, etiquetaDif } from '../componentes.js?v=94';
import { previaCatalogo, costeDesdeInfo } from '../../calculo.js?v=94';
import { miniatura } from '../miniatura.js?v=94';
import { textoHoras, porId } from '../../catalogo.js?v=94';
import { st } from '../store.js?v=94';

export function tarjetaIdea(c, { actual = false } = {}) {
  const { diseno, ficha } = previaCatalogo(c);
  const libre = c.plantilla === 'medida';
  const mini = diseno.cajas.length ? miniatura(diseno) : icono('lapiz', 'c-icono--grande');
  return html`<button type="button" class="c-tarjeta c-tarjeta--idea${actual ? ' c-tarjeta--actual' : ''}" data-accion="elegir-idea" data-id="${c.id}">
    <span class="c-tarjeta__mini">${mini}</span>
    <span class="c-tarjeta__cuerpo">
      <b class="c-tarjeta__titulo">${c.nombre}</b>
      <small class="c-tarjeta__desc">${c.desc}</small>
      <span class="c-tarjeta__meta">
        ${libre ? html`<span class="c-dato">Tú pones las piezas</span>` : html`${etiquetaDif(ficha.dificultad)}
        <span class="c-dato">${icono('reloj')}<span>${textoHoras(ficha.horas)}</span></span>
        <span class="c-dato c-dato--precio" data-precio="${c.id}">${icono('carro')}<span>Calculando precio…</span></span>`}
      </span>
    </span></button>`;
}

/** Rellena los precios "desde" de las tarjetas por lotes, sin bloquear el hilo. */
export function rellenarPrecios(raiz) {
  const pendientes = $$('[data-precio]', raiz).filter(el => !el.dataset.listo);
  const lote = () => {
    for (const el of pendientes.splice(0, 4)) {
      const c = porId(el.dataset.precio);
      if (!c || !el.isConnected) continue;
      const r = costeDesdeInfo(c, { precios: st.precios, kerf: st.kerf });
      el.dataset.listo = '1';
      poner(el, html`${icono('carro')}<span>desde ${euros0(r.total)}${r.aprox ? html` <abbr class="c-aprox" title="Precio aproximado: no se ha podido comprobar en la web">aprox.</abbr>` : ''}</span>`);
    }
    if (pendientes.length) programar(lote);
  };
  if (pendientes.length) programar(lote);
}
const programar = f => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 300 }) : setTimeout(f, 16));
