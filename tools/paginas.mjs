// Genera páginas estáticas de cada proyecto (planos/<id>.html), su índice, las imágenes para compartir
// (planos/img/<id>.png, con Playwright) y sitemap.xml. Sirven para que Google encuentre los proyectos
// («banco de trabajo medidas lista de la compra») y para que WhatsApp enseñe una vista previa con foto y precio.
// Uso: node tools/paginas.mjs            (páginas + sitemap + imágenes)
//      node tools/paginas.mjs --sin-img  (sin imágenes)
//      node tools/paginas.mjs --solo-guias (imágenes solo de las guías)
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { estadoVacio } from '../js/estado.js';
import { leerEnlace, hashActual } from '../js/enlace.js';
import { calcular } from '../js/calculo.js';
import { CATALOGO, GRUPOS, ficha, textoHoras, TEXTO_DIFICULTAD } from '../js/catalogo.js';
import { MATERIALES } from '../js/model.js';
import { FECHA_PRECIOS } from '../js/precios.js';
import { vista3D, dibujoTablero } from '../js/dibujo.js';
import { DISENOS, ORIGINALES, estadoDe } from './ejemplos-diseno.mjs';
import { guias } from './guias.mjs';

export const BASE = 'https://walfero.github.io/Despiece-autonomo/';
const raiz = new URL('..', import.meta.url).pathname;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const euros = n => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const eurosRedondo = n => Math.round(n).toLocaleString('es-ES') + ' €';
export const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cm = mm => String(Math.round(mm) / 10).replace('.', ',');

/** Todos los proyectos con página: el catálogo (menos «a medida») y los ejemplos del diseñador. */
export function proyectos() {
  const lista = CATALOGO.filter(c => c.plantilla !== 'medida').map(c => {
    const st = estadoVacio();
    const q = { t: c.plantilla, c: c.id };
    for (const [k, v] of Object.entries(c.params)) q[k === 'nombre' ? 'n' : k] = typeof v === 'boolean' ? (v ? 1 : 0) : v;
    leerEnlace(st, new URLSearchParams(q).toString());
    return { id: c.id, nombre: c.nombre, desc: c.desc, grupo: c.grupo, st };
  });
  for (const [titulo, desc, cat, piezas] of [...ORIGINALES, ...DISENOS])
    lista.push({ id: slug(titulo), nombre: titulo, desc, grupo: cat === 'exterior' || cat === 'taller' ? cat : 'casa', st: estadoDe(titulo, piezas), diseno: true });
  return lista.map(x => {
    const c = calcular(x.st), p = x.st.proyectos[x.st.plantilla];
    const barato = c.planes.find(pl => pl.tienda.id === c.tiendaBarata);
    return { ...x, c, p, barato, f: ficha(x.st.plantilla, p, c.diseno, barato), enlace: BASE + '#' + hashActual(x.st) };
  });
}

const medidasPieza = x => x.ancho ? `${cm(x.largo)} × ${cm(x.ancho)} cm` : `${cm(x.largo)} cm`;
const medidasTotales = cajas => {
  const ext = (k, d) => Math.max(...cajas.map(c => c[k] + c[d])) - Math.min(...cajas.map(c => c[k]));
  return [ext('x', 'dx'), ext('y', 'dy'), ext('z', 'dz')].map(v => Math.round(v / 10));
};

function cabeza({ titulo, desc, url, img, extra = '' }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Despiece">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#161614">
<link rel="icon" href="../icono.svg" type="image/svg+xml">
<link rel="stylesheet" href="planos.css">
${extra}</head>
<body>
<header class="cab"><a class="marca" href="../"><img src="../icono.svg" alt="" width="28" height="28"><b>Despiece</b></a><a class="cab-enl" href="./">Todos los planos</a></header>
<main>`;
}
const pie = `</main>
<footer class="pie"><p>Despiece calcula el despiece, el plano de corte y la lista de la compra de tu mueble con precios de Leroy Merlin, Obramat y Brico Depôt. Gratis y sin registrarte.</p>
<p><a href="../">Abrir la aplicación</a> · <a href="./">Todos los planos</a> · <a href="../#/legal">Privacidad y condiciones</a></p></footer>
</body>
</html>
`;

const minus = t => /^[A-ZÁÉÍÓÚ]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);

/** Preguntas y respuestas propias de cada plano, sacadas de su cálculo. */
function preguntasPlano(x) {
  const { c, barato, f } = x;
  const otras = [...c.planes].filter(pl => pl !== barato).sort((a, b) => a.total - b.total);
  const compra = barato.materiales.map(m => {
    const n = m.tableros ? m.tableros.length : (m.barras || []).length;
    if (!n) return null;
    return m.tableros ? `${n} ${n === 1 ? 'tablero' : 'tableros'} de ${minus(m.info.nombre.replace(/^Tablero de /, ''))}` : `${n} ${n === 1 ? 'listón' : 'listones'} de ${minus(m.info.nombre.replace(/^Listón /, ''))}`;
  }).filter(Boolean);
  const curvas = /redond|curv|arco|chafl/i.test(x.nombre);
  const sierra = f.herramientas.find(h => /sierra/i.test(h)) || (curvas ? 'Sierra de calar para las curvas' : null);
  const y = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0];
  return [
    [`${x.nombre}: ¿cuánto cuesta hacerlo tú mismo?`, `Unos ${eurosRedondo(c.minTotal)} en materiales en ${barato.tienda.nombre}, la tienda más barata para este plano.${otras.length ? ` En ${y(otras.map(pl => `${pl.tienda.nombre} sale por ${eurosRedondo(pl.total)}`))}.` : ''} Precios con IVA de ${FECHA_PRECIOS}.`],
    [`¿Qué madera hay que comprar?`, `${compra.length ? y(compra).charAt(0).toUpperCase() + y(compra).slice(1) : 'La que indica la lista de la compra'}, además de tornillos${c.diseno.herrajes.some(h => !/tornillo|cola/.test(h.material)) ? ' y herrajes' : ''}. El plano de corte dice cómo sacar cada pieza.`],
    [`¿Cuánto se tarda en hacerlo?`, `${textoHoras(f.horas)}, contando con que te corten las piezas en la tienda.${f.dificultad ? ` Dificultad: ${TEXTO_DIFICULTAD[f.dificultad].toLowerCase()}.` : ''}`],
    [`¿Se puede hacer sin sierra?`, sierra ? `En parte: pide los cortes rectos en la tienda. Para el resto necesitas ${sierra.charAt(0).toLowerCase() + sierra.slice(1)}.` : 'Sí: si pides los cortes en la tienda, solo necesitas taladro, sargentos y lija.'],
  ];
}

export function pagina(x, todos) {
  const { c, barato, f } = x;
  const nombreTienda = barato.tienda.nombre;
  const [an, fo, al] = medidasTotales(c.diseno.cajas);
  const url = `${BASE}planos/${x.id}.html`;
  const desc = `${x.desc} Plano de ${an}×${fo}×${al} cm con lista de piezas, plano de corte y compra en ${nombreTienda} por unos ${eurosRedondo(c.minTotal)}. Cambia las medidas gratis.`;
  const herramientas = f.herramientas;
  const pasos = c.diseno.pasos || [];
  const ld = {
    '@context': 'https://schema.org', '@type': 'HowTo', name: `Cómo hacer: ${x.nombre}`, description: x.desc,
    image: `${BASE}planos/img/${x.id}.png`,
    estimatedCost: { '@type': 'MonetaryAmount', currency: 'EUR', value: Math.round(c.minTotal) },
    totalTime: `PT${Math.round(f.horas * 60)}M`,
    supply: barato.lineas.map(l => ({ '@type': 'HowToSupply', name: l.nombre })),
    tool: herramientas.map(h => ({ '@type': 'HowToTool', name: h })),
    step: pasos.map((t, i) => ({ '@type': 'HowToStep', position: i + 1, text: t })),
  };
  const otros = todos.filter(o => o.id !== x.id && o.grupo === x.grupo).slice(0, 6);
  const preguntas = preguntasPlano(x);
  const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: preguntas.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  const miga = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Planos', item: `${BASE}planos/` },
    { '@type': 'ListItem', position: 2, name: x.nombre, item: url }] };
  return cabeza({ titulo: `Planos de ${x.nombre.charAt(0).toLowerCase() + x.nombre.slice(1)}: medidas, despiece y precio | Despiece`, desc, url, img: `${BASE}planos/img/${x.id}.png`,
    extra: [ld, faq, miga].map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>\n`).join('') }) + `
<article>
<p class="cat">${esc(GRUPOS.find(g => g[0] === x.grupo)?.[1] || '')}${x.diseno ? ' · Hecho con el diseñador' : ''}</p>
<h1>${esc(x.nombre)}</h1>
<p class="intro">${esc(x.desc)}</p>
<figure class="dib">${vista3D(c.diseno.cajas, { etiqueta: `Dibujo 3D: ${x.nombre}` })}</figure>
<ul class="cifras">
<li><b>${eurosRedondo(c.minTotal)}</b><span>en ${esc(nombreTienda)}</span></li>
<li><b>${an}×${fo}×${al}</b><span>cm (ancho, fondo, alto)</span></li>
<li><b>${esc(textoHoras(f.horas).replace(/ \(.*\)/, ''))}</b><span>de trabajo</span></li>
${f.dificultad ? `<li><b>${esc(TEXTO_DIFICULTAD[f.dificultad])}</b><span>dificultad</span></li>` : ''}
</ul>
<p class="cta"><a class="boton" href="${esc(x.enlace)}">Ajustar las medidas a mi hueco</a><small>Se recalculan las piezas, el plano de corte y el precio. Gratis, sin registrarte.</small></p>

<h2>Piezas y medidas</h2>
<table class="tabla"><thead><tr><th scope="col">Pieza</th><th scope="col">Material</th><th scope="col">Medida</th><th scope="col">Uds.</th></tr></thead><tbody>
${c.diseno.piezas.map(z => `<tr><td><span class="letra">${esc(z.id)}</span> ${esc(z.nombre)}</td><td>${esc(MATERIALES[z.material]?.nombre || z.material)}</td><td>${medidasPieza(z)}</td><td>${z.cantidad}</td></tr>`).join('\n')}
</tbody></table>
${c.diseno.herrajes.length ? `<p class="nota">Además: ${c.diseno.herrajes.map(h => `${h.cantidad} × ${esc(h.nombre)}`).join(', ')}.</p>` : ''}

<h2>Lista de la compra</h2>
<p>La más barata es <b>${esc(nombreTienda)}</b>. ${esc(barato.tienda.corte?.nota || '')}</p>
<table class="tabla"><thead><tr><th scope="col">Producto</th><th scope="col">Uds.</th><th scope="col">Precio</th></tr></thead><tbody>
${barato.lineas.map(l => `<tr><td>${esc(l.nombre)}${l.prod?.estado === 'estimado' ? ' <small>(aprox.)</small>' : ''}</td><td>${l.cantidad}</td><td>${euros(l.subtotal)}</td></tr>`).join('\n')}
${barato.costeCortes ? `<tr><td>Cortes en tienda</td><td></td><td>${euros(barato.costeCortes)}</td></tr>` : ''}
</tbody><tfoot><tr><th scope="row" colspan="2">Total</th><td><b>${euros(barato.total)}</b></td></tr></tfoot></table>
<ul class="tiendas">${[...c.planes].sort((a, b) => a.total - b.total).map(pl => `<li>${esc(pl.tienda.nombre)}: <b>${euros(pl.total)}</b></li>`).join('')}</ul>
<p class="nota">Precios con IVA consultados en ${esc(FECHA_PRECIOS)}. Son orientativos: compruébalos en la tienda antes de comprar. En la aplicación puedes corregir cualquier precio.</p>

<h2>Herramientas</h2>
<ul class="lista">${herramientas.map(h => `<li>${esc(h)}</li>`).join('')}</ul>

${pasos.length ? `<h2>Montaje paso a paso</h2>
<ol class="pasos">${pasos.map(t => `<li>${esc(t)}</li>`).join('\n')}</ol>` : ''}

<p class="cta"><a class="boton" href="${esc(x.enlace)}">Abrir el plano de corte</a><small>Con las piezas colocadas en cada tablero para pedir los cortes en la tienda.</small></p>
<h2>Preguntas frecuentes</h2>
${preguntas.map(([q, a]) => `<h3>${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n')}

<h2>Guías para hacerlo bien</h2>
<ul class="lista"><li><a href="cortar-madera-a-medida.html">Cómo pedir los cortes en la tienda</a></li><li><a href="tipos-de-tablero.html">Qué tablero elegir</a></li><li><a href="medidas-de-muebles.html">Medidas estándar de muebles</a></li><li><a href="uniones-con-tornillos.html">Cómo atornillar sin que se raje</a></li></ul>
${otros.length ? `<h2>Otros proyectos parecidos</h2>
<ul class="rel">${otros.map(o => `<li><a href="${o.id}.html">${esc(o.nombre)}</a> <span>desde ${eurosRedondo(o.c.minTotal)}</span></li>`).join('')}</ul>` : ''}
</article>` + pie;
}

export function indice(todos) {
  const desc = 'Planos gratis de muebles para hacer tú mismo: banco de trabajo, estanterías, mesas, cajoneras, jardineras… con medidas, lista de piezas, plano de corte y precio en Leroy Merlin, Obramat y Brico Depôt.';
  return cabeza({ titulo: 'Planos de muebles gratis con lista de la compra y precio | Despiece', desc, url: `${BASE}planos/`, img: `${BASE}planos/img/${todos[0].id}.png` }) + `
<h1>Planos de muebles para hacer tú mismo</h1>
<p class="intro">${esc(desc)} Elige uno y cambia las medidas: se recalcula todo.</p>
<p class="cta"><a class="boton" href="calculadora.html">¿Tienes ya tus piezas? Calculadora de cortes</a></p>
<h2>Guías</h2>
<ul class="lista">${guias(todos).map(g => `<li><a href="${g.id}.html">${esc(g.h1)}</a></li>`).join('')}</ul>
${GRUPOS.filter(g => todos.some(x => x.grupo === g[0])).map(([g, nombre]) => `<h2>${esc(nombre)}</h2>
<ul class="rejilla">${todos.filter(x => x.grupo === g).map(x => `<li><a href="${x.id}.html"><span class="mini">${vista3D(x.c.diseno.cajas, { decorativo: true })}</span><b>${esc(x.nombre)}</b><span>desde ${eurosRedondo(x.c.minTotal)}</span></a></li>`).join('\n')}</ul>`).join('\n')}
` + pie;
}

export function sitemap(todos, hoy = new Date().toISOString().slice(0, 10)) {
  const urls = [BASE, `${BASE}planos/`, `${BASE}planos/calculadora.html`, ...guias(todos).map(g => `${BASE}planos/${g.id}.html`), ...todos.map(x => `${BASE}planos/${x.id}.html`)];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `<url><loc>${u}</loc><lastmod>${hoy}</lastmod></url>`).join('\n')}
</urlset>
`;
}

/** El tablero de ejemplo más lleno de todos los proyectos (para enseñar cómo se reparten las piezas). */
function tableroEjemplo(todos) {
  let mejor = null;
  for (const x of todos) for (const m of x.barato.materiales) for (const t of m.tableros || [])
    if (!mejor || t.placements.length > mejor.t.placements.length) mejor = { x, m, t };
  return mejor;
}

/** Página de entrada para quien busca «calculadora de cortes de tablero» u «optimizador de cortes». */
export function calculadora(todos) {
  const { x, m, t } = tableroEjemplo(todos);
  const url = `${BASE}planos/calculadora.html`;
  const desc = 'Calculadora gratis de cortes de tablero: escribe tus piezas y te dice cuántos tableros comprar, cómo pedir los cortes en Leroy Merlin, Obramat o Brico Depôt y cuánto cuesta. Sin registrarte.';
  const ld = { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Despiece: calculadora de cortes de tablero', url,
    applicationCategory: 'DesignApplication', operatingSystem: 'Web', inLanguage: 'es', offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' }, description: desc };
  const enlace = BASE + '#t=medida';
  return cabeza({ titulo: 'Calculadora de cortes de tablero gratis, con lista de la compra y precio | Despiece', desc, url, img: `${BASE}planos/img/${x.id}.png`,
    extra: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` }) + `
<article>
<p class="cat">Herramienta gratis</p>
<h1>Calculadora de cortes de tablero</h1>
<p class="intro">Escribe las piezas de tu mueble con sus medidas. Despiece las coloca en tableros de verdad, te dice cuántos comprar y cuánto cuesta en cada tienda, y te prepara la lista para pedir los cortes en el mostrador.</p>
<p class="cta"><a class="boton" href="${esc(enlace)}">Abrir la calculadora</a><small>Funciona en el móvil, sin registrarte. Se guarda solo en tu teléfono.</small></p>
<figure class="dib dib--plano">${dibujoTablero(m.sheet, t.placements)}<figcaption>Así reparte las piezas de «${esc(x.nombre)}» en un tablero de ${esc(m.info.nombre.toLowerCase())} de ${cm(m.sheet.w)}×${cm(m.sheet.h)} cm: ${t.placements.length} piezas en uno.</figcaption></figure>

<h2>Cómo funciona</h2>
<ol class="pasos">
<li>Escribe cada pieza: nombre, material, largo, ancho y cuántas. O parte de uno de los <a href="./">planos de muebles</a> y cambia las medidas.</li>
<li>La calculadora prueba cómo caben en tableros de 244×122 cm (o en listones si son de madera maciza), contando los 4 mm que se lleva cada corte de sierra.</li>
<li>Compara el total en Leroy Merlin, Obramat y Brico Depôt, con IVA, y te dice cuál sale más barata.</li>
<li>Te da la lista de cortes para el mostrador y avisa de las piezas de menos de 23 cm, que en tienda no suelen cortar.</li>
</ol>

<h2>Qué tiene en cuenta</h2>
<ul class="lista">
<li>El grosor de la sierra entre pieza y pieza.</li>
<li>El sentido de la veta cuando importa (puertas, frentes, baldas vistas).</li>
<li>Los retales que ya tengas en casa: si una pieza cabe en uno, no la compra.</li>
<li>Cantos, tornillos, bisagras, guías y cola, según el mueble.</li>
<li>El peso y el largo de lo que vas a cargar, para saber si cabe en tu coche.</li>
</ul>

<h2>Precios</h2>
<p>Precios con IVA consultados en ${esc(FECHA_PRECIOS)}. Son orientativos y puedes corregir cualquiera en la app: cuando lo haces, nos ayudas a actualizarlo para todos.</p>

<p class="cta"><a class="boton" href="${esc(enlace)}">Calcular mis cortes</a><small>¿Aún no tienes las medidas? Mira los <a href="./">planos de muebles</a> con todo calculado.</small></p>
</article>` + pie;
}

/** Página de una guía, con preguntas frecuentes (FAQPage) y miga de pan para Google. */
export function paginaGuia(g, todos) {
  const url = `${BASE}planos/${g.id}.html`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: g.h1, description: g.desc, inLanguage: 'es', url,
      image: `${BASE}planos/img/guia-${g.id}.png`, publisher: { '@type': 'Organization', name: 'Despiece', url: BASE } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: g.preguntas.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Planos', item: `${BASE}planos/` }, { '@type': 'ListItem', position: 2, name: g.h1, item: url }] },
  ];
  const otras = guias(todos).filter(o => o.id !== g.id);
  return cabeza({ titulo: `${g.titulo} | Despiece`, desc: g.desc, url, img: `${BASE}planos/img/guia-${g.id}.png`,
    extra: ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>\n`).join('') }) + `
<article>
<p class="cat">Guía</p>
<h1>${esc(g.h1)}</h1>
${g.cuerpo}

<h2>Preguntas frecuentes</h2>
${g.preguntas.map(([q, a]) => `<h3>${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n')}

<p class="cta"><a class="boton" href="calculadora.html">Calcular mis cortes y el precio</a><small>Gratis y sin registrarte. O elige uno de los <a href="./">planos de muebles</a>.</small></p>
<h2>Otras guías</h2>
<ul class="rel">${otras.map(o => `<li><a href="${o.id}.html">${esc(o.h1)}</a></li>`).join('')}</ul>
</article>` + pie;
}

/** Tarjeta 1200×630 para la vista previa de WhatsApp y redes. */
function tarjeta(x) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{margin:0;width:1200px;height:630px;background:#161614;color:#ebe8e0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;overflow:hidden}
.izq{flex:0 0 560px;padding:56px;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box}
.marca{font:700 30px/1 system-ui;letter-spacing:-.5px}.marca i{display:inline-block;width:14px;height:14px;background:#f2c12e;margin-right:10px}
h1{font-size:${x.nombre.length > 30 ? 52 : 64}px;line-height:1.02;margin:0;letter-spacing:-1.5px}
.precio{font:800 88px/1 system-ui;color:#f2c12e;letter-spacing:-2px}.precio small{display:block;font:500 24px/1.3 ui-monospace,monospace;color:#b8b4a8;letter-spacing:0;margin-top:10px}
.der{flex:1;background-color:#ebe8e0;background-image:linear-gradient(#d9d5ca 1px,transparent 1px),linear-gradient(90deg,#d9d5ca 1px,transparent 1px);background-size:28px 28px;display:flex;align-items:center;justify-content:center;padding:30px}
.der svg{width:100%;height:100%}
</style></head><body><div class="izq"><div class="marca"><i></i>Despiece</div><h1>${esc(x.nombre)}</h1>
<div class="precio">${eurosRedondo(x.c.minTotal)}<small>despiece · plano de corte · compra</small></div></div>
<div class="der">${vista3D(x.c.diseno.cajas, { decorativo: true })}</div></body></html>`;
}

// Mueble que ilustra la tarjeta de cada guía.
const FOTO_GUIA = { 'tipos-de-tablero': 'libreria', 'cortar-madera-a-medida': 'cajonera', 'medidas-de-muebles': 'mesa-comedor',
  'cuanto-cuesta-hacer-un-mueble': 'banco-ruedas', 'herramientas-basicas-carpinteria': 'caja-herramientas', 'como-poner-canto-melamina': 'zapatero',
  'barnizar-pintar-o-lasur': 'mesita-auxiliar-redonda', 'uniones-con-tornillos': 'banco-fijo', 'como-hacer-un-armario-a-medida': 'armario-garaje',
  'como-colgar-estanterias-en-la-pared': 'estanteria-de-pared-con-chaflanes', 'madera-para-exterior': 'banco-de-jardin-con-respaldo-en-curva' };

/** Tarjeta 1200×630 de una guía: su título y el dibujo de un mueble relacionado. */
function tarjetaGuia(g, todos) {
  const x = todos.find(o => o.id === FOTO_GUIA[g.id]) || todos[0];
  return tarjeta({ ...x, nombre: g.h1 }).replace(/<div class="precio">[\s\S]*?<\/small><\/div>/, '<div class="precio" style="font-size:56px">Guía<small>planos · medidas · precios</small></div>');
}

async function imagenes(todos, soloGuias = false) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const nav = await chromium.launch();
  const pag = await nav.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const g of guias(todos)) {
    await pag.setContent(tarjetaGuia(g, todos));
    await pag.screenshot({ path: `${raiz}planos/img/guia-${g.id}.png`, type: 'png' });
  }
  if (!soloGuias) for (const x of todos) {
    await pag.setContent(tarjeta(x));
    await pag.screenshot({ path: `${raiz}planos/img/${x.id}.png`, type: 'png' });
  }
  await nav.close();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const todos = proyectos();
  if (new Set(todos.map(x => x.id)).size !== todos.length) throw new Error('ids repetidos en las páginas');
  mkdirSync(`${raiz}planos/img`, { recursive: true });
  for (const x of todos) writeFileSync(`${raiz}planos/${x.id}.html`, pagina(x, todos));
  writeFileSync(`${raiz}planos/index.html`, indice(todos));
  writeFileSync(`${raiz}planos/calculadora.html`, calculadora(todos));
  for (const g of guias(todos)) writeFileSync(`${raiz}planos/${g.id}.html`, paginaGuia(g, todos));
  writeFileSync(`${raiz}sitemap.xml`, sitemap(todos));
  if (!process.argv.includes('--sin-img')) await imagenes(todos, process.argv.includes('--solo-guias'));
  console.log(`${todos.length} páginas en planos/`);
}
