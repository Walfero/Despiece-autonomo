import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { avisosCifras } = await import('../js/comunidad.js');
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const mios = [{ id: A, titulo: 'Banco', me_gusta: 5, copias: 3 }, { id: B, titulo: 'Estantería', me_gusta: 2, copias: 0 }];

test('la primera vez solo toma la foto', () => {
  const r = avisosCifras(mios, null, 9);
  assert.deepEqual(r.lista, []);
  assert.deepEqual(r.foto[A], { g: 5, c: 3 });
});
test('avisa de lo que ha subido y pone primero las copias', () => {
  const r = avisosCifras(mios, { [A]: { g: 4, c: 1 }, [B]: { g: 0, c: 0 } }, 9);
  assert.deepEqual(r.lista.map(x => [x.titulo, x.gustos, x.copias, x.creado]), [['Banco', 1, 2, 9], ['Estantería', 2, 0, 9]]);
});
test('nada si no sube o baja (quitan un me gusta)', () => {
  assert.deepEqual(avisosCifras(mios, { [A]: { g: 6, c: 3 }, [B]: { g: 2, c: 0 } }).lista, []);
});
test('un proyecto nuevo cuenta desde cero', () => {
  assert.equal(avisosCifras(mios, { [B]: { g: 2, c: 0 } }).lista[0].copias, 3);
});
