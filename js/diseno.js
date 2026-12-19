// Diseño propio (puro, sin DOM): piezas colocadas en 3D con forma y bisel, que se estiran al cambiar las medidas totales.
// Pieza: { n nombre, m material, t eje (grosor del tablero o largo del listón: 'x'|'y'|'z'), x,y,z esquina, dx,dy,dz tamaño (mm),
//          f forma ('recta'|'redondeada'|'chaflan'|'arco'|'curva'), r tamaño de la forma (mm), b canto biselado (0|1) }
import { MATERIALES, letraPieza } from './model.js?v=98';

export const FORMAS = [
  ['recta', 'Recta', 'Rectangular, como sale de la tienda.'],
  ['redondeada', 'Esquinas redondas', 'Las cuatro esquinas redondeadas. Se hacen con caladora y se lijan.'],
  ['chaflan', 'Chaflán', 'Las cuatro esquinas cortadas en diagonal.'],
  ['arco', 'Arco recortado', 'Un arco hacia dentro en un lado: faldones, patas de lateral, zócalos.'],
  ['curva', 'Lado curvo', 'Un lado en curva hacia fuera: cabeceros, respaldos, frentes.'],
];
const FORMA_IDS = FORMAS.map(f => f[0]);
const EJES = ['x', 'y', 'z'];
export const MAX_PIEZAS = 40;

const num = (v, min, max, def) => { v = Number(v); return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : def; };
const esLineal = m => MATERIALES[m]?.tipo === 'lineal';

/** Ejes del plano del tablero (los dos que no son el grosor), en orden x, y, z. */
export const ejesPlano = t => EJES.filter(e => e !== t);

export function radioMaximo(p) {
  const [u, v] = ejesPlano(p.t);
  return Math.min(1000, Math.floor(Math.min(p['d' + u], p['d' + v]) / 2) - 1);
}

/** Deja una pieza dentro de límites y con el grosor o la sección de su material. Nunca lanza. */
export function limpiarPieza(x) {
  const m = typeof x?.m === 'string' && Object.hasOwn(MATERIALES, x.m) ? x.m : 'ply18';
  const t = EJES.includes(x?.t) ? x.t : 'z';
  const p = { n: String(x?.n || 'Pieza').slice(0, 40), m, t,
    x: num(x?.x, -5000, 5000, 0), y: num(x?.y, -5000, 5000, 0), z: num(x?.z, -5000, 5000, 0),
    dx: num(x?.dx, 10, 4000, 300), dy: num(x?.dy, 10, 4000, 300), dz: num(x?.dz, 10, 4000, 300),
    f: FORMA_IDS.includes(x?.f) ? x.f : 'recta', r: num(x?.r, 0, 1000, 0), b: x?.b ? 1 : 0 };
  const mat = MATERIALES[m];
  if (esLineal(m)) { // listón: t es el eje largo; la sección va en los otros dos
    const [a, b] = ejesPlano(t);
    p['d' + a] = mat.seccion[0]; p['d' + b] = mat.seccion[1];
    p.f = 'recta'; p.r = 0;
  } else {
    p['d' + t] = mat.grosor;
    p.r = Math.min(p.r, radioMaximo(p));
  }
  return p;
}
export const limpiarDis = lista => (Array.isArray(lista) ? lista.slice(0, MAX_PIEZAS).map(limpiarPieza) : []);

/** Volumen común de las cajas en mm. Un canto o cara compartida no es un solape.
 * En piezas perfiladas la caja incluye zonas recortadas, así que solo es un indicio. */
export function solapes(dis) {
  const pares = [];
  const perfilada = p => !!(p.b || (p.f !== 'recta' && p.r));
  for (let i = 0; i < dis.length; i++) {
    for (let j = i + 1; j < dis.length; j++) {
      const a = dis[i], b = dis[j];
      const mm = EJES.map(k => Math.min(a[k] + a['d' + k], b[k] + b['d' + k]) - Math.max(a[k], b[k]));
      if (mm.every(n => n > 0)) pares.push({ i, j, mm, posible: perfilada(a) || perfilada(b) });
    }
  }
  return pares;
}

/** Busca sitio para la copia sin alterar las demás piezas. Deja 2 cm de separación. */
export function copiaLibre(dis, p) {
  const ejes = esLineal(p.m) && p.t === 'x' ? ['y', 'x', 'z'] : EJES;
  for (const k of ejes) {
    const largo = 'd' + k;
    for (const dir of [1, -1]) {
      const posiciones = dis.map(q => dir > 0 ? q[k] + q[largo] + 20 : q[k] - p[largo] - 20)
        .filter(v => Math.abs(v) <= 5000 && (v - p[k]) * dir >= p[largo] + 20)
        .sort((a, b) => dir * (a - b));
      for (const v of posiciones) {
        const copia = { ...p, [k]: v };
        if (!dis.some(q => solapes([q, copia]).length)) return copia;
      }
    }
  }
  return null;
}

/** Caja que envuelve todas las piezas. */
export function envolvente(dis) {
  if (!dis.length) return { x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0 };
  const lo = k => Math.min(...dis.map(p => p[k])), hi = k => Math.max(...dis.map(p => p[k] + p['d' + k]));
  return { x0: lo('x'), y0: lo('y'), z0: lo('z'), x1: hi('x'), y1: hi('y'), z1: hi('z') };
}
export const medidasTotales = dis => { const e = envolvente(dis); return { ancho: e.x1 - e.x0, fondo: e.y1 - e.y0, alto: e.z1 - e.z0 }; };

/**
 * Estira el diseño a unas medidas totales como lo haría un carpintero: las piezas largas en un eje (≥ 40 % del total)
 * crecen lo que crece el mueble; las que tocan el lado lejano se desplazan; las del medio se reparten en proporción.
 * Grosores y secciones no cambian.
 */
export function estirar(dis, { ancho, fondo, alto }) {
  const e = envolvente(dis);
  const nuevo = { x: ancho, y: fondo, z: alto };
  return dis.map(p0 => {
    const p = { ...p0 };
    for (const k of EJES) {
      const min = e[k + '0'], viejo = e[k + '1'] - min, D = (nuevo[k] || viejo) - viejo;
      if (!D || viejo <= 0) continue;
      const fijo = esLineal(p.m) ? k !== p.t : k === p.t; // grosor o sección
      const s0 = p[k], len = p['d' + k], tocaMin = s0 <= min + 1, tocaMax = s0 + len >= min + viejo - 1;
      if (!fijo && len >= 0.4 * viejo) p['d' + k] = Math.max(10, len + D);
      else if (tocaMax && !tocaMin) p[k] = s0 + D;
      else if (!tocaMin) p[k] = Math.round(min + (s0 + len / 2 - min) * (viejo + D) / viejo - len / 2);
    }
    return p;
  });
}

/** Contorno de la cara de un tablero (coordenadas u, v del plano, en mm), según su forma. */
export function perfil(f, r, U, V) {
  const arco = (cx, cy, rad, a0, a1, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)]; });
  r = Math.max(0, Math.min(r, Math.min(U, V) / 2 - 1));
  if (!r || f === 'recta') return [[0, 0], [U, 0], [U, V], [0, V]];
  const P = Math.PI;
  if (f === 'redondeada') return [...arco(r, r, r, P, 1.5 * P), ...arco(U - r, r, r, 1.5 * P, 2 * P), ...arco(U - r, V - r, r, 0, 0.5 * P), ...arco(r, V - r, r, 0.5 * P, P)];
  if (f === 'chaflan') return [[r, 0], [U - r, 0], [U, r], [U, V - r], [U - r, V], [r, V], [0, V - r], [0, r]];
  if (f === 'arco') { // arco hacia dentro en el lado v = 0, de un 70 % del largo
    const w = U * 0.35, n = 10;
    const pts = Array.from({ length: n + 1 }, (_, i) => { const s = -1 + 2 * i / n; return [U / 2 + s * w, r * (1 - s * s)]; });
    return [[0, 0], ...pts, [U, 0], [U, V], [0, V]];
  }
  if (f === 'curva') { // el lado v = V en curva: en las puntas queda r más bajo
    const n = 12;
    const pts = Array.from({ length: n + 1 }, (_, i) => { const s = 1 - 2 * i / n; return [U / 2 + s * U / 2, V - r * s * s]; });
    return [[0, 0], [U, 0], ...pts];
  }
  return [[0, 0], [U, 0], [U, V], [0, V]];
}

const cm = mm => `${String(Math.round(mm) / 10).replace('.', ',')} cm`;
function notaForma(p) {
  const t = [];
  if (p.f === 'redondeada' && p.r) t.push(`esquinas redondeadas de ${cm(p.r)} de radio`);
  if (p.f === 'chaflan' && p.r) t.push(`chaflán de ${cm(p.r)} en las esquinas`);
  if (p.f === 'arco' && p.r) t.push(`arco recortado de ${cm(p.r)} de hondo en un lado`);
  if (p.f === 'curva' && p.r) t.push(`un lado en curva (${cm(p.r)} más bajo en las puntas)`);
  if (p.b) t.push('canto biselado a 45°');
  return t.join('; ');
}

/** Plantilla «Diseño propio»: de las piezas colocadas a piezas de corte, herrajes, dibujo y pasos. */
export function disenoPropio(prm) {
  const avisos = [];
  const base = limpiarDis(prm.dis);
  const dis = base.length ? estirar(base, prm) : [];
  if (!dis.length) avisos.push('Añade al menos una pieza en el editor.');
  // Piezas de corte: las iguales se agrupan
  const grupos = new Map();
  const cajas = [];
  for (const p of dis) {
    const lineal = esLineal(p.m);
    const [u, v] = ejesPlano(p.t);
    const largo = lineal ? p['d' + p.t] : Math.max(p['d' + u], p['d' + v]);
    const ancho = lineal ? undefined : Math.min(p['d' + u], p['d' + v]);
    const clave = [p.m, largo, ancho, p.f, p.r, p.b].join('|');
    if (!grupos.has(clave)) grupos.set(clave, { nombres: [], material: p.m, largo, ancho, nota: notaForma(p), cantidad: 0 });
    const g = grupos.get(clave); g.cantidad++; if (!g.nombres.includes(p.n)) g.nombres.push(p.n);
    cajas.push({ x: p.x, y: p.y, z: p.z, dx: p.dx, dy: p.dy, dz: p.dz, mat: p.m, clave, forma: !lineal && ((p.f !== 'recta' && p.r) || p.b) ? { f: p.f, r: p.r, t: p.t, b: p.b } : null });
  }
  const claves = [...grupos.keys()];
  const piezas = [...grupos.values()].map((g, i) => ({ id: letraPieza(i), nombre: g.nombres.slice(0, 2).join(' / '), material: g.material, cantidad: g.cantidad,
    largo: g.largo, ancho: g.ancho, nota: g.nota, rotate: !MATERIALES[g.material].veta }));
  for (const c of cajas) { c.id = piezas[claves.indexOf(c.clave)].id; delete c.clave; }
  if (piezas.some(x => /redonde|arco|curva/.test(x.nota))) avisos.push('Las curvas no las corta la tienda: pide el rectángulo cortado y haz la curva en casa con caladora; luego lija.');

  // Herrajes: tornillos y cola según las uniones (piezas que se tocan)
  let uniones = 0;
  const toca = (a, b) => EJES.every(k => a[k] <= b[k] + b['d' + k] + 1 && b[k] <= a[k] + a['d' + k] + 1);
  for (let i = 0; i < dis.length; i++) for (let j = i + 1; j < dis.length; j++) if (toca(dis[i], dis[j])) uniones++;
  const hayListon = dis.some(p => esLineal(p.m));
  const herrajes = dis.length > 1 ? [
    { material: hayListon ? 'tornillo6x80' : 'tornillo4x40', nombre: `Tornillos para madera ${hayListon ? '6×80' : '4×40'} mm`, cantidad: Math.max(4, Math.ceil(uniones * 3 * 1.1)) },
    { material: 'cola', nombre: 'Cola blanca para madera', cantidad: 1 },
  ] : [];

  // Pasos: primero dar forma, luego montar de abajo arriba
  const pasos = [];
  const conForma = piezas.filter(x => x.nota);
  if (conForma.length) pasos.push(`Antes de montar, da forma a: ${conForma.map(x => `${x.nombre} (${x.id}), ${x.nota}`).join('; ')}. Marca con una plantilla de cartón, corta con caladora y lija.`);
  const niveles = [...new Set(cajas.map(c => c.z))].sort((a, b) => a - b);
  const suelo = niveles[0];
  for (const z of niveles) {
    const ids = [...new Set(cajas.filter(c => c.z === z).map(c => c.id))];

    const nombres = ids.map(id => {
      const grupo = cajas.filter(c => c.z === z && c.id === id);
      const nombre = piezas.find(p => p.id === id).nombre;
      return `${nombre} (${id}) ×${grupo.length}`;
    });
    pasos.push(`${z === suelo ? 'Empieza por' : 'Coloca'} ${nombres.join(', ')}${z > suelo ? ` a ${cm(z - suelo)} del suelo` : ''}. Encola, comprueba la escuadra y atornilla con agujero guía.`);
  }
  if (dis.length) pasos.push('Repasa las aristas con lija de grano 120 y da el acabado.');

  const t = medidasTotales(dis);
  return { piezas, herrajes, avisos, cajas, pasos, cifras: [[`${Math.round(t.ancho / 10)}×${Math.round(t.fondo / 10)}×${Math.round(t.alto / 10)}`, 'cm (ancho, fondo, alto)'], [`${dis.length}`, 'piezas']] };
}

// ---------- Piezas para añadir y diseños de partida ----------
/** Pieza nueva de un tipo, colocada en el hueco del mueble que ya hay. */
export function piezaNueva(tipo, dis) {
  const hay = dis.length > 0, e = envolvente(dis);
  const W = hay ? e.x1 - e.x0 : 800, D = hay ? e.y1 - e.y0 : 400, H = hay ? e.z1 - e.z0 : 800;
  const x0 = e.x0, y0 = e.y0, z0 = e.z0;
  const T = {
    balda: { n: 'Balda', m: 'ply18', t: 'z', x: x0, y: y0, z: z0 + Math.round(H / 2), dx: W, dy: D },
    tapa: { n: 'Tapa', m: 'ply18', t: 'z', x: x0, y: y0, z: hay ? e.z1 : 0, dx: W, dy: D },
    lateral: { n: 'Lateral', m: 'ply18', t: 'x', x: hay ? e.x1 : 0, y: y0, z: z0, dy: D, dz: H },
    trasera: { n: 'Trasera', m: 'ply18', t: 'y', x: x0, y: hay ? e.y1 : 0, z: z0, dx: W, dz: H },
    frente: { n: 'Frente', m: 'ply18', t: 'y', x: x0, y: y0 - 18, z: z0, dx: W, dz: Math.round(H / 3) },
    pata: { n: 'Pata', m: 'pata70', t: 'z', x: x0, y: y0, z: z0, dz: H },
    travesano: { n: 'Travesaño', m: 'trav45', t: 'x', x: x0, y: y0, z: z0 + Math.round(H / 2), dx: W },
  }[tipo] || { n: 'Pieza', m: 'ply18', t: 'z', x: x0, y: y0, z: hay ? e.z1 : 0, dx: W, dy: D };
  return limpiarPieza(T);
}

/** Diseños de partida: así nadie empieza con la pantalla en blanco. */
export const INICIOS = {
  caja: { nombre: 'Mueble de caja', dis: [
    { n: 'Lateral', m: 'ply18', t: 'x', x: 0, y: 0, z: 0, dy: 400, dz: 800 },
    { n: 'Lateral', m: 'ply18', t: 'x', x: 782, y: 0, z: 0, dy: 400, dz: 800 },
    { n: 'Base', m: 'ply18', t: 'z', x: 18, y: 0, z: 0, dx: 764, dy: 400 },
    { n: 'Tapa', m: 'ply18', t: 'z', x: 0, y: 0, z: 800, dx: 800, dy: 400, f: 'redondeada', r: 30 },
    { n: 'Balda', m: 'ply18', t: 'z', x: 18, y: 0, z: 400, dx: 764, dy: 382 },
    { n: 'Trasera', m: 'ply3', t: 'y', x: 18, y: 397, z: 18, dx: 764, dz: 782 },
  ] },
  mesa: { nombre: 'Mesa de patas', dis: [
    { n: 'Tablero', m: 'pino18', t: 'z', x: 0, y: 0, z: 730, dx: 1200, dy: 700, f: 'redondeada', r: 40, b: 1 },
    { n: 'Pata', m: 'pata70', t: 'z', x: 50, y: 50, z: 0, dz: 730 }, { n: 'Pata', m: 'pata70', t: 'z', x: 1080, y: 50, z: 0, dz: 730 },
    { n: 'Pata', m: 'pata70', t: 'z', x: 50, y: 580, z: 0, dz: 730 }, { n: 'Pata', m: 'pata70', t: 'z', x: 1080, y: 580, z: 0, dz: 730 },
    { n: 'Faldón', m: 'pino18', t: 'y', x: 120, y: 60, z: 630, dx: 960, dz: 100, f: 'arco', r: 40 },
    { n: 'Faldón', m: 'pino18', t: 'y', x: 120, y: 622, z: 630, dx: 960, dz: 100, f: 'arco', r: 40 },
  ] },
  banqueta: { nombre: 'Banqueta', dis: [
    { n: 'Asiento', m: 'pino18', t: 'z', x: 0, y: 0, z: 432, dx: 900, dy: 300, f: 'redondeada', r: 60, b: 1 },
    { n: 'Lateral', m: 'pino18', t: 'x', x: 60, y: 20, z: 0, dy: 260, dz: 432, f: 'arco', r: 120 },
    { n: 'Lateral', m: 'pino18', t: 'x', x: 822, y: 20, z: 0, dy: 260, dz: 432, f: 'arco', r: 120 },
    { n: 'Travesaño', m: 'pino18', t: 'y', x: 78, y: 140, z: 300, dx: 744, dz: 100, f: 'curva', r: 30 },
  ] },
  vacio: { nombre: 'Desde cero', dis: [{ n: 'Tablero', m: 'ply18', t: 'z', x: 0, y: 0, z: 0, dx: 800, dy: 400 }] },
};

// ---------- Enlace compacto ----------
const CAMPOS = ['n', 'm', 't', 'x', 'y', 'z', 'dx', 'dy', 'dz', 'f', 'r', 'b'];
export const compactar = dis => dis.map(p => CAMPOS.map(k => p[k]));
export const expandir = filas => (Array.isArray(filas) ? filas.slice(0, MAX_PIEZAS).filter(Array.isArray).map(f => limpiarPieza(Object.fromEntries(CAMPOS.map((k, i) => [k, f[i]])))) : []);

// ---------- Encajar (imán) ----------
/**
 * Acerca una pieza a las demás: en cada eje pedido, si un canto suyo queda a menos de `umbral` mm de un canto de otra pieza
 * (o del suelo en z), se pega a él. Devuelve la pieza nueva y en qué ejes encajó. No cambia medidas.
 */
export function encajar(p, otras, ejes = EJES, umbral = 40) {
  const q = { ...p }, pegado = [];
  for (const k of ejes) {
    const d = 'd' + k, bordes = otras.flatMap(o => [o[k], o[k] + o[d]]);
    if (k === 'z') bordes.push(0);
    let mejor = null;
    for (const b of bordes) for (const mov of [b - p[k], b - (p[k] + p[d])]) if (Math.abs(mov) <= umbral && (mejor === null || Math.abs(mov) < Math.abs(mejor))) mejor = mov;
    if (mejor !== null) { q[k] = p[k] + mejor; pegado.push(k); }
  }
  return { pieza: q, pegado };
}

/** Parte la pieza i en dos mitades (la segunda va justo a continuación). Con stock {largo, ancho} del material de la tienda,
 * corta por el lado que más se pasa; sin él, por el más largo. Devuelve false si no se puede. */
export function partir(dis, i, stock = null) {
  const p = dis[i];
  if (!p || dis.length >= MAX_PIEZAS) return false;
  let k = p.t;
  if (!esLineal(p.m)) {
    const [u, v] = ejesPlano(p.t), mayor = p['d' + u] >= p['d' + v] ? u : v, menor = mayor === u ? v : u;
    const L = Math.max(stock?.largo || 1, stock?.ancho || 1), W = Math.min(stock?.largo || 1, stock?.ancho || 1);
    k = stock && p['d' + menor] / W > p['d' + mayor] / L ? menor : mayor;
  }
  const L = p['d' + k], a = Math.floor(L / 2);
  if (a < 10) return false;
  // «Tablero» → «Tablero (1)» y «(2)»; «Tablero (1)» → «Tablero (1.1)» y «(1.2)»
  const mm = String(p.n || 'Pieza').match(/^(.*) \((\d+(?:\.\d+)*)\)$/);
  const base = (mm ? mm[1] : String(p.n || 'Pieza')).slice(0, 30), pre = mm ? mm[2] + '.' : '';
  const q = { ...p, n: `${base} (${pre}2)`, ['d' + k]: L - a, [k]: p[k] + a, f: 'recta', r: 0 };
  Object.assign(p, { n: `${base} (${pre}1)`, ['d' + k]: a, f: 'recta', r: 0 });
  dis.splice(i + 1, 0, limpiarPieza(q));
  dis[i] = limpiarPieza(p);
  return true;
}

/** ¿Sale la pieza de un tablero o listón de la tienda? (sin contar la veta) */
export function cabe(p, stock) {
  if (!stock) return true;
  if (esLineal(p.m)) return p['d' + p.t] <= stock.largo;
  const [u, v] = ejesPlano(p.t), a = Math.max(p['d' + u], p['d' + v]), b = Math.min(p['d' + u], p['d' + v]);
  return a <= Math.max(stock.largo, stock.ancho || 0) && b <= Math.min(stock.largo, stock.ancho || stock.largo);
}

/** Parte, hasta que quepan, todas las piezas de un material que no salen del stock. Devuelve cuántos cortes hizo. */
export function partirHastaCaber(dis, mat, stock) {
  let n = 0;
  while (dis.length < MAX_PIEZAS) {
    let hubo = false;
    for (let i = dis.length - 1; i >= 0; i--) if (dis[i].m === mat && !cabe(dis[i], stock) && partir(dis, i, stock)) { n++; hubo = true; }
    if (!hubo) break;
  }
  return n;
}
