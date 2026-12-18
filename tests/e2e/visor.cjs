require('./_red.cjs');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const b = await chromium.launch();
  try {
    for (const [width, ligero] of [[390, false], [320, true], [1366, false]]) {
      const p = await b.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      const errores = [];
      p.on('pageerror', e => errores.push(e.message));
      if (ligero) await p.route('**/vendor/three-*.js*', r => r.abort());
      await p.goto('http://localhost:8123/#/catalogo');
      await p.click('[data-accion="elegir-idea"][data-id="banco-ruedas"]');
      await p.click('[data-accion="abrir-visor"]');
      await p.waitForFunction(() => /Arrastra|ligera/.test(document.querySelector('.v3-ayuda')?.textContent));
      const gpu = await p.locator('.v3 canvas').isVisible();
      if (ligero) assert.equal(gpu, false);
      if (gpu) {
        await p.locator('.v3 input').fill('75');
        await p.click('[data-v3="inicio"]');
        assert.equal(await p.locator('.v3 input').inputValue(), '0');
      }
      for (const k of ['der', 'mas', 'medidas', 'izq']) await p.click('[data-v3="' + k + '"]');
      assert.equal(await p.locator('.v3 .cota').count(), 3);
      await p.click('[data-v3="montaje"]');
      await p.click('[data-v3="despues"]');
      assert.match(await p.locator('.v3-pasos strong').textContent(), /Paso 2 de/);
      assert.ok(await p.locator('#hoja').evaluate(el => el.scrollWidth <= el.clientWidth));
      await p.click('.c-hoja__cerrar');
      await p.waitForSelector('#hoja', { state:'hidden' });
      await p.close();
      assert.deepEqual(errores, []);
      console.log(width, gpu ? 'WebGL' : 'SVG', 'OK');
    }
  } finally { await b.close(); }
})();
