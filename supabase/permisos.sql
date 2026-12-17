-- Despiece: permisos por columna. Supabase da por defecto a anon y authenticated TODOS los permisos sobre las
-- tablas de public; las reglas (RLS) deciden qué filas, pero no qué columnas. Sin esto, el autor de un proyecto
-- podía ponerse 9.999 me gusta, marcarlo como ejemplo, cambiar su fecha o volver a mostrarlo si la moderación lo ocultó.
-- Encontrado probando con usuarios de prueba en una copia local (tests/local/reglas.mjs).
-- Pegar entero en Supabase → SQL Editor → Run (se puede ejecutar más de una vez).

revoke all on public.proyectos, public.comentarios, public.perfiles, public.seguidores, public.me_gusta,
  public.denuncias, public.precios_avisos from anon, authenticated;

-- Proyectos: todos leen; el autor publica, edita textos y fotos, y borra. Las cifras solo las cambian las funciones.
grant select on public.proyectos to anon, authenticated;
grant insert (autor_nombre, titulo, descripcion, plantilla, enlace, coste, foto, fotos, categoria) on public.proyectos to authenticated;
grant update (titulo, descripcion, foto, fotos, categoria) on public.proyectos to authenticated;
grant delete on public.proyectos to authenticated;

-- Comentarios: todos leen; el autor escribe y borra.
grant select on public.comentarios to anon, authenticated;
grant insert (proyecto, autor_nombre, texto, hecho, foto) on public.comentarios to authenticated;
grant delete on public.comentarios to authenticated;

-- Perfiles: todos leen; cada uno crea y cambia el suyo (la regla exige id = el suyo).
grant select on public.perfiles to anon, authenticated;
grant insert (id, nombre, bio), update (id, nombre, bio) on public.perfiles to authenticated;

-- Seguir: todos leen; cada uno sigue y deja de seguir.
grant select on public.seguidores to anon, authenticated;
grant insert (seguidor, seguido), delete on public.seguidores to authenticated;

-- Me gusta: cada uno ve los suyos; se dan y quitan con alternar_me_gusta().
grant select on public.me_gusta to authenticated;

-- Denuncias: se envían, no se leen.
grant insert (tipo, objetivo, motivo) on public.denuncias to authenticated;

-- Avisos de precio: cualquiera avisa y lee.
grant select on public.precios_avisos to anon, authenticated;
grant insert (tienda, producto, precio_app, precio_nuevo) on public.precios_avisos to anon, authenticated;
