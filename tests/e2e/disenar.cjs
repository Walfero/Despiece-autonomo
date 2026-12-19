require('./_red.cjs');
const { chromium, devices } = require('playwright');
const B = 'http://localhost:8123/', S = '/home/user/gan/shots/dis-';
const txt = async (p, s) => ((await p.textContent(s)) || '').replace(/\s+/g, ' ').trim();
(async () => {
  const b = await chromium.launch(); let fallos = 0; const ok = (c, m) => { console.log(c ? ' ok ' : ' FALLA', m); if (!c) fallos++; };
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = [];
  p.on('pageerror', e => errs.push('PAGE ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(B + '#/');
  await p.click('.c-bienvenida a[href="#/disenar"]');
  await p.waitForSelector('[data-accion=dis-ejemplo]');
  await p.goto(B + '#/catalogo'); await p.waitForSelector('.c-disena');
  await p.click('.c-disena'); await p.waitForSelector('.c-inicio');
  ok(await p.locator('[data-accion=dis-empezar]').count() === 4, 'cuatro diseños de partida');
  ok(await p.locator('[data-accion=dis-ejemplo]').count() >= 5, 'ejemplos editables del taller'); await p.screenshot({ path: S + 'inicios.png' });
  await p.click('[data-accion=dis-empezar][data-id=caja]'); await p.waitForSelector('.c-dis-panel');
  await p.waitForFunction(() => document.querySelector('plano-editable canvas') || document.querySelector('[data-accion=dis-plano]')?.textContent === 'Ver 3D');
  ok((await txt(p, '[data-accion=dis-sel][data-i="0"]')).includes('Lateral · 1') &&
    (await txt(p, '[data-accion=dis-sel][data-i="1"]')).includes('Lateral · 2'), 'distingue laterales sin renombrarlos');
  if (await p.locator('plano-editable canvas').count()) {
    const canvas = p.locator('plano-editable canvas');
    const xMarca = () => p.locator('.dis-marca').evaluate(el => el.getBoundingClientRect().x);
    const inicial = await xMarca();
    await p.click('[aria-label="Acercar la vista"]');
    ok(Math.abs(await xMarca() - inicial) > 1, 'acercar cambia la proyección');
    await p.click('[aria-label="Alejar la vista"]');
    ok(Math.abs(await xMarca() - inicial) < 1, 'alejar revierte el zoom');
    await p.click('[data-accion=dis-girar][data-dir="1"]');
    await p.press('[data-accion=dis-centrar]', 'Enter');
    ok(Math.abs(await xMarca() - inicial) < 1 && await p.isDisabled('[data-accion=dis-deshacer]'), 'centrar restaura la cámara sin editar el mueble');
    await canvas.click();
    ok(await p.inputValue('#dis-nombre') === 'Balda', 'tocar el centro de la caja elige la balda');
    const r = await canvas.boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    const antes = await p.inputValue('#dis-x');
    await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 45, y, {steps: 4}); await p.mouse.up();
    ok(await p.inputValue('#dis-x') !== antes, 'mover la balda en perspectiva');
    await p.click('[data-accion=dis-deshacer]');
    ok(await p.inputValue('#dis-x') === antes, 'deshacer el movimiento 3D');
  }
  ok(/6 piezas/.test(await txt(p, '.c-pie-accion__total')) && /€/.test(await txt(p, '.c-pie-accion__total')), 'editor con 6 piezas y precio');
  await p.click('[data-accion=dis-borrar]');
  await p.click('#toast [data-toast]');
  ok(await p.isDisabled('[data-accion=dis-deshacer]') && await p.locator('[data-accion=dis-sel]').count() === 6,
    'el aviso deshace el borrado sin añadir otro cambio al historial');
  const nombreAnterior = await p.inputValue('#dis-nombre');
  await p.fill('#dis-nombre', 'Estante personalizado');
  await p.press('#dis-nombre', 'Tab');
  await p.click('[data-accion=dis-deshacer]');
  ok(await p.inputValue('#dis-nombre') === nombreAnterior, 'deshacer actualiza el campo de nombre');
  await p.fill('#dis-nombre', 'ContrachapadoExtralargoSinSeparadores1234');
  await p.press('#dis-nombre', 'Tab');
  await p.click('[data-accion=dis-duplicar]');
  await p.waitForTimeout(150);
  ok(await p.locator('.c-dis-piezas').evaluate(el => {
    const boton = el.querySelector('[aria-pressed=true]');
    const fila = el.getBoundingClientRect(), r = boton.getBoundingClientRect();
    return boton.textContent.includes('· 2') && boton.scrollWidth <= boton.clientWidth &&
      r.left >= fila.left - 1 && r.right <= fila.right + 1;
  }), 'el nombre largo y el número de copia caben en la fila');
  await p.click('[data-accion=dis-deshacer]');
  await p.click('[data-accion=dis-deshacer]');
  await p.click('[data-accion=dis-fino]');
  const fondoInicial = Number(await p.inputValue('#dis-dy'));
  await p.click('[data-accion=dis-paso][data-k=dy][data-dir="1"]');
  ok(Number(await p.inputValue('#dis-dy')) === Number((fondoInicial + 0.1).toFixed(1)), 'ajuste de 1 mm');
  await p.click('[data-accion=dis-deshacer]');
  ok(Number(await p.inputValue('#dis-dy')) === fondoInicial, 'deshace el milímetro');
  await p.click('[data-accion=dis-rehacer]');
  ok(Number(await p.inputValue('#dis-dy')) === Number((fondoInicial + 0.1).toFixed(1)), 'rehace el milímetro');
  await p.fill('#dis-dy', ''); await p.press('#dis-dy', 'Tab');
  ok(Number(await p.inputValue('#dis-dy')) === Number((fondoInicial + 0.1).toFixed(1)), 'vaciar conserva la medida');
  await p.keyboard.press('Control+z');
  ok(Number(await p.inputValue('#dis-dy')) === fondoInicial, 'atajo deshacer');
  await p.click('[data-accion=dis-fino]');
  const t0 = await txt(p, '.c-pie-accion__total b');
  await p.click('.c-dis-anadir summary'); await p.click('[data-accion=dis-anadir][data-id=balda]'); await p.waitForTimeout(150);
  ok(/7 piezas/.test(await txt(p, '.c-pie-accion__total')), 'añadir balda');
  ok(await p.isDisabled('[data-accion=dis-rehacer]'), 'una edición nueva descarta rehacer');
  ok(await p.locator('.c-dis-piezas').evaluate(el => {
    const fila = el.getBoundingClientRect(), activa = el.querySelector('[aria-pressed=true]').getBoundingClientRect();
    return activa.left >= fila.left - 1 && activa.right <= fila.right + 1;
  }), 'la pieza añadida queda visible en la tira');
  await p.click('[data-accion=dis-forma][data-id=redondeada]'); await p.waitForTimeout(100);
  ok(await p.$('#dis-r') !== null, 'forma redondeada pide radio');
  await p.fill('#dis-dx', '4'); await p.press('#dis-dx', 'Tab');
  ok(await p.inputValue('#dis-r') === '1.9' && await p.getAttribute('#dis-r', 'max') === '1.9', 'estrechar actualiza radio y límite sin perder el foco');
  await p.click('[data-accion=dis-deshacer]');
  await p.click('#dis-bisel'); await p.waitForTimeout(100);
  ok(await p.isChecked('#dis-bisel'), 'bisel activado');
  await p.fill('#dis-dx', '120'); await p.dispatchEvent('#dis-dx', 'change'); await p.waitForTimeout(200);
  ok(/120×/.test(await txt(p, '.c-pie-accion__total')), 'medida cambia el ancho total: ' + await txt(p, '.c-pie-accion__total'));
  ok(/120 × 40/.test(await p.getAttribute('plano-editable [role=img]', 'aria-label')), 'el dibujo se rehace');
  { await p.locator('#dis-dy').scrollIntoViewIfNeeded(); const a = Number(await p.inputValue('#dis-dy'));
    const bb = await p.locator('[data-accion=dis-paso][data-k=dy][data-dir="1"]').boundingBox();
    await p.mouse.move(bb.x + 20, bb.y + 20); await p.mouse.down(); await p.waitForTimeout(1200); await p.mouse.up(); await p.waitForTimeout(300);
    const d = Number(await p.inputValue('#dis-dy')) - a; ok(d >= 6, 'mantener pulsado + sigue sumando: +' + d + ' cm'); }
  await p.click('[data-accion=dis-sel][data-i="0"]'); await p.click('[data-accion=dis-orient][data-id=z]'); await p.waitForTimeout(100);
  ok(await p.getAttribute('[data-accion=dis-orient][data-id=z]', 'aria-pressed') === 'true', 'tumbar el lateral');
  await p.click('[data-accion=dis-borrar]'); await p.waitForTimeout(100);
  ok(/6 piezas/.test(await txt(p, '.c-pie-accion__total')), 'borrar');
  await p.click('#toast [data-toast]'); await p.waitForTimeout(100);
  ok(/7 piezas/.test(await txt(p, '.c-pie-accion__total')), 'deshacer borrar');
  // Gestos en el 3D: girar arrastrando, tocar una pieza para elegirla, arrastrarla para moverla
  // Los puntos de este bloque se calculan sobre las caras del plano SVG.
  if (await p.locator('plano-editable canvas').count()) await p.click('[data-accion=dis-plano]');
  { await p.evaluate(() => window.scrollTo(0, 0)); const lz = p.locator('.c-dis-3d__lienzo'); const b0 = await lz.boundingBox();
    const et0 = await p.getAttribute('.c-dis-3d svg', 'aria-label');
    await p.mouse.move(b0.x + 10, b0.y + 10); await p.mouse.down(); await p.mouse.move(b0.x + 120, b0.y + 12, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(100);
    ok(await p.getAttribute('.c-dis-3d svg', 'aria-label') !== et0, 'arrastrar gira la vista');
    await p.click('[data-accion=dis-girar][data-dir="-1"]'); await p.click('[data-accion=dis-girar][data-dir="1"]');
    const punto = i => p.evaluate(i => { for (const g of document.querySelectorAll(`.c-dis-3d__lienzo [data-pieza="${i}"]`)) { const r = g.getBoundingClientRect();
      for (let a = 0.1; a < 1; a += 0.1) for (let b = 0.1; b < 1; b += 0.1) { const x = r.x + r.width * a, y = r.y + r.height * b; if (document.elementFromPoint(x, y)?.closest('[data-pieza]')?.dataset.pieza === String(i)) return { x, y }; } } return null; }, i);
    const pt = await punto(2); await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(150);
    ok(await p.getAttribute('[data-accion=dis-sel][data-i="2"]', 'aria-pressed') === 'true', 'tocar una pieza en el 3D la elige');
    const x0 = await p.inputValue('#dis-x'), y0 = await p.inputValue('#dis-y');
    const { x: cx, y: cy } = await punto(2);
    await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + 40, cy + 20, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(200);
    ok(await p.inputValue('#dis-x') !== x0 || await p.inputValue('#dis-y') !== y0, 'arrastrar la pieza elegida la mueve: ' + x0 + ',' + y0 + ' → ' + await p.inputValue('#dis-x') + ',' + await p.inputValue('#dis-y'));
    { const x1 = await p.inputValue('#dis-x'); await p.click('[data-accion=dis-deshacer]'); await p.waitForTimeout(150);
      ok(await p.inputValue('#dis-x') !== x1 || await p.inputValue('#dis-y') !== '0', 'deshacer devuelve la pieza'); }
    { await p.click('[data-accion=dis-sel][data-i="2"]'); const a = await p.inputValue('#dis-dx'), b2 = await p.inputValue('#dis-dy'); await p.click('[data-accion=dis-rotar]'); await p.waitForTimeout(100);
      ok(await p.inputValue('#dis-dx') === b2 && await p.inputValue('#dis-dy') === a, 'girar 90° cambia ancho por fondo'); }
    await p.click('[data-accion=dis-iman]'); ok(await p.getAttribute('[data-accion=dis-iman]', 'aria-pressed') === 'false', 'se puede quitar el encaje');
    await p.click('[data-accion=dis-iman]');
    await p.screenshot({ path: S + 'gestos.png' }); }
  await p.screenshot({ path: S + 'editor.png', fullPage: true });
  await p.click('[data-accion=dis-seguir]'); await p.waitForTimeout(300);
  ok(/\/piezas/.test(p.url()) && /redonde/i.test(await txt(p, '#app')), 'despiece con la nota de forma');
  // El enlace compartido lleva el diseño
  const url = p.url(); const p2 = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  await p2.goto(url.replace('/piezas', '/elegir')); await p2.waitForTimeout(500);
  ok(/7 piezas|7<\/dd>/.test(await p2.content()) || /piezas/.test(await txt(p2, '.c-resumen')), 'otra persona abre el enlace');
  ok(await p2.$('a[href="#/disenar"]') !== null, 'Elegir ofrece Editar piezas y formas');
  await p2.click('a[href="#/disenar"]'); await p2.waitForSelector('.c-dis-panel'); ok(true, 'y puede editarlo');
  // Un enlace abierto en la misma pestaña no debe heredar la selección ni el historial.
  await p.goto(B + '#/disenar?nuevo=1');
  await p.click('[data-accion=dis-empezar][data-id=caja]');
  await p.waitForSelector('a[href="#/catalogo"]');
  await p.waitForURL('**/#/disenar');
  await p.click('[data-accion=dis-duplicar]');
  await p.click('[data-accion=dis-duplicar]');
  await p.goto(B + '#/catalogo');
  await p.waitForSelector('.c-disena');
  await p.goto(B + '#/disenar');
  await p.waitForSelector('.c-dis-panel');
  ok(await p.isEnabled('[data-accion=dis-deshacer]') && await p.locator('[data-accion=dis-sel]').count() === 8,
    'volver al mismo diseño conserva el historial');
  await p.goto(url.replace('/piezas', '/elegir'));
  await p.click('a[href="#/disenar"]');
  await p.waitForSelector('.c-dis-panel');
  ok(await p.isDisabled('[data-accion=dis-deshacer]') && await p.locator('[data-accion=dis-sel]').count() === 7 &&
    await p.getAttribute('[data-accion=dis-sel][data-i="0"]', 'aria-pressed') === 'true',
    'otro enlace empieza con la primera pieza y sin historial anterior');
  // Personalizar una plantilla del catálogo
  await p.goto(B + '#/catalogo'); await p.click('[data-accion=elegir-idea][data-id=banco-ruedas]'); await p.waitForTimeout(200);
  await p.click('a[href="#/disenar?nuevo=1"]'); await p.waitForSelector('[data-accion=dis-convertir]');
  await p.click('[data-accion=dis-convertir]'); await p.waitForSelector('.c-dis-panel');
  ok(/mío/.test(await txt(p, 'h1')) && !/rueda/i.test(await txt(p, '.c-dis-piezas')), 'personalizar el banco: ' + await txt(p, '.c-pie-accion__total'));
  await p.screenshot({ path: S + 'banco.png' });
  ok(!errs.length, 'sin errores: ' + errs.join(' | '));
  await b.close(); console.log(fallos ? `${fallos} FALLOS` : 'TODO OK'); process.exit(fallos ? 1 : 0);
})();
