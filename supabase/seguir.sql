-- Despiece, 4.ª parte: seguir a otros carpinteros (y saber quién te sigue).
-- Pegar entero en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
create table if not exists public.seguidores (
  seguidor uuid not null references auth.users (id) on delete cascade,
  seguido uuid not null references auth.users (id) on delete cascade,
  creado timestamptz not null default now(),
  primary key (seguidor, seguido),
  constraint seguidores_no_a_si_mismo check (seguidor <> seguido)
);
create index if not exists seguidores_seguido on public.seguidores (seguido, creado desc);
alter table public.seguidores enable row level security;
drop policy if exists "seguidores: todos leen" on public.seguidores;
create policy "seguidores: todos leen" on public.seguidores for select using (true);
drop policy if exists "seguidores: sigue él" on public.seguidores;
create policy "seguidores: sigue él" on public.seguidores for insert to authenticated with check (seguidor = auth.uid());
drop policy if exists "seguidores: deja de seguir él" on public.seguidores;
create policy "seguidores: deja de seguir él" on public.seguidores for delete to authenticated using (seguidor = auth.uid());
grant select on public.seguidores to anon, authenticated;
grant insert, delete on public.seguidores to authenticated;
-- Para los avisos: comentarios recientes en mis proyectos
create index if not exists comentarios_proyecto_creado on public.comentarios (proyecto, creado desc);
