import { EJEMPLOS } from '../ejemplos.js?v=99';
import { expandir, limpiarDis, medidasTotales, disenoPropio } from '../diseno.js?v=99';
import { proyectoDe, progresoVacio } from '../estado.js?v=99';
import { marcarHito, soltarRetalesSes } from '../acciones.js?v=99';
import { st, cambiar } from './store.js?v=99';
import { html, toast } from './dom.js?v=99';
import { miniatura } from './miniatura.js?v=99';

export function empezar(lista, nombre) {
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

export function abrirEjemplo(el) {
  const x = EJEMPLOS[Number(el.dataset.id)];
  if (!x) return;
  if (!st.abierto && (st.progreso.ses || st.plantilla === 'diseno') &&
      !window.confirm('Abrir una copia de «' + x.nombre + '» sustituirá el borrador actual. ¿Continuar?')) return;
  empezar(expandir(x.filas), x.nombre);
  location.hash = '#/disenar';
}

export function galeriaEjemplos(lista = EJEMPLOS) {
  return html`<section class="dis-ejemplos" aria-labelledby="tit-ejemplos">
    <h2 id="tit-ejemplos">Hechos con el diseñador libre</h2>
    <p class="c-nota">Elige un ejemplo para editar una copia a tu medida.</p>
    <ul class="c-inicios">${lista.map(x => {
      const dis = expandir(x.filas);
      const [nombre, tipo] = x.nombre.split(' · ');
      return html`<li><button type="button" class="c-inicio" data-accion="dis-ejemplo" data-id="${EJEMPLOS.indexOf(x)}">
        <span class="c-inicio__dibujo">${miniatura(disenoPropio({ dis, ...medidasTotales(dis) }))}</span>
        <span>${nombre}</span><small>${tipo}</small>
        <span class="c-enlace">Editar copia</span>
      </button></li>`;
    })}</ul>
  </section>`;
}
