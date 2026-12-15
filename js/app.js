import { PLANTILLAS, MATERIALES, textoCantos, letraPieza } from './model.js?v=12';
import { planTodas, mejorMezcla, euros } from './plan.js?v=12';
import { TIENDAS, FECHA_PRECIOS, enlaceBusqueda } from './precios.js?v=12';
import { CATALOGO, GRUPOS, porId, ficha, TEXTO_DIFICULTAD, textoHoras } from './catalogo.js?v=12';
import { ACABADOS, conAcabado, pesoMueble, transporte, consejoCoche, kgTexto } from './extras.js?v=12';
import { vista3D, dibujoTablero, dibujoListon, colorPieza } from './dibujo.js?v=12';

const CLAVE = 'despiece:v1';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const mm = n => `${Math.round(n)}`;
const copia = o => JSON.parse(JSON.stringify(o));

// ---------- Estado ----------
const tiene = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const acota = (v, min, max, def) => { v = Number(v); return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def; };
const LIM_PIEZA = { largo: 10000, ancho: 10000, cantidad: 500 };
/** Deja un proyecto dentro de los límites del formulario (venga de un enlace o de este móvil). */
function limpiar(pl, p) {
  for (const d of pl.params) {
    if (d.tipo === 'bool') p[d.k] = !!p[d.k];
    else if (d.tipo === 'select') { if (!d.opciones.some(o => o[0] === p[d.k])) p[d.k] = pl.defecto[d.k]; }
    else {
      const f = d.unidad === 'cm' ? 10 : 1;
      p[d.k] = Math.round(acota(p[d.k], d.min * f, d.max * f, pl.defecto[d.k]));
    }
  }
  if (Array.isArray(p.lista)) p.lista = p.lista.slice(0, 200).map(limpiarFila);
  p.nombre = String(p.nombre || pl.defecto.nombre).slice(0, 60);
  return p;
}
function limpiarFila(x) {
  return { nombre: String(x?.nombre || '').slice(0, 60), material: tiene(MATERIALES, x?.material) ? x.material : 'ply18',
    largo: Math.round(acota(x?.largo, 0, LIM_PIEZA.largo, 0)), ancho: Math.round(acota(x?.ancho, 0, LIM_PIEZA.ancho, 0)),
    cantidad: Math.round(acota(x?.cantidad, 1, LIM_PIEZA.cantidad, 1)) };
}
const limpiarRetal = r => ({ ...limpiarFila(r), cantidad: Math.round(acota(r?.cantidad, 1, 100, 1)) });
const estado = cargar();
function cargar() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { /* nada */ }
  const proyectos = {};
  for (const [id, pl] of Object.entries(PLANTILLAS)) {
    const guardado = (s.proyectos && s.proyectos[id]) || (id === 'banco' ? s.params : null) || {};
    proyectos[id] = { ...copia(pl.defecto), ...guardado };
    if (guardado.alto && !guardado.tablero && 'tablero' in pl.defecto) proyectos[id].tablero = 'ply18'; // proyectos de antes de elegir material
    limpiar(pl, proyectos[id]);
  }
  const st = {
    plantilla: tiene(PLANTILLAS, s.plantilla) ? s.plantilla : 'banco',
    proyectos,
    tienda: s.tienda || null,
    precios: s.precios || {},
    comprado: s.comprado || {},
    kerf: Math.round(acota(s.kerf, 0, 10, 4)),
    retales: Array.isArray(s.retales) ? s.retales.slice(0, 50).map(limpiarRetal) : [],
    acabado: ACABADOS.some(a => a[0] === s.acabado) ? s.acabado : 'no',
    guardados: Array.isArray(s.guardados) ? s.guardados : [],
    abierto: s.abierto || null,
    tab: 'diseno',
  };
  leerEnlace(st);
  return st;
}
// Un enlace compartido manda sobre lo guardado
function leerEnlace(st) {
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.has('l') && !h.has('t')) { // enlaces de la v1 (solo banco)
    st.plantilla = 'banco';
    const p = st.proyectos.banco;
    for (const [k, q] of [['largo', 'l'], ['fondo', 'f'], ['alto', 'a'], ['vuelo', 'v'], ['alturaRueda', 'r']])
      if (Number.isFinite(Number(h.get(q))) && h.has(q)) p[k] = Number(h.get(q));
    for (const [k, q] of [['ruedas', 'ru'], ['balda', 'b'], ['centrales', 'c']]) if (h.has(q)) p[k] = h.get(q) === '1';
    limpiar(PLANTILLAS.banco, p);
    return;
  }
  const t = h.get('t');
  if (!tiene(PLANTILLAS, t)) return;
  st.plantilla = t;
  const pl = PLANTILLAS[t], p = st.proyectos[t];
  if (h.has('c')) p.catalogo = h.get('c'); else delete p.catalogo;
  p.nombre = (h.get('n') || pl.defecto.nombre).slice(0, 60);
  for (const d of pl.params) {
    if (!h.has(d.k)) continue;
    if (d.tipo === 'bool') p[d.k] = h.get(d.k) === '1';
    else if (d.tipo === 'select') { if (d.opciones.some(o => o[0] === h.get(d.k))) p[d.k] = h.get(d.k); }
    else { const v = Number(h.get(d.k)); if (Number.isFinite(v)) p[d.k] = v; }
  }
  if (t === 'medida' && h.has('d')) {
    try {
      const lista = JSON.parse(h.get('d'));
      if (Array.isArray(lista)) p.lista = lista.slice(0, 60).filter(Array.isArray).map(x => ({ nombre: x[0], material: x[1], largo: x[2], ancho: x[3], cantidad: x[4] }));
    } catch { /* enlace roto */ }
  }
  limpiar(pl, p);
}
function guardar() {
  const { plantilla, proyectos, tienda, precios, comprado, kerf, guardados, abierto, retales, acabado } = estado;
  try { localStorage.setItem(CLAVE, JSON.stringify({ plantilla, proyectos, tienda, precios, comprado, kerf, guardados, abierto, retales, acabado })); }
  catch { aviso('No se pudo guardar en este navegador'); }
}
const params = () => estado.proyectos[estado.plantilla];
const plantilla = () => PLANTILLAS[estado.plantilla];
function hashActual() {
  const p = params();
  const h = new URLSearchParams({ t: estado.plantilla });
  if (p.catalogo) h.set('c', p.catalogo);
  if (p.nombre && p.nombre !== plantilla().defecto.nombre) h.set('n', p.nombre);
  for (const d of plantilla().params) h.set(d.k, d.tipo === 'bool' ? (p[d.k] ? 1 : 0) : p[d.k]);
  if (estado.plantilla === 'medida') h.set('d', JSON.stringify(p.lista.map(x => [x.nombre, x.material, x.largo, x.ancho, x.cantidad])));
  return h.toString();
}
const enlaceCompartir = () => `${location.origin}${location.pathname}#${hashActual()}`;

// ---------- Cálculo ----------
let diseno, planes, resaltar = null;
function calcular() {
  diseno = conAcabado(plantilla().fn(params()), estado.acabado);
  planes = planTodas(diseno, { kerf: estado.kerf, precios: estado.precios, retales: estado.retales });
  if (!estado.tienda || !planes.some(p => p.tienda.id === estado.tienda)) {
    estado.tienda = [...planes].sort((a, b) => a.total - b.total)[0].tienda.id;
  }
}
const planActual = () => planes.find(p => p.tienda.id === estado.tienda);

// ---------- Pintado ----------
function pintarTodo() {
  calcular();
  pintarDiseno();
  pintarDespiece();
  pintarCortes();
  pintarCompra();
  $('#total-tab').textContent = euros(planActual().total).replace(/,\d\d\s/, ' ');
}

function pintarVista() {
  const v = $('#vista');
  v.hidden = !diseno.cajas.length;
  if (!diseno.cajas.length) { v.innerHTML = ''; return; }
  v.innerHTML = vista3D(diseno.cajas, { resaltar, etiqueta: `Dibujo 3D de ${params().nombre}` }) +
    (resaltar ? `<button type="button" class="btn-sec quitar-resalte">Ver todo</button>` : '');
}

function formulario() {
  const pl = plantilla();
  if (estado.plantilla === 'medida') return editorMedida();
  return pl.params.map(d => {
    if (d.tipo === 'select') return `<label class="campo seleccion" data-k="${d.k}"><span>${esc(d.label)}</span>
      <select name="${d.k}">${d.opciones.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select>
      <small class="ayuda-sel"></small></label>`;
    if (d.tipo === 'bool') return `<label class="campo interruptor" data-k="${d.k}">
      <span>${esc(d.label)}</span><input type="checkbox" name="${d.k}" role="switch">
      ${d.ayuda ? `<small>${esc(d.ayuda)}</small>` : ''}</label>`;
    const id = `p-${d.k}`;
    return `<div class="campo" data-k="${d.k}"><label for="${id}">${esc(d.label)}</label>
      <span class="entrada" role="group" aria-label="${esc(d.label)}"><button type="button" class="menos" aria-label="Reducir ${esc(d.label)}">−</button>
      <input id="${id}" name="${d.k}" type="number" inputmode="decimal" min="${d.min}" max="${d.max}" step="${d.paso}" aria-describedby="${id}-u${d.ayuda ? ` ${id}-h` : ''}">
      <span class="unidad" id="${id}-u">${d.unidad}</span><button type="button" class="mas" aria-label="Aumentar ${esc(d.label)}">+</button></span>
      ${d.ayuda ? `<small id="${id}-h">${esc(d.ayuda)}</small>` : ''}</div>`;
  }).join('') + `<button type="button" class="btn-sec" id="restablecer">Volver a las medidas del ejemplo</button>`;
}

function editorMedida() {
  const opciones = sel => Object.entries(MATERIALES).map(([k, m]) =>
    `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(m.nombre)}</option>`).join('');
  return `<p class="nota">Medidas en milímetros. En listones solo cuenta el largo.</p>` +
    params().lista.map((x, i) => {
      const lineal = MATERIALES[x.material]?.tipo === 'lineal';
      return `<fieldset class="medida-fila" data-i="${i}">
        <legend><span class="letra" style="background:${colorPieza(letraPieza(i))}">${letraPieza(i)}</span>
          <input class="m-nombre" data-f="nombre" value="${esc(x.nombre)}" placeholder="Nombre de la pieza" aria-label="Nombre de la pieza">
          <button type="button" class="borrar" data-borrar="${i}" aria-label="Quitar pieza">✕</button></legend>
        <select data-f="material" aria-label="Material">${opciones(x.material)}</select>
        <div class="m-dims">
          <label>Largo<input data-f="largo" type="number" inputmode="numeric" min="1" max="10000" value="${x.largo || ''}"></label>
          <label ${lineal ? 'hidden' : ''}>Ancho<input data-f="ancho" type="number" inputmode="numeric" min="1" max="10000" value="${x.ancho || ''}"></label>
          <label>Cantidad<input data-f="cantidad" type="number" inputmode="numeric" min="1" max="500" value="${x.cantidad || 1}"></label>
        </div></fieldset>`;
    }).join('') +
    `<button type="button" class="btn" id="anadir-pieza">Añadir pieza</button>
     <button type="button" class="btn-sec" id="restablecer">Volver al ejemplo</button>`;
}

function pintarDiseno() {
  const pl = plantilla();
  $('#titulo-proyecto').textContent = params().nombre;
  $('#sub-proyecto').textContent = porId(params().catalogo)?.desc || pl.sub;
  pintarFicha();
  pintarVista();
  $('#avisos').innerHTML = diseno.avisos.map(a => `<div class="aviso">${esc(a)}</div>`).join('');
  const p = params();
  const f = $('#form-params');
  const clave = estado.plantilla === 'medida' ? `medida-${p.lista.length}-${p.lista.map(x => x.material).join()}` : estado.plantilla;
  if (f.dataset.hecho !== clave) { f.innerHTML = formulario(); f.dataset.hecho = clave; }
  preciosMaterial(pl, p, f);
  for (const d of pl.params) {
    const el = f.elements[d.k];
    if (d.tipo === 'bool') el.checked = !!p[d.k];
    else if (d.tipo === 'select') { el.value = p[d.k]; f.querySelector(`[data-k="${d.k}"] .ayuda-sel`).textContent = (d.opciones.find(o => o[0] === p[d.k]) || [])[2] || ''; }
    else if (document.activeElement !== el) el.value = d.unidad === 'cm' ? p[d.k] / 10 : p[d.k];
    const lab = f.querySelector(`[data-k="${d.k}"]`);
    lab.hidden = d.si ? !p[d.si] : false;
  }
  const plan = planActual();
  const cifras = [...diseno.cifras, [diseno.piezas.reduce((s, x) => s + x.cantidad, 0), 'piezas'],
    [euros(plan.total), `en ${plan.tienda.nombre}`]];
  $('#resumen-diseno').innerHTML = `
    <div class="cifras">${cifras.map(([v, t]) => `<div><b>${esc(v)}</b><span>${esc(t)}</span></div>`).join('')}</div>
    <button type="button" class="btn" data-ir="compra">Ver la lista de la compra</button>`;
}

// Precio del mueble con cada material, para comparar sin tener que probarlos uno a uno
const cachePrecioMat = new Map();
function preciosMaterial(pl, p, f) {
  const d = pl.params.find(x => x.k === 'tablero' && x.tipo === 'select');
  if (!d) return;
  const sel = f.elements.tablero;
  for (const opt of sel.options) {
    const clave = JSON.stringify([estado.plantilla, { ...p, tablero: opt.value, nombre: 0 }, estado.precios, estado.kerf]);
    if (!cachePrecioMat.has(clave)) {
      const dis = pl.fn({ ...p, tablero: opt.value });
      cachePrecioMat.set(clave, Math.min(...planTodas(dis, { kerf: estado.kerf, precios: estado.precios }).map(x => x.total)));
    }
    const nombre = (d.opciones.find(o => o[0] === opt.value) || [])[1] || opt.value;
    opt.textContent = `${nombre} · desde ${euros(cachePrecioMat.get(clave)).replace(/,\d\d\s/, ' ')}`;
  }
}

function pintarFicha() {
  const f = ficha(estado.plantilla, params(), diseno, planActual());
  const her = f.herramientas;
  $('#ficha').innerHTML = `<div class="ficha-datos">
      ${f.dificultad ? `<span class="dif d${f.dificultad}" title="Dificultad"><i></i><i></i><i></i> ${TEXTO_DIFICULTAD[f.dificultad]}</span>` : ''}
      <span><span aria-hidden="true">⏱</span> ${esc(textoHoras(f.horas))}</span>
      <span><span aria-hidden="true">⚖</span> ${esc(kgTexto(pesoMueble(diseno)))} montado</span></div>
    <details class="herramientas"><summary>Herramientas que necesitas (${her.length})</summary>
      <h4>Las básicas</h4><ul>${f.basicas.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
      ${f.extra.length ? `<h4>Además, para este proyecto</h4><ul>${f.extra.map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
      <p class="nota">Los cortes rectos los hace la tienda: no necesitas sierra para ellos.</p></details>`;
}

// ---------- Catálogo ----------
const costeCatalogo = new Map();
function costeDesde(c) {
  const clave = c.id + JSON.stringify(estado.precios);
  if (!costeCatalogo.has(clave)) {
    const pl = PLANTILLAS[c.plantilla];
    const d = pl.fn({ ...copia(pl.defecto), ...copia(c.params) });
    costeCatalogo.set(clave, Math.min(...planTodas(d, { kerf: estado.kerf, precios: estado.precios }).map(p => p.total)));
  }
  return costeCatalogo.get(clave);
}
function pintarCatalogo() {
  const actual = params().catalogo;
  $('#lista-catalogo').innerHTML = GRUPOS.map(([g, titulo]) => `<h3>${esc(titulo)}</h3><div class="catalogo">` +
    CATALOGO.filter(c => c.grupo === g).map(c => {
      const pl = PLANTILLAS[c.plantilla];
      const d = pl.fn({ ...copia(pl.defecto), ...copia(c.params) });
      const fi = ficha(c.plantilla, { ...pl.defecto, ...c.params }, d, null);
      return `<button type="button" class="ficha-cat${c.id === actual ? ' actual' : ''}" data-catalogo="${c.id}">
        <span class="mini">${d.cajas.length ? vista3D(d.cajas, { decorativo: true }) : '<span class="mini-vacio" aria-hidden="true">✎</span>'}</span>
        <span class="txt"><b>${esc(c.nombre)}</b><small>${esc(c.desc)}</small>
        <span class="meta">${fi.dificultad ? `<span class="dif d${fi.dificultad}"><i></i><i></i><i></i> ${TEXTO_DIFICULTAD[fi.dificultad]}</span>` : ''}
        ${c.plantilla === 'medida' ? '' : `<span>desde ${euros(costeDesde(c)).replace(/,\d\d\s/, ' ')}</span>`}</span></span></button>`;
    }).join('') + '</div>').join('');
}
function elegirCatalogo(id) {
  const c = porId(id); if (!c) return;
  const pl = PLANTILLAS[c.plantilla];
  estado.plantilla = c.plantilla;
  if (c.plantilla !== 'medida' || !estado.proyectos.medida?.lista?.length)
    estado.proyectos[c.plantilla] = { ...copia(pl.defecto), ...copia(c.params), nombre: c.nombre };
  estado.proyectos[c.plantilla].catalogo = c.id;
  estado.abierto = null; resaltar = null;
  $('#dlg-catalogo').close(); cambiado(); irA('diseno'); scrollTo(0, 0); aviso(c.nombre);
}

function pintarDespiece() {
  const porMat = {};
  for (const pz of diseno.piezas) (porMat[pz.material] ||= []).push(pz);
  $('#lista-piezas').innerHTML = Object.entries(porMat).map(([mat, piezas]) => `
    <h2>${esc(MATERIALES[mat].nombre)}</h2>
    <div class="tarjeta lista">${piezas.map(pz => `
      <button type="button" class="pieza" data-pieza="${pz.id}" aria-pressed="${resaltar === pz.id}">
        <span class="letra" style="background:${colorPieza(pz.id)}">${pz.id}</span>
        <span class="info"><b>${esc(pz.nombre)} <span class="cant">×${pz.cantidad}</span></b>
          <span class="medida">${pz.ancho ? `${mm(pz.largo)} × ${mm(pz.ancho)} mm` : `${mm(pz.largo)} mm de largo`}</span>
          ${pz.cantos ? `<small class="canto">${esc(textoCantos(pz.cantos))}</small>` : ''}
          ${pz.nota ? `<small>${esc(pz.nota)}</small>` : ''}</span>
      </button>`).join('')}
    </div>`).join('') || '<p class="nota">Todavía no hay piezas.</p>';
  $('#bloque-herrajes').hidden = !diseno.herrajes.length;
  $('#lista-herrajes').innerHTML = diseno.herrajes.map(h =>
    `<div class="fila"><span>${esc(h.nombre)}</span><b>${h.cantidad}${h.unidad === 'm' ? ' m' : ''}</b></div>`).join('');
  $('#etiquetas').innerHTML = etiquetas();
  $('#bloque-pasos').hidden = !diseno.pasos.length;
  $('#pasos').innerHTML = diseno.pasos.map(t => `<li>${esc(t)}</li>`).join('');
}

function chips(contenedor, onSel) {
  $(contenedor).innerHTML = planes.map(p => `
    <button type="button" aria-pressed="${p.tienda.id === estado.tienda}" data-tienda="${p.tienda.id}">
      <span class="punto" style="background:${p.tienda.color}"></span>${esc(p.tienda.nombre)}</button>`).join('');
}

function textoCortes(pl) {
  const out = [`${params().nombre} · cortes para ${pl.tienda.nombre}`, ''];
  for (const m of pl.materiales) {
    if (!m.prod) continue;
    if (m.tipo === 'tablero') {
      m.tableros.forEach((t, i) => {
        out.push(`${m.prod.nombre} — tablero ${i + 1} de ${m.tableros.length}`);
        out.push(`Piezas: ${t.placements.map(p => `${p.label} ${p.rotated ? p.h : p.w}×${p.rotated ? p.w : p.h}`).join(', ')}`);
        t.cuts.forEach((c, j) => out.push(`  ${j + 1}. ${frase(c)}`));
        out.push('');
      });
    } else {
      out.push(`${m.prod.nombre} — ${m.barras.length} listones`);
      m.barras.forEach((b, i) => out.push(`  Listón ${i + 1}: ${b.cuts.map(c => `${c.label} ${c.len}`).join(' · ')} (sobran ${b.waste} mm)`));
      out.push('');
    }
  }
  out.push('Medidas en mm.');
  return out.join('\n');
}
const frase = c => c.axis === 'x'
  ? `Trozo de ${c.piece.w}×${c.piece.h}: corte transversal a ${c.offset} mm`
  : `Trozo de ${c.piece.w}×${c.piece.h}: corte longitudinal a ${c.offset} mm`;

function pintarCortes() {
  chips('#chips-cortes');
  const pl = planActual();
  $('#kerf').value = estado.kerf;
  const bloques = pl.materiales.map(m => {
    const ret = (m.retales || []).length ? `<div class="retales-usados"><h3>De tus retales (los cortas tú en casa)</h3>${m.retales.map((r, i) => m.tipo === 'tablero'
      ? `<figure>${dibujoTablero(r.sheet, r.placements)}<figcaption>Retal ${i + 1} de ${r.sheet.w}×${r.sheet.h} mm: ${r.placements.map(x => x.label).join(', ')}</figcaption></figure>`
      : `<div class="barra"><div class="barra-tit">Retal de ${r.largo} mm<span>sobran ${r.waste} mm</span></div>${dibujoListon(r.largo, r.cortes)}
         <div class="barra-pie">${r.cortes.map(c => `${c.label}: ${c.len}`).join(' · ')}</div></div>`).join('')}</div>` : '';
    if (!m.prod) return `<div class="tarjeta"><h2>${esc(m.info.nombre)}</h2><p class="nota">No hay que comprar: todo sale de tus retales.</p>${ret}</div>`;
    if (m.tipo === 'tablero') {
      return `<div class="tarjeta"><h2>${esc(m.info.nombre)}</h2>${ret}
        <p class="nota">${esc(m.prod.nombre)} · ${m.sheet.w}×${m.sheet.h} mm · ${m.tableros.length} ${m.tableros.length === 1 ? 'tablero' : 'tableros'}</p>
        ${m.tableros.map((t, i) => {
          const apr = Math.round(100 * t.usedArea / (m.sheet.w * m.sheet.h));
          return `<figure>${dibujoTablero(m.sheet, t.placements)}
          <figcaption>Tablero ${i + 1}: se aprovecha el ${apr} %. ${apr < 60 ? 'El sobrante es grande: guárdalo para otro proyecto o pide que te lo corten en trozos manejables.' : ''}</figcaption></figure>
          <details class="cortes"><summary>Orden de cortes (${t.cuts.length})</summary><ol>${t.cuts.map(c => `<li>${esc(frase(c))}</li>`).join('')}</ol></details>`;
        }).join('')}</div>`;
    }
    return `<div class="tarjeta"><h2>${esc(m.info.nombre)}</h2>${ret}
      <p class="nota">${esc(m.prod.nombre)} · ${m.barras.length} listones de ${m.stock / 1000} m</p>
      ${m.barras.map((b, i) => `<div class="barra"><div class="barra-tit">Listón ${i + 1}<span>sobran ${b.waste} mm</span></div>
        ${dibujoListon(m.stock, b.cuts)}
        <div class="barra-pie">${b.cuts.map(c => `${c.label}: ${c.len}`).join(' · ')}</div></div>`).join('')}
      </div>`;
  });
  $('#planos').innerHTML = (pl.avisos.length ? pl.avisos.map(a => `<div class="aviso">${esc(a)}</div>`).join('') : '') +
    bloques.join('') + editorRetales() + `
    <div class="tarjeta">
      <h2>Para el mostrador de corte</h2>
      <p class="nota">Lleva esta lista a la tienda o enséñala en el móvil. ${pl.cortes} cortes en total. ${esc(pl.tienda.corte.nota)}</p>
      <pre id="texto-cortes">${esc(textoCortes(pl))}</pre>
      <div class="botones"><button type="button" class="btn" id="copiar-cortes">Copiar lista</button>
      <button type="button" class="btn-sec" id="imprimir">PDF</button></div>
    </div>`;
}

function editorRetales() {
  const mats = Object.entries(MATERIALES);
  return `<div class="tarjeta" id="bloque-retales"><h2>Tus retales</h2>
    <p class="nota">Apunta los trozos que ya tienes en el taller. Se usan primero y solo compras lo que falta. Se guardan para todos tus proyectos.</p>
    ${estado.retales.map((r, i) => `<fieldset class="medida-fila retal" data-r="${i}">
      <select data-rf="material" aria-label="Material del retal">${mats.map(([k, m]) => `<option value="${k}" ${k === r.material ? 'selected' : ''}>${esc(m.nombre)}</option>`).join('')}</select>
      <div class="m-dims">
        <label>Largo<input data-rf="largo" type="number" inputmode="numeric" min="1" max="10000" value="${r.largo || ''}"></label>
        <label ${MATERIALES[r.material]?.tipo === 'lineal' ? 'hidden' : ''}>Ancho<input data-rf="ancho" type="number" inputmode="numeric" min="1" max="10000" value="${r.ancho || ''}"></label>
        <label>Cantidad<input data-rf="cantidad" type="number" inputmode="numeric" min="1" max="100" value="${r.cantidad || 1}"></label>
      </div>
      <button type="button" class="btn-sec" data-borrar-retal="${i}">Quitar</button></fieldset>`).join('')}
    <button type="button" class="btn-sec" id="anadir-retal">Añadir un retal</button>
    ${retalesCasa()}</div>`;
}
function retalesCasa() {
  const n = planActual().cortesCasa;
  return n ? `<p class="nota">Con tus retales te tocan ${n} cortes en casa (sierra de calar o circular).</p>` : '';
}

function etiquetas() {
  const nombre = params().nombre;
  const out = [];
  for (const pz of diseno.piezas) for (let i = 1; i <= pz.cantidad; i++) {
    out.push(`<div class="etiqueta"><span class="letra" style="background:${colorPieza(pz.id)}">${esc(pz.cantidad > 1 ? pz.id + i : pz.id)}</span>
      <div><b>${esc(pz.nombre)}</b> <span>${i}/${pz.cantidad}</span><br>
      ${pz.ancho ? `${mm(pz.largo)} × ${mm(pz.ancho)} mm` : `${mm(pz.largo)} mm`} · ${esc(MATERIALES[pz.material].nombre)}
      ${pz.cantos ? `<br><small>${esc(textoCantos(pz.cantos))}</small>` : ''}<br><small>${esc(nombre)}</small></div></div>`);
  }
  return out.join('');
}
function imprimirEtiquetas() {
  document.body.classList.add('modo-etiquetas');
  window.addEventListener('afterprint', () => document.body.classList.remove('modo-etiquetas'), { once: true });
  window.print();
}

function pintarCompra() {
  const pl = planActual();
  const minTotal = Math.min(...planes.map(p => p.total));
  const mezcla = mejorMezcla(planes);
  $('#nota-precios').innerHTML = `Precios con IVA consultados en ${FECHA_PRECIOS}. Los marcados como <span class="sello estimado">aprox.</span> no se han podido comprobar en la web: toca el precio para corregirlo.`;
  const ahorro = minTotal - mezcla.total;
  $('#comparativa').innerHTML = `<div class="comparativa">${planes.map(p => `
    <button type="button" class="tienda ${p.tienda.id === estado.tienda ? 'activa' : ''}" aria-pressed="${p.tienda.id === estado.tienda}" data-tienda="${p.tienda.id}" style="--c:${p.tienda.color}">
      <span class="nombre">${esc(p.tienda.nombre)}</span>
      <b>${euros(p.total)}</b>
      ${p.total === minTotal ? '<span class="sello barato">Más barato</span>' : `<small>+${euros(p.total - minTotal)}</small>`}
      ${p.margen >= 1 ? `<small class="margen">±${Math.round(p.margen)} €</small>` : ''}
    </button>`).join('')}</div>
    ${mezcla.tiendas.length > 1 && ahorro >= 5 ? `<details class="tarjeta mezcla"><summary>Comprando en varias tiendas: <b>${euros(mezcla.total)}</b> (ahorras ${euros(ahorro)})</summary>
      <ul>${mezcla.elegidas.map(e => `<li><span>${esc(e.linea.nombre)} ×${e.linea.cantidad}</span><span>${esc(e.tienda.nombre)} · ${euros(e.linea.subtotal)}</span></li>`).join('')}</ul></details>` : ''}`;
  chips('#chips-compra');
  $('#chips-acabado').innerHTML = ACABADOS.map(([id, t]) =>
    `<button type="button" aria-pressed="${id === estado.acabado}" data-acabado="${id}">${esc(t)}</button>`).join('');
  const tr = transporte(pl);
  $('#transporte').innerHTML = tr.kg ? `<h2>Para llevarlo a casa</h2>
    <div class="cifras"><div><b>${esc(kgTexto(tr.kg))}</b><span>de material a cargar</span></div>
    <div><b>${(tr.largo / 1000).toFixed(2).replace('.', ',')} m</b><span>la pieza más larga</span></div></div>
    <p class="nota">${esc(consejoCoche(tr.largo))} Si no tienes coche, pregunta por el envío a domicilio.${tr.sobrante > Math.max(tr.largo, 1000) ? ` El sobrante más largo mide ${(tr.sobrante / 1000).toFixed(2).replace('.', ',')} m: pide que te lo corten en trozos que te quepan.` : ''}${tr.tableroMasPesado > 25 ? ` Un tablero entero pesa ${esc(kgTexto(tr.tableroMasPesado))}: pide ayuda para cargarlo o que te lo corten antes de moverlo.` : ''}</p>` : '';
  $('#transporte').hidden = !tr.kg;
  const comp = estado.comprado[pl.tienda.id] || {};
  const faltan = pl.avisos.filter(a => /no cabe|más larga|No hay precio/.test(a));
  $('#lista-compra').innerHTML = (faltan.length ? `<div class="aviso grave" role="alert"><b>Lista incompleta:</b> ${faltan.map(esc).join(' ')} Esas piezas no están en el total.</div>` : '') +
    `<div class="tarjeta lista-compra">
    ${pl.lineas.filter(l => l.cantidad > 0).map(l => {
      const prod = l.prod;
      const url = prod.url || enlaceBusqueda(pl.tienda, prod.q || prod.nombre);
      return `<div class="linea ${comp[l.mat] ? 'hecha' : ''}">
        <input type="checkbox" data-comprado="${l.mat}" ${comp[l.mat] ? 'checked' : ''} aria-label="Ya lo tengo: ${esc(l.nombre)}">
        <div class="desc"><b>${l.cantidad} ${l.unidad === 'ud' ? '×' : l.cantidad === 1 ? l.unidad : l.unidad + 's'} ${esc(l.nombre)}</b>
          ${l.necesita && l.unidad !== 'ud' ? `<small>Necesitas ${l.necesita} ${l.necesitaUnidad}.</small>` : ''}
          ${prod.nota ? `<small>${esc(prod.nota)}</small>` : ''}
          <a href="${esc(url)}" target="_blank" rel="noopener">${prod.url ? 'Ver en la web' : 'Buscar en la web'}</a></div>
        <div class="precio"><button type="button" class="editar-precio" data-mat="${l.mat}" data-nombre="${esc(l.nombre)}" aria-label="${euros(prod.precio)}, ${prod.editado ? 'precio puesto por ti' : prod.estado === 'web' ? 'precio visto en la web' : 'precio aproximado'}. Cambiar precio de ${esc(l.nombre)}">${euros(prod.precio)}</button>
          <span class="sello ${prod.estado === 'web' && !prod.editado ? 'web' : prod.editado ? 'tuyo' : 'estimado'}" aria-hidden="true">${prod.editado ? 'tuyo' : prod.estado === 'web' ? 'web' : 'aprox.'}</span>
          <b>${euros(l.subtotal)}</b></div>
      </div>`;
    }).join('')}
    <div class="linea">
      <span></span><div class="desc"><b>${pl.cortes} cortes en tienda</b><small>${esc(pl.tienda.corte.nota)}</small></div>
      <div class="precio"><button type="button" class="editar-precio" data-mat="corte" data-nombre="el corte" aria-label="${euros(pl.precioCorte)} por corte. Cambiar precio del corte">${euros(pl.precioCorte)}/corte</button>
      <b>${euros(pl.costeCortes)}</b></div>
    </div>
    <div class="total"><span>Total en ${esc(pl.tienda.nombre)}</span><b>${euros(pl.total)}</b></div>
    <div class="fiabilidad">
      <div class="barra-fiab" role="img" aria-label="${Math.round(100 * pl.seguro / (pl.total || 1))} % del total con precio visto en la web">
        <span style="width:${(100 * pl.seguro / (pl.total || 1)).toFixed(1)}%"></span></div>
      <p><b>${euros(pl.seguro)}</b> con precio visto en la web o puesto por ti.
      ${pl.aprox >= 0.5 ? `<b>${euros(pl.aprox)}</b> es aproximado: el total puede ir de <b>${euros(pl.total - pl.margen)}</b> a <b>${euros(pl.total + pl.margen)}</b>.` : 'Todo el total está confirmado.'}</p>
    </div>
  </div>
  <div class="botones"><button type="button" class="btn" id="copiar-compra">Copiar lista</button>
    <button type="button" class="btn-sec" id="pdf">PDF del proyecto</button></div>
  <p class="nota">No incluye herramientas ni transporte.${estado.acabado === 'no' ? ' Si vas a barnizar o pintar, elige el acabado arriba y se añade a la lista.' : ''}${estado.retales.length ? ' Ya descuenta lo que sale de tus retales.' : ''}</p>
  ${Object.keys(estado.precios).length ? '<button type="button" class="btn-sec" id="reset-precios">Volver a los precios originales</button>' : ''}`;
}

// ---------- Proyectos guardados ----------
const fecha = ms => new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
function pintarProyectos() {
  $('#nombre-proyecto').value = params().nombre;
  const abierto = estado.guardados.find(g => g.id === estado.abierto && g.plantilla === estado.plantilla);
  $('#guardar-proyecto').textContent = 'Guardar';
  const lista = [...estado.guardados].sort((a, b) => b.fecha - a.fecha);
  $('#lista-proyectos').innerHTML = lista.length ? `<h3>Guardados</h3><ul class="proyectos">${lista.map(g => `
    <li class="${g.id === estado.abierto ? 'actual' : ''}"><div><b>${esc(g.params.nombre)}</b>
      <small>${esc(PLANTILLAS[g.plantilla]?.nombre || '')} · ${fecha(g.fecha)}${g.total != null ? ` · ${euros(g.total)}` : ''}</small></div>
      <button type="button" class="btn-sec" data-abrir="${g.id}">Abrir</button>
      <button type="button" class="borrar" data-borrar-proyecto="${g.id}" aria-label="Borrar ${esc(g.params.nombre)}">✕</button></li>`).join('')}</ul>`
    : '<p class="nota">Aún no has guardado ningún proyecto.</p>';
}
function guardarProyecto() {
  const nombre = $('#nombre-proyecto').value.trim() || PLANTILLAS[estado.plantilla].defecto.nombre;
  params().nombre = nombre;
  const snap = { plantilla: estado.plantilla, params: copia(params()), fecha: Date.now(), total: planActual().total };
  const i = estado.guardados.findIndex(g => g.id === estado.abierto && g.plantilla === estado.plantilla);
  if (i >= 0) estado.guardados[i] = { ...estado.guardados[i], ...snap };
  else { const id = 'p' + Date.now().toString(36); estado.guardados.push({ id, ...snap }); estado.abierto = id; }
  guardar(); pintarTodo(); pintarProyectos(); aviso('Proyecto guardado');
}

// ---------- Interacción ----------
function irA(tab) {
  estado.tab = tab;
  for (const s of document.querySelectorAll('.tab')) s.hidden = s.id !== `tab-${tab}`;
  for (const b of document.querySelectorAll('.pestanas button')) {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }
  window.scrollTo({ top: 0 });
  const h = document.querySelector(`#tab-${tab} h1`);
  if (h && document.activeElement?.closest('.pestanas')) h.focus({ preventScroll: true });
  if (h) document.title = `${h.textContent} · Despiece`;
}

function aviso(txt) {
  // Dentro de un diálogo abierto, el resto de la página es inerte: el aviso va a la zona del diálogo
  const dlg = document.querySelector('dialog[open] .sr-aviso');
  if (dlg) { dlg.textContent = ''; requestAnimationFrame(() => { dlg.textContent = txt; }); }
  const t = $('#aviso-flotante');
  t.textContent = ''; requestAnimationFrame(() => { t.textContent = txt; });
  t.classList.add('ver');
  clearTimeout(aviso.t); aviso.t = setTimeout(() => { t.classList.remove('ver'); t.textContent = ''; }, 3500);
}

function cambiado() {
  guardar();
  history.replaceState(null, '', '#' + hashActual());
  pintarTodo();
}

function setParam(k, valor) {
  const d = plantilla().params.find(x => x.k === k);
  if (d.tipo === 'bool') params()[k] = !!valor;
  else if (d.tipo === 'select') { if (d.opciones.some(o => o[0] === valor)) params()[k] = valor; }
  else {
    let v = Number(String(valor).replace(',', '.'));
    if (!Number.isFinite(v)) return;
    const lim = Math.min(d.max, Math.max(d.min, v));
    if (lim !== v) { aviso(`${d.label}: entre ${d.min} y ${d.max} ${d.unidad}`); const el = $(`#p-${k}`); if (el) el.value = lim; }
    params()[k] = Math.round(d.unidad === 'cm' ? lim * 10 : lim);
  }
  guardar();
  history.replaceState(null, '', '#' + hashActual());
  pintarTodo();
}

document.addEventListener('click', async e => {
  const t = e.target.closest('button, [data-ir]');
  if (!t) return;
  if (t.dataset.tab) return irA(t.dataset.tab);
  if (t.dataset.ir) return irA(t.dataset.ir);
  if (t.dataset.tienda) {
    const grupo = t.parentElement?.id || '';
    estado.tienda = t.dataset.tienda; guardar(); pintarTodo();
    (grupo ? $(`#${grupo} [data-tienda="${estado.tienda}"]`) : $(`.tienda[data-tienda="${estado.tienda}"]`))?.focus();
    return;
  }
  if (t.dataset.pieza) {
    resaltar = resaltar === t.dataset.pieza ? null : t.dataset.pieza;
    pintarDespiece(); pintarVista();
    if (resaltar) { irA('diseno'); }
    return;
  }
  if (t.classList.contains('quitar-resalte')) { resaltar = null; pintarVista(); pintarDespiece(); return; }
  if (t.classList.contains('mas') || t.classList.contains('menos')) {
    const lab = t.closest('[data-k]'); const k = lab.dataset.k;
    const d = plantilla().params.find(x => x.k === k);
    const inp = lab.querySelector('input');
    const v = Number(inp.value) + (t.classList.contains('mas') ? d.paso : -d.paso);
    setParam(k, v);
    return;
  }
  if (t.id === 'restablecer') { estado.proyectos[estado.plantilla] = copia(plantilla().defecto); cambiado(); aviso('Medidas del ejemplo'); return; }
  if (t.dataset.plantilla) { estado.plantilla = t.dataset.plantilla; resaltar = null; cambiado(); return; }
  if (t.id === 'anadir-pieza') { params().lista.push({ nombre: '', material: 'ply18', largo: 0, ancho: 0, cantidad: 1 }); cambiado();
    const filas = document.querySelectorAll('.medida-fila'); filas[filas.length - 1]?.querySelector('input')?.focus(); return; }
  if (t.dataset.borrar) { params().lista.splice(Number(t.dataset.borrar), 1); cambiado(); return; }
  if (t.id === 'reset-precios') { estado.precios = {}; guardar(); pintarTodo(); aviso('Precios originales'); return; }
  if (t.classList.contains('editar-precio')) {
    const mat = t.dataset.mat; const pl = planActual();
    const actual = mat === 'corte' ? pl.precioCorte : pl.lineas.find(l => l.mat === mat).prod.precio;
    const inp = document.createElement('input');
    inp.type = 'number'; inp.inputMode = 'decimal'; inp.step = '0.01'; inp.min = '0';
    inp.value = actual; inp.className = 'precio-input'; inp.setAttribute('aria-label', `Nuevo precio en euros de ${t.dataset.nombre || ''}`);
    t.replaceWith(inp); inp.focus(); inp.select();
    const fin = () => {
      const v = Number(String(inp.value).replace(',', '.'));
      if (!inp.dataset.cancelar && Number.isFinite(v) && v >= 0 && v < 100000 && v !== actual) { estado.precios[`${pl.tienda.id}.${mat}`] = v; guardar(); aviso('Precio guardado en este móvil'); }
      pintarTodo();
      $(`.editar-precio[data-mat="${mat}"]`)?.focus();
    };
    inp.addEventListener('blur', fin, { once: true });
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') inp.blur(); if (ev.key === 'Escape') { inp.dataset.cancelar = '1'; inp.blur(); } });
    return;
  }
  if (t.id === 'copiar-cortes') {
    try { await navigator.clipboard.writeText($('#texto-cortes').textContent); aviso('Lista copiada'); }
    catch { aviso('No se pudo copiar'); }
    return;
  }
  if (t.dataset.acabado) { estado.acabado = t.dataset.acabado; guardar(); pintarTodo(); $(`[data-acabado="${estado.acabado}"]`)?.focus(); return; }
  if (t.id === 'anadir-retal') {
    const mat = diseno.piezas.find(x => MATERIALES[x.material].tipo === 'tablero')?.material || 'ply18';
    estado.retales.push({ material: mat, largo: 0, ancho: 0, cantidad: 1 }); guardar(); pintarCortes();
    document.querySelector('.retal:last-of-type input')?.focus(); return;
  }
  if (t.dataset.borrarRetal) { estado.retales.splice(Number(t.dataset.borrarRetal), 1); guardar(); pintarTodo(); return; }
  if (t.id === 'imprimir-etiquetas') { imprimirEtiquetas(); return; }
  if (t.id === 'btn-catalogo') { pintarCatalogo(); $('#dlg-catalogo').showModal(); $('#dlg-catalogo .actual')?.scrollIntoView({ block: 'center' }); return; }
  if (t.dataset.catalogo) { elegirCatalogo(t.dataset.catalogo); return; }
  if (t.id === 'btn-proyectos') { pintarProyectos(); $('#dlg-proyectos').showModal(); return; }
  if (t.id === 'guardar-proyecto') { guardarProyecto(); return; }
  if (t.id === 'nuevo-proyecto') {
    estado.proyectos[estado.plantilla] = copia(plantilla().defecto); estado.abierto = null;
    $('#dlg-proyectos').close(); cambiado(); aviso('Proyecto nuevo'); return;
  }
  if (t.dataset.abrir) {
    const g = estado.guardados.find(x => x.id === t.dataset.abrir);
    if (g && PLANTILLAS[g.plantilla]) {
      estado.plantilla = g.plantilla; estado.proyectos[g.plantilla] = { ...copia(PLANTILLAS[g.plantilla].defecto), ...copia(g.params) };
      estado.abierto = g.id; resaltar = null; $('#dlg-proyectos').close(); cambiado(); irA('diseno'); aviso(`Abierto: ${g.params.nombre}`);
    }
    return;
  }
  if (t.dataset.borrarProyecto) {
    if (t.dataset.seguro !== '1') { t.dataset.seguro = '1'; t.textContent = '¿Borrar?'; t.classList.add('peligro');
      t.setAttribute('aria-label', `Confirmar: ${t.getAttribute('aria-label')}`); return; }
    estado.guardados = estado.guardados.filter(x => x.id !== t.dataset.borrarProyecto);
    if (estado.abierto === t.dataset.borrarProyecto) estado.abierto = null;
    guardar(); pintarProyectos(); $('#nombre-proyecto').focus(); aviso('Proyecto borrado'); return;
  }
  if (t.id === 'pdf') { imprimir(); return; }
  if (t.id === 'copiar-compra') {
    const pl = planActual();
    const txt = [`${params().nombre} · compra en ${pl.tienda.nombre}`, '',
      ...pl.lineas.map(l => `- ${l.cantidad} ${l.unidad === 'ud' ? '×' : l.cantidad === 1 ? l.unidad : l.unidad + 's'} ${l.nombre}: ${euros(l.subtotal)}`),
      pl.cortes ? `- ${pl.cortes} cortes en tienda: ${euros(pl.costeCortes)}` : null,
      '', `Total: ${euros(pl.total)} (precios orientativos)`, enlaceCompartir()].filter(x => x !== null).join('\n');
    try { await navigator.clipboard.writeText(txt); aviso('Lista copiada'); } catch { aviso('No se pudo copiar'); }
    return;
  }
  if (t.id === 'imprimir') { imprimir(); return; }
  if (t.id === 'btn-compartir') {
    const url = enlaceCompartir();
    const datos = { title: 'Despiece: ' + params().nombre, text: `Mi proyecto de carpintería: ${params().nombre.toLowerCase()}`, url };
    if (navigator.share) { try { await navigator.share(datos); } catch { /* cancelado */ } }
    else { try { await navigator.clipboard.writeText(url); aviso('Enlace copiado'); } catch { prompt('Copia este enlace', url); } }
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  const fila = t.closest('.medida-fila');
  if (fila && t.dataset.f) {
    const x = params().lista[Number(fila.dataset.i)];
    x[t.dataset.f] = t.dataset.f === 'nombre' || t.dataset.f === 'material' ? t.value : Number(t.value) || 0;
    Object.assign(x, limpiarFila(x));
    cambiado(); return;
  }
  if (t.closest('#form-params') && t.name) setParam(t.name, t.type === 'checkbox' ? t.checked : t.value);
  const retal = t.closest('.retal');
  if (retal && t.dataset.rf) {
    const r = estado.retales[Number(retal.dataset.r)];
    r[t.dataset.rf] = t.dataset.rf === 'material' ? t.value : Number(t.value) || 0;
    Object.assign(r, limpiarRetal(r));
    guardar(); pintarTodo(); return;
  }
  if (t.id === 'kerf') { const v = Number(t.value); if (v >= 0 && v <= 10) { estado.kerf = v; guardar(); pintarTodo(); } }
  if (t.dataset.comprado) {
    const id = estado.tienda; estado.comprado[id] ||= {};
    estado.comprado[id][t.dataset.comprado] = t.checked; guardar();
    t.closest('.linea').classList.toggle('hecha', t.checked);
  }
});

$('#form-params').addEventListener('submit', e => e.preventDefault());

function imprimir() {
  const pl = planActual();
  $('#cabecera-informe').innerHTML = `<h1>${esc(params().nombre)}</h1>
    <p>${esc(plantilla().nombre)} · ${fecha(Date.now())} · compra en ${esc(pl.tienda.nombre)}: <b>${euros(pl.total)}</b></p>
    <p class="nota">Precios orientativos con IVA. Hecho con Despiece · ${esc(enlaceCompartir())}</p>`;
  const cerrados = [...document.querySelectorAll('details:not([open])')];
  cerrados.forEach(d => d.open = true);
  window.addEventListener('afterprint', () => cerrados.forEach(d => d.open = false), { once: true });
  window.print();
}
$('#nombre-proyecto').addEventListener('change', e => {
  params().nombre = e.target.value.trim() || plantilla().defecto.nombre; cambiado();
});

window.addEventListener('hashchange', () => {
  leerEnlace(estado); pintarTodo();
});

pintarTodo();
irA('diseno');

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js?v=12').catch(() => {});
}
