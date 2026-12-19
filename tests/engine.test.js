import { test } from 'node:test';
import assert from 'node:assert/strict';
import { packLinear, packSheets } from '../js/pack.js';
import { banco, BANCO_DEFECTO } from '../js/model.js';
import { planTodas, mejorMezcla } from '../js/plan.js';

test('corte lineal respeta largo y sierra', () => {
  const r = packLinear([{label:'a',len:1520},{label:'b',len:730},{label:'c',len:730}], 2400, 4);
  assert.equal(r.bars.length, 2);
  for (const b of r.bars) assert.ok(b.used <= 2400);
  assert.equal(r.bars[0].cuts[1].start, 1524);
});

test('pieza demasiado larga se avisa', () => {
  const r = packLinear([{label:'x',len:2500}], 2400, 4);
  assert.equal(r.tooLong.length, 1);
  assert.equal(r.bars.length, 0);
});

test('tableros: sin solapes y dentro del tablero', () => {
  const pieces = [];
  for (let i = 0; i < 9; i++) pieces.push({ label: 'p'+i, w: 600 + i*20, h: 300 + i*10 });
  const sheet = { w: 2440, h: 1220 };
  const r = packSheets(pieces, sheet, 4);
  let n = 0;
  for (const s of r.sheets) {
    const P = s.placements; n += P.length;
    for (const p of P) { assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= sheet.w && p.y + p.h <= sheet.h, JSON.stringify(p)); }
    for (let i = 0; i < P.length; i++) for (let j = i+1; j < P.length; j++) {
      const a = P[i], b = P[j];
      const sep = a.x + a.w + 4 <= b.x || b.x + b.w + 4 <= a.x || a.y + a.h + 4 <= b.y || b.y + b.h + 4 <= a.y;
      assert.ok(sep, `solape ${a.label} ${b.label}`);
    }
  }
  assert.equal(n, 9);
});

test('pieza del tamaño exacto del tablero cabe', () => {
  const r = packSheets([{label:'t', w: 2440, h: 1220}], { w: 2440, h: 1220 }, 4);
  assert.equal(r.sheets.length, 1);
  assert.equal(r.sheets[0].cuts.length, 0);
});

test('banco de prueba: despiece y compra', () => {
  const d = banco(BANCO_DEFECTO);
  const byId = Object.fromEntries(d.piezas.map(p => [p.id, p]));
  assert.equal(byId.A.largo, 900 - 18 - 125);
  assert.equal(byId.A.cantidad, 4);
  assert.equal(byId.B.largo, 1520);
  assert.equal(byId.C.largo, 730);
  assert.equal(byId.D.largo, 1600); assert.equal(byId.D.ancho, 900);
  assert.equal(byId.E.largo, 1520 - 230); assert.equal(byId.E.ancho, 820);
  const planes = planTodas(d, { kerf: 4 });
  for (const p of planes) {
    const m = Object.fromEntries(p.materiales.map(x => [x.mat, x]));
    assert.equal(m.pata70.barras.length, 2, p.tienda.id);
    assert.equal(m.ply18.tableros.length, 1);
    assert.equal(m.osb15.tableros.length, 1);
    assert.ok(p.total > 100 && p.total < 600, `${p.tienda.id} ${p.total}`);
    console.log(p.tienda.nombre, p.total.toFixed(2), 'trav barras', m.trav45.barras.length, 'cortes', p.cortes, p.avisos);
  }
  const mix = mejorMezcla(planes);
  assert.ok(mix.total <= Math.min(...planes.map(p => p.total)) + 1e-9);
});

import { estanteria, ESTANTERIA_DEFECTO, aMedida, MEDIDA_DEFECTO } from '../js/model.js';

test('estantería: piezas y compra', () => {
  const d = estanteria(ESTANTERIA_DEFECTO);
  const by = Object.fromEntries(d.piezas.map(p => [p.id, p]));
  assert.equal(by.A.largo, 1800); assert.equal(by.A.cantidad, 2);
  assert.equal(by.B.largo, 800 - 36);
  assert.equal(by.C.cantidad, 3);
  assert.equal(by.E.material, 'ply3');
  const planes = planTodas(d, { kerf: 4 });
  for (const p of planes) {
    assert.equal(p.avisos.length, 0, p.avisos.join());
    assert.ok(p.total > 40 && p.total < 300, `${p.tienda.id} ${p.total}`);
  }
});

test('estantería de tamaño máximo cabe en los tableros de todas las tiendas', () => {
  const d = estanteria({ ...ESTANTERIA_DEFECTO, tablero: 'ply18', ancho: 1200, alto: 2440, fondo: 600 });
  for (const p of planTodas(d, { kerf: 4 })) assert.equal(p.avisos.length, 0, p.avisos.join());
});

test('a medida: ignora filas incompletas y avisa', () => {
  const d = aMedida({ lista: [...MEDIDA_DEFECTO.lista, { nombre: 'x', material: 'ply18', largo: 300, ancho: 0, cantidad: 1 }] });
  assert.equal(d.piezas.length, 3);
  assert.equal(d.avisos.length, 1);
  const vacio = aMedida({ lista: [] });
  assert.equal(planTodas(vacio, {})[0].total, 0);
});

test('el orden de cortes describe trozos reales (sin la sierra)', () => {
  const r = packSheets([{ label: 'a', w: 1800, h: 300 }, { label: 'b', w: 1800, h: 300 }], { w: 2440, h: 1220 }, 4);
  const trozos = r.sheets[0].cuts.map(c => `${c.piece.w}x${c.piece.h}`);
  assert.equal(trozos[0], '2440x1220');
  for (const t of trozos) assert.ok(!t.includes('304'), t);
});

import { mesa, MESA_DEFECTO } from '../js/model.js';
test('mesa: sin ruedas ni balda, patas a la altura correcta', () => {
  const d = mesa(MESA_DEFECTO);
  const by = Object.fromEntries(d.piezas.map(p => [p.id, p]));
  assert.equal(by.A.largo, 750 - 18);
  assert.equal(by.E, undefined);
  assert.ok(!d.herrajes.some(h => h.material === 'rueda'));
  for (const p of planTodas(d, { kerf: 4 })) assert.equal(p.avisos.length, 0, p.avisos.join());
});

import { cajonera, CAJONERA_DEFECTO, armario, ARMARIO_DEFECTO } from '../js/model.js';
test('cajonera: cajas y guías cuadran con el hueco', () => {
  const d = cajonera({ ...CAJONERA_DEFECTO, tablero: 'ply18' });
  const by = Object.fromEntries(d.piezas.map(p => [p.id, p]));
  assert.equal(by.F.cantidad, 4);
  assert.equal(by.L.largo, 400); // guía de 40 cm en 45 cm de fondo
  const interior = 600 - 36;
  assert.equal(by.D.largo + 2 * 18 + 2 * 13, interior);
  assert.equal(d.herrajes.find(h => h.material === 'guia').cantidad, 8);
  assert.ok(by.F.ancho * 4 + 3 * 5 <= 800 - 70);
  for (const p of planTodas(d, { kerf: 4 })) assert.ok(p.total > 50 && p.total < 400, p.total);
});
test('armario: bisagras según altura y aviso de puerta ancha', () => {
  const d = armario({ ...ARMARIO_DEFECTO, alto: 2000, puertas: 1, ancho: 800 });
  assert.equal(d.herrajes.find(h => h.material === 'bisagra').cantidad, 4);
  assert.ok(d.avisos.some(a => a.includes('descolg')));
});

test('melamina: añade canto en metros y respeta veta en pino', () => {
  const d = cajonera({ ...CAJONERA_DEFECTO, tablero: 'mel16' });
  const canto = d.herrajes.find(h => h.material === 'canto');
  assert.ok(canto && canto.cantidad > 5 && canto.cantidad < 40, JSON.stringify(canto));
  const dp = estanteria({ ...ESTANTERIA_DEFECTO, tablero: 'pino18' });
  assert.ok(!dp.herrajes.some(h => h.material === 'canto'));
  for (const p of planTodas(dp, { kerf: 4 })) {
    const m = p.materiales.find(x => x.mat === 'pino18');
    for (const t of m.tableros) for (const pl of t.placements) assert.equal(pl.rotated, false);
    assert.equal(p.avisos.length, 0, p.avisos.join());
  }
  const dc = planTodas(d, { kerf: 4 })[0];
  const linea = dc.lineas.find(l => l.mat === 'canto');
  assert.equal(linea.cantidad, Math.ceil(canto.cantidad / 5));
});

test('catálogo: todos los proyectos salen con piezas que caben y precio en las tres tiendas', async () => {
  const { CATALOGO, ficha } = await import('../js/catalogo.js');
  const { PLANTILLAS } = await import('../js/model.js');
  assert.ok(CATALOGO.length >= 15);
  for (const c of CATALOGO) {
    const pl = PLANTILLAS[c.plantilla];
    assert.ok(pl, c.id);
    for (const k of Object.keys(c.params)) if (k !== 'nombre' && !(c.plantilla === 'diseno' && ['dis', 'ancho', 'fondo', 'alto'].includes(k))) assert.ok(pl.params.some(d => d.k === k), `${c.id}: ${k}`);
    const p = { ...pl.defecto, ...c.params };
    const d = pl.fn(p);
    assert.ok(d.piezas.length > 0, c.id);
    for (const pz of d.piezas) assert.ok(pz.largo > 0 && (pz.ancho === undefined || pz.ancho > 0 || pz.material === 'pata70'), `${c.id} ${pz.nombre}`);
    for (const plan of planTodas(d, { kerf: 4 })) {
      assert.ok(!plan.avisos.some(a => /no cabe|más larga|No hay precio/.test(a)), `${c.id} ${plan.tienda.id}: ${plan.avisos}`);
      assert.ok(plan.total > 0);
    }
    const f = ficha(c.plantilla, p, d, null);
    assert.ok(f.herramientas.length >= 5 && f.horas >= 1, c.id);
  }
});

test('caja, jardinera y panel: medidas coherentes', async () => {
  const { caja, CAJA_DEFECTO, jardinera, JARDINERA_DEFECTO, panel, PANEL_DEFECTO } = await import('../js/model.js');
  const c = caja(CAJA_DEFECTO);
  const fondo = c.piezas.find(x => x.id === 'S');
  assert.equal(fondo.largo, CAJA_DEFECTO.largo - 36);
  assert.ok(c.herrajes.some(h => h.material === 'compas'));
  const j = jardinera({ ...JARDINERA_DEFECTO, patas: 550 });
  assert.equal(j.piezas.find(x => x.id === 'D').largo, 550 + JARDINERA_DEFECTO.alto);
  const pn = panel(PANEL_DEFECTO);
  assert.equal(pn.piezas.find(x => x.id === 'C').cantidad, PANEL_DEFECTO.filas);
  assert.ok(pn.piezas.every(x => Math.min(x.largo, x.ancho) >= 230));
});

test('retales: las piezas que caben salen del retal y no se compran', async () => {
  const { estanteria, ESTANTERIA_DEFECTO } = await import('../js/model.js');
  const d = estanteria({ ...ESTANTERIA_DEFECTO, tablero: 'ply18' });
  const sin = planTodas(d, { kerf: 4 })[0];
  const retales = [{ material: 'ply18', largo: 2440, ancho: 1220, cantidad: 1 }, { material: 'trav45', largo: 1000, cantidad: 2 }];
  const con = planTodas(d, { kerf: 4, retales })[0];
  const ply = m => m.materiales.find(x => x.mat === 'ply18');
  assert.equal(ply(con).retales.length, 1);
  assert.ok(ply(con).tableros.length < ply(sin).tableros.length || !ply(con).prod);
  assert.ok(con.total < sin.total);
  assert.ok(con.cortesCasa > 0);
  const tr = con.materiales.find(x => x.mat === 'trav45');
  assert.ok(!tr.prod && tr.retales.length >= 1, 'los listones del zócalo salen de los retales de 1 m');
});

test('acabado: barniz según superficie, y peso del mueble', async () => {
  const { estanteria, ESTANTERIA_DEFECTO } = await import('../js/model.js');
  const { conAcabado, superficieAcabado, pesoMueble, transporte } = await import('../js/extras.js');
  const d = estanteria(ESTANTERIA_DEFECTO);
  const m2 = superficieAcabado(d);
  assert.ok(m2 > 4 && m2 < 12, String(m2));
  const b = conAcabado(d, 'barniz');
  assert.equal(b.herrajes.find(h => h.material === 'barniz').cantidad, Math.ceil(m2 * 2 / 10 / 0.75));
  assert.equal(conAcabado(d, 'no'), d);
  const kg = pesoMueble(d);
  assert.ok(kg > 15 && kg < 60, String(kg));
  const t = transporte(planTodas(b, { kerf: 4 })[0]);
  assert.ok(t.kg > kg && t.largo >= 1800 && t.sobrante >= 0);
});

test('armario ancho: separador central, baldas partidas y bisagras acodadas en las puertas del medio', async () => {
  const { armario, ARMARIO_DEFECTO } = await import('../js/model.js');
  const d = armario({ ...ARMARIO_DEFECTO, alto: 500, ancho: 1600, puertas: 4, baldas: 1 });
  const T = 16, interior = 1600 - 2 * T;
  const M = d.piezas.find(x => x.id === 'M'), C = d.piezas.find(x => x.id === 'C');
  assert.equal(M.cantidad, 1);
  assert.equal(C.cantidad, 2);
  assert.ok(2 * C.largo + T <= interior && 2 * C.largo + T >= interior - 1);
  const bis = d.herrajes.filter(h => h.material.startsWith('bisagra'));
  assert.equal(bis.length, 2);
  assert.ok(bis.some(h => h.material === 'bisagraAcodada' && /acodadas/.test(h.nombre)), 'las acodadas se compran como acodadas');
  assert.equal(bis.reduce((s, h) => s + h.cantidad, 0), 4 * 2);
});

test('a medida: más de 26 filas no se pisan, y un material raro no se cuela', async () => {
  const { aMedida } = await import('../js/model.js');
  const lista = Array.from({ length: 27 }, () => ({ nombre: 'x', material: 'ply18', largo: 300, ancho: 300, cantidad: 1 }));
  lista.push({ nombre: 'y', material: 'constructor', largo: 300, ancho: 300, cantidad: 1 });
  const d = aMedida({ lista });
  assert.equal(d.piezas.length, 27);
  assert.equal(new Set(d.piezas.map(p => p.id)).size, 27);
  const plan = planTodas(d, { kerf: 4, retales: [{ material: 'ply18', largo: 310, ancho: 310, cantidad: 1 }] })[0];
  const m = plan.materiales[0];
  const colocadas = m.retales.reduce((s, r) => s + r.placements.length, 0) + m.tableros.reduce((s, t) => s + t.placements.length, 0);
  assert.equal(colocadas, 27);
});

test('avisosTamano: una pieza más grande que el tablero de la tienda avisa con su nombre y qué hacer', async () => {
  const { avisosTamano } = await import('../js/plan.js');
  const a = avisosTamano({ avisos: ['La pieza A (Tablero, 3000×700 mm) no cabe en el tablero de 2400×600 mm.', 'Las piezas B mide menos de 23 cm de lado'] });
  assert.equal(a.length, 1);
  assert.match(a[0], /Tablero.*material de mayor tamaño/);
});

test('acabado «Lasur de exterior»: añade botes de lasur y lija', async () => {
  const { conAcabado, ACABADOS } = await import('../js/extras.js');
  assert.ok(ACABADOS.some(a => a[0] === 'lasur'));
  const d = conAcabado(banco(BANCO_DEFECTO), 'lasur');
  assert.ok(d.herrajes.some(h => h.material === 'lasur' && h.cantidad >= 1));
  assert.ok(d.herrajes.some(h => h.material === 'lija'));
});

test('elegir una idea de exterior marca el lasur; una de interior lo quita', async () => {
  const { elegirCatalogo } = await import('../js/acciones.js');
  const { estadoVacio } = await import('../js/estado.js');
  const st = estadoVacio();
  elegirCatalogo(st, 'mesa-terraza'); assert.equal(st.acabado, 'lasur');
  elegirCatalogo(st, 'banco-ruedas'); assert.equal(st.acabado, 'no');
  st.acabado = 'barniz'; elegirCatalogo(st, 'banco-ruedas'); assert.equal(st.acabado, 'barniz');
});

test('apartarSinGuardar: solo guarda en la papelera un mueble sin guardar en el que ya se trabajó', async () => {
  const { elegirCatalogo, apartarSinGuardar, marcarHito } = await import('../js/acciones.js');
  const { estadoVacio } = await import('../js/estado.js');
  const st = estadoVacio(); elegirCatalogo(st, 'banco-ruedas');
  assert.equal(apartarSinGuardar(st), null);
  marcarHito(st, 'ajustar', 'ses');
  const rec = apartarSinGuardar(st);
  assert.equal(rec.g.plantilla, 'banco'); assert.equal(rec.g.params.nombre, 'Banco de trabajo con ruedas');
  st.abierto = 'g1'; assert.equal(apartarSinGuardar(st), null);
});

import { perchero, PERCHERO_DEFECTO } from '../js/model.js';
test('perchero: tabla, colgadores y balda opcional, todo por encima de 23 cm', () => {
  const d = perchero({ ...PERCHERO_DEFECTO });
  assert.deepEqual(d.piezas.map(p => p.id), ['A', 'B', 'C']);
  assert.ok(d.piezas.every(p => p.largo >= 230 && p.ancho >= 230));
  assert.equal(d.herrajes.find(h => h.material === 'gancho').cantidad, 5);
  const sin = perchero({ ...PERCHERO_DEFECTO, balda: false, colgadores: 8 });
  assert.deepEqual(sin.piezas.map(p => p.id), ['A']);
  assert.equal(sin.herrajes.find(h => h.material === 'gancho').cantidad, 8);
  assert.ok(!sin.herrajes.some(h => h.material === 'cola'));
  for (const pl of planTodas(d, { kerf: 3, precios: {}, retales: [] })) assert.ok(pl.lineas.some(l => l.mat === 'gancho' && l.subtotal > 0), pl.tienda.id);
});

test('lasur de exterior cambia los tornillos 4×40 por inoxidables', async () => {
  const { conAcabado } = await import('../js/extras.js');
  const d = perchero(PERCHERO_DEFECTO);
  const l = conAcabado(d, 'lasur');
  assert.ok(!l.herrajes.some(h => h.material === 'tornillo4x40'));
  const inox = l.herrajes.find(h => h.material === 'tornilloInox');
  assert.equal(inox.cantidad, d.herrajes.find(h => h.material === 'tornillo4x40').cantidad);
  assert.match(inox.nombre, /inoxidables/);
  assert.ok(conAcabado(d, 'barniz').herrajes.some(h => h.material === 'tornillo4x40'));
});

test('cama: las lamas con el hueco que dice el paso caben en el largo', async () => {
  const { cama, CAMA_DEFECTO, COLCHONES } = await import('../js/model.js');
  for (const [colchon] of COLCHONES) {
    const d = cama({ ...CAMA_DEFECTO, colchon });
    const t = d.pasos.map(p => p.texto || p).join(' ');
    const n = +t.match(/Reparte las (\d+) lamas/)[1], h = +t.match(/con unos ([\d,]+) cm entre/)[1].replace(',', '.') * 10;
    const largo = +colchon.split('x')[1] * 10 + 10;
    assert.ok(n * 110 + (n - 1) * h <= largo + 5, `${colchon}: ${n} lamas y ${h} mm en ${largo}`);
    assert.ok(h >= 30 && h <= 70, `${colchon}: hueco ${h} mm`);
  }
});

test('listones de menos de 23 cm: aviso para cortarlos en casa', async () => {
  const { flotante, FLOTANTE_DEFECTO } = await import('../js/model.js');
  const av = Object.values(planTodas(flotante(FLOTANTE_DEFECTO)))[0].avisos;
  assert.ok(av.some(a => /^Las piezas R miden menos de 23 cm de largo: .* Pide un trozo de unos \d+ cm/.test(a)), av.join(' | '));
  assert.ok(!Object.values(planTodas(banco(BANCO_DEFECTO)))[0].avisos.some(a => /23 cm de largo/.test(a)));
});

test('estantería: el primer paso nombra el material elegido', () => {
  const paso = t => estanteria({ ...ESTANTERIA_DEFECTO, tablero: t }).pasos.map(p => p.texto || p).find(x => /altura de cada balda/.test(x));
  assert.match(paso('pino18'), /del pino/);
  assert.doesNotMatch(paso('mel16'), /contrachapado|Lija/);
  assert.match(paso('ply18'), /contrachapado/);
});

test('un presupuesto con piezas excluidas o sin precio es parcial', async () => {
  const { etiquetaImporte } = await import('../js/plan.js');
  for (const aviso of ['No hay precio de cola', 'A no cabe en el tablero', 'B es más larga que el listón'])
    assert.equal(etiquetaImporte({ avisos: [aviso] }), 'Subtotal');
  assert.equal(etiquetaImporte({ avisos: ['C mide menos de 23 cm'] }), 'Total');
});
