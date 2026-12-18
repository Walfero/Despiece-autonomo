// Genera supabase/ejemplos-plantillas.sql: ejemplos de cama, armario empotrado, escritorio, estantería flotante, perchero y los bancos de recibidor y de terraza.
// Van marcados (ejemplo = true, autor «Taller Despiece (ejemplos)») y solo se borran y vuelven a crear estos: los de estas plantillas y,
// de los diseños propios (plantilla 'diseno'), solo los de este archivo por su título (los de ejemplos-diseno.sql no se tocan).
// Uso: node tools/ejemplos-plantillas.mjs > supabase/ejemplos-plantillas.sql
import { CATALOGO } from '../js/catalogo.js';
import { PLANTILLAS } from '../js/model.js';
import { estadoVacio, copia } from '../js/estado.js';
import { hashActual } from '../js/enlace.js';
import { calcular } from '../js/calculo.js';

const EJEMPLOS = [
  ['cama', 'Cama de matrimonio 135×190 con cabecero', 'Marco de pino macizo, somier de lamas sacadas de tiras de contrachapado y viga central para que no ceda.', {}],
  ['cama', 'Cama individual 90×190 sin cabecero', 'Toda de contrachapado, baja (30 cm) y sin cabecero: para un cuarto de niños o de invitados.', { colchon: '90x190', tablero: 'ply18', alto: 300, cabecero: false }],
  ['empotrado', 'Armario empotrado de 160 cm con altillo', 'Para un hueco de pared a pared: barra de colgar, balda encima y altillo con sus puertas.', {}],
  ['empotrado', 'Despensa empotrada de 90 cm con baldas', 'Hueco estrecho de cocina o pasillo: cuatro baldas en cada lado, sin altillo.', { ancho: 900, alto: 2400, fondo: 450, altillo: false, uso: 'baldas' }],
  ['escritorio', 'Escritorio de 140 cm con cajonera', 'Tablero de melamina blanca sobre un costado y una cajonera de dos cajones hondos, con pasacables.', {}],
  ['escritorio', 'Escritorio largo de contrachapado para dos', 'Dos metros de contrachapado sobre tres costados, sin cajones: un hueco para cada uno y sitio para dos pantallas.', { tablero: 'ply18', largo: 2000, fondo: 700, cajonera: false }],
  ['flotante', 'Dos baldas flotantes de pino para libros', 'Baldas gruesas de 90×25 cm sin soportes a la vista, encajadas sobre listones atornillados a la pared.', {}],
  ['flotante', 'Balda flotante larga de contrachapado', 'Una sola balda de 1,6 m para el salón o encima del escritorio, de 20 cm de fondo.', { tablero: 'ply18', largo: 1600, fondo: 200, baldas: 1 }],
  ['perchero', 'Perchero de entrada con balda para gorros', 'Tabla de pino de 90 cm con cinco colgadores dobles y una balda encima sobre dos escuadras de madera.', {}],
  ['perchero', 'Perchero largo de pasillo sin balda', 'Una tabla de 1,5 m con diez colgadores: abrigos de toda la familia sin ocupar suelo.', { largo: 1500, colgadores: 10, balda: false }],
  ['diseno', 'Banco de recibidor con zapatero', 'Para sentarse a calzarse, con balda abajo para seis u ocho pares. Pino macizo y laterales con arco.', {}, 'banco-recibidor'],
  ['diseno', 'Banco de jardín de pino con lasur', 'Banco de 1,4 m para dos o tres personas, con laterales en arco y travesaño. Lasur de exterior.', {}, 'banco-terraza'],
];
const PLANTILLAS_ENTERAS = [...new Set(EJEMPLOS.map(e => e[0]).filter(p => p !== 'diseno'))];
const TITULOS_DISENO = EJEMPLOS.filter(e => e[0] === 'diseno').map(e => e[1]);

const q = s => `'${String(s).replace(/'/g, "''")}'`;
const filas = EJEMPLOS.map(([plantilla, titulo, desc, extra, idCat], i) => {
  const c = idCat ? CATALOGO.find(x => x.id === idCat) : CATALOGO.find(x => x.plantilla === plantilla);
  if (!c) throw new Error(plantilla);
  const st = estadoVacio();
  st.plantilla = plantilla;
  st.proyectos[plantilla] = { ...copia(PLANTILLAS[plantilla].defecto), ...copia(c.params), ...extra, nombre: titulo, catalogo: c.id };
  if (c.grupo === 'exterior') st.acabado = 'lasur'; // como al elegir la idea
  const coste = Math.round(calcular(st).minTotal * 100) / 100;
  const categoria = c.grupo === 'exterior' ? 'exterior' : 'casa';
  return `  (${q(titulo)}, ${q(desc)}, ${q(plantilla)}, ${q(hashActual(st))}, ${coste}, ${q(categoria)}, now() - interval '${i * 2 + 1} hours')`;
});

console.log(`-- Proyectos de EJEMPLO de cama, armario empotrado, escritorio, estantería flotante, perchero y bancos (generado con tools/ejemplos-plantillas.mjs).
-- Pegar entero en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez: solo toca los ejemplos de este archivo.
-- Para quitar todos los ejemplos antes del lanzamiento:  delete from public.proyectos where ejemplo;

delete from public.proyectos where ejemplo and (plantilla in (${PLANTILLAS_ENTERAS.map(q).join(', ')}) or (plantilla = 'diseno' and titulo in (${TITULOS_DISENO.map(q).join(', ')})));
insert into public.proyectos (autor, ejemplo, autor_nombre, titulo, descripcion, plantilla, enlace, coste, categoria, creado)
select null, true, 'Taller Despiece (ejemplos)', t, d, p, e, c::numeric, k, f from (values
${filas.join(',\n')}
) as v(t, d, p, e, c, k, f);`);
