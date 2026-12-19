// Acciones que valen en cualquier pantalla: elegir idea, menú del proyecto, guardar, compartir, imprimir.
import { html, crudo, toast, poner, $ } from './dom.js?v=97';
import { icono, boton } from './componentes.js?v=97';
import { st, cambiar, plan, mem, rutaProyecto } from './store.js?v=97';
import { ir, abrirHoja, cerrarHoja, rutaActual } from './nav.js?v=97';
import { elegirCatalogo, apartarSinGuardar, guardarProyecto, marcarHito, paramsDe, plantillaDe, ponerHerramienta } from '../acciones.js?v=97';
import { NIVELES, HERRAMIENTAS_GUSTOS, NOMBRE_HERRAMIENTA, leerGustos, guardarGustos } from '../gustos.js?v=97';
import { claveHerramienta } from '../filtros.js?v=97';
import { enlaceCompartir } from '../enlace.js?v=97';
import { echarAPapelera } from '../papelera.js?v=97';
import { ponerTema } from '../acciones.js?v=97';
import { aplicarTema } from './apariencia.js?v=97';

const etapaActual = () => rutaActual().etapa || 'elegir';
const enlace = () => enlaceCompartir(st, location.origin + location.pathname);

export function terminar() {
  const id = cambiar(s => { marcarHito(s, 'montar'); return guardarProyecto(s, plan().total); }, { proyecto: true, notificar: false });
  toast('Proyecto guardado en Mis proyectos');
  ir('#/');
  return id;
}

function guardar() {
  const id = cambiar(s => guardarProyecto(s, plan().total), { proyecto: true, notificar: false });
  toast('Proyecto guardado');
  ir(rutaProyecto(id, etapaActual()), { reemplazar: true });
}

/** Tus gustos: nivel, qué quieres hacer y qué herramientas tienes. Ordenan «Para ti» y avisan de lo que falta. */
export function abrirGustos() {
  const g = leerGustos() || { nivel: 0, intereses: [] };
  const cats = [['taller', 'Cosas para el taller'], ['casa', 'Muebles de casa'], ['exterior', 'Jardín y terraza'], ['ninos', 'Para niños']];
  abrirHoja({ titulo: 'Para que te enseñemos lo tuyo', cuerpo: html`<form data-envio="gustos-guardar" class="c-form-hoja c-gustos">
    <fieldset><legend class="c-campo__label">1. ¿Cómo te defiendes?</legend>
      ${NIVELES.map(([n, t, d]) => html`<label class="c-opcion"><input type="radio" name="nivel" value="${n}" ${g.nivel === n ? crudo('checked') : ''}><span><b>${t}</b><small>${d}</small></span></label>`)}</fieldset>
    <fieldset><legend class="c-campo__label">2. ¿Qué te apetece hacer?</legend>
      <div class="c-chips c-chips--fila">${cats.map(([k, t]) => html`<label class="c-chip c-chip--check"><input type="checkbox" class="sr-only" name="interes" value="${k}" ${g.intereses.includes(k) ? crudo('checked') : ''}><span>${t}</span></label>`)}</div></fieldset>
    <fieldset><legend class="c-campo__label">3. Además de taladro y sargentos, ¿qué tienes?</legend>
      <div class="c-chips c-chips--fila">${HERRAMIENTAS_GUSTOS.map((h, i) => html`<label class="c-chip c-chip--check"><input type="checkbox" class="sr-only" name="herr" value="${i}" ${st.ui.herramientas[claveHerramienta(h)] ? crudo('checked') : ''}><span>${NOMBRE_HERRAMIENTA[i]}</span></label>`)}</div></fieldset>
    <p class="c-nota c-nota--s">Se guarda solo en este móvil. Lo puedes cambiar en tu perfil.</p>
    <div class="c-botones">${crudo('<button type="submit" class="c-boton c-boton--primario"><span>Listo</span></button>')}</div></form>` });
}

/** Hoja para entrar con el correo (enlace mágico). */
export function abrirEntrar(motivo = 'Para publicar, comentar o dar me gusta, entra con tu correo.') {
  abrirHoja({ titulo: 'Entrar en la comunidad', cuerpo: html`<form data-envio="com-pedir-enlace" class="c-form-hoja">
    <p class="c-nota">${motivo} No hace falta contraseña: te mandamos un enlace para entrar.</p>
    <label class="c-campo__label" for="com-email">Tu correo</label>
    <input id="com-email" name="email" type="email" class="c-input" autocomplete="email" inputmode="email" required>
    <p class="c-nota c-nota--s">Al entrar aceptas las <button type="button" class="c-enlace c-enlace--boton" data-accion="ver-legal">condiciones y la privacidad</button>. Hay que tener 14 años o más.</p>
    <div class="c-botones">${crudo('<button type="submit" class="c-boton c-boton--primario"><span>Enviarme el enlace</span></button>')}</div></form>` });
}

async function abrirPublicar() {
  const { sesion, miNombre } = await import('../comunidad.js?v=97');
  const s = sesion();
  if (!s) { abrirEntrar('Para publicar, entra con tu correo.'); return; }
  const autor = await miNombre();
  abrirHoja({ titulo: 'Publicar en la comunidad', cuerpo: html`<form data-envio="com-publicar" class="c-form-hoja">
    <p class="c-nota">Cualquiera podrá verlo y hacerlo con sus medidas. Se publica el diseño, no tus compras ni tus retales.</p>
    <label class="c-campo__label" for="com-titulo">Título</label>
    <input id="com-titulo" name="titulo" class="c-input" maxlength="80" minlength="3" required value="${paramsDe(st).nombre}">
    <label class="c-campo__label" for="com-desc">Cuéntalo (opcional)</label>
    <textarea id="com-desc" name="descripcion" class="c-input" rows="4" maxlength="1000" placeholder="Para qué lo hiciste, qué cambiarías, trucos…"></textarea>
    <label class="c-campo__label" for="com-autor">Tu nombre en la comunidad</label>
    <input id="com-autor" name="autor" class="c-input" maxlength="40" required value="${autor}" autocomplete="nickname">
    <label class="c-campo__label" for="com-foto">Foto del mueble terminado (opcional)</label>
    <input id="com-foto" name="foto" type="file" accept="image/*" class="c-input">
    <div class="c-botones">${crudo('<button type="submit" class="c-boton c-boton--primario"><span>Publicar</span></button>')}</div></form>` });
}

async function compartir() {
  const url = enlace(), nombre = paramsDe(st).nombre;
  const datos = { title: `Despiece: ${nombre}`, text: `Mi proyecto de carpintería: ${nombre.toLowerCase()}`, url };
  if (navigator.share) { try { await navigator.share(datos); } catch { /* cancelado */ } return; }
  try { await navigator.clipboard.writeText(url); toast('Enlace copiado'); }
  catch {
    abrirHoja({ titulo: 'Copia este enlace', cuerpo: html`<p class="c-nota">Cualquiera que lo abra verá este mismo proyecto.</p>
      <label class="sr-only" for="enlace-copia">Enlace del proyecto</label><input id="enlace-copia" class="c-input" readonly value="${url}" autofocus>` });
    setTimeout(() => $('#enlace-copia')?.select(), 50);
  }
}

const OPCIONES_TEMA = [['auto', 'Automático', 'Sigue al móvil: claro de día y oscuro de noche'], ['claro', 'Claro', 'Fondo de papel, el más legible a la luz del día'], ['oscuro', 'Oscuro', 'Menos deslumbrante en un taller con poca luz']];
const cuerpoTema = () => html`<div class="c-opciones-tema" role="group" aria-label="Apariencia">${OPCIONES_TEMA.map(([id, t, ayuda]) => html`
  <button type="button" class="c-opcion-tema" aria-pressed="${String(st.ui.tema === id)}" data-accion="tema" data-id="${id}" data-foco="tema-${id}">
    <span class="c-opcion-tema__texto"><b>${t}</b><small>${ayuda}</small></span></button>`)}</div>`;

const item = (accion, ic, texto, extra = '') => html`<li><button type="button" class="c-hoja__item" data-accion="${accion}">${icono(ic)}<span>${texto}</span>${extra}</button></li>`;

export default {
  'elegir-idea': el => {
    mem.resaltar = null;
    const rec = apartarSinGuardar(st);
    const ok = cambiar(s => { const r = elegirCatalogo(s, el.dataset.id); if (r) marcarHito(s, 'elegir', 'ses'); return r; });
    if (ok) ir(rutaProyecto('ses', 'elegir'));
    if (ok && rec) { echarAPapelera(rec); toast(`«${rec.g.params.nombre}» no estaba guardado: lo tienes en Mis proyectos, en «Borrados hace poco».`, { ms: 7000 }); }
  },
  'menu-proyecto': () => abrirHoja({ titulo: 'Este proyecto', cuerpo: html`<ul class="c-hoja__lista">
    ${item('guardar', 'guardar', st.abierto ? 'Guardar cambios' : 'Guardar proyecto')}
    ${item('publicar', 'gente', 'Publicar en la comunidad')}
    ${item('compartir', 'compartir', 'Compartir enlace')}
    ${item('pdf', 'imprimir', 'Descargar PDF del proyecto')}
    ${item('etiquetas', 'imprimir', 'Imprimir etiquetas de las piezas')}
    ${item('duplicar-actual', 'duplicar', 'Duplicar proyecto')}
    ${item('abrir-tema-menu', 'luna', 'Apariencia: claro u oscuro')}
    ${item('nuevo', 'nuevo', 'Empezar otro proyecto')}
    ${item('ver-proyectos', 'carpeta', 'Mis proyectos')}</ul>` }),
  'renombrar-proyecto': () => abrirHoja({ titulo: 'Nombre del proyecto', cuerpo: html`<form data-envio="renombrar-guardar" class="c-form-hoja">
    <label class="c-campo__label" for="nombre-proyecto-inp">Nombre</label>
    <input id="nombre-proyecto-inp" name="nombre" class="c-input" maxlength="60" value="${paramsDe(st).nombre}" autocomplete="off" autofocus>
    <div class="c-botones">${crudo('<button type="submit" class="c-boton c-boton--primario"><span>Guardar nombre</span></button>')}</div></form>` }),
  'renombrar-guardar': (form, ev) => {
    const nombre = String(form.elements.nombre.value).trim().slice(0, 60) || plantillaDe(st).defecto.nombre;
    cambiar(s => { paramsDe(s).nombre = nombre; }, { zonas: ['cabecera'], proyecto: true });
    cerrarHoja();
  },
  publicar: () => cerrarHoja(() => ir('#/subir?desde=actual')),
  'com-entrar': () => abrirEntrar(),
  'com-pedir-enlace': async form => {
    const email = String(form.elements.email.value).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Escribe un correo válido'); return; }
    const { pedirEnlace } = await import('../comunidad.js?v=97');
    try {
      const diseno = location.hash === '#/subir?desde=diseno';
      await pedirEnlace(email, location.origin + location.pathname);
      try {
        if (diseno) localStorage.setItem('despiece:volver-diseno', String(Date.now()));
        else localStorage.removeItem('despiece:volver-diseno');
      } catch { /* sin almacenamiento, se vuelve a la comunidad */ }
      if (diseno) {
        poner($('.c-form-hoja'), html`<p class="c-nota" role="status">Abre el enlace que enviamos a <b>${email}</b> en este navegador. Volverás a tu diseño para revisarlo antes de publicar.</p>`);
        return;
      }
      poner($('.c-form-hoja'), html`<p class="c-nota" role="status">Te hemos mandado un correo a <b>${email}</b>. Ábrelo en este móvil y pulsa el enlace: volverás a la app ya dentro. Después abre este proyecto y pulsa otra vez «Publicar en la comunidad». Tu proyecto se queda guardado en este móvil mientras tanto.</p>`);
    } catch (e) { toast(e.message); }
  },
  'com-publicar': async form => {
    const f = form.elements;
    const titulo = String(f.titulo.value).trim().slice(0, 80), autor = String(f.autor.value).trim().slice(0, 40);
    if (titulo.length < 3) { toast('Ponle un título de al menos 3 letras'); return; }
    if (!autor) { toast('Pon el nombre con el que quieres aparecer'); return; }
    try { localStorage.setItem('despiece:autor', autor); } catch { /* sin almacén */ }
    const { publicar, subirFoto, guardarPerfil, ponerFotoProyecto } = await import('../comunidad.js?v=97');
    const { hashActual } = await import('../enlace.js?v=97');
    try {
      toast('Publicando…');
      guardarPerfil({ nombre: autor }).catch(() => {});
      const p = await publicar({ titulo, descripcion: String(f.descripcion.value).trim().slice(0, 1000), autor_nombre: autor,
        enlace: hashActual(st), plantilla: st.plantilla, coste: Math.round(plan().total * 100) / 100 });
      if (p && f.foto.files[0]) { try { await ponerFotoProyecto(p.id, await subirFoto(f.foto.files[0])); } catch (e) { toast(`Publicado, pero sin foto: ${e.message}`); } }
      cerrarHoja(() => { toast('Publicado en la comunidad'); ir(p ? `#/comunidad/${p.id}` : '#/comunidad'); });
    } catch (e) { toast(e.message); }
  },
  'abrir-tema': () => abrirHoja({ titulo: 'Apariencia', cuerpo: cuerpoTema() }),
  'abrir-tema-menu': () => cerrarHoja(() => abrirHoja({ titulo: 'Apariencia', cuerpo: cuerpoTema() })),
  tema: el => {
    cambiar(s => ponerTema(s, el.dataset.id), { zonas: [] });
    aplicarTema(st.ui.tema);
    poner($('#hoja-cuerpo'), cuerpoTema());
    $(`#hoja-cuerpo [data-foco="tema-${st.ui.tema}"]`)?.focus();
  },
  'cerrar-hoja': () => cerrarHoja(),
  'abrir-gustos': () => abrirGustos(),
  'gustos-guardar': form => {
    const f = new FormData(form);
    guardarGustos({ nivel: Number(f.get('nivel')) || 0, intereses: f.getAll('interes') });
    const marcadas = new Set(f.getAll('herr').map(Number));
    cambiar(s => HERRAMIENTAS_GUSTOS.forEach((h, i) => ponerHerramienta(s, h, marcadas.has(i))), { notificar: false });
    cerrarHoja(async () => {
      toast('Hecho: «Para ti» ya va según tus gustos');
      const c = await import('./vistas/comunidad.js?v=97');
      c.gustosCambiados();
    });
  },
  'ver-legal': () => cerrarHoja(() => ir('#/legal')),
  guardar: () => cerrarHoja(guardar),
  compartir: () => cerrarHoja(compartir),
  // El módulo de impresión solo se descarga cuando se pide
  pdf: () => cerrarHoja(async () => (await import('./imprimir.js?v=97')).imprimirProyecto()),
  etiquetas: () => cerrarHoja(async () => (await import('./imprimir.js?v=97')).imprimirEtiquetas()),
  'duplicar-actual': () => cerrarHoja(() => {
    const id = cambiar(s => guardarProyecto(s, plan().total, { nuevo: true, nombre: `${paramsDe(s).nombre} (copia)` }), { proyecto: true, notificar: false });
    toast('Proyecto duplicado: ahora trabajas en la copia');
    ir(rutaProyecto(id, etapaActual()), { reemplazar: true });
  }),
  nuevo: () => cerrarHoja(() => ir('#/catalogo')),
  'ver-proyectos': () => cerrarHoja(() => ir('#/proyectos')),
  terminar,
};
