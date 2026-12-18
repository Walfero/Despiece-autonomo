// Modo tienda: la lista de la compra y los cortes para el mostrador, para usar con una mano y sin cobertura.
import { html, toast } from '../dom.js?v=74';
import { icono, boton, chips, etiquetaPrecio } from '../componentes.js?v=74';
import { st, cambiar, calc, plan } from '../store.js?v=74';
import { construirRuta } from '../../rutas.js?v=74';
import { euros } from '../../plan.js?v=74';
import { listaCompra, listaMostrador, textoMostrador, firmaCortes, unidadTexto } from '../../tienda.js?v=74';
import { ponerTienda, marcarComprado, compradoDe, marcarCorte, cortesHechos, idActual, paramsDe } from '../../acciones.js?v=74';
import { imprimirProyecto } from '../imprimir.js?v=74';
import { cabeceraModo, avisoConexion, vigilarConexion, dejarDeVigilarConexion, bloqueWake, iniciarWake, terminarWake, accionWake, filaCheck } from './modo-comun.js?v=74';

const rutaTienda = (pestana = 'compra') => construirRuta({ vista: 'tienda', id: idActual(st), pestana });
const pestanaDe = ctx => (ctx.ruta.pestana === 'mostrador' ? 'mostrador' : 'compra');

function datosCompra() {
  const pl = plan();
  return { pl, lista: listaCompra(pl, compradoDe(st, pl.tienda.id)) };
}
function datosMostrador() {
  const pl = plan();
  const grupos = listaMostrador(pl), firma = firmaCortes(pl), hechos = cortesHechos(st, firma);
  const total = grupos.reduce((s, g) => s + g.cortes.length, 0);
  return { pl, grupos, firma, hechos, total, hechas: grupos.reduce((s, g) => s + g.cortes.filter(c => hechos[c.clave]).length, 0) };
}

const zonas = {
  conexion: avisoConexion,
  wake: bloqueWake,
  tiendas: () => chips({ etiqueta: 'Tienda', accion: 'tienda-modo', clase: 'c-chips--tiendas',
    items: calc().planes.map(p => ({ id: p.tienda.id, texto: p.tienda.nombre, pulsado: p.tienda.id === plan().tienda.id })) }),
};

function pestanas(actual) {
  const t = (id, texto, ic) => html`<a class="c-pestana" href="${rutaTienda(id)}" ${id === actual ? html`aria-current="page"` : ''}>${icono(ic)}<span>${texto}</span></a>`;
  return html`<nav class="c-pestanas" aria-label="Qué quieres ver">${t('compra', 'Compra', 'carro')}${t('mostrador', 'Mostrador', 'corte')}</nav>`;
}

function listaCompraHtml() {
  const { pl, lista } = datosCompra();
  return html`${lista.grupos.map(g => html`<section class="c-modo-grupo" aria-labelledby="g-${g.seccion}">
      <h2 class="c-modo-grupo__titulo" id="g-${g.seccion}">${g.seccion}</h2>
      <ul class="c-modo-lista">${g.lineas.map(l => filaCheck({
        marcado: l.hecho, cambio: 'compra-hecho', datos: { mat: l.mat }, prefijo: 'Ya en el carro:',
        cuerpo: html`<span class="c-modo-cant">${l.cantidad}<small>${unidadTexto(l)}</small></span>
          <span class="c-modo-nombre">${l.nombre}<small><b class="c-modo-importe">${euros(l.subtotal)}</b>${l.cantidad > 1 ? ` (${euros(l.precio)} cada uno)` : ''} ${etiquetaPrecio(l.estado)}</small></span>` }))}</ul></section>`)}
    ${pl.cortes ? html`<p class="c-modo-info">${icono('corte')}<span><b>${pl.cortes} cortes en tienda</b> (${euros(pl.costeCortes)}). ${pl.tienda.corte.nota} Pásate por el mostrador con la lista de cortes.</span></p>` : ''}
    ${pl.avisos.filter(a => /No hay precio|no cabe|más larga/.test(a)).map(a => html`<div class="c-aviso c-aviso--grave" role="note">${icono('aviso')}<p>${a}</p></div>`)}`;
}

function listaMostradorHtml() {
  const { pl, grupos, hechos } = datosMostrador();
  if (!grupos.length) return html`<p class="c-nota">No hay cortes que pedir: todo sale de tus retales.</p>`;
  return html`<p class="c-modo-info">${icono('corte')}<span>${pl.cortes} cortes en total. ${pl.tienda.corte.nota}</span></p>
    ${pl.avisos.filter(a => /menos de 23 cm|no cabe|más larga/.test(a)).map(a => html`<div class="c-aviso" role="note">${icono('aviso')}<p>${a}</p></div>`)}
    ${grupos.map((g, gi) => html`<section class="c-modo-grupo" aria-labelledby="m-${gi}">
      <h2 class="c-modo-grupo__titulo" id="m-${gi}">${g.titulo}</h2>
      <p class="c-modo-piezas"><b>Piezas:</b> ${g.piezas.map(p => `${p.label} ${p.h ? `${p.w}×${p.h}` : p.w}`).join(' · ')}</p>
      <ul class="c-modo-lista">${g.cortes.map(c => filaCheck({
        marcado: hechos[c.clave] === true, cambio: 'corte-hecho', datos: { clave: c.clave }, prefijo: 'Corte hecho:',
        cuerpo: html`<span class="c-modo-cant">${c.n}</span><span class="c-modo-nombre">${c.texto}</span>` }))}</ul></section>`)}
    <div class="c-botones">${boton({ texto: 'Enviar como imagen', tipo: 'secundario', accion: 'imagen-mostrador', icono: 'compartir' })}${boton({ texto: 'Copiar lista', tipo: 'secundario', accion: 'copiar-mostrador', icono: 'copiar' })}
      ${boton({ texto: 'PDF / imprimir', tipo: 'secundario', accion: 'pdf', icono: 'imprimir' })}</div>`;
}

const barra = (a, b) => html`<span class="c-barra" aria-hidden="true"><span style="width:${b ? Math.round(100 * a / b) : 0}%"></span></span>`;

function pieTotal(ctx) {
  if (pestanaDe(ctx) === 'mostrador') {
    const { hechas, total } = datosMostrador();
    return html`<span class="c-pie-modo__linea"><b>${hechas} de ${total}</b> cortes hechos</span>${barra(hechas, total)}`;
  }
  const { lista } = datosCompra();
  return html`<span class="c-pie-modo__linea"><b>${lista.hechas} de ${lista.n}</b> en el carro · Falta <b>${euros(lista.falta)}</b></span>${barra(lista.hechas, lista.n)}`;
}

export const tienda = {
  titulo: ctx => (pestanaDe(ctx) === 'mostrador' ? 'Modo tienda · Mostrador' : 'Modo tienda · Compra'),
  cabecera: () => cabeceraModo('Modo tienda', 'compra'),
  pintar: ctx => {
    const p = pestanaDe(ctx);
    return html`<div class="p-tienda">
      <h1 class="c-titulo-pantalla c-titulo-pantalla--modo">${p === 'compra' ? 'Qué comprar' : 'Cortes para el mostrador'}</h1>
      <div data-zona="conexion" role="status">${avisoConexion()}</div>
      ${pestanas(p)}
      <div data-zona="tiendas">${zonas.tiendas()}</div>
      <div data-zona="lista">${p === 'compra' ? listaCompraHtml() : listaMostradorHtml()}</div>
      <section class="c-bloque" data-zona="wake">${bloqueWake()}</section></div>`;
  },
  pie: ctx => html`<div class="c-pie-modo__estado" data-zona="pie-total" role="status">${pieTotal(ctx)}</div>
    <div class="c-pie-accion__botones">${pestanaDe(ctx) === 'compra'
      ? boton({ texto: 'Ver cortes del mostrador', tipo: 'primario', href: rutaTienda('mostrador'), icono: 'corte', bloque: true })
      : boton({ texto: 'Volver a la compra', tipo: 'primario', href: rutaTienda('compra'), icono: 'carro', bloque: true })}</div>`,
  pieTotal, clasePie: 'c-pie-accion--modo',
  zonas: { ...zonas, lista: ctx => (pestanaDe(ctx) === 'compra' ? listaCompraHtml() : listaMostradorHtml()) },
  montar: () => { vigilarConexion(); iniciarWake(); },
  desmontar: () => { dejarDeVigilarConexion(); terminarWake(); },
  acciones: {
    'tienda-modo': el => cambiar(s => ponerTienda(s, el.dataset.id), { zonas: ['tiendas', 'lista'], proyecto: true }),
    'compra-hecho': el => {
      const pl = plan();
      cambiar(s => marcarComprado(s, pl.tienda.id, el.dataset.mat, el.checked), { zonas: [] });
      el.closest('.c-modo-fila').classList.toggle('c-modo-fila--hecha', el.checked);
    },
    'corte-hecho': el => {
      const firma = firmaCortes(plan());
      cambiar(s => marcarCorte(s, firma, el.dataset.clave, el.checked), { zonas: [] });
      el.closest('.c-modo-fila').classList.toggle('c-modo-fila--hecha', el.checked);
    },
    wake: accionWake,
    // La hoja como imagen: en el móvil se comparte (WhatsApp…); si no se puede, se descarga
    'imagen-mostrador': async () => {
      const { imagenCortes } = await import('../compartir-imagen.js?v=74');
      const { pl, grupos } = datosMostrador();
      const png = await imagenCortes({ titulo: paramsDe(st).nombre || 'Mi mueble', tienda: pl.tienda.nombre, grupos });
      if (!png) { toast('No se pudo crear la imagen'); return; }
      const f = new File([png], 'cortes-despiece.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Cortes para el mostrador' }); } catch { /* cancelado */ } return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Imagen descargada');
    },
    'copiar-mostrador': async () => {
      try { await navigator.clipboard.writeText(textoMostrador(plan(), paramsDe(st).nombre)); toast('Lista copiada'); } catch { toast('No se pudo copiar'); }
    },
    pdf: () => imprimirProyecto(),
  },
};
