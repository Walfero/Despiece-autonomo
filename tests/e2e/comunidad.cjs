// Prueba de la comunidad con Supabase simulado (el contenedor no llega a supabase.co)
const { chromium, devices } = require('playwright');
const S = 'https://jfsjqrvsueoemqvagche.supabase.co';
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] }); const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const db = [{ id: '11111111-1111-4111-8111-111111111111', autor: 'u2', autor_nombre: 'Pepe <b>x</b>', titulo: 'Banco de Pepe', descripcion: 'Lo hice\nen un día', plantilla: 'banco', enlace: 't=banco&largo=1400&fondo=700&alto=900&vuelo=40&ruedas=1&alturaRueda=125&balda=1&centrales=1', coste: 210.5, me_gusta: 3, copias: 1, creado: '2026-12-15T10:00:00Z' },
    { id: '22222222-2222-4222-8222-222222222222', autor: 'u3', autor_nombre: 'Malo', titulo: 'Roto', descripcion: '', plantilla: 'banco', enlace: 'javascript:alert(1)', coste: null, me_gusta: 0, copias: 0, creado: '2026-12-15T10:00:00Z' }];
  const log = [];
  await c.route(S + '/**', async r => {
    const u = r.request().url(), m = r.request().method(); log.push(m + ' ' + u.replace(S, ''));
    if (u.includes('/auth/v1/otp')) return r.fulfill({ status: 200, body: '{}' });
    if (u.includes('/rest/v1/rpc/contar_copia')) return r.fulfill({ status: 204 });
    if (u.includes('/rest/v1/rpc/alternar_me_gusta')) return r.fulfill({ status: 200, body: '4' });
    if (u.includes('/rest/v1/me_gusta')) return r.fulfill({ status: 200, body: '[]' });
    if (u.includes('/rest/v1/proyectos') && m === 'POST') { const x = { ...JSON.parse(r.request().postData()), id: '33333333-3333-4333-8333-333333333333', autor: 'yo', me_gusta: 0, copias: 0, creado: new Date().toISOString() }; db.unshift(x); return r.fulfill({ status: 201, body: JSON.stringify([x]) }); }
    if (u.includes('id=eq.')) { const id = u.match(/id=eq\.([0-9a-f-]+)/)[1]; return r.fulfill({ status: 200, body: JSON.stringify(db.filter(x => x.id === id)) }); }
    return r.fulfill({ status: 200, body: JSON.stringify(db) });
  });
  const ok = (c, t) => { if (!c) { console.log('FALLO', t); process.exitCode = 1; } else console.log('ok', t); };
  await p.goto('http://localhost:8123/#/comunidad'); await p.waitForSelector('.c-rejilla--comunidad');
  ok(await p.locator('.c-rejilla--comunidad li').count() === 1, 'lista filtra el enlace malo');
  ok((await p.content()).includes('Pepe &lt;b&gt;x&lt;/b&gt;'), 'nombre escapado');
  await p.screenshot({ path: '/tmp/esq/com-lista.png' });
  await p.click('text=Banco de Pepe'); await p.waitForSelector('.p-publicado');
  await p.screenshot({ path: '/tmp/esq/com-detalle.png' });
  await p.click('text=Hacer este proyecto'); await p.waitForURL(/#\/p\/ses\/elegir/); await p.waitForSelector('h1');
  ok(/largo=1400/.test(p.url()), 'copia abre el proyecto con sus medidas'); ok(log.some(x => x.includes('contar_copia')), 'cuenta la copia');
  // publicar sin sesión → correo
  await p.click('[data-accion="menu-proyecto"]'); await p.click('text=Publicar en la comunidad');
  await p.fill('#com-email', 'a@b.es'); await p.click('text=Enviarme el enlace'); await p.waitForSelector('text=Te hemos mandado un correo');
  ok(log.some(x => x.includes('/auth/v1/otp')), 'pide enlace');
  // vuelta del correo
  const jwt = 'x.' + Buffer.from(JSON.stringify({ sub: 'yo', email: 'a@b.es' })).toString('base64url') + '.y';
  await p.goto("about:blank"); await p.goto(`http://localhost:8123/#access_token=${jwt}&refresh_token=r&expires_in=3600&token_type=bearer&type=magiclink`);
  await p.waitForSelector('text=Has entrado como a@b.es'); ok(!p.url().includes('access_token'), 'token fuera de la URL');
  await p.goto('http://localhost:8123/#/p/ses/elegir'); await p.waitForSelector('h1');
  await p.click('[data-accion="menu-proyecto"]'); await p.click('text=Publicar en la comunidad');
  await p.fill('#com-autor', 'Yo'); await p.click('button:has-text("Publicar")'); await p.waitForURL(/comunidad\/3333/); await p.waitForSelector('.p-publicado');
  ok(await p.locator('text=Quitar de la comunidad').count() === 1, 'publicado y es mío');
  await p.click('[data-accion="com-gusta"]'); await p.waitForTimeout(300); ok(log.some(x => x.includes('alternar_me_gusta')), 'me gusta');
  console.log('errores', errs); await b.close();
})();
