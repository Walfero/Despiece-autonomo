// Papelera de proyectos: lo borrado en «Mis proyectos» se guarda 30 días en este aparato para poder recuperarlo.
import { limpiarGuardado } from './estado.js?v=72';

const CLAVE = 'despiece:papelera', DIAS = 30, MAX = 10;
const DIA = 24 * 3600 * 1000;

/** Lista válida y sin caducar (más reciente primero). Nunca lanza. */
export function leerPapelera(ahora = Date.now(), almacen = globalThis.localStorage) {
  let l;
  try { l = JSON.parse(almacen?.getItem(CLAVE) || '[]'); } catch { l = []; }
  if (!Array.isArray(l)) return [];
  const vistos = new Set();
  return l.map(r => {
    const g = limpiarGuardado(r?.g), t = Number(r?.t);
    if (!g || !Number.isFinite(t) || t < ahora - DIAS * DIA || vistos.has(g.id)) return null;
    vistos.add(g.id);
    return { g, t, i: Math.max(0, Math.round(Number(r.i) || 0)), progreso: r.progreso && typeof r.progreso === 'object' ? r.progreso : null };
  }).filter(Boolean).slice(0, MAX);
}

function escribir(l, almacen) { try { almacen?.setItem(CLAVE, JSON.stringify(l)); } catch { /* sin almacén: solo queda el «Deshacer» */ } }

/** Guarda lo que devolvió borrar() de acciones.js. */
export function echarAPapelera(rec, ahora = Date.now(), almacen = globalThis.localStorage) {
  if (!rec?.g?.id) return;
  const l = leerPapelera(ahora, almacen).filter(r => r.g.id !== rec.g.id);
  escribir([{ g: rec.g, i: rec.i, progreso: rec.progreso, t: ahora }, ...l].slice(0, MAX), almacen);
}

/** Saca un proyecto de la papelera (al recuperarlo o al deshacer) y lo devuelve. */
export function sacarDePapelera(id, ahora = Date.now(), almacen = globalThis.localStorage) {
  const l = leerPapelera(ahora, almacen), rec = l.find(r => r.g.id === id) || null;
  if (rec) escribir(l.filter(r => r !== rec), almacen);
  return rec;
}

export function vaciarPapelera(almacen = globalThis.localStorage) { try { almacen?.removeItem(CLAVE); } catch { /* nada */ } }

/** «hoy», «ayer», «hace 3 días»; y cuántos días le quedan. */
export function haceCuanto(t, ahora = Date.now()) {
  const d = Math.floor((ahora - t) / DIA);
  return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`;
}
