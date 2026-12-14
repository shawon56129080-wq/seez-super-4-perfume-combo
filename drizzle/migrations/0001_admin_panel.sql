create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- The first signed-in account to call this becomes the admin; later callers only learn whether they are one.
create or replace function public.claim_first_admin()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    return false;
  end if;
  perform pg_advisory_xact_lock(hashtext('claim_first_admin'));
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (uid, 'admin');
  end if;
  return public.has_role(uid, 'admin');
end;
$$;
revoke execute on function public.claim_first_admin() from public, anon;
grant execute on function public.claim_first_admin() to authenticated;

create table public.site_settings (
  id boolean primary key default true check (id),
  price_taka integer not null default 799 check (price_taka > 0 and price_taka <= 1000000),
  images jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
grant select on public.site_settings to anon, authenticated;
grant update on public.site_settings to authenticated;
grant all on public.site_settings to service_role;
alter table public.site_settings enable row level security;
create policy "Anyone can read site settings" on public.site_settings
  for select to anon, authenticated using (true);
create policy "Admins update site settings" on public.site_settings
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
insert into public.site_settings default values;

alter table public.orders
  add constraint orders_status_allowed
  check (status in ('new', 'confirmed', 'shipped', 'delivered', 'cancelled'));
grant select, update on public.orders to authenticated;
create policy "Admins read orders" on public.orders
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update orders" on public.orders
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "Admins upload site images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete site images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-images' and (select public.has_role((select auth.uid()), 'admin')));