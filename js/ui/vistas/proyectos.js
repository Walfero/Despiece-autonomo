// Mis proyectos: abrir, duplicar, renombrar y borrar (con deshacer).
import { html, fechaCorta, euros0, toast, enfocarClave, enfocarTitulo, esc } from '../dom.js?v=61';
import { icono, boton, vacio, barraTabs } from '../componentes.js?v=61';
import { st, cambiar, mem, rutaProyecto } from '../store.js?v=61';
import { PLANTILLAS } from '../../model.js?v=61';
import { borrar, deshacerBorrado, duplicar, renombrar } from '../../acciones.js?v=61';
import { etapaDe, costeFila } from './inicio.js?v=61';

function fila(g) {
  const e = etapaDe(g.id);
  const edita = mem.renombrando === g.id;
  const fecha = g.modificado || g.fecha;
  return html`<li class="c-tarjeta c-tarjeta--proyecto c-tarjeta--fila" data-g="${g.id}">
    <div class="c-tarjeta__cuerpo">
      ${edita ? html`<label class="sr-only" for="nombre-${g.id}">Nombre del proyecto</label>
        <input id="nombre-${g.id}" class="c-input" value="${g.params.nombre}" maxlength="60" data-cambio="renombrar-fin" data-id="${g.id}" data-tecla="renombrar-tecla" autocomplete="off">`
        : html`<a class="c-tarjeta__titulo c-tarjeta__enlace" href="${rutaProyecto(g.id, e.etapa || 'elegir')}" data-foco="abrir-${g.id}">${g.params.nombre}</a>`}
      <small>${PLANTILLAS[g.plantilla].nombre}${fecha ? ` · ${fechaCorta(fecha)}` : ''}</small>
      <span class="c-tarjeta__meta">${costeFila(g)}${e.nombre ? html`<span class="c-dato">Paso: ${e.nombre}</span>` : ''}</span>
    </div>
    <div class="c-tarjeta__acciones">
      ${edita ? boton({ texto: 'Listo', tipo: 'primario', accion: 'renombrar-ok', datos: { id: g.id }, foco: `ok-${g.id}` })
        : html`${boton({ texto: 'Abrir', tipo: 'secundario', href: rutaProyecto(g.id, e.etapa || 'elegir'), extra: `aria-label="Abrir ${esc(g.params.nombre)}"` })}
        ${boton({ texto: 'Duplicar', tipo: 'texto', accion: 'duplicar', datos: { id: g.id }, icono: 'duplicar', foco: `dup-${g.id}`, extra: `aria-label="Duplicar ${esc(g.params.nombre)}"` })}
        ${boton({ texto: 'Renombrar', tipo: 'texto', accion: 'renombrar', datos: { id: g.id }, icono: 'lapiz', foco: `ren-${g.id}`, extra: `aria-label="Renombrar ${esc(g.params.nombre)}"` })}
        ${boton({ texto: 'Borrar', tipo: 'texto', accion: 'borrar', datos: { id: g.id }, icono: 'papelera', foco: `bor-${g.id}`, extra: `aria-label="Borrar ${esc(g.params.nombre)}"` })}`}
    </div></li>`;
}

const zonas = {
  lista: () => {
    if (!st.guardados.length) return vacio({ titulo: 'Aún no tienes proyectos guardados', texto: 'Elige una idea, ajústala y pulsa Guardar en el menú del proyecto.',
      accion: boton({ texto: 'Ver las ideas', tipo: 'primario', href: '#/catalogo' }) });
    const lista = [...st.guardados].sort((a, b) => (b.modificado || b.fecha) - (a.modificado || a.fecha));
    return html`<ul class="c-lista-proyectos">${lista.map(fila)}</ul>`;
  },
};

function terminarRenombrar(id, guardar, valor) {
  mem.renombrando = null;
  cambiar(s => { if (guardar) renombrar(s, id, valor); }, { zonas: ['lista'] });
  enfocarClave(document, `ren-${id}`);
}

export default {
  pie: () => barraTabs('proyectos'),
  clasePie: 'c-pie-accion--tabs',
  titulo: () => 'Mis proyectos',
  cabecera: () => html`<div class="c-cabecera__fila"><a class="c-cabecera__atras" href="#/" aria-label="Volver a Explorar">${icono('atras')}</a><span class="c-cabecera__titulo">Mis proyectos</span></div>`,
  pintar: () => html`<div class="p-proyectos"><h1 class="c-titulo-pantalla">Mis proyectos</h1>
    <p class="c-nota">Se guardan en este aparato. Para pasarlos a otro, usa Compartir dentro del proyecto.</p>
    <div data-zona="lista">${zonas.lista()}</div></div>`,
  zonas,
  montar: () => { mem.renombrando = null; },
  acciones: {
    duplicar: el => {
      const nuevo = cambiar(s => duplicar(s, el.dataset.id), { zonas: ['lista'] });
      toast(nuevo ? 'Proyecto duplicado' : 'No se pudo duplicar');
    },
    renombrar: el => {
      mem.renombrando = el.dataset.id;
      cambiar(() => {}, { zonas: ['lista'] });
      const i = document.getElementById(`nombre-${el.dataset.id}`); i?.focus(); i?.select();
    },
    'renombrar-ok': el => terminarRenombrar(el.dataset.id, true, document.getElementById(`nombre-${el.dataset.id}`)?.value),
    'renombrar-tecla': (el, ev) => {
      if (ev.key === 'Escape') { ev.preventDefault(); mem.renombrando = null; cambiar(() => {}, { zonas: ['lista'] }); enfocarClave(document, `ren-${el.dataset.id}`); }
      else if (ev.key === 'Enter') { ev.preventDefault(); terminarRenombrar(el.dataset.id, true, el.value); }
    },
    'renombrar-fin': (el, ev) => { if (mem.renombrando === el.dataset.id && ev.type === 'change') terminarRenombrar(el.dataset.id, true, el.value); },
    borrar: el => {
      const rec = cambiar(s => borrar(s, el.dataset.id), { zonas: ['lista'] });
      if (!rec) return;
      // El botón que se pulsó desaparece con su fila: el foco pasa a "Deshacer" (el aviso dura 10 s y espera mientras tenga el foco)
      toast(`Borrado: ${rec.g.params.nombre}`, { accion: 'Deshacer', enfocar: true,
        alAccion: () => {
          cambiar(s => deshacerBorrado(s, rec), { zonas: ['lista'] });
          toast('Proyecto recuperado');
          if (!enfocarClave(document, `abrir-${rec.g.id}`)) enfocarTitulo();
        } });
    },
  },
};
