// Enlaces compartibles (puro, sin DOM). Formato v12, que no cambia:
//   #t=plantilla&c=catalogo&n=nombre&param=valor  (+ d=JSON en "a medida")  y los viejos #l=... (solo banco).
import { PLANTILLAS } from './model.js?v=90';
import { porId } from './catalogo.js?v=90';
import { tiene, limpiar, copia } from './estado.js?v=90';
import { esEnlaceV12 } from './rutas.js?v=90';
import { compactar, expandir } from './diseno.js?v=90';

export { esEnlaceV12 };

/**
 * Aplica un enlace (con o sin '#', o solo el texto tras el '?' de una ruta) sobre el estado.
 * Un enlace compartido manda sobre lo guardado. Devuelve true si cambió algo.
 */
/** Un enlace parcial parte siempre de los valores por defecto de la plantilla (igual que una carga limpia), no del proyecto abierto. */
function reiniciar(st, t) {
  const p = st.proyectos[t];
  for (const k of Object.keys(p)) delete p[k];
  Object.assign(p, copia(PLANTILLAS[t].defecto));
  return p;
}

export function leerEnlace(st, texto) {
  const h = new URLSearchParams(String(texto || '').replace(/^#/, ''));
  if (h.has('l') && !h.has('t')) { // enlaces de la v1 (solo banco)
    st.plantilla = 'banco';
    const p = reiniciar(st, 'banco');
    for (const [k, q] of [['largo', 'l'], ['fondo', 'f'], ['alto', 'a'], ['vuelo', 'v'], ['alturaRueda', 'r']])
      if (h.has(q) && Number.isFinite(Number(h.get(q)))) p[k] = Number(h.get(q));
    for (const [k, q] of [['ruedas', 'ru'], ['balda', 'b'], ['centrales', 'c']]) if (h.has(q)) p[k] = h.get(q) === '1';
    limpiar(PLANTILLAS.banco, p);
    st.tienda = null; // el total del enlace es el de la tienda más barata, como lo ve quien lo envía
    return true;
  }
  const t = h.get('t');
  if (!tiene(PLANTILLAS, t)) return false;
  st.plantilla = t;
  const pl = PLANTILLAS[t], p = reiniciar(st, t);
  if (h.has('c') && porId(h.get('c'))) p.catalogo = h.get('c');
  p.nombre = (h.get('n') || pl.defecto.nombre).slice(0, 60);
  for (const d of pl.params) {
    if (!h.has(d.k)) continue;
    if (d.tipo === 'bool') p[d.k] = h.get(d.k) === '1';
    else if (d.tipo === 'select') { if (d.opciones.some(o => o[0] === h.get(d.k))) p[d.k] = h.get(d.k); }
    else { const v = Number(h.get(d.k)); if (Number.isFinite(v)) p[d.k] = v; }
  }
  if (t === 'medida' && h.has('d')) {
    try {
      const lista = JSON.parse(h.get('d'));
      if (Array.isArray(lista)) p.lista = lista.slice(0, 60).filter(Array.isArray).map(x => ({ nombre: x[0], material: x[1], largo: x[2], ancho: x[3], cantidad: x[4] }));
    } catch { /* enlace roto */ }
  }
  if (t === 'diseno' && h.has('d')) {
    try { const dis = expandir(JSON.parse(h.get('d'))); if (dis.length) p.dis = dis; } catch { /* enlace roto */ }
  }
  limpiar(pl, p);
  st.tienda = null; // la tienda elegida antes en este móvil no cuenta: se vuelve a la más barata
  // Lasur para lo de exterior, como al elegir la idea (mismo total que ve quien lo comparte)
  if (porId(p.catalogo)?.grupo === 'exterior') st.acabado = 'lasur';
  else if (st.acabado === 'lasur') st.acabado = 'no';
  return true;
}

/** Texto del enlace (sin '#') del proyecto en edición. Idéntico al de la v12. */
export function hashActual(st) {
  const pl = PLANTILLAS[st.plantilla], p = st.proyectos[st.plantilla];
  const h = new URLSearchParams({ t: st.plantilla });
  if (p.catalogo) h.set('c', p.catalogo);
  if (p.nombre && p.nombre !== pl.defecto.nombre) h.set('n', p.nombre);
  for (const d of pl.params) h.set(d.k, d.tipo === 'bool' ? (p[d.k] ? 1 : 0) : p[d.k]);
  if (st.plantilla === 'medida') h.set('d', JSON.stringify(p.lista.map(x => [x.nombre, x.material, x.largo, x.ancho, x.cantidad])));
  if (st.plantilla === 'diseno') h.set('d', JSON.stringify(compactar(p.dis)));
  return h.toString();
}

/** Lo que emite "Compartir": siempre formato v12 (`#t=...`), legible por cualquier versión del sitio. */
export const enlaceCompartir = (st, base) => `${base}#${hashActual(st)}`;
