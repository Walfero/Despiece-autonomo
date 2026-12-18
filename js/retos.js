// Reto de la semana: un tema nuevo cada lunes, el mismo para todos, sin base de datos.
// Participa cualquier proyecto publicado esa semana que cumpla la condición.
const DIA = 864e5;
const LUNES_0 = new Date(2026, 0, 5); // lunes 5 de enero de 2026: semana 0

export const RETOS = [
  { id: 'barato', titulo: 'Un mueble por menos de 50 €', texto: 'Que el material no pase de 50 €.', cumple: p => p.coste != null && p.coste <= 50 },
  { id: 'exterior', titulo: 'Para el balcón o el jardín', texto: 'Algo para estar fuera.', cat: 'exterior', cumple: p => p.categoria === 'exterior' },
  { id: 'taller', titulo: 'Mejora tu taller', texto: 'Bancos, soportes, carros, organizadores…', cat: 'taller', cumple: p => p.categoria === 'taller' },
  { id: 'medida', titulo: 'Diseñado por ti', texto: 'Sin plantilla: hecho a medida o en el editor.', cumple: p => p.plantilla === 'medida' || p.plantilla === 'diseno' },
  { id: 'ninos', titulo: 'Algo para los peques', texto: 'Juguetes, taburetes, estanterías bajas…', cat: 'ninos', cumple: p => p.categoria === 'ninos' },
  { id: 'casa', titulo: 'Un rincón de casa', texto: 'Mesitas, estantes, zapateros…', cat: 'casa', cumple: p => p.categoria === 'casa' },
];
export const retoPorId = id => RETOS.find(r => r.id === id) || null;

/** El lunes a las 00:00 (hora del móvil) de la semana de `ahora`. */
export function lunesDe(ahora = Date.now()) {
  const d = new Date(ahora);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime();
}
/** El reto de la semana, cuándo empezó, cuándo acaba y cuántos días quedan. */
export function retoDeLaSemana(ahora = Date.now()) {
  const inicio = lunesDe(ahora);
  const semana = Math.round((inicio - LUNES_0.getTime()) / (7 * DIA));
  const reto = RETOS[((semana % RETOS.length) + RETOS.length) % RETOS.length];
  const d = new Date(inicio), fin = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7).getTime();
  return { ...reto, semana, inicio, fin, quedan: Math.max(1, Math.ceil((fin - ahora) / DIA)) };
}
/** Proyectos de la gente (no los de ejemplo) publicados esta semana que cumplen el reto, del más gustado al menos. */
export function participantes(lista, reto) {
  return (lista || []).filter(p => !p.ejemplo && p.creado >= reto.inicio && p.creado < reto.fin && reto.cumple(p))
    .sort((a, b) => (b.me_gusta + 2 * b.copias) - (a.me_gusta + 2 * a.copias) || b.creado - a.creado);
}

/** El reto de la semana pasada. */
export const retoAnterior = (ahora = Date.now()) => retoDeLaSemana(lunesDe(ahora) - DIA);
/** Ganador de un reto ya cerrado: el participante más gustado (con al menos un me gusta o una copia). */
export function ganador(lista, reto) {
  const p = participantes(lista, reto)[0];
  return p && (p.me_gusta + p.copias) > 0 ? p : null;
}
/** Semanas ya cerradas en las que alguno de estos proyectos cumplía el reto: [{ inicio, fin, ... }] (las 8 últimas). */
export function semanasConReto(lista, ahora = Date.now()) {
  const actual = lunesDe(ahora), vistas = new Map();
  for (const p of lista || []) {
    if (p.ejemplo || !p.creado || p.creado >= actual) continue;
    const r = retoDeLaSemana(p.creado);
    if (r.cumple(p)) vistas.set(r.inicio, r);
  }
  return [...vistas.values()].sort((a, b) => b.inicio - a.inicio).slice(0, 8);
}
