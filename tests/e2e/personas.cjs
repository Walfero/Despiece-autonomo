require('./_red.cjs');
const { chromium, devices } = require('playwright');
const B = 'http://localhost:8123/';
const txt = async (p, s) => ((await p.textContent(s)) || '').replace(/\s+/g, ' ').trim();
async function nuevo(b, dev = 'iPhone 13', url = B) {
  const ctx = await b.newContext({ ...devices[dev], permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && p.errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(250); return { ctx, p };
}
const cat = async (p, id) => { await p.goto(B + '#/catalogo'); await p.click(`[data-accion=elegir-idea][data-id=${id}]`); await p.waitForTimeout(200); };
const setv = async (p, k, v) => { const i = p.locator(`#p-${k}`); await i.fill(String(v)); await i.dispatchEvent('change'); await p.waitForTimeout(120); };
const etapa = async (p, e) => { await p.evaluate(h => { location.hash = h; }, `#/p/${(p.url().match(/#\/p\/([^/]+)/) || [])[1]}/${e}`); await p.waitForTimeout(200); };
const total = p => txt(p, '.c-pie-accion__total b');
const resumen = async p => ({ total: await total(p), avisos: await txt(p, '[data-zona=avisos]'), ficha: await txt(p, '.c-ficha__datos') });
(async () => {
  const b = await chromium.launch(); let fallos = 0;
  const ok = (c, m) => { if (!c) { fallos++; console.log('  FALLA:', m); } };
  // 1 Lucía: filtra Fácil, estantería 70 cm
  { const { ctx, p } = await nuevo(b); await p.goto(B + '#/catalogo');
    await p.click('[data-accion=filtro-dif][data-id="1"]'); await p.waitForTimeout(200);
    console.log('LUCIA filtros:', await txt(p, '[data-zona=resultados] [role=status]'));
    await p.click('[data-accion=elegir-idea][data-id=libreria]'); await p.waitForTimeout(200); await setv(p, 'ancho', 70);
    const r = await resumen(p); console.log('LUCIA', r); ok(/€/.test(r.total), 'total');
    await p.click('summary:has-text("Herramientas")'); console.log(' herramientas:', (await txt(p, '.c-ficha .c-detalle')).slice(0, 160));
    await etapa(p, 'compra'); console.log(' tiendas:', await txt(p, '.c-tiendas')); console.log(' transporte:', await txt(p, '[data-zona=transporte]'));
    console.log(' err', p.errs); ok(!p.errs.length, 'errores'); await ctx.close(); }
  // 2 Javier: retales
  { const { ctx, p } = await nuevo(b, 'Pixel 7'); await cat(p, 'banco-fijo'); await setv(p, 'largo', 200); await setv(p, 'fondo', 80);
    const antes = await total(p); console.log('JAVIER', antes);
    await etapa(p, 'cortes'); await p.click('[data-accion=anadir-retal]');
    let r = p.locator('.c-fila--retal').last();
    await r.locator('[data-f=largo]').fill('1200'); await r.locator('[data-f=largo]').dispatchEvent('change');
    await r.locator('[data-f=ancho]').fill('800'); await r.locator('[data-f=ancho]').dispatchEvent('change');
    await p.click('[data-accion=anadir-retal]'); r = p.locator('.c-fila--retal').last();
    await r.locator('select').selectOption('trav45');
    r = p.locator('.c-fila--retal').last(); await r.locator('[data-f=largo]').fill('1500'); await r.locator('[data-f=largo]').dispatchEvent('change');
    const despues = await total(p);
    console.log(' con retales:', despues, '|', (await p.$$eval('.c-retales-usados figcaption, .c-retales-usados .c-liston__pie', xs => xs.map(x => x.textContent))).join(' / '));
    console.log(' casa:', await txt(p, '[data-zona=retales-casa]'));
    console.log(' mostrador:', (await p.textContent('#texto-cortes')).split('\n').slice(0, 4).join(' | '));
    ok(despues !== antes, 'el plan usa los retales'); ok(/en casa/.test(await txt(p, '[data-zona=retales-casa]')), 'cortes en casa');
    console.log(' err', p.errs); ok(!p.errs.length, 'errores'); await ctx.close(); }
  // 3 Marta
  { const { ctx, p } = await nuevo(b); await cat(p, 'huerto'); console.log('MARTA', await resumen(p));
    await p.click('[data-accion=material][data-id=pino18]').catch(() => {});
    await etapa(p, 'piezas'); console.log(' herrajes:', await txt(p, '.c-filas'));
    await etapa(p, 'compra'); await p.click('[data-accion=acabado][data-id=barniz]'); await p.waitForTimeout(150);
    ok(/Barniz|Lasur/i.test(await txt(p, '.c-compra')), 'acabado en la lista'); console.log(' peso:', await txt(p, '[data-zona=transporte]'));
    console.log(' err', p.errs); ok(!p.errs.length, 'errores'); await ctx.close(); }
  // 4 Andrés
  { const { ctx, p } = await nuevo(b); await cat(p, 'escritorio'); await setv(p, 'largo', 140); await setv(p, 'fondo', 70);
    console.log('ANDRES', await resumen(p)); await etapa(p, 'compra'); const t = await txt(p, '[data-zona=transporte]'); console.log(' transporte:', t);
    ok(/más larga/.test(t) && /kg/.test(t) && /Cabe|No cabe|Necesitas/.test(t), 'transporte');
    console.log(' err', p.errs); ok(!p.errs.length, 'errores'); await ctx.close(); }
  // 5 Carmen
  { const { ctx, p } = await nuevo(b); await cat(p, 'baul'); console.log('CARMEN', await resumen(p));
    await etapa(p, 'compra'); await p.click('[data-accion=acabado][data-id=pintura]');
    await etapa(p, 'montar'); console.log(' pasos:', (await txt(p, '.c-pasos')).slice(0, 200));
    console.log(' err', p.errs); ok(!p.errs.length, 'errores'); await ctx.close(); }
  // 6 Pablo
  { const { ctx, p } = await nuevo(b); await cat(p, 'cajonera'); await setv(p, 'cajones', 3); await setv(p, 'alto', 70);
    console.log('PABLO', await resumen(p)); await etapa(p, 'piezas'); console.log(' herrajes:', await txt(p, '.c-filas').then(s => s.slice(0, 160)));
    await etapa(p, 'cortes'); console.log(' avisos cortes:', (await txt(p, '[data-zona=planos] .c-aviso')).slice(0, 140));
    console.log(' err', p.errs); ok(!p.errs.length, 'errores'); await ctx.close(); }
  // 7 Rosa
  { const { ctx, p } = await nuevo(b); await cat(p, 'mueble-tv'); await setv(p, 'ancho', 250);
    const avLim = await txt(p, '.c-campo__aviso'); console.log(' aviso límite:', avLim, '| valor', await p.inputValue('#p-ancho'));
    ok(/máximo es 180 cm/.test(avLim), 'Rosa: el límite se explica junto al campo (visible, no solo un aviso que desaparece)');
    ok(await p.inputValue('#p-ancho') !== '250', 'limita el ancho'); console.log('ROSA', await resumen(p)); await ctx.close(); }
  // 8 Diego
  { const { ctx, p } = await nuevo(b); await cat(p, 'zapatero'); await setv(p, 'ancho', 90);
    const tA = await total(p);
    await p.click('[data-accion=menu-proyecto]'); await p.click('[data-accion=compartir]'); await p.waitForTimeout(300);
    const url = await p.evaluate(() => navigator.clipboard.readText());
    ok(/#t=estanteria/.test(url), 'enlace en formato v12');
    const o = await nuevo(b, 'Pixel 7', url); await o.p.waitForTimeout(300);
    console.log('DIEGO', url.split('#')[1].slice(0, 60), '| cuñado ve:', await txt(o.p, '.c-cabecera__titulo'), '|', await total(o.p), 'vs', tA);
    ok(await total(o.p) === tA, 'mismo total'); console.log(' err', p.errs, o.p.errs); ok(!p.errs.length && !o.p.errs.length, 'errores'); await ctx.close(); await o.ctx.close(); }
  console.log(fallos ? `FALLOS: ${fallos}` : 'PERSONAS OK');
  await b.close(); process.exit(fallos ? 1 : 0);
})();
