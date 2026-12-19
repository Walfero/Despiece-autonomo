require('./_red.cjs');
// Prueba de la comunidad con Supabase simulado (el contenedor no llega a supabase.co)
const { chromium, devices } = require('playwright');
const S = 'https://jfsjqrvsueoemqvagche.supabase.co';
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ ...devices['iPhone 13'] }); const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const db = [{ id: '11111111-1111-4111-8111-111111111111', autor: 'u2', autor_nombre: 'Pepe <b>x</b>', titulo: 'Banco de Pepe', descripcion: 'Lo hice\nen un día', plantilla: 'banco', enlace: 't=banco&largo=1400&fondo=700&alto=900&vuelo=40&ruedas=1&alturaRueda=125&balda=1&centrales=1', coste: 210.5, me_gusta: 3, copias: 1,  hechos: 2, creado: '2026-12-15T10:00:00Z' },
    { id: '22222222-2222-4222-8222-222222222222', autor: 'u3', autor_nombre: 'Malo', titulo: 'Roto', descripcion: '', plantilla: 'banco', enlace: 'javascript:alert(1)', coste: null, me_gusta: 0, copias: 0, creado: '2026-12-15T10:00:00Z' },
    { id: '55555555-5555-4555-8555-555555555555', autor: null, ejemplo: true, autor_nombre: 'Ejemplo de Despiece', titulo: 'Zapatero de ejemplo', descripcion: '', plantilla: 'estanteria', enlace: 't=estanteria&c=zapatero', coste: 60, me_gusta: 0, copias: 0, creado: '2026-12-14T10:00:00Z' }];
  const log = []; const coms = []; const YO = '55555555-5555-4555-8555-555555555555'; const AUT = '66666666-6666-4666-8666-666666666666'; let seg = []; const denuncias = [], fotosBorradas = [];
  await c.route(S + '/**', async r => {
    const u = r.request().url(), m = r.request().method(); log.push(m + ' ' + u.replace(S, ''));
    if (u.includes('/auth/v1/otp')) return r.fulfill({ status: 200, body: '{}' });
    if (u.includes('/rest/v1/denuncias')) { denuncias.push({ ...JSON.parse(r.request().postData()), prefer: r.request().headers().prefer }); return r.fulfill({ status: 201, body: '' }); }
    if (u.includes('/rest/v1/rpc/borrar_mi_cuenta')) return r.fulfill({ status: 204 });
    if (u.includes('/storage/v1/object/list/fotos')) return r.fulfill({ status: 200, body: JSON.stringify([{ name: '99999999-9999-4999-8999-999999999999.jpg' }, { name: '../malo' }]) });
    if (u.endsWith('/storage/v1/object/fotos') && m === 'DELETE') { fotosBorradas.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 200, body: '[]' }); }
    if (u.includes('/rest/v1/rpc/contar_copia')) return r.fulfill({ status: 204 });
    if (u.includes('/rest/v1/rpc/alternar_me_gusta')) return r.fulfill({ status: 200, body: '4' });
    if (u.includes('/rest/v1/seguidores')) {
      if (m === 'POST') { seg.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 201, body: '[]' }); }
      if (m === 'DELETE') { seg = []; return r.fulfill({ status: 204 }); }
      const q = decodeURIComponent(u); return r.fulfill({ status: 200, body: JSON.stringify(seg.filter(x => (!/seguidor=eq\.([0-9a-f-]+)/.test(q) || x.seguidor === q.match(/seguidor=eq\.([0-9a-f-]+)/)[1]) && (!/seguido=eq\.([0-9a-f-]+)/.test(q) || x.seguido === q.match(/seguido=eq\.([0-9a-f-]+)/)[1]))) });
    }
    if (u.includes('autor=in.')) return r.fulfill({ status: 200, body: JSON.stringify(db.filter(x => seg.some(s => s.seguido === x.autor))) });
    if (u.includes('/rest/v1/me_gusta')) return r.fulfill({ status: 200, body: '[]' });
    if (u.includes('/storage/v1/object/fotos/')) return r.fulfill({ status: 200, body: '{"Key":"x"}' });
    if (u.includes('/storage/v1/object/public/')) return r.fulfill({ status: 200, contentType: 'image/jpeg', body: Buffer.from('/9j/4AAQSkZJRgABAQ==', 'base64') });
    if (u.includes('/rest/v1/perfiles')) return r.fulfill({ status: m === 'POST' ? 201 : 200, body: m === 'POST' ? JSON.stringify([{ id: YO, nombre: 'Yo', bio: '' }]) : '[]' });
    if (u.includes('/rest/v1/comentarios') && m === 'POST') { const x = { ...JSON.parse(r.request().postData()), id: '44444444-4444-4444-8444-444444444444', autor: YO, creado: new Date().toISOString() }; coms.push(x); return r.fulfill({ status: 201, body: JSON.stringify([x]) }); }
    if (u.includes('/rest/v1/comentarios')) return r.fulfill({ status: 200, body: JSON.stringify(coms) });
    if (u.includes('/rest/v1/proyectos') && m === 'PATCH') return r.fulfill({ status: 204 });
    if (u.includes('/rest/v1/proyectos') && m === 'POST') { const x = { ...JSON.parse(r.request().postData()), id: '33333333-3333-4333-8333-333333333333', autor: YO, me_gusta: 0, copias: 0, creado: new Date().toISOString() }; db.unshift(x); return r.fulfill({ status: 201, body: JSON.stringify([x]) }); }
    if (u.includes('id=eq.')) { const id = u.match(/id=eq\.([0-9a-f-]+)/)[1]; return r.fulfill({ status: 200, body: JSON.stringify(db.filter(x => x.id === id)) }); }
    return r.fulfill({ status: 200, body: JSON.stringify(db) });
  });
  const ok = (c, t) => { if (!c) { console.log('FALLO', t); process.exitCode = 1; } else console.log('ok', t); };
  const posts = () => p.locator('.c-feed .c-post:not(.c-post--hueco)');
  await p.goto('http://localhost:8123/#/comunidad'); await p.waitForSelector('.c-feed .c-post__enlace');
  ok(p.url().endsWith('#/'), 'la comunidad es la portada');
  ok(await p.locator('.c-gustos-aviso').count() === 1, 'invita a contar tus gustos');
  await p.click('.c-gustos-aviso [data-accion="abrir-gustos"]'); await p.waitForSelector('.c-gustos');
  await p.check('.c-gustos input[name="nivel"][value="1"]'); await p.click('.c-gustos label:has-text("Cosas para el taller")'); await p.click('.c-gustos label:has-text("Sierra de calar")');
  await p.click('.c-gustos button[type="submit"]'); await p.waitForTimeout(600);
  const gus = await p.evaluate(() => [JSON.parse(localStorage.getItem('despiece:gustos')), Object.keys(JSON.parse(localStorage.getItem('despiece:v1') || '{}').ui?.herramientas || {})]);
  ok(gus[0].nivel === 1 && gus[0].intereses[0] === 'taller' && gus[1].some(k => k.includes('sierra-de-calar')) && await p.locator('.c-gustos-aviso').count() === 0, 'guarda gustos y herramientas');
  await p.waitForSelector('.c-feed .c-post__enlace');
  ok(await posts().count() === 2, 'lista filtra el enlace malo');
  ok(await p.locator('.c-post:has-text("Zapatero de ejemplo") .c-etiqueta:has-text("Ejemplo")').count() === 1, 'ejemplo marcado');
  ok(await p.locator('.c-tabs [aria-current="page"]:has-text("Explorar")').count() === 1, 'pestañas abajo');
  await p.fill('#exp-q', 'zapat'); await p.waitForTimeout(200); ok(await posts().count() === 1, 'buscador');
  await p.fill('#exp-q', ''); await p.selectOption('[data-cambio="com-cat"]', 'taller'); await p.waitForTimeout(200);
  ok(await posts().count() === 1 && await p.locator('.c-post:has-text("Banco de Pepe")').count() === 1, 'filtro por tipo');
  await p.selectOption('[data-cambio="com-cat"]', 'todo');
  await p.click('.c-precio-filtro > summary'); await p.click('[data-accion="com-precio"][data-id="75"]'); await p.waitForTimeout(200);
  ok(await posts().count() === 1 && await p.locator('.c-post:has-text("Zapatero de ejemplo")').count() === 1, 'filtro por precio');
  ok(/Hasta 75/.test(await p.textContent('.c-precio-filtro > summary')), 'el botón de precio muestra el filtro activo');
  await p.click('.c-precio-filtro > summary'); await p.click('[data-accion="com-precio"][data-id="0"]'); await p.waitForTimeout(200);
  await p.evaluate(() => { window.__compartido = null; navigator.canShare = () => true; navigator.share = async d => { window.__compartido = { n: d.files?.length || 0, t: d.files?.[0]?.type, size: d.files?.[0]?.size, url: d.url }; }; });
  await p.click('text=Banco de Pepe'); await p.waitForSelector('[data-accion="com-compartir"]'); await p.click('[data-accion="com-compartir"]');
  await p.waitForFunction(() => window.__compartido); const comp = await p.evaluate(() => window.__compartido);
  ok(comp.n === 1 && comp.t === 'image/png' && comp.size > 5000 && /#\/comunidad\/1111/.test(comp.url), 'compartir con imagen');
  await p.goBack(); await p.waitForSelector('.c-feed .c-post__enlace');
  await p.click('text=Zapatero de ejemplo'); await p.waitForSelector('.p-publicado');
  ok(await p.locator('.p-publicado a[href="#/perfil/taller"]').count() === 1, 'ejemplo enlaza a Taller Despiece');
  await p.click('.p-publicado a[href="#/perfil/taller"]'); await p.waitForSelector('.c-perfil');
  ok(/Taller Despiece/.test(await p.textContent('#app')) && await p.locator('.c-feed .c-post:has-text("Zapatero de ejemplo")').count() === 1, 'perfil del Taller con sus ejemplos');
  await p.goBack(); await p.waitForSelector('.p-publicado');
  ok(await p.locator('.c-tabla-piezas tbody tr').count() > 0, 'ficha con lista de piezas');
  await p.goBack(); await p.waitForSelector('.c-feed .c-post__enlace');
  ok((await p.content()).includes('Pepe &lt;b&gt;x&lt;/b&gt;'), 'nombre escapado');
  ok(await p.locator('.c-post:has-text("Banco de Pepe") .c-post__hechos:has-text("2 lo han hecho")').count() === 1 && await p.locator('.c-post:has-text("Zapatero") .c-post__hechos').count() === 0, 'lo han hecho en la tarjeta');
  await p.screenshot({ path: '/tmp/esq/com-lista.png' });
  await p.click('[data-accion="com-gusta"] >> nth=0'); await p.waitForSelector('#com-email'); ok(true, 'me gusta sin sesión pide entrar');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.click('text=Banco de Pepe'); await p.waitForSelector('.p-publicado');
  await p.screenshot({ path: '/tmp/esq/com-detalle.png' });
  await p.click('button:has-text("Hacer este proyecto")'); await p.waitForURL(/#\/p\/ses\/elegir/); await p.waitForSelector('h1');
  ok(/largo=1400/.test(p.url()), 'copia abre el proyecto con sus medidas');
  await p.goto('http://localhost:8123/#/p/ses/montar'); await p.waitForSelector('.c-ensenalo');
  ok(await p.locator('.c-ensenalo a[href="#/comunidad/11111111-1111-4111-8111-111111111111?hecho=1"]').count() === 1, 'al montar invita a subir «Lo he hecho» al proyecto copiado'); ok(log.some(x => x.includes('contar_copia')), 'cuenta la copia');
  // publicar sin sesión → pantalla de subir → correo
  await p.click('[data-accion="menu-proyecto"]'); await p.click('text=Publicar en la comunidad'); await p.waitForURL(/#\/subir/);
  await p.click('button:has-text("Entrar con mi correo")');
  await p.fill('#com-email', 'a@b.es'); await p.click('text=Enviarme el enlace'); await p.waitForSelector('text=Te hemos mandado un correo');
  ok(log.some(x => x.includes('/auth/v1/otp')), 'pide enlace');
  // vuelta del correo
  const jwt = 'x.' + Buffer.from(JSON.stringify({ sub: YO, email: 'a@b.es' })).toString('base64url') + '.y';
  await p.goto("about:blank"); await p.goto(`http://localhost:8123/#access_token=${jwt}&refresh_token=r&expires_in=3600&token_type=bearer&type=magiclink`);
  await p.waitForSelector('text=Has entrado'); ok(!p.url().includes('access_token'), 'token fuera de la URL');
  // subir uno de mis proyectos
  const png = await p.screenshot({ clip: { x: 0, y: 0, width: 40, height: 30 } });
  await p.goto('http://localhost:8123/#/p/ses/elegir'); await p.waitForSelector('h1');
  await p.click('[data-accion="menu-proyecto"]'); await p.click('text=Publicar en la comunidad'); await p.waitForSelector('#sub-proyecto');
  await p.setInputFiles('[data-cambio="sub-fotos"]', [{ name: 'a.png', mimeType: 'image/png', buffer: png }, { name: 'b.png', mimeType: 'image/png', buffer: png }]);
  await p.waitForSelector('.c-subir-fotos img >> nth=1');
  await p.fill('#sub-titulo', 'Mi banco'); await p.fill('#sub-autor', 'Yo');
  await p.screenshot({ path: '/tmp/esq/com-subir.png', fullPage: true });
  await p.click('button:has-text("Publicar")'); await p.waitForURL(/comunidad\/3333/); await p.waitForSelector('.p-publicado');
  const env = JSON.parse(log.filter(x => x.startsWith('POST /rest/v1/proyectos')).length && db[0] ? JSON.stringify(db[0]) : '{}');
  ok(env.fotos?.length === 2 && /^t=banco/.test(env.enlace) && env.categoria, 'sube fotos, piezas y tipo');
  ok(await p.locator('text=Quitar de la comunidad').count() === 1, 'publicado y es mío');
  ok(await p.locator('.c-galeria img').count() === 2, 'galería');
  // subir escribiendo las piezas
  await p.goto('http://localhost:8123/#/subir'); await p.waitForSelector('[data-fila="0"]');
  await p.fill('[data-fila="0"] [name="nombre"]', 'Lado'); await p.fill('[data-fila="0"] [name="largo"]', '60'); await p.fill('[data-fila="0"] [name="ancho"]', '40');
  await p.waitForSelector('.c-subir-coste'); ok(true, 'calcula el precio al escribir');
  await p.click('button:has-text("Añadir pieza")'); ok(await p.inputValue('[data-fila="0"] [name="nombre"]') === 'Lado', 'añadir pieza no borra lo escrito');
  await p.setInputFiles('[data-cambio="sub-fotos"]', { name: 'a.png', mimeType: 'image/png', buffer: png });
  await p.fill('#sub-titulo', 'Caja libre'); if (await p.locator('#sub-autor').count()) await p.fill('#sub-autor', 'Yo');
  await p.click('button:has-text("Publicar")'); await p.waitForURL(/comunidad\/3333/);
  ok(/^t=medida/.test(db[0].enlace) && db[0].plantilla === 'medida', 'proyecto con piezas libres');
  await p.goto('http://localhost:8123/#/comunidad/33333333-3333-4333-8333-333333333333'); await p.waitForSelector('.p-publicado');
  await p.click('.c-acciones-post [data-accion="com-gusta"]'); await p.waitForTimeout(300); ok(log.some(x => x.includes('alternar_me_gusta')), 'me gusta');
  // desde Montar: el formulario sale con «Lo he hecho» marcado y a la vista
  await p.goto('http://localhost:8123/#/comunidad/11111111-1111-4111-8111-111111111111?hecho=1'); await p.waitForSelector('.c-form-comentario'); await p.waitForTimeout(900);
  ok(await p.isChecked('input[name="hecho"]') && await p.evaluate(() => document.activeElement?.id === 'com-texto'), '«Lo he hecho» marcado y con el foco desde Montar');
  ok(await p.evaluate(() => { const r = document.querySelector('.c-form-comentario').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), 'formulario a la vista');
  await p.goto('http://localhost:8123/#/comunidad/33333333-3333-4333-8333-333333333333'); await p.waitForSelector('.p-publicado');
  // comentar con «Lo he hecho» y foto
  await p.fill('#com-texto', 'Me quedó genial'); await p.check('input[name="hecho"]');
  await p.setInputFiles('#com-foto-c', { name: 'f.png', mimeType: 'image/png', buffer: png });
  await p.click('button:has-text("Comentar")'); await p.waitForSelector('.c-comentario');
  ok(log.some(x => x.includes('/storage/v1/object/fotos/' + YO)), 'sube foto a su carpeta');
  ok(await p.locator('text=Lo ha hecho').count() === 1, 'comentario «lo ha hecho»');
  // foto del proyecto por el autor
  await p.setInputFiles('[data-cambio="com-foto-proyecto"]', { name: 'f.png', mimeType: 'image/png', buffer: png });
  await p.waitForTimeout(500); ok(log.some(x => x.startsWith('PATCH')), 'pone foto al proyecto');
  // perfil desde la pestaña
  await p.goto('http://localhost:8123/#/'); await p.waitForSelector('.c-tabs');
  await p.click('.c-tabs >> text=Perfil'); await p.waitForSelector('#pf-nombre');
  await p.fill('#pf-bio', 'Carpintero de domingo'); await p.click('text=Guardar perfil'); await p.waitForTimeout(300);
  ok(log.some(x => x.startsWith('POST /rest/v1/perfiles')), 'guarda perfil');
  await p.screenshot({ path: '/tmp/esq/com-perfil.png' });
  // Seguir a alguien, verlo en «Siguiendo», guardar un proyecto y recibir avisos
  db.push({ id: '77777777-7777-4777-8777-777777777777', autor: AUT, autor_nombre: 'Lola', titulo: 'Mesa de Lola', descripcion: '', plantilla: 'mesa', enlace: 't=mesa&c=escritorio', coste: 90, me_gusta: 1, copias: 0, creado: '2026-12-16T10:00:00Z' });
  await p.goto('http://localhost:8123/#/perfil/' + AUT); await p.waitForSelector('[data-accion="com-seguir"]');
  await p.click('[data-accion="com-seguir"]'); await p.waitForTimeout(300);
  ok(log.some(x => x.startsWith('POST /rest/v1/seguidores')) && /Siguiendo/.test(await p.textContent('[data-accion="com-seguir"]')), 'seguir a alguien');
  await p.goto('http://localhost:8123/#/'); await p.waitForSelector('[data-cambio="com-orden"] option[value="siguiendo"]', { state: "attached" });
  await p.selectOption('[data-cambio="com-orden"]', 'siguiendo'); await p.waitForTimeout(400);
  ok(await posts().count() === 1 && /Mesa de Lola/.test(await p.textContent('.c-feed')), 'pestaña Siguiendo con lo suyo');
  await p.goto('http://localhost:8123/#/comunidad/77777777-7777-4777-8777-777777777777'); await p.waitForSelector('[data-accion="com-guardar"]');
  await p.click('[data-accion="com-guardar"]'); ok(await p.getAttribute('[data-accion="com-guardar"]', 'aria-pressed') === 'true', 'guardar para más tarde');
  coms.push({ id: '88888888-8888-4888-8888-888888888888', proyecto: '33333333-3333-4333-8333-333333333333', autor: AUT, autor_nombre: 'Lola', texto: 'Qué bonito', hecho: false, creado: new Date().toISOString() });
  seg.push({ seguidor: AUT, seguido: YO, creado: new Date().toISOString() });
  await p.goto('http://localhost:8123/#/perfil/yo'); await p.waitForSelector('.c-avisos'); await p.waitForTimeout(800);
  ok(await p.locator('.c-aviso-fila').count() >= 2 && /Qué bonito/.test(await p.textContent('.c-avisos')), 'avisos de comentario y seguidor');
  ok(/Guardados/.test(await p.textContent('#app')) && /Mesa de Lola/.test(await p.textContent('#app')), 'guardados en el perfil');
  await p.screenshot({ path: '/tmp/esq/com-avisos.png', fullPage: true });
  // Denunciar un comentario y un proyecto
  await p.goto('http://localhost:8123/#/comunidad/33333333-3333-4333-8333-333333333333'); await p.reload(); await p.waitForSelector('.c-comentario:has-text("Qué bonito")');
  ok(await p.locator('.c-comentario:has-text("Me quedó genial") .c-denuncia').count() === 0, 'no se denuncia lo propio');
  const nComs = await p.locator('.c-comentario').count();
  await p.click('.c-comentario:has-text("Qué bonito") .c-denuncia summary'); await p.click('.c-comentario:has-text("Qué bonito") [data-accion="com-denunciar"][data-motivo="spam"]'); await p.waitForTimeout(300);
  ok(denuncias.some(d => d.tipo === 'comentario' && d.motivo === 'spam' && /minimal/.test(d.prefer)) && await p.locator('.c-comentario').count() === nComs - 1, 'denunciar comentario lo quita');
  await p.goto('http://localhost:8123/#/comunidad/77777777-7777-4777-8777-777777777777'); await p.waitForSelector('.p-publicado');
  await p.click('.p-publicado > .c-denuncia summary'); await p.click('.p-publicado > .c-denuncia [data-motivo="ofensivo"]'); await p.waitForTimeout(300);
  ok(denuncias.some(d => d.tipo === 'proyecto' && d.objetivo.startsWith('7777')), 'denunciar proyecto');
  // Bloquear a Lola: desaparece su proyecto; desbloquear
  await p.goto('http://localhost:8123/#/perfil/' + AUT); await p.waitForSelector('[data-accion="com-bloquear"]');
  await p.click('[data-accion="com-bloquear"]'); await p.waitForSelector('text=/Has bloqueado a/');
  await p.goto('http://localhost:8123/#/'); await p.waitForSelector('.c-feed .c-post__enlace'); await p.selectOption('[data-cambio="com-orden"]', 'recientes'); await p.waitForTimeout(400);
  ok(!/Mesa de Lola/.test(await p.textContent('.c-feed')), 'bloqueada no sale en el feed');
  await p.goto('http://localhost:8123/#/perfil/yo'); await p.waitForSelector('[data-accion="com-desbloquear-todos"]');
  await p.click('[data-accion="com-desbloquear-todos"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => localStorage.getItem('despiece:bloqueados')) === '[]', 'desbloquear a todos');
  // Privacidad y borrar la cuenta
  await p.click('.c-pie-legal a[href="#/legal"] >> nth=0'); await p.waitForSelector('.p-legal');
  ok(/RGPD/.test(await p.textContent('.p-legal')) && await p.locator('#cookies').count() === 1 && await p.locator('#condiciones').count() === 1, 'página legal');
  await p.screenshot({ path: '/tmp/esq/legal.png' });
  await p.click('[data-accion="legal-borrar"]'); await p.waitForSelector('[data-accion="legal-borrar-si"]');
  await p.click('[data-accion="legal-borrar-si"]'); await p.waitForURL(u => u.hash === '#/'); await p.waitForTimeout(300);
  ok(log.some(x => x.includes('rpc/borrar_mi_cuenta')) && fotosBorradas[0]?.prefixes.length === 1 && fotosBorradas[0].prefixes[0] === YO + '/99999999-9999-4999-8999-999999999999.jpg', 'borra fotos y cuenta');
  ok(await p.evaluate(() => localStorage.getItem('despiece:sesion')) === null, 'sale tras borrar');
  await p.click('.c-tabs >> text=Perfil'); await p.waitForSelector('[data-accion="com-entrar"]'); await p.click('[data-accion="com-entrar"] >> nth=0'); await p.waitForSelector('[data-accion="ver-legal"]');
  ok(true, 'entrar enlaza a condiciones');
  await p.goto('http://localhost:8123/#/'); await p.waitForSelector('.c-feed .c-post__enlace');
  await p.screenshot({ path: '/tmp/esq/com-inicio.png' });
  // Publicar el diseño de la pestaña sin hacer fotos ni volver a escribir las piezas.
  await p.goto('http://localhost:8123/#/disenar?nuevo=1');
  await p.click('[data-accion=dis-empezar][data-id=caja]');
  ok((await p.innerText('.c-pie-accion__total')).includes('80×40×81,8'), 'el pie conserva los milímetros');
  await p.click('.dis-publicar');
  await p.waitForSelector('.dis-previa');
  await p.waitForFunction(() => document.querySelector('.dis-previa img')?.naturalWidth > 0 || !!document.querySelector('.dis-previa svg'));
  ok((await p.innerText('.dis-previa')).includes('80 × 40 × 81,8'), 'la vista previa conserva los milímetros');
  ok((await p.innerText('.dis-previa')).includes('6 piezas'), 'vista previa antes de entrar');
  await p.click('[data-accion=com-entrar]');
  await p.fill('#com-email', 'a@b.es');
  await p.click('text=Enviarme el enlace');
  await p.waitForSelector('text=Volverás a tu diseño');
  await p.goto('about:blank');
  await p.goto(`http://localhost:8123/#access_token=${jwt}&refresh_token=r&expires_in=3600&token_type=bearer&type=magiclink`);
  await p.waitForSelector('#sub-titulo');
  ok(p.url().endsWith('#/subir?desde=diseno') && !!await p.inputValue('#sub-titulo'), 'el correo devuelve al diseño con título');
  await p.fill('#sub-titulo', 'Estantería de roble');
  await p.fill('#sub-desc', 'Dos baldas');
  await p.click('.dis-montaje summary');
  ok(await p.locator('.dis-montaje li').count() > 1 && await p.inputValue('#sub-desc') === 'Dos baldas', 'revisar montaje conserva el borrador');
  await p.click('.dis-previa a');
  await p.click('.dis-publicar');
  ok(await p.inputValue('#sub-desc') === 'Dos baldas', 'volver al editor conserva el texto');
  if (await p.locator('#sub-autor').count()) await p.fill('#sub-autor', 'Yo');
  await p.click('.c-subir [type=submit]');
  await p.waitForURL(/comunidad\/3333/);
  ok(db[0].plantilla === 'diseno' && db[0].titulo === 'Estantería de roble' && db[0].fotos.length === 0 &&
    JSON.parse(new URLSearchParams(db[0].enlace).get('d')).length === 6, 'publica las seis piezas sin fotos');
  console.log('errores', errs); ok(!errs.length, 'sin errores'); await b.close();
})();
