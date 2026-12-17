require('./_red.cjs');
// «Instalar en el móvil»: solo con un proyecto en marcha, abre el aviso del navegador y «Ahora no» lo quita para siempre
const { chromium, devices } = require('playwright');
const S = 'https://jfsjqrvsueoemqvagche.supabase.co';
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['Pixel 7'] }); const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const db = [1, 2, 3, 4].map(i => ({ id: `1111111${i}-1111-4111-8111-111111111111`, autor: 'u2', autor_nombre: 'Pepe', titulo: 'Banco ' + i, descripcion: '', plantilla: 'banco', enlace: 't=banco', coste: 200, me_gusta: 0, copias: 0, creado: '2026-12-15T10:00:00Z' }));
  await c.route(S + '/**', r => r.fulfill({ status: 200, body: JSON.stringify(r.request().url().includes('/rest/v1/proyectos') ? db : []) }));
  const ok = (v, t) => { if (!v) { console.log('FALLO', t); process.exitCode = 1; } else console.log('ok', t); };
  await p.addInitScript(() => localStorage.setItem('despiece:gustos', 'null'));
  const evento = () => p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__pedido = true; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); });

  await p.goto('http://localhost:8123/#/'); await p.waitForSelector('.c-feed .c-post__enlace');
  await evento(); await p.waitForTimeout(200);
  ok(await p.locator('.c-instalar').count() === 0, 'sin proyecto en marcha no se ofrece');

  await p.goto('http://localhost:8123/#t=banco&c=banco-ruedas'); await p.waitForSelector('.vista3d');
  await p.goto('http://localhost:8123/#/'); await p.reload(); await p.waitForSelector('.c-feed .c-post__enlace');
  ok(await p.locator('.c-instalar').count() === 0, 'sin permiso del navegador no se ofrece');
  await evento(); await p.waitForSelector('.c-instalar');
  ok(true, 'con proyecto en marcha y permiso, se ofrece');
  await p.click('[data-accion="com-instalar"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => window.__pedido) === true, 'abre el aviso del navegador');
  ok(await p.locator('.c-instalar').count() === 0, 'después desaparece');

  await p.reload(); await p.waitForSelector('.c-feed .c-post__enlace'); await evento(); await p.waitForSelector('.c-instalar');
  await p.click('[data-accion="com-instalar-no"]'); await p.waitForTimeout(200);
  await p.reload(); await p.waitForSelector('.c-feed .c-post__enlace'); await evento(); await p.waitForTimeout(300);
  ok(await p.locator('.c-instalar').count() === 0, '«Ahora no» se recuerda');

  // iPhone: no hay aviso del navegador; se explica cómo añadirla
  const ci = await b.newContext({ ...devices['iPhone 13'] }); const pi = await ci.newPage();
  await ci.route(S + '/**', r => r.fulfill({ status: 200, body: JSON.stringify(r.request().url().includes('/rest/v1/proyectos') ? db : []) }));
  await pi.addInitScript(() => localStorage.setItem('despiece:gustos', 'null'));
  await pi.goto('http://localhost:8123/#t=banco&c=banco-ruedas'); await pi.waitForSelector('.vista3d');
  await pi.goto('http://localhost:8123/#/'); await pi.waitForSelector('.c-instalar');
  await pi.click('[data-accion="com-instalar"]'); await pi.waitForSelector('.c-pasos-instalar');
  ok(/Añadir a pantalla de inicio/.test(await pi.textContent('.c-pasos-instalar')), 'en iPhone explica los pasos');
  ok(!errs.length, 'sin errores ' + errs.join(' | '));
  await b.close();
})();
