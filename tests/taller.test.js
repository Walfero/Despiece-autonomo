import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pasosConPiezas, piezasChecklist, progresoTaller, cuentaPiezas, medidaPieza, tiemposPasos, minutosQuedan, textoMinutos } from '../js/taller.js';
import { PLANTILLAS } from '../js/model.js';
import { CATALOGO } from '../js/catalogo.js';

const disenoDe = (pl, params = {}) => { const P = PLANTILLAS[pl]; return P.fn({ ...JSON.parse(JSON.stringify(P.defecto)), ...JSON.parse(JSON.stringify(params)) }); };
const catalogo = c => disenoDe(c.plantilla, c.params);

test('no lanza con ninguna plantilla ni con las 20 ideas del catálogo, y devuelve un paso por texto', () => {
  const disenos = [...Object.keys(PLANTILLAS).map(p => disenoDe(p)), ...CATALOGO.map(catalogo)];
  assert.ok(disenos.length >= 29);
  for (const d of disenos) {
    const r = pasosConPiezas(d);
    assert.equal(r.length, d.pasos.length);
    r.forEach((p, i) => { assert.equal(p.i, i); assert.equal(p.texto, d.pasos[i]); assert.ok(Array.isArray(p.piezas) && Array.isArray(p.herrajes)); });
    assert.equal(piezasChecklist(d).length, d.piezas.length);
  }
});

test('las piezas detectadas existen y los herrajes detectados son del diseño', () => {
  for (const d of [...Object.keys(PLANTILLAS).map(p => disenoDe(p)), ...CATALOGO.map(catalogo)]) {
    const ids = new Set(d.piezas.map(p => p.id)), her = new Set(d.herrajes.map(h => h.material));
    for (const p of pasosConPiezas(d)) {
      for (const id of p.piezas) assert.ok(ids.has(id), `pieza ${id} no existe`);
      for (const h of p.herrajes) assert.ok(her.has(h), `herraje ${h} no existe`);
      assert.equal(new Set(p.piezas).size, p.piezas.length);
    }
  }
});

test('al menos el 70 % de las piezas sale en algún paso (banco, estantería, cajonera)', () => {
  for (const pl of ['banco', 'estanteria', 'cajonera']) {
    const d = disenoDe(pl);
    const usadas = new Set(pasosConPiezas(d).flatMap(p => p.piezas));
    assert.ok(usadas.size / d.piezas.length >= 0.7, `${pl}: ${usadas.size}/${d.piezas.length}`);
  }
});

test('banco: letras entre paréntesis, listas "(A, B)" y herrajes por medida o palabra', () => {
  const p = pasosConPiezas(disenoDe('banco'));
  assert.deepEqual(p[1].piezas.sort(), ['A', 'C']);
  assert.ok(p[1].herrajes.includes('tornillo6x80') && p[1].herrajes.includes('cola'));
  assert.ok(p[4].herrajes.includes('rueda') && p[4].herrajes.includes('tornillo5x40'));
  const d = { piezas: [{ id: 'A', nombre: 'Pata', largo: 100, cantidad: 1 }, { id: 'B', nombre: 'Tapa', largo: 100, cantidad: 1 }], herrajes: [], pasos: ['Une (A, B) y luego (A y B).'] };
  assert.deepEqual(pasosConPiezas(d)[0].piezas, ['A', 'B']);
});

test('sin letras, usa el nombre de la pieza (plural, sin acentos, partes de "X y Y")', () => {
  const d = { piezas: [{ id: 'A', nombre: 'Balda', largo: 1, cantidad: 1 }, { id: 'B', nombre: 'Techo y base', largo: 1, cantidad: 1 }, { id: 'C', nombre: 'Lateral', largo: 1, cantidad: 2 }], herrajes: [],
    pasos: ['Coloca las baldas con un nivel.', 'Pon el TECHO sobre los laterales.', 'Lija todo.'] };
  const r = pasosConPiezas(d);
  assert.deepEqual(r[0].piezas, ['A']); assert.deepEqual(r[1].piezas, ['B', 'C']); assert.deepEqual(r[2].piezas, []);
});

test('entradas raras no lanzan', () => {
  for (const d of [null, undefined, {}, { pasos: 'x' }, { pasos: [1, null, 'a'], piezas: [null] }, { pasos: ['(A)'], piezas: [{ id: 'A' }] }, { pasos: ['(A)'], piezas: 5, herrajes: 7 }]) {
    assert.doesNotThrow(() => { pasosConPiezas(d); piezasChecklist(d); });
  }
  assert.deepEqual(pasosConPiezas(null), []);
});

test('piezasChecklist da letra, nombre, medida y cantidad', () => {
  const c = piezasChecklist(disenoDe('banco'));
  assert.deepEqual(c[0], { id: 'A', nombre: 'Pata', medida: '757 mm de largo', cantidad: 4 });
  assert.equal(c.find(x => x.id === 'D').medida, '1600 × 900 mm');
  assert.equal(medidaPieza({ largo: 0 }), '');
});

test('progresoTaller cuenta pasos hechos, el siguiente y si está terminado', () => {
  assert.deepEqual(progresoTaller({ pasos: {} }, 3), { hechos: 0, siguiente: 0, terminado: false });
  assert.deepEqual(progresoTaller({ pasos: { 0: true, 1: true } }, 3), { hechos: 2, siguiente: 2, terminado: false });
  assert.deepEqual(progresoTaller({ pasos: { 0: true, 2: true } }, 3), { hechos: 2, siguiente: 1, terminado: false });
  assert.deepEqual(progresoTaller({ pasos: { 0: true, 1: true, 2: true, 9: true } }, 3), { hechos: 3, siguiente: null, terminado: true });
  assert.deepEqual(progresoTaller(undefined, 0), { hechos: 0, siguiente: null, terminado: false });
  assert.deepEqual(progresoTaller(null, 'x'), { hechos: 0, siguiente: null, terminado: false });
});

test('cuentaPiezas suma unidades sin pasarse de la cantidad', () => {
  const c = piezasChecklist(disenoDe('banco')); // 4+4+6+1+1 = 16
  assert.deepEqual(cuentaPiezas(c, {}), { tengo: 0, total: 16 });
  assert.deepEqual(cuentaPiezas(c, { A: 4, B: 99, Z: 3, C: -2 }), { tengo: 8, total: 16 });
});

import { retomarTaller } from '../js/acciones.js';

test('retomarTaller: null si no se ha empezado; si no, dónde seguir', () => {
  assert.equal(retomarTaller(undefined, 7), null);
  assert.equal(retomarTaller({ paso: 0, pasos: {}, piezas: {} }, 7), null);
  assert.equal(retomarTaller({ paso: 0, pasos: {}, piezas: {} }, 0), null);
  assert.deepEqual(retomarTaller({ paso: 2, pasos: { 0: true, 1: true }, piezas: {} }, 7), { paso: 2, n: 7, hechos: 2, terminado: false });
  // paso recordado sin pasos marcados también cuenta como empezado
  assert.deepEqual(retomarTaller({ paso: 3, pasos: {}, piezas: {} }, 7), { paso: 3, n: 7, hechos: 0, terminado: false });
  // solo hay pasos marcados (paso 0): sigue contando
  assert.equal(retomarTaller({ paso: 0, pasos: { 0: true }, piezas: {} }, 7).hechos, 1);
});

test('retomarTaller: acota el paso, ignora pasos fuera de rango y detecta el final', () => {
  assert.equal(retomarTaller({ paso: 99, pasos: {}, piezas: {} }, 5).paso, 4);
  assert.equal(retomarTaller({ paso: -3, pasos: { 9: true }, piezas: {} }, 5), null);
  const todos = { 0: true, 1: true, 2: true };
  assert.equal(retomarTaller({ paso: 2, pasos: todos, piezas: {} }, 3).terminado, true);
  assert.equal(retomarTaller({ paso: 0, pasos: {}, piezas: {}, fin: true }, 3).terminado, true);
  assert.equal(retomarTaller('x', 3), null);
});

test('tiempo por paso: suma ≈ horas del mueble, baja al marcar y se escribe bien', () => {
  for (const c of CATALOGO.filter(x => x.plantilla !== 'diseno' && x.plantilla !== 'medida')) {
    const d = PLANTILLAS[c.plantilla].fn({ ...PLANTILLAS[c.plantilla].defecto, ...c.params });
    const t = tiemposPasos(d.pasos, 4);
    assert.equal(t.length, d.pasos.length, c.id);
    assert.ok(t.every(m => m >= 5 && m % 5 === 0), c.id);
    const tot = t.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(tot - 240) <= 5 * t.length, `${c.id}: ${tot}`);
    assert.equal(minutosQuedan(t, { pasos: { 0: true } }), tot - t[0], c.id);
  }
  assert.equal(minutosQuedan([10, 20], null), 30);
  assert.deepEqual([textoMinutos(20), textoMinutos(60), textoMinutos(95)], ['20 min', '1 h', '1 h 35 min']);
});
