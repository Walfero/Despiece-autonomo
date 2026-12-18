// Etapa 3: revisar las piezas, herrajes, retales y pasos de montaje.
import { html, mm, anunciar, enfocarClave, enfocarTitulo } from '../dom.js?v=47';
import { icono, boton } from '../componentes.js?v=47';
import { st, cambiar, calc, mem, rutaProyecto } from '../store.js?v=47';
import { MATERIALES, textoCantos } from '../../model.js?v=47';
import { colorPieza } from '../../dibujo.js?v=47';
import { idActual } from '../../acciones.js?v=47';
import { contenido3D, bloqueRetales, contenidoRetales, notaRetalesCasa, accionesRetales, cifrasEtapa, plural } from './comun-proyecto.js?v=47';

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
      <div data-zona="lista">${listaPiezas()}</div>
      ${herrajes()}
      ${bloqueRetales()}
      <section class="c-bloque" aria-labelledby="h-etiq"><h2 id="h-etiq" class="c-bloque__titulo">Etiquetas para las piezas</h2>
        <p class="c-nota">Imprímelas en un folio, recórtalas y pega cada una en su pieza al recoger los cortes: así no confundes piezas casi iguales al montar.</p>
        ${boton({ texto: 'Imprimir etiquetas', tipo: 'secundario', accion: 'etiquetas', icono: 'imprimir' })}</section>
      ${diseno.pasos.length ? html`<section class="c-bloque" aria-labelledby="h-pasos"><h2 id="h-pasos" class="c-bloque__titulo">Cómo se monta</h2>
        <ol class="c-pasos">${diseno.pasos.slice(0, 3).map(t => html`<li>${t}</li>`)}</ol>
        ${diseno.pasos.length > 3 ? html`<a class="c-enlace" href="${rutaProyecto(idActual(st), 'montar')}">Ver los ${diseno.pasos.length} pasos</a>` : ''}</section>` : ''}</div>`;
  },
  zonas,
  acciones: {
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
    ...accionesRetales(['retales-casa']),
  },
};
