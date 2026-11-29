-- Universal Question Builder: additive schema only.
-- This migration is intentionally committed to the feature branch and is NOT applied to Production.
alter table public.routine_events
  add column if not exists mcq_required integer not null default 0 check (mcq_required >= 0),
  add column if not exists cq_total integer not null default 0 check (cq_total >= 0),
  add column if not exists cq_attempt integer not null default 0 check (cq_attempt >= 0 and cq_attempt <= cq_total),
  add column if not exists short_total integer not null default 0 check (short_total >= 0),
  add column if not exists short_attempt integer not null default 0 check (short_attempt >= 0 and short_attempt <= short_total),
  add column if not exists mcq_marks numeric not null default 0 check (mcq_marks >= 0),
  add column if not exists cq_marks numeric not null default 0 check (cq_marks >= 0),
  add column if not exists short_marks numeric not null default 0 check (short_marks >= 0);

alter table public.cq_questions add column if not exists chapter_id uuid references public.chapters(id) on delete set null;

create table if not exists public.short_questions (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  chapter_id uuid references public.chapters(id) on delete set null,
  question text not null,
  explanation text not null default '',
  marks numeric not null default 2 check (marks > 0),
  created_at timestamptz not null default now()
);
create table if not exists public.short_question_answers (
  question_id uuid primary key references public.short_questions(id) on delete cascade,
  answer text not null default ''
);
alter table public.short_question_answers enable row level security;
drop policy if exists "admin manage short question answers" on public.short_question_answers;
create policy "admin manage short question answers" on public.short_question_answers for all to authenticated
  using (has_role((select auth.uid()), 'admin'::app_role))
  with check (has_role((select auth.uid()), 'admin'::app_role));
grant select, insert, update, delete on public.short_question_answers to authenticated;
alter table public.short_questions enable row level security;
drop policy if exists "read short questions" on public.short_questions;
create policy "read short questions" on public.short_questions for select to authenticated using (true);
drop policy if exists "admin manage short questions" on public.short_questions;
create policy "admin manage short questions" on public.short_questions for all to authenticated
  using (has_role((select auth.uid()), 'admin'::app_role))
  with check (has_role((select auth.uid()), 'admin'::app_role));

create table if not exists public.routine_event_short_questions (
  id uuid primary key default gen_random_uuid(),
  routine_event_id uuid not null references public.routine_events(id) on delete cascade,
  short_question_id uuid not null references public.short_questions(id) on delete cascade,
  position integer not null default 0,
  unique (routine_event_id, short_question_id),
  unique (routine_event_id, position)
);
alter table public.routine_event_short_questions enable row level security;
drop policy if exists "read published routine event short questions" on public.routine_event_short_questions;
create policy "read published routine event short questions" on public.routine_event_short_questions for select to authenticated
  using (
    has_role((select auth.uid()), 'admin'::app_role)
    or exists (
      select 1 from public.routine_events e
      join public.exam_programs p on p.id=e.program_id
      where e.id=routine_event_id and e.status='published' and p.is_published
    )
  );
drop policy if exists "admin manage routine event short questions" on public.routine_event_short_questions;
create policy "admin manage routine event short questions" on public.routine_event_short_questions for all to authenticated
  using (has_role((select auth.uid()), 'admin'::app_role))
  with check (has_role((select auth.uid()), 'admin'::app_role));

create table if not exists public.routine_exam_attempts (
  id uuid primary key default gen_random_uuid(),
  routine_event_id uuid not null references public.routine_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress','submitted','graded')),
  mcq_answers jsonb not null default '{}'::jsonb,
  cq_answers jsonb not null default '{}'::jsonb,
  short_answers jsonb not null default '{}'::jsonb,
  selected_cq_ids uuid[] not null default '{}',
  selected_short_ids uuid[] not null default '{}',
  mcq_score numeric not null default 0,
  written_score numeric,
  total_score numeric,
  feedback text not null default '',
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  graded_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists routine_exam_attempts_event_user_idx
  on public.routine_exam_attempts(routine_event_id,user_id,created_at desc);
alter table public.routine_exam_attempts enable row level security;
drop policy if exists "students read own routine exam attempts" on public.routine_exam_attempts;
create policy "students read own routine exam attempts" on public.routine_exam_attempts for select to authenticated
  using (user_id=(select auth.uid()) or has_role((select auth.uid()),'admin'::app_role));
drop policy if exists "students start own routine exam attempts" on public.routine_exam_attempts;
create policy "students start own routine exam attempts" on public.routine_exam_attempts for insert to authenticated
  with check (
    user_id=(select auth.uid()) and status='in_progress'
    and exists (
      select 1 from public.routine_events e
      join public.exam_programs p on p.id=e.program_id
      where e.id=routine_event_id and e.status='published' and p.is_published
    )
  );
drop policy if exists "students update own active routine exam attempts" on public.routine_exam_attempts;
create policy "students update own active routine exam attempts" on public.routine_exam_attempts for update to authenticated
  using (user_id=(select auth.uid()) and status='in_progress')
  with check (user_id=(select auth.uid()) and status in ('in_progress','submitted'));
drop policy if exists "admin grade routine exam attempts" on public.routine_exam_attempts;
create policy "admin grade routine exam attempts" on public.routine_exam_attempts for update to authenticated
  using (has_role((select auth.uid()),'admin'::app_role))
  with check (has_role((select auth.uid()),'admin'::app_role));

grant select on public.short_questions, public.routine_event_short_questions, public.routine_exam_attempts to authenticated;
grant insert, update, delete on public.short_questions, public.routine_event_short_questions to authenticated;
revoke insert, update on public.routine_exam_attempts from authenticated;
grant select on public.routine_exam_attempts to authenticated;
grant insert (routine_event_id, user_id) on public.routine_exam_attempts to authenticated;
grant update (mcq_answers, cq_answers, short_answers, selected_cq_ids, selected_short_ids, status, submitted_at) on public.routine_exam_attempts to authenticated;

create schema if not exists private;
revoke all on schema private from public;

create or replace function private.guard_routine_exam_attempt()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if not has_role(auth.uid(), 'admin'::app_role) then
    new.mcq_score := 0;
    new.written_score := null;
    new.total_score := null;
    new.feedback := '';
    new.graded_at := null;
    if new.status = 'graded' then
      raise exception 'Only an Admin can grade a routine exam';
    end if;
    if new.status = 'submitted' then
      if new.submitted_at is null then new.submitted_at := now(); end if;
      if exists (
        select 1 from public.routine_events e
        where e.id = new.routine_event_id
          and (e.duration_minutes <= 0 or now() > new.started_at + make_interval(mins => e.duration_minutes))
      ) then
        raise exception 'Exam time has expired';
      end if;
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.guard_routine_exam_attempt() from public, anon, authenticated;
drop trigger if exists guard_routine_exam_attempt on public.routine_exam_attempts;
create trigger guard_routine_exam_attempt
before insert or update on public.routine_exam_attempts
for each row execute function private.guard_routine_exam_attempt();
