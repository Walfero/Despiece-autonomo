import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { proyectos, pagina, indice, calculadora, paginaGuia, BASE } from '../tools/paginas.mjs';
import { guias } from '../tools/guias.mjs';
import { CATALOGO } from '../js/catalogo.js';
import { estadoVacio } from '../js/estado.js';
import { leerEnlace } from '../js/enlace.js';

const raiz = new URL('..', import.meta.url).pathname;
const todos = proyectos();

test('cada proyecto del catálogo (menos «a medida») tiene su página de plano', () => {
  for (const c of CATALOGO.filter(c => c.plantilla !== 'medida')) assert.ok(todos.some(x => x.id === c.id), c.id);
  assert.equal(new Set(todos.map(x => x.id)).size, todos.length);
});

test('las páginas generadas están al día (vuelve a ejecutar node tools/paginas.mjs si falla)', () => {
  for (const x of todos) assert.equal(readFileSync(join(raiz, 'planos', x.id + '.html'), 'utf8'), pagina(x, todos), x.id);
  assert.equal(readFileSync(join(raiz, 'planos/index.html'), 'utf8'), indice(todos));
  assert.equal(readFileSync(join(raiz, 'planos/calculadora.html'), 'utf8'), calculadora(todos));
  assert.match(readFileSync(join(raiz, 'sitemap.xml'), 'utf8'), /planos\/calculadora\.html/);
  const mapa = readFileSync(join(raiz, 'sitemap.xml'), 'utf8');
  for (const x of todos) assert.ok(mapa.includes(`${BASE}planos/${x.id}.html`), x.id);
});

test('cada página tiene título, descripción, imagen para compartir, datos HowTo y un enlace que abre el mismo mueble', () => {
  for (const x of todos) {
    const h = pagina(x, todos);
    assert.match(h, /<title>[^<]{10,}<\/title>/);
    assert.match(h, /<meta name="description" content="[^"]{50,}">/);
    assert.ok(existsSync(join(raiz, 'planos/img', x.id + '.png')), `falta la imagen de ${x.id}`);
    const ld = JSON.parse(h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.equal(ld['@type'], 'HowTo');
    assert.ok(ld.estimatedCost.value > 0 && ld.supply.length && ld.tool.length);
    const enlace = h.match(/class="boton" href="([^"]+)"/)[1].replace(/&amp;/g, '&');
    assert.ok(enlace.startsWith(BASE + '#t='));
    const st = estadoVacio();
    assert.ok(leerEnlace(st, enlace.slice(BASE.length)));
    assert.equal(st.plantilla, x.st.plantilla);
    assert.equal(st.proyectos[st.plantilla].nombre, x.p.nombre);
  }
});

test('las guías están al día, en el sitemap, con preguntas frecuentes válidas y enlaces que existen', () => {
  const mapa = readFileSync(join(raiz, 'sitemap.xml'), 'utf8');
  for (const g of guias(todos)) {
    const h = paginaGuia(g, todos);
    assert.equal(readFileSync(join(raiz, 'planos', g.id + '.html'), 'utf8'), h, g.id);
    assert.ok(mapa.includes(`${BASE}planos/${g.id}.html`), g.id);
    assert.ok(existsSync(join(raiz, 'planos/img', `guia-${g.id}.png`)), `falta la imagen de la guía ${g.id}`);
    assert.ok(h.includes(`planos/img/guia-${g.id}.png`), g.id);
    const ld = [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    assert.ok(ld.find(o => o['@type'] === 'FAQPage').mainEntity.length >= 2);
    assert.ok(g.titulo.length <= 80 && g.desc.length >= 80 && g.desc.length <= 260, g.id);
    for (const [, href] of h.matchAll(/href="([a-z0-9-]+\.html)"/g)) assert.ok(existsSync(join(raiz, 'planos', href)), `${g.id} enlaza a ${href}`);
  }
});

test('cada plano trae sus preguntas frecuentes (FAQPage) con el precio de su tienda más barata', () => {
  for (const x of todos) {
    const h = pagina(x, todos);
    const ld = [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    const faq = ld.find(o => o['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, 4, x.id);
    assert.ok(faq.mainEntity[0].acceptedAnswer.text.includes(x.barato.tienda.nombre), x.id);
    assert.ok(!/undefined|NaN/.test(JSON.stringify(faq)), x.id);
  }
});
