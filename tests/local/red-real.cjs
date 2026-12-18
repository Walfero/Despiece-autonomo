// La red social de verdad, con varios usuarios, contra una copia LOCAL de Supabase (tools/supabase-local.sh).
// La app sigue apuntando a la dirección real; la prueba desvía esas peticiones a 127.0.0.1:54321.
// Uso: sh tools/supabase-local.sh && python3 -m http.server 8123 & node tests/local/red-real.cjs
const { chromium, devices } = require('playwright');
const { execFileSync } = require('node:child_process');
const S = 'https://jfsjqrvsueoemqvagche.supabase.co', L = 'http://127.0.0.1:54321', CORREO = 'http://127.0.0.1:54324';
const CLAVE_REAL = 'sb_publishable_3JuA9nREBJ2S1DFqGdk_KA_hV_xKM6U';
const CLAVE_LOCAL = process.env.CLAVE_LOCAL || 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';
const APP = 'http://localhost:8123/';
const sql = q => execFileSync('psql', ['-h', '127.0.0.1', '-p', '54322', '-U', 'postgres', '-d', 'postgres', '-Atc', q], { env: { ...process.env, PGPASSWORD: 'postgres' } }).toString().trim();
const ok = (v, t) => { if (!v) { console.log('FALLO', t); process.exitCode = 1; } else console.log('ok', t); };
const errs = [];

async function usuario(b, nombre) {
  const c = await b.newContext({ ...devices['Pixel 7'] });
  await c.route(S + '/**', async r => {
    const q = r.request(), h = { ...q.headers() };
    if (h.apikey === CLAVE_REAL) h.apikey = CLAVE_LOCAL;
    if (h.authorization === 'Bearer ' + CLAVE_REAL) h.authorization = 'Bearer ' + CLAVE_LOCAL;
    try { const res = await r.fetch({ url: q.url().replace(S, L), headers: h }); await r.fulfill({ response: res }); }
    catch (e) { await r.abort(); }
  });
  await c.addInitScript(() => { localStorage.setItem('despiece:gustos', 'null'); window.__medirEnPruebas = true; });
  const p = await c.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', e => errs.push(`${nombre}: ${e.message}`));
  p.on('response', r => { if (r.status() >= 500) errs.push(`${nombre}: ${r.status()} ${r.url()}`); });
  // Entrar de verdad: pedir el enlace, leerlo en el buzón local y abrirlo
  const email = `${nombre.toLowerCase()}@prueba.test`;
  await p.goto(APP + '#/perfil/yo'); await p.waitForSelector('[data-accion="com-entrar"]');
  await p.click('[data-accion="com-entrar"] >> nth=0'); await p.fill('#com-email', email);
  await p.click('text=Enviarme el enlace'); await p.waitForSelector('text=Te hemos mandado un correo');
  let enlace = '';
  for (let i = 0; i < 20 && !enlace; i++) {
    await p.waitForTimeout(300);
    const l = await (await fetch(`${CORREO}/api/v1/search?query=to:${encodeURIComponent(email)}`)).json();
    if (l.messages?.length) {
      const m = await (await fetch(`${CORREO}/api/v1/message/${l.messages[0].ID}`)).json();
      enlace = (m.Text.match(/https?:\/\/\S+verify\S+/) || [''])[0].replace(/&amp;/g, '&').replace(/[)\]>]+$/, '');
    }
  }
  ok(enlace, `${nombre} recibe el enlace por correo`);
  await p.goto(enlace); await p.waitForURL(u => u.href.startsWith(APP)); await p.waitForTimeout(800);
  ok(await p.evaluate(() => !!localStorage.getItem('despiece:sesion') || Object.keys(localStorage).some(k => /sesion/.test(k))), `${nombre} ha entrado`);
  // Nombre público
  await p.goto(APP + '#/perfil/yo'); await p.waitForSelector('#pf-nombre');
  await p.fill('#pf-nombre', nombre); await p.click('text=Guardar perfil'); await p.waitForTimeout(500);
  const id = sql(`select id from auth.users where email = '${email}'`);
  return { c, p, id, nombre };
}

(async () => {
  // Empieza de cero: fuera los usuarios de prueba de otras pasadas (y, en cascada, lo que publicaron)
  sql(`delete from public.eventos; delete from public.precios_avisos where producto = 'ply18'; delete from auth.users where email like '%@prueba.test'`);
  await fetch(`${CORREO}/api/v1/messages`, { method: 'DELETE' });
  const b = await chromium.launch();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const ana = await usuario(b, 'Ana');
  ok(sql(`select nombre from perfiles where id = '${ana.id}'`) === 'Ana', 'perfil guardado en la base de datos');

  // Ana publica su banco con foto
  let p = ana.p;
  await p.goto(APP + '#t=banco&c=banco-ruedas'); await p.waitForSelector('.vista3d');
  await p.click('[data-accion="menu-proyecto"]'); await p.click('text=Publicar en la comunidad'); await p.waitForSelector('#sub-titulo');
  await p.setInputFiles('[data-cambio="sub-fotos"]', { name: 'a.png', mimeType: 'image/png', buffer: png });
  await p.waitForSelector('.c-subir-fotos img');
  await p.fill('#sub-titulo', 'El banco de Ana'); if (await p.locator('#sub-autor').count()) await p.fill('#sub-autor', 'Ana');
  await p.click('button:has-text("Publicar")'); await p.waitForURL(/#\/comunidad\/[0-9a-f-]{36}/); await p.waitForSelector('.p-publicado');
  const pid = p.url().match(/comunidad\/([0-9a-f-]{36})/)[1];
  ok(sql(`select titulo || '|' || array_length(fotos, 1) from proyectos where id = '${pid}'`) === 'El banco de Ana|1', 'proyecto y foto guardados');
  ok(await p.locator('.c-galeria img').count() >= 1, 'la foto se ve en la ficha');
  await p.goto(APP + '#/perfil/yo'); await p.waitForSelector('.c-avisos'); await p.waitForTimeout(2500); // foto de sus cifras: 0 y 0

  // Bruno lo encuentra, le da me gusta, lo sigue, lo copia y comenta «Lo he hecho» con foto
  const bruno = await usuario(b, 'Bruno'); p = bruno.p;
  await p.goto(APP + '#/'); await p.waitForSelector('[data-accion="com-orden"][data-id="recientes"]');
  await p.click('[data-accion="com-orden"][data-id="recientes"]'); await p.waitForSelector('text=El banco de Ana');
  ok(true, 'Bruno ve el proyecto de Ana en Recientes');
  await p.click('text=El banco de Ana'); await p.waitForSelector('.p-publicado');
  await p.click('.c-acciones-post [data-accion="com-gusta"]'); await p.waitForTimeout(600);
  ok(sql(`select me_gusta from proyectos where id = '${pid}'`) === '1', 'me gusta contado');
  await p.goto(APP + '#/perfil/' + ana.id); await p.waitForSelector('[data-accion="com-seguir"]');
  await p.click('[data-accion="com-seguir"]'); await p.waitForTimeout(600);
  ok(sql(`select count(*) from seguidores where seguidor = '${bruno.id}' and seguido = '${ana.id}'`) === '1', 'Bruno sigue a Ana');
  await p.goto(APP + '#/comunidad/' + pid); await p.waitForSelector('.p-publicado');
  await p.click('button:has-text("Hacer este proyecto")'); await p.waitForURL(/#\/p\/ses\/elegir/); await p.waitForTimeout(600);
  ok(sql(`select copias from proyectos where id = '${pid}'`) === '1', 'copia contada');
  await p.goto(APP + '#/comunidad/' + pid); await p.waitForSelector('#com-texto');
  await p.fill('#com-texto', 'Lo he hecho este finde, ha quedado muy firme'); await p.check('input[name="hecho"]');
  await p.setInputFiles('#com-foto-c', { name: 'f.png', mimeType: 'image/png', buffer: png });
  await p.click('button:has-text("Comentar")'); await p.waitForSelector('.c-comentario'); await p.waitForTimeout(500);
  ok(sql(`select hechos from proyectos where id = '${pid}'`) === '1', '«1 lo ha hecho» contado');
  ok(sql(`select count(*) from comentarios where proyecto = '${pid}' and foto is not null`) === '1', 'comentario con foto guardado');

  // Ana ve sus avisos y sus cifras
  p = ana.p;
  await p.goto(APP + '#/perfil/yo'); await p.reload(); await p.waitForSelector('.c-avisos'); await p.waitForTimeout(1200);
  const avisos = await p.textContent('.c-avisos');
  ok(/Bruno/.test(avisos) && /seguirte/.test(avisos) && /lo ha hecho/.test(avisos), 'Ana recibe los avisos de Bruno');
  ok(/Has ganado la insignia Le copian/.test(avisos), 'Ana recibe el aviso de su insignia nueva');
  ok(/1 persona ha copiado y 1 me gusta nuevo en El banco de Ana/.test(avisos), 'Ana ve la copia y el me gusta nuevos: ' + avisos.replace(/\s+/g, ' ').slice(0, 200));
  await p.waitForTimeout(2500); await p.reload(); await p.waitForSelector('.c-avisos'); await p.waitForTimeout(2000);
  ok(!/ha copiado/.test(await p.textContent('.c-avisos')), 'una vez vistos, no se repiten');
  const ins = await p.textContent('.c-insignias');
  if (process.env.CAPTURA) { await p.locator('.c-insignias').scrollIntoViewIfNeeded(); await p.screenshot({ path: process.env.CAPTURA }); }
  ok(/Primer proyecto/.test(ins) && /Le copian/.test(ins) && /Manos a la obra/.test(ins), 'Ana ve sus insignias y la siguiente: ' + ins.replace(/\s+/g, ' ').slice(0, 160));
  await p.goto(APP + '#/'); await p.click('[data-accion="com-orden"][data-id="recientes"]'); await p.waitForSelector('text=El banco de Ana');
  ok(/1 lo ha hecho|lo han hecho/.test(await p.textContent('.c-post:has-text("El banco de Ana")')), 'la loseta dice que alguien lo ha hecho');

  // Tres personas denuncian el comentario de Bruno: se oculta para todos menos para él
  const cid = sql(`select id from comentarios where proyecto = '${pid}'`);
  const carla = await usuario(b, 'Carla'), dani = await usuario(b, 'Dani');
  for (const u of [ana, carla, dani]) {
    await u.p.goto(APP + '#/comunidad/' + pid); await u.p.reload(); await u.p.waitForSelector('.c-comentario .c-denuncia summary');
    await u.p.click('.c-comentario .c-denuncia summary'); await u.p.click('.c-comentario [data-accion="com-denunciar"][data-motivo="spam"]'); await u.p.waitForTimeout(500);
  }
  ok(sql(`select oculto from comentarios where id = '${cid}'`) === 't', 'con 3 denuncias el comentario se oculta');
  await carla.p.reload(); await carla.p.waitForSelector('.p-publicado'); await carla.p.waitForTimeout(800);
  ok(await carla.p.locator('.c-comentario').count() === 0, 'los demás ya no lo ven');
  ok(sql(`select hechos from proyectos where id = '${pid}'`) === '0', 'y deja de contar como hecho');

  // Bruno borra su cuenta: desaparece todo lo suyo
  p = bruno.p;
  await p.goto(APP + '#/legal'); await p.waitForSelector('[data-accion="legal-borrar"]');
  await p.click('[data-accion="legal-borrar"]'); await p.click('[data-accion="legal-borrar-si"]'); await p.waitForTimeout(1500);
  ok(sql(`select count(*) from auth.users where id = '${bruno.id}'`) === '0', 'la cuenta de Bruno se ha borrado');
  ok(sql(`select count(*) from seguidores where seguidor = '${bruno.id}'`) === '0' && sql(`select count(*) from comentarios where autor = '${bruno.id}'`) === '0', 'y con ella sus comentarios y a quién seguía');

  // Reto de la semana: Carla pulsa «Participar» y llega a Subir con el reto puesto
  // El banco de Ana pasa a ser de la semana pasada y cumple su reto: gana (Explorar lo dice y Ana tiene la insignia)
  const { retoAnterior } = await import('../../js/retos.js');
  const ant = retoAnterior(), mitad = new Date(ant.inicio + 2.5 * 864e5).toISOString();
  sql(`update proyectos set creado = '${mitad}', coste = 40, categoria = '${ant.cat || 'casa'}', me_gusta = 3 where id = '${pid}'`);
  p = carla.p; await p.goto(APP + '#/'); await p.reload(); await p.waitForSelector('.c-reto__ganador');
  ok(/El banco de Ana, de Ana/.test(await p.textContent('.c-reto__ganador')), 'Explorar anuncia el ganador del reto pasado');
  p = ana.p; await p.goto(APP + '#/perfil/yo'); await p.reload(); await p.waitForSelector('.c-insignias');
  ok(/Ganador de reto/.test(await p.textContent('.c-insignias .c-insignia:not(.c-insignia--falta)')) || /Ganador de reto/.test(await p.locator('.c-insignia:not(.c-insignia--falta)').allTextContents().then(x => x.join(' '))), 'Ana tiene la insignia de ganadora');
  p = carla.p; await p.goto(APP + '#/'); await p.reload(); await p.waitForSelector('.c-reto');
  await p.click('.c-reto a:has-text("Participar")'); await p.waitForSelector('.c-reto-nota');
  ok(/Participas en el reto/.test(await p.textContent('.c-reto-nota')), 'el reto llega a Subir');

  // Avisos de precio sin cuenta
  p = dani.p;
  ok(await p.evaluate(async () => (await import('./js/comunidad.js?v=' + (document.querySelector('script[type=module]').src.match(/v=(\d+)/) || [, ''])[1])).avisarPrecio({ tienda: 'leroy', producto: 'ply18', antes: 52.99, ahora: 49.5 })), 'aviso de precio aceptado');
  ok(sql(`select count(*) from precios_avisos where producto = 'ply18'`) === '1', 'aviso de precio guardado');

  // Medición anónima: los pasos se cuentan sin usuario
  await p.waitForTimeout(500);
  const pasos = Object.fromEntries(sql(`select tipo || '=' || total from resumen_eventos(1)`).split('\n').filter(Boolean).map(x => x.split('=')));
  ok(['explorar', 'ficha', 'copiar', 'publicar', 'elegir', 'perfil'].every(t => Number(pasos[t]) > 0), 'cuenta los pasos: ' + JSON.stringify(pasos));
  ok(sql(`select count(*) from information_schema.columns where table_name = 'eventos'`) === '3', 'los eventos no guardan quién');
  ok(!errs.length, 'sin errores ' + errs.join(' | '));
  await b.close();
})().catch(e => { console.log('FALLO', e.message.split('\n')[0]); process.exitCode = 1; });
