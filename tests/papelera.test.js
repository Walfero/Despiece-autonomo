import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerPapelera, echarAPapelera, sacarDePapelera, haceCuanto } from '../js/papelera.js';

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const g = id => ({ id, plantilla: 'banco', params: { nombre: 'Banco ' + id }, fecha: 1 });
const DIA = 864e5;

test('papelera: guarda, lista lo más reciente primero, saca y caduca a los 30 días', () => {
  const a = mem(), t = 1_800_000_000_000;
  echarAPapelera({ g: g('p1'), i: 0, progreso: null }, t, a);
  echarAPapelera({ g: g('p2'), i: 1, progreso: null }, t + 1000, a);
  const l = leerPapelera(t + 2000, a);
  assert.deepEqual(l.map(r => r.g.id), ['p2', 'p1']);
  assert.equal(sacarDePapelera('p1', t + 2000, a).g.id, 'p1');
  assert.deepEqual(leerPapelera(t + 2000, a).map(r => r.g.id), ['p2']);
  assert.equal(leerPapelera(t + 31 * DIA, a).length, 0);
});

test('papelera: datos rotos no rompen nada', () => {
  const a = mem(); a.setItem('despiece:papelera', '{malo');
  assert.deepEqual(leerPapelera(Date.now(), a), []);
  a.setItem('despiece:papelera', JSON.stringify([{ g: { id: 3 } }, null, 'x']));
  assert.deepEqual(leerPapelera(Date.now(), a), []);
  assert.equal(haceCuanto(Date.now() - 3 * DIA), 'hace 3 días');
});
