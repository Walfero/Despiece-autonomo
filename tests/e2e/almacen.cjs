require('./_red.cjs');
// Almacenamiento bloqueado, lleno o roto: la app sigue funcionando en memoria y avisa una sola vez.
const { chromium, devices } = require('playwright');
const B = 'http://localhost:8123/';
(async () => {
  const b = await chromium.launch(); let fallos = 0; const ok = (c, m) => { console.log(c ? ' ok ' : ' FALLA', m); if (!c) fallos++; };
  const caso = async (nombre, script, comprobar) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'] }); await ctx.addInitScript(script);
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = []; let avisos = 0;
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text()));
    await p.exposeFunction('__aviso', t => { if (/guardar|guardado|datos/i.test(t)) avisos++; });
    await p.goto(B); const inicial = /guardar|guardado|datos/i.test((await p.textContent('#toast')) || ''); if (inicial) avisos++; await p.evaluate(() => { new MutationObserver(() => { const t = document.querySelector('#toast'); if (t && !t.hidden && t.textContent.trim()) window.__aviso(t.textContent.trim()); }).observe(document.querySelector('#toast'), { attributes: true, childList: true, subtree: true }); });
    await p.waitForTimeout(600); await p.goto(B + '#/catalogo'); await p.waitForTimeout(300);
    await p.click('[data-accion=elegir-idea][data-id=zapatero]'); await p.waitForTimeout(300);
    for (const v of ['100', '90', '80', '70']) { await p.fill('#p-ancho', v); await p.dispatchEvent('#p-ancho', 'change'); await p.waitForTimeout(150); }
    await p.goto(B + '#/p/ses/compra'); await p.waitForTimeout(300); await p.goto(B + '#/tienda/ses/compra'); await p.waitForTimeout(300);
    await p.locator('.c-modo-fila .c-check').nth(0).check(); await p.waitForTimeout(300);
    ok(/Qué comprar/.test(await p.textContent('h1')) && /1 de/.test(await p.textContent('#pie')), `${nombre}: la app sigue funcionando (marcar en tienda)`);
    ok(!errs.length, `${nombre}: sin errores de consola ${JSON.stringify(errs.slice(0, 2))}`);
    await comprobar(p, avisos); await ctx.close();
  };
  await caso('almacén lleno', () => { Storage.prototype.setItem = function () { throw new DOMException('lleno', 'QuotaExceededError'); }; }, async (p, avisos) => ok(avisos === 1, `almacén lleno: un solo aviso (${avisos})`));
  await caso('almacén bloqueado', () => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('bloqueado', 'SecurityError'); } }); },
    async (p, avisos) => ok(avisos === 1, `almacén bloqueado: un solo aviso (${avisos})`));
  await caso('almacén lleno con copia', () => { let n = 0; const orig = Storage.prototype.setItem; localStorage.setItem('despiece:v1:copia', 'x'.repeat(100)); Storage.prototype.setItem = function (k, v) { if (k === 'despiece:v1' && localStorage.getItem('despiece:v1:copia')) throw new DOMException('lleno', 'QuotaExceededError'); return orig.call(this, k, v); }; },
    async (p, avisos) => { ok(avisos === 0, `si basta con soltar la copia de seguridad, no hay aviso (${avisos})`); ok(!!(await p.evaluate(() => localStorage.getItem('despiece:v1'))), 'y se guarda'); });
  console.log(fallos ? 'FALLOS ' + fallos : 'ALMACEN OK'); await b.close(); process.exit(fallos ? 1 : 0);
})();
