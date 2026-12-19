// PDF del proyecto y etiquetas: se pintan en #informe / #etiquetas (fuera de <main>) y se llama a print().
import { html, crudo, poner, $, $$, mm, fechaCorta } from './dom.js?v=99';
import { st, calc, plan } from './store.js?v=99';
import { MATERIALES, PLANTILLAS, textoCantos } from '../model.js?v=99';
import { euros } from '../plan.js?v=99';
import { colorPieza, vista3D, vistaPaso } from '../dibujo.js?v=99';
import { fasesMontaje, direccionEntrada } from '../montaje.js?v=99';
import { enlaceCompartir } from '../enlace.js?v=99';
import { paramsDe } from '../acciones.js?v=99';
import { textoMostrador, unidadTexto } from '../tienda.js?v=99';
import { transporte, consejoCoche, kgTexto } from '../extras.js?v=99';
import { bloquesPlano } from './vistas/comun-proyecto.js?v=99';

function lanzar(clase, limpiar) {
  document.body.classList.add(clase);
  const fin = () => { document.body.classList.remove(clase); limpiar?.(); };
  window.addEventListener('afterprint', fin, { once: true });
  window.print();
}

export function contenidoInforme() {
  const { diseno } = calc();
  const pl = plan(), p = paramsDe(st);
  const porMat = {};
  for (const pz of diseno.piezas) (porMat[pz.material] ||= []).push(pz);
  const tr = transporte(pl);
  return html`<header class="i-portada"><h1>${p.nombre}</h1>
      <p>${PLANTILLAS[st.plantilla].nombre} · ${fechaCorta(Date.now())} · compra en ${pl.tienda.nombre}: <b>${euros(pl.total)}</b></p>
      <p class="i-nota">Precios orientativos con IVA. Hecho con Despiece · ${enlaceCompartir(st, location.origin + location.pathname)}</p></header>
    ${diseno.cajas.length ? html`<div class="i-vista">${crudo(vista3D(diseno.cajas, { etiqueta: `Dibujo 3D de ${p.nombre}` }))}</div>` : ''}
    ${diseno.avisos.map(a => html`<p class="i-aviso">${a}</p>`)}
    <section><h2>Piezas</h2>${Object.entries(porMat).map(([mat, piezas]) => html`<h3>${MATERIALES[mat].nombre}</h3>
      <table class="i-tabla"><tbody>${piezas.map(pz => html`<tr><th scope="row"><span class="c-letra" style="background:${colorPieza(pz.id)}">${pz.id}</span></th>
        <td>${pz.nombre} ×${pz.cantidad}${pz.cantos ? html`<br><small>${textoCantos(pz.cantos)}</small>` : ''}</td>
        <td class="i-num">${pz.ancho ? `${mm(pz.largo)} × ${mm(pz.ancho)} mm` : `${mm(pz.largo)} mm`}</td></tr>`)}</tbody></table>`)}</section>
    ${diseno.herrajes.length ? html`<section><h2>Herrajes</h2><table class="i-tabla"><tbody>${diseno.herrajes.map(h => html`<tr><td>${h.nombre}</td><td class="i-num">${h.cantidad}${h.unidad === 'm' ? ' m' : ''}</td></tr>`)}</tbody></table></section>` : ''}
    ${diseno.pasos.length ? pasosImpresos(diseno) : ''}
    <section class="i-nueva-pagina"><h2>Plano de corte · ${pl.tienda.nombre}</h2>${bloquesPlano(pl)}
      <h3>Para el mostrador</h3><pre>${textoMostrador(pl, p.nombre)}</pre></section>
    <section class="i-nueva-pagina"><h2>Compra en ${pl.tienda.nombre}</h2>
      <table class="i-tabla"><tbody>${pl.lineas.filter(l => l.cantidad > 0).map(l => html`<tr><td>${l.cantidad} ${unidadTexto(l)} ${l.nombre}${l.prod.estado !== 'web' && !l.prod.editado ? html` <small>(precio aproximado)</small>` : ''}</td><td class="i-num">${euros(l.subtotal)}</td></tr>`)}
      <tr><td>${pl.cortes} cortes en tienda</td><td class="i-num">${euros(pl.costeCortes)}</td></tr>
      <tr class="i-total"><th scope="row">Total</th><td class="i-num">${euros(pl.total)}</td></tr></tbody></table>
      <p>${euros(pl.seguro)} con precio visto en la web o puesto por ti.${pl.aprox >= 0.5 ? ` ${euros(pl.aprox)} es aproximado (±20 %): el total puede ir de ${euros(pl.total - pl.margen)} a ${euros(pl.total + pl.margen)}.` : ' Todo el total está confirmado.'}</p>
      ${tr.kg ? html`<p>Para llevarlo: ${kgTexto(tr.kg)} de material, la pieza más larga mide ${(tr.largo / 1000).toFixed(2).replace('.', ',')} m. ${consejoCoche(tr.largo)}</p>` : ''}</section>`;
}

/** Pasos de montaje con su esquema, en dos columnas: es lo que se lleva al taller impreso.
 * Un paso sin piezas nuevas ni resaltadas (p. ej. montar las cajas de los cajones, que no se dibujan) va sin esquema: ahorra papel. */
function pasosImpresos(diseno) {
  const fases = diseno.cajas.length ? fasesMontaje(diseno) : [];
  const nombres = Object.fromEntries(diseno.piezas.map(p => [p.id, p.nombre]));
  return html`<section class="i-montaje"><h2>Cómo se monta</h2>
    ${fases.length ? html`<p class="i-nota">En cada esquema, en color va lo que pones en ese paso y en gris lo que ya está montado.</p>` : ''}
    <ol class="i-pasos">${diseno.pasos.map((t, i) => html`<li class="i-paso"><p><b>${i + 1}.</b> ${t}</p>${fases[i] && (fases[i].nuevas.length || fases[i].foco.length) ? html`<figure>${crudo(vistaPaso(diseno.cajas, fases[i], { direccion: direccionEntrada, nombres, numero: i + 1 }))}</figure>` : ''}</li>`)}</ol></section>`;
}

export function imprimirProyecto() {
  const inf = $('#informe');
  poner(inf, contenidoInforme());
  $$('details', inf).forEach(d => { d.open = true; });
  lanzar('modo-informe', () => poner(inf, ''));
}

export function contenidoEtiquetas() {
  const { diseno } = calc();
  const nombre = paramsDe(st).nombre;
  const out = [];
  for (const pz of diseno.piezas) for (let i = 1; i <= pz.cantidad; i++) {
    out.push(html`<div class="i-etiqueta"><span class="c-letra" style="background:${colorPieza(pz.id)}">${pz.cantidad > 1 ? pz.id + i : pz.id}</span>
      <div><b>${pz.nombre}</b> <span>${i}/${pz.cantidad}</span><br>
      ${pz.ancho ? `${mm(pz.largo)} × ${mm(pz.ancho)} mm` : `${mm(pz.largo)} mm`} · ${MATERIALES[pz.material].nombre}
      ${pz.cantos ? html`<br><small>${textoCantos(pz.cantos)}</small>` : ''}<br><small>${nombre}</small></div></div>`);
  }
  return html`${out}`;
}

export function imprimirEtiquetas() {
  const el = $('#etiquetas');
  poner(el, contenidoEtiquetas());
  lanzar('modo-etiquetas', () => poner(el, ''));
}
