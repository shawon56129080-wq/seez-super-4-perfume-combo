create table public.admin_invites (email text primary key);
grant all on public.admin_invites to service_role;
alter table public.admin_invites enable row level security;
insert into public.admin_invites(email) values ('shawon56129080@gmail.com');
create or replace function public.activate_admin() returns boolean language plpgsql security definer set search_path = public as $$ begin
if exists(select 1 from auth.users u join public.admin_invites i on lower(u.email) = i.email where u.id = auth.uid() and u.email_confirmed_at is not null) then
insert into public.user_roles(user_id,role) values(auth.uid(),'admin') on conflict(user_id,role) do nothing;
end if;
return public.has_role(auth.uid(),'admin');
end $$;
revoke execute on function public.activate_admin() from public, anon;
grant execute on function public.activate_admin() to authenticated;