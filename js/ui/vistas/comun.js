// Piezas compartidas por varias pantallas: zonas, tarjetas de ideas, 3D y retales.
import { html, crudo, esc, poner, euros0, $$ } from '../dom.js?v=13';
import { icono, etiquetaDif, boton } from '../componentes.js?v=13';
import { previaCatalogo, costeDesdeInfo } from '../../calculo.js?v=13';
import { vista3D, dibujoTablero, dibujoListon } from '../../dibujo.js?v=13';
import { frase } from '../../tienda.js?v=13';
import { textoHoras, porId } from '../../catalogo.js?v=13';
import { MATERIALES } from '../../model.js?v=13';
import { anadirRetal, quitarRetal, ponerRetal } from '../../acciones.js?v=13';
import { st, cambiar, calc, mem } from '../store.js?v=13';

/** Marca una zona repintable: el contenido sale de zonas[nombre](ctx). */
export function zona(zonas, nombre, ctx, { clase = '', tag = 'div', atributos = '' } = {}) {
  return crudo(`<${tag} class="${esc(clase)}" data-zona="${esc(nombre)}" ${atributos}>${zonas[nombre](ctx)}</${tag}>`);
}

export function tarjetaIdea(c, { actual = false } = {}) {
  const { diseno, ficha } = previaCatalogo(c);
  const libre = c.plantilla === 'medida';
  const mini = diseno.cajas.length ? crudo(vista3D(diseno.cajas, { decorativo: true })) : icono('lapiz', 'c-icono--grande');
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

// ---------- 3D ----------
export function contenido3D() {
  const { diseno } = calc();
  if (!diseno.cajas.length) return '';
  const nombre = st.proyectos[st.plantilla].nombre;
  return html`${crudo(vista3D(diseno.cajas, { resaltar: mem.resaltar, etiqueta: `Dibujo 3D de ${nombre}` }))}
    ${mem.resaltar ? boton({ texto: 'Ver todo', tipo: 'secundario', accion: 'quitar-resalte', foco: 'quitar-resalte' }) : ''}`;
}

// ---------- Retales (se apuntan en Piezas y en Cortar) ----------
export function contenidoRetales() {
  const mats = Object.entries(MATERIALES);
  return html`${st.retales.map((r, i) => html`<fieldset class="c-fila c-fila--retal" data-r="${i}">
      <legend class="c-fila__titulo">Retal ${i + 1}</legend>
      <label class="c-campo-mini c-campo-mini--ancho"><span>Material</span>
        <select data-cambio="retal" data-f="material" aria-label="Material del retal ${i + 1}">${mats.map(([k, m]) => html`<option value="${k}" ${k === r.material ? 'selected' : ''}>${m.nombre}</option>`)}</select></label>
      <div class="c-fila__medidas">
        <label class="c-campo-mini"><span>Largo (mm)</span><input data-cambio="retal" data-f="largo" type="number" inputmode="numeric" min="1" max="10000" value="${r.largo || ''}"></label>
        <label class="c-campo-mini" data-ancho ${MATERIALES[r.material]?.tipo === 'lineal' ? 'hidden' : ''}><span>Ancho (mm)</span><input data-cambio="retal" data-f="ancho" type="number" inputmode="numeric" min="1" max="10000" value="${r.ancho || ''}"></label>
        <label class="c-campo-mini"><span>Cantidad</span><input data-cambio="retal" data-f="cantidad" type="number" inputmode="numeric" min="1" max="100" value="${r.cantidad || 1}"></label>
      </div>
      ${boton({ texto: 'Quitar', tipo: 'texto', accion: 'quitar-retal', datos: { i }, icono: 'papelera', foco: `quitar-retal-${i}` })}
    </fieldset>`)}
    ${boton({ texto: st.retales.length ? 'Añadir otro retal' : 'Añadir un retal', tipo: 'secundario', accion: 'anadir-retal', icono: 'mas', foco: 'anadir-retal' })}`;
}
export const bloqueRetales = () => html`<section class="c-bloque" aria-labelledby="h-retales">
  <h2 id="h-retales" class="c-bloque__titulo">Tus retales</h2>
  <p class="c-nota">Apunta los trozos que ya tienes en el taller. Se usan primero y solo compras lo que falta. Se guardan para todos tus proyectos.</p>
  <div data-zona="retales">${contenidoRetales()}</div>
  <div data-zona="retales-casa">${notaRetalesCasa()}</div></section>`;
export function notaRetalesCasa() {
  const n = calc().planes.find(p => p.tienda.id === st.tienda)?.cortesCasa || 0;
  return n ? html`<p class="c-nota c-nota--dato">Con tus retales te tocan ${n} ${n === 1 ? 'corte' : 'cortes'} en casa (sierra de calar o circular).</p>` : '';
}

/** Acciones de los retales; `zonas` = qué repintar en la pantalla que los usa. */
export function accionesRetales(zonas) {
  const opts = { zonas, proyecto: true };
  return {
    'anadir-retal': () => {
      const mat = calc().diseno.piezas.find(x => MATERIALES[x.material].tipo === 'tablero')?.material || 'ply18';
      cambiar(s => anadirRetal(s, mat), { ...opts, zonas: [...zonas, 'retales'] });
      const filas = $$('[data-zona="retales"] .c-fila--retal');
      filas[filas.length - 1]?.querySelector('input')?.focus();
    },
    'quitar-retal': el => { cambiar(s => quitarRetal(s, Number(el.dataset.i)), { ...opts, zonas: [...zonas, 'retales'] }); },
    retal: el => {
      const fila = el.closest('[data-r]'), i = Number(fila.dataset.r), f = el.dataset.f;
      cambiar(s => ponerRetal(s, i, f, el.value), opts);
      const r = st.retales[i];
      if (el.tagName === 'INPUT') el.value = r[f] || (f === 'cantidad' ? 1 : '');
      if (f === 'material') fila.querySelector('[data-ancho]').hidden = MATERIALES[r.material]?.tipo === 'lineal';
    },
  };
}

/** Planos de corte de un plan (tableros y listones, con lo que sale de retales). */
export function bloquesPlano(pl) {
  return pl.materiales.map(m => {
    const retales = (m.retales || []).length ? html`<div class="c-retales-usados"><h4>De tus retales (los cortas tú en casa)</h4>${m.retales.map((r, i) => m.tipo === 'tablero'
      ? html`<figure class="c-plano">${crudo(dibujoTablero(r.sheet, r.placements))}<figcaption>Retal ${i + 1} de ${r.sheet.w}×${r.sheet.h} mm: ${r.placements.map(x => x.label).join(', ')}</figcaption></figure>`
      : html`<div class="c-liston"><div class="c-liston__tit">Retal de ${r.largo} mm<span>sobran ${r.waste} mm</span></div>${crudo(dibujoListon(r.largo, r.cortes))}
         <div class="c-liston__pie">${r.cortes.map(c => `${c.label}: ${c.len}`).join(' · ')}</div></div>`)}</div>` : '';
    if (!m.prod) return html`<section class="c-bloque c-bloque--plano"><h3 class="c-bloque__titulo">${m.info.nombre}</h3><p class="c-nota">No hay que comprar: todo sale de tus retales.</p>${retales}</section>`;
    if (m.tipo === 'tablero') {
      return html`<section class="c-bloque c-bloque--plano"><h3 class="c-bloque__titulo">${m.info.nombre}</h3>${retales}
        <p class="c-nota">${m.prod.nombre} · ${m.sheet.w}×${m.sheet.h} mm · ${m.tableros.length} ${m.tableros.length === 1 ? 'tablero' : 'tableros'}</p>
        ${m.tableros.map((t, i) => {
          const apr = Math.round(100 * t.usedArea / (m.sheet.w * m.sheet.h));
          return html`<figure class="c-plano">${crudo(dibujoTablero(m.sheet, t.placements))}
            <figcaption>Tablero ${i + 1}: se aprovecha el ${apr} %. ${apr < 60 ? 'El sobrante es grande: guárdalo para otro proyecto o pide que te lo corten en trozos manejables.' : ''}</figcaption></figure>
            <details class="c-detalle"><summary><span>Orden de cortes (${t.cuts.length})</span></summary><ol class="c-pasos">${t.cuts.map(c => html`<li>${frase(c)}</li>`)}</ol></details>`;
        })}</section>`;
    }
    return html`<section class="c-bloque c-bloque--plano"><h3 class="c-bloque__titulo">${m.info.nombre}</h3>${retales}
      <p class="c-nota">${m.prod.nombre} · ${m.barras.length} listones de ${m.stock / 1000} m</p>
      ${m.barras.map((b, i) => html`<div class="c-liston"><div class="c-liston__tit">Listón ${i + 1}<span>sobran ${b.waste} mm</span></div>
        ${crudo(dibujoListon(m.stock, b.cuts))}
        <div class="c-liston__pie">${b.cuts.map(c => `${c.label}: ${c.len}`).join(' · ')}</div></div>`)}</section>`;
  });
}

