-- Despiece, red social (2.ª parte): perfiles, comentarios con foto («Lo he hecho») y fotos de proyectos.
-- Pegar entero en Supabase → SQL Editor → New query → Run (se puede ejecutar más de una vez).

-- Perfiles: el nombre público de cada usuario
create table if not exists public.perfiles (
  id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 40),
  bio text not null default '' check (char_length(bio) <= 300),
  creado timestamptz not null default now()
);
alter table public.perfiles enable row level security;
drop policy if exists "perfiles: todos leen" on public.perfiles;
create policy "perfiles: todos leen" on public.perfiles for select using (true);
drop policy if exists "perfiles: crea el suyo" on public.perfiles;
create policy "perfiles: crea el suyo" on public.perfiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "perfiles: cambia el suyo" on public.perfiles;
create policy "perfiles: cambia el suyo" on public.perfiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
grant select on public.perfiles to anon, authenticated;
grant insert, update (nombre, bio) on public.perfiles to authenticated;

-- Foto del mueble terminado en cada proyecto, y el autor puede corregir título, texto y foto
alter table public.proyectos add column if not exists foto text check (foto is null or foto ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|webp)$');
alter table public.proyectos add column if not exists comentarios integer not null default 0;
drop policy if exists "proyectos: edita el autor" on public.proyectos;
create policy "proyectos: edita el autor" on public.proyectos for update to authenticated using (autor = auth.uid()) with check (autor = auth.uid());
grant update (titulo, descripcion, foto) on public.proyectos to authenticated;

-- Comentarios; con «hecho» y foto son los «Lo he hecho» de quien copió el proyecto
create table if not exists public.comentarios (
  id uuid primary key default gen_random_uuid(),
  proyecto uuid not null references public.proyectos(id) on delete cascade,
  autor uuid not null default auth.uid() references auth.users(id) on delete cascade,
  autor_nombre text not null check (char_length(autor_nombre) between 1 and 40),
  texto text not null check (char_length(texto) between 1 and 500),
  hecho boolean not null default false,
  foto text check (foto is null or foto ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|webp)$'),
  creado timestamptz not null default now()
);
create index if not exists comentarios_proyecto on public.comentarios (proyecto, creado);
alter table public.comentarios enable row level security;
drop policy if exists "comentarios: todos leen" on public.comentarios;
create policy "comentarios: todos leen" on public.comentarios for select using (true);
drop policy if exists "comentarios: escribe el autor" on public.comentarios;
create policy "comentarios: escribe el autor" on public.comentarios for insert to authenticated with check (autor = auth.uid());
drop policy if exists "comentarios: borra el autor" on public.comentarios;
create policy "comentarios: borra el autor" on public.comentarios for delete to authenticated using (autor = auth.uid());
grant select on public.comentarios to anon, authenticated;
grant insert, delete on public.comentarios to authenticated;

-- Cuenta de comentarios en cada proyecto
create or replace function public.contar_comentarios() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update proyectos set comentarios = (select count(*) from comentarios where proyecto = coalesce(new.proyecto, old.proyecto))
    where id = coalesce(new.proyecto, old.proyecto);
  return null;
end $$;
drop trigger if exists comentarios_cuenta on public.comentarios;
create trigger comentarios_cuenta after insert or delete on public.comentarios for each row execute function public.contar_comentarios();

-- Fotos: carpeta pública «fotos», cada usuario sube solo a su carpeta (su id), máximo 2 MB, JPEG o WebP
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('fotos', 'fotos', true, 2097152, array['image/jpeg', 'image/webp']) on conflict (id) do nothing;
drop policy if exists "fotos: sube a su carpeta" on storage.objects;
create policy "fotos: sube a su carpeta" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos: borra las suyas" on storage.objects;
create policy "fotos: borra las suyas" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
