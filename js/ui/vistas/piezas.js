// Etapa 3: revisar las piezas, herrajes, retales y pasos de montaje.
import { html, crudo, mm, anunciar, enfocarClave, enfocarTitulo } from '../dom.js?v=92';
import { icono, boton } from '../componentes.js?v=92';
import { st, cambiar, calc, plan, mem, rutaProyecto } from '../store.js?v=92';
import { avisosTamano } from '../../plan.js?v=92';
import { MATERIALES, textoCantos } from '../../model.js?v=92';
import { colorPieza } from '../../dibujo.js?v=92';
import { idActual, paramsDe } from '../../acciones.js?v=92';
import { textoDespiece, sobrantesUtiles, textoSobrante } from '../../tienda.js?v=92';
import { enlaceCompartir } from '../../enlace.js?v=92';
import { enviarTexto } from '../enviar.js?v=92';
import { contenido3D, verProyecto3D, bloqueRetales, contenidoRetales, notaRetalesCasa, accionesRetales, cifrasEtapa, plural } from './comun-proyecto.js?v=92';

function listaPiezas() {
  const { diseno } = calc();
  const porMat = {};
  for (const pz of diseno.piezas) (porMat[pz.material] ||= []).push(pz);
  const grupos = Object.entries(porMat);
  if (!grupos.length) return html`<p class="c-nota">Todavía no hay piezas. Vuelve a las medidas y añade alguna.</p>`;
  // Cada pieza: letra, nombre y nota a la izquierda; la medida (lo que se busca al cortar) alineada a la derecha
  return html`${grupos.map(([mat, piezas]) => html`<h2 class="c-grupo-titulo">${MATERIALES[mat].nombre}<small class="c-grupo-titulo__n">${plural(piezas.reduce((n, x) => n + x.cantidad, 0), 'pieza', 'piezas')}</small></h2>
    <ul class="c-piezas">${piezas.map(pz => html`<li><button type="button" class="c-pieza" aria-pressed="${String(mem.resaltar === pz.id)}" data-accion="resaltar" data-id="${pz.id}" data-foco="pieza-${pz.id}">
      <span class="c-letra" style="background:${colorPieza(pz.id)}">${pz.id}</span>
      <span class="c-pieza__info"><b>${pz.nombre} <span class="c-pieza__cant">×${pz.cantidad}</span></b>
        ${pz.cantos ? html`<small class="c-pieza__canto">${textoCantos(pz.cantos)}</small>` : ''}
        ${pz.nota ? html`<small>${pz.nota}</small>` : ''}</span>
      <span class="c-pieza__medida">${pz.ancho ? html`<b>${mm(pz.largo)} × ${mm(pz.ancho)}</b><small>mm</small>` : html`<b>${mm(pz.largo)}</b><small>mm de largo</small>`}</span></button></li>`)}</ul>`)}`;
}

function herrajes() {
  const { diseno } = calc();
  if (!diseno.herrajes.length) return '';
  return html`<section class="c-bloque" aria-labelledby="h-herrajes"><h2 id="h-herrajes" class="c-bloque__titulo">Herrajes</h2>
    <dl class="c-filas">${diseno.herrajes.map(h => html`<div><dt>${h.nombre}</dt><dd>${h.cantidad}${h.unidad === 'm' ? ' m' : ''}</dd></div>`)}</dl></section>`;
}

/** Trozos aprovechables que quedarán tras los cortes: para que no acaben en la basura. */
function sobrantesHtml() {
  const lista = sobrantesUtiles(plan());
  if (!lista.length) return '';
  return html`<section class="c-bloque" aria-labelledby="h-sobra"><h2 id="h-sobra" class="c-bloque__titulo">Lo que te sobrará</h2>
    <p class="c-nota">Trozos aprovechables que quedan tras los cortes (medidas aproximadas). Pide en la tienda que te los den y guárdalos.</p>
    <ul class="c-filas c-filas--lista">${lista.map(x => html`<li><span>${textoSobrante(x)}</span></li>`)}</ul>
    <p class="c-nota">Al terminar el montaje podrás pasarlos a «Tus retales» con un toque, y se usarán en tu próximo mueble.</p></section>`;
}

const zonas = {
  vista3d: contenido3D,
  lista: listaPiezas,
  retales: contenidoRetales,
  'retales-casa': notaRetalesCasa,
};

export default {
  titulo: () => 'Revisa las piezas',
  pintar: () => {
    const { diseno } = calc();
    const total = diseno.piezas.reduce((n, x) => n + x.cantidad, 0);
    const mats = new Set(diseno.piezas.map(x => x.material)).size;
    const herr = diseno.herrajes.length;
    return html`<h1 class="c-titulo-pantalla p-todo">Revisa las piezas</h1>
      <p class="c-nota p-todo">Esta es la lista de piezas que hay que cortar, con medidas en milímetros. Toca una para verla en el dibujo.</p>
      <div class="p-todo">${cifrasEtapa([[total, total === 1 ? 'pieza' : 'piezas', true], [diseno.piezas.length, 'medidas distintas'], [mats, mats === 1 ? 'material' : 'materiales'], herr ? [herr, 'herrajes'] : null], 'Resumen de las piezas')}</div>
      <div class="p-col p-col--fija"><figure class="c-vista c-vista--mini" data-zona="vista3d">${contenido3D()}</figure></div>
      <div class="p-col">
      ${avisosTamano(plan()).map(a => html`<div class="c-aviso c-aviso--grave" role="note">${icono('aviso')}<p>${a}</p></div>`)}
      <div data-zona="lista">${listaPiezas()}</div>
      ${herrajes()}
      <div class="c-botones">${boton({ texto: 'Enviar despiece', tipo: 'secundario', accion: 'enviar-despiece', icono: 'compartir' })}</div>
      ${sobrantesHtml()}
      ${bloqueRetales()}
      <section class="c-bloque" aria-labelledby="h-etiq"><h2 id="h-etiq" class="c-bloque__titulo">Etiquetas para las piezas</h2>
        <p class="c-nota">Imprímelas en un folio, recórtalas y pega cada una en su pieza al recoger los cortes: así no confundes piezas casi iguales al montar.</p>
        ${boton({ texto: 'Imprimir etiquetas', tipo: 'secundario', accion: 'etiquetas', icono: 'imprimir' })}</section>
      ${diseno.pasos.length ? html`<p class="c-nota">Se monta en ${diseno.pasos.length} pasos, con un dibujo para cada uno: ${crudo(`<a class="c-enlace" href="${rutaProyecto(idActual(st), 'montar')}">`)}verlos en Montar${crudo('</a>')}.</p>` : ''}</div>`;
  },
  zonas,
  acciones: {
    'abrir-visor': verProyecto3D,
    resaltar: el => {
      mem.resaltar = mem.resaltar === el.dataset.id ? null : el.dataset.id;
      cambiar(() => {}, { zonas: ['vista3d', 'lista'] });
      const pz = calc().diseno.piezas.find(x => x.id === el.dataset.id);
      anunciar(mem.resaltar ? `Pieza ${el.dataset.id}${pz ? `, ${pz.nombre}` : ''}, resaltada en el dibujo` : 'Resalte quitado');
      // Si el dibujo no es fijo y ha quedado fuera de la pantalla, se acerca para que se vea qué pieza es
      const fig = document.querySelector('.c-vista--mini');
      const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (mem.resaltar && fig && fig.getBoundingClientRect().bottom < 0) fig.scrollIntoView({ block: 'nearest', behavior: sinMovimiento ? 'auto' : 'smooth' });
    },
    'quitar-resalte': () => {
      const id = mem.resaltar; mem.resaltar = null;
      cambiar(() => {}, { zonas: ['vista3d', 'lista'] });
      anunciar('Resalte quitado');
      if (!enfocarClave(document, `pieza-${id}`)) enfocarTitulo();
    },
    // Para el carpintero, el amigo que corta o el grupo de casa
    'enviar-despiece': () => enviarTexto(`Despiece: ${paramsDe(st).nombre}`, textoDespiece(calc().diseno, paramsDe(st).nombre, enlaceCompartir(st, location.origin + location.pathname))),
    ...accionesRetales(['retales-casa']),
  },
};
