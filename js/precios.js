// Precios orientativos con IVA (península), consultados en diciembre de 2026.
// estado: 'web' = visto en la web de la tienda; 'estimado' = calculado o aproximado, hay que confirmarlo.
// Los precios cambian por tienda y por provincia: el usuario puede corregirlos en la app.

export const FECHA_PRECIOS = 'diciembre 2026';
// Margen que aplicamos a los precios aproximados para dar una horquilla del total.
export const MARGEN_ESTIMADO = 0.2;

export const TIENDAS = [
  {
    id: 'leroy', nombre: 'Leroy Merlin', color: '#5a8f29',
    corte: { precio: 0, estado: 'web', nota: 'Corte gratis en tableros comprados en la tienda. Pieza mínima 23×23 cm.' ,
      url: 'https://www.leroymerlin.es/servicios/servicio-de-corte-de-madera.html' },
    dominio: 'leroymerlin.es',
  },
  {
    id: 'obramat', nombre: 'Obramat', color: '#e2001a',
    corte: { precio: 0, estado: 'estimado', nota: 'Pregunta en el mostrador de corte si se cobra por corte.' },
    dominio: 'obramat.es',
  },
  {
    id: 'bricodepot', nombre: 'Brico Depôt', color: '#f39200',
    corte: { precio: 0, estado: 'estimado', nota: 'Pregunta en la tienda si se cobra por corte.' },
    dominio: 'bricodepot.es',
  },
];

// Productos por material y tienda. largo/ancho en mm para tableros; largo en mm para listones;
// unidades por envase para tornillos.
export const PRODUCTOS = {
  pata70: {
    leroy: { nombre: 'Listón de pino 70×70 mm, 2,4 m', largo: 2400, precio: 17.95, estado: 'estimado', q: 'liston pino 70x70',
      nota: 'La web no lo vende suelto: pregunta en la tienda. Alternativa: pack de 5 listones de 69×58 mm de 3 m.' },
    obramat: { nombre: 'Listón de abeto cepillado 2400×70×70 mm', largo: 2400, precio: 16.45, estado: 'web',
      nota: 'Abeto: sirve igual que el pino. Precio sin impuestos 13,59 € + 21 % IVA.',
      url: 'https://www.obramat.es/productos/liston-de-abeto-cepillado-2400x70x70mm-10977953.html' },
    bricodepot: { nombre: 'Listón de pino cepillado 70×70 mm, 2,4 m', largo: 2400, precio: 13.95, estado: 'estimado', q: 'liston 70x70' },
  },
  trav45: {
    leroy: { nombre: 'Travesaño de pino 2400×45×70 mm (autoclave)', largo: 2400, precio: 8.23, estado: 'web',
      nota: 'Tratado para exterior (verde). Hay listones de abeto cepillado parecidos.',
      url: 'https://www.leroymerlin.es/productos/travesano-madera-pino-2400x45x70mm-clase-de-uso-4-92306665.html' },
    obramat: { nombre: 'Listón de abeto sin cepillar 2400×70×40 mm', largo: 2400, precio: 7.90, estado: 'web',
      nota: 'Sección 70×40, la más cercana a 45×70 que tiene la web. Pide 45×70 en la tienda si lo hay.',
      url: 'https://www.obramat.es/productos/liston-de-abeto-sin-cepillar-2400x70x40mm-10786083.html' },
    bricodepot: { nombre: 'Listón de madera cepillada 240×7 cm', largo: 2400, precio: 7.49, estado: 'web',
      nota: 'Comprueba en la etiqueta que el grueso es de unos 45 mm.',
      url: 'https://www.bricodepot.es/liston-de-madera-cepillada-306334' },
  },
  ply18: {
    leroy: { nombre: 'Tablero contrachapado crudo 122×250 cm, 18 mm', largo: 2500, ancho: 1220, precio: 109, estado: 'web',
      url: 'https://www.leroymerlin.es/productos/tablero-de-contrachapado-crudo-122x250x1-cm-anchoxaltoxgrosor-18896535.html' },
    obramat: { nombre: 'Tablero contrachapado de pino 244×122 cm, 18 mm', largo: 2440, ancho: 1220, precio: 62, estado: 'estimado',
      nota: 'En la web vimos el de 15 mm a 54 €; el de 18 mm debe rondar este precio.', q: 'contrachapado pino 18mm' },
    bricodepot: { nombre: 'Tablero contrachapado natural 244×122 cm, 18 mm', largo: 2440, ancho: 1220, precio: 77, estado: 'estimado',
      nota: 'El contrachapado más caro de su web cuesta 77 €; el de 10 mm, 63 €. Confírmalo en tienda.', q: 'contrachapado 18 mm' },
  },
  osb15: {
    leroy: { nombre: 'Tablero OSB de pino 125×250 cm, 15 mm', largo: 2500, ancho: 1250, precio: 46.99, estado: 'web',
      url: 'https://www.leroymerlin.es/productos/tablero-osb-virutas-de-madera-de-pino-canto-recto-125x250x1-5cm-anchoxaltoxgrosor-87707513.html' },
    obramat: { nombre: 'Tablero OSB3 250×125×1,5 cm', largo: 2500, ancho: 1250, precio: 35.95, estado: 'web',
      url: 'https://www.obramat.es/productos/tablero-osb3-250x125x1-5cm-10590825.html' },
    bricodepot: { nombre: 'Tablero de OSB natural 250×125×1,5 cm', largo: 2500, ancho: 1250, precio: 28, estado: 'web',
      url: 'https://www.bricodepot.es/tablero-de-osb-natural-250-x-125-x-1-5-cm-8421468411849' },
  },
  ply3: {
    leroy: { nombre: 'Tablero contrachapado crudo 122×250 cm, 3 mm', largo: 2500, ancho: 1220, precio: 30.99, estado: 'web',
      url: 'https://www.leroymerlin.es/productos/tablero-de-contrachapado-crudo-122x250x1-cm-anchoxaltoxgrosor-18896535.html' },
    obramat: { nombre: 'Tablero contrachapado 244×122 cm, 3 mm', largo: 2440, ancho: 1220, precio: 16.95, estado: 'estimado', q: 'contrachapado 3mm 244x122' },
    bricodepot: { nombre: 'Tablero contrachapado 244×122 cm, 3 mm', largo: 2440, ancho: 1220, precio: 15.95, estado: 'estimado', q: 'contrachapado 3 mm' },
  },
  rueda: {
    leroy: { nombre: 'Rueda giratoria Ø100 mm con freno', unidades: 1, precio: 12.99, estado: 'estimado', q: 'rueda giratoria freno 100mm' },
    obramat: { nombre: 'Rueda con freno poliuretano giratoria inox Ø100 mm (130 kg)', unidades: 1, precio: 36.22, estado: 'web',
      nota: 'Rueda de gama alta. Puede haber otras más baratas en tienda.',
      url: 'https://www.obramat.es/productos/rueda-con-freno-poliuretano-giratoria-acero-inoxidable-100-mm-10569524.html' },
    bricodepot: { nombre: 'Rueda giratoria Ø10 cm con pletina y freno', unidades: 1, precio: 14.95, estado: 'web',
      url: 'https://www.bricodepot.es/rueda-giratoria-o-10-cm-con-pletina-y-freno-5010952855394' },
  },
  tornillo6x80: {
    leroy: { nombre: 'Tornillo madera 6×80 mm, caja de 50', unidades: 50, precio: 9.95, estado: 'estimado', q: 'tornillo madera 6x80' },
    obramat: { nombre: 'Tornillos para madera cincados 6×80 mm, caja de 100', unidades: 100, precio: 5.85, estado: 'web',
      url: 'https://www.obramat.es/productos/tornillos-para-madera-cincados-6x80mm-100uds-10284813.html' },
    bricodepot: { nombre: 'Tornillo madera 6×80 mm, caja de 50', unidades: 50, precio: 7.50, estado: 'estimado', q: 'tornillo 6x80' },
  },
  tornillo4x40: {
    leroy: { nombre: 'Tornillo madera 4×40 mm, caja de 100', unidades: 100, precio: 5.95, estado: 'estimado', q: 'tornillo madera 4x40' },
    obramat: { nombre: 'Tornillo madera 4×40 mm, caja de 100', unidades: 100, precio: 4.95, estado: 'estimado', q: 'tornillo madera 4x40' },
    bricodepot: { nombre: 'Tornillo madera 4×40 mm, caja de 100', unidades: 100, precio: 4.50, estado: 'estimado', q: 'tornillo 4x40' },
  },
  tornillo5x40: {
    leroy: { nombre: 'Tornillo madera 5×40 mm, caja de 50', unidades: 50, precio: 4.95, estado: 'estimado', q: 'tornillo madera 5x40' },
    obramat: { nombre: 'Tornillo madera 5×40 mm, caja de 50', unidades: 50, precio: 3.95, estado: 'estimado', q: 'tornillo madera 5x40' },
    bricodepot: { nombre: 'Tornillo madera 5×40 mm, caja de 50', unidades: 50, precio: 3.75, estado: 'estimado', q: 'tornillo 5x40' },
  },
  tornillo4x50: {
    leroy: { nombre: 'Tornillo madera 4×50 mm, caja de 100', unidades: 100, precio: 6.95, estado: 'estimado', q: 'tornillo madera 4x50' },
    obramat: { nombre: 'Tornillo madera 4×50 mm, caja de 100', unidades: 100, precio: 5.75, estado: 'estimado', q: 'tornillo madera 4x50' },
    bricodepot: { nombre: 'Tornillo madera 4×50 mm, caja de 100', unidades: 100, precio: 5.50, estado: 'estimado', q: 'tornillo 4x50' },
  },
  tornillo3x16: {
    leroy: { nombre: 'Tornillo madera 3×16 mm, caja de 100', unidades: 100, precio: 3.95, estado: 'estimado', q: 'tornillo madera 3x16' },
    obramat: { nombre: 'Tornillo madera 3×16 mm, caja de 100', unidades: 100, precio: 2.95, estado: 'estimado', q: 'tornillo madera 3x16' },
    bricodepot: { nombre: 'Tornillo madera 3×16 mm, caja de 100', unidades: 100, precio: 2.95, estado: 'estimado', q: 'tornillo 3x16' },
  },
  escuadra: {
    leroy: { nombre: 'Escuadra antivuelco para muebles', unidades: 1, precio: 3.49, estado: 'estimado', q: 'antivuelco muebles' },
    obramat: { nombre: 'Escuadra de acero 40×40 mm', unidades: 1, precio: 1.20, estado: 'estimado', q: 'escuadra acero 40' },
    bricodepot: { nombre: 'Escuadra de acero 40×40 mm', unidades: 1, precio: 1.10, estado: 'estimado', q: 'escuadra 40' },
  },
  guia: {
    leroy: { nombre: 'Guía de cajón de bolas, apertura total (1 unidad)', unidades: 1, precio: 7.38, estado: 'web',
      nota: 'Precio de la de 45 cm. Cada cajón lleva 2. Compra el largo que indica el despiece.',
      url: 'https://www.leroymerlin.es/productos/guia-para-cajon-de-bolas-45-cm-apertura-total-fijacion-lateral-carga-20-kg-81888026.html' },
    obramat: { nombre: 'Guía de cajón de bolas, extracción total (1 unidad)', unidades: 1, precio: 6.50, estado: 'estimado', q: 'guia cajon bolas extraccion total' },
    bricodepot: { nombre: 'Guía de cajón de bolas (1 unidad)', unidades: 1, precio: 5.95, estado: 'estimado', q: 'guia cajon bolas' },
  },
  bisagra: {
    leroy: { nombre: 'Bisagra de cazoleta 35 mm recta (superpuesta), pack de 2', unidades: 2, precio: 6.99, estado: 'estimado', q: 'bisagra cazoleta 35 recta' },
    obramat: { nombre: 'Bisagra de cazoleta 35 mm, 105°, recta, pack de 2', unidades: 2, precio: 5.30, estado: 'web',
      url: 'https://www.obramat.es/bisagra-de-cazoleta-35mm-apertura-105-recta-2-uds-25047084.html' },
    bricodepot: { nombre: 'Bisagra de cazoleta 35 mm recta, pack de 2', unidades: 2, precio: 4.95, estado: 'estimado', q: 'bisagra cazoleta 35' },
  },
  tirador: {
    leroy: { nombre: 'Tirador o pomo de mueble', unidades: 1, precio: 2.95, estado: 'estimado', q: 'tirador mueble' },
    obramat: { nombre: 'Tirador o pomo de mueble', unidades: 1, precio: 1.95, estado: 'estimado', q: 'tirador mueble' },
    bricodepot: { nombre: 'Tirador o pomo de mueble', unidades: 1, precio: 1.75, estado: 'estimado', q: 'tirador mueble' },
  },
  cola: {
    leroy: { nombre: 'Cola blanca Ceys para madera 250 g', unidades: 1, precio: 3.39, estado: 'web',
      url: 'https://www.leroymerlin.es/productos/cola-blanca-ceys-250-gr-para-madera-resiste-a-las-vibraciones-para-unir-materiales-17579142.html' },
    obramat: { nombre: 'Cola blanca con autoaplicador 250 g', unidades: 1, precio: 1.95, estado: 'web',
      url: 'https://www.obramat.es/productos/cola-blanca-con-autoaplicador-250g-10890264.html' },
    bricodepot: { nombre: 'Cola blanca para madera 250 g', unidades: 1, precio: 3.95, estado: 'estimado', q: 'cola blanca' },
  },
};

/** Enlace a una búsqueda del producto en la web de la tienda (vía buscador). */
export function enlaceBusqueda(tienda, q) {
  return `https://www.google.com/search?q=${encodeURIComponent(`site:${tienda.dominio} ${q}`)}`;
}
