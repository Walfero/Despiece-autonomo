// Guías para quien busca en Google antes de tener un proyecto («tipos de tablero», «cortar madera a medida»,
// «medidas de muebles», «cuánto cuesta hacer un mueble»). Cada guía enlaza a los planos y a la calculadora,
// y sus datos (precios, proyectos) salen de la app, así que se actualizan solas al regenerar.
import { MATERIALES } from '../js/model.js';
import { PRODUCTOS, TIENDAS, FECHA_PRECIOS } from '../js/precios.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const euros = n => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const eurosRedondo = n => Math.round(n).toLocaleString('es-ES') + ' €';

/** Proyectos que usan un material, para enlazarlos desde la guía. */
const usan = (todos, mat) => todos.filter(x => x.c.diseno.piezas.some(z => z.material === mat));
const enlaces = lista => lista.slice(0, 6).map(o => `<a href="${o.id}.html">${esc(o.nombre.toLowerCase())}</a>`).join(', ');

const DATOS_TABLERO = [
  ['mel16', 'Melamina', 'Aglomerado recubierto de una lámina plástica, casi siempre blanca. Es el tablero de los muebles de cocina y de los armarios de tienda.',
    'Barata, lisa, no hay que pintarla ni barnizarla y se limpia con un trapo.', 'Los cortes dejan el aglomerado a la vista: hay que pegar canto. Se astilla al cortar si la sierra no es fina, y el agua la hincha.',
    'Armarios, cajoneras, estanterías de interior y muebles de lavadero.'],
  ['ply18', 'Contrachapado', 'Chapas finas de madera pegadas con la veta cruzada. Con 18 mm es el tablero más resistente de esta lista.',
    'Aguanta mucho peso sin combarse, sujeta bien los tornillos y tiene aspecto de madera.', 'Es de los más caros y el canto deja ver las capas (a mucha gente le gusta así).',
    'Bancos de trabajo, mesas, baldas que cargan peso y muebles infantiles.'],
  ['mdf16', 'MDF (DM)', 'Fibra de madera prensada, muy densa y uniforme. Por dentro y por fuera es igual.',
    'Superficie perfecta para pintar, se fresa y se curva bien, y no tiene veta ni nudos.', 'Pesa mucho, el polvo al cortarlo es muy fino (usa mascarilla) y con humedad se hincha. Los tornillos en el canto necesitan taladro previo.',
    'Muebles pintados, puertas, cabeceros y frentes de cajón.'],
  ['pino18', 'Pino macizo (alistonado)', 'Listones de pino macizo pegados por el canto. Se vende en tableros más estrechos, de 40 a 60 cm.',
    'Es madera de verdad: se lija, se tiñe y se barniza, y queda muy bonita.', 'Se mueve con la humedad, tiene nudos y las piezas tienen que seguir la veta, lo que gasta más tablero.',
    'Mesitas, bancos, librerías y muebles que se ven.'],
  ['osb15', 'OSB', 'Virutas grandes de madera prensadas con cola. Se reconoce por su aspecto de astillas.',
    'Es el más barato por metro cuadrado y es bastante resistente.', 'Superficie rugosa, suelta astillas y no queda fino. Mejor para lo que no se ve.',
    'Baldas de garaje, paneles de herramientas, traseras y bases de banco.'],
];

/** Precio por m² de un tablero en cada tienda, a partir de los productos de la app. */
function preciosTablero(mat) {
  return TIENDAS.map(t => {
    const p = PRODUCTOS[mat]?.[t.id];
    if (!p || !p.largo || !p.ancho) return null;
    return { tienda: t.nombre, nombre: p.nombre, precio: p.precio, m2: p.precio / (p.largo * p.ancho / 1e6), estimado: p.estado === 'estimado' };
  }).filter(Boolean);
}

function tiposDeTablero(todos) {
  const filas = DATOS_TABLERO.map(([mat, nombre]) => {
    const ps = preciosTablero(mat);
    return { mat, nombre, min: Math.min(...ps.map(p => p.m2)), grosor: MATERIALES[mat].grosor, kg: MATERIALES[mat].kgm2 };
  });
  const masBarato = [...filas].sort((a, b) => a.min - b.min)[0];
  return {
    id: 'tipos-de-tablero',
    titulo: 'Tipos de tablero para muebles: melamina, contrachapado, MDF, OSB y pino',
    h1: 'Tipos de tablero para hacer muebles',
    desc: `Qué tablero elegir para tu mueble: diferencias entre melamina, contrachapado, MDF, OSB y pino macizo, para qué sirve cada uno y cuánto cuesta el m² en Leroy Merlin, Obramat y Brico Depôt (${FECHA_PRECIOS}).`,
    preguntas: [
      ['¿Qué tablero es más resistente para hacer muebles?', 'El contrachapado de 18 mm: sus chapas cruzadas aguantan peso sin combarse y sujetan bien los tornillos. Es el que se usa en bancos de trabajo y baldas que cargan mucho.'],
      ['¿Qué tablero es más barato?', `El ${masBarato.nombre}, desde unos ${euros(masBarato.min)} el m² en las tiendas que comparamos.`],
      ['¿Qué diferencia hay entre MDF y aglomerado?', 'El MDF es fibra fina muy prensada: liso por dentro y por fuera, ideal para pintar. El aglomerado es de virutas más gruesas y se vende casi siempre recubierto de melamina.'],
    ],
    cuerpo: `
<p class="intro">Elegir bien el tablero cambia el precio, el peso y lo que dura el mueble. Esta es la diferencia entre los cinco que más se usan en casa, con su precio por metro cuadrado en las tres grandes tiendas.</p>

<h2>Comparativa rápida</h2>
<table class="tabla tabla--texto"><thead><tr><th scope="col">Tablero</th><th scope="col">Grosor</th><th scope="col">Peso</th><th scope="col">Desde</th></tr></thead><tbody>
${filas.map(f => `<tr><td><a href="#${f.mat}">${esc(f.nombre)}</a></td><td>${f.grosor} mm</td><td>${String(f.kg).replace('.', ',')} kg/m²</td><td>${euros(f.min)}/m²</td></tr>`).join('\n')}
</tbody></table>
<p class="nota">Precio por m² del tablero más barato de cada tipo entre Leroy Merlin, Obramat y Brico Depôt, con IVA, consultado en ${esc(FECHA_PRECIOS)}. Algunos son aproximados: compruébalos en tienda.</p>

${DATOS_TABLERO.map(([mat, nombre, que, pro, contra, uso]) => {
  const ps = preciosTablero(mat), lista = usan(todos, mat);
  return `<h2 id="${mat}">${esc(nombre)}</h2>
<p>${esc(que)}</p>
<ul class="lista"><li><b>A favor:</b> ${esc(pro)}</li><li><b>En contra:</b> ${esc(contra)}</li><li><b>Para:</b> ${esc(uso)}</li></ul>
${ps.length ? `<table class="tabla"><thead><tr><th scope="col">Tienda</th><th scope="col">Tablero</th><th scope="col">Precio</th></tr></thead><tbody>
${ps.map(p => `<tr><td>${esc(p.tienda)}</td><td>${esc(p.nombre)}${p.estimado ? ' <small>(aprox.)</small>' : ''}</td><td>${euros(p.precio)}</td></tr>`).join('\n')}
</tbody></table>` : ''}
${lista.length ? `<p>Planos que lo usan: ${enlaces(lista)}.</p>` : ''}`;
}).join('\n\n')}

<h2>¿Cuántos tableros necesito?</h2>
<p>Depende de cómo quepan las piezas: no basta con sumar superficies, porque cada corte se lleva unos 4 mm y los trozos sobrantes muchas veces no sirven. La <a href="calculadora.html">calculadora de cortes</a> coloca tus piezas en tableros de verdad y te dice cuántos comprar y dónde sale más barato.</p>`,
  };
}

function cortarAMedida(todos) {
  const leroy = TIENDAS.find(t => t.id === 'leroy');
  return {
    id: 'cortar-madera-a-medida',
    titulo: 'Cortar madera a medida en Leroy Merlin, Obramat o Brico Depôt: cómo pedirlo',
    h1: 'Cómo pedir los cortes de madera en la tienda',
    desc: 'Cómo pedir los cortes de tablero en la tienda sin errores: qué llevar apuntado, medida mínima, orden de los cortes, grosor de la sierra y cuántos tableros comprar. Con plano de corte gratis.',
    preguntas: [
      ['¿Leroy Merlin corta la madera gratis?', `Según su web, ${leroy.corte.nota.charAt(0).toLowerCase() + leroy.corte.nota.slice(1)} Las condiciones pueden cambiar por tienda: pregúntalo en el mostrador.`],
      ['¿Cuál es la pieza más pequeña que cortan en tienda?', 'En Leroy Merlin, 23×23 cm. Las piezas más pequeñas córtalas en casa a partir de un trozo más grande.'],
      ['¿Cuánta madera se pierde en cada corte?', 'Lo que mide el grosor de la hoja de sierra, unos 3 o 4 mm por corte. Con muchas piezas se nota: cuéntalo al calcular los tableros.'],
    ],
    cuerpo: `
<p class="intro">Casi todos los muebles de tablero se pueden hacer sin sierra en casa: compras el tablero y te lo cortan en la tienda. Sale bien si llegas con la lista clara. Esto es lo que conviene saber.</p>

<h2>Lo que cada tienda dice del corte</h2>
<ul class="lista">
${TIENDAS.map(t => `<li><b>${esc(t.nombre)}:</b> ${esc(t.corte.nota)}${t.corte.url ? ` <a href="${esc(t.corte.url)}" rel="nofollow noopener">Ver en su web</a>.` : ''}</li>`).join('\n')}
</ul>
<p class="nota">Consultado en ${esc(FECHA_PRECIOS)}. Cambia por tienda: confírmalo antes de ir.</p>

<h2>Antes de ir: tu lista de cortes</h2>
<ol class="pasos">
<li>Apunta cada pieza con largo × ancho en milímetros, cuántas necesitas y de qué tablero. Indica el sentido de la veta si el tablero la tiene.</li>
<li>Calcula cuántos tableros comprar teniendo en cuenta los 3 o 4 mm de cada corte. Un tablero estándar mide 244×122 cm.</li>
<li>Dibuja dónde va cada pieza en cada tablero: en el mostrador lo entenderán a la primera.</li>
<li>Marca las piezas de menos de 23 cm: pide una tira más grande y córtalas en casa.</li>
</ol>
<p>La <a href="calculadora.html">calculadora de cortes</a> hace estos cuatro pasos sola: escribes las piezas y te da el plano de cada tablero, listo para enseñarlo en el móvil.</p>

<h2>En el mostrador</h2>
<ul class="lista">
<li>Los cortes largos van primero: el tablero se parte en tiras y luego cada tira en piezas.</li>
<li>Pide que corten seguidas las piezas iguales, sin mover el tope: así salen exactas.</li>
<li>Mide la primera pieza antes de que sigan. Un error de 2 mm se repite en todas.</li>
<li>Lleva una manta o cartones para el coche: los cantos recién cortados se marcan con facilidad.</li>
</ul>

<h2>Planos con los cortes ya calculados</h2>
<p>Si aún no tienes las medidas, empieza por un plano: cada uno trae su lista de piezas y su plano de corte. Por ejemplo, ${enlaces(todos.filter(x => x.c.diseno.piezas.some(z => MATERIALES[z.material]?.tipo === 'tablero')))}.</p>`,
  };
}

// Medidas habituales (ergonomía y lo que venden las tiendas).
const MEDIDAS = [
  ['Mesa de comedor', 'Alto 74–76 cm. 60 cm de ancho por comensal y 80–90 cm de fondo.', ['mesa-comedor']],
  ['Escritorio', 'Alto 72–75 cm, fondo 60–70 cm y al menos 100 cm de ancho para trabajar con portátil y papeles.', ['escritorio']],
  ['Mesa de centro', 'Alto 40–45 cm, a la altura del asiento del sofá o un poco más baja, y a unos 40 cm del sofá.', ['mesa-centro', 'mesa-de-centro-con-esquinas-redondas']],
  ['Mesita de noche', 'Alto 50–65 cm: igual que el colchón o hasta 10 cm más. Fondo 35–45 cm.', ['mesita']],
  ['Banco de trabajo', 'Alto 85–95 cm: a la altura de tu muñeca con el brazo estirado hacia abajo. Fondo 60–90 cm.', ['banco-ruedas', 'banco-fijo']],
  ['Estantería de libros', 'Fondo 25–30 cm, 30–35 cm entre baldas, y baldas de 16–18 mm de no más de 80–90 cm de largo para que no se comben.', ['libreria', 'estanteria-de-pared-con-chaflanes']],
  ['Estantería de garaje', 'Fondo 40–50 cm para cajas, 40 cm o más entre baldas y la de abajo a unos 10 cm del suelo.', ['estanteria-garaje']],
  ['Banco para sentarse', 'Asiento a 43–47 cm del suelo y 35–45 cm de fondo.', ['banco-de-entrada-con-zapatero', 'banco-de-jardin-con-respaldo-en-curva']],
  ['Zapatero', 'Fondo 30–35 cm y 15–20 cm entre baldas (para botas, 40 cm o más).', ['zapatero']],
  ['Mueble de televisión', 'Alto 40–60 cm para que el centro de la pantalla quede a la altura de los ojos sentado. Fondo 40–45 cm.', ['mueble-tv']],
  ['Jardinera o huerto alto', '20–30 cm de tierra para flores y aromáticas, 40 cm o más para hortalizas. Huerto alto: 80–90 cm para trabajar de pie.', ['jardinera', 'huerto']],
  ['Cabecero de cama', 'El ancho del colchón más 10–20 cm, y de 100 a 130 cm de alto desde el suelo.', ['cabecero-de-cama-de-150-con-curva']],
];

function medidasDeMuebles(todos) {
  const porId = Object.fromEntries(todos.map(x => [x.id, x]));
  return {
    id: 'medidas-de-muebles',
    titulo: 'Medidas estándar de muebles: mesa, escritorio, estantería, banco y más',
    h1: 'Medidas estándar de muebles',
    desc: 'Las medidas habituales de cada mueble para hacerlo tú mismo: altura de mesa y escritorio, fondo de estantería, altura de banco de trabajo, mesita de noche, zapatero y más, con planos gratis para cada uno.',
    preguntas: [
      ['¿Qué altura tiene una mesa de comedor?', 'Entre 74 y 76 cm. Con sillas de asiento a 45 cm deja unos 30 cm para las piernas.'],
      ['¿Qué altura debe tener un banco de trabajo?', 'Entre 85 y 95 cm. Una regla fácil: la altura de tu muñeca con el brazo estirado hacia abajo.'],
      ['¿Qué fondo tiene una estantería de libros?', 'Entre 25 y 30 cm basta para casi todos los libros. Para cajas o archivadores, 35–40 cm.'],
    ],
    cuerpo: `
<p class="intro">Si vas a hacer un mueble, empieza por las medidas que se usan siempre: están pensadas para el cuerpo y para lo que vas a guardar. Aquí tienes las de los muebles más comunes, y para cada uno un plano gratis que puedes ajustar a tu hueco.</p>

<table class="tabla tabla--texto tabla--larga"><thead><tr><th scope="col">Mueble</th><th scope="col">Medidas habituales</th></tr></thead><tbody>
${MEDIDAS.map(([m, txt, ids]) => {
  const pl = ids.map(i => porId[i]).filter(Boolean);
  return `<tr><td><b>${esc(m)}</b></td><td>${esc(txt)}${pl.length ? `<br><small>Plano: ${pl.map(o => `<a href="${o.id}.html">${esc(o.nombre)}</a>`).join(' · ')}</small>` : ''}</td></tr>`;
}).join('\n')}
</tbody></table>

<h2>Grosor del tablero y largo de las baldas</h2>
<p>Una balda de melamina de 16 mm empieza a combarse con libros a partir de unos 80 cm de largo; una de contrachapado de 18 mm aguanta algo más. Si necesitas más largo, pon un apoyo en medio o un listón debajo del frente. Más en la guía de <a href="tipos-de-tablero.html">tipos de tablero</a>.</p>

<h2>De las medidas a la lista de la compra</h2>
<p>Con las medidas exteriores decididas, cada plano calcula solo las piezas, cuántos tableros y listones comprar y cuánto cuesta en Leroy Merlin, Obramat y Brico Depôt. Si ya tienes tus piezas, usa la <a href="calculadora.html">calculadora de cortes</a>.</p>`,
  };
}

function cuantoCuesta(todos) {
  const orden = [...todos].sort((a, b) => a.c.minTotal - b.c.minTotal);
  const barato = orden[0], caro = orden[orden.length - 1];
  const n = {};
  for (const x of todos) n[x.barato.tienda.nombre] = (n[x.barato.tienda.nombre] || 0) + 1;
  const reparto = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([t, k]) => `${t} en ${k}`).join(', ');
  return {
    id: 'cuanto-cuesta-hacer-un-mueble',
    titulo: 'Cuánto cuesta hacer un mueble tú mismo: precio de los materiales',
    h1: 'Cuánto cuesta hacer un mueble tú mismo',
    desc: `Lo que cuestan los materiales de ${todos.length} muebles para hacer tú mismo, de ${eurosRedondo(barato.c.minTotal)} a ${eurosRedondo(caro.c.minTotal)}, con la tienda más barata para cada uno (Leroy Merlin, Obramat o Brico Depôt). Precios de ${FECHA_PRECIOS}.`,
    preguntas: [
      ['¿Sale más barato hacer un mueble que comprarlo?', 'Un mueble sencillo de melamina suele costar parecido a uno de tienda barata. Donde se ahorra de verdad es en muebles a medida, de madera maciza o de contrachapado, que en tienda cuestan bastante más.'],
      ['¿Qué tienda es más barata para comprar madera?', `Depende del mueble. En estos ${todos.length} planos sale más barata ${reparto}.`],
    ],
    cuerpo: `
<p class="intro">Estos son los precios de los materiales de cada plano, con tornillos, herrajes, cantos y acabado incluidos, en la tienda más barata de las tres. No incluyen herramientas.</p>

<table class="tabla"><thead><tr><th scope="col">Mueble</th><th scope="col">Tienda</th><th scope="col">Materiales</th></tr></thead><tbody>
${orden.map(x => `<tr><td><a href="${x.id}.html">${esc(x.nombre)}</a></td><td><small>${esc(x.barato.tienda.nombre)}</small></td><td><b>${eurosRedondo(x.c.minTotal)}</b></td></tr>`).join('\n')}
</tbody></table>
<p class="nota">Precios con IVA consultados en ${esc(FECHA_PRECIOS)}. Son orientativos: algunos están aproximados y cambian por tienda y provincia.</p>

<h2>Qué hace subir el precio</h2>
<ul class="lista">
<li><b>El tablero:</b> el contrachapado y el pino macizo cuestan bastante más que la melamina o el OSB. Mira la <a href="tipos-de-tablero.html">comparativa de tableros</a>.</li>
<li><b>Los tableros mal aprovechados:</b> si sobra medio tablero, lo pagas entero. Ajustar unos centímetros a veces ahorra uno.</li>
<li><b>Los herrajes:</b> guías de cajón, bisagras y ruedas pueden ser una parte grande del total.</li>
<li><b>El acabado:</b> barniz, lasur o pintura.</li>
</ul>

<h2>Calcula el tuyo</h2>
<p>Abre cualquier plano y cambia las medidas: el precio se recalcula al momento en las tres tiendas. Si ya tienes tus piezas, la <a href="calculadora.html">calculadora de cortes</a> te da el total.</p>`,
  };
}

/** Todas las guías: [{ id, titulo, h1, desc, preguntas, cuerpo }]. */
export function guias(todos) {
  return [tiposDeTablero(todos), cortarAMedida(todos), medidasDeMuebles(todos), cuantoCuesta(todos)];
}
