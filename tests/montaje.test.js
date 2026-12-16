import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANTILLAS } from '../js/model.js';
import { CATALOGO } from '../js/catalogo.js';
import { fasesMontaje, direccionEntrada } from '../js/montaje.js';
import { vistaPaso } from '../js/dibujo.js';

const disenoDe = id => { const c = CATALOGO.find(x => x.id === id); const pl = PLANTILLAS[c.plantilla]; return pl.fn({ ...pl.defecto, ...c.params }); };

test('banco: cada pieza aparece en el primer paso que la nombra y las ruedas con su herraje', () => {
  const f = fasesMontaje(disenoDe('banco-ruedas'));
  assert.deepEqual(f[0].nuevas, ['A']);
  assert.deepEqual(f[1].nuevas, ['C']); assert.deepEqual(f[1].foco, ['A']);
  assert.ok(f.some(x => x.nuevas.includes('R')), 'las ruedas aparecen en el paso de las ruedas');
  assert.ok(!f[0].visibles.includes('D'), 'el tablero no se ve antes de ponerlo');
  assert.ok(f.at(-1).nuevas.includes('D'));
  const ids = new Set(disenoDe('banco-ruedas').cajas.map(c => c.id));
  assert.deepEqual(new Set(f.at(-1).visibles), ids, 'al final se ve el mueble entero');
});

test('todo el catálogo: al final del montaje se ven todas las piezas del dibujo y cada esquema se dibuja', () => {
  for (const c of CATALOGO) {
    const d = disenoDe(c.id);
    const f = fasesMontaje(d);
    assert.equal(f.length, d.pasos.length, c.id);
    if (!d.cajas.length) continue;
    assert.deepEqual(new Set(f.at(-1).visibles), new Set(d.cajas.map(x => x.id)), c.id);
    f.forEach((fa, i) => {
      const svg = vistaPaso(d.cajas, fa, { direccion: direccionEntrada, numero: i + 1 });
      assert.match(svg, /^<svg/, `${c.id} paso ${i + 1}`);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `${c.id} paso ${i + 1}`);
    });
  }
});

test('las piezas nuevas entran desde fuera: el tablero desde arriba, las puertas por delante, las baldas por delante', () => {
  const b = disenoDe('banco-ruedas');
  const montadas = b.cajas.filter(c => c.id !== 'D');
  assert.deepEqual(direccionEntrada(b.cajas.find(c => c.id === 'D'), montadas), { eje: 'z', signo: 1 });
  const a = disenoDe('armario-garaje');
  const cuerpo = a.cajas.filter(c => ['A', 'B', 'Z'].includes(c.id));
  assert.deepEqual(direccionEntrada(a.cajas.find(c => c.id === 'C'), cuerpo), { eje: 'y', signo: -1 });
  assert.equal(direccionEntrada(a.cajas[0], []), null);
});

test('nunca lanza con datos raros', () => {
  assert.deepEqual(fasesMontaje(null), []);
  assert.deepEqual(fasesMontaje({ pasos: ['x'], cajas: [], piezas: [] }), [{ i: 0, nuevas: [], foco: [], visibles: [] }]);
});
