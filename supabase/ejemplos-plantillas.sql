-- Proyectos de EJEMPLO de cama, armario empotrado y escritorio (generado con tools/ejemplos-plantillas.mjs).
-- Pegar entero en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez: solo toca los ejemplos de estas tres plantillas.
-- Para quitar todos los ejemplos antes del lanzamiento:  delete from public.proyectos where ejemplo;

delete from public.proyectos where ejemplo and plantilla in ('cama', 'empotrado', 'escritorio');
insert into public.proyectos (autor, ejemplo, autor_nombre, titulo, descripcion, plantilla, enlace, coste, categoria, creado)
select null, true, 'Taller Despiece (ejemplos)', t, d, p, e, c::numeric, k, f from (values
  ('Cama de matrimonio 135×190 con cabecero', 'Marco de pino macizo, somier de lamas sacadas de tiras de contrachapado y viga central para que no ceda.', 'cama', 't=cama&c=cama&n=Cama+de+matrimonio+135%C3%97190+con+cabecero&colchon=135x190&tablero=pino18&alto=350&cabecero=1&altoCabecero=600', 268.8, 'casa', now() - interval '1 hours'),
  ('Cama individual 90×190 sin cabecero', 'Toda de contrachapado, baja (30 cm) y sin cabecero: para un cuarto de niños o de invitados.', 'cama', 't=cama&c=cama&n=Cama+individual+90%C3%97190+sin+cabecero&colchon=90x190&tablero=ply18&alto=300&cabecero=0&altoCabecero=600', 107, 'casa', now() - interval '3 hours'),
  ('Armario empotrado de 160 cm con altillo', 'Para un hueco de pared a pared: barra de colgar, balda encima y altillo con sus puertas.', 'empotrado', 't=empotrado&c=empotrado&n=Armario+empotrado+de+160+cm+con+altillo&tablero=mel16&ancho=1600&alto=2450&fondo=600&altillo=1&uso=ropa', 322.68, 'casa', now() - interval '5 hours'),
  ('Despensa empotrada de 90 cm con baldas', 'Hueco estrecho de cocina o pasillo: cuatro baldas en cada lado, sin altillo.', 'empotrado', 't=empotrado&c=empotrado&n=Despensa+empotrada+de+90+cm+con+baldas&tablero=mel16&ancho=900&alto=2400&fondo=450&altillo=0&uso=baldas', 205.99, 'casa', now() - interval '7 hours'),
  ('Escritorio de 140 cm con cajonera', 'Tablero de melamina blanca sobre un costado y una cajonera de dos cajones hondos, con pasacables.', 'escritorio', 't=escritorio&c=escritorio-cajonera&n=Escritorio+de+140+cm+con+cajonera&tablero=mel16&largo=1400&fondo=650&alto=750&cajonera=1&cajones=2', 156.13, 'casa', now() - interval '9 hours'),
  ('Escritorio largo de contrachapado para dos', 'Dos metros de contrachapado sobre tres costados, sin cajones: un hueco para cada uno y sitio para dos pantallas.', 'escritorio', 't=escritorio&c=escritorio-cajonera&n=Escritorio+largo+de+contrachapado+para+dos&tablero=ply18&largo=2000&fondo=700&alto=750&cajonera=0&cajones=2', 143.8, 'casa', now() - interval '11 hours')
) as v(t, d, p, e, c, k, f);
