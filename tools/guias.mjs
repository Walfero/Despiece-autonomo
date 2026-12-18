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

/** «de X a Y €» con el precio de un producto en las tres tiendas. */
function rango(mat) {
  const ps = TIENDAS.map(t => PRODUCTOS[mat]?.[t.id]?.precio).filter(Boolean);
  const a = Math.min(...ps), b = Math.max(...ps);
  return a === b ? euros(a) : `${euros(a)} a ${euros(b)}`;
}
const conHerraje = (todos, mat) => todos.filter(x => x.c.diseno.herrajes.some(h => h.material === mat));

function herramientasBasicas(todos) {
  const cuenta = new Map();
  for (const x of todos) for (const h of x.f.herramientas) cuenta.set(h, (cuenta.get(h) || 0) + 1);
  const filas = [...cuenta].sort((a, b) => b[1] - a[1]);
  const sinSierra = todos.filter(x => !x.f.herramientas.some(h => /sierra/i.test(h)));
  return {
    id: 'herramientas-basicas-carpinteria',
    titulo: 'Herramientas básicas para empezar en carpintería (sin taller)',
    h1: 'Herramientas para empezar a hacer muebles',
    desc: `Qué herramientas necesitas de verdad para hacer tus primeros muebles en casa: las cinco básicas, cuáles puedes dejar para después y en cuántos de nuestros ${todos.length} planos hace falta cada una.`,
    preguntas: [
      ['¿Necesito una sierra para hacer muebles?', `No siempre. Si pides los cortes en la tienda, ${sinSierra.length} de nuestros ${todos.length} planos se hacen sin sierra. Una sierra de calar sirve para los cortes pequeños y las curvas.`],
      ['¿Qué herramienta comprar primero?', 'Un taladro atornillador de batería. Con él taladras, avellanas y atornillas, que es casi todo el montaje de un mueble de tablero.'],
      ['¿Para qué sirven los sargentos?', 'Sujetan las piezas mientras taladras o mientras seca la cola. Con dos sargentos montas una caja tú solo sin que se te mueva.'],
    ],
    cuerpo: `
<p class="intro">Para hacer un mueble de tablero no hace falta un taller. Si te cortan las piezas en la tienda, con cinco herramientas montas casi cualquier cosa. Esta es la lista, ordenada por cuántos de nuestros planos la necesitan.</p>

<h2>Lo que piden nuestros ${todos.length} planos</h2>
<table class="tabla tabla--texto"><thead><tr><th scope="col">Herramienta</th><th scope="col">Planos</th></tr></thead><tbody>
${filas.map(([h, n]) => `<tr><td>${esc(h)}</td><td>${n} de ${todos.length}</td></tr>`).join('\n')}
</tbody></table>

<h2>Las cinco básicas</h2>
<ul class="lista">
<li><b>Taladro atornillador de batería.</b> El de 18 V con dos baterías es el más versátil. Con embrague para no pasar los tornillos.</li>
<li><b>Brocas de madera y avellanador.</b> Brocas de 3, 4 y 5 mm para el agujero guía y un avellanador para que la cabeza del tornillo quede enrasada.</li>
<li><b>Metro, lápiz y escuadra.</b> Una escuadra de carpintero de 30 cm para marcar y comprobar que todo queda a 90°.</li>
<li><b>Dos sargentos.</b> De 30 cm o más de apertura. Son tu segunda mano.</li>
<li><b>Lija de grano 120.</b> Para matar cantos y quitar astillas. Un taco de corcho ayuda a lijar plano.</li>
</ul>

<h2>Lo que puedes dejar para después</h2>
<ul class="lista">
<li><b>Sierra de calar:</b> para curvas y piezas de menos de 23 cm, que en tienda no cortan.</li>
<li><b>Broca Forstner de 35 mm:</b> solo si el mueble lleva puertas con bisagra de cazoleta.</li>
<li><b>Lijadora orbital:</b> ahorra mucho tiempo si vas a barnizar o pintar madera.</li>
<li><b>Sierra circular:</b> cuando quieras cortar tú los tableros. Con una guía recta corta tan bien como la tienda.</li>
</ul>

<h2>Empieza por un plano fácil</h2>
<p>Estos se hacen con las básicas: ${enlaces([...new Set(sinSierra.filter(x => x.f.dificultad === 1).concat(sinSierra))])}. Si tienes dudas con los tornillos, mira <a href="uniones-con-tornillos.html">cómo atornillar madera sin que se raje</a>.</p>`,
  };
}

function cantoMelamina(todos) {
  const lista = conHerraje(todos, 'canto');
  return {
    id: 'como-poner-canto-melamina',
    titulo: 'Cómo poner canto a la melamina con la plancha (canto preencolado)',
    h1: 'Cómo poner canto a la melamina',
    desc: `Cómo pegar canto preencolado a un tablero de melamina con una plancha de casa, cortar lo que sobra y dejarlo limpio. Cuánto canto comprar y cuánto cuesta el rollo (${rango('canto')}).`,
    preguntas: [
      ['¿Se puede poner canto con una plancha de ropa?', 'Sí. El canto preencolado lleva una cola que se funde con el calor: plancha sin vapor, a temperatura media-alta, y presiona con un trapo mientras se enfría.'],
      ['¿Cuánto canto necesito?', 'Suma el largo de todos los lados que se ven y añade un 10 % para recortes. La app lo calcula sola para cada mueble.'],
      ['¿Qué hago si el canto se despega?', 'Vuelve a pasar la plancha caliente y presiona con un taco de madera hasta que se enfríe. Si no agarra, usa cola de contacto.'],
    ],
    cuerpo: `
<p class="intro">Al cortar la melamina queda a la vista el aglomerado de dentro. El canto lo tapa, protege el tablero de la humedad y hace que el mueble parezca de tienda. Con canto preencolado y una plancha se hace en casa sin herramientas especiales.</p>

<h2>Qué necesitas</h2>
<ul class="lista">
<li>Canto preencolado del mismo color y 22 mm de ancho para tablero de 16 o 19 mm. Un rollo de 5 m cuesta de ${rango('canto')}.</li>
<li>Una plancha sin vapor y un trapo de algodón.</li>
<li>Un cúter o una cuchilla de cortar canto, y una lima fina o lija de grano 180.</li>
<li>Un taco de madera para presionar.</li>
</ul>

<h2>Paso a paso</h2>
<ol class="pasos">
<li>Limpia el canto del tablero: sin polvo ni astillas. Si la tienda lo dejó áspero, pasa la lija.</li>
<li>Corta un trozo de canto 2 cm más largo que el lado.</li>
<li>Pon la pieza de lado, sujeta con un sargento, y coloca el canto centrado, con la cola hacia el tablero.</li>
<li>Pasa la plancha despacio con el trapo en medio, de un extremo a otro. Justo detrás, presiona con el taco.</li>
<li>Deja enfriar un minuto. Corta los sobrantes de las puntas con el cúter, apoyando la hoja en el tablero.</li>
<li>Recorta lo que sobresale por los lados con la cuchilla y repasa la arista con la lima en ángulo, siempre hacia el tablero.</li>
</ol>

<h2>Qué lados llevan canto</h2>
<p>Solo los que se ven. Los cantos que van contra la pared o tapados por otra pieza no hace falta cubrirlos. En cada plano de melamina la lista de piezas te dice qué lados llevan canto. Por ejemplo: ${enlaces(lista)}.</p>
<p>¿Dudas entre melamina y otro tablero? Mira la guía de <a href="tipos-de-tablero.html">tipos de tablero</a>.</p>`,
  };
}

function acabados(todos) {
  const exterior = todos.filter(x => x.grupo === 'exterior');
  return {
    id: 'barnizar-pintar-o-lasur',
    titulo: 'Barniz, lasur o pintura: cómo acabar un mueble de madera',
    h1: 'Barnizar, pintar o lasur: qué acabado elegir',
    desc: `Qué acabado dar a tu mueble de madera: barniz al agua para interior, lasur para exterior o esmalte para pintar. Cómo aplicarlo, cuántas manos y cuánto cuesta (${FECHA_PRECIOS}).`,
    preguntas: [
      ['¿Qué diferencia hay entre barniz y lasur?', 'El barniz forma una capa que protege del roce: es para interior. El lasur penetra en la madera y deja que respire: es para exterior, porque no se cuartea con el sol ni la lluvia.'],
      ['¿Cuántas manos de barniz hay que dar?', 'Dos o tres. Lija suave con grano 240 entre mano y mano para quitar el pelo que levanta la madera.'],
      ['¿Se puede pintar el MDF directamente?', 'Mejor con una mano de imprimación antes: el MDF absorbe mucho, sobre todo por los cantos. Luego dos manos de esmalte al agua.'],
    ],
    cuerpo: `
<p class="intro">El acabado protege la madera y decide cómo se ve el mueble. Estas son las tres opciones habituales y cuándo usar cada una.</p>

<table class="tabla tabla--texto"><thead><tr><th scope="col">Acabado</th><th scope="col">Para</th><th scope="col">750 ml</th></tr></thead><tbody>
<tr><td>Barniz al agua</td><td>Interior: mesas, estanterías, muebles de pino o contrachapado.</td><td>${rango('barniz')}</td></tr>
<tr><td>Lasur</td><td>Exterior: jardineras, bancos de jardín, leñeros.</td><td>${rango('lasur')}</td></tr>
<tr><td>Esmalte al agua</td><td>Pintar MDF o pino de un color.</td><td>${rango('pintura')}</td></tr>
</tbody></table>
<p class="nota">Precios aproximados con IVA en Leroy Merlin, Obramat y Brico Depôt (${esc(FECHA_PRECIOS)}). Un bote de 750 ml cubre unos 8–10 m² por mano.</p>

<h2>Antes de empezar</h2>
<ol class="pasos">
<li>Lija todo con grano 120 y luego con 180 o 240, siempre a favor de la veta.</li>
<li>Quita el polvo con un trapo apenas húmedo.</li>
<li>Prueba el acabado en un retal o en una parte que no se vea.</li>
</ol>

<h2>Barniz al agua</h2>
<p>Seca rápido, casi no huele y no amarillea. Da la primera mano con brocha o rodillo de espuma, deja secar, lija suave con grano 240 y da la segunda. En una mesa de uso diario, una tercera.</p>

<h2>Lasur para exterior</h2>
<p>Aplícalo con brocha, sobre madera seca, por todas las caras y sobre todo en los cortes, que es por donde entra el agua. Dos manos, y repasa cada uno o dos años. Planos de exterior: ${enlaces(exterior)}.</p>

<h2>Esmalte</h2>
<p>Sobre MDF o madera nueva da primero una imprimación. Después, dos manos finas de esmalte con rodillo de espuma. Mejor dos finas que una gruesa: así no gotea.</p>

<h2>¿La melamina se pinta?</h2>
<p>No hace falta, y la pintura normal agarra mal sobre ella: necesitarías una imprimación especial para superficies lisas. Si quieres otro color, elige melamina de ese color o usa MDF. Mira los <a href="tipos-de-tablero.html">tipos de tablero</a>.</p>`,
  };
}

function uniones(todos) {
  return {
    id: 'uniones-con-tornillos',
    titulo: 'Cómo atornillar madera sin que se raje: tornillos, brocas y uniones',
    h1: 'Cómo unir madera con tornillos',
    desc: 'Cómo atornillar madera y tablero sin que se raje: qué tornillo usar para cada grosor, qué broca para el agujero guía, cómo avellanar y cuándo añadir cola. Con precios de cajas de tornillos.',
    preguntas: [
      ['¿Por qué se raja la madera al atornillar?', 'Porque el tornillo empuja las fibras. Se evita con un agujero guía algo más fino que el tornillo, sobre todo cerca del borde y en el canto de los tableros.'],
      ['¿Qué largo de tornillo uso?', 'Unas dos veces y media el grosor de la pieza que atraviesas. Para tablero de 16–18 mm, tornillos de 4×40 mm; para listones de 45 mm, de 6×80 mm.'],
      ['¿Hace falta cola además de tornillos?', 'En madera maciza y contrachapado, sí: la cola hace la unión fuerte y el tornillo la aprieta mientras seca. En melamina la cola no agarra en la cara plastificada.'],
    ],
    cuerpo: `
<p class="intro">Casi todos los muebles de nuestros planos van atornillados: es la unión más fácil para empezar y aguanta muy bien si se hace con cuidado. Estas son las reglas que evitan las rajas y los tornillos flojos.</p>

<h2>Qué tornillo para cada caso</h2>
<table class="tabla tabla--texto"><thead><tr><th scope="col">Unión</th><th scope="col">Tornillo</th><th scope="col">Broca guía</th></tr></thead><tbody>
<tr><td>Tablero de 16–18 mm a tope</td><td>4×40 mm</td><td>2,5–3 mm</td></tr>
<tr><td>Tablero a listón</td><td>5×40 mm</td><td>3 mm</td></tr>
<tr><td>Listón a pata (45 o 70 mm)</td><td>6×80 mm</td><td>4 mm</td></tr>
<tr><td>Trasera de 3 mm</td><td>3×16 mm o grapas</td><td>—</td></tr>
</tbody></table>
<p class="nota">Cajas de 100 tornillos de 4×40 mm: de ${rango('tornillo4x40')}. De 6×80 mm: de ${rango('tornillo6x80')} (cajas de 50 o 100). Precios aproximados de ${esc(FECHA_PRECIOS)}.</p>

<h2>Paso a paso</h2>
<ol class="pasos">
<li>Marca y sujeta las dos piezas con un sargento, en su sitio.</li>
<li>Taladra el agujero guía atravesando la primera pieza y entrando en la segunda.</li>
<li>Avellana para que la cabeza quede enrasada o un poco hundida.</li>
<li>Si la unión lleva cola, separa, pon un cordón fino y vuelve a juntar.</li>
<li>Atornilla con el embrague del taladro bajo y termina a mano si hace falta. No pases el tornillo: pierde agarre.</li>
</ol>

<h2>Los errores más comunes</h2>
<ul class="lista">
<li><b>Atornillar a menos de 2 cm del extremo</b> sin agujero guía: la madera se abre.</li>
<li><b>En el canto del aglomerado o del MDF</b>, sin guía, el tablero se hincha y se parte. Siempre con broca.</li>
<li><b>Tornillos demasiado cortos:</b> menos de 2 cm dentro de la segunda pieza no aguantan peso.</li>
</ul>

<h2>Practica con un plano</h2>
<p>Todos nuestros planos traen el montaje paso a paso y la lista de tornillos. Para empezar: ${enlaces(todos.filter(x => x.f.dificultad === 1))}. ¿Te faltan herramientas? Mira las <a href="herramientas-basicas-carpinteria.html">herramientas básicas</a>.</p>`,
  };
}

function armarioAMedida(todos) {
  const armarios = todos.filter(x => x.st.plantilla === 'armario');
  const desde = Math.min(...armarios.map(x => x.c.minTotal));
  return {
    id: 'como-hacer-un-armario-a-medida',
    titulo: 'Cómo hacer un armario a medida de melamina: medidas, piezas y precio',
    h1: 'Cómo hacer un armario a medida',
    desc: `Cómo hacer tú mismo un armario de melamina a medida: medidas habituales, qué piezas lleva, bisagras de cazoleta, trasera y canto. Planos gratis desde ${eurosRedondo(desde)} en materiales.`,
    preguntas: [
      ['¿Qué fondo debe tener un armario ropero?', 'Unos 60 cm por dentro, para que las perchas quepan de lado. Un armario de pasillo o de garaje puede tener 30–45 cm.'],
      ['¿A qué altura se pone la barra de colgar?', 'A unos 170–180 cm del suelo para abrigos y vestidos; si pones dos barras, a 100 y 200 cm.'],
      ['¿Qué bisagras lleva un armario de melamina?', `Bisagras de cazoleta de 35 mm: dos por puerta hasta 100 cm de alto, tres hasta 160 cm y cuatro si es más alta. El par cuesta de ${rango('bisagra')}.`],
    ],
    cuerpo: `
<p class="intro">Un armario de melamina es una caja con baldas y puertas. Si te cortan las piezas en la tienda, montarlo es sobre todo atornillar con cuidado y ajustar las bisagras. Así se hace.</p>

<h2>Las piezas de un armario</h2>
<ul class="lista">
<li><b>Dos laterales</b> del alto total y el fondo del armario.</li>
<li><b>Techo y suelo</b> que van entre los laterales: ancho total menos dos grosores de tablero.</li>
<li><b>Baldas</b> un par de milímetros más cortas que el hueco, para que entren sin forzar.</li>
<li><b>Trasera</b> de contrachapado o tablero de 3 mm, clavada o atornillada por detrás. Es la que mantiene el armario a escuadra.</li>
<li><b>Puertas</b> superpuestas: cubren el canto de los laterales, unos 3 mm menos por cada lado que no toca con otra puerta.</li>
<li><b>Zócalo</b> o listones por debajo para separarlo del suelo.</li>
</ul>
<p>Cada plano de armario hace estas cuentas solo: cambias el ancho, el alto o el fondo y te da la lista de piezas con sus medidas y qué lados llevan canto.</p>

<h2>Paso a paso</h2>
<ol class="pasos">
<li>Pega el canto en los lados que se ven antes de montar. Mira <a href="como-poner-canto-melamina.html">cómo poner canto a la melamina</a>.</li>
<li>Atornilla techo y suelo entre los laterales con agujero guía. Mira <a href="uniones-con-tornillos.html">cómo atornillar sin que se raje</a>.</li>
<li>Pon la trasera comprobando que las diagonales miden lo mismo: así queda a escuadra.</li>
<li>Marca la altura de las baldas en los dos laterales a la vez y colócalas sobre soportes o con tornillos.</li>
<li>Haz las cazoletas de 35 mm en las puertas a 22 mm del borde, atornilla las bisagras y cuelga las puertas.</li>
<li>Ajusta las bisagras con sus tornillos hasta que las puertas queden alineadas, y fija el armario a la pared con escuadras.</li>
</ol>

<h2>Planos de armario</h2>
<ul class="rel">${armarios.map(o => `<li><a href="${o.id}.html">${esc(o.nombre)}</a> <span>desde ${eurosRedondo(o.c.minTotal)}</span></li>`).join('')}</ul>
<p>Para las medidas de otros muebles mira las <a href="medidas-de-muebles.html">medidas estándar</a>.</p>`,
  };
}

function colgarEstanterias(todos) {
  const pared = todos.filter(x => x.c.diseno.herrajes.some(h => h.material === 'taco' || h.material === 'escuadra') || /pared/i.test(x.nombre));
  return {
    id: 'como-colgar-estanterias-en-la-pared',
    titulo: 'Cómo colgar una estantería en la pared: tacos, tornillos y peso',
    h1: 'Cómo colgar estanterías en la pared',
    desc: 'Qué taco usar para colgar una estantería o un mueble según la pared (ladrillo, hormigón o pladur), cómo taladrar, cuánto peso aguanta y cómo fijar un mueble alto para que no vuelque.',
    preguntas: [
      ['¿Qué taco uso para pladur?', 'Un taco específico para placa de yeso: de expansión metálico o basculante. Un taco normal de nylon no agarra en pladur. Para peso, busca el montante metálico de detrás y atornilla en él.'],
      ['¿Cómo sé si la pared es de ladrillo hueco?', 'Al taladrar, la broca avanza a saltos y sale polvo rojizo. En ese caso usa tacos largos de nylon que se abran bien dentro del hueco.'],
      ['¿Hay que fijar a la pared un mueble alto?', 'Sí. Cualquier mueble más alto que ancho, sobre todo si hay niños, debe ir sujeto con escuadras antivuelco para que no se caiga al abrir o trepar.'],
    ],
    cuerpo: `
<p class="intro">Una estantería bien hecha puede caerse si el taco no es el adecuado para tu pared. Lo primero es saber qué pared tienes; lo demás es taladrar con la broca correcta.</p>

<h2>Qué taco según la pared</h2>
<table class="tabla tabla--texto tabla--larga"><thead><tr><th scope="col">Pared</th><th scope="col">Cómo fijar</th></tr></thead><tbody>
<tr><td><b>Hormigón o ladrillo macizo</b></td><td>Taco de nylon de 8 mm con broca de pared de 8 mm y taladro con percutor. Es la pared que más aguanta.</td></tr>
<tr><td><b>Ladrillo hueco</b></td><td>Taco largo de nylon (de los que se anudan o abren dentro). Taladra sin percutor al principio para no romper el ladrillo por dentro.</td></tr>
<tr><td><b>Pladur</b></td><td>Taco metálico de expansión o basculante. Para estanterías con peso, atornilla en los montantes metálicos (cada 40 o 60 cm).</td></tr>
<tr><td><b>Madera</b></td><td>Tornillo directo de 5 mm o más, con agujero guía.</td></tr>
</tbody></table>
<p class="nota">Una bolsa de 10 tacos de 8 mm con tornillo cuesta de ${rango('taco')}. Las escuadras antivuelco, de ${rango('escuadra')} la unidad (aprox., ${esc(FECHA_PRECIOS)}).</p>

<h2>Paso a paso</h2>
<ol class="pasos">
<li>Comprueba con un detector o mirando enchufes e interruptores que no pasan cables ni tuberías por donde vas a taladrar (suelen ir en vertical y horizontal desde ellos).</li>
<li>Marca los agujeros con el nivel. Para una estantería, como mínimo un punto de fijación cada 40–60 cm.</li>
<li>Taladra con la broca del mismo diámetro que el taco y un poco más profundo que su largo.</li>
<li>Limpia el polvo del agujero, mete el taco a ras de pared y atornilla sin pasarte.</li>
</ol>

<h2>¿Cuánto peso va a cargar?</h2>
<p>Los libros pesan más de lo que parece: un metro de balda llena de libros puede pasar de 20 kg. Por eso conviene que la balda no sea muy larga sin apoyo y que el tablero sea de 18 mm (más en <a href="tipos-de-tablero.html">tipos de tablero</a> y <a href="medidas-de-muebles.html">medidas de estanterías</a>).</p>

<h2>Planos que van a la pared</h2>
<p>${enlaces(pared)}.</p>`,
  };
}

function maderaExterior(todos) {
  const ext = todos.filter(x => x.grupo === 'exterior');
  return {
    id: 'madera-para-exterior',
    titulo: 'Qué madera usar en exterior: jardineras, bancos y muebles de jardín',
    h1: 'Madera para exterior: cuál usar y cómo protegerla',
    desc: 'Qué madera aguanta en el jardín o la terraza: pino tratado en autoclave, pino con lasur o maderas tropicales. Cómo protegerla, qué tornillos usar y cómo hacer que dure años.',
    preguntas: [
      ['¿Qué madera aguanta mejor en exterior?', 'Las tropicales como la teca o el iroko, pero son caras. Para bricolaje, lo más práctico es pino tratado en autoclave o pino con lasur, renovándolo cada uno o dos años.'],
      ['¿Se puede usar contrachapado normal en exterior?', 'No: con la lluvia se despega en capas. Existe contrachapado fenólico o marino para exterior, pero es mucho más caro.'],
      ['¿Qué tornillos uso en exterior?', `Inoxidables o con tratamiento para exterior: los normales se oxidan y manchan la madera. La caja de 100 de 4×40 mm inoxidables cuesta de ${rango('tornilloInox')} (aprox.).`],
    ],
    cuerpo: `
<p class="intro">Fuera, la madera sufre sol, lluvia y cambios de humedad. No hace falta madera cara para que dure: basta con elegir bien, proteger todas las caras y evitar que el agua se quede quieta.</p>

<h2>Las opciones</h2>
<ul class="lista">
<li><b>Pino tratado en autoclave:</b> impregnado a presión contra hongos e insectos. Tiene un tono verdoso o marrón. Es la opción más barata que aguanta años, incluso en contacto con tierra si es de la clase de uso adecuada.</li>
<li><b>Pino o abeto normal con lasur:</b> sirve para muebles que no tocan la tierra. Hay que proteger bien todas las caras y renovar el lasur.</li>
<li><b>Maderas tropicales (teca, iroko, ipe):</b> aguantan sin casi mantenimiento, pero cuestan varias veces más.</li>
</ul>

<h2>Cómo hacer que dure</h2>
<ol class="pasos">
<li>Da lasur antes de montar, sobre todo en los cortes, que absorben el agua como una pajita. Mira <a href="barnizar-pintar-o-lasur.html">barniz, lasur o pintura</a>.</li>
<li>Separa el mueble del suelo con tacos o patas para que no esté en el charco.</li>
<li>En jardineras, forra el interior con lámina impermeable o geotextil (de ${rango('lamina')}) y deja agujeros de drenaje.</li>
<li>Usa tornillos inoxidables.</li>
<li>Deja una pequeña separación entre tablas para que el agua escurra y la madera pueda moverse.</li>
</ol>

<h2>Planos para el jardín y la terraza</h2>
<ul class="rel">${ext.map(o => `<li><a href="${o.id}.html">${esc(o.nombre)}</a> <span>desde ${eurosRedondo(o.c.minTotal)}</span></li>`).join('')}</ul>`,
  };
}

/** Todas las guías: [{ id, titulo, h1, desc, preguntas, cuerpo }]. */
export function guias(todos) {
  return [tiposDeTablero(todos), cortarAMedida(todos), medidasDeMuebles(todos), cuantoCuesta(todos),
    herramientasBasicas(todos), cantoMelamina(todos), acabados(todos), uniones(todos),
    armarioAMedida(todos), colgarEstanterias(todos), maderaExterior(todos)];
}
