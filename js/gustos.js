// Gustos de quien usa la app (solo en este móvil): su nivel, lo que quiere hacer y las herramientas que tiene.
// Sirven para ordenar «Para ti» y para avisar de lo que le falta en cada proyecto.
export const NIVELES = [[1, 'Empiezo ahora', 'Atornillar y lijar'], [2, 'Me apaño', 'Ya he hecho algún mueble'], [3, 'Tengo mano', 'Cajones, puertas, ajustes finos']];
export const HERRAMIENTAS_GUSTOS = ['Sierra de calar o serrucho para los cortes pequeños', 'Sierra circular o de calar que incline a 45°', 'Broca Forstner de 35 mm (bisagras)', 'Plancha y cúter o lima de cantos', 'Taladro percutor, broca de pared de 8 mm y nivel'];
export const NOMBRE_HERRAMIENTA = ['Sierra de calar', 'Sierra que corte a 45°', 'Broca Forstner 35 mm', 'Plancha para cantos', 'Taladro percutor'];
const CLAVE = 'despiece:gustos';
const CATS = ['taller', 'casa', 'exterior', 'ninos', 'otros'];
// Dificultad de cada plantilla (como en catalogo.js); el diseño propio cuenta como media
const DIF = { banco: 2, mesa: 2, estanteria: 1, cajonera: 3, armario: 3, caja: 1, jardinera: 1, panel: 1, medida: 2, diseno: 2 };

export function limpiarGustos(g) {
  if (!g || typeof g !== 'object') return null;
  const nivel = [1, 2, 3].includes(g.nivel) ? g.nivel : 0;
  const intereses = Array.isArray(g.intereses) ? [...new Set(g.intereses.filter(c => CATS.includes(c)))] : [];
  return { nivel, intereses };
}
export function leerGustos() { try { return limpiarGustos(JSON.parse(localStorage.getItem(CLAVE))); } catch { return null; } }
export function guardarGustos(g) { const l = limpiarGustos(g); try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch { /* sin almacén */ } return l; }
/** Ya ha contestado (o ha dicho «ahora no»): no se vuelve a preguntar solo. */
export const preguntado = () => { try { return localStorage.getItem(CLAVE) !== null; } catch { return true; } };

/** Multiplicador para «Para ti»: lo que le interesa y lo de su nivel sube; lo que le queda grande baja. */
export function afinidad(p, g) {
  if (!g) return 1;
  let k = 1;
  if (g.intereses.length) k *= g.intereses.includes(p.categoria) ? 2 : 0.7;
  const d = DIF[p.plantilla] || 2;
  if (g.nivel && d > g.nivel) k *= g.nivel === 1 ? 0.5 : 0.8;
  if (g.nivel === 1 && d === 1) k *= 1.4;
  return k;
}
