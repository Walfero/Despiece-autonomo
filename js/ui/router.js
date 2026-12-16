// Router por hash: resuelve la ruta (incluidos los enlaces de la v12), pinta la pantalla y reparte los eventos.
import { parseRuta } from '../rutas.js?v=13';
import { leerEnlace, hashActual } from '../enlace.js?v=13';
import { abrirGuardado, idActual, marcarHito, progresoDe, ponerEtapa } from '../acciones.js?v=13';
import { progresoVacio } from '../estado.js?v=13';
import { st, cambiar, suscribir, mem, rutaCanonica } from './store.js?v=13';
import { poner, ponerSiCambia, ponerRetocando, trasElToque, $, $$, anunciar, enfocarTitulo, toast, claveFoco, enfocarClave } from './dom.js?v=13';
import { EVENTO_RUTA, fijarRutaActual, iniciarNav } from './nav.js?v=13';
import inicio from './vistas/inicio.js?v=13';

let vista = null, ruta = null, primera = true;
let elApp, elCab, elPie;
const ctx = () => ({ ruta });

const inicioConAviso = aviso => ({ ruta: { vista: 'inicio' }, canonico: '#/', aviso });

/** Aplica sobre el estado lo que pide la ruta (abrir un guardado, importar un enlace) y devuelve la ruta final. */
function resolver(hash) {
  let r = parseRuta(hash);
  if (r.vista === 'inicio') return { ruta: r, canonico: r.aviso ? '#/' : null, aviso: r.aviso };
  if (r.vista === 'catalogo' || r.vista === 'proyectos') return { ruta: r };

  const importar = query => {
    let ok = false;
    cambiar(s => {
      ok = leerEnlace(s, query);
      if (ok) { s.abierto = null; s.progreso.ses = progresoVacio(); marcarHito(s, 'elegir', 'ses'); }
    }, { notificar: false });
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
    return { ruta: r, canonico: rutaCanonica(id, r.etapa) };
  }
  return { ruta: r };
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
    case 'catalogo': return (await import('./vistas/catalogo.js?v=13')).default;
    case 'proyectos': return (await import('./vistas/proyectos.js?v=13')).default;
    case 'proyecto': return (await import('./vistas/proyecto.js?v=13')).vistaEtapa(r.etapa);
    case 'tienda': { const [m] = await Promise.all([import('./vistas/tienda.js?v=13'), cargarCss('css/modos.css?v=13')]); return m.tienda; }
    case 'taller': { const [m] = await Promise.all([import('./vistas/taller.js?v=13'), cargarCss('css/modos.css?v=13')]); return m.taller; }
    default: return inicio;
  }
}

/** Con la primera pantalla ya pintada y el navegador en reposo, se piden las pantallas a las que es más probable ir (sin red de datos limitada). */
const V = './vistas/', EL = [V + 'proyecto', './globales', V + 'elegir', V + 'comun-proyecto', '../tienda', V + 'piezas'];
const PREVIA = {
  inicio: [...EL, V + 'catalogo'], catalogo: EL, proyectos: EL,
  proyecto: [V + 'piezas', V + 'compra', V + 'cortes', V + 'montar', V + 'comun-proyecto', '../tienda', './imprimir', '../taller'],
};
function precargar(vista) {
  const lista = PREVIA[vista]; if (!lista || navigator.connection?.saveData) return;
  (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => {
    for (const n of lista) {
      const l = document.createElement('link');
      l.rel = 'modulepreload'; l.href = new URL(`${n}.js?v=13`, import.meta.url).href;
      document.head.appendChild(l);
    }
  }, { timeout: 2500 });
}

function medirPie() {
  const h = elPie.hidden ? 0 : elPie.offsetHeight;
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

let pedido = 0;
async function mostrar(r, aviso) {
  const mio = ++pedido;
  let nueva;
  try { nueva = await vistaPara(r); } catch (e) {
    console.error(e);
    nueva = inicio; r = { vista: 'inicio' }; aviso = 'No hemos podido cargar esa pantalla. Comprueba la conexión e inténtalo de nuevo.';
    if (location.hash !== '#/') history.replaceState(history.state, '', '#/');
  }
  if (mio !== pedido) return; // mientras cargaba se pidió otra pantalla
  vista?.desmontar?.();
  vista = nueva; ruta = r; fijarRutaActual(r);
  mem.resaltar = null; mem.renombrando = null;
  document.body.classList.toggle('modo-uso', r.vista === 'tienda' || r.vista === 'taller');
  pintarMarco();
  poner(elApp, vista.pintar(ctx()));
  const titulo = vista.titulo(ctx());
  document.title = `${titulo} · Despiece`;
  window.scrollTo(0, 0);
  if (!primera) { enfocarTitulo(); anunciar(titulo); }
  vista.montar?.(elApp, ctx());
  if (r.vista === 'proyecto') cambiar(s => { s.ui.ultimaRuta = `#/p/${idActual(s)}/${r.etapa}`; }, { notificar: false });
  if (aviso) toast(aviso, { ms: 5000 });
  if (primera) precargar(r.vista);
  primera = false;
}

function navegar() {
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
  if (location.hash !== h) history.replaceState(history.state, '', h);
}

// ---------- Eventos: un solo oyente por tipo ----------
// Las acciones de todas las pantallas (menú, compartir, guardar…) se descargan en cuanto Inicio está pintado
let globales = null, cargandoGlobales = null;
const cargarGlobales = () => (cargandoGlobales ||= import('./globales.js?v=13').then(m => { globales = m.default; return globales; }));
const buscar = nombre => vista?.acciones?.[nombre] || globales?.[nombre];
function despachar(atributo, ev) {
  const el = ev.target instanceof Element ? ev.target.closest(`[data-${atributo}]`) : null;
  if (!el) return;
  const f = buscar(el.dataset[atributo]);
  if (!f) {
    // Si el toque llega antes de que estén cargadas, se espera a que lleguen y se repite una vez
    if (!globales) cargarGlobales().then(() => { if (buscar(el.dataset[atributo])) despachar(atributo, ev); }).catch(() => {});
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

export function iniciar() {
  elApp = $('#app'); elCab = $('#cabecera'); elPie = $('#pie');
  history.scrollRestoration = 'manual';
  $('#saltar')?.addEventListener('click', () => elApp.focus());
  iniciarNav();
  window.addEventListener('hashchange', navegar);
  window.addEventListener(EVENTO_RUTA, navegar);
  document.addEventListener('click', ev => despachar('accion', ev));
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
