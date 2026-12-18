// Piezas compartidas por las etapas del proyecto: zonas, 3D, retales, planos de corte y herramientas.
import { html, crudo, esc, poner, $$ } from '../dom.js?v=82';
import { icono, boton } from '../componentes.js?v=82';
import { vista3D, dibujoTablero, dibujoListon } from '../../dibujo.js?v=82';
import { abrirVisor, botonVisor } from '../visor.js?v=82';
import { frase } from '../../tienda.js?v=82';
import { MATERIALES } from '../../model.js?v=82';
import { anadirRetal, quitarRetal, ponerRetal, ponerHerramienta } from '../../acciones.js?v=82';
import { claveHerramienta, herramientasFaltan } from '../../filtros.js?v=82';
import { st, cambiar, calc, mem } from '../store.js?v=82';

/** Marca una zona repintable: el contenido sale de zonas[nombre](ctx). */
/** Tira de cifras clave al principio de cada paso: lo primero que se lee. items = [[valor, texto, destacado?]] */
export const cifrasEtapa = (items, etiqueta = 'Resumen') => html`<dl class="c-kpis" aria-label="${etiqueta}">${items.filter(Boolean).map(([v, t, d]) => html`<div${d ? crudo(' class="es-destacada"') : ''}><dt>${t}</dt><dd>${v}</dd></div>`)}</dl>`;
/** Cuántos tableros y listones hay que comprar con el plan de una tienda. */
export function cuentaMaterial(pl) {
  let tableros = 0, listones = 0, usada = 0, total = 0;
  for (const m of pl.materiales) {
    if (!m.prod) continue;
    if (m.tipo === 'tablero') { tableros += m.tableros.length; for (const t of m.tableros) { usada += t.usedArea; total += m.sheet.w * m.sheet.h; } } else listones += m.barras.length;
  }
  return { tableros, listones, aprovecha: total ? Math.round(100 * usada / total) : null };
}
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export { plural };

export function zona(zonas, nombre, ctx, { clase = '', tag = 'div', atributos = '' } = {}) {
  return crudo(`<${tag} class="${esc(clase)}" data-zona="${esc(nombre)}" ${atributos}>${zonas[nombre](ctx)}</${tag}>`);
}

// ---------- 3D ----------
export const verProyecto3D = () => abrirVisor(calc().diseno, st.proyectos[st.plantilla].nombre);
export function contenido3D({ cotas = false } = {}) {
  const { diseno } = calc();
  if (!diseno.cajas.length) return '';
  const nombre = st.proyectos[st.plantilla].nombre;
  return html`${crudo(vista3D(diseno.cajas, { resaltar: mem.resaltar, etiqueta: `Dibujo 3D de ${nombre}`, cotas: cotas && !mem.resaltar }))}
    ${mem.resaltar ? boton({ texto: 'Ver todo', tipo: 'secundario', accion: 'quitar-resalte', foco: 'quitar-resalte' }) : botonVisor()}`;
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
      ${boton({ texto: 'Quitar', tipo: 'texto', accion: 'quitar-retal', datos: { i }, icono: 'papelera', foco: `quitar-retal-${i}`, extra: `aria-label="Quitar retal ${i + 1}"` })}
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
    'quitar-retal': el => {
      const i = Number(el.dataset.i);
      cambiar(s => quitarRetal(s, i), { ...opts, zonas: [...zonas, 'retales'] });
      const botones = $$('[data-zona="retales"] [data-accion="quitar-retal"]');
      (botones[i] || botones[botones.length - 1] || document.querySelector('[data-foco="anadir-retal"]'))?.focus();
    },
    retal: el => {
      const fila = el.closest('[data-r]'), i = Number(fila.dataset.r), f = el.dataset.f;
      cambiar(s => ponerRetal(s, i, f, el.value), opts);
      const r = st.retales[i];
      if (el.tagName === 'INPUT') el.value = r[f] || (f === 'cantidad' ? 1 : '');
      if (f === 'material') fila.querySelector('[data-ancho]').hidden = MATERIALES[r.material]?.tipo === 'lineal';
    },
  };
}

/** Cotas del tablero (largo arriba, ancho a la izquierda), como en un plano. Decorativas: la medida ya va en el texto. */
const cotas = sheet => html`<span class="c-cota c-cota--h" aria-hidden="true"><span>${sheet.w}</span></span><span class="c-cota c-cota--v" aria-hidden="true"><span>${sheet.h}</span></span>`;

/** Planos de corte de un plan (tableros y listones, con lo que sale de retales). */
export function bloquesPlano(pl) {
  return pl.materiales.map(m => {
    const retales = (m.retales || []).length ? html`<div class="c-retales-usados"><h3>De tus retales (los cortas tú en casa)</h3>${m.retales.map((r, i) => m.tipo === 'tablero'
      ? html`<figure class="c-plano">${crudo(dibujoTablero(r.sheet, r.placements, { veta: !!m.info.veta }))}<figcaption>Retal ${i + 1} de ${r.sheet.w}×${r.sheet.h} mm: ${r.placements.map(x => x.label).join(', ')}</figcaption></figure>`
      : html`<div class="c-liston"><div class="c-liston__tit">Retal de ${r.largo} mm<span>sobran ${r.waste} mm</span></div>${crudo(dibujoListon(r.largo, r.cortes))}
         <div class="c-liston__pie">${r.cortes.map(c => `${c.label}: ${c.len}`).join(' · ')}</div></div>`)}</div>` : '';
    if (!m.prod) return html`<section class="c-bloque c-bloque--plano"><h2 class="c-bloque__titulo">${m.info.nombre}</h2><p class="c-nota">No hay que comprar: todo sale de tus retales.</p>${retales}</section>`;
    if (m.tipo === 'tablero') {
      return html`<section class="c-bloque c-bloque--plano"><h2 class="c-bloque__titulo">${m.info.nombre}</h2>${retales}
        <p class="c-nota">${m.prod.nombre} · ${m.sheet.w}×${m.sheet.h} mm · ${m.tableros.length} ${m.tableros.length === 1 ? 'tablero' : 'tableros'}</p>
        ${m.tableros.map((t, i) => {
          const apr = Math.round(100 * t.usedArea / (m.sheet.w * m.sheet.h));
          return html`<figure class="c-plano c-plano--hoja"><p class="c-plano__cajetin" aria-hidden="true"><span>Tablero ${i + 1}/${m.tableros.length}</span><span>${m.sheet.w} × ${m.sheet.h}${m.info.grosor ? ` × ${m.info.grosor}` : ''}</span><span>Aprov. ${apr} %</span>${m.info.veta ? html`<span>Veta →</span>` : ''}</p>
            <div class="c-plano__dibujo">${cotas(m.sheet)}${crudo(dibujoTablero(m.sheet, t.placements, { veta: !!m.info.veta }))}</div>
            <figcaption>Tablero ${i + 1}: se aprovecha el ${apr} %. ${m.info.veta ? 'Las piezas van con la veta a lo largo, como el tablero: no las gires al cortar. ' : ''}${apr < 60 ? 'El sobrante es grande: guárdalo para otro proyecto o pide que te lo corten en trozos manejables.' : ''}</figcaption></figure>
            <details class="c-detalle"><summary><span>Orden de cortes (${t.cuts.length})</span></summary><ol class="c-pasos">${t.cuts.map(c => html`<li>${frase(c)}</li>`)}</ol></details>`;
        })}</section>`;
    }
    return html`<section class="c-bloque c-bloque--plano"><h2 class="c-bloque__titulo">${m.info.nombre}</h2>${retales}
      <p class="c-nota">${m.prod.nombre} · ${m.barras.length} listones de ${m.stock / 1000} m</p>
      ${m.barras.map((b, i) => html`<div class="c-liston"><div class="c-liston__tit">Listón ${i + 1}<span>sobran ${b.waste} mm</span></div>
        ${crudo(dibujoListon(m.stock, b.cuts))}
        <div class="c-liston__pie">${b.cuts.map(c => `${c.label}: ${c.len}`).join(' · ')}</div></div>`)}</section>`;
  });
}


// ---------- Herramientas ("Tengo") ----------
/** Frase "Te faltan: …" según lo que el usuario dice que tiene (guardado en ui.herramientas). */
export function textoFaltan(lista) {
  const tengo = st.ui.herramientas, faltan = herramientasFaltan(lista, tengo);
  if (!lista.length) return '';
  if (!faltan.length) return 'Tienes todas las herramientas que hacen falta.';
  if (faltan.length === lista.length && !Object.keys(tengo).length) return 'Marca las que ya tienes y te decimos cuáles te faltan.';
  return `Te faltan: ${faltan.join('; ')}.`;
}
/** Lista de herramientas con una casilla "Tengo" en cada una. */
export function listaHerramientas(lista) {
  return html`<ul class="c-lista c-lista--tengo">${lista.map(h => html`<li><label class="c-tengo"><input type="checkbox" class="c-check" data-cambio="tengo-herr" data-t="${h}" data-foco="herr-${claveHerramienta(h)}" ${st.ui.herramientas[claveHerramienta(h)] ? 'checked' : ''}><span>${h}</span><small class="c-tengo__tengo">Tengo</small></label></li>`)}</ul>`;
}
export const accionesHerramientas = zonas => ({
  'tengo-herr': el => { cambiar(s => ponerHerramienta(s, el.dataset.t, el.checked), { zonas }); },
});
