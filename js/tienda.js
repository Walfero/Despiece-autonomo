// Listas para la compra y el mostrador de corte (puro, sin DOM).
import { MATERIALES, textoCantos } from './model.js?v=96';
import { euros, faltantes, etiquetaImporte } from './plan.js?v=96';

export const SECCIONES = ['Tableros', 'Listones', 'Herrajes', 'Tornillería', 'Ruedas', 'Cantos', 'Acabado'];

export function seccionDe(mat) {
  const m = Object.hasOwn(MATERIALES, mat) ? MATERIALES[mat] : null;
  if (m) return m.tipo === 'lineal' ? 'Listones' : 'Tableros';
  if (mat === 'canto') return 'Cantos';
  if (mat === 'rueda') return 'Ruedas';
  if (/^tornillo/.test(mat)) return 'Tornillería';
  if (['lasur', 'barniz', 'pintura', 'lija'].includes(mat)) return 'Acabado';
  return 'Herrajes';
}

export const unidadTexto = l => (l.unidad === 'ud' ? '×' : l.cantidad === 1 ? l.unidad : l.unidad + 's');

/** Lista de la compra agrupada por sección. hechos = { [mat]: true } de lo que ya está en el carro. */
export function listaCompra(plan, hechos = {}) {
  const grupos = new Map();
  let hechas = 0, n = 0, subtotalHecho = 0;
  for (const l of plan.lineas.filter(x => x.cantidad > 0)) {
    const sec = seccionDe(l.mat);
    const hecho = hechos[l.mat] === true;
    const estado = l.prod.editado ? 'tuyo' : l.prod.estado === 'web' ? 'web' : 'aprox';
    if (!grupos.has(sec)) grupos.set(sec, []);
    const grupo = grupos.get(sec);
    const previa = grupo.find(x => x.mat === l.mat); // dos líneas del mismo material (p. ej. bisagras rectas y acodadas) se juntan
    if (previa) { previa.cantidad += l.cantidad; previa.subtotal += l.subtotal; }
    else { grupo.push({ mat: l.mat, nombre: l.nombre, cantidad: l.cantidad, unidad: l.unidad, precio: l.prod.precio, subtotal: l.subtotal, estado, hecho }); n++; if (hecho) hechas++; }
    if (hecho) subtotalHecho += l.subtotal;
  }
  const orden = s => SECCIONES.indexOf(s);
  return {
    grupos: [...grupos].sort((a, b) => orden(a[0]) - orden(b[0])).map(([seccion, lineas]) => ({ seccion, lineas })),
    n, hechas, total: plan.total, falta: Math.max(0, plan.total - subtotalHecho),
  };
}

export const frase = c => c.axis === 'x'
  ? `Trozo de ${c.piece.w}×${c.piece.h}: corte transversal a ${c.offset} mm`
  : `Trozo de ${c.piece.w}×${c.piece.h}: corte longitudinal a ${c.offset} mm`;

/** Cortes para el mostrador, por tablero o por material de listón. */
export function listaMostrador(plan) {
  const out = [];
  for (const m of plan.materiales) {
    if (!m.prod) continue;
    if (m.tipo === 'tablero') {
      m.tableros.forEach((t, i) => out.push({
        mat: m.mat, tipo: 'tablero', titulo: `${m.prod.nombre} — tablero ${i + 1} de ${m.tableros.length}`,
        piezas: t.placements.map((p, j) => ({ n: j + 1, label: p.label, w: p.rotated ? p.h : p.w, h: p.rotated ? p.w : p.h })),
        cortes: t.cuts.map((c, j) => ({ n: j + 1, texto: frase(c), clave: `${m.mat}:${i}:${j}` })),
      }));
    } else {
      out.push({
        mat: m.mat, tipo: 'lineal', titulo: `${m.prod.nombre} — ${m.barras.length} listones`,
        piezas: m.barras.flatMap(b => b.cuts.map(c => ({ label: c.label, w: c.len, h: 0 }))).map((p, j) => ({ n: j + 1, ...p })),
        cortes: m.barras.map((b, i) => ({ n: i + 1, texto: `Listón ${i + 1}: ${b.cuts.map(c => `${c.label} ${c.len}`).join(' · ')} (sobran ${b.waste} mm)`, clave: `${m.mat}:${i}` })),
      });
    }
  }
  return out;
}

/** Texto para copiar al mostrador (idéntico al de la v12). */
export function textoMostrador(plan, nombre) {
  const out = [`${nombre} · cortes para ${plan.tienda.nombre}`, ''];
  for (const m of plan.materiales) {
    if (!m.prod) continue;
    if (m.tipo === 'tablero') {
      m.tableros.forEach((t, i) => {
        out.push(`${m.prod.nombre} — tablero ${i + 1} de ${m.tableros.length}`);
        out.push(`Piezas: ${t.placements.map(p => `${p.label} ${p.rotated ? p.h : p.w}×${p.rotated ? p.w : p.h}`).join(', ')}`);
        t.cuts.forEach((c, j) => out.push(`  ${j + 1}. ${frase(c)}`));
        out.push('');
      });
    } else {
      out.push(`${m.prod.nombre} — ${m.barras.length} listones`);
      m.barras.forEach((b, i) => out.push(`  Listón ${i + 1}: ${b.cuts.map(c => `${c.label} ${c.len}`).join(' · ')} (sobran ${b.waste} mm)`));
      out.push('');
    }
  }
  out.push('Medidas en mm.');
  return out.join('\n');
}

/** Lo que queda por pagar: las líneas que no están marcadas como «Ya lo tengo» y los cortes. */
export function quedaPorComprar(plan, comprado = {}) {
  return plan.lineas.reduce((t, l) => t + (comprado[l.mat] ? 0 : l.subtotal), 0) + (plan.costeCortes || 0);
}

/** Texto de la lista de la compra para copiar. Sin nada marcado es idéntico al de la v12; con marcas, señala lo que ya tienes y lo que queda. */
export function textoCompra(plan, nombre, enlace, comprado = {}) {
  const hay = plan.lineas.some(l => comprado[l.mat]);
  return [`${nombre} · compra en ${plan.tienda.nombre}`, '',
    ...plan.lineas.map(l => `- ${hay && comprado[l.mat] ? '✓ ' : ''}${l.cantidad} ${unidadTexto(l)} ${l.nombre}: ${euros(l.subtotal)}${hay && comprado[l.mat] ? ' (ya lo tengo)' : ''}`),
    plan.cortes ? `- ${plan.cortes} cortes en tienda: ${euros(plan.costeCortes)}` : null,
    '', `${etiquetaImporte(plan)}: ${euros(plan.total)} (precios orientativos)`, ...faltantes(plan),
    hay ? `Queda por comprar: ${euros(quedaPorComprar(plan, comprado))}` : null, enlace].filter(x => x !== null).join('\n');
}

/** Huella de los cortes: si cambia el plan, las marcas de "corte hecho" dejan de valer. */
export function firmaCortes(plan) {
  const s = JSON.stringify(listaMostrador(plan).map(g => [g.titulo, g.cortes.map(c => c.texto)]));
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** Texto del despiece para mandar a quien corta o monta: piezas por material, con medidas y cantos, y los herrajes. */
export function textoDespiece(diseno, nombre, enlace) {
  const porMat = {};
  for (const pz of diseno.piezas) (porMat[pz.material] ||= []).push(pz);
  const out = [`${nombre} · despiece`, ''];
  for (const [mat, piezas] of Object.entries(porMat)) {
    out.push(`${MATERIALES[mat].nombre}:`);
    for (const pz of piezas) out.push(`- ${pz.id} ${pz.nombre} ×${pz.cantidad}: ${pz.ancho ? `${pz.largo} × ${pz.ancho}` : `${pz.largo} de largo`}${pz.cantos ? ` (${textoCantos(pz.cantos).toLowerCase()})` : ''}`);
    out.push('');
  }
  if (diseno.herrajes.length) out.push('Herrajes:', ...diseno.herrajes.map(h => `- ${h.nombre}: ${h.cantidad}${h.unidad === 'm' ? ' m' : ''}`), '');
  out.push('Medidas en mm.');
  if (enlace) out.push(enlace);
  return out.join('\n');
}

/**
 * Tableros que se compran casi solo para una o dos piezas pequeñas (el último usa menos del 15 %).
 * Con un retal de esas medidas el aficionado se ahorra el tablero entero.
 */
export function tablerosCasiVacios(plan, umbral = 0.15) {
  return plan.materiales.filter(m => m.tipo === 'tablero' && m.prod && m.tableros.length > 1).flatMap(m => {
    const ult = m.tableros[m.tableros.length - 1];
    if (ult.usedArea / (m.sheet.w * m.sheet.h) >= umbral) return [];
    const piezas = ult.placements.map(p => ({ label: p.label, nombre: p.nombre, w: Math.max(p.w, p.h), h: Math.min(p.w, p.h) }));
    return [{ mat: m.mat, nombre: m.info.nombre, precio: m.prod.precio, piezas }];
  });
}

/** «El último tablero de … se compra solo para la pieza L8 (40×13,8 cm)». */
export function textoCasiVacio(t) {
  const cm = v => String(v / 10).replace('.', ',');
  return `El último tablero de ${t.nombre.toLowerCase()} se compra solo para ${t.piezas.length === 1 ? 'la pieza' : 'las piezas'} ${t.piezas.map(p => `${p.label} (${cm(p.w)}×${cm(p.h)} cm)`).join(', ')}`;
}

/**
 * Trozos que sobrarán y merecen guardarse: rectángulos libres de los tableros (lado ≥ 10 cm y al
 * menos 300 cm²) y puntas de listón de 30 cm o más. Iguales agrupados, los más grandes primero.
 * Devuelve [{ material, nombre, largo, ancho, cantidad }] en mm (ancho 0 en listones).
 */
export function sobrantesUtiles(plan, max = 8) {
  const grupos = new Map();
  const sumar = (material, nombre, largo, ancho) => {
    const k = `${material}|${largo}|${ancho}`;
    const g = grupos.get(k) || grupos.set(k, { material, nombre, largo, ancho, cantidad: 0 }).get(k);
    g.cantidad++;
  };
  const util = v => Math.floor((v - 5) / 10) * 10; // fuera el grueso del corte, a cm enteros
  for (const m of plan.materiales) {
    if (m.tipo === 'tablero') for (const s of m.tableros || []) for (const f of s.libres || []) {
      const a = util(f.w), b = util(f.h), largo = Math.max(a, b), ancho = Math.min(a, b);
      if (ancho >= 100 && largo * ancho >= 30000) sumar(m.mat, m.info.nombre, largo, ancho);
    }
    if (m.tipo === 'lineal') for (const b of m.barras || []) { const l = util(b.waste); if (l >= 300) sumar(m.mat, m.info.nombre, l, 0); }
  }
  return [...grupos.values()].sort((x, y) => (y.largo * (y.ancho || 45)) - (x.largo * (x.ancho || 45))).slice(0, max);
}

/** «2 × 60×40 cm de melamina blanca 16 mm». */
export function textoSobrante(s) {
  const cm = v => String(v / 10).replace('.', ',');
  return `${s.cantidad > 1 ? `${s.cantidad} × ` : ''}${s.ancho ? `${cm(s.largo)}×${cm(s.ancho)} cm` : `${cm(s.largo)} cm`} de ${s.nombre.toLowerCase()}`;
}
