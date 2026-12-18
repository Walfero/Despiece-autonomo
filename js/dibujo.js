// Dibujos SVG: vista 3D del mueble, tableros y listones con sus cortes.
import { perfil, ejesPlano } from './diseno.js?v=55';

const COLORES = {
  A: '#d6a86c', B: '#e3bf8a', C: '#e3bf8a', D: '#ecd3a4', E: '#c49a5c', R: '#55595e',
  F: '#efd9b0', P: '#efd9b0', Z: '#c9a46e', T: '#b99668', L: '#e3bf8a', S: '#d9bd8f', M: '#d6a86c',
};
const sombra = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
};
/** Color y textura según el material de la pieza (c.mat); sin material, el color de su letra. */
const MATERIAL = {
  pata70: { color: '#e4c48f', veta: '#b98a4e' }, trav45: { color: '#e4c48f', veta: '#b98a4e' }, pino18: { color: '#e9cc98', veta: '#bf9358' },
  ply18: { color: '#ead6ad', veta: '#c9a978', capas: true }, ply3: { color: '#d9c29a', veta: '#b8996a' },
  mel16: { color: '#f3f1ec' }, mdf16: { color: '#cfae84' }, osb15: { color: '#d9ad6a', astillas: '#a8763a' },
  rueda: { color: '#4a4d52' },
};
const aspecto = c => MATERIAL[c.mat] || { color: COLORES[c.id] || '#d9c4a0' };

/** Tirador en la cara de delante de frentes de cajón (F) y puertas (P) de los muebles de cuerpo. */
function tirador(c, midX, P, pt) {
  if (!['F', 'P'].includes(c.id) || c.dy > 40 || c.dx < 120 || c.dz < 80) return '';
  const y = c.y - 1;
  let a, b;
  if (c.id === 'F' || c.dz < c.dx * 0.6) { // cajón o tapa baja: barra horizontal centrada arriba
    const zc = c.z + c.dz * 0.68, l = Math.min(160, c.dx * 0.35);
    a = [c.x + c.dx / 2 - l / 2, y, zc]; b = [c.x + c.dx / 2 + l / 2, y, zc];
  } else { // puerta: barra vertical junto al canto que abre
    const xc = c.x + c.dx / 2 < midX ? c.x + c.dx - 45 : c.x + 45, zc = c.z + c.dz * 0.55, l = Math.min(180, c.dz * 0.2);
    a = [xc, y, zc - l / 2]; b = [xc, y, zc + l / 2];
  }
  return `<path d="M${pt(P(...a))}L${pt(P(...b))}" stroke="#5b5e63" stroke-width="7" stroke-linecap="round"/>`;
}

/** Vetas (líneas suaves a lo largo de la pieza) o astillas de OSB sobre una cara visible. k: 0 arriba, 1 delante, 2 derecha. */
function textura(c, k, ap, P, pt, tex) {
  if (!ap.veta && !ap.astillas) return '';
  const { x, y, z } = c;
  // Ejes de la cara: [origen, eje u, eje v]
  let [o, u, v] = tex;
  const lu = Math.hypot(...u), lv = Math.hypot(...v);
  if (Math.min(lu, lv) < 30) return '';
  if (lv > lu) [u, v] = [v, u];
  const en = (a, b) => P(o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b);
  const out = [];
  if (ap.astillas) {
    let s = (Math.round(x * 7 + y * 13 + z * 3 + k) >>> 0) % 997 + 1;
    const azar = () => (s = (s * 48271) % 2147483647) / 2147483647;
    const n = Math.min(40, Math.round(lu * Math.min(lu, lv) / 9000));
    for (let i = 0; i < n; i++) { const a = azar() * 0.9 + 0.05, b = azar() * 0.9 + 0.05, l = 0.04 + azar() * 0.05; out.push(`M${pt(en(a, b))}L${pt(en(Math.min(0.98, a + l), Math.min(0.98, b + l * (azar() - 0.5))))}`); }
    return `<path d="${out.join('')}" stroke="${ap.astillas}" stroke-width="2.2" stroke-linecap="round" opacity="0.55" fill="none"/>`;
  }
  const lineas = Math.min(5, Math.max(2, Math.round(Math.hypot(...v) / 60)));
  for (let i = 1; i <= lineas; i++) {
    const b = (i - 0.3 + 0.25 * Math.sin(i * 2.3 + x)) / (lineas + 0.4);
    out.push(`M${pt(en(0.04, b))}Q${pt(en(0.5, b + 0.06 * Math.sin(i + y)))} ${pt(en(0.96, b))}`);
  }
  return `<path d="${out.join('')}" stroke="${ap.veta}" stroke-width="1.3" opacity="0.45" fill="none"/>`;
}

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/** Proyección axonométrica común: V = dirección hacia la cámara, P(x,y,z) → [px, py]. */
function camara(giro = 0) {
  const a = Math.atan2(-1, 0.75) + giro;
  const v = [1.25 * Math.cos(a), 1.25 * Math.sin(a), 0.75];
  const nv = Math.hypot(...v);
  const V = v.map(c => c / nv);
  let r = [-v[1], v[0], 0];
  const nr = Math.hypot(...r); r = r.map(c => c / nr);
  let u = [V[1] * r[2] - V[2] * r[1], V[2] * r[0] - V[0] * r[2], V[0] * r[1] - V[1] * r[0]];
  if (u[2] < 0) u = u.map(c => -c);
  const P = (x, y, z) => [x * r[0] + y * r[1] + z * r[2], -(x * u[0] + y * u[1] + z * u[2])];
  return { V, P };
}

/** Cámara en uso: la cambia vista3D con su giro; las caras visibles dependen de ella. */
let CAM = camara();

const profundidad = (c, V) => (c.x + c.dx / 2) * V[0] + (c.y + c.dy / 2) * V[1] + (c.z + c.dz / 2) * V[2];

/** Orden de pintado (índices de lejos a cerca): a delante de b si están separados en algún eje y a está más cerca de la cámara. */
function ordenPintado(cajas, V) {
  const sx = V[0] >= 0 ? 1 : -1, sy = V[1] < 0 ? 1 : -1; // de qué lado mira la cámara
  const detras = (a0, b0) => { // true si a está detrás de b
    const [a, b] = [a0, b0].map(c => ({ ...c, x: sx > 0 ? c.x : -c.x - c.dx, y: sy > 0 ? c.y : -c.y - c.dy }));
    if (a.x + a.dx <= b.x) return true;
    if (b.x + b.dx <= a.x) return false;
    if (a.y >= b.y + b.dy) return true;
    if (b.y >= a.y + a.dy) return false;
    if (a.z + a.dz <= b.z) return true;
    if (b.z + b.dz <= a.z) return false;
    return null;
  };
  const n = cajas.length;
  const entra = new Array(n).fill(0), sale = cajas.map(() => []);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (i !== j && detras(cajas[i], cajas[j]) === true) { sale[i].push(j); entra[j]++; }
  }
  const prof = c => profundidad(c, V);
  const orden = [];
  const listos = cajas.map((_, i) => i).filter(i => entra[i] === 0);
  while (orden.length < n) {
    if (!listos.length) { // ciclo: cogemos el más lejano que quede
      const resto = cajas.map((_, i) => i).filter(i => !orden.includes(i));
      resto.sort((a, b) => prof(cajas[a]) - prof(cajas[b]));
      listos.push(resto[0]); entra[resto[0]] = 0;
    }
    listos.sort((a, b) => prof(cajas[a]) - prof(cajas[b]));
    const i = listos.shift();
    if (orden.includes(i)) continue;
    orden.push(i);
    for (const j of sale[i]) if (--entra[j] === 0) listos.push(j);
  }
  return orden;
}

/** Las tres caras visibles (arriba, delante, derecha) de una caja, con su factor de luz. */
const carasVisibles = c => (c.forma ? carasPrisma(c) : carasCaja(c));
const carasCaja = ({ x, y, z, dx, dy, dz }) => {
  const V = CAM.V, yc = V[1] < 0 ? y : y + dy, xc = V[0] >= 0 ? x + dx : x;
  return [
    { pts: [[x, y, z + dz], [x + dx, y, z + dz], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]], f: 1.08, tex: [[x, y, z + dz], [dx, 0, 0], [0, dy, 0]] },
    { pts: [[x, yc, z], [x + dx, yc, z], [x + dx, yc, z + dz], [x, yc, z + dz]], f: V[1] < 0 ? 0.92 : 0.8, tex: [[x, yc, z], [dx, 0, 0], [0, 0, dz]], delante: V[1] < 0 },
    { pts: [[xc, y, z], [xc, y + dy, z], [xc, y + dy, z + dz], [xc, y, z + dz]], f: V[0] >= 0 ? 0.75 : 0.86, tex: [[xc, y, z], [0, dy, 0], [0, 0, dz]] },
  ];
};

/**
 * Pieza con forma (diseño propio): el contorno de su cara extruido en su grosor. Se ven los cantos que miran a la cámara
 * (de lejos a cerca) y la cara de delante; con bisel, un reborde más claro en esa cara.
 */
function carasPrisma(c) {
  const V = CAM.V, I = { x: 0, y: 1, z: 2 };
  const { f, r, t, b } = c.forma, [u, v] = ejesPlano(t), U = c['d' + u], W = c['d' + v], G = c['d' + t];
  let pr = perfil(f, r, U, W);
  const area = pr.reduce((s, p, i) => { const q = pr[(i + 1) % pr.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (area < 0) pr = pr.slice().reverse();
  const a3 = (pu, pv, w) => { const q = { x: c.x, y: c.y, z: c.z }; q[u] += pu; q[v] += pv; q[t] += w; return [q.x, q.y, q.z]; };
  const dot = q => q[0] * V[0] + q[1] * V[1] + q[2] * V[2];
  const tapa = V[I[t]] > 0 ? G : 0;
  const lados = [];
  pr.forEach((p, i) => {
    const q = pr[(i + 1) % pr.length], du = q[0] - p[0], dv = q[1] - p[1], L = Math.hypot(du, dv) || 1;
    const n = [0, 0, 0]; n[I[u]] = dv / L; n[I[v]] = -du / L;
    const nv = dot(n);
    if (nv <= 0.001) return;
    const pts = [a3(p[0], p[1], 0), a3(q[0], q[1], 0), a3(q[0], q[1], G), a3(p[0], p[1], G)];
    lados.push({ pts, f: 0.72 + 0.3 * nv, prof: pts.reduce((s, x) => s + dot(x), 0) / 4, sin: true });
  });
  lados.sort((a, b2) => a.prof - b2.prof);
  const fCara = { z: 1.08, y: 0.92, x: 0.75 }[t];
  const caras = [...lados, { pts: pr.map(p => a3(p[0], p[1], tapa)), f: fCara, sin: true }];
  if (b) { // bisel: reborde de la cara hacia dentro
    const cx = pr.reduce((s, p) => s + p[0], 0) / pr.length, cy = pr.reduce((s, p) => s + p[1], 0) / pr.length;
    const k = Math.max(0.5, 1 - 2 * Math.min(G, 14) / Math.min(U, W));
    caras.push({ pts: pr.map(p => a3(cx + (p[0] - cx) * k, cy + (p[1] - cy) * k, tapa)), f: fCara * 1.07, sin: true });
  }
  return caras;
}

/** Vista 3D (axonométrica) de un conjunto de cajas. Caras visibles: +x, -y, +z. `resaltar` = id de pieza o lista de ids. */
export function vista3D(cajas, { resaltar = null, etiqueta = 'Dibujo 3D del mueble', decorativo = false, giro = 0, indices = false, atenuar = 0.25, textoResalte = '', cotas = false } = {}) {
  const rs = Array.isArray(resaltar) ? (resaltar.length ? resaltar : null) : resaltar;
  const lista = rs ? [].concat(rs) : null;
  CAM = camara(giro);
  const { V, P } = CAM;
  const n = cajas.length;
  const orden = ordenPintado(cajas, V);

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const polys = [];
  const pt = p => p.map(v => v.toFixed(1)).join(',');
  // Sombra en el suelo: la planta del mueble, un poco desplazada
  if (n && !lista) {
    const lo = k => Math.min(...cajas.map(c => c[k])), hi = k => Math.max(...cajas.map(c => c[k] + c['d' + k]));
    const [x0, x1, y0, y1, z0] = [lo('x'), hi('x'), lo('y'), hi('y'), lo('z')];
    const e = Math.max(x1 - x0, y1 - y0) * 0.04;
    const sx = V[0] >= 0 ? 1 : -1, sy = V[1] < 0 ? 1 : -1; // la sombra cae hacia atrás y a la derecha de la vista
    const pts = [[x0 - e, y0 + e, z0], [x1 + e * 2, y0 + e, z0], [x1 + e * 2, y1 + e * 3, z0], [x0 - e, y1 + e * 3, z0]]
      .map(([qx, qy, qz]) => P(sx > 0 ? qx : x0 + x1 - qx, sy > 0 ? qy : y0 + y1 - qy, qz));
    polys.push(`<polygon points="${pts.map(pt).join(' ')}" fill="#2a2118" opacity="0.1"/>`);
  }
  const midX = n ? (Math.min(...cajas.map(c => c.x)) + Math.max(...cajas.map(c => c.x + c.dx))) / 2 : 0;
  for (const i of orden) {
    const c = cajas[i];
    const ap = aspecto(c);
    const op = lista && !lista.includes(c.id) ? atenuar : 1, marcada = lista && atenuar > 0.25 && lista.includes(c.id);
    carasVisibles(c).forEach((cara, k) => {
      const pts = cara.pts.map(p => P(...p));
      for (const [px, py] of pts) { minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py); }
      polys.push(`<g opacity="${op}"${indices ? ` data-pieza="${i}"` : ''}><polygon points="${pts.map(pt).join(' ')}" fill="${sombra(ap.color, cara.f)}" stroke="${marcada ? '#c2410c' : sombra(ap.color, 0.5)}" stroke-width="${marcada ? 4 : 1.4}" stroke-linejoin="round"/>${cara.sin ? '' : textura(c, k, ap, P, pt, cara.tex)}${cara.delante && !('forma' in c) ? tirador(c, midX, P, pt) : ''}</g>`);
    });
  }
  // Cotas: ancho por delante, fondo por el lado que se ve y alto por la esquina izquierda, en cm
  if (cotas && n) {
    const lo = k => Math.min(...cajas.map(c => c[k])), hi = k => Math.max(...cajas.map(c => c[k] + c['d' + k]));
    const [x0, x1, y0, y1, z0, z1] = [lo('x'), hi('x'), lo('y'), hi('y'), lo('z'), hi('z')];
    const tam = Math.max(x1 - x0, y1 - y0, z1 - z0), off = tam * 0.08, fs = Math.max(36, tam * 0.065);
    const yf = V[1] < 0 ? y0 : y1, sy = V[1] < 0 ? -1 : 1, xr = V[0] >= 0 ? x1 : x0, sx = V[0] >= 0 ? 1 : -1, xl = V[0] >= 0 ? x0 : x1;
    const cota = (a, b, texto) => {
      const A = P(...a), B = P(...b);
      for (const [px, py] of [A, B]) { minX = Math.min(minX, px - fs); maxX = Math.max(maxX, px + fs); minY = Math.min(minY, py - fs); maxY = Math.max(maxY, py + fs); }
      const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, ancho = texto.length * fs * 0.62 + fs * 0.5;
      minX = Math.min(minX, mx - ancho / 2); maxX = Math.max(maxX, mx + ancho / 2);
      polys.push(`<g class="cota"><line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="#b3361b" stroke-width="${(fs * 0.08).toFixed(1)}"/>`
        + [A, B].map(([px, py]) => `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(fs * 0.14).toFixed(1)}" fill="#b3361b"/>`).join('')
        + `<rect x="${(mx - ancho / 2).toFixed(1)}" y="${(my - fs * 0.62).toFixed(1)}" width="${ancho.toFixed(1)}" height="${(fs * 1.24).toFixed(1)}" rx="${(fs * 0.25).toFixed(1)}" fill="#fff" stroke="#b3361b" stroke-width="${(fs * 0.06).toFixed(1)}"/>`
        + `<text x="${mx.toFixed(1)}" y="${(my + fs * 0.36).toFixed(1)}" font-size="${fs.toFixed(0)}" font-weight="700" text-anchor="middle" fill="#7a2410" font-family="system-ui, sans-serif">${texto}</text></g>`);
    };
    const cm = v => `${String(Math.round(v / 5) / 2).replace('.', ',')} cm`;
    cota([x0, yf + sy * off, z0], [x1, yf + sy * off, z0], cm(x1 - x0));
    cota([xr + sx * off, y0, z0], [xr + sx * off, y1, z0], cm(y1 - y0));
    cota([xl - sx * off, yf, z0], [xl - sx * off, yf, z1], cm(z1 - z0));
  }
  // Medidas generales y número de piezas para quien no ve el dibujo
  const ext = (k, d) => Math.max(...cajas.map(c => c[k] + c[d])) - Math.min(...cajas.map(c => c[k]));
  const medidas = cajas.length ? `. Mide ${[ext('x', 'dx'), ext('y', 'dy'), ext('z', 'dz')].map(v => Math.round(v / 10)).join(' × ')} cm (ancho, fondo, alto) y tiene ${n} ${n === 1 ? 'pieza' : 'piezas'}` : '';
  const m = 30;
  const w = maxX - minX + 2 * m, h = maxY - minY + 2 * m;
  return `<svg viewBox="${(minX - m).toFixed(0)} ${(minY - m).toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}" ${decorativo ? 'aria-hidden="true" focusable="false"' : `role="img" aria-label="${esc(etiqueta)}${medidas}${textoResalte ? `. ${esc(textoResalte)}` : lista ? `. ${lista.length > 1 ? 'Piezas' : 'Pieza'} ${esc(lista.join(', '))} resaltada${lista.length > 1 ? 's' : ''}` : ''}"`} class="vista3d">${polys.join('')}</svg>`;
}

const PALETA = ['#f2d4a7', '#cfe3c4', '#f6c9b6', '#c9dbef', '#eadbb4', '#dccbe8', '#f0e1a0', '#c5e6e0'];
const colorPieza = id => PALETA[(id.charCodeAt(0) - 65) % PALETA.length];

/** Tablero con las piezas colocadas. Largo del tablero en horizontal. */
let nPatron = 0;
export function dibujoTablero(sheet, placements, { kerf = 4, veta = false } = {}) {
  const pid = `rayado${++nPatron}`, vid = `veta${nPatron}`;
  const pad = 8;
  const W = sheet.w, H = sheet.h;
  const s = [];
  s.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="url(#${pid})" stroke="#6b5640" stroke-width="6"/>`);
  for (const p of placements) {
    const fs = Math.max(40, Math.min(150, Math.min(p.w, p.h) / 3));
    s.push(`<g><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="${colorPieza(p.id)}" stroke="#6b5640" stroke-width="4"/>`);
    // Madera maciza: la veta va a lo largo del tablero y las piezas no se giran
    if (veta) s.push(`<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="url(#${vid})" pointer-events="none"/>`);
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    const dims = `${p.rotated ? p.h : p.w}×${p.rotated ? p.w : p.h}`;
    const vertical = p.h > p.w * 1.6 && p.w < 350;
    const tr = vertical ? ` transform="rotate(-90 ${cx} ${cy})"` : '';
    const caben = (vertical ? p.h : p.w) > fs * 4;
    s.push(`<text x="${cx}" y="${cy - (caben ? fs * 0.15 : -fs * 0.35)}" font-size="${fs}" text-anchor="middle" font-weight="700" fill="#3b2b1a"${tr}>${esc(p.label)}</text>`);
    if (caben && Math.min(p.w, p.h) > fs * 2.2)
      s.push(`<text x="${cx}" y="${cy + fs * 0.95}" font-size="${fs * 0.72}" text-anchor="middle" fill="#3b2b1a"${tr}>${dims}</text>`);
    s.push('</g>');
  }
  return `<svg viewBox="${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}" class="tablero${veta ? ' tablero--veta' : ''}" role="img" aria-label="Plano de corte${veta ? ' (la veta va a lo largo del tablero)' : ''}: ${esc(placements.map(p => `${p.label} ${p.rotated ? p.h : p.w}×${p.rotated ? p.w : p.h} mm`).join(', '))}">
  <defs>${veta ? `<pattern id="${vid}" width="900" height="150" patternUnits="userSpaceOnUse"><path d="M0 30 C220 10 450 55 680 28 S900 34 900 30 M0 95 C180 118 420 76 640 100 S840 90 900 95 M0 132 C300 122 560 146 900 132" stroke="#8a5a2b" stroke-width="9" fill="none" opacity="0.38"/></pattern>` : ''}<pattern id="${pid}" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
  <rect width="40" height="40" fill="#efe7da"/><line x1="0" y1="0" x2="0" y2="40" stroke="#d3c4ad" stroke-width="12"/></pattern></defs>
  ${s.join('')}</svg>`;
}

/** Listón con sus cortes (HTML, para que el texto no se deforme). */
export function dibujoListon(stock, cuts) {
  const pct = v => (100 * v / stock).toFixed(3) + '%';
  const partes = cuts.map(c =>
    `<span class="trozo" style="left:${pct(c.start)};width:${pct(c.len)};background:${colorPieza(c.id)}" title="${esc(c.label)}: ${c.len} mm">${c.len > stock * 0.07 ? esc(c.label) : ''}</span>`);
  return `<div class="liston" role="img" aria-label="Plano de corte del listón">${partes.join('')}</div>`;
}

export { colorPieza };
/** Paso de pantalla a planta: cuánto se mueve en x, y un arrastre de (sx, sy) unidades del dibujo con ese giro. */
export function pantallaAPlanta(sx, sy, giro = 0) {
  const { P } = camara(giro);
  const [a, b] = P(1, 0, 0), [c, d] = P(0, 1, 0), det = a * d - b * c;
  return det ? { x: (sx * d - sy * c) / det, y: (a * sy - b * sx) / det } : { x: 0, y: 0 };
}
export const pantallaAAltura = (sy, giro = 0) => -sy / -camara(giro).P(0, 0, 1)[1];

/**
 * Esquema de un paso de montaje: lo ya montado en gris claro, las piezas nuevas en su color, separadas un poco
 * con una flecha hasta su sitio (marcado con línea discontinua), y una etiqueta con la letra de cada pieza del paso.
 * fase = { nuevas, foco, visibles } (ver montaje.js); nombres = { id: nombre } para el texto alternativo.
 */
export function vistaPaso(cajas, fase, { direccion, nombres = {}, numero = null, decorativo = false } = {}) {
  CAM = camara();
  const { V, P } = CAM;
  const visibles = new Set(fase.visibles);
  const nuevas = new Set(fase.nuevas), foco = new Set(fase.foco);
  const montadas = cajas.filter(c => visibles.has(c.id) && !nuevas.has(c.id));
  const todas = cajas.filter(c => visibles.has(c.id));
  if (!todas.length) return '';
  const ext = k => Math.max(...cajas.map(c => c[k] + c['d' + k])) - Math.min(...cajas.map(c => c[k]));
  const grande = Math.max(ext('x'), ext('y'), ext('z'));
  // Piezas nuevas separadas de su sitio
  const dibujadas = todas.map(c => {
    if (!nuevas.has(c.id) || !direccion) return { c, d: c };
    const dir = direccion(c, montadas);
    if (!dir) return { c, d: c };
    const dist = Math.max(120, grande * 0.22, c['d' + dir.eje] * 0.6);
    return { c, d: { ...c, [dir.eje]: c[dir.eje] + dir.signo * dist }, movida: true };
  });
  const orden = ordenPintado(dibujadas.map(x => x.d), V);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const caja = pts => { for (const [px, py] of pts) { minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py); } };
  const pt = p => p.map(n => n.toFixed(1)).join(',');
  const polys = [], huecos = [], flechas = [];
  for (const k of orden) {
    const { c, d } = dibujadas[k];
    const activa = nuevas.has(c.id) || foco.has(c.id);
    const base = activa ? colorPieza(c.id) : '#e9e4dc';
    const trazo = activa ? '#3b2b1a' : '#a99f91';
    for (const cara of carasVisibles(d)) {
      const pts = cara.pts.map(p => P(...p)); caja(pts);
      polys.push(`<polygon points="${pts.map(pt).join(' ')}" fill="${sombra(base, cara.f)}" stroke="${trazo}" stroke-width="${activa ? 3 : 1.5}" stroke-linejoin="round"/>`);
    }
  }
  for (const { c, d, movida } of dibujadas) {
    if (!movida) continue;
    for (const cara of carasVisibles(c)) { const pts = cara.pts.map(p => P(...p)); caja(pts); huecos.push(`<polygon points="${pts.map(pt).join(' ')}"/>`); }
    const centro = b => P(b.x + b.dx / 2, b.y + b.dy / 2, b.z + b.dz / 2);
    flechas.push(`<line x1="${pt(centro(d)).replace(',', '" y1="')}" x2="${pt(centro(c)).replace(',', '" y2="')}"/>`);
  }
  // Una etiqueta por pieza del paso, sobre la caja más cercana a la cámara
  const w0 = maxX - minX, h0 = maxY - minY;
  const rad = Math.max(w0, h0) * 0.04;
  const etiquetas = [];
  for (const id of [...nuevas, ...foco]) {
    const deId = dibujadas.filter(x => x.c.id === id);
    if (!deId.length) continue;
    const { d } = deId.reduce((a, b) => (profundidad(b.d, V) > profundidad(a.d, V) ? b : a));
    const [ex, ey] = P(d.x + d.dx / 2, d.y + d.dy / 2, d.z + d.dz);
    etiquetas.push(`<g class="vista-paso__etiqueta"><circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${rad.toFixed(1)}" fill="${colorPieza(id)}" stroke="#3b2b1a" stroke-width="${(rad * 0.12).toFixed(1)}"/><text x="${ex.toFixed(1)}" y="${(ey + rad * 0.36).toFixed(1)}" font-size="${(rad * (id.length > 1 ? 0.8 : 1.05)).toFixed(1)}" text-anchor="middle" font-weight="700" fill="#2a2118">${esc(id)}</text></g>`);
    caja([[ex - rad, ey - rad], [ex + rad, ey + rad]]);
  }
  const m = Math.max(w0, h0) * 0.05;
  const w = maxX - minX + 2 * m, h = maxY - minY + 2 * m;
  const flecha = Math.max(w, h) * 0.012;
  const nombre = id => (nombres[id] ? `${nombres[id]} (${id})` : `pieza ${id}`);
  const lista = ids => ids.map(nombre).join(', ');
  const texto = [numero ? `Esquema del paso ${numero}` : 'Esquema del paso',
    fase.nuevas.length ? `se añade ${lista(fase.nuevas)}${dibujadas.some(x => x.movida) ? ', con una flecha hasta su sitio' : ''}` : '',
    fase.foco.length ? `se trabaja en ${lista(fase.foco)}` : '',
    !fase.nuevas.length && !fase.foco.length ? 'el mueble tal como está en este momento' : '',
    montadas.length && fase.nuevas.length ? 'lo ya montado en gris' : ''].filter(Boolean).join('; ');
  const mid = `fl${++nPatron}`;
  return `<svg viewBox="${(minX - m).toFixed(0)} ${(minY - m).toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}" class="vista3d vista-paso" ${decorativo ? 'aria-hidden="true" focusable="false"' : `role="img" aria-label="${esc(texto)}"`}>
  <defs><marker id="${mid}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="${(flecha * 0.9).toFixed(1)}" markerHeight="${(flecha * 0.9).toFixed(1)}" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#c4421f"/></marker></defs>
  ${polys.join('')}
  <g fill="none" stroke="#c4421f" stroke-width="${(flecha * 0.28).toFixed(1)}" stroke-dasharray="${(flecha * 0.9).toFixed(1)} ${(flecha * 0.6).toFixed(1)}" stroke-linejoin="round">${huecos.join('')}</g>
  <g stroke="#c4421f" stroke-width="${(flecha * 0.35).toFixed(1)}" marker-end="url(#${mid})">${flechas.join('')}</g>
  ${etiquetas.join('')}</svg>`;
}
