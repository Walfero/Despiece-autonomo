import { solapes } from '../../diseno.js?v=97';
// Subir proyecto: fotos, título, tipo, descripción y sus piezas (escritas a mano o sacadas de un proyecto mío).
import { miniatura } from '../miniatura.js?v=97';
import { medir } from '../../medir.js?v=97';
import { html, crudo, medidaCm, euros0, toast, esc } from '../dom.js?v=97';
import { icono, boton, vacio, barraTabs } from '../componentes.js?v=97';
import { st, mem, repintar as pintarZonas } from '../store.js?v=97';
import { ir } from '../nav.js?v=97';
import { MATERIALES, PLANTILLAS } from '../../model.js?v=97';
import { estadoVacio, proyectoDe } from '../../estado.js?v=97';
import { hashActual } from '../../enlace.js?v=97';
import { calcular } from '../../calculo.js?v=97';
import { CATEGORIAS, sesion, subirFoto, publicar, miNombre, guardarPerfil } from '../../comunidad.js?v=97';
import { retoDeLaSemana } from '../../retos.js?v=97';

const MAX_FOTOS = 6, MAX_FILAS = 40;
const filaVacia = () => ({ nombre: '', material: 'ply18', largo: '', ancho: '', cantidad: 1 });
const manual = { fotos: [], origen: 'piezas', proyecto: '', filas: [filaVacia(), filaVacia()], enviando: false, nombre: null };


let f = manual, borrador;
const desdeEditor = () => location.hash === '#/subir?desde=diseno';

function preparar() {
  if (!desdeEditor()) { f = manual; return; }
  const p = st.proyectos.diseno;
  // El correo puede abrir el formulario antes de que se monte el editor.
  mem.edicionDiseno ??= { inicio: p.dis };
  if (!borrador || borrador.modelo !== p || borrador.edicion !== mem.edicionDiseno) {
    borrador?.fotos.forEach(x => URL.revokeObjectURL(x.url));
    borrador = { modelo: p, edicion: mem.edicionDiseno, fotos: [], origen: 'proyecto', nombre: null,
      titulo: p.nombre, categoria: 'casa', descripcion: '', enviando: false };
  }
  f = borrador;
}

function vistaPrevia() {
  const p = f.modelo, n = p.dis.length;
  const modelo = PLANTILLAS.diseno.fn(p);
  const medidas = [p.ancho, p.fondo, p.alto].map(medidaCm).join(' × ');
  return html`<section class="dis-previa" aria-label="Vista previa del diseño">
    <div>${miniatura(modelo, p.nombre)}</div>
    <div><b>${n} ${n === 1 ? 'pieza' : 'piezas'}</b><p>${medidas} cm</p>
    <a class="c-enlace" href="#/disenar">Editar diseño</a></div>
  </section>
  ${solapes(p.dis).length ? html`<p class="dis-solape" role="note">Hay piezas que podrían solaparse. Revisa las marcadas en el diseñador antes de publicar.</p>` : ''}
  <details class="c-detalle dis-montaje">
    <summary>Revisar montaje · ${modelo.pasos.length} pasos</summary>
    <p class="c-nota">La app propone este orden según la altura de las piezas. No comprueba las uniones ni la estabilidad. Si cambiarías algún paso, explícalo en «Cuéntalo».</p>
    <ol>${modelo.pasos.map(paso => html`<li>${paso}</li>`)}</ol>
  </details>`;
}

/** Proyectos míos que se pueden subir: el que está abierto y los guardados. */
function mios() {
  const l = st.guardados.map(g => ({ id: g.id, nombre: g.params.nombre, plantilla: g.plantilla, params: g.params }));
  if (!st.abierto && st.progreso.ses) l.unshift({ id: 'actual', nombre: `${st.proyectos[st.plantilla].nombre} (en curso)`, plantilla: st.plantilla, params: st.proyectos[st.plantilla] });
  return l;
}

/** Estado temporal con el proyecto a subir: de él salen el enlace (piezas y medidas) y el coste. */
function estadoProyecto(titulo) {
  const tmp = estadoVacio();
  if (f.modelo) {
    tmp.plantilla = 'diseno';
    tmp.proyectos.diseno = proyectoDe('diseno', { ...f.modelo, nombre: titulo || f.modelo.nombre });
  } else if (f.origen === 'proyecto') {
    const p = mios().find(x => x.id === f.proyecto);
    if (!p) return null;
    tmp.plantilla = p.plantilla;
    tmp.proyectos[p.plantilla] = proyectoDe(p.plantilla, p.params);
  } else {
    const lista = f.filas.map(x => ({ nombre: String(x.nombre).trim().slice(0, 40) || 'Pieza', material: x.material, largo: Math.round(Number(x.largo) * 10) || 0, ancho: Math.round(Number(x.ancho) * 10) || 0, cantidad: Math.round(Number(x.cantidad)) || 0 }))
      .filter(x => x.largo > 0 && x.cantidad > 0 && (MATERIALES[x.material]?.tipo !== 'tablero' || x.ancho > 0));
    if (!lista.length) return null;
    tmp.plantilla = 'medida';
    tmp.proyectos.medida = proyectoDe('medida', { nombre: titulo || 'Mi proyecto', lista });
  }
  return tmp;
}
function coste(tmp) { try { return Math.round(calcular(tmp).minTotal * 100) / 100; } catch { return null; } }

/** Lee lo escrito en las filas antes de repintarlas, para no perderlo. */
function leerFilas() {
  document.querySelectorAll('[data-fila]').forEach(el => {
    const x = f.filas[Number(el.dataset.fila)]; if (!x) return;
    for (const k of ['nombre', 'material', 'largo', 'ancho', 'cantidad']) { const i = el.querySelector(`[name="${k}"]`); if (i) x[k] = i.value; }
  });
}

const fotosHtml = () => html`<ul class="c-subir-fotos">${f.fotos.map((x, i) => html`<li><img src="${x.url}" alt="Foto ${i + 1}">
    <button type="button" class="c-subir-fotos__quitar" data-accion="sub-quitar-foto" data-i="${i}" aria-label="Quitar foto ${i + 1}">${icono('cerrar')}</button>${i === 0 ? html`<small>Portada</small>` : ''}</li>`)}
  ${f.fotos.length < MAX_FOTOS ? html`<li><label class="c-subir-fotos__mas">${icono('camara')}<span>${f.fotos.length ? 'Añadir' : 'Añadir fotos'}</span>
    <input type="file" accept="image/*" multiple class="sr-only" data-cambio="sub-fotos"></label></li>` : ''}</ul>`;

function filaHtml(x, i) {
  const lineal = MATERIALES[x.material]?.tipo === 'lineal';
  return html`<li class="c-fila-pieza" data-fila="${i}">
    <input name="nombre" class="c-input" placeholder="Pieza (p. ej. Lateral)" maxlength="40" value="${x.nombre}" aria-label="Nombre de la pieza ${i + 1}" data-entrada="sub-calc">
    <select name="material" class="c-input" aria-label="Material de la pieza ${i + 1}" data-cambio="sub-material">${Object.entries(MATERIALES).map(([k, mt]) => html`<option value="${k}" ${k === x.material ? 'selected' : ''}>${mt.nombre}</option>`)}</select>
    <span class="c-fila-pieza__medidas">
      <input name="largo" class="c-input" type="number" inputmode="decimal" min="1" max="1000" step="0.1" placeholder="Largo" value="${x.largo}" aria-label="Largo en cm de la pieza ${i + 1}" data-entrada="sub-calc">
      ${lineal ? html`<span class="c-fila-pieza__x">listón</span>` : html`<span class="c-fila-pieza__x">×</span><input name="ancho" class="c-input" type="number" inputmode="decimal" min="1" max="1000" step="0.1" placeholder="Ancho" value="${x.ancho}" aria-label="Ancho en cm de la pieza ${i + 1}" data-entrada="sub-calc">`}
      <span class="c-fila-pieza__x">cm ·</span><input name="cantidad" class="c-input" type="number" inputmode="numeric" min="1" max="500" value="${x.cantidad}" aria-label="Cantidad de la pieza ${i + 1}" data-entrada="sub-calc"><span class="c-fila-pieza__x">uds.</span>
    </span>
    ${f.filas.length > 1 ? html`<button type="button" class="c-boton c-boton--texto" data-accion="sub-quitar-fila" data-i="${i}" aria-label="Quitar la pieza ${i + 1}">${icono('papelera')}</button>` : ''}</li>`;
}

function origenHtml() {
  const lista = mios();
  const radio = (v, t) => html`<label class="c-check-fila"><input type="radio" name="origen" value="${v}" class="c-check" ${f.origen === v ? 'checked' : ''} data-cambio="sub-origen"> <span>${t}</span></label>`;
  return html`<div role="radiogroup" aria-label="De dónde salen las piezas">${radio('piezas', 'Escribo yo las piezas')}${lista.length ? radio('proyecto', 'Uso uno de mis proyectos') : ''}</div>
    ${f.origen === 'proyecto' && lista.length ? html`<label class="c-campo__label" for="sub-proyecto">Proyecto</label>
      <select id="sub-proyecto" class="c-input" data-cambio="sub-proyecto">${lista.map(p => html`<option value="${p.id}" ${p.id === f.proyecto ? 'selected' : ''}>${p.nombre} · ${PLANTILLAS[p.plantilla].nombre}</option>`)}</select>`
      : html`<p class="c-nota">¿Prefieres dibujarlo? ${crudo('<a href="#/disenar">Diséñalo pieza a pieza</a>')}, con formas y biseles, y luego súbelo desde aquí.</p><ul class="c-filas-piezas">${f.filas.map(filaHtml)}</ul>
      ${f.filas.length < MAX_FILAS ? boton({ texto: 'Añadir pieza', tipo: 'secundario', accion: 'sub-fila', icono: 'mas' }) : ''}
      <p class="c-nota">Medidas en centímetros. Los listones solo llevan largo. Con esto la app calcula la compra, los cortes y el precio para quien lo copie.</p>`}`;
}

function costeHtml() {
  const tmp = estadoProyecto('');
  const c = tmp ? coste(tmp) : null;
  return c != null ? html`<p class="c-subir-coste">${icono('carro')}<span>Material: <b>≈ ${euros0(c)}</b> en la tienda más barata hoy</span></p>` : html`<p class="c-nota">Añade piezas con sus medidas para ver cuánto cuesta.</p>`;
}

/** Si se llega desde «Participar», el reto de esta semana (y su tipo de mueble ya elegido). */
function retoPedido() {
  const r = retoDeLaSemana(), id = (location.hash.match(/[?&]reto=([a-z]+)/) || [])[1];
  return id === r.id ? r : null;
}
function autorHtml() {
  return f.nombre ? '' : html`<label class="c-campo__label" for="sub-autor">Tu nombre en la comunidad</label>
    <input id="sub-autor" name="autor" class="c-input" maxlength="40" required autocomplete="nickname" value="${f.autor || localStorage.getItem('despiece:autor') || ''}">`;
}
function formHtml() {
  const reto = retoPedido();
  return html`<form class="c-subir" data-envio="sub-publicar" novalidate>
    ${reto ? html`<p class="c-reto-nota">${icono('estrella')}<span>Participas en el reto <b>«${reto.titulo}»</b>. ${reto.texto} Cuenta si lo publicas antes del lunes.</span></p>` : ''}
    ${f.modelo ? html`<p class="c-nota">Tu diseño en 3D será la portada. También puedes añadir fotos.</p>` : html`<h2 class="c-bloque__titulo">Fotos</h2>
    <p class="c-nota">La primera es la portada. Las fotos del mueble terminado son las que más gustan.</p>`}
    <div data-zona="fotos">${fotosHtml()}</div>
    <label class="c-campo__label" for="sub-titulo">Título</label>
    <input id="sub-titulo" name="titulo" value="${f.titulo || ''}" class="c-input" maxlength="80" required placeholder="p. ej. Banco de trabajo plegable para el balcón">
    <label class="c-campo__label" for="sub-cat">Tipo</label>
    <select id="sub-cat" name="categoria" class="c-input">${CATEGORIAS.map(([id, t]) => html`<option value="${id}"${crudo((f.categoria || reto?.cat) === id ? ' selected' : '')}>${t}</option>`)}</select>
    <label class="c-campo__label" for="sub-desc">Cuéntalo</label>
    <textarea id="sub-desc" name="descripcion" class="c-input" rows="4" maxlength="1000" placeholder="Qué madera usaste, cuánto tardaste, qué harías distinto…">${f.descripcion || ''}</textarea>
    ${f.modelo ? html`<p class="c-nota">Se compartirán las piezas, las medidas y los materiales para que otros puedan copiar el diseño.</p>` : html`<h2 class="c-bloque__titulo">Piezas</h2>
    <div data-zona="origen">${origenHtml()}</div>`}
    <div data-zona="coste" aria-live="polite">${costeHtml()}</div>
    <div data-zona="autor">${autorHtml()}</div>
    <div class="c-botones">${crudo(`<button type="submit" class="c-boton c-boton--primario c-boton--bloque"${f.enviando ? ' aria-disabled="true"' : ''}>${esc(f.enviando ? 'Subiendo…' : 'Publicar')}</button>`)}</div>
  </form>`;
}

const repintar = zonas => pintarZonas(zonas);

export default {
  titulo: () => 'Subir proyecto',
  cabecera: () => desdeEditor() ? html`<div class="c-cabecera__fila"><a class="c-cabecera__atras" href="#/disenar" aria-label="Volver al diseñador">${icono('atras')}</a><span class="c-cabecera__titulo">Publicar diseño</span></div>` : html`<div class="c-cabecera__fila"><a class="c-cabecera__atras" href="#/" aria-label="Volver a Explorar">${icono('atras')}</a><span class="c-cabecera__titulo">Subir proyecto</span></div>`,
  pintar: () => {
    preparar();
    if (f.modelo && (st.plantilla !== 'diseno' || !f.modelo.dis.length))
      return vacio({ titulo: 'Elige un diseño', texto: 'Abre tu diseño antes de publicarlo.', accion: boton({ texto: 'Diseñar', href: '#/disenar' }) });
    return html`<div class="p-subir"><h1 class="c-titulo-pantalla">${f.modelo ? 'Comparte tu diseño' : 'Sube tu proyecto'}</h1>
    ${f.modelo ? vistaPrevia() : ''}
    ${sesion() ? formHtml() : vacio({ titulo: 'Entra para subir tu proyecto', texto: 'Solo tu correo: te mandamos un enlace y listo, sin contraseña.', accion: boton({ texto: 'Entrar con mi correo', tipo: 'primario', accion: 'com-entrar' }) })}</div>`;
  },
  pie: () => desdeEditor() ? '' : barraTabs('subir'),
  clasePie: 'c-pie-accion--tabs',
  zonas: { autor: autorHtml, fotos: fotosHtml, origen: origenHtml, coste: costeHtml },
  montar: (raiz, ctx) => {
    if (ctx.ruta.query?.includes('desde=actual') && mios().length) {
      ctx.ruta.query = ''; f.origen = 'proyecto'; f.proyecto = st.abierto || 'actual';
      repintar(['origen', 'coste']);
    }
    if (f.nombre === null && sesion()) {
      const actual = f;
      actual.nombre = '';
      miNombre().then(n => { actual.nombre = n; if (n && f === actual) repintar(['autor']); });
    }
  },
  desmontar: () => {
    const form = document.querySelector('.c-subir');
    if (form && f.modelo && f === borrador) {
      const { titulo, descripcion, categoria, autor } = form.elements;
      Object.assign(f, { titulo: titulo.value, descripcion: descripcion.value, categoria: categoria.value, autor: autor?.value });
    }
  },
  acciones: {
    'sub-fotos': el => {
      const nuevas = [...(el.files || [])].filter(x => /^image\//.test(x.type)).slice(0, MAX_FOTOS - f.fotos.length);
      f.fotos.push(...nuevas.map(file => ({ file, url: URL.createObjectURL(file) })));
      repintar(['fotos']);
    },
    'sub-quitar-foto': el => { const [x] = f.fotos.splice(Number(el.dataset.i), 1); if (x) URL.revokeObjectURL(x.url); repintar(['fotos']); },
    'sub-origen': el => { leerFilas(); f.origen = el.value; if (f.origen === 'proyecto' && !f.proyecto) f.proyecto = mios()[0]?.id || ''; repintar(['origen', 'coste']); },
    'sub-proyecto': el => { f.proyecto = el.value; repintar(['coste']); },
    'sub-fila': () => { leerFilas(); f.filas.push(filaVacia()); repintar(['origen']); document.querySelector(`[data-fila="${f.filas.length - 1}"] input`)?.focus(); },
    'sub-quitar-fila': el => { leerFilas(); f.filas.splice(Number(el.dataset.i), 1); repintar(['origen', 'coste']); },
    'sub-material': () => { leerFilas(); repintar(['origen', 'coste']); },
    'sub-calc': () => { leerFilas(); repintar(['coste']); },
    'sub-publicar': async form => {
      if (f.enviando) return;
      leerFilas();
      const e = form.elements, titulo = String(e.titulo.value).trim().slice(0, 80);
      const autor = String(e.autor ? e.autor.value : f.nombre).trim().slice(0, 40);
      if (!f.modelo && !f.fotos.length) { toast('Añade al menos una foto'); return; }
      if (titulo.length < 3) { toast('Ponle un título'); e.titulo.focus(); return; }
      if (!autor) { toast('Pon tu nombre'); e.autor?.focus(); return; }
      const tmp = estadoProyecto(titulo);
      if (!tmp) { toast(f.origen === 'proyecto' ? 'Elige uno de tus proyectos' : 'Añade al menos una pieza con sus medidas'); return; }
      const enlace = hashActual(tmp);
      if (enlace.length > 4000) { toast('El diseño supera el límite de publicación. Prueba a acortar los nombres de las piezas.'); return; }
      const actual = f, adjuntos = [...f.fotos], botonEnviar = form.querySelector('[type=submit]');
      const descripcion = String(e.descripcion.value).trim().slice(0, 1000), categoria = e.categoria.value;
      actual.enviando = true;
      form.inert = true;
      botonEnviar.disabled = true;
      botonEnviar.textContent = 'Publicando…';
      try {
        if (e.autor) { try { localStorage.setItem('despiece:autor', autor); await guardarPerfil({ nombre: autor }); } catch { /* sin perfiles aún: el nombre va en el proyecto */ } }
        const fotos = [];
        for (const [i, x] of adjuntos.entries()) { toast(`Subiendo foto ${i + 1} de ${adjuntos.length}…`); fotos.push(await subirFoto(x.file)); }
        medir('publicar');
        const p = await publicar({ titulo, descripcion, autor_nombre: autor, enlace, plantilla: tmp.plantilla, coste: coste(tmp), fotos, categoria });
        import('./comunidad.js?v=97').then(m => m.hayNuevo()).catch(() => {});
        actual.fotos.forEach(x => URL.revokeObjectURL(x.url));
        if (actual === borrador) borrador = null;
        Object.assign(actual, { fotos: [], filas: [filaVacia(), filaVacia()], origen: 'piezas', proyecto: '', enviando: false });
        toast('¡Publicado! Ya lo puede ver todo el mundo.');
        ir(`#/comunidad/${p.id}`);
      } catch (err) {
        actual.enviando = false;
        form.inert = false;
        botonEnviar.disabled = false;
        botonEnviar.textContent = 'Publicar';
        toast(err.message);
      }
    },
  },
};
