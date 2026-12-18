import { test } from 'node:test';
import assert from 'node:assert/strict';
import { limpiarPieza, partirHastaCaber, cabe, MAX_PIEZAS } from '../js/diseno.js';

test('31 cortes permiten encajar el panel completo en tableros de 1200 x 600', () => {
  const panel = limpiarPieza({ m: 'ply18', dx: 4000, dy: 4000 });
  const piezas = [panel];
  const stock = { largo: 1200, ancho: 600 };
  assert.equal(partirHastaCaber(piezas, 'ply18', stock), 31);
  assert.ok(piezas.every(p => cabe(p, stock)));
  assert.equal(piezas.reduce((area, p) => area + p.dx * p.dy, 0), 4000 * 4000);
});

test('al alcanzar el límite se detiene aunque queden piezas demasiado grandes', () => {
  const piezas = [limpiarPieza({ m: 'ply18', dx: 4000, dy: 4000 })];
  const stock = { largo: 600, ancho: 600 };
  assert.equal(partirHastaCaber(piezas, 'ply18', stock), MAX_PIEZAS - 1);
  assert.equal(piezas.length, MAX_PIEZAS);
  assert.ok(piezas.some(p => !cabe(p, stock)));
  assert.equal(partirHastaCaber(piezas, 'ply18', stock), 0);
  assert.equal(piezas.reduce((area, p) => area + p.dx * p.dy, 0), 4000 * 4000);
});
