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

import { costeGuardado } from '../js/calculo.js';
import { guardarProyecto, abrirGuardado, sincronizarAbierto } from '../js/acciones.js';

test('costeGuardado: cada guardado se calcula con sus propias medidas, abierto o no', () => {
  const st = estadoVacio();
  elegirCatalogo(st, 'zapatero'); const idA = guardarProyecto(st, planActual(st).total);
  elegirCatalogo(st, 'cajonera'); const idB = guardarProyecto(st, planActual(st).total);
  const gA = st.guardados.find(g => g.id === idA), gB = st.guardados.find(g => g.id === idB);
  // Con B abierto, el coste de A no es el de B
  const cA = costeGuardado(st, gA), cB = costeGuardado(st, gB);
  assert.notEqual(cA.total, cB.total);
  assert.equal(cB.total, planActual(st).total);
  // y coincide con lo que se vería al abrir A
  abrirGuardado(st, idA);
  assert.equal(planActual(st).total, cA.total);
  assert.equal(costeGuardado(st, gB).total, cB.total, 'abrir A no cambia el coste de B');
});

test('costeGuardado: sigue los precios editados y no falla con guardados rotos', () => {
  const st = estadoVacio(); elegirCatalogo(st, 'zapatero');
  const id = guardarProyecto(st, 1); const g = st.guardados.find(x => x.id === id);
  const antes = costeGuardado(st, g).total;
  st.precios = { ...st.precios, 'leroy.mel16': 500, 'obramat.mel16': 500, 'bricodepot.mel16': 500 };
  assert.ok(costeGuardado(st, g).total > antes);
  assert.equal(costeGuardado(st, null), null);
  assert.equal(costeGuardado(st, { plantilla: 'no-existe', params: {} }), null);
  assert.ok(Number.isFinite(costeGuardado(st, { plantilla: 'banco', params: { largo: 'x' } }).total));
});

test('sincronizarAbierto: abrir un guardado sin fecha no le pone la de hoy; cambiarlo sí', () => {
  const st = estadoVacio(); elegirCatalogo(st, 'zapatero');
  const id = guardarProyecto(st, 50);
  const g = st.guardados.find(x => x.id === id);
  delete g.modificado; g.fecha = 0;
  sincronizarAbierto(st, 80);
  assert.equal(g.total, 80); assert.equal(g.modificado, undefined, 'sin cambios en el mueble no hay fecha nueva');
  ponerParam(st, 'alto', 120); sincronizarAbierto(st, 90);
  assert.ok(g.modificado > 0, 'al cambiar el mueble sí');
});

test('ponerParam: al pasarse del límite deja el máximo y explica qué pasó', () => {
  const st = estadoVacio(); elegirCatalogo(st, 'mueble-tv');
  const r = ponerParam(st, 'ancho', 250);
  assert.equal(r.valor, 180);
  assert.match(r.aviso, /has puesto 250 cm, pero el máximo es 180 cm\. Lo hemos dejado en 180 cm/);
  assert.equal(ponerParam(st, 'ancho', 150).aviso, null);
  assert.match(ponerParam(st, 'ancho', 5).aviso, /mínimo/);
});

test('ajusteQueAhorra propone la medida que ahorra un tablero casi vacío', async () => {
  const { ajusteQueAhorra } = await import('../js/calculo.js');
  const st = estadoVacio();
  assert.equal(ajusteQueAhorra(st), null);
  const idea = CATALOGO.find(c => c.id === 'cajonera');
  elegirCatalogo(st, idea.id);
  const aj = ajusteQueAhorra(st);
  assert.ok(aj, 'la cajonera por defecto deja un tablero casi vacío');
  assert.equal(aj.k, 'alto');
  assert.ok(aj.valor >= 70 && aj.valor < 80 && aj.ahorro > 5);
});

test('ajustePiezaQueAhorra recorta la pieza que va sola en un tablero del diseño propio', async () => {
  const { ajustePiezaQueAhorra } = await import('../js/calculo.js');
  const { medidasTotales } = await import('../js/diseno.js');
  const base = { m: 'mel16', t: 'z', y: 0, z: 0, dz: 16, f: 'recta', r: 0, b: 0 };
  const st = estadoVacio(); st.plantilla = 'diseno';
  const dis = [{ ...base, n: 'Tapa', x: 0, dx: 2000, dy: 1000 }, { ...base, n: 'Balda', x: 0, z: 400, dx: 440, dy: 1000 }];
  st.proyectos.diseno = { ...st.proyectos.diseno, dis, ...medidasTotales(dis) };
  const aj = ajustePiezaQueAhorra(st);
  assert.deepEqual([aj.nombre, aj.k, aj.valor, aj.indices], ['Balda', 'dx', 43, [1]]);
  assert.ok(aj.ahorro > 5);
  assert.equal(ajustePiezaQueAhorra(estadoVacio()), null);
});

test('materialQueAhorra propone otro material solo si ahorra de verdad y sirve', async () => {
  const { materialQueAhorra } = await import('../js/calculo.js');
  const st = estadoVacio(); elegirCatalogo(st, 'estanteria-garaje');
  const m = materialQueAhorra(st);
  assert.equal(m.valor, 'mel16'); assert.ok(m.ahorro >= 10);
  ponerAcabado(st, 'lasur');
  assert.notEqual(materialQueAhorra(st)?.valor, 'mel16', 'en exterior no se propone melamina');
  const st2 = estadoVacio(); elegirCatalogo(st2, 'cajonera');
  assert.notEqual(materialQueAhorra(st2)?.valor, 'mdf16', 'MDF solo si se pinta');
});
