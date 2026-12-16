// Modo tienda y modo taller: las rutas ya existen (#/tienda/<id>, #/taller/<id>) y la pantalla llega en la siguiente versión.
import { html } from '../dom.js?v=13';
import { icono, boton, vacio } from '../componentes.js?v=13';
import { st, rutaProyecto } from '../store.js?v=13';
import { idActual } from '../../acciones.js?v=13';

const volver = etapa => html`<div class="c-cabecera__fila"><a class="c-cabecera__atras" href="${rutaProyecto(idActual(st), etapa)}" aria-label="Volver al proyecto">${icono('atras')}</a>
  <span class="c-cabecera__titulo">${st.proyectos[st.plantilla].nombre}</span></div>`;

export const tienda = {
  titulo: () => 'Modo tienda',
  cabecera: () => volver('compra'),
  pintar: () => html`<div class="p-tienda"><h1 class="c-titulo-pantalla">Modo tienda</h1>
    ${vacio({ titulo: 'Esta pantalla llega muy pronto', texto: 'Será la lista de la compra y los cortes para el mostrador, pensada para usar con una mano y sin cobertura. De momento, tienes la lista en Comprar y los cortes en Cortar.',
      accion: boton({ texto: 'Volver a Comprar', tipo: 'primario', href: rutaProyecto(idActual(st), 'compra') }) })}</div>`,
  acciones: {},
};
export const taller = {
  titulo: () => 'Modo taller',
  cabecera: () => volver('montar'),
  pintar: () => html`<div class="p-taller"><h1 class="c-titulo-pantalla">Modo taller</h1>
    ${vacio({ titulo: 'Esta pantalla llega muy pronto', texto: 'Será el montaje paso a paso, con letra grande y la pantalla encendida. De momento, los pasos están en Montar.',
      accion: boton({ texto: 'Ver los pasos', tipo: 'primario', href: rutaProyecto(idActual(st), 'montar') }) })}</div>`,
  acciones: {},
};
