// Comunidad: proyectos que publican otros aficionados. Se ven, se les da me gusta y se copian para hacerlos.
import { html, crudo, euros0, fechaCorta, toast } from '../dom.js?v=19';
import { icono, boton, vacio } from '../componentes.js?v=19';
import { cambiar } from '../store.js?v=19';
import { ir } from '../nav.js?v=19';
import { vista3D } from '../../dibujo.js?v=19';
import { PLANTILLAS } from '../../model.js?v=19';
import { listar, obtener, misMeGusta, alternarMeGusta, contarCopia, borrarPublicado, disenoPublicado, sesion, salir, urlFoto, subirFoto, ponerFotoProyecto, perfil, guardarPerfil, comentarios, comentar, borrarComentario, miNombre } from '../../comunidad.js?v=19';

// Lo descargado se guarda mientras dura la visita
const m = { orden: 'recientes', lista: null, error: '', cargando: false, detalle: new Map(), gustan: null, pedidoDetalle: '', coms: new Map(), perfiles: new Map(), enviando: false };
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
    const [p, g, cs] = await Promise.all([obtener(id), m.gustan || misMeGusta(), comentarios(id).catch(() => [])]);
    m.gustan = g;
    m.detalle.set(id, p || 'no');
    m.coms.set(id, cs);
  } catch (e) { m.error = sinRed(e); m.pedidoDetalle = ''; }
  cambiar(() => {}, { zonas: 'todo' });
}

const dibujo = (p, decorativo = true) => {
  const d = disenoPublicado(p);
  return d && d.cajas.length ? crudo(vista3D(d.cajas, decorativo ? { decorativo: true } : { etiqueta: `Dibujo 3D de ${p.titulo}` })) : icono('lapiz', 'c-icono--grande');
};
/** La foto del mueble terminado si la hay; si no, el dibujo 3D. */
const imagen = (p, decorativo = true) => (p.foto
  ? html`<img class="c-foto" src="${urlFoto(p.foto)}" alt="${decorativo ? '' : `Foto de ${p.titulo}`}" loading="lazy" decoding="async">`
  : dibujo(p, decorativo));
const autorEnlace = (id, nombre) => (id ? html`<a class="c-enlace" href="#/perfil/${id}">${nombre}</a>` : nombre);
const marcaEjemplo = p => (p.ejemplo ? html` <span class="c-etiqueta">Ejemplo</span>` : '');
const coste = p => (p.coste != null ? html`<span class="c-dato">${icono('carro')}<span>≈ ${euros0(p.coste)}</span></span>` : '');
const contadores = p => html`<span class="c-dato">${icono('corazon')}<span>${p.me_gusta}<span class="sr-only"> me gusta</span></span></span>
  <span class="c-dato">${icono('copiar')}<span>${p.copias}<span class="sr-only"> lo han hecho</span></span></span>
  <span class="c-dato">${icono('lista')}<span>${p.comentarios}<span class="sr-only"> comentarios</span></span></span>`;

function tarjeta(p) {
  return html`<li><a class="c-tarjeta c-tarjeta--idea" href="#/comunidad/${p.id}">
    <span class="c-tarjeta__mini${p.foto ? ' c-tarjeta__mini--foto' : ''}">${imagen(p)}</span>
    <span class="c-tarjeta__cuerpo">
      <b class="c-tarjeta__titulo">${p.titulo}</b>${marcaEjemplo(p)}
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
    <p class="c-nota">${s ? html`Has entrado como ${s.email}. <button type="button" class="c-enlace c-enlace--boton" data-accion="com-salir">Salir</button>` : 'Para publicar, comentar o dar me gusta, entra con tu correo: botón de arriba a la derecha.'}</p>`;
}

function comentarioHtml(c, s) {
  return html`<li class="c-comentario${c.hecho ? ' c-comentario--hecho' : ''}">
    <p class="c-comentario__cab">${autorEnlace(c.autor, c.autor_nombre)}${c.hecho ? html` <span class="c-etiqueta c-etiqueta--ok">${icono('check')}<span>Lo ha hecho</span></span>` : ''} <small>${c.creado ? fechaCorta(c.creado) : ''}</small></p>
    <p class="c-comentario__texto">${c.texto}</p>
    ${c.foto ? html`<img class="c-foto c-foto--comentario" src="${urlFoto(c.foto)}" alt="Foto de ${c.autor_nombre}" loading="lazy" decoding="async">` : ''}
    ${s && s.usuario === c.autor ? boton({ texto: 'Borrar', tipo: 'texto', accion: 'com-borrar-comentario', datos: { id: c.id }, icono: 'papelera', extra: 'aria-label="Borrar mi comentario"' }) : ''}</li>`;
}

function comentariosHtml(p) {
  const s = sesion(), cs = m.coms.get(p.id) || [];
  const hechos = cs.filter(c => c.hecho).length;
  return html`<section class="c-bloque" aria-labelledby="h-coms"><h2 id="h-coms" class="c-bloque__titulo">Comentarios${cs.length ? ` (${cs.length})` : ''}${hechos ? ` · ${hechos} lo han hecho` : ''}</h2>
    ${cs.length ? html`<ul class="c-comentarios">${cs.map(c => comentarioHtml(c, s))}</ul>` : html`<p class="c-nota">Aún no hay comentarios. ¿Lo has hecho? Cuéntalo y sube una foto.</p>`}
    ${s ? html`<form class="c-form-comentario" data-envio="com-comentar" data-id="${p.id}">
        <label class="c-campo__label" for="com-texto">Tu comentario</label>
        <textarea id="com-texto" name="texto" class="c-input" rows="3" maxlength="500" required placeholder="Una duda, un truco, cómo te quedó…"></textarea>
        <label class="c-check-fila"><input type="checkbox" name="hecho" class="c-check"> <span>Lo he hecho</span></label>
        <label class="c-campo__label" for="com-foto-c">Foto (opcional)</label>
        <input id="com-foto-c" name="foto" type="file" accept="image/*" class="c-input">
        <div class="c-botones">${crudo(`<button type="submit" class="c-boton c-boton--primario"${m.enviando ? ' aria-disabled="true"' : ''}><span>${m.enviando ? 'Enviando…' : 'Comentar'}</span></button>`)}</div></form>`
      : html`<p class="c-nota">Para comentar, ${crudo('<button type="button" class="c-enlace c-enlace--boton" data-accion="com-entrar">entra con tu correo</button>')}.</p>`}
  </section>`;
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
    <p class="c-nota">${marcaEjemplo(p)} de ${autorEnlace(p.autor, html`<b>${p.autor_nombre}</b>`)}${p.creado ? ` · ${fechaCorta(p.creado)}` : ''} · ${PLANTILLAS[p.plantilla].nombre}</p>
    <figure class="c-vista${p.foto ? ' c-vista--foto' : ''}">${imagen(p, false)}</figure>
    ${p.foto && d?.cajas.length ? html`<details class="c-detalle c-detalle--tarjeta"><summary><span>Ver el dibujo 3D</span></summary><figure class="c-vista">${dibujo(p, false)}</figure></details>` : ''}
    ${mio ? html`<label class="c-boton c-boton--secundario c-boton--archivo">${icono('mas')}<span>${p.foto ? 'Cambiar la foto' : 'Añadir foto del mueble terminado'}</span>
      <input type="file" accept="image/*" class="sr-only" data-cambio="com-foto-proyecto" data-id="${p.id}"></label>` : ''}
    ${p.descripcion ? html`<p class="p-publicado__texto">${p.descripcion}</p>` : ''}
    <dl class="c-cifras c-cifras--4">
      ${p.coste != null ? html`<div><dt>coste al publicarlo</dt><dd>≈ ${euros0(p.coste)}</dd></div>` : ''}
      <div><dt>piezas</dt><dd>${nPiezas}</dd></div>
      <div><dt>me gusta</dt><dd>${p.me_gusta}</dd></div>
      <div><dt>lo han copiado</dt><dd>${p.copias}</dd></div>
    </dl>
    <div class="c-botones">
      ${boton({ texto: gusta ? 'Te gusta' : 'Me gusta', tipo: 'secundario', accion: 'com-gusta', datos: { id: p.id }, icono: 'corazon', extra: `aria-pressed="${gusta}"` })}
      ${boton({ texto: 'Compartir', tipo: 'texto', accion: 'com-compartir', datos: { id: p.id }, icono: 'compartir' })}
      ${mio ? boton({ texto: 'Quitar de la comunidad', tipo: 'texto', accion: 'com-borrar', datos: { id: p.id }, icono: 'papelera' }) : ''}
    </div>
    <p class="c-nota">«Hacer este proyecto» lo abre en tu app con sus medidas: puedes cambiarlas, ver la lista de la compra con los precios de hoy y guardarlo.</p>
    ${comentariosHtml(p)}
  </article>`;
}

// ---------- Perfil ----------
async function cargarPerfil(id) {
  if (m.perfiles.has(id)) return;
  m.perfiles.set(id, 'cargando');
  try {
    const [pf, lista] = await Promise.all([perfil(id).catch(() => null), listar({ autor: id })]);
    m.perfiles.set(id, { pf, lista });
  } catch (e) { m.perfiles.set(id, { error: sinRed(e) }); }
  cambiar(() => {}, { zonas: 'todo' });
}

function perfilHtml(id) {
  const x = m.perfiles.get(id), s = sesion(), mio = !!s && s.usuario === id;
  if (!x || x === 'cargando') return html`<p class="c-nota" role="status">Cargando perfil…</p>`;
  if (x.error) return vacio({ titulo: 'No se pudo cargar el perfil', texto: x.error });
  const nombre = x.pf?.nombre || x.lista[0]?.autor_nombre || 'Aficionado';
  const gustos = x.lista.reduce((t, p) => t + p.me_gusta, 0), copias = x.lista.reduce((t, p) => t + p.copias, 0);
  return html`<p class="c-nota">${x.pf?.bio || (mio ? 'Cuenta algo de ti: qué haces, con qué herramientas, dónde.' : '')}</p>
    <dl class="c-cifras c-cifras--4"><div><dt>proyectos</dt><dd>${x.lista.length}</dd></div><div><dt>me gusta</dt><dd>${gustos}</dd></div><div><dt>los han copiado</dt><dd>${copias}</dd></div></dl>
    ${mio ? html`<form class="c-form-hoja" data-envio="com-perfil">
        <label class="c-campo__label" for="pf-nombre">Tu nombre en la comunidad</label>
        <input id="pf-nombre" name="nombre" class="c-input" maxlength="40" required value="${nombre}">
        <label class="c-campo__label" for="pf-bio">Sobre ti</label>
        <textarea id="pf-bio" name="bio" class="c-input" rows="3" maxlength="300">${x.pf?.bio || ''}</textarea>
        <div class="c-botones">${crudo('<button type="submit" class="c-boton c-boton--secundario"><span>Guardar perfil</span></button>')}
        ${crudo('<button type="button" class="c-boton c-boton--texto" data-accion="com-salir"><span>Salir</span></button>')}</div></form>` : ''}
    <h2 class="c-bloque__titulo">${mio ? 'Tus proyectos publicados' : `Proyectos de ${nombre}`}</h2>
    ${x.lista.length ? html`<ul class="c-rejilla c-rejilla--comunidad">${x.lista.map(tarjeta)}</ul>` : html`<p class="c-nota">${mio ? 'Aún no has publicado ninguno: abre un proyecto y, en su menú, «Publicar en la comunidad».' : 'Aún no ha publicado ninguno.'}</p>`}`;
}

export { tarjeta, imagen };

const esPerfil = ctx => ctx.ruta.vista === 'perfil';
const nombrePerfil = id => { const x = m.perfiles.get(id); return x && x !== 'cargando' && !x.error ? (x.pf?.nombre || x.lista[0]?.autor_nombre || 'Aficionado') : 'Perfil'; };
const contenido = ctx => (esPerfil(ctx) ? perfilHtml(ctx.ruta.id) : ctx.ruta.id ? detalleHtml(ctx.ruta.id) : listaHtml());

export default {
  titulo: ctx => (esPerfil(ctx) ? nombrePerfil(ctx.ruta.id) : ctx.ruta.id ? 'Proyecto de la comunidad' : 'Comunidad'),
  cabecera: ctx => {
    const atras = ctx.ruta.id ? '#/comunidad' : '#/';
    const s = sesion();
    return html`<div class="c-cabecera__fila"><a class="c-cabecera__atras" href="${atras}" aria-label="${ctx.ruta.id ? 'Volver a la comunidad' : 'Volver al inicio'}">${icono('atras')}</a><span class="c-cabecera__titulo">Comunidad</span>
      ${s ? html`<a class="c-cabecera__menu" href="#/perfil/${s.usuario}" aria-label="Mi perfil">${icono('gente')}</a>` : html`<button type="button" class="c-cabecera__menu" data-accion="com-entrar" aria-label="Entrar en la comunidad">${icono('gente')}</button>`}</div>`;
  },
  pintar: ctx => {
    const p = ctx.ruta.id && !esPerfil(ctx) ? m.detalle.get(ctx.ruta.id) : null;
    const titulo = esPerfil(ctx) ? nombrePerfil(ctx.ruta.id) : ctx.ruta.id ? (p && p !== 'no' ? p.titulo : 'Proyecto de la comunidad') : 'Comunidad';
    return html`<div class="p-comunidad">
      <h1 class="c-titulo-pantalla">${titulo}</h1>
      ${ctx.ruta.id ? '' : html`<p class="c-nota">Proyectos que han hecho otros aficionados, con su despiece y su lista de la compra. Copia el que te guste y ajústalo a tu espacio.</p>`}
      <div data-zona="contenido">${contenido(ctx)}</div></div>`;
  },
  pie: ctx => {
    if (esPerfil(ctx)) return '';
    const p = ctx.ruta.id ? m.detalle.get(ctx.ruta.id) : null;
    if (!p || p === 'no') return '';
    return html`<div class="c-pie-accion__botones">${boton({ texto: 'Hacer este proyecto', tipo: 'primario', accion: 'com-copiar', datos: { id: p.id }, icono: 'copiar', bloque: true })}</div>`;
  },
  zonas: { contenido },
  montar: (raiz, ctx) => {
    if (ctx.ruta.query?.includes('entrado=1')) {
      history.replaceState(null, '', '#/comunidad'); ctx.ruta.query = ''; m.gustan = null;
      toast('Has entrado. Ya puedes publicar, comentar y dar me gusta.');
    }
    if (esPerfil(ctx)) cargarPerfil(ctx.ruta.id);
    else if (ctx.ruta.id) { if (!m.detalle.has(ctx.ruta.id)) cargarDetalle(ctx.ruta.id); }
    else if (!m.lista && !m.error) cargarLista();
  },
  acciones: {
    'com-orden': el => { if (m.orden === el.dataset.id) return; m.orden = el.dataset.id; m.lista = null; cambiar(() => {}, { zonas: ['contenido'] }); cargarLista(); },
    'com-reintentar': () => { m.error = ''; m.lista = null; m.pedidoDetalle = ''; m.detalle.clear(); cambiar(() => {}, { zonas: 'todo' }); },
    'com-salir': () => { salir(); m.gustan = new Set(); toast('Has salido de la comunidad'); ir('#/comunidad'); },
    'com-comentar': async form => {
      if (m.enviando) return;
      const id = form.dataset.id, f = form.elements, texto = String(f.texto.value).trim().slice(0, 500);
      if (!texto) { toast('Escribe algo'); return; }
      m.enviando = true; cambiar(() => {}, { zonas: ['contenido'] });
      try {
        const foto = f.foto.files[0] ? await subirFoto(f.foto.files[0]) : null;
        const c = await comentar({ proyecto: id, texto, hecho: f.hecho.checked, foto, autor_nombre: (await miNombre()) || 'Aficionado' });
        m.coms.set(id, [...(m.coms.get(id) || []), c]);
        const p = m.detalle.get(id); if (p && p !== 'no') p.comentarios++;
        toast('Comentario publicado');
      } catch (e) { toast(e.message); }
      m.enviando = false; cambiar(() => {}, { zonas: ['contenido'] });
    },
    'com-borrar-comentario': async el => {
      try {
        await borrarComentario(el.dataset.id);
        for (const [k, cs] of m.coms) m.coms.set(k, cs.filter(c => c.id !== el.dataset.id));
        toast('Comentario borrado'); cambiar(() => {}, { zonas: ['contenido'] });
      } catch (e) { toast(e.message); }
    },
    'com-foto-proyecto': async el => {
      const archivo = el.files?.[0]; if (!archivo) return;
      try {
        toast('Subiendo foto…');
        const ruta = await subirFoto(archivo);
        await ponerFotoProyecto(el.dataset.id, ruta);
        const p = m.detalle.get(el.dataset.id); if (p && p !== 'no') p.foto = ruta;
        m.lista = null; toast('Foto puesta'); cambiar(() => {}, { zonas: 'todo' });
      } catch (e) { toast(e.message); }
    },
    'com-perfil': async form => {
      try {
        const pf = await guardarPerfil({ nombre: form.elements.nombre.value, bio: form.elements.bio.value });
        try { localStorage.setItem('despiece:autor', pf.nombre); } catch { /* sin almacén */ }
        const x = m.perfiles.get(pf.id); if (x && x.lista) x.pf = pf;
        toast('Perfil guardado'); cambiar(() => {}, { zonas: 'todo' });
      } catch (e) { toast(e.message); }
    },
    'com-compartir': async el => {
      const url = `${location.origin}${location.pathname}#/comunidad/${el.dataset.id}`;
      if (navigator.share) { try { await navigator.share({ title: 'Despiece', url }); } catch { /* cancelado */ } return; }
      try { await navigator.clipboard.writeText(url); toast('Enlace copiado'); } catch { toast(url); }
    },
    'com-gusta': async el => {
      if (!sesion()) { toast('Para dar me gusta, entra con tu correo: botón de arriba a la derecha.'); return; }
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
