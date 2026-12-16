import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATALOGO } from '../js/catalogo.js';

const leer = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const index = leer('index.html');

test('los títulos escritos en index.html son los de las pantallas reales', () => {
  const fuentes = { elegir: 'elegir', piezas: 'piezas', compra: 'compra', cortes: 'cortes', montar: 'montar', catalogo: 'catalogo', proyectos: 'proyectos' };
  for (const [e, vista] of Object.entries(fuentes)) {
    const t = new RegExp(`data-e="${e}"><h1[^>]*>([^<]+)</h1>`).exec(index)?.[1];
    assert.ok(t, `falta el título estático de ${e}`);
    assert.ok(leer(`js/ui/vistas/${vista}.js`).includes(`>${t}</h1>`), `${e}: "${t}" no coincide con la pantalla`);
  }
  const inicio = leer('js/ui/vistas/inicio.js');
  for (const e of ['inicio-nuevo', 'inicio']) assert.ok(inicio.includes(new RegExp(`data-e="${e}"><h1[^>]*>([^<]+)`).exec(index)[1]), e);
});

test('el botón estático de Inicio dice cuántas ideas hay', () => {
  assert.ok(index.includes(`Ver las ${CATALOGO.length} ideas`));
});

test('cada ruta que pone tema.js tiene su título en index.html', () => {
  const rutas = [...leer('js/tema.js').matchAll(/ruta = (?:nuevo \? )?'([a-z-]+)'/g)].map(m => m[1]);
  for (const r of new Set(['inicio-nuevo', 'inicio', 'elegir', 'piezas', 'compra', 'cortes', 'montar', 'catalogo', 'proyectos', ...rutas]))
    assert.ok(index.includes(`data-e="${r}"`), r);
});
