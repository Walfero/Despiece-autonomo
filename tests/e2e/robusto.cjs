require('./_red.cjs');
const { chromium, devices } = require('playwright');
const B = 'http://localhost:8123/';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'] }); const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; let fallos = 0;
  p.on('pageerror', e => errs.push('PAGE ' + e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text()));
  const ok = (c, m) => { if (!c) { fallos++; console.log('  FALLA:', m); } };
  let dialogos = 0; p.on('dialog', d => { dialogos++; d.dismiss(); });
  const casos = ['#t=constructor', '#t=estanteria&alto=9999999&ancho=-5', '#t=banco&largo=1e7', '#t=medida&d=' + encodeURIComponent(JSON.stringify([['a', 'ply18', 500, 500, 50000], ['b', '__proto__', 100, 100, 1], ['c', 'pata70', 3000, 0, 2]])),
    '#t=armario&puertas=99', '#t=caja&n=' + encodeURIComponent('<img src=x onerror=alert(1)><script>alert(2)</script>'), '#t=medida&d=' + encodeURIComponent(JSON.stringify(Array.from({ length: 5000 }, (_, i) => ['p' + i, 'ply18', 100, 100, 1]))),
    '#t=__proto__&__proto__=1', '#/p/../..', '#/p/<script>/elegir', '#/nada', '#/p/ses/volar', '#/p/zzz/compra', '#/tienda/nada', '#/taller/ses/abc', '#/taller/ses/999', '#/taller/ses/-1', '#/tienda/ses/otra', '#/tienda/ses/mostrador?x=<script>alert(1)</script>', '#/taller/%3Cimg%3E/1', '#l=999999&f=-3&ru=1', '#t=estanteria&c=%3Cb%3E', '#%E0%A4%A', '#/p/ses/elegir?t=banco&largo=NaN&alto=%00'];
  for (const h of casos) {
    await p.goto(B + h); await p.reload(); await p.waitForTimeout(350);
    const titulo = (await p.textContent('h1').catch(() => null)) || '(sin h1)';
    const html = await p.evaluate(() => document.body.innerHTML);
    const inyectado = await p.evaluate(() => !!document.querySelector('#app script, #app img[src="x"], #app [onerror]'));
    console.log(h.slice(0, 44).padEnd(44), '|', titulo.trim().slice(0, 30).padEnd(30), '|', (await p.textContent('.c-pie-accion__total b').catch(() => '-')) || '-');
    ok(!inyectado, 'inyección HTML en ' + h); ok(titulo !== '(sin h1)', 'pantalla en blanco en ' + h);
  }
  await p.goto(B + casos[3]); await p.reload(); await p.goto(B + '#/p/ses/compra'); await p.waitForTimeout(200);
  console.log('aviso compra:', ((await p.textContent('.c-aviso--grave').catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 120));
  // teclado: stepper y foco
  await p.goto(B + '#t=estanteria'); await p.waitForTimeout(300);
  const lab = await p.evaluate(() => { const i = document.querySelector('#p-alto'); return i.labels[0].textContent + ' / ' + document.querySelector('[data-k=alto] [data-dir="-1"]').getAttribute('aria-label'); });
  console.log('nombre alto:', lab); ok(/Alto/.test(lab), 'label for');
  await p.click('label[for=p-alto]'); ok(await p.evaluate(() => document.activeElement.id) === 'p-alto', 'foco en el input tras tocar la etiqueta');
  await p.click('.c-progreso__resumen'); await p.click('#lista-etapas a[href*="compra"]'); await p.waitForTimeout(200);
  console.log('foco tras ruta:', await p.evaluate(() => document.activeElement.tagName + ' / ' + document.title)); ok(await p.evaluate(() => document.activeElement.tagName) === 'H1', 'foco en h1');
  ok(await p.evaluate(() => { const ids = [...document.querySelectorAll('pattern')].map(x => x.id); return ids.length === new Set(ids).size; }), 'ids de svg únicos');
  // localStorage corrupto
  await p.evaluate(() => localStorage.setItem('despiece:v1', '{no es json')); await p.goto(B); await p.reload(); await p.waitForTimeout(300);
  console.log('corrupto ->', (await p.textContent('h1')).trim(), '|', (await p.textContent('#toast')).slice(0, 60)); ok(/dañado/.test(await p.textContent('#toast')), 'aviso de datos dañados');
  ok(dialogos === 0, 'diálogos inesperados');
  console.log('errores', errs); ok(!errs.length, 'errores de consola');
  console.log(fallos ? 'FALLOS ' + fallos : 'ROBUSTO OK'); await b.close(); process.exit(fallos ? 1 : 0);
})();
