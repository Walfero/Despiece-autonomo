-- Proyectos de EJEMPLO para la comunidad de Despiece (generado con tools/ejemplos.mjs).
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
  ('Banco de trabajo con ruedas 160×90', 'El banco de partida: patas de pino 70×70, tablero de contrachapado de 18 mm y balda de OSB. Cortes hechos en la tienda.', 'banco', 't=banco&c=banco-ruedas&largo=1600&fondo=900&alto=900&vuelo=40&ruedas=1&alturaRueda=125&balda=1&centrales=1', 257.35, now() - interval '0 hours'),
  ('Banco fijo para cepillar', 'Sin ruedas y más largo, para que no se mueva al trabajar a mano.', 'banco', 't=banco&c=banco-fijo&n=Banco+de+trabajo+fijo&largo=1800&fondo=700&alto=900&vuelo=40&ruedas=0&alturaRueda=125&balda=1&centrales=1', 183.1, now() - interval '7 hours'),
  ('Panel de herramientas con listones a 45°', 'Para colgar las herramientas en la pared y cambiarlas de sitio cuando quieras.', 'panel', 't=panel&c=panel&tablero=ply18&ancho=1200&alto=800&filas=4', 71.4, now() - interval '14 hours'),
  ('Estantería de garaje en contrachapado', 'Fondo de 45 cm para cajas de fruta y botes de pintura.', 'estanteria', 't=estanteria&c=estanteria-garaje&n=Estanter%C3%ADa+de+garaje&tablero=ply18&alto=1800&ancho=900&fondo=450&baldas=3&zocalo=1&trasera=1', 161.9, now() - interval '21 hours'),
  ('Librería de pino de 1,8 m', 'Pino macizo con cuatro huecos. Queda muy bien con aceite natural.', 'estanteria', 't=estanteria&c=libreria&n=Librer%C3%ADa&tablero=pino18&alto=1800&ancho=800&fondo=300&baldas=3&zocalo=1&trasera=1', 209.84, now() - interval '28 hours'),
  ('Zapatero estrecho para la entrada', 'Solo 32 cm de fondo, para pasillos estrechos.', 'estanteria', 't=estanteria&c=zapatero&n=Zapatero&tablero=mel16&alto=900&ancho=800&fondo=320&baldas=2&zocalo=1&trasera=1', 75.79, now() - interval '35 hours'),
  ('Escritorio de 120×60', 'Mesa sencilla para el ordenador, de una tarde de trabajo.', 'mesa', 't=mesa&c=escritorio&n=Escritorio&largo=1200&fondo=600&alto=740&vuelo=60&centrales=1', 123.45, now() - interval '42 hours'),
  ('Mesita de noche con cajones', 'En melamina blanca, con cajones en guías.', 'cajonera', 't=cajonera&c=mesita&n=Mesita+de+noche&tablero=mel16&alto=550&ancho=450&fondo=400&cajones=2&zocalo=1', 107.59, now() - interval '49 hours'),
  ('Mueble de televisión bajo', 'Con puertas para esconder cables y aparatos.', 'armario', 't=armario&c=mueble-tv&n=Mueble+de+televisi%C3%B3n&tablero=mel16&alto=500&ancho=1600&fondo=400&puertas=4&baldas=1&zocalo=1', 146.53, now() - interval '56 hours'),
  ('Jardinera de pino para la terraza', 'Para tratar con lasur de exterior antes de llenarla.', 'jardinera', 't=jardinera&c=jardinera&tablero=pino18&largo=1000&fondo=400&alto=350&patas=0', 112.75, now() - interval '63 hours'),
  ('Huerto urbano a la altura de la cintura', 'Para cultivar sin agacharse.', 'jardinera', 't=jardinera&c=huerto&n=Huerto+urbano+alto&tablero=pino18&largo=1200&fondo=500&alto=300&patas=550', 140.68, now() - interval '70 hours'),
  ('Baúl para los juguetes', 'Contrachapado con tapa y asas. Conviene poner bisagras con freno.', 'caja', 't=caja&c=baul&n=Ba%C3%BAl+para+juguetes&tablero=ply18&largo=800&fondo=400&alto=400&tapa=1&asas=1', 88.75, now() - interval '77 hours')
) as v(t, d, p, e, c, f);
