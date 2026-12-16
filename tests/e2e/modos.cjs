require('./_red.cjs');
// Sprint 2: modo tienda (compra + mostrador, offline) y modo taller (banco con ruedas y cajonera), con pantalla encendida simulada.
const { chromium, devices } = require('playwright');
const B = 'http://localhost:8123/', S = '/home/user/gan/shots/s2-';
const txt = async (p, s) => ((await p.textContent(s)) || '').replace(/\s+/g, ' ').trim();
(async () => {
  const b = await chromium.launch(); let fallos = 0; const ok = (c, m) => { console.log(c ? ' ok ' : ' FALLA', m); if (!c) fallos++; };
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript(() => {
    window.__wake = { pedidos: 0, liberados: 0 };
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => {
      window.__wake.pedidos++; const l = {}; const s = { released: false, addEventListener: (t, f) => { l[t] = f; }, release: async () => { s.released = true; window.__wake.liberados++; l.release?.(); } }; return s; } } });
  });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = [];
  p.on('pageerror', e => errs.push('PAGE ' + e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text()));
  p.on('request', r => { if (!r.url().startsWith(B) && !r.url().startsWith('data:') && !r.url().startsWith('https://jfsjqrvsueoemqvagche.supabase.co/')) errs.push('RED EXTERNA ' + r.url()); });
  const idea = async id => { await p.goto(B + '#/catalogo'); await p.click(`[data-accion=elegir-idea][data-id=${id}]`); await p.waitForTimeout(250); };
  const toques = async (sel, min, nombre) => {
    const r = await p.evaluate(({ sel, min }) => [...document.querySelectorAll(sel)].filter(e => e.offsetParent !== null && !e.disabled).map(e => { const r = e.getBoundingClientRect(); return { t: e.tagName + '.' + (e.className || '').toString().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; }).filter(x => x.h < min || x.w < min), { sel, min });
    ok(!r.length, `${nombre}: objetivos táctiles ≥ ${min} px ` + JSON.stringify(r.slice(0, 4)));
  };
  const SEL = '#cabecera a, #cabecera button, #app button, #app input[type=checkbox], #app a.c-boton, #app a.c-pestana, #app summary, #app a.c-enlace, #pie a, #pie button';

  // ---------- Modo tienda ----------
  await idea('banco-ruedas'); await p.goto(B + '#/p/ses/compra'); await p.waitForTimeout(250);
  await p.click('a:has-text("Ir de compras")'); await p.waitForTimeout(400);
  ok(/#\/tienda\/ses\/compra/.test(p.url()) && /Qué comprar/.test(await txt(p, 'h1')), 'CTA Ir de compras abre modo tienda');
  const nLin = await p.locator('.c-modo-fila').count(); ok(nLin >= 6, 'líneas de la compra: ' + nLin);
  ok((await p.locator('.c-modo-grupo__titulo').allTextContents()).join(',').includes('Tableros'), 'agrupada por sección');
  await toques(SEL, 56, 'tienda compra');
  ok(await p.evaluate(() => window.__wake.pedidos) >= 1 && /no se apagará/.test(await txt(p, '[data-zona=wake]')), 'Wake Lock pedido al entrar en tienda');
  const pie0 = await txt(p, '#pie'); ok(/0 de \d+ en el carro/.test(pie0) && /Falta/.test(pie0), 'contador y total en el pie: ' + pie0.slice(0, 60));
  await p.screenshot({ path: S + 'tienda-compra.png' });
  for (let i = 0; i < 3; i++) await p.locator('.c-modo-fila .c-check').nth(i).check();
  const pie1 = await txt(p, '#pie'); ok(/3 de \d+ en el carro/.test(pie1) && pie1 !== pie0, 'marcar 3: ' + pie1.slice(0, 60));
  ok(await p.locator('.c-modo-fila--hecha').count() === 3, 'tachadas');
  await p.screenshot({ path: S + 'tienda-compra-marcado.png' });
  await p.reload(); await p.waitForTimeout(400);
  ok(await p.locator('.c-modo-fila .c-check:checked').count() === 3 && /3 de/.test(await txt(p, '#pie')), 'tras recargar siguen marcadas');
  // otra tienda: su propia lista
  const propia = await p.getAttribute('[data-accion=tienda-modo][aria-pressed=true]', 'data-id'), otra = propia === 'obramat' ? 'leroy' : 'obramat';
  await p.click(`[data-accion=tienda-modo][data-id=${otra}]`); await p.waitForTimeout(200);
  ok(await p.locator('.c-modo-fila .c-check:checked').count() === 0, 'cada tienda tiene su propia lista marcada');
  await p.click(`[data-accion=tienda-modo][data-id=${propia}]`); await p.waitForTimeout(200);
  // offline
  await p.goto(B); await p.waitForTimeout(1200);
  ok(await p.evaluate(async () => !!(await navigator.serviceWorker.ready).active), 'service worker activo');
  await p.goto(B + '#/tienda/ses/compra'); await p.reload(); await p.waitForTimeout(500);
  await ctx.setOffline(true); await p.waitForTimeout(200);
  ok(/Sin conexión/.test(await txt(p, '[data-zona=conexion]')), 'indicador sin conexión visible');
  await p.reload(); await p.waitForTimeout(700);
  ok(/Qué comprar/.test(await txt(p, 'h1')) && await p.locator('.c-modo-fila .c-check:checked').count() === 3, 'offline: recarga y conserva marcas');
  await p.screenshot({ path: S + 'tienda-offline.png' });
  await p.locator('.c-modo-fila .c-check').nth(3).check(); ok(/4 de/.test(await txt(p, '#pie')), 'offline: se puede marcar');
  await p.click('a.c-pestana:has-text("Mostrador")'); await p.waitForTimeout(300);
  ok(/mostrador/.test(p.url()) && await p.locator('.c-modo-fila').count() > 3, 'offline: pestaña Mostrador');
  await ctx.setOffline(false); await p.waitForTimeout(200); ok(!(await txt(p, '[data-zona=conexion]')), 'vuelve la conexión: aviso fuera');
  await toques(SEL, 56, 'tienda mostrador'); await p.screenshot({ path: S + 'tienda-mostrador.png' });
  const nC = await p.locator('.c-modo-fila').count();
  await p.locator('.c-modo-fila .c-check').nth(0).check(); await p.locator('.c-modo-fila .c-check').nth(1).check();
  await p.reload(); await p.waitForTimeout(400); ok(await p.locator('.c-modo-fila .c-check:checked').count() === 2, 'cortes marcados persisten');
  await p.click('[data-accion=copiar-mostrador]'); const cp = await p.evaluate(() => navigator.clipboard.readText()); ok(/Medidas en mm/.test(cp) && /cortes para/.test(cp), 'copiar lista del mostrador');
  // los cortes se reinician si cambia el plan (kerf)
  await p.goto(B + '#/p/ses/cortes'); await p.fill('#kerf', '6'); await p.dispatchEvent('#kerf', 'change'); await p.waitForTimeout(200);
  await p.goto(B + '#/tienda/ses/mostrador'); await p.waitForTimeout(300);
  ok(await p.locator('.c-modo-fila .c-check:checked').count() === 0, 'si cambian los cortes (kerf), las marcas se reinician');
  await p.goto(B + '#/p/ses/cortes'); await p.fill('#kerf', '4'); await p.dispatchEvent('#kerf', 'change');
  void nC;

  // ---------- Modo taller ----------
  for (const [id, nombre] of [['banco-ruedas', 'banco'], ['cajonera', 'cajonera']]) {
    await idea(id); await p.goto(B + '#/p/ses/montar'); await p.waitForTimeout(250);
    ok(/Empezar a montar/.test(await txt(p, '#pie')), nombre + ': CTA en el pie de Montar');
    await p.click('#pie a:has-text("Empezar a montar")'); await p.waitForTimeout(400);
    ok(/#\/taller\/ses\/0/.test(p.url()), nombre + ': abre el paso 1: ' + p.url().split('#')[1]);
    const n = Number((await txt(p, 'h1')).match(/de (\d+)/)[1]);
    const fs = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.p-taller__texto')).fontSize)); ok(fs >= 22, nombre + ': texto del paso ' + fs + ' px');
    const resumen = [];
    for (let i = 0; i < n; i++) {
      ok(/Paso/.test(await txt(p, 'h1')) && (await txt(p, 'h1')).includes(`Paso ${i + 1} de ${n}`), `${nombre}: paso ${i + 1}`);
      const piezas = await p.locator('.p-taller__piezas .c-pieza-paso').count(); const abiertoTodas = await p.locator('details.c-detalle summary:has-text("todo el mueble")').count();
      resumen.push(`${i + 1}:${piezas || (abiertoTodas ? 'todas' : 0)}`);
      if (i === 0 || i === 1) { await toques(SEL, 56, `${nombre} paso ${i + 1}`); await p.screenshot({ path: S + `taller-${nombre}-${i + 1}.png` }); }
      ok(/Esquema del paso/.test(await p.getAttribute('.vista3d', 'aria-label').catch(() => '') || '') || piezas === 0, `${nombre}: esquema del paso ${i + 1}`);
      await p.locator('#paso-hecho').check();
      if (i === 2) { await p.reload(); await p.waitForTimeout(400); ok((await txt(p, 'h1')).includes('Paso 3') && await p.locator('#paso-hecho:checked').count() === 1, nombre + ': recarga en el paso 3 con el paso marcado'); }
      await p.click('#pie .c-boton--primario'); await p.waitForTimeout(250);
    }
    console.log('  piezas por paso', resumen.join(' '));
    ok(/Mueble terminado/.test(await txt(p, 'h1')), nombre + ': pantalla final'); await p.screenshot({ path: S + `taller-${nombre}-fin.png` });
    await p.fill('#nota-taller', 'Usé tornillos de más'); await p.click('[data-accion=guardar-nota]'); await p.reload(); await p.waitForTimeout(300);
    ok(await p.inputValue('#nota-taller') === 'Usé tornillos de más', nombre + ': nota guardada');
    await p.goto(B + '#/taller/ses'); await p.waitForTimeout(300); ok(/Mueble terminado/.test(await txt(p, 'h1')), nombre + ': al volver, continúa donde estaba (final)');
    await p.goto(B + '#/p/ses/montar'); await p.waitForTimeout(300); ok(/Ver el montaje terminado/.test(await txt(p, '.c-cta-modo')), nombre + ': Montar refleja el progreso');
  }
  // retomar un montaje a medias
  await idea('banco-ruedas'); await p.goto(B + '#/taller/ses/3'); await p.waitForTimeout(300); await p.locator('#paso-hecho').check(); await p.goto(B + '#/taller/ses'); await p.waitForTimeout(300);
  ok((await txt(p, 'h1')).includes('Paso 4'), 'Continuar en el paso 4'); await p.goto(B + '#/'); await p.waitForTimeout(300);
  // A- / A+, piezas, pasos
  await p.goto(B + '#/taller/ses/0'); await p.waitForTimeout(300);
  const tam = async () => p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.p-taller__texto')).fontSize));
  const t1 = await tam(); await p.click('[data-accion=letra-mas]'); const t2 = await tam(); await p.click('[data-accion=letra-menos]'); await p.click('[data-accion=letra-menos]'); const t0 = await tam();
  ok(t0 < t1 && t1 < t2 && t0 >= 22, `A−/A+: ${t0} < ${t1} < ${t2}`); await p.click('[data-accion=letra-mas]');
  await p.reload(); await p.waitForTimeout(300); ok(await tam() === t1, 'tamaño de letra persiste');
  await p.click('[data-accion=hoja-piezas]'); await p.waitForTimeout(300); ok(/Tengo 0 de/.test(await txt(p, '#tengo-cuenta')), 'hoja de piezas');
  await toques('#hoja button, #hoja input', 56, 'hoja piezas');
  await p.locator('#hoja .c-check').nth(0).check(); ok(/Tengo 4 de/.test(await txt(p, '#tengo-cuenta')), 'marcar pieza A (×4): ' + await txt(p, '#tengo-cuenta')); await p.screenshot({ path: S + 'taller-piezas.png' });
  await p.goBack(); await p.waitForTimeout(300); ok(/Tengo 4 de/.test(await txt(p, '[data-zona=acciones2]')), 'cuenta de piezas en la pantalla');
  await p.click('[data-accion=hoja-pasos]'); await p.waitForTimeout(250); await p.screenshot({ path: S + 'taller-pasos.png' }); await p.click('[data-accion=ir-paso][data-i="4"]'); await p.waitForTimeout(400);
  ok((await txt(p, 'h1')).includes('Paso 5') && /#\/taller\/ses\/4/.test(p.url()), 'saltar a un paso desde la lista');
  // atrás sale del modo taller (los pasos no llenan el historial)
  await p.click('#pie button:has-text("Siguiente")'); await p.waitForTimeout(200); await p.goBack(); await p.waitForTimeout(300); ok(!/taller/.test(p.url()), 'Atrás sale del modo taller');
  // wake lock: interruptor
  await p.goto(B + '#/taller/ses/1'); await p.waitForTimeout(400);
  ok(await p.isChecked('#interruptor-wake'), 'interruptor de pantalla encendida activo'); await p.uncheck('#interruptor-wake'); await p.waitForTimeout(200);
  ok(/normal de tu móvil/.test(await txt(p, '[data-zona=wake]')), 'se puede apagar'); await p.check('#interruptor-wake');
  // proyecto a medida: sin pasos
  await idea('medida'); await p.goto(B + '#/taller/ses'); await p.waitForTimeout(300); ok(/no trae pasos/.test(await txt(p, '#app')), 'a medida: estado vacío sin romper'); await p.screenshot({ path: S + 'taller-vacio.png' });
  // sin soporte de Wake Lock
  const c2 = await b.newContext({ ...devices['iPhone 13'] }); await c2.addInitScript(() => { Object.defineProperty(navigator, 'wakeLock', { value: undefined, configurable: true }); });
  const q = await c2.newPage(); const e2 = []; q.on('pageerror', e => e2.push(e.message)); q.on('console', m => ['error', 'warning'].includes(m.type()) && e2.push(m.text()));
  await q.goto(B + '#/catalogo'); await q.click('[data-id=banco-ruedas][data-accion=elegir-idea]'); await q.goto(B + '#/taller/ses/0'); await q.waitForTimeout(400);
  ok(/no puede mantener la pantalla/.test(await q.textContent('[data-zona=wake]')) && await q.isDisabled('#interruptor-wake'), 'sin Wake Lock: texto de ayuda y sin errores ' + JSON.stringify(e2)); ok(!e2.length, 'sin errores sin Wake Lock'); await c2.close();
  console.log('errores', errs); ok(!errs.length, 'sin errores de consola');
  console.log(fallos ? 'FALLOS ' + fallos : 'MODOS OK'); await b.close(); process.exit(fallos ? 1 : 0);
})();
