// Modo taller (puro, sin DOM): qué piezas y herrajes aparecen en cada paso de montaje y cómo va el progreso.
// Nunca lanza: si el texto de un paso no deja detectar nada, ese paso sale sin piezas.

const sinAcentos = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const escapar = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Palabras que delatan cada herraje en el texto de un paso (por el id del material del herraje). */
const CLAVES_HERRAJE = [
  [/^rueda/, ['rueda']], [/^guia/, ['guia']], [/^tirador/, ['tirador']], [/^bisagra/, ['bisagra']],
  [/^asa/, ['asa ', 'asas']], [/^compas/, ['compas']], [/^escuadra/, ['escuadras']], [/^cola/, ['cola ']],
  [/^taco/, ['tacos']], [/^lasur/, ['lasur']], [/^barniz/, ['barniz']], [/^pintura/, ['pintura']],
  [/^lamina/, ['lamina']], [/^canto/, ['canto preencolado']],
];

/** Medida de un tornillo ("6×80") dentro del nombre de un herraje. */
const medidaTornillo = nombre => (String(nombre).match(/(\d+(?:,\d+)?)\s*[×x]\s*(\d+)/) || [])[0]?.replace(/\s/g, '').replace('x', '×') || '';

function herrajesDe(texto, herrajes) {
  const t = sinAcentos(texto).replace(/\s*[×x]\s*/g, '×') + ' ';
  const out = [];
  for (const h of herrajes) {
    const mat = String(h.material);
    let ok = false;
    if (/^tornillo/.test(mat)) { const m = medidaTornillo(h.nombre); ok = !!m && t.includes(m); }
    else { const ks = CLAVES_HERRAJE.find(([re]) => re.test(mat)); ok = !!ks && ks[1].some(k => t.includes(k)); }
    if (ok && !out.includes(mat)) out.push(mat);
  }
  return out;
}

const RE_LETRAS = /\(([A-Z]{1,2}(?:\s*(?:,|y|e)\s*[A-Z]{1,2})*)\)/g;

/** Nombres con los que se puede citar una pieza sin letra: el nombre entero y cada parte de "X y Y". */
function nombresDe(nombre) {
  const n = sinAcentos(nombre).trim();
  if (!n) return [];
  const partes = n.split(/\s+y\s+/).filter(p => p && !/\sde\s/.test(p) && p.length > 2);
  return [...new Set([n, ...(partes.length > 1 ? partes : [])])];
}

function piezasPorNombre(texto, piezas) {
  const t = sinAcentos(texto);
  const out = [];
  for (const pz of piezas) {
    const re = nombresDe(pz.nombre).map(n => new RegExp(`(^|[^a-z])${escapar(n)}(s|es)?(?![a-z])`));
    if (re.some(r => r.test(t)) && !out.includes(pz.id)) out.push(pz.id);
  }
  return out;
}

/** [{ i, texto, piezas: [id de pieza], herrajes: [material] }] para cada paso de montaje. */
export function pasosConPiezas(diseno) {
  try {
    const pasos = Array.isArray(diseno?.pasos) ? diseno.pasos : [];
    const piezas = Array.isArray(diseno?.piezas) ? diseno.piezas : [];
    const herrajes = Array.isArray(diseno?.herrajes) ? diseno.herrajes : [];
    const ids = new Set(piezas.map(p => p.id));
    return pasos.map((raw, i) => {
      const texto = String(raw);
      try {
        const letras = [];
        for (const m of texto.matchAll(RE_LETRAS)) for (const l of m[1].split(/\s*(?:,|y|e)\s*/)) if (ids.has(l) && !letras.includes(l)) letras.push(l);
        const detectadas = letras.length ? letras : piezasPorNombre(texto, piezas);
        return { i, texto, piezas: piezas.filter(p => detectadas.includes(p.id)).map(p => p.id), herrajes: herrajesDe(texto, herrajes) };
      } catch { return { i, texto, piezas: [], herrajes: [] }; }
    });
  } catch { return []; }
}

const mmTexto = n => String(Math.round(n));
/** Texto de la medida de una pieza: "757 mm de largo" o "1600 × 900 mm". */
export function medidaPieza(pz) {
  if (!pz || !(pz.largo > 0)) return '';
  return pz.ancho > 0 ? `${mmTexto(pz.largo)} × ${mmTexto(pz.ancho)} mm` : `${mmTexto(pz.largo)} mm de largo`;
}

/** Para comprobar las piezas al volver de la tienda: [{ id, nombre, medida, cantidad }]. */
export function piezasChecklist(diseno) {
  try {
    return (Array.isArray(diseno?.piezas) ? diseno.piezas : []).map(p => ({
      id: p.id, nombre: String(p.nombre || `Pieza ${p.id}`), medida: medidaPieza(p), cantidad: Math.max(1, Math.round(Number(p.cantidad) || 1)),
    }));
  } catch { return []; }
}

/** prog = progreso[id].taller → { hechos, siguiente (primer paso sin hacer o null), terminado }. */
export function progresoTaller(prog, nPasos) {
  const n = Math.max(0, Math.floor(Number(nPasos) || 0));
  const marcas = prog && typeof prog.pasos === 'object' && prog.pasos ? prog.pasos : {};
  let hechos = 0, siguiente = null;
  for (let i = 0; i < n; i++) {
    if (marcas[i] === true) hechos++;
    else if (siguiente === null) siguiente = i;
  }
  return { hechos, siguiente, terminado: n > 0 && hechos === n };
}

/** Cuántas piezas (unidades) lleva el usuario de las que necesita: { tengo, total }. */
export function cuentaPiezas(check, tengo) {
  let total = 0, t = 0;
  for (const p of check) { total += p.cantidad; t += Math.min(p.cantidad, Math.max(0, Math.round(Number(tengo?.[p.id]) || 0))); }
  return { tengo: t, total };
}

/** Minutos estimados de cada paso de montaje, repartiendo las horas del mueble según lo que hay que hacer en cada uno
 *  (piezas que se nombran y si hay que encolar o esperar a que seque). Múltiplos de 5, mínimo 5. */
export function tiemposPasos(pasos, horas) {
  const peso = (pasos || []).map(t => 1 + (String(t).match(/\([A-Z]\)/g) || []).length + (/secar|encola|cola/i.test(t) ? 1 : 0));
  const tot = peso.reduce((a, b) => a + b, 0) || 1, min = Math.max(0, Number(horas) || 0) * 60;
  return peso.map(x => Math.max(5, Math.round(x / tot * min / 5) * 5));
}

/** Minutos de los pasos que faltan por marcar en el modo taller. */
export function minutosQuedan(tiempos, prog) {
  const marcas = prog && typeof prog.pasos === 'object' && prog.pasos ? prog.pasos : {};
  return tiempos.reduce((s, m, i) => s + (marcas[i] === true ? 0 : m), 0);
}

/** «20 min», «1 h», «1 h 35 min» (de 5 en 5 minutos). */
export function textoMinutos(m) {
  const t = Math.round(m / 5) * 5, h = Math.floor(t / 60), r = t % 60;
  return !h ? `${t} min` : r ? `${h} h ${r} min` : `${h} h`;
}
