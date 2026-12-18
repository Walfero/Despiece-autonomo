// Genera supabase/ejemplos-plantillas.sql: ejemplos de las plantillas cama, armario empotrado, escritorio y estantería flotante.
// Van marcados (ejemplo = true, autor «Taller Despiece (ejemplos)») y solo se borran y vuelven a crear los de estas plantillas.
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
];

const q = s => `'${String(s).replace(/'/g, "''")}'`;
const filas = EJEMPLOS.map(([plantilla, titulo, desc, extra], i) => {
  const c = CATALOGO.find(x => x.plantilla === plantilla);
  if (!c) throw new Error(plantilla);
  const st = estadoVacio();
  st.plantilla = plantilla;
  st.proyectos[plantilla] = { ...copia(PLANTILLAS[plantilla].defecto), ...copia(c.params), ...extra, nombre: titulo, catalogo: c.id };
  const coste = Math.round(calcular(st).minTotal * 100) / 100;
  return `  (${q(titulo)}, ${q(desc)}, ${q(plantilla)}, ${q(hashActual(st))}, ${coste}, 'casa', now() - interval '${i * 2 + 1} hours')`;
});

console.log(`-- Proyectos de EJEMPLO de cama, armario empotrado, escritorio y estantería flotante (generado con tools/ejemplos-plantillas.mjs).
-- Pegar entero en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez: solo toca los ejemplos de estas cuatro plantillas.
-- Para quitar todos los ejemplos antes del lanzamiento:  delete from public.proyectos where ejemplo;

delete from public.proyectos where ejemplo and plantilla in ('cama', 'empotrado', 'escritorio', 'flotante');
insert into public.proyectos (autor, ejemplo, autor_nombre, titulo, descripcion, plantilla, enlace, coste, categoria, creado)
select null, true, 'Taller Despiece (ejemplos)', t, d, p, e, c::numeric, k, f from (values
${filas.join(',\n')}
) as v(t, d, p, e, c, k, f);`);
