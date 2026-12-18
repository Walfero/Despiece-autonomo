import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seccionDe, listaCompra, listaMostrador, textoMostrador, textoCompra, quedaPorComprar, textoDespiece, firmaCortes, SECCIONES } from '../js/tienda.js';
import { estadoVacio } from '../js/estado.js';
import { elegirCatalogo } from '../js/acciones.js';
import { calcular } from '../js/calculo.js';
import { CATALOGO } from '../js/catalogo.js';
import { euros } from '../js/plan.js';

// Copia literal de textoCortes y de "Copiar lista" de la v12 (js/app.js).
const frase = c => c.axis === 'x'
  ? `Trozo de ${c.piece.w}×${c.piece.h}: corte transversal a ${c.offset} mm`
  : `Trozo de ${c.piece.w}×${c.piece.h}: corte longitudinal a ${c.offset} mm`;
function textoCortesV12(nombre, pl) {
  const out = [`${nombre} · cortes para ${pl.tienda.nombre}`, ''];
  for (const m of pl.materiales) {
    if (!m.prod) continue;
    if (m.tipo === 'tablero') {
      m.tableros.forEach((t, i) => {
        out.push(`${m.prod.nombre} — tablero ${i + 1} de ${m.tableros.length}`);
        out.push(`Piezas: ${t.placements.map(p => `${p.label} ${p.rotated ? p.h : p.w}×${p.rotated ? p.w : p.h}`).join(', ')}`);
        t.cuts.forEach((c, j) => out.push(`  ${j + 1}. ${frase(c)}`));
        out.push('');
      });
    } else {
      out.push(`${m.prod.nombre} — ${m.barras.length} listones`);
      m.barras.forEach((b, i) => out.push(`  Listón ${i + 1}: ${b.cuts.map(c => `${c.label} ${c.len}`).join(' · ')} (sobran ${b.waste} mm)`));
      out.push('');
    }
  }
  out.push('Medidas en mm.');
  return out.join('\n');
}
const textoCompraV12 = (nombre, pl, enlace) => [`${nombre} · compra en ${pl.tienda.nombre}`, '',
  ...pl.lineas.map(l => `- ${l.cantidad} ${l.unidad === 'ud' ? '×' : l.cantidad === 1 ? l.unidad : l.unidad + 's'} ${l.nombre}: ${euros(l.subtotal)}`),
  pl.cortes ? `- ${pl.cortes} cortes en tienda: ${euros(pl.costeCortes)}` : null,
  '', `Total: ${euros(pl.total)} (precios orientativos)`, enlace].filter(x => x !== null).join('\n');

test('textoMostrador y textoCompra: idénticos a la v12 en las 20 ideas y las 3 tiendas', () => {
  for (const c of CATALOGO) {
    const st = estadoVacio(); elegirCatalogo(st, c.id);
    for (const pl of calcular(st).planes) {
      assert.equal(textoMostrador(pl, st.proyectos[st.plantilla].nombre), textoCortesV12(st.proyectos[st.plantilla].nombre, pl), c.id);
      assert.equal(textoCompra(pl, 'N', 'https://x'), textoCompraV12('N', pl, 'https://x'), c.id);
    }
  }
});

test('textoCompra con «Ya lo tengo»: marca lo que tienes y dice lo que queda', () => {
  const st = estadoVacio(); elegirCatalogo(st, 'banco-ruedas');
  const pl = calcular(st).planes[0], l0 = pl.lineas[0];
  const comp = { [l0.mat]: true };
  const t = textoCompra(pl, 'N', 'https://x', comp);
  assert.ok(t.includes(`- ✓ ${l0.cantidad}`) && t.includes('(ya lo tengo)'), t);
  const queda = quedaPorComprar(pl, comp);
  assert.ok(Math.abs(queda - (pl.total - l0.subtotal)) < 0.01, `${queda} vs ${pl.total - l0.subtotal}`);
  assert.ok(t.includes(`Queda por comprar: ${euros(queda)}`), t);
  assert.equal(textoCompra(pl, 'N', 'https://x', {}), textoCompraV12('N', pl, 'https://x'));
});

test('texto del mostrador del banco por defecto', () => {
  const st = estadoVacio();
  const t = textoMostrador(calcular(st).planes[0], 'Banco de trabajo con ruedas');
  assert.match(t, /^Banco de trabajo con ruedas · cortes para Leroy Merlin\n\n/);
  assert.match(t, /Medidas en mm\.$/);
  assert.match(t, /tablero 1 de 1/);
});

test('listaCompra: la suma de los grupos más los cortes es el total, y cada línea sale una vez', () => {
  for (const c of CATALOGO) {
    const st = estadoVacio(); elegirCatalogo(st, c.id);
    for (const pl of calcular(st).planes) {
      const l = listaCompra(pl);
      const suma = l.grupos.flatMap(g => g.lineas).reduce((s, x) => s + x.subtotal, 0);
      assert.ok(Math.abs(suma + pl.costeCortes - pl.total) < 1e-6, c.id);
      const mats = l.grupos.flatMap(g => g.lineas.map(x => x.mat));
      assert.equal(new Set(mats).size, mats.length, c.id);
      assert.equal(l.n, new Set(pl.lineas.filter(x => x.cantidad > 0).map(x => x.mat)).size);
      const orden = l.grupos.map(g => SECCIONES.indexOf(g.seccion));
      assert.deepEqual(orden, [...orden].sort((a, b) => a - b));
    }
  }
});

test('listaCompra: marcas, falta por comprar y estado de precio', () => {
  const st = estadoVacio(); const pl = calcular(st).planes[1];
  const mat = pl.lineas[0].mat;
  const l = listaCompra(pl, { [mat]: true });
  assert.equal(l.hechas, 1);
  assert.ok(Math.abs(l.falta - (pl.total - pl.lineas[0].subtotal)) < 1e-6);
  assert.ok(l.grupos.flatMap(g => g.lineas).every(x => ['web', 'aprox', 'tuyo'].includes(x.estado)));
  const st2 = estadoVacio(); st2.precios['leroy.ply18'] = 20;
  const x = listaCompra(calcular(st2).planes[0]).grupos.flatMap(g => g.lineas).find(y => y.mat === 'ply18');
  assert.equal(x.estado, 'tuyo');
});

test('seccionDe', () => {
  assert.deepEqual(['ply18', 'pata70', 'canto', 'rueda', 'tornillo6x80', 'barniz', 'lija', 'guia', 'cola', 'zzz'].map(seccionDe),
    ['Tableros', 'Listones', 'Cantos', 'Ruedas', 'Tornillería', 'Acabado', 'Acabado', 'Herrajes', 'Herrajes', 'Herrajes']);
});

test('listaMostrador y firma: coherentes con el plan y estables', () => {
  const st = estadoVacio(); const pl = calcular(st).planes[0];
  const lm = listaMostrador(pl);
  const nCortes = lm.filter(g => g.tipo === 'tablero').reduce((s, g) => s + g.cortes.length, 0);
  assert.equal(nCortes, pl.materiales.filter(m => m.tipo === 'tablero' && m.prod).reduce((s, m) => s + m.tableros.reduce((a, t) => a + t.cuts.length, 0), 0));
  const claves = lm.flatMap(g => g.cortes.map(c => c.clave));
  assert.equal(new Set(claves).size, claves.length);
  assert.equal(firmaCortes(pl), firmaCortes(pl));
  const st2 = estadoVacio(); st2.proyectos.banco.largo = 1800;
  assert.notEqual(firmaCortes(calcular(st2).planes[0]), firmaCortes(pl));
});

test('textoDespiece: todas las piezas con medidas, cantos y herrajes', async () => {
  const { PLANTILLAS } = await import('../js/model.js');
  const d = PLANTILLAS.armario.fn(PLANTILLAS.armario.defecto);
  const t = textoDespiece(d, 'Armario', 'https://x');
  for (const pz of d.piezas) assert.ok(t.includes(`- ${pz.id} ${pz.nombre} ×${pz.cantidad}: `), pz.id);
  for (const h of d.herrajes) assert.ok(t.includes(h.nombre), h.nombre);
  assert.match(t, /^Armario · despiece\n/); assert.match(t, /canto en/); assert.match(t, /Medidas en mm\.\nhttps:\/\/x$/);
});

test('tablerosCasiVacios: avisa del tablero que se compra para una pieza suelta', async () => {
  const { tablerosCasiVacios } = await import('../js/tienda.js');
  const { cajonera, CAJONERA_DEFECTO, banco, BANCO_DEFECTO } = await import('../js/model.js');
  const { planTodas } = await import('../js/plan.js');
  const t = tablerosCasiVacios(Object.values(planTodas(cajonera(CAJONERA_DEFECTO)))[0]);
  assert.equal(t.length, 1);
  assert.equal(t[0].mat, 'mel16');
  assert.ok(t[0].piezas.length >= 1 && t[0].precio > 0);
  assert.deepEqual(tablerosCasiVacios(Object.values(planTodas(banco(BANCO_DEFECTO)))[0]), []);
});

test('sobrantesUtiles lista trozos aprovechables y guardarSobrantes no los usa en su propio proyecto', async () => {
  const { sobrantesUtiles, textoSobrante } = await import('../js/tienda.js');
  const { estadoVacio } = await import('../js/estado.js');
  const { elegirCatalogo, guardarSobrantes } = await import('../js/acciones.js');
  const { planActual, retalesPara, limpiarCache } = await import('../js/calculo.js');
  const st = estadoVacio(); elegirCatalogo(st, 'cajonera'); st.abierto = 'p1';
  const antes = planActual(st).total;
  const lista = sobrantesUtiles(planActual(st));
  assert.ok(lista.length > 0 && lista.every(x => x.largo >= x.ancho && (x.ancho === 0 || x.ancho >= 100)));
  assert.match(textoSobrante(lista[0]), /cm de /);
  assert.equal(guardarSobrantes(st, lista), lista.length);
  assert.equal(guardarSobrantes(st, lista), 0, 'no repite');
  assert.ok(st.retales.every(r => r.de === 'p1'));
  limpiarCache();
  assert.equal(planActual(st).total, antes, 'su propio proyecto no cambia');
  assert.equal(retalesPara(st, 'otro').length, lista.length);
});

test('los sobrantes de un mueble sin guardar pasan a valer al empezar otro', async () => {
  const { sobrantesUtiles } = await import('../js/tienda.js');
  const { estadoVacio } = await import('../js/estado.js');
  const { elegirCatalogo, guardarSobrantes } = await import('../js/acciones.js');
  const { planActual, retalesPara } = await import('../js/calculo.js');
  const st = estadoVacio(); elegirCatalogo(st, 'perchero');
  guardarSobrantes(st, sobrantesUtiles(planActual(st)));
  assert.ok(st.retales.length && st.retales.every(r => r.de === 'ses'));
  assert.equal(retalesPara(st).length, 0);
  elegirCatalogo(st, 'banco-ruedas');
  assert.equal(retalesPara(st).length, st.retales.length);
});
