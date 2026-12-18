require('./_red.cjs');
// Ronda 3: retomar el taller, coste por guardado, fechas, taller en un toque, filtros con contador, herramientas,
// enlace compartido con otra tienda elegida, maquetación (cromo fijo y dos columnas en escritorio).
const { chromium, devices } = require('playwright'); const fs = require('fs');
const B = 'http://localhost:8123/', S = '/home/user/gan/shots/s3-';
const txt = async (p, s) => ((await p.textContent(s)) || '').replace(/\s+/g, ' ').trim();
(async () => {
  const b = await chromium.launch(); let fallos = 0; const ok = (c, m) => { console.log(c ? ' ok ' : ' FALLA', m); if (!c) fallos++; };
  const nuevo = async (opts = {}) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, permissions: ['clipboard-read', 'clipboard-write'], ...opts });
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.errs = [];
    p.on('pageerror', e => p.errs.push('PAGE ' + e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver Message') && p.errs.push(m.text()));
    return { ctx, p };
  };
  const idea = async (p, id) => { await p.goto(B + '#/catalogo'); await p.click(`[data-accion=elegir-idea][data-id=${id}]`); await p.waitForSelector('h1:has-text("Elige")'); };

  // ---- Retomar el montaje + taller en un toque ----
  { const { ctx, p } = await nuevo();
    await idea(p, 'banco-ruedas'); await p.goto(B + '#/taller/ses/0'); await p.waitForSelector('#titulo-paso');
    const n = Number((await txt(p, '#titulo-paso')).match(/de (\d+)/)[1]);
    ok(/Hecho, siguiente/.test(await txt(p, '#pie')), 'taller: el botón principal es "Hecho, siguiente"');
    const antes = await txt(p, '[data-zona=barra]'); ok(/te quedan ~\d+ (h|min)/.test(antes), 'taller: dice cuánto queda');
    await p.click('#pie [data-accion=paso-hecho-ir]'); await p.waitForTimeout(300);
    ok(/taller\/ses\/1/.test(p.url()) && /Paso 2 de/.test(await txt(p, '#titulo-paso')), 'taller: un toque marca y pasa al paso 2');
    ok(/1 de \d+ pasos hechos/.test(await txt(p, '[data-zona=barra]')), 'taller: el paso 1 queda marcado');
    { const m = t => { const x = t.match(/te quedan ~(?:(\d+) h)? ?(?:(\d+) min)?/); return x ? (+x[1] || 0) * 60 + (+x[2] || 0) : 0; };
      ok(m(await txt(p, '[data-zona=barra]')) < m(antes), 'taller: al marcar un paso queda menos'); }
    await p.click('#pie [data-accion=paso-hecho-ir]'); await p.waitForTimeout(300);
    await p.click('#toast [data-toast]'); await p.waitForTimeout(300);
    ok(/Paso 2 de/.test(await txt(p, '#titulo-paso')) && /1 de \d+ pasos hechos/.test(await txt(p, '[data-zona=barra]')), 'taller: Deshacer vuelve al paso y lo desmarca');
    await p.click('#pie [data-accion=paso-hecho-ir]'); await p.waitForTimeout(300);
    await p.goto(B + '#/'); await p.waitForSelector('.c-retomar-mini');
    const t = await txt(p, '.c-retomar-mini');
    ok(new RegExp(`Montando: paso 3 de ${n}`).test(t), 'Inicio: Retomar dice "Montando: paso 3 de ' + n + '" (' + t.slice(0, 90) + ')');
    ok((await p.getAttribute('a.c-retomar-mini', 'href')) === '#/taller/ses/2', 'Inicio: Continuar lleva a #/taller/ses/2');
    await p.screenshot({ path: S + 'retomar-taller.png' });
    await p.click('a.c-retomar-mini'); await p.waitForSelector('#titulo-paso');
    ok(/Paso 3 de/.test(await txt(p, '#titulo-paso')), 'Continuar abre el paso 3');
    ok(!p.errs.length, 'sin errores ' + p.errs.join('|')); await ctx.close(); }

  // ---- Coste por guardado, fechas y etapa ----
  { const { ctx, p } = await nuevo();
    const fx = JSON.parse(fs.readFileSync('/home/user/Despiece-autonomo/tests/fixtures/v12.json', 'utf8'));
    fx.guardados.forEach(g => { delete g.fecha; delete g.modificado; });
    await p.goto(B); await p.evaluate(t => localStorage.setItem('despiece:v1', t), JSON.stringify(fx)); await p.reload();
    await p.goto(B + '#/proyectos'); await p.waitForSelector('.c-lista-proyectos');
    const inicio = await txt(p, '.c-lista-proyectos');
    ok(!/20\d\d|19\d\d/.test(inicio), 'v12 sin fecha: Inicio no inventa fecha (' + inicio.slice(0, 80) + ')');
    const conPaso = await p.$$eval('.c-lista-proyectos > li', a => a.map(x => /Paso:/.test(x.textContent)));
    ok(conPaso.includes(false), 'guardados sin progreso: no se muestra una etapa inventada ' + conPaso);
    await p.goto(B + '#/proyectos'); await p.waitForSelector('.c-tarjeta--fila');
    const filas = await p.$$eval('.c-tarjeta--fila', f => f.map(x => ({ n: x.querySelector('.c-tarjeta__titulo').textContent.trim(), t: x.textContent.replace(/\s+/g, ' '), eur: (x.querySelector('.c-dato b') || {}).textContent })));
    ok(filas.every(f => !/20\d\d/.test(f.t)), 'Mis proyectos: ninguna fecha inventada');
    ok(new Set(filas.map(f => f.eur)).size === filas.length, 'cada guardado tiene su propio coste ' + filas.map(f => f.eur).join(' / '));
    // abrir uno y volver: ni se pone fecha de hoy ni cambian los costes de la lista
    await p.click('.c-tarjeta--fila a.c-tarjeta__titulo >> nth=0'); await p.waitForSelector('h1:has-text("Elige")');
    const totalAbierto = (await txt(p, '#pie .c-pie-accion__total')).match(/([\d.]+(?:,\d+)?) €/)[1];
    await p.goto(B + '#/proyectos'); await p.waitForSelector('.c-tarjeta--fila');
    const filas2 = await p.$$eval('.c-tarjeta--fila', f => f.map(x => ({ t: x.textContent.replace(/\s+/g, ' '), eur: (x.querySelector('.c-dato b') || {}).textContent })));
    ok(filas2.every(f => !/20\d\d/.test(f.t)), 'tras abrir un guardado antiguo sigue sin fecha');
    ok(filas2.some(f => (f.eur || '').replace(/[≈\s€]/g, '') === totalAbierto), 'el coste de la lista coincide con el total del proyecto abierto (' + totalAbierto + ' / ' + filas2.map(f => f.eur).join(' / ') + ')');
    // ahora con OTRO proyecto abierto, el coste de este guardado no cambia
    await p.click('.c-tarjeta--fila a.c-tarjeta__titulo >> nth=1'); await p.waitForSelector('h1:has-text("Elige")');
    await p.goto(B + '#/proyectos'); await p.waitForSelector('.c-tarjeta--fila');
    const filas3 = await p.$$eval('.c-tarjeta--fila', f => f.map(x => (x.querySelector('.c-dato b') || {}).textContent));
    ok(JSON.stringify(filas3) === JSON.stringify(filas2.map(f => f.eur)), 'abrir otro proyecto no cambia los costes de la lista ' + filas3.join(' / '));
    ok(!p.errs.length, 'sin errores ' + p.errs.join('|')); await ctx.close(); }

  // ---- Mis proyectos: en marcha / terminados y paso de montaje ----
  { const { ctx, p } = await nuevo();
    const fx = JSON.parse(fs.readFileSync('/home/user/Despiece-autonomo/tests/fixtures/v12.json', 'utf8'));
    const [a, e] = fx.guardados.map(g => g.id);
    fx.progreso = { [a]: { etapa: 'montar', hitos: {}, taller: { paso: 2, pasos: { 0: true, 1: true } } }, [e]: { etapa: 'montar', hitos: {}, taller: { paso: 0, pasos: {}, fin: true } } };
    await p.goto(B); await p.evaluate(t => localStorage.setItem('despiece:v1', t), JSON.stringify(fx)); await p.reload();
    await p.goto(B + '#/proyectos'); await p.waitForSelector('#h-terminados');
    const marcha = await txt(p, '[aria-labelledby=h-en-marcha]'), hech = await txt(p, '[aria-labelledby=h-terminados]');
    ok(/En marcha \(1\)/.test(marcha) && /Montando: paso 3 de \d+/.test(marcha), 'Mis proyectos: en marcha con "Montando: paso 3 de N" (' + marcha.slice(0, 120) + ')');
    ok(/Terminados \(1\)/.test(hech) && /Terminado/.test(hech), 'Mis proyectos: el terminado va a su grupo (' + hech.slice(0, 80) + ')');
    await p.screenshot({ path: S + 'mis-proyectos.png', fullPage: true });
    const seguir = p.locator('[aria-labelledby=h-en-marcha] a:has-text("Seguir montando")');
    ok((await seguir.getAttribute('href')) === `#/taller/${a}/2`, 'Mis proyectos: «Seguir montando» lleva al paso 3 del taller');
    await seguir.click(); await p.waitForSelector('#titulo-paso');
    ok(/Paso 3 de/.test(await txt(p, '#titulo-paso')), 'Seguir montando abre el paso 3 del guardado');
    ok(!p.errs.length, 'sin errores ' + p.errs.join('|')); await ctx.close(); }

  // ---- Catálogo: contadores, chips sin resultados y quitar de uno en uno ----
  { const { ctx, p } = await nuevo();
    await p.goto(B + '#/catalogo'); await p.waitForSelector('.c-chip__n');
    ok(/\(\d+\)/.test(await txt(p, '[data-zona=filtros]')), 'los chips muestran cuántas ideas dan');
    await p.waitForFunction(() => document.querySelectorAll('.c-chip__n').length >= 10, null, { timeout: 8000 });
    await p.click('[data-accion=filtro-dif][data-id="1"]'); await p.waitForTimeout(300);
    ok(await p.locator('[data-accion=filtro-extra]').isDisabled(), 'con "Fácil", "Sin herramientas extra" daría 0 ideas: el chip está desactivado');
    await p.click('[data-accion=filtro-barato]'); await p.waitForTimeout(1200);
    const quitar = await p.$$eval('[data-accion=quitar-filtro]', e => e.map(x => x.textContent.trim()));
    ok(quitar.length === 2, 'hay un botón para quitar cada filtro: ' + quitar.join(' | '));
    const antes = await p.locator('.c-tarjeta--idea').count();
    await p.click('[data-accion=quitar-filtro][data-id=dificultad]'); await p.waitForTimeout(500);
    const despues = await p.locator('.c-tarjeta--idea').count();
    ok(despues >= antes && (await p.locator('[data-accion=quitar-filtro]').count()) === 1, 'quitar un filtro deja el otro (' + antes + ' -> ' + despues + ' ideas)');
    const dis = await p.$$eval('.c-chip:disabled', e => e.length);
    console.log('  chips desactivados:', dis);
    // buscar algo imposible deja chips a cero desactivados
    await p.click('[data-accion=quitar-filtros]').catch(() => {}); await p.fill('#buscar', 'baul'); await p.keyboard.press('Tab'); await p.waitForTimeout(500);
    const disB = await p.$$eval('.c-chip:disabled', e => e.map(x => x.textContent.trim()));
    ok(disB.length >= 1, 'con una búsqueda, los chips que no darían ideas se desactivan: ' + disB.join(' | '));
    await p.screenshot({ path: S + 'catalogo-filtros.png' });
    ok(!p.errs.length, 'sin errores ' + p.errs.join('|')); await ctx.close(); }

  // ---- Herramientas: Tengo / Te faltan ----
  { const { ctx, p } = await nuevo();
    await idea(p, 'cajonera'); await p.click('summary:has-text("Herramientas")'); await p.waitForTimeout(200);
    ok(/Marca las que ya tienes/.test(await txt(p, '.c-ficha')), 'sin marcar nada: invita a marcar');
    await p.locator('[data-cambio=tengo-herr]').nth(0).check(); await p.waitForTimeout(300);
    const f = await txt(p, '.c-ficha');
    ok(/Te faltan: /.test(f) && !/Te faltan: Taladro atornillador/.test(f), 'Te faltan: sin lo que tengo -> ' + f.match(/Te faltan: [^.]*/)?.[0].slice(0, 80));
    ok(await p.locator('details[open]').count() === 1, 'la lista sigue abierta tras marcar');
    await p.reload(); await p.waitForSelector('h1'); await p.click('summary:has-text("Herramientas")');
    ok(await p.locator('[data-cambio=tengo-herr]').nth(0).isChecked(), 'lo que tengo se recuerda tras recargar');
    ok(!p.errs.length, 'sin errores ' + p.errs.join('|')); await ctx.close(); }

  // ---- Enlace compartido con otra tienda elegida antes ----
  { const { ctx, p } = await nuevo();
    await idea(p, 'zapatero'); await p.goto(B + '#/p/ses/compra'); await p.waitForSelector('.c-tienda');
    const barata = await txt(p, '.c-tienda[aria-pressed=true] .c-tienda__total');
    const tiendas = await p.$$eval('.c-tienda', e => e.map(x => x.dataset.id));
    const cara = tiendas.find(id => id !== (null)) && await p.$eval('.c-tienda[aria-pressed=false]', e => e.dataset.id);
    await p.click(`.c-tienda[data-id=${cara}]`); await p.waitForTimeout(200);
    const totalCara = await txt(p, '.c-tienda[aria-pressed=true] .c-tienda__total');
    ok(totalCara !== barata, 'se eligió otra tienda (' + totalCara + ' vs ' + barata + ')');
    const enlace = await p.evaluate(() => { const h = location.hash; return h.slice(h.indexOf('?') + 1); });
    await p.goto(B + '#' + enlace); await p.waitForSelector('h1:has-text("Elige")');
    await p.goto(B + '#/p/ses/compra'); await p.waitForSelector('.c-tienda');
    ok((await txt(p, '.c-tienda[aria-pressed=true] .c-tienda__total')) === barata, 'abrir el enlace en este navegador vuelve a la tienda más barata (' + barata + ')');
    ok(!p.errs.length, 'sin errores ' + p.errs.join('|')); await ctx.close(); }

  // ---- Cromo fijo: cuánto tapan cabecera y pie, y ningún contenido queda bajo el pie ----
  { const { ctx, p } = await nuevo();
    await p.setViewportSize({ width: 390, height: 844 });
    await idea(p, 'cajonera'); await p.goto(B + '#/p/ses/piezas'); await p.waitForSelector('h1:has-text("Revisa")');
    await p.mouse.wheel(0, 500); await p.waitForTimeout(300);
    const m = await p.evaluate(() => {
      const fijo = [...document.querySelectorAll('#cabecera, #pie, .c-vista--mini')].filter(e => ['fixed', 'sticky'].includes(getComputedStyle(e).position) && e.getBoundingClientRect().height > 0)
        .map(e => { const r = e.getBoundingClientRect(); return Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)); });
      const pie = document.getElementById('pie').getBoundingClientRect().height, main = getComputedStyle(document.querySelector('main')).paddingBottom;
      return { fijo: fijo.reduce((a, c) => a + c, 0), alto: innerHeight, pie, pad: parseFloat(main) };
    });
    ok(m.fijo / m.alto < 0.3, 'Piezas 390x844: lo fijo tapa ' + Math.round(100 * m.fijo / m.alto) + ' % (< 30 %)');
    ok(m.pad >= m.pie, 'colchón inferior (' + m.pad + ' px) >= altura del pie (' + Math.round(m.pie) + ' px)');
    await p.screenshot({ path: S + 'piezas-390.png' });
    await p.setViewportSize({ width: 390, height: 640 }); await p.reload(); await p.waitForSelector('h1'); await p.mouse.wheel(0, 400); await p.waitForTimeout(300);
    const pos = await p.evaluate(() => [getComputedStyle(document.getElementById('cabecera')).position, getComputedStyle(document.querySelector('.c-vista--mini')).position]);
    ok(pos[0] === 'static' && pos[1] !== 'sticky', 'pantalla baja (640): ni cabecera ni dibujo fijos (' + pos.join(',') + ')');
    await ctx.close(); }

  // ---- Escritorio: dos columnas ----
  { const { ctx, p } = await nuevo({ viewport: { width: 1280, height: 800 }, userAgent: undefined, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
    await idea(p, 'cajonera');
    const cols = await p.$$eval('.p-proyecto--2col > .p-col', e => e.map(x => { const r = x.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width)]; }));
    ok(cols.length === 2 && cols[1][0] > cols[0][0] + cols[0][1] - 5, 'Elegir a 1280: dos columnas ' + JSON.stringify(cols));
    await p.screenshot({ path: S + 'elegir-1280.png' });
    const H1 = { piezas: 'Revisa', compra: 'Compra', cortes: 'Corta', montar: 'Monta' };
    for (const e of ['piezas', 'compra', 'cortes', 'montar']) {
      await p.goto(B + '#/p/ses/' + e); await p.waitForSelector(`h1:has-text("${H1[e]}")`);
      const c = await p.$$eval('.p-proyecto--2col > .p-col', x => x.map(y => Math.round(y.getBoundingClientRect().left)));
      ok(c.length === 2 && c[1] > c[0] + 100, e + ' a 1280: dos columnas ' + c);
    }
    const sx = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    ok(!sx, 'sin scroll horizontal a 1280');
    await ctx.close(); }

  await b.close(); console.log(fallos ? 'FALLOS ' + fallos : 'RONDA3 OK'); process.exit(fallos ? 1 : 0);
})();
