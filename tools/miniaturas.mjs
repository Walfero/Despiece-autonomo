// Desde la raíz: node tools/miniaturas.mjs (playwright-core y Chrome).
// No se consulta Supabase. Se usan exclusivamente las plantillas y ejemplos del repositorio.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { CATALOGO } from '../js/catalogo.js';
import { previaCatalogo } from '../js/calculo.js';
import { disenoPublicado } from '../js/comunidad.js';
import { INICIOS, disenoPropio, medidasTotales, limpiarDis } from '../js/diseno.js';
import { geometriaMini, huella } from '../js/huella.js';

const modelos = new Map();
function agregar(d) {
  if (!d?.cajas.length) return;
  const c = geometriaMini(d),
    k = huella(c);
  if (modelos.has(k) && JSON.stringify(modelos.get(k)) !== JSON.stringify(c)) throw Error('Colisión: ' + k);
  modelos.set(k, c);
}
for (const c of CATALOGO) agregar(previaCatalogo(c).diseno);
for (const x of Object.values(INICIOS))
  agregar(disenoPropio({ dis: x.dis, ...medidasTotales(limpiarDis(x.dis)) }));
for (const f of ['ejemplos', 'ejemplos-diseno', 'ejemplos-plantillas']) {
  const sql = readFileSync('supabase/' + f + '.sql', 'utf8');
  for (const [, enlace] of sql.matchAll(/'(t=[^']+)'/g)) agregar(disenoPublicado({ enlace }));
}
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
const salida = 'miniaturas';
mkdirSync(salida, { recursive: true });
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text());
  });
  await page.route('**/*', (r) => {
    const f = new URL(r.request().url()).pathname.slice(1);
    if (!f) return r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Estudio</title>' });
    if (!/^(js|vendor)\/[a-zA-Z0-9_/-]+\.js$/.test(f)) return r.abort();
    return r.fulfill({ path: f, contentType: 'text/javascript' });
  });
  await page.goto('http://localhost/');
  await page.evaluate(async () => {
    window.estudio = (await import('/js/ui/escena.js')).estudio(720);
  });
  for (const [k, cajas] of modelos) {
    const path = salida + '/' + k + '.webp';
    if (process.argv.includes('--solo-nuevas') && existsSync(path)) continue;
    const url = await page.evaluate((c) => window.estudio.foto(c), cajas);
    if (!url.startsWith('data:image/webp;base64,')) throw Error('No se pudo renderizar ' + k);
    const bytes = Buffer.from(url.split(',')[1], 'base64');
    if (bytes.length < 300) throw Error('Imagen vacía: ' + k);
    writeFileSync(path, bytes);
  }
  const claves = [...modelos.keys()].sort();
  writeFileSync(
    'js/miniaturas.js',
    '// Generado con tools/miniaturas.mjs\nexport const miniaturas = new Set([\n' +
      claves.map((k) => "  '" + k + "',").join('\n') +
      '\n]);\n',
  );
  console.log(claves.length, 'miniaturas');
} finally {
  await browser.close();
}
