require('./_red.cjs');
// Ronda 5: accesibilidad (avisos, foco, nombres accesibles) y robustez (hoja, pie bajo, versión).
const { chromium, devices } = require('playwright');
const B = 'http://localhost:8123/';
const Q = '?t=cajonera&c=cajonera';
(async () => {
  const b = await chromium.launch(); let fallos = 0;
  const ok = (c, m) => { console.log(c ? ' ok ' : ' FALLA', m); if (!c) fallos++; };
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text()));
  const foco = () => p.evaluate(() => { const a = document.activeElement; return a ? (a.dataset.foco || a.id || a.tagName) : ''; });

  // ---- Pie como región y sin "Preparando" con JS ya cargado
  await p.goto(B + '#/p/ses/elegir' + Q); await p.waitForTimeout(600);
  ok(await p.evaluate(() => { const e = document.getElementById('pie'); return e.tagName === 'DIV' && e.getAttribute('role') === 'region' && e.getAttribute('aria-label') === 'Acciones'; }), 'pie: div role=region "Acciones"');
  ok(await p.evaluate(() => document.getElementById('toast').hidden === false), 'toast: nunca lleva hidden');

  // ---- Dibujo 3D: medidas y piezas en la etiqueta
  const et = await p.getAttribute('.vista3d', 'aria-label');
  ok(/cm/.test(et) && /\d+ piezas/.test(et), '3D: etiqueta con medidas y piezas: ' + et);

  // ---- Stepper: anuncio de valor y total, y aviso de límites enlazado al campo
  await p.click('[data-k=ancho] [data-dir="1"]'); await p.waitForTimeout(1200);
  const anuncio = await p.textContent('#anuncio');
  ok(/Total .*€/.test(anuncio), 'stepper: anuncia valor y total: ' + anuncio);
  await p.fill('#p-ancho', '5000'); await p.dispatchEvent('#p-ancho', 'change'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => { const i = document.getElementById('p-ancho'); const a = document.getElementById('p-ancho-av'); return !!a && i.getAttribute('aria-describedby').includes('p-ancho-av'); }), 'aviso de límite enlazado con aria-describedby');

  // ---- Retales: quitar mueve el foco
  await p.goto(B + '#/p/ses/piezas' + Q); await p.waitForTimeout(500);
  await p.click('[data-accion=anadir-retal]'); await p.click('[data-accion=anadir-retal]'); await p.waitForTimeout(200);
  ok(await p.getAttribute('[data-accion=quitar-retal] >> nth=0', 'aria-label') === 'Quitar retal 1', 'Quitar retal con nombre');
  await p.click('[data-accion=quitar-retal] >> nth=0'); await p.waitForTimeout(200);
  ok((await foco()) === 'quitar-retal-0', 'quitar retal: el foco pasa a la fila siguiente (' + await foco() + ')');
  await p.click('[data-accion=quitar-retal]'); await p.waitForTimeout(200);
  ok((await foco()) === 'anadir-retal', 'quitar el último retal: foco en "Añadir" (' + await foco() + ')');

  // ---- Resaltar pieza: anuncio y Ver todo devuelve el foco
  await p.click('[data-accion=resaltar] >> nth=0');
  // Los anuncios van en cola: puede tocarle después de otro que aún se está leyendo
  ok(await p.waitForFunction(() => /resaltada en el dibujo/.test(document.querySelector('#anuncio').textContent), null, { timeout: 8000 }).then(() => true, () => false), 'resaltar anuncia la pieza');
  await p.click('[data-accion=quitar-resalte]'); await p.waitForTimeout(300);
  ok(/^pieza-/.test(await foco()), 'Ver todo: el foco vuelve a la pieza (' + await foco() + ')');

  // ---- Menú: Guardar no roba el foco; Mis proyectos cierra la hoja
  await p.click('[data-accion=menu-proyecto]'); await p.waitForTimeout(300);
  await p.click('[data-accion=guardar]'); await p.waitForTimeout(700);
  ok(/\/p\/g/.test(await p.evaluate(() => location.hash)), 'guardado: la ruta cambia al id');
  ok((await foco()) === 'menu-proyecto', 'guardar: el foco sigue en el botón del menú (' + await foco() + ')');
  await p.click('[data-accion=menu-proyecto]'); await p.waitForTimeout(300);
  await p.click('[data-accion=ver-proyectos]'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => location.hash === '#/proyectos' && !document.getElementById('hoja').open), 'Mis proyectos: hoja cerrada y ruta correcta');
  const hist = await p.evaluate(() => history.length);
  // Una hoja abierta sobre otra no deja entradas de historial de más
  await p.goto(B + '#/p/ses/elegir' + Q); await p.waitForTimeout(500);
  const h0 = await p.evaluate(() => history.length);
  await p.click('[data-accion=menu-proyecto]'); await p.waitForTimeout(300);
  await p.click('[data-accion=abrir-tema-menu]'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => history.length) === h0 + 1, 'menú → apariencia: una sola entrada de historial');
  await p.goBack(); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !document.getElementById('hoja').open && location.hash.startsWith('#/p/ses/elegir')), 'Atrás cierra la hoja y se queda en la pantalla');

  // ---- Borrar proyecto: el foco va a Deshacer; el aviso dura y Esc lo cierra
  await p.goto(B + '#/proyectos'); await p.waitForTimeout(500);
  const n0 = await p.$$eval('.c-tarjeta--fila', e => e.length);
  ok(n0 >= 1, 'hay proyectos guardados (' + n0 + ')');
  ok(/^Borrar /.test(await p.getAttribute('[data-accion=borrar] >> nth=0', 'aria-label')), 'Borrar con el nombre del proyecto');
  await p.click('[data-accion=borrar] >> nth=0'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => document.activeElement.dataset.toast === '1'), 'borrar: el foco va a Deshacer');
  await p.waitForTimeout(7000);
  ok(await p.evaluate(() => document.getElementById('toast').classList.contains('c-toast--ver')), 'el aviso con Deshacer sigue a los 7 s');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => !document.getElementById('toast').classList.contains('c-toast--ver') && document.getElementById('toast').textContent === ''), 'Esc cierra el aviso y lo vacía');

  // ---- Taller: nombre accesible, letra con aria-disabled, "Hecho, siguiente" conserva el foco
  await p.goto(B + '#/taller/ses/0' + Q); await p.waitForTimeout(700);
  const nombre = await p.evaluate(() => document.getElementById('paso-hecho').labels[0].textContent.replace(/\s+/g, ' ').trim());
  ok(nombre === 'Marcar como hecho, paso 1', 'casilla del taller: nombre contiene el texto visible (' + nombre + ')');
  ok(await p.evaluate(() => document.getElementById('paso-hecho').getAttribute('aria-label') === null), 'sin aria-label que sustituya al texto');
  for (let i = 0; i < 3; i++) { await p.click('[data-accion=letra-menos]', { force: true }); await p.waitForTimeout(100); }
  ok((await foco()) === 'letra-menos' && await p.getAttribute('[data-accion=letra-menos]', 'aria-disabled') === 'true' && await p.getAttribute('[data-accion=letra-menos]', 'disabled') === null, 'A−: aria-disabled y el foco se queda');
  await p.click('[data-foco=paso-siguiente]'); await p.waitForTimeout(700);
  ok((await foco()) === 'paso-siguiente', '"Hecho, siguiente" mantiene el foco (' + await foco() + ')');
  ok(/Paso 2 de \d+/.test(await p.textContent('#anuncio')), 'anuncia "Paso 2 de N": ' + await p.textContent('#anuncio'));
  ok(await p.evaluate(() => { const a = document.querySelector('[data-foco=paso-anterior]'); return a.getAttribute('aria-disabled') !== 'true'; }), 'Anterior activo en el paso 2');
  await p.click('[data-foco=paso-anterior]'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => document.querySelector('[data-foco=paso-anterior]').getAttribute('aria-disabled') === 'true' && !document.querySelector('[data-foco=paso-anterior]').disabled), 'Anterior en el paso 1: aria-disabled (sigue enfocable)');
  ok((await foco()) === 'paso-anterior', 'el foco no se pierde al desactivarse Anterior (' + await foco() + ')');
  ok(await p.evaluate(() => document.querySelector('#wake-estado').getAttribute('role') === 'status'), '#wake-estado role=status');

  // ---- Compra: enlaces externos y error de precio
  await p.goto(B + '#/p/ses/compra' + Q); await p.waitForTimeout(600);
  ok(await p.evaluate(() => [...document.querySelectorAll('a[target=_blank]')].every(a => /abre en pestaña nueva/.test(a.textContent))), 'enlaces externos avisan de la pestaña nueva');
  await p.click('.c-precio >> nth=0'); await p.fill('.c-precio-input', ''); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !!document.getElementById('precio-error') && document.querySelector('.c-precio-input').getAttribute('aria-invalid') === 'true'), 'precio inválido: error en línea');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !document.querySelector('.c-precio-input')), 'Esc cancela la edición');
  ok(await p.evaluate(() => document.querySelector('.c-check').getAttribute('aria-label').includes(document.querySelector('.c-linea__desc b').textContent.trim())), 'casilla "Ya lo tengo" incluye el texto visible');

  // ---- Pantalla baja: el pie deja de ser fijo
  const baja = await b.newContext({ viewport: { width: 740, height: 400 } }); const q = await baja.newPage();
  await q.goto(B + '#/p/ses/elegir' + Q); await q.waitForTimeout(700);
  ok(await q.evaluate(() => getComputedStyle(document.getElementById('pie')).position === 'static' && document.documentElement.style.getPropertyValue('--pie') === '0px'), 'alto ≤ 520: pie estático y sin reserva');
  await baja.close();

  // ---- 320 px: el nombre de la medida va encima del selector
  const estr = await b.newContext({ viewport: { width: 320, height: 640 } }); const r = await estr.newPage();
  await r.goto(B + '#/p/ses/elegir' + Q); await r.waitForTimeout(700);
  ok(await r.evaluate(() => { const c = document.querySelector('.c-campo[data-k=ancho]'); const l = c.querySelector('label').getBoundingClientRect(), s = c.querySelector('.c-stepper').getBoundingClientRect(); return s.top >= l.bottom - 1 && document.documentElement.scrollWidth <= 320; }), '≤420 px: etiqueta encima del selector, sin desborde');
  await estr.close();

  // ---- Título correcto de un proyecto que no existe (sin destello de otro título)
  const n = await b.newContext({ ...devices['iPhone 13'] }); const w = await n.newPage();
  await w.goto(B + '#/p/gnoexiste/elegir'); await w.waitForTimeout(100);
  ok(await w.evaluate(() => !document.documentElement.getAttribute('data-ruta')), 'proyecto inexistente: sin data-ruta');
  await n.close();

  ok(!errs.length, 'sin errores de consola ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); console.log(fallos ? 'FALLOS ' + fallos : 'RONDA5 OK'); process.exit(fallos ? 1 : 0);
})();
