// Plantillas de muebles: de unos pocos parámetros a una lista de piezas.
// Medidas en mm. Ejes del modelo 3D: x = largo, y = fondo, z = alto.

export const MATERIALES = {
  pata70: { tipo: 'lineal', nombre: 'Listón pino 70×70 mm', seccion: [70, 70] },
  trav45: { tipo: 'lineal', nombre: 'Listón pino 45×70 mm', seccion: [45, 70] },
  ply18: { tipo: 'tablero', nombre: 'Contrachapado 18 mm', grosor: 18 },
  mel16: { tipo: 'tablero', nombre: 'Melamina blanca 16 mm', grosor: 16, canto: true },
  mdf16: { tipo: 'tablero', nombre: 'MDF 16 mm (para pintar)', grosor: 16 },
  pino18: { tipo: 'tablero', nombre: 'Tablero de pino macizo 18 mm', grosor: 18, veta: true },
  osb15: { tipo: 'tablero', nombre: 'OSB 15 mm', grosor: 15 },
  ply3: { tipo: 'tablero', nombre: 'Contrachapado 3 mm (trasera)', grosor: 3 },
};

// Tableros que se pueden elegir para los muebles de cuerpo (estantería, cajonera, armario)
export const OPCIONES_TABLERO = [
  ['mel16', 'Melamina blanca 16 mm', 'La más usada en muebles. Barata, no hay que pintarla. Lleva canto en los lados que se ven.'],
  ['ply18', 'Contrachapado 18 mm', 'Resistente y con aspecto de madera. Se barniza.'],
  ['pino18', 'Pino macizo 18 mm', 'Madera de verdad. Viene en tableros de 60 cm de ancho y las piezas siguen la veta.'],
  ['mdf16', 'MDF 16 mm', 'Liso y estable, ideal para pintar. Pesa bastante y no aguanta bien la humedad.'],
];
const PARAM_TABLERO = { k: 'tablero', label: 'Material', tipo: 'select', opciones: OPCIONES_TABLERO };

/** Texto de cantos de una pieza: {l: lados largos, a: lados cortos}. */
export function textoCantos(c) {
  if (!c || (!c.l && !c.a)) return '';
  const partes = [];
  if (c.l) partes.push(`${c.l} ${c.l === 1 ? 'lado largo' : 'lados largos'}`);
  if (c.a) partes.push(`${c.a} ${c.a === 1 ? 'lado corto' : 'lados cortos'}`);
  return 'Canto en ' + partes.join(' y ');
}

/** Añade el canto necesario (en metros) a los herrajes si el material lo lleva. */
function anadirCantos(d) {
  let mm = 0;
  for (const pz of d.piezas) {
    const m = MATERIALES[pz.material];
    if (!m.canto || !pz.cantos) { delete pz.cantos; continue; }
    mm += pz.cantidad * ((pz.cantos.l || 0) * pz.largo + (pz.cantos.a || 0) * (pz.ancho || 0));
  }
  if (mm > 0) d.herrajes.push({ material: 'canto', nombre: 'Canto preencolado de 22 mm (se pega con la plancha)', cantidad: Math.ceil(mm * 1.1 / 1000), unidad: 'm' });
  return d;
}

export const BANCO_DEFECTO = {
  nombre: 'Banco de trabajo con ruedas',
  largo: 1600,
  fondo: 900,
  alto: 900,         // altura total de trabajo (con ruedas)
  vuelo: 40,         // lo que sobresale el tablero por cada lado (para usar sargentos)
  ruedas: true,
  alturaRueda: 125,  // rueda de 100 mm con pletina
  balda: true,
  centrales: true,   // travesaños centrales de refuerzo
};

export const PARAMS_BANCO = [
  { k: 'largo', label: 'Largo del tablero', unidad: 'cm', min: 60, max: 244, paso: 1 },
  { k: 'fondo', label: 'Fondo del tablero', unidad: 'cm', min: 40, max: 122, paso: 1 },
  { k: 'alto', label: 'Altura de trabajo', unidad: 'cm', min: 60, max: 110, paso: 1,
    ayuda: 'Suele ir bien a la altura de tu muñeca con el brazo estirado hacia abajo.' },
  { k: 'vuelo', label: 'Vuelo del tablero', unidad: 'mm', min: 0, max: 150, paso: 5,
    ayuda: 'Lo que sobresale el tablero de la estructura. Con 40 mm o más puedes sujetar piezas con sargentos.' },
  { k: 'ruedas', label: 'Con ruedas', tipo: 'bool' },
  { k: 'alturaRueda', label: 'Altura de la rueda montada', unidad: 'mm', min: 40, max: 250, paso: 5, si: 'ruedas',
    ayuda: 'Desde el suelo hasta la pletina. Una rueda de 100 mm suele medir unos 125 mm.' },
  { k: 'balda', label: 'Balda inferior de OSB', tipo: 'bool' },
  { k: 'centrales', label: 'Travesaños centrales de refuerzo', tipo: 'bool' },
];

/**
 * Banco de trabajo: 4 patas, bastidor superior e inferior de travesaños
 * atornillados por fuera de las patas, tablero de contrachapado y balda de OSB.
 * Todos los cortes son rectos para que se puedan hacer en la tienda.
 */
export function banco(p) {
  const S = MATERIALES.trav45.seccion; // [45 grueso, 70 alto]
  const P = MATERIALES.pata70.seccion[0];
  const T = MATERIALES.ply18.grosor;
  const B = MATERIALES.osb15.grosor;
  const R = p.ruedas ? p.alturaRueda : 0;
  const L = p.largo, A = p.fondo;
  const Ls = L - 2 * p.vuelo;      // largo de la estructura
  const As = A - 2 * p.vuelo;      // fondo de la estructura
  const altPata = p.alto - T - R;
  const largoTravCorto = As - 2 * S[0];
  const avisos = [];

  if (altPata < 2 * S[1] + 100) avisos.push('Las patas salen muy cortas: sube la altura o baja las ruedas.');
  if (largoTravCorto < 150) avisos.push('El fondo es demasiado pequeño para esta estructura.');
  if (p.vuelo > 120) avisos.push('Un vuelo de más de 12 cm puede hacer que el tablero vuelque si te apoyas en el borde.');
  if (p.alto < 750) avisos.push('Altura baja: piensa si te obligará a encorvarte.');

  const nCentral = p.centrales ? Math.max(1, Math.floor((Ls - 2 * P) / 700)) : 0;
  // Si los centrales están desactivados pero el banco es largo, avisamos
  if (!p.centrales && Ls > 1200) avisos.push('Sin travesaños centrales, el tablero puede ceder en el centro con cargas fuertes.');

  const piezas = [];
  const add = (id, nombre, material, dims, cantidad, nota, extra = {}) =>
    piezas.push({ id, nombre, material, cantidad, nota, ...dims, ...extra });

  add('A', 'Pata', 'pata70', { largo: altPata }, 4,
    'Los travesaños se atornillan por fuera, arriba y abajo de cada pata.');
  add('B', 'Travesaño largo', 'trav45', { largo: Ls }, p.balda ? 4 : 2,
    p.balda ? '2 arriba y 2 abajo, de canto (70 mm en vertical).' : 'Arriba, de canto (70 mm en vertical).');
  add('C', 'Travesaño corto', 'trav45', { largo: largoTravCorto }, (p.balda ? 4 : 2) + nCentral * (p.balda ? 2 : 1),
    `Entre los travesaños largos. ${p.balda ? '2 arriba y 2 abajo en los extremos' : '2 arriba en los extremos'}` +
    (nCentral ? `, más ${nCentral * (p.balda ? 2 : 1)} de refuerzo en el centro.` : '.'));
  add('D', 'Tablero', 'ply18', { largo: L, ancho: A }, 1, 'Atornillado al bastidor superior.', { rotate: true });
  let largoBalda = 0;
  if (p.balda) {
    largoBalda = Ls - 2 * (S[0] + P);
    add('E', 'Balda', 'osb15', { largo: largoBalda, ancho: As }, 1,
      'Apoya sobre los travesaños largos inferiores, entre las patas. Sin muescas: todo son cortes rectos.', { rotate: true });
  }

  // Herrajes
  const uniones = 4 * (p.balda ? 2 : 1) * 2 /* largos a patas */ + 4 * (p.balda ? 2 : 1) /* cortos a patas */
    + nCentral * (p.balda ? 2 : 1) * 2;
  const tornEstructura = Math.ceil(uniones * 2 * 1.1);
  const tornTablero = Math.ceil(((2 * (Ls + As)) / 200 + nCentral * As / 200) * 1.15) + (p.balda ? 8 : 0);
  const herrajes = [
    { material: 'tornillo6x80', nombre: 'Tornillos para madera 6×80 mm (estructura)', cantidad: tornEstructura },
    { material: 'tornillo4x40', nombre: 'Tornillos para madera 4×40 mm (tablero y balda)', cantidad: tornTablero },
    { material: 'cola', nombre: 'Cola blanca para madera', cantidad: 1 },
  ];
  if (p.ruedas) {
    herrajes.unshift({ material: 'rueda', nombre: 'Rueda giratoria Ø100 mm con freno', cantidad: 4 });
    herrajes.push({ material: 'tornillo5x40', nombre: 'Tornillos 5×40 mm (ruedas)', cantidad: 16 });
  }

  // Geometría 3D para el dibujo (cajas)
  const cajas = [];
  const box = (x, y, z, dx, dy, dz, id) => cajas.push({ x, y, z, dx, dy, dz, id });
  const z0 = R;
  // patas: dentro del bastidor, en las esquinas
  for (const [px, py] of [[S[0], S[0]], [Ls - S[0] - P, S[0]], [S[0], As - S[0] - P], [Ls - S[0] - P, As - S[0] - P]])
    box(px, py, z0, P, P, altPata, 'A');
  const niveles = p.balda ? [z0, z0 + altPata - S[1]] : [z0 + altPata - S[1]];
  for (const z of niveles) {
    box(0, 0, z, Ls, S[0], S[1], 'B');
    box(0, As - S[0], z, Ls, S[0], S[1], 'B');
    box(0, S[0], z, S[0], largoTravCorto, S[1], 'C');
    box(Ls - S[0], S[0], z, S[0], largoTravCorto, S[1], 'C');
  }
  if (nCentral) {
    for (let i = 1; i <= nCentral; i++) {
      const x = Math.round(i * Ls / (nCentral + 1) - S[0] / 2);
      for (const z of niveles) box(x, S[0], z, S[0], largoTravCorto, S[1], 'C');
    }
  }
  if (p.balda) box(S[0] + P, 0, z0 + S[1], largoBalda, As, B, 'E');
  box(-p.vuelo, -p.vuelo, z0 + altPata, L, A, T, 'D');
  if (p.ruedas) for (const [px, py] of [[S[0], S[0]], [Ls - S[0] - P, S[0]], [S[0], As - S[0] - P], [Ls - S[0] - P, As - S[0] - P]])
    box(px + 5, py + 5, 0, P - 10, P - 10, R, 'R');

  const pasos = [
    'Lija las aristas de las patas y travesaños si no vienen cepillados.',
    `Monta los dos laterales cortos: atornilla los travesaños cortos (C) por fuera de cada par de patas (A), uno arriba enrasado con la parte de arriba de la pata${p.balda ? ' y otro abajo enrasado con el pie' : ''}. Cola + 2 tornillos de 6×80 por unión, con agujero guía.`,
    `Une los dos laterales con los travesaños largos (B), también por fuera, ${p.balda ? 'arriba y abajo' : 'arriba'}. Comprueba la escuadra midiendo las dos diagonales: deben ser iguales.`,
    nCentral ? 'Coloca los travesaños cortos de refuerzo (C) en el centro, entre los largos, atornillando a través de los largos.' : null,
    p.ruedas ? 'Da la vuelta al banco y atornilla las ruedas en las esquinas: la pletina apoya en la pata y en los dos travesaños. Tornillos de 5×40.' : null,
    p.balda ? 'Pon el banco de pie y apoya la balda (E) sobre los travesaños largos de abajo, entre las patas. Fíjala con unos tornillos de 4×40.' : null,
    `Coloca el tablero (D) centrado, con ${p.vuelo} mm de vuelo por cada lado, y atorníllalo al bastidor cada 20 cm con tornillos de 4×40 avellanados.`,
  ].filter(Boolean);

  return { piezas, herrajes, avisos, cajas, pasos,
    cifras: [[`${p.largo / 10}×${p.fondo / 10}`, 'cm de tablero'], [`${p.alto / 10}`, 'cm de alto']] };
}

// ---------------- Estantería ----------------
export const ESTANTERIA_DEFECTO = {
  nombre: 'Estantería',
  tablero: 'pino18',
  alto: 1800,
  ancho: 800,
  fondo: 300,
  baldas: 3,      // baldas intermedias (además del techo y la base)
  zocalo: true,   // base elevada sobre dos listones
  trasera: true,
};

export const PARAMS_ESTANTERIA = [
  PARAM_TABLERO,
  { k: 'alto', label: 'Alto', unidad: 'cm', min: 40, max: 244, paso: 1 },
  { k: 'ancho', label: 'Ancho', unidad: 'cm', min: 30, max: 120, paso: 1,
    ayuda: 'Con contrachapado de 18 mm, más de 90 cm de ancho hace que las baldas se comben con libros.' },
  { k: 'fondo', label: 'Fondo', unidad: 'cm', min: 15, max: 60, paso: 1 },
  { k: 'baldas', label: 'Baldas intermedias', unidad: 'ud', min: 0, max: 10, paso: 1 },
  { k: 'zocalo', label: 'Zócalo (base a 7 cm del suelo)', tipo: 'bool',
    ayuda: 'Dos listones de 45×70 bajo la base: la separan del suelo y le dan rigidez.' },
  { k: 'trasera', label: 'Trasera de contrachapado de 3 mm', tipo: 'bool',
    ayuda: 'Hace que la estantería no se deforme en rombo. Muy recomendable.' },
];

/** Estantería: dos laterales, techo, base y baldas fijas entre laterales, trasera clavada. */
export function estanteria(p) {
  const M = MATERIALES[p.tablero] ? p.tablero : 'ply18';
  const T = MATERIALES[M].grosor;
  const H = p.alto, W = p.ancho, F = p.fondo;
  const interior = W - 2 * T;
  const fondoBalda = p.trasera ? F : F;
  const avisos = [];
  if (interior > 900) avisos.push('Baldas de más de 90 cm: con peso (libros) se combarán. Añade un lateral central o baja el ancho.');
  if (H / F > 5 && !p.trasera) avisos.push('Estantería alta y estrecha sin trasera: puede volcar o deformarse. Fíjala a la pared.');
  if (H > 1200) avisos.push('Fíjala a la pared con escuadras antivuelco, sobre todo si hay niños en casa.');

  const nH = 2 + p.baldas; // techo + base + intermedias
  const Z = p.zocalo ? MATERIALES.trav45.seccion[1] : 0;
  const usable = H - Z - T; // desde encima de la base al techo (techo enrasado arriba)
  const hueco = (usable - T * (nH - 1)) / (nH - 1);
  if (hueco < 120) avisos.push('Los huecos entre baldas salen de menos de 12 cm: quita alguna balda.');

  const piezas = [];
  const add = (id, nombre, material, dims, cantidad, nota, extra = {}) =>
    piezas.push({ id, nombre, material, cantidad, nota, ...dims, ...extra });
  add('A', 'Lateral', M, { largo: H, ancho: F }, 2, 'De arriba abajo. Las baldas van atornilladas entre los dos laterales.', { rotate: true, cantos: { l: 1, a: 1 } });
  add('B', 'Techo y base', M, { largo: interior, ancho: fondoBalda }, 2,
    p.zocalo ? 'Entre los laterales. La base apoya sobre el zócalo.' : 'Entre los laterales. La base va a ras de suelo.', { rotate: true, cantos: { l: 1 } });
  if (p.baldas) add('C', 'Balda', M, { largo: interior, ancho: fondoBalda }, p.baldas,
    `Huecos de ${Math.round(hueco)} mm entre baldas.`, { rotate: true, cantos: { l: 1 } });
  if (p.zocalo) add('D', 'Zócalo', 'trav45', { largo: interior }, 2,
    'De canto bajo la base, uno delante (retranqueado 20 mm) y otro detrás.');
  if (p.trasera) add('E', 'Trasera', 'ply3', { largo: H, ancho: W }, 1, 'Clavada o atornillada por detrás a todas las piezas. Si es más grande que el tablero, se hace en dos mitades.', { rotate: true });

  const uniones = nH * 2;
  const herrajes = [
    { material: 'tornillo4x50', nombre: 'Tornillos para madera 4×50 mm (cuerpo)', cantidad: Math.ceil(uniones * 3 * 1.1) + (p.zocalo ? 8 : 0) },
    { material: 'cola', nombre: 'Cola blanca para madera', cantidad: 1 },
  ];
  if (p.trasera) herrajes.push({ material: 'tornillo3x16', nombre: 'Tornillos 3×16 mm (trasera)', cantidad: Math.ceil((2 * (H + W) + nH * W) / 150) });
  if (H > 1200) herrajes.push({ material: 'escuadra', nombre: 'Escuadra antivuelco para pared', cantidad: 2 });

  // Trasera mayor que el tablero comercial (122 cm): partir en dos
  const tr = piezas.find(x => x.id === 'E');
  if (tr && (Math.min(tr.largo, tr.ancho) > 1220 || Math.max(tr.largo, tr.ancho) > 2440)) {
    tr.cantidad = 2; tr.ancho = Math.ceil(W / 2); tr.nota = 'En dos mitades unidas sobre una balda.';
  }

  const cajas = [];
  const box = (x, y, z, dx, dy, dz, id) => cajas.push({ x, y, z, dx, dy, dz, id });
  box(0, 0, 0, T, F, H, 'A');
  box(W - T, 0, 0, T, F, H, 'A');
  const zBase = Z;
  box(T, 0, zBase, interior, F, T, 'B');
  box(T, 0, H - T, interior, F, T, 'B');
  for (let i = 1; i <= p.baldas; i++) box(T, 0, Math.round(zBase + T + i * hueco + (i - 1) * T), interior, F, T, 'C');
  if (p.zocalo) { box(T, 20, 0, interior, 45, Z, 'D'); box(T, F - 45, 0, interior, 45, Z, 'D'); }
  if (p.trasera) box(0, F, 0, W, 3, H, 'E');

  const pasos = [
    'Lija los cantos del contrachapado y marca en los laterales (A) la altura de cada balda, los dos a la vez para que coincidan.',
    `Atornilla la base y el techo (B) entre los laterales, con cola y 3 tornillos de 4×50 por lado. Haz agujero guía y avellana.`,
    p.baldas ? 'Atornilla las baldas (C) en las marcas. Usa un taco de madera de la altura del hueco como tope para que queden paralelas.' : null,
    p.zocalo ? 'Atornilla los dos listones del zócalo (D) de canto entre los laterales, por debajo de la base: uno 2 cm hacia dentro por delante y otro enrasado detrás.' : null,
    p.trasera ? 'Tumba la estantería boca abajo, comprueba que las diagonales miden lo mismo y atornilla la trasera (E) cada 15 cm. Así queda a escuadra para siempre.' : null,
    H > 1200 ? 'Ya de pie, fíjala a la pared con las escuadras antivuelco.' : null,
  ].filter(Boolean);

  return anadirCantos({ piezas, herrajes, avisos, cajas, pasos,
    cifras: [[`${W / 10}×${H / 10}`, 'cm (ancho×alto)'], [`${nH}`, 'baldas en total']] });
}

// ---------------- Piezas a medida ----------------
export const MEDIDA_DEFECTO = {
  nombre: 'Piezas a medida',
  lista: [
    { nombre: 'Lateral', material: 'ply18', largo: 600, ancho: 400, cantidad: 2 },
    { nombre: 'Balda', material: 'ply18', largo: 764, ancho: 400, cantidad: 2 },
    { nombre: 'Pata', material: 'pata70', largo: 720, ancho: 0, cantidad: 4 },
  ],
};

export function aMedida(p) {
  const piezas = [];
  const avisos = [];
  (p.lista || []).forEach((x, i) => {
    const m = MATERIALES[x.material];
    if (!m || !(x.largo > 0) || !(x.cantidad > 0)) return;
    if (m.tipo === 'tablero' && !(x.ancho > 0)) { avisos.push(`A "${x.nombre || 'pieza ' + (i + 1)}" le falta el ancho.`); return; }
    const id = String.fromCharCode(65 + (i % 26));
    piezas.push({ id, nombre: x.nombre || `Pieza ${i + 1}`, material: x.material, cantidad: Math.round(x.cantidad),
      largo: Math.round(x.largo), ancho: m.tipo === 'tablero' ? Math.round(x.ancho) : undefined, nota: '', rotate: true, indice: i });
  });
  if (!piezas.length) avisos.push('Añade al menos una pieza con sus medidas.');
  return { piezas, herrajes: [], avisos, cajas: [], pasos: [],
    cifras: [[`${piezas.length}`, 'tipos de pieza']] };
}

// ---------------- Mesa ----------------
// Misma estructura que el banco (patas + bastidor de travesaños), sin ruedas ni balda.
export const MESA_DEFECTO = {
  nombre: 'Mesa',
  largo: 1400, fondo: 800, alto: 750, vuelo: 60,
  ruedas: false, alturaRueda: 125, balda: false, centrales: true,
};
export const PARAMS_MESA = [
  { k: 'largo', label: 'Largo del tablero', unidad: 'cm', min: 60, max: 244, paso: 1 },
  { k: 'fondo', label: 'Fondo del tablero', unidad: 'cm', min: 40, max: 122, paso: 1 },
  { k: 'alto', label: 'Altura', unidad: 'cm', min: 40, max: 110, paso: 1,
    ayuda: 'Mesa de comer o escritorio: 73-76 cm. Mesa alta de cocina: 90 cm.' },
  { k: 'vuelo', label: 'Vuelo del tablero', unidad: 'mm', min: 0, max: 200, paso: 5,
    ayuda: 'Con 60 mm o más las rodillas no chocan con los travesaños al sentarte.' },
  { k: 'centrales', label: 'Travesaños centrales de refuerzo', tipo: 'bool' },
];
export function mesa(p) {
  const d = banco({ ...p, ruedas: false, balda: false });
  d.avisos = d.avisos.filter(a => !a.startsWith('Altura baja'));
  const libre = p.alto - MATERIALES.ply18.grosor - MATERIALES.trav45.seccion[1];
  if (libre < 600 && p.alto >= 650) d.avisos.push(`Quedan ${Math.round(libre / 10)} cm bajo los travesaños: puede ser justo para las piernas.`);
  d.pasos = d.pasos.map(t => t.replace('Monta los dos laterales cortos', 'Monta los dos costados'));
  d.cifras = [[`${p.largo / 10}×${p.fondo / 10}`, 'cm de tablero'], [`${p.alto / 10}`, 'cm de alto']];
  return d;
}

// ---------------- Muebles con frentes: cajonera y armario ----------------
const HOLGURA = 3;     // separación entre frentes y alrededor
const GUIA = 13;       // grueso de cada guía de bolas
const LARGOS_GUIA = [250, 300, 350, 400, 450, 500, 550];

/** Cuerpo: dos laterales, techo y base entre laterales, zócalo de listón y trasera de 3 mm. */
function cuerpo(p, add, box) {
  const M = MATERIALES[p.tablero] ? p.tablero : 'ply18';
  const T = MATERIALES[M].grosor;
  const H = p.alto, W = p.ancho, F = p.fondo;
  const interior = W - 2 * T;
  const Z = p.zocalo ? MATERIALES.trav45.seccion[1] : 0;
  add('A', 'Lateral', M, { largo: H, ancho: F }, 2, 'De arriba abajo.', { rotate: true, cantos: { l: 1, a: 1 } });
  add('B', 'Techo y base', M, { largo: interior, ancho: F }, 2,
    p.zocalo ? 'Entre los laterales. La base apoya sobre el zócalo.' : 'Entre los laterales.', { rotate: true, cantos: { l: 1 } });
  if (p.zocalo) add('Z', 'Zócalo', 'trav45', { largo: interior }, 2, 'De canto bajo la base, uno delante (retranqueado 20 mm) y otro detrás.');
  add('T', 'Trasera', 'ply3', { largo: H, ancho: W }, 1, 'Atornillada por detrás. Deja el mueble a escuadra.', { rotate: true });
  box(0, 0, 0, T, F, H, 'A'); box(W - T, 0, 0, T, F, H, 'A');
  box(T, 0, Z, interior, F, T, 'B'); box(T, 0, H - T, interior, F, T, 'B');
  if (p.zocalo) { box(T, 20, 0, interior, 45, Z, 'Z'); box(T, F - 45, 0, interior, 45, Z, 'Z'); }
  box(0, F, 0, W, 3, H, 'T');
  return { M, T, H, W, F, interior, Z };
}

export const CAJONERA_DEFECTO = { nombre: 'Cajonera', tablero: 'mel16', alto: 800, ancho: 600, fondo: 450, cajones: 4, zocalo: true };
export const PARAMS_CAJONERA = [
  PARAM_TABLERO,
  { k: 'alto', label: 'Alto', unidad: 'cm', min: 30, max: 150, paso: 1 },
  { k: 'ancho', label: 'Ancho', unidad: 'cm', min: 30, max: 100, paso: 1,
    ayuda: 'Más de 90 cm hace los cajones pesados y las guías sufren.' },
  { k: 'fondo', label: 'Fondo', unidad: 'cm', min: 30, max: 60, paso: 1,
    ayuda: 'Las guías se venden de 25 a 55 cm: el cajón será del largo de guía que quepa.' },
  { k: 'cajones', label: 'Cajones', unidad: 'ud', min: 1, max: 8, paso: 1 },
  { k: 'zocalo', label: 'Zócalo (base a 7 cm del suelo)', tipo: 'bool' },
];

export function cajonera(p) {
  const piezas = [], avisos = [], cajas = [];
  const add = (id, nombre, material, dims, cantidad, nota, extra = {}) => piezas.push({ id, nombre, material, cantidad, nota, ...dims, ...extra });
  const box = (x, y, z, dx, dy, dz, id) => cajas.push({ x, y, z, dx, dy, dz, id });
  const { M, T, H, W, F, interior, Z } = cuerpo(p, add, box);
  const n = p.cajones;
  const altoFrente = Math.floor((H - Z - HOLGURA * (n + 1)) / n);
  const anchoFrente = W - 2 * HOLGURA;
  const largoGuia = [...LARGOS_GUIA].reverse().find(l => l <= F - 20 - 3);
  if (!largoGuia) avisos.push('El fondo es demasiado pequeño para guías de cajón (mínimo unos 28 cm).');
  const altoCaja = Math.min(altoFrente - 40, 250);
  if (altoCaja < 60) avisos.push('Demasiados cajones para esta altura: salen de menos de 10 cm. Quita alguno.');
  const anchoCaja = interior - 2 * GUIA;
  const L = largoGuia || F - 20;
  add('F', 'Frente de cajón', M, { largo: anchoFrente, ancho: altoFrente }, n,
    `Tapa todo el frente, con ${HOLGURA} mm de separación entre cajones. Se atornilla por dentro a la caja.`, { rotate: true, cantos: { l: 2, a: 2 } });
  add('L', 'Lateral de caja', M, { largo: L, ancho: altoCaja }, 2 * n, `Del largo de la guía (${L} mm).`, { rotate: true, cantos: { l: 1 } });
  add('D', 'Delantera y trasera de caja', M, { largo: anchoCaja - 2 * T, ancho: altoCaja }, 2 * n, 'Entre los laterales de la caja.', { rotate: true, cantos: { l: 1 } });
  add('S', 'Fondo de cajón', 'ply3', { largo: L, ancho: anchoCaja }, n, 'Atornillado por debajo de la caja.', { rotate: true });
  if (altoCaja < 230) avisos.push(`Las piezas de las cajas miden ${altoCaja} mm de alto. Leroy Merlin no corta piezas de menos de 23 cm: pide en tienda tiras del largo del tablero y haz los cortes cortos en casa, o pregunta si te las cortan.`);
  if (anchoCaja > 850) avisos.push('Cajones de más de 85 cm de ancho: usa guías de carga alta (40 kg o más).');

  for (let i = 0; i < n; i++) {
    const z = Z + HOLGURA + i * (altoFrente + HOLGURA);
    box(HOLGURA, -T - 2, z, anchoFrente, T, altoFrente, 'F');
  }
  const herrajes = [
    { material: 'guia', nombre: `Guías de cajón de bolas de ${L / 10} cm (2 por cajón)`, cantidad: 2 * n },
    { material: 'tirador', nombre: 'Tiradores', cantidad: n },
    { material: 'tornillo4x50', nombre: 'Tornillos 4×50 mm (cuerpo)', cantidad: Math.ceil((4 * 3 + (p.zocalo ? 8 : 0)) * 1.1) },
    { material: 'tornillo4x40', nombre: 'Tornillos 4×40 mm (cajas y frentes)', cantidad: n * (8 + 4) },
    { material: 'tornillo3x16', nombre: 'Tornillos 3×16 mm (trasera, fondos y guías)', cantidad: Math.ceil((2 * (H + W)) / 150) + n * (12 + 8) },
    { material: 'cola', nombre: 'Cola blanca para madera', cantidad: 1 },
  ];
  const pasos = [
    'Monta el cuerpo: atornilla techo y base (B) entre los laterales (A) con cola y 3 tornillos de 4×50 por lado.',
    p.zocalo ? 'Atornilla los dos listones del zócalo (Z) bajo la base.' : null,
    'Tumba el mueble boca abajo, comprueba las diagonales y atornilla la trasera (T).',
    `Atornilla las guías a los laterales del cuerpo, separadas ${altoFrente + HOLGURA} mm entre sí, empezando a ${Z + HOLGURA + 20} mm de abajo. Usa un listón como tope para que queden todas iguales.`,
    'Monta cada caja: laterales (L) por fuera de delantera y trasera (D), con cola y tornillos de 4×40. Atornilla el fondo (S) por debajo.',
    'Pon la otra mitad de cada guía en las cajas y mételas en el cuerpo.',
    `Coloca los frentes (F) con calzos de ${HOLGURA} mm entre ellos y atorníllalos desde dentro de la caja. Pon los tiradores.`,
  ].filter(Boolean);
  return anadirCantos({ piezas, herrajes, avisos, cajas, pasos,
    cifras: [[`${W / 10}×${H / 10}`, 'cm (ancho×alto)'], [`${n}`, n === 1 ? 'cajón' : 'cajones']] });
}

export const ARMARIO_DEFECTO = { nombre: 'Armario', tablero: 'mel16', alto: 900, ancho: 800, fondo: 400, puertas: 2, baldas: 1, zocalo: true };
export const PARAMS_ARMARIO = [
  PARAM_TABLERO,
  { k: 'alto', label: 'Alto', unidad: 'cm', min: 40, max: 240, paso: 1 },
  { k: 'ancho', label: 'Ancho', unidad: 'cm', min: 30, max: 120, paso: 1,
    ayuda: 'Puertas de más de 60 cm de ancho pesan y descuelgan: mejor 2 puertas.' },
  { k: 'fondo', label: 'Fondo', unidad: 'cm', min: 20, max: 60, paso: 1 },
  { k: 'puertas', label: 'Puertas', unidad: 'ud', min: 1, max: 2, paso: 1 },
  { k: 'baldas', label: 'Baldas interiores', unidad: 'ud', min: 0, max: 8, paso: 1 },
  { k: 'zocalo', label: 'Zócalo (base a 7 cm del suelo)', tipo: 'bool' },
];

export function armario(p) {
  const piezas = [], avisos = [], cajas = [];
  const add = (id, nombre, material, dims, cantidad, nota, extra = {}) => piezas.push({ id, nombre, material, cantidad, nota, ...dims, ...extra });
  const box = (x, y, z, dx, dy, dz, id) => cajas.push({ x, y, z, dx, dy, dz, id });
  const { M, T, H, W, F, interior, Z } = cuerpo(p, add, box);
  const n = p.puertas;
  const altoPuerta = H - Z - 2 * HOLGURA;
  const anchoPuerta = Math.floor((W - HOLGURA * (n + 1)) / n);
  if (anchoPuerta > 600) avisos.push(`Cada puerta mide ${Math.round(anchoPuerta / 10)} cm de ancho: con más de 60 cm acaba descolgándose. Pon 2 puertas.`);
  if (H > 1200) avisos.push('Fíjalo a la pared con escuadras antivuelco, sobre todo si hay niños en casa.');
  const fondoBalda = F - 20;
  if (p.baldas) add('C', 'Balda', M, { largo: interior, ancho: fondoBalda }, p.baldas,
    'Retranqueada 20 mm para que cierre la puerta. Fija o sobre soportes de balda.', { rotate: true, cantos: { l: 1 } });
  add('P', 'Puerta', M, { largo: altoPuerta, ancho: anchoPuerta }, n,
    `Superpuesta: tapa los cantos del mueble, con ${HOLGURA} mm de holgura.`, { rotate: true, cantos: { l: 2, a: 2 } });
  const bisagrasPorPuerta = altoPuerta <= 900 ? 2 : altoPuerta <= 1600 ? 3 : 4;
  const hueco = (H - Z - 2 * T - p.baldas * T) / (p.baldas + 1);
  for (let i = 1; i <= p.baldas; i++) box(T, 20, Math.round(Z + T + i * hueco + (i - 1) * T), interior, fondoBalda, T, 'C');
  for (let i = 0; i < n; i++) box(HOLGURA + i * (anchoPuerta + HOLGURA), -T - 2, Z + HOLGURA, anchoPuerta, T, altoPuerta, 'P');
  const herrajes = [
    { material: 'bisagra', nombre: `Bisagras de cazoleta 35 mm rectas (${bisagrasPorPuerta} por puerta)`, cantidad: bisagrasPorPuerta * n },
    { material: 'tirador', nombre: 'Tiradores', cantidad: n },
    { material: 'tornillo4x50', nombre: 'Tornillos 4×50 mm (cuerpo y baldas)', cantidad: Math.ceil((4 * 3 + p.baldas * 6 + (p.zocalo ? 8 : 0)) * 1.1) },
    { material: 'tornillo3x16', nombre: 'Tornillos 3×16 mm (trasera y bisagras)', cantidad: Math.ceil((2 * (H + W)) / 150) + bisagrasPorPuerta * n * 4 },
    { material: 'cola', nombre: 'Cola blanca para madera', cantidad: 1 },
  ];
  if (H > 1200) herrajes.push({ material: 'escuadra', nombre: 'Escuadra antivuelco para pared', cantidad: 2 });
  const pasos = [
    'Monta el cuerpo: atornilla techo y base (B) entre los laterales (A) con cola y 3 tornillos de 4×50 por lado.',
    p.zocalo ? 'Atornilla los dos listones del zócalo (Z) bajo la base.' : null,
    p.baldas ? 'Coloca las baldas (C) retranqueadas 2 cm: fijas con tornillos o sobre soportes para poder moverlas.' : null,
    'Tumba el mueble boca abajo, comprueba las diagonales y atornilla la trasera (T).',
    `En cada puerta (P) haz ${bisagrasPorPuerta} agujeros de 35 mm con broca Forstner, a 22 mm del canto y a 100 mm de los extremos. Atornilla las bases de las bisagras en el lateral.`,
    'Cuelga las puertas, ajusta los tornillos de las bisagras hasta que las holguras queden iguales y pon los tiradores.',
  ].filter(Boolean);
  return anadirCantos({ piezas, herrajes, avisos, cajas, pasos,
    cifras: [[`${W / 10}×${H / 10}`, 'cm (ancho×alto)'], [`${n}`, n === 1 ? 'puerta' : 'puertas']] });
}

export const PLANTILLAS = {
  banco: { nombre: 'Banco de trabajo', defecto: BANCO_DEFECTO, params: PARAMS_BANCO, fn: banco,
    sub: 'Banco con ruedas, tablero de contrachapado y balda de OSB. Cambia las medidas y se recalcula todo.' },
  mesa: { nombre: 'Mesa', defecto: MESA_DEFECTO, params: PARAMS_MESA, fn: mesa,
    sub: 'Mesa o escritorio de patas de pino y tablero de contrachapado. Cambia las medidas y se recalcula todo.' },
  estanteria: { nombre: 'Estantería', defecto: ESTANTERIA_DEFECTO, params: PARAMS_ESTANTERIA, fn: estanteria,
    sub: 'Estantería de baldas fijas. Cambia las medidas o el material y se recalcula todo.' },
  cajonera: { nombre: 'Cajonera', defecto: CAJONERA_DEFECTO, params: PARAMS_CAJONERA, fn: cajonera,
    sub: 'Cuerpo y cajones con guías de bolas y frentes superpuestos.' },
  armario: { nombre: 'Armario', defecto: ARMARIO_DEFECTO, params: PARAMS_ARMARIO, fn: armario,
    sub: 'Armario con puertas de bisagra de cazoleta y baldas.' },
  medida: { nombre: 'A medida', defecto: MEDIDA_DEFECTO, params: [], fn: aMedida,
    sub: 'Escribe tus propias piezas y calcula cortes y compra.' },
};
