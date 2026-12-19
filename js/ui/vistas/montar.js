// Etapa 6: resumen para montar y entrada al modo taller (paso a paso).
import { html, crudo } from '../dom.js?v=92';
import { ensenaloHtml } from '../ensenalo.js?v=92';
import { icono, boton } from '../componentes.js?v=92';
import { st, calc, plan } from '../store.js?v=92';
import { construirRuta } from '../../rutas.js?v=92';
import { progresoTaller, tiemposPasos, textoMinutos } from '../../taller.js?v=92';
import { ficha, textoHoras } from '../../catalogo.js?v=92';
import { pesoMueble, kgTexto } from '../../extras.js?v=92';
import { paramsDe, idActual, tallerDe } from '../../acciones.js?v=92';
import { vistaPaso } from '../../dibujo.js?v=92';
import { abrirVisor, botonVisor } from '../visor.js?v=92';
import { fasesMontaje, direccionEntrada } from '../../montaje.js?v=92';
import { textoFaltan, listaHerramientas, accionesHerramientas } from './comun-proyecto.js?v=92';

/** Espacio que ocupa el mueble montado, en cm (ancho × fondo × alto). */
function espacio(diseno) {
  if (!diseno.cajas.length) return '';
  const max = k => Math.max(...diseno.cajas.map(c => c[k[0]] + c[k[1]]));
  const [x, y, z] = [max(['x', 'dx']), max(['y', 'dy']), max(['z', 'dz'])].map(v => Math.round(v / 10));
  return `${x} × ${y} × ${z} cm`;
}

const herramientasHtml = f => html`<p class="c-nota c-nota--faltan" role="status">${textoFaltan(f.herramientas)}</p>
  <h3 class="c-detalle__sub">Las básicas</h3>${listaHerramientas(f.basicas)}
  ${f.extra.length ? html`<h3 class="c-detalle__sub">Además, para este proyecto</h3>${listaHerramientas(f.extra)}` : ''}`;
/** Lista de pasos, cada uno con su esquema pequeño (lo ya montado en gris y lo nuevo en color). */
function pasosConEsquema(diseno, tiempos = []) {
  const fases = diseno.cajas.length ? fasesMontaje(diseno) : [];
  const nombres = Object.fromEntries(diseno.piezas.map(p => [p.id, p.nombre]));
  return html`${fases.length ? html`<p class="c-nota">En cada esquema, en color está lo que pones en ese paso, en gris lo que ya está montado y la línea roja discontinua marca dónde va.</p>` : ''}<ol class="c-pasos c-pasos--esquema">${diseno.pasos.map((t, i) => {
    const svg = fases[i] ? vistaPaso(diseno.cajas, fases[i], { direccion: direccionEntrada, nombres, numero: i + 1 }) : '';
    return html`<li><p>${t}${tiempos[i] ? html` <small class="c-paso__tiempo">(~${textoMinutos(tiempos[i])})</small>` : ''}</p>${svg ? html`<figure class="c-esquema-paso">${crudo(svg)}</figure>` : ''}</li>`;
  })}</ol>`;
}
const fichaActual = () => ficha(st.plantilla, paramsDe(st), calc().diseno, plan());

export default {
  titulo: () => 'Monta',
  pintar: () => {
    const { diseno } = calc();
    const f = ficha(st.plantilla, paramsDe(st), diseno, plan());
    const nPiezas = diseno.piezas.reduce((s, x) => s + x.cantidad, 0);
    const n = diseno.pasos.length, t = tallerDe(st), pr = progresoTaller(t, n);
    const empezado = pr.hechos > 0 || t.paso > 0;
    return html`<h1 class="c-titulo-pantalla p-todo">Monta</h1>
      <p class="c-nota p-todo">${st.plantilla === 'diseno' ? 'Montaje orientativo generado por la app según la altura de las piezas. Comprueba el orden, las uniones y la estabilidad antes de empezar.' : 'Ya tienes lo necesario. Esto es lo que te espera el día de montar.'}</p>
      <div class="p-col">
      ${n ? html`<section class="c-cta-modo" aria-labelledby="h-taller"><h2 id="h-taller" class="c-cta-modo__titulo">El día de montar</h2>
        <p>Los ${n} pasos uno a uno, con letra grande, las piezas de cada paso y la pantalla siempre encendida.</p>
        ${boton({ texto: pr.terminado ? 'Ver el montaje terminado' : empezado ? `Continuar el montaje (paso ${Math.min(t.paso + 1, n)} de ${n})` : 'Empezar a montar (modo taller)', tipo: 'secundario', href: construirRuta({ vista: 'taller', id: idActual(st) }), icono: 'taller', bloque: true })}</section>` : ''}
      <dl class="c-cifras c-cifras--4">
        <div><dt>tiempo estimado</dt><dd>${textoHoras(f.horas)}</dd></div>
        <div><dt>piezas en total</dt><dd>${nPiezas}</dd></div>
        <div><dt>peso montado</dt><dd>${kgTexto(pesoMueble(diseno))}</dd></div>
        ${espacio(diseno) ? html`<div><dt>espacio que ocupa</dt><dd>${espacio(diseno)}</dd></div>` : ''}
      </dl>
      <section class="c-bloque" aria-labelledby="h-sal"><h2 id="h-sal" class="c-bloque__titulo">Antes de empezar</h2>
        <div class="c-botones">${boton({ texto: 'Imprimir etiquetas', tipo: 'secundario', accion: 'etiquetas', icono: 'imprimir' })}
          ${boton({ texto: 'PDF del proyecto', tipo: 'secundario', accion: 'pdf', icono: 'imprimir' })}</div></section></div>
      <div class="p-col">
      <section class="c-bloque" aria-labelledby="h-her"><h2 id="h-her" class="c-bloque__titulo">Herramientas</h2>
        <div data-zona="herramientas">${herramientasHtml(f)}</div></section>
      ${diseno.pasos.length ? html`<section class="c-bloque" aria-labelledby="h-pasos"><h2 id="h-pasos" class="c-bloque__titulo">Cómo se monta</h2>
        ${diseno.cajas.length ? botonVisor() : ''}
        ${pasosConEsquema(diseno, tiemposPasos(diseno.pasos, f.horas))}</section>` : ''}
      ${ensenaloHtml(st.plantilla)}
      <section class="c-bloque" aria-labelledby="h-fin"><h2 id="h-fin" class="c-bloque__titulo">Cuando termines</h2>
        <p class="c-nota">Guarda el proyecto en Mis proyectos para volver a él cuando quieras.</p>
        ${boton({ texto: 'Guardar y terminar', tipo: 'texto', accion: 'terminar', icono: 'check' })}</section></div>`;
  },
  zonas: { herramientas: () => herramientasHtml(fichaActual()) },
  acciones: { ...accionesHerramientas(['herramientas']),
    'abrir-visor': () => abrirVisor(calc().diseno, st.proyectos[st.plantilla].nombre, 'montaje') },
};
