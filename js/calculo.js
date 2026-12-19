// Cálculo del proyecto en edición, con memoria (puro, sin DOM).
import { PLANTILLAS, MATERIALES } from './model.js?v=97';
import { planTodas, planTienda, mejorMezcla } from './plan.js?v=97';
import { conAcabado } from './extras.js?v=97';
import { ficha } from './catalogo.js?v=97';
import { copia, proyectoDe } from './estado.js?v=97';
import { limpiarDis, medidasTotales, ejesPlano } from './diseno.js?v=97';
const esLineal = m => MATERIALES[m]?.tipo === 'lineal';

const MAX = 60;
const memo = new Map();
const memoMat = new Map();
const memoDesde = new Map();
const memoPrevia = new Map();
const guardar = (m, k, v) => { if (m.size >= MAX * 4) m.delete(m.keys().next().value); m.set(k, v); return v; };

export function limpiarCache() { memo.clear(); memoMat.clear(); memoDesde.clear(); memoPrevia.clear(); memoGuardado.clear(); memoAjuste.clear(); }

/** Retales que valen para un proyecto: no los que sobraron de él mismo (se guardaron al terminarlo). */
export const retalesPara = (st, id = st.abierto || 'ses') => st.retales.filter(r => r.de !== id);

export const paramsDe = st => st.proyectos[st.plantilla];
export const plantillaDe = st => PLANTILLAS[st.plantilla];

/** Diseño, planes por tienda y mezcla para el proyecto en edición. Mismo objeto mientras no cambien las entradas. */
export function calcular(st) {
  const clave = JSON.stringify([st.plantilla, paramsDe(st), st.acabado, st.kerf, st.precios, retalesPara(st)]);
  const hit = memo.get(clave);
  if (hit) return hit;
  const diseno = conAcabado(plantillaDe(st).fn(paramsDe(st)), st.acabado);
  const planes = planTodas(diseno, { kerf: st.kerf, precios: st.precios, retales: retalesPara(st) });
  const ordenadas = [...planes].sort((a, b) => a.total - b.total);
  const r = { diseno, planes, tiendaBarata: ordenadas[0].tienda.id, minTotal: ordenadas[0].total, mezcla: mejorMezcla(planes) };
  return guardar(memo, clave, r);
}

/** La tienda elegida por el usuario si es válida; si no, la más barata. */
export const tiendaId = (st, c) => (st.tienda && c.planes.some(p => p.tienda.id === st.tienda) ? st.tienda : c.tiendaBarata);
export const planActual = (st, c = calcular(st)) => c.planes.find(p => p.tienda.id === tiendaId(st, c));

/** Precio mínimo del mueble con cada material (solo plantillas con selector de material). */
export function precioPorMaterial(st) {
  const pl = plantillaDe(st), p = paramsDe(st);
  const d = pl.params.find(x => x.k === 'tablero' && x.tipo === 'select');
  if (!d) return null;
  return d.opciones.map(([valor, nombre, ayuda]) => {
    const clave = JSON.stringify([st.plantilla, { ...p, tablero: valor, nombre: 0 }, st.precios, st.kerf]);
    let desde = memoMat.get(clave);
    if (desde === undefined) {
      const dis = pl.fn({ ...p, tablero: valor });
      desde = guardar(memoMat, clave, Math.min(...planTodas(dis, { kerf: st.kerf, precios: st.precios }).map(x => x.total)));
    }
    return { valor, nombre, ayuda, desde };
  });
}

/**
 * Otro material de la misma plantilla que sale bastante más barato (≥ 10 € y ≥ 8 %), o null.
 * El MDF solo si se va a pintar; con lasur (exterior) tampoco melamina. Devuelve { valor, nombre, ayuda, ahorro, actual }.
 */
export function materialQueAhorra(st) {
  const opciones = precioPorMaterial(st);
  if (!opciones) return null;
  const act = opciones.find(o => o.valor === paramsDe(st).tablero);
  const validas = opciones.filter(o => o !== act && !(o.valor === 'mdf16' && st.acabado !== 'pintura') && !(o.valor === 'mel16' && st.acabado === 'lasur'));
  if (!act || !validas.length) return null;
  const mejor = validas.reduce((a, b) => (b.desde < a.desde ? b : a));
  const ahorro = act.desde - mejor.desde;
  return ahorro >= 10 && ahorro >= act.desde * 0.08 ? { valor: mejor.valor, nombre: mejor.nombre, ayuda: mejor.ayuda, ahorro, actual: act.nombre } : null;
}

const baseCatalogo = c => { const pl = PLANTILLAS[c.plantilla]; return { ...copia(pl.defecto), ...copia(c.params) }; };

/** Diseño y ficha de una idea del catálogo (para la miniatura y la dificultad). */
export function previaCatalogo(c) {
  let r = memoPrevia.get(c.id);
  if (!r) {
    const pl = PLANTILLAS[c.plantilla], p = baseCatalogo(c);
    const diseno = pl.fn(p);
    r = guardar(memoPrevia, c.id, { diseno, ficha: ficha(c.plantilla, p, diseno, null) });
  }
  return r;
}

/** Precio "desde" de una idea del catálogo: el mínimo entre tiendas (y si parte es aproximado). */
export function costeDesdeInfo(c, { precios = {}, kerf = 4 } = {}) {
  const clave = c.id + JSON.stringify([precios, kerf]);
  let r = memoDesde.get(clave);
  if (!r) {
    const planes = planTodas(previaCatalogo(c).diseno, { kerf, precios });
    const m = planes.reduce((a, b) => (b.total < a.total ? b : a));
    r = guardar(memoDesde, clave, { total: m.total, aprox: m.aprox >= 0.5 });
  }
  return r;
}
export const costeDesde = (c, opts) => costeDesdeInfo(c, opts).total;
/** Lo que ya se sabe del precio "desde" de una idea, o null si aún no se ha calculado (no calcula nada). */
export const costeDesdeCalculado = (c, { precios = {}, kerf = 4 } = {}) => memoDesde.get(c.id + JSON.stringify([precios, kerf])) || null;

const memoGuardado = new Map();
/**
 * Coste de un proyecto guardado calculado con sus propias medidas (no con las del proyecto abierto):
 * la tienda elegida si vale, si no la más barata, y los precios, kerf, retales y acabado de la app.
 * Devuelve { total, aprox, pasos } o null si el guardado no se puede calcular.
 */
export function costeGuardado(st, g) {
  const pl = g && PLANTILLAS[g.plantilla];
  if (!pl || !g.params) return null;
  const clave = JSON.stringify([g.plantilla, g.params, st.acabado, st.kerf, st.precios, retalesPara(st, g.id), st.tienda]);
  let r = memoGuardado.get(clave);
  if (!r) {
    try {
      const diseno = conAcabado(pl.fn(proyectoDe(g.plantilla, g.params)), st.acabado);
      const planes = planTodas(diseno, { kerf: st.kerf, precios: st.precios, retales: retalesPara(st, g.id) });
      const barata = planes.reduce((a, b) => (b.total < a.total ? b : a));
      const p = planes.find(x => x.tienda.id === st.tienda) || barata;
      r = guardar(memoGuardado, clave, { total: p.total, aprox: p.aprox >= 0.5, pasos: diseno.pasos?.length || 0 });
    } catch { return null; }
  }
  return r;
}

const memoAjuste = new Map();
/**
 * Si el último tablero de algún material se compra casi vacío, busca la medida más pequeña que
 * recortar (de 1 a 5 cm) para que sobre ese tablero. Devuelve { k, label, valor (cm), ahorro } o null.
 */
export function ajusteQueAhorra(st) {
  const c = calcular(st), actual = planActual(st, c);
  const casi = actual.materiales.filter(m => m.tipo === 'tablero' && m.prod && m.tableros.length > 1
    && m.tableros[m.tableros.length - 1].usedArea / (m.sheet.w * m.sheet.h) < 0.15);
  if (!casi.length) return null;
  const clave = JSON.stringify([st.plantilla, paramsDe(st), st.acabado, st.kerf, st.precios, retalesPara(st), actual.tienda.id]);
  if (memoAjuste.has(clave)) return memoAjuste.get(clave);
  const pl = plantillaDe(st), p = paramsDe(st), opts = { kerf: st.kerf, precios: st.precios, retales: retalesPara(st) };
  let mejor = null;
  for (let delta = 10; delta <= 50 && !mejor; delta += 10) {
    for (const d of pl.params) {
      if (d.unidad !== 'cm' || d.tipo || typeof p[d.k] !== 'number' || p[d.k] - delta < d.min * 10) continue;
      const otro = planTienda(conAcabado(pl.fn({ ...p, [d.k]: p[d.k] - delta }), st.acabado), actual.tienda.id, opts);
      const ahorro = actual.total - otro.total;
      const menos = casi.some(m => (otro.materiales.find(x => x.mat === m.mat)?.tableros.length ?? 0) < m.tableros.length);
      if (menos && ahorro > 5 && (!mejor || ahorro > mejor.ahorro)) mejor = { k: d.k, label: d.label, valor: (p[d.k] - delta) / 10, ahorro };
    }
  }
  return guardar(memoAjuste, clave, mejor);
}

/**
 * Diseño propio: si el último tablero de un material se compra casi vacío, busca la pieza (y sus
 * iguales) que, recortada de 1 a 5 cm en una medida, deja de necesitarlo.
 * Devuelve { indices, k ('dx'|'dy'|'dz'), valor (cm), nombre, ahorro } o null.
 */
export function ajustePiezaQueAhorra(st) {
  if (st.plantilla !== 'diseno') return null;
  const c = calcular(st), actual = planActual(st, c), dis = paramsDe(st).dis || [];
  const casi = actual.materiales.filter(m => m.tipo === 'tablero' && m.prod && m.tableros.length > 1
    && m.tableros[m.tableros.length - 1].usedArea / (m.sheet.w * m.sheet.h) < 0.15);
  if (!casi.length || !c.diseno.cajas || c.diseno.cajas.length !== dis.length) return null;
  const clave = JSON.stringify(['pieza', paramsDe(st), st.acabado, st.kerf, st.precios, retalesPara(st), actual.tienda.id]);
  if (memoAjuste.has(clave)) return memoAjuste.get(clave);
  const ids = new Set(casi.flatMap(m => m.tableros[m.tableros.length - 1].placements.map(p => p.id)));
  const opts = { kerf: st.kerf, precios: st.precios, retales: retalesPara(st) };
  const vistos = new Set();
  let mejor = null;
  for (let i = 0; i < dis.length; i++) {
    const p = dis[i], id = c.diseno.cajas[i].id;
    if (!ids.has(id) || vistos.has(id) || esLineal(p.m)) continue;
    vistos.add(id);
    const indices = dis.map((q, j) => (c.diseno.cajas[j].id === id ? j : -1)).filter(j => j >= 0);
    for (const k of ejesPlano(p.t).map(e => 'd' + e)) {
      for (let delta = 10; delta <= 50; delta += 10) {
        if (p[k] - delta < 50) break;
        const otroDis = limpiarDis(dis.map((q, j) => (indices.includes(j) ? { ...q, [k]: q[k] - delta } : q)));
        const prm = { ...paramsDe(st), dis: otroDis, ...medidasTotales(otroDis) };
        let otro;
        try { otro = planTienda(conAcabado(PLANTILLAS.diseno.fn(prm), st.acabado), actual.tienda.id, opts); } catch { break; }
        const ahorro = actual.total - otro.total;
        const menos = casi.some(m => (otro.materiales.find(x => x.mat === m.mat)?.tableros.length ?? 0) < m.tableros.length);
        if (menos && ahorro > 5) {
          if (!mejor || delta < mejor.delta || (delta === mejor.delta && ahorro > mejor.ahorro)) mejor = { indices, k, valor: (p[k] - delta) / 10, nombre: p.n, ahorro, delta };
          break;
        }
      }
    }
  }
  if (mejor) delete mejor.delta;
  return guardar(memoAjuste, clave, mejor);
}
