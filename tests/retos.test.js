import test from 'node:test';
import assert from 'node:assert/strict';
import { RETOS, retoDeLaSemana, participantes, lunesDe } from '../js/retos.js';

test('el lunes empieza la semana y el reto dura 7 días', () => {
  const mie = new Date(2026, 11, 16, 18).getTime(); // miércoles
  assert.equal(new Date(lunesDe(mie)).getDay(), 1);
  const r = retoDeLaSemana(mie);
  assert.equal(r.inicio, new Date(2026, 11, 14).getTime());
  assert.equal(r.fin, new Date(2026, 11, 21).getTime());
  assert.equal(r.quedan, 5);
  assert.equal(retoDeLaSemana(new Date(2026, 11, 20, 23).getTime()).quedan, 1);
});
test('cada semana cambia y todos los retos salen', () => {
  const vistos = new Set();
  for (let i = 0; i < RETOS.length; i++) vistos.add(retoDeLaSemana(new Date(2027, 0, 6 + 7 * i).getTime()).id);
  assert.equal(vistos.size, RETOS.length);
  assert.equal(retoDeLaSemana(new Date(2026, 11, 14).getTime()).id, retoDeLaSemana(new Date(2026, 11, 20, 22).getTime()).id);
});
test('participan solo los de esta semana que cumplen, los más gustados primero', () => {
  const r = { ...RETOS.find(x => x.id === 'barato'), inicio: 100, fin: 200 };
  const p = (id, creado, coste, me_gusta = 0) => ({ id, creado, coste, me_gusta, copias: 0 });
  const l = participantes([p('a', 150, 40), p('b', 160, 60), p('c', 50, 20), p('d', 170, 50, 3), p('e', 180, null), { ...p('f', 190, 10, 9), ejemplo: true }], r);
  assert.deepEqual(l.map(x => x.id), ['d', 'a']);
});
