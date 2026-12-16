-- Despiece, 3.ª parte: varias fotos y categoría en cada proyecto subido.
-- Pegar entero en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
alter table public.proyectos add column if not exists fotos text[] not null default '{}';
alter table public.proyectos add column if not exists categoria text;
alter table public.proyectos drop constraint if exists proyectos_fotos_ok;
alter table public.proyectos add constraint proyectos_fotos_ok check (
  cardinality(fotos) <= 6 and array_to_string(fotos, ',') ~ '^([0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|webp)(,|$))*$');
alter table public.proyectos drop constraint if exists proyectos_categoria_ok;
alter table public.proyectos add constraint proyectos_categoria_ok check (categoria is null or categoria in ('taller', 'casa', 'exterior', 'ninos', 'otros'));
grant select on public.proyectos to anon, authenticated;
grant update (titulo, descripcion, foto, fotos, categoria) on public.proyectos to authenticated;
create index if not exists proyectos_categoria on public.proyectos (categoria, creado desc);
