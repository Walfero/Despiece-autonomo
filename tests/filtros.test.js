import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluar, contar, opcionesFiltro, sinResultados, filtrosActivos, sinFiltro, FILTROS_VACIOS, claveHerramienta, herramientasFaltan } from '../js/filtros.js';
import { CATALOGO, GRUPOS } from '../js/catalogo.js';
import { previaCatalogo, costeDesdeInfo } from '../js/calculo.js';
import { estadoVacio } from '../js/estado.js';
import { ponerHerramienta, quitarFiltro, ponerFiltros } from '../js/acciones.js';

// Con todos los precios calculados (así los contadores son exactos)
const datos = c => ({ ficha: previaCatalogo(c).ficha, total: c.plantilla === 'medida' ? null : costeDesdeInfo(c).total });
const grupos = GRUPOS.map(g => g[0]);

test('sin filtros pasan las 20 ideas; los contadores de cada grupo suman 20', () => {
  assert.equal(contar(CATALOGO, FILTROS_VACIOS, datos).n, CATALOGO.length);
  const op = opcionesFiltro(CATALOGO, FILTROS_VACIOS, datos, grupos);
  assert.equal(grupos.reduce((s, g) => s + op.grupo[g].n, 0), CATALOGO.length);
  assert.equal(op.grupo.todo.n, CATALOGO.length);
});

test('el contador de un chip coincide con lo que se vería al pulsarlo', () => {
  const f = { ...FILTROS_VACIOS, dificultad: 1 };
  const op = opcionesFiltro(CATALOGO, f, datos, grupos);
  for (const g of grupos) assert.equal(op.grupo[g].n, CATALOGO.filter(c => evaluar(c, { ...f, grupo: g }, datos(c)) === true).length);
  assert.equal(op.barato.n, CATALOGO.filter(c => evaluar(c, { ...f, barato: true }, datos(c)) === true).length);
  assert.ok(op.barato.completo);
});

test('un chip sin resultados se desactiva, salvo que ya esté pulsado', () => {
  const f = { ...FILTROS_VACIOS, q: 'zzzz-no-existe' };
  const op = opcionesFiltro(CATALOGO, f, datos, grupos);
  assert.equal(op.dificultad[1].n, 0);
  assert.equal(sinResultados(op.dificultad[1], false), true);
  assert.equal(sinResultados(op.dificultad[1], true), false);
  assert.equal(sinResultados({ n: 0, completo: false }, false), false, 'si faltan precios no se desactiva');
});

test('"Menos de 100 €" depende de un precio: sin calcular es null y el contador queda incompleto', () => {
  const c = CATALOGO.find(x => x.plantilla !== 'medida');
  const d = { ficha: previaCatalogo(c).ficha, total: null };
  assert.equal(evaluar(c, { ...FILTROS_VACIOS, barato: true }, d), null);
  const r = contar([c], { ...FILTROS_VACIOS, barato: true }, () => d);
  assert.deepEqual(r, { n: 0, completo: false });
  assert.equal(evaluar(c, { ...FILTROS_VACIOS, barato: true }, { ...d, total: 99.9 }), true);
  assert.equal(evaluar(c, { ...FILTROS_VACIOS, barato: true }, { ...d, total: 100 }), false);
});

test('los filtros puestos se pueden quitar de uno en uno', () => {
  const f = { grupo: 'taller', dificultad: 2, sinExtra: true, barato: true, q: ' mesa ' };
  const act = filtrosActivos(f, g => g.toUpperCase());
  assert.deepEqual(act.map(a => a.clave), ['grupo', 'dificultad', 'sinExtra', 'barato', 'q']);
  assert.equal(act[0].texto, 'TALLER');
  let g = f;
  for (const a of act) { g = sinFiltro(g, a.clave); assert.equal(filtrosActivos(g).length, act.length - act.indexOf(a) - 1); }
  assert.deepEqual(g, FILTROS_VACIOS);
  assert.deepEqual(sinFiltro(f, 'nada'), f, 'una clave desconocida no cambia nada');
  const st = estadoVacio(); ponerFiltros(st, { dificultad: 3, barato: true });
  quitarFiltro(st, 'barato'); assert.equal(st.ui.filtros.barato, false); assert.equal(st.ui.filtros.dificultad, 3);
});

test('herramientas: la clave es estable y "te faltan" resta lo que tengo', () => {
  const lista = ['Taladro atornillador', 'Metro, lápiz y escuadra', 'Dos sargentos'];
  assert.equal(claveHerramienta('Metro, lápiz y escuadra'), claveHerramienta('metro, LAPIZ y escuadra'));
  assert.match(claveHerramienta('Broca Forstner de 35 mm (bisagras)'), /^h-[a-z0-9-]+$/);
  assert.deepEqual(herramientasFaltan(lista, {}), lista);
  assert.deepEqual(herramientasFaltan(lista, undefined), lista);
  const st = estadoVacio();
  ponerHerramienta(st, lista[0], true); ponerHerramienta(st, lista[2], true);
  assert.deepEqual(herramientasFaltan(lista, st.ui.herramientas), [lista[1]]);
  ponerHerramienta(st, lista[0], false);
  assert.deepEqual(herramientasFaltan(lista, st.ui.herramientas), [lista[0], lista[1]]);
  assert.deepEqual(herramientasFaltan([], st.ui.herramientas), []);
});

test('lo que tengo no pasa del límite del estado y no admite claves raras', () => {
  const st = estadoVacio();
  for (let i = 0; i < 80; i++) ponerHerramienta(st, `Herramienta número ${i}`, true);
  assert.ok(Object.keys(st.ui.herramientas).length <= 60);
  ponerHerramienta(st, '__proto__', true); ponerHerramienta(st, '', true);
  assert.ok(Object.keys(st.ui.herramientas).every(k => /^h-[a-z0-9-]+$/.test(k)));
});

test('«Con mis herramientas»: las que ya tienes no cuentan como extra', async () => {
  const { evaluar, claveHerramienta, FILTROS_VACIOS } = await import('../js/filtros.js');
  const c = { plantilla: 'caja', grupo: 'casa', nombre: 'x', desc: '' };
  const ficha = { dificultad: 1, extra: ['Broca Forstner de 35 mm (bisagras)'] };
  const f = { ...FILTROS_VACIOS, sinExtra: true };
  assert.equal(evaluar(c, f, { ficha, total: 50 }), false);
  assert.equal(evaluar(c, f, { ficha, total: 50, tengo: { [claveHerramienta('Broca Forstner de 35 mm (bisagras)')]: true } }), true);
});
