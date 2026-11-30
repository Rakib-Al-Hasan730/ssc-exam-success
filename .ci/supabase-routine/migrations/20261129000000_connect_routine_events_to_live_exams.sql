begin;

alter table public.live_exams
  add column if not exists routine_event_id uuid references public.routine_events(id) on delete cascade,
  add column if not exists batch text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.live_exams'::regclass
      and conname = 'live_exams_batch_check'
  ) then
    alter table public.live_exams
      add constraint live_exams_batch_check
      check (batch is null or batch in ('girls','boys'));
  end if;
end $$;

create unique index if not exists live_exams_routine_event_batch_uidx
  on public.live_exams (routine_event_id, batch)
  where routine_event_id is not null and batch is not null;

drop policy if exists "students start own routine exam attempts" on public.routine_exam_attempts;
create policy "students start own scheduled live routine exams"
on public.routine_exam_attempts
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'in_progress'
  and exists (
    select 1
    from public.routine_events e
    join public.exam_programs p on p.id = e.program_id
    join public.live_exams le on le.routine_event_id = e.id
    where e.id = routine_exam_attempts.routine_event_id
      and e.status = 'published'
      and p.is_published
      and le.status = 'published'
      and le.starts_at <= now()
      and le.ends_at >= now()
  )
);

commit;
