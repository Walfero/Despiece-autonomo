require('./_red.cjs');
// Regresión: escribir un valor fuera de rango y tocar un chip no debe perder el primer toque.
const { chromium, devices } = require('playwright');
const B = 'http://localhost:8123/';
(async () => {
  const b = await chromium.launch(); let fallos = 0; const ok = (c, m) => { console.log(c ? ' ok ' : ' FALLA', m); if (!c) fallos++; };
  for (const [nombre, dev] of [['iPhone 13', devices['iPhone 13']], ['escritorio', { viewport: { width: 1280, height: 800 } }]]) {
    const ctx = await b.newContext(dev); const p = await ctx.newPage(); p.setDefaultTimeout(8000);
    await p.goto(B + '#/catalogo'); await p.click('[data-accion=elegir-idea][data-id=zapatero]'); await p.waitForTimeout(300);
    for (const [valor, chip] of [['500', 'pino18'], ['5', 'mdf16'], ['200', 'ply18']]) {
      await p.fill('#p-ancho', valor);                         // solo eventos input: el cambio llega al salir del campo
      await p.click(`[data-accion=material][data-id=${chip}]`); // un único toque
      await p.waitForTimeout(250);
      ok(await p.getAttribute(`[data-accion=material][data-id=${chip}]`, 'aria-pressed') === 'true', `${nombre}: "${valor}" fuera de rango y un toque en ${chip} cambia el material`);
      const v = Number(await p.inputValue('#p-ancho')); ok(v <= 120 && v >= 30, `${nombre}: el valor se ajustó a los límites (${v})`);
    }
    await ctx.close();
  }
  console.log(fallos ? 'FALLOS ' + fallos : 'PRIMER TOQUE OK'); await b.close(); process.exit(fallos ? 1 : 0);
})();
