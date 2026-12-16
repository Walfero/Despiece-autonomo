// Comunidad: proyectos que publican otros aficionados. Se ven, se les da me gusta y se copian para hacerlos.
import { html, crudo, euros0, fechaCorta, toast } from '../dom.js?v=16';
import { icono, boton, vacio } from '../componentes.js?v=16';
import { cambiar } from '../store.js?v=16';
import { ir } from '../nav.js?v=16';
import { vista3D } from '../../dibujo.js?v=16';
import { PLANTILLAS } from '../../model.js?v=16';
import { listar, obtener, misMeGusta, alternarMeGusta, contarCopia, borrarPublicado, disenoPublicado, sesion, salir } from '../../comunidad.js?v=16';

// Lo descargado se guarda mientras dura la visita
const m = { orden: 'recientes', lista: null, error: '', cargando: false, detalle: new Map(), gustan: null, pedidoDetalle: '' };
const sinRed = e => (navigator.onLine === false ? 'Sin conexión: la comunidad necesita internet.' : e.message);

async function cargarLista() {
  if (m.cargando) return;
  m.cargando = true; m.error = '';
  try { [m.lista, m.gustan] = await Promise.all([listar({ orden: m.orden }), m.gustan || misMeGusta()]); }
  catch (e) { m.error = sinRed(e); }
  m.cargando = false;
  cambiar(() => {}, { zonas: ['contenido'] });
}

async function cargarDetalle(id) {
  if (m.pedidoDetalle === id) return;
  m.pedidoDetalle = id; m.error = '';
  try {
    const [p, g] = await Promise.all([obtener(id), m.gustan || misMeGusta()]);
    m.gustan = g;
    m.detalle.set(id, p || 'no');
  } catch (e) { m.error = sinRed(e); m.pedidoDetalle = ''; }
  cambiar(() => {}, { zonas: 'todo' });
}

const dibujo = (p, decorativo = true) => {
  const d = disenoPublicado(p);
  return d && d.cajas.length ? crudo(vista3D(d.cajas, decorativo ? { decorativo: true } : { etiqueta: `Dibujo 3D de ${p.titulo}` })) : icono('lapiz', 'c-icono--grande');
};
const coste = p => (p.coste != null ? html`<span class="c-dato">${icono('carro')}<span>≈ ${euros0(p.coste)}</span></span>` : '');
const contadores = p => html`<span class="c-dato">${icono('corazon')}<span>${p.me_gusta}<span class="sr-only"> me gusta</span></span></span>
  <span class="c-dato">${icono('copiar')}<span>${p.copias}<span class="sr-only"> lo han hecho</span></span></span>`;

function tarjeta(p) {
  return html`<li><a class="c-tarjeta c-tarjeta--idea" href="#/comunidad/${p.id}">
    <span class="c-tarjeta__mini">${dibujo(p)}</span>
    <span class="c-tarjeta__cuerpo">
      <b class="c-tarjeta__titulo">${p.titulo}</b>
      <small class="c-tarjeta__desc">de ${p.autor_nombre} · ${PLANTILLAS[p.plantilla].nombre}</small>
      <span class="c-tarjeta__meta">${coste(p)}${contadores(p)}</span>
    </span></a></li>`;
}

function listaHtml() {
  const s = sesion();
  const chip = (id, t) => html`<button type="button" class="c-chip" aria-pressed="${String(m.orden === id)}" data-accion="com-orden" data-id="${id}">${t}</button>`;
  const cuerpo = m.error ? vacio({ titulo: 'No se pudo cargar la comunidad', texto: m.error, accion: boton({ texto: 'Reintentar', tipo: 'primario', accion: 'com-reintentar' }) })
    : !m.lista ? html`<p class="c-nota" role="status">Cargando proyectos…</p>`
    : !m.lista.length ? vacio({ titulo: 'Aún no hay proyectos publicados', texto: 'Sé el primero: abre uno de tus proyectos y, en su menú, pulsa «Publicar en la comunidad».', accion: boton({ texto: 'Ver las ideas', tipo: 'primario', href: '#/catalogo' }) })
    : html`<ul class="c-rejilla c-rejilla--comunidad">${m.lista.map(tarjeta)}</ul>`;
  return html`<div class="c-chips" role="group" aria-label="Ordenar">${chip('recientes', 'Recientes')}${chip('populares', 'Más gustados')}</div>
    ${cuerpo}
    <p class="c-nota">${s ? html`Has entrado como ${s.email}. <button type="button" class="c-enlace c-enlace--boton" data-accion="com-salir">Salir</button>` : 'Para publicar o dar me gusta, entra con tu correo desde el menú de un proyecto: «Publicar en la comunidad».'}</p>`;
}

function detalleHtml(id) {
  const p = m.detalle.get(id);
  if (m.error) return vacio({ titulo: 'No se pudo cargar el proyecto', texto: m.error, accion: boton({ texto: 'Reintentar', tipo: 'primario', accion: 'com-reintentar' }) });
  if (!p) return html`<p class="c-nota" role="status">Cargando proyecto…</p>`;
  if (p === 'no') return vacio({ titulo: 'Ese proyecto ya no está', texto: 'Puede que su autor lo haya quitado.', accion: boton({ texto: 'Ver la comunidad', tipo: 'primario', href: '#/comunidad' }) });
  const d = disenoPublicado(p), s = sesion();
  const gusta = !!m.gustan?.has(p.id);
  const mio = !!s && s.usuario === p.autor;
  const nPiezas = d ? d.piezas.reduce((t, x) => t + x.cantidad, 0) : 0;
  return html`<article class="p-publicado">
    <p class="c-nota">de <b>${p.autor_nombre}</b>${p.creado ? ` · ${fechaCorta(p.creado)}` : ''} · ${PLANTILLAS[p.plantilla].nombre}</p>
    <figure class="c-vista">${dibujo(p, false)}</figure>
    ${p.descripcion ? html`<p class="p-publicado__texto">${p.descripcion}</p>` : ''}
    <dl class="c-cifras c-cifras--4">
      ${p.coste != null ? html`<div><dt>coste al publicarlo</dt><dd>≈ ${euros0(p.coste)}</dd></div>` : ''}
      <div><dt>piezas</dt><dd>${nPiezas}</dd></div>
      <div><dt>me gusta</dt><dd>${p.me_gusta}</dd></div>
      <div><dt>lo han hecho</dt><dd>${p.copias}</dd></div>
    </dl>
    <div class="c-botones">
      ${boton({ texto: gusta ? 'Te gusta' : 'Me gusta', tipo: 'secundario', accion: 'com-gusta', datos: { id: p.id }, icono: 'corazon', extra: `aria-pressed="${gusta}"` })}
      ${mio ? boton({ texto: 'Quitar de la comunidad', tipo: 'texto', accion: 'com-borrar', datos: { id: p.id }, icono: 'papelera' }) : ''}
    </div>
    <p class="c-nota">Al hacerlo se abre en tu app con sus medidas: puedes cambiarlas, ver la lista de la compra con los precios de hoy y guardarlo en Mis proyectos.</p>
  </article>`;
}

export default {
  titulo: ctx => (ctx.ruta.id ? 'Proyecto de la comunidad' : 'Comunidad'),
  cabecera: ctx => html`<div class="c-cabecera__fila"><a class="c-cabecera__atras" href="${ctx.ruta.id ? '#/comunidad' : '#/'}" aria-label="${ctx.ruta.id ? 'Volver a la comunidad' : 'Volver al inicio'}">${icono('atras')}</a><span class="c-cabecera__titulo">Comunidad</span></div>`,
  pintar: ctx => {
    const p = ctx.ruta.id ? m.detalle.get(ctx.ruta.id) : null;
    return html`<div class="p-comunidad">
      <h1 class="c-titulo-pantalla">${ctx.ruta.id ? (p && p !== 'no' ? p.titulo : 'Proyecto de la comunidad') : 'Comunidad'}</h1>
      ${ctx.ruta.id ? '' : html`<p class="c-nota">Proyectos que han hecho otros aficionados, con su despiece y su lista de la compra. Copia el que te guste y ajústalo a tu espacio.</p>`}
      <div data-zona="contenido">${ctx.ruta.id ? detalleHtml(ctx.ruta.id) : listaHtml()}</div></div>`;
  },
  pie: ctx => {
    const p = ctx.ruta.id ? m.detalle.get(ctx.ruta.id) : null;
    if (!p || p === 'no') return '';
    return html`<div class="c-pie-accion__botones">${boton({ texto: 'Hacer este proyecto', tipo: 'primario', accion: 'com-copiar', datos: { id: p.id }, icono: 'copiar', bloque: true })}</div>`;
  },
  zonas: { contenido: ctx => (ctx.ruta.id ? detalleHtml(ctx.ruta.id) : listaHtml()) },
  montar: (raiz, ctx) => {
    if (ctx.ruta.query?.includes('entrado=1')) {
      history.replaceState(null, '', '#/comunidad'); ctx.ruta.query = ''; m.gustan = null;
      toast('Has entrado. Abre tu proyecto y, en su menú, pulsa «Publicar en la comunidad».');
    }
    if (ctx.ruta.id) { if (!m.detalle.has(ctx.ruta.id)) cargarDetalle(ctx.ruta.id); }
    else if (!m.lista && !m.error) cargarLista();
  },
  acciones: {
    'com-orden': el => { if (m.orden === el.dataset.id) return; m.orden = el.dataset.id; m.lista = null; cambiar(() => {}, { zonas: ['contenido'] }); cargarLista(); },
    'com-reintentar': () => { m.error = ''; m.lista = null; m.pedidoDetalle = ''; m.detalle.clear(); cambiar(() => {}, { zonas: 'todo' }); },
    'com-salir': () => { salir(); m.gustan = new Set(); toast('Has salido de la comunidad'); cambiar(() => {}, { zonas: ['contenido'] }); },
    'com-gusta': async el => {
      if (!sesion()) { toast('Para dar me gusta, entra con tu correo: en el menú de un proyecto, «Publicar en la comunidad».'); return; }
      const id = el.dataset.id, p = m.detalle.get(id);
      try {
        const n = await alternarMeGusta(id);
        if (!m.gustan) m.gustan = new Set();
        if (m.gustan.has(id)) m.gustan.delete(id); else m.gustan.add(id);
        if (p && p !== 'no') p.me_gusta = Number(n) || 0;
        m.lista = null; // el orden por me gusta cambia
        cambiar(() => {}, { zonas: ['contenido'] });
      } catch (e) { toast(e.message); }
    },
    'com-copiar': el => {
      const p = m.detalle.get(el.dataset.id);
      if (!p || p === 'no') return;
      contarCopia(p.id);
      p.copias++;
      ir(`#/p/ses/elegir?${p.enlace}`);
    },
    'com-borrar': async el => {
      try { await borrarPublicado(el.dataset.id); m.detalle.delete(el.dataset.id); m.lista = null; toast('Proyecto quitado de la comunidad'); ir('#/comunidad'); }
      catch (e) { toast(e.message); }
    },
  },
};
