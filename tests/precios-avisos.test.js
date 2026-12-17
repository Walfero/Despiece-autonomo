import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avisarPrecio } from '../js/comunidad.js';

test('avisarPrecio manda solo producto, tienda y precios, sin sesión, y descarta datos raros', async () => {
  const enviados = [];
  globalThis.fetch = async (url, o) => { enviados.push({ url, o }); return { ok: true, status: 201 }; };
  assert.equal(await avisarPrecio({ tienda: 'leroy', producto: 'ply18', antes: 52.99, ahora: '49.9' }), true);
  assert.equal(enviados.length, 1);
  assert.match(enviados[0].url, /\/rest\/v1\/precios_avisos$/);
  assert.equal(enviados[0].o.headers.Authorization, undefined);
  assert.deepEqual(JSON.parse(enviados[0].o.body), { tienda: 'leroy', producto: 'ply18', precio_app: 52.99, precio_nuevo: 49.9 });
  for (const malo of [{ tienda: 'amazon', producto: 'ply18', antes: 1, ahora: 2 }, { tienda: 'leroy', producto: 'x;drop', antes: 1, ahora: 2 },
    { tienda: 'leroy', producto: 'ply18', antes: 1, ahora: 1 }, { tienda: 'leroy', producto: 'ply18', antes: 1, ahora: -3 }])
    assert.equal(await avisarPrecio(malo), false);
  assert.equal(enviados.length, 1);
});

test('el SQL de avisos de precio deja avisar y leer sin cuenta, con tiendas y productos acotados', () => {
  const sql = readFileSync(new URL('../supabase/precios.sql', import.meta.url), 'utf8');
  assert.match(sql, /create table if not exists public\.precios_avisos/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /tienda in \('leroy', 'obramat', 'bricodepot'\)/);
  assert.match(sql, /grant select, insert on public\.precios_avisos to anon, authenticated/);
});
