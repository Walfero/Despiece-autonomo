// De la lista de piezas a: plan de corte por material, lista de la compra y coste, por tienda.
import { MATERIALES } from './model.js?v=9';
import { packLinear, packSheets } from './pack.js?v=9';
import { TIENDAS, PRODUCTOS, MARGEN_ESTIMADO } from './precios.js?v=9';

export const MIN_CORTE_TIENDA = 230; // Leroy Merlin: pieza mínima 23×23 cm

/** Expande las piezas por unidad, con etiqueta tipo "C3". */
function unidades(piezas, material) {
  const out = [];
  for (const p of piezas.filter(x => x.material === material)) {
    for (let i = 1; i <= p.cantidad; i++) {
      out.push({ id: p.id, label: p.cantidad > 1 ? `${p.id}${i}` : p.id, nombre: p.nombre,
        len: p.largo, w: p.largo, h: p.ancho, rotate: MATERIALES[material].veta ? false : p.rotate });
    }
  }
  return out;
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
  for (const mat of usados) {
    const info = MATERIALES[mat];
    const prod = precioDe(mat);
    if (!prod) { avisos.push(`No hay precio de ${info.nombre} en ${tienda.nombre}.`); continue; }
    if (info.tipo === 'lineal') {
      const r = packLinear(unidades(diseno.piezas, mat), prod.largo, kerf);
      for (const p of r.tooLong) avisos.push(`La pieza ${p.label} (${p.len} mm) es más larga que el listón de ${prod.largo} mm.`);
      const nCortes = r.bars.reduce((s, b) => s + b.cuts.length - (b.waste <= kerf ? 1 : 0), 0);
      cortes += nCortes;
      materiales.push({ mat, info, prod, tipo: 'lineal', barras: r.bars, stock: prod.largo, cortes: nCortes });
      lineas.push({ mat, nombre: prod.nombre, cantidad: r.bars.length, unidad: 'ud', prod,
        subtotal: r.bars.length * prod.precio });
    } else {
      const sheet = { w: prod.largo, h: prod.ancho };
      const r = packSheets(unidades(diseno.piezas, mat), sheet, kerf);
      for (const p of r.tooBig) avisos.push(`La pieza ${p.label} (${p.w}×${p.h} mm) no cabe en el tablero de ${prod.largo}×${prod.ancho} mm.`);
      const nCortes = r.sheets.reduce((s, sh) => s + sh.cuts.length, 0);
      cortes += nCortes;
      const peq = r.sheets.flatMap(sh => sh.placements).filter(pl => Math.min(pl.w, pl.h) < MIN_CORTE_TIENDA).map(pl => pl.label);
      if (peq.length) avisos.push(`${peq.length === 1 ? 'La pieza' : 'Las piezas'} ${peq.join(', ')} ${peq.length === 1 ? 'mide' : 'miden'} menos de 23 cm de lado: algunas tiendas no cortan piezas tan pequeñas.`);
      materiales.push({ mat, info, prod, tipo: 'tablero', tableros: r.sheets, sheet, cortes: nCortes });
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
  return { tienda, materiales, lineas, cortes, precioCorte, costeCortes, total, avisos, seguro, aprox, margen };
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
