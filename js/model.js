// Plantillas de muebles: de unos pocos parámetros a una lista de piezas.
// Medidas en mm. Ejes del modelo 3D: x = largo, y = fondo, z = alto.

export const MATERIALES = {
  pata70: { tipo: 'lineal', nombre: 'Listón pino 70×70 mm', seccion: [70, 70] },
  trav45: { tipo: 'lineal', nombre: 'Listón pino 45×70 mm', seccion: [45, 70] },
  ply18: { tipo: 'tablero', nombre: 'Contrachapado 18 mm', grosor: 18 },
  osb15: { tipo: 'tablero', nombre: 'OSB 15 mm', grosor: 15 },
};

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

  return { piezas, herrajes, avisos, cajas, medidas: { Ls, As, altPata, L, A, alto: p.alto } };
}
