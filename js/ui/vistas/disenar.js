// Diseñar: editor sencillo de muebles propios. Piezas colocadas en 3D, con forma (esquinas, arcos, curvas) y bisel.
import { html, crudo, medidaCm, euros0, toast, anunciar, ocultarToast, invalidarZona, poner } from '../dom.js?v=98';
import { icono, boton } from '../componentes.js?v=98';
import { st, mem, cambiar, calc, plan, rutaProyecto, repintar } from '../store.js?v=98';
import { vista3D, pantallaAPlanta, pantallaAAltura } from '../../dibujo.js?v=98';
import { abrirVisor } from '../visor.js?v=98';
import { miniatura } from '../miniatura.js?v=98';
import { MATERIALES } from '../../model.js?v=98';
import { avisosTamano } from '../../plan.js?v=98';
import { tablerosCasiVacios } from '../../tienda.js?v=98';
import { ajustePiezaQueAhorra } from '../../calculo.js?v=98';
import { proyectoDe, progresoVacio } from '../../estado.js?v=98';
import { idActual, marcarHito, soltarRetalesSes } from '../../acciones.js?v=98';
import { FORMAS, MAX_PIEZAS, INICIOS, ejesPlano, limpiarPieza, limpiarDis, envolvente, medidasTotales, estirar, disenoPropio, piezaNueva, copiaLibre, radioMaximo, solapes, encajar, partirHastaCaber, cabe } from '../../diseno.js?v=98';

let sel = 0;
// Un enlace puede reutilizar el objeto del proyecto, pero sustituye su lista de piezas.
let piezasEditadas = null;
let fino = false;
const futuros = [];
const historia = []; // diseños anteriores para deshacer (los últimos 30)
let giro = 0, enAltura = false, iman = true; // vista 3D: giro de la cámara y qué hace arrastrar la pieza elegida
const ZONAS = ['dis3d', 'dispiezas', 'dispanel'];
function cerrarAvisoBorrado() {
  if (avisoBorrado?.isConnected) ocultarToast();
  avisoBorrado = null;
}
let avisoBorrado = null;
const esLineal = m => MATERIALES[m]?.tipo === 'lineal';
const enDiseno = () => st.plantilla === 'diseno';
const dis = () => st.proyectos.diseno.dis;
const cm = mm => Math.round(mm) / 10;

/** Aplica un cambio al diseño y deja las medidas totales iguales a lo dibujado (así estirar no mueve nada). */
function editar(f, zonas = 'todo') {
  const antes = JSON.stringify(dis()), selAntes = sel;
  // Los campos de texto cambian sin repintar el panel para conservar el foco.
  if (zonas !== 'todo' && !zonas.includes('dispanel')) invalidarZona(document.querySelector('[data-zona="dispanel"]'));
  cambiar(s => {
    const p = s.proyectos.diseno;
    f(p.dis, p);
    p.dis = limpiarDis(p.dis);
    piezasEditadas = p.dis;
    Object.assign(p, medidasTotales(p.dis));
    sel = Math.max(0, Math.min(sel, p.dis.length - 1));
  }, { zonas, proyecto: true });
  if (JSON.stringify(dis()) !== antes) {
    cerrarAvisoBorrado();
    futuros.length = 0;
    historia.push({ dis: antes, sel: selAntes });
    if (historia.length > 30) historia.shift();
    repintar(['dis3d']);
  }
}
/** Si se cambiaron las medidas totales en Elegir, el estirado pasa a ser el dibujo. */
function fijarEstirado() {
  const p = st.proyectos.diseno, t = medidasTotales(p.dis);
  if (p.dis.length && (t.ancho !== p.ancho || t.fondo !== p.fondo || t.alto !== p.alto)) editar(d => { d.splice(0, d.length, ...estirar(d, p)); }, ZONAS);
}

/** Convierte las piezas de cualquier plantilla en piezas del editor (sin ruedas ni herrajes). */
function piezasDelProyecto() {
  const { diseno } = calc();
  return (diseno.cajas || []).filter(c => MATERIALES[c.mat]).slice(0, MAX_PIEZAS).map(c => {
    const dims = { x: c.dx, y: c.dy, z: c.dz };
    const orden = Object.keys(dims).sort((a, b) => dims[a] - dims[b]);
    const t = esLineal(c.mat) ? orden[2] : orden[0];
    const n = diseno.piezas.find(x => x.id === c.id)?.nombre.split(' / ')[0] || 'Pieza';
    return limpiarPieza({ n, m: c.mat, t, x: c.x, y: c.y, z: c.z, dx: c.dx, dy: c.dy, dz: c.dz });
  });
}

function empezar(lista, nombre) {
  const d = limpiarDis(lista);
  if (!d.length) { toast('Ese proyecto no tiene piezas que se puedan editar'); return; }
  cambiar(s => {
    s.plantilla = 'diseno';
    s.proyectos.diseno = proyectoDe('diseno', { nombre, dis: d, ...medidasTotales(d) });
    s.abierto = null;
    s.progreso.ses = progresoVacio(); soltarRetalesSes(s);
    marcarHito(s, 'elegir', 'ses');
  });
}

// ---------- Pantalla de inicio: de qué partir ----------
function inicios() {
  const otro = !enDiseno() && (st.abierto || st.progreso.ses) ? st.proyectos[st.plantilla] : null;
  return html`<h1 class="c-titulo-pantalla">Diseña tu mueble</h1>
    <p class="c-nota">Elige de qué partir. Luego añade piezas, cambia medidas y dales forma: esquinas redondas, chaflanes, arcos y biseles. La lista de cortes y el precio salen solos.</p>
    <ul class="c-inicios">${Object.entries(INICIOS).map(([k, x]) => html`<li><button type="button" class="c-inicio" data-accion="dis-empezar" data-id="${k}" data-foco="dis-empezar-${k}">
      <span class="c-inicio__dibujo">${x.dis.length ? miniatura(disenoPropio({ dis: x.dis, ...medidasTotales(limpiarDis(x.dis)) })) : icono('lapiz','c-icono--grande')}</span>
      <span class="c-inicio__texto">${x.nombre}</span></button></li>`)}</ul>
    ${otro ? html`<p class="c-nota">¿Prefieres partir de lo que estabas haciendo?</p>${boton({ texto: `Personalizar «${otro.nombre}»`, tipo: 'secundario', accion: 'dis-convertir', icono: 'lapiz', bloque: true })}` : ''}
    ${enDiseno() ? boton({ texto: 'Volver a mi diseño', tipo: 'primario', accion: 'dis-volver', bloque: true }) : ''}`;
}

// ---------- Editor ----------
/** SVG del diseño con la pieza elegida resaltada; cada pieza lleva su índice para poder tocarla. */
function svg3D(lista = dis()) {
  const cajas = disenoPropio({ dis: lista, ...medidasTotales(lista) }).cajas.map((c, i) => (i === sel ? { ...c, id: '•' } : c));
  return vista3D(cajas, { resaltar: cajas.length > 1 ? '•' : null, giro, indices: true, atenuar: 0.6, textoResalte: lista[sel] ? `Elegida: ${etiquetaPieza()}` : '', etiqueta: `Dibujo 3D de ${st.proyectos.diseno.nombre}, girado ${Math.round(((giro * 180 / Math.PI) % 360 + 360) % 360)}°` });
}
// Reutiliza el contexto y la orientación aunque cambie el DOM al editar.
let motor = null, renderer = null, direccion = null, plano = false;
function liberarMotor() {
  if (!motor) return;
  direccion = motor.direccion();
  motor.cerrar();
  motor = null;
}
function liberarEditor() {
  liberarMotor();
  renderer?.domElement.removeEventListener('webglcontextlost', perderContexto);
  renderer?.dispose();
  renderer?.forceContextLoss();
  renderer = null;
}
class PlanoEditable extends HTMLElement {
  async connectedCallback() {
    if (plano || !dis().length) return;
    try {
      const { escena } = await import('../escena.js?v=98');
      if (!this.isConnected || plano) return;
      if (gesto) { gesto.cargar3D = true; return; }
      liberarMotor();
      const canvas = renderer?.domElement || document.createElement('canvas');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', this.querySelector('svg').getAttribute('aria-label'));
      this.append(canvas);
      const cajas = disenoPropio({ dis: dis(), ...medidasTotales(dis()) }).cajas;
      const marca = document.createElement('span');
      marca.className = 'dis-marca';
      marca.setAttribute('aria-hidden', 'true');
      const p = dis()[sel];
      const ejes = esLineal(p.m) ? [p.t] : ejesPlano(p.t);
      marca.textContent = ejes.map(k => medidaCm(p['d' + k])).join(' × ') + ' cm';
      this.append(marca);
      motor = escena(canvas, cajas, null, {
        indice: sel, direccion, renderer,
        marcar(x, y) {
          marca.hidden = x < 0 || x > 1 || y < 0 || y > 1;
          marca.style.left = 'clamp(64px, ' + (x * 100) + '%, 100% - 64px)';
          marca.style.top = 'clamp(14px, ' + (y * 100) + '%, 100% - 14px)';
        },
      });
      renderer = motor.renderer;
      this.querySelector('svg').remove();
      canvas.addEventListener('webglcontextlost', perderContexto, { once: true });
    } catch {
      this.querySelector('canvas')?.remove();
      perderContexto();
    }
  }
  disconnectedCallback() {
    liberarMotor();
    queueMicrotask(() => { if (!document.querySelector('plano-editable')) liberarEditor(); });
  }
}
function perderContexto() {
  if (plano || !document.querySelector('plano-editable')) return;
  plano = true;
  liberarEditor();
  repintar(['dis3d']);
}
customElements.define('plano-editable', PlanoEditable);

function dibujo() {
  const p = dis()[sel];
  return html`<div class="c-dis-3d">
    <div class="dis-cota">
      <strong>${p ? etiquetaPieza() : 'Diseño'}</strong>
      <span>${p ? [p.dx,p.dy,p.dz].map(medidaCm).join(' × ') + ' cm' : ''}</span>
      <button type="button" data-accion="dis-plano" data-foco="dis-plano">${plano ? 'Ver 3D' : 'Plano'}</button>
    </div>
    <plano-editable class="c-dis-3d__lienzo">${crudo(svg3D())}</plano-editable>
    <div class="dis-camara">
      <p class="c-dis-3d__ayuda">Toca para elegir · Arrastra la pieza o el fondo</p>
      ${plano ? '' : html`<div role="group" aria-label="Cámara 3D">
        <button type="button" data-accion="dis-zoom" data-dir="menos" aria-label="Alejar la vista">−</button>
        <button type="button" data-accion="dis-centrar" aria-label="Centrar y recuperar la vista inicial">Centrar</button>
        <button type="button" data-accion="dis-zoom" data-dir="mas" aria-label="Acercar la vista">+</button>
      </div>`}
    </div>
    <div class="c-dis-3d__barra">
      <button type="button" class="c-boton c-boton--secundario c-boton--icono" data-accion="dis-girar" data-dir="-1" data-foco="dis-girar-i" aria-label="Girar la vista a la izquierda">${icono('atras')}</button>
      <button type="button" class="c-chip" aria-pressed="${enAltura ? 'true' : 'false'}" data-accion="dis-altura" data-foco="dis-altura"><span class="c-chip__texto">En altura</span></button>
      <button type="button" class="c-chip" aria-pressed="${iman ? 'true' : 'false'}" data-accion="dis-iman" data-foco="dis-iman"><span class="c-chip__texto">Encajar</span></button>
      <button type="button" class="c-boton c-boton--secundario c-boton--icono" data-accion="dis-girar" data-dir="1" data-foco="dis-girar-d" aria-label="Girar la vista a la derecha">${icono('adelante')}</button>
      <button type="button" class="c-boton c-boton--secundario c-boton--icono" data-accion="dis-deshacer" data-foco="dis-deshacer" ${historia.length ? '' : 'disabled'} aria-label="Deshacer el último cambio">${icono('deshacer')}</button>
      <button type="button" class="c-boton c-boton--secundario c-boton--icono" data-accion="dis-rehacer" data-foco="dis-rehacer" ${futuros.length ? '' : 'disabled'} aria-label="Rehacer el último cambio">${icono('deshacer')}</button>
    </div></div>`;
}

// ---------- Gestos sobre el 3D ----------
let gesto = null, cuadro = 0;
function pintarLienzo(lista) {
  cancelAnimationFrame(cuadro);
  cuadro = requestAnimationFrame(() => { const el = document.querySelector('.c-dis-3d__lienzo'); if (el) poner(el, crudo(svg3D(lista))); });
}
function piezaEn(ev) {
  const g = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-pieza]');
  return g ? Number(g.dataset.pieza) : null;
}
function alPulsar(ev) {
  const lienzo = ev.target instanceof Element ? ev.target.closest('.c-dis-3d__lienzo') : null;
  if (!lienzo || !enDiseno() || (ev.button ?? 0) !== 0) return;
  if (motor) {
    if (gesto) { gesto.multiple = true; return; }
    const hit = motor.tocar(ev, enAltura);
    const mover = hit?.i === sel;
    gesto = { x0: ev.clientX, y0: ev.clientY, id: ev.pointerId, i: hit?.i ?? null,
      modo: mover ? 'mover' : 'orbita', hit, escala: 1 };
    if (mover) {
      motor.bloquear(true);
      lienzo.setPointerCapture(ev.pointerId);
    }
    return;
  }
  const svg = lienzo.querySelector('svg'); if (!svg) return;
  const i = piezaEn(ev);
  const escala = svg.viewBox.baseVal.width / Math.max(1, svg.getBoundingClientRect().width);
  gesto = { x0: ev.clientX, y0: ev.clientY, g0: giro, escala, i, modo: i !== null && i === sel ? 'mover' : 'girar', movido: false, lista: null, id: ev.pointerId };
  try { lienzo.setPointerCapture(ev.pointerId); } catch { /* sin captura: seguimos con los eventos del documento */ }
}
function alMover(ev) {
  if (!gesto || ev.pointerId !== gesto.id) return;
  const dx = ev.clientX - gesto.x0, dy = ev.clientY - gesto.y0;
  if (!gesto.movido && Math.hypot(dx, dy) < 6) return;
  gesto.movido = true; ev.preventDefault();
  if (gesto.modo === 'girar') { giro = gesto.g0 + dx * 0.012; pintarLienzo(); return; }
  if (gesto.modo === 'orbita' || gesto.multiple) return;
  const p0 = dis()[sel]; if (!p0) return;
  const p = { ...p0 };
  if (gesto.hit) {
    const delta = gesto.hit.delta(ev);
    if (!delta) return;
    for (const k of enAltura ? ['z'] : ['x', 'y']) p[k] = Math.round((p0[k] + delta[k]) / 10) * 10;
  } else if (enAltura) p.z = Math.round((p0.z + pantallaAAltura(dy * gesto.escala, giro)) / 10) * 10;
  else { const d = pantallaAPlanta(dx * gesto.escala, dy * gesto.escala, giro); p.x = Math.round((p0.x + d.x) / 10) * 10; p.y = Math.round((p0.y + d.y) / 10) * 10; }
  if (iman) Object.assign(p, encajar(p, dis().filter((_, k) => k !== sel), enAltura ? ['z'] : ['x', 'y'], 40 * Math.max(1, gesto.escala / 3)).pieza);
  gesto.lista = dis().map((x, k) => (k === sel ? p : x));
  if (motor) motor.desplazar(sel, { x: p.x-p0.x, y: p.y-p0.y, z: p.z-p0.z });
  else pintarLienzo(gesto.lista);
}
function alSoltar(ev) {
  if (!gesto || ev.pointerId !== gesto.id) return;
  const g = gesto; gesto = null;
  motor?.bloquear(false);
  if (ev.type === 'pointercancel' || g.multiple) { repintar(['dis3d']); return; }
  if (g.cargar3D) repintar(['dis3d']);
  if (!g.movido) { if (g.i !== null && g.i !== sel) { sel = g.i; repintar(ZONAS); anunciarPieza(); } return; }
  if (g.modo === 'mover' && g.lista) { const p = g.lista[sel]; editar(d => { Object.assign(d[sel], { x: p.x, y: p.y, z: p.z }); }, ZONAS); }
}
const anunciarPieza = () => { const p = dis()[sel]; if (p) anunciar(`Elegida: ${etiquetaPieza()}`); };
function atajoHistorial(ev) {
  if (ev.defaultPrevented || gesto || ev.altKey || !(ev.ctrlKey || ev.metaKey) ||
      !document.querySelector('plano-editable') || document.querySelector('dialog[open]') ||
      ev.target.isContentEditable || ev.target.closest?.('input, textarea, select')) return;
  const tecla = ev.key.toLowerCase();
  if (tecla !== 'z' && tecla !== 'y') return;
  ev.preventDefault();
  if (!ev.repeat) restaurar(tecla === 'y' || ev.shiftKey);
}
const OYENTES = [['keydown', atajoHistorial], ['pointerdown', alPulsar], ['pointermove', alMover], ['pointerup', alSoltar], ['pointercancel', alSoltar]];

/** Aviso de tablero comprado para una pieza suelta, con la pieza que conviene recortar. */
function avisoCasiVacio() {
  const casi = tablerosCasiVacios(plan());
  if (!casi.length) return '';
  const aj = ajustePiezaQueAhorra(st), num = v => String(v).replace('.', ',');
  return casi.map((t, i) => {
    const nombres = [...new Set(t.piezas.map(x => `«${x.nombre}»`))].join(', ');
    return html`<div class="c-aviso" role="note">${icono('aviso')}<div>
      <p>El último tablero de ${t.nombre.toLowerCase()} se compra solo para ${nombres}. ${i === 0 && aj
        ? `Con ${nombres === `«${aj.nombre}»` ? '' : `«${aj.nombre}» a `}${num(aj.valor)} cm de ${NOMBRE_MEDIDA[aj.k].toLowerCase()} ya no hace falta y te ahorras ${euros0(Math.round(aj.ahorro))}.`
        : `Si la acortas un poco o la cambias de material, te ahorras ${euros0(Math.round(t.precio))}.`}</p>
      ${i === 0 && aj ? boton({ texto: `Dejar «${aj.nombre}» en ${num(aj.valor)} cm`, tipo: 'secundario', accion: 'dis-ajuste', datos: { k: aj.k, v: aj.valor * 10, i: aj.indices.join(',') }, foco: 'dis-ajuste' }) : ''}</div></div>`;
  });
}

// El número identifica la pieza en pantalla sin modificar los nombres del despiece.
function etiquetaPieza(i = sel) {
  const lista = dis(), nombre = lista[i].n;
  const clave = nombre.trim().toLowerCase();
  const iguales = lista.filter(p => p.n.trim().toLowerCase() === clave);
  return iguales.length > 1 ? nombre + ' · ' + (iguales.indexOf(lista[i]) + 1) : nombre;
}

// Solo desplazamos la tira horizontal. scrollIntoView también movería el lienzo.
class SelectorPiezas extends HTMLElement {
  connectedCallback() {
    this.observador = new ResizeObserver(() => {
      const activa = this.querySelector('[aria-pressed="true"]');
      if (!activa) return;
      const caja = this.getBoundingClientRect(), boton = activa.getBoundingClientRect();
      if (boton.left < caja.left || boton.right > caja.right)
        this.scrollLeft += boton.left - caja.left - (caja.width - boton.width) / 2;
    });
    this.observador.observe(this);
  }
  disconnectedCallback() { this.observador?.disconnect(); }
}
customElements.define('selector-piezas', SelectorPiezas);

function avisoSolapes(pares) {
  if (!pares.length) return '';
  const par = pares.find(p => p.i === sel || p.j === sel) || pares[0];
  return html`<aside class="dis-solape" aria-label="Revisar posición">
    <strong role="status">${par.posible ? 'Posible solape' : 'Piezas superpuestas'} · ${par.mm.join(' × ')} mm</strong>
    <div>${[par.i, par.j].map(i => html`<button type="button" class="c-enlace" data-accion="dis-revisar" data-i="${i}" data-foco="solape-${i}">${etiquetaPieza(i)}</button>`)}</div>
    ${par.posible ? 'Comprueba si el recorte deja espacio.' : 'Revisa la posición de estas piezas.'}
    ${pares.length > 1 ? html`Hay ${pares.length} pares que revisar.` : ''}
  </aside>`;
}

function listaPiezas() {
  const d = dis();
  const pares = solapes(d);
  const afectadas = new Set(pares.flatMap(p => [p.i, p.j]));
  return html`${avisosTamano(plan()).map(a => html`<div class="c-aviso c-aviso--grave" role="note">${icono('aviso')}<p>${a}</p></div>`)}${avisoCasiVacio()}<selector-piezas class="c-chips c-dis-piezas" role="group" aria-label="Piezas">${d.map((p, i) => html`<button type="button" class="c-chip" aria-pressed="${i === sel ? 'true' : 'false'}" data-accion="dis-sel" data-i="${i}" data-foco="dis-sel-${i}">
      <span class="c-chip__texto">${afectadas.has(i) ? '⚠ ' : ''}${etiquetaPieza(i)}<small>${esLineal(p.m) ? `${medidaCm(p['d' + p.t])} cm` : ejesPlano(p.t).map(k => medidaCm(p['d' + k])).join(' × ')}</small></span></button>`)}</selector-piezas>
    ${avisoSolapes(pares)}
    <details class="c-detalle c-dis-anadir"><summary>${icono('mas')}<span>Añadir pieza</span></summary>
      <div class="c-chips" role="group" aria-label="Añadir pieza">${[['balda', 'Balda'], ['tapa', 'Tapa'], ['lateral', 'Lateral'], ['trasera', 'Trasera'], ['frente', 'Frente'], ['pata', 'Pata'], ['travesano', 'Travesaño']]
        .map(([k, t]) => html`<button type="button" class="c-chip" data-accion="dis-anadir" data-id="${k}" data-foco="dis-anadir-${k}"><span class="c-chip__texto">${t}</span></button>`)}</div></details>`;
}

function paso({ k, label, valor, min, max, ayuda = '' }) {
  const id = `dis-${k}`;
  return html`<div class="c-campo">
    <label class="c-campo__label" for="${id}">${label}</label>
    <div class="c-stepper" role="group" aria-label="${label}">
      <button type="button" class="c-stepper__boton" data-accion="dis-paso" data-k="${k}" data-dir="-1" aria-label="Reducir ${label}">${icono('menos')}</button>
      <input id="${id}" class="c-stepper__input" type="number" inputmode="decimal" min="${min}" max="${max}" step="0.1" value="${valor}" data-cambio="dis-num" data-k="${k}">
      <span class="c-stepper__unidad">cm</span>
      <button type="button" class="c-stepper__boton" data-accion="dis-paso" data-k="${k}" data-dir="1" aria-label="Aumentar ${label}">${icono('mas')}</button>
    </div>${ayuda ? html`<small class="c-campo__ayuda">${ayuda}</small>` : ''}</div>`;
}

const NOMBRE_MEDIDA = { dx: 'Ancho', dy: 'Fondo', dz: 'Alto' };
const ORIENT_TABLERO = [['z', 'Tumbado'], ['x', 'De pie, de lado'], ['y', 'De pie, de frente']];
const ORIENT_LISTON = [['z', 'Vertical'], ['x', 'A lo ancho'], ['y', 'A lo hondo']];

function panel() {
  const p = dis()[sel];
  if (!p) return html`<p class="c-nota">Añade una pieza para empezar.</p>`;
  const lineal = esLineal(p.m);
  const medidas = lineal ? ['d' + p.t] : ejesPlano(p.t).map(k => 'd' + k);
  const forma = FORMAS.find(f => f[0] === p.f);
  return html`<section class="c-dis-panel" aria-labelledby="h-pieza">
    <h2 class="c-bloque__titulo" id="h-pieza" data-zona="distitulo">Editar · ${etiquetaPieza()}</h2>
    ${plan().avisos.some(a => /no cabe|más larga que/.test(a) && a.includes(p.n)) ? html`<div class="c-aviso c-aviso--grave" role="note">${icono('aviso')}<div><p>Esta pieza es más grande que el material que vende la tienda.</p>
      ${boton({ texto: 'Partir para que quepa', tipo: 'secundario', accion: 'dis-partir', icono: 'corte', foco: 'dis-partir' })}</div></div>` : ''}
    <div class="dis-precision"><h3 class="c-dis-sub">Medidas</h3>
      <button type="button" class="c-chip" data-accion="dis-fino" data-foco="dis-fino" aria-pressed="${String(fino)}" aria-label="Ajustar de milímetro en milímetro con los botones más y menos">± 1 mm</button>
    </div>
    ${medidas.map(k => paso({ k, label: lineal ? 'Largo' : NOMBRE_MEDIDA[k], valor: cm(p[k]), min: 1, max: 400 }))}
    <div class="c-campo"><label class="c-campo__label" for="dis-nombre">Nombre</label>
      <input id="dis-nombre" class="c-input" maxlength="40" value="${p.n}" data-cambio="dis-nombre"></div>
    <div class="c-campo"><label class="c-campo__label" for="dis-mat">Material</label>
      <select id="dis-mat" class="c-input" data-cambio="dis-mat">${Object.entries(MATERIALES).map(([k, m]) => html`<option value="${k}" ${k === p.m ? 'selected' : ''}>${m.nombre}</option>`)}</select></div>
    <h3 class="c-dis-sub">Colocación</h3>
    <div class="c-chips" role="group" aria-label="Colocación">${(lineal ? ORIENT_LISTON : ORIENT_TABLERO).map(([k, t]) => html`<button type="button" class="c-chip" aria-pressed="${k === p.t ? 'true' : 'false'}" data-accion="dis-orient" data-id="${k}" data-foco="dis-orient-${k}"><span class="c-chip__texto">${t}</span></button>`)}
      ${lineal ? '' : html`<button type="button" class="c-chip" data-accion="dis-rotar" data-foco="dis-rotar"><span class="c-chip__texto">Girar 90°</span></button>`}</div>
    <h3 class="c-dis-sub">Posición</h3>
    ${paso({ k: 'x', label: 'Desde la izquierda', valor: cm(p.x), min: -500, max: 500 })}
    ${paso({ k: 'y', label: 'Desde delante', valor: cm(p.y), min: -500, max: 500 })}
    ${paso({ k: 'z', label: 'Desde el suelo', valor: cm(p.z), min: -500, max: 500 })}
    <div class="c-chips" role="group" aria-label="Llevar la pieza">${[['izq', 'A la izquierda'], ['der', 'A la derecha'], ['centro', 'Al centro'], ['suelo', 'Abajo'], ['arriba', 'Encima']]
      .map(([k, t]) => html`<button type="button" class="c-chip" data-accion="dis-mover" data-id="${k}" data-foco="dis-mover-${k}"><span class="c-chip__texto">${t}</span></button>`)}</div>
    ${lineal ? html`<p class="c-nota">Los listones van rectos. Para formas y biseles usa un tablero.</p>` : html`
    <h3 class="c-dis-sub">Forma</h3>
    <div class="c-chips" role="group" aria-label="Forma">${FORMAS.map(([k, t]) => html`<button type="button" class="c-chip" aria-pressed="${k === p.f ? 'true' : 'false'}" data-accion="dis-forma" data-id="${k}" data-foco="dis-forma-${k}"><span class="c-chip__texto">${t}</span></button>`)}</div>
    <p class="c-nota">${forma ? forma[2] : ''}</p>
    ${p.f !== 'recta' ? paso({ k: 'r', label: p.f === 'chaflan' ? 'Tamaño del chaflán' : p.f === 'redondeada' ? 'Radio de las esquinas' : 'Profundidad de la curva', valor: cm(p.r), min: 0, max: cm(radioMaximo(p)) }) : ''}
    <div class="c-campo c-campo--interruptor"><label class="c-interruptor" for="dis-bisel"><span class="c-interruptor__texto">Canto biselado</span>
      <input id="dis-bisel" type="checkbox" role="switch" class="c-interruptor__input" ${p.b ? 'checked' : ''} data-cambio="dis-bisel" aria-describedby="dis-bisel-h">
      <span class="c-interruptor__pista" aria-hidden="true"></span></label>
      <small class="c-campo__ayuda" id="dis-bisel-h">Aristas de arriba matadas a 45° con fresadora o lija.</small></div>`}
    <div class="c-botones">
      ${boton({ texto: 'Duplicar', tipo: 'secundario', accion: 'dis-duplicar', icono: 'copiar', deshabilitado: dis().length >= MAX_PIEZAS })}
      ${boton({ texto: 'Borrar', tipo: 'secundario', accion: 'dis-borrar', icono: 'papelera', deshabilitado: dis().length <= 1 })}
    </div></section>`;
}

function editor() {
  const p = st.proyectos.diseno;
  if (p.dis !== piezasEditadas) {
    piezasEditadas = p.dis;
    if (mem.edicionDiseno?.inicio !== p.dis) mem.edicionDiseno = { inicio: p.dis };
    historia.length = futuros.length = 0;
    sel = 0;
    direccion = null;
    enAltura = false;
    giro = 0;
  }
  return html`<h1 class="c-titulo-pantalla">${p.nombre}</h1>
    <div data-zona="dis3d">${dibujo()}</div>
    <div data-zona="dispiezas">${listaPiezas()}</div>
    <div data-zona="dispanel">${panel()}</div>
    <div class="c-botones">${boton({ texto: 'Empezar otro diseño', tipo: 'secundario', accion: 'dis-otro', icono: 'mas' })}</div>`;
}

function pieTotal() {
  const t = medidasTotales(dis()), pl = plan();
  return html`<span>${dis().length} ${dis().length === 1 ? 'pieza' : 'piezas'} · ${medidaCm(t.ancho)}×${medidaCm(t.fondo)}×${medidaCm(t.alto)} cm · <b>${euros0(pl.total)}</b></span>`;
}

// El aviso y la barra consumen exactamente el mismo paso del historial.
function deshacer() { restaurar(false); }
function restaurar(rehacer) {
  const origen = rehacer ? futuros : historia;
  const destino = rehacer ? historia : futuros;
  const h = origen.pop();
  if (!h) return;
  destino.push({ dis: JSON.stringify(dis()), sel });
  cerrarAvisoBorrado();
  cambiar(s => {
    const p = s.proyectos.diseno;
    p.dis = limpiarDis(JSON.parse(h.dis));
    piezasEditadas = p.dis;
    Object.assign(p, medidasTotales(p.dis));
    sel = Math.min(h.sel, p.dis.length - 1);
  }, { zonas: ZONAS, proyecto: true });
  anunciar(rehacer ? 'Rehecho' : 'Deshecho');
}

const mueve = (d, k, v) => { const p = d[sel]; if (p) p[k] = Math.round(v); };

export default {
  titulo: () => 'Diseñar',
  cabecera: ctx => html`<div class="c-cabecera__fila"><a class="c-cabecera__atras" href="#/catalogo" aria-label="Volver a Plantillas">${icono('atras')}</a><span class="c-cabecera__titulo">Diseñar</span>${enDiseno() && !ctx.ruta.nuevo && dis().length ? html`<a class="c-boton c-boton--secundario dis-publicar" href="#/subir?desde=diseno">Publicar</a>` : ''}</div>`,
  pintar: ctx => html`<div class="c-vista--disenar">${enDiseno() && !ctx.ruta.nuevo ? editor() : inicios()}</div>`,
  pie: ctx => (enDiseno() && !ctx.ruta.nuevo ? html`<div class="c-pie-accion__total" data-zona="pie-total">${pieTotal()}</div>
    <div class="c-pie-accion__botones">${boton({ texto: 'Ver despiece y compra', tipo: 'primario', accion: 'dis-seguir', icono: 'adelante', foco: 'dis-seguir' })}</div>` : ''),
  pieTotal: () => (enDiseno() ? pieTotal() : ''),
  zonas: { distitulo: () => html`Editar · ${etiquetaPieza()}`, dis3d: dibujo, dispiezas: listaPiezas, dispanel: panel },
  montar: () => { if (enDiseno()) fijarEstirado(); for (const [t, f] of OYENTES) document.addEventListener(t, f, t === 'pointerdown'); },
  desmontar: () => { cerrarAvisoBorrado(); gesto = null; liberarEditor(); for (const [t, f] of OYENTES) document.removeEventListener(t, f, t === 'pointerdown'); },
  acciones: {
    'abrir-visor': () => abrirVisor(disenoPropio({ dis: dis(), ...medidasTotales(dis()) }), st.proyectos.diseno.nombre),
    'dis-empezar': el => { const x = INICIOS[el.dataset.id]; if (x) { empezar(x.dis, x.nombre === 'Desde cero' ? 'Mi diseño' : `Mi ${x.nombre.toLowerCase()}`); location.hash = '#/disenar'; } },
    'dis-convertir': () => { const nombre = st.proyectos[st.plantilla].nombre; empezar(piezasDelProyecto(), `${nombre} (mío)`); location.hash = '#/disenar'; },
    'dis-volver': () => { location.hash = '#/disenar'; },
    'dis-otro': () => { location.hash = '#/disenar?nuevo=1'; },
    'dis-seguir': () => { location.hash = rutaProyecto(idActual(st), 'piezas'); },
    'dis-zoom': el => motor?.zoom(el.dataset.dir === 'mas' ? 0.8 : 1.25),
    'dis-centrar': () => { direccion = null; motor?.inicio(); },
    'dis-plano': () => { plano = !plano; liberarEditor(); repintar(['dis3d']); },
    'dis-girar': el => { if (motor) { motor.girar(Number(el.dataset.dir) * Math.PI / 4); return; } giro += Number(el.dataset.dir) * Math.PI / 4; repintar(['dis3d']); },
    'dis-deshacer': deshacer,
    'dis-rehacer': () => restaurar(true),
    'dis-fino': () => { fino = !fino; repintar(['dispanel']); },
    'dis-rotar': () => editar(d => {
      const p = d[sel]; if (!p || esLineal(p.m)) return;
      const [u, v] = ejesPlano(p.t); [p['d' + u], p['d' + v]] = [p['d' + v], p['d' + u]];
    }, ZONAS),
    'dis-partir': () => {
      if (dis().length >= MAX_PIEZAS) { toast(`Máximo ${MAX_PIEZAS} piezas`); return; }
      const prod = plan().materiales.find(x => x.mat === dis()[sel]?.m)?.prod;
      if (!prod) return;
      const mat = dis()[sel].m, stock = { largo: prod.largo, ancho: prod.ancho || 0 };
      let n = 0;
      editar(d => { n = partirHastaCaber(d, mat, stock); }, ZONAS);
      if (dis().length >= MAX_PIEZAS && dis().some(p => p.m === mat && !cabe(p, stock))) {
        toast(`Has alcanzado el máximo de ${MAX_PIEZAS} piezas. Algunas aún no caben en el material elegido.`, { ms: 7000 });
        return;
      }
      toast(n ? `${n === 1 ? 'Pieza partida' : `${n} cortes hechos`}: une las partes con espigas, galletas o un listón por debajo` : 'No se ha podido partir más', { ms: 5000 });
    },
    'dis-ajuste': el => {
      const { k } = el.dataset, v = Number(el.dataset.v), idx = String(el.dataset.i).split(',').map(Number);
      if (!['dx', 'dy', 'dz'].includes(k) || !(v > 0)) return;
      sel = idx[0] || 0;
      editar(d => { for (const j of idx) if (d[j]) d[j][k] = v; }, ZONAS);
      document.getElementById(`dis-${k}`)?.focus();
      toast('Medida ajustada: un tablero menos');
    },
    'dis-altura': () => { enAltura = !enAltura; repintar(['dis3d']); },
    'dis-iman': () => { iman = !iman; repintar(['dis3d']); toast(iman ? 'Las piezas se encajan solas al moverlas' : 'Movimiento libre: no se encajan'); },
    'dis-revisar': el => { sel = Number(el.dataset.i); repintar(ZONAS); anunciarPieza(); },
    'dis-sel': el => { sel = Number(el.dataset.i) || 0; repintar(ZONAS); },
    'dis-anadir': el => {
      if (dis().length >= MAX_PIEZAS) { toast(`Máximo ${MAX_PIEZAS} piezas`); return; }
      editar(d => { d.push(piezaNueva(el.dataset.id, d)); sel = d.length - 1; }, ZONAS);
      toast('Pieza añadida: muévela con los botones de abajo');
    },
    'dis-nombre': el => editar(d => { if (d[sel]) d[sel].n = String(el.value).trim() || 'Pieza'; }, ['dispiezas', 'dis3d', 'distitulo']),
    'dis-mat': el => editar(d => {
      const p = d[sel]; if (!p || !MATERIALES[el.value]) return;
      const antes = esLineal(p.m), ahora = esLineal(el.value);
      if (antes !== ahora) {
        const dims = { x: p.dx, y: p.dy, z: p.dz };
        const orden = Object.keys(dims).sort((a, b) => dims[a] - dims[b]);
        if (ahora) p.t = orden[2]; // el lado más largo pasa a ser el largo del listón
        else { p.t = orden[0]; const [u, v] = ejesPlano(p.t); p['d' + u] = Math.max(p['d' + u], 100); p['d' + v] = Math.max(p['d' + v], 100); }
      }
      p.m = el.value;
    }, ZONAS),
    'dis-orient': el => editar(d => {
      const p = d[sel], t = el.dataset.id; if (!p || t === p.t) return;
      if (esLineal(p.m)) { const L = p['d' + p.t]; p.t = t; p['d' + t] = L; return; }
      const viejos = ejesPlano(p.t).map(k => p['d' + k]).sort((a, b) => b - a);
      const nuevos = ejesPlano(t);
      p.t = t;
      // El lado largo queda en horizontal si puede (x o y), el corto en el otro
      const [u, v] = nuevos.includes('z') ? [nuevos.find(k => k !== 'z'), 'z'] : nuevos;
      p['d' + u] = viejos[0]; p['d' + v] = viejos[1];
    }, ZONAS),
    'dis-paso': el => {
      const k = el.dataset.k, dir = Number(el.dataset.dir), p = dis()[sel]; if (!p) return;
      const salto = fino ? 1 : k === 'r' ? 5 : 10;
      editar(d => {
        mueve(d, k, Math.max(k[0] === 'd' ? 10 : -5000, p[k] + dir * salto));
        // Con el imán, mover con − / + se detiene en el canto de otra pieza al pasar por él
        if (iman && 'xyz'.includes(k) && d[sel]) { const r = encajar(d[sel], d.filter((_, j) => j !== sel), [k], salto - 1); if (Math.sign(r.pieza[k] - p[k]) === dir) d[sel][k] = r.pieza[k]; }
      }, ZONAS);
    },
    'dis-num': el => {
      const v = Number(String(el.value).replace(',', '.'));
      if (!el.value.trim() || !Number.isFinite(v) || v < Number(el.min) || v > Number(el.max)) {
        toast(`Introduce entre ${el.min} y ${el.max} cm. Se conserva la medida anterior.`);
        const p = dis()[sel]; if (p) el.value = String(cm(p[el.dataset.k])); return; }
      // Sin repintar el panel: quitar el campo mientras pierde el foco vuelve a lanzar "change"
      const radioAntes = dis()[sel]?.r;
      editar(d => mueve(d, el.dataset.k, v * 10), ['dis3d', 'dispiezas']);
      const radio = document.getElementById('dis-r'), pieza = dis()[sel];
      if (radio && pieza && el.dataset.k.startsWith('d')) {
        radio.max = String(cm(radioMaximo(pieza)));
        radio.value = String(cm(pieza.r));
        if (pieza.r !== radioAntes) toast(`Recorte ajustado a ${medidaCm(pieza.r)} cm para que quepa en la pieza.`);
      }
      const p = dis()[sel]; if (p) el.value = String(cm(p[el.dataset.k]));
    },
    'dis-mover': el => editar(d => {
      const p = d[sel]; if (!p) return;
      const otros = d.filter((_, i) => i !== sel);
      const e = envolvente(otros.length ? otros : [p]);
      switch (el.dataset.id) {
        case 'izq': p.x = e.x0; break;
        case 'der': p.x = e.x1 - p.dx; break;
        case 'centro': p.x = Math.round((e.x0 + e.x1 - p.dx) / 2); p.y = Math.round((e.y0 + e.y1 - p.dy) / 2); break;
        case 'suelo': p.z = e.z0; break;
        case 'arriba': p.z = e.z1; break;
      }
    }, ZONAS),
    'dis-forma': el => editar(d => {
      const p = d[sel]; if (!p) return;
      p.f = el.dataset.id;
      if (p.f !== 'recta' && !p.r) { const [u, v] = ejesPlano(p.t); p.r = Math.round(Math.min(p['d' + u], p['d' + v]) / 8); }
    }, ZONAS),
    'dis-bisel': el => editar(d => { if (d[sel]) d[sel].b = el.checked ? 1 : 0; }, ZONAS),
    'dis-duplicar': () => editar(d => {
      const p = d[sel]; if (!p || d.length >= MAX_PIEZAS) return;
      const c = copiaLibre(d, p);
      if (!c) { toast('No hay espacio libre en los ejes de esta pieza. Muévela antes de duplicarla.'); return; }
      d.push(c); sel = d.length - 1;
    }, ZONAS),
    'dis-borrar': () => {
      if (dis().length <= 1) return;
      const i = sel, nombre = etiquetaPieza();
      editar(d => { d.splice(i, 1); }, ZONAS);
      toast(`Borrada: ${nombre}`, { accion: 'Deshacer', alAccion: deshacer });
      avisoBorrado = document.querySelector('#toast [data-toast]');
    },
  },
};

