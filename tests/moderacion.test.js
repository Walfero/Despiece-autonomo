import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const almacen = new Map();
globalThis.localStorage = { getItem: k => (almacen.has(k) ? almacen.get(k) : null), setItem: (k, v) => almacen.set(k, String(v)), removeItem: k => almacen.delete(k) };
const { bloqueados, alternarBloqueo, sinBloqueados, MOTIVOS, denunciar } = await import('../js/comunidad.js');
const { parseRuta, construirRuta } = await import('../js/rutas.js');

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';

test('bloquear y desbloquear filtra lo de esa persona', () => {
  assert.deepEqual(bloqueados(), []);
  assert.equal(alternarBloqueo(A), true);
  assert.equal(alternarBloqueo('no-es-id'), false);
  assert.deepEqual(sinBloqueados([{ autor: A }, { autor: B }]), [{ autor: B }]);
  assert.equal(alternarBloqueo(A), false);
  assert.equal(sinBloqueados([{ autor: A }]).length, 1);
});

test('denunciar pide cuenta y motivos conocidos', async () => {
  assert.deepEqual(MOTIVOS.map(m => m[0]), ['spam', 'ofensivo', 'peligroso', 'otro']);
  await assert.rejects(denunciar('proyecto', A, 'spam'), /correo/);
});

test('ruta de privacidad y condiciones', () => {
  assert.deepEqual(parseRuta('#/legal'), { vista: 'legal' });
  assert.equal(construirRuta({ vista: 'legal' }), '#/legal');
});

test('el SQL de moderación coincide con lo que usa la app', () => {
  const sql = readFileSync(new URL('../supabase/moderacion.sql', import.meta.url), 'utf8');
  for (const m of MOTIVOS) assert.ok(sql.includes(`'${m[0]}'`), m[0]);
  for (const x of ['public.denuncias', 'borrar_mi_cuenta', 'oculto', '>= 3']) assert.ok(sql.includes(x), x);
});

test('gustos: afinidad sube lo que interesa y lo de tu nivel', async () => {
  const { afinidad, limpiarGustos, guardarGustos, leerGustos, preguntado } = await import('../js/gustos.js');
  assert.equal(preguntado(), false);
  assert.deepEqual(limpiarGustos({ nivel: 9, intereses: ['casa', 'x', 'casa'] }), { nivel: 0, intereses: ['casa'] });
  const g = { nivel: 1, intereses: ['taller'] };
  assert.ok(afinidad({ categoria: 'taller', plantilla: 'caja' }, g) > afinidad({ categoria: 'casa', plantilla: 'armario' }, g));
  assert.equal(afinidad({ categoria: 'casa', plantilla: 'armario' }, null), 1);
  guardarGustos(g); assert.deepEqual(leerGustos(), g); assert.equal(preguntado(), true);
});

test('permisos.sql deja cambiar solo los textos y fotos, nunca las cifras ni la moderación', () => {
  const sql = readFileSync(new URL('../supabase/permisos.sql', import.meta.url), 'utf8');
  assert.match(sql, /revoke all on public\.proyectos/);
  const upd = sql.match(/grant update \(([^)]*)\) on public\.proyectos/)[1];
  const ins = sql.match(/grant insert \(([^)]*)\) on public\.proyectos/)[1];
  for (const c of ['me_gusta', 'copias', 'hechos', 'oculto', 'ejemplo', 'creado', 'autor', 'comentarios']) {
    assert.ok(!upd.includes(c) && !new RegExp(`\\b${c}\\b`).test(ins), c);
  }
});
