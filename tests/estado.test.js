import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { migrar, serializar, estadoVacio, limpiar, limpiarPrecios, limpiarProgreso, limpiarUi, VERSION } from '../js/estado.js';
import { PLANTILLAS } from '../js/model.js';

const v12 = JSON.parse(readFileSync(new URL('./fixtures/v12.json', import.meta.url)));
const clon = o => JSON.parse(JSON.stringify(o));

test('volcado real de v12: se abre sin perder nada', () => {
  const st = migrar(clon(v12));
  assert.equal(st.plantilla, 'cajonera');
  assert.equal(st.tienda, 'obramat');
  assert.deepEqual({ ...st.precios }, v12.precios);
  assert.equal(st.kerf, 3);
  assert.equal(st.acabado, 'barniz');
  assert.deepEqual(st.retales, v12.retales.map(r => ({ nombre: '', ...r })));
  assert.equal(st.abierto, 'plx3k9a2');
  assert.equal(st.guardados.length, 2);
  assert.deepEqual(st.guardados.map(g => [g.id, g.total, g.fecha, g.params.nombre]),
    v12.guardados.map(g => [g.id, g.total, g.fecha, g.params.nombre]));
  assert.equal(st.guardados[0].params.catalogo, 'banco-fijo');
  assert.equal(st.guardados[0].params.ruedas, false);
  assert.equal(st.proyectos.cajonera.cajones, 3);
  assert.equal(st.proyectos.cajonera.nombre, 'Cajonera del taller');
  assert.equal(st.proyectos.medida.lista.length, 4);
  assert.deepEqual(st.comprado, v12.comprado);
  assert.equal(st.version, VERSION);
});

test('migrar → serializar → migrar no pierde nada y es idempotente', () => {
  const a = migrar(clon(v12));
  const b = migrar(clon(serializar(a, v12)));
  assert.deepEqual(b, a);
  assert.deepEqual(migrar(clon(a)), a);
  const s = serializar(a, v12);
  for (const k of ['plantilla', 'proyectos', 'tienda', 'precios', 'comprado', 'kerf', 'guardados', 'abierto', 'retales', 'acabado']) assert.ok(k in s, k);
  assert.deepEqual(s.guardados, v12.guardados.map(g => ({ ...g, params: s.guardados.find(x => x.id === g.id).params })));
});

test('JSON roto, null, array o texto: estado vacío y válido', () => {
  for (const x of ['{no json', 'null', '[]', '12', '"hola"', undefined, null, 5, []]) {
    const st = migrar(x);
    assert.equal(st.plantilla, 'banco');
    assert.deepEqual(st.guardados, []);
    assert.equal(st.kerf, 4);
    assert.equal(st.ui.tema, 'auto');
  }
  assert.deepEqual(estadoVacio(), migrar({}));
});

test('conserva campos desconocidos al serializar', () => {
  const crudo = { ...clon(v12), futuro: { a: 1 }, otraApp: 'x' };
  const s = serializar(migrar(crudo), crudo);
  assert.deepEqual(s.futuro, { a: 1 });
  assert.equal(s.otraApp, 'x');
});

test('datos maliciosos: __proto__, NaN, negativos y enormes', () => {
  const sucio = JSON.parse(`{"plantilla":"constructor","kerf":"NaN","acabado":"__proto__","tienda":{"x":1},
    "precios":{"__proto__":5,"leroy.ply18":-4,"leroy.mel16":1e9,"obramat.pino18":"7","bricodepot.osb15":12.5,"x":3},
    "proyectos":{"banco":{"largo":-99999,"fondo":"abc","alto":1e30,"nombre":"${'x'.repeat(500)}","ruedas":"si","__proto__":{"polluted":1}},
      "constructor":{"largo":1},"medida":{"lista":[{"material":"__proto__","largo":1e9,"cantidad":-5,"nombre":{"a":1}},7,null]}},
    "guardados":[{"id":"../x","plantilla":"banco","params":{}},{"id":"ok1","plantilla":"nada","params":{}},{"id":"ok2","plantilla":"banco","params":{"largo":"NaN"},"fecha":"x","total":"y"},"texto",null,
      {"id":"ok2","plantilla":"banco","params":{}}],
    "abierto":"zzz","retales":[{"material":"ply18","largo":5e5,"cantidad":9e9},"x"],
    "progreso":{"__proto__":{"a":1},"nope":{},"ses":{"etapa":"hack","hitos":{"compra":true,"x":true},"taller":{"paso":-3,"pasos":{"1":true,"__proto__":true},"piezas":{"A":9e9,"zz":1}}}},
    "ui":{"tema":"rojo","ultimaRuta":"javascript:alert(1)","filtros":{"grupo":"x","dificultad":99,"q":"${'q'.repeat(200)}"}}}`);
  const st = migrar(sucio);
  assert.equal(st.plantilla, 'banco');
  assert.equal(st.kerf, 4);
  assert.equal(st.acabado, 'no');
  assert.equal(st.tienda, null);
  assert.deepEqual({ ...st.precios }, { 'bricodepot.osb15': 12.5 });
  const b = st.proyectos.banco;
  assert.ok(b.largo >= 60 * 10 && b.largo <= 2440);
  assert.equal(b.nombre.length, 60);
  assert.equal(typeof b.ruedas, 'boolean');
  assert.equal(Object.hasOwn(b, 'polluted'), false);
  assert.equal({}.polluted, undefined);
  const l = st.proyectos.medida.lista;
  assert.ok(l.every(x => x.largo <= 10000 && x.cantidad >= 1 && x.cantidad <= 500 && x.material === 'ply18' && typeof x.nombre === 'string'));
  assert.deepEqual(st.guardados.map(g => g.id), ['ok2']);
  assert.equal(st.guardados[0].fecha, 0);
  assert.equal(st.guardados[0].total, null);
  assert.equal(st.abierto, null);
  assert.equal(st.retales.length, 2);
  assert.ok(st.retales.every(r => r.largo <= 10000 && r.cantidad <= 100));
  assert.deepEqual(Object.keys(st.progreso), ['ses']);
  const ses = st.progreso.ses;
  assert.equal(ses.etapa, 'elegir');
  assert.deepEqual(ses.hitos, { compra: true });
  assert.equal(ses.taller.paso, 0);
  assert.deepEqual(ses.taller.pasos, { 1: true });
  assert.deepEqual(ses.taller.piezas, { A: 500 });
  assert.equal(st.ui.tema, 'auto');
  assert.equal(st.ui.ultimaRuta, '');
  assert.equal(st.ui.filtros.grupo, 'todo');
  assert.equal(st.ui.filtros.dificultad, 3);
  assert.equal(st.ui.filtros.q.length, 40);
});

test('plantilla inexistente en proyectos se ignora; lista rota de "a medida" se repone', () => {
  const st = migrar({ proyectos: { banco: 5, medida: { lista: 'hola' } } });
  assert.ok(Array.isArray(st.proyectos.medida.lista) && st.proyectos.medida.lista.length > 0);
  assert.equal(st.proyectos.banco.largo, PLANTILLAS.banco.defecto.largo);
});

test('estado v1 antiguo: params suelto es el banco, y tablero por defecto', () => {
  const st = migrar({ params: { largo: 1700, fondo: 800, alto: 900 } });
  assert.equal(st.proyectos.banco.largo, 1700);
  const e = migrar({ proyectos: { estanteria: { alto: 1200, ancho: 700 } } });
  assert.equal(e.proyectos.estanteria.tablero, 'ply18');
});

test('todas las claves de formulario existen en los valores por defecto (no se descarta ninguna)', () => {
  for (const [id, pl] of Object.entries(PLANTILLAS)) for (const d of pl.params) assert.ok(d.k in pl.defecto, `${id}.${d.k}`);
});

test('lo marcado como comprado en v12 pasa al proyecto abierto', () => {
  const st = migrar(clon(v12));
  assert.deepEqual(st.progreso.plx3k9a2.tienda.compra, v12.comprado);
});

test('limpiar* sueltas', () => {
  assert.deepEqual(limpiarPrecios(null), {});
  assert.deepEqual(limpiarProgreso([], new Set()), {});
  assert.equal(limpiarUi(7).tema, 'auto');
  const p = limpiar(PLANTILLAS.banco, { ...PLANTILLAS.banco.defecto, largo: 5 });
  assert.equal(p.largo, 600);
});

import { conciliarAbierto } from '../js/acciones.js';
test('conciliarAbierto: un "abierto" de otro mueble que el que se edita pasa a ser el que se edita', () => {
  const st = migrar(clon(v12));
  assert.equal(st.plantilla, 'cajonera'); assert.equal(st.abierto, 'plx3k9a2');
  assert.equal(st.guardados.find(g => g.id === st.abierto).plantilla, 'banco');
  assert.equal(conciliarAbierto(st), true);
  assert.equal(st.plantilla, 'banco'); assert.equal(st.abierto, 'plx3k9a2');
  assert.equal(st.proyectos.banco.nombre, 'Banco del garaje');
  assert.equal(st.proyectos.cajonera.nombre, 'Cajonera del taller', 'lo que se editaba antes no se pierde');
  assert.equal(conciliarAbierto(st), false, 'idempotente');
  assert.equal(conciliarAbierto(migrar({})), false);
});
