// Estado de la app (puro, sin DOM): cargar, sanear, migrar y serializar lo guardado en localStorage 'despiece:v1'.
// Lo guardado por la v12 se lee tal cual; los campos nuevos (ui, progreso) las versiones viejas los ignoran.
import { PLANTILLAS, MATERIALES } from './model.js?v=92';
import { ACABADOS } from './extras.js?v=92';
import { GRUPOS, porId } from './catalogo.js?v=92';
import { TIENDAS } from './precios.js?v=92';
import { idValido, ETAPAS, HITOS } from './rutas.js?v=92';
import { limpiarDis } from './diseno.js?v=92';

export const CLAVE = 'despiece:v1';
export const VERSION = 13;

export const tiene = (o, k) => o !== null && typeof o === 'object' && typeof k === 'string' && Object.hasOwn(o, k);
export const acota = (v, min, max, def) => { v = Number(v); return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def; };
export const copia = o => JSON.parse(JSON.stringify(o));
export const LIM_PIEZA = { largo: 10000, ancho: 10000, cantidad: 500 };
const esObjeto = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const PROHIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);
const claveOk = k => typeof k === 'string' && /^[A-Za-z0-9_.#:-]{1,60}$/.test(k) && !PROHIBIDAS.has(k);

/** Deja un proyecto dentro de los límites del formulario (venga de un enlace o de este móvil). */
export function limpiar(pl, p) {
  for (const d of pl.params) {
    if (d.tipo === 'bool') p[d.k] = !!p[d.k];
    else if (d.tipo === 'select') { if (!d.opciones.some(o => o[0] === p[d.k])) p[d.k] = pl.defecto[d.k]; }
    else {
      const f = d.unidad === 'cm' ? 10 : 1;
      p[d.k] = Math.round(acota(p[d.k], d.min * f, d.max * f, pl.defecto[d.k]));
    }
  }
  if (Array.isArray(pl.defecto.lista) && !Array.isArray(p.lista)) p.lista = copia(pl.defecto.lista);
  if (Array.isArray(p.lista)) p.lista = p.lista.slice(0, 200).map(limpiarFila);
  if ('dis' in pl.defecto) p.dis = Array.isArray(p.dis) && p.dis.length ? limpiarDis(p.dis) : copia(pl.defecto.dis);
  p.nombre = String(p.nombre || pl.defecto.nombre).slice(0, 60);
  return p;
}
export function limpiarFila(x) {
  return { nombre: String(x?.nombre || '').slice(0, 60), material: tiene(MATERIALES, x?.material) ? x.material : 'ply18',
    largo: Math.round(acota(x?.largo, 0, LIM_PIEZA.largo, 0)), ancho: Math.round(acota(x?.ancho, 0, LIM_PIEZA.ancho, 0)),
    cantidad: Math.round(acota(x?.cantidad, 1, LIM_PIEZA.cantidad, 1)) };
}
export const limpiarRetal = r => ({ ...limpiarFila(r), cantidad: Math.round(acota(r?.cantidad, 1, 100, 1)), ...(idValido(r?.de) ? { de: r.de } : {}) });

/** Proyecto limpio de una plantilla a partir de datos guardados: solo las claves conocidas. */
export function proyectoDe(id, crudo) {
  const pl = PLANTILLAS[id];
  const mezcla = { ...copia(pl.defecto), ...(esObjeto(crudo) ? copia(crudo) : {}) };
  const p = {};
  for (const k of Object.keys(pl.defecto)) p[k] = mezcla[k];
  if (typeof mezcla.catalogo === 'string' && porId(mezcla.catalogo)) p.catalogo = mezcla.catalogo;
  if (esObjeto(crudo) && crudo.alto && !crudo.tablero && 'tablero' in pl.defecto) p.tablero = 'ply18'; // proyectos de antes de elegir material
  return limpiar(pl, p);
}

export function limpiarPrecios(pr) {
  const out = {};
  if (!esObjeto(pr)) return out;
  let n = 0;
  for (const [k, v] of Object.entries(pr)) {
    if (n >= 500) break;
    if (!/^[a-z0-9]+\.[a-z0-9_]+$/.test(k) || PROHIBIDAS.has(k)) continue;
    const num = typeof v === 'number' ? v : NaN;
    if (Number.isFinite(num) && num >= 0 && num <= 100000) { out[k] = num; n++; }
  }
  return out;
}

export function limpiarGuardado(g) {
  if (!esObjeto(g) || !idValido(g.id) || !tiene(PLANTILLAS, g.plantilla)) return null;
  const out = { id: g.id, plantilla: g.plantilla, params: proyectoDe(g.plantilla, g.params),
    fecha: Number.isFinite(Number(g.fecha)) ? Number(g.fecha) : 0,
    total: g.total != null && Number.isFinite(Number(g.total)) ? Number(g.total) : null };
  if (Number.isFinite(Number(g.modificado)) && g.modificado != null) out.modificado = Number(g.modificado);
  if (typeof g.nota === 'string') out.nota = g.nota.slice(0, 500);
  return out;
}

const mapaBool = (o, max = 300) => {
  const out = {};
  if (!esObjeto(o)) return out;
  let n = 0;
  for (const [k, v] of Object.entries(o)) { if (n >= max) break; if (claveOk(k) && v === true) { out[k] = true; n++; } }
  return out;
};
export function limpiarComprado(c) {
  const out = {};
  if (!esObjeto(c)) return out;
  for (const t of TIENDAS) if (esObjeto(c[t.id])) out[t.id] = mapaBool(c[t.id], 100);
  return out;
}

export function progresoVacio() {
  return { etapa: 'elegir', hitos: {}, taller: { paso: 0, pasos: {}, piezas: {} }, tienda: { compra: {}, cortes: { firma: '', hechos: {} } } };
}
export function limpiarProgresoUno(p) {
  const out = progresoVacio();
  if (!esObjeto(p)) return out;
  if (ETAPAS.includes(p.etapa)) out.etapa = p.etapa;
  for (const h of HITOS) if (esObjeto(p.hitos) && p.hitos[h.id] === true) out.hitos[h.id] = true;
  const t = esObjeto(p.taller) ? p.taller : {};
  out.taller.paso = Math.round(acota(t.paso, 0, 500, 0));
  out.taller.pasos = mapaBool(t.pasos, 500);
  if (esObjeto(t.piezas)) {
    let n = 0;
    for (const [k, v] of Object.entries(t.piezas)) { if (n >= 200) break; if (/^[A-Z]{1,2}$/.test(k)) { out.taller.piezas[k] = Math.round(acota(v, 0, 500, 0)); n++; } }
  }
  if (t.fin === true) out.taller.fin = true;
  if (typeof t.nota === 'string') out.taller.nota = t.nota.slice(0, 500);
  const ti = esObjeto(p.tienda) ? p.tienda : {};
  out.tienda.compra = limpiarComprado(ti.compra);
  if (esObjeto(ti.cortes)) {
    out.tienda.cortes.firma = typeof ti.cortes.firma === 'string' ? ti.cortes.firma.slice(0, 80) : '';
    out.tienda.cortes.hechos = mapaBool(ti.cortes.hechos, 1000);
  }
  return out;
}
export function limpiarProgreso(pr, idsValidos) {
  const out = {};
  if (!esObjeto(pr)) return out;
  let n = 0;
  for (const [id, v] of Object.entries(pr)) {
    if (n >= 50) break;
    if (!idValido(id) || PROHIBIDAS.has(id)) continue;
    if (id !== 'ses' && !idsValidos.has(id)) continue;
    out[id] = limpiarProgresoUno(v); n++;
  }
  return out;
}

export const TEMAS = ['auto', 'claro', 'oscuro'];
export function limpiarUi(u) {
  u = esObjeto(u) ? u : {};
  const f = esObjeto(u.filtros) ? u.filtros : {};
  const grupos = ['todo', ...GRUPOS.map(g => g[0])];
  return {
    tema: TEMAS.includes(u.tema) ? u.tema : 'auto',
    ultimaRuta: typeof u.ultimaRuta === 'string' && /^#\/[A-Za-z0-9_\-/]{0,120}$/.test(u.ultimaRuta) ? u.ultimaRuta : '',
    letraTaller: Math.round(acota(u.letraTaller, 0, 2, 1)),
    filtros: { grupo: grupos.includes(f.grupo) ? f.grupo : 'todo', dificultad: Math.round(acota(f.dificultad, 0, 3, 0)),
      sinExtra: f.sinExtra === true, barato: f.barato === true, q: typeof f.q === 'string' ? f.q.slice(0, 40) : '' },
    herramientas: mapaBool(u.herramientas, 60),
  };
}

export function estadoVacio() { return migrar({}); }

/** Convierte lo leído (texto JSON u objeto) en un estado válido. Pura e idempotente. */
export function migrar(crudo) {
  let s = crudo;
  if (typeof s === 'string') { try { s = JSON.parse(s); } catch { s = null; } }
  if (!esObjeto(s)) s = {};
  const proyectos = {};
  for (const id of Object.keys(PLANTILLAS)) {
    const g = esObjeto(s.proyectos) && tiene(s.proyectos, id) ? s.proyectos[id] : null;
    proyectos[id] = proyectoDe(id, esObjeto(g) ? g : (id === 'banco' && esObjeto(s.params) ? s.params : {}));
  }
  const guardados = [];
  if (Array.isArray(s.guardados)) {
    const vistos = new Set();
    for (const g of s.guardados.slice(0, 200)) {
      const l = limpiarGuardado(g);
      if (l && !vistos.has(l.id)) { vistos.add(l.id); guardados.push(l); }
    }
  }
  const abierto = idValido(s.abierto) && guardados.some(g => g.id === s.abierto) ? s.abierto : null;
  const st = {
    plantilla: tiene(PLANTILLAS, s.plantilla) ? s.plantilla : 'banco',
    proyectos,
    tienda: TIENDAS.some(t => t.id === s.tienda) ? s.tienda : null,
    precios: limpiarPrecios(s.precios),
    comprado: limpiarComprado(s.comprado),
    kerf: Math.round(acota(s.kerf, 0, 10, 4)),
    retales: Array.isArray(s.retales) ? s.retales.slice(0, 50).map(limpiarRetal) : [],
    acabado: ACABADOS.some(a => a[0] === s.acabado) ? s.acabado : 'no',
    guardados,
    abierto,
    version: VERSION,
    ui: limpiarUi(s.ui),
    progreso: {},
  };
  st.progreso = limpiarProgreso(s.progreso, new Set(guardados.map(g => g.id)));
  // Lo marcado como comprado en la v12 pasa al proyecto activo si aún no tiene lista propia
  const activo = abierto || 'ses';
  if (Object.keys(st.comprado).length && !Object.keys(st.progreso[activo]?.tienda?.compra || {}).length) {
    st.progreso[activo] = st.progreso[activo] || progresoVacio();
    st.progreso[activo].tienda.compra = copia(st.comprado);
  }
  return st;
}

/** Lo que se escribe en localStorage: lo que ya había (campos desconocidos) más lo nuestro. */
export function serializar(st, crudo) {
  const base = esObjeto(crudo) ? crudo : {};
  const { plantilla, proyectos, tienda, precios, comprado, kerf, guardados, abierto, retales, acabado, ui, progreso } = st;
  return { ...base, plantilla, proyectos, tienda, precios, comprado, kerf, guardados, abierto, retales, acabado, version: VERSION, ui, progreso };
}
