import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcular, planActual, tiendaId, costeDesde, costeDesdeInfo, precioPorMaterial, previaCatalogo, limpiarCache } from '../js/calculo.js';
import { estadoVacio } from '../js/estado.js';
import { elegirCatalogo, ponerParam, ponerAcabado } from '../js/acciones.js';
import { CATALOGO } from '../js/catalogo.js';
import { PLANTILLAS } from '../js/model.js';
import { planTodas } from '../js/plan.js';

test('calcular devuelve el mismo objeto mientras no cambien las entradas', () => {
  const st = estadoVacio();
  const a = calcular(st);
  assert.equal(calcular(st), a);
  ponerParam(st, 'largo', 150);
  const b = calcular(st);
  assert.notEqual(b, a);
  assert.equal(calcular(st), b);
  ponerAcabado(st, 'barniz');
  assert.notEqual(calcular(st), b);
});

test('tienda por defecto = la más barata; la elegida manda si es válida', () => {
  const st = estadoVacio(); const c = calcular(st);
  const min = Math.min(...c.planes.map(p => p.total));
  assert.equal(planActual(st, c).total, min);
  st.tienda = 'bricodepot'; assert.equal(tiendaId(st, c), 'bricodepot');
  st.tienda = 'nada'; assert.equal(planActual(st, c).total, min);
});

test('costeDesde = mínimo entre tiendas para las 20 ideas, y se memoriza', () => {
  limpiarCache();
  for (const c of CATALOGO) {
    const pl = PLANTILLAS[c.plantilla];
    const d = pl.fn({ ...JSON.parse(JSON.stringify(pl.defecto)), ...JSON.parse(JSON.stringify(c.params)) });
    const esperado = Math.min(...planTodas(d, { kerf: 4, precios: {} }).map(p => p.total));
    assert.equal(costeDesde(c, { precios: {}, kerf: 4 }), esperado, c.id);
    assert.equal(costeDesdeInfo(c, { precios: {}, kerf: 4 }), costeDesdeInfo(c, { precios: {}, kerf: 4 }));
    assert.ok(previaCatalogo(c).ficha);
  }
  assert.notEqual(costeDesde(CATALOGO[0], { precios: { 'leroy.ply18': 500, 'obramat.ply18': 500, 'bricodepot.ply18': 500 }, kerf: 4 }), costeDesde(CATALOGO[0], { precios: {}, kerf: 4 }));
});

test('precio por material: uno por opción de tablero; null si no hay selector', () => {
  const st = estadoVacio(); elegirCatalogo(st, 'libreria');
  const r = precioPorMaterial(st);
  assert.equal(r.length, 4);
  assert.ok(r.every(x => x.desde > 0));
  const b = estadoVacio();
  assert.equal(precioPorMaterial(b), null);
});
