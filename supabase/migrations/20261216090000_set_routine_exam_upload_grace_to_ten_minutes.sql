-- Give every SSC routine live exam a full 10-minute upload grace period.
-- This also updates already scheduled routine exams; legacy non-routine live exams are untouched.
alter table public.live_exams
  alter column submission_grace_minutes set default 10;

update public.live_exams
set submission_grace_minutes = 10
where routine_event_id is not null
  and submission_grace_minutes is distinct from 10;

-- Enforce the 10-minute maximum for routine schedules at database level too.
alter table public.live_exams
  add constraint live_exams_routine_grace_max_10
  check (
    routine_event_id is null
    or coalesce(submission_grace_minutes, 0) between 0 and 10
  );
