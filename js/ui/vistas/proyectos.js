// Mis proyectos: abrir, duplicar, renombrar y borrar (con deshacer).
import { html, fechaCorta, euros0, toast, enfocarClave, enfocarTitulo, esc, poner } from '../dom.js?v=83';
import { icono, boton, vacio, barraTabs } from '../componentes.js?v=83';
import { st, cambiar, mem, rutaProyecto } from '../store.js?v=83';
import { PLANTILLAS } from '../../model.js?v=83';
import { proyectoDe } from '../../estado.js?v=83';
import { miniatura } from '../miniatura.js?v=83';
import { borrar, deshacerBorrado, duplicar, renombrar, retomarTaller } from '../../acciones.js?v=83';
import { costeGuardado } from '../../calculo.js?v=83';
import { etapaDe, costeFila } from './inicio.js?v=83';
import { construirRuta } from '../../rutas.js?v=83';
import { leerPapelera, echarAPapelera, sacarDePapelera, vaciarPapelera, haceCuanto } from '../../papelera.js?v=83';

/** Montaje del guardado: null si no se ha empezado; si no, { paso, n, hechos, terminado }. */
function montajeDe(g) {
  const n = costeGuardado(st, g)?.pasos || 0;
  return retomarTaller(st.progreso[g.id]?.taller, n);
}

function estado(g, e, m) {
  if (m?.terminado) return html`<span class="c-dato">Terminado</span>`;
  if (m) return html`<span class="c-dato">Montando: paso ${m.paso + 1} de ${m.n}</span>`;
  return e.nombre ? html`<span class="c-dato">Paso: ${e.nombre}</span>` : '';
}

function fila(g) {
  const e = etapaDe(g.id);
  const m = montajeDe(g);
  const seguir = m && !m.terminado ? construirRuta({ vista: 'taller', id: g.id, paso: m.paso }) : null;
  const destino = seguir || rutaProyecto(g.id, e.etapa || 'elegir');
  const edita = mem.renombrando === g.id;
  const modelo = PLANTILLAS[g.plantilla].fn(proyectoDe(g.plantilla, g.params));
  const fecha = g.modificado || g.fecha;
  return html`<li class="c-tarjeta c-tarjeta--proyecto c-tarjeta--fila" data-g="${g.id}">
    <div class="c-tarjeta__cuerpo">
      ${modelo.cajas.length ? html`<span class="c-guardado-mini">${miniatura(modelo)}</span>` : ''}
      ${edita ? html`<label class="sr-only" for="nombre-${g.id}">Nombre del proyecto</label>
        <input id="nombre-${g.id}" class="c-input" value="${g.params.nombre}" maxlength="60" data-cambio="renombrar-fin" data-id="${g.id}" data-tecla="renombrar-tecla" autocomplete="off">`
        : html`<a class="c-tarjeta__titulo c-tarjeta__enlace" href="${destino}" data-foco="abrir-${g.id}">${g.params.nombre}</a>`}
      <small>${PLANTILLAS[g.plantilla].nombre}${fecha ? ` · ${fechaCorta(fecha)}` : ''}</small>
      <span class="c-tarjeta__meta">${costeFila(g)}${estado(g, e, m)}</span>
    </div>
    <div class="c-tarjeta__acciones">
      ${edita ? boton({ texto: 'Listo', tipo: 'primario', accion: 'renombrar-ok', datos: { id: g.id }, foco: `ok-${g.id}` })
        : html`${(seguir ? boton({ texto: 'Seguir montando', tipo: 'primario', href: seguir, icono: 'taller', extra: `aria-label="Seguir montando ${esc(g.params.nombre)}"` })
          : boton({ texto: 'Abrir', tipo: 'secundario', href: destino, extra: `aria-label="Abrir ${esc(g.params.nombre)}"` }))}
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
    const hechos = lista.filter(g => montajeDe(g)?.terminado);
    const enMarcha = lista.filter(g => !hechos.includes(g));
    if (!hechos.length) return html`<ul class="c-lista-proyectos">${lista.map(fila)}</ul>`;
    const grupo = (id, titulo, l) => l.length ? html`<section class="c-seccion" aria-labelledby="${id}"><div class="c-seccion__cab"><h2 id="${id}">${titulo} (${l.length})</h2></div>
      <ul class="c-lista-proyectos">${l.map(fila)}</ul></section>` : '';
    return html`${grupo('h-en-marcha', 'En marcha', enMarcha)}${grupo('h-terminados', 'Terminados', hechos)}`;
  },
  papelera: () => {
    const l = leerPapelera();
    if (!l.length) return '';
    return html`<details class="c-detalle c-papelera"${mem.papeleraAbierta ? ' open' : ''}><summary>${icono('papelera')}<span>Borrados hace poco (${l.length})</span></summary>
      <p class="c-nota">Se guardan 30 días en este aparato. Recupéralos si los borraste sin querer.</p>
      <ul class="c-papelera__lista">${l.map(r => html`<li><span><b>${r.g.params.nombre}</b><small>${PLANTILLAS[r.g.plantilla]?.nombre || ''} · borrado ${haceCuanto(r.t)}</small></span>
        ${boton({ texto: 'Recuperar', tipo: 'secundario', accion: 'recuperar', datos: { id: r.g.id }, foco: `rec-${r.g.id}`, extra: `aria-label="Recuperar ${esc(r.g.params.nombre)}"` })}</li>`)}</ul>
      ${boton({ texto: 'Vaciar', tipo: 'texto', accion: 'vaciar-papelera', icono: 'papelera', foco: 'vaciar-papelera' })}</details>`;
  },
};

function terminarRenombrar(id, guardar, valor) {
  mem.renombrando = null;
  cambiar(s => { if (guardar) renombrar(s, id, valor); }, { zonas: ['lista'] });
  enfocarClave(document, `ren-${id}`);
}

function repintarPapelera() { const z = document.querySelector('[data-zona="papelera"]'); if (z) poner(z, zonas.papelera()); }

export default {
  pie: () => barraTabs('proyectos'),
  clasePie: 'c-pie-accion--tabs',
  titulo: () => 'Mis proyectos',
  cabecera: () => html`<div class="c-cabecera__fila"><a class="c-cabecera__atras" href="#/" aria-label="Volver a Explorar">${icono('atras')}</a><span class="c-cabecera__titulo">Mis proyectos</span></div>`,
  pintar: () => html`<div class="p-proyectos"><h1 class="c-titulo-pantalla">Mis proyectos</h1>
    <p class="c-nota">Se guardan en este aparato. Para pasarlos a otro, usa Compartir dentro del proyecto.</p>
    <div data-zona="lista">${zonas.lista()}</div>
    <div data-zona="papelera">${zonas.papelera()}</div></div>`,
  zonas,
  montar: () => { mem.renombrando = null; mem.papeleraAbierta = false; },
  acciones: {
    recuperar: el => {
      mem.papeleraAbierta = true;
      const rec = sacarDePapelera(el.dataset.id);
      const ok = rec && cambiar(s => deshacerBorrado(s, rec), { zonas: ['lista', 'papelera'] });
      toast(ok ? `Recuperado: ${rec.g.params.nombre}` : 'Ya estaba en tus proyectos');
      if (!ok) repintarPapelera();
      if (!(ok && enfocarClave(document, `abrir-${rec.g.id}`))) enfocarTitulo();
    },
    'vaciar-papelera': () => {
      let antes = null; try { antes = localStorage.getItem('despiece:papelera'); } catch { /* sin almacén */ }
      vaciarPapelera(); repintarPapelera(); enfocarTitulo();
      toast('Papelera vaciada', { accion: 'Deshacer', alAccion: () => { try { if (antes) localStorage.setItem('despiece:papelera', antes); } catch { /* nada */ } mem.papeleraAbierta = true; repintarPapelera(); } });
    },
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
      echarAPapelera(rec); repintarPapelera();
      // El botón que se pulsó desaparece con su fila: el foco pasa a "Deshacer" (el aviso dura 10 s y espera mientras tenga el foco)
      toast(`Borrado: ${rec.g.params.nombre}`, { accion: 'Deshacer', enfocar: true,
        alAccion: () => {
          sacarDePapelera(rec.g.id);
          cambiar(s => deshacerBorrado(s, rec), { zonas: ['lista', 'papelera'] });
          toast('Proyecto recuperado');
          if (!enfocarClave(document, `abrir-${rec.g.id}`)) enfocarTitulo();
        } });
    },
  },
};
