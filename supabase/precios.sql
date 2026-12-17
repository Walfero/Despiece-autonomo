-- Despiece: avisos de precio. Cuando alguien corrige un precio en la lista de la compra, la app manda
-- (sin nombre ni cuenta) el producto, la tienda, el precio que tenía y el nuevo. Sirve para actualizar js/precios.js.
-- Pegar entero en Supabase → SQL Editor → New query → Run (se puede ejecutar más de una vez).
--
-- Para revisarlos:  select tienda, producto, precio_app, precio_nuevo, count(*) from public.precios_avisos
--                   group by 1,2,3,4 order by count(*) desc;
create table if not exists public.precios_avisos (
  id bigint generated always as identity primary key,
  tienda text not null check (tienda in ('leroy', 'obramat', 'bricodepot')),
  producto text not null check (producto ~ '^[a-z0-9_]{1,40}$'),
  precio_app numeric not null check (precio_app >= 0 and precio_app < 100000),
  precio_nuevo numeric not null check (precio_nuevo >= 0 and precio_nuevo < 100000),
  creado timestamptz not null default now()
);
alter table public.precios_avisos enable row level security;
drop policy if exists "precios: cualquiera avisa" on public.precios_avisos;
create policy "precios: cualquiera avisa" on public.precios_avisos for insert to anon, authenticated with check (true);
drop policy if exists "precios: todos leen" on public.precios_avisos;
create policy "precios: todos leen" on public.precios_avisos for select to anon, authenticated using (true);
grant select, insert on public.precios_avisos to anon, authenticated;
