// Modo taller: el montaje paso a paso, con letra grande, las piezas de cada paso y la pantalla encendida.
import { html, crudo, toast } from '../dom.js?v=91';
import { ensenaloHtml } from '../ensenalo.js?v=91';
import { icono, boton } from '../componentes.js?v=91';
import { st, cambiar, calc, plan, mem, rutaProyecto } from '../store.js?v=91';
import { ir, abrirHoja, cerrarHoja } from '../nav.js?v=91';
import { construirRuta } from '../../rutas.js?v=91';
import { vistaPaso, colorPieza } from '../../dibujo.js?v=91';
import { fasesMontaje, direccionEntrada } from '../../montaje.js?v=91';
import { pasosConPiezas, piezasChecklist, progresoTaller, cuentaPiezas, tiemposPasos, minutosQuedan, textoMinutos } from '../../taller.js?v=91';
import { ficha } from '../../catalogo.js?v=91';
import { sobrantesUtiles, textoSobrante } from '../../tienda.js?v=91';
import { idActual, tallerDe, marcarPaso, ponerPasoTaller, ponerPiezaTengo, terminarTaller, ponerNotaTaller, reiniciarTaller, ponerLetraTaller, guardarSobrantes } from '../../acciones.js?v=91';
import { cabeceraModo, bloqueWake, iniciarWake, terminarWake, accionWake, filaCheck } from './modo-comun.js?v=91';

const rutaPaso = i => construirRuta({ vista: 'taller', id: idActual(st), paso: i });
const NIVELES = ['pequena', 'media', 'grande'];

/** Pasos, piezas y a qué paso toca ir según la ruta (o, si no dice, por donde se quedó). */
function situacion(ctx) {
  const { diseno } = calc();
  const pasos = pasosConPiezas(diseno), check = piezasChecklist(diseno);
  const t = tallerDe(st), n = pasos.length;
  let i = ctx.ruta.paso;
  if (i === null || i === undefined) i = t.fin && n ? n : Math.min(t.paso, Math.max(0, n - 1));
  i = Math.max(0, Math.min(i, n));
  return { diseno, pasos, check, t, n, i, paso: pasos[i] || null, prog: progresoTaller(t, n) };
}
const letra = id => crudo(`<span class="c-letra" style="background:${colorPieza(id)}">${id}</span>`);

// ---------- Zonas ----------
/** «· te quedan ~1,5 h» con lo que falta por marcar (nada si ya está todo). */
function quedan(ctx) {
  const { diseno, t, n } = situacion(ctx);
  if (!n) return '';
  const f = ficha(st.plantilla, st.proyectos[st.plantilla], diseno, plan());
  const m = minutosQuedan(tiemposPasos(diseno.pasos, f.horas), t);
  return m > 0 ? ` · te quedan ~${textoMinutos(m)}` : '';
}

function barra(ctx) {
  const { n, i, prog } = situacion(ctx);
  const pct = n ? Math.round(100 * prog.hechos / n) : 0;
  return html`<div class="c-barra" role="img" aria-label="${prog.hechos} de ${n} pasos hechos"><span style="width:${pct}%"></span></div>
    <p class="p-taller__hechos">${prog.hechos} de ${n} pasos hechos${quedan(ctx)}${i < n && prog.siguiente !== null && prog.siguiente !== i ? html` · <a class="c-enlace" href="${rutaPaso(prog.siguiente)}">Ir al paso ${prog.siguiente + 1}</a>` : ''}</p>`;
}

function hecho(ctx) {
  const { t, i } = situacion(ctx);
  const marcado = t.pasos[i] === true;
  return html`<label class="c-hecho${marcado ? ' c-hecho--si' : ''}">
    ${crudo(`<input id="paso-hecho" type="checkbox" class="c-check c-check--grande" data-cambio="paso-hecho"${marcado ? ' checked' : ''}>`)}
    <span class="c-hecho__texto">${marcado ? 'Paso hecho' : 'Marcar como hecho'}<span class="sr-only">, paso ${i + 1}</span></span></label>`;
}

function piezasPaso(ctx) {
  const { paso, check, n } = situacion(ctx);
  if (!paso) return '';
  const ids = new Set(paso.piezas);
  const deEste = check.filter(p => ids.has(p.id));
  const fila = p => html`<li class="c-pieza-paso">${letra(p.id)}<span class="c-pieza-paso__info"><b>${p.nombre}${p.cantidad > 1 ? html` <span class="c-pieza__cant">×${p.cantidad}</span>` : ''}</b><span>${p.medida}</span></span></li>`;
  const herrajes = paso.herrajes.map(m => calc().diseno.herrajes.find(h => h.material === m)?.nombre).filter(Boolean);
  return html`${deEste.length
      ? html`<section class="p-taller__piezas" aria-labelledby="h-piezas-paso"><h2 id="h-piezas-paso" class="p-taller__sub">Piezas de este paso</h2><ul class="c-piezas-paso">${deEste.map(fila)}</ul></section>`
      : html`<details class="c-detalle c-detalle--tarjeta"><summary><span>Piezas de todo el mueble (${check.length})</span></summary><ul class="c-piezas-paso">${check.map(fila)}</ul></details>`}
    ${herrajes.length ? html`<section aria-labelledby="h-her-paso"><h2 id="h-her-paso" class="p-taller__sub">Herrajes y material</h2><ul class="c-herrajes-paso">${herrajes.map(h => html`<li>${h}</li>`)}</ul></section>` : ''}`;
}

function dibujo(ctx) {
  const { diseno, paso, i } = situacion(ctx);
  if (!diseno.cajas.length || !paso) return '';
  const fase = fasesMontaje(diseno)[i];
  if (!fase) return '';
  const nombres = Object.fromEntries(diseno.piezas.map(p => [p.id, p.nombre]));
  const svg = vistaPaso(diseno.cajas, fase, { direccion: direccionEntrada, nombres, numero: i + 1 });
  if (!svg) return '';
  const abierto = mem.tallerDibujo !== false;
  const hayFlecha = fase.nuevas.length > 0 && fase.visibles.length > fase.nuevas.length;
  return html`<details class="c-detalle c-detalle--tarjeta c-dibujo-paso" ${abierto ? crudo('open') : ''}>
    <summary data-accion="alternar-dibujo"><span>Esquema de este paso</span></summary>
    <figure class="c-vista c-vista--taller">${crudo(svg)}</figure>
    ${leyenda(fase, hayFlecha)}</details>`;
}

/** Leyenda del esquema: qué significa cada color y la flecha. */
export function leyenda(fase, hayFlecha) {
  const items = [];
  const muestra = id => crudo(`<span class="c-leyenda__muestra" style="background:${colorPieza(id)}" aria-hidden="true"></span>`);
  if (fase.nuevas.length) items.push(html`<li>${muestra(fase.nuevas[0])}Pieza que pones ahora</li>`);
  if (fase.foco.length) items.push(html`<li>${muestra(fase.foco[0])}Pieza en la que trabajas</li>`);
  if (fase.visibles.length > fase.nuevas.length + fase.foco.length) items.push(html`<li><span class="c-leyenda__muestra c-leyenda__muestra--hecha" aria-hidden="true"></span>Ya montado</li>`);
  if (hayFlecha) items.push(html`<li><span class="c-leyenda__muestra c-leyenda__muestra--hueco" aria-hidden="true"></span>Dónde va</li>`);
  return items.length > 1 ? html`<ul class="c-leyenda" aria-hidden="true">${items}</ul>` : '';
}

const cuentaTexto = ctx => { const s = situacion(ctx); const c = cuentaPiezas(s.check, s.t.piezas); return `Tengo ${c.tengo} de ${c.total}`; };
function acciones2(ctx) {
  return html`<div class="c-botones c-botones--modo">
    ${boton({ texto: 'Todos los pasos', tipo: 'secundario', accion: 'hoja-pasos', icono: 'lista', foco: 'hoja-pasos' })}
    ${boton({ texto: `Piezas · ${cuentaTexto(ctx)}`, tipo: 'secundario', accion: 'hoja-piezas', icono: 'mueble', foco: 'hoja-piezas' })}</div>`;
}

const tamanos = () => html`<div class="c-letra-ajuste" role="group" aria-label="Tamaño de la letra">
  <button type="button" class="c-boton c-boton--secundario c-boton--cuadrado" data-accion="letra-menos" ${st.ui.letraTaller <= 0 ? crudo('aria-disabled="true"') : ''} data-foco="letra-menos">A−<span class="sr-only">, letra más pequeña</span></button>
  <button type="button" class="c-boton c-boton--secundario c-boton--cuadrado" data-accion="letra-mas" ${st.ui.letraTaller >= 2 ? crudo('aria-disabled="true"') : ''} data-foco="letra-mas">A+<span class="sr-only">, letra más grande</span></button></div>`;

// ---------- Pantallas ----------
function pasoHtml(ctx, s) {
  return html`<div class="p-taller p-taller--${NIVELES[st.ui.letraTaller]}">
    <div class="p-taller__cab"><h1 class="p-taller__num" id="titulo-paso">Paso ${s.i + 1} de ${s.n}</h1>${tamanos()}</div>
    <div data-zona="barra">${barra(ctx)}</div>
    <p class="p-taller__texto">${s.paso.texto}</p>
    <div data-zona="dibujo">${dibujo(ctx)}</div>
    <div data-zona="hecho">${hecho(ctx)}</div>
    <div data-zona="piezas-paso">${piezasPaso(ctx)}</div>
    <div data-zona="acciones2">${acciones2(ctx)}</div>
    <section class="c-bloque" data-zona="wake">${bloqueWake()}</section></div>`;
}

function vacioHtml(s) {
  return html`<div class="p-taller"><h1 class="p-taller__num">Modo taller</h1>
    <div class="c-vacio"><svg class="c-vacio__dibujo" viewBox="0 0 120 80" aria-hidden="true" focusable="false"><path d="M10 64h100M22 64V30h76v34M22 30l12-14h52l12 14M40 64V44h40v20"/></svg>
      <p class="c-vacio__titulo">Este proyecto no trae pasos de montaje</p>
      <p class="c-vacio__texto">Al ser piezas a medida, cada una la montas como prefieras. Aquí puedes comprobar que tienes todas las piezas.</p>
      ${boton({ texto: `Piezas · ${cuentaTexto({ ruta: {} })}`, tipo: 'secundario', accion: 'hoja-piezas', icono: 'mueble' })}
      ${boton({ texto: 'Volver a Montar', tipo: 'primario', href: rutaProyecto(idActual(st), 'montar') })}</div>
    <section class="c-bloque" data-zona="wake">${bloqueWake()}</section></div>`;
}

// Lo que sobró, calculado antes de guardarlo (después ya se usaría como retal en este mismo proyecto)
let sobrantesGuardados = null;
function sobrantesFin() {
  if (sobrantesGuardados?.id === idActual(st)) return html`<section class="c-bloque" aria-labelledby="h-sobra-fin"><h2 class="p-taller__sub" id="h-sobra-fin">Trozos que te sobran</h2>
    <p class="p-taller__texto" id="sobrantes-hecho" tabindex="-1">${sobrantesGuardados.n ? `Guardados en Tus retales: ${sobrantesGuardados.n === 1 ? '1 trozo' : `${sobrantesGuardados.n} trozos`}. Se usarán solos en tu próximo mueble.` : 'Ya estaban en Tus retales.'}</p></section>`;
  const lista = sobrantesUtiles(plan());
  if (!lista.length) return '';
  return html`<section class="c-bloque" aria-labelledby="h-sobra-fin"><h2 class="p-taller__sub" id="h-sobra-fin">Trozos que te sobran</h2>
    <ul class="c-filas c-filas--lista">${lista.map(x => html`<li><span>${textoSobrante(x)}</span></li>`)}</ul>
    <div class="c-botones">${boton({ texto: 'Guardarlos en Tus retales', tipo: 'secundario', accion: 'guardar-sobrantes', icono: 'guardar', foco: 'guardar-sobrantes' })}</div></section>`;
}

function finHtml(s) {
  const faltan = s.n - s.prog.hechos;
  return html`<div class="p-taller p-taller--fin p-taller--${NIVELES[st.ui.letraTaller]}">
    <svg class="p-taller__sello" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="28"/><path d="M19 33l9 9 17-19"/></svg>
    <h1 class="p-taller__num" id="titulo-paso">Mueble terminado</h1>
    <p class="p-taller__texto">${st.proyectos[st.plantilla].nombre}: ${s.prog.hechos} de ${s.n} pasos hechos.${faltan > 0 ? ` Te ${faltan === 1 ? 'falta 1 paso' : `faltan ${faltan} pasos`} por marcar.` : ' Buen trabajo.'}</p>
    ${faltan > 0 ? boton({ texto: `Ir al paso ${s.prog.siguiente + 1}`, tipo: 'secundario', href: rutaPaso(s.prog.siguiente), icono: 'atras' }) : ''}
    ${faltan > 0 ? '' : ensenaloHtml(st.plantilla)}
    ${sobrantesFin()}
    <section class="c-bloque"><h2 class="p-taller__sub"><label for="nota-taller">Una nota para la próxima vez (opcional)</label></h2>
      <textarea id="nota-taller" class="c-input c-nota-taller" rows="4" maxlength="500" data-cambio="nota-taller" placeholder="Qué cambiarías, qué tornillos te sobraron…">${s.t.nota || ''}</textarea>
      <div class="c-botones">${boton({ texto: 'Guardar nota', tipo: 'secundario', accion: 'guardar-nota', icono: 'guardar' })}</div></section>
    <div class="c-botones c-botones--modo">${boton({ texto: 'Ir al inicio', tipo: 'primario', accion: 'fin-inicio', icono: 'casa', bloque: true })}
      ${boton({ texto: 'Revisar los pasos', tipo: 'secundario', href: rutaPaso(0) })}
      ${boton({ texto: 'Volver a empezar', tipo: 'texto', accion: 'reiniciar' })}</div></div>`;
}

const volverHoja = () => cambiar(() => {}, { zonas: ['acciones2', 'barra'] });

export const taller = {
  titulo: ctx => { const s = situacion(ctx); return !s.n ? 'Modo taller' : s.i >= s.n ? 'Mueble terminado' : `Paso ${s.i + 1} de ${s.n}`; },
  cabecera: () => cabeceraModo('Modo taller', 'montar'),
  pintar: ctx => { const s = situacion(ctx); return !s.n ? vacioHtml(s) : s.i >= s.n ? finHtml(s) : pasoHtml(ctx, s); },
  pie: ctx => {
    const s = situacion(ctx);
    if (!s.n || s.i >= s.n) return '';
    const ultimo = s.i === s.n - 1, hecho = s.t.pasos[s.i] === true;
    // Un solo toque: marca el paso como hecho y pasa al siguiente (el interruptor "Hecho" y Anterior siguen para corregir)
    const texto = hecho ? (ultimo ? 'Terminar' : 'Siguiente') : (ultimo ? 'Hecho, terminar' : 'Hecho, siguiente');
    return html`<div class="c-pie-accion__botones c-pie-accion__botones--taller">
      ${boton({ texto: 'Anterior', tipo: 'secundario', accion: 'paso-ir', datos: { i: s.i - 1 }, deshabilitado: s.i === 0, icono: 'atras', foco: 'paso-anterior' })}
      ${boton({ texto, tipo: 'primario', accion: 'paso-hecho-ir', datos: { i: s.i + 1 }, icono: ultimo ? 'check' : 'adelante', foco: 'paso-siguiente' })}</div>`;
  },
  clasePie: 'c-pie-accion--modo',
  zonas: {
    barra: ctx => barra(ctx), hecho: ctx => hecho(ctx), 'piezas-paso': ctx => piezasPaso(ctx), dibujo: ctx => dibujo(ctx),
    acciones2: ctx => acciones2(ctx), wake: bloqueWake,
  },
  montar: (raiz, ctx) => {
    iniciarWake();
    const s = situacion(ctx);
    if (!s.n) return;
    // Recordar por dónde va (y fijar la ruta si se entró sin paso) sin repintar
    if (s.i < s.n && s.t.paso !== s.i) cambiar(x => ponerPasoTaller(x, s.i), { notificar: false });
    if (s.i >= s.n && !s.t.fin) cambiar(x => terminarTaller(x), { notificar: false });
    // Si se entró sin número de paso, la barra de direcciones pasa a decirlo (una sola vez, y solo si seguimos en el taller)
    if ((ctx.ruta.paso === null || ctx.ruta.paso === undefined) && location.hash.startsWith('#/taller/')) { ctx.ruta.paso = s.i; history.replaceState(history.state, '', rutaPaso(s.i)); }
  },
  desmontar: () => terminarWake(),
  acciones: {
    'paso-hecho': (el, ev, ctx) => {
      const s = situacion(ctx);
      cambiar(x => marcarPaso(x, s.i, el.checked), { zonas: ['barra', 'hecho', 'pie'] });
      if (el.checked) toast(s.i === s.n - 1 ? 'Último paso hecho' : `Paso ${s.i + 1} hecho`, { ms: 1500 });
    },
    'alternar-dibujo': el => { mem.tallerDibujo = !el.parentElement.open; },
    'letra-menos': () => cambiar(x => ponerLetraTaller(x, x.ui.letraTaller - 1), { zonas: 'todo' }),
    'letra-mas': () => cambiar(x => ponerLetraTaller(x, x.ui.letraTaller + 1), { zonas: 'todo' }),
    wake: accionWake,
    'hoja-pasos': (el, ev, ctx) => {
      const s = situacion(ctx);
      abrirHoja({ titulo: 'Todos los pasos', cuerpo: html`<ol class="c-lista-pasos">${s.pasos.map(p => html`<li><button type="button" class="c-paso-item${p.i === s.i ? ' c-paso-item--actual' : ''}" data-accion="ir-paso" data-i="${p.i}">
        <span class="c-paso-item__num${s.t.pasos[p.i] ? ' c-paso-item__num--hecho' : ''}" aria-hidden="true">${s.t.pasos[p.i] ? icono('check') : p.i + 1}</span>
        <span class="c-paso-item__texto">${p.texto}</span><span class="sr-only">${s.t.pasos[p.i] ? ', hecho' : ''}${p.i === s.i ? ', paso actual' : ''}</span></button></li>`)}</ol>` });
    },
    // Los pasos reemplazan la entrada del historial: Atrás sale del modo taller, no recorre los pasos
    'paso-ir': el => ir(rutaPaso(Number(el.dataset.i)), { reemplazar: true }),
    'paso-hecho-ir': (el, ev, ctx) => {
      const s = situacion(ctx), actual = s.i;
      if (actual >= s.n) return;
      const ya = s.t.pasos[actual] === true;
      cambiar(x => marcarPaso(x, actual, true), { notificar: false });
      ir(rutaPaso(Number(el.dataset.i)), { reemplazar: true });
      // El aviso va después de que se anuncie el paso nuevo ("Paso 2 de 8"), para que el lector los diga en ese orden
      if (!ya) setTimeout(() => toast(actual === s.n - 1 ? 'Último paso hecho' : `Paso ${actual + 1} hecho`, { accion: 'Deshacer',
        alAccion: () => { cambiar(x => marcarPaso(x, actual, false), { notificar: false }); ir(rutaPaso(actual), { reemplazar: true }); } }), 0);
    },
    'ir-paso': el => cerrarHoja(() => ir(rutaPaso(Number(el.dataset.i)), { reemplazar: true })),
    'hoja-piezas': (el, ev, ctx) => {
      const s = situacion(ctx);
      const c = cuentaPiezas(s.check, s.t.piezas);
      abrirHoja({ titulo: 'Piezas que tengo', alCerrar: volverHoja, cuerpo: html`<p class="c-nota" id="tengo-cuenta" role="status">Tengo ${c.tengo} de ${c.total}. Marca cada pieza cuando la tengas cortada y a mano.</p>
        <ul class="c-modo-lista">${s.check.map(p => filaCheck({ marcado: (s.t.piezas[p.id] || 0) >= p.cantidad, cambio: 'pieza-tengo', datos: { id: p.id, cantidad: p.cantidad }, prefijo: 'Tengo:',
          cuerpo: html`${letra(p.id)}<span class="c-modo-nombre">${p.nombre}${p.cantidad > 1 ? html` <span class="c-pieza__cant">×${p.cantidad}</span>` : ''}<small>${p.medida}</small></span>` }))}</ul>` });
    },
    'pieza-tengo': (el, ev, ctx) => {
      cambiar(x => ponerPiezaTengo(x, el.dataset.id, el.checked ? Number(el.dataset.cantidad) : 0), { zonas: [] });
      el.closest('.c-modo-fila').classList.toggle('c-modo-fila--hecha', el.checked);
      const s = situacion(ctx), c = cuentaPiezas(s.check, s.t.piezas), cuenta = document.getElementById('tengo-cuenta');
      if (cuenta) cuenta.textContent = `Tengo ${c.tengo} de ${c.total}. Marca cada pieza cuando la tengas cortada y a mano.`;
    },
    'nota-taller': el => { cambiar(x => ponerNotaTaller(x, el.value), { zonas: [] }); },
    'guardar-sobrantes': () => {
      const lista = sobrantesUtiles(plan()); let n = 0;
      sobrantesGuardados = { id: idActual(st), n: 0 };
      cambiar(x => { n = guardarSobrantes(x, lista); });
      sobrantesGuardados.n = n;
      cambiar(() => {}, { zonas: 'todo' });
      document.getElementById('sobrantes-hecho')?.focus();
      toast(n ? 'Trozos guardados en Tus retales' : 'Ya estaban en Tus retales');
    },
    'guardar-nota': () => { const t = document.getElementById('nota-taller'); cambiar(x => ponerNotaTaller(x, t?.value), { zonas: [] }); toast('Nota guardada'); },
    'fin-inicio': () => ir('#/'),
    reiniciar: () => { cambiar(x => reiniciarTaller(x), { zonas: [] }); ir(rutaPaso(0), { reemplazar: true }); toast('Empiezas de nuevo desde el paso 1'); },
  },
};
