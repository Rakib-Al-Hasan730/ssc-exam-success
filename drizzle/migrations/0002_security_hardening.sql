-- Security hardening for SSC Exam Success
-- Apply once to the connected Lovable Cloud database from its SQL Editor.

begin;

-- Admins can inspect all role rows; ordinary users can inspect only their own.
drop policy if exists "admin read all roles" on public.user_roles;
create policy "admin read all roles"
  on public.user_roles
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.has_role(auth.uid(), 'admin'::public.app_role)
  );

-- A user may update only their own profile and cannot change its owner id.
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Authenticated clients must never assign or change roles directly.
revoke insert, update, delete on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;

-- New signups are always students. Never grant admin based on signup order.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, mobile, school, student_group)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'mobile', new.phone, ''),
    coalesce(new.raw_user_meta_data->>'school', ''),
    coalesce(new.raw_user_meta_data->>'student_group', '')
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'student'::public.app_role)
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill missing student profiles/roles without changing existing roles.
insert into public.profiles (id, full_name, mobile, school, student_group)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', ''),
  coalesce(u.raw_user_meta_data->>'mobile', u.phone, ''),
  coalesce(u.raw_user_meta_data->>'school', ''),
  coalesce(u.raw_user_meta_data->>'student_group', '')
from auth.users u
on conflict (id) do nothing;

insert into public.user_roles (user_id, role)
select u.id, 'student'::public.app_role
from auth.users u
where not exists (
  select 1 from public.user_roles r
  where r.user_id = u.id and r.role = 'admin'::public.app_role
)
on conflict (user_id, role) do nothing;

commit;
