// Algoritmos de optimización de corte.
// Todas las medidas en milímetros.

/**
 * Corte lineal (listones). First-fit decreasing con grosor de sierra.
 * @param {Array<{id:string,label:string,len:number}>} pieces
 * @param {number} stockLen largo del listón comercial
 * @param {number} kerf grosor del corte de sierra
 * @returns {{bars:Array<{cuts:Array,used:number,waste:number}>, tooLong:Array}}
 */
export function packLinear(pieces, stockLen, kerf = 4) {
  const tooLong = pieces.filter(p => p.len > stockLen);
  const sorted = pieces.filter(p => p.len <= stockLen).sort((a, b) => b.len - a.len);
  const bars = [];
  for (const p of sorted) {
    let bar = bars.find(b => b.used + (b.cuts.length ? kerf : 0) + p.len <= stockLen);
    if (!bar) { bar = { cuts: [], used: 0 }; bars.push(bar); }
    const start = bar.used + (bar.cuts.length ? kerf : 0);
    bar.cuts.push({ ...p, start });
    bar.used = start + p.len;
  }
  for (const b of bars) b.waste = stockLen - b.used;
  return { bars, tooLong };
}

/**
 * Corte de tableros con cortes de guillotina (los que hace la sierra de la tienda:
 * cada corte atraviesa de lado a lado el trozo que se está cortando).
 * @param {Array<{id:string,label:string,w:number,h:number,rotate?:boolean}>} pieces
 *        w = largo (sentido largo del tablero), h = ancho
 * @param {{w:number,h:number}} sheet
 * @param {number} kerf
 * @returns {{sheets:Array<{placements:Array,cuts:Array,usedArea:number}>, tooBig:Array}}
 */
export function packSheets(pieces, sheet, kerf = 4) {
  // Probamos varias ordenaciones y reglas de corte y nos quedamos con la que usa menos tableros
  // y, a igualdad, deja el último tablero lo más vacío posible (sobrante más aprovechable).
  const ordenes = [
    (a, b) => (b.w * b.h) - (a.w * a.h) || Math.max(b.w, b.h) - Math.max(a.w, a.h),
    (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || (b.w * b.h) - (a.w * a.h),
    (a, b) => Math.min(b.w, b.h) - Math.min(a.w, a.h) || Math.max(b.w, b.h) - Math.max(a.w, a.h),
    (a, b) => (b.w + b.h) - (a.w + a.h),
  ];
  let mejor = null;
  for (const orden of ordenes) for (const regla of ['area', 'corta', 'larga']) {
    const r = packSheetsUna(pieces, sheet, kerf, orden, regla);
    const ultimo = r.sheets.length ? r.sheets[r.sheets.length - 1].usedArea : 0;
    if (!mejor || r.sheets.length < mejor.r.sheets.length || (r.sheets.length === mejor.r.sheets.length && ultimo < mejor.ultimo)) {
      mejor = { r, ultimo };
    }
  }
  return mejor.r;
}

function packSheetsUna(pieces, sheet, kerf, orden, regla) {
  const fits = (p, r) => (p.w + kerf <= r.w && p.h + kerf <= r.h);
  const tooBig = [];
  const list = [];
  for (const p of pieces) {
    const a = { w: p.w, h: p.h };
    const b = { w: p.h, h: p.w };
    const S = { w: sheet.w + kerf, h: sheet.h + kerf };
    if (fits(a, S) || (p.rotate !== false && fits(b, S))) list.push(p);
    else tooBig.push(p);
  }
  list.sort(orden);

  const sheets = [];
  const newSheet = () => {
    const s = {
      free: [{ x: 0, y: 0, w: sheet.w + kerf, h: sheet.h + kerf }],
      placements: [], cuts: [], usedArea: 0,
    };
    sheets.push(s);
    return s;
  };

  for (const p of list) {
    let best = null;
    for (const s of sheets) {
      s.free.forEach((r, i) => {
        const opts = [{ w: p.w, h: p.h, rot: false }];
        if (p.rotate !== false && p.w !== p.h) opts.push({ w: p.h, h: p.w, rot: true });
        for (const o of opts) {
          if (!fits(o, r)) continue;
          const lw = r.w - (o.w + kerf), lh = r.h - (o.h + kerf);
          const score = Math.min(lw, lh); // best short side fit
          const score2 = Math.max(lw, lh);
          if (!best || score < best.score || (score === best.score && score2 < best.score2) ||
              (score === best.score && score2 === best.score2 && sheets.indexOf(s) < sheets.indexOf(best.s))) {
            best = { s, i, r, o, score, score2 };
          }
        }
      });
    }
    if (!best) {
      const s = newSheet();
      const r = s.free[0];
      let o = { w: p.w, h: p.h, rot: false };
      if (!fits(o, r)) o = { w: p.h, h: p.w, rot: true };
      best = { s, i: 0, r, o };
    }
    place(best.s, best.i, best.r, best.o, p);
  }

  function place(s, i, r, o, p) {
    s.free.splice(i, 1);
    const pw = o.w + kerf, ph = o.h + kerf;
    s.placements.push({ ...p, x: r.x, y: r.y, w: o.w, h: o.h, rotated: o.rot });
    s.usedArea += o.w * o.h;
    const rightW = r.w - pw, topH = r.h - ph;
    // Elegimos el primer corte para que el sobrante grande quede lo más entero posible.
    const splitVerticalFirst = regla === 'area' ? rightW * r.h >= topH * r.w // primer corte a lo ancho (x = constante)
      : regla === 'corta' ? rightW <= topH : rightW > topH;
    if (splitVerticalFirst) {
      // Corte 1: línea vertical en x+pw a lo alto de todo el rectángulo.
      if (rightW > 0) {
        addCut(s, r, 'x', r.x + o.w, r.y, r.h);
        s.free.push({ x: r.x + pw, y: r.y, w: rightW, h: r.h });
      }
      if (topH > 0) {
        addCut(s, { x: r.x, y: r.y, w: pw, h: r.h }, 'y', r.y + o.h, r.x, pw);
        s.free.push({ x: r.x, y: r.y + ph, w: pw, h: topH });
      }
    } else {
      if (topH > 0) {
        addCut(s, r, 'y', r.y + o.h, r.x, r.w);
        s.free.push({ x: r.x, y: r.y + ph, w: r.w, h: topH });
      }
      if (rightW > 0) {
        addCut(s, { x: r.x, y: r.y, w: r.w, h: ph }, 'x', r.x + o.w, r.y, ph);
        s.free.push({ x: r.x + pw, y: r.y, w: rightW, h: ph });
      }
    }
    // Quitamos trozos libres inútiles (menores que un corte)
    s.free = s.free.filter(f => f.w > kerf + 1 && f.h > kerf + 1);
  }

  function addCut(s, region, axis, pos, from, length) {
    // region: trozo que se corta; pos: posición del corte (borde de la pieza)
    const clip = (v, max) => Math.min(v, max);
    if (axis === 'x') {
      s.cuts.push({
        axis, pos, from, len: clip(length, sheet.h - from),
        piece: { w: clip(region.w - kerf, sheet.w - region.x), h: clip(region.h - kerf, sheet.h - region.y) },
        offset: pos - region.x,
      });
    } else {
      s.cuts.push({
        axis, pos, from, len: clip(length, sheet.w - from),
        piece: { w: clip(region.w - kerf, sheet.w - region.x), h: clip(region.h - kerf, sheet.h - region.y) },
        offset: pos - region.y,
      });
    }
  }

  return {
    sheets: sheets.map(s => ({ placements: s.placements, cuts: s.cuts, usedArea: s.usedArea, libres: s.free.map(f => ({ ...f })) })),
    tooBig,
  };
}
