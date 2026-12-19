// Router por hash: resuelve la ruta (incluidos los enlaces de la v12), pinta la pantalla y reparte los eventos.
import { medir, eventoDeRuta } from '../medir.js?v=89';
import { parseRuta } from '../rutas.js?v=89';
import { leerEnlace, hashActual } from '../enlace.js?v=89';
import { abrirGuardado, idActual, marcarHito, progresoDe, ponerEtapa, apartarSinGuardar, soltarRetalesSes } from '../acciones.js?v=89';
import { echarAPapelera } from '../papelera.js?v=89';
import { progresoVacio } from '../estado.js?v=89';
import { st, cambiar, suscribir, mem, rutaCanonica } from './store.js?v=89';
import { poner, ponerSiCambia, ponerRetocando, trasElToque, $, $$, anunciar, enfocarTitulo, toast, claveFoco, enfocarClave } from './dom.js?v=89';
import { EVENTO_RUTA, fijarRutaActual, iniciarNav, cerrarHojaYa } from './nav.js?v=89';
import inicio from './vistas/inicio.js?v=89';

let vista = null, ruta = null, primera = true, cargandoVista = null;
let elApp, elCab, elPie;
const ctx = () => ({ ruta });

const inicioConAviso = aviso => ({ ruta: { vista: 'inicio' }, canonico: '#/', aviso });

export const AVISO_APARTADO = rec => `«${rec.g.params.nombre}» no estaba guardado: lo tienes en Mis proyectos, en «Borrados hace poco».`;

/** Aplica sobre el estado lo que pide la ruta (abrir un guardado, importar un enlace) y devuelve la ruta final. */
function resolver(hash) {
  let r = parseRuta(hash);
  if (r.vista === 'inicio') return { ruta: r, canonico: r.aviso ? '#/' : null, aviso: r.aviso };
  // La lista de la comunidad es la portada (Explorar)
  if (r.vista === 'comunidad' && !r.id) return { ruta: { vista: 'inicio', entrado: /entrado=1/.test(hash) }, canonico: '#/' };
  if (r.vista === 'catalogo' || r.vista === 'proyectos' || r.vista === 'comunidad' || r.vista === 'perfil' || r.vista === 'subir' || r.vista === 'disenar' || r.vista === 'legal') return { ruta: r };

  let aviso;
  const importar = query => {
    let ok = false;
    const rec = apartarSinGuardar(st);
    cambiar(s => {
      ok = leerEnlace(s, query);
      if (ok) { s.abierto = null; s.progreso.ses = progresoVacio(); soltarRetalesSes(s); marcarHito(s, 'elegir', 'ses'); }
    }, { notificar: false });
    if (ok && rec) { echarAPapelera(rec); aviso = AVISO_APARTADO(rec); }
    return ok;
  };
  if (r.vista === 'v12') {
    if (!importar(r.query)) return inicioConAviso('Ese enlace no es válido. Te hemos llevado al inicio.');
    r = { vista: 'proyecto', id: 'ses', etapa: 'elegir', query: '' };
  } else if (r.id === 'ses') {
    if (r.vista === 'proyecto' && r.query && r.query !== hashActual(st)) {
      if (!importar(r.query)) return inicioConAviso('Ese enlace no es válido. Te hemos llevado al inicio.');
    } else if (st.abierto) r = { ...r, id: st.abierto };
  } else if (r.id !== st.abierto || st.guardados.some(g => g.id === r.id && g.plantilla !== st.plantilla)) {
    // También se reabre si el guardado es de otra plantilla que la que hay en edición (datos de la v12 con "abierto" desfasado)
    let ok = false;
    cambiar(s => { ok = abrirGuardado(s, r.id); }, { notificar: false });
    if (!ok) return inicioConAviso('No encontramos ese proyecto. Puede que lo hayas borrado.');
  }
  const id = idActual(st);
  r = { ...r, id };
  if (r.vista === 'proyecto') {
    cambiar(s => { progresoDe(s, id); marcarHito(s, 'elegir', id); ponerEtapa(s, r.etapa, id); }, { notificar: false });
    return { ruta: r, canonico: rutaCanonica(id, r.etapa), aviso };
  }
  return { ruta: r, aviso };
}

/** Hojas de estilo que solo necesitan algunas pantallas: se piden al entrar en ellas. */
const cargados = new Map();
function cargarCss(href) {
  if (!cargados.has(href)) {
    cargados.set(href, new Promise(res => {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = href;
      l.onload = l.onerror = () => res();
      document.head.appendChild(l);
    }));
  }
  return cargados.get(href);
}

/** Cada pantalla (salvo Inicio) se descarga la primera vez que se entra: así la primera carga es mínima. */
async function vistaPara(r) {
  switch (r.vista) {
    case 'catalogo': return (await import('./vistas/catalogo.js?v=89')).default;
    case 'proyectos': return (await import('./vistas/proyectos.js?v=89')).default;
    case 'subir': return (await import('./vistas/subir.js?v=89')).default;
    case 'disenar': return (await import('./vistas/disenar.js?v=89')).default;
    case 'legal': return (await import('./vistas/legal.js?v=89')).default;
    case 'proyecto': return (await import('./vistas/proyecto.js?v=89')).vistaEtapa(r.etapa);
    case 'tienda': { const [m] = await Promise.all([import('./vistas/tienda.js?v=89'), cargarCss('css/modos.css?v=89')]); return m.tienda; }
    case 'taller': { const [m] = await Promise.all([import('./vistas/taller.js?v=89'), cargarCss('css/modos.css?v=89')]); return m.taller; }
    default: return (await import('./vistas/comunidad.js?v=89')).default; // inicio, comunidad y perfil
  }
}

/** Con la primera pantalla ya pintada y el navegador en reposo, se piden las pantallas a las que es más probable ir (sin red de datos limitada). */
const V = './vistas/', EL = [V + 'proyecto', './globales', V + 'elegir', V + 'comun-proyecto', '../tienda', V + 'piezas'];
const PREVIA = {
  inicio: [...EL, V + 'catalogo', V + 'subir', V + 'proyectos'], catalogo: EL, proyectos: EL, comunidad: EL,
  proyecto: [V + 'piezas', V + 'compra', V + 'cortes', V + 'montar', V + 'comun-proyecto', '../tienda', './imprimir', '../taller'],
};
function precargar(vista) {
  const lista = PREVIA[vista]; if (!lista || navigator.connection?.saveData) return;
  (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => {
    for (const n of lista) {
      const l = document.createElement('link');
      l.rel = 'modulepreload'; l.href = new URL(`${n}.js?v=89`, import.meta.url).href;
      document.head.appendChild(l);
    }
  }, { timeout: 2500 });
}

function medirPie() {
  // Con el pie estático (pantallas bajas) no hay que reservar sitio: va a continuación del contenido
  // Ni con las pestañas arriba (ordenador)
  const h = elPie.hidden || getComputedStyle(elPie).position === 'static' || elPie.getBoundingClientRect().top < innerHeight / 2 ? 0 : elPie.offsetHeight;
  document.documentElement.style.setProperty('--pie', `${h}px`);
}

function pintarMarco() {
  poner(elCab, vista.cabecera ? vista.cabecera(ctx()) : '');
  elCab.hidden = !vista.cabecera;
  const pie = vista.pie ? vista.pie(ctx()) : '';
  const hayPie = String(pie) !== '';
  poner(elPie, pie);
  elPie.hidden = !hayPie;
  elPie.className = `c-pie-accion${vista.clasePie ? ' ' + vista.clasePie : ''}`;
  document.body.classList.toggle('con-pie', hayPie);
  medirPie();
}

/** ¿Es la misma pantalla que ya se ve (solo cambia el proyecto abierto o el paso del taller)? Entonces no se mueve el foco ni se vuelve arriba. */
const mismaPantalla = (a, b) => !!a && !!b && a.vista === b.vista && (a.vista === 'taller' || (a.etapa === b.etapa && a.pestana === b.pestana));

let pedido = 0;
async function mostrar(r, aviso) {
  const mio = ++pedido;
  let nueva;
  elApp.setAttribute('aria-busy', 'true');
  clearTimeout(cargandoVista);
  if (!primera) cargandoVista = setTimeout(() => anunciar('Cargando…'), 500);
  try { nueva = await vistaPara(r); } catch (e) {
    console.error(e);
    nueva = inicio; r = { vista: 'inicio' }; aviso = 'No hemos podido cargar esa pantalla. Comprueba la conexión e inténtalo de nuevo.';
    if (location.hash !== '#/') history.replaceState(history.state, '', '#/');
  }
  if (mio !== pedido) return; // mientras cargaba se pidió otra pantalla
  clearTimeout(cargandoVista);
  elApp.removeAttribute('aria-busy');
  const igual = mismaPantalla(ruta, r), clave = igual ? claveFoco(document.activeElement) : '', y = window.scrollY;
  vista?.desmontar?.();
  vista = nueva; ruta = r; fijarRutaActual(r);
  mem.resaltar = null; mem.renombrando = null;
  document.body.classList.toggle('modo-uso', r.vista === 'tienda' || r.vista === 'taller');
  // La marca de la ruta inicial (js/tema.js) solo sirve antes de pintar: si se queda, la cabecera alta de un proyecto sigue en otras pantallas
  document.documentElement.removeAttribute('data-ruta');
  pintarMarco();
  poner(elApp, vista.pintar(ctx()));
  const titulo = vista.titulo(ctx());
  document.title = `${titulo} · Despiece`;
  if (igual && r.vista !== 'taller') window.scrollTo(0, y); else window.scrollTo(0, 0);
  // Pantalla nueva: el foco va al título (que el lector lee solo). Misma pantalla: el foco se queda donde estaba.
  if (!primera) {
    if (igual) { if (!enfocarClave(document, clave)) enfocarTitulo(); if (r.vista === 'taller') anunciar(titulo, { primero: true }); }
    else enfocarTitulo();
  }
  vista.montar?.(elApp, ctx());
  medir(eventoDeRuta(r));
  if (r.vista === 'taller' && titulo === 'Mueble terminado') medir('terminado');
  if (r.vista === 'proyecto') cambiar(s => { s.ui.ultimaRuta = `#/p/${idActual(s)}/${r.etapa}`; }, { notificar: false });
  if (aviso) toast(aviso, { ms: 5000 });
  if (primera) precargar(r.vista);
  primera = false;
}

function navegar() {
  cerrarHojaYa(); // una hoja abierta no puede quedarse colgada de una pantalla que ya no está
  const r = resolver(location.hash);
  if (r.canonico && r.canonico !== location.hash) history.replaceState(history.state, '', r.canonico);
  mostrar(r.ruta, r.aviso);
}

// ---------- Repintado ----------
function repintar() {
  const y = window.scrollY, clave = claveFoco(document.activeElement);
  pintarMarco();
  poner(elApp, vista.pintar(ctx()));
  window.scrollTo(0, y);
  enfocarClave(document, clave);
  vista.montar?.(elApp, ctx());
}
function refrescar(zonas) {
  if (!vista) return;
  if (zonas === 'todo') { repintar(); return; }
  const lista = new Set(zonas);
  for (const nombre of lista) {
    const f = vista.zonas?.[nombre];
    if (!f) continue;
    for (const el of $$(`[data-zona="${nombre}"]`, elApp)) {
      const act = document.activeElement;
      const clave = el.contains(act) ? claveFoco(act) : '';
      const pintar = el.hasAttribute('data-retocar') ? ponerRetocando : ponerSiCambia;
      if (pintar(el, f(ctx())) && clave) enfocarClave(el, clave);
    }
  }
  if (lista.has('cabecera') && vista.cabecera) {
    const act = document.activeElement, clave = elCab.contains(act) ? claveFoco(act) : '';
    poner(elCab, vista.cabecera(ctx())); enfocarClave(elCab, clave);
  }
  if (lista.has('pie') && vista.pie) {
    const act = document.activeElement, clave = elPie.contains(act) ? claveFoco(act) : '';
    if (ponerSiCambia(elPie, vista.pie(ctx())) && clave) enfocarClave(elPie, clave);
  }
  if (vista.pieTotal) { for (const el of $$('[data-zona="pie-total"]', elPie)) ponerSiCambia(el, vista.pieTotal(ctx())); medirPie(); }
  vista.montar?.(elApp, ctx());
}
function sincronizarUrl() {
  if (ruta?.vista !== 'proyecto') return;
  const h = rutaCanonica(idActual(st), ruta.etapa);
  if (location.hash !== h) { try { history.replaceState(history.state, '', h); } catch { /* el navegador limita los cambios de URL: no pasa nada */ } }
}

// ---------- Eventos: un solo oyente por tipo ----------
// Las acciones de todas las pantallas (menú, compartir, guardar…) se descargan en cuanto Inicio está pintado
let globales = null, cargandoGlobales = null;
const cargarGlobales = () => (cargandoGlobales ||= import('./globales.js?v=89').then(m => { globales = m.default; return globales; })
  .catch(e => { cargandoGlobales = null; throw e; })); // si falla la descarga, la próxima vez se vuelve a intentar
const buscar = nombre => vista?.acciones?.[nombre] || globales?.[nombre];
function despachar(atributo, ev) {
  const el = ev.target instanceof Element ? ev.target.closest(`[data-${atributo}]`) : null;
  if (!el) return;
  if (el.getAttribute('aria-disabled') === 'true') return;
  const f = buscar(el.dataset[atributo]);
  if (!f) {
    // Si el toque llega antes de que estén cargadas, se espera a que lleguen y se repite una vez
    // (solo si el botón sigue en la página y no se ha cambiado de pantalla mientras tanto)
    const r0 = ruta;
    if (!globales) cargarGlobales().then(() => { if (el.isConnected && ruta === r0 && buscar(el.dataset[atributo])) despachar(atributo, ev); }).catch(() => {});
    return;
  }
  const ejecutar = () => {
    try {
      const r = f(el, ev, ctx());
      if (r && typeof r.catch === 'function') r.catch(e => console.error(e));
    } catch (e) { console.error(e); }
  };
  if (atributo === 'cambio' && ev.type === 'change') trasElToque(ejecutar); else ejecutar();
}

/** Mantener pulsado un botón − / + repite el paso, cada vez más rápido. El botón se busca de nuevo en cada
 *  repetición porque la zona se repinta; al soltar se anula el clic final para no sumar uno de más. */
function iniciarMantener() {
  let t = null, repetido = false;
  const parar = () => { clearTimeout(t); t = null; };
  document.addEventListener('pointerdown', ev => {
    const b = ev.target instanceof Element ? ev.target.closest('.c-stepper__boton') : null;
    if (!b || (ev.button ?? 0) !== 0) return;
    const sel = `.c-stepper__boton[data-accion="${b.dataset.accion}"][data-k="${b.dataset.k}"][data-dir="${b.dataset.dir}"]`;
    parar(); repetido = false;
    const espera = 100; let n = 0;
    const tic = () => {
      const el = document.querySelector(sel);
      if (!el || el.disabled) { parar(); return; }
      repetido = true; el.click(); n++;
      t = setTimeout(tic, n > 8 ? 40 : espera);
    };
    t = setTimeout(tic, 450);
  });
  for (const tipo of ['pointerup', 'pointercancel', 'blur']) (tipo === 'blur' ? window : document).addEventListener(tipo, parar);
  document.addEventListener('pointermove', ev => { if (t && ev.pointerType !== 'mouse' && !document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.c-stepper__boton')) parar(); });
  // El clic que llega al soltar tras repetir no cuenta (fase de captura: antes que el oyente general)
  document.addEventListener('click', ev => {
    if (repetido && ev.isTrusted && ev.target instanceof Element && ev.target.closest('.c-stepper__boton')) { ev.stopImmediatePropagation(); ev.preventDefault(); }
    if (ev.isTrusted) repetido = false;
  }, true);
  document.addEventListener('contextmenu', ev => { if (ev.target instanceof Element && ev.target.closest('.c-stepper__boton')) ev.preventDefault(); });
}

export function iniciar() {
  elApp = $('#app'); elCab = $('#cabecera'); elPie = $('#pie');
  history.scrollRestoration = 'manual';
  $('#saltar')?.addEventListener('click', () => elApp.focus());
  iniciarNav();
  window.addEventListener('hashchange', navegar);
  window.addEventListener(EVENTO_RUTA, navegar);
  document.addEventListener('click', ev => despachar('accion', ev));
  iniciarMantener();
  document.addEventListener('change', ev => despachar('cambio', ev));
  document.addEventListener('input', ev => despachar('entrada', ev));
  document.addEventListener('keydown', ev => despachar('tecla', ev));
  document.addEventListener('submit', ev => {
    const f = ev.target instanceof Element ? ev.target.closest('[data-envio]') : null;
    if (f) { ev.preventDefault(); despachar('envio', { target: f, type: 'submit' }); }
  });
  suscribir(zonas => { sincronizarUrl(); refrescar(zonas); });
  window.addEventListener('resize', medirPie);
  navegar();
  (window.requestIdleCallback || setTimeout)(() => cargarGlobales().catch(() => {}), { timeout: 800 });
}
