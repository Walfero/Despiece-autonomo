import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATALOGO } from '../js/catalogo.js';
import { previaCatalogo } from '../js/calculo.js';
import { geometriaMini, huella, llevaTirador } from '../js/huella.js';
import { miniaturas } from '../js/miniaturas.js';
import { disenoPublicado } from '../js/comunidad.js';
import { INICIOS, disenoPropio, medidasTotales, limpiarDis } from '../js/diseno.js';

test('plantillas, diseños iniciales y ejemplos tienen un WebP según su geometría', () => {
  const claves = new Set();
  function comprobar(d) {
    if (!d.cajas.length) return;
    const k = huella(geometriaMini(d));
    claves.add(k);
    assert.ok(miniaturas.has(k), 'Falta ' + k + '. Ejecuta node tools/miniaturas.mjs --solo-nuevas');
    const data = readFileSync(new URL('../miniaturas/' + k + '.webp', import.meta.url));
    assert.equal(data.toString('ascii', 8, 12), 'WEBP');
    assert.equal(data.readUInt32LE(4) + 8, data.length);
  }
  for (const c of CATALOGO) comprobar(previaCatalogo(c).diseno);
  for (const x of Object.values(INICIOS)) comprobar(disenoPropio({ dis:x.dis, ...medidasTotales(limpiarDis(x.dis)) }));
  for (const f of ['ejemplos', 'ejemplos-diseno', 'ejemplos-plantillas']) {
    const sql = readFileSync(new URL('../supabase/' + f + '.sql', import.meta.url), 'utf8');
    for (const [,enlace] of sql.matchAll(/'(t=[^']+)'/g)) comprobar(disenoPublicado({ enlace }));
  }
  assert.deepEqual(miniaturas, claves);
});

test('la miniatura cambia por medidas o material, no por el nombre del proyecto', () => {
  const d = previaCatalogo(CATALOGO[0]).diseno;
  const k = huella(geometriaMini(d));
  assert.equal(huella(geometriaMini({ ...d, nombre:'Otro nombre' })),k);
  for (const cambio of [{dx:54321},{mat:'otro'}]) {
    const cajas = geometriaMini(d);
    Object.assign(cajas[0],cambio);
    assert.notEqual(huella(cajas),k);
  }
});

test('las letras de corte libres F y P no añaden tiradores al modelo ni a la miniatura', () => {
  const dis = limpiarDis(Array.from({ length: 16 }, (_, i) => ({
    n: 'Panel', t: 'y', m: 'ply18', x: i * 200, dx: 160 + i, dz: 300
  })));
  const d = disenoPropio({ dis, ...medidasTotales(dis) });
  for (const id of ['F', 'P']) {
    const panel = d.cajas.find(c => c.id === id);
    assert.ok(panel);
    assert.equal(llevaTirador(panel), false);
    assert.equal(llevaTirador(geometriaMini(d).find(c => c.id === id)), false);
    const real = CATALOGO.flatMap(c => previaCatalogo(c).diseno.cajas).find(c => c.id === id && llevaTirador(c));
    assert.ok(real);
    assert.ok(llevaTirador(geometriaMini({ cajas:[real] })[0]));
  }
});
