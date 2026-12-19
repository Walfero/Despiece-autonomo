// Plantillas de muebles: de unos pocos parámetros a una lista de piezas.
// Medidas en mm. Ejes del modelo 3D: x = largo, y = fondo, z = alto.
import { disenoPropio } from './diseno.js?v=93';

export const MATERIALES = {
  pata70: { tipo: 'lineal', nombre: 'Listón pino 70×70 mm', seccion: [70, 70], kgm: 2.4 },
  trav45: { tipo: 'lineal', nombre: 'Listón pino 45×70 mm', seccion: [45, 70], kgm: 1.5 },
  ply18: { tipo: 'tablero', nombre: 'Contrachapado 18 mm', grosor: 18, kgm2: 9.5 },
  mel16: { tipo: 'tablero', nombre: 'Melamina blanca 16 mm', grosor: 16, canto: true, kgm2: 11 },
  mdf16: { tipo: 'tablero', nombre: 'MDF 16 mm (para pintar)', grosor: 16, kgm2: 12 },
  pino18: { tipo: 'tablero', nombre: 'Tablero de pino macizo 18 mm', grosor: 18, veta: true, kgm2: 8.6 },
  osb15: { tipo: 'tablero', nombre: 'OSB 15 mm', grosor: 15, kgm2: 9.3 },
  ply3: { tipo: 'tablero', nombre: 'Contrachapado 3 mm (trasera)', grosor: 3, kgm2: 1.6 },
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
  { k: 'vuelo', label: 'Vuelo del tablero', unidad: 'cm', min: 0, max: 15, paso: 0.5,
    ayuda: 'Lo que sobresale el tablero de la estructura. Con 4 cm o más puedes sujetar piezas con sargentos.' },
  { k: 'ruedas', label: 'Con ruedas', tipo: 'bool' },
  { k: 'alturaRueda', label: 'Altura de la rueda montada', unidad: 'cm', min: 4, max: 25, paso: 0.5, si: 'ruedas',
    ayuda: 'Desde el suelo hasta la pletina. Una rueda de 10 cm suele medir unos 12,5 cm.' },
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
      for (const z of niveles) {
        box(x, S[0], z, S[0], largoTravCorto, S[1], 'C');
        cajas.at(-1).refuerzo = true;
      }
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
    // La melamina ya viene lisa (lleva canto); el resto se lija. Antes decía «contrachapado» fuera cual fuera el material
    `${M === 'mel16' ? 'Marca' : `Lija los cantos ${({ ply18: 'del contrachapado', pino18: 'del pino', mdf16: 'del MDF' })[M] || 'de las piezas'} y marca`} en los laterales (A) la altura de cada balda, los dos a la vez para que coincidan.`,
    `Atornilla la base y el techo (B) entre los laterales, con cola y 3 tornillos de 4×50 por lado. Haz agujero guía y avellana.`,
    p.baldas ? 'Atornilla las baldas (C) en las marcas. Usa un taco de madera de la altura del hueco como tope para que queden paralelas.' : null,
    p.zocalo ? 'Atornilla los dos listones del zócalo (D) de canto entre los laterales, por debajo de la base: uno 2 cm hacia dentro por delante y otro enrasado detrás.' : null,
    p.trasera ? 'Tumba la estantería boca abajo, comprueba que las diagonales miden lo mismo y atornilla la trasera (E) cada 15 cm. Así queda a escuadra para siempre.' : null,
    H > 1200 ? 'Ya de pie, fíjala a la pared con las escuadras antivuelco.' : null,
  ].filter(Boolean);

  return anadirCantos({ piezas, herrajes, avisos, cajas, pasos,
    cifras: [[`${W / 10}×${H / 10}`, 'cm de ancho × alto'], [`${nH}`, 'baldas en total']] });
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

/** A, B… Z, AA, AB… para que nunca se repita la letra de una fila. */
export const letraPieza = i => (i >= 26 ? String.fromCharCode(65 + Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));

export function aMedida(p) {
  const piezas = [];
  const avisos = [];
  (p.lista || []).forEach((x, i) => {
    const m = Object.hasOwn(MATERIALES, x.material) ? MATERIALES[x.material] : null;
    if (!m || !(x.largo > 0) || !(x.cantidad > 0)) return;
    if (m.tipo === 'tablero' && !(x.ancho > 0)) { avisos.push(`A "${x.nombre || 'pieza ' + (i + 1)}" le falta el ancho.`); return; }
    const id = letraPieza(i);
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
  { k: 'vuelo', label: 'Vuelo del tablero', unidad: 'cm', min: 0, max: 20, paso: 0.5,
    ayuda: 'Con 6 cm o más las rodillas no chocan con los travesaños al sentarte.' },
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

  const interiores = [];
  for (let i = 0; i < n; i++) {
    const z = Z + HOLGURA + i * (altoFrente + HOLGURA);
    box(HOLGURA, -T - 2, z, anchoFrente, T, altoFrente, 'F');
    // Los fondos, costados y testeros se ocultan en las miniaturas SVG.
    const x = T + GUIA, base = z + 20;
    if (altoCaja <= 0 || anchoCaja <= 2*T || L <= 0) continue;
    for (const lado of [0,1]) {
      interiores.push({ id:'L', x:x+lado*(anchoCaja-T), y:0, z:base, dx:T, dy:L, dz:altoCaja, mat:M });
      interiores.push({ id:'D', x:x+T, y:lado*(L-T), z:base, dx:anchoCaja-2*T, dy:T, dz:altoCaja, mat:M });
    }
    interiores.push({ id:'S', x, y:0, z:base-3, dx:anchoCaja, dy:L, dz:3, mat:'ply3' });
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
  return anadirCantos({ piezas, herrajes, avisos, cajas, pasos, interiores,
    cifras: [[`${W / 10}×${H / 10}`, 'cm de ancho × alto'], [`${n}`, n === 1 ? 'cajón' : 'cajones']] });
}

export const ARMARIO_DEFECTO = { nombre: 'Armario', tablero: 'mel16', alto: 900, ancho: 800, fondo: 400, puertas: 2, baldas: 1, zocalo: true };
export const PARAMS_ARMARIO = [
  PARAM_TABLERO,
  { k: 'alto', label: 'Alto', unidad: 'cm', min: 40, max: 240, paso: 1 },
  { k: 'ancho', label: 'Ancho', unidad: 'cm', min: 30, max: 180, paso: 1,
    ayuda: 'Puertas de más de 60 cm de ancho pesan y descuelgan. Con más de 90 cm por dentro se añade un separador central.' },
  { k: 'fondo', label: 'Fondo', unidad: 'cm', min: 20, max: 60, paso: 1 },
  { k: 'puertas', label: 'Puertas', unidad: 'ud', min: 1, max: 4, paso: 1 },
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
  if (anchoPuerta > 600) avisos.push(`Cada puerta mide ${Math.round(anchoPuerta / 10)} cm de ancho: con más de 60 cm acaba descolgándose. ${n < 4 ? 'Pon más puertas.' : 'Baja el ancho.'}`);
  if (H > 1200) avisos.push('Fíjalo a la pared con escuadras antivuelco, sobre todo si hay niños en casa.');
  const fondoBalda = F - 20;
  // Separadores verticales: las puertas que se juntan en medio necesitan dónde colgarse,
  // y una balda de más de 90 cm se comba.
  const k = n >= 3 ? (n % 2 === 0 ? 1 : 2) : (interior > 900 ? 1 : 0);
  const seccion = Math.floor((interior - k * T) / (k + 1));
  if (seccion > 900) avisos.push(`Cada hueco mide ${Math.round(seccion / 10)} cm por dentro: las baldas de más de 90 cm se comban. Pon más puertas para que haya más separadores.`);
  const altoInterior = H - Z - 2 * T;
  if (k) add('M', 'Separador', M, { largo: altoInterior, ancho: F }, k,
    'Vertical, entre la base y el techo. Divide el mueble y sostiene las baldas.', { rotate: true, cantos: { l: 1 } });
  if (p.baldas) add('C', 'Balda', M, { largo: seccion, ancho: fondoBalda }, p.baldas * (k + 1),
    `Retranqueada 20 mm para que cierre la puerta${k ? `, ${p.baldas} en cada hueco` : ''}. Fija o sobre soportes de balda.`, { rotate: true, cantos: { l: 1 } });
  add('P', 'Puerta', M, { largo: altoPuerta, ancho: anchoPuerta }, n,
    `Superpuesta: tapa los cantos del mueble, con ${HOLGURA} mm de holgura.`, { rotate: true, cantos: { l: 2, a: 2 } });
  const bisagrasPorPuerta = altoPuerta <= 900 ? 2 : altoPuerta <= 1600 ? 3 : 4;
  const hueco = (altoInterior - p.baldas * T) / (p.baldas + 1);
  for (let j = 0; j < k; j++) box(T + (j + 1) * seccion + j * T, 0, Z + T, T, F, altoInterior, 'M');
  for (let j = 0; j <= k; j++) for (let i = 1; i <= p.baldas; i++)
    box(T + j * (seccion + T), 20, Math.round(Z + T + i * hueco + (i - 1) * T), seccion, fondoBalda, T, 'C');
  for (let i = 0; i < n; i++) box(HOLGURA + i * (anchoPuerta + HOLGURA), -T - 2, Z + HOLGURA, anchoPuerta, T, altoPuerta, 'P');
  const enSeparador = n >= 3 ? n - 2 : 0; // puertas que cuelgan de un separador
  const herrajes = [
    { material: 'bisagra', nombre: `Bisagras de cazoleta 35 mm rectas (${bisagrasPorPuerta} por puerta)`, cantidad: bisagrasPorPuerta * (n - enSeparador) },
    { material: 'tirador', nombre: 'Tiradores', cantidad: n },
    { material: 'tornillo4x50', nombre: 'Tornillos 4×50 mm (cuerpo y baldas)', cantidad: Math.ceil((4 * 3 + p.baldas * 6 + (p.zocalo ? 8 : 0)) * 1.1) },
    { material: 'tornillo3x16', nombre: 'Tornillos 3×16 mm (trasera y bisagras)', cantidad: Math.ceil((2 * (H + W)) / 150) + bisagrasPorPuerta * n * 4 },
    { material: 'cola', nombre: 'Cola blanca para madera', cantidad: 1 },
  ];
  if (enSeparador) herrajes.splice(1, 0, { material: 'bisagraAcodada', nombre: `Bisagras de cazoleta 35 mm acodadas (semisuperpuestas) para las puertas que se juntan en el separador`, cantidad: bisagrasPorPuerta * enSeparador });
  if (k) herrajes.find(h => h.material === 'tornillo4x50').cantidad += k * 8;
  if (H > 1200) herrajes.push({ material: 'escuadra', nombre: 'Escuadra antivuelco para pared', cantidad: 2 });
  const pasos = [
    'Monta el cuerpo: atornilla techo y base (B) entre los laterales (A) con cola y 3 tornillos de 4×50 por lado.',
    k ? `Atornilla ${k === 1 ? 'el separador (M) en el centro' : 'los separadores (M) repartidos'}, desde arriba por el techo y desde abajo por la base. Comprueba con la escuadra que queda vertical.` : null,
    p.zocalo ? 'Atornilla los dos listones del zócalo (Z) bajo la base.' : null,
    p.baldas ? 'Coloca las baldas (C) retranqueadas 2 cm: fijas con tornillos o sobre soportes para poder moverlas.' : null,
    'Tumba el mueble boca abajo, comprueba las diagonales y atornilla la trasera (T).',
    `En cada puerta (P) haz ${bisagrasPorPuerta} agujeros de 35 mm con broca Forstner, a 22 mm del canto y a 100 mm de los extremos. Atornilla las bases de las bisagras en el lateral.`,
    'Cuelga las puertas, ajusta los tornillos de las bisagras hasta que las holguras queden iguales y pon los tiradores.',
  ].filter(Boolean);
  return anadirCantos({ piezas, herrajes, avisos, cajas, pasos,
    cifras: [[`${W / 10}×${H / 10}`, 'cm de ancho × alto'], [`${n}`, n === 1 ? 'puerta' : 'puertas']] });
}

// ---------------- Armario empotrado ----------------
export const EMPOTRADO_DEFECTO = { nombre: 'Armario empotrado', tablero: 'mel16', ancho: 1600, alto: 2450, fondo: 600, altillo: true, uso: 'ropa' };
export const PARAMS_EMPOTRADO = [
  PARAM_TABLERO,
  { k: 'ancho', label: 'Ancho del hueco', unidad: 'cm', min: 60, max: 300, paso: 1,
    ayuda: 'Mide arriba, en medio y abajo, y pon la medida más pequeña: las paredes nunca están rectas. El armario sale 1 cm más estrecho.' },
  { k: 'alto', label: 'Alto del hueco (suelo a techo)', unidad: 'cm', min: 180, max: 270, paso: 1,
    ayuda: 'Mide en las dos esquinas y pon la más baja. Sale 1 cm más bajo para poder ponerlo de pie.' },
  { k: 'fondo', label: 'Fondo', unidad: 'cm', min: 35, max: 65, paso: 1, ayuda: 'Para colgar perchas hacen falta 55 o 60 cm.' },
  { k: 'altillo', label: 'Altillo arriba con sus puertas', tipo: 'bool' },
  { k: 'uso', label: 'Por dentro', tipo: 'select', opciones: [['ropa', 'Barra para colgar ropa', 'Una barra en cada hueco y una balda encima.'], ['baldas', 'Baldas', 'Cuatro baldas en cada hueco, para ropa doblada o cosas.']] },
];

/** Empotrado: sin trasera (va contra la pared), laterales y separadores de arriba abajo; puertas hasta el altillo y puertas del altillo. */
export function empotrado(p) {
  const M = MATERIALES[p.tablero] ? p.tablero : 'mel16';
  const T = MATERIALES[M].grosor;
  const W = p.ancho - 10, H = Math.min(p.alto - 10, 2440), F = p.fondo;
  const Z = MATERIALES.trav45.seccion[1];
  const piezas = [], avisos = [], cajas = [];
  const add = (id, nombre, material, dims, cantidad, nota, extra = {}) => piezas.push({ id, nombre, material, cantidad, nota, ...dims, ...extra });
  const box = (x, y, z, dx, dy, dz, id) => cajas.push({ x, y, z, dx, dy, dz, id });
  const nSec = Math.max(1, Math.ceil((W - 2 * T) / 1000));
  const k = nSec - 1;
  const sec = Math.floor((W - 2 * T - k * T) / nSec);
  const porSec = sec > 600 ? 2 : 1, n = nSec * porSec;
  const ALT = p.altillo ? Math.min(450, Math.max(300, Math.round((H - 2000) / 10) * 10)) : 0;
  const zAlt = H - ALT; // altura de la balda del altillo (cara de arriba)
  const anchoPuerta = Math.floor((W - HOLGURA * (n + 1)) / n);
  const altoPuerta = (p.altillo ? zAlt - T / 2 : H) - Z - 2 * HOLGURA;
  const altoPuertaAlt = p.altillo ? ALT - T / 2 - 2 * HOLGURA : 0;
  if (p.alto - 10 > 2440) avisos.push(`Los tableros miden 244 cm: el armario sale de 244 cm y quedan ${Math.round((p.alto - 2440) / 10)} cm hasta el techo. Tápalos con un listón de remate.`);
  if (altoPuerta > 2000) avisos.push(`Las puertas miden ${Math.round(altoPuerta / 10)} cm de alto: pon el altillo para que no se alabeen.`);
  if (F < 550 && p.uso === 'ropa') avisos.push('Con menos de 55 cm de fondo las perchas rozan la puerta: pon baldas o más fondo.');
  avisos.push('Va contra la pared, sin trasera: fija cada lateral a la pared con 3 escuadras y tacos.');
  const alto = H;
  add('A', 'Lateral', M, { largo: alto, ancho: F }, 2, 'Contra la pared, de arriba abajo.', { rotate: true, cantos: { l: 1 } });
  if (k) add('M', 'Separador', M, { largo: alto - Z - T, ancho: F }, k, 'De la base al techo: divide los huecos y sostiene las puertas.', { rotate: true, cantos: { l: 1 } });
  add('B', 'Techo y base', M, { largo: sec, ancho: F }, 2 * nSec, nSec > 1 ? 'Uno arriba y otro abajo en cada hueco.' : 'Entre los laterales.', { rotate: true, cantos: { l: 1 } });
  add('Z', 'Zócalo', 'trav45', { largo: sec }, 2 * nSec, 'De canto bajo cada base, delante (retranqueado 20 mm) y detrás.');
  if (p.altillo) add('C', 'Balda del altillo', M, { largo: sec, ancho: F }, nSec, 'Separa el altillo. Fija con tornillos: refuerza el armario.', { rotate: true, cantos: { l: 1 } });
  const nBaldas = p.uso === 'ropa' ? 1 : 4;
  const fondoBalda = F - 20;
  add('D', 'Balda', M, { largo: sec, ancho: fondoBalda }, nBaldas * nSec,
    p.uso === 'ropa' ? 'Encima de la barra, para jerséis o cajas.' : 'Sobre soportes de balda, para poder moverlas.', { rotate: true, cantos: { l: 1 } });
  add('P', 'Puerta', M, { largo: altoPuerta, ancho: anchoPuerta }, n, `Superpuesta, con ${HOLGURA} mm de holgura entre puertas.`, { rotate: true, cantos: { l: 2, a: 2 } });
  if (p.altillo) add('Q', 'Puerta del altillo', M, { largo: altoPuertaAlt, ancho: anchoPuerta }, n, 'Igual de ancha que las de abajo, para que coincidan.', { rotate: true, cantos: { l: 2, a: 2 } });
  // Dibujo: x a lo ancho, y fondo (0 = delante), z arriba
  box(0, 0, 0, T, F, alto, 'A'); box(W - T, 0, 0, T, F, alto, 'A');
  const x0 = j => T + j * (sec + T);
  for (let j = 0; j < nSec; j++) {
    if (j) box(x0(j) - T, 0, Z + T, T, F, alto - Z - 2 * T, 'M');
    box(x0(j), 20, 0, sec, 45, Z, 'Z'); box(x0(j), F - 45, 0, sec, 45, Z, 'Z');
    box(x0(j), 0, Z, sec, F, T, 'B'); box(x0(j), 0, alto - T, sec, F, T, 'B');
    if (p.altillo) box(x0(j), 0, zAlt - T, sec, F, T, 'C');
    const techo = p.altillo ? zAlt - T : alto - T;
    if (p.uso === 'ropa') box(x0(j), 20, techo - 320, sec, fondoBalda, T, 'D');
    else for (let i = 1; i <= 4; i++) box(x0(j), 20, Math.round(Z + T + i * (techo - Z - T) / 5), sec, fondoBalda, T, 'D');
  }
  for (let i = 0; i < n; i++) {
    const x = HOLGURA + i * (anchoPuerta + HOLGURA);
    box(x, -T - 2, Z + HOLGURA, anchoPuerta, T, altoPuerta, 'P');
    if (p.altillo) box(x, -T - 2, zAlt - T / 2 + HOLGURA, anchoPuerta, T, altoPuertaAlt, 'Q');
  }
  const bis = h => h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5;
  const enSep = n - 2; // las puertas que cuelgan de un separador llevan bisagra acodada
  const filas = [[altoPuerta, 'puertas']].concat(p.altillo ? [[altoPuertaAlt, 'altillo']] : []);
  const porPuerta = filas.map(([h, q]) => `${bis(h)} por puerta${q === 'altillo' ? ' del altillo' : p.altillo ? ' de abajo' : ''}`).join(', ');
  const sumaBis = m => filas.reduce((t, [h]) => t + bis(h) * m, 0);
  const herrajes = [{ material: 'bisagra', nombre: `Bisagras de cazoleta 35 mm rectas (${porPuerta})`, cantidad: sumaBis(Math.min(2, n)) }];
  if (enSep > 0) herrajes.push({ material: 'bisagraAcodada', nombre: 'Bisagras de cazoleta 35 mm acodadas, para las puertas que cuelgan de un separador', cantidad: sumaBis(enSep) });
  if (p.uso === 'ropa') herrajes.push({ material: 'barra', nombre: `Barra de armario con soportes (córtala a ${Math.round(sec / 10)} cm)`, cantidad: Math.ceil(nSec / Math.floor(1500 / (sec + 10))) });
  else herrajes.push({ material: 'soporteBalda', nombre: 'Soportes de balda (4 por balda)', cantidad: 4 * nBaldas * nSec });
  const nPuertasTot = n * (p.altillo ? 2 : 1);
  herrajes.push(
    { material: 'tirador', nombre: 'Tiradores', cantidad: nPuertasTot },
    { material: 'escuadra', nombre: 'Escuadras para fijar a la pared', cantidad: 6 + 2 * k },
    { material: 'tornillo4x50', nombre: 'Tornillos 4×50 mm (cuerpo, baldas y escuadras)', cantidad: Math.ceil((nSec * (12 + (p.altillo ? 6 : 0) + (p.uso === 'ropa' ? 6 : 0) + 8) + (6 + 2 * k) * 2) * 1.1) },
    { material: 'tornillo3x16', nombre: 'Tornillos 3×16 mm (bisagras y tiradores)', cantidad: herrajes.filter(h => h.material.startsWith('bisagra')).reduce((s, h) => s + h.cantidad, 0) * 4 + nPuertasTot * 2 },
    { material: 'cola', nombre: 'Cola blanca para madera', cantidad: 1 },
  );
  const pasos = [
    'Comprueba el suelo con el nivel. Atornilla los zócalos (Z) bajo cada base (B), de canto, y calza con cuñas si el suelo no está plano.',
    'Monta el cuerpo de pie, ya dentro del hueco (tumbado no podrías levantarlo: choca con el techo). Atornilla las bases (B) a los zócalos y luego los laterales (A)' + (k ? ', los separadores (M)' : '') + ' y los techos (B), con cola y 3 tornillos de 4×50 por lado.',
    'Empújalo contra la pared y fija cada lateral con 3 escuadras y tacos. Mide las dos diagonales del frente: deben ser iguales.',
    p.altillo ? 'Atornilla la balda del altillo (C) en cada hueco, a la misma altura en todos.' : null,
    p.uso === 'ropa' ? `Atornilla la balda (D) y, 5 cm por debajo, los soportes de la barra. Corta la barra a ${Math.round(sec / 10)} cm y colócala.` : 'Pon los soportes y las baldas (D) a la altura que quieras.',
    `En cada puerta (P${p.altillo ? ' y Q' : ''}) haz los agujeros de las bisagras con broca Forstner de 35 mm, a 22 mm del canto y a 100 mm de los extremos (y el resto repartidos).`,
    'Cuelga las puertas, ajusta las bisagras hasta que las holguras queden iguales y pon los tiradores.',
  ].filter(Boolean);
  return anadirCantos({ piezas, herrajes, avisos, cajas, pasos,
    cifras: [[`${p.ancho / 10}×${p.alto / 10}`, 'cm de hueco'], [`${nPuertasTot}`, 'puertas']] });
}

// ---------------- Escritorio con cajonera ----------------
export const ESCRITORIO_DEFECTO = { nombre: 'Escritorio con cajonera', tablero: 'mel16', largo: 1400, fondo: 650, alto: 750, cajonera: true, cajones: 2 };
export const PARAMS_ESCRITORIO = [
  PARAM_TABLERO,
  { k: 'largo', label: 'Largo', unidad: 'cm', min: 80, max: 200, paso: 1 },
  { k: 'fondo', label: 'Fondo', unidad: 'cm', min: 50, max: 80, paso: 1, ayuda: 'Con pantalla grande, 65-70 cm para tenerla a un brazo de distancia.' },
  { k: 'alto', label: 'Alto', unidad: 'cm', min: 68, max: 80, paso: 1, ayuda: 'Lo normal es 74-75 cm. Con los brazos apoyados, los codos a 90°.' },
  { k: 'cajonera', label: 'Cajonera a un lado (en vez de costado)', tipo: 'bool' },
  { k: 'cajones', label: 'Cajones', unidad: 'ud', min: 2, max: 4, paso: 1, si: 'cajonera' },
];

/** Escritorio: tablero sobre un costado y una cajonera (o dos costados), con faldón trasero que lo arriostra y pasacables. */
export function escritorio(p) {
  const M = MATERIALES[p.tablero] ? p.tablero : 'mel16';
  const T = MATERIALES[M].grosor;
  const L = p.largo, F = p.fondo, H = p.alto;
  const CAJ = 400, ALTO_FALDON = 300;
  const piezas = [], cajas = [], avisos = [], herrajes = [];
  const add = (id, nombre, material, dims, cantidad, nota, extra = {}) => piezas.push({ id, nombre, material, cantidad, nota, ...dims, ...extra });
  const box = (x, y, z, dx, dy, dz, id) => cajas.push({ x, y, z, dx, dy, dz, id });
  const conCaj = !!p.cajonera;
  let caj = null;
  if (conCaj) {
    caj = cajonera({ tablero: M, alto: H - T, ancho: CAJ, fondo: F - 20, cajones: p.cajones || 2, zocalo: true });
    for (const pz of caj.piezas) { pz.nombre = `${pz.nombre} (cajonera)`; piezas.push(pz); }
    for (const c of caj.cajas) cajas.push({ ...c, x: c.x + L - CAJ, y: c.y + 20 });
    for (const h of caj.herrajes) if (h.material !== 'canto') herrajes.push({ ...h });
    avisos.push(...caj.avisos);
  }
  const libre = L - T - (conCaj ? CAJ : T);
  const medio = libre > 1400; // con más de 1,4 m sin apoyo el tablero cede: costado en medio
  const tramo = medio ? Math.floor((libre - T) / 2) : libre;
  if (medio) avisos.push(`Lleva un costado en medio: con ${Math.round(libre / 10)} cm sin apoyo el tablero cedería. Quedan dos huecos de ${Math.round(tramo / 10)} cm para las piernas.`);
  if (M === 'mel16' && tramo > 1000) avisos.push(`Quedan ${Math.round(libre / 10)} cm sin apoyo bajo el tablero: la melamina de 16 mm puede combarse. Con más de 1 m, mejor contrachapado o pino de 18 mm.`);
  if (tramo < 600) avisos.push(`Solo quedan ${Math.round(libre / 10)} cm para las piernas: alarga el escritorio${conCaj ? ' o quita la cajonera' : ''}.`);
  add('E', 'Tablero', M, { largo: L, ancho: F }, 1, 'Encima de todo, a ras por detrás y por los lados.', { rotate: true, cantos: { l: 2, a: 2 } });
  add('K', 'Costado', M, { largo: H - T, ancho: F }, (conCaj ? 1 : 2) + (medio ? 1 : 0), 'Pata ancha, de arriba abajo, bajo el tablero.', { rotate: true, cantos: { l: 1, a: 1 } });
  add('R', 'Faldón trasero', M, { largo: tramo, ancho: ALTO_FALDON }, medio ? 2 : 1, 'Detrás, bajo el tablero: une el costado con el otro lado y evita que el escritorio baile.', { rotate: true, cantos: { l: 1 } });
  box(0, 0, H - T, L, F, T, 'E');
  box(0, 0, 0, T, F, H - T, 'K');
  if (!conCaj) box(L - T, 0, 0, T, F, H - T, 'K');
  for (let j = 0; j < (medio ? 2 : 1); j++) box(T + j * (tramo + T), F - T - 20, H - T - ALTO_FALDON, tramo, T, ALTO_FALDON, 'R');
  if (medio) box(T + tramo, 0, 0, T, F, H - T, 'K');
  const suma = (material, nombre, cantidad) => { const h = herrajes.find(x => x.material === material); if (h) h.cantidad += cantidad; else herrajes.push({ material, nombre, cantidad }); };
  suma('tornillo4x50', 'Tornillos 4×50 mm', 4 * 3 + 2 * 3 + 8 + (medio ? 6 : 0));
  suma('escuadra', 'Escuadras para sujetar el tablero', 6);
  suma('tornillo3x16', 'Tornillos 3×16 mm', 6 * 4 + 4);
  herrajes.push({ material: 'pasacables', nombre: 'Pasacables de 60 mm', cantidad: 1 });
  if (!herrajes.some(h => h.material === 'cola')) herrajes.push({ material: 'cola', nombre: 'Cola blanca para madera', cantidad: 1 });
  const pasos = [
    ...(conCaj ? caj.pasos.map(t => t.replace(/^Monta el cuerpo/, 'Monta el cuerpo de la cajonera')) : []),
    medio ? 'Coloca el costado del medio (K) entre los dos faldones (R) y atorníllalos con 3 tornillos de 4×50 por lado.' : null,
    `Atornilla el faldón (R) al costado (K)${conCaj ? ' y al lateral de la cajonera (A)' : ' y al otro costado (K)'}, 2 cm por delante del borde de atrás, con 3 tornillos de 4×50 por lado. Comprueba con la escuadra.`,
    'Pon el tablero (E) boca abajo en el suelo, sobre una manta, y la estructura encima, también boca abajo y centrada.',
    `Atornilla las 6 escuadras por dentro${conCaj ? ', 2 en el costado, 2 en la cajonera y 2 en el faldón' : ', 2 en cada costado y 2 en el faldón'}, con tornillos de 3×16 al tablero (no más largos: lo atravesarían).`,
    'Dale la vuelta. Marca el pasacables detrás, a unos 10 cm del borde y donde vaya el ordenador, haz el agujero con una broca de corona de 60 mm y encaja el pasacables.',
  ].filter(Boolean);
  const interiores = (caj?.interiores || []).map(c => ({ ...c, x:c.x+L-CAJ, y:c.y+20 }));
  return anadirCantos({ piezas, herrajes, avisos, cajas, pasos, interiores,
    cifras: [[`${L / 10}×${F / 10}`, 'cm de tablero'], [conCaj ? `${p.cajones || 2}` : '2', conCaj ? 'cajones' : 'costados']] });
}

// ---------------- Estantería flotante ----------------
export const FLOTANTE_DEFECTO = { nombre: 'Estantería flotante', tablero: 'pino18', largo: 900, fondo: 250, baldas: 2 };
export const PARAMS_FLOTANTE = [
  { k: 'tablero', label: 'Material', tipo: 'select', opciones: OPCIONES_TABLERO.filter(o => o[0] !== 'mel16') },
  { k: 'largo', label: 'Largo', unidad: 'cm', min: 40, max: 200, paso: 1 },
  { k: 'fondo', label: 'Fondo', unidad: 'cm', min: 18, max: 30, paso: 1, ayuda: 'Para libros, 20-25 cm. Con más de 30 cm la palanca sobre la pared es demasiada.' },
  { k: 'baldas', label: 'Baldas iguales', unidad: 'ud', min: 1, max: 6, paso: 1 },
];

/** Balda hueca (tapas, frente y costados) que se encaja sobre un peine de listones atornillado a la pared. */
export function flotante(p) {
  const M = MATERIALES[p.tablero] && p.tablero !== 'mel16' ? p.tablero : 'pino18';
  const T = MATERIALES[M].grosor;
  const L = p.largo, F = p.fondo, n = p.baldas;
  const [GL, AL] = MATERIALES.trav45.seccion; // 45 de grueso (alto de la balda por dentro), 70 de ancho
  const HOLG = 3;
  const piezas = [], avisos = [], cajas = [];
  const add = (id, nombre, material, dims, cantidad, nota, extra = {}) => piezas.push({ id, nombre, material, cantidad, nota, ...dims, ...extra });
  const box = (x, y, z, dx, dy, dz, id) => cajas.push({ x, y, z, dx, dy, dz, id });
  const nCost = Math.max(2, Math.ceil((L - 2 * T) / 300) + 1);
  const largoCost = F - T - AL - HOLG;
  const nTiras = Math.ceil(n / 2), tira = Math.max(L, 2 * (F - T) + 20);
  avisos.push(`Frentes y costados miden ${GL} mm de alto: pide tiras de 23 cm y córtalos en casa con sierra circular o de calar y una regla guía (de cada tira salen los de dos baldas).`);
  if (F < 230) avisos.push('Con menos de 23 cm de fondo, la tienda puede no cortar las tapas: pídelas de 23 cm y recórtalas en casa.');
  avisos.push('Atornilla el listón de pared a ladrillo u hormigón con tacos. En pladur no aguanta peso: busca los montantes o usa tacos de expansión para pladur y pon solo cosas ligeras.');
  if (F > 250) avisos.push('Con más de 25 cm de fondo, no la cargues con más de 15 kg por metro: la palanca sobre los tacos es grande.');
  add('S', 'Tapa (arriba y abajo)', M, { largo: L, ancho: F }, 2 * n, 'Cubren el peine de listones y tapan el canto del frente.', { rotate: M !== 'pino18' });
  add('G', 'Tira para frentes y costados', M, { largo: tira, ancho: 230 }, nTiras,
    `En casa sácale 4 listones de ${GL} mm a lo largo: ${n > 1 ? 'dos frentes' : 'el frente'} (${L} mm) y los costados (${F - T} mm).`, { rotate: M !== 'pino18' });
  add('C', 'Listón de pared', 'trav45', { largo: L - 2 * T - 2 * HOLG }, n, 'Plano contra la pared, atornillado con tacos.');
  add('R', 'Costilla', 'trav45', { largo: largoCost }, nCost * n, `${nCost} por balda, atornilladas al listón de pared de canto, hacia fuera.`);
  // Dibujo: x a lo largo, y hacia la pared (0 = delante), z arriba
  for (let i = 0; i < n; i++) {
    const z = i * 380;
    box(0, 0, z, L, F, T, 'S'); box(0, 0, z + T + GL, L, F, T, 'S');
    box(0, 0, z + T, L, T, GL, 'G');
    box(0, T, z + T, T, F - T, GL, 'G'); box(L - T, T, z + T, T, F - T, GL, 'G');
    box(T + HOLG, F - AL, z + T, L - 2 * T - 2 * HOLG, AL, GL, 'C');
  }
  const tornCost = 2 * nCost * n;
  const herrajes = [
    { material: 'taco', nombre: 'Tacos de 8 mm con tornillo (listón a la pared, uno cada 30 cm)', cantidad: Math.max(3, Math.ceil(L / 300) + 1) * n },
    { material: 'tornillo6x80', nombre: 'Tornillos 6×80 mm (costillas al listón)', cantidad: tornCost },
    { material: 'tornillo4x40', nombre: 'Tornillos 4×40 mm (tapas a las costillas)', cantidad: Math.ceil(2 * nCost * 2 * n * 1.1) },
    { material: 'cola', nombre: 'Cola blanca para madera', cantidad: 1 },
  ];
  const pasos = [
    `Saca de cada tira (G) cuatro listones de ${GL} mm con la sierra y una regla guía: ${n > 1 ? 'dos frentes' : 'el frente'} de ${L} mm y costados de ${F - T} mm. Lija los cantos.`,
    `Atornilla las costillas (R) de canto al listón de pared (C), una en cada punta y el resto repartidas, con 2 tornillos de 6×80 desde detrás del listón: queda un peine.`,
    'Presenta el peine en la pared con el nivel, marca, taladra con broca de 8 mm y atorníllalo con los tacos, uno cada 30 cm.',
    'Encola el frente y los costados (G) de canto sobre una de las tapas (S), a ras del borde: queda una bandeja. Deja secar con sargentos.',
    'Sube la bandeja desde abajo hasta que las costillas queden dentro y atorníllala a ellas desde abajo. Pon la tapa de arriba (S), con cola en los cantos del frente y los costados, y atorníllala a las costillas.',
    'Lija, tapa las cabezas de tornillo con masilla del color de la madera y dale el acabado.',
  ];
  return anadirCantos({ piezas, herrajes, avisos, cajas, pasos,
    cifras: [[`${L / 10}×${F / 10}`, 'cm de balda'], [`${n}`, n === 1 ? 'balda' : 'baldas']] });
}

// ---------------- Perchero de pared ----------------
export const PERCHERO_DEFECTO = { nombre: 'Perchero de pared', largo: 900, colgadores: 5, balda: true };
export const PARAMS_PERCHERO = [
  { k: 'largo', label: 'Largo', unidad: 'cm', min: 40, max: 180, paso: 1 },
  { k: 'colgadores', label: 'Colgadores', unidad: 'ud', min: 2, max: 12, paso: 1, ayuda: 'Uno cada 15-20 cm para que los abrigos no se monten.' },
  { k: 'balda', label: 'Balda arriba', tipo: 'bool', ayuda: 'Para gorros, bolsos o llaves; va sobre dos escuadras de madera.' },
];

/** Tabla de pino atornillada a la pared con colgadores y, si se quiere, una balda encima sobre dos escuadras de madera. */
export function perchero(p) {
  const M = 'pino18', T = MATERIALES[M].grosor;
  const L = p.largo, n = p.colgadores, H = 400, D = 230;
  const piezas = [], cajas = [];
  const avisos = ['Atornilla la tabla a ladrillo u hormigón con tacos. En pladur busca los montantes o usa tacos de expansión para pladur: un perchero cargado de abrigos pesa más de lo que parece.'];
  const add = (id, nombre, dims, cantidad, nota, extra = {}) => piezas.push({ id, nombre, material: M, cantidad, nota, ...dims, ...extra });
  const box = (x, y, z, dx, dy, dz, id) => cajas.push({ x, y, z, dx, dy, dz, id });
  add('A', 'Tabla de colgadores', { largo: L, ancho: H }, 1, `Va contra la pared. Los ${n} colgadores, repartidos y a 8 cm del borde de abajo.`);
  // Dibujo: x a lo largo, y hacia la pared (0 = delante), z arriba
  box(0, D, 0, L, T, H, 'A');
  // Los colgadores, para que se lea como perchero (se pintan con el color de la tabla)
  for (let i = 0; i < n; i++) box(Math.round(L * (i + 0.5) / n) - 10, D - 60, 60, 20, 60, 70, 'A');
  if (p.balda) {
    add('B', 'Balda', { largo: L, ancho: D }, 1, 'Encima de la tabla y de las escuadras, a ras por detrás.');
    add('C', 'Cuadrado para escuadras', { largo: D, ancho: D }, 1, 'En casa, córtalo en diagonal: salen las dos escuadras.');
    box(0, 0, H, L, D + T, T, 'B');
    for (const x of [Math.min(150, L / 5), L - Math.min(150, L / 5) - T]) box(x, 0, H - D, T, D, D, 'C');
  }
  const herrajes = [
    { material: 'gancho', nombre: 'Colgadores dobles de pared (con sus tornillos)', cantidad: n },
    { material: 'taco', nombre: 'Tacos de 8 mm con tornillo (tabla a la pared)', cantidad: Math.max(2, Math.ceil(L / 400) + 1) },
  ];
  if (p.balda) herrajes.push(
    { material: 'tornillo4x40', nombre: 'Tornillos 4×40 mm (balda y escuadras)', cantidad: 4 + 2 * 3 + 2 * 2 },
    { material: 'cola', nombre: 'Cola blanca para madera', cantidad: 1 });
  const paso = Math.round(L / n);
  const pasos = [
    p.balda ? 'Corta en casa el cuadrado (C) en diagonal con la sierra de calar: salen las dos escuadras. Lija los cortes.' : null,
    `Marca en la tabla (A) los ${n} colgadores, uno cada ${Math.round(paso / 10)} cm empezando a ${Math.round(paso / 20)} cm del borde, a 8 cm de abajo. Haz agujero guía y atorníllalos.`,
    p.balda ? 'Encola la balda (B) sobre el canto de arriba de la tabla, a ras por detrás, y atorníllala desde arriba con 4 tornillos. Pon las escuadras (C) debajo, encoladas, con 3 tornillos desde la tabla y 2 desde la balda.' : null,
    `Presenta la tabla en la pared con el nivel, marca ${Math.max(2, Math.ceil(L / 400) + 1)} agujeros repartidos en la mitad de arriba, taladra con broca de 8 mm y atorníllala con los tacos.`,
    'Tapa las cabezas de los tornillos con masilla del color de la madera, lija y da el acabado.',
  ].filter(Boolean);
  return anadirCantos({ piezas, herrajes, avisos, cajas, pasos,
    cifras: [[`${L / 10}`, 'cm de largo'], [`${n}`, 'colgadores']] });
}

// ---------------- Caja o baúl ----------------
export const CAJA_DEFECTO = { nombre: 'Baúl con tapa', tablero: 'ply18', largo: 800, fondo: 400, alto: 400, tapa: true, asas: true };
export const PARAMS_CAJA = [
  PARAM_TABLERO,
  { k: 'largo', label: 'Largo', unidad: 'cm', min: 25, max: 150, paso: 1 },
  { k: 'fondo', label: 'Fondo', unidad: 'cm', min: 20, max: 80, paso: 1 },
  { k: 'alto', label: 'Alto (sin tapa)', unidad: 'cm', min: 10, max: 80, paso: 1 },
  { k: 'tapa', label: 'Tapa con bisagras', tipo: 'bool',
    ayuda: 'Lleva un compás con freno para que la tapa no se cierre de golpe.' },
  { k: 'asas', label: 'Asas a los lados', tipo: 'bool' },
];

/** Caja: frente y trasera enteros, costados entre ellos, fondo entre los cuatro y tapa encima. */
export function caja(p) {
  const M = MATERIALES[p.tablero] ? p.tablero : 'ply18';
  const T = MATERIALES[M].grosor;
  const L = p.largo, F = p.fondo, H = p.alto;
  const piezas = [], avisos = [], cajas = [];
  const add = (id, nombre, material, dims, cantidad, nota, extra = {}) => piezas.push({ id, nombre, material, cantidad, nota, ...dims, ...extra });
  const box = (x, y, z, dx, dy, dz, id) => cajas.push({ x, y, z, dx, dy, dz, id });
  add('A', 'Frente y trasera', M, { largo: L, ancho: H }, 2, 'Enteros, de punta a punta. Tapan los cantos de los costados.', { rotate: true, cantos: { l: 1, a: 2 } });
  add('B', 'Costado', M, { largo: F - 2 * T, ancho: H }, 2, 'Entre el frente y la trasera.', { rotate: true, cantos: { l: 1 } });
  add('S', 'Fondo', M, { largo: L - 2 * T, ancho: F - 2 * T }, 1, 'Entre las cuatro paredes, atornillado desde fuera.', { rotate: true });
  if (p.tapa) add('P', 'Tapa', M, { largo: L, ancho: F }, 1, 'Del tamaño exacto de la caja, a ras por todos los lados.', { rotate: true, cantos: { l: 2, a: 2 } });
  box(0, 0, 0, L, T, H, 'A'); box(0, F - T, 0, L, T, H, 'A');
  box(0, T, 0, T, F - 2 * T, H, 'B'); box(L - T, T, 0, T, F - 2 * T, H, 'B');
  box(T, T, 0, L - 2 * T, F - 2 * T, T, 'S');
  if (p.tapa) box(0, 0, H + 2, L, F, T, 'P');
  const nBis = L > 900 ? 3 : 2;
  const herrajes = [
    { material: 'tornillo4x40', nombre: 'Tornillos 4×40 mm (esquinas y fondo)', cantidad: Math.ceil((4 * Math.max(3, Math.ceil(H / 120)) + 2 * (L + F) / 150) * 1.1) },
    { material: 'cola', nombre: 'Cola blanca para madera', cantidad: 1 },
  ];
  if (p.tapa) {
    herrajes.push({ material: 'bisagraLibro', nombre: `Bisagras de libro de 60 mm (${nBis} para la tapa)`, cantidad: nBis });
    herrajes.push({ material: 'compas', nombre: 'Compás de tapa con freno', cantidad: L > 1000 ? 2 : 1 });
    herrajes.push({ material: 'tornillo3x16', nombre: 'Tornillos 3×16 mm (bisagras y compás)', cantidad: nBis * 8 + 8 });
    avisos.push('Si es para niños: pon siempre el compás con freno, para que la tapa no caiga sobre los dedos, y deja un hueco de ventilación (por ejemplo, 1 cm entre la tapa y la trasera, o dos agujeros de 2 cm).');
  }
  if (p.asas) herrajes.push({ material: 'asa', nombre: 'Asas de baúl (una en cada costado)', cantidad: 2 });
  if (L > 1000 && T < 18) avisos.push('Con más de 1 m de largo y tablero de 16 mm el fondo puede ceder: atornilla un listón debajo, en el centro.');
  const pasos = [
    'Lija los cantos y marca en el frente y la trasera (A) dónde van los costados, a ras de cada punta.',
    'Atornilla los costados (B) entre el frente y la trasera, con cola. Haz agujero guía y avellana para que no se abra el tablero.',
    'Mete el fondo (S) dentro, a ras por abajo, y atorníllalo desde fuera cada 15 cm. Comprueba que las diagonales miden lo mismo.',
    p.tapa ? `Coloca la tapa (P) encima, atornilla las ${nBis} bisagras por detrás y el compás en un costado, por dentro.` : null,
    p.asas ? 'Atornilla un asa en el centro de cada costado, a unos 8 cm del borde de arriba.' : null,
    p.tapa ? 'Redondea con lija las esquinas y los cantos de la tapa, sobre todo si es para niños.' : null,
  ].filter(Boolean);
  return anadirCantos({ piezas, herrajes, avisos, cajas, pasos,
    cifras: [[`${L / 10}×${F / 10}×${H / 10}`, 'cm (largo×fondo×alto)'], [`${Math.round((L - 2 * T) * (F - 2 * T) * (H - T) / 1e6)}`, 'litros dentro']] });
}

// ---------------- Jardinera ----------------
export const JARDINERA_DEFECTO = { nombre: 'Jardinera', tablero: 'pino18', largo: 1000, fondo: 400, alto: 350, patas: 0 };
export const PARAMS_JARDINERA = [
  { k: 'tablero', label: 'Material', tipo: 'select', opciones: OPCIONES_TABLERO.filter(o => o[0] === 'pino18' || o[0] === 'ply18') },
  { k: 'largo', label: 'Largo', unidad: 'cm', min: 30, max: 200, paso: 1 },
  { k: 'fondo', label: 'Fondo', unidad: 'cm', min: 20, max: 60, paso: 1 },
  { k: 'alto', label: 'Alto del cajón', unidad: 'cm', min: 15, max: 60, paso: 1,
    ayuda: 'Hierbas aromáticas y flores: 20-25 cm de tierra. Tomates o calabacines: 35-40 cm.' },
  { k: 'patas', label: 'Patas (alto bajo el cajón)', unidad: 'cm', min: 0, max: 80, paso: 1,
    ayuda: 'Con 50-60 cm de patas es un huerto urbano para trabajar sin agacharte. 0 = sin patas.' },
];

export function jardinera(p) {
  const M = MATERIALES[p.tablero] ? p.tablero : 'pino18';
  const T = MATERIALES[M].grosor;
  const L = p.largo, F = p.fondo, H = p.alto, PT = p.patas;
  const piezas = [], cajas = [];
  const add = (id, nombre, material, dims, cantidad, nota, extra = {}) => piezas.push({ id, nombre, material, cantidad, nota, ...dims, ...extra });
  const box = (x, y, z, dx, dy, dz, id) => cajas.push({ x, y, z, dx, dy, dz, id });
  const avisos = ['Es para exterior: dale dos manos de lasur o aceite para exterior por todas las caras antes de montarla y forra el interior con lámina impermeable, dejando los agujeros del fondo libres.'];
  if (L > 1200) avisos.push('Más de 1,2 m de largo: la tierra mojada empuja las paredes. Atornilla un listón de lado a lado por dentro, en el centro.');
  if (PT && PT + H > 1100) avisos.push('Muy alta: comprueba que no se mueve y fíjala a la pared si hay viento.');
  add('A', 'Frente y trasera', M, { largo: L, ancho: H }, 2, 'Enteros, de punta a punta.', { rotate: true });
  add('B', 'Costado', M, { largo: F - 2 * T, ancho: H }, 2, 'Entre el frente y la trasera.', { rotate: true });
  add('S', 'Fondo', M, { largo: L - 2 * T, ancho: F - 2 * T }, 1, 'Entre las paredes, 2 cm más alto que el borde para que no toque el suelo. Hazle agujeros de 10 mm cada 15 cm para que drene.', { rotate: true });
  if (PT) add('D', 'Pata', 'trav45', { largo: PT + H }, 4, 'Por fuera de los costados, en las esquinas, de arriba abajo.');
  const z0 = PT;
  const xo = PT ? 45 : 0;
  box(xo, 0, z0, L, T, H, 'A'); box(xo, F - T, z0, L, T, H, 'A');
  box(xo, T, z0, T, F - 2 * T, H, 'B'); box(xo + L - T, T, z0, T, F - 2 * T, H, 'B');
  box(xo + T, T, z0 + 20, L - 2 * T, F - 2 * T, T, 'S');
  if (PT) for (const x of [0, xo + L]) for (const y of [T, F - T - 70]) box(x, y, 0, 45, 70, PT + H, 'D');
  const area = (2 * L * H + 2 * F * H + L * F) * 2 / 1e6 + (PT ? 4 * (PT + H) * 0.23 / 1e3 : 0);
  const herrajes = [
    { material: 'tornilloInox', nombre: 'Tornillos 4×40 mm inoxidables o bicromatados (exterior)', cantidad: Math.ceil((4 * Math.max(3, Math.ceil(H / 100)) + 2 * (L + F) / 150 + (PT ? 16 : 0)) * 1.1) },
    { material: 'lasur', nombre: `Lasur o aceite para exterior, botes de 750 ml (${String(Math.ceil(area * 10) / 10).replace('.', ',')} m² a dos manos)`, cantidad: Math.max(1, Math.ceil(area * 2 / 10 / 0.75)) },
    { material: 'lamina', nombre: 'Lámina impermeable o geotextil para forrar por dentro', cantidad: 1 },
  ];
  const pasos = [
    'Lija todas las piezas y dales la primera mano de lasur antes de montar, sobre todo en los cantos y el fondo.',
    'Atornilla los costados (B) entre el frente y la trasera (A).',
    'Taladra el fondo (S) con agujeros de 10 mm cada 15 cm y atorníllalo dentro, 2 cm por encima del borde de abajo.',
    PT ? 'Atornilla las cuatro patas (D) por fuera de los costados, en las esquinas, con 4 tornillos cada una. Comprueba que no cojea.' : null,
    'Da la segunda mano de lasur. Grapa la lámina por dentro, sin tapar los agujeros, y rellena con grava abajo y tierra encima.',
  ].filter(Boolean);
  return { piezas, herrajes, avisos, cajas, pasos,
    cifras: [[`${L / 10}×${F / 10}`, 'cm'], [`${Math.round((L - 2 * T) * (F - 2 * T) * (H - T - 20) / 1e6)}`, 'litros de tierra']] };
}

// ---------------- Cama ----------------
export const COLCHONES = [['90x190', '90×190 (individual)'], ['105x190', '105×190'], ['135x190', '135×190 (matrimonio)'], ['150x190', '150×190'], ['150x200', '150×200'], ['160x200', '160×200'], ['180x200', '180×200']];
export const CAMA_DEFECTO = { nombre: 'Cama', tablero: 'pino18', colchon: '135x190', alto: 350, cabecero: true, altoCabecero: 600 };
export const PARAMS_CAMA = [
  { k: 'colchon', label: 'Colchón (cm)', tipo: 'select', opciones: COLCHONES.map(([id, t]) => [id, t, 'Mide tu colchón: la cama sale 1 cm más holgada para que entre sin forzar.']) },
  { k: 'tablero', label: 'Material del marco', tipo: 'select', opciones: OPCIONES_TABLERO.filter(o => o[0] === 'pino18' || o[0] === 'ply18') },
  { k: 'alto', label: 'Alto del marco', unidad: 'cm', min: 25, max: 50, paso: 1,
    ayuda: 'Del suelo al borde de arriba. Con el colchón encima, sube unos 20 cm más. Entre 35 y 45 cm es cómodo para sentarse.' },
  { k: 'cabecero', label: 'Con cabecero', tipo: 'bool' },
  { k: 'altoCabecero', label: 'Alto del cabecero sobre el marco', unidad: 'cm', min: 30, max: 90, paso: 1, si: 'cabecero' },
];

export function cama(p) {
  const M = MATERIALES[p.tablero] ? p.tablero : 'pino18';
  const T = MATERIALES[M].grosor;
  const [W, Lc] = (COLCHONES.some(c => c[0] === p.colchon) ? p.colchon : '135x190').split('x').map(n => Number(n) * 10);
  const IW = W + 10, IL = Lc + 10, HL = 230, H = p.alto, zL = H - HL, zLama = H - 48;
  const piezas = [], cajas = [];
  const add = (id, nombre, material, dims, cantidad, nota, extra = {}) => piezas.push({ id, nombre, material, cantidad, nota, ...dims, ...extra });
  const box = (x, y, z, dx, dy, dz, id) => cajas.push({ x, y, z, dx, dy, dz, id });
  const central = W >= 1350;
  const LAMA = 110, nLamas = Math.ceil((IL + 60) / (LAMA + 60)), nTiras = Math.ceil(nLamas / 2);
  // Hueco real entre lamas repartidas de punta a punta (a medio cm, por abajo para que quepan): con 6 cm fijos no cabían
  const huecoLamas = String(nLamas > 1 ? Math.floor((IL - nLamas * LAMA) / (nLamas - 1) / 5) / 2 : 0).replace('.', ',');
  const avisos = ['Las lamas se sacan en casa: pide tiras de 23 cm y pártelas a lo largo en dos con sierra circular o de calar y una regla guía.'];
  if (central) avisos.push('Con colchón de 135 cm o más lleva una viga central con dos patas: sin ella las lamas ceden con el peso.');
  add('A', 'Lateral', M, { largo: IL + 2 * T, ancho: HL }, 2, 'De punta a punta, por fuera de los testeros.', { rotate: M !== 'pino18' });
  add('B', 'Testero (pie y cabeza)', M, { largo: IW, ancho: HL }, 2, 'Entre los dos laterales.', { rotate: M !== 'pino18' });
  add('C', 'Pata', 'pata70', { largo: zLama }, 4, 'En cada esquina, por dentro. Queda 48 mm por debajo del borde: ahí apoyan las lamas.');
  add('D', 'Listón de apoyo de las lamas', 'trav45', { largo: IL - 140 }, 2, 'Por dentro de cada lateral, entre las patas, de canto.');
  if (central) {
    add('E', 'Viga central', 'trav45', { largo: IL }, 1, 'De testero a testero, por el centro y de canto.');
    add('F', 'Pata central', 'pata70', { largo: zLama - 70 }, 2, 'Debajo de la viga central, a un tercio de cada punta.');
  }
  add('G', 'Tira para lamas', 'ply18', { largo: IW, ancho: 230 }, nTiras, `Pídela de 23 cm. En casa pártela a lo largo en dos lamas de unos 11 cm: salen ${nLamas} lamas (alguna sobra).`, { rotate: true });
  // El cabecero va de contrachapado de una pieza: cabe en el sobrante del tablero de las lamas y ahorra dos tableros de pino.
  const nCab = p.cabecero ? 1 : 0;
  if (nCab) add('H', 'Cabecero', 'ply18', { largo: IW + 2 * T, ancho: p.altoCabecero + HL }, 1,
    'De contrachapado, de una pieza. Atornillado por fuera del testero de la cabeza.', { rotate: true });
  // Dibujo: x a lo largo, y a lo ancho, z hacia arriba
  const XL = IL + 2 * T, YW = IW + 2 * T;
  box(0, 0, zL, XL, T, HL, 'A'); box(0, YW - T, zL, XL, T, HL, 'A');
  box(0, T, zL, T, IW, HL, 'B'); box(XL - T, T, zL, T, IW, HL, 'B');
  for (const x of [T, XL - T - 70]) for (const y of [T, YW - T - 70]) box(x, y, 0, 70, 70, zLama, 'C');
  box(T + 70, T, zLama - 70, IL - 140, 45, 70, 'D'); box(T + 70, YW - T - 45, zLama - 70, IL - 140, 45, 70, 'D');
  if (central) {
    // la viga central (E) queda tapada por las lamas: no se dibuja (el orden de pintado la sacaría por encima)
    for (const x of [T + IL / 3, T + 2 * IL / 3]) box(Math.round(x - 35), YW / 2 - 35, 0, 70, 70, zLama - 70, 'F');
  }
  const paso = nLamas > 1 ? (IL - LAMA) / (nLamas - 1) : 0;
  for (let i = 0; i < nLamas; i++) box(Math.round(T + i * paso), T, zLama, LAMA, IW, 18, 'G');
  if (nCab) {
    const hT = Math.round((p.altoCabecero + HL) / nCab);
    for (let i = 0; i < nCab; i++) box(-T, 0, zL + i * hT, T, YW, hT, 'H');
  }
  const tornLargos = 16 + (central ? 8 : 0) + (nCab ? 6 : 0);
  const herrajes = [
    { material: 'tornillo6x80', nombre: 'Tornillos 6×80 mm (patas, testeros y cabecero)', cantidad: tornLargos },
    { material: 'tornillo4x40', nombre: 'Tornillos 4×40 mm (listones y lamas)', cantidad: Math.ceil((2 * Math.ceil(IL / 250) + nLamas * (central ? 5 : 4) + nCab * 4) * 1.1) },
    { material: 'cola', nombre: 'Cola blanca para madera', cantidad: 1 },
  ];
  const pasos = [
    'Atornilla el listón de apoyo (D) por dentro de cada lateral (A), de canto y a 48 mm del borde de arriba, con cola y un tornillo desde fuera cada 25 cm.',
    'Atornilla una pata (C) por dentro de cada punta de los laterales (A), pegada al listón, con 2 tornillos largos.',
    'Une los laterales con los testeros (B): cada testero va entre los laterales y se atornilla a las patas (C). Mide las dos diagonales: deben ser iguales.',
    central ? 'Atornilla la viga central (E) de testero a testero (B), por el centro, y pon debajo las dos patas centrales (F), a un tercio de cada punta.' : null,
    nCab ? 'Atornilla el cabecero (H) por fuera del testero de la cabeza (B), con 6 tornillos largos.' : null,
    `Parte cada tira (G) a lo largo en dos lamas de unos 11 cm con la sierra y una regla guía, y lija los cantos. Reparte las ${nLamas} lamas sobre los listones con unos ${huecoLamas} cm entre ellas (corta un taco de ${huecoLamas} cm para usarlo de guía) y atornilla cada punta con 2 tornillos${central ? ', y 1 más en la viga central' : ''}.`,
  ].filter(Boolean);
  const interiores = central ? [{ id:'E', x:T, y:(YW-45)/2, z:zLama-70, dx:IL, dy:45, dz:70, mat:'trav45' }] : [];
  return { piezas, herrajes, avisos, cajas, pasos, interiores,
    cifras: [[`${W / 10}×${Lc / 10}`, 'cm de colchón'], [`${nLamas}`, 'lamas']] };
}

// ---------------- Panel de herramientas ----------------
export const PANEL_DEFECTO = { nombre: 'Panel de herramientas', tablero: 'ply18', ancho: 1200, alto: 800, filas: 4 };
export const PARAMS_PANEL = [
  { k: 'tablero', label: 'Material', tipo: 'select', opciones: OPCIONES_TABLERO.filter(o => o[0] === 'ply18').concat([['osb15', 'OSB 15 mm', 'El más barato. Aguanta menos peso en los listones: no cuelgues máquinas pesadas.']]) },
  { k: 'ancho', label: 'Ancho', unidad: 'cm', min: 40, max: 244, paso: 1 },
  { k: 'alto', label: 'Alto', unidad: 'cm', min: 40, max: 122, paso: 1 },
  { k: 'filas', label: 'Filas de listones de cuelgue', unidad: 'ud', min: 1, max: 8, paso: 1,
    ayuda: 'Listones cortados a 45° (sistema «french cleat»): cuelgas soportes y los cambias de sitio cuando quieras.' },
];

export function panel(p) {
  const M = MATERIALES[p.tablero] ? p.tablero : 'ply18';
  const T = MATERIALES[M].grosor;
  const W = p.ancho, H = p.alto, n = p.filas;
  const piezas = [], avisos = [], cajas = [];
  const add = (id, nombre, material, dims, cantidad, nota, extra = {}) => piezas.push({ id, nombre, material, cantidad, nota, ...dims, ...extra });
  const box = (x, y, z, dx, dy, dz, id) => cajas.push({ x, y, z, dx, dy, dz, id });
  const TIRA = 230; // la tienda corta como mínimo 23 cm; en casa se parte en dos a 45°
  const paso = Math.floor(H / n);
  if (paso < 150) avisos.push(`Las filas quedan a ${Math.round(paso / 10)} cm: con menos de 15 cm no caben las herramientas. Quita alguna fila.`);
  avisos.push('Los listones de cuelgue se cortan a 45° en casa: hace falta una sierra circular o de calar que incline la hoja a 45°.');
  add('A', 'Panel', M, { largo: W, ancho: H }, 1, 'Va atornillado a la pared con tacos.', { rotate: true });
  add('C', 'Tira para listones de cuelgue', M, { largo: W, ancho: TIRA }, n,
    'Pídela de 23 cm de ancho. En casa pártela a lo largo por la mitad con la hoja a 45°: salen dos listones de unos 11 cm. Uno va al panel y el otro se trocea para hacer soportes de herramientas.', { rotate: true });
  box(0, 0, 0, W, T, H, 'A');
  for (let i = 0; i < n; i++) box(0, -T, Math.round(H - (i + 1) * paso + 10), W, T, 110, 'C');
  const herrajes = [
    { material: 'taco', nombre: 'Tacos de 8 mm con tornillo 5×60 para pared', cantidad: 2 * Math.max(2, Math.ceil(W / 400) + 1) },
    { material: 'tornillo4x40', nombre: 'Tornillos 4×40 mm (listones al panel y soportes)', cantidad: Math.ceil(n * (Math.ceil(W / 150) + 1) * 1.2 + 20) },
    { material: 'cola', nombre: 'Cola blanca para madera', cantidad: 1 },
  ];
  const pasos = [
    'Corta cada tira (C) a lo largo por la mitad con la hoja inclinada a 45°. Sujétala bien con sargentos y usa una regla guía.',
    `Atornilla un listón en cada fila, cada ${Math.round(paso / 10)} cm, con la cara inclinada hacia arriba y hacia la pared, con cola y un tornillo cada 15 cm.`,
    'Presenta el panel (A) en la pared con un nivel, marca los agujeros y taladra con broca de pared de 8 mm. Antes, comprueba que no hay tubos ni cables.',
    'Atornilla el panel con los tacos, uno en cada esquina y los demás repartidos.',
    'Con los listones sobrantes haz los soportes: un trozo de listón con la inclinación hacia abajo y, pegado delante, lo que sujete cada herramienta.',
  ];
  return { piezas, herrajes, avisos, cajas, pasos,
    cifras: [[`${W / 10}×${H / 10}`, 'cm'], [`${n}`, n === 1 ? 'fila de cuelgue' : 'filas de cuelgue']] };
}

// ---------------- Diseño propio (js/diseno.js) ----------------
// Es INICIOS.caja de diseno.js ya limpio (aquí escrito tal cual: diseno.js importa este módulo y no se le puede llamar al cargar)
export const DISENO_DEFECTO = { nombre: 'Mi diseño', ancho: 800, fondo: 400, alto: 818, dis: [
  { n: 'Lateral', m: 'ply18', t: 'x', x: 0, y: 0, z: 0, dx: 18, dy: 400, dz: 800, f: 'recta', r: 0, b: 0 },
  { n: 'Lateral', m: 'ply18', t: 'x', x: 782, y: 0, z: 0, dx: 18, dy: 400, dz: 800, f: 'recta', r: 0, b: 0 },
  { n: 'Base', m: 'ply18', t: 'z', x: 18, y: 0, z: 0, dx: 764, dy: 400, dz: 18, f: 'recta', r: 0, b: 0 },
  { n: 'Tapa', m: 'ply18', t: 'z', x: 0, y: 0, z: 800, dx: 800, dy: 400, dz: 18, f: 'redondeada', r: 30, b: 0 },
  { n: 'Balda', m: 'ply18', t: 'z', x: 18, y: 0, z: 400, dx: 764, dy: 382, dz: 18, f: 'recta', r: 0, b: 0 },
  { n: 'Trasera', m: 'ply3', t: 'y', x: 18, y: 397, z: 18, dx: 764, dy: 3, dz: 782, f: 'recta', r: 0, b: 0 },
] };
export const PARAMS_DISENO = [
  { k: 'ancho', label: 'Ancho total', unidad: 'cm', min: 5, max: 400, paso: 1 },
  { k: 'fondo', label: 'Fondo total', unidad: 'cm', min: 1, max: 400, paso: 1 },
  { k: 'alto', label: 'Alto total', unidad: 'cm', min: 1, max: 400, paso: 1, ayuda: 'Al cambiar las medidas, las piezas largas se estiran y las demás se recolocan.' },
];

export const PLANTILLAS = {
  banco: { nombre: 'Banco de trabajo', defecto: BANCO_DEFECTO, params: PARAMS_BANCO, fn: banco,
    sub: 'Banco con ruedas, tablero de contrachapado y balda de OSB. Cambia las medidas y se recalcula todo.' },
  mesa: { nombre: 'Mesa', defecto: MESA_DEFECTO, params: PARAMS_MESA, fn: mesa,
    sub: 'Mesa o escritorio de patas de pino y tablero de contrachapado. Cambia las medidas y se recalcula todo.' },
  estanteria: { nombre: 'Estantería', defecto: ESTANTERIA_DEFECTO, params: PARAMS_ESTANTERIA, fn: estanteria,
    sub: 'Estantería de baldas fijas. Cambia las medidas o el material y se recalcula todo.' },
  cajonera: { nombre: 'Cajonera', defecto: CAJONERA_DEFECTO, params: PARAMS_CAJONERA, fn: cajonera,
    sub: 'Cuerpo y cajones con guías de bolas y frentes superpuestos.' },
  flotante: { nombre: 'Estantería flotante', defecto: FLOTANTE_DEFECTO, params: PARAMS_FLOTANTE, fn: flotante,
    sub: 'Baldas sin soportes a la vista: una caja hueca que se encaja sobre listones atornillados a la pared.' },
  perchero: { nombre: 'Perchero de pared', defecto: PERCHERO_DEFECTO, params: PARAMS_PERCHERO, fn: perchero,
    sub: 'Tabla de pino con colgadores atornillada a la pared y, si quieres, una balda encima. Cambia el largo y se recalcula todo.' },
  escritorio: { nombre: 'Escritorio', defecto: ESCRITORIO_DEFECTO, params: PARAMS_ESCRITORIO, fn: escritorio,
    sub: 'Tablero sobre un costado y una cajonera, con faldón trasero y pasacables. Cambia las medidas y se recalcula todo.' },
  empotrado: { nombre: 'Armario empotrado', defecto: EMPOTRADO_DEFECTO, params: PARAMS_EMPOTRADO, fn: empotrado,
    sub: 'Para un hueco entre paredes, de suelo a techo: barra o baldas, altillo y puertas. Mide el hueco y se recalcula todo.' },
  armario: { nombre: 'Armario', defecto: ARMARIO_DEFECTO, params: PARAMS_ARMARIO, fn: armario,
    sub: 'Armario con puertas de bisagra de cazoleta y baldas.' },
  caja: { nombre: 'Caja o baúl', defecto: CAJA_DEFECTO, params: PARAMS_CAJA, fn: caja,
    sub: 'Caja de cuatro paredes con fondo y tapa con bisagras. Para juguetes, herramientas o leña.' },
  jardinera: { nombre: 'Jardinera', defecto: JARDINERA_DEFECTO, params: PARAMS_JARDINERA, fn: jardinera,
    sub: 'Cajón de cultivo con fondo drenante, con o sin patas.' },
  panel: { nombre: 'Panel de herramientas', defecto: PANEL_DEFECTO, params: PARAMS_PANEL, fn: panel,
    sub: 'Panel de pared con listones a 45° para colgar y mover las herramientas.' },
  cama: { nombre: 'Cama', defecto: CAMA_DEFECTO, params: PARAMS_CAMA, fn: cama,
    sub: 'Cama de matrimonio o individual con somier de lamas y cabecero. Elige tu colchón y se recalcula todo.' },
  medida: { nombre: 'A medida', defecto: MEDIDA_DEFECTO, params: [], fn: aMedida,
    sub: 'Escribe tus propias piezas y calcula cortes y compra.' },
  diseno: { nombre: 'Diseño propio', defecto: DISENO_DEFECTO, params: PARAMS_DISENO, fn: disenoPropio,
    sub: 'Diseñado pieza a pieza. Cambia el ancho, el fondo o el alto y las piezas se estiran solas.' },
};

// Cada caja del dibujo lleva el material de su pieza (para pintarla como pino, contrachapado, melamina, OSB…)
for (const pl of Object.values(PLANTILLAS)) {
  const fn = pl.fn;
  pl.fn = p => {
    const d = fn(p);
    const mat = Object.fromEntries((d.piezas || []).map(x => [x.id, x.material]));
    for (const c of d.cajas || []) if (!c.mat) c.mat = mat[c.id] ?? (c.id === 'R' ? 'rueda' : undefined);
    return d;
  };
}
