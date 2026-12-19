// Etapa 4: comparar tiendas, acabado, precios editables y lista de la compra.
import { html, toast, invalidar, enfocarClave, poner, euros0 } from '../dom.js?v=99';
import { icono, boton, chips, etiquetaPrecio } from '../componentes.js?v=99';
import { st, cambiar, calc, plan } from '../store.js?v=99';
import { construirRuta } from '../../rutas.js?v=99';
import { euros, faltantes, etiquetaImporte } from '../../plan.js?v=99';
import { FECHA_PRECIOS, enlaceBusqueda } from '../../precios.js?v=99';
import { ACABADOS, transporte, consejoCoche, kgTexto } from '../../extras.js?v=99';
import { ponerTienda, ponerAcabado, ponerParam, ponerPrecio, restablecerPrecios, marcarComprado, compradoDe, paramsDe, idActual } from '../../acciones.js?v=99';
import { enlaceCompartir } from '../../enlace.js?v=99';
import { textoCompra, unidadTexto, quedaPorComprar, tablerosCasiVacios, textoCasiVacio } from '../../tienda.js?v=99';
import { imprimirProyecto } from '../imprimir.js?v=99';
import { cifrasEtapa, cuentaMaterial } from './comun-proyecto.js?v=99';
import { enviarTexto } from '../enviar.js?v=99';
import { materialQueAhorra } from '../../calculo.js?v=99';

const TODAS = ['resumen', 'comparativa', 'acabado', 'lista', 'transporte'];
const opts = { zonas: TODAS, proyecto: true };

/** Arriba del todo: cuánto cuesta, dónde, y cuánto material es. */
function resumen() {
  const pl = plan();
  const { tableros, listones } = cuentaMaterial(pl);
  const faltan = faltantes(pl);
  const total = calc().diseno.piezas.reduce((n, p) => n + p.cantidad, 0);
  const aviso = faltan.some(a => a.startsWith('No hay precio'))
    ? 'Faltan precios de materiales o herrajes.'
    : `Solo se incluyen ${total - faltan.length} de ${total} piezas. Revisa las medidas.`;
  const prods = pl.lineas.filter(l => l.cantidad > 0).length;
  const kg = transporte(pl).kg;
  return html`<div class="c-resumen-compra">
      <p class="c-resumen-compra__total"><span>${etiquetaImporte(pl)} en ${pl.tienda.nombre}</span><b>${pl.aprox >= 0.5 ? '≈ ' : ''}${euros(pl.total)}</b>
        ${faltan.length ? html`<strong role="alert">Lista incompleta. ${aviso}</strong>` : pl.aprox >= 0.5 ? html`<small>Entre ${euros(pl.total - pl.margen)} y ${euros(pl.total + pl.margen)}</small>` : html`<small>Todos los precios confirmados</small>`}</p>
      ${cifrasEtapa([[prods, prods === 1 ? 'producto' : 'productos'], tableros ? [tableros, tableros === 1 ? 'tablero' : 'tableros'] : null, listones ? [listones, listones === 1 ? 'listón' : 'listones'] : null, kg ? [kgTexto(kg), 'a cargar'] : null], 'Resumen de la compra')}</div>`;
}

function comparativa() {
  const { planes, mezcla, minTotal } = calc();
  const act = plan();
  const comparables = planes.every(p => !faltantes(p).length);
  const ahorro = minTotal - mezcla.total;
  return html`<div class="c-tiendas">${planes.map(p => html`
    <button type="button" class="c-tienda" aria-pressed="${String(p.tienda.id === act.tienda.id)}" data-accion="tienda" data-id="${p.tienda.id}" data-foco="tienda-${p.tienda.id}" style="--c:${p.tienda.color}">
      <span class="c-tienda__nombre">${p.tienda.nombre}</span>
      <b class="c-tienda__total">${euros(p.total)}</b>
      ${!comparables ? html`<small>${faltantes(p).length ? 'Subtotal' : 'Lista completa'}</small>` : p.total === minTotal ? html`<small class="c-tienda__barata">${icono('estrella')}Más barata</small>` : html`<small>+${euros(p.total - minTotal)}</small>`}
    </button>`)}</div>
    ${comparables && mezcla.tiendas.length > 1 && ahorro >= 5 ? html`<details class="c-detalle c-detalle--tarjeta"><summary>Mezclando tiendas ahorras ${euros(ahorro)}, pero irás a ${mezcla.tiendas.length} tiendas</summary>
      <p class="c-nota">Total mezclando: <b>${euros(mezcla.total)}</b></p>
      <ul class="c-filas c-filas--lista">${mezcla.elegidas.map(e => html`<li><span>${e.linea.nombre} ×${e.linea.cantidad}</span><span>${e.tienda.nombre} · ${euros(e.linea.subtotal)}</span></li>`)}</ul></details>` : ''}
    ${comparables ? materialBarato() : ''}`;
}

/** Otro material de la plantilla bastante más barato: se dice con su pega y se cambia con un toque. */
function materialBarato() {
  const m = materialQueAhorra(st);
  if (!m) return '';
  return html`<div class="c-aviso" role="note">${icono('estrella')}<div>
    <p>Con <b>${m.nombre.toLowerCase()}</b> en vez de ${m.actual.toLowerCase()} te ahorras unos <b>${euros0(Math.round(m.ahorro))}</b>. ${m.ayuda || ''}</p>
    ${boton({ texto: `Cambiar a ${m.nombre.toLowerCase()}`, tipo: 'secundario', accion: 'material-barato', datos: { id: m.valor }, foco: 'material-barato' })}</div></div>`;
}

function acabado() {
  return html`<h2 class="c-bloque__titulo" id="h-acabado">Acabado</h2>
    ${chips({ etiqueta: 'Acabado', accion: 'acabado', items: ACABADOS.map(([id, t]) => ({ id, texto: t, pulsado: id === st.acabado })) })}
    <p class="c-nota">Calcula los botes según la superficie a dos manos. La melamina no se pinta. Si va a estar fuera, elige lasur de exterior: protege del sol y la lluvia.</p>`;
}

function transporteHtml() {
  const tr = transporte(plan());
  if (!tr.kg) return '';
  const largo = m => (m / 1000).toFixed(2).replace('.', ',');
  return html`<h2 class="c-bloque__titulo">Para llevarlo a casa</h2>
    <dl class="c-cifras"><div><dt>de material a cargar</dt><dd>${kgTexto(tr.kg)}</dd></div><div><dt>la pieza más larga</dt><dd>${largo(tr.largo)} m</dd></div></dl>
    <p class="c-nota">${consejoCoche(tr.largo)} Si no tienes coche, pregunta por el envío a domicilio.${tr.sobrante > Math.max(tr.largo, 1000) ? ` El sobrante más largo mide ${largo(tr.sobrante)} m: pide que te lo corten en trozos que te quepan.` : ''}${tr.tableroMasPesado > 25 ? ` Un tablero entero pesa ${kgTexto(tr.tableroMasPesado)}: pide ayuda para cargarlo o que te lo corten antes de moverlo.` : ''}</p>`;
}

/** «Te queda por comprar», solo cuando hay algo marcado como «Ya lo tengo». */
const textoQueda = (pl, comp) => html`Ya tienes parte: te queda por comprar <b>${euros(quedaPorComprar(pl, comp))}</b>`;

function lista() {
  const pl = plan();
  const comp = compradoDe(st, pl.tienda.id);
  const faltan = faltantes(pl);
  // Piezas demasiado pequeñas para la sierra de la tienda: mejor saberlo antes de ir, no al llegar al mostrador
  const pequenas = pl.avisos.filter(a => /menos de 23 cm/.test(a))
    .map(a => a.replace(/^Las piezas (.+?) miden/, (_, l) => `Las piezas ${[...new Set(l.split(', ').map(x => x.replace(/\d+$/, '')))].join(', ')} miden`));
  const pct = 100 * pl.seguro / (pl.total || 1);
  const corteSinConfirmar = !(pl.precioCorte > 0) && pl.tienda.corte.estado !== 'web' && st.precios?.[`${pl.tienda.id}.corte`] == null;
  const textoCorte = pl.precioCorte > 0 ? `${euros(pl.precioCorte)} por corte` : corteSinConfirmar ? '¿Gratis? Pregunta' : 'Corte gratis';
  const usaRetales = pl.materiales.some(m => (m.retales || []).length);
  return html`${faltan.length ? html`<div class="c-aviso c-aviso--grave" role="alert">${icono('aviso')}<p><b>Lista incompleta:</b> ${faltan.join(' ')} Esas piezas no están en el total.</p></div>` : ''}
    ${pequenas.map(a => html`<div class="c-aviso" role="note">${icono('aviso')}<p>${a}</p></div>`)}
    ${tablerosCasiVacios(pl).map(t => html`<div class="c-aviso" role="note">${icono('aviso')}<p>${textoCasiVacio(t)}. Si tienes un retal de ese tamaño, apúntalo en <a href="${construirRuta({ vista: 'piezas', id: idActual(st) })}">Piezas → Tus retales</a> y te ahorras ${euros(t.precio)}.</p></div>`)}
    <ul class="c-compra">${pl.lineas.filter(l => l.cantidad > 0).map(l => {
      const prod = l.prod;
      const url = prod.url || enlaceBusqueda(pl.tienda, prod.q || prod.nombre);
      const estado = prod.editado ? 'tuyo' : prod.estado === 'web' ? 'web' : 'aprox';
      const nombrePrecio = `${euros(prod.precio)}, ${prod.editado ? 'precio puesto por ti' : prod.estado === 'web' ? 'precio visto en la web' : 'precio aproximado'}. Cambiar precio de ${l.nombre}`;
      return html`<li class="c-linea${comp[l.mat] ? ' c-linea--hecha' : ''}">
        <input type="checkbox" class="c-check" data-cambio="comprado" data-mat="${l.mat}" ${comp[l.mat] ? 'checked' : ''} aria-label="Ya lo tengo: ${l.cantidad} ${unidadTexto(l)} ${l.nombre}" title="Ya lo tengo">
        <div class="c-linea__desc"><b>${l.cantidad} ${unidadTexto(l)} ${l.nombre}</b>
          ${l.necesita && l.unidad !== 'ud' ? html`<small>Necesitas ${l.necesita} ${l.necesitaUnidad}.</small>` : ''}
          ${prod.nota ? html`<small>${prod.nota}</small>` : ''}
          <a class="c-enlace" href="${url}" target="_blank" rel="noopener">${prod.url ? 'Ver en la web' : 'Buscar en la web'}<span class="sr-only"> ${prod.nombre || l.nombre} (abre en pestaña nueva)</span></a></div>
        <div class="c-linea__precio">
          <button type="button" class="c-precio" data-accion="editar-precio" data-mat="${l.mat}" data-nombre="${l.nombre}" data-foco="precio-${l.mat}" aria-label="${nombrePrecio}">${euros(prod.precio)}</button>
          ${etiquetaPrecio(estado)}<b>${euros(l.subtotal)}</b></div></li>`;
    })}
    <li class="c-linea c-linea--corte"><span class="c-linea__vacio"></span>
      <div class="c-linea__desc"><b>${pl.cortes} cortes en tienda</b><small>${pl.tienda.corte.nota}</small></div>
      <div class="c-linea__precio"><button type="button" class="c-precio" data-accion="editar-precio" data-mat="corte" data-nombre="el corte" data-foco="precio-corte" aria-label="${textoCorte}. Cambiar precio del corte">${textoCorte}</button><b>${euros(pl.costeCortes)}</b></div></li>
    </ul>
    <div class="c-total"><span>${etiquetaImporte(pl)} en ${pl.tienda.nombre}</span><b>${euros(pl.total)}</b></div>
    <p class="c-queda" id="c-queda" role="status"${Object.values(comp).some(Boolean) ? '' : ' hidden'}>${textoQueda(pl, comp)}</p>
    <div class="c-fiabilidad">
      <div class="c-barra c-barra--ok" role="img" aria-label="${Math.round(pct)} % del total con precio visto en la web"><span style="width:${pct.toFixed(1)}%"></span></div>
      <p><b>${euros(pl.seguro)}</b> con precio visto en la web o puesto por ti.
      ${pl.aprox >= 0.5 ? html`<b>${euros(pl.aprox)}</b> es aproximado (se calcula un ±20 %): el total puede ir de <b>${euros(pl.total - pl.margen)}</b> a <b>${euros(pl.total + pl.margen)}</b>.` : 'Todo el total está confirmado.'}</p>
    </div>
    <p class="c-nota">No incluye herramientas ni transporte.${st.acabado === 'no' ? ' Si vas a barnizar o pintar, elige el acabado y se añade a la lista.' : ''}${usaRetales ? ' Ya descuenta lo que sale de tus retales.' : ''}</p>
    <div class="c-botones">
      ${boton({ texto: 'Enviar lista', tipo: 'secundario', accion: 'enviar-compra', icono: 'compartir' })}
      ${boton({ texto: 'Copiar lista', tipo: 'secundario', accion: 'copiar-compra', icono: 'copiar' })}
      ${boton({ texto: 'PDF del proyecto', tipo: 'secundario', accion: 'pdf', icono: 'imprimir' })}
      ${Object.keys(st.precios).length ? boton({ texto: 'Volver a los precios originales', tipo: 'texto', accion: 'reset-precios', foco: 'reset-precios' }) : ''}</div>`;
}

const zonas = { resumen, comparativa, acabado, lista, transporte: transporteHtml };

function editarPrecio(btn) {
  const mat = btn.dataset.mat, pl = plan();
  const actual = mat === 'corte' ? pl.precioCorte : pl.lineas.find(l => l.mat === mat).prod.precio;
  const inp = document.createElement('input');
  inp.type = 'number'; inp.inputMode = 'decimal'; inp.step = '0.01'; inp.min = '0';
  inp.value = actual; inp.className = 'c-precio-input';
  inp.setAttribute('aria-label', `Nuevo precio en euros de ${btn.dataset.nombre || ''}`);
  invalidar(btn.closest('[data-zona]'));
  btn.replaceWith(inp); inp.focus(); inp.select();
  let hecho = false, avisado = false;
  const fin = () => {
    if (hecho) return;
    const texto = String(inp.value).trim(), v = Number(texto.replace(',', '.'));
    const valido = texto !== '' && Number.isFinite(v) && v >= 0 && v < 100000;
    // Un precio que no vale se explica junto al campo y se da otra oportunidad (si se sale otra vez, se descarta)
    if (!inp.dataset.cancelar && !valido && !avisado) {
      avisado = true;
      const msg = document.createElement('p');
      msg.className = 'c-campo__aviso'; msg.id = 'precio-error'; msg.setAttribute('role', 'alert');
      msg.textContent = 'Escribe un precio válido en euros, por ejemplo 12,50.';
      inp.setAttribute('aria-invalid', 'true'); inp.setAttribute('aria-describedby', 'precio-error');
      inp.after(msg);
      inp.addEventListener('blur', fin, { once: true });
      setTimeout(() => inp.focus(), 0);
      return;
    }
    hecho = true;
    let guardado = false;
    if (!inp.dataset.cancelar && valido && v !== actual) {
      cambiar(s => ponerPrecio(s, pl.tienda.id, mat, v), opts); guardado = true;
    } else cambiar(() => {}, opts);
    if (guardado) {
      toast(mat === 'corte' ? 'Precio guardado en este móvil' : 'Precio guardado. Gracias: nos sirve para corregirlo a todos');
      // Sin nombre ni cuenta: producto, tienda y precio. Si no hay conexión, no pasa nada.
      if (mat !== 'corte') import('../../comunidad.js?v=99').then(m => m.avisarPrecio({ tienda: pl.tienda.id, producto: mat, antes: actual, ahora: v })).catch(() => {});
      if (mat !== 'corte') import('../../medir.js?v=99').then(m => m.medir('precio')).catch(() => {});
    }
    enfocarClave(document, `precio-${mat}`);
  };
  inp.addEventListener('blur', fin, { once: true });
  inp.addEventListener('keydown', ev => {
    if (ev.key === 'Enter') { ev.preventDefault(); inp.blur(); }
    if (ev.key === 'Escape') { inp.dataset.cancelar = '1'; inp.blur(); }
  });
}

export default {
  titulo: () => 'Compra',
  pintar: () => html`<h1 class="c-titulo-pantalla p-todo">Compra</h1>
    <p class="c-nota p-todo">Precios con IVA consultados en ${FECHA_PRECIOS}. Los marcados como <b>Aproximado</b> no se han podido comprobar en la web. Si ves uno mal, tócalo y corrígelo: nos ayuda a actualizarlo para todos.</p>
    <div class="p-todo" data-zona="resumen">${resumen()}</div>
    <div class="p-col">
    <section class="c-bloque c-bloque--tiendas" aria-labelledby="h-tiendas"><h2 class="c-bloque__titulo" id="h-tiendas">Dónde comprar</h2>
      <div data-zona="comparativa">${comparativa()}</div></section>
    <section class="c-bloque c-bloque--compra" aria-labelledby="h-lista"><h2 class="c-bloque__titulo" id="h-lista">Lista de la compra</h2>
      <div data-zona="lista">${lista()}</div></section></div>
    <div class="p-col">
    <section class="c-bloque" data-zona="acabado" aria-labelledby="h-acabado">${acabado()}</section>
    <section class="c-bloque" data-zona="transporte">${transporteHtml()}</section>
    <section class="c-cta-modo" aria-labelledby="h-ir-tienda"><h2 id="h-ir-tienda" class="c-cta-modo__titulo">Cuando vayas a la tienda</h2>
      <p>La lista en letra grande para ir marcando lo que metes en el carro, y los cortes para el mostrador. Funciona sin cobertura.</p>
      ${boton({ texto: 'Ir de compras (modo tienda)', tipo: 'secundario', href: construirRuta({ vista: 'tienda', id: idActual(st), pestana: 'compra' }), icono: 'carro', bloque: true })}</section></div>`,
  zonas,
  acciones: {
    tienda: el => cambiar(s => ponerTienda(s, el.dataset.id), opts),
    'material-barato': el => {
      const nombre = materialQueAhorra(st)?.nombre;
      cambiar(s => ponerParam(s, 'tablero', el.dataset.id), opts);
      document.querySelector('[data-foco="tienda-' + plan().tienda.id + '"]')?.focus();
      toast(`Material cambiado${nombre ? ` a ${nombre.toLowerCase()}` : ''}. Puedes volver a cambiarlo en Elegir.`, { ms: 5000 });
    },
    acabado: el => cambiar(s => ponerAcabado(s, el.dataset.id), opts),
    'editar-precio': el => editarPrecio(el),
    'reset-precios': () => { cambiar(restablecerPrecios, opts); toast('Precios originales'); },
    comprado: el => {
      const pl = plan();
      cambiar(s => marcarComprado(s, pl.tienda.id, el.dataset.mat, el.checked), { zonas: [] });
      el.closest('.c-linea').classList.toggle('c-linea--hecha', el.checked);
      // Se actualiza solo la línea de lo que queda: repintar la lista movería el foco de la casilla
      const q = document.getElementById('c-queda'), comp = compradoDe(st, pl.tienda.id);
      if (q) { q.hidden = !Object.values(comp).some(Boolean); poner(q, textoQueda(pl, comp)); }
    },
    // Al móvil de quien va a la tienda (o al grupo de casa)
    'enviar-compra': () => enviarTexto(`Lista de la compra: ${paramsDe(st).nombre}`, textoCompra(plan(), paramsDe(st).nombre, enlaceCompartir(st, location.origin + location.pathname), compradoDe(st, plan().tienda.id))),
    'copiar-compra': async () => {
      const txt = textoCompra(plan(), paramsDe(st).nombre, enlaceCompartir(st, location.origin + location.pathname), compradoDe(st, plan().tienda.id));
      try { await navigator.clipboard.writeText(txt); toast('Lista copiada'); } catch { toast('No se pudo copiar'); }
    },
    pdf: () => imprimirProyecto(),
  },
};
