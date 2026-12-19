// Lo que el aficionado necesita además del despiece: acabado, peso y transporte, etiquetas.
import { MATERIALES } from './model.js?v=94';

export const ACABADOS = [
  ['no', 'Sin acabado'],
  ['barniz', 'Barniz'],
  ['pintura', 'Pintura'],
  ['lasur', 'Lasur de exterior'],
];
const RENDIMIENTO = 10; // m² por litro y mano (barniz o esmalte al agua)
const BOTE = 0.75;      // litros por bote
const MANOS = 2;

/** Superficie a pintar o barnizar, en m²: las dos caras de los tableros (salvo melamina y traseras) y los listones. */
export function superficieAcabado(diseno) {
  let m2 = 0;
  for (const p of diseno.piezas) {
    const m = MATERIALES[p.material];
    if (!m || p.material === 'mel16') continue;
    if (m.tipo === 'lineal') m2 += p.cantidad * p.largo * 2 * (m.seccion[0] + m.seccion[1]) / 1e6;
    else m2 += p.cantidad * p.largo * p.ancho * (p.material === 'ply3' ? 1 : 2) / 1e6;
  }
  return m2;
}

/** Añade barniz o pintura a los herrajes (copia del diseño). */
export function conAcabado(diseno, tipo) {
  if (!tipo || tipo === 'no' || diseno.herrajes.some(h => h.material === 'lasur')) return diseno;
  const m2 = superficieAcabado(diseno);
  if (m2 < 0.05) return diseno;
  const botes = Math.max(1, Math.ceil(m2 * MANOS / RENDIMIENTO / BOTE));
  const mdf = diseno.piezas.some(p => p.material === 'mdf16');
  const nombre = tipo === 'barniz'
    ? `Barniz al agua para madera (${m2.toFixed(1).replace('.', ',')} m² a ${MANOS} manos)`
    : tipo === 'lasur' ? `Lasur para exterior (${m2.toFixed(1).replace('.', ',')} m² a ${MANOS} manos, también en los cantos)`
    : `Esmalte al agua (${m2.toFixed(1).replace('.', ',')} m² a ${MANOS} manos)${mdf ? '. En MDF da antes una mano de imprimación' : ''}`;
  // Fuera, los tornillos normales se oxidan y manchan la madera: se cambian por inoxidables
  const herrajes = tipo === 'lasur'
    ? diseno.herrajes.map(h => h.material === 'tornillo4x40' ? { ...h, material: 'tornilloInox', nombre: h.nombre.replace('4×40 mm', '4×40 mm inoxidables') } : h)
    : diseno.herrajes;
  return { ...diseno, herrajes: [...herrajes,
    { material: tipo, nombre, cantidad: botes },
    { material: 'lija', nombre: 'Lija de grano 120 y 240 (entre manos)', cantidad: 1 }] };
}

/** Peso del mueble montado, en kg. */
export function pesoMueble(diseno) {
  let kg = 0;
  for (const p of diseno.piezas) {
    const m = MATERIALES[p.material];
    if (!m) continue;
    kg += m.tipo === 'lineal' ? p.cantidad * p.largo / 1000 * m.kgm : p.cantidad * p.largo * p.ancho / 1e6 * m.kgm2;
  }
  return kg;
}

/** Peso de lo que hay que cargar en la tienda y la pieza más larga que va en el coche. */
export function transporte(plan) {
  let kg = 0, largo = 0, sobrante = 0, tableroMasPesado = 0;
  for (const m of plan.materiales) {
    if (!m.prod) continue;
    if (m.tipo === 'lineal') {
      kg += m.barras.length * m.stock / 1000 * m.info.kgm;
      // Los listones los corta la tienda: va a casa el trozo más largo de cada uno
      for (const b of m.barras) { largo = Math.max(largo, ...b.cuts.map(c => c.len)); sobrante = Math.max(sobrante, b.waste); }
    } else {
      const kgT = m.sheet.w * m.sheet.h / 1e6 * m.info.kgm2;
      kg += m.tableros.length * kgT;
      tableroMasPesado = Math.max(tableroMasPesado, kgT);
      for (const t of m.tableros) { largo = Math.max(largo, ...t.placements.map(p => Math.max(p.w, p.h))); sobrante = Math.max(sobrante, sobranteMasLargo(m.sheet, t)); }
    }
  }
  return { kg, largo, sobrante, tableroMasPesado };
}
// El trozo sobrante más largo de un tablero: aproximación por el largo libre del tablero.
function sobranteMasLargo(sheet, t) {
  const usadoX = Math.max(0, ...t.placements.map(p => p.x + p.w));
  const usadoY = Math.max(0, ...t.placements.map(p => p.y + p.h));
  return Math.max(sheet.h - usadoY > 50 ? sheet.w : 0, sheet.w - usadoX > 50 ? sheet.h : 0);
}

export function consejoCoche(largo) {
  if (largo <= 1000) return 'Cabe en el maletero de casi cualquier coche.';
  if (largo <= 1600) return 'Cabe en un turismo con los asientos traseros abatidos.';
  if (largo <= 2000) return 'Necesitas un coche familiar o monovolumen con los asientos abatidos.';
  return 'No cabe en un turismo: pide el envío a casa o una furgoneta.';
}

export const kgTexto = kg => kg < 10 ? `${kg.toFixed(1).replace('.', ',')} kg` : `${Math.round(kg)} kg`;
