import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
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
