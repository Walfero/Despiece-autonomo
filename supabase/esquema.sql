-- Comunidad de Despiece: pegar entero en Supabase → SQL Editor → New query → Run. Se puede ejecutar más de una vez.

create table if not exists public.proyectos (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null default auth.uid() references auth.users(id) on delete cascade,
  autor_nombre text not null check (char_length(autor_nombre) between 1 and 40),
  titulo text not null check (char_length(titulo) between 3 and 80),
  descripcion text not null default '' check (char_length(descripcion) <= 1000),
  plantilla text not null check (plantilla ~ '^[a-z]{2,20}$'),
  enlace text not null check (char_length(enlace) <= 4000 and enlace ~ '^t='),
  coste numeric(8,2) check (coste >= 0 and coste < 100000),
  me_gusta integer not null default 0,
  copias integer not null default 0,
  creado timestamptz not null default now()
);
create index if not exists proyectos_creado on public.proyectos (creado desc);
create index if not exists proyectos_me_gusta on public.proyectos (me_gusta desc);

create table if not exists public.me_gusta (
  proyecto uuid not null references public.proyectos(id) on delete cascade,
  usuario uuid not null default auth.uid() references auth.users(id) on delete cascade,
  primary key (proyecto, usuario)
);

alter table public.proyectos enable row level security;
alter table public.me_gusta enable row level security;

drop policy if exists "todos leen" on public.proyectos;
create policy "todos leen" on public.proyectos for select using (true);
drop policy if exists "publica el autor" on public.proyectos;
create policy "publica el autor" on public.proyectos for insert to authenticated
  with check (autor = auth.uid() and me_gusta = 0 and copias = 0);
drop policy if exists "borra el autor" on public.proyectos;
create policy "borra el autor" on public.proyectos for delete to authenticated using (autor = auth.uid());

drop policy if exists "ve los suyos" on public.me_gusta;
create policy "ve los suyos" on public.me_gusta for select to authenticated using (usuario = auth.uid());

-- Me gusta: pone o quita el del usuario y devuelve el total
create or replace function public.alternar_me_gusta(p uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'Hay que entrar para dar me gusta'; end if;
  if exists (select 1 from me_gusta where proyecto = p and usuario = auth.uid()) then
    delete from me_gusta where proyecto = p and usuario = auth.uid();
  else
    insert into me_gusta (proyecto, usuario) values (p, auth.uid());
  end if;
  select count(*) into n from me_gusta where proyecto = p;
  update proyectos set me_gusta = n where id = p;
  return n;
end $$;

-- Copias: cualquiera que abra un proyecto para hacerlo suma una
create or replace function public.contar_copia(p uuid) returns void
language sql security definer set search_path = public as $$
  update proyectos set copias = copias + 1 where id = p;
$$;

revoke all on function public.alternar_me_gusta(uuid) from public, anon;
grant execute on function public.alternar_me_gusta(uuid) to authenticated;
grant execute on function public.contar_copia(uuid) to anon, authenticated;

-- Permisos de tabla (los proyectos nuevos de Supabase no los dan por defecto; las reglas de arriba siguen mandando)
grant usage on schema public to anon, authenticated;
grant select on public.proyectos to anon, authenticated;
grant insert, delete on public.proyectos to authenticated;
grant select on public.me_gusta to authenticated;
