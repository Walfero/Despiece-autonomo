// Genera supabase/ejemplos-diseno.sql: proyectos hechos con el diseñador (formas y biseles) para que la comunidad
// muestre lo que se puede crear. Van marcados como ejemplo (ejemplo = true, autor «Taller Despiece (ejemplos)»).
// Uso: node tools/ejemplos-diseno.mjs > supabase/ejemplos-diseno.sql
import { readFileSync } from 'node:fs';
import { estadoVacio } from '../js/estado.js';
import { proyectoDe } from '../js/estado.js';
import { hashActual } from '../js/enlace.js';
import { calcular } from '../js/calculo.js';
import { limpiarDis, medidasTotales } from '../js/diseno.js';

export const DISENOS = [
  ['Mesa de centro con esquinas redondas', 'Pino macizo con el tablero redondeado y el canto biselado. Los laterales llevan un arco recortado y abajo hay una balda para revistas.', 'casa', [
    { n: 'Tablero', m: 'pino18', t: 'z', x: 0, y: 0, z: 432, dx: 1000, dy: 550, f: 'redondeada', r: 50, b: 1 },
    { n: 'Lateral', m: 'pino18', t: 'x', x: 60, y: 25, z: 0, dy: 500, dz: 432, f: 'arco', r: 80 },
    { n: 'Lateral', m: 'pino18', t: 'x', x: 922, y: 25, z: 0, dy: 500, dz: 432, f: 'arco', r: 80 },
    { n: 'Balda', m: 'pino18', t: 'z', x: 78, y: 25, z: 100, dx: 844, dy: 500 }]],
  ['Banco de entrada con zapatero', 'Para sentarse a ponerse los zapatos y dejarlos debajo. Asiento con esquinas suaves y canto biselado, laterales con arco.', 'casa', [
    { n: 'Asiento', m: 'ply18', t: 'z', x: 0, y: 0, z: 432, dx: 1000, dy: 350, f: 'redondeada', r: 30, b: 1 },
    { n: 'Lateral', m: 'ply18', t: 'x', x: 0, y: 0, z: 0, dy: 350, dz: 432, f: 'arco', r: 100 },
    { n: 'Lateral', m: 'ply18', t: 'x', x: 982, y: 0, z: 0, dy: 350, dz: 432, f: 'arco', r: 100 },
    { n: 'Balda', m: 'ply18', t: 'z', x: 18, y: 0, z: 150, dx: 964, dy: 350 }]],
  ['Estantería de pared con chaflanes', 'Tres baldas de pino entre dos laterales con las esquinas en chaflán. Se cuelga con escuadras ocultas.', 'casa', [
    { n: 'Lateral', m: 'pino18', t: 'x', x: 0, y: 0, z: 0, dy: 200, dz: 600, f: 'chaflan', r: 40 },
    { n: 'Lateral', m: 'pino18', t: 'x', x: 782, y: 0, z: 0, dy: 200, dz: 600, f: 'chaflan', r: 40 },
    { n: 'Balda', m: 'pino18', t: 'z', x: 18, y: 0, z: 40, dx: 764, dy: 200 },
    { n: 'Balda', m: 'pino18', t: 'z', x: 18, y: 0, z: 291, dx: 764, dy: 200 },
    { n: 'Balda', m: 'pino18', t: 'z', x: 18, y: 0, z: 542, dx: 764, dy: 200 }]],
  ['Cabecero de cama de 150 con curva', 'Un panel de pino con el borde de arriba en curva y biselado, atornillado a dos patas de 70×70 que apoyan en el suelo.', 'casa', [
    { n: 'Panel', m: 'pino18', t: 'y', x: 0, y: 0, z: 500, dx: 1600, dz: 600, f: 'curva', r: 120, b: 1 },
    { n: 'Pata', m: 'pata70', t: 'z', x: 0, y: 18, z: 0, dz: 1100 },
    { n: 'Pata', m: 'pata70', t: 'z', x: 1530, y: 18, z: 0, dz: 1100 }]],
  ['Escalón para que los peques lleguen al lavabo', 'Contrachapado de 18 mm, aguanta a un adulto. Todo redondeado y biselado para que no haya aristas.', 'ninos', [
    { n: 'Pisa', m: 'ply18', t: 'z', x: 0, y: 0, z: 250, dx: 400, dy: 300, f: 'redondeada', r: 40, b: 1 },
    { n: 'Lateral', m: 'ply18', t: 'x', x: 30, y: 20, z: 0, dy: 260, dz: 250, f: 'arco', r: 60 },
    { n: 'Lateral', m: 'ply18', t: 'x', x: 352, y: 20, z: 0, dy: 260, dz: 250, f: 'arco', r: 60 },
    { n: 'Travesaño', m: 'ply18', t: 'y', x: 48, y: 140, z: 150, dx: 304, dz: 80 }]],
  ['Mesita auxiliar redonda', 'Tablero de pino de 50 cm con las esquinas redondeadas al máximo para que quede redondo, sobre cuatro patas de listón.', 'casa', [
    { n: 'Tablero', m: 'pino18', t: 'z', x: 0, y: 0, z: 500, dx: 500, dy: 500, f: 'redondeada', r: 249, b: 1 },
    { n: 'Pata', m: 'trav45', t: 'z', x: 110, y: 110, z: 0, dz: 500 }, { n: 'Pata', m: 'trav45', t: 'z', x: 345, y: 110, z: 0, dz: 500 },
    { n: 'Pata', m: 'trav45', t: 'z', x: 110, y: 345, z: 0, dz: 500 }, { n: 'Pata', m: 'trav45', t: 'z', x: 345, y: 345, z: 0, dz: 500 }]],
  ['Jardinera con frentes en arco', 'Caja de pino para la terraza con el frente y la trasera recortados en arco. Base elevada para que escurra el agua.', 'exterior', [
    { n: 'Frente', m: 'pino18', t: 'y', x: 0, y: 0, z: 0, dx: 600, dz: 300, f: 'arco', r: 40 },
    { n: 'Frente', m: 'pino18', t: 'y', x: 0, y: 282, z: 0, dx: 600, dz: 300, f: 'arco', r: 40 },
    { n: 'Lateral', m: 'pino18', t: 'x', x: 0, y: 18, z: 0, dy: 264, dz: 300 },
    { n: 'Lateral', m: 'pino18', t: 'x', x: 582, y: 18, z: 0, dy: 264, dz: 300 },
    { n: 'Base', m: 'pino18', t: 'z', x: 18, y: 18, z: 50, dx: 564, dy: 264 }]],
];

// Diseños más originales, pensados con el editor. Salen como los más recientes.
export const ORIGINALES = [
  ['Escalera para plantas de tres alturas', 'Tres baldas escalonadas entre dos laterales en chaflán: las plantas de atrás reciben luz por encima de las de delante. Cabe en un balcón.', 'exterior', [
    { n: 'Lateral', m: 'pino18', t: 'x', x: 0, y: 0, z: 0, dy: 600, dz: 900, f: 'chaflan', r: 140 },
    { n: 'Lateral', m: 'pino18', t: 'x', x: 782, y: 0, z: 0, dy: 600, dz: 900, f: 'chaflan', r: 140 },
    { n: 'Balda', m: 'pino18', t: 'z', x: 18, y: 0, z: 160, dx: 764, dy: 200, b: 1 },
    { n: 'Balda', m: 'pino18', t: 'z', x: 18, y: 200, z: 440, dx: 764, dy: 200, b: 1 },
    { n: 'Balda', m: 'pino18', t: 'z', x: 18, y: 400, z: 720, dx: 764, dy: 200, b: 1 }]],
  ['Banco de jardín con respaldo en curva', 'Asiento de pino con el canto matado, laterales en arco y un respaldo curvo sujeto a dos postes. Dale tres manos de lasur.', 'exterior', [
    { n: 'Asiento', m: 'pino18', t: 'z', x: 0, y: 0, z: 430, dx: 1400, dy: 400, f: 'redondeada', r: 20, b: 1 },
    { n: 'Lateral', m: 'pino18', t: 'x', x: 40, y: 0, z: 0, dy: 400, dz: 430, f: 'arco', r: 80 },
    { n: 'Lateral', m: 'pino18', t: 'x', x: 1342, y: 0, z: 0, dy: 400, dz: 430, f: 'arco', r: 80 },
    { n: 'Poste', m: 'trav45', t: 'z', x: 60, y: 400, z: 0, dz: 860 },
    { n: 'Poste', m: 'trav45', t: 'z', x: 1295, y: 400, z: 0, dz: 860 },
    { n: 'Respaldo', m: 'pino18', t: 'y', x: 0, y: 470, z: 480, dx: 1400, dz: 380, f: 'curva', r: 60, b: 1 }]],
  ['Cama para el perro con respaldo curvo', 'Caja de contrachapado con el frente bajo para que entre sin saltar, laterales redondeados y la trasera alta y curva para apoyar la cabeza. Mete un cojín de 76×56.', 'otros', [
    { n: 'Frente', m: 'ply18', t: 'y', x: 0, y: 0, z: 0, dx: 800, dz: 160, f: 'redondeada', r: 30, b: 1 },
    { n: 'Trasera', m: 'ply18', t: 'y', x: 0, y: 582, z: 0, dx: 800, dz: 380, f: 'curva', r: 60, b: 1 },
    { n: 'Lateral', m: 'ply18', t: 'x', x: 0, y: 18, z: 0, dy: 564, dz: 300, f: 'redondeada', r: 40 },
    { n: 'Lateral', m: 'ply18', t: 'x', x: 782, y: 18, z: 0, dy: 564, dz: 300, f: 'redondeada', r: 40 },
    { n: 'Base', m: 'ply18', t: 'z', x: 18, y: 18, z: 60, dx: 764, dy: 564 }]],
  ['Recibidor: banco, perchero y balda', 'Todo en uno para la entrada: te sientas, cuelgas el abrigo en el panel (pon colgadores) y dejas las llaves arriba. El panel acaba en curva.', 'casa', [
    { n: 'Panel', m: 'ply18', t: 'y', x: 0, y: 300, z: 0, dx: 900, dz: 1800, f: 'curva', r: 80 },
    { n: 'Lateral', m: 'ply18', t: 'x', x: 0, y: 0, z: 0, dy: 300, dz: 432, f: 'arco', r: 60 },
    { n: 'Lateral', m: 'ply18', t: 'x', x: 882, y: 0, z: 0, dy: 300, dz: 432, f: 'arco', r: 60 },
    { n: 'Asiento', m: 'ply18', t: 'z', x: 0, y: 0, z: 432, dx: 900, dy: 300, f: 'redondeada', r: 20, b: 1 },
    { n: 'Balda', m: 'ply18', t: 'z', x: 0, y: 100, z: 1500, dx: 900, dy: 200, f: 'chaflan', r: 30, b: 1 }]],
  ['Torre de aprendizaje para la cocina', 'Para que los niños lleguen a la encimera de forma segura: plataforma a 45 cm, escalón y barandillas por delante y por detrás. Todo redondeado.', 'ninos', [
    { n: 'Lateral', m: 'ply18', t: 'x', x: 0, y: 0, z: 0, dy: 450, dz: 900, f: 'redondeada', r: 40, b: 1 },
    { n: 'Lateral', m: 'ply18', t: 'x', x: 482, y: 0, z: 0, dy: 450, dz: 900, f: 'redondeada', r: 40, b: 1 },
    { n: 'Escalón', m: 'ply18', t: 'z', x: 18, y: 0, z: 200, dx: 464, dy: 200, f: 'redondeada', r: 20, b: 1 },
    { n: 'Plataforma', m: 'ply18', t: 'z', x: 18, y: 200, z: 450, dx: 464, dy: 250, b: 1 },
    { n: 'Barandilla', m: 'ply18', t: 'y', x: 18, y: 0, z: 760, dx: 464, dz: 100, f: 'redondeada', r: 30 },
    { n: 'Barandilla', m: 'ply18', t: 'y', x: 18, y: 432, z: 760, dx: 464, dz: 100, f: 'redondeada', r: 30 }]],
];

export function estadoDe(titulo, piezas) {
  const st = estadoVacio(), dis = limpiarDis(piezas);
  st.plantilla = 'diseno';
  st.proyectos.diseno = proyectoDe('diseno', { nombre: titulo, dis, ...medidasTotales(dis) });
  return st;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const q = s => `'${String(s).replace(/'/g, "''")}'`;
  const filas = [...ORIGINALES, ...DISENOS].map(([titulo, desc, cat, piezas], i) => {
    const st = estadoDe(titulo, piezas);
    const coste = Math.round(calcular(st).minTotal * 100) / 100;
    return `  (${q(titulo)}, ${q(desc)}, ${q(hashActual(st))}, ${coste}, ${q(cat)}, now() - interval '${i * 3 + 1} hours')`;
  });
  const subir = readFileSync(new URL('../supabase/subir.sql', import.meta.url), 'utf8').split('\n').filter(l => !l.startsWith('--')).join('\n');
  console.log(`-- Proyectos de EJEMPLO hechos con el diseñador (generado con tools/ejemplos-diseno.mjs).
-- Pegar entero en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
-- Incluye supabase/subir.sql (varias fotos y categoría). Para quitar todos los ejemplos:  delete from public.proyectos where ejemplo;
${subir.trim()}

delete from public.proyectos where ejemplo and plantilla = 'diseno';
insert into public.proyectos (autor, ejemplo, autor_nombre, titulo, descripcion, plantilla, enlace, coste, categoria, creado)
select null, true, 'Taller Despiece (ejemplos)', t, d, 'diseno', e, c::numeric, k, f from (values
${filas.join(',\n')}
) as v(t, d, e, c, k, f);`);
}
