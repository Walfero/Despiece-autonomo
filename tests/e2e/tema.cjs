require('./_red.cjs');
// Tema claro/oscuro/auto en todas las pantallas: cambio desde Apariencia, sin parpadeo al recargar, contraste de texto ≥ 4,5:1 (3:1 en texto grande).
const { chromium, devices } = require('playwright');
const B = 'http://localhost:8123/', S = '/home/user/gan/shots/s2-';
const auditoria = () => {
  const num = s => s.match(/[\d.]+/g).map(Number);
  const parse = c => { const n = num(c); return { r: n[0], g: n[1], b: n[2], a: n.length > 3 ? n[3] : 1 }; };
  const mezcla = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const lum = c => [c.r, c.g, c.b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const fondo = el => {
    const capas = [];
    for (let e = el; e; e = e.parentElement) { const bg = parse(getComputedStyle(e).backgroundColor); if (bg.a > 0) capas.push(bg); if (bg.a === 1) break; }
    let base = { r: 255, g: 255, b: 255, a: 1 }; if (!capas.length || capas[capas.length - 1].a < 1) base = parse(getComputedStyle(document.body).backgroundColor);
    return capas.reverse().reduce((b, f) => mezcla(f, b), base);
  };
  const malos = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    if (!n.nodeValue.trim()) continue; const el = n.parentElement; if (!el || el.closest('svg, script, style, [hidden], .sr-only, #informe, #etiquetas, [inert]')) continue;
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none') continue;
    if (el.closest('button:disabled, [disabled], [aria-disabled=true]')) continue;
    if (el.closest('dialog:not([open])')) continue;
    const f = parse(cs.color), b = fondo(el), t = mezcla({ ...f, a: f.a * Number(cs.opacity) }, b);
    const L1 = lum(t), L2 = lum(b), ra = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const px = parseFloat(cs.fontSize), grande = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700);
    if (ra < (grande ? 3 : 4.5)) malos.push(`${ra.toFixed(2)} ${el.tagName}.${(el.className || '').toString().slice(0, 28)} "${n.nodeValue.trim().slice(0, 28)}"`);
  }
  return malos;
};
(async () => {
  const b = await chromium.launch(); let fallos = 0; const ok = (c, m) => { console.log(c ? ' ok ' : ' FALLA', m); if (!c) fallos++; };
  for (const [tema, scheme] of [['claro', 'light'], ['oscuro', 'dark']]) {
    console.log('== tema', tema);
    const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, colorScheme: scheme });
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text()));
    await p.goto(B); await p.waitForTimeout(400);
    // 'auto' sigue al sistema
    ok(await p.evaluate(() => document.documentElement.dataset.tema) === tema, `auto con el sistema en ${scheme} → ${tema}`);
    // elegir el tema a mano desde Apariencia (en claro se prueba "claro" explícito; en oscuro "oscuro")
    await p.click('[data-accion=abrir-tema]'); await p.waitForTimeout(250); await p.screenshot({ path: S + `${tema}-apariencia.png` });
    await p.click(`[data-accion=tema][data-id=${tema}]`); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.documentElement.dataset.tema) === tema && await p.getAttribute(`[data-accion=tema][data-id=${tema}]`, 'aria-pressed') === 'true', 'tema elegido a mano: ' + tema);
    await p.goBack(); await p.waitForTimeout(200);
    await p.reload(); ok(await p.evaluate(() => document.documentElement.dataset.tema) === tema, 'persiste al recargar');
    // se aplica antes del primer pintado: el atributo ya está cuando empieza el body
    const pre = await b.newContext({ ...devices['iPhone 13'], colorScheme: scheme === 'dark' ? 'light' : 'dark' }); // el sistema dice lo contrario
    await pre.addInitScript(t => { localStorage.setItem('despiece:v1', JSON.stringify({ ui: { tema: t } })); }, tema);
    const pp = await pre.newPage(); await pp.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { window.__t = document.documentElement.dataset.tema; }); });
    await pp.goto(B); ok(await pp.evaluate(() => window.__t) === tema, 'el tema manual manda sobre el del sistema y está puesto antes del pintado'); await pre.close();

    const pantallas = [];
    const ir = async (h, nombre, esperar = 300) => { await p.goto(B + h); await p.waitForTimeout(esperar); pantallas.push(nombre); await p.screenshot({ path: S + `${tema}-${nombre}.png` }); const m = await p.evaluate(auditoria); ok(!m.length, `contraste ${tema} · ${nombre} ${JSON.stringify(m.slice(0, 5))}`); };
    await ir('#/', 'inicio-nuevo');
    await p.goto(B + '#/catalogo'); await p.click('[data-accion=elegir-idea][data-id=cajonera]'); await p.waitForTimeout(250);
    await p.goto(B + '#/p/ses/compra'); await p.click('[data-accion=comprado]').catch(() => {}); 
    await ir('#/', 'inicio'); await ir('#/catalogo', 'catalogo', 700);
    await ir('#/p/ses/elegir', 'elegir'); await ir('#/p/ses/piezas', 'piezas'); await ir('#/p/ses/compra', 'compra'); await ir('#/p/ses/cortes', 'cortes'); await ir('#/p/ses/montar', 'montar');
    await p.goto(B + '#/p/ses/elegir'); await p.click('[data-accion=menu-proyecto]'); await p.waitForTimeout(300); await p.screenshot({ path: S + `${tema}-menu.png` });
    const mh = await p.evaluate(auditoria); ok(!mh.length, `contraste ${tema} · menú ${JSON.stringify(mh.slice(0, 5))}`); await p.click('[data-accion=guardar]'); await p.waitForTimeout(400);
    await ir('#/proyectos', 'proyectos');
    await ir('#/tienda/ses/compra', 'tienda-compra'); await p.locator('.c-modo-fila .c-check').nth(0).check(); await p.locator('.c-modo-fila .c-check').nth(1).check(); await p.screenshot({ path: S + `${tema}-tienda-compra-marcado.png` });
    await ir('#/tienda/ses/mostrador', 'tienda-mostrador');
    await ir('#/taller/ses/0', 'taller-paso'); await p.locator('#paso-hecho').check(); await p.screenshot({ path: S + `${tema}-taller-hecho.png` });
    await p.goto(B + '#/taller/ses/5'); await p.waitForTimeout(300); await p.screenshot({ path: S + `${tema}-taller-cajon.png` });
    await p.click('[data-accion=hoja-piezas]'); await p.waitForTimeout(300); await p.screenshot({ path: S + `${tema}-taller-piezas.png` }); const mp = await p.evaluate(auditoria); ok(!mp.length, `contraste ${tema} · hoja piezas ${JSON.stringify(mp.slice(0, 5))}`); await p.goBack();
    await ir('#/taller/ses/7', 'taller-fin');
    await ir('#/nada', 'inicio-aviso');
    // impresión: siempre claro
    await p.goto(B + '#/p/ses/montar'); await p.waitForTimeout(400); await p.evaluate(() => { window.print = () => {}; }); await p.click('[data-accion=pdf]'); await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(200);
    const fondoImp = await p.evaluate(() => getComputedStyle(document.body).backgroundColor); ok(fondoImp === 'rgb(255, 255, 255)', 'impresión en blanco aunque el tema sea ' + tema + ' (' + fondoImp + ')'); await p.emulateMedia({ media: 'screen' });
    ok(!errs.length, 'sin errores de consola ' + JSON.stringify(errs.slice(0, 3)));
    await ctx.close();
  }
  console.log(fallos ? 'FALLOS ' + fallos : 'TEMA OK'); await b.close(); process.exit(fallos ? 1 : 0);
})();
