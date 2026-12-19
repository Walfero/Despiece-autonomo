// Etapa 1-2: elegir material y ajustar las medidas.
import { html, crudo, euros0, toast, $$, $, esc, anunciar, enfocarTitulo } from '../dom.js?v=97';
import { icono, boton, chips, stepper, interruptor, etiquetaDif } from '../componentes.js?v=97';
import { st, cambiar, calc, plan, mem } from '../store.js?v=97';
import { precioPorMaterial, ajusteQueAhorra } from '../../calculo.js?v=97';
import { avisosTamano, etiquetaImporte } from '../../plan.js?v=97';
import { tablerosCasiVacios, textoCasiVacio } from '../../tienda.js?v=97';
import { ficha, porId, textoHoras } from '../../catalogo.js?v=97';
import { pesoMueble, kgTexto } from '../../extras.js?v=97';
import { MATERIALES } from '../../model.js?v=97';
import { letraPieza } from '../../model.js?v=97';
import { colorPieza } from '../../dibujo.js?v=97';
import { ponerParam, restablecer, anadirFila, quitarFila, ponerFila, paramsDe, plantillaDe, marcarHito, progresoDe } from '../../acciones.js?v=97';
import { zona, contenido3D, verProyecto3D, textoFaltan, listaHerramientas, accionesHerramientas } from './comun-proyecto.js?v=97';
import { herramientasFaltan } from '../../filtros.js?v=97';

const ZONAS_VIVAS = ['vista3d', 'avisos', 'resumen', 'ficha', 'material'];

function fichaHtml() {
  const { diseno } = calc();
  const f = ficha(st.plantilla, paramsDe(st), diseno, plan());
  return html`<div class="c-ficha__datos">
      ${etiquetaDif(f.dificultad)}
      <span class="c-dato">${icono('reloj')}<span>${textoHoras(f.horas)}</span></span>
      <span class="c-dato">${icono('peso')}<span>${kgTexto(pesoMueble(diseno))} montado</span></span></div>
    <details class="c-detalle" ${mem.herrAbierto ? crudo('open') : ''}><summary data-accion="alternar-herr">${icono('herramienta')}<span>Herramientas que necesitas (${f.herramientas.length})${Object.keys(st.ui.herramientas).length ? ` · te faltan ${herramientasFaltan(f.herramientas, st.ui.herramientas).length}` : ''}</span></summary>
      <p class="c-nota c-nota--faltan" role="status">${textoFaltan(f.herramientas)}</p>
      <h2 class="c-detalle__sub">Las básicas</h2>${listaHerramientas(f.basicas)}
      ${f.extra.length ? html`<h2 class="c-detalle__sub">Además, para este proyecto</h2>${listaHerramientas(f.extra)}` : ''}
      <p class="c-nota">Los cortes rectos los hace la tienda: no necesitas sierra para ellos.</p></details>`;
}

/** Cuánto cambia el total al pasar a otro material (vacío en el actual o si apenas cambia). */
export function difMaterial(o, sel) {
  if (!sel || o.valor === sel.valor) return '';
  const d = Math.round(o.desde - sel.desde);
  return Math.abs(d) < 1 ? ' · igual' : ` · ${d > 0 ? '+' : '−'}${euros0(Math.abs(d))}`;
}

function materialHtml() {
  const opciones = precioPorMaterial(st);
  if (!opciones) return '';
  const actual = paramsDe(st).tablero;
  const sel = opciones.find(o => o.valor === actual);
  return html`<h2 class="c-bloque__titulo" id="h-material">Material</h2>
    ${chips({ etiqueta: 'Material', accion: 'material', clase: 'c-chips--material', items: opciones.map(o => ({ id: o.valor, texto: o.nombre, sub: difMaterial(o, sel) ? `${euros0(o.desde)}${difMaterial(o, sel)}` : `desde ${euros0(o.desde)}`, pulsado: o.valor === actual, muestra: o.valor })) })}
    <p class="c-nota" aria-live="polite">${sel?.ayuda || ''}</p>`;
}

/** Medidas como «160×90»: pueden partirse solo tras el ×, y con letra algo menor si son largas. */
function ddCifra(v) {
  const t = String(v), [a, ...b] = t.split('×');
  return b.length ? html`<dd class="${t.length > 5 ? 'es-largo' : ''}">${a}×${crudo('<wbr>')}${b.join('×')}</dd>` : html`<dd>${t}</dd>`;
}
function avisosHtml() {
  const { diseno } = calc();
  return html`${avisosTamano(plan()).map(a => html`<div class="c-aviso c-aviso--grave" role="note">${icono('aviso')}<p>${a}</p></div>`)}${tablerosCasiVacios(plan()).map(t => {
    const aj = ajusteQueAhorra(st), num = v => String(v).replace('.', ',');
    return html`<div class="c-aviso" role="note">${icono('aviso')}<div><p>${textoCasiVacio(t)}.${aj ? html` Con ${num(aj.valor)} cm de ${aj.label.toLowerCase()} ya no hace falta y te ahorras ${euros0(Math.round(aj.ahorro))}.` : html` Si recortas un poco alguna medida o tienes un retal de ese tamaño, te ahorras ${euros0(t.precio)}.`}</p>
      ${aj ? boton({ texto: `Dejar el ${aj.label.toLowerCase()} en ${num(aj.valor)} cm`, tipo: 'secundario', accion: 'ajuste-ahorro', datos: { k: aj.k, v: aj.valor } }) : ''}</div></div>`;
  })}${diseno.avisos.map(a => html`<div class="c-aviso" role="note">${icono('aviso')}<p>${a}</p></div>`)}`;
}

function resumenHtml() {
  const { diseno } = calc();
  const pl = plan();
  const yaPiezas = diseno.cifras.some(([, t]) => t === 'piezas'); // el diseño propio ya trae sus piezas
  const cifras = [...diseno.cifras, ...(yaPiezas ? [] : [[diseno.piezas.reduce((s, x) => s + x.cantidad, 0), 'piezas']]), [euros0(pl.total), `${etiquetaImporte(pl)} en ${pl.tienda.nombre}`]];
  return html`<dl class="c-kpis">${cifras.map(([v, t], i) => html`<div${i === cifras.length - 1 ? crudo(' class="es-destacada"') : ''}><dt>${t}</dt>${ddCifra(v)}</div>`)}</dl>`;
}

function editorFilas() {
  const p = paramsDe(st);
  const mats = Object.entries(MATERIALES);
  return html`<p class="c-nota">Medidas en milímetros. En listones solo cuenta el largo.</p>
    ${p.lista.map((x, i) => {
      const lineal = MATERIALES[x.material]?.tipo === 'lineal';
      return html`<fieldset class="c-fila" data-i="${i}">
        <legend class="c-fila__cab"><span class="c-letra" style="background:${colorPieza(letraPieza(i))}">${letraPieza(i)}</span>
          <input class="c-input c-fila__nombre" data-cambio="fila" data-f="nombre" value="${x.nombre}" placeholder="Nombre de la pieza" aria-label="Nombre de la pieza ${letraPieza(i)}" maxlength="60">
          ${boton({ texto: 'Quitar', tipo: 'texto', accion: 'quitar-fila', datos: { i }, icono: 'papelera', foco: `quitar-fila-${i}`, extra: `aria-label="Quitar pieza ${esc(x.nombre || letraPieza(i))}"` })}</legend>
        <label class="c-campo-mini c-campo-mini--ancho"><span>Material</span>
          <select data-cambio="fila" data-f="material">${mats.map(([k, m]) => html`<option value="${k}" ${k === x.material ? 'selected' : ''}>${m.nombre}</option>`)}</select></label>
        <div class="c-fila__medidas">
          <label class="c-campo-mini"><span>Largo (mm)</span><input data-cambio="fila" data-f="largo" type="number" inputmode="numeric" min="1" max="10000" value="${x.largo || ''}"></label>
          <label class="c-campo-mini" data-ancho ${lineal ? 'hidden' : ''}><span>Ancho (mm)</span><input data-cambio="fila" data-f="ancho" type="number" inputmode="numeric" min="1" max="10000" value="${x.ancho || ''}"></label>
          <label class="c-campo-mini"><span>Cantidad</span><input data-cambio="fila" data-f="cantidad" type="number" inputmode="numeric" min="1" max="500" value="${x.cantidad || 1}"></label>
        </div></fieldset>`;
    })}
    ${boton({ texto: 'Añadir pieza', tipo: 'secundario', accion: 'anadir-fila', icono: 'mas', foco: 'anadir-fila' })}`;
}

function medidasHtml() {
  const pl = plantillaDe(st), p = paramsDe(st);
  if (st.plantilla === 'medida') return editorFilas();
  return html`${pl.params.filter(d => d.tipo !== 'select').map(d => {
    const oculto = d.si ? !p[d.si] : false;
    if (d.tipo === 'bool') return interruptor({ k: d.k, label: d.label, valor: p[d.k], ayuda: d.ayuda, oculto, si: d.si || '' });
    return stepper({ k: d.k, label: d.label, valor: d.unidad === 'cm' ? p[d.k] / 10 : p[d.k], min: d.min, max: d.max, paso: d.paso, unidad: d.unidad, ayuda: d.ayuda, oculto, si: d.si || '' });
  })}`;
}

const zonas = {
  vista3d: () => contenido3D({ cotas: true }),
  ficha: fichaHtml,
  avisos: avisosHtml,
  material: materialHtml,
  resumen: resumenHtml,
  filas: editorFilas,
};

let tParam;
/** Valor guardado (en mm) que saldría de escribir `valor` en el campo, o null si no es un número válido. */
function guardadoPara(d, valor) {
  const v = Number(String(valor).replace(',', '.'));
  if (!Number.isFinite(v) || String(valor).trim() === '') return null;
  return Math.round((d.unidad === 'cm' ? 10 : 1) * Math.min(d.max, Math.max(d.min, v)));
}

/** Cambia una medida, la guarda y repinta solo lo que depende de ella. */
let tAnuncioParam;
function aplicarParam(k, valor, input, { anuncio = false } = {}) {
  const yaMarcado = progresoDe(st).hitos.ajustar;
  const r = cambiar(s => { marcarHito(s, 'ajustar'); return ponerParam(s, k, valor); }, { zonas: yaMarcado ? ZONAS_VIVAS : [...ZONAS_VIVAS, 'cabecera'], proyecto: true });
  if (input && r.valor !== null && input.type === 'number') input.value = r.valor;
  // El aviso se queda escrito junto al campo (el toast desaparece en segundos)
  const campo = document.querySelector(`.c-campo[data-k="${k}"]`);
  if (campo) {
    campo.querySelector('.c-campo__aviso')?.remove();
    const inp = campo.querySelector('input');
    const base = (inp?.getAttribute('aria-describedby') || '').split(' ').filter(x => x && x !== `p-${k}-av`);
    if (r.aviso) {
      const nodo = document.createElement('p');
      nodo.className = 'c-campo__aviso'; nodo.id = `p-${k}-av`; nodo.setAttribute('role', 'alert'); nodo.textContent = r.aviso;
      campo.appendChild(nodo);
      base.push(nodo.id);
    }
    inp?.setAttribute('aria-describedby', base.join(' '));
  }
  // Quien no ve la pantalla oye el valor que ha quedado y cómo cambia el total (esperando a que deje de tocar)
  if (anuncio) {
    window.clearTimeout(tAnuncioParam);
    tAnuncioParam = window.setTimeout(() => {
      const d = plantillaDe(st).params.find(x => x.k === k);
      if (!d) return;
      const v = paramsDe(st)[k], mostrado = d.unidad === 'cm' ? v / 10 : v;
      anunciar(`${d.label}: ${String(mostrado).replace('.', ',')} ${d.unidad}. ${etiquetaImporte(plan())} ${euros0(plan().total)}.`);
    }, 700);
  }
  const p = paramsDe(st);
  for (const el of $$('[data-si]')) if (el.dataset.si) el.hidden = !p[el.dataset.si];
}

export default {
  titulo: () => 'Elige y ajusta',
  pintar: () => {
    const p = paramsDe(st);
    const idea = porId(p.catalogo);
    return html`<h1 class="c-titulo-pantalla p-todo">Elige y ajusta</h1>
      <p class="c-nota p-todo">${idea?.desc || plantillaDe(st).sub}</p>
      <div class="p-col p-col--fija">
      <figure class="c-vista" data-zona="vista3d">${contenido3D({ cotas: true })}</figure>
      <section class="c-resumen" aria-label="Resumen" data-zona="resumen">${resumenHtml()}</section>
      <div class="c-ficha" data-zona="ficha">${fichaHtml()}</div>
      <div data-zona="avisos">${avisosHtml()}</div></div>
      <div class="p-col">
      <section class="c-bloque c-bloque--material" data-zona="material" data-retocar aria-labelledby="h-material">${materialHtml()}</section>
      <section class="c-bloque" aria-labelledby="h-medidas">
        <h2 class="c-bloque__titulo" id="h-medidas">${st.plantilla === 'medida' ? 'Tus piezas' : 'Medidas'}</h2>
        <div class="c-medidas" ${st.plantilla === 'medida' ? crudo('data-zona="filas"') : ''}>${medidasHtml()}</div>
        ${st.plantilla === 'diseno' ? boton({ texto: 'Editar piezas y formas', tipo: 'primario', href: '#/disenar', icono: 'lapiz', bloque: true })
          : html`${boton({ texto: st.plantilla === 'medida' ? 'Volver al ejemplo' : 'Volver a las medidas del ejemplo', tipo: 'texto', accion: 'restablecer', icono: 'atras', foco: 'restablecer' })}
          ${boton({ texto: 'Personalizar piezas y formas', tipo: 'texto', href: '#/disenar?nuevo=1', icono: 'lapiz' })}`}
      </section></div>`;
  },
  zonas,
  desmontar: () => { window.clearTimeout(tParam); window.clearTimeout(tAnuncioParam); },
  acciones: {
    'abrir-visor': verProyecto3D,
    paso: el => {
      const d = plantillaDe(st).params.find(x => x.k === el.dataset.k);
      const inp = document.getElementById(`p-${d.k}`);
      aplicarParam(d.k, Number(inp.value) + d.paso * Number(el.dataset.dir), inp, { anuncio: true });
    },
    // Al escribir se aplica en cuanto el número es válido (sin tocar el campo); al salir se ajusta a los límites.
    param: (el, ev) => {
      const d = plantillaDe(st).params.find(x => x.k === el.dataset.k);
      const nuevo = guardadoPara(d, el.value);
      if (ev.type === 'input') {
        window.clearTimeout(tParam);
        const v = Number(String(el.value).replace(',', '.'));
        if (nuevo !== null && v >= d.min && v <= d.max && nuevo !== paramsDe(st)[d.k]) tParam = window.setTimeout(() => aplicarParam(d.k, el.value, null), 200);
        return;
      }
      window.clearTimeout(tParam);
      if (nuevo !== null && nuevo === paramsDe(st)[d.k] && Number(el.value) === (d.unidad === 'cm' ? nuevo / 10 : nuevo)) return;
      aplicarParam(d.k, el.value, el, { anuncio: true });
    },
    'param-bool': el => aplicarParam(el.dataset.k, el.checked, el),
    material: el => { cambiar(s => ponerParam(s, 'tablero', el.dataset.id), { zonas: ZONAS_VIVAS, proyecto: true }); },
    restablecer: () => {
      cambiar(s => restablecer(s), { zonas: 'todo', proyecto: true });
      toast('Medidas del ejemplo');
    },
    'anadir-fila': () => {
      cambiar(s => anadirFila(s), { zonas: [...ZONAS_VIVAS, 'filas'], proyecto: true });
      const filas = $$('.c-fila'); filas[filas.length - 1]?.querySelector('input')?.focus();
    },
    'quitar-fila': el => {
      const i = Number(el.dataset.i);
      cambiar(s => quitarFila(s, i), { zonas: [...ZONAS_VIVAS, 'filas'], proyecto: true });
      // El botón desaparece con su fila: el foco pasa a la fila siguiente (o a la anterior, o a "Añadir pieza")
      const botones = $$('[data-accion="quitar-fila"]');
      (botones[i] || botones[botones.length - 1] || $('[data-foco="anadir-fila"]'))?.focus();
    },
    fila: el => {
      const fila = el.closest('[data-i]'), i = Number(fila.dataset.i), f = el.dataset.f;
      cambiar(s => ponerFila(s, i, f, el.value), { zonas: ZONAS_VIVAS, proyecto: true });
      const x = paramsDe(st).lista[i];
      if (el.tagName === 'INPUT') el.value = f === 'nombre' ? x.nombre : (x[f] || (f === 'cantidad' ? 1 : ''));
      if (f === 'material') fila.querySelector('[data-ancho]').hidden = MATERIALES[x.material]?.tipo === 'lineal';
    },
    // Aplica la medida que ahorra un tablero y deja el foco en su campo (el aviso desaparece al repintar)
    'ajuste-ahorro': el => {
      const { k, v } = el.dataset;
      aplicarParam(k, v, null, { anuncio: true });
      const inp = document.getElementById(`p-${k}`);
      if (inp) { inp.value = v; inp.focus(); }
      toast('Medida ajustada: un tablero menos');
    },
    'quitar-resalte': () => { mem.resaltar = null; cambiar(() => {}, { zonas: ['vista3d'] }); anunciar('Resalte quitado'); enfocarTitulo(); },
    'alternar-herr': el => { mem.herrAbierto = !el.parentElement.open; },
    ...accionesHerramientas(['ficha']),
  },
};
