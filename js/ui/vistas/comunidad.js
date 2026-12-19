import { abrirEjemplo, galeriaEjemplos } from '../galeria.js?v=99';
import { EJEMPLOS } from '../../ejemplos.js?v=99';
// Explorar (portada), ficha de proyecto y perfiles: la parte de red social de Despiece.
import { html, crudo, euros0, fechaCorta, toast, enfocarClave } from '../dom.js?v=99';
import { icono, boton, vacio, barraTabs, avatar } from '../componentes.js?v=99';
import { repintar, st } from '../store.js?v=99';
import { ir, abrirHoja } from '../nav.js?v=99';
import { vista3D } from '../../dibujo.js?v=99';
import { miniatura } from '../miniatura.js?v=99';
import { abrirVisor, botonVisor } from '../visor.js?v=99';
import { PLANTILLAS, MATERIALES } from '../../model.js?v=99';
import { tarjetaRetomar } from './inicio.js?v=99';
import { medir } from '../../medir.js?v=99';
import { sePuedeOfrecer, instalar, descartar, alPoderInstalar } from '../instalar.js?v=99';
import { leerGustos, preguntado, afinidad } from '../../gustos.js?v=99';
import { retoDeLaSemana, participantes, retoAnterior, ganador, semanasConReto } from '../../retos.js?v=99';
import { insignias, insigniasNuevas } from '../../insignias.js?v=99';
import { CATEGORIAS, listar, obtener, misMeGusta, alternarMeGusta, contarCopia, borrarPublicado, disenoPublicado, sesion, salir, urlFoto, subirFoto, ponerFotoProyecto, perfil, guardarPerfil, comentarios, comentar, borrarComentario, miNombre, siguiendo, seguir, cifrasSeguir, listarSiguiendo, avisos, avisosVistos, marcarAvisosVistos, guardadosCom, alternarGuardado, listarIds, listarDesde, hechosDe, MOTIVOS, denunciar, bloqueados, alternarBloqueo } from '../../comunidad.js?v=99';

const POR_PAGINA = 24;
// Lo descargado se guarda mientras dura la visita
const m = { orden: 'parati', cat: 'todo', precio: 0, q: '', lista: null, fin: false, error: '', cargando: false, detalle: new Map(), gustan: null, pedidoDetalle: '', coms: new Map(), perfiles: new Map(), enviando: false, pop: '', sigo: null, avisos: null, insigniasNuevas: null, guardados: null, reto: null, verReto: false };
const sinRed = e => (navigator.onLine === false ? 'Sin conexión: la comunidad necesita internet.' : e.message);
const refrescar = (z = ['rejilla']) => repintar(z);

/** «Para ti»: lo que gusta y se copia, sin enterrar lo nuevo. */
const puntos = p => (1 + p.me_gusta * 3 + p.copias * 4 + p.comentarios * 2 + p.hechos * 8 + (p.fotos.length ? 3 : 0)) / Math.pow((Date.now() - p.creado) / 36e5 + 2, 0.7);

async function cargarMas() {
  if (m.cargando || m.fin) return;
  m.cargando = true; m.error = '';
  try {
    if (!m.sigo) m.sigo = await siguiendo();
    const desde = m.lista?.length || 0;
    const [nuevos, g] = await Promise.all([m.orden === 'siguiendo' ? listarSiguiendo(m.sigo, { limite: POR_PAGINA, desde })
      : listar({ orden: m.orden === 'populares' ? 'populares' : 'recientes', limite: POR_PAGINA, desde }), m.gustan || misMeGusta()]);
    m.gustan = g;
    if (m.orden === 'parati') { const g = leerGustos(); nuevos.sort((a, b) => puntos(b) * afinidad(b, g) - puntos(a) * afinidad(a, g)); }
    const vistos = new Set((m.lista || []).map(p => p.id));
    m.lista = [...(m.lista || []), ...nuevos.filter(p => !vistos.has(p.id))];
    m.fin = nuevos.length < POR_PAGINA;
  } catch (e) { m.error = sinRed(e); if (!m.lista) m.lista = []; m.fin = true; }
  m.cargando = false;
  refrescar();
}
const reiniciarLista = () => { m.lista = null; m.fin = false; };

/** Se llega desde Montar con «Subir mi foto»: el formulario sale con «Lo he hecho» marcado y a la vista. */
const pideHecho = () => /^#\/comunidad\/[^?]+\?(.*&)?hecho=1/.test(location.hash);
function irAComentarios(foco) {
  requestAnimationFrame(() => {
    const sec = document.querySelector('.c-comentarios-sec');
    if (!sec) return;
    const f = sec.querySelector('.c-form-comentario') || sec;
    f.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (foco) (sec.querySelector('#com-texto') || sec.querySelector('[data-accion="com-entrar"]'))?.focus({ preventScroll: true });
  });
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
  repintar('todo');
  if (pideHecho() && m.detalle.get(id) !== 'no') irAComentarios(true);
}

const dibujo = (p, decorativo = true) => {
  const d = disenoPublicado(p);
  return d?.cajas.length ? miniatura(d, decorativo ? '' : `Modelo 3D de ${p.titulo}`) : icono('lapiz', 'c-icono--grande');
};
/** La foto del mueble terminado si la hay; si no, el dibujo 3D. */
const imagen = (p, decorativo = true) => (p.foto
  ? html`<img class="c-foto" src="${urlFoto(p.foto)}" alt="${decorativo ? '' : `Foto de ${p.titulo}`}" loading="lazy" decoding="async">`
  : dibujo(p, decorativo));
// Los ejemplos no tienen cuenta: su perfil es «Taller Despiece», que junta todos los ejemplos.
export const TALLER = 'taller';
const PERFIL_TALLER = { nombre: 'Taller Despiece (ejemplos)', bio: 'La cuenta del equipo de Despiece. Aquí van proyectos de ejemplo para que veas lo que se puede hacer: cópialos y cámbialos a tu gusto.' };
const autorEnlace = (id, nombre, ejemplo = false) => (id || ejemplo ? html`<a class="c-enlace" href="#/perfil/${id || TALLER}">${ejemplo && !id ? PERFIL_TALLER.nombre : nombre}</a>` : nombre);
const marcaEjemplo = p => (p.ejemplo ? html` <span class="c-etiqueta">Ejemplo</span>` : '');
const nombreCat = id => CATEGORIAS.find(c => c[0] === id)?.[1] || 'Otros';

function botonGusta(p, clase = 'c-post__gusta') {
  const g = !!m.gustan?.has(p.id);
  return html`<button type="button" class="${clase}${m.pop === p.id ? ' es-pop' : ''}" data-accion="com-gusta" data-id="${p.id}" aria-pressed="${g}" aria-label="${g ? 'Quitar me gusta' : 'Me gusta'}: ${p.titulo}">${icono('corazon')}<span>${p.me_gusta}</span></button>`;
}

/** Tamaño de la loseta en la rejilla bento (ciclo de 6: una grande, dos medianas, tres pequeñas). */
const TAMANOS = ['grande', 'mediana', 'mediana', 'pequena', 'pequena', 'pequena'];
const catDe = p => (CATEGORIAS.some(c => c[0] === p.categoria) ? p.categoria : 'otros');
/** Precio grande: la cifra pesada y el «€» pequeño a media altura. */
const precioGrande = (coste, clase) => {
  const n = euros0(coste).replace(/\s*€\s*$/, '');
  return html`<span class="${clase}"><span class="sr-only">Material: unos </span><span class="c-cifra__aprox" aria-hidden="true">≈</span>${n}<span class="c-cifra__eur">€</span></span>`;
};

/** Loseta del feed: color plano de su categoría, cifra enorme y la foto a sangre (o el dibujo 3D). */
function tarjeta(p, i = 0) {
  const tam = TAMANOS[i % TAMANOS.length], cat = catDe(p);
  return html`<li class="c-post c-post--${tam} c-post--cat-${cat}${p.foto ? ' c-post--foto' : ' c-post--dibujo'}">
    <a class="c-post__enlace" href="#/comunidad/${p.id}">
      <span class="c-post__img">${imagen(p)}${p.foto ? '' : html`<span class="c-post__tag">${icono('cubo')}<span>Diseño 3D</span></span>`}</span>
      <span class="c-post__sup">${nombreCat(cat)} · ${PLANTILLAS[p.plantilla]?.nombre || 'Mueble'}</span>
      <span class="c-post__pie"><b class="c-post__titulo">${p.titulo}</b>
        <span class="c-post__autor">${avatar(p.autor_nombre, 'c-avatar--s')}<span>${p.autor_nombre}</span>${marcaEjemplo(p)}</span>
        <span class="c-post__cifras">${p.coste != null ? precioGrande(p.coste, 'c-post__precio') : ''}
        ${p.hechos ? html`<span class="c-post__hechos">${icono('check')}<span>${p.hechos === 1 ? '1 lo ha hecho' : `${p.hechos} lo han hecho`}</span></span>` : ''}</span></span>
    </a>${botonGusta(p)}</li>`;
}

// ---------- Explorar ----------
// El desplegable de precio se cierra al tocar fuera o con Escape (el foco vuelve a su botón)
if (typeof document !== 'undefined') {
  document.addEventListener('click', ev => {
    for (const d of document.querySelectorAll('.c-precio-filtro[open]')) if (!d.contains(ev.target)) d.open = false;
  });
  document.addEventListener('keydown', ev => {
    const d = ev.key === 'Escape' && ev.target.closest?.('.c-precio-filtro[open]');
    if (d) { d.open = false; d.querySelector('summary').focus(); }
  });
}
const sinAcentos = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function filtrada() {
  if (m.verReto) return participantes(Array.isArray(m.reto) ? m.reto : [], retoDeLaSemana());
  const q = sinAcentos(m.q.trim());
  return (m.lista || []).filter(p => (m.cat === 'todo' || p.categoria === m.cat) && (!m.precio || (p.coste != null && p.coste <= m.precio))
    && (!q || sinAcentos(`${p.titulo} ${p.descripcion} ${p.autor_nombre} ${PLANTILLAS[p.plantilla].nombre}`).includes(q)));
}
function rejillaHtml() {
  const reto = html`<div data-zona="reto">${retoHtml()}</div>`;
  const lista = m.lista && filtrada();
  const q = sinAcentos(m.q.trim());
  const ejemplos = !m.verReto && m.orden !== 'siguiendo' && !m.precio && ['todo', 'casa'].includes(m.cat)
    ? EJEMPLOS.filter(x => sinAcentos(x.nombre + ' diseñador libre').includes(q)) : [];
  const galeria = ejemplos.length ? galeriaEjemplos(ejemplos) : '';
  if (lista?.length) return resultadosHtml(lista, html`${galeria}${reto}`);
  if (!lista && !q) return html`${resultadosHtml(lista)}${reto}`;
  const vacia = ejemplos.length && lista && m.fin && !m.error;
  return html`${galeria}${vacia ? '' : resultadosHtml(lista)}${reto}`;
}
function resultadosHtml(l, reto) {
  if (!m.lista) return html`<ul class="c-feed c-feed--cargando" aria-hidden="true">${[1, 2, 3, 4].map(() => html`<li class="c-post c-post--hueco"></li>`)}</ul><p class="sr-only" role="status">Cargando proyectos…</p>`;
  if (m.error && !l.length) return vacio({ titulo: 'No se pudo cargar la comunidad', texto: m.error, accion: boton({ texto: 'Reintentar', tipo: 'primario', accion: 'com-reintentar' }) });
  if (!l.length && m.fin && m.orden === 'siguiendo') return vacio({ titulo: m.sigo?.size ? 'La gente que sigues aún no ha subido nada' : 'Aún no sigues a nadie',
    texto: 'Entra en el perfil de alguien cuyos muebles te gusten y pulsa «Seguir». Aquí verás lo nuevo que suba.', accion: boton({ texto: 'Ver lo más gustado', tipo: 'primario', accion: 'com-orden', datos: { id: 'populares' } }) });
  if (!l.length && m.fin) return vacio({ titulo: m.q || m.cat !== 'todo' || m.precio ? 'Nada por aquí todavía' : 'Aún no hay proyectos publicados',
    texto: m.q || m.cat !== 'todo' || m.precio ? 'Prueba con otra palabra, otro tipo u otro presupuesto. O sube el tuyo y sé el primero.' : 'Sube el tuyo: unas fotos y sus piezas bastan.',
    accion: boton({ texto: 'Subir proyecto', tipo: 'primario', href: '#/subir', icono: 'mas' }) });
  // El reto se muestra después de los tres primeros proyectos.
  const corte = Math.min(3, l.length);
  return html`<ul class="c-feed">${l.slice(0, corte).map((p, i) => tarjeta(p, i))}</ul>
    ${reto}
    ${l.length > corte ? html`<ul class="c-feed c-feed--sigue">${l.slice(corte).map((p, i) => tarjeta(p, i + corte))}</ul>` : ''}
    ${tarjetaGustos() || tarjetaInstalar() || portadaHtml()}
    ${m.fin ? html`<p class="c-feed__fin">Has llegado al final. ${crudo('<a class="c-enlace" href="#/subir">Sube el tuyo</a>')} y que te vean.</p>`
      : html`<div class="c-feed__mas" data-centinela>${m.cargando ? html`<p class="c-nota" role="status">Cargando más…</p>` : boton({ texto: 'Ver más', tipo: 'texto', accion: 'com-mas' })}</div>`}`;
}
const PRECIOS = [[0, 'Cualquier precio'], [75, 'Hasta 75 €'], [150, 'Hasta 150 €'], [250, 'Hasta 250 €']];
function filtrosHtml() {
  const chip = (accion, id, t, on) => html`<button type="button" class="c-chip" aria-pressed="${String(on)}" data-accion="${accion}" data-id="${id}" data-foco="${accion}-${id}">${t}</button>`;
  // El presupuesto va en un desplegable junto al orden: siempre a la vista, sin ocupar otra fila.
  // Sus opciones comparten data-foco con el botón que lo abre: al elegir, el foco vuelve a él.
  const precio = PRECIOS.find(([v]) => v === m.precio) || PRECIOS[0];
  const opcion = ([v, t]) => html`<button type="button" class="c-chip" aria-pressed="${String(m.precio === v)}" data-accion="com-precio" data-id="${v}" data-foco="com-precio-menu">${t}</button>`;
  const ordenes = [['parati', 'Para ti'], ...(sesion() ? [['siguiendo', 'Siguiendo']] : []), ['recientes', 'Recientes'], ['populares', 'Más gustados']];
  const tipos = [['todo', 'Todo'], ...CATEGORIAS];
  const selector = (accion, etiqueta, opciones, valor) => html`<select class="c-filtro-movil" aria-label="${etiqueta}" data-cambio="${accion}" data-foco="${accion}-movil">
    ${opciones.map(([id, t]) => html`<option value="${id}" ${id === valor ? 'selected' : ''}>${t}</option>`)}</select>`;
  return html`${selector('com-orden', 'Ordenar', ordenes, m.orden)}
    <div class="c-chips c-chips--orden" role="group" aria-label="Ordenar">${ordenes.map(([id, t]) => chip('com-orden', id, t, m.orden === id))}</div>
    <div class="c-filtros">
      <details class="c-precio-filtro${m.precio ? ' es-activo' : ''}"><summary data-foco="com-precio-menu"><span class="sr-only">Presupuesto: </span>${m.precio ? '' : icono('ajustes')}<span>${m.precio ? precio[1] : 'Precio'}</span>${icono('abajo', 'c-precio-filtro__flecha')}</summary>
        <div class="c-precio-filtro__panel c-chips" role="group" aria-label="Presupuesto de material">${PRECIOS.map(opcion)}</div></details>
      ${selector('com-cat', 'Tipo de mueble', tipos, m.cat)}
      <div class="c-chips c-chips--fila" role="group" aria-label="Tipo de mueble">${tipos.map(([id, t]) => chip('com-cat', id, t, m.cat === id))}</div></div>`;
}
/** El ganador del reto de la semana pasada, si lo hubo. */
function ganadorHtml() {
  const ant = retoAnterior(), g = Array.isArray(m.reto) ? ganador(m.reto, ant) : null;
  return g ? html`<p class="c-reto__ganador">${icono('estrella')}<span>Ganó «${ant.titulo}»: ${crudo(`<a href="#/comunidad/${g.id}">`)}${g.titulo}${crudo('</a>')}, de ${g.autor_nombre}</span></p>` : '';
}
/** Reto de la semana: un tema para todos, con los proyectos de esta semana que lo cumplen. */
function retoHtml() {
  const r = retoDeLaSemana(), l = Array.isArray(m.reto) ? participantes(m.reto, r) : [], n = l.length;
  const cuenta = m.reto === null || m.reto === 'cargando' ? '' : n ? `${n} ${n === 1 ? 'proyecto participa' : 'proyectos participan'}` : 'Aún nadie: sé el primero';
  return html`<section class="c-reto" aria-labelledby="h-reto"><div class="c-reto__txt">
      <p class="c-reto__eti">${icono('estrella')}Reto de la semana · ${r.quedan === 1 ? 'último día' : `quedan ${r.quedan} días`}</p>
      <h2 id="h-reto">${r.titulo}</h2><p>${r.texto}${cuenta ? html` <b>${cuenta}.</b>` : ''}</p>${ganadorHtml()}</div>
    <div class="c-reto__botones">${n ? crudo(`<button type="button" class="c-boton c-boton--texto" data-accion="com-reto-ver" data-foco="com-reto-ver" aria-pressed="${m.verReto}"><span>${m.verReto ? 'Ver todo' : 'Ver'}</span></button>`) : ''}${boton({ texto: 'Participar', tipo: 'secundario', href: `#/subir?reto=${r.id}` })}</div></section>`;
}
/** Invitación a entrar: va dentro del feed, después de las primeras losetas, para que lo primero sean muebles. */
const portadaHtml = () => (sesion() ? '' : html`<section class="c-portada" aria-labelledby="h-portada"><div class="c-portada__txt"><h2 id="h-portada">Muebles de aficionados como tú</h2>
      <p>Cópialo con sus piezas y su precio.</p></div>
      ${boton({ texto: 'Entrar', tipo: 'secundario', accion: 'com-entrar' })}</section>`);
/** Primera visita (sin ningún proyecto empezado): qué hace la app y cómo empezar, antes que el feed. */
const esNuevo = () => !Object.keys(st.progreso).length && !st.guardados.length && !st.abierto;
const bienvenidaHtml = () => (esNuevo() ? html`<section class="c-bienvenida" aria-labelledby="h-bienvenida">
    <h2 id="h-bienvenida">Ajusta las medidas y compara el coste de la madera antes de comprar.</h2>
    <div class="c-bienvenida__botones"><a href="#/catalogo">Elegir mueble ${icono('adelante')}</a><a href="#/disenar">Diseñar en 3D ${icono('adelante')}</a></div></section>` : '');
function explorarHtml() {
  return html`${tarjetaRetomar({ compacta: true })}${bienvenidaHtml()}
    <div class="c-buscador"><label class="sr-only" for="exp-q">Buscar proyectos</label>${icono('buscar')}
      <input id="exp-q" class="c-input" type="search" placeholder="Buscar muebles, madera o autor…" value="${m.q}" data-entrada="com-buscar" autocomplete="off" enterkeyhint="search"></div>
    <div data-zona="filtros">${filtrosHtml()}</div>
    <div data-zona="rejilla">${rejillaHtml()}</div>
    <p class="c-nota c-pie-legal"><a class="c-enlace" href="planos/">Planos y guías</a> de muebles con lista de la compra</p>`;
}

// ---------- Ficha ----------
/** «Denunciar» plegado: al abrirlo se elige el motivo. */
const menuDenuncia = (tipo, id) => html`<details class="c-denuncia"><summary>${icono('alerta')}<span>Denunciar${tipo === 'comentario' ? html`<span class="sr-only"> este comentario</span>` : ''}</span></summary>
  <div class="c-denuncia__motivos" role="group" aria-label="¿Qué pasa?">${MOTIVOS.map(([k, t]) => boton({ texto: t, tipo: 'texto', accion: 'com-denunciar', datos: { tipo, id, motivo: k } }))}</div></details>`;

function comentarioHtml(c, s) {
  return html`<li class="c-comentario${c.hecho ? ' c-comentario--hecho' : ''}">
    <p class="c-comentario__cab">${avatar(c.autor_nombre, 'c-avatar--s')}${autorEnlace(c.autor, c.autor_nombre)}${c.hecho ? html` <span class="c-etiqueta c-etiqueta--ok">${icono('check')}<span>Lo ha hecho</span></span>` : ''} <small>${c.creado ? fechaCorta(c.creado) : ''}</small></p>
    <p class="c-comentario__texto">${c.texto}</p>
    ${c.foto ? html`<img class="c-foto c-foto--comentario" src="${urlFoto(c.foto)}" alt="Foto de ${c.autor_nombre}" loading="lazy" decoding="async">` : ''}
    ${s && s.usuario === c.autor ? boton({ texto: 'Borrar', tipo: 'texto', accion: 'com-borrar-comentario', datos: { id: c.id }, icono: 'papelera', extra: 'aria-label="Borrar mi comentario"' }) : menuDenuncia('comentario', c.id)}</li>`;
}

function comentariosHtml(p) {
  const s = sesion(), cs = m.coms.get(p.id) || [];
  const hechos = cs.filter(c => c.hecho && c.foto);
  return html`<section class="c-comentarios-sec" aria-labelledby="h-coms">
    ${hechos.length ? html`<h2 class="c-bloque__titulo">Lo han hecho (${hechos.length})</h2>
      <ul class="c-hechos">${hechos.map(c => html`<li><img class="c-foto" src="${urlFoto(c.foto)}" alt="Versión de ${c.autor_nombre}" loading="lazy" decoding="async"><small>${c.autor_nombre}</small></li>`)}</ul>` : ''}
    <h2 id="h-coms" class="c-bloque__titulo">Comentarios (${cs.length})</h2>
    ${cs.length ? html`<ul class="c-comentarios">${cs.map(c => comentarioHtml(c, s))}</ul>` : html`<p class="c-nota">Aún no hay comentarios. ¿Lo has hecho? Cuéntalo y sube una foto.</p>`}
    ${s ? html`<form class="c-form-comentario" data-envio="com-comentar" data-id="${p.id}">
        <label class="c-campo__label" for="com-texto">Tu comentario</label>
        <textarea id="com-texto" name="texto" class="c-input" rows="3" maxlength="500" required placeholder="${pideHecho() ? 'Cómo te quedó, qué cambiaste, cuánto te costó…' : 'Una duda, un truco, cómo te quedó…'}"></textarea>
        ${crudo(`<label class="c-check-fila"><input type="checkbox" name="hecho" class="c-check"${pideHecho() ? ' checked' : ''}> <span>Lo he hecho</span></label>`)}
        <label class="c-campo__label" for="com-foto-c">Foto (opcional)</label>
        <input id="com-foto-c" name="foto" type="file" accept="image/*" class="c-input">
        <div class="c-botones">${crudo(`<button type="submit" class="c-boton c-boton--primario"${m.enviando ? ' aria-disabled="true"' : ''}><span>${m.enviando ? 'Enviando…' : 'Comentar'}</span></button>`)}</div></form>`
      : html`<p class="c-nota">Para comentar, ${crudo('<button type="button" class="c-enlace c-enlace--boton" data-accion="com-entrar">entra con tu correo</button>')}.</p>`}
  </section>`;
}

function piezasHtml(d) {
  if (!d?.piezas.length) return '';
  const medida = x => (x.ancho ? `${x.largo} × ${x.ancho}` : `${x.largo}`);
  const letra = i => String.fromCharCode(65 + (i % 26));
  return html`<details class="c-detalle c-detalle--tarjeta c-detalle--piezas" open><summary><span>Piezas · ${d.piezas.reduce((t, x) => t + x.cantidad, 0)}</span></summary>
    <table class="c-tabla-piezas"><thead><tr><th scope="col">Pieza</th><th scope="col">mm</th><th scope="col">Uds.</th></tr></thead>
    <tbody>${d.piezas.map((x, i) => html`<tr><th scope="row"><span class="c-tabla-piezas__pieza"><span class="c-letra c-letra--${i % 5}" aria-hidden="true">${letra(i)}</span><span class="c-tabla-piezas__nombre">${x.nombre}<small>${MATERIALES[x.material]?.nombre || ''}</small></span></span></th><td>${medida(x)}</td><td>×${x.cantidad}</td></tr>`)}</tbody></table></details>`;
}

function galeriaHtml(p) {
  if (!p.fotos.length) return html`<figure class="c-vista" data-galeria="${p.id}">${dibujo(p, false)}</figure>`;
  return html`<div class="c-galeria" data-galeria="${p.id}" role="group" aria-label="Fotos de ${p.titulo}" tabindex="0">
    ${p.fotos.map((f, i) => html`<img class="c-galeria__foto" src="${urlFoto(f)}" alt="Foto ${i + 1} de ${p.fotos.length} de ${p.titulo}" ${i ? crudo('loading="lazy"') : ''} decoding="async">`)}</div>
    ${p.fotos.length > 1 ? html`<p class="c-galeria__n" aria-hidden="true">${p.fotos.map((_, i) => html`<span${i ? '' : crudo(' class="on"')}></span>`)}</p>` : ''}`;
}

const tituloFicha = t => html`<h1 class="c-titulo-pantalla">${t}</h1>`;
function detalleHtml(id) {
  const p = m.detalle.get(id);
  if (!p || p === 'no' || m.error) return html`${tituloFicha('Proyecto de la comunidad')}${detalleSinFicha(p)}`;
  return fichaHtml(p);
}
function detalleSinFicha(p) {
  if (m.error) return vacio({ titulo: 'No se pudo cargar el proyecto', texto: m.error, accion: boton({ texto: 'Reintentar', tipo: 'primario', accion: 'com-reintentar' }) });
  if (!p) return html`<p class="c-nota" role="status">Cargando proyecto…</p>`;
  return vacio({ titulo: 'Ese proyecto ya no está', texto: 'Puede que su autor lo haya quitado.', accion: boton({ texto: 'Explorar', tipo: 'primario', href: '#/' }) });
}
function fichaHtml(p) {
  const d = disenoPublicado(p), s = sesion(), cat = catDe(p);
  const nPiezas = d ? d.piezas.reduce((t, x) => t + x.cantidad, 0) : 0;
  const mio = !!s && s.usuario === p.autor;
  return html`<article class="p-publicado c-ficha-cat--${cat}">
    <div class="c-ficha-foto">${galeriaHtml(p)}<span class="c-pegatina c-pegatina--${cat}" aria-hidden="true">${nombreCat(cat)} · ${PLANTILLAS[p.plantilla]?.nombre || 'Mueble'}</span></div>
    ${tituloFicha(p.titulo)}
    ${d?.cajas.length ? botonVisor(p.id) : ''}
    <p class="c-autor">${avatar(p.autor_nombre)}<span><b>${autorEnlace(p.autor, p.autor_nombre, p.ejemplo)}</b>${marcaEjemplo(p)}<small>${p.creado ? fechaCorta(p.creado) : ''} · ${nombreCat(p.categoria)}</small></span></p>
    <div class="c-acciones-post">
      ${botonGusta(p, 'c-boton-gusta')}
      <a class="c-boton-gusta" href="#h-coms">${icono('lista')}<span>${p.comentarios}<span class="sr-only"> comentarios</span></span></a>
      <span class="c-boton-gusta c-boton-gusta--dato">${icono('copiar')}<span>${p.copias}<span class="sr-only"> lo han copiado</span></span></span>
      ${p.hechos ? html`<button type="button" class="c-boton-gusta c-boton-gusta--hecho" data-accion="com-ir-coms">${icono('check')}<span>${p.hechos}<span class="sr-only"> lo han hecho: ver fotos</span></span></button>` : ''}
      <button type="button" class="c-boton-gusta" data-accion="com-guardar" data-id="${p.id}" aria-pressed="${guardadosCom().includes(p.id) ? 'true' : 'false'}" aria-label="Guardar para más tarde" data-foco="com-guardar">${icono('marcador')}</button>
      <button type="button" class="c-boton-gusta" data-accion="com-compartir" data-id="${p.id}" aria-label="Compartir">${icono('compartir')}</button>
    </div>
    ${p.foto && d?.cajas.length ? html`<details class="c-detalle c-detalle--tarjeta"><summary><span>Ver el dibujo 3D</span></summary><figure class="c-vista">${dibujo(p, false)}</figure></details>` : ''}
    ${mio ? html`<label class="c-boton c-boton--secundario c-boton--archivo">${icono('camara')}<span>${p.foto ? 'Cambiar la foto principal' : 'Añadir foto del mueble terminado'}</span>
      <input type="file" accept="image/*" class="sr-only" data-cambio="com-foto-proyecto" data-id="${p.id}"></label>` : ''}
    ${p.descripcion ? html`<p class="p-publicado__texto">${p.descripcion}</p>` : ''}
    <dl class="c-cifras c-cifras--4 c-cifras--fila c-cifras--mosaico">
      ${p.coste != null ? html`<div class="c-cifras__precio"><dt>material</dt><dd>${precioGrande(p.coste, 'c-cifra')}</dd></div>` : ''}
      <div><dt>piezas</dt><dd>${nPiezas}</dd></div>
      <div class="c-cifras__texto"><dt>tipo</dt><dd>${PLANTILLAS[p.plantilla].nombre}</dd></div>
    </dl>
    ${piezasHtml(d)}
    <p class="c-nota">«Hacer este proyecto» lo abre en tu app con sus medidas: puedes cambiarlas, ver la lista de la compra con los precios de hoy y guardarlo.</p>
    ${mio ? boton({ texto: 'Quitar de la comunidad', tipo: 'texto', accion: 'com-borrar', datos: { id: p.id }, icono: 'papelera' }) : menuDenuncia('proyecto', p.id)}
    ${comentariosHtml(p)}
  </article>`;
}

// ---------- Perfil ----------
const idPerfil = ctx => (ctx.ruta.id === 'yo' ? sesion()?.usuario || '' : ctx.ruta.id);
async function cargarPerfil(id) {
  if (!id || m.perfiles.has(id)) return;
  m.perfiles.set(id, 'cargando');
  try {
    const taller = id === TALLER;
    const yo = sesion()?.usuario === id;
    const [pf, lista, g, cifras, sigo, avs, gds, hechos] = await Promise.all([taller ? PERFIL_TALLER : perfil(id).catch(() => null), taller ? listar({ ejemplo: true }) : listar({ autor: id }), m.gustan || misMeGusta(),
      taller ? null : cifrasSeguir(id), m.sigo || siguiendo(), yo ? avisos().catch(() => []) : null, listarIds(guardadosCom()).catch(() => []), taller ? 0 : hechosDe(id)]);
    m.gustan = g; m.sigo = sigo; if (avs) m.avisos = avs; m.guardados = gds;
    // Retos ganados: en cada semana cerrada en la que participó, ¿fue el más gustado?
    const semanas = taller ? [] : semanasConReto(lista);
    const ganados = (await Promise.all(semanas.map(r => listarDesde(r.inicio, r.fin).then(l => ganador(l, r)?.autor === id).catch(() => false)))).filter(Boolean).length;
    m.perfiles.set(id, { pf, lista, cifras, hechos, ganados });
    // Insignias recién ganadas: un aviso arriba en mi perfil y un toast
    if (yo) {
      const nuevas = insigniasNuevas(insignias({ lista, hechos, seguidores: cifras?.seguidores || 0, ganados }).ganadas);
      if (nuevas.length) {
        const ahora = Date.now();
        m.insigniasNuevas = nuevas.map(i => ({ tipo: 'insignia', nombre: i.nombre, icono: i.icono, creado: ahora }));
        toast(nuevas.length === 1 ? `¡Nueva insignia: ${nuevas[0].nombre}!` : `¡${nuevas.length} insignias nuevas!`);
      }
    }
  } catch (e) { m.perfiles.set(id, { error: sinRed(e) }); }
  repintar('todo');
}

/** Insignias ganadas; en mi perfil, también las dos siguientes con lo que falta para ganarlas. */
function insigniasHtml(x, mio) {
  const { ganadas, siguientes } = insignias({ lista: x.lista, hechos: x.hechos || 0, seguidores: x.cifras?.seguidores || 0, ganados: x.ganados || 0 });
  const faltan = mio ? siguientes : [];
  if (!ganadas.length && !faltan.length) return '';
  const item = (i, ok) => html`<li class="c-insignia${ok ? '' : ' c-insignia--falta'}">${icono(ok ? i.icono : 'candado')}<span><b>${i.nombre}</b>${ok ? '' : html`<small>${i.pista}</small>`}</span></li>`;
  return html`<section class="c-insignias" aria-labelledby="h-insignias"><h2 class="c-bloque__titulo" id="h-insignias">Insignias${ganadas.length ? ` · ${ganadas.length}` : ''}</h2>
    <ul>${ganadas.map(i => item(i, true))}${faltan.map(i => item(i, false))}</ul></section>`;
}
function perfilHtml(id) {
  if (!id) {
    if (!m.guardados) listarIds(guardadosCom()).then(l => { m.guardados = l; repintar('todo'); }).catch(() => { m.guardados = []; });
    return html`${vacio({ titulo: 'Tu perfil', texto: 'Entra con tu correo para subir proyectos, seguir a otros, dar me gusta y comentar. No hace falta contraseña.', accion: boton({ texto: 'Entrar con mi correo', tipo: 'primario', accion: 'com-entrar' }) })}${guardadosHtml()}${pieLegal()}`;
  }
  const x = m.perfiles.get(id), s = sesion(), mio = !!s && s.usuario === id;
  if (!x || x === 'cargando') return html`<p class="c-nota" role="status">Cargando perfil…</p>`;
  if (x.error) return vacio({ titulo: 'No se pudo cargar el perfil', texto: x.error });
  const nombre = x.pf?.nombre || x.lista[0]?.autor_nombre || 'Aficionado';
  const bloqueado = !mio && bloqueados().includes(id);
  if (bloqueado) return html`<div class="c-perfil">${avatar(nombre, 'c-avatar--l')}</div>${vacio({ titulo: `Has bloqueado a ${nombre}`, texto: 'No ves sus proyectos ni sus comentarios. Solo se guarda en este móvil.', accion: boton({ texto: 'Desbloquear', tipo: 'secundario', accion: 'com-bloquear', datos: { id }, foco: 'com-bloquear' }) })}`;
  const gustos = x.lista.reduce((t, p) => t + p.me_gusta, 0), copias = x.lista.reduce((t, p) => t + p.copias, 0);
  const bio = x.pf?.bio || (mio ? 'Cuenta algo de ti: qué haces, con qué herramientas, dónde.' : '');
  return html`<div class="c-perfil">${avatar(nombre, 'c-avatar--l')}
      <dl class="c-cifras c-cifras--4 c-cifras--fila c-cifras--perfil"><div><dt>proyectos</dt><dd>${x.lista.length}</dd></div>${x.cifras ? html`<div><dt>seguidores</dt><dd>${x.cifras.seguidores}</dd></div>` : ''}<div><dt>me gusta</dt><dd>${gustos}</dd></div><div><dt>copias</dt><dd>${copias}</dd></div></dl></div>
    ${bio ? html`<p class="c-perfil__bio">${bio}</p>` : ''}
    ${x.cifras ? insigniasHtml(x, mio) : ''}
    ${!mio && x.cifras ? html`<div class="c-botones c-botones--seguir">${m.sigo?.has(id) ? boton({ texto: 'Siguiendo', tipo: 'secundario', accion: 'com-seguir', datos: { id }, icono: 'check', foco: 'com-seguir' })
      : boton({ texto: 'Seguir', tipo: 'primario', accion: 'com-seguir', datos: { id }, icono: 'mas', foco: 'com-seguir' })}</div>` : ''}
    ${mio ? avisosHtml() : ''}
    ${mio ? html`<div class="c-botones">${boton({ texto: 'Subir proyecto', tipo: 'primario', href: '#/subir', icono: 'mas' })}</div>
      <details class="c-detalle c-detalle--tarjeta"${x.pf ? '' : crudo(' open')}><summary><span>Editar perfil</span></summary><form class="c-form-hoja" data-envio="com-perfil">
        <label class="c-campo__label" for="pf-nombre">Tu nombre en la comunidad</label>
        <input id="pf-nombre" name="nombre" class="c-input" maxlength="40" required value="${nombre}">
        <label class="c-campo__label" for="pf-bio">Sobre ti</label>
        <textarea id="pf-bio" name="bio" class="c-input" rows="3" maxlength="300">${x.pf?.bio || ''}</textarea>
        <div class="c-botones">${crudo('<button type="submit" class="c-boton c-boton--secundario"><span>Guardar perfil</span></button>')}
        ${crudo('<button type="button" class="c-boton c-boton--texto" data-accion="com-salir"><span>Salir</span></button>')}</div></form></details>` : ''}
    <h2 class="c-bloque__titulo">${mio ? 'Tus proyectos' : `Proyectos de ${nombre}`}</h2>
    ${x.lista.length ? html`<ul class="c-feed">${x.lista.map(tarjeta)}</ul>` : html`<p class="c-nota">${mio ? 'Aún no has subido ninguno. Con unas fotos y sus piezas basta.' : 'Aún no ha subido ninguno.'}</p>`}
    ${mio ? guardadosHtml() : ''}
    ${!mio && x.cifras ? html`<div class="c-botones c-botones--pie">${boton({ texto: `Bloquear a ${nombre}`, tipo: 'texto', accion: 'com-bloquear', datos: { id }, icono: 'bloquear', foco: 'com-bloquear' })}</div>` : ''}
    ${mio ? bloqueadosHtml() : ''}
    ${pieLegal()}`;
}
const pieLegal = () => html`<div class="c-botones c-botones--pie">${boton({ texto: 'Mis gustos y herramientas', tipo: 'secundario', accion: 'abrir-gustos', icono: 'ajustes' })}</div><p class="c-nota c-pie-legal"><a class="c-enlace" href="planos/">Planos y guías</a> · <a class="c-enlace" href="#/legal">Privacidad, cookies y condiciones</a> · <a class="c-enlace" href="#/legal">Borrar mi cuenta</a></p>`;
function bloqueadosHtml() {
  const n = bloqueados().length;
  return n ? html`<p class="c-nota">Has bloqueado a ${n} ${n === 1 ? 'persona' : 'personas'}. ${boton({ texto: 'Desbloquear a todos', tipo: 'texto', accion: 'com-desbloquear-todos' })}</p>` : '';
}

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
function textoCifras(a) {
  const partes = [a.copias ? plural(a.copias, 'persona ha copiado', 'personas han copiado') : '', a.gustos ? plural(a.gustos, 'me gusta nuevo', 'me gusta nuevos') : ''].filter(Boolean);
  return html`${partes.join(' y ')} en ${crudo(`<a class="c-enlace" href="#/comunidad/${a.proyecto}">`)}${a.titulo}${crudo('</a>')}`;
}
function avisosHtml() {
  const l = [...(m.insigniasNuevas || []), ...(m.avisos || [])], visto = avisosVistos();
  const fila = a => html`<li class="c-aviso-fila${a.creado > visto ? ' c-aviso-fila--nuevo' : ''}">${a.tipo === 'cifras' || a.tipo === 'insignia' ? html`<span class="c-avatar c-avatar--s c-avatar--icono" aria-hidden="true">${icono(a.tipo === 'insignia' ? a.icono : a.copias ? 'copiar' : 'corazon')}</span>` : avatar(a.quien, 'c-avatar--s')}<p>${a.tipo === 'insignia' ? html`Has ganado la insignia <b>${a.nombre}</b>. ¡Enhorabuena!` : a.tipo === 'cifras' ? textoCifras(a) : a.tipo === 'seguidor'
    ? html`${crudo(`<a class="c-enlace" href="#/perfil/${a.autor}">`)}${a.quien}${crudo('</a>')} ha empezado a seguirte`
    : html`<b>${a.quien}</b> ${a.hecho ? 'lo ha hecho y comenta' : 'ha comentado'} en ${crudo(`<a class="c-enlace" href="#/comunidad/${a.proyecto}">`)}${a.titulo}${crudo('</a>')}: «${a.texto}»`}
    <small>${fechaCorta(a.creado)}</small></p></li>`;
  return html`<section class="c-avisos" id="avisos" aria-labelledby="h-avisos"><h2 class="c-bloque__titulo" id="h-avisos">${icono('campana')} Avisos</h2>
    ${l.length ? html`<ul class="c-avisos__lista">${l.slice(0, 20).map(fila)}</ul>` : html`<p class="c-nota">Aquí verás quién comenta, copia o da me gusta a tus proyectos y quién empieza a seguirte.</p>`}</section>`;
}
function guardadosHtml() {
  const l = m.guardados || [];
  return l.length ? html`<h2 class="c-bloque__titulo">${icono('marcador')} Guardados para más tarde</h2><ul class="c-feed">${l.map(tarjeta)}</ul>` : '';
}
/** Al entrar en mi perfil: avisos y guardados al día, y los avisos quedan vistos. */
let pidiendoMio = false;
function refrescarMio() {
  if (!m.guardados) listarIds(guardadosCom()).then(l => { m.guardados = l; repintar(['contenido']); }).catch(() => { m.guardados = []; });
  const marcar = () => { if (m.avisos?.length) setTimeout(() => marcarAvisosVistos(Math.max(...m.avisos.map(a => a.creado))), 1500); };
  if (!sesion() || pidiendoMio) { marcar(); return; }
  pidiendoMio = true;
  avisos().then(l => { m.avisos = l; repintar(['contenido']); marcar(); }).catch(() => {}).finally(() => { pidiendoMio = false; });
}
/** Avisos nuevos desde la última vez que se miró el perfil (para el punto de la campana). */
export const avisosNuevos = () => (m.avisos || []).filter(a => a.creado > avisosVistos()).length;

export { tarjeta, imagen };
/** La pantalla de subir avisa de que hay algo nuevo: el feed y los perfiles se vuelven a pedir. */
export const hayNuevo = () => { m.reto = null; m.lista = null; m.fin = false; m.perfiles.clear(); };
/** Tras guardar los gustos: «Para ti» se vuelve a ordenar. */
export const gustosCambiados = () => { m.orden = 'parati'; reiniciarLista(); repintar('todo'); };
let gustosFuera = false;
const tarjetaGustos = () => (preguntado() || gustosFuera ? '' : html`<section class="c-gustos-aviso" aria-labelledby="h-gustos">
  <p><b id="h-gustos">Haz que «Para ti» sea para ti</b><small>Tres preguntas: tu nivel, qué quieres hacer y qué herramientas tienes.</small></p>
  <div class="c-botones">${boton({ texto: 'Empezar', tipo: 'primario', accion: 'abrir-gustos' })}${boton({ texto: 'Ahora no', tipo: 'texto', accion: 'com-gustos-no' })}</div></section>`);

/** Instalar en el móvil: solo a quien ya tiene un proyecto en marcha, que es quien va a volver. */
const tarjetaInstalar = () => (!sePuedeOfrecer() || !(Object.keys(st.progreso).length || st.guardados.length) ? '' : html`<section class="c-gustos-aviso c-instalar" aria-labelledby="h-instalar">
  <p><b id="h-instalar">Ten Despiece a mano en el taller</b><small>Instálala en el móvil: se abre con un toque, sin buscarla, y funciona sin cobertura en la tienda.</small></p>
  <div class="c-botones">${boton({ texto: 'Instalar', tipo: 'primario', accion: 'com-instalar', icono: 'mas' })}${boton({ texto: 'Ahora no', tipo: 'texto', accion: 'com-instalar-no' })}</div></section>`);
alPoderInstalar(() => repintar(['rejilla']));

const modo = ctx => (ctx.ruta.vista === 'perfil' ? 'perfil' : ctx.ruta.id ? 'ficha' : 'explorar');
const nombrePerfil = id => { const x = m.perfiles.get(id); return x && x !== 'cargando' && !x.error ? (x.pf?.nombre || x.lista[0]?.autor_nombre || 'Aficionado') : 'Perfil'; };
const contenido = ctx => ({ perfil: () => perfilHtml(idPerfil(ctx)), ficha: () => detalleHtml(ctx.ruta.id), explorar: explorarHtml }[modo(ctx)]());

/** Me gusta en todas las copias del proyecto que hay en memoria. */
function ponerGusta(id, n) {
  for (const p of [m.detalle.get(id), ...(m.lista || []), ...[...m.perfiles.values()].flatMap(x => x?.lista || [])]) if (p && p !== 'no' && p.id === id) p.me_gusta = n;
}
async function gustar(id, { soloPoner = false } = {}) {
  if (!sesion()) { (await import('../globales.js?v=99')).abrirEntrar('Para dar me gusta, entra con tu correo. No hace falta contraseña.'); return; }
  if (!m.gustan) m.gustan = new Set();
  if (soloPoner && m.gustan.has(id)) { m.pop = id; repintar('todo'); setTimeout(() => { m.pop = ''; }, 700); return; }
  try {
    const n = Number(await alternarMeGusta(id)) || 0;
    if (m.gustan.has(id)) m.gustan.delete(id); else { m.gustan.add(id); m.pop = id; }
    ponerGusta(id, n);
    repintar('todo');
    setTimeout(() => { m.pop = ''; }, 700);
  } catch (e) { toast(e.message); }
}

let observador = null;
export default {
  titulo: ctx => ({ perfil: () => nombrePerfil(idPerfil(ctx)), ficha: () => 'Proyecto de la comunidad', explorar: () => 'Explorar' }[modo(ctx)]()),
  cabecera: ctx => {
    if (modo(ctx) === 'explorar') return html`<div class="c-cabecera__fila"><span class="c-marca c-marca--rotulo"><img src="icono.svg" alt="" width="28" height="28"><span><b>Despiece</b><small>Muebles hechos por la gente</small></span></span>
      ${sesion() ? html`<a class="c-cabecera__menu c-campana" href="#/perfil/yo" data-zona="campana" aria-label="Avisos${avisosNuevos() ? `: ${avisosNuevos()} nuevos` : ''}">${icono('campana')}${avisosNuevos() ? html`<span class="c-campana__n">${avisosNuevos()}</span>` : ''}</a>` : ''}
      <button type="button" class="c-cabecera__menu" data-accion="abrir-tema" aria-haspopup="dialog" aria-label="Apariencia: claro u oscuro" data-foco="abrir-tema">${icono('luna')}</button></div>`;
    return html`<div class="c-cabecera__fila"><a class="c-cabecera__atras" href="#/" aria-label="Volver a Explorar">${icono('atras')}</a><span class="c-cabecera__titulo">${modo(ctx) === 'perfil' ? 'Perfil' : 'Proyecto'}</span></div>`;
  },
  pintar: ctx => {
    const k = modo(ctx), p = k === 'ficha' ? m.detalle.get(ctx.ruta.id) : null;
    const titulo = k === 'perfil' ? nombrePerfil(idPerfil(ctx)) : k === 'ficha' ? (p && p !== 'no' ? p.titulo : 'Proyecto de la comunidad') : 'Explorar';
    // En la ficha el título va debajo de la foto (lo pinta detalleHtml); en Explorar es el rótulo grande de la pantalla
    return html`<div class="p-comunidad p-comunidad--${k}">
      ${k === 'ficha' ? '' : html`<h1 class="c-titulo-pantalla${k === 'explorar' ? ' c-titulo-explorar' : ''}">${titulo}</h1>`}
      <div data-zona="contenido">${contenido(ctx)}</div></div>`;
  },
  pie: ctx => {
    const k = modo(ctx);
    if (k !== 'ficha') return barraTabs(k === 'explorar' ? 'explorar' : ctx.ruta.id === 'yo' || ctx.ruta.id === sesion()?.usuario ? 'perfil' : '');
    const p = m.detalle.get(ctx.ruta.id);
    if (!p || p === 'no') return '';
    return html`<div class="c-pie-accion__botones">${boton({ texto: 'Hacer este proyecto', tipo: 'primario', accion: 'com-copiar', datos: { id: p.id }, icono: 'adelante', bloque: true })}</div>`;
  },
  get clasePie() { return location.hash.startsWith('#/comunidad/') ? '' : 'c-pie-accion--tabs'; },
  zonas: { contenido, rejilla: () => rejillaHtml(), filtros: () => filtrosHtml(), reto: () => retoHtml() },
  montar: (raiz, ctx) => {
    if (ctx.ruta.entrado) { ctx.ruta.entrado = false; m.gustan = null; hayNuevo(); toast('Has entrado. Ya puedes subir proyectos, comentar y dar me gusta.'); }
    const k = modo(ctx);
    if (k === 'perfil') cargarPerfil(idPerfil(ctx));
    else if (k === 'ficha') { if (!m.detalle.has(ctx.ruta.id)) cargarDetalle(ctx.ruta.id); else if (pideHecho() && m.saltoHecho !== ctx.ruta.id) { m.saltoHecho = ctx.ruta.id; irAComentarios(true); } }
    else if (!m.lista && !m.cargando) cargarMas();
    if (k === 'explorar' && m.reto === null) { m.reto = 'cargando'; listarDesde(retoAnterior().inicio).then(l => { m.reto = l; repintar(['reto']); }).catch(() => { m.reto = []; repintar(['reto']); }); }
    if (k === 'explorar' && sesion() && !m.avisos) { m.avisos = []; avisos().then(l => { m.avisos = l; if (avisosNuevos()) repintar('todo'); }).catch(() => {}); }
    if (k === 'perfil' && ctx.ruta.id === 'yo') refrescarMio();
    // Scroll infinito: al acercarse al final se pide la página siguiente
    observador?.disconnect();
    const c = raiz.querySelector('[data-centinela]');
    if (c && 'IntersectionObserver' in window) { observador = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) cargarMas(); }, { rootMargin: '600px' }); observador.observe(c); }
    // Doble toque en la foto: me gusta. Deslizar: los puntos siguen a la foto.
    const g = raiz.querySelector('[data-galeria]');
    if (g && !g.dataset.dt) {
      g.dataset.dt = '1';
      g.addEventListener('dblclick', () => gustar(g.dataset.galeria, { soloPoner: true }));
      g.addEventListener('scroll', () => {
        const i = Math.round(g.scrollLeft / Math.max(1, g.clientWidth));
        g.nextElementSibling?.querySelectorAll('span').forEach((s, j) => s.classList.toggle('on', j === i));
      }, { passive: true });
    }
  },
  desmontar: () => { observador?.disconnect(); observador = null; },
  acciones: {
    'dis-ejemplo': abrirEjemplo,
    'abrir-visor': el => {
      const p = m.detalle.get(el.dataset.id);
      if (p && p !== 'no') abrirVisor(disenoPublicado(p), p.titulo);
    },
    'com-ir-coms': () => irAComentarios(false),
    'com-orden': el => {
      const orden = el.dataset.id ?? el.value;
      if (m.orden === orden) return;
      m.orden = orden;
      reiniciarLista();
      refrescar(['filtros', 'rejilla']);
      if (el.tagName === 'SELECT') enfocarClave(document, el.dataset.foco);
      cargarMas();
    },
    'com-cat': el => {
      m.cat = el.dataset.id ?? el.value;
      refrescar(['filtros', 'rejilla']);
      if (el.tagName === 'SELECT') enfocarClave(document, el.dataset.foco);
      if (!m.fin && filtrada().length < 8) cargarMas();
    },
    'com-precio': el => { m.precio = Number(el.dataset.id) || 0; refrescar(['filtros', 'rejilla']); if (!m.fin && filtrada().length < 8) cargarMas(); },
    'com-instalar': async () => {
      const r = await instalar();
      if (r === 'ios') abrirHoja({ titulo: 'Instalar en el iPhone', cuerpo: html`<ol class="c-pasos-instalar"><li>Toca el botón <b>Compartir</b> de Safari (el cuadrado con la flecha hacia arriba).</li><li>Baja y elige <b>Añadir a pantalla de inicio</b>.</li><li>Pulsa <b>Añadir</b>. Ya tienes Despiece con su icono.</li></ol>` });
      else { if (r === 'aceptada') medir('instalar'); if (r === 'aceptada') toast('¡Instalada! Búscala en tu pantalla de inicio'); repintar(['rejilla']); }
    },
    'com-instalar-no': () => { descartar(); repintar(['rejilla']); },
    'com-gustos-no': () => { gustosFuera = true; try { localStorage.setItem('despiece:gustos', 'null'); } catch { /* sin almacén */ } repintar('todo'); },
    'com-buscar': el => { m.q = el.value.slice(0, 60); refrescar(); },
    'com-mas': () => cargarMas(),
    'com-reto-ver': () => { m.verReto = !m.verReto; repintar(['rejilla']); },
    'com-reintentar': () => { m.error = ''; reiniciarLista(); m.pedidoDetalle = ''; m.detalle.clear(); repintar('todo'); },
    'com-salir': () => { salir(); m.gustan = new Set(); m.sigo = null; m.avisos = null; m.insigniasNuevas = null; m.perfiles.clear(); toast('Has salido de la comunidad'); ir('#/'); },
    'com-comentar': async form => {
      if (m.enviando) return;
      const id = form.dataset.id, f = form.elements, texto = String(f.texto.value).trim().slice(0, 500);
      if (!texto) { toast('Escribe algo'); return; }
      m.enviando = true; repintar(['contenido']);
      try {
        const foto = f.foto.files[0] ? await subirFoto(f.foto.files[0]) : null;
        const c = await comentar({ proyecto: id, texto, hecho: f.hecho.checked, foto, autor_nombre: (await miNombre()) || 'Aficionado' });
        m.coms.set(id, [...(m.coms.get(id) || []), c]);
        const p = m.detalle.get(id); if (p && p !== 'no') p.comentarios++;
        toast('Comentario publicado');
      } catch (e) { toast(e.message); }
      m.enviando = false; repintar(['contenido']);
    },
    'com-borrar-comentario': async el => {
      try {
        await borrarComentario(el.dataset.id);
        for (const [k, cs] of m.coms) m.coms.set(k, cs.filter(c => c.id !== el.dataset.id));
        toast('Comentario borrado'); repintar(['contenido']);
      } catch (e) { toast(e.message); }
    },
    'com-foto-proyecto': async el => {
      const archivo = el.files?.[0]; if (!archivo) return;
      try {
        toast('Subiendo foto…');
        const ruta = await subirFoto(archivo);
        await ponerFotoProyecto(el.dataset.id, ruta);
        const p = m.detalle.get(el.dataset.id); if (p && p !== 'no') { p.foto = ruta; p.fotos = [ruta, ...p.fotos.filter(f => f !== ruta)]; }
        hayNuevo(); toast('Foto puesta'); repintar('todo');
      } catch (e) { toast(e.message); }
    },
    'com-perfil': async form => {
      try {
        const pf = await guardarPerfil({ nombre: form.elements.nombre.value, bio: form.elements.bio.value });
        try { localStorage.setItem('despiece:autor', pf.nombre); } catch { /* sin almacén */ }
        const x = m.perfiles.get(pf.id); if (x && x.lista) x.pf = pf;
        toast('Perfil guardado'); repintar('todo');
      } catch (e) { toast(e.message); }
    },
    'com-compartir': async el => {
      const url = `${location.origin}${location.pathname}#/comunidad/${el.dataset.id}`;
      const p = m.detalle.get(el.dataset.id);
      if (navigator.share) {
        const datos = { title: p && p !== 'no' ? p.titulo : 'Despiece', text: p && p !== 'no' ? `${p.titulo}: piezas, lista de la compra y precio en Despiece` : '', url };
        if (p && p !== 'no' && navigator.canShare) {
          const d = disenoPublicado(p);
          const { imagenProyecto } = await import('../compartir-imagen.js?v=99');
          const png = await imagenProyecto({ titulo: p.titulo, autor: p.autor_nombre, precio: p.coste != null ? euros0(p.coste) : '', foto: p.foto ? urlFoto(p.foto) : '', svg: d?.cajas.length ? vista3D(d.cajas, { decorativo: true }) : '' });
          const f = png && new File([png], 'despiece.png', { type: 'image/png' });
          if (f && navigator.canShare({ files: [f] })) datos.files = [f];
        }
        try { await navigator.share(datos); } catch { /* cancelado */ }
        return;
      }
      try { await navigator.clipboard.writeText(url); toast('Enlace copiado'); } catch { toast(url); }
    },
    'com-gusta': el => gustar(el.dataset.id),
    'com-guardar': el => {
      const si = alternarGuardado(el.dataset.id); m.guardados = null;
      el.setAttribute('aria-pressed', String(si));
      toast(si ? 'Guardado: lo tienes en tu perfil' : 'Quitado de guardados');
    },
    'com-seguir': async el => {
      if (!sesion()) { (await import('../globales.js?v=99')).abrirEntrar('Para seguir a alguien, entra con tu correo. No hace falta contraseña.'); return; }
      const id = el.dataset.id, si = !m.sigo?.has(id);
      try {
        await seguir(id, si);
        if (!m.sigo) m.sigo = new Set();
        if (si) m.sigo.add(id); else m.sigo.delete(id);
        const x = m.perfiles.get(id); if (x?.cifras) x.cifras.seguidores += si ? 1 : -1;
        if (m.orden === 'siguiendo') reiniciarLista();
        toast(si ? 'Ahora lo sigues: verás lo nuevo que suba en «Siguiendo»' : 'Has dejado de seguirle');
        repintar('todo');
      } catch (e) { toast(/42P01|404/.test(e.message) ? 'Seguir aún no está activado en el servidor.' : e.message); }
    },
    'com-denunciar': async el => {
      if (!sesion()) { (await import('../globales.js?v=99')).abrirEntrar('Para denunciar, entra con tu correo. Así evitamos denuncias falsas.'); return; }
      const { tipo, id, motivo } = el.dataset;
      try {
        const r = await denunciar(tipo, id, motivo);
        el.closest('details')?.removeAttribute('open');
        if (tipo === 'comentario') for (const [k, cs] of m.coms) m.coms.set(k, cs.filter(c => c.id !== id));
        toast(r === 'ya' ? 'Ya lo habías denunciado. Gracias.' : tipo === 'comentario' ? 'Gracias. Lo revisaremos; ya no lo ves.' : 'Gracias. Lo revisaremos.');
        if (tipo === 'comentario') repintar(['contenido']);
      } catch (e) { toast(/error 404/.test(e.message) ? 'Denunciar aún no está activado en el servidor.' : e.message); }
    },
    'com-bloquear': el => {
      const id = el.dataset.id, si = alternarBloqueo(id);
      reiniciarLista(); m.detalle.clear(); m.pedidoDetalle = ''; m.avisos = null;
      toast(si ? 'Bloqueado: ya no verás sus proyectos ni sus comentarios' : 'Desbloqueado');
      repintar('todo');
    },
    'com-desbloquear-todos': () => {
      for (const id of bloqueados()) alternarBloqueo(id);
      reiniciarLista(); m.detalle.clear(); m.pedidoDetalle = '';
      toast('Has desbloqueado a todos'); repintar('todo');
    },
    'com-copiar': el => {
      const p = m.detalle.get(el.dataset.id);
      if (!p || p === 'no') return;
      contarCopia(p.id); medir('copiar');
      p.copias++;
      try { localStorage.setItem('despiece:copiado', JSON.stringify({ id: p.id, titulo: p.titulo, plantilla: p.plantilla, t: Date.now() })); } catch { /* sin almacén */ }
      ir(`#/p/ses/elegir?${p.enlace}`);
    },
    'com-borrar': async el => {
      try { await borrarPublicado(el.dataset.id); m.detalle.delete(el.dataset.id); hayNuevo(); toast('Proyecto quitado de la comunidad'); ir('#/'); }
      catch (e) { toast(e.message); }
    },
  },
};
