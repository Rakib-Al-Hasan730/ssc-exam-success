-- Give every SSC routine live exam a full 10-minute upload grace period.
-- This also updates already scheduled routine exams; legacy non-routine live exams are untouched.
update public.live_exams
set submission_grace_minutes = 10
where routine_event_id is not null
  and submission_grace_minutes is distinct from 10;
