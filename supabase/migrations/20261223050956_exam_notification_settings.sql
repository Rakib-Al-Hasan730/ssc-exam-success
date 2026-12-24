create table if not exists public.exam_notification_settings (
  id smallint primary key default 1 check (id = 1),
  enabled boolean not null default true,
  live_exam_alerts boolean not null default true,
  routine_test_alerts boolean not null default true,
  remind_24h boolean not null default true,
  remind_1h boolean not null default true,
  remind_15m boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.exam_notification_settings enable row level security;
grant select on public.exam_notification_settings to anon, authenticated;
grant insert, update on public.exam_notification_settings to authenticated;

create policy "Public can read exam notification settings"
on public.exam_notification_settings for select to anon, authenticated
using (true);

create policy "Admins can insert exam notification settings"
on public.exam_notification_settings for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

create policy "Admins can update exam notification settings"
on public.exam_notification_settings for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
with check ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

insert into public.exam_notification_settings (id)
values (1)
on conflict (id) do nothing;
