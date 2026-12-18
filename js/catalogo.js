// Catálogo de proyectos: cada uno es una plantilla con medidas de partida,
// más la dificultad, el tiempo y las herramientas que hacen falta.

export const GRUPOS = [
  ['taller', 'Para el taller'],
  ['casa', 'Para casa'],
  ['exterior', 'Para el jardín o la terraza'],
  ['libre', 'Lo diseño yo'],
];

export const CATALOGO = [
  { id: 'banco-ruedas', grupo: 'taller', plantilla: 'banco', nombre: 'Banco de trabajo con ruedas',
    desc: 'Banco robusto de 160×90 con balda y ruedas con freno.', params: {} },
  { id: 'banco-fijo', grupo: 'taller', plantilla: 'banco', nombre: 'Banco de trabajo fijo',
    desc: 'Sin ruedas: más estable para cepillar y martillear.', params: { largo: 1800, fondo: 700, ruedas: false } },
  { id: 'panel', grupo: 'taller', plantilla: 'panel', nombre: 'Panel de herramientas',
    desc: 'Listones a 45° en la pared para colgar y mover las herramientas.', params: {} },
  { id: 'estanteria-garaje', grupo: 'taller', plantilla: 'estanteria', nombre: 'Estantería de garaje',
    desc: 'Contrachapado de 18 mm y 45 cm de fondo para cajas y botes.', params: { tablero: 'ply18', alto: 1800, ancho: 900, fondo: 450, baldas: 3 } },
  { id: 'armario-garaje', grupo: 'taller', plantilla: 'armario', nombre: 'Armario de garaje',
    desc: 'Alto, con puertas, para guardar pinturas y máquinas lejos del polvo.', params: { tablero: 'mel16', alto: 1800, ancho: 800, fondo: 450, puertas: 2, baldas: 4 } },
  { id: 'caja-herramientas', grupo: 'taller', plantilla: 'caja', nombre: 'Caja de herramientas',
    desc: 'Caja abierta con asas para llevar lo básico.', params: { tablero: 'ply18', largo: 500, fondo: 250, alto: 230, tapa: false, asas: true } },

  { id: 'libreria', grupo: 'casa', plantilla: 'estanteria', nombre: 'Librería',
    desc: 'Estantería de pino macizo de 1,8 m con cuatro huecos.', params: {} },
  { id: 'zapatero', grupo: 'casa', plantilla: 'estanteria', nombre: 'Zapatero',
    desc: 'Bajo y poco profundo, para la entrada.', params: { tablero: 'mel16', alto: 900, ancho: 800, fondo: 320, baldas: 2 } },
  { id: 'escritorio', grupo: 'casa', plantilla: 'mesa', nombre: 'Escritorio',
    desc: 'Mesa de trabajo de 120×60 para el ordenador.', params: { nombre: 'Escritorio', largo: 1200, fondo: 600, alto: 740, vuelo: 60 } },
  { id: 'mesa-comedor', grupo: 'casa', plantilla: 'mesa', nombre: 'Mesa de comedor',
    desc: 'Para seis personas, con estructura de pino.', params: { nombre: 'Mesa de comedor', largo: 1600, fondo: 900, alto: 750, vuelo: 80 } },
  { id: 'mesa-centro', grupo: 'casa', plantilla: 'mesa', nombre: 'Mesa de centro',
    desc: 'Baja, para el salón.', params: { nombre: 'Mesa de centro', largo: 1000, fondo: 550, alto: 450, vuelo: 40, centrales: false } },
  { id: 'mesita', grupo: 'casa', plantilla: 'cajonera', nombre: 'Mesita de noche',
    desc: 'Dos cajones con guías de bolas.', params: { nombre: 'Mesita de noche', alto: 550, ancho: 450, fondo: 400, cajones: 2, zocalo: true } },
  { id: 'cajonera', grupo: 'casa', plantilla: 'cajonera', nombre: 'Cajonera',
    desc: 'Cuatro cajones grandes con frentes superpuestos.', params: {} },
  { id: 'mueble-tv', grupo: 'casa', plantilla: 'armario', nombre: 'Mueble de televisión',
    desc: 'Bajo y ancho, de 160 cm, con cuatro puertas y separador central.', params: { nombre: 'Mueble de televisión', alto: 500, ancho: 1600, fondo: 400, puertas: 4, baldas: 1 } },
  { id: 'aparador', grupo: 'casa', plantilla: 'armario', nombre: 'Aparador',
    desc: 'Armario de 90 cm con puertas y baldas.', params: {} },
  { id: 'taburete-escalon', grupo: 'casa', plantilla: 'diseno', nombre: 'Taburete-escalón de cocina',
    desc: 'Dos alturas (22 y 45 cm) para llegar a los armarios altos. Pino macizo, escalón de arriba redondeado y patas con arco.',
    params: { dis: [
      { n: 'Lateral', m: 'pino18', t: 'x', x: 0, y: 0, z: 0, dy: 400, dz: 432, f: 'arco', r: 60 },
      { n: 'Lateral', m: 'pino18', t: 'x', x: 382, y: 0, z: 0, dy: 400, dz: 432, f: 'arco', r: 60 },
      { n: 'Escalón bajo', m: 'pino18', t: 'z', x: 18, y: 0, z: 202, dx: 364, dy: 180, b: 1 },
      { n: 'Tabica', m: 'pino18', t: 'y', x: 18, y: 180, z: 220, dx: 364, dz: 212 },
      { n: 'Trasera', m: 'pino18', t: 'y', x: 18, y: 382, z: 60, dx: 364, dz: 372 },
      { n: 'Escalón alto', m: 'pino18', t: 'z', x: 0, y: 180, z: 432, dx: 400, dy: 220, f: 'redondeada', r: 20, b: 1 }],
      ancho: 400, fondo: 400, alto: 450 } },
  { id: 'banco-recibidor', grupo: 'casa', plantilla: 'diseno', nombre: 'Banco de recibidor con zapatero',
    desc: '110×35 cm y 45 de alto: para sentarte a calzarte, con balda abajo para 6-8 pares. Pino macizo, laterales con arco.',
    params: { dis: [
      { n: 'Lateral', m: 'pino18', t: 'x', x: 0, y: 0, z: 0, dy: 350, dz: 432, f: 'arco', r: 60 },
      { n: 'Lateral', m: 'pino18', t: 'x', x: 1082, y: 0, z: 0, dy: 350, dz: 432, f: 'arco', r: 60 },
      { n: 'Balda', m: 'pino18', t: 'z', x: 18, y: 20, z: 100, dx: 1064, dy: 310 },
      { n: 'Trasera', m: 'pino18', t: 'y', x: 18, y: 332, z: 202, dx: 1064, dz: 230 },
      { n: 'Asiento', m: 'pino18', t: 'z', x: 0, y: 0, z: 432, dx: 1100, dy: 350, f: 'redondeada', r: 15, b: 1 }],
      ancho: 1100, fondo: 350, alto: 450 } },
  { id: 'flotante', grupo: 'casa', plantilla: 'flotante', nombre: 'Estantería flotante de pared',
    desc: 'Baldas gruesas sin soportes a la vista: van encajadas sobre listones atornillados a la pared. Para libros y plantas.', params: {} },
  { id: 'perchero', grupo: 'casa', plantilla: 'perchero', nombre: 'Perchero de pared con balda',
    desc: 'Para la entrada: tabla de pino con 5 colgadores y una balda encima para gorros y llaves. Se hace en una tarde.', params: {} },
  { id: 'escritorio-cajonera', grupo: 'casa', plantilla: 'escritorio', nombre: 'Escritorio con cajonera',
    desc: 'Tablero sobre un costado y una cajonera de 2 cajones hondos, con faldón trasero y pasacables para los cables del ordenador.', params: {} },
  { id: 'empotrado', grupo: 'casa', plantilla: 'empotrado', nombre: 'Armario empotrado a medida',
    desc: 'Para el hueco entre dos paredes, de suelo a techo, sin trasera. Barra o baldas, altillo y puertas. Mide el hueco y se recalcula todo.', params: {} },
  { id: 'cama', grupo: 'casa', plantilla: 'cama', nombre: 'Cama con somier de lamas',
    desc: 'Para tu colchón (de 90 a 180 cm), con lamas, patas de pino y cabecero de contrachapado. Elige la medida del colchón y se recalcula todo.', params: {} },
  { id: 'baul', grupo: 'casa', plantilla: 'caja', nombre: 'Baúl para juguetes',
    desc: 'Con tapa y compás de freno para que no pille los dedos.', params: { nombre: 'Baúl para juguetes' } },

  { id: 'jardinera', grupo: 'exterior', plantilla: 'jardinera', nombre: 'Jardinera',
    desc: 'Para flores y aromáticas en el balcón.', params: {} },
  { id: 'huerto', grupo: 'exterior', plantilla: 'jardinera', nombre: 'Huerto urbano alto',
    desc: 'Mesa de cultivo con patas: se trabaja sin agacharse.', params: { nombre: 'Huerto urbano alto', largo: 1200, fondo: 500, alto: 300, patas: 550 } },
  { id: 'caja-lena', grupo: 'exterior', plantilla: 'caja', nombre: 'Leñero o arcón de terraza',
    desc: 'Caja grande con tapa para leña o cojines.', params: { nombre: 'Arcón de terraza', tablero: 'pino18', largo: 1000, fondo: 500, alto: 500, tapa: true, asas: true } },
  { id: 'banco-terraza', grupo: 'exterior', plantilla: 'diseno', nombre: 'Banco de terraza o jardín',
    desc: '140×40 cm y 45 de alto, para 2-3 personas. Pino macizo con laterales en arco y travesaño que lo rigidiza. Dale lasur de exterior.',
    params: { dis: [
      { n: 'Lateral', m: 'pino18', t: 'x', x: 60, y: 0, z: 0, dy: 400, dz: 432, f: 'arco', r: 80 },
      { n: 'Lateral', m: 'pino18', t: 'x', x: 1322, y: 0, z: 0, dy: 400, dz: 432, f: 'arco', r: 80 },
      { n: 'Travesaño', m: 'pino18', t: 'y', x: 78, y: 191, z: 150, dx: 1244, dz: 230, f: 'arco', r: 40 },
      { n: 'Asiento', m: 'pino18', t: 'z', x: 0, y: 0, z: 432, dx: 1400, dy: 400, f: 'redondeada', r: 25, b: 1 }],
      ancho: 1400, fondo: 400, alto: 450 } },
  { id: 'mesa-terraza', grupo: 'exterior', plantilla: 'diseno', nombre: 'Mesa baja de terraza',
    desc: '80×50 cm y 40 de alto, con tapa redondeada y balda abajo para macetas o cojines. Pino macizo: dale barniz de exterior.',
    params: { dis: [
      { n: 'Tapa', m: 'pino18', t: 'z', x: 0, y: 0, z: 382, dx: 800, dy: 500, f: 'redondeada', r: 30, b: 1 },
      { n: 'Pata', m: 'trav45', t: 'z', x: 40, y: 40, z: 0, dz: 382 },
      { n: 'Pata', m: 'trav45', t: 'z', x: 715, y: 40, z: 0, dz: 382 },
      { n: 'Pata', m: 'trav45', t: 'z', x: 40, y: 390, z: 0, dz: 382 },
      { n: 'Pata', m: 'trav45', t: 'z', x: 715, y: 390, z: 0, dz: 382 },
      { n: 'Faldón', m: 'pino18', t: 'y', x: 85, y: 40, z: 302, dx: 630, dz: 80 },
      { n: 'Faldón', m: 'pino18', t: 'y', x: 85, y: 442, z: 302, dx: 630, dz: 80 },
      { n: 'Balda', m: 'pino18', t: 'z', x: 85, y: 40, z: 80, dx: 630, dy: 420 }],
      ancho: 800, fondo: 500, alto: 400 } },

  { id: 'medida', grupo: 'libre', plantilla: 'medida', nombre: 'Piezas a medida',
    desc: 'Escribe tus propias piezas y calcula cortes y compra.', params: {} },
];

export const porId = id => CATALOGO.find(c => c.id === id);

// 1 fácil, 2 media, 3 con más precisión (cajones, puertas)
const DIFICULTAD = { perchero: 1, flotante: 2, escritorio: 3, empotrado: 3, cama: 2, banco: 2, mesa: 2, estanteria: 1, cajonera: 3, armario: 3, caja: 1, jardinera: 1, panel: 1, medida: 0 };
export const TEXTO_DIFICULTAD = ['', 'Fácil', 'Media', 'Requiere precisión'];

/** Ficha práctica de un diseño ya calculado: dificultad, horas y herramientas. */
export function ficha(plantilla, p, diseno, plan) {
  const her = new Set(diseno.herrajes.map(h => h.material));
  const nPiezas = diseno.piezas.reduce((s, x) => s + x.cantidad, 0);
  const cant = m => diseno.herrajes.filter(h => h.material === m).reduce((s, h) => s + h.cantidad, 0);
  let horas = 1 + nPiezas * 0.15 + cant('guia') * 0.3 + (cant('bisagra') + cant('bisagraAcodada')) * 0.3 + cant('canto') * 0.04
    + (her.has('lasur') ? 1.5 : 0) + (plantilla === 'panel' ? p.filas * 0.3 : 0);
  const cortesEnCasa = (plan && plan.avisos || []).some(a => /23 cm/.test(a)) || diseno.avisos.some(a => /cortes cortos en casa|23 cm|curvas no las corta/.test(a));
  if (cortesEnCasa) horas += 0.5;
  horas = Math.max(1, Math.round(horas * 2) / 2);
  const herramientas = [
    'Taladro atornillador',
    'Brocas de madera y avellanador',
    'Metro, lápiz y escuadra',
    'Dos sargentos',
    'Lija de grano 120',
  ];
  if (plantilla === 'panel') herramientas.push('Sierra circular o de calar que incline a 45°');
  else if (plantilla === 'cama') herramientas.push('Sierra circular o de calar con regla guía (para las lamas)');
  else if (plantilla === 'perchero' && p.balda) herramientas.push('Sierra de calar (para partir el cuadrado de las escuadras)');
  else if (plantilla === 'flotante') herramientas.push('Sierra circular o de calar con regla guía (frentes y costados)');
  else if (cortesEnCasa) herramientas.push('Sierra de calar o serrucho para los cortes pequeños');
  if (her.has('pasacables')) herramientas.push('Broca de corona de 60 mm (pasacables)');
  if (her.has('bisagra')) herramientas.push('Broca Forstner de 35 mm (bisagras)');
  if (her.has('guia')) herramientas.push('Listón recto como tope para las guías');
  if (her.has('canto')) herramientas.push('Plancha y cúter o lima de cantos');
  if (her.has('taco') || (her.has('escuadra') && plantilla !== 'escritorio')) herramientas.push('Taladro percutor, broca de pared de 8 mm y nivel');
  if (her.has('lasur') || (p.tablero && p.tablero !== 'mel16')) herramientas.push('Brocha o paletina para el acabado');
  if (her.has('lamina')) herramientas.push('Grapadora');
  // Las cinco primeras son las básicas; el resto depende del proyecto
  // Un diseño propio: media si lleva curvas (caladora), fácil si todo es recto
  const dif = plantilla === 'diseno' ? (diseno.avisos.some(a => /curvas no las corta/.test(a)) ? 2 : 1) : DIFICULTAD[plantilla] ?? 0;
  return { dificultad: dif, horas, herramientas, basicas: herramientas.slice(0, 5), extra: herramientas.slice(5) };
}

export function textoHoras(h) {
  const n = String(h).replace('.', ',');
  if (h <= 1) return 'Una o dos horas';
  if (h <= 3) return `Unas ${n} horas`;
  if (h <= 5) return `Una tarde (unas ${n} horas)`;
  return `Un fin de semana (unas ${n} horas)`;
}
