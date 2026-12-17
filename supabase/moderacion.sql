-- Despiece: moderación (denunciar y ocultar) y borrar la cuenta.
-- Pegar entero en Supabase → SQL Editor → New query → Run (se puede ejecutar más de una vez).
--
-- Para revisar denuncias:   select * from public.denuncias order by creado desc;
-- Para volver a mostrar algo: update public.proyectos set oculto = false where id = '…';
--                             update public.comentarios set oculto = false where id = '…';

-- Lo oculto solo lo ve su autor
alter table public.proyectos add column if not exists oculto boolean not null default false;
alter table public.comentarios add column if not exists oculto boolean not null default false;

drop policy if exists "todos leen" on public.proyectos;
create policy "todos leen" on public.proyectos for select using (not oculto or autor = auth.uid());
drop policy if exists "comentarios: todos leen" on public.comentarios;
create policy "comentarios: todos leen" on public.comentarios for select using (not oculto or autor = auth.uid());

-- Denuncias: cualquiera con cuenta denuncia una vez cada cosa; nadie las lee desde la app
create table if not exists public.denuncias (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('proyecto', 'comentario')),
  objetivo uuid not null,
  motivo text not null check (motivo in ('spam', 'ofensivo', 'peligroso', 'otro')),
  denunciante uuid not null default auth.uid() references auth.users(id) on delete cascade,
  creado timestamptz not null default now(),
  unique (tipo, objetivo, denunciante)
);
alter table public.denuncias enable row level security;
drop policy if exists "denuncias: denuncia quien tiene cuenta" on public.denuncias;
create policy "denuncias: denuncia quien tiene cuenta" on public.denuncias for insert to authenticated with check (denunciante = auth.uid());
grant insert on public.denuncias to authenticated;

-- Con 3 denuncias de personas distintas se oculta solo hasta que alguien lo revise
create or replace function public.moderar_denuncia() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from denuncias where tipo = new.tipo and objetivo = new.objetivo) >= 3 then
    if new.tipo = 'proyecto' then update proyectos set oculto = true where id = new.objetivo;
    else update comentarios set oculto = true where id = new.objetivo;
    end if;
  end if;
  return null;
end $$;
drop trigger if exists denuncias_moderar on public.denuncias;
create trigger denuncias_moderar after insert on public.denuncias for each row execute function public.moderar_denuncia();

-- Borrar mi cuenta: se va el usuario y, en cascada, sus proyectos, comentarios, me gusta, perfil y seguidores.
-- (La app borra antes sus fotos con la API de Storage.)
create or replace function public.borrar_mi_cuenta() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;
