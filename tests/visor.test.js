import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANTILLAS } from '../js/model.js';
import { CATALOGO } from '../js/catalogo.js';
import { modeloVisor } from '../js/montaje.js';

const ejemplo = (k) => PLANTILLAS[k].fn(PLANTILLAS[k].defecto);

test('el visor conserva el despiece y termina con todas las piezas del catálogo', () => {
  for (const c of CATALOGO) {
    const p = PLANTILLAS[c.plantilla],
      d = p.fn({ ...p.defecto, ...c.params });
    const previo = structuredClone(d);
    const { cajas, fases } = modeloVisor(d);
    assert.deepEqual(d, previo, c.id);
    for (const caja of cajas) {
      for (const k of ['dx', 'dy', 'dz']) assert.ok(Number.isFinite(caja[k]) && caja[k] > 0, c.id + ' ' + k);
      if (fases.length) assert.ok(fases.at(-1).visibles.includes(caja.id), c.id);
    }
  }
});

test('la letra R distingue las ruedas del banco y el faldón del escritorio', () => {
  const d = ejemplo('escritorio');
  assert.equal(d.cajas.find((c) => c.id === 'R').mat, d.piezas.find((p) => p.id === 'R').material);
  assert.equal(ejemplo('banco').cajas.filter((c) => c.mat === 'rueda').length, 4);
});

test('los travesaños centrales no flotan antes del paso de refuerzo', () => {
  const { cajas, fases } = modeloVisor(ejemplo('banco'));
  assert.ok(cajas.some((c) => c.id === 'C-ref'));
  assert.ok(!fases[1].visibles.includes('C-ref'));
  assert.ok(fases[3].nuevas.includes('C-ref'));
});

test('los cajones incluyen fondo, laterales y testeros, y la cama su viga', () => {
  for (const k of ['escritorio', 'cajonera']) {
    const { cajas } = modeloVisor(ejemplo(k));
    const n = cajas.filter((c) => c.id === 'F').length;
    assert.ok(n > 0);
    for (const id of ['S', 'L', 'D'])
      assert.equal(cajas.filter((c) => c.id === id).length, id === 'S' ? n : 2 * n);
  }
  assert.ok(modeloVisor(ejemplo('cama')).cajas.some((c) => c.id === 'E'));
});
