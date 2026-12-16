// Genera supabase/ejemplos.sql: proyectos de ejemplo para que la comunidad no salga vacía.
// Van marcados (ejemplo = true, autor «Ejemplo de Despiece») y se borran con una línea.
// Uso: node tools/ejemplos.mjs > supabase/ejemplos.sql
import { CATALOGO } from '../js/catalogo.js';
import { PLANTILLAS } from '../js/model.js';
import { estadoVacio, copia } from '../js/estado.js';
import { hashActual } from '../js/enlace.js';
import { calcular } from '../js/calculo.js';

const EJEMPLOS = [
  ['banco-ruedas', 'Banco de trabajo con ruedas 160×90', 'El banco de partida: patas de pino 70×70, tablero de contrachapado de 18 mm y balda de OSB. Cortes hechos en la tienda.'],
  ['banco-fijo', 'Banco fijo para cepillar', 'Sin ruedas y más largo, para que no se mueva al trabajar a mano.'],
  ['panel', 'Panel de herramientas con listones a 45°', 'Para colgar las herramientas en la pared y cambiarlas de sitio cuando quieras.'],
  ['estanteria-garaje', 'Estantería de garaje en contrachapado', 'Fondo de 45 cm para cajas de fruta y botes de pintura.'],
  ['libreria', 'Librería de pino de 1,8 m', 'Pino macizo con cuatro huecos. Queda muy bien con aceite natural.'],
  ['zapatero', 'Zapatero estrecho para la entrada', 'Solo 32 cm de fondo, para pasillos estrechos.'],
  ['escritorio', 'Escritorio de 120×60', 'Mesa sencilla para el ordenador, de una tarde de trabajo.'],
  ['mesita', 'Mesita de noche con cajones', 'En melamina blanca, con cajones en guías.'],
  ['mueble-tv', 'Mueble de televisión bajo', 'Con puertas para esconder cables y aparatos.'],
  ['jardinera', 'Jardinera de pino para la terraza', 'Para tratar con lasur de exterior antes de llenarla.'],
  ['huerto', 'Huerto urbano a la altura de la cintura', 'Para cultivar sin agacharse.'],
  ['baul', 'Baúl para los juguetes', 'Contrachapado con tapa y asas. Conviene poner bisagras con freno.'],
];

const q = s => `'${String(s).replace(/'/g, "''")}'`;
const filas = EJEMPLOS.map(([id, titulo, desc], i) => {
  const c = CATALOGO.find(x => x.id === id);
  if (!c) throw new Error(id);
  const st = estadoVacio();
  st.plantilla = c.plantilla;
  st.proyectos[c.plantilla] = { ...copia(PLANTILLAS[c.plantilla].defecto), ...copia(c.params), nombre: c.nombre, catalogo: c.id };
  const coste = Math.round(calcular(st).minTotal * 100) / 100;
  // Fechas escalonadas para que «Recientes» tenga orden.
  return `  (${q(titulo)}, ${q(desc)}, ${q(c.plantilla)}, ${q(hashActual(st))}, ${coste}, now() - interval '${i * 7} hours')`;
});

console.log(`-- Proyectos de EJEMPLO para la comunidad de Despiece (generado con tools/ejemplos.mjs).
-- Pegar entero en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
-- Para quitarlos todos antes del lanzamiento:  delete from public.proyectos where ejemplo;

alter table public.proyectos add column if not exists ejemplo boolean not null default false;
alter table public.proyectos alter column autor drop not null;
alter table public.proyectos drop constraint if exists proyectos_autor_o_ejemplo;
alter table public.proyectos add constraint proyectos_autor_o_ejemplo check (autor is not null or ejemplo);
grant select on public.proyectos to anon, authenticated;
drop policy if exists "publica el autor" on public.proyectos;
create policy "publica el autor" on public.proyectos for insert to authenticated
  with check (autor = auth.uid() and me_gusta = 0 and copias = 0 and not ejemplo);

delete from public.proyectos where ejemplo;
insert into public.proyectos (autor, ejemplo, autor_nombre, titulo, descripcion, plantilla, enlace, coste, creado)
select null, true, 'Ejemplo de Despiece', t, d, p, e, c::numeric, f from (values
${filas.join(',\n')}
) as v(t, d, p, e, c, f);`);
