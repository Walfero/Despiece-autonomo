import { EJEMPLOS } from '../js/ejemplos.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copiaLibre, solapes, INICIOS, limpiarDis, disenoPropio, medidasTotales, estirar, compactar, expandir, piezaNueva, perfil, MAX_PIEZAS } from '../js/diseno.js';
import { parseRuta, construirRuta } from '../js/rutas.js';

test('los diseños de partida dan piezas, herrajes y pasos', () => {
  for (const [k, x] of Object.entries(INICIOS)) {
    const dis = limpiarDis(x.dis);
    const r = disenoPropio({ dis, ...medidasTotales(dis) });
    assert.ok(r.piezas.length > 0, k);
    assert.equal(r.cajas.length, dis.length, k);
    assert.ok(r.pasos.length > 0, k);
  }
});
test('las formas y el bisel salen en la nota de corte', () => {
  const dis = limpiarDis(INICIOS.mesa.dis);
  const r = disenoPropio({ dis, ...medidasTotales(dis) });
  assert.ok(r.piezas.some(p => /redonde/.test(p.nota || '')));
  assert.ok(r.piezas.some(p => /arco/i.test(p.nota || '')));
  assert.ok(r.avisos.some(a => /caladora/.test(a)));
});
test('limpiar fija el grosor del material y nunca lanza', () => {
  const [p] = limpiarDis([{ m: 'ply18', t: 'x', dx: 999, dy: 300, dz: 500 }]);
  assert.equal(p.dx, 18);
  const [l] = limpiarDis([{ m: 'pata70', t: 'z', dx: 5, dy: 5, dz: 700, f: 'curva', r: 50 }]);
  assert.deepEqual([l.dx, l.dy, l.dz, l.f, l.r], [70, 70, 700, 'recta', 0]);
  assert.deepEqual(limpiarDis('basura'), []);
  assert.equal(limpiarDis(Array(99).fill({})).length, MAX_PIEZAS);
});
test('estirar alarga las piezas largas y mueve las del lado lejano', () => {
  const dis = limpiarDis(INICIOS.caja.dis);
  const e = estirar(dis, { ancho: 1600, fondo: 400, alto: 818 });
  assert.equal(medidasTotales(e).ancho, 1600);
  assert.equal(e[1].x, 1582); // lateral derecho
  assert.equal(e[0].dx, 18); // el grosor no cambia
});
test('el enlace compacto ida y vuelta', () => {
  const dis = limpiarDis(INICIOS.banqueta.dis);
  assert.deepEqual(expandir(JSON.parse(JSON.stringify(compactar(dis)))), dis);
});
test('pieza nueva cae dentro del mueble y el perfil se cierra', () => {
  const dis = limpiarDis(INICIOS.caja.dis);
  const b = piezaNueva('balda', dis), t = medidasTotales(dis);
  assert.ok(b.z > 0 && b.z < t.alto);
  for (const f of ['recta', 'redondeada', 'chaflan', 'arco', 'curva']) assert.ok(perfil(f, 40, 600, 300).length >= 4, f);
});
test('ruta #/disenar', () => {
  assert.deepEqual(parseRuta('#/disenar'), { vista: 'disenar', nuevo: false });
  assert.equal(parseRuta('#/disenar?nuevo=1').nuevo, true);
  assert.equal(construirRuta({ vista: 'disenar' }), '#/disenar');
});
test('encajar pega la pieza al canto más cercano y respeta la libertad lejos', async () => {
  const { encajar } = await import('../js/diseno.js');
  const lat = { x: 0, y: 0, z: 0, dx: 18, dy: 400, dz: 800 };
  const r = encajar({ x: 30, y: 5, z: 395, dx: 700, dy: 380, dz: 18 }, [lat], ['x', 'y']);
  assert.deepEqual([r.pieza.x, r.pieza.y, r.pegado], [18, 0, ['x', 'y']]);
  const lejos = encajar({ x: 200, y: 150, z: 0, dx: 100, dy: 100, dz: 18 }, [lat], ['x', 'y']);
  assert.deepEqual([lejos.pieza.x, lejos.pieza.y, lejos.pegado], [200, 150, []]);
  assert.equal(encajar({ x: 0, y: 0, z: 25, dx: 10, dy: 10, dz: 10 }, [], ['z']).pieza.z, 0);
});

test('partir: divide la pieza por su lado más largo en dos que suman lo mismo', async () => {
  const { partir } = await import('../js/diseno.js');
  const d = [{ n: 'Tablero', m: 'pino18', t: 'z', x: 0, y: 0, z: 730, dx: 3000, dy: 700, dz: 18, f: 'redondeada', r: 40, b: 0 }];
  assert.equal(partir(d, 0), true);
  assert.equal(d.length, 2);
  assert.equal(d[0].dx + d[1].dx, 3000);
  assert.equal(d[1].x, d[0].dx);
  assert.equal(d[0].dy, 700); assert.equal(d[1].dy, 700);
  assert.match(d[1].n, /\(2\)/);
});

test('partir con el tablero de la tienda: corta por el lado que más se pasa', async () => {
  const { partir } = await import('../js/diseno.js');
  const d = [{ n: 'Tablero', m: 'pino18', t: 'z', x: 0, y: 0, z: 730, dx: 1500, dy: 700, dz: 18, f: 'recta', r: 0, b: 0 }];
  partir(d, 0, { largo: 2400, ancho: 600 });
  assert.equal(d[0].dx, 1500); assert.equal(d[0].dy + d[1].dy, 700);
});

test('montaje libre conserva alturas de piezas repetidas y mide desde la base', () => {
  const dis = limpiarDis([-10, 8, 153].map(z => ({ n:'Balda', t:'z', m:'ply18', dx:500, dy:300, z })));
  const d = disenoPropio({ dis, ...medidasTotales(dis) });
  assert.equal(d.piezas.length, 1);
  assert.match(d.pasos.join(' '), /1,8 cm del suelo.*16,3 cm del suelo/);
});

test('solapes distingue contacto, hueco, intersección de 1 mm y recorte', () => {
  const a = { x:-50, y:0, z:0, dx:100, dy:200, dz:18, f:'recta' };
  const b = { ...a, x:49 };
  assert.deepEqual(solapes([a, { ...b, x:50 }, { ...b, x:151 }]), []);
  assert.deepEqual(solapes([a,b]), [{ i:0, j:1, mm:[1,200,18], posible:false }]);
  assert.equal(solapes([a,{ ...b, f:'arco', r:20 }])[0].posible, true);
  assert.deepEqual(solapes([a,{ ...b, z:18 }]), []);
});

test('duplicar dos veces el original evita la primera copia y respeta los límites', () => {
  const [p] = limpiarDis([{ dx: 800, dy: 400 }]);
  const a = copiaLibre([p], p), b = copiaLibre([p, a], p);
  assert.deepEqual([p.x, a.x, b.x], [0, 820, 1640]);
  assert.deepEqual(solapes([p, a, b]), []);
  const borde = { ...p, x: 5000 };
  assert.equal(copiaLibre([borde], borde).x, 4180);
  const [liston] = limpiarDis([{ m: 'pata70', t: 'x', dx: 600 }]);
  assert.equal(copiaLibre([liston], liston).y, 90);
});

test('los ejemplos del taller se abren sin cambios, solapes ni piezas perdidas', () => {
  for (const { nombre, filas } of EJEMPLOS) {
    const dis = expandir(filas);
    assert.deepEqual(compactar(dis), filas, nombre);
    assert.deepEqual(solapes(dis), [], nombre);
    assert.equal(disenoPropio({ dis, ...medidasTotales(dis) }).cajas.length, filas.length, nombre);
  }
});
