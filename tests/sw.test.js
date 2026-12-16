import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync, mkdtempSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const raiz = new URL('..', import.meta.url).pathname;
const leer = f => readFileSync(join(raiz, f), 'utf8');
const sw = leer('sw.js');
const lista = JSON.parse(sw.match(/const ARCHIVOS = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
const todos = (dir, ext) => readdirSync(join(raiz, dir), { withFileTypes: true }).flatMap(d =>
  d.isDirectory() ? todos(join(dir, d.name), ext) : d.name.endsWith(ext) ? [join(dir, d.name)] : []);

test('el service worker precachea todos los .js y .css y todos existen', () => {
  for (const f of [...todos('js', '.js'), ...todos('css', '.css'), 'index.html', 'manifest.webmanifest']) assert.ok(lista.includes(f), `falta en ARCHIVOS: ${f}`);
  for (const f of lista) if (f !== './') assert.ok(existsSync(join(raiz, f)) && statSync(join(raiz, f)).isFile(), `no existe: ${f}`);
});

test('todas las versiones ?v= son la misma y coinciden con la caché del service worker', () => {
  const versiones = new Set();
  for (const f of ['index.html', ...todos('js', '.js')]) for (const m of leer(f).matchAll(/\.(?:js|css)\?v=(\d+)/g)) versiones.add(m[1]);
  assert.equal(versiones.size, 1, [...versiones].join());
  assert.equal(`despiece-v${[...versiones][0]}`, sw.match(/const CACHE = '([^']+)'/)[1]);
});

test('ninguna referencia ?v=N (js, css, index.html, sw.js) se queda con otra versión', () => {
  const versiones = new Map();
  for (const f of ['index.html', 'sw.js', ...todos('js', '.js'), ...todos('css', '.css')]) for (const m of leer(f).matchAll(/\?v=(\d+)/g)) versiones.set(m[1], f);
  assert.equal(versiones.size, 1, [...versiones].map(([v, f]) => `${v} en ${f}`).join(', '));
  assert.equal(`despiece-v${[...versiones.keys()][0]}`, sw.match(/const CACHE = '([^']+)'/)[1]);
});

test('tools/version.sh cambia todas las versiones (también las de js/tema.js y plantillas)', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'desp-'));
  try {
    for (const d of ['index.html', 'sw.js', 'js', 'css', 'tools']) cpSync(join(raiz, d), join(tmp, d), { recursive: true });
    execFileSync('sh', [join(tmp, 'tools/version.sh'), '987'], { cwd: tmp, stdio: 'pipe' });
    const vistas = new Set();
    for (const f of ['index.html', 'sw.js', ...todos('js', '.js'), ...todos('css', '.css')].map(x => x.replace(raiz, '')))
      for (const m of readFileSync(join(tmp, f), 'utf8').matchAll(/\?v=(\d+)/g)) vistas.add(m[1]);
    assert.deepEqual([...vistas], ['987']);
    assert.match(readFileSync(join(tmp, 'sw.js'), 'utf8'), /despiece-v987/);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test('todos los imports de js/ llevan ?v= (no se mezclan versiones)', () => {
  for (const f of todos('js', '.js')) for (const m of leer(f).matchAll(/from '(\.[^']+\.js)(\?v=\d+)?'/g)) assert.ok(m[2], `${f}: ${m[1]}`);
});

test('no hay innerHTML ni eval fuera de dom.js', () => {
  for (const f of todos('js', '.js')) {
    const t = leer(f);
    if (!f.endsWith('dom.js')) assert.doesNotMatch(t, /innerHTML\s*=|insertAdjacentHTML|document\.write/, f);
    assert.doesNotMatch(t, /\beval\(|new Function\(/, f);
  }
});

test('index.html: sin scripts remotos, con CSP, cuatro hojas de estilo (más modos.css, que se pide al entrar en tienda o taller) e impresión cargada en reposo', () => {
  const h = leer('index.html');
  assert.doesNotMatch(h, /https?:\/\/[^"']*\.(js|css)/);
  assert.match(h, /Content-Security-Policy/);
  assert.equal((h.match(/rel="stylesheet"/g) || []).length, 4);
  assert.match(leer('js/app.js'), /impresion\.css[\s\S]*media = 'print'/);
  assert.match(leer('js/ui/router.js'), /css\/modos\.css/);
  // todo modulepreload apunta a un archivo que existe
  for (const m of h.matchAll(/rel="modulepreload" href="([^"?]+)/g)) assert.ok(existsSync(new URL('../' + m[1], import.meta.url)), m[1]);
});

test('ninguna URL lleva la versión dos veces ni se le añade después', async () => {
  const { readFileSync } = await import('node:fs');
  const tema = readFileSync(new URL('../js/tema.js', import.meta.url), 'utf8');
  assert.doesNotMatch(tema, /\?v=\d+\?v=/);
  assert.doesNotMatch(tema, /\+\s*'\?v=/, 'las rutas de tema.js ya llevan su ?v=; no se añade otro');
});
