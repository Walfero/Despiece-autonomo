// De la lista de piezas a: plan de corte por material, lista de la compra y coste, por tienda.
import { MATERIALES } from './model.js?v=99';
import { packLinear, packSheets } from './pack.js?v=99';
import { TIENDAS, PRODUCTOS, MARGEN_ESTIMADO } from './precios.js?v=99';

export const MIN_CORTE_TIENDA = 230; // Leroy Merlin: pieza mínima 23×23 cm

/** Expande las piezas por unidad, con etiqueta tipo "C3". */
function unidades(piezas, material) {
  const out = [];
  for (const p of piezas.filter(x => x.material === material)) {
    for (let i = 1; i <= p.cantidad; i++) {
      out.push({ id: p.id, key: `${p.id}#${p.indice ?? ''}#${i}`, label: p.cantidad > 1 ? `${p.id}${i}` : p.id, nombre: p.nombre,
        len: p.largo, w: p.largo, h: p.ancho, rotate: MATERIALES[material].veta ? false : p.rotate });
    }
  }
  return out;
}

/**
 * Coloca piezas en los retales del usuario, del más grande al más pequeño.
 * Devuelve las piezas que quedan por comprar y cómo se corta cada retal usado.
 */
export function usarRetales(piezas, info, retales, kerf) {
  let pend = piezas;
  const deRetal = [];
  const lista = retales.flatMap(r => Array.from({ length: Math.min(100, Math.max(1, Math.round(r.cantidad || 1))) }, () => r))
    .filter(r => r.largo > 0 && (info.tipo === 'lineal' || r.ancho > 0))
    .sort((a, b) => b.largo * (b.ancho || 1) - a.largo * (a.ancho || 1));
  for (const r of lista) {
    if (!pend.length) break;
    if (info.tipo === 'lineal') {
      const res = packLinear(pend, r.largo, kerf);
      const b = res.bars[0];
      if (!b) continue;
      deRetal.push({ largo: r.largo, cortes: b.cuts, waste: r.largo - b.used });
      const usadas = new Set(b.cuts.map(c => c.key));
      pend = pend.filter(x => !usadas.has(x.key));
    } else {
      const sheet = { w: r.largo, h: r.ancho };
      const res = packSheets(pend, sheet, kerf);
      const t = res.sheets[0];
      if (!t || !t.placements.length) continue;
      deRetal.push({ sheet, placements: t.placements, cuts: t.cuts, usedArea: t.usedArea });
      const usadas = new Set(t.placements.map(x => x.key));
      pend = pend.filter(x => !usadas.has(x.key));
    }
  }
  return { pend, deRetal };
}

/**
 * Calcula el plan para una tienda.
 * @param {object} diseno resultado de una plantilla (piezas, herrajes)
 * @param {string} tiendaId
 * @param {{kerf:number, precios:object}} opts precios = sobrescrituras {`${tienda}.${material}`: número}
 */
export function planTienda(diseno, tiendaId, opts = {}) {
  const kerf = opts.kerf ?? 4;
  const over = opts.precios || {};
  const tienda = TIENDAS.find(t => t.id === tiendaId);
  const precioDe = (mat) => {
    const prod = PRODUCTOS[mat]?.[tiendaId];
    if (!prod) return null;
    const k = `${tiendaId}.${mat}`;
    return { ...prod, precio: over[k] ?? prod.precio, editado: over[k] != null };
  };

  const materiales = [];
  const lineas = [];
  const avisos = [];
  let cortes = 0;

  const usados = [...new Set(diseno.piezas.map(p => p.material))];
  let cortesCasa = 0;
  for (const mat of usados) {
    const info = MATERIALES[mat];
    // Primero, lo que sale de los retales del usuario (los corta él en casa)
    const { pend, deRetal } = usarRetales(unidades(diseno.piezas, mat), info, (opts.retales || []).filter(r => r.material === mat), kerf);
    cortesCasa += deRetal.reduce((s, r) => s + (r.cuts ? r.cuts.length : r.cortes.length), 0);
    if (!pend.length) { materiales.push({ mat, info, tipo: info.tipo, retales: deRetal, tableros: [], barras: [], cortes: 0, prod: null }); continue; }
    const prod = precioDe(mat);
    if (!prod) { avisos.push(`No hay precio de ${info.nombre} en ${tienda.nombre}.`); continue; }
    if (info.tipo === 'lineal') {
      const r = packLinear(pend, prod.largo, kerf);
      for (const p of r.tooLong) avisos.push(`La pieza ${p.label} (${p.nombre}, ${p.len} mm) es más larga que el listón de ${prod.largo} mm.`);
      const nCortes = r.bars.reduce((s, b) => s + b.cuts.length - (b.waste <= kerf ? 1 : 0), 0);
      // Los listones tampoco se cortan en tienda por debajo de 23 cm: que pida un trozo con todas juntas y las corte en casa
      const cortas = pend.filter(p => p.len < MIN_CORTE_TIENDA);
      if (cortas.length) {
        const letras = [...new Set(cortas.map(p => String(p.label).replace(/\d+$/, '')))];
        const trozo = Math.ceil((cortas.reduce((t, p) => t + p.len + kerf, 0) + 20) / 10);
        const una = cortas.length === 1;
        avisos.push(`${una ? 'La pieza' : 'Las piezas'} ${letras.join(', ')} ${una ? 'mide' : 'miden'} menos de 23 cm de largo: la tienda no suele cortar trozos tan cortos. Pide un trozo de unos ${trozo} cm y ${una ? 'córtala' : 'córtalas'} en casa.`);
      }
      cortes += nCortes;
      materiales.push({ mat, info, prod, tipo: 'lineal', barras: r.bars, stock: prod.largo, cortes: nCortes, retales: deRetal });
      lineas.push({ mat, nombre: prod.nombre, cantidad: r.bars.length, unidad: 'ud', prod,
        subtotal: r.bars.length * prod.precio });
    } else {
      const sheet = { w: prod.largo, h: prod.ancho };
      const r = packSheets(pend, sheet, kerf);
      for (const p of r.tooBig) avisos.push(`La pieza ${p.label} (${p.nombre}, ${p.w}×${p.h} mm) no cabe en el tablero de ${prod.largo}×${prod.ancho} mm.`);
      const nCortes = r.sheets.reduce((s, sh) => s + sh.cuts.length, 0);
      cortes += nCortes;
      const peq = r.sheets.flatMap(sh => sh.placements).filter(pl => Math.min(pl.w, pl.h) < MIN_CORTE_TIENDA).map(pl => pl.label);
      if (peq.length) avisos.push(`${peq.length === 1 ? 'La pieza' : 'Las piezas'} ${peq.join(', ')} ${peq.length === 1 ? 'mide' : 'miden'} menos de 23 cm de lado: algunas tiendas no cortan piezas tan pequeñas. Pide en el mostrador tiras de 23 cm o más que las contengan y termínalas en casa.`);
      materiales.push({ mat, info, prod, tipo: 'tablero', tableros: r.sheets, sheet, cortes: nCortes, retales: deRetal });
      lineas.push({ mat, nombre: prod.nombre, cantidad: r.sheets.length, unidad: 'ud', prod,
        subtotal: r.sheets.length * prod.precio });
    }
  }

  for (const h of diseno.herrajes) {
    const prod = precioDe(h.material);
    if (!prod) { avisos.push(`No hay precio de ${h.nombre} en ${tienda.nombre}.`); continue; }
    const cantidad = Math.ceil(h.cantidad / (prod.unidades || 1));
    lineas.push({ mat: h.material, nombre: prod.nombre, cantidad, unidad: prod.unidadNombre || (prod.unidades > 1 ? 'caja' : 'ud'),
      necesita: h.cantidad, necesitaUnidad: h.unidad === 'm' ? 'm' : 'unidades', prod, subtotal: cantidad * prod.precio });
  }

  const precioCorte = over[`${tiendaId}.corte`] ?? tienda.corte.precio;
  const costeCortes = cortes * precioCorte;
  const total = lineas.reduce((s, l) => s + l.subtotal, 0) + costeCortes;
  // Parte del total con precio visto en la web o puesto por el usuario, y parte aproximada
  const seguro = lineas.filter(l => l.prod.estado === 'web' || l.prod.editado).reduce((s, l) => s + l.subtotal, 0);
  const aprox = total - seguro - costeCortes;
  const margen = aprox * MARGEN_ESTIMADO;
  return { tienda, materiales, lineas, cortes, cortesCasa, precioCorte, costeCortes, total, avisos, seguro, aprox, margen };
}

export function planTodas(diseno, opts) {
  return TIENDAS.map(t => planTienda(diseno, t.id, opts));
}

/** La compra más barata mezclando tiendas, material a material. */
export function mejorMezcla(planes) {
  const mats = [...new Set(planes.flatMap(p => p.lineas.map(l => l.mat)))];
  const elegidas = mats.map(mat => {
    let best = null;
    for (const p of planes) {
      const l = p.lineas.find(x => x.mat === mat);
      if (l && (!best || l.subtotal < best.linea.subtotal)) best = { tienda: p.tienda, linea: l };
    }
    return best;
  }).filter(Boolean);
  const total = elegidas.reduce((s, e) => s + e.linea.subtotal, 0);
  const tiendas = [...new Set(elegidas.map(e => e.tienda.id))];
  return { elegidas, total, tiendas };
}

export const euros = n => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });

/** Avisos de piezas que no salen del material de la tienda (no están en el precio), con qué hacer. */
export const avisosTamano = pl => pl.avisos.filter(a => /no cabe|más larga que/.test(a))
  .map(a => `${a} No entra en el precio: revisa sus medidas o busca material de mayor tamaño.`);

// Un precio parcial no es comparable con el de una lista completa.
export const faltantes = pl => (pl.avisos || []).filter(a => /no cabe|más larga que|No hay precio/.test(a));
export const etiquetaImporte = pl => faltantes(pl).length ? 'Subtotal' : 'Total';
