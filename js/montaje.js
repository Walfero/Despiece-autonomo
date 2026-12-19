// Esquemas de montaje (puro, sin DOM): qué piezas del dibujo ya están puestas, cuáles se añaden y cuáles se trabajan en cada paso.
import { pasosConPiezas } from './taller.js?v=95';

/** Herrajes que tienen su propia caja en el dibujo (material → id de caja). */
const CAJA_HERRAJE = [[/^rueda/, 'R']];

/**
 * Para cada paso: { i, nuevas: [ids que aparecen por primera vez], foco: [ids ya puestos que se trabajan],
 * visibles: [ids que se dibujan] }. Una pieza aparece en el primer paso que la nombra; las que ningún paso nombra
 * se dibujan desde el principio como parte del mueble. Nunca lanza.
 */
export function fasesMontaje(diseno) {
  try {
    const cajas = Array.isArray(diseno?.cajas) ? diseno.cajas : [];
    const idsDibujo = [...new Set(cajas.map(c => c.id))];
    const pasos = pasosConPiezas(diseno);
    const porPaso = pasos.map(p => {
      const ids = p.piezas.filter(id => idsDibujo.includes(id));
      for (const m of p.herrajes) for (const [re, id] of CAJA_HERRAJE) if (re.test(m) && idsDibujo.includes(id) && !ids.includes(id)) ids.push(id);
      return ids;
    });
    const nombradas = new Set(porPaso.flat());
    const puestas = new Set(idsDibujo.filter(id => !nombradas.has(id)));
    return pasos.map((p, i) => {
      const nuevas = porPaso[i].filter(id => !puestas.has(id));
      const foco = porPaso[i].filter(id => puestas.has(id));
      const visibles = idsDibujo.filter(id => puestas.has(id) || nuevas.includes(id));
      nuevas.forEach(id => puestas.add(id));
      return { i, nuevas, foco, visibles };
    });
  } catch { return []; }
}

/** Geometría completa, sin modificar la lista de compra ni el dibujo de impresión. */
export function modeloVisor(diseno) {
  const cajas = [...diseno.cajas, ...(diseno.interiores || [])];
  const fases = fasesMontaje({ ...diseno, cajas });
  // Los refuerzos centrales tienen el mismo corte C que los laterales, pero se montan después.
  const paso = diseno.pasos?.findIndex(t => t.includes('travesaños cortos de refuerzo')) ?? -1;
  if (paso < 0 || !cajas.some(c => c.refuerzo)) return { cajas, fases };
  for (const f of fases) {
    if (f.i >= paso) f.visibles.push('C-ref');
    if (f.i === paso) {
      f.nuevas.push('C-ref');
      f.foco = f.foco.filter(id => id !== 'C');
    }
  }
  return { cajas: cajas.map(c => c.refuerzo ? { ...c, id:'C-ref' } : c), fases };
}

/** Hacia dónde se separa una pieza nueva para verla "entrando": eje y signo respecto a lo ya montado. */
export function direccionEntrada(caja, montadas) {
  if (!montadas.length) return null;
  const centro = c => [c.x + c.dx / 2, c.y + c.dy / 2, c.z + c.dz / 2];
  const lim = k => [Math.min(...montadas.map(c => c[k])), Math.max(...montadas.map(c => c[k] + c['d' + k]))];
  const [cx, cy, cz] = centro(caja);
  const ejes = [['x', cx], ['y', cy], ['z', cz]].map(([k, v]) => {
    const [a, b] = lim(k), m = (a + b) / 2, t = Math.max(1, b - a);
    return { k, s: v >= m ? 1 : -1, peso: Math.abs(v - m) / t };
  });
  // Lo que está claramente fuera del conjunto sale por su lado; lo que queda dentro (baldas) entra por delante
  let mejor = ejes.reduce((a, b) => (b.peso > a.peso ? b : a));
  if (mejor.peso < 0.2) mejor = { k: 'y', s: -1 };
  // Entrar desde abajo se ve mal (queda bajo el suelo): mejor desde delante
  if (mejor.k === 'z' && mejor.s < 0) mejor = { k: 'y', s: -1 };
  return { eje: mejor.k, signo: mejor.s };
}
