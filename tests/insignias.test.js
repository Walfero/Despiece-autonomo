import test from 'node:test';
import assert from 'node:assert/strict';
import { insignias } from '../js/insignias.js';

test('sin nada: ninguna ganada y las dos primeras como siguientes', () => {
  const r = insignias();
  assert.deepEqual(r.ganadas, []);
  assert.deepEqual(r.siguientes.map(i => i.id), ['primero', 'hecho']);
});
test('cuenta proyectos, me gusta, copias, «lo he hecho» y reto', () => {
  const mie = new Date(2026, 11, 16, 12).getTime(); // semana del reto «exterior»
  const lista = [{ categoria: 'exterior', creado: mie, me_gusta: 7, copias: 1 }, { categoria: 'casa', creado: mie, me_gusta: 4, copias: 0 }, { categoria: 'exterior', creado: mie, me_gusta: 50, copias: 9, ejemplo: true }];
  const r = insignias({ lista, hechos: 1, seguidores: 3 });
  assert.deepEqual(r.datos, { proyectos: 2, hechos: 1, seguidores: 3, ganados: 0, gustos: 11, copias: 1, retos: 1 });
  assert.deepEqual(r.ganadas.map(i => i.id), ['primero', 'hecho', 'reto', 'copiado', 'gustos10']);
  assert.deepEqual(r.siguientes.map(i => i.id), ['ganador', 'taller5']);
});
test('ganar un reto da su insignia', () => {
  assert.ok(insignias({ lista: [{ creado: 1 }], ganados: 1 }).ganadas.some(i => i.id === 'ganador'));
});
test('cada insignia se avisa una sola vez', async () => {
  const datos = new Map();
  globalThis.localStorage = { getItem: k => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v), removeItem: k => datos.delete(k) };
  const { insigniasNuevas } = await import('../js/insignias.js');
  const g = insignias({ lista: [{ creado: 1, copias: 1 }] }).ganadas;
  assert.deepEqual(insigniasNuevas(g).map(i => i.id), ['primero', 'copiado']);
  assert.deepEqual(insigniasNuevas(g), []);
  assert.deepEqual(insigniasNuevas(insignias({ lista: [{ creado: 1, copias: 1 }], hechos: 1 }).ganadas).map(i => i.id), ['hecho']);
});
