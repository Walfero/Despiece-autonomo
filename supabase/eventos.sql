-- Despiece: cuántas veces se usa cada paso (abrir un proyecto, ver la compra, cortar, montar, copiar…).
-- Sin cookies, sin usuario y sin ningún dato que distinga a una persona: solo el paso y la hora.
-- Pegar entero en Supabase → SQL Editor → Run (se puede ejecutar más de una vez).
--
-- Resumen de la última semana:  select * from public.resumen_eventos(7);
create table if not exists public.eventos (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('explorar', 'ficha', 'plantillas', 'elegir', 'piezas', 'compra', 'cortes', 'montar', 'taller',
    'terminado', 'tienda', 'subir', 'disenar', 'perfil', 'copiar', 'publicar', 'instalar', 'precio')),
  creado timestamptz not null default now()
);
create index if not exists eventos_creado on public.eventos (creado);
alter table public.eventos enable row level security;
drop policy if exists "eventos: cualquiera cuenta" on public.eventos;
create policy "eventos: cualquiera cuenta" on public.eventos for insert to anon, authenticated with check (true);
revoke all on public.eventos from anon, authenticated;
grant insert (tipo) on public.eventos to anon, authenticated;

-- Solo totales por paso: nadie lee los eventos sueltos
create or replace function public.resumen_eventos(dias integer default 7)
returns table (tipo text, total bigint)
language sql stable security definer set search_path = public as $$
  select tipo, count(*) from eventos where creado > now() - make_interval(days => least(greatest(dias, 1), 365))
  group by tipo order by count(*) desc;
$$;
revoke all on function public.resumen_eventos(integer) from public;
grant execute on function public.resumen_eventos(integer) to anon, authenticated;
