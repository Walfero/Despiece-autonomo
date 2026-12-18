// Filtros del catálogo y herramientas que tienes (puro, sin DOM).

/** Valores de los filtros sin ninguno puesto. */
export const FILTROS_VACIOS = { grupo: 'todo', dificultad: 0, sinExtra: false, barato: false, q: '' };

const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * ¿Pasa la idea `c` los filtros `f`? true / false / null (null = depende de un precio que aún no se ha calculado).
 * d = { ficha: {dificultad, extra[]}, total: número | null, tengo?: { claveHerramienta: true } }
 */
export function evaluar(c, f, d) {
  if (f.grupo !== 'todo' && c.grupo !== f.grupo) return false;
  const q = norm(String(f.q || '').trim());
  if (q && !norm(`${c.nombre} ${c.desc}`).includes(q)) return false;
  if (f.dificultad && d.ficha.dificultad !== f.dificultad) return false;
  // «Con mis herramientas»: no le falta ninguna de las que pide (las que tienes, marcadas en tus gustos, no cuentan)
  if (f.sinExtra && (c.plantilla === 'medida' || herramientasFaltan(d.ficha.extra, d.tengo).length)) return false;
  if (f.barato) {
    if (c.plantilla === 'medida') return false;
    if (d.total === null || d.total === undefined) return null;
    if (d.total >= 100) return false;
  }
  return true;
}

/** Cuántas ideas dan los filtros `f`: { n, completo } (completo=false si faltan precios por calcular). */
export function contar(catalogo, f, datos) {
  let n = 0, completo = true;
  for (const c of catalogo) {
    const r = evaluar(c, f, datos(c));
    if (r === true) n++; else if (r === null) completo = false;
  }
  return { n, completo };
}

/** Resultado de cada chip si se activara (el resto de filtros se queda como está). */
export function opcionesFiltro(catalogo, f, datos, grupos = []) {
  const cuenta = cambios => contar(catalogo, { ...f, ...cambios }, datos);
  return {
    grupo: Object.fromEntries(['todo', ...grupos].map(g => [g, cuenta({ grupo: g })])),
    dificultad: Object.fromEntries([1, 2, 3].map(n => [n, cuenta({ dificultad: n })])),
    sinExtra: cuenta({ sinExtra: true }),
    barato: cuenta({ barato: true }),
  };
}
/** Un chip está desactivado si al pulsarlo no saldría ninguna idea (y no está ya pulsado). */
export const sinResultados = (r, pulsado) => !pulsado && r.completo && r.n === 0;

const TEXTO_DIF = { 1: 'Fácil', 2: 'Media', 3: 'Precisión' };
/** Filtros puestos, para poder quitarlos de uno en uno: [{ clave, texto }]. */
export function filtrosActivos(f, nombreGrupo = g => g) {
  const r = [];
  if (f.grupo !== 'todo') r.push({ clave: 'grupo', texto: nombreGrupo(f.grupo) });
  if (f.dificultad) r.push({ clave: 'dificultad', texto: TEXTO_DIF[f.dificultad] || 'Dificultad' });
  if (f.sinExtra) r.push({ clave: 'sinExtra', texto: f.conMias ? 'Con mis herramientas' : 'Sin herramientas extra' });
  if (f.barato) r.push({ clave: 'barato', texto: 'Menos de 100 €' });
  if (String(f.q || '').trim()) r.push({ clave: 'q', texto: `«${String(f.q).trim()}»` });
  return r;
}
/** Filtros con uno de ellos quitado. */
export const sinFiltro = (f, clave) => (clave in FILTROS_VACIOS ? { ...f, [clave]: FILTROS_VACIOS[clave] } : { ...f });

// ---------- Herramientas ----------
/** Clave estable (para guardar en el estado) de una herramienta por su texto. */
export const claveHerramienta = t => 'h-' + norm(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
/** Las herramientas de la lista que el usuario aún no tiene. `tengo` = { clave: true }. */
export const herramientasFaltan = (lista, tengo) => (lista || []).filter(h => !(tengo && tengo[claveHerramienta(h)] === true));
