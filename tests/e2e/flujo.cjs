require('./_red.cjs');
const { chromium, devices } = require('playwright'); const fs = require('fs');
const B = 'http://localhost:8123/', S = '/home/user/gan/shots/s1-';
const txt = async (p, s) => ((await p.textContent(s)) || '').replace(/\s+/g, ' ').trim();
(async () => {
  const b = await chromium.launch(); let fallos = 0; const ok = (c, m) => { console.log(c ? ' ok ' : ' FALLA', m); if (!c) fallos++; };
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = [];
  p.on('pageerror', e => errs.push('PAGE ' + e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver Message') && errs.push(m.text())); // avisos de rendimiento del driver de la GPU de Chromium, no de la app
  p.on('request', r => { if (!r.url().startsWith(B) && !r.url().startsWith('data:') && !r.url().startsWith('https://jfsjqrvsueoemqvagche.supabase.co/')) errs.push('RED EXTERNA ' + r.url()); });
  await p.goto(B); await p.waitForTimeout(500); ok(/Despiece/.test(await p.title()), 'carga inicio');
  // migración v12 real
  const fx = fs.readFileSync('/home/user/Despiece-autonomo/tests/fixtures/v12.json', 'utf8');
  await p.evaluate(t => localStorage.setItem('despiece:v1', t), fx); await p.reload(); await p.waitForTimeout(400);
  ok(/Banco del garaje/.test(await txt(p, '#app')), 'inicio muestra guardados v12'); await p.screenshot({ path: S + 'inicio-v12.png' });
  await p.goto(B + '#/proyectos'); await p.waitForSelector('.c-tarjeta--fila'); ok((await p.$$('.c-tarjeta--fila')).length === 2, 'Mis proyectos: 2 guardados v12');
  await p.click('a.c-tarjeta__enlace:has-text("Librería salón")'); await p.waitForTimeout(300);
  ok(/Librería salón/.test(await txt(p, '.c-cabecera__titulo')) && /#\/p\/plx3k[ab]/.test(p.url()), 'abre guardado v12');
  await p.evaluate(() => localStorage.clear()); await p.goto(B); await p.reload();
  // 5 proyectos del catálogo
  for (const id of ['banco-ruedas', 'mesa-comedor', 'cajonera', 'jardinera', 'medida']) {
    await p.goto(B + '#/catalogo'); await p.waitForTimeout(150); await p.click(`[data-accion=elegir-idea][data-id=${id}]`); await p.waitForTimeout(200);
    ok(/Elige y ajusta/.test(await txt(p, 'h1')) && /€/.test(await txt(p, '.c-pie-accion__total')), 'catálogo: ' + id + ' ' + await txt(p, '.c-pie-accion__total b'));
  }
  // medida + material en una estantería
  await p.goto(B + '#/catalogo'); await p.fill('#buscar', 'zapat'); await p.waitForTimeout(500);
  { const ids = await p.$$eval('[data-accion=elegir-idea]', l => l.map(e => e.dataset.id).sort().join(','));
    ok(ids === 'banco-recibidor,zapatero', 'búsqueda: zapat → zapatero y banco con zapatero (' + ids + ')'); } await p.screenshot({ path: S + 'catalogo-busqueda.png' });
  await p.fill('#buscar', 'zzzz'); await p.waitForTimeout(500); ok(/No hay ideas/.test(await txt(p, '[data-zona=resultados]')), 'sin resultados'); await p.screenshot({ path: S + 'catalogo-vacio.png' });
  await p.click('[data-accion=quitar-filtros]'); await p.click('[data-accion=elegir-idea][data-id=zapatero]'); await p.waitForTimeout(200);
  const t0 = await txt(p, '.c-pie-accion__total b');
  const t1 = Date.now(); await p.fill('#p-ancho', '175'); await p.fill('#p-alto', '120'); await p.dispatchEvent('#p-ancho', 'change'); await p.dispatchEvent('#p-alto', 'change');
  await p.waitForFunction(() => /120×120/.test(document.querySelector('.c-resumen').textContent)); console.log('  respuesta medida ms', Date.now() - t1);
  ok(await p.inputValue('#p-ancho') === '120', 'el ancho se limita al máximo (120)'); const t2 = await txt(p, '.c-pie-accion__total b');
  { const sub = async id => txt(p, `[data-accion=material][data-id=${id}]`);
    ok(!/· [+−]/.test(await sub('mel16')) && /· [+−]\d/.test(await sub('pino18')), 'cada material dice cuánto cambia el precio frente al actual'); }
  await p.click('[data-accion=material][data-id=pino18]'); await p.waitForTimeout(150);
  console.log('  material', t2, '->', await txt(p, '.c-pie-accion__total b')); ok(await txt(p, '.c-pie-accion__total b') !== t2 && /pino/i.test(await p.textContent('#app')), 'cambiar material cambia el total');
  ok(/#\/p\/ses\/elegir\?t=estanteria.*alto=1200.*tablero=pino18|tablero=pino18.*alto=1200/.test(decodeURIComponent(p.url())) || /alto=1200/.test(p.url()), 'la URL refleja el cambio');
  await p.click('[data-accion=restablecer]'); await p.waitForTimeout(150); ok(await p.inputValue('#p-alto') === '90', 'restablecer');
  // todas las etapas con Siguiente
  for (const e of ['piezas', 'compra', 'cortes', 'montar']) { await p.click('[data-accion=siguiente]'); await p.waitForTimeout(250); ok(p.url().includes('/' + e), 'siguiente → ' + e); await p.screenshot({ path: S + e + '.png' }); }
  // Atrás
  await p.goBack(); await p.waitForTimeout(250); ok(p.url().includes('/cortes'), 'Atrás vuelve a cortes');
  // piezas: resaltar
  await p.goto(B + '#/p/ses/piezas'); await p.click('.c-pieza >> nth=0'); await p.waitForTimeout(150); ok(await p.getAttribute('.c-pieza >> nth=0', 'aria-pressed') === 'true' && /resaltada/.test(await p.innerHTML('.c-vista')), 'resaltar pieza en 3D');
  // compra: editar precio, comprado
  await p.goto(B + '#/p/ses/compra'); const tc = await txt(p, '.c-total b');
  await p.click('.c-precio >> nth=0'); await p.fill('.c-precio-input', '99'); await p.press('.c-precio-input', 'Enter'); await p.waitForTimeout(200);
  ok(await txt(p, '.c-total b') !== tc && /Tuyo/.test(await txt(p, '.c-compra')), 'precio editable');
  await p.check('.c-check >> nth=0'); await p.reload(); await p.waitForTimeout(300); ok(await p.isChecked('.c-check >> nth=0'), 'comprado persiste');
  ok(await p.isVisible('#c-queda') && /te queda por comprar \d/.test(await txt(p, '#c-queda')), 'con algo marcado dice cuánto queda: ' + await txt(p, '#c-queda'));
  await p.uncheck('.c-check >> nth=0'); ok(!(await p.isVisible('#c-queda')) && await p.evaluate(() => document.activeElement.classList.contains('c-check')), 'sin marcas se oculta y el foco sigue en la casilla');
  await p.check('.c-check >> nth=0');
  // enviar el despiece desde Piezas
  await p.goto(B + '#/p/ses/piezas'); await p.waitForTimeout(300);
  await p.evaluate(() => { window.__compartido = null; navigator.share = d => { window.__compartido = d; return Promise.resolve(); }; });
  await p.click('[data-accion=enviar-despiece]'); await p.waitForTimeout(200);
  { const d = await p.evaluate(() => { const x = window.__compartido; delete navigator.share; return x; });
    ok(d && /^Despiece: /.test(d.title) && /· despiece/.test(d.text) && /Medidas en mm/.test(d.text), 'enviar despiece comparte las piezas'); }
  await p.goto(B + '#/p/ses/compra'); await p.waitForTimeout(300);
  // enviar la lista: menú de compartir del móvil con el texto de la compra
  await p.evaluate(() => { window.__compartido = null; navigator.share = d => { window.__compartido = d; return Promise.resolve(); }; });
  await p.click('[data-accion=enviar-compra]'); await p.waitForTimeout(200);
  const comp = await p.evaluate(() => { const d = window.__compartido; delete navigator.share; return d; });
  ok(comp && /· compra en /.test(comp.text) && /Total: /.test(comp.text) && /^Lista de la compra: /.test(comp.title), 'enviar lista comparte el texto de la compra');
  ok(/- ✓ .*\(ya lo tengo\)/.test(comp.text) && /Queda por comprar: \d/.test(comp.text), 'la lista enviada marca lo que ya tengo y lo que queda');
  await p.click('[data-accion=reset-precios]'); ok(await txt(p, '.c-total b') === tc, 'precios originales');
  // guardar / abrir
  await p.click('[data-accion=menu-proyecto]'); await p.waitForTimeout(250); await p.screenshot({ path: S + 'menu.png' }); await p.click('[data-accion=guardar]'); await p.waitForTimeout(400);
  ok(/#\/p\/g/.test(p.url()), 'guardar → ruta con id de guardado ' + p.url().split('#')[1]);
  await p.goto(B + '#/proyectos'); await p.waitForTimeout(200); ok(/Zapatero/.test(await txt(p, '[data-zona=lista]')), 'aparece en Mis proyectos'); await p.screenshot({ path: S + 'proyectos.png' });
  await p.click('[data-accion=duplicar]'); await p.waitForTimeout(200); ok((await p.$$('.c-tarjeta--fila')).length === 2, 'duplicar');
  await p.click('[data-accion=renombrar] >> nth=0'); await p.fill('.c-input', 'Mi zapatero'); await p.press('.c-input', 'Enter'); await p.waitForTimeout(200); ok(/Mi zapatero/.test(await txt(p, '[data-zona=lista]')), 'renombrar');
  await p.click('[data-accion=borrar] >> nth=0'); await p.waitForTimeout(200); ok((await p.$$('.c-tarjeta--fila')).length === 1, 'borrar'); await p.screenshot({ path: S + 'proyectos-deshacer.png' });
  await p.click('#toast button'); await p.waitForTimeout(200); ok((await p.$$('.c-tarjeta--fila')).length === 2, 'deshacer borrado');
  await p.goto(B + '#/'); await p.waitForTimeout(500); ok(/Sigue con tu proyecto/.test(await txt(p, '#app')), 'Inicio: Retomar'); await p.screenshot({ path: S + 'inicio.png' });
  await p.click('a.c-retomar-mini'); await p.waitForTimeout(300); ok(/#\/p\//.test(p.url()), 'Continuar abre el proyecto');
  // compartir y abrir en contexto nuevo
  await p.goto(B + '#/p/ses/compra'); await p.click('[data-accion=menu-proyecto]'); await p.click('[data-accion=compartir]'); await p.waitForTimeout(300);
  const enlace = await p.evaluate(() => navigator.clipboard.readText()); ok(/#t=/.test(enlace), 'enlace compartido v12: ' + enlace.slice(0, 70));
  const c2 = await b.newContext({ ...devices['Pixel 7'] }); const q = await c2.newPage(); q.setDefaultTimeout(8000); await q.goto(enlace); await q.waitForTimeout(400);
  await q.goto(enlace.replace(/#.*/, '') + '#/p/ses/compra?' + enlace.split('#')[1]); await q.waitForTimeout(300);
  console.log('  total original', await txt(p, '.c-pie-accion__total b'), ' en otro contexto', await txt(q, '.c-pie-accion__total b')); await c2.close();
  // imprimir: PDF y etiquetas
  await p.goto(B + '#/p/ses/montar'); await p.evaluate(() => { window.print = () => {}; });
  await p.click('[data-accion=pdf]'); await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(200);
  const vis = await p.evaluate(() => ({ informe: getComputedStyle(document.querySelector('#informe')).display, main: getComputedStyle(document.querySelector('main')).display, cab: getComputedStyle(document.querySelector('#cabecera')).display, h1: document.querySelector('#informe h1')?.textContent, piezas: document.querySelectorAll('#informe .i-tabla tr').length, planos: document.querySelectorAll('#informe svg.tablero').length }));
  console.log('  informe', vis); ok(vis.informe === 'block' && vis.main === 'none' && vis.cab === 'none' && vis.piezas > 5 && vis.planos > 0, 'PDF en modo impresión');
  await p.pdf({ path: '/tmp/s1/informe.pdf', format: 'A4' }); console.log('  pdf bytes', fs.statSync('/tmp/s1/informe.pdf').size);
  await p.emulateMedia({ media: 'screen' }); await p.evaluate(() => document.body.classList.remove('modo-informe'));
  await p.click('[data-accion=etiquetas]'); await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(200);
  const et = await p.evaluate(() => ({ n: document.querySelectorAll('#etiquetas .i-etiqueta').length, disp: getComputedStyle(document.querySelector('#etiquetas')).display, main: getComputedStyle(document.querySelector('main')).display }));
  console.log('  etiquetas', et); ok(et.n > 5 && et.disp === 'grid' && et.main === 'none', 'etiquetas en modo impresión');
  await p.pdf({ path: '/tmp/s1/etiquetas.pdf', format: 'A4' }); await p.emulateMedia({ media: 'screen' });
  // offline
  await p.evaluate(() => { document.body.classList.remove('modo-etiquetas'); }); await p.goto(B); await p.waitForTimeout(1500);
  const sw = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; }); ok(sw, 'service worker activo');
  await p.reload(); await p.waitForTimeout(600); await ctx.setOffline(true);
  await p.reload(); await p.waitForTimeout(600); ok(/Despiece/.test(await p.title()) && (await txt(p, '#app')).length > 50, 'offline: recarga inicio');
  await p.goto(B + '#/p/ses/cortes'); await p.reload(); await p.waitForTimeout(500); ok(/Corta/.test(await txt(p, 'h1')), 'offline: proyecto/cortes'); await ctx.setOffline(false);
  // pantallas del placeholder
  await p.goto(B + '#/tienda/ses'); await p.waitForTimeout(300); ok(/Qué comprar/.test(await txt(p, 'h1')) && (await p.$$('.c-modo-fila')).length > 3, 'modo tienda abre con su lista');
  await p.goto(B + '#/taller/ses'); await p.waitForTimeout(300); ok(/Paso 1 de/.test(await txt(p, 'h1')), 'modo taller abre en el paso 1');
  // escritorio
  const d = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }); const dp = await d.newPage(); await dp.goto(B + '#/catalogo'); await dp.waitForTimeout(600); await dp.screenshot({ path: S + 'escritorio-catalogo.png' });
  await dp.click('[data-accion=elegir-idea][data-id=libreria]'); await dp.waitForTimeout(300); await dp.screenshot({ path: S + 'escritorio-elegir.png' });
  console.log('errores', errs); ok(!errs.length, 'sin errores de consola');
  console.log(fallos ? 'FALLOS ' + fallos : 'E2E OK'); await b.close(); process.exit(fallos ? 1 : 0);
})();
