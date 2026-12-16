// Dibujos SVG: vista 3D del mueble, tableros y listones con sus cortes.

const COLORES = {
  A: '#d6a86c', B: '#e3bf8a', C: '#e3bf8a', D: '#ecd3a4', E: '#c49a5c', R: '#55595e',
  F: '#efd9b0', P: '#efd9b0', Z: '#c9a46e', T: '#b99668', L: '#e3bf8a', S: '#d9bd8f', M: '#d6a86c',
};
const sombra = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
};
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/** Proyección axonométrica común: V = dirección hacia la cámara, P(x,y,z) → [px, py]. */
function camara() {
  const v = [0.75, -1, 0.75];
  const nv = Math.hypot(...v);
  const V = v.map(c => c / nv);
  let r = [-v[1], v[0], 0];
  const nr = Math.hypot(...r); r = r.map(c => c / nr);
  let u = [V[1] * r[2] - V[2] * r[1], V[2] * r[0] - V[0] * r[2], V[0] * r[1] - V[1] * r[0]];
  if (u[2] < 0) u = u.map(c => -c);
  const P = (x, y, z) => [x * r[0] + y * r[1] + z * r[2], -(x * u[0] + y * u[1] + z * u[2])];
  return { V, P };
}

const profundidad = (c, V) => (c.x + c.dx / 2) * V[0] + (c.y + c.dy / 2) * V[1] + (c.z + c.dz / 2) * V[2];

/** Orden de pintado (índices de lejos a cerca): a delante de b si están separados en algún eje y a está más cerca de la cámara. */
function ordenPintado(cajas, V) {
  const detras = (a, b) => { // true si a está detrás de b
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
const carasVisibles = ({ x, y, z, dx, dy, dz }) => [
  { pts: [[x, y, z + dz], [x + dx, y, z + dz], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]], f: 1.08 },
  { pts: [[x, y, z], [x + dx, y, z], [x + dx, y, z + dz], [x, y, z + dz]], f: 0.92 },
  { pts: [[x + dx, y, z], [x + dx, y + dy, z], [x + dx, y + dy, z + dz], [x + dx, y, z + dz]], f: 0.75 },
];

/** Vista 3D (axonométrica) de un conjunto de cajas. Caras visibles: +x, -y, +z. `resaltar` = id de pieza o lista de ids. */
export function vista3D(cajas, { resaltar = null, etiqueta = 'Dibujo 3D del mueble', decorativo = false } = {}) {
  const rs = Array.isArray(resaltar) ? (resaltar.length ? resaltar : null) : resaltar;
  const lista = rs ? [].concat(rs) : null;
  const { V, P } = camara();
  const n = cajas.length;
  const orden = ordenPintado(cajas, V);

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const polys = [];
  for (const i of orden) {
    const c = cajas[i];
    const { x, y, z, dx, dy, dz } = c;
    const base = COLORES[c.id] || '#d9c4a0';
    const caras = [
      { pts: [[x, y, z + dz], [x + dx, y, z + dz], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]], f: 1.08 }, // arriba
      { pts: [[x, y, z], [x + dx, y, z], [x + dx, y, z + dz], [x, y, z + dz]], f: 0.92 },                  // delante
      { pts: [[x + dx, y, z], [x + dx, y + dy, z], [x + dx, y + dy, z + dz], [x + dx, y, z + dz]], f: 0.75 }, // derecha
    ];
    const op = lista && !lista.includes(c.id) ? 0.25 : 1;
    for (const cara of caras) {
      const pts = cara.pts.map(p => P(...p));
      for (const [px, py] of pts) { minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py); }
      polys.push(`<polygon points="${pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')}" fill="${sombra(base, cara.f)}" stroke="#5b4630" stroke-width="2" stroke-linejoin="round" opacity="${op}"/>`);
    }
  }
  // Medidas generales y número de piezas para quien no ve el dibujo
  const ext = (k, d) => Math.max(...cajas.map(c => c[k] + c[d])) - Math.min(...cajas.map(c => c[k]));
  const medidas = cajas.length ? `. Mide ${[ext('x', 'dx'), ext('y', 'dy'), ext('z', 'dz')].map(v => Math.round(v / 10)).join(' × ')} cm (ancho, fondo, alto) y tiene ${n} ${n === 1 ? 'pieza' : 'piezas'}` : '';
  const m = 30;
  const w = maxX - minX + 2 * m, h = maxY - minY + 2 * m;
  return `<svg viewBox="${(minX - m).toFixed(0)} ${(minY - m).toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}" ${decorativo ? 'aria-hidden="true" focusable="false"' : `role="img" aria-label="${esc(etiqueta)}${medidas}${lista ? `. ${lista.length > 1 ? 'Piezas' : 'Pieza'} ${esc(lista.join(', '))} resaltada${lista.length > 1 ? 's' : ''}` : ''}"`} class="vista3d">${polys.join('')}</svg>`;
}

const PALETA = ['#f2d4a7', '#cfe3c4', '#f6c9b6', '#c9dbef', '#eadbb4', '#dccbe8', '#f0e1a0', '#c5e6e0'];
const colorPieza = id => PALETA[(id.charCodeAt(0) - 65) % PALETA.length];

/** Tablero con las piezas colocadas. Largo del tablero en horizontal. */
let nPatron = 0;
export function dibujoTablero(sheet, placements, { kerf = 4 } = {}) {
  const pid = `rayado${++nPatron}`;
  const pad = 8;
  const W = sheet.w, H = sheet.h;
  const s = [];
  s.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="url(#${pid})" stroke="#6b5640" stroke-width="6"/>`);
  for (const p of placements) {
    const fs = Math.max(40, Math.min(150, Math.min(p.w, p.h) / 3));
    s.push(`<g><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="${colorPieza(p.id)}" stroke="#6b5640" stroke-width="4"/>`);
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
  return `<svg viewBox="${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}" class="tablero" role="img" aria-label="Plano de corte: ${esc(placements.map(p => `${p.label} ${p.rotated ? p.h : p.w}×${p.rotated ? p.w : p.h} mm`).join(', '))}">
  <defs><pattern id="${pid}" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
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

/**
 * Esquema de un paso de montaje: lo ya montado en gris claro, las piezas nuevas en su color, separadas un poco
 * con una flecha hasta su sitio (marcado con línea discontinua), y una etiqueta con la letra de cada pieza del paso.
 * fase = { nuevas, foco, visibles } (ver montaje.js); nombres = { id: nombre } para el texto alternativo.
 */
export function vistaPaso(cajas, fase, { direccion, nombres = {}, numero = null, decorativo = false } = {}) {
  const { V, P } = camara();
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
