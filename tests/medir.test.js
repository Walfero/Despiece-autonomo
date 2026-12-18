import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EVENTOS, eventoDeRuta, puedeMedir } from '../js/medir.js';

test('cada pantalla cuenta como su paso', () => {
  assert.equal(eventoDeRuta({ vista: 'inicio' }), 'explorar');
  assert.equal(eventoDeRuta({ vista: 'comunidad', id: 'x' }), 'ficha');
  assert.equal(eventoDeRuta({ vista: 'proyecto', etapa: 'compra' }), 'compra');
  assert.equal(eventoDeRuta({ vista: 'taller' }), 'taller');
  assert.equal(eventoDeRuta({ vista: 'legal' }), null);
});

test('solo mide en la web publicada y nunca si el navegador pide no rastrear', () => {
  const web = { hostname: 'walfero.github.io' };
  assert.equal(puedeMedir({}, web), true);
  assert.equal(puedeMedir({ doNotTrack: '1' }, web), false);
  assert.equal(puedeMedir({ globalPrivacyControl: true }, web), false);
  assert.equal(puedeMedir({}, { hostname: 'localhost' }), false);
  assert.equal(puedeMedir({}, { ...web, search: '?comprobar=75' }), false);
});

test('la tabla acepta exactamente los mismos pasos y solo guarda el paso', () => {
  const sql = readFileSync(new URL('../supabase/eventos.sql', import.meta.url), 'utf8');
  const lista = [...sql.match(/tipo in \(([^)]*)\)/)[1].matchAll(/'([a-z]+)'/g)].map(m => m[1]);
  assert.deepEqual(lista, EVENTOS);
  assert.match(sql, /grant insert \(tipo\) on public\.eventos/);
  assert.doesNotMatch(sql, /grant select on public\.eventos/);
});
