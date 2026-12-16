import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRuta, construirRuta, idValido, HITOS, ETAPAS, esEnlaceV12 } from '../js/rutas.js';

test('tabla de rutas', () => {
  const casos = [
    ['', { vista: 'inicio' }], ['#', { vista: 'inicio' }], ['#/', { vista: 'inicio' }],
    ['#/catalogo', { vista: 'catalogo' }], ['#/proyectos', { vista: 'proyectos' }],
    ['#/p/ses', { vista: 'proyecto', id: 'ses', etapa: 'elegir', query: '' }],
    ['#/p/g1k2/compra', { vista: 'proyecto', id: 'g1k2', etapa: 'compra', query: '' }],
    ['#/p/ses/cortes?t=banco&largo=1600', { vista: 'proyecto', id: 'ses', etapa: 'cortes', query: 't=banco&largo=1600' }],
    ['#/p/ses/elegir/', { vista: 'proyecto', id: 'ses', etapa: 'elegir', query: '' }],
    ['#/tienda/abc', { vista: 'tienda', id: 'abc', pestana: 'compra' }],
    ['#/tienda/abc/mostrador', { vista: 'tienda', id: 'abc', pestana: 'mostrador' }],
    ['#/taller/abc', { vista: 'taller', id: 'abc', paso: null }],
    ['#/taller/abc/4', { vista: 'taller', id: 'abc', paso: 4 }],
    ['#t=banco&largo=1600', { vista: 'v12', query: 't=banco&largo=1600' }],
    ['#l=2000&f=800', { vista: 'v12', query: 'l=2000&f=800' }],
  ];
  for (const [h, esperado] of casos) assert.deepEqual(parseRuta(h), esperado, h);
});

test('rutas desconocidas o maliciosas llevan al inicio con aviso', () => {
  const malas = ['#/nada', '#/p', '#/p/', '#/p/../..', '#/p/ses/volar', '#/p/<script>/elegir', '#/p/ses/elegir/x', '#/tienda/a/b', '#/taller/a/x', '#/taller/a/99999',
    '#/catalogo/otro', '#x', '#/p/' + 'a'.repeat(41) + '/elegir', '#/p/%00/elegir', '#//', '#/p/a b/elegir', '#t', 5, null, undefined, {}];
  for (const h of malas) {
    const r = parseRuta(h);
    if (typeof h !== 'string') { assert.equal(r.vista, 'inicio'); continue; }
    assert.equal(r.vista, 'inicio', String(h));
    assert.ok(r.aviso, String(h));
  }
});

test('construirRuta es la inversa de parseRuta', () => {
  for (const h of ['#/', '#/catalogo', '#/proyectos', '#/p/ses/piezas', '#/p/g1/montar?t=mesa', '#/tienda/g1/mostrador', '#/taller/g1/3']) {
    const r = parseRuta(h);
    assert.equal(construirRuta(r), h === '#/p/ses/piezas' ? h : h);
  }
  assert.equal(construirRuta({ vista: 'proyecto', id: '../x', etapa: 'elegir' }), '#/');
  assert.equal(construirRuta({ vista: 'proyecto', id: 'a', etapa: 'zzz' }), '#/p/a/elegir');
  assert.equal(construirRuta(null), '#/');
});

test('ids y hitos', () => {
  assert.equal(idValido('ses'), true); assert.equal(idValido('g1k2_-'), true);
  for (const x of ['', 'a/b', 'a b', '..', 'á', 'x'.repeat(41), 5, null]) assert.equal(idValido(x), false);
  assert.equal(HITOS.length, 6);
  assert.ok(HITOS.every(h => ETAPAS.includes(h.etapa)));
  assert.equal(esEnlaceV12('#/p/ses/elegir?t=banco'), false);
});
