import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leerEnlace, hashActual, enlaceCompartir, esEnlaceV12 } from '../js/enlace.js';
import { migrar, estadoVacio } from '../js/estado.js';
import { elegirCatalogo } from '../js/acciones.js';
import { PLANTILLAS } from '../js/model.js';
import { CATALOGO } from '../js/catalogo.js';
import { calcular, planActual } from '../js/calculo.js';

const v12 = JSON.parse(readFileSync(new URL('./fixtures/v12.json', import.meta.url)));

// Copia literal de hashActual de la v12 (js/app.js), como referencia de formato.
function hashV12(st) {
  const p = st.proyectos[st.plantilla];
  const h = new URLSearchParams({ t: st.plantilla });
  if (p.catalogo) h.set('c', p.catalogo);
  if (p.nombre && p.nombre !== PLANTILLAS[st.plantilla].defecto.nombre) h.set('n', p.nombre);
  for (const d of PLANTILLAS[st.plantilla].params) h.set(d.k, d.tipo === 'bool' ? (p[d.k] ? 1 : 0) : p[d.k]);
  if (st.plantilla === 'medida') h.set('d', JSON.stringify(p.lista.map(x => [x.nombre, x.material, x.largo, x.ancho, x.cantidad])));
  return h.toString();
}

test('hashActual es idéntico al de la v12 en las 9 plantillas y las 20 ideas', () => {
  for (const id of Object.keys(PLANTILLAS).filter(k => k !== 'diseno')) { const st = estadoVacio(); st.plantilla = id; assert.equal(hashActual(st), hashV12(st), id); } // «diseno» es nueva (v21)
  for (const c of CATALOGO.filter(x => x.plantilla !== 'diseno')) { const st = estadoVacio(); elegirCatalogo(st, c.id); assert.equal(hashActual(st), hashV12(st), c.id); }
});

test('hash fijo del banco por defecto y de una medida', () => {
  const st = estadoVacio();
  assert.equal(hashActual(st), 't=banco&largo=1600&fondo=900&alto=900&vuelo=40&ruedas=1&alturaRueda=125&balda=1&centrales=1');
  st.plantilla = 'medida';
  assert.match(hashActual(st), /^t=medida&d=%5B%5B%22Lateral%22%2C%22ply18%22%2C600%2C400%2C2%5D/);
});

test('ida y vuelta: leer lo que se compartió da el mismo proyecto y el mismo total', () => {
  for (const c of CATALOGO) {
    const a = estadoVacio(); elegirCatalogo(a, c.id);
    const enlace = enlaceCompartir(a, 'https://x.test/app/');
    assert.ok(enlace.startsWith('https://x.test/app/#t='));
    const b = estadoVacio(); assert.equal(leerEnlace(b, enlace.slice(enlace.indexOf('#'))), true);
    assert.deepEqual(b.proyectos[b.plantilla], a.proyectos[a.plantilla], c.id);
    assert.equal(planActual(b).total, planActual(a).total, c.id);
  }
});

test('el enlace manda sobre lo guardado, con el mismo total que en v12', () => {
  const st = migrar(JSON.parse(JSON.stringify(v12)));
  leerEnlace(st, '#t=estanteria&c=libreria&n=Mi%20librer%C3%ADa&alto=1500&ancho=700&baldas=3&tablero=mel16');
  assert.equal(st.plantilla, 'estanteria');
  const p = st.proyectos.estanteria;
  assert.deepEqual([p.alto, p.ancho, p.baldas, p.tablero, p.nombre, p.catalogo], [1500, 700, 3, 'mel16', 'Mi librería', 'libreria']);
});

test('enlaces viejos #l=', () => {
  const st = estadoVacio();
  assert.equal(esEnlaceV12('#l=2000&f=800'), true);
  leerEnlace(st, '#l=2000&f=800&a=850&ru=0&b=0');
  const p = st.proyectos.banco;
  assert.deepEqual([st.plantilla, p.largo, p.fondo, p.alto, p.ruedas, p.balda, p.centrales], ['banco', 2000, 800, 850, false, false, true]);
  const b = estadoVacio(); leerEnlace(b, '#l=abc&a=');
  assert.equal(b.proyectos.banco.largo, 1600);
});

test('"a medida" con d= de 60 filas y límites', () => {
  const st = estadoVacio();
  const d = Array.from({ length: 80 }, (_, i) => [`P${i}`, 'ply18', 500 + i, 300, 1]);
  leerEnlace(st, '#t=medida&d=' + encodeURIComponent(JSON.stringify(d)));
  assert.equal(st.proyectos.medida.lista.length, 60);
  const e = estadoVacio();
  leerEnlace(e, '#t=medida&d=' + encodeURIComponent(JSON.stringify([['a', 'ply18', 1e9, 5, 1e9], 'x', ['b', '__proto__', -1, 'z', 0]])));
  assert.deepEqual(e.proyectos.medida.lista.map(x => [x.largo, x.cantidad, x.material]), [[10000, 500, 'ply18'], [0, 1, 'ply18']]);
  const roto = estadoVacio(); leerEnlace(roto, '#t=medida&d={no');
  assert.ok(roto.proyectos.medida.lista.length > 0);
});

test('<script> en el nombre se queda como texto y se recorta', () => {
  const st = estadoVacio();
  leerEnlace(st, '#t=caja&n=' + encodeURIComponent('<script>alert(1)</script>' + 'x'.repeat(100)));
  assert.equal(st.proyectos.caja.nombre.length, 60);
  assert.ok(st.proyectos.caja.nombre.startsWith('<script>'));
});

test('plantilla inexistente o vacía: no cambia nada', () => {
  for (const q of ['#t=constructor', '#t=__proto__', '#t=', '', '#x=1', '#t=banco&largo=1e7&alto=-5']) {
    const st = estadoVacio(); const antes = JSON.stringify(st);
    const r = leerEnlace(st, q);
    if (!r) assert.equal(JSON.stringify(st), antes, q);
    else assert.ok(st.proyectos.banco.largo <= 2440 && st.proyectos.banco.alto >= 600, q);
  }
});

test('el total de un enlace v12 coincide con el cálculo directo del motor', async () => {
  const { planTodas } = await import('../js/plan.js');
  const st = estadoVacio();
  leerEnlace(st, '#t=cajonera&c=cajonera&cajones=3&alto=700');
  const diseno = PLANTILLAS.cajonera.fn(st.proyectos.cajonera);
  const directo = planTodas(diseno, { kerf: 4, precios: {}, retales: [] }).map(p => p.total);
  assert.deepEqual(calcular(st).planes.map(p => p.total), directo);
});

test('abrir un enlace compartido olvida la tienda elegida antes: el total es el de la más barata', () => {
  for (const hash of ['t=banco&largo=1500', 'l=1600&f=900']) {
    const st = estadoVacio(); st.tienda = 'bricodepot';
    assert.ok(leerEnlace(st, hash));
    assert.equal(st.tienda, null);
    assert.equal(planActual(st).total, Math.min(...calcular(st).planes.map(p => p.total)));
  }
  const st = estadoVacio(); st.tienda = 'obramat';
  assert.equal(leerEnlace(st, 't=no-existe'), false);
  assert.equal(st.tienda, 'obramat', 'un enlace roto no toca nada');
});

test('un enlace parcial aplicado sobre un proyecto abierto parte de los valores por defecto', () => {
  const st = estadoVacio();
  leerEnlace(st, '#t=banco&c=banco-fijo&largo=600&fondo=700&ruedas=0');
  st.tienda = 'obramat';
  leerEnlace(st, '#t=banco&largo=1500');
  const fresco = estadoVacio(); leerEnlace(fresco, '#t=banco&largo=1500');
  assert.deepEqual(st.proyectos.banco, fresco.proyectos.banco);
  assert.equal(st.proyectos.banco.catalogo, undefined);
  assert.equal(st.tienda, null);
  leerEnlace(st, '#t=banco&c=banco-fijo&largo=600&fondo=700&ruedas=0');
  leerEnlace(st, '#l=1');
  const f2 = estadoVacio(); leerEnlace(f2, '#l=1');
  assert.deepEqual(st.proyectos.banco, f2.proyectos.banco);
});
