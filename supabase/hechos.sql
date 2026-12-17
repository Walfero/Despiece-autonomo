-- Despiece: cuántas personas han hecho cada proyecto (comentarios con «Lo he hecho»).
-- Pegar entero en Supabase → SQL Editor → New query → Run (se puede ejecutar más de una vez).

alter table public.proyectos add column if not exists hechos integer not null default 0;

-- Cuenta comentarios y «Lo he hecho» (de personas distintas) sin contar lo oculto
create or replace function public.contar_comentarios() returns trigger
language plpgsql security definer set search_path = public as $$
declare p uuid := coalesce(new.proyecto, old.proyecto);
begin
  update proyectos set
    comentarios = (select count(*) from comentarios where proyecto = p and not oculto),
    hechos = (select count(distinct autor) from comentarios where proyecto = p and hecho and not oculto)
  where id = p;
  return null;
end $$;
drop trigger if exists comentarios_cuenta on public.comentarios;
create trigger comentarios_cuenta after insert or delete or update of oculto on public.comentarios for each row execute function public.contar_comentarios();

-- Poner al día lo que ya hay
update public.proyectos x set
  comentarios = (select count(*) from public.comentarios c where c.proyecto = x.id and not c.oculto),
  hechos = (select count(distinct autor) from public.comentarios c where c.proyecto = x.id and c.hecho and not c.oculto);
