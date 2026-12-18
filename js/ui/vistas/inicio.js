// Inicio: retomar el proyecto en curso, mis proyectos y unas ideas para empezar.
import { html, crudo, euros0, fechaCorta } from '../dom.js?v=50';
import { icono, boton } from '../componentes.js?v=50';
import { st, calc, plan, rutaProyecto, repintar } from '../store.js?v=50';
import { CATALOGO } from '../../catalogo.js?v=50';
import { idActual, retomarTaller } from '../../acciones.js?v=50';
import { previaCatalogo, costeDesdeInfo, costeGuardado } from '../../calculo.js?v=50';
import { HITOS, construirRuta } from '../../rutas.js?v=50';
import { PLANTILLAS } from '../../model.js?v=50';
import { vista3D } from '../../dibujo.js?v=50';
import { tarjetaIdea, rellenarPrecios } from './comun.js?v=50';

/** Nombre del hito en el que está un proyecto y cuántos lleva hechos. */
export function etapaDe(id) {
  const pr = st.progreso[id];
  if (!pr) return { nombre: null, hechos: 0 }; // sin progreso no se inventa una etapa
  const h = HITOS.find(x => x.etapa === pr.etapa && (x.etapa !== 'elegir' || x.id === 'ajustar')) || HITOS[0];
  return { nombre: h.nombre, hechos: HITOS.filter(x => pr.hitos[x.id]).length, etapa: pr.etapa };
}

function destacadas() {
  const faciles = CATALOGO.filter(c => c.plantilla !== 'medida' && previaCatalogo(c).ficha.dificultad === 1);
  const baratas = faciles.filter(c => costeDesdeInfo(c, { precios: st.precios, kerf: st.kerf }).total < 100);
  return (baratas.length >= 6 ? baratas : [...baratas, ...faciles.filter(c => !baratas.includes(c))]).slice(0, 6);
}

/** Entrada directa al modo tienda o taller si el proyecto va por esa fase. */
function atajo(id, etapa) {
  if (etapa === 'compra' || etapa === 'cortes') return boton({ texto: etapa === 'cortes' ? 'Lista para el mostrador' : 'Ir de compras', tipo: 'secundario', href: construirRuta({ vista: 'tienda', id, pestana: etapa === 'cortes' ? 'mostrador' : 'compra' }), icono: 'carro', bloque: true });
  if (etapa === 'montar') return boton({ texto: 'Empezar a montar', tipo: 'secundario', href: construirRuta({ vista: 'taller', id }), icono: 'taller', bloque: true });
  return '';
}

export function tarjetaRetomar({ compacta = false } = {}) {
  const id = idActual(st);
  const tiene = st.progreso[id] || st.abierto;
  if (!tiene) return '';
  const p = st.proyectos[st.plantilla];
  const { diseno } = calc();
  const e = etapaDe(id);
  const pl = plan();
  const mont = retomarTaller(st.progreso[id]?.taller, diseno.pasos.length);
  const estado = mont
    ? (mont.terminado ? html`Montaje <b>terminado</b>` : html`Montando: <b>paso ${mont.paso + 1} de ${mont.n}</b>`)
    : (e.nombre ? html`Vas por: <b>${e.nombre}</b>` : html`Sin empezar`);
  const destino = mont ? construirRuta({ vista: 'taller', id, paso: mont.terminado ? null : mont.paso }) : rutaProyecto(id, e.etapa || 'elegir');
  if (compacta) return html`<a class="c-retomar-mini" href="${destino}"><span class="c-retomar-mini__img">${diseno.cajas.length ? crudo(vista3D(diseno.cajas, { decorativo: true })) : icono('lapiz')}</span>
    <span class="c-retomar-mini__txt"><small>Sigue con tu proyecto</small><b>${p.nombre}</b><small>${estado} · ${euros0(pl.total)}</small></span>${icono('adelante')}</a>`;
  return html`<section class="c-retomar" aria-labelledby="h-retomar">
    <div class="c-retomar__mini">${diseno.cajas.length ? crudo(vista3D(diseno.cajas, { decorativo: true })) : icono('lapiz', 'c-icono--grande')}</div>
    <div class="c-retomar__cuerpo">
      <h2 id="h-retomar" class="c-retomar__sup">Retomar</h2>
      <p class="c-retomar__nombre">${p.nombre}</p>
      <p class="c-retomar__estado">${estado} · ${euros0(pl.total)}</p>
      <div class="c-barra" role="img" aria-label="${e.hechos} de ${HITOS.length} pasos hechos"><span style="width:${Math.round(100 * e.hechos / HITOS.length)}%"></span></div>
      ${boton({ texto: 'Continuar', tipo: 'primario', href: destino, icono: 'adelante', bloque: true })}
      ${mont ? '' : atajo(id, e.etapa)}
    </div></section>`;
}

/** Coste de un guardado calculado con sus propias medidas (y, si no se puede, el que se guardó). */
export function costeFila(g) {
  const c = costeGuardado(st, g);
  const total = c ? c.total : g.total;
  if (total == null) return '';
  return html`<span class="c-dato"><b>${c?.aprox ? '≈ ' : ''}${euros0(total)}</b></span>`;
}

function misProyectos() {
  if (!st.guardados.length) return '';
  const lista = [...st.guardados].sort((a, b) => (b.modificado || b.fecha) - (a.modificado || a.fecha)).slice(0, 3);
  return html`<section class="c-seccion" aria-labelledby="h-mis">
    <div class="c-seccion__cab"><h2 id="h-mis">Mis proyectos</h2><a class="c-enlace" href="#/proyectos">Ver todos (${st.guardados.length})</a></div>
    <ul class="c-lista-proyectos">${lista.map(g => html`<li><a class="c-tarjeta c-tarjeta--proyecto" href="${rutaProyecto(g.id, etapaDe(g.id).etapa || 'elegir')}">
      <span class="c-tarjeta__titulo">${g.params.nombre}</span>
      <small>${PLANTILLAS[g.plantilla].nombre}${g.modificado || g.fecha ? ` · ${fechaCorta(g.modificado || g.fecha)}` : ''}</small>
      <span class="c-tarjeta__meta">${costeFila(g)}${etapaDe(g.id).nombre ? html`<span class="c-dato">Paso: ${etapaDe(g.id).nombre}</span>` : ''}</span></a></li>`)}</ul></section>`;
}

// Lo último publicado: se descarga cuando la portada ya está pintada (la red no frena la primera carga)
const feed = { lista: null, error: false, pedido: false, tarjeta: null, t: 0 };
function feedHtml() {
  if (feed.error) return html`<p class="c-nota">No hemos podido cargar la comunidad. <a class="c-enlace" href="#/comunidad">Probar otra vez</a></p>`;
  if (!feed.lista) return html`<p class="c-nota" role="status">Cargando lo último…</p>`;
  if (!feed.lista.length) return html`<p class="c-nota">Aún no hay proyectos publicados. Sé el primero: abre un proyecto y, en su menú, «Publicar en la comunidad».</p>`;
  return html`<ul class="c-rejilla c-rejilla--comunidad">${feed.lista.map(feed.tarjeta)}</ul>`;
}
function cargarFeed() {
  if (feed.pedido && Date.now() - feed.t < 30000) return;
  feed.t = Date.now();
  feed.pedido = true;
  (window.requestIdleCallback || (f => setTimeout(f, 200)))(async () => {
    try {
      const [{ listar }, vc] = await Promise.all([import('../../comunidad.js?v=50'), import('./comunidad.js?v=50')]);
      feed.tarjeta = vc.tarjeta;
      feed.lista = await listar({ limite: 4 });
    } catch { feed.error = true; feed.pedido = false; }
    repintar(['feed']);
  }, { timeout: 1500 });
}

const bienvenida = () => html`<section class="c-bienvenida" aria-labelledby="h-bienvenida">
  <h2 id="h-bienvenida" class="c-bienvenida__titulo">Del plano al mueble, sin equivocarte en la compra ni en los cortes</h2>
  <p>Elige una idea, ajusta las medidas y la app te dice qué comprar, cuánto cuesta y cómo cortarlo.</p>
  <ol class="c-pasos3">
    <li><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M8 38h32M12 38V18h24v20M12 18l6-8h12l6 8"/></svg><b>Elige</b><span>una idea de las 20 que hay</span></li>
    <li><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M6 30h36M6 24v12M42 24v12M14 30v-5M22 30v-5M30 30v-5M38 30v-5"/></svg><b>Ajusta</b><span>medidas y material a tu espacio</span></li>
    <li><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M6 10h5l4 20h22l4-14H13M19 38h.01M33 38h.01"/></svg><b>Compra</b><span>con la lista y el plano de corte</span></li>
  </ol></section>`;

export default {
  titulo: () => 'Inicio',
  cabecera: () => html`<div class="c-cabecera__fila"><span class="c-marca"><img src="icono.svg" alt="" width="28" height="28"><span><b>Despiece</b><small>Del plano al mueble</small></span></span>
    <button type="button" class="c-cabecera__menu" data-accion="abrir-tema" aria-haspopup="dialog" aria-label="Apariencia: claro u oscuro" data-foco="abrir-tema">${icono('luna')}</button></div>`,
  pintar: () => {
    const nuevo = !st.guardados.length && !st.progreso.ses && !st.abierto;
    return html`<div class="p-inicio">
      <h1 class="c-titulo-pantalla">${nuevo ? 'Bienvenido a tu cuaderno de taller' : '¿Qué vas a hacer hoy?'}</h1>
      ${nuevo ? bienvenida() : ''}
      <section class="c-seccion" aria-labelledby="h-com">
        <div class="c-seccion__cab"><h2 id="h-com">Lo último de la comunidad</h2><a class="c-enlace" href="#/comunidad">Ver todo</a></div>
        <div data-zona="feed">${feedHtml()}</div>
      </section>
      ${tarjetaRetomar()}
      ${misProyectos()}
      <section class="c-seccion" aria-labelledby="h-facil">
        <div class="c-seccion__cab"><h2 id="h-facil">Empieza fácil</h2><a class="c-enlace" href="#/catalogo">Ver las ${CATALOGO.length} ideas</a></div>
        <p class="c-nota">Proyectos fáciles y por menos de 100 €, sin herramientas raras.</p>
        <div class="c-rejilla">${destacadas().map(c => tarjetaIdea(c))}</div>
      </section>
      <section class="c-seccion">
        <button type="button" class="c-tarjeta c-tarjeta--libre" data-accion="elegir-idea" data-id="medida"><span class="c-tarjeta__mini">${icono('lapiz', 'c-icono--grande')}</span>
          <span class="c-tarjeta__cuerpo"><b class="c-tarjeta__titulo">Lo diseño yo</b><small>Escribe tus propias piezas y calcula cortes y compra.</small></span></button>
      </section>
    </div>`;
  },
  montar: raiz => { rellenarPrecios(raiz); cargarFeed(); },
  zonas: { feed: () => feedHtml() },
  acciones: {},
};
